import { loteApresentadoSchema, type OrigemDaCorrecao, type QuestaoObjetiva } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { ANULADA, corrigirTentativa, type RespostasDaTentativa } from '@educa/core'
import { alunosQueMudaram, discursivasApresentadas, discursivasDoLote, loteApresentado, marcaDoApresentado, questoesRecorrigidas, recorrecaoApresentada, resumoDoLote, semLancamento, ultimaCorrecaoDaQuestao, type CorrecaoDoLote, type DadosDoLote } from './lote.js'

const MATERIAL = '018f4e2a-7b1c-7d3e-9a4b-0123456789ab'
const ANA = '018f4e2a-7b1c-7d3e-9a4b-00000000000a'
const BIA = '018f4e2a-7b1c-7d3e-9a4b-00000000000b'
const CAIO = '018f4e2a-7b1c-7d3e-9a4b-00000000000c'

function questao(gabarito: number, codigo: string | null): QuestaoObjetiva {
  return { enunciado: 'Enunciado sintético', alternativas: ['a', 'b', 'c', 'd'], gabarito, habilidade: codigo === null ? null : { codigo, descricao: `Habilidade ${codigo}` }, citacao: { materialId: MATERIAL, pagina: 1, trecho: 'trecho' }, explicacao: 'explicação' }
}

const QUESTOES = [questao(0, 'QUI.EM.05'), questao(1, 'QUI.EM.05'), questao(2, 'QUI.EM.06')]

function dados(tentativas: Record<string, (number | typeof ANULADA | null)[]>, destaques: Record<string, CorrecaoDoLote['destaques']> = {}, alunosDaTurma = 5): DadosDoLote {
  const respostas = new Map<string, RespostasDaTentativa>(
    Object.entries(tentativas).map(([alunoId, marcadas]) => [alunoId, new Map(marcadas.flatMap((alternativa, indice) => (alternativa === null ? [] : [[indice + 1, alternativa] as const])))]),
  )
  const correcoes = [...respostas].map(([alunoId, marcadas]) => ({ alunoId, ...corrigirTentativa(QUESTOES, marcadas), destaques: destaques[alunoId] ?? [], destaqueAbertoEm: null }))
  return { questoes: QUESTOES, alunosDaTurma, correcoes, respostas }
}

describe('resumo do lote com questão sem habilidade (classificacao-bncc, 10.0)', () => {
  it('a linha sem habilidade soma as questões de todos os alunos, vem na ordem em que aparece na atividade e não toca a de nenhum código', () => {
    const questoes = [questao(0, 'EM13CNT101'), questao(1, null), questao(2, null)]
    const respostas = new Map<string, RespostasDaTentativa>([
      [ANA, new Map([[1, 0], [2, 1], [3, 2]])],
      [BIA, new Map([[1, 3], [2, 1], [3, 0]])],
    ])
    const correcoes = [...respostas].map(([alunoId, marcadas]) => ({ alunoId, ...corrigirTentativa(questoes, marcadas), destaques: [], destaqueAbertoEm: null }))
    const resumo = resumoDoLote({ questoes, alunosDaTurma: 2, correcoes, respostas })
    expect(resumo.porHabilidade).toEqual([
      { habilidade: questoes[0]?.habilidade, acertos: 1, total: 2 },
      { habilidade: null, acertos: 3, total: 4 },
    ])
    expect(resumo.porQuestao.map((linha) => linha.habilidade?.codigo ?? null)).toEqual(['EM13CNT101', null, null])
  })
})

describe('a ordem da linha sem habilidade no resumo do lote (correção 2026-11-20-leitura-de-habilidade-nula)', () => {
  it('segue a ordem da atividade, e não vai para o fim: com a questão 1 sem habilidade, ela vem primeiro', () => {
    const questoes = [questao(0, null), questao(1, 'EM13CNT101'), questao(2, 'EM13CNT102')]
    const respostas = new Map<string, RespostasDaTentativa>([[ANA, new Map([[1, 0], [2, 1], [3, 3]])]])
    const correcoes = [...respostas].map(([alunoId, marcadas]) => ({ alunoId, ...corrigirTentativa(questoes, marcadas), destaques: [], destaqueAbertoEm: null }))
    const resumo = resumoDoLote({ questoes, alunosDaTurma: 1, correcoes, respostas })
    expect(resumo.porHabilidade.map((linha) => [linha.habilidade?.codigo ?? null, linha.acertos, linha.total])).toEqual([[null, 1, 1], ['EM13CNT101', 1, 1], ['EM13CNT102', 0, 1]])
  })
})

describe('resumo do lote', () => {
  const lote = dados({ [ANA]: [0, 1, 2], [BIA]: [0, 3, null], [CAIO]: [null, null, null] })

  it('soma os corrigidos, a média de questões acertadas, a distribuição por contagem de acertos e o acerto por habilidade', () => {
    const resumo = resumoDoLote(lote)
    expect(resumo).toMatchObject({ alunosDaTurma: 5, corrigidos: 3, questoes: 3, mediaDeAcertos: 1.33 })
    expect(resumo.distribuicao).toEqual([
      { de: 0, ate: 0, alunos: 1 },
      { de: 1, ate: 1, alunos: 1 },
      { de: 2, ate: 2, alunos: 0 },
      { de: 3, ate: 3, alunos: 1 },
    ])
    expect(resumo.porHabilidade).toEqual([
      { habilidade: { codigo: 'QUI.EM.05', descricao: 'Habilidade QUI.EM.05' }, acertos: 3, total: 6 },
      { habilidade: { codigo: 'QUI.EM.06', descricao: 'Habilidade QUI.EM.06' }, acertos: 1, total: 3 },
    ])
  })

  it('por questão: quantos marcaram cada alternativa, quantos acertaram e quantos deixaram em branco', () => {
    expect(resumoDoLote(lote).porQuestao).toEqual([
      { numero: 1, habilidade: QUESTOES[0]?.habilidade, gabarito: 0, acertos: 2, porAlternativa: [2, 0, 0, 0], emBranco: 1, quaseTodosAcertaram: false },
      { numero: 2, habilidade: QUESTOES[1]?.habilidade, gabarito: 1, acertos: 1, porAlternativa: [0, 1, 0, 1], emBranco: 1, quaseTodosAcertaram: false },
      { numero: 3, habilidade: QUESTOES[2]?.habilidade, gabarito: 2, acertos: 1, porAlternativa: [0, 0, 1, 0], emBranco: 2, quaseTodosAcertaram: false },
    ])
  })

  it('o resumo só tem número somado: nenhum id de aluno, nenhum nome, nenhuma nota', () => {
    const texto = JSON.stringify(resumoDoLote(lote))
    for (const proibido of [ANA, BIA, CAIO, 'nota', 'conceito', 'pontuacao', 'nome']) expect(texto).not.toContain(proibido)
  })

  it('lote sem correção nenhuma tem média zero e a distribuição zerada', () => {
    const vazio = resumoDoLote(dados({}))
    expect(vazio).toMatchObject({ corrigidos: 0, mediaDeAcertos: 0, porHabilidade: [] })
    expect(vazio.distribuicao.every((faixa) => faixa.alunos === 0)).toBe(true)
  })
})

describe('a questão que quase todos acertaram, no relatório por questão (D88; RF1)', () => {
  const ALUNOS = Array.from({ length: 10 }, (_, indice) => `018f4e2a-7b1c-7d3e-9a4b-0000000001${String(indice).padStart(2, '0')}`)
  /** Dez corrigidos: todos acertam as questões 1 e 2 (gabaritos 0 e 1); na 3 (gabarito 2), `acertamNa3` acertam e os outros erram. */
  const lote = (acertamNa3: number, corrigidos = 10) =>
    dados(Object.fromEntries(ALUNOS.slice(0, corrigidos).map((id, indice) => [id, [0, 1, indice < acertamNa3 ? 2 : 3]])))
  const quase = (resumo: ReturnType<typeof resumoDoLote>) => resumo.porQuestao.map((questao) => questao.quaseTodosAcertaram)

  it('9 de 10 corrigidos acertaram: a questão ganha o fato; 8 de 10: não; as que todos acertaram, sim', () => {
    expect(quase(resumoDoLote(lote(9)))).toEqual([true, true, true])
    expect(quase(resumoDoLote(lote(8)))).toEqual([true, true, false])
  })

  it('com menos de 5 corrigidos nenhuma questão ganha o fato, ainda que todos tenham acertado (4 de 4)', () => {
    expect(quase(resumoDoLote(lote(4, 4)))).toEqual([false, false, false])
    expect(quase(resumoDoLote(lote(5, 5)))).toEqual([true, true, true])
  })

  it('é o corrigido que conta, e não a turma: 9 acertos em 10 corrigidos de uma turma de 40 são "quase todos"', () => {
    expect(quase(resumoDoLote({ ...lote(9), alunosDaTurma: 40 }))).toEqual([true, true, true])
  })

  it('o `apresentado` traz o mesmo valor que o resumo, e a marca muda quando a questão deixa de ser "quase todos"', () => {
    const [com, sem] = [lote(9), lote(8)]
    expect(loteApresentado(com).resumo.porQuestao.map((questao) => questao.quaseTodosAcertaram)).toEqual([true, true, true])
    expect(loteApresentado(sem).resumo).toEqual(resumoDoLote(sem))
    expect(marcaDoApresentado(loteApresentado(com))).not.toBe(marcaDoApresentado(loteApresentado(sem)))
    expect(loteApresentadoSchema.safeParse(loteApresentado(com)).success).toBe(true)
  })

  it('o fato é da questão: nenhum aluno entra nos destaques por ele, e o apresentado não leva id de nenhum dos dez alunos do lote', () => {
    const apresentado = loteApresentado(lote(9))
    expect(apresentado.destaques).toEqual([])
    const texto = JSON.stringify(apresentado)
    for (const alunoId of ALUNOS) expect(texto).not.toContain(alunoId)
  })
})

describe('o que a validação guarda como apresentado', () => {
  const lote = dados({ [CAIO]: [null, null, null], [ANA]: [0, 1, 2], [BIA]: [3, 3, 3] }, { [CAIO]: ['em_branco'], [BIA]: ['fora_do_historico', 'padrao_de_erro'] })

  it('leva o resumo e só os destacados, com o id e os motivos, em ordem de id, e passa no schema estrito do contrato', () => {
    const apresentado = loteApresentado(lote)
    expect(apresentado.destaques).toEqual([
      { alunoId: BIA, motivos: ['fora_do_historico', 'padrao_de_erro'] },
      { alunoId: CAIO, motivos: ['em_branco'] },
    ])
    expect(apresentado.resumo).toEqual(resumoDoLote(lote))
    expect(loteApresentadoSchema.safeParse(apresentado).success).toBe(true)
  })

  it('a marca é a mesma para o mesmo lote e muda quando um número, um destaque ou o tamanho da turma muda', () => {
    const marca = marcaDoApresentado(loteApresentado(lote))
    expect(marcaDoApresentado(loteApresentado(dados({ [CAIO]: [null, null, null], [ANA]: [0, 1, 2], [BIA]: [3, 3, 3] }, { [CAIO]: ['em_branco'], [BIA]: ['fora_do_historico', 'padrao_de_erro'] })))).toBe(marca)
    expect(marcaDoApresentado(loteApresentado(dados({ [CAIO]: [null, null, null], [ANA]: [0, 1, 3], [BIA]: [3, 3, 3] }, { [CAIO]: ['em_branco'], [BIA]: ['fora_do_historico', 'padrao_de_erro'] })))).not.toBe(marca)
    expect(marcaDoApresentado(loteApresentado(dados({ [CAIO]: [null, null, null], [ANA]: [0, 1, 2], [BIA]: [3, 3, 3] }, { [CAIO]: ['em_branco'] })))).not.toBe(marca)
    expect(marcaDoApresentado(loteApresentado(dados({ [CAIO]: [null, null, null], [ANA]: [0, 1, 2], [BIA]: [3, 3, 3] }, { [CAIO]: ['em_branco'], [BIA]: ['fora_do_historico', 'padrao_de_erro'] }, 6)))).not.toBe(marca)
  })

  it('abrir um destaque não muda a marca: o que foi apresentado é o mesmo', () => {
    const aberto: DadosDoLote = { ...lote, correcoes: lote.correcoes.map((correcao) => ({ ...correcao, destaqueAbertoEm: new Date('2026-10-04T10:00:00Z') })) }
    expect(marcaDoApresentado(loteApresentado(aberto))).toBe(marcaDoApresentado(loteApresentado(lote)))
  })
})

describe('a marca de que a coluna "Saiu da aba" foi mostrada (D70, D88)', () => {
  const lote = dados({ [ANA]: [0, 1, 2], [BIA]: [3, 3, 3] })

  it('no lote da avaliativa o apresentado leva `saidaDaAbaMostrada: true`, e nenhuma contagem; sem ela, o campo não existe', () => {
    const comColuna = loteApresentado({ ...lote, saidaDaAbaMostrada: true })
    expect(loteApresentadoSchema.parse(comColuna).saidaDaAbaMostrada).toBe(true)
    expect(JSON.stringify(comColuna)).not.toMatch(/saidas/i)
    for (const semColuna of [loteApresentado(lote), loteApresentado({ ...lote, saidaDaAbaMostrada: false })]) {
      expect(Object.keys(semColuna).sort()).toEqual(['destaques', 'resumo'])
    }
    // A marca entra na do que foi apresentado: a leitura de quem não viu a coluna não vale para a aprovação de quem a viu.
    expect(marcaDoApresentado(comColuna)).not.toBe(marcaDoApresentado(loteApresentado(lote)))
  })
})

describe('a prova no papel no lote (prova-no-papel, 7.0; RF15, RF16)', () => {
  const lida: OrigemDaCorrecao = { leitura: true, conferidas: [], manual: false }
  const conferida: OrigemDaCorrecao = { leitura: true, conferidas: [2], manual: false }
  const manual: OrigemDaCorrecao = { leitura: false, conferidas: [], manual: true }

  it('a anulada conta em `anuladas` na questão dela, fora do `emBranco` e da alternativa; o branco, ao lado, continua branco', () => {
    // Ana anula a questão 2; Bia a deixa em branco; Caio marca a alternativa 3.
    const lote = dados({ [ANA]: [0, ANULADA, 2], [BIA]: [0, null, 2], [CAIO]: [0, 3, 2] })
    expect(resumoDoLote(lote).porQuestao[1]).toEqual({ numero: 2, habilidade: QUESTOES[1]?.habilidade, gabarito: 1, acertos: 0, porAlternativa: [0, 0, 0, 1], emBranco: 1, anuladas: 1, quaseTodosAcertaram: false })
    // A questão sem nenhuma anulada não leva o campo: o lote online e o gravado antes da F6b ficam como eram.
    expect(resumoDoLote(lote).porQuestao[0]).toEqual({ numero: 1, habilidade: QUESTOES[0]?.habilidade, gabarito: 0, acertos: 3, porAlternativa: [3, 0, 0, 0], emBranco: 0, quaseTodosAcertaram: false })
  })

  it('a anulada vale erro na correção: o acerto da turma e a distribuição não a contam', () => {
    const resumo = resumoDoLote(dados({ [ANA]: [0, ANULADA, 2], [BIA]: [0, 1, 2] }))
    expect(resumo.distribuicao).toEqual([
      { de: 0, ate: 0, alunos: 0 },
      { de: 1, ate: 1, alunos: 0 },
      { de: 2, ate: 2, alunos: 1 },
      { de: 3, ate: 3, alunos: 1 },
    ])
    expect(resumo.porQuestao.map((linha) => linha.acertos)).toEqual([2, 1, 2])
  })

  it('as três contagens da origem não se sobrepõem, valem para cada aluno corrigido, saem com valores diferentes entre si e passam no schema estrito do contrato', () => {
    // Três lidas, duas conferidas e uma lançada à mão: trocar uma contagem pela outra não passa despercebido.
    const ids = [ANA, BIA, CAIO, '018f4e2a-7b1c-7d3e-9a4b-00000000000d', '018f4e2a-7b1c-7d3e-9a4b-00000000000e', '018f4e2a-7b1c-7d3e-9a4b-00000000000f']
    const lote = dados(Object.fromEntries(ids.map((id) => [id, [0, 1, 2]])))
    const origens = new Map<string, OrigemDaCorrecao>(ids.map((id, indice) => [id, [lida, lida, lida, conferida, conferida, manual][indice] ?? lida]))
    const apresentado = loteApresentado({ ...lote, origens })
    expect(apresentado.origemDasRespostas).toEqual({ lidas: 3, conferidas: 2, manuais: 1 })
    expect(loteApresentadoSchema.safeParse(apresentado).success).toBe(true)
  })

  it('a conferida na questão que o aluno também lançou à mão conta uma vez só, como lançada à mão', () => {
    const origens = new Map<string, OrigemDaCorrecao>([[ANA, { leitura: true, conferidas: [1], manual: true }]])
    expect(loteApresentado({ ...dados({ [ANA]: [0, 1, 2] }), origens }).origemDasRespostas).toEqual({ lidas: 0, conferidas: 0, manuais: 1 })
  })

  it('o aluno corrigido sem origem não entra em contagem nenhuma', () => {
    expect(loteApresentado({ ...dados({ [ANA]: [0, 1, 2], [BIA]: [0, 1, 2] }), origens: new Map([[ANA, lida]]) }).origemDasRespostas).toEqual({ lidas: 1, conferidas: 0, manuais: 0 })
  })

  it('o lote online não leva a origem, e o que a validação anterior à F6b gravou, sem ela, continua válido; a marca muda quando a contagem muda', () => {
    const online = loteApresentado(dados({ [ANA]: [0, 1, 2] }))
    expect(Object.keys(online)).not.toContain('origemDasRespostas')
    expect(loteApresentadoSchema.safeParse(online).success).toBe(true)
    const lote = dados({ [ANA]: [0, 1, 2], [BIA]: [0, 1, 2] })
    const comLida = marcaDoApresentado(loteApresentado({ ...lote, origens: new Map([[ANA, lida], [BIA, lida]]) }))
    expect(marcaDoApresentado(loteApresentado({ ...lote, origens: new Map([[ANA, lida], [BIA, manual]]) }))).not.toBe(comLida)
    expect(comLida).not.toBe(marcaDoApresentado(online))
  })

  it('o registro não leva aluno nem professor na origem: só três números', () => {
    const apresentado = loteApresentado({ ...dados({ [ANA]: [0, 1, 2] }), origens: new Map([[ANA, conferida]]) })
    expect(Object.keys(apresentado.origemDasRespostas ?? {}).sort()).toEqual(['conferidas', 'lidas', 'manuais'])
    expect(JSON.stringify(apresentado.origemDasRespostas)).not.toContain(ANA)
  })
})

describe('a recorreção do lote (correcao-e-atencao, 5.0)', () => {
  const TRANSFERIDO = '018f4e2a-7b1c-7d3e-9a4b-00000000000e'

  it('as questões recorrigidas são as que o gabarito do lote muda contra o de base, em ordem de número, com a alternativa de antes e a de agora', () => {
    expect(questoesRecorrigidas([0, 1, 2, 3, 0], [0, 2, 2, 3, 1])).toEqual([{ numero: 2, de: 1, para: 2 }, { numero: 5, de: 0, para: 1 }])
    // A questão corrigida e devolvida à alternativa de base não aparece, e o lote no gabarito de base não tem recorreção nenhuma.
    expect(questoesRecorrigidas([0, 1, 2], [0, 1, 2])).toEqual([])
    // A questão que a base não tem (gabarito de tamanhos diferentes) não entra: não há "de".
    expect(questoesRecorrigidas([0, 1], [0, 1, 3])).toEqual([])
  })

  it('quem mudou é quem tem correção nos dois lotes e acertos diferentes; só os acertos contam, na ordem do lote novo', () => {
    // O aluno transferido depois da aprovação está só no aprovado: não tem correção no recorrigido, e não entra na lista.
    const aprovado = [{ alunoId: ANA, acertos: 4, total: 5 }, { alunoId: BIA, acertos: 5, total: 5 }, { alunoId: CAIO, acertos: 3, total: 5 }, { alunoId: TRANSFERIDO, acertos: 2, total: 5 }]
    const recorrigido = [
      { alunoId: ANA, nome: 'Ana', acertos: 5, total: 5 },
      { alunoId: BIA, nome: 'Bia', acertos: 5, total: 5 },
      { alunoId: CAIO, nome: 'Caio', acertos: 2, total: 5 },
      { alunoId: '018f4e2a-7b1c-7d3e-9a4b-00000000000d', nome: 'Davi', acertos: 1, total: 5 },
    ]
    expect(alunosQueMudaram(aprovado, recorrigido)).toEqual([
      { alunoId: ANA, nome: 'Ana', antes: { acertos: 4, total: 5 }, agora: { acertos: 5, total: 5 } },
      { alunoId: CAIO, nome: 'Caio', antes: { acertos: 3, total: 5 }, agora: { acertos: 2, total: 5 } },
    ])
  })

  it('o que o registro guarda da recorreção são as questões, o lote que substitui e a contagem de quem mudou: nunca quem nem os acertos', () => {
    const questoes = [{ numero: 2, de: 1, para: 2 }]
    const mudou = { alunoId: ANA, nome: 'Ana', antes: { acertos: 4, total: 5 }, agora: { acertos: 5, total: 5 } }
    expect(recorrecaoApresentada({ questoes, substituicao: { substitui: BIA, alunosQueMudaram: [mudou, { ...mudou, alunoId: CAIO }] } })).toEqual({ questoes, substitui: BIA, mudaram: 2 })
    // Sem aprovado a substituir, só as questões.
    expect(recorrecaoApresentada({ questoes })).toEqual({ questoes })
  })

  it('a última correção da questão para a alternativa é a mais nova que a deixou lá, e a alternativa nunca gravada não tem autor', () => {
    const correcoes = [
      { questao: 2, alternativa: 2, nome: 'Primeira' },
      { questao: 3, alternativa: 2, nome: 'Outra questão' },
      { questao: 2, alternativa: 3, nome: 'Outra alternativa' },
      { questao: 2, alternativa: 2, nome: 'Última' },
    ]
    expect(ultimaCorrecaoDaQuestao(correcoes, 2, 2)?.nome).toBe('Última')
    expect(ultimaCorrecaoDaQuestao(correcoes, 3, 2)?.nome).toBe('Outra questão')
    expect(ultimaCorrecaoDaQuestao(correcoes, 2, 3)?.nome).toBe('Outra alternativa')
    expect(ultimaCorrecaoDaQuestao(correcoes, 2, 0)).toBeUndefined()
  })

  it('o apresentado leva a recorreção só quando ela existe, em contagem, e a marca muda com ela; o lote sem recorreção continua como era', () => {
    const lote = dados({ [ANA]: [0, 1, 2] })
    const semRecorrecao = loteApresentado(lote)
    expect(Object.keys(semRecorrecao)).not.toContain('recorrecao')
    const recorrecao = { questoes: [{ numero: 2, de: 0, para: 1 }], substitui: '018f4e2a-7b1c-7d3e-9a4b-0000000000aa', mudaram: 1 }
    const comRecorrecao = loteApresentado({ ...lote, recorrecao })
    expect(comRecorrecao.recorrecao).toEqual(recorrecao)
    expect(loteApresentadoSchema.safeParse(comRecorrecao).success).toBe(true)
    expect(marcaDoApresentado(comRecorrecao)).not.toBe(marcaDoApresentado(semRecorrecao))
    expect(JSON.stringify(comRecorrecao.recorrecao)).not.toContain(ANA)
  })
})

describe('as discursivas do lote (discursiva-e-redacao, 8.0; RF15; D56)', () => {
  const MENOR = '018f4e2a-7b1c-7d3e-9a4b-000000000001'
  const MAIOR = '018f4e2a-7b1c-7d3e-9a4b-000000000fff'
  const base = {
    alunosDoLote: [ANA, BIA, CAIO],
    discursivas: 2,
    escritas: [{ alunoId: ANA, numero: 4 }, { alunoId: ANA, numero: 5 }, { alunoId: BIA, numero: 4 }],
    ultimas: [{ alunoId: ANA, numero: 4, cega: true, corrigidaPor: MAIOR, emBranco: false }, { alunoId: ANA, numero: 5, cega: true, corrigidaPor: MENOR, emBranco: false }, { alunoId: BIA, numero: 4, cega: true, corrigidaPor: MAIOR, emBranco: false }],
    nomes: new Map([[MAIOR, 'Professora Maior'], [MENOR, 'Professor Menor']]),
  }

  it('corrigidas são as escritas com correção, em branco é o que ninguém escreveu, e quem corrigiu vem uma vez, em ordem de id, com o nome', () => {
    expect(discursivasDoLote(base)).toEqual({ corrigidas: 3, emBranco: 3, cega: true, corrigidasPor: [{ id: MENOR, nome: 'Professor Menor' }, { id: MAIOR, nome: 'Professora Maior' }] })
  })

  it('a escrita sem correção não conta como corrigida, e a correção de uma resposta em branco (só devolutiva) não a torna corrigida', () => {
    const resultado = discursivasDoLote({ ...base, ultimas: [{ alunoId: ANA, numero: 4, cega: true, corrigidaPor: MAIOR, emBranco: false }, { alunoId: CAIO, numero: 4, cega: true, corrigidaPor: MAIOR, emBranco: false }] })
    expect(resultado.corrigidas).toBe(1)
    expect(resultado.emBranco).toBe(3)
  })

  it('a escrita de quem não é do lote não conta em nenhuma: nem corrigida, nem para tirar uma em branco', () => {
    const DANI = '018f4e2a-7b1c-7d3e-9a4b-00000000000d'
    const resultado = discursivasDoLote({
      ...base,
      escritas: [...base.escritas, { alunoId: DANI, numero: 4 }, { alunoId: DANI, numero: 5 }],
      ultimas: [...base.ultimas, { alunoId: DANI, numero: 4, cega: true, corrigidaPor: MAIOR, emBranco: false }],
    })
    expect(resultado).toMatchObject({ corrigidas: 3, emBranco: 3 })
  })

  it('`cega` só é verdadeira com toda correção às cegas, e sem nenhuma correção é falsa', () => {
    expect(discursivasDoLote({ ...base, ultimas: base.ultimas.map((ultima, indice) => (indice === 1 ? { ...ultima, cega: false } : ultima)) }).cega).toBe(false)
    expect(discursivasDoLote({ ...base, ultimas: [] }).cega).toBe(false)
  })

  it('na prova no papel (sem texto), corrigidas são os lançamentos do lote com níveis e em branco os sem níveis: o que não foi lançado não entra, e o de quem não é do lote também não', () => {
    const DANI = '018f4e2a-7b1c-7d3e-9a4b-00000000000d'
    const lancamento = (alunoId: string, numero: number, emBranco: boolean) => ({ alunoId, numero, cega: false, corrigidaPor: MAIOR, emBranco })
    const resultado = discursivasDoLote({
      ...base,
      escritas: undefined,
      ultimas: [lancamento(ANA, 4, false), lancamento(ANA, 5, false), lancamento(BIA, 4, true), lancamento(DANI, 4, false), lancamento(DANI, 5, true)],
    })
    // Três alunos do lote e duas discursivas: seis respostas, três lançadas (duas com níveis, uma em branco) e três por lançar.
    expect(resultado).toEqual({ corrigidas: 2, emBranco: 1, cega: false, corrigidasPor: [{ id: MAIOR, nome: 'Professora Maior' }] })
  })

  it('quem foi eliminado vem sem nome, e o registro da validação guarda só o id', () => {
    const tela = discursivasDoLote({ ...base, nomes: new Map() })
    expect(tela.corrigidasPor).toEqual([{ id: MENOR, nome: null }, { id: MAIOR, nome: null }])
    expect(discursivasApresentadas(tela)).toEqual({ corrigidas: 3, emBranco: 3, cega: true, corrigidasPor: [MENOR, MAIOR] })
  })

  it('o apresentado leva as discursivas só quando a atividade as tem, e a marca muda com elas', () => {
    const lote = dados({ [ANA]: [0, 1, 2] })
    const sem = loteApresentado(lote)
    expect(Object.keys(sem)).not.toContain('discursivas')
    const com = loteApresentado({ ...lote, discursivas: discursivasApresentadas(discursivasDoLote(base)) })
    expect(loteApresentadoSchema.safeParse(com).success).toBe(true)
    expect(marcaDoApresentado(com)).not.toBe(marcaDoApresentado(sem))
    expect(JSON.stringify(com.discursivas)).not.toContain('Professor')
  })
})

describe('as pendentes da prova no papel (assistente-e-papel-na-discursiva, 8.0)', () => {
  it('pendente é o aluno do lote sem versão no número, na ordem dos alunos; a versão de outro número, de outro aluno e a repetida não cobrem', () => {
    const versoes = [{ alunoId: ANA, numero: 4 }, { alunoId: ANA, numero: 4 }, { alunoId: BIA, numero: 5 }, { alunoId: CAIO, numero: 4 }]
    expect(semLancamento([ANA, BIA], [4, 5], versoes)).toEqual([{ alunoId: ANA, numero: 5 }, { alunoId: BIA, numero: 4 }])
    expect(semLancamento([], [4, 5], versoes)).toEqual([])
    expect(semLancamento([ANA], [], versoes)).toEqual([])
  })
})
