import type { Sinal } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import * as textos from './sinais'
import { formatDayAndTime } from '../../../format'
import { emQueEstava, falaDoGrupo, horaDoUltimoAviso, ondeFoi, perguntasSemResposta, porNome, separarSinais, TEXTO_DA_ATENCAO_HUMANA, textoDaHoraDoAviso, textoDoSinal, tituloDaAtencaoHumana, tituloDaAtencaoHumanaNoPainel, trocasDeHoje } from './sinais'

const id = (final: string) => `0190f5a0-0000-7000-8000-0000000000${final}`
const REFERENCIAS = { atividades: { [id('a1')]: 'Atividade — Estequiometria' }, materiais: { [id('b1')]: 'Química 2' } }
const aluno = { id: id('01'), nome: 'Aluno sintético 01' }

describe('os sinais do Tutor: só o trabalho, e onde', () => {
  it('o grupo é dito sem nome de ninguém, com o número e onde foi', () => {
    expect(falaDoGrupo({ tipo: 'travou', atividadeAplicadaId: id('a1'), questao: 3, alunos: 8 }, REFERENCIAS)).toBe('8 alunos travaram na questão 3 de "Atividade — Estequiometria".')
    // Os sinais de página de material vêm num grupo só, sem atividade: a tela diz que foi no material.
    expect(falaDoGrupo({ tipo: 'duvida_repetida', atividadeAplicadaId: null, questao: null, alunos: 3 }, REFERENCIAS)).toBe('3 alunos repetiram a mesma dúvida no material da turma.')
  })

  it.each([
    ['travou', 'travaram'],
    ['resposta_pronta', 'pediram a resposta pronta'],
    ['duvida_repetida', 'repetiram a mesma dúvida'],
  ] as const)('RF4: o grupo de 1 e de 2 alunos em "%s" sai como "Menos de 3", e o de 3 com o número', (tipo, verbo) => {
    const fala = (alunos: number) => falaDoGrupo({ tipo, atividadeAplicadaId: id('a1'), questao: 2, alunos }, REFERENCIAS)
    const onde = 'na questão 2 de "Atividade — Estequiometria".'
    expect([fala(1), fala(2), fala(3)]).toEqual([`Menos de 3 alunos ${verbo} ${onde}`, `Menos de 3 alunos ${verbo} ${onde}`, `3 alunos ${verbo} ${onde}`])
  })

  it('o sinal de um aluno diz o que aconteceu e onde: na questão da atividade, ou na página do material', () => {
    const base = { id: id('s1'), aluno, criadoEm: '2026-10-05T13:00:00.000Z' }
    expect(textoDoSinal({ ...base, tipo: 'travou', atividadeAplicadaId: id('a1'), questao: 3, materialId: null, pagina: null }, REFERENCIAS)).toBe('Travou na questão 3 de "Atividade — Estequiometria"')
    expect(textoDoSinal({ ...base, tipo: 'duvida_repetida', atividadeAplicadaId: null, questao: null, materialId: id('b1'), pagina: 142 }, REFERENCIAS)).toBe('Repetiu a mesma dúvida na página 142 de "Química 2"')
    expect(textoDoSinal({ ...base, tipo: 'resposta_pronta', atividadeAplicadaId: null, questao: null, materialId: null, pagina: null }, REFERENCIAS)).toBe('Pediu a resposta pronta')
  })

  it('a referência que a tela não conhece não vira "undefined"', () => {
    expect(ondeFoi({ atividadeAplicadaId: id('a9'), questao: 2, materialId: null, pagina: null }, REFERENCIAS)).toBe('na questão 2 de uma atividade')
    expect(ondeFoi({ atividadeAplicadaId: id('a9'), questao: null, materialId: null, pagina: null }, REFERENCIAS)).toBe('em uma atividade')
    expect(ondeFoi({ atividadeAplicadaId: id('a1'), questao: null, materialId: null, pagina: null }, REFERENCIAS)).toBe('em "Atividade — Estequiometria"')
    expect(ondeFoi({ atividadeAplicadaId: null, questao: null, materialId: id('b9'), pagina: null }, REFERENCIAS)).toBe('em "material da escola"')
  })

  it('D36: a atenção humana vem à parte, sem referência e sem conteúdo', () => {
    const sinais: Sinal[] = [
      { id: id('s1'), tipo: 'travou', aluno, atividadeAplicadaId: id('a1'), questao: 3, materialId: null, pagina: null, criadoEm: '2026-10-05T13:00:00.000Z' },
      { id: id('s2'), tipo: 'atencao_humana', aluno, criadoEm: '2026-10-05T13:05:00.000Z' },
    ]
    const { atencao, trabalho } = separarSinais(sinais)
    expect(atencao.map((sinal) => sinal.id)).toEqual([id('s2')])
    expect(trabalho.map((sinal) => sinal.id)).toEqual([id('s1')])
    // O sinal de atenção humana só tem quem e quando: o tipo nem tem onde guardar atividade, página ou texto.
    expect(Object.keys(atencao[0] ?? {}).sort()).toEqual(['aluno', 'criadoEm', 'id', 'tipo'])
  })

  it('o uso diz as trocas de hoje contra o limite e em que o aluno estava, sem contar tempo', () => {
    expect(trocasDeHoje({ trocasHoje: 12 }, 60)).toBe('12 de 60')
    expect(emQueEstava({ ultimaReferencia: { atividadeAplicadaId: id('a1'), questao: 4, materialId: null, pagina: null } }, REFERENCIAS)).toBe('Na questão 4 de "Atividade — Estequiometria"')
    expect(emQueEstava({ ultimaReferencia: { atividadeAplicadaId: null, questao: null, materialId: null, pagina: null } }, REFERENCIAS)).toBe('Sem atividade nem material')
  })

  it('as perguntas sem resposta: o número no plural e no singular, e nada com zero', () => {
    expect(perguntasSemResposta({ semRespostaHoje: 2 })).toBe('2 perguntas que o Tutor não respondeu hoje')
    expect(perguntasSemResposta({ semRespostaHoje: 1 })).toBe('1 pergunta que o Tutor não respondeu hoje')
    expect(perguntasSemResposta({ semRespostaHoje: 0 })).toBeNull()
  })

  it('regra 70, item 7: nenhum texto fixo fala em tempo parado, ociosidade, atenção, humor ou emoção do aluno', () => {
    const fixos = [...Object.values(textos).flatMap((valor) => (typeof valor === 'string' ? [valor] : [])), ...textos.QUANDO_O_TUTOR_AVISA, ...[1, 3].flatMap((quantos) => [tituloDaAtencaoHumana(quantos), tituloDaAtencaoHumanaNoPainel(quantos)]), ...[1, 2].map((quantas) => perguntasSemResposta({ semRespostaHoje: quantas }) ?? '')]
    expect(fixos.length).toBeGreaterThanOrEqual(2)
    for (const texto of fixos) expect(texto).not.toMatch(/ocios|parado|distra|desatent|humor|triste|ansios|emoç/i)
  })
})

describe('o aviso de atenção humana (D36)', () => {
  it('RF4: o título do aviso de 1 e de 2 alunos diz "Menos de 3", e o de 3 diz o número', () => {
    expect([1, 2, 3].map(tituloDaAtencaoHumana)).toEqual(['Menos de 3 alunos precisam de um adulto', 'Menos de 3 alunos precisam de um adulto', '3 alunos precisam de um adulto'])
  })

  it('o título do painel "Ver quem" diz o número exato, no singular e no plural', () => {
    expect([1, 2, 3].map(tituloDaAtencaoHumanaNoPainel)).toEqual(['Um aluno precisa de um adulto', '2 alunos precisam de um adulto', '3 alunos precisam de um adulto'])
  })

  it('o que fazer fala no plural, sem dizer quantos são nem o que foi dito', () => {
    expect(TEXTO_DA_ATENCAO_HUMANA).toContain('procure cada aluno pessoalmente')
    expect(TEXTO_DA_ATENCAO_HUMANA).toContain('O que foi dito não aparece aqui')
    expect(TEXTO_DA_ATENCAO_HUMANA).not.toMatch(/\b(o|ao|um) aluno\b|\d/i)
  })
})

describe('o aviso de Hoje diz a hora, e a ordem do painel é a de nome (telas do professor, 10.0)', () => {
  it('a hora é a do aviso mais recente, como hora, na ordem em que a API os deu ou fora dela; sem aviso, nenhuma', () => {
    const velho = { criadoEm: '2026-10-05T13:40:00.000Z' }
    const novo = { criadoEm: '2026-10-05T13:50:00.000Z' }
    expect(horaDoUltimoAviso([velho, novo])).toBe(formatDayAndTime(novo.criadoEm))
    expect(horaDoUltimoAviso([novo, velho])).toBe(formatDayAndTime(novo.criadoEm))
    expect(horaDoUltimoAviso([velho])).toBe(formatDayAndTime(velho.criadoEm))
    expect(horaDoUltimoAviso([])).toBeUndefined()
    // Dois avisos do mesmo instante dão a mesma hora; um aviso de outro dia ganha de um mais tarde do dia anterior.
    expect(horaDoUltimoAviso([{ criadoEm: '2026-10-05T23:00:00.000Z' }, { criadoEm: '2026-10-06T01:00:00.000Z' }])).toBe(formatDayAndTime('2026-10-06T01:00:00.000Z'))
  })

  it('a hora é dita como hora, nunca como "há X minutos" (D69)', () => {
    expect(textoDaHoraDoAviso('05/10, 10h40')).toBe('Aviso mais recente: 05/10, 10h40')
    expect(textoDaHoraDoAviso('05/10, 10h40')).not.toMatch(/há \d|ocios|parado/i)
  })

  it('em ordem de nome, com acento e número por valor; o mesmo nome fica na ordem em que veio', () => {
    const itens = [
      { id: 'a', nome: 'Zélia' },
      { id: 'b', nome: 'Ana 10' },
      { id: 'c', nome: 'Ana 2' },
      { id: 'd', nome: 'Álvaro' },
      { id: 'e', nome: 'Ana 2' },
    ]
    expect(porNome(itens, (item) => item.nome).map((item) => item.id)).toEqual(['d', 'c', 'e', 'b', 'a'])
    // Não muda a lista de quem chamou.
    expect(itens.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})
