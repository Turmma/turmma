import { ErrorCode } from '@educa/shared'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../api/client'
import { createFilaDeEnvio, desfechoDoErro, ENVIOS_AO_MESMO_TEMPO, esperaDoRecuo, type FilaDeEnvio } from './fila-de-envio'

/** Um envio que o teste resolve ou recusa quando quer, e um relógio que o teste adianta. */
function montar(sortear: (() => number) | 'padrao' = () => 0.5) {
  const pendentes = new Map<string, { resolver: () => void; recusar: (erro: unknown) => void }>()
  const enviados: string[] = []
  const agendados: { esperaMs: number; funcao: () => void; cancelado: boolean }[] = []
  const fila: FilaDeEnvio = createFilaDeEnvio({
    send: (chave) => {
      enviados.push(chave)
      return new Promise<void>((resolver, recusar) => {
        pendentes.set(chave, { resolver, recusar })
      })
    },
    agendar: (funcao, esperaMs) => {
      const item = { esperaMs, funcao, cancelado: false }
      agendados.push(item)
      return () => {
        item.cancelado = true
      }
    },
    ...(sortear === 'padrao' ? {} : { sortear }),
  })
  const vazio = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0))
  return { fila, pendentes, enviados, agendados, vazio }
}

describe('o limite de envios ao mesmo tempo', () => {
  it('dez folhas com a API lenta nunca passam de 4 `PUT` no ar, e a seguinte sai quando uma termina', async () => {
    const { fila, pendentes, enviados, vazio } = montar()
    const chaves = Array.from({ length: 10 }, (_, i) => `c${String(i)}`)
    for (const chave of chaves) fila.enfileirar(chave)
    expect(fila.noAr()).toBe(ENVIOS_AO_MESMO_TEMPO)
    expect(enviados).toEqual(chaves.slice(0, 4))
    let maisAlto = fila.noAr()
    for (const chave of chaves) {
      pendentes.get(chave)?.resolver()
      await vazio()
      maisAlto = Math.max(maisAlto, fila.noAr())
    }
    expect(maisAlto).toBe(4)
    expect(enviados).toEqual(chaves)
    expect(chaves.map((chave) => fila.estadoDe(chave))).toEqual(Array.from({ length: 10 }, () => 'enviada'))
  })

  it('a folha que está esperando a vez (as quatro vagas ocupadas) não entra de novo: sai uma vez só quando a vaga abre', async () => {
    const { fila, pendentes, enviados, vazio } = montar()
    for (const chave of ['a', 'b', 'c', 'd', 'e']) fila.enfileirar(chave)
    expect(fila.estadoDe('e')).toBe('esperando')
    fila.enfileirar('e')
    pendentes.get('a')?.resolver()
    await vazio()
    pendentes.get('e')?.resolver()
    await vazio()
    expect(enviados.filter((chave) => chave === 'e')).toHaveLength(1)
  })

  it('a folha que já espera ou já está no ar não entra de novo', () => {
    const { fila, enviados } = montar()
    fila.enfileirar('a')
    fila.enfileirar('a')
    expect(enviados).toEqual(['a'])
  })
})

describe('o recuo', () => {
  it('os intervalos são 10, 20, 40, 60 e 60 s, cada um em ±20%, e a variação sorteada muda o intervalo', () => {
    const base = [10_000, 20_000, 40_000, 60_000, 60_000]
    for (const [i, esperado] of base.entries()) {
      const curto = esperaDoRecuo(i + 1, () => 0)
      const longo = esperaDoRecuo(i + 1, () => 1)
      const meio = esperaDoRecuo(i + 1, () => 0.5)
      expect(curto).toBe(Math.round(esperado * 0.8))
      expect(longo).toBe(Math.round(esperado * 1.2))
      expect(meio).toBe(esperado)
    }
  })

  it('duas sementes dão intervalos diferentes para a mesma falha', () => {
    expect(esperaDoRecuo(1, () => 0.1)).not.toBe(esperaDoRecuo(1, () => 0.9))
  })

  it('a fila sorteia a variação: duas sementes dão dois intervalos diferentes para a primeira falha, dentro de ±20%', async () => {
    const intervalos: number[] = []
    for (const semente of [0.1, 0.9]) {
      const { fila, pendentes, agendados, vazio } = montar(() => semente)
      fila.enfileirar('a')
      pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
      await vazio()
      intervalos.push(agendados[0]?.esperaMs ?? 0)
    }
    expect(intervalos).toEqual([8_400, 11_600])
  })

  it('sem semente injetada, o sorteio é o `Math.random`: com 0 a primeira espera é de 8 s, com 1 é de 12 s', async () => {
    const sorteio = vi.spyOn(Math, 'random')
    const esperas: number[] = []
    for (const valor of [0, 1]) {
      sorteio.mockReturnValue(valor)
      const { fila, pendentes, agendados, vazio } = montar('padrao')
      fila.enfileirar('a')
      pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
      await vazio()
      esperas.push(agendados[0]?.esperaMs ?? 0)
    }
    sorteio.mockRestore()
    expect(esperas).toEqual([8_000, 12_000])
  })

  it('o 503 recua, a folha fica "recuando" sem tentar sozinha antes do tempo, e depois sai de novo com o mesmo código', async () => {
    const { fila, pendentes, enviados, agendados, vazio } = montar()
    fila.enfileirar('a')
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    expect(fila.estadoDe('a')).toBe('recuando')
    expect(agendados.map((item) => item.esperaMs)).toEqual([10_000])
    expect(enviados).toEqual(['a'])
    agendados[0]?.funcao()
    expect(enviados).toEqual(['a', 'a'])
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    expect(agendados.map((item) => item.esperaMs)).toEqual([10_000, 20_000])
  })

  it('o 429 também recua', async () => {
    const { fila, pendentes, agendados, vazio } = montar()
    fila.enfileirar('a')
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.LIMITE_EXCEDIDO))
    await vazio()
    expect(fila.estadoDe('a')).toBe('recuando')
    expect(agendados).toHaveLength(1)
  })

  it('a rede que caiu e o prazo estourado também recuam', () => {
    expect(desfechoDoErro(new ApiError(ErrorCode.TEMPO_ESGOTADO, undefined, 'cliente'))).toBe('recuar')
    expect(desfechoDoErro(new TypeError('Failed to fetch'))).toBe('recuar')
  })

  it('a folha que recuava e é lida de novo sai já, sem esperar o resto do intervalo, e o intervalo antigo cai', async () => {
    const { fila, pendentes, enviados, agendados, vazio } = montar()
    fila.enfileirar('a')
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    fila.enfileirar('a')
    expect(agendados[0]?.cancelado).toBe(true)
    expect(enviados).toEqual(['a', 'a'])
  })
})

describe('descartar', () => {
  it('a folha que recuava e é descartada perde o recuo e o estado, e quando é lida de novo começa a conta do zero', async () => {
    const { fila, pendentes, enviados, agendados, vazio } = montar()
    fila.enfileirar('a')
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    fila.descartar('a')
    expect(agendados[0]?.cancelado).toBe(true)
    expect(fila.estadoDe('a')).toBeUndefined()
    fila.enfileirar('a')
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    expect(enviados).toEqual(['a', 'a'])
    expect(agendados.map((item) => item.esperaMs)).toEqual([10_000, 10_000])
  })
})

describe('o que não passa sozinho', () => {
  it.each([
    [ErrorCode.LEITURA_DIFERENTE, 'diferente'],
    [ErrorCode.FOLHA_NAO_E_DESTA_PROVA, 'fora_da_prova'],
    [ErrorCode.ERRO_INTERNO, 'recusada'],
  ] as const)('%s vai à tela como %s e não recua', async (codigo, estado) => {
    const { fila, pendentes, agendados, vazio } = montar()
    fila.enfileirar('a')
    pendentes.get('a')?.recusar(new ApiError(codigo))
    await vazio()
    expect(fila.estadoDe('a')).toBe(estado)
    expect(agendados).toHaveLength(0)
  })

  it('o desfecho de uma não segura as outras: a próxima da vez sai', async () => {
    const { fila, pendentes, enviados, vazio } = montar()
    for (const chave of ['a', 'b', 'c', 'd', 'e']) fila.enfileirar(chave)
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.FOLHA_NAO_E_DESTA_PROVA))
    await vazio()
    expect(enviados).toContain('e')
  })
})

describe('stop', () => {
  it('cancela o relógio, esvazia a vez e descarta o resultado do que estava no ar', async () => {
    const { fila, pendentes, enviados, agendados, vazio } = montar()
    for (const chave of ['a', 'b', 'c', 'd', 'e', 'f']) fila.enfileirar(chave)
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    const antes = enviados.length
    fila.stop()
    expect(agendados.every((item) => item.cancelado)).toBe(true)
    pendentes.get('b')?.resolver()
    await vazio()
    expect(fila.estadoDe('b')).toBe('enviando')
    expect(enviados).toHaveLength(antes)
    fila.enfileirar('z')
    expect(enviados).toHaveLength(antes)
    expect(fila.estadoDe('z')).toBeUndefined()
  })

  it('o relógio do recuo que dispara depois de parar não envia nada', async () => {
    const { fila, pendentes, enviados, agendados, vazio } = montar()
    fila.enfileirar('a')
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    fila.stop()
    agendados[0]?.funcao()
    await vazio()
    expect(enviados).toEqual(['a'])
  })

  it('o envio que falha depois de parar não agenda recuo nenhum', async () => {
    const { fila, pendentes, agendados, vazio } = montar()
    fila.enfileirar('a')
    fila.stop()
    pendentes.get('a')?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    expect(agendados).toHaveLength(0)
  })

  it('avisa quem assinou a cada mudança, e quem cancelou a assinatura não é avisado', async () => {
    const { fila, pendentes, vazio } = montar()
    let avisos = 0
    const cancelar = fila.assinar(() => {
      avisos += 1
    })
    fila.enfileirar('a')
    const aoEnfileirar = avisos
    expect(aoEnfileirar).toBeGreaterThan(0)
    cancelar()
    pendentes.get('a')?.resolver()
    await vazio()
    expect(avisos).toBe(aoEnfileirar)
  })
})
