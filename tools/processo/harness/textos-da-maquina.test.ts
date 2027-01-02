// O texto que manda usar o registro da máquina (X9, tarefa 1.0; RF12): quem registra decisão pede o número ao `maquina.ts`, e
// a só de processo não ganha linha própria no índice. Sem o texto, o comando existe e ninguém o usa.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = join(import.meta.dirname, '..', '..', '..')
const SKILL = '.claude/skills/registrar-decisao/SKILL.md'
const SEM_MAESTRI = 'docs/processo-sem-maestri.md'

const REQUISITOS = [
  { arquivo: SKILL, termo: 'node tools/processo/maquina.ts decisao "<título>"', subcomando: 'decisao' },
  { arquivo: SKILL, termo: 'Decisão só de processo, infraestrutura ou MVP não ganha linha própria', subcomando: null },
  { arquivo: SKILL, termo: 'entra na linha que as agrupa', subcomando: null },
  { arquivo: SEM_MAESTRI, termo: 'node tools/processo/maquina.ts dono <funcionalidade>', subcomando: 'dono' },
  { arquivo: SEM_MAESTRI, termo: 'Sem o Maestri não há `MAESTRI_TERMINAL_ID`, e o dono se registra pelo nome', subcomando: null },
]

const padrao = (termo: string) => new RegExp(termo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'g')
const textos = () => Object.fromEntries([SKILL, SEM_MAESTRI].map((arquivo) => [arquivo, readFileSync(join(RAIZ, arquivo), 'utf8')]))
const faltando = (arquivos: Record<string, string>) => REQUISITOS.filter(({ arquivo, termo }) => !padrao(termo).test(arquivos[arquivo] ?? '')).map(({ termo }) => termo)

describe('os textos que citam o `maquina.ts`', () => {
  it('estão todos nos arquivos', () => {
    expect(faltando(textos())).toEqual([])
  })

  it.each(REQUISITOS)('sem "$termo" em $arquivo, vermelho', ({ arquivo, termo }) => {
    const hoje = textos()
    const amostra = { ...hoje, [arquivo]: (hoje[arquivo] ?? '').replace(padrao(termo), 'x') }
    expect(amostra[arquivo]).not.toBe(hoje[arquivo])
    expect(faltando(amostra)).toContain(termo)
  })

  it('o comando citado existe', () => {
    const caminho = join(RAIZ, 'tools/processo/maquina.ts')
    expect(existsSync(caminho)).toBe(true)
    const fonte = readFileSync(caminho, 'utf8')
    const citados = REQUISITOS.flatMap(({ subcomando }) => (subcomando === null ? [] : [subcomando]))
    expect(citados).toEqual(['decisao', 'dono'])
    for (const subcomando of citados) expect(fonte).toContain(`comando === '${subcomando}'`)
  })
})
