// O texto que manda usar os comandos da lista (X9, tarefa 4.0; RF3, RF4 e RF15): sem ele, o comando existe e ninguém o roda.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = join(import.meta.dirname, '..', '..', '..')
const SKILL = '.claude/skills/criar-tasks/SKILL.md'
const MODELO = '.claude/skills/criar-tasks/tasks-template.md'
const ARQUITETO = '.claude/agents/arquiteto.md'

const REQUISITOS = [
  { arquivo: SKILL, termo: 'node tools/processo/estado.ts --pode-gerar-tarefas $ARGUMENTS' },
  { arquivo: SKILL, termo: 'node tools/processo/lista.ts $ARGUMENTS' },
  { arquivo: SKILL, termo: 'node tools/processo/migrations.ts conferir' },
  { arquivo: SKILL, termo: '**Fim estreito:** <arquivo e por que não se divide>' },
  { arquivo: SKILL, termo: '**Migrations reservadas:** 0083 a 0085' },
  { arquivo: MODELO, termo: '**Migrations reservadas:** nenhuma' },
  { arquivo: ARQUITETO, termo: 'node tools/processo/estado.ts --pode-gerar-tarefas <funcionalidade>' },
  { arquivo: ARQUITETO, termo: 'node tools/processo/maquina.ts parada "<seu nome>" "<a pergunta, em uma linha>"' },
  { arquivo: ARQUITETO, termo: 'node tools/processo/maquina.ts parada --limpa "<seu nome>"' },
  { arquivo: ARQUITETO, termo: 'Onde este papel diz "ao Orquestrador", é o que veio no `PEDIDO`' },
]

const ler = (arquivo: string) => readFileSync(join(RAIZ, arquivo), 'utf8')
const padrao = (termo: string) => new RegExp(termo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'g')
const textos = () => Object.fromEntries([SKILL, MODELO, ARQUITETO].map((arquivo) => [arquivo, ler(arquivo)]))
const faltando = (arquivos: Record<string, string>) => REQUISITOS.filter(({ arquivo, termo }) => !padrao(termo).test(arquivos[arquivo] ?? '')).map(({ termo }) => termo)

describe('os textos do `criar-tasks` e do Arquiteto', () => {
  it('estão todos nos arquivos', () => {
    expect(faltando(textos())).toEqual([])
  })

  it.each(REQUISITOS)('sem "$termo" em $arquivo, vermelho', ({ arquivo, termo }) => {
    const hoje = textos()
    const amostra = { ...hoje, [arquivo]: (hoje[arquivo] ?? '').replace(padrao(termo), 'x') }
    expect(amostra[arquivo]).not.toBe(hoje[arquivo])
    expect(faltando(amostra)).toContain(termo)
  })

  it('a seção da retro que chega depois diz quando aplicar, a quê, e o que não muda', () => {
    const secao = (ler(SKILL).split('\n## A retro que chega depois\n')[1] ?? '').split('\n## ')[0] ?? ''
    const corrido = secao.replace(/\s+/g, ' ')
    expect(corrido).toContain('Quando o `retro.md` dela está na branch')
    expect(corrido).toContain('Quando o `retro.md` dela está na branch (o Orquestrador traz a `develop`), e antes da tarefa seguinte, o Arquiteto desta spec aplica o que ela mudou às tarefas ainda pendentes, sem mudar objetivo nem critério de conclusão.')
  })

  it('a lista se confere antes de ser mostrada, e o laço antigo da retro saiu', () => {
    const skill = ler(SKILL)
    expect(skill.indexOf('**Conferir a lista**')).toBeGreaterThan(-1)
    expect(skill.indexOf('**Conferir a lista**')).toBeLessThan(skill.indexOf('**Mostrar a lista de alto nível**'))
    expect(skill).not.toContain('for d in tasks/prd-*/')
    expect(ler(ARQUITETO)).not.toContain('maestri floor status')
  })

  it('os comandos citados existem', () => {
    const citados = [
      { fonte: 'estado.ts', trecho: "argumentos.includes('--pode-gerar-tarefas')" },
      { fonte: 'lista.ts', trecho: 'conferirLista(process.cwd(), funcionalidade)' },
      { fonte: 'migrations.ts', trecho: "comando === 'conferir'" },
      { fonte: 'maquina.ts', trecho: "comando === 'parada'" },
    ]
    for (const { fonte, trecho } of citados) {
      const caminho = join(RAIZ, 'tools', 'processo', fonte)
      expect(existsSync(caminho), fonte).toBe(true)
      expect(readFileSync(caminho, 'utf8'), fonte).toContain(trecho)
    }
  })
})
