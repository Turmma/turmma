import { describe, expect, it } from 'vitest'
import { abaixoDaMetade, atividadesDevidas, type AcertoNaAtividade, type AplicacaoDaAtividade } from './atencao.js'

/** A regra da D88 (atencao-na-turma, 1.0; Tech Spec, seção 5, passos 2 e 3; `cenarios.md` §1, RF1). */

const fato = (atividadeId: string, acertos: number, total: number, codigo: string | null = 'EF07MA01', alunoId = 'ana'): AcertoNaAtividade => ({ alunoId, codigo, atividadeId, acertos, total })

describe('abaixo da metade numa habilidade', () => {
  it('3 de 8 em 2 atividades entra, com a soma', () => {
    expect(abaixoDaMetade([fato('p1', 1, 4), fato('p2', 2, 4)])).toEqual([{ alunoId: 'ana', codigo: 'EF07MA01', acertos: 3, total: 8, atividades: 2 }])
  })

  it('3 de 8 em 1 atividade não entra', () => {
    expect(abaixoDaMetade([fato('p1', 3, 8)])).toEqual([])
  })

  it('duas aplicações da mesma atividade contam como 1 atividade', () => {
    expect(abaixoDaMetade([fato('p1', 1, 4), fato('p1', 2, 4)])).toEqual([])
  })

  it('1 de 3 em 2 atividades não entra: são só 3 questões', () => {
    expect(abaixoDaMetade([fato('p1', 1, 2), fato('p2', 0, 1)])).toEqual([])
  })

  it('2 de 4 em 2 atividades não entra: é exatamente a metade', () => {
    expect(abaixoDaMetade([fato('p1', 1, 2), fato('p2', 1, 2)])).toEqual([])
  })

  it('1 de 4 em 2 atividades entra', () => {
    expect(abaixoDaMetade([fato('p1', 1, 2), fato('p2', 0, 2)])).toEqual([{ alunoId: 'ana', codigo: 'EF07MA01', acertos: 1, total: 4, atividades: 2 }])
  })

  it('a questão sem habilidade não vira motivo: 0 de 6 em 3 atividades', () => {
    expect(abaixoDaMetade([fato('p1', 0, 2, null), fato('p2', 0, 2, null), fato('p3', 0, 2, null)])).toEqual([])
  })

  it('não soma dois alunos: cada um tem 1 atividade só', () => {
    expect(abaixoDaMetade([fato('p1', 0, 2, 'EF07MA01', 'ana'), fato('p2', 0, 2, 'EF07MA01', 'bia')])).toEqual([])
  })

  it('não soma duas habilidades: cada uma tem 1 atividade só', () => {
    expect(abaixoDaMetade([fato('p1', 0, 2, 'EF07MA01'), fato('p2', 0, 2, 'EF07MA02')])).toEqual([])
  })

  it('marca por aluno e por habilidade, e deixa de fora quem acertou mais', () => {
    const fatos = [
      fato('p1', 0, 2, 'EF07MA01', 'ana'),
      fato('p1', 2, 2, 'EF07MA02', 'ana'),
      fato('p1', 2, 2, 'EF07MA01', 'bia'),
      fato('p1', 0, 2, 'EF07MA02', 'bia'),
      fato('p2', 1, 2, 'EF07MA01', 'ana'),
      fato('p2', 2, 2, 'EF07MA02', 'ana'),
      fato('p2', 1, 2, 'EF07MA01', 'bia'),
      fato('p2', 0, 2, 'EF07MA02', 'bia'),
    ]
    expect(abaixoDaMetade(fatos)).toEqual([
      { alunoId: 'ana', codigo: 'EF07MA01', acertos: 1, total: 4, atividades: 2 },
      { alunoId: 'bia', codigo: 'EF07MA02', acertos: 0, total: 4, atividades: 2 },
    ])
  })
})

describe('as atividades devidas', () => {
  const DESDE = new Date('2026-05-04T12:00:00.000Z')
  const ANTES = new Date('2026-05-04T11:59:59.999Z')
  const DEPOIS = new Date('2026-05-10T12:00:00.000Z')

  const original = (mudanca: Partial<AplicacaoDaAtividade> = {}): AplicacaoDaAtividade => ({ atividadeId: 'p1', estado: 'encerrada', aplicadaEm: DEPOIS, segundaChamadaDe: null, ...mudanca })
  const segundaChamada = (mudanca: Partial<AplicacaoDaAtividade> = {}) => original({ segundaChamadaDe: 'aplicacao-original', ...mudanca })
  const devidas = (...aplicacoes: AplicacaoDaAtividade[]) => [...atividadesDevidas(aplicacoes, DESDE)]

  it('aplicada no mesmo instante em que o aluno entrou é devida', () => {
    expect(devidas(original({ aplicadaEm: DESDE }))).toEqual(['p1'])
  })

  it('aplicada antes de o aluno entrar não é devida', () => {
    expect(devidas(original({ aplicadaEm: ANTES }))).toEqual([])
  })

  it('aberta não é devida', () => {
    expect(devidas(original({ estado: 'aberta' }))).toEqual([])
  })

  it('original encerrada e adaptada aberta não é devida', () => {
    expect(devidas(original(), original({ estado: 'aberta' }))).toEqual([])
    expect(devidas(original({ estado: 'aberta' }), original())).toEqual([])
  })

  it('a aberta de antes de o aluno entrar também segura a atividade', () => {
    expect(devidas(original({ estado: 'aberta', aplicadaEm: ANTES }), original())).toEqual([])
  })

  it('basta uma aplicação em ou depois de o aluno entrar, com todas encerradas', () => {
    expect(devidas(original({ aplicadaEm: ANTES }), original())).toEqual(['p1'])
    expect(devidas(original(), original({ aplicadaEm: ANTES }))).toEqual(['p1'])
  })

  it('original encerrada e segunda chamada aberta é devida', () => {
    expect(devidas(original(), segundaChamada({ estado: 'aberta' }))).toEqual(['p1'])
  })

  it('segunda chamada aplicada depois de o aluno entrar, com a original antes, não torna devida', () => {
    expect(devidas(original({ aplicadaEm: ANTES }), segundaChamada())).toEqual([])
  })

  it('cada atividade responde por si', () => {
    expect(devidas(original({ atividadeId: 'p1', estado: 'aberta' }), original({ atividadeId: 'p2' }), original({ atividadeId: 'p3', aplicadaEm: ANTES }))).toEqual(['p2'])
  })
})
