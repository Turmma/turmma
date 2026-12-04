import { describe, expect, it } from 'vitest'
import { atencaoDaTurmaResponseSchema, contagemProjetadaSchema, evolucaoDaTurmaResponseSchema, fichaDoAlunoResponseSchema, pisoDeTres } from './atencao.js'

/** Os contratos de "Atenção na turma" e o piso de 3 (atencao-na-turma, 1.0; Tech Spec, seção 4; `cenarios.md` §1). */

const ID = '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'
const QUANDO = '2026-11-12T13:00:00.000Z'
const HABILIDADE = { codigo: 'EF07MA01', descricao: 'Resolver problemas com números naturais' }

const abaixo = { tipo: 'abaixo_da_metade', habilidade: HABILIDADE, acertos: 3, total: 8, atividades: 2 }
const naoEnviou = { tipo: 'nao_enviou', atividadeId: ID, titulo: 'Prova de frações', encerradaEm: QUANDO }
const emAtencao = { alunoId: ID, nome: 'Aluna Inventada', motivos: [abaixo, naoEnviou] }
const atencao = { alunos: [emAtencao], truncada: false }

const atividadeNaHabilidade = { id: ID, titulo: 'Prova de frações', data: QUANDO, acertos: 2, total: 4 }
const habilidadeNaFicha = { habilidade: HABILIDADE, acertos: 3, total: 8, atividades: [atividadeNaHabilidade] }
const entrega = { atividadeId: ID, titulo: 'Prova de frações', data: QUANDO, situacao: 'enviou', enviadaEm: QUANDO, correcao: 'aprovada' }
const contestacao = { atividadeId: ID, titulo: 'Prova de frações', questao: 1, alternativa: 0, situacao: 'aberta', criadaEm: QUANDO, decididaEm: null }
const aluno = { id: ID, nome: 'Aluna Inventada' }
const ficha = { aluno, saiuDaTurma: false, desde: QUANDO, porHabilidade: [habilidadeNaFicha], entregas: [entrega], motivos: [abaixo], contestacoes: [contestacao], truncada: false }

const ponto = { id: ID, titulo: 'Prova de frações', data: QUANDO, alunosCorrigidos: 5, acertos: 10, total: 20 }
const habilidadeDaTurma = { habilidade: HABILIDADE, alunosCorrigidos: 5, alunosAbaixoDaMetade: 'menos_de_3', acertos: 10, total: 20, atividades: [ponto] }
const semHabilidade = { habilidade: null, alunosCorrigidos: 0, atividades: [{ id: ID, titulo: 'Prova de frações', data: QUANDO, alunosCorrigidos: 'menos_de_3' }] }
const evolucao = { lotesAprovados: 2, porHabilidade: [habilidadeDaTurma, semHabilidade], truncada: false }

const comAtencao = (mudanca: object) => ({ ...atencao, alunos: [{ ...emAtencao, ...mudanca }] })
const comMotivo = (motivo: object) => comAtencao({ motivos: [motivo] })
const comHabilidadeNaFicha = (mudanca: object) => ({ ...ficha, porHabilidade: [{ ...habilidadeNaFicha, ...mudanca }] })
const comEntrega = (mudanca: object) => ({ ...ficha, entregas: [{ ...entrega, ...mudanca }] })
const comContestacao = (mudanca: object) => ({ ...ficha, contestacoes: [{ ...contestacao, ...mudanca }] })
const comLinha = (mudanca: object) => ({ ...evolucao, porHabilidade: [{ ...habilidadeDaTurma, ...mudanca }] })
const comPonto = (mudanca: object) => comLinha({ atividades: [{ ...ponto, ...mudanca }] })

const aceita = (schema: { safeParse: (valor: unknown) => { success: boolean } }, valor: unknown) => schema.safeParse(valor).success
const vezes = <T>(quantas: number, item: T): T[] => Array.from({ length: quantas }, () => item)

describe('o piso de 3 da tela projetada', () => {
  it.each([
    [0, 0],
    [1, 'menos_de_3'],
    [2, 'menos_de_3'],
    [3, 3],
    [45, 45],
  ] as const)('pisoDeTres com %s alunos é %s', (alunos, projetada) => {
    expect(pisoDeTres(alunos)).toBe(projetada)
  })

  it('contagemProjetadaSchema recusa 1 e 2', () => {
    expect(aceita(contagemProjetadaSchema, 1)).toBe(false)
    expect(aceita(contagemProjetadaSchema, 2)).toBe(false)
  })

  it('contagemProjetadaSchema aceita 0, 3, mais que 3 e "menos_de_3", e nada além disso', () => {
    for (const valor of [0, 3, 45, 'menos_de_3']) expect(aceita(contagemProjetadaSchema, valor), String(valor)).toBe(true)
    for (const valor of [-1, 3.5, '3', 'menos_de_2', null]) expect(aceita(contagemProjetadaSchema, valor), String(valor)).toBe(false)
  })
})

describe('o contrato de /atencao', () => {
  it('aceita a lista com os dois motivos', () => {
    expect(atencaoDaTurmaResponseSchema.parse(atencao)).toEqual(atencao)
  })

  it.each(['posicao', 'media', 'cor'])('o schema de /atencao recusa `%s` na resposta, no aluno e nos dois motivos', (campo) => {
    const mais = { [campo]: 1 }
    expect(aceita(atencaoDaTurmaResponseSchema, { ...atencao, ...mais })).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comAtencao(mais))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...abaixo, ...mais }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...naoEnviou, ...mais }))).toBe(false)
  })

  it('só entra na lista quem tem ao menos um motivo', () => {
    expect(aceita(atencaoDaTurmaResponseSchema, comAtencao({ motivos: [abaixo] }))).toBe(true)
    expect(aceita(atencaoDaTurmaResponseSchema, comAtencao({ motivos: [] }))).toBe(false)
  })

  it('o motivo de habilidade exige a habilidade, e acertos, questões e atividades dentro dos limites', () => {
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...abaixo, acertos: 0, total: 1, atividades: 1 }))).toBe(true)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...abaixo, habilidade: null }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...abaixo, acertos: -1 }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...abaixo, total: 0 }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...abaixo, atividades: 0 }))).toBe(false)
  })

  it('em /atencao, os ids são uuid, o nome e o título não são vazios e o encerramento é uma data', () => {
    expect(aceita(atencaoDaTurmaResponseSchema, comAtencao({ alunoId: 'aluno-1' }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comAtencao({ nome: '' }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...naoEnviou, atividadeId: 'p1' }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...naoEnviou, titulo: '' }))).toBe(false)
    expect(aceita(atencaoDaTurmaResponseSchema, comMotivo({ ...naoEnviou, encerradaEm: 'ontem' }))).toBe(false)
  })

  it('a lista vai até 200 alunos', () => {
    expect(aceita(atencaoDaTurmaResponseSchema, { ...atencao, alunos: vezes(200, emAtencao) })).toBe(true)
    expect(aceita(atencaoDaTurmaResponseSchema, { ...atencao, alunos: vezes(201, emAtencao) })).toBe(false)
  })
})

describe('o contrato da ficha', () => {
  it('aceita a ficha inteira e a de quem saiu da turma, sem número', () => {
    expect(fichaDoAlunoResponseSchema.parse(ficha)).toEqual(ficha)
    const saiu = { aluno, saiuDaTurma: true, desde: null, porHabilidade: [], entregas: [], motivos: [], contestacoes: [], truncada: false }
    expect(fichaDoAlunoResponseSchema.parse(saiu)).toEqual(saiu)
  })

  it('aceita a linha sem habilidade, a entrega sem hora e sem correção, e a contestação decidida', () => {
    expect(aceita(fichaDoAlunoResponseSchema, comHabilidadeNaFicha({ habilidade: null }))).toBe(true)
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega({ situacao: 'nao_enviou', enviadaEm: null, correcao: null }))).toBe(true)
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega({ situacao: 'aberta', correcao: 'esperando_voce' }))).toBe(true)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ situacao: 'aceita_esperando', decididaEm: QUANDO }))).toBe(true)
  })

  it('o schema da ficha recusa `media` na resposta, no aluno, na habilidade, na atividade, na entrega e na contestação', () => {
    const mais = { media: 7 }
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, ...mais })).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, aluno: { ...aluno, ...mais } })).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comHabilidadeNaFicha(mais))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comHabilidadeNaFicha({ atividades: [{ ...atividadeNaHabilidade, ...mais }] }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega(mais))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao(mais))).toBe(false)
  })

  it('a contestação da ficha não leva a justificativa nem quem decidiu', () => {
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ justificativa: 'A alternativa B está certa.' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ decididaPor: ID }))).toBe(false)
  })

  it('a entrega e a contestação só aceitam os valores das listas', () => {
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega({ situacao: 'atrasada' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega({ correcao: 'pendente' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ situacao: 'cancelada' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ questao: 0 }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ alternativa: 4 }))).toBe(false)
  })

  it('na ficha, os ids são uuid, o nome não é vazio e cada data é uma data', () => {
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, aluno: { ...aluno, id: 'aluno-1' } })).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, aluno: { ...aluno, nome: '' } })).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comHabilidadeNaFicha({ atividades: [{ ...atividadeNaHabilidade, id: 'p1' }] }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comHabilidadeNaFicha({ atividades: [{ ...atividadeNaHabilidade, data: 'ontem' }] }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega({ atividadeId: 'p1' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ atividadeId: 'p1' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega({ data: 'ontem' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comEntrega({ enviadaEm: 'ontem' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ criadaEm: 'ontem' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comContestacao({ decididaEm: 'ontem' }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, desde: 'ontem' })).toBe(false)
  })

  it('a ficha vai até 60 habilidades, 200 atividades em cada uma e nas entregas, e 700 contestações', () => {
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, porHabilidade: vezes(60, habilidadeNaFicha) })).toBe(true)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, porHabilidade: vezes(61, habilidadeNaFicha) })).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, comHabilidadeNaFicha({ atividades: vezes(200, atividadeNaHabilidade) }))).toBe(true)
    expect(aceita(fichaDoAlunoResponseSchema, comHabilidadeNaFicha({ atividades: vezes(201, atividadeNaHabilidade) }))).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, entregas: vezes(200, entrega) })).toBe(true)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, entregas: vezes(201, entrega) })).toBe(false)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, contestacoes: vezes(700, contestacao) })).toBe(true)
    expect(aceita(fichaDoAlunoResponseSchema, { ...ficha, contestacoes: vezes(701, contestacao) })).toBe(false)
  })
})

describe('o contrato de /evolucao', () => {
  it('aceita a habilidade com a soma e os pontos, e a linha sem habilidade sem acertos', () => {
    expect(evolucaoDaTurmaResponseSchema.parse(evolucao)).toEqual(evolucao)
  })

  it.each(['alunoId', 'nome'])('o schema de /evolucao recusa `%s` na resposta, na habilidade e no ponto', (campo) => {
    const mais = { [campo]: ID }
    expect(aceita(evolucaoDaTurmaResponseSchema, { ...evolucao, ...mais })).toBe(false)
    expect(aceita(evolucaoDaTurmaResponseSchema, comLinha(mais))).toBe(false)
    expect(aceita(evolucaoDaTurmaResponseSchema, comPonto(mais))).toBe(false)
  })

  it('nenhuma contagem de alunos de /evolucao aceita 1 ou 2', () => {
    for (const alunos of [1, 2]) {
      expect(aceita(evolucaoDaTurmaResponseSchema, comLinha({ alunosCorrigidos: alunos })), `habilidade ${alunos}`).toBe(false)
      expect(aceita(evolucaoDaTurmaResponseSchema, comLinha({ alunosAbaixoDaMetade: alunos })), `abaixo da metade ${alunos}`).toBe(false)
      expect(aceita(evolucaoDaTurmaResponseSchema, comPonto({ alunosCorrigidos: alunos })), `ponto ${alunos}`).toBe(false)
    }
  })

  it('em /evolucao, o id do ponto é uuid, a data dele é uma data e a conta de lotes aprovados não é negativa', () => {
    expect(aceita(evolucaoDaTurmaResponseSchema, { ...evolucao, lotesAprovados: 0 })).toBe(true)
    expect(aceita(evolucaoDaTurmaResponseSchema, { ...evolucao, lotesAprovados: -1 })).toBe(false)
    expect(aceita(evolucaoDaTurmaResponseSchema, comPonto({ id: 'p1' }))).toBe(false)
    expect(aceita(evolucaoDaTurmaResponseSchema, comPonto({ data: 'ontem' }))).toBe(false)
  })

  it('/evolucao vai até 60 habilidades e 200 atividades em cada uma', () => {
    expect(aceita(evolucaoDaTurmaResponseSchema, { ...evolucao, porHabilidade: vezes(60, habilidadeDaTurma) })).toBe(true)
    expect(aceita(evolucaoDaTurmaResponseSchema, { ...evolucao, porHabilidade: vezes(61, habilidadeDaTurma) })).toBe(false)
    expect(aceita(evolucaoDaTurmaResponseSchema, comLinha({ atividades: vezes(200, ponto) }))).toBe(true)
    expect(aceita(evolucaoDaTurmaResponseSchema, comLinha({ atividades: vezes(201, ponto) }))).toBe(false)
  })
})
