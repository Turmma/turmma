import { describe, expect, it } from 'vitest'
import { atividadeAplicadaSchema, aplicarAtividadeRequestSchema, MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA } from '../atividade/atividade-aplicada.js'
import { correcaoDoAlunoSchema, destaqueAbertoResponseSchema, discursivasApresentadasSchema, discursivasDaTelaSchema, discursivasPendentesSchema, MAXIMO_DE_ALUNOS_NO_LOTE, resumoDoLoteSchema } from '../atividade/correcao.js'
import {
  corrigirRespostaDiscursivaRequestSchema,
  discursivaDaProvaSchema,
  discursivaDoDiagnosticoSchema,
  discursivaEscritaSchema,
  escreverArtefatoRequestSchema,
  escreverDiscursivasRequestSchema,
  escreverRespostaDiscursivaRequestSchema,
  respostaParaCorrigirSchema,
  questaoParaCorrigirSchema,
  respostasDiscursivasResponseSchema,
} from '../atividade/discursiva.js'
import { atividadeEnviadaResponseSchema, meuDiagnosticoResponseSchema, minhaAtividadeSchema, provaResponseSchema } from '../atividade/prova.js'
import { ErrorCode } from '../errors/error-code.js'
import { MENSAGENS_DE_ERRO } from '../errors/messages.js'
import { artefatoResumidoSchema } from './artefato.js'
import { countCaracteres, conteudoDeAtividadeDoModeloSchema, conteudoDeAtividadeSchema, discursivaSchema, rubricaSchema } from './conteudo.js'

// Valores fixos e sintéticos: o pacote não tem os tipos do Node.
const UM_ID = '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'
const OUTRO_ID = '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c'
const AGORA = '2026-12-05T13:00:00.000Z'

const objetiva = {
  enunciado: 'Qual é a ideia central do texto?',
  alternativas: ['A cidade', 'O rio', 'A escola', 'O tempo'],
  gabarito: 1,
  habilidade: null,
  citacao: { materialId: UM_ID, pagina: 3, trecho: 'O rio atravessa a cidade.' },
  explicacao: 'O texto fala do rio do começo ao fim.',
}

const nivel = (nome: string) => ({ nome, descricao: `Desempenho ${nome}.` })
const criterio = (niveis: number, nome = 'Argumentação') => ({ nome, niveis: Array.from({ length: niveis }, (_, indice) => nivel(String(indice * 40))) })
const rubrica = (criterios = 1, niveis = 2) => ({ criterios: Array.from({ length: criterios }, () => criterio(niveis)) })

const discursiva = { formato: 'discursiva' as const, enunciado: 'Explique a ideia central com um exemplo.', habilidade: null, limiteDeCaracteres: 800, rubrica: rubrica() }
const redacao = { formato: 'redacao' as const, enunciado: 'A água na cidade', genero: 'Artigo de opinião', textoMotivador: 'Um texto de apoio.', habilidade: null, limiteDeCaracteres: 3000, rubrica: rubrica(5, 6) }

const varias = <T>(quantas: number, item: T): T[] => Array.from({ length: quantas }, () => item)
const atividade = (objetivas: number, discursivas: readonly unknown[] | undefined) => ({ tipo: 'atividade_objetiva', titulo: 'Leitura', questoes: varias(objetivas, objetiva), ...(discursivas === undefined ? {} : { discursivas }) })
const aceita = (schema: { safeParse(valor: unknown): { success: boolean } }, valor: unknown) => schema.safeParse(valor).success

describe('o conteúdo da atividade com discursiva (RF1)', () => {
  it('aceita 3 objetivas e 2 discursivas, e de 1 a 20 itens somados, de qualquer dos dois lados', () => {
    expect(aceita(conteudoDeAtividadeSchema, atividade(3, varias(2, discursiva)))).toBe(true)
    expect(aceita(conteudoDeAtividadeSchema, atividade(18, varias(2, discursiva)))).toBe(true)
    expect(aceita(conteudoDeAtividadeSchema, atividade(0, varias(20, discursiva)))).toBe(true)
    expect(aceita(conteudoDeAtividadeSchema, atividade(20, undefined))).toBe(true)
    expect(aceita(conteudoDeAtividadeSchema, atividade(0, [discursiva]))).toBe(true)
  })

  it('recusa 21 itens somados, mesmo com cada lista dentro de 20', () => {
    expect(aceita(conteudoDeAtividadeSchema, atividade(19, varias(2, discursiva)))).toBe(false)
  })

  it('recusa a atividade sem item nenhum, e a lista de discursivas vazia', () => {
    expect(aceita(conteudoDeAtividadeSchema, atividade(0, undefined))).toBe(false)
    expect(aceita(conteudoDeAtividadeSchema, atividade(3, []))).toBe(false)
  })

  it('o limite de caracteres da discursiva vai de 100 a 1.500, e o da redação, de 500 a 5.000', () => {
    const com = (base: typeof discursiva | typeof redacao, limiteDeCaracteres: number) => aceita(discursivaSchema, { ...base, limiteDeCaracteres })
    expect([com(discursiva, 100), com(discursiva, 1500), com(redacao, 500), com(redacao, 5000)]).toEqual([true, true, true, true])
    expect([com(discursiva, 99), com(discursiva, 1501), com(redacao, 499), com(redacao, 5001)]).toEqual([false, false, false, false])
    expect(com(discursiva, 800.5)).toBe(false)
  })

  it('os tetos do enunciado, do tema, do gênero e do texto motivador; o gênero é obrigatório na redação', () => {
    const com = (base: object, campos: object) => aceita(discursivaSchema, { ...base, ...campos })
    expect([com(discursiva, { enunciado: 'a'.repeat(1200) }), com(redacao, { enunciado: 'a'.repeat(600) }), com(redacao, { genero: 'a'.repeat(80) }), com(redacao, { textoMotivador: 'a'.repeat(3000) })]).toEqual([true, true, true, true])
    expect([com(discursiva, { enunciado: 'a'.repeat(1201) }), com(redacao, { enunciado: 'a'.repeat(601) }), com(redacao, { genero: 'a'.repeat(81) }), com(redacao, { textoMotivador: 'a'.repeat(3001) })]).toEqual([false, false, false, false])
    expect([com(discursiva, { enunciado: '   ' }), com(discursiva, { genero: '  ' }), com(redacao, { textoMotivador: '  ' })]).toEqual([false, false, false])
    expect(aceita(discursivaSchema, { ...redacao, genero: undefined })).toBe(false)
    expect(aceita(discursivaSchema, { ...redacao, textoMotivador: undefined })).toBe(true)
    expect(aceita(discursivaSchema, { ...discursiva, genero: 'Resumo' })).toBe(true)
  })

  it('o texto motivador é só da redação: numa discursiva comum é recusado', () => {
    expect(aceita(discursivaSchema, { ...discursiva, textoMotivador: 'Um texto de apoio.' })).toBe(false)
  })

  it('a redação vem sozinha: com objetiva junto, ou com outro item, é recusada (RF2)', () => {
    expect(aceita(conteudoDeAtividadeSchema, atividade(0, [redacao]))).toBe(true)
    expect(aceita(conteudoDeAtividadeSchema, atividade(1, [redacao]))).toBe(false)
    expect(aceita(conteudoDeAtividadeSchema, atividade(0, [redacao, redacao]))).toBe(false)
    expect(aceita(conteudoDeAtividadeSchema, atividade(0, [discursiva, redacao]))).toBe(false)
  })

  it('o que o modelo escreve e recebe não tem onde pôr discursiva, e tem ao menos uma objetiva (D55)', () => {
    expect(aceita(conteudoDeAtividadeDoModeloSchema, atividade(1, undefined))).toBe(true)
    expect(aceita(conteudoDeAtividadeDoModeloSchema, atividade(20, undefined))).toBe(true)
    expect(aceita(conteudoDeAtividadeDoModeloSchema, atividade(1, [discursiva]))).toBe(false)
    expect(aceita(conteudoDeAtividadeDoModeloSchema, atividade(0, undefined))).toBe(false)
    expect(aceita(conteudoDeAtividadeDoModeloSchema, atividade(21, undefined))).toBe(false)
  })
})

describe('a rubrica (RF4)', () => {
  it('tem de 1 a 6 critérios, cada um com 2 a 6 níveis; 5 competências com 6 níveis de "0" a "200" passam', () => {
    const enem = rubrica(5, 6)
    expect(enem.criterios[0]?.niveis.map((item) => item.nome)).toEqual(['0', '40', '80', '120', '160', '200'])
    expect([aceita(rubricaSchema, enem), aceita(rubricaSchema, rubrica(1, 2)), aceita(rubricaSchema, rubrica(6, 6))]).toEqual([true, true, true])
    expect([aceita(rubricaSchema, rubrica(0, 2)), aceita(rubricaSchema, rubrica(7, 2)), aceita(rubricaSchema, rubrica(1, 1)), aceita(rubricaSchema, rubrica(1, 7))]).toEqual([false, false, false, false])
  })

  it('critério e nível têm nome e descrição, com teto, e só espaços não contam', () => {
    const comCriterio = (nome: string) => aceita(rubricaSchema, { criterios: [criterio(2, nome)] })
    const comNivel = (campos: object) => aceita(rubricaSchema, { criterios: [{ nome: 'Coesão', niveis: [nivel('0'), { ...nivel('1'), ...campos }] }] })
    expect([comCriterio('a'.repeat(80)), comNivel({ nome: 'a'.repeat(40) }), comNivel({ descricao: 'a'.repeat(400) })]).toEqual([true, true, true])
    expect([comCriterio('a'.repeat(81)), comNivel({ nome: 'a'.repeat(41) }), comNivel({ descricao: 'a'.repeat(401) })]).toEqual([false, false, false])
    expect([comCriterio('  '), comNivel({ nome: '  ' }), comNivel({ descricao: '  ' })]).toEqual([false, false, false])
  })
})

describe('a contagem de caracteres (RF9)', () => {
  it('conta pontos de código: um emoji conta 1, e o acento escrito à parte conta 2, porque o texto não é normalizado', () => {
    expect(countCaracteres('ação')).toBe(4)
    expect(countCaracteres('😀')).toBe(1)
    expect(countCaracteres('é'.normalize('NFC'))).toBe(1)
    expect(countCaracteres('é'.normalize('NFD'))).toBe(2)
    expect(countCaracteres('😀'.repeat(1500))).toBe(1500)
    expect(countCaracteres('😀'.repeat(1501))).toBe(1501)
  })

  it('a devolutiva se mede pela mesma contagem: 3.000 emojis passam, 3.001 não', () => {
    const com = (devolutiva: string) => aceita(corrigirRespostaDiscursivaRequestSchema, { niveis: [0], devolutiva })
    expect(com('😀'.repeat(3000))).toBe(true)
    expect(com('😀'.repeat(3001))).toBe(false)
  })
})

describe('os contratos das rotas (Tech Spec, seção 4)', () => {
  const escrita = { ...discursiva, habilidade: 'EM13LP01' }
  const aMao = { chaveEnvio: UM_ID, turmaId: UM_ID, disciplinaId: OUTRO_ID, titulo: 'Redação do bimestre', discursivas: [escrita] }

  it('quem escreve manda só o código da habilidade, de lista fechada, e as regras do formato valem igual', () => {
    expect(aceita(discursivaEscritaSchema, escrita)).toBe(true)
    expect(aceita(discursivaEscritaSchema, { ...escrita, habilidade: null })).toBe(true)
    expect(aceita(discursivaEscritaSchema, { ...escrita, habilidade: 'EM13LP999' })).toBe(false)
    expect(aceita(discursivaEscritaSchema, { ...escrita, habilidade: { codigo: 'EM13LP01', descricao: 'do cliente' } })).toBe(false)
    expect(aceita(discursivaEscritaSchema, { ...escrita, textoMotivador: 'Um texto de apoio.' })).toBe(false)
  })

  it('escrever à mão pede de 1 a 20 discursivas e título; a edição manda a lista inteira, que pode ser vazia; os dois corpos são estritos', () => {
    expect(aceita(escreverArtefatoRequestSchema, aMao)).toBe(true)
    expect(aceita(escreverArtefatoRequestSchema, { ...aMao, discursivas: [] })).toBe(false)
    expect(aceita(escreverArtefatoRequestSchema, { ...aMao, discursivas: varias(21, escrita) })).toBe(false)
    expect(aceita(escreverArtefatoRequestSchema, { ...aMao, titulo: '   ' })).toBe(false)
    expect(aceita(escreverArtefatoRequestSchema, { ...aMao, titulo: 'a'.repeat(161) })).toBe(false)
    expect(aceita(escreverArtefatoRequestSchema, { ...aMao, escolaId: UM_ID })).toBe(false)
    // A chave do pedido é obrigatória e é um UUID: sem ela, o clique duplo gravaria dois (regra 80, item 7).
    expect(aceita(escreverArtefatoRequestSchema, { ...aMao, chaveEnvio: undefined })).toBe(false)
    expect(aceita(escreverArtefatoRequestSchema, { ...aMao, chaveEnvio: 'clique-1' })).toBe(false)
    expect(aceita(escreverDiscursivasRequestSchema, { discursivas: [] })).toBe(true)
    expect(aceita(escreverDiscursivasRequestSchema, { discursivas: varias(20, escrita) })).toBe(true)
    expect(aceita(escreverDiscursivasRequestSchema, { discursivas: varias(21, escrita) })).toBe(false)
    expect(aceita(escreverDiscursivasRequestSchema, { discursivas: [], turmaId: UM_ID })).toBe(false)
  })

  it('o texto do aluno leva a sequencia; o tamanho é conferido pela rota, e não pelo corpo', () => {
    expect(aceita(escreverRespostaDiscursivaRequestSchema, { texto: 'a'.repeat(6000), sequencia: 0 })).toBe(true)
    expect(aceita(escreverRespostaDiscursivaRequestSchema, { texto: 'a', sequencia: -1 })).toBe(false)
    expect(aceita(escreverRespostaDiscursivaRequestSchema, { texto: 'a' })).toBe(false)
    expect(aceita(escreverRespostaDiscursivaRequestSchema, { texto: 'a', sequencia: 1, alunoId: UM_ID })).toBe(false)
  })

  it('a correção aceita qualquer inteiro como nível, que a rota confere contra a rubrica; nenhum corpo leva aluno, nota nem total', () => {
    expect(aceita(corrigirRespostaDiscursivaRequestSchema, { niveis: [-1, 9, 0, 0, 0, 0, 0], devolutiva: null })).toBe(true)
    expect(aceita(corrigirRespostaDiscursivaRequestSchema, { niveis: null, devolutiva: 'Volte ao texto.', reabrir: true })).toBe(true)
    expect(aceita(corrigirRespostaDiscursivaRequestSchema, { niveis: [1.5], devolutiva: null })).toBe(false)
    for (const campo of [{ alunoId: UM_ID }, { nota: 10 }, { total: 200 }]) expect(aceita(corrigirRespostaDiscursivaRequestSchema, { niveis: [0], devolutiva: null, ...campo }), Object.keys(campo)[0]).toBe(false)
  })

  it('a resposta para corrigir tem a ref opaca, que não é um id', () => {
    const resposta = { ref: '0123456789abcdef0123456789abcdef', ordem: 1, texto: '', emBranco: true }
    expect(aceita(respostaParaCorrigirSchema, resposta)).toBe(true)
    expect(aceita(respostaParaCorrigirSchema, { ...resposta, ref: UM_ID })).toBe(false)
    expect(aceita(respostaParaCorrigirSchema, { ...resposta, alunoId: UM_ID })).toBe(false)
  })

  it('a discursiva da prova vai sem habilidade, e a do diagnóstico não tem onde pôr total, soma nem nota (RF17)', () => {
    const daProva = { numero: 4, formato: 'discursiva', enunciado: 'Explique.', limiteDeCaracteres: 800, texto: '', sequencia: null }
    expect(aceita(discursivaDaProvaSchema, daProva)).toBe(true)
    expect(aceita(discursivaDaProvaSchema, { ...daProva, habilidade: null })).toBe(false)
    const doDiagnostico = { numero: 4, formato: 'discursiva', enunciado: 'Explique.', rubrica: rubrica(), texto: 'Resposta.', emBranco: false, correcao: { niveis: [1], devolutiva: null, corrigidaPor: null } }
    expect(aceita(discursivaDoDiagnosticoSchema, doDiagnostico)).toBe(true)
    for (const campo of [{ total: 200 }, { nota: 10 }, { percentual: 50 }]) expect(aceita(discursivaDoDiagnosticoSchema, { ...doDiagnostico, ...campo }), Object.keys(campo)[0]).toBe(false)
  })

  it('o registro da validação guarda quem corrigiu só pelo id; a tela o recebe com o nome; as pendentes vão pelo número da questão', () => {
    const contagem = { corrigidas: 30, emBranco: 2, cega: true }
    expect(aceita(discursivasApresentadasSchema, { ...contagem, corrigidasPor: [UM_ID] })).toBe(true)
    expect(aceita(discursivasApresentadasSchema, { ...contagem, corrigidasPor: [{ id: UM_ID, nome: 'Professora Sintética' }] })).toBe(false)
    expect(aceita(discursivasDaTelaSchema, { ...contagem, corrigidasPor: [{ id: UM_ID, nome: null }] })).toBe(true)
    expect(aceita(discursivasPendentesSchema, { 1: 0, 9: 1, 10: 2, 19: 3, 20: 25 })).toBe(true)
    for (const chave of ['0', '21', '04', 'a']) expect(aceita(discursivasPendentesSchema, { [chave]: 1 }), chave).toBe(false)
    expect(aceita(discursivasPendentesSchema, { 4: -1 })).toBe(false)
  })

  it('a atividade sem objetiva cabe nos contratos que contam questões', () => {
    const aplicada = { id: UM_ID, artefatoId: UM_ID, turmaId: UM_ID, titulo: 'Redação', avaliativa: false, estado: 'aberta', questoes: 0, aplicadaEm: AGORA, encerradaEm: null, alunos: 30, comecaram: 0, enviaram: 0, entrega: null }
    expect(atividadeAplicadaSchema.shape.questoes.safeParse(aplicada.questoes).success).toBe(true)
    expect(minhaAtividadeSchema.shape.questoes.safeParse(0).success).toBe(true)
    expect(atividadeEnviadaResponseSchema.shape.questoes.safeParse(0).success).toBe(true)
    expect(provaResponseSchema.shape.questoes.safeParse([]).success).toBe(true)
    expect(meuDiagnosticoResponseSchema.shape.total.safeParse(0).success).toBe(true)
    expect(meuDiagnosticoResponseSchema.shape.questoes.safeParse([]).success).toBe(true)
    expect(resumoDoLoteSchema.shape.questoes.safeParse(0).success).toBe(true)
    expect(resumoDoLoteSchema.shape.porQuestao.safeParse([]).success).toBe(true)
    expect(correcaoDoAlunoSchema.shape.total.safeParse(0).success).toBe(true)
    expect(destaqueAbertoResponseSchema.shape.respostas.safeParse([]).success).toBe(true)
  })

  it('aplicar traz a rubrica à mostra por padrão e a correção cega sem valor quando ausente, e o professor pode desligar as duas (RF7, RF13)', () => {
    const corpo = { artefatoId: UM_ID, turmaId: OUTRO_ID, avaliativa: false }
    const semEscolha = aplicarAtividadeRequestSchema.parse(corpo)
    expect(semEscolha).toMatchObject({ mostrarRubrica: true })
    // Sem padrão na correção cega: o servidor distingue o ausente do `true`, que no papel é recusado (assistente-e-papel-na-discursiva).
    expect(semEscolha.correcaoCega).toBeUndefined()
    expect(aplicarAtividadeRequestSchema.parse({ ...corpo, mostrarRubrica: false, correcaoCega: false })).toMatchObject({ mostrarRubrica: false, correcaoCega: false })
  })

  it('o artefato diz se foi escrito à mão', () => {
    expect(artefatoResumidoSchema.shape.escritoAMao.safeParse(true).success).toBe(true)
    expect(artefatoResumidoSchema.shape.escritoAMao.safeParse('sim').success).toBe(false)
  })

  it('a recusa do cartão Rubrica tem frase própria, que diz o que fazer (assistente-e-papel-na-discursiva; D55)', () => {
    expect(MENSAGENS_DE_ERRO[ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO]).toContain('essa correção é sua')
    expect(MENSAGENS_DE_ERRO[ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO]).toContain('Tire do enunciado')
  })

  it('os quatro erros novos têm frase própria', () => {
    const novos = [ErrorCode.TEXTO_ACIMA_DO_LIMITE, ErrorCode.NIVEL_INVALIDO, ErrorCode.DISCURSIVAS_PENDENTES, ErrorCode.MODO_INVALIDO]
    for (const codigo of novos) {
      expect(MENSAGENS_DE_ERRO[codigo], codigo).toEqual(expect.stringMatching(/\S/))
      expect(MENSAGENS_DE_ERRO[codigo], codigo).not.toBe(MENSAGENS_DE_ERRO.ERRO_INTERNO)
    }
    expect(new Set(novos.map((codigo) => MENSAGENS_DE_ERRO[codigo])).size).toBe(4)
  })
})

describe('os pisos e tetos dos contratos', () => {
  const daProva = { numero: 4, formato: 'discursiva', enunciado: 'Explique.', limiteDeCaracteres: 800, texto: '', sequencia: null }
  const correcao = { niveis: [0], devolutiva: 'Volte ao texto.', corrigidaEm: AGORA, aprovada: false }
  const paraCorrigir = { ref: '0123456789abcdef0123456789abcdef', ordem: 1, texto: '', emBranco: true }
  const doDiagnostico = { numero: 4, formato: 'discursiva', enunciado: 'Explique.', rubrica: rubrica(), texto: 'Resposta.', emBranco: false, correcao: { niveis: [1], devolutiva: 'Bom.', corrigidaPor: { nome: 'Professora Sintética' } } }
  const rejeita = (schema: { safeParse(valor: unknown): { success: boolean } }, base: object, campos: readonly object[]) => {
    expect(aceita(schema, base)).toBe(true)
    for (const campo of campos) expect(aceita(schema, { ...base, ...campo }), JSON.stringify(campo).slice(0, 80)).toBe(false)
  }

  it('quem escreve à mão manda turma e disciplina como id', () => {
    const aMao = { chaveEnvio: UM_ID, turmaId: UM_ID, disciplinaId: OUTRO_ID, titulo: 'Redação', discursivas: [{ ...discursiva }] }
    rejeita(escreverArtefatoRequestSchema, aMao, [{ turmaId: 'turma' }, { disciplinaId: 'disciplina' }])
  })

  it('a discursiva da prova: o número vai de 1 a 20, os textos não são vazios e o limite é positivo', () => {
    expect(aceita(discursivaDaProvaSchema, { ...daProva, numero: 1 })).toBe(true)
    expect(aceita(discursivaDaProvaSchema, { ...daProva, numero: 20 })).toBe(true)
    rejeita(discursivaDaProvaSchema, daProva, [{ numero: 0 }, { numero: 21 }, { numero: 1.5 }, { enunciado: '' }, { genero: '' }, { textoMotivador: '' }, { limiteDeCaracteres: 0 }])
  })

  it('a resposta para corrigir: a ordem começa em 1, o aluno tem id e nome, e a correção tem nível de 0 em diante, de 1 a 6 deles, e devolutiva não vazia', () => {
    rejeita(respostaParaCorrigirSchema, { ...paraCorrigir, correcao, aluno: { id: UM_ID, nome: 'Aluno Sintético' } }, [
      { ordem: 0 },
      { aluno: { id: 'aluno', nome: 'Aluno Sintético' } },
      { aluno: { id: UM_ID, nome: '' } },
      { correcao: { ...correcao, niveis: [] } },
      { correcao: { ...correcao, niveis: [-1] } },
      { correcao: { ...correcao, niveis: [0, 0, 0, 0, 0, 0, 0] } },
      { correcao: { ...correcao, devolutiva: '' } },
    ])
    const questao = { formato: 'discursiva', enunciado: 'Explique.', limiteDeCaracteres: 800, rubrica: rubrica() }
    expect(aceita(respostasDiscursivasResponseSchema, { cega: true, revelada: false, questao, respostas: varias(MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA, paraCorrigir) })).toBe(true)
    expect(aceita(respostasDiscursivasResponseSchema, { cega: true, revelada: false, questao, respostas: varias(MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA + 1, paraCorrigir) })).toBe(false)
    expect(aceita(respostasDiscursivasResponseSchema, { cega: true, revelada: false, respostas: [] })).toBe(false)
    rejeita(questaoParaCorrigirSchema, questao, [{ enunciado: '' }, { genero: '' }, { textoMotivador: '' }, { limiteDeCaracteres: 0 }, { habilidade: null }])
  })

  it('o diagnóstico: os textos não são vazios, e quem corrigiu tem nome', () => {
    rejeita(discursivaDoDiagnosticoSchema, doDiagnostico, [
      { enunciado: '' },
      { genero: '' },
      { textoMotivador: '' },
      { correcao: { ...doDiagnostico.correcao, devolutiva: '' } },
      { correcao: { ...doDiagnostico.correcao, corrigidaPor: { nome: '' } } },
    ])
  })

  it('o registro da validação: contagens de zero em diante e no máximo 200 corretores; na tela, o nome não é vazio', () => {
    const zero = { corrigidas: 0, emBranco: 0, cega: false, corrigidasPor: [] }
    rejeita(discursivasApresentadasSchema, zero, [{ corrigidas: -1 }, { emBranco: -1 }, { corrigidasPor: varias(MAXIMO_DE_ALUNOS_NO_LOTE + 1, UM_ID) }])
    rejeita(discursivasDaTelaSchema, zero, [{ corrigidasPor: [{ id: UM_ID, nome: '' }] }, { corrigidasPor: varias(MAXIMO_DE_ALUNOS_NO_LOTE + 1, { id: UM_ID, nome: null }) }])
  })

  it('as listas de discursivas da prova e do diagnóstico têm o teto das questões, e são opcionais', () => {
    const naProva = provaResponseSchema.shape.discursivas
    const noDiagnostico = meuDiagnosticoResponseSchema.shape.discursivas
    expect([aceita(naProva, undefined), aceita(noDiagnostico, undefined)]).toEqual([true, true])
    expect([aceita(naProva, varias(20, daProva)), aceita(noDiagnostico, varias(20, doDiagnostico))]).toEqual([true, true])
    expect([aceita(naProva, varias(21, daProva)), aceita(noDiagnostico, varias(21, doDiagnostico))]).toEqual([false, false])
  })
})

describe('o que a discursiva ganha com a IA e com o papel (assistente-e-papel-na-discursiva)', () => {
  const citacao = { materialId: UM_ID, pagina: 3, trecho: 'O rio atravessa a cidade.' }
  const { habilidade: _habilidade, ...campos } = discursiva
  const escrita = { ...campos, habilidade: null }

  it('a discursiva gravada e a escrita levam a página do material, ou nenhuma; a citação incompleta é recusada', () => {
    for (const schema of [discursivaSchema, discursivaEscritaSchema]) {
      expect(aceita(schema, escrita)).toBe(true)
      expect(schema.parse({ ...escrita, citacao }).citacao).toEqual(citacao)
      expect(aceita(schema, { ...escrita, citacao: { materialId: UM_ID, pagina: 3 } })).toBe(false)
    }
  })

  it('no diagnóstico do papel o texto é nulo; sem o campo, é recusado', () => {
    const doDiagnostico = { numero: 4, formato: 'discursiva', enunciado: 'Explique.', rubrica: rubrica(), texto: null, emBranco: false, correcao: null }
    expect(aceita(discursivaDoDiagnosticoSchema, doDiagnostico)).toBe(true)
    const { texto: _texto, ...semTexto } = doDiagnostico
    expect(aceita(discursivaDoDiagnosticoSchema, semTexto)).toBe(false)
  })
})
