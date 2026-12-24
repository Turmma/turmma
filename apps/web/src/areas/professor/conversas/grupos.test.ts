import type { ResumoDaConversa } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { agruparPorDia } from './grupos'

/** O agrupamento da lista (chat-e-ferramentas-professor, 6.0; RF2). O relógio é dado: nada aqui depende do fuso da máquina. */
const conversa = (titulo: string, atualizadaEm: string): ResumoDaConversa => ({
  id: `0197a1c0-0000-7000-8000-${titulo.length.toString().padStart(12, '0')}`,
  titulo,
  atualizadaEm,
  anoLetivo: { id: '0197a1c0-0000-7000-8000-0000000000e1', ano: 2026 },
  somenteLeitura: false,
})

const nomesPorTitulo = (conversas: readonly ResumoDaConversa[], agora: string) =>
  agruparPorDia(conversas, new Date(agora)).map(({ nome, conversas: doGrupo }) => [nome, doGrupo.map((item) => item.titulo)])

describe('agruparPorDia', () => {
  it('23h30 em São Paulo é "Hoje", ainda que já seja o dia seguinte em UTC', () => {
    // 23h30 de 10/06 em São Paulo é 02h30 de 11/06 em UTC; agora é 23h50 de 10/06 em São Paulo.
    expect(nomesPorTitulo([conversa('tarde da noite', '2026-06-11T02:30:00.000Z')], '2026-06-11T02:50:00.000Z')).toEqual([['Hoje', ['tarde da noite']]])
    // E a das 23h30 da véspera, também já "amanhã" em UTC, é "Ontem" para quem a vê de manhã.
    expect(nomesPorTitulo([conversa('véspera', '2026-06-10T02:30:00.000Z')], '2026-06-10T12:00:00.000Z')).toEqual([['Ontem', ['véspera']]])
  })

  it('a fronteira de 1 dia: 00h00 de hoje é "Hoje", e 23h59 de ontem é "Ontem"', () => {
    const conversas = [conversa('meia-noite', '2026-06-10T03:00:00.000Z'), conversa('um minuto antes', '2026-06-10T02:59:00.000Z')]
    expect(nomesPorTitulo(conversas, '2026-06-10T15:00:00.000Z')).toEqual([
      ['Hoje', ['meia-noite']],
      ['Ontem', ['um minuto antes']],
    ])
  })

  it('a fronteira de 7 dias: o sétimo dia antes de hoje é "Últimos 7 dias", e o oitavo é "Mais antigas"', () => {
    const conversas = [conversa('anteontem', '2026-06-08T12:00:00.000Z'), conversa('sete dias', '2026-06-03T03:00:00.000Z'), conversa('oito dias atrás', '2026-06-03T02:59:00.000Z')]
    expect(nomesPorTitulo(conversas, '2026-06-10T15:00:00.000Z')).toEqual([
      ['Últimos 7 dias', ['anteontem', 'sete dias']],
      ['Mais antigas', ['oito dias atrás']],
    ])
  })

  it('os quatro nomes, na ordem em que as conversas vêm, e o grupo sem conversa não aparece', () => {
    const agora = '2026-06-10T15:00:00.000Z'
    const todas = [conversa('a', '2026-06-10T14:00:00.000Z'), conversa('bb', '2026-06-09T14:00:00.000Z'), conversa('ccc', '2026-06-05T14:00:00.000Z'), conversa('dddd', '2026-01-05T14:00:00.000Z')]
    expect(agruparPorDia(todas, new Date(agora)).map((grupo) => grupo.nome)).toEqual(['Hoje', 'Ontem', 'Últimos 7 dias', 'Mais antigas'])
    // Sem a de ontem, não há "Ontem".
    expect(agruparPorDia(todas.filter((item) => item.titulo !== 'bb'), new Date(agora)).map((grupo) => grupo.nome)).toEqual(['Hoje', 'Últimos 7 dias', 'Mais antigas'])
    expect(agruparPorDia([], new Date(agora))).toEqual([])
  })

  it('a data à frente do relógio da aba é "Hoje", e não um grupo a mais', () => {
    expect(nomesPorTitulo([conversa('relógio adiantado', '2026-06-11T15:00:00.000Z')], '2026-06-10T15:00:00.000Z')).toEqual([['Hoje', ['relógio adiantado']]])
  })
})
