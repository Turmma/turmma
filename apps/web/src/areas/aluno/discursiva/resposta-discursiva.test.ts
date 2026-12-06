// @vitest-environment jsdom
import { ErrorCode } from '@educa/shared'
import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as AtividadesDoAluno from '../../../api/atividades-do-aluno'
import type * as ModuloDaSessao from '../../../api/sessao'
import type { TempoLido } from '../../../api/atividades-do-aluno'
import { ApiError } from '../../../api/client'
import { readTextosDoEspelho, saveTextosDoEspelho } from '../../../api/espelho-da-fila'
import type { ProvaResponse } from '@educa/shared'
import { gravadorDaAtividade, provaComTextoSalvo } from '../fila-de-respostas'
import {
  avisoDeTextosPerdidos,
  algumTextoSemConexao,
  contagemDosTextos,
  createGravadorDeTexto,
  falhaDoTexto,
  intervaloDaGravacao,
  limitarOTexto,
  marcaDoTexto,
  textosSalvos,
  textoDoContador,
  textoEmBranco,
  textosNaoSalvos,
  type GravadorDeTexto,
} from './resposta-discursiva'

const mocks = vi.hoisted(() => ({ escreverTexto: vi.fn() }))
// A sessão que reabre: o caso dispara o que `aoAbrirSessao` registrou, como o login por cima e a renovação fazem.
const sessaoFalsa = vi.hoisted(() => ({ aoAbrir: [] as (() => void)[] }))
vi.mock('../../../api/sessao', async (original) => ({
  ...(await original<typeof ModuloDaSessao>()),
  aoAbrirSessao: (ouvinte: () => void) => {
    sessaoFalsa.aoAbrir.push(ouvinte)
    return () => undefined
  },
}))
vi.mock('../../../api/atividades-do-aluno', async (original) => ({ ...(await original<typeof AtividadesDoAluno>()), escreverTexto: mocks.escreverTexto }))

/**
 * O texto da discursiva e da redação, **sem a tela** (discursiva-e-redacao, 12.0; RF8, RF9; Tech Spec §5.3 e §7): a cadência da gravação com o relógio falso, o que vai ao espelho e quando sai, e o que o servidor diz de volta. O relógio é
 * injetado (`agendar` e `agora`), e a rede é um `save` que o caso controla. A tela (contador, "Resposta salva", sem "Pedir ajuda ao Tutor") é de `RespostaDiscursiva.test.tsx`.
 */
const ALUNA = '0197a1c0-0000-7000-8000-00000000a001'
const OUTRO_ALUNO = '0197a1c0-0000-7000-8000-00000000a002'
const ATIVIDADE = '0197a1c0-0000-7000-8000-00000000b001'
/** O instante de partida do "servidor" nos casos que leem o relógio dele. */
const BASE = Date.parse('2026-12-07T13:00:00.000Z')

/** O relógio que o caso adianta à mão: `agendar` guarda a função e `avancar` a roda na ordem, esperando as promessas que ela solta. */
function relogioFalso() {
  let agora = 0
  const fila: { em: number; funcao: () => void; viva: boolean }[] = []
  const liberar = async () => {
    for (let vez = 0; vez < 6; vez += 1) await Promise.resolve()
  }
  return {
    agora: () => agora,
    agendar: (funcao: () => void, esperaMs: number) => {
      const tarefa = { em: agora + esperaMs, funcao, viva: true }
      fila.push(tarefa)
      return () => {
        tarefa.viva = false
      }
    },
    async avancar(ms: number) {
      const alvo = agora + ms
      for (;;) {
        const proxima = fila.filter((tarefa) => tarefa.viva && tarefa.em <= alvo).sort((a, b) => a.em - b.em)[0]
        if (proxima === undefined) break
        proxima.viva = false
        agora = proxima.em
        proxima.funcao()
        await liberar()
      }
      agora = alvo
      await liberar()
    },
  }
}

interface Gravacao {
  readonly numero: number
  readonly texto: string
  readonly sequencia: number
  readonly em: number
}

interface Opcoes {
  /** O que o servidor responde a cada gravação; o padrão confirma a `sequencia` mandada. */
  readonly responder?: (gravacao: Gravacao, vez: number) => Promise<{ sequencia: number }>
  /** O relógio do computador em relação ao do servidor (ms): o desvio da leitura do tempo o corrige. */
  readonly relogioDoClienteAdiantadoMs?: number
  readonly limiteEmMs?: number
  readonly comEspelho?: boolean
  readonly dono?: string
  /** O sorteio da volta da rede (0 a 1): 0 reenvia na hora, 1 espera os 5 s. */
  readonly sortear?: () => number
}

function montar({ responder, relogioDoClienteAdiantadoMs = 0, limiteEmMs, comEspelho = true, dono = ALUNA, sortear = () => 0 }: Opcoes = {}) {
  const relogio = relogioFalso()
  const gravacoes: Gravacao[] = []
  const alteradas: number[] = []
  const salvos: { numero: number; texto: string; sequencia: number }[] = []
  const gravador: GravadorDeTexto = createGravadorDeTexto({
    save: async (numero, texto, sequencia) => {
      const gravacao = { numero, texto, sequencia, em: relogio.agora() }
      gravacoes.push(gravacao)
      return responder === undefined ? { sequencia } : responder(gravacao, gravacoes.length)
    },
    aoSalvar: (salvo) => salvos.push(salvo),
    aoAlterada: (numero) => alteradas.push(numero),
    agendar: relogio.agendar,
    agora: () => BASE + relogio.agora() + relogioDoClienteAdiantadoMs,
    sortear,
    ...(comEspelho ? { espelho: { atividade: ATIVIDADE, dono: () => dono } } : {}),
  })
  if (limiteEmMs !== undefined) {
    const tempo: TempoLido = { limiteEm: new Date(BASE + limiteEmMs).toISOString(), envio: null, desvioMs: -relogioDoClienteAdiantadoMs }
    gravador.usarTempo(tempo)
  }
  gravador.adotar([{ numero: 1, texto: '', sequencia: null }])
  return { gravador, relogio, gravacoes, alteradas, salvos }
}

const textosDoEspelho = (dono = ALUNA) => readTextosDoEspelho(dono, ATIVIDADE)

beforeEach(() => {
  window.sessionStorage.clear()
  window.localStorage.clear()
  mocks.escreverTexto.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('a cadência da gravação (RF8; Tech Spec §5.3)', () => {
  it('60 s digitando sem parar: no máximo 6 gravações, e ao menos 3 nos primeiros 30 s, a cada 10 s da gravação anterior', async () => {
    const { gravador, relogio, gravacoes } = montar()
    // Um toque a cada 700 ms: a gravação aos 10 s cai entre dois toques, e o intervalo seguinte conta dela, e não do toque que vem depois.
    for (let toque = 0; toque < 86; toque += 1) {
      gravador.digitar(1, 'a'.repeat(toque + 1))
      await relogio.avancar(700)
    }
    expect(gravacoes.length).toBeLessThanOrEqual(6)
    expect(gravacoes.filter((gravacao) => gravacao.em <= 30_000).length).toBeGreaterThanOrEqual(3)
    expect(gravacoes.slice(0, 3).map((gravacao) => gravacao.em)).toEqual([10_000, 20_000, 30_000])
    // A gravação leva o texto mais novo até aquele instante, e a `sequencia` sobe a cada toque.
    expect(gravacoes[0]).toMatchObject({ sequencia: 15, texto: 'a'.repeat(15) })
  })

  it('rajadas com pausas de 3 s durante 60 s: no máximo 6 gravações, cada uma 10 s depois da anterior', async () => {
    const { gravador, relogio, gravacoes } = montar()
    // Uma frase, e 4 s para pensar: a pausa de 3 s vence entre um toque e o seguinte, e sozinha gravaria a cada 4 s.
    for (let frase = 0; frase < 15; frase += 1) {
      gravador.digitar(1, `Frase ${String(frase)}`)
      await relogio.avancar(4_000)
    }
    expect(gravacoes.length).toBeLessThanOrEqual(6)
    expect(gravacoes.map((gravacao) => gravacao.em)).toEqual([3_000, 13_000, 23_000, 33_000, 43_000, 53_000])
  })

  it('a pausa que vence antes do intervalo espera por ele, e o texto que sai é o mais novo', async () => {
    const { gravador, relogio, gravacoes } = montar()
    gravador.digitar(1, 'Primeiro')
    await relogio.avancar(3_000)
    gravador.digitar(1, 'Primeiro e segundo')
    await relogio.avancar(9_000)
    expect(gravacoes).toHaveLength(1)
    await relogio.avancar(1_000)
    expect(gravacoes.map(({ texto, em }) => ({ texto, em }))).toEqual([
      { texto: 'Primeiro', em: 3_000 },
      { texto: 'Primeiro e segundo', em: 13_000 },
    ])
  })

  it('parar de digitar grava aos 3 s, e aos 2,9 s ainda não', async () => {
    const { gravador, relogio, gravacoes } = montar()
    gravador.digitar(1, 'Resposta')
    await relogio.avancar(2_900)
    expect(gravacoes).toHaveLength(0)
    await relogio.avancar(100)
    expect(gravacoes).toEqual([{ numero: 1, texto: 'Resposta', sequencia: 1, em: 3_000 }])
  })

  it('o toque que chega antes dos 3 s adia a gravação por mais 3 s', async () => {
    const { gravador, relogio, gravacoes } = montar()
    gravador.digitar(1, 'Res')
    await relogio.avancar(2_000)
    gravador.digitar(1, 'Resposta')
    await relogio.avancar(2_900)
    expect(gravacoes).toHaveLength(0)
    await relogio.avancar(100)
    expect(gravacoes).toEqual([{ numero: 1, texto: 'Resposta', sequencia: 2, em: 5_000 }])
  })

  describe('grava na hora, dentro dos 10 s da gravação anterior, um caso por evento', () => {
    async function comUmaGravacaoEUmToqueNovo() {
      const parte = montar()
      parte.gravador.digitar(1, 'Primeiro')
      await parte.relogio.avancar(3_000)
      parte.gravador.digitar(1, 'Primeiro e segundo')
      await parte.relogio.avancar(100)
      expect(parte.gravacoes).toHaveLength(1)
      return parte
    }

    it('sair do item', async () => {
      const { gravador, relogio, gravacoes } = await comUmaGravacaoEUmToqueNovo()
      gravador.sair(1)
      await relogio.avancar(0)
      expect(gravacoes.map((gravacao) => gravacao.texto)).toEqual(['Primeiro', 'Primeiro e segundo'])
    })

    it('enviar (e o "Sair da prova"): grava tudo o que o servidor não confirmou', async () => {
      const { gravador, relogio, gravacoes } = await comUmaGravacaoEUmToqueNovo()
      gravador.flushTodos()
      await relogio.avancar(0)
      expect(gravacoes.map((gravacao) => gravacao.texto)).toEqual(['Primeiro', 'Primeiro e segundo'])
    })

    describe('pelos eventos do navegador, com o gravador da atividade', () => {
      // Os ouvintes do módulo gravam o texto de **todos** os gravadores da aba: cada caso conta só as chamadas da atividade dele, e o que um caso deixa para trás não o muda.
      const chamadasDe = (atividade: string) => mocks.escreverTexto.mock.calls.filter(([id]) => id === atividade)
      function digitarSemEsperar(atividade: string) {
        mocks.escreverTexto.mockResolvedValue({ sequencia: 1 })
        const gravador = gravadorDaAtividade(new QueryClient(), atividade)
        gravador.adotar([{ numero: 1, texto: '', sequencia: null }])
        gravador.digitar(1, 'Texto no meio do caminho')
        expect(chamadasDe(atividade)).toHaveLength(0)
        return gravador
      }
      const visibilidade = (estado: 'hidden' | 'visible') => {
        Object.defineProperty(document, 'visibilityState', { value: estado, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      }

      it('pagehide', async () => {
        const gravador = digitarSemEsperar('0197a1c0-0000-7000-8000-00000000b777')
        window.dispatchEvent(new Event('pagehide'))
        expect(chamadasDe('0197a1c0-0000-7000-8000-00000000b777')).toEqual([['0197a1c0-0000-7000-8000-00000000b777', 1, 'Texto no meio do caminho', 1]])
        await vi.waitFor(() => expect(marcaDoTexto(gravador.read()[1])).toBe('salva'))
      })

      it('visibilitychange para a aba escondida (e não ao voltar a ela)', async () => {
        const gravador = digitarSemEsperar('0197a1c0-0000-7000-8000-00000000b778')
        visibilidade('visible')
        expect(chamadasDe('0197a1c0-0000-7000-8000-00000000b778')).toHaveLength(0)
        visibilidade('hidden')
        expect(chamadasDe('0197a1c0-0000-7000-8000-00000000b778')).toHaveLength(1)
        visibilidade('visible')
        await vi.waitFor(() => expect(marcaDoTexto(gravador.read()[1])).toBe('salva'))
      })
    })
  })

  describe('no último minuto da janela, pelo relógio do servidor, a cada 5 s', () => {
    const LIMITE = 600_000

    it('digitando sem parar, a gravação sai a cada 5 s', async () => {
      const { gravador, relogio, gravacoes } = montar({ limiteEmMs: LIMITE })
      await relogio.avancar(LIMITE - 30_000)
      for (let toque = 0; toque < 40; toque += 1) {
        gravador.digitar(1, 'a'.repeat(toque + 1))
        await relogio.avancar(500)
      }
      expect(gravacoes.map((gravacao) => gravacao.em - (LIMITE - 30_000))).toEqual([5_000, 10_000, 15_000, 20_000])
    })

    it.each([
      ['o relógio do computador 2 min adiantado', 120_000],
      ['o relógio do computador 2 min atrasado', -120_000],
    ])('%s: a cadência de 5 s começa no último minuto do servidor, e não do computador', async (_nome, adiantadoMs) => {
      // Aos 61 s do limite ainda são 10 s: quem digita sem parar grava aos 10 s do primeiro toque, e não aos 5 s.
      const fora = montar({ limiteEmMs: LIMITE, relogioDoClienteAdiantadoMs: adiantadoMs })
      await fora.relogio.avancar(LIMITE - 61_000)
      for (let toque = 1; toque <= 9; toque += 1) {
        fora.gravador.digitar(1, 'a'.repeat(toque))
        await fora.relogio.avancar(1_000)
      }
      expect(fora.gravacoes).toHaveLength(0)
      await fora.relogio.avancar(1_000)
      expect(fora.gravacoes).toHaveLength(1)
      // Aos 59 s do limite já são 5 s, mesmo com o relógio do computador a dizer outra coisa.
      const dentro = montar({ limiteEmMs: LIMITE, relogioDoClienteAdiantadoMs: adiantadoMs })
      await dentro.relogio.avancar(LIMITE - 59_000)
      for (let toque = 1; toque <= 4; toque += 1) {
        dentro.gravador.digitar(1, 'a'.repeat(toque))
        await dentro.relogio.avancar(1_000)
      }
      expect(dentro.gravacoes).toHaveLength(0)
      await dentro.relogio.avancar(1_000)
      expect(dentro.gravacoes).toHaveLength(1)
    })

    it('o texto digitado 5 s antes do limite grava antes do limite', async () => {
      const { gravador, relogio, gravacoes } = montar({ limiteEmMs: LIMITE })
      await relogio.avancar(LIMITE - 5_000)
      gravador.digitar(1, 'Última frase')
      await relogio.avancar(5_000)
      expect(gravacoes).toHaveLength(1)
      expect(gravacoes[0]?.em).toBeLessThan(LIMITE)
    })

    it('o intervalo é de 10 s sem limite e de 5 s com até 60 s para o limite', () => {
      expect(intervaloDaGravacao(undefined)).toBe(10_000)
      expect(intervaloDaGravacao(60_001)).toBe(10_000)
      expect(intervaloDaGravacao(60_000)).toBe(5_000)
      expect(intervaloDaGravacao(1_000)).toBe(5_000)
    })
  })
})

describe('o gravador de um texto: um por vez, sem alteração falsa, sem reenviar o que o servidor fechou', () => {
  it('digitar o mesmo texto não é alteração: a sequência não sobe e nada é gravado', async () => {
    const { gravador, relogio, gravacoes } = montar()
    gravador.digitar(1, 'Texto')
    gravador.digitar(1, 'Texto')
    expect(gravador.read()[1]?.sequencia).toBe(1)
    await relogio.avancar(3_000)
    expect(gravacoes).toEqual([{ numero: 1, texto: 'Texto', sequencia: 1, em: 3_000 }])
  })

  it('o item que a prova não trouxe não vira texto: digitar nele não cria estado', () => {
    const { gravador } = montar()
    gravador.digitar(7, 'Texto de um item que não existe')
    expect(gravador.read()[7]).toBeUndefined()
  })

  it('depois da recusa definitiva o texto não muda mais: digitar não sobe a sequência nem reabre a gravação', async () => {
    const { gravador, relogio, gravacoes } = montar({ responder: () => Promise.reject(new ApiError(ErrorCode.ATIVIDADE_ENCERRADA)) })
    gravador.digitar(1, 'Texto')
    await relogio.avancar(3_000)
    expect(gravador.read()[1]?.falha).toBe('encerrada')
    gravador.digitar(1, 'Texto e mais')
    gravador.flushTodos()
    await relogio.avancar(60_000)
    expect(gravador.read()[1]).toMatchObject({ texto: 'Texto', sequencia: 1 })
    expect(gravacoes).toHaveLength(1)
  })

  it('um por vez: com um no ar, o texto novo espera a resposta e sai logo depois, com a sequência dele', async () => {
    let soltar: (resposta: { sequencia: number }) => void = () => undefined
    const { gravador, relogio, gravacoes } = montar({ responder: (gravacao, vez) => (vez === 1 ? new Promise((resolver) => (soltar = resolver)) : Promise.resolve({ sequencia: gravacao.sequencia })) })
    gravador.digitar(1, 'Primeiro')
    await relogio.avancar(3_000)
    gravador.digitar(1, 'Primeiro e segundo')
    gravador.sair(1)
    await relogio.avancar(0)
    expect(gravacoes).toHaveLength(1)
    soltar({ sequencia: 1 })
    await relogio.avancar(0)
    expect(gravacoes.map(({ texto, sequencia }) => ({ texto, sequencia }))).toEqual([
      { texto: 'Primeiro', sequencia: 1 },
      { texto: 'Primeiro e segundo', sequencia: 2 },
    ])
  })

  it('sair já deixa o texto no espelho, antes de o servidor responder', async () => {
    const { gravador, relogio } = montar({ responder: () => new Promise(() => undefined) })
    gravador.digitar(1, 'Texto no ar')
    gravador.sair(1)
    await relogio.avancar(0)
    expect(textosDoEspelho()).toEqual([{ numero: 1, texto: 'Texto no ar', sequencia: 1 }])
  })

  it('o texto que o servidor confirmou é entregue a quem guarda a prova, e sair depois não grava de novo', async () => {
    const { gravador, relogio, gravacoes, salvos } = montar()
    gravador.digitar(1, 'Texto confirmado')
    await relogio.avancar(3_000)
    expect(salvos).toEqual([{ numero: 1, texto: 'Texto confirmado', sequencia: 1 }])
    gravador.sair(1)
    gravador.flushTodos()
    await relogio.avancar(60_000)
    expect(gravacoes).toHaveLength(1)
  })

  it('o texto que o servidor recusou por outro motivo não é reenviado por sair nem pela rede que volta', async () => {
    const { gravador, relogio, gravacoes } = montar({ responder: () => Promise.reject(new ApiError(ErrorCode.ENTRADA_INVALIDA)) })
    gravador.digitar(1, 'Texto')
    await relogio.avancar(3_000)
    gravador.sair(1)
    gravador.redeVoltou()
    gravador.tryAgora()
    await relogio.avancar(60_000)
    expect(gravacoes).toHaveLength(1)
  })

  const comFalhaQuePassa = () =>
    montar({ responder: (gravacao, vez) => (vez === 1 ? Promise.reject(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) : Promise.resolve({ sequencia: gravacao.sequencia })) })

  it('a rede que volta reenvia o texto da falha que passa sozinha, com a mesma sequência', async () => {
    const { gravador, relogio, gravacoes } = comFalhaQuePassa()
    gravador.digitar(1, 'Texto')
    await relogio.avancar(3_000)
    expect(gravacoes).toHaveLength(1)
    gravador.redeVoltou()
    await relogio.avancar(0)
    expect(gravacoes.map(({ sequencia }) => sequencia)).toEqual([1, 1])
  })

  it('depois de uma falha que passa sozinha, quem segue digitando não manda antes de o recuo vencer, e o recuo leva o texto mais novo', async () => {
    // Sem jitter: o recuo da 1ª falha é de 2 s, e o da 2ª, de 4 s.
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const { gravador, relogio, gravacoes } = montar({ responder: (gravacao, vez) => (vez <= 2 ? Promise.reject(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) : Promise.resolve({ sequencia: gravacao.sequencia })) })
    gravador.digitar(1, 'Texto')
    await relogio.avancar(3_000)
    await relogio.avancar(2_000)
    expect(gravacoes.map((gravacao) => gravacao.em)).toEqual([3_000, 5_000])
    gravador.digitar(1, 'Texto e mais')
    // A pausa de 3 s vence aos 8 s, antes do recuo (9 s): nada sai.
    await relogio.avancar(3_900)
    expect(gravacoes).toHaveLength(2)
    await relogio.avancar(100)
    expect(gravacoes.map(({ texto, sequencia, em }) => ({ texto, sequencia, em }))).toEqual([
      { texto: 'Texto', sequencia: 1, em: 3_000 },
      { texto: 'Texto', sequencia: 1, em: 5_000 },
      { texto: 'Texto e mais', sequencia: 2, em: 9_000 },
    ])
  })

  it('depois de muitas falhas, o intervalo de 10 s também espera o recuo (o de 15 s), e o recuo leva o texto mais novo', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    // Os recuos sem jitter: 2, 4, 8 e 15 s. As quatro primeiras gravações falham, em 3, 5, 9 e 17 s, e o recuo da quarta é aos 32 s.
    const { gravador, relogio, gravacoes } = montar({ responder: (gravacao, vez) => (vez <= 4 ? Promise.reject(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) : Promise.resolve({ sequencia: gravacao.sequencia })) })
    gravador.digitar(1, 'Texto')
    await relogio.avancar(17_000)
    expect(gravacoes.map((gravacao) => gravacao.em)).toEqual([3_000, 5_000, 9_000, 17_000])
    gravador.digitar(1, 'Texto e mais')
    // O intervalo da quarta gravação vence aos 27 s, e o recuo, aos 32 s: nada sai entre os dois, nem pela pausa de quem volta a digitar aos 25 s (ela vence aos 28 s, com 11 s da gravação anterior).
    await relogio.avancar(8_000)
    gravador.digitar(1, 'Texto e mais um pouco')
    await relogio.avancar(6_900)
    expect(gravacoes).toHaveLength(4)
    await relogio.avancar(100)
    expect(gravacoes.at(-1)).toMatchObject({ texto: 'Texto e mais um pouco', sequencia: 3, em: 32_000 })
  })

  it('a rede que volta com o sorteio longe: quem digita sem parar espera o recuo, e o intervalo de 10 s não o atropela', async () => {
    const { gravador, relogio, gravacoes } = montar({ sortear: () => 1 })
    for (let toque = 0; toque < 8; toque += 1) {
      gravador.digitar(1, 'a'.repeat(toque + 1))
      await relogio.avancar(1_000)
    }
    gravador.redeVoltou()
    for (let toque = 8; toque < 14; toque += 1) {
      gravador.digitar(1, 'a'.repeat(toque + 1))
      await relogio.avancar(1_000)
    }
    // O intervalo de 10 s do primeiro toque vence com o recuo da volta da rede (aos 13 s) ainda armado: o recuo é quem grava.
    expect(gravacoes.map((gravacao) => gravacao.em)).toEqual([13_000])
  })

  it('a pausa de 3 s do último minuto espera 5 s, e não 10, desde a gravação anterior', async () => {
    const LIMITE = 600_000
    const { gravador, relogio, gravacoes } = montar({ limiteEmMs: LIMITE })
    await relogio.avancar(LIMITE - 68_000)
    // A primeira gravação sai aos 65 s do limite (10 s de intervalo); a pausa seguinte vence aos 60 s, quando o intervalo já é de 5 s, e conta 5 s da anterior.
    gravador.digitar(1, 'Primeiro')
    await relogio.avancar(5_000)
    gravador.digitar(1, 'Primeiro e segundo')
    await relogio.avancar(5_000)
    expect(gravacoes.map((gravacao) => LIMITE - gravacao.em)).toEqual([65_000, 60_000])
  })

  it('a leitura da prova mais velha que o texto da tela só sobe a confirmada, e a falha fica', async () => {
    const { gravador, relogio } = montar({ responder: () => Promise.reject(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) })
    gravador.digitar(1, 'a')
    await relogio.avancar(3_000)
    gravador.digitar(1, 'ab')
    gravador.adotar([{ numero: 1, texto: 'a', sequencia: 1 }])
    expect(gravador.read()[1]).toMatchObject({ texto: 'ab', sequencia: 2, confirmada: 1, falha: 'passageira' })
    expect(marcaDoTexto(gravador.read()[1])).toBe('nao_salva')
  })

  it('o `TEMPO_ESGOTADO` com o limite vencido pelo servidor volta quando a extensão anda o limite: o campo aceita texto, o texto sobe e fica salvo', async () => {
    const { gravador, relogio, gravacoes } = montar({
      limiteEmMs: 1_000,
      responder: (gravacao, vez) => (vez === 1 ? Promise.reject(new ApiError(ErrorCode.TEMPO_ESGOTADO)) : Promise.resolve({ sequencia: gravacao.sequencia })),
    })
    gravador.digitar(1, 'Texto que esbarrou no limite')
    await relogio.avancar(3_000)
    expect(gravador.read()[1]?.falha).toBe('tempo_acabou')
    expect(textosDoEspelho()).toEqual([])
    // O mesmo limite lido de novo não desfaz nada.
    gravador.usarTempo({ limiteEm: new Date(BASE + 1_000).toISOString(), envio: null, desvioMs: 0 })
    await relogio.avancar(0)
    expect(gravador.read()[1]?.falha).toBe('tempo_acabou')
    expect(gravacoes).toHaveLength(1)
    // A extensão da professora anda o limite: o texto volta ao espelho, sobe com a mesma sequência e fica salvo.
    gravador.usarTempo({ limiteEm: new Date(BASE + 600_000).toISOString(), envio: null, desvioMs: 0 })
    expect(gravador.read()[1]?.falha).toBeUndefined()
    await relogio.avancar(0)
    expect(gravacoes.map(({ texto, sequencia }) => ({ texto, sequencia }))).toEqual([
      { texto: 'Texto que esbarrou no limite', sequencia: 1 },
      { texto: 'Texto que esbarrou no limite', sequencia: 1 },
    ])
    expect(marcaDoTexto(gravador.read()[1])).toBe('salva')
    expect(textosDoEspelho()).toEqual([])
    gravador.digitar(1, 'Texto que esbarrou no limite, e mais')
    expect(gravador.read()[1]?.sequencia).toBe(2)
  })

  it('a recusa por `ATIVIDADE_ENCERRADA` não volta com o limite que anda: só o tempo desfaz', async () => {
    const { gravador, relogio, gravacoes } = montar({ limiteEmMs: 600_000, responder: () => Promise.reject(new ApiError(ErrorCode.ATIVIDADE_ENCERRADA)) })
    gravador.digitar(1, 'Texto')
    await relogio.avancar(3_000)
    gravador.usarTempo({ limiteEm: new Date(BASE + 900_000).toISOString(), envio: null, desvioMs: 0 })
    await relogio.avancar(60_000)
    expect(gravador.read()[1]?.falha).toBe('encerrada')
    expect(gravacoes).toHaveLength(1)
  })

  it('a prova relida com a mesma sequência do texto que falhou diz que ele está salvo, e nada mais é mandado', async () => {
    const { gravador, relogio, gravacoes } = montar({ responder: () => Promise.reject(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) })
    gravador.digitar(1, 'Texto que chegou')
    await relogio.avancar(3_000)
    expect(marcaDoTexto(gravador.read()[1])).toBe('nao_salva')
    // O pedido tinha gravado, e a resposta se perdeu: a leitura traz o mesmo texto, com a mesma sequência.
    gravador.adotar([{ numero: 1, texto: 'Texto que chegou', sequencia: 1 }])
    expect(gravador.read()[1]).toMatchObject({ confirmada: 1, falha: undefined, tentativas: 0 })
    expect(marcaDoTexto(gravador.read()[1])).toBe('salva')
    expect(algumTextoSemConexao(gravador.read())).toBe(false)
    expect(textosNaoSalvos(gravador.read())).toBe(0)
    await relogio.avancar(60_000)
    expect(gravacoes).toHaveLength(1)
  })

  describe('a rede que volta e a sessão que reabre, com o gravador da atividade', () => {
    async function comUmaFalhaQuePassa(atividade: string) {
      vi.useFakeTimers()
      // Sem sorteio, a volta da rede espera 0 ms; o recuo da falha, 1,5 s (2 s com o menos de 25 % do jitter).
      vi.spyOn(Math, 'random').mockReturnValue(0)
      mocks.escreverTexto.mockRejectedValueOnce(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)).mockResolvedValue({ sequencia: 1 })
      const gravador = gravadorDaAtividade(new QueryClient(), atividade)
      gravador.adotar([{ numero: 1, texto: '', sequencia: null }])
      gravador.digitar(1, 'Texto que não chegou')
      gravador.sair(1)
      await vi.advanceTimersByTimeAsync(0)
      expect(gravador.read()[1]?.falha).toBe('passageira')
      expect(mocks.escreverTexto).toHaveBeenCalledTimes(1)
      return gravador
    }

    it('`online` reenvia o texto antes do recuo, com a mesma sequência', async () => {
      const gravador = await comUmaFalhaQuePassa('0197a1c0-0000-7000-8000-00000000b779')
      window.dispatchEvent(new Event('online'))
      await vi.advanceTimersByTimeAsync(0)
      expect(mocks.escreverTexto).toHaveBeenCalledTimes(2)
      expect(mocks.escreverTexto).toHaveBeenLastCalledWith('0197a1c0-0000-7000-8000-00000000b779', 1, 'Texto que não chegou', 1)
      expect(marcaDoTexto(gravador.read()[1])).toBe('salva')
    })

    it('a sessão que reabre reenvia o texto na hora, sem esperar o recuo', async () => {
      const gravador = await comUmaFalhaQuePassa('0197a1c0-0000-7000-8000-00000000b77a')
      for (const ouvinte of sessaoFalsa.aoAbrir) ouvinte()
      await vi.advanceTimersByTimeAsync(0)
      expect(mocks.escreverTexto).toHaveBeenCalledTimes(2)
      expect(mocks.escreverTexto).toHaveBeenLastCalledWith('0197a1c0-0000-7000-8000-00000000b77a', 1, 'Texto que não chegou', 1)
      expect(marcaDoTexto(gravador.read()[1])).toBe('salva')
    })
  })

  it('"Tentar salvar agora" reenvia na hora o texto da falha que passa sozinha, com a mesma sequência', async () => {
    const { gravador, relogio, gravacoes } = comFalhaQuePassa()
    gravador.digitar(1, 'Texto')
    await relogio.avancar(3_000)
    gravador.tryAgora()
    await relogio.avancar(0)
    expect(gravacoes.map(({ sequencia }) => sequencia)).toEqual([1, 1])
  })

  it('a prova no cache recebe o texto confirmado, só no item dele, e o que chega atrasado não o troca', () => {
    const prova = { discursivas: [{ numero: 2, texto: 'Antes', sequencia: 5 }, { numero: 3, texto: 'Outro item', sequencia: 1 }] } as unknown as ProvaResponse
    const nova = provaComTextoSalvo(prova, { numero: 2, texto: 'Depois', sequencia: 6 })
    expect(nova.discursivas).toEqual([{ numero: 2, texto: 'Depois', sequencia: 6 }, { numero: 3, texto: 'Outro item', sequencia: 1 }])
    expect(provaComTextoSalvo(nova, { numero: 2, texto: 'Atrasado', sequencia: 4 }).discursivas?.[0]).toEqual({ numero: 2, texto: 'Depois', sequencia: 6 })
    expect(provaComTextoSalvo(nova, { numero: 2, texto: 'Igual', sequencia: 6 }).discursivas?.[0]).toEqual({ numero: 2, texto: 'Igual', sequencia: 6 })
    const semDiscursivas = { discursivas: undefined } as unknown as ProvaResponse
    expect(provaComTextoSalvo(semDiscursivas, { numero: 2, texto: 'x', sequencia: 1 })).toBe(semDiscursivas)
  })
})

describe('o espelho do texto que o servidor não confirmou (§7; regra 80, item 6)', () => {
  it('recebe o texto a cada segundo de pausa, antes da gravação', async () => {
    const { gravador, relogio, gravacoes } = montar()
    gravador.digitar(1, 'Texto digitado')
    await relogio.avancar(900)
    expect(textosDoEspelho()).toEqual([])
    await relogio.avancar(100)
    expect(textosDoEspelho()).toEqual([{ numero: 1, texto: 'Texto digitado', sequencia: 1 }])
    expect(gravacoes).toHaveLength(0)
  })

  it('o texto confirmado pelo servidor sai do espelho', async () => {
    const { gravador, relogio, gravacoes } = montar()
    gravador.digitar(1, 'Texto digitado')
    await relogio.avancar(2_000)
    await relogio.avancar(1_000)
    expect(gravacoes).toHaveLength(1)
    expect(textosDoEspelho()).toEqual([])
    expect(window.sessionStorage.length).toBe(0)
  })

  it('a falha que não diz se gravou deixa o texto no espelho, e a tela tenta de novo com a mesma sequência', async () => {
    const { gravador, relogio, gravacoes } = montar({
      responder: (gravacao, vez) => (vez === 1 ? Promise.reject(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) : Promise.resolve({ sequencia: gravacao.sequencia })),
    })
    gravador.digitar(1, 'Texto digitado')
    await relogio.avancar(3_000)
    expect(gravador.read()[1]?.falha).toBe('passageira')
    expect(marcaDoTexto(gravador.read()[1])).toBe('nao_salva')
    expect(textosDoEspelho()).toEqual([{ numero: 1, texto: 'Texto digitado', sequencia: 1 }])
    await relogio.avancar(3_000)
    expect(gravacoes.map(({ sequencia }) => sequencia)).toEqual([1, 1])
    expect(marcaDoTexto(gravador.read()[1])).toBe('salva')
    expect(textosDoEspelho()).toEqual([])
  })

  it.each([
    ['a atividade encerrada (`ATIVIDADE_ENCERRADA`)', new ApiError(ErrorCode.ATIVIDADE_ENCERRADA), undefined, 'encerrada'],
    ['o tempo que acabou pelo relógio do servidor (`TEMPO_ESGOTADO`)', new ApiError(ErrorCode.TEMPO_ESGOTADO), 1_000, 'tempo_acabou'],
  ] as const)('a recusa definitiva apaga o texto do espelho e nada é reenviado: %s', async (_nome, erro, limiteEmMs, falha) => {
    const { gravador, relogio, gravacoes } = montar({ responder: () => Promise.reject(erro), ...(limiteEmMs === undefined ? {} : { limiteEmMs }) })
    gravador.digitar(1, 'Texto digitado')
    await relogio.avancar(1_000)
    expect(textosDoEspelho()).toHaveLength(1)
    await relogio.avancar(2_000)
    await relogio.avancar(60_000)
    expect(gravador.read()[1]?.falha).toBe(falha)
    expect(textosDoEspelho()).toEqual([])
    expect(gravacoes).toHaveLength(1)
    // O que ficou na tela segue sendo o texto, e ele conta como não salvo: o envio não o dá por salvo.
    expect(textosNaoSalvos(gravador.read())).toBe(1)
    expect(avisoDeTextosPerdidos(gravador.read())).toContain('Vale o último texto salvo')
  })

  it('o `TEMPO_ESGOTADO` com tempo sobrando (o prazo do banco) fica no espelho e é tentado de novo', async () => {
    const { gravador, relogio, gravacoes } = montar({
      limiteEmMs: 600_000,
      responder: (gravacao, vez) => (vez === 1 ? Promise.reject(new ApiError(ErrorCode.TEMPO_ESGOTADO)) : Promise.resolve({ sequencia: gravacao.sequencia })),
    })
    gravador.digitar(1, 'Texto digitado')
    await relogio.avancar(3_000)
    expect(gravador.read()[1]?.falha).toBe('tempo_pode_ter_acabado')
    expect(textosDoEspelho()).toHaveLength(1)
    await relogio.avancar(3_000)
    expect(gravacoes).toHaveLength(2)
    expect(gravador.read()[1]?.falha).toBeUndefined()
  })

  it('a recusa do servidor por outro motivo (`ENTRADA_INVALIDA`) para a fila, e o texto novo tenta de novo', async () => {
    const { gravador, relogio, gravacoes } = montar({
      responder: (gravacao, vez) => (vez === 1 ? Promise.reject(new ApiError(ErrorCode.ENTRADA_INVALIDA)) : Promise.resolve({ sequencia: gravacao.sequencia })),
    })
    gravador.digitar(1, 'Texto')
    await relogio.avancar(3_000)
    await relogio.avancar(60_000)
    expect(gravacoes).toHaveLength(1)
    expect(gravador.read()[1]?.falha).toBe('recusada')
    gravador.digitar(1, 'Texto novo')
    await relogio.avancar(3_000)
    expect(gravacoes).toHaveLength(2)
    expect(gravador.read()[1]?.falha).toBeUndefined()
  })

  it('o F5 (gravador novo) com o mesmo aluno traz o texto de volta e o manda com a mesma sequência', async () => {
    saveTextosDoEspelho(ALUNA, ATIVIDADE, [{ numero: 1, texto: 'Texto que não chegou', sequencia: 4 }])
    const { gravador, relogio, gravacoes } = montar()
    gravador.hidratar()
    await relogio.avancar(0)
    expect(gravacoes).toEqual([{ numero: 1, texto: 'Texto que não chegou', sequencia: 4, em: 0 }])
    expect(gravador.read()[1]?.texto).toBe('Texto que não chegou')
  })

  it('o texto de outro aluno não volta, não é mandado e sai do armazenamento, também o de outra atividade', async () => {
    saveTextosDoEspelho(OUTRO_ALUNO, ATIVIDADE, [{ numero: 1, texto: 'Texto de outra pessoa', sequencia: 4 }])
    saveTextosDoEspelho(OUTRO_ALUNO, '0197a1c0-0000-7000-8000-00000000b002', [{ numero: 1, texto: 'Texto de outra pessoa em outra atividade', sequencia: 2 }])
    const { gravador, relogio, gravacoes } = montar()
    gravador.hidratar()
    await relogio.avancar(0)
    expect(gravacoes).toEqual([])
    expect(gravador.read()[1]?.texto).toBe('')
    expect(window.sessionStorage.length).toBe(0)
  })

  it('a leitura da prova com sequência igual ou maior que a do espelho vale mais que ele', async () => {
    saveTextosDoEspelho(ALUNA, ATIVIDADE, [{ numero: 1, texto: 'Cópia velha', sequencia: 4 }])
    const { gravador, relogio, gravacoes } = montar()
    gravador.adotar([{ numero: 1, texto: 'Texto do servidor', sequencia: 4 }])
    gravador.hidratar()
    await relogio.avancar(0)
    expect(gravacoes).toEqual([])
    // O texto da tela segue sendo o do servidor: a cópia velha do espelho não o troca.
    expect(gravador.read()[1]?.texto).toBe('Texto do servidor')
  })

  it('nunca vai ao `localStorage` nem à URL', async () => {
    const { gravador, relogio } = montar({ responder: () => Promise.reject(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) })
    gravador.digitar(1, 'Frase sintética única')
    await relogio.avancar(3_000)
    expect(window.localStorage.length).toBe(0)
    expect(window.sessionStorage.length).toBe(1)
    expect(window.location.href).not.toContain('Frase')
    expect(decodeURIComponent(window.location.href)).not.toContain('Frase')
  })
})

describe('duas abas: a sequência maior que o servidor devolve (RF8)', () => {
  it('relê, avisa e não diz "Resposta salva" sobre o texto desta janela; o texto seguinte daqui vence', async () => {
    const { gravador, relogio, alteradas, salvos, gravacoes } = montar({ responder: (gravacao, vez) => Promise.resolve({ sequencia: vez === 1 ? 9 : gravacao.sequencia }) })
    gravador.digitar(1, 'Texto desta janela')
    await relogio.avancar(3_000)
    expect(alteradas).toEqual([1])
    expect(salvos).toEqual([])
    expect(gravador.read()[1]).toMatchObject({ alterada: true, confirmada: 9, sequencia: 1 })
    expect(marcaDoTexto(gravador.read()[1])).not.toBe('salva')
    // A prova relida traz o texto da outra janela, que é adotado.
    gravador.adotar([{ numero: 1, texto: 'Texto da outra janela', sequencia: 9 }])
    expect(gravador.read()[1]).toMatchObject({ texto: 'Texto da outra janela', sequencia: 9, confirmada: 9, alterada: true })
    expect(marcaDoTexto(gravador.read()[1])).not.toBe('salva')
    // O próximo toque daqui sai uma acima e vence, e o aviso some.
    gravador.digitar(1, 'Texto da outra janela, e mais')
    expect(gravador.read()[1]).toMatchObject({ sequencia: 10, alterada: false })
    // A pausa de 3 s espera os 10 s da gravação anterior.
    await relogio.avancar(10_000)
    expect(gravacoes.map(({ sequencia }) => sequencia)).toEqual([1, 10])
    expect(marcaDoTexto(gravador.read()[1])).toBe('salva')
  })

  it('o texto digitado antes de a prova ser relida sai com sequência acima da que o servidor já tem, e vence', async () => {
    const { gravador, relogio, gravacoes } = montar({ responder: (gravacao, vez) => Promise.resolve({ sequencia: vez === 1 ? 9 : gravacao.sequencia }) })
    gravador.digitar(1, 'Primeiro')
    await relogio.avancar(3_000)
    expect(gravador.read()[1]).toMatchObject({ sequencia: 1, confirmada: 9, alterada: true })
    gravador.digitar(1, 'Primeiro e mais')
    expect(gravador.read()[1]?.sequencia).toBe(10)
    await relogio.avancar(10_000)
    expect(gravacoes.map(({ texto, sequencia }) => ({ texto, sequencia }))).toEqual([
      { texto: 'Primeiro', sequencia: 1 },
      { texto: 'Primeiro e mais', sequencia: 10 },
    ])
  })

  it('o aluno que digitou mais enquanto a gravação estava no ar não perde o texto: sai com sequência acima da do servidor', async () => {
    let soltar: (resposta: { sequencia: number }) => void = () => undefined
    const { gravador, relogio, gravacoes, alteradas } = montar({ responder: (_gravacao, vez) => (vez === 1 ? new Promise((resolver) => (soltar = resolver)) : Promise.resolve({ sequencia: 20 })) })
    gravador.digitar(1, 'Primeiro')
    await relogio.avancar(3_000)
    gravador.digitar(1, 'Primeiro e mais')
    soltar({ sequencia: 8 })
    await relogio.avancar(0)
    expect(alteradas).toEqual([])
    expect(gravador.read()[1]?.sequencia).toBe(9)
    await relogio.avancar(10_000)
    expect(gravacoes.at(-1)).toMatchObject({ texto: 'Primeiro e mais', sequencia: 9 })
  })
})

describe('as peças puras', () => {
  it('a recusa definitiva só vale com o relógio do servidor dizendo que o limite passou', () => {
    expect(falhaDoTexto(ErrorCode.ATIVIDADE_ENCERRADA, false, 50_000)).toBe('encerrada')
    expect(falhaDoTexto(ErrorCode.TEMPO_ESGOTADO, false, 0)).toBe('tempo_acabou')
    expect(falhaDoTexto(ErrorCode.TEMPO_ESGOTADO, false, 1)).toBe('tempo_pode_ter_acabado')
    expect(falhaDoTexto(ErrorCode.TEMPO_ESGOTADO, false, undefined)).toBe('tempo_pode_ter_acabado')
    expect(falhaDoTexto(ErrorCode.TEMPO_ESGOTADO, true, 0)).toBe('passageira')
    expect(falhaDoTexto(ErrorCode.TEXTO_ACIMA_DO_LIMITE, false, undefined)).toBe('recusada')
    expect(falhaDoTexto(ErrorCode.NAO_ENCONTRADO, false, undefined)).toBe('recusada')
    expect(falhaDoTexto(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO, false, undefined)).toBe('passageira')
  })

  it('a contagem é por pontos de código: o emoji conta 1, e o acento escrito à parte conta 2', () => {
    expect(limitarOTexto('😀'.repeat(1_501), 1_500)).toBe('😀'.repeat(1_500))
    expect(limitarOTexto('e\u0301', 1)).toBe('e')
    expect(limitarOTexto('é', 1)).toBe('é')
    expect(limitarOTexto('ação', 4)).toBe('ação')
  })

  it('o contador diz quanto falta, no singular e no plural, e que o limite chegou', () => {
    expect(textoDoContador('', 1_500)).toBe('Faltam 1.500 caracteres')
    expect(textoDoContador('a'.repeat(1_499), 1_500)).toBe('Falta 1 caractere')
    expect(textoDoContador('a'.repeat(1_500), 1_500)).toBe('Você chegou ao limite de 1.500 caracteres.')
  })

  it('em branco é o texto sem nenhum caractere além de espaço, tabulação e quebra de linha', () => {
    expect(textoEmBranco(' \t\n ')).toBe(true)
    expect(textoEmBranco(' a ')).toBe(false)
  })

  it('a marca do texto: sem resposta, salvando, não salva e salva, e a outra janela nunca é salva', () => {
    const base = { texto: 'Texto', sequencia: 2, confirmada: 2, falha: undefined, tentativas: 0, alterada: false } as const
    expect(marcaDoTexto(undefined)).toBe('sem_resposta')
    expect(marcaDoTexto({ ...base, sequencia: 3 })).toBe('salvando')
    expect(marcaDoTexto({ ...base, sequencia: 3, falha: 'passageira' })).toBe('nao_salva')
    expect(marcaDoTexto(base)).toBe('salva')
    expect(marcaDoTexto({ ...base, alterada: true })).toBe('sem_resposta')
    // Apagar tudo e o servidor confirmar o vazio é resposta salva; o item que nunca foi tocado não.
    expect(marcaDoTexto({ ...base, texto: '' })).toBe('salva')
    expect(marcaDoTexto({ ...base, texto: '', sequencia: 0, confirmada: 0 })).toBe('sem_resposta')
    // O texto que a prova trouxe sem `sequencia` (a que nunca foi confirmada por esta tela) é salvo, se não está em branco.
    expect(marcaDoTexto({ ...base, sequencia: 0, confirmada: 0 })).toBe('salva')
  })

  it('o aviso de texto perdido é só da recusa definitiva, e a conexão só da falha que passa sozinha', () => {
    const base = { texto: 'Texto', sequencia: 2, confirmada: 0, tentativas: 1, alterada: false } as const
    expect(avisoDeTextosPerdidos({ 2: { ...base, falha: 'passageira' } })).toBeUndefined()
    expect(avisoDeTextosPerdidos({ 2: { ...base, falha: 'encerrada' } })).toBe('A atividade acabou antes de o texto da questão 2 ser salvo. Vale o último texto salvo.')
    expect(avisoDeTextosPerdidos({ 2: { ...base, falha: 'encerrada' }, 4: { ...base, falha: 'tempo_acabou' } })).toBe('A atividade acabou antes de os textos das questões 2 e 4 serem salvos. Vale o último texto salvo.')
    expect(avisoDeTextosPerdidos({ 2: { ...base, sequencia: 0, falha: 'encerrada' } })).toBeUndefined()
    expect(algumTextoSemConexao({ 2: { ...base, falha: 'passageira' } })).toBe(true)
    expect(algumTextoSemConexao({ 2: { ...base, falha: 'tempo_pode_ter_acabado' } })).toBe(true)
    expect(algumTextoSemConexao({ 2: { ...base, falha: 'recusada' }, 3: { ...base, falha: undefined } })).toBe(false)
  })

  it('os textos salvos são os que o servidor confirmou, e o texto em branco que nunca foi confirmado não conta', () => {
    const base = { sequencia: 2, confirmada: 2, falha: undefined, tentativas: 0, alterada: false } as const
    expect(textosSalvos({ 2: { ...base, texto: 'Texto' }, 3: { ...base, texto: 'Outro', sequencia: 5 }, 4: { ...base, texto: '', sequencia: 0, confirmada: 0 }, 5: { ...base, texto: '', confirmada: 2 } })).toBe(2)
  })

  it('a contagem da atividade soma as discursivas com texto, e os textos não confirmados', () => {
    const lidas = [
      { numero: 4, texto: '' },
      { numero: 5, texto: 'Texto do servidor' },
    ]
    expect(contagemDosTextos(lidas, {})).toEqual({ itens: 2, respondidas: 1, naoSalvas: 0 })
    const textos = { 4: { texto: 'Agora tem', sequencia: 2, confirmada: 0, falha: undefined, tentativas: 0, alterada: false } }
    expect(contagemDosTextos(lidas, textos)).toEqual({ itens: 2, respondidas: 2, naoSalvas: 1 })
    expect(contagemDosTextos(undefined, {})).toEqual({ itens: 0, respondidas: 0, naoSalvas: 0 })
  })
})
