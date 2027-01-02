// O texto dos papéis com duas specs (X9, tarefa 3.0; cenarios.md, parte E): com dois Orquestradores, quem manda relatório
// usa o nome que veio no pedido, e a retro lê o tempo e registra a parada pelos comandos, e não à mão.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = join(import.meta.dirname, '..', '..', '..')
const IMPLEMENTADOR = '.claude/agents/implementador.md'
const MESA = '.claude/agents/mesa-de-revisao.md'
const VALIDADOR = '.claude/agents/validador.md'
const CORRIGIR = '.claude/skills/corrigir/SKILL.md'
const EXECUTAR = '.claude/skills/executar-task/SKILL.md'
const RETRO = '.claude/skills/retro/SKILL.md'
/** Os que mandam mensagem a quem conduz. O `arquiteto.md` entra com a tarefa 4.0. */
const PAPEIS = [IMPLEMENTADOR, MESA, VALIDADOR, CORRIGIR, EXECUTAR]

const REQUISITOS = [
  { arquivo: IMPLEMENTADOR, termo: 'envie ao Orquestrador que veio no `PEDIDO`' },
  { arquivo: MESA, termo: 'escalada ao Orquestrador que veio no `PEDIDO`' },
  { arquivo: VALIDADOR, termo: 'Você só fala com o Orquestrador que veio no `PEDIDO`' },
  { arquivo: CORRIGIR, termo: 'Envie ao Orquestrador que veio no `PEDIDO`' },
  { arquivo: EXECUTAR, termo: 'envie ao Orquestrador que veio no `PEDIDO`' },
  { arquivo: EXECUTAR, termo: 'Envie o relatório ao Orquestrador que veio no `PEDIDO`' },
  { arquivo: RETRO, termo: 'node tools/processo/linhas.ts tempo $ARGUMENTS' },
  { arquivo: RETRO, termo: '--descontar <de>..<ate>' },
  { arquivo: RETRO, termo: 'node tools/processo/maquina.ts parada "<seu terminal>"' },
  { arquivo: RETRO, termo: 'node tools/processo/maquina.ts parada --limpa "<seu terminal>"' },
  { arquivo: RETRO, termo: 'no Arquiteto que ficou livre' },
]

/** O que a skill não pode voltar a mandar: o nome fixo do Orquestrador, o status à mão e a conta à mão. */
const PROIBIDOS = [
  ...PAPEIS.map((arquivo) => ({ arquivo, padrao: /(?:ao|com o)\s+`?Orquestrador`?(?!\s+que\s+veio\s+no\s+`PEDIDO`)/, amostra: 'Envie ao Orquestrador o relatório.' })),
  { arquivo: RETRO, padrao: /maestri floor status/, amostra: 'maestri floor status "x" --state blocked' },
  { arquivo: RETRO, padrao: /intervalo entre commits/, amostra: 'mediana por tarefa (intervalo entre commits)' },
]

const padrao = (termo: string) => new RegExp(termo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'g')
const textos = (): Record<string, string> => Object.fromEntries([...PAPEIS, RETRO].map((arquivo) => [arquivo, readFileSync(join(RAIZ, arquivo), 'utf8')]))
const faltando = (arquivos: Record<string, string>) => REQUISITOS.filter(({ arquivo, termo }) => !padrao(termo).test(arquivos[arquivo] ?? '')).map(({ termo }) => termo)
const sobrando = (arquivos: Record<string, string>) => PROIBIDOS.filter(({ arquivo, padrao }) => padrao.test(arquivos[arquivo] ?? '')).map(({ arquivo }) => arquivo)

describe('os papéis respondem ao Orquestrador do pedido, e a retro usa os comandos', () => {
  it('os termos estão todos, e o que saiu não voltou', () => {
    expect(faltando(textos())).toEqual([])
    expect(sobrando(textos())).toEqual([])
  })

  it.each(REQUISITOS)('sem "$termo" em $arquivo, vermelho', ({ arquivo, termo }) => {
    const hoje = textos()
    const amostra = { ...hoje, [arquivo]: (hoje[arquivo] ?? '').replace(padrao(termo), 'x') }
    expect(amostra[arquivo]).not.toBe(hoje[arquivo])
    expect(faltando(amostra)).toContain(termo)
  })

  it.each(PROIBIDOS)('com "$amostra" de volta em $arquivo, vermelho', ({ arquivo, amostra }) => {
    const hoje = textos()
    expect(sobrando({ ...hoje, [arquivo]: `${hoje[arquivo] ?? ''}\n${amostra}\n` })).toEqual([arquivo])
  })

  it('os comandos citados existem', () => {
    for (const [arquivo, subcomando] of [
      ['tools/processo/linhas.ts', 'tempo'],
      ['tools/processo/maquina.ts', 'parada'],
    ] as const) {
      expect(existsSync(join(RAIZ, arquivo))).toBe(true)
      expect(readFileSync(join(RAIZ, arquivo), 'utf8')).toContain(`comando === '${subcomando}'`)
    }
  })
})
