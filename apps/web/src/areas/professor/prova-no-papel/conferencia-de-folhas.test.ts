import { ErrorCode, type LerFolhaRequest, type MarcaGravada } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../api/client'
import { marcasConferidas } from './conferencia-de-folhas'
import type { ImagemRgba } from './leitor/imagem'
import type { QuestaoLida } from './leitor/leitor'
import type { RespostaDeLeitura } from './leitor/protocolo'
import { createLeituraDeFolhas, textoDaLinha, type FolhaDaLista } from './leitura-de-folhas'

/**
 * A conferência da dúvida e as duas leituras do `409` (prova-no-papel, 16.0; RF8 e RF11): a escolha é só do professor, só a questão que ele resolveu sai `conferida`, o recorte só mora na memória e sai quando a questão é
 * resolvida, e a troca de leitura manda `substituir`. A rede e o relógio são falsos; a leitura, a fila e a conferência são as de verdade.
 */
const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const codigo = (n: number) => `ABCDEFGHJK${String(10 + n)}`
const aluno = (n: number, nome: string): FolhaDaLista => ({ alunoId: id(100 + n), nome, situacao: 'falta', codigo: codigo(n) })
const TURMA: FolhaDaLista[] = [aluno(1, 'Ana Souza'), aluno(2, 'Bia Lima')]

const recorteDe = (marca: number): ImagemRgba => ({ largura: 2, altura: 1, pixels: new Uint8ClampedArray([marca, marca, marca, 255, marca, marca, marca, 255]) })
const letra = (posicao: number, l: 'A' | 'B' | 'C' | 'D'): QuestaoLida => ({ posicao, leitura: { resultado: 'letra', letra: l }, fracoes: [] })
const branco = (posicao: number): QuestaoLida => ({ posicao, leitura: { resultado: 'branco' }, fracoes: [] })
const duvida = (posicao: number, comRecorte = true): QuestaoLida => ({ posicao, leitura: { resultado: 'conferencia' }, fracoes: [], ...(comRecorte ? { recorte: recorteDe(posicao) } : {}) })
const lida = (cod: string, questoes: readonly QuestaoLida[]): RespostaDeLeitura => ({ tipo: 'lida', id: 1, codigo: cod, questoes })
/** Uma folha de três questões: a 2 em dúvida; a 1 e a 3 lidas. É o "duas questões" da autoconferência: sem a segunda, `conferida` em todas passaria. */
const COM_UMA_DUVIDA = [letra(1, 'A'), duvida(2), branco(3)]
const COM_DUAS_DUVIDAS = [duvida(1), letra(2, 'C'), duvida(3)]

function montar() {
  const envios: { codigo: string; corpo: LerFolhaRequest; resolver: () => void; recusar: (erro: unknown) => void }[] = []
  const leitura = createLeituraDeFolhas({
    lista: () => TURMA,
    save: (cod, corpo) =>
      new Promise<void>((resolver, recusar) => {
        envios.push({ codigo: cod, corpo, resolver, recusar })
      }),
    agendar: () => () => undefined,
    sortear: () => 0.5,
  })
  const vazio = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0))
  return { leitura, envios, vazio }
}
const textos = (leitura: ReturnType<typeof montar>['leitura']) => leitura.linhas().map((linha) => ({ ...textoDaLinha(linha) }))
const diferente = (marcas: readonly MarcaGravada[]) => new ApiError(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, marcas)
const ANTERIOR: MarcaGravada[] = [
  { posicao: 1, marca: 'D' },
  { posicao: 2, marca: 'D' },
  { posicao: 3, marca: 'D' },
]

describe('marcasConferidas: só a questão que o professor resolveu sai conferida', () => {
  it('a letra lida e o branco lido saem `conferida: false`, e a escolha do professor `conferida: true`', () => {
    expect(marcasConferidas(COM_UMA_DUVIDA, new Map([[2, 'B']]))).toEqual([
      { posicao: 1, marca: 'A', conferida: false },
      { posicao: 2, marca: 'B', conferida: true },
      { posicao: 3, marca: 'branco', conferida: false },
    ])
  })

  it('a questão em dúvida sem escolha deixa a folha sem corpo', () => {
    expect(marcasConferidas(COM_DUAS_DUVIDAS, new Map([[1, 'A']]))).toBeUndefined()
  })

  it('a escolha numa posição que não estava em dúvida não vira conferida: a leitura vale', () => {
    expect(marcasConferidas([letra(1, 'A')], new Map([[1, 'D']]))).toEqual([{ posicao: 1, marca: 'A', conferida: false }])
  })
})

describe('a conferência de uma questão', () => {
  it('a folha com dúvida mostra a questão em foco com o recorte, e nenhum PUT sai antes da escolha', () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    expect(envios).toHaveLength(0)
    expect(leitura.conferencia(codigo(1))).toMatchObject({ nome: 'Ana Souza', posicao: 2, ordem: 1, total: 1, recorte: recorteDe(2) })
  })

  it('confirmar a única dúvida sobe a folha inteira, com `conferida: true` só nela, e a linha diz "Lida"', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const desfecho = leitura.confirmar(codigo(1), 2, 'B')
    expect(envios).toHaveLength(1)
    expect(envios[0]?.codigo).toBe(codigo(1))
    expect(envios[0]?.corpo).toEqual({
      substituir: false,
      marcas: [
        { posicao: 1, marca: 'A', conferida: false },
        { posicao: 2, marca: 'B', conferida: true },
        { posicao: 3, marca: 'branco', conferida: false },
      ],
    })
    envios[0]?.resolver()
    expect(await desfecho).toBe('enviada')
    await vazio()
    expect(textos(leitura)).toEqual([{ principal: 'Lida: Ana Souza' }])
    expect(leitura.contagens()).toEqual({ lidas: 1, emConferencia: 0, naoEnviadas: 0, enviando: 0 })
  })

  it('"Anulada" é uma escolha do professor: sobe `anulada` com `conferida: true`, e "Em branco" também', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_DUAS_DUVIDAS))
    expect(await leitura.confirmar(codigo(1), 1, 'branco')).toBe('seguinte')
    const ultima = leitura.confirmar(codigo(1), 3, 'anulada')
    expect(envios[0]?.corpo.marcas).toEqual([
      { posicao: 1, marca: 'branco', conferida: true },
      { posicao: 2, marca: 'C', conferida: false },
      { posicao: 3, marca: 'anulada', conferida: true },
    ])
    envios[0]?.resolver()
    expect(await ultima).toBe('enviada')
  })

  it('duas dúvidas: a primeira confirmada não manda nada e abre a segunda, com a imagem dela, e a primeira não se confirma outra vez', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_DUAS_DUVIDAS))
    expect(leitura.conferencia(codigo(1))).toMatchObject({ posicao: 1, ordem: 1, total: 2, recorte: recorteDe(1) })
    let avisos = 0
    leitura.assinar(() => (avisos += 1))
    expect(await leitura.confirmar(codigo(1), 1, 'A')).toBe('seguinte')
    expect(envios).toHaveLength(0)
    expect(avisos).toBe(1)
    expect(leitura.conferencia(codigo(1))).toMatchObject({ posicao: 3, ordem: 2, total: 2, recorte: recorteDe(3) })
    // A primeira já foi resolvida: confirmar outra vez não a troca nem manda nada.
    expect(await leitura.confirmar(codigo(1), 1, 'D')).toBe('descartada')
    expect(envios).toHaveLength(0)
  })

  it('só a questão em foco se confirma: outra posição, folha sem dúvida e folha fora da lista não mandam nada', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_DUAS_DUVIDAS))
    expect(await leitura.confirmar(codigo(1), 3, 'A')).toBe('descartada')
    expect(await leitura.confirmar(codigo(1), 2, 'A')).toBe('descartada')
    expect(await leitura.confirmar(codigo(2), 1, 'A')).toBe('descartada')
    expect(await leitura.confirmar('ZZZZZZZZZZZZ', 1, 'A')).toBe('descartada')
    expect(envios).toHaveLength(0)
  })

  it('sem o recorte (o leitor não o mandou) nada se confirma: ninguém escolhe sem ver', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A'), duvida(2, false)]))
    expect(leitura.conferencia(codigo(1))?.recorte).toBeUndefined()
    expect(await leitura.confirmar(codigo(1), 2, 'B')).toBe('descartada')
    expect(envios).toHaveLength(0)
  })

  it('a API em 503 não grava: o desfecho é "erro", a folha continua em conferência com o recorte, e confirmar de novo manda a folha', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const primeiro = leitura.confirmar(codigo(1), 2, 'B')
    envios[0]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    expect(await primeiro).toBe('erro')
    expect(textos(leitura)).toEqual([{ principal: 'Ana Souza', detalhe: 'Confira 1 questão' }])
    expect(leitura.conferencia(codigo(1))?.recorte).toEqual(recorteDe(2))
    const segundo = leitura.confirmar(codigo(1), 2, 'C')
    expect(envios).toHaveLength(2)
    expect(envios[1]?.corpo.marcas[1]).toEqual({ posicao: 2, marca: 'C', conferida: true })
    envios[1]?.resolver()
    expect(await segundo).toBe('enviada')
  })

  it('o erro que o recuo não resolve (a recusa) também volta ao professor, e não à fila: nenhum recuo é agendado', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const desfecho = leitura.confirmar(codigo(1), 2, 'B')
    envios[0]?.recusar(new ApiError(ErrorCode.ERRO_INTERNO))
    expect(await desfecho).toBe('erro')
    expect(leitura.contagens()).toEqual({ lidas: 0, emConferencia: 1, naoEnviadas: 0, enviando: 0 })
  })

  it('a folha que deixou de ser desta prova (a lista estava velha) diz isso, sai da conferência e não recua', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const desfecho = leitura.confirmar(codigo(1), 2, 'B')
    envios[0]?.recusar(new ApiError(ErrorCode.FOLHA_NAO_E_DESTA_PROVA))
    expect(await desfecho).toBe('fora_da_prova')
    expect(leitura.linhas()[0]?.estado).toBe('fora_da_prova')
    expect(leitura.conferencia(codigo(1))).toBeUndefined()
  })

  it('depois da folha gravada não sobra nada para conferir: nem o recorte da última questão', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const desfecho = leitura.confirmar(codigo(1), 2, 'B')
    envios[0]?.resolver()
    await desfecho
    expect(leitura.conferencia(codigo(1))).toBeUndefined()
  })

  it('a folha lida de novo sem dúvida deixa a conferência: ela sobe pela fila, e já não há o que conferir', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    leitura.receber(lida(codigo(1), [letra(1, 'A'), letra(2, 'B'), branco(3)]))
    expect(leitura.conferencia(codigo(1))).toBeUndefined()
    expect(envios).toHaveLength(1)
    expect(await leitura.confirmar(codigo(1), 2, 'B')).toBe('descartada')
  })

  it('a folha lida de novo com outra dúvida recomeça a conferência: a escolha da anterior não passa para a nova', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_DUAS_DUVIDAS))
    await leitura.confirmar(codigo(1), 1, 'A')
    leitura.receber(lida(codigo(1), [duvida(1), duvida(2), branco(3)]))
    expect(leitura.conferencia(codigo(1))).toMatchObject({ posicao: 1, ordem: 1, total: 2 })
    expect(envios).toHaveLength(0)
  })

  it('o quadro da câmera que lê a folha enquanto ela é gravada não troca as marcas debaixo do PUT: nada novo entra', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const desfecho = leitura.confirmar(codigo(1), 2, 'B')
    leitura.receber(lida(codigo(1), [letra(1, 'C'), letra(2, 'C'), letra(3, 'C')]))
    expect(envios).toHaveLength(1)
    envios[0]?.resolver()
    expect(await desfecho).toBe('enviada')
    expect(envios).toHaveLength(1)
  })

  it('a leitura que acaba com o PUT no ar: o desfecho é "descartada", a linha não volta e a memória fica vazia', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const desfecho = leitura.confirmar(codigo(1), 2, 'B')
    leitura.encerrar()
    envios[0]?.resolver()
    expect(await desfecho).toBe('descartada')
    expect(leitura.linhas()).toHaveLength(0)
    expect(leitura.conferencia(codigo(1))).toBeUndefined()
  })

  it('a leitura que acaba leva o recorte da memória: a segunda pessoa na mesma aba não alcança nada da anterior', async () => {
    const { leitura } = montar()
    leitura.receber(lida(codigo(1), COM_DUAS_DUVIDAS))
    leitura.encerrar()
    expect(leitura.conferencia(codigo(1))).toBeUndefined()
    expect(await leitura.confirmar(codigo(1), 1, 'A')).toBe('descartada')
  })
})

describe('as duas leituras do 409', () => {
  it('a folha que a API recusou na confirmação vira "diferente", com a anterior da API e a nova com a escolha do professor, na posição do caderno', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const desfecho = leitura.confirmar(codigo(1), 2, 'B')
    envios[0]?.recusar(diferente(ANTERIOR))
    expect(await desfecho).toBe('diferente')
    expect(textos(leitura)).toEqual([{ principal: 'Ana Souza', detalhe: 'Esta folha já foi lida com outras marcas.' }])
    expect(leitura.duasLeituras(codigo(1))).toEqual({
      codigo: codigo(1),
      nome: 'Ana Souza',
      anterior: ANTERIOR,
      nova: [
        { posicao: 1, marca: 'A' },
        { posicao: 2, marca: 'B' },
        { posicao: 3, marca: 'branco' },
      ],
    })
    expect(leitura.conferencia(codigo(1))).toBeUndefined()
  })

  it('a folha sem dúvida que a fila mandou e a API recusou também guarda a anterior', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A'), letra(2, 'B')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    expect(leitura.duasLeituras(codigo(1))).toMatchObject({ anterior: ANTERIOR, nova: [{ posicao: 1, marca: 'A' }, { posicao: 2, marca: 'B' }] })
  })

  it('sem as marcas no envelope (a API não as mandou), a tela não mostra o que não sabe: a linha diz "outras marcas" e não há duas leituras', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(new ApiError(ErrorCode.LEITURA_DIFERENTE))
    await vazio()
    expect(leitura.linhas()[0]?.estado).toBe('diferente')
    expect(leitura.duasLeituras(codigo(1))).toBeUndefined()
  })

  it('"Usar a nova" manda as mesmas marcas com `substituir: true`, e a linha fica "Lida" mesmo quando outra folha mexe na fila depois', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A'), letra(2, 'B')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    const troca = leitura.usarANova(codigo(1))
    expect(envios).toHaveLength(2)
    expect(envios[1]?.codigo).toBe(codigo(1))
    expect(envios[1]?.corpo).toEqual({
      substituir: true,
      marcas: [
        { posicao: 1, marca: 'A', conferida: false },
        { posicao: 2, marca: 'B', conferida: false },
      ],
    })
    envios[1]?.resolver()
    expect(await troca).toBe('enviada')
    expect(textos(leitura)).toEqual([{ principal: 'Lida: Ana Souza' }])
    // A fila ainda lembraria o `diferente`: uma folha qualquer que mude de estado não pode devolver a linha dela ao "outras marcas".
    leitura.receber(lida(codigo(2), [letra(1, 'C')]))
    envios[2]?.resolver()
    await vazio()
    expect(leitura.linhas().find((linha) => linha.codigo === codigo(1))?.estado).toBe('lida')
    expect(leitura.duasLeituras(codigo(1))).toBeUndefined()
  })

  it('"Usar a nova" depois da conferência manda a folha conferida: `conferida: true` só na questão que o professor resolveu', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const confirmacao = leitura.confirmar(codigo(1), 2, 'B')
    envios[0]?.recusar(diferente(ANTERIOR))
    await confirmacao
    const troca = leitura.usarANova(codigo(1))
    expect(envios[1]?.corpo).toEqual({ substituir: true, marcas: envios[0]?.corpo.marcas })
    expect(envios[1]?.corpo.marcas.map((marca) => marca.conferida)).toEqual([false, true, false])
    envios[1]?.resolver()
    expect(await troca).toBe('enviada')
  })

  it('"Usar a nova" que falha não grava: o desfecho é "erro", as duas leituras continuam à vista e dá para tentar de novo', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    const primeira = leitura.usarANova(codigo(1))
    envios[1]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    expect(await primeira).toBe('erro')
    expect(leitura.linhas()[0]?.estado).toBe('diferente')
    expect(leitura.duasLeituras(codigo(1))).toBeDefined()
    const segunda = leitura.usarANova(codigo(1))
    expect(envios).toHaveLength(3)
    envios[2]?.resolver()
    expect(await segunda).toBe('enviada')
  })

  it('duas trocas ao mesmo tempo: a segunda espera, e só um PUT sai', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    const primeira = leitura.usarANova(codigo(1))
    expect(await leitura.usarANova(codigo(1))).toBe('descartada')
    expect(envios).toHaveLength(2)
    envios[1]?.resolver()
    await primeira
  })

  it('"Ficar com a anterior" não manda nada: a linha diz que a anterior ficou, conta como lida, e a mesma foto de novo não reabre a pergunta', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A'), letra(2, 'B')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    leitura.ficarComAAnterior(codigo(1))
    expect(envios).toHaveLength(1)
    expect(textos(leitura)).toEqual([{ principal: 'Leitura anterior mantida: Ana Souza' }])
    expect(leitura.contagens()).toEqual({ lidas: 1, emConferencia: 0, naoEnviadas: 0, enviando: 0 })
    expect(leitura.duasLeituras(codigo(1))).toBeUndefined()
    leitura.receber(lida(codigo(1), [letra(1, 'A'), letra(2, 'B')]))
    await vazio()
    expect(envios).toHaveLength(1)
    expect(leitura.linhas()[0]?.estado).toBe('mantida')
  })

  it('a folha que não está "diferente" não troca nem mantém nada', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    expect(await leitura.usarANova(codigo(1))).toBe('descartada')
    leitura.ficarComAAnterior(codigo(1))
    expect(leitura.linhas()[0]?.estado).toBe('conferir')
    expect(envios).toHaveLength(0)
  })

  it('a leitura que acaba leva as duas leituras da memória, e a troca que estava no ar não marca nada', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    const troca = leitura.usarANova(codigo(1))
    leitura.encerrar()
    envios[1]?.resolver()
    expect(await troca).toBe('descartada')
    expect(leitura.linhas()).toHaveLength(0)
    expect(leitura.duasLeituras(codigo(1))).toBeUndefined()
  })
})

describe('as bordas da troca e da conferência', () => {
  it('só a folha que está "diferente" troca: com outra folha "diferente" na tela, a que está "Lida" não manda nada', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    leitura.receber(lida(codigo(2), [letra(1, 'B')]))
    envios[1]?.resolver()
    await vazio()
    expect(leitura.linhas().map((linha) => linha.estado).sort()).toEqual(['diferente', 'lida'])
    expect(await leitura.usarANova(codigo(2))).toBe('descartada')
    leitura.ficarComAAnterior(codigo(2))
    expect(envios).toHaveLength(2)
    expect(leitura.linhas().find((linha) => linha.codigo === codigo(2))?.estado).toBe('lida')
  })

  it('a folha "diferente" lida de novo com outras marcas e gravada deixa de ter duas leituras: a pergunta antiga não volta', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    expect(leitura.duasLeituras(codigo(1))).toBeDefined()
    leitura.receber(lida(codigo(1), [letra(1, 'B')]))
    expect(envios).toHaveLength(2)
    envios[1]?.resolver()
    await vazio()
    expect(leitura.linhas()[0]?.estado).toBe('lida')
    expect(leitura.duasLeituras(codigo(1))).toBeUndefined()
  })

  it('"Usar a nova" com a folha que deixou de ser desta prova: a linha diz isso, e as duas leituras saem', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    const troca = leitura.usarANova(codigo(1))
    envios[1]?.recusar(new ApiError(ErrorCode.FOLHA_NAO_E_DESTA_PROVA))
    expect(await troca).toBe('fora_da_prova')
    expect(leitura.linhas()[0]?.estado).toBe('fora_da_prova')
    expect(leitura.duasLeituras(codigo(1))).toBeUndefined()
  })

  it('a leitura que acaba com a troca no ar e a API em 503: o desfecho é "descartada", e não "erro"', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    envios[0]?.recusar(diferente(ANTERIOR))
    await vazio()
    const troca = leitura.usarANova(codigo(1))
    leitura.encerrar()
    envios[1]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    expect(await troca).toBe('descartada')
    expect(leitura.linhas()).toHaveLength(0)
  })

  it('a leitura que acaba com a confirmação no ar e a API em 409 ou em 503: "descartada", e a linha não volta', async () => {
    for (const erro of [diferente(ANTERIOR), new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)]) {
      const { leitura, envios } = montar()
      leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
      const desfecho = leitura.confirmar(codigo(1), 2, 'B')
      leitura.encerrar()
      envios[0]?.recusar(erro)
      expect(await desfecho).toBe('descartada')
      expect(leitura.linhas()).toHaveLength(0)
      expect(leitura.duasLeituras(codigo(1))).toBeUndefined()
    }
  })

  it('duas confirmações seguidas da última dúvida (o duplo clique): um PUT só, e a segunda é descartada', async () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), COM_UMA_DUVIDA))
    const primeira = leitura.confirmar(codigo(1), 2, 'B')
    expect(await leitura.confirmar(codigo(1), 2, 'C')).toBe('descartada')
    expect(envios).toHaveLength(1)
    expect(envios[0]?.corpo.marcas[1]).toEqual({ posicao: 2, marca: 'B', conferida: true })
    envios[0]?.resolver()
    expect(await primeira).toBe('enviada')
  })

  it('a folha em conferência lida de novo, com as mesmas dúvidas, recomeça: a escolha da anterior sai e a primeira dúvida volta ao foco', async () => {
    const { leitura } = montar()
    leitura.receber(lida(codigo(1), COM_DUAS_DUVIDAS))
    await leitura.confirmar(codigo(1), 1, 'A')
    expect(leitura.conferencia(codigo(1))?.posicao).toBe(3)
    leitura.receber(lida(codigo(1), [duvida(1), letra(2, 'D'), duvida(3)]))
    expect(leitura.conferencia(codigo(1))).toMatchObject({ posicao: 1, ordem: 1, total: 2 })
    expect(await leitura.confirmar(codigo(1), 3, 'A')).toBe('descartada')
  })
})
