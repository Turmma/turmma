import { describe, expect, it } from 'vitest'
import { ErrorCode } from '../errors/error-code.js'
import { MENSAGENS_DE_ERRO } from '../errors/messages.js'
import { ESTADOS_DE_ENTREGA, ESTADOS_DO_LOTE_DA_TELA } from '../assistente/entrega.js'
import { artefatoResponseSchema } from '../assistente/artefato.js'
import type { ZodType } from 'zod'
import { atividadeAplicadaSchema } from './atividade-aplicada.js'
import { abertasDaQuestaoSchema, contestarQuestaoRequestSchema, contestacaoDoAlunoSchema, contestacaoDoProfessorSchema, listaDeContestacoesResponseSchema, MAXIMO_DE_CONTESTACOES_POR_APLICACAO, recusarContestacaoRequestSchema } from './contestacao.js'
import { correcaoDoLoteResponseSchema, loteApresentadoSchema, questaoDoLoteSchema, recorrecaoApresentadaSchema, recorrecaoDaTelaSchema } from './correcao.js'
import { corrigirGabaritoRequestSchema, correcaoDoGabaritoSchema, gabaritoCorrigidoResponseSchema, gabaritoLidoResponseSchema } from './gabarito.js'
import { questaoDoDiagnosticoSchema } from './prova.js'

// Valores fixos e sintéticos: o pacote não tem os tipos do Node.
const UM_ID = '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'
const OUTRO_ID = '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c'
const AGORA = '2026-12-01T13:00:00.000Z'
const habilidade = { codigo: 'QUI.EM.05', descricao: 'Identificar o reagente limitante e o reagente em excesso.' }
const citacao = { materialId: UM_ID, pagina: 151, trecho: 'O reagente limitante é o que acaba primeiro.' }

describe('os contratos da correção do gabarito e da contestação (correcao-e-atencao, 1.0)', () => {
  it('o corpo da contestação é só a questão (1 a 20) e a alternativa (0 a 3), estrito: texto livre e número fora do limite são recusados, e os dois lados de cada limite passam', () => {
    for (const corpo of [
      { questao: 1, alternativa: 0 },
      { questao: 20, alternativa: 3 },
    ]) {
      expect(contestarQuestaoRequestSchema.safeParse(corpo).success, JSON.stringify(corpo)).toBe(true)
    }
    for (const [caso, corpo] of [
      ['questão 0', { questao: 0, alternativa: 0 }],
      ['questão 21', { questao: 21, alternativa: 0 }],
      ['alternativa -1', { questao: 1, alternativa: -1 }],
      ['alternativa 4', { questao: 1, alternativa: 4 }],
      ['questão fracionária', { questao: 1.5, alternativa: 0 }],
      ['questão em texto (sem coerção)', { questao: '1', alternativa: 0 }],
      ['texto livre do aluno', { questao: 1, alternativa: 0, texto: 'acho que a B está certa' }],
      ['sem alternativa', { questao: 1 }],
    ] as const) {
      expect(contestarQuestaoRequestSchema.safeParse(corpo).success, caso).toBe(false)
    }
  })

  it('a justificativa da recusa tem de 8 a 500 caracteres, sem contar os espaços das pontas: 7 e 501 são recusados, 8 e 500 passam; chave a mais é recusada', () => {
    const com = (justificativa: string) => recusarContestacaoRequestSchema.safeParse({ justificativa }).success
    expect(com('a'.repeat(7))).toBe(false)
    expect(com(`  ${'a'.repeat(7)}  `)).toBe(false)
    expect(com('a'.repeat(501))).toBe(false)
    expect(com('a'.repeat(8))).toBe(true)
    expect(com('a'.repeat(500))).toBe(true)
    expect(recusarContestacaoRequestSchema.safeParse({ justificativa: 'a'.repeat(8), decididaPor: UM_ID }).success).toBe(false)
  })

  it('o corpo de corrigir o gabarito é estrito e tem os mesmos limites', () => {
    expect(corrigirGabaritoRequestSchema.safeParse({ questao: 2, alternativa: 2 }).success).toBe(true)
    for (const corpo of [{ questao: 0, alternativa: 2 }, { questao: 2, alternativa: 4 }, { questao: 2, alternativa: 2, motivo: 'erro da IA' }, { questao: 2 }]) {
      expect(corrigirGabaritoRequestSchema.safeParse(corpo).success, JSON.stringify(corpo)).toBe(false)
    }
  })

  it('a contestação que o aluno lê não traz quem decidiu, e a que o professor lê também não: o schema estrito recusa o campo', () => {
    const doAluno = { questao: 3, alternativa: 2, estado: 'recusada', situacao: 'recusada', justificativa: 'A resposta certa é a do gabarito.', criadaEm: AGORA, decididaEm: AGORA }
    expect(contestacaoDoAlunoSchema.safeParse(doAluno).success).toBe(true)
    expect(contestacaoDoAlunoSchema.safeParse({ ...doAluno, decididaPor: UM_ID }).success).toBe(false)
    const doProfessor = { id: UM_ID, aluno: { id: OUTRO_ID, nome: 'Ana Beatriz' }, questao: 3, alternativa: 2, estado: 'aberta', justificativa: null, criadaEm: AGORA, decididaEm: null }
    expect(contestacaoDoProfessorSchema.safeParse(doProfessor).success).toBe(true)
    expect(contestacaoDoProfessorSchema.safeParse({ ...doProfessor, decididaPor: UM_ID }).success).toBe(false)
    expect(contestacaoDoProfessorSchema.safeParse({ ...doProfessor, estado: 'cancelada' }).success).toBe(false)
  })

  it('o registro da validação guarda a recorreção só em contagem: as questões, o lote que substitui e quantos mudaram; a lista de alunos com acertos é recusada', () => {
    const recorrecao = { questoes: [{ numero: 2, de: 1, para: 2 }], substitui: UM_ID, mudaram: 3 }
    expect(recorrecaoApresentadaSchema.safeParse(recorrecao).success).toBe(true)
    expect(recorrecaoApresentadaSchema.safeParse({ questoes: [{ numero: 2, de: 1, para: 2 }] }).success, 'sem lote aprovado a substituir').toBe(true)
    for (const [caso, extra] of [
      ['alunos que mudaram', { alunosQueMudaram: [{ alunoId: OUTRO_ID, antes: { acertos: 1, total: 2 }, agora: { acertos: 2, total: 2 } }] }],
      ['acertos por aluno', { acertos: [{ alunoId: OUTRO_ID, acertos: 2 }] }],
    ] as const) {
      expect(recorrecaoApresentadaSchema.safeParse({ ...recorrecao, ...extra }).success, caso).toBe(false)
    }
    expect(recorrecaoApresentadaSchema.safeParse({ questoes: [] }).success, 'sem questão').toBe(false)
    const resumo = {
      alunosDaTurma: 32,
      corrigidos: 30,
      questoes: 2,
      mediaDeAcertos: 1.4,
      distribuicao: [{ de: 0, ate: 0, alunos: 3 }, { de: 1, ate: 1, alunos: 12 }, { de: 2, ate: 2, alunos: 15 }],
      porHabilidade: [{ habilidade, acertos: 42, total: 60 }],
      porQuestao: [{ numero: 1, habilidade, gabarito: 0, acertos: 20, porAlternativa: [20, 5, 3, 1], emBranco: 1 }, { numero: 2, habilidade, gabarito: 1, acertos: 22, porAlternativa: [4, 22, 2, 1], emBranco: 1 }],
    }
    expect(loteApresentadoSchema.safeParse({ resumo, destaques: [], recorrecao }).success).toBe(true)
    expect(loteApresentadoSchema.safeParse({ resumo, destaques: [] }).success, 'o lote de antes da F6d continua válido').toBe(true)
    expect(loteApresentadoSchema.safeParse({ resumo, destaques: [], recorrecao: { ...recorrecao, alunosQueMudaram: [] } }).success).toBe(false)
  })

  it('a explicação da questão é opcional (o gabarito corrigido não tem a que a IA escreveu), e a citação continua obrigatória', () => {
    const questao = { numero: 1, alternativa: 0, gabarito: 0, correta: true, citacao }
    expect(questaoDoDiagnosticoSchema.safeParse({ ...questao, explicacao: 'O H2 acaba primeiro.' }).success).toBe(true)
    expect(questaoDoDiagnosticoSchema.safeParse(questao).success, 'sem explicação').toBe(true)
    expect(questaoDoDiagnosticoSchema.safeParse({ ...questao, explicacao: '' }).success, 'explicação vazia').toBe(false)
    const { citacao: _semCitacao, ...semCitacao } = questao
    expect(questaoDoDiagnosticoSchema.safeParse(semCitacao).success).toBe(false)
  })

  it('a questão do diagnóstico traz a data da correção do gabarito e a contestação do aluno só quando existem; o lote traz `gabaritoDesatualizado` como booleano, ou não traz', () => {
    const questao = { numero: 1, alternativa: 0, gabarito: 0, correta: true, citacao }
    const contestacao = { questao: 1, alternativa: 2, estado: 'aberta', situacao: 'aberta', justificativa: null, criadaEm: AGORA, decididaEm: null }
    expect(passa(questaoDoDiagnosticoSchema, { ...questao, gabaritoCorrigidoEm: AGORA, contestacao })).toBe(true)
    expect(passa(questaoDoDiagnosticoSchema, { ...questao, gabaritoCorrigidoEm: 'ontem' }), 'data fora do formato').toBe(false)
    expect(passa(questaoDoDiagnosticoSchema, { ...questao, contestacao: { ...contestacao, decididaPor: UM_ID } }), 'quem decidiu').toBe(false)
    expect(passa(correcaoDoLoteResponseSchema.shape.gabaritoDesatualizado, true)).toBe(true)
    expect(passa(correcaoDoLoteResponseSchema.shape.gabaritoDesatualizado, undefined)).toBe(true)
    expect(passa(correcaoDoLoteResponseSchema.shape.gabaritoDesatualizado, 'sim')).toBe(false)
    expect(passa(atividadeAplicadaSchema.shape.gabaritoDesatualizado, true)).toBe(true)
    expect(passa(atividadeAplicadaSchema.shape.gabaritoDesatualizado, undefined)).toBe(true)
    expect(passa(atividadeAplicadaSchema.shape.gabaritoDesatualizado, 'sim')).toBe(false)
  })

  it('o campo `quaseTodosAcertaram` da questão do lote é opcional: o lote de antes continua válido e o novo aceita booleano, não texto', () => {
    const questao = { numero: 1, habilidade, gabarito: 0, acertos: 20, porAlternativa: [20, 5, 3, 1], emBranco: 1 }
    expect(questaoDoLoteSchema.safeParse(questao).success).toBe(true)
    expect(questaoDoLoteSchema.safeParse({ ...questao, quaseTodosAcertaram: true }).success).toBe(true)
    expect(questaoDoLoteSchema.safeParse({ ...questao, quaseTodosAcertaram: 'sim' }).success).toBe(false)
  })

  it('a resposta de corrigir o gabarito traz só a turma e o que aconteceu em cada aplicação, nunca nome de professor nem aluno', () => {
    const resposta = { questao: 2, alternativa: 2, aplicacoes: [{ atividadeAplicadaId: UM_ID, turmaId: OUTRO_ID, resultado: 'recorrigida' }], contestacoesAceitas: 2 }
    expect(gabaritoCorrigidoResponseSchema.safeParse(resposta).success).toBe(true)
    expect(gabaritoCorrigidoResponseSchema.safeParse({ ...resposta, aplicacoes: [{ ...resposta.aplicacoes[0], professor: 'Camila Duarte' }] }).success).toBe(false)
    expect(gabaritoCorrigidoResponseSchema.safeParse({ ...resposta, aplicacoes: [{ ...resposta.aplicacoes[0], resultado: 'apagada' }] }).success).toBe(false)
    expect(gabaritoCorrigidoResponseSchema.safeParse({ ...resposta, aplicacoes: [] }).success, 'a própria aplicação sempre entra').toBe(false)
  })

  it('"substituida" é o quarto estado da entrega, e os três códigos novos têm mensagem curta em português, sem dado', () => {
    expect(ESTADOS_DE_ENTREGA).toEqual(['pendente', 'aprovada', 'rejeitada', 'substituida'])
    expect(MENSAGENS_DE_ERRO[ErrorCode.JA_CONTESTADA]).toBe('Você já contestou esta questão. A resposta aparece aqui.')
    expect(MENSAGENS_DE_ERRO[ErrorCode.CONTESTACAO_JA_DECIDIDA]).toBe('Esta contestação já foi respondida.')
    expect(MENSAGENS_DE_ERRO[ErrorCode.GABARITO_JA_E_ESTE]).toBe('Esta já é a resposta certa da questão.')
  })
})

/** O valor passa, ou não, pelo schema: o nome do caso diz o que cada tentativa prova. */
const passa = (schema: ZodType, valor: unknown): boolean => schema.safeParse(valor).success

describe('os limites de cada campo novo (correcao-e-atencao, 1.0): os dois lados de cada um', () => {
  const alunoDoProfessor = { id: UM_ID, nome: 'Ana Beatriz' }
  const contestacao = { id: UM_ID, aluno: alunoDoProfessor, questao: 1, alternativa: 0, estado: 'aberta', justificativa: null, criadaEm: AGORA, decididaEm: null }
  const antesEAgora = { acertos: 1, total: 2 }
  const alunoQueMudou = { alunoId: UM_ID, nome: 'Ana Beatriz', antes: { acertos: 0, total: 2 }, agora: antesEAgora }
  const questaoDaTela = { numero: 2, de: 1, para: 2, corrigidoPor: { nome: 'Camila Duarte' }, corrigidoEm: AGORA }
  const recorrecaoDaTela = { questoes: [questaoDaTela], substitui: UM_ID, alunosQueMudaram: [alunoQueMudou] }
  const correcaoDoGabarito = { anterior: 1, alternativa: 2, corrigidoPor: { nome: 'Camila Duarte' }, corrigidoEm: AGORA }
  const questaoDoGabarito = { numero: 2, gabaritoDoArtefato: 1, gabaritoEfetivo: 2, correcoes: [correcaoDoGabarito], abertas: [{ alternativa: 2, quantidade: 3 }] }
  const aplicacaoLida = { atividadeAplicadaId: UM_ID, turmaId: OUTRO_ID, turmaNome: '2ºB', estadoDoLote: 'aprovada' }
  const gabaritoLido = { atividadeAplicadaId: UM_ID, questoes: [questaoDoGabarito], aplicacoes: [aplicacaoLida], abertasDeOutrasTurmas: [{ turmaId: OUTRO_ID, abertas: 2 }] }
  const vezes = <T>(quantas: number, valor: T): T[] => Array.from({ length: quantas }, () => valor)

  it('a contestação: o id é uuid, o nome do aluno e a justificativa não são vazios, e a lista cabe em 35 alunos por 20 questões (700), sem 701', () => {
    expect(passa(contestacaoDoProfessorSchema, contestacao)).toBe(true)
    expect(passa(contestacaoDoProfessorSchema, { ...contestacao, id: 'nao-e-uuid' }), 'id fora de uuid').toBe(false)
    expect(passa(contestacaoDoProfessorSchema, { ...contestacao, aluno: { ...alunoDoProfessor, id: 'nao-e-uuid' } }), 'id do aluno fora de uuid').toBe(false)
    expect(passa(contestacaoDoProfessorSchema, { ...contestacao, aluno: { ...alunoDoProfessor, nome: '' } }), 'nome vazio').toBe(false)
    expect(passa(contestacaoDoProfessorSchema, { ...contestacao, estado: 'recusada', justificativa: '', decididaEm: AGORA }), 'justificativa vazia no professor').toBe(false)
    expect(passa(contestacaoDoProfessorSchema, { ...contestacao, estado: 'recusada', justificativa: 'A resposta certa é a do gabarito.', decididaEm: AGORA })).toBe(true)
    expect(passa(contestacaoDoAlunoSchema, { questao: 1, alternativa: 0, estado: 'recusada', situacao: 'recusada', justificativa: '', criadaEm: AGORA, decididaEm: AGORA }), 'justificativa vazia no aluno').toBe(false)
    const lista = (quantas: number) => ({ atividadeAplicadaId: UM_ID, contestacoes: vezes(quantas, contestacao) })
    expect(MAXIMO_DE_CONTESTACOES_POR_APLICACAO).toBe(700)
    expect(passa(listaDeContestacoesResponseSchema, lista(700))).toBe(true)
    expect(passa(listaDeContestacoesResponseSchema, lista(701))).toBe(false)
    expect(passa(listaDeContestacoesResponseSchema, { ...lista(1), atividadeAplicadaId: 'nao-e-uuid' }), 'aplicação fora de uuid').toBe(false)
  })

  it('as abertas por questão são só a contagem, maior que zero, numa questão de 1 a 20; na correção do lote, no máximo uma por questão (20), e na aplicação, a contagem não é negativa', () => {
    expect(passa(abertasDaQuestaoSchema, { questao: 1, abertas: 1 })).toBe(true)
    expect(passa(abertasDaQuestaoSchema, { questao: 1, abertas: 0 }), 'zero abertas').toBe(false)
    expect(passa(abertasDaQuestaoSchema, { questao: 21, abertas: 1 })).toBe(false)
    const doLote = correcaoDoLoteResponseSchema.shape.contestacoesAbertas
    expect(passa(doLote, vezes(20, { questao: 1, abertas: 1 }))).toBe(true)
    expect(passa(doLote, vezes(21, { questao: 1, abertas: 1 })), '21 questões').toBe(false)
    expect(passa(atividadeAplicadaSchema.shape.contestacoesAbertas, 0)).toBe(true)
    expect(passa(atividadeAplicadaSchema.shape.contestacoesAbertas, -1)).toBe(false)
    expect(passa(atividadeAplicadaSchema.shape.contestacoesAbertas, 1.5)).toBe(false)
  })

  it('a recorreção da tela: de 1 a 20 questões, o lote que substitui é um uuid, quem corrigiu tem nome, e os alunos que mudaram cabem em 200 (201 não), cada um com id, nome e os acertos', () => {
    expect(passa(recorrecaoDaTelaSchema, recorrecaoDaTela)).toBe(true)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, questoes: [] }), 'sem questão').toBe(false)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, questoes: vezes(20, questaoDaTela) })).toBe(true)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, questoes: vezes(21, questaoDaTela) }), '21 questões').toBe(false)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, substitui: 'nao-e-uuid' })).toBe(false)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, questoes: [{ ...questaoDaTela, corrigidoPor: { nome: '' } }] }), 'nome vazio').toBe(false)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, questoes: [{ ...questaoDaTela, corrigidoPor: null }] }), 'quem saiu da escola').toBe(true)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, questoes: [{ ...questaoDaTela, corrigidoEm: 'ontem' }] }), 'data fora do formato').toBe(false)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, alunosQueMudaram: vezes(200, alunoQueMudou) })).toBe(true)
    expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, alunosQueMudaram: vezes(201, alunoQueMudou) }), '201 alunos').toBe(false)
    for (const [caso, ajuste] of [
      ['id do aluno fora de uuid', { alunoId: 'nao-e-uuid' }],
      ['nome do aluno vazio', { nome: '' }],
      ['acertos antes negativos', { antes: { acertos: -1, total: 2 } }],
      ['total antes zero', { antes: { acertos: 0, total: 0 } }],
      ['acertos agora negativos', { agora: { acertos: -1, total: 2 } }],
      ['total agora zero', { agora: { acertos: 0, total: 0 } }],
    ] as const) {
      expect(passa(recorrecaoDaTelaSchema, { ...recorrecaoDaTela, alunosQueMudaram: [{ ...alunoQueMudou, ...ajuste }] }), caso).toBe(false)
    }
  })

  it('o registro da validação: o lote que o recorrigido substitui é um uuid, e quantos mudaram não é negativo nem fracionário; 20 questões cabem e 21 não', () => {
    const questoes = (quantas: number) => vezes(quantas, { numero: 2, de: 1, para: 2 })
    expect(passa(recorrecaoApresentadaSchema, { questoes: questoes(20), substitui: UM_ID, mudaram: 0 })).toBe(true)
    expect(passa(recorrecaoApresentadaSchema, { questoes: questoes(21) }), '21 questões').toBe(false)
    expect(passa(recorrecaoApresentadaSchema, { questoes: questoes(1), substitui: 'nao-e-uuid' })).toBe(false)
    expect(passa(recorrecaoApresentadaSchema, { questoes: questoes(1), mudaram: -1 })).toBe(false)
    expect(passa(recorrecaoApresentadaSchema, { questoes: questoes(1), mudaram: 1.5 })).toBe(false)
  })

  it('o gabarito corrigido: cada correção tem a alternativa de antes e a nova, e quem corrigiu com nome (ou ninguém); a leitura tem de 1 a 20 questões, as aplicações não são vazias e cada contagem é positiva', () => {
    expect(passa(gabaritoLidoResponseSchema, gabaritoLido)).toBe(true)
    expect(passa(correcaoDoGabaritoSchema, { ...correcaoDoGabarito, corrigidoPor: null })).toBe(true)
    expect(passa(correcaoDoGabaritoSchema, { ...correcaoDoGabarito, corrigidoPor: { nome: '' } }), 'nome vazio').toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, atividadeAplicadaId: 'nao-e-uuid' })).toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, questoes: [] }), 'sem questão').toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, questoes: vezes(20, questaoDoGabarito) })).toBe(true)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, questoes: vezes(21, questaoDoGabarito) }), '21 questões').toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, questoes: [{ ...questaoDoGabarito, abertas: [{ alternativa: 2, quantidade: 0 }] }] }), 'zero abertas').toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, aplicacoes: [] }), 'sem aplicação').toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, aplicacoes: [{ ...aplicacaoLida, atividadeAplicadaId: 'nao-e-uuid' }] })).toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, aplicacoes: [{ ...aplicacaoLida, turmaId: 'nao-e-uuid' }] })).toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, aplicacoes: [{ ...aplicacaoLida, turmaNome: '' }] }), 'turma sem nome').toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, aplicacoes: [{ ...aplicacaoLida, estadoDoLote: null }] }), 'aplicação sem lote').toBe(true)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, aplicacoes: [{ ...aplicacaoLida, estadoDoLote: 'anulada' }] })).toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, abertasDeOutrasTurmas: [{ turmaId: OUTRO_ID, abertas: 0 }] }), 'zero abertas na outra turma').toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, abertasDeOutrasTurmas: [{ turmaId: 'nao-e-uuid', abertas: 1 }] })).toBe(false)
    expect(passa(gabaritoLidoResponseSchema, { ...gabaritoLido, abertasDeOutrasTurmas: [] }), 'nenhuma outra turma').toBe(true)
  })

  it('a resposta de corrigir: a aplicação e a turma são uuid, e a contagem de aceitas não é negativa nem fracionária', () => {
    const resposta = { questao: 2, alternativa: 2, aplicacoes: [{ atividadeAplicadaId: UM_ID, turmaId: OUTRO_ID, resultado: 'sem_lote' }], contestacoesAceitas: 0 }
    expect(passa(gabaritoCorrigidoResponseSchema, resposta)).toBe(true)
    expect(passa(gabaritoCorrigidoResponseSchema, { ...resposta, contestacoesAceitas: -1 })).toBe(false)
    expect(passa(gabaritoCorrigidoResponseSchema, { ...resposta, contestacoesAceitas: 0.5 })).toBe(false)
    expect(passa(gabaritoCorrigidoResponseSchema, { ...resposta, aplicacoes: [{ ...resposta.aplicacoes[0], atividadeAplicadaId: 'nao-e-uuid' }] })).toBe(false)
    expect(passa(gabaritoCorrigidoResponseSchema, { ...resposta, aplicacoes: [{ ...resposta.aplicacoes[0], turmaId: 'nao-e-uuid' }] })).toBe(false)
  })

  it('o artefato traz o gabarito efetivo de até 20 questões, alternativas de 0 a 3, e as correções de até 20 por versão (50 versões), cada uma com a questão de 1 a 20', () => {
    const efetivo = artefatoResponseSchema.shape.gabaritoEfetivo
    expect(passa(efetivo, vezes(20, 3))).toBe(true)
    expect(passa(efetivo, vezes(21, 3)), '21 questões').toBe(false)
    expect(passa(efetivo, [4]), 'alternativa 4').toBe(false)
    expect(passa(efetivo, undefined), 'o artefato de antes da F6d').toBe(true)
    const correcoes = artefatoResponseSchema.shape.correcoesDoGabarito
    const correcao = { ...correcaoDoGabarito, questao: 2 }
    expect(passa(correcoes, vezes(20 * 50, correcao))).toBe(true)
    expect(passa(correcoes, vezes(20 * 50 + 1, correcao)), '1001 correções').toBe(false)
    expect(passa(correcoes, [{ ...correcao, questao: 21 }]), 'questão 21').toBe(false)
    expect(passa(correcoes, [{ ...correcao, questao: 0 }]), 'questão 0').toBe(false)
  })
})

describe('o lote da tela nos contratos (correcao-e-atencao, 2.0)', () => {
  it('a correção e a lista da turma aceitam o lote pendente, aprovado e rejeitado, e recusam o `substituida`: a tela lê um lote por aplicação', () => {
    expect(ESTADOS_DO_LOTE_DA_TELA).toEqual(['pendente', 'aprovada', 'rejeitada'])
    const daCorrecao = correcaoDoLoteResponseSchema.shape.entrega
    const daLista = atividadeAplicadaSchema.shape.entrega
    for (const estado of ESTADOS_DE_ENTREGA) {
      const esperado = estado !== 'substituida'
      expect(daCorrecao.safeParse({ id: UM_ID, estado }).success, `a correção, ${estado}`).toBe(esperado)
      expect(daLista.safeParse({ id: UM_ID, estado }).success, `a lista, ${estado}`).toBe(esperado)
    }
    // A aplicação sem lote continua válida na lista.
    expect(daLista.safeParse(null).success).toBe(true)
  })
})
