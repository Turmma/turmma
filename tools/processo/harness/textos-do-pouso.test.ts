// O texto que manda usar o pouso (X9, tarefa 7.0; RF10): o passo 8 do `/seguir` chama os seis comandos na ordem em que o
// pouso acontece, e a skill `validar` toma a vez do Validador. Sem o texto, o comando existe e ninguém o usa, ou usa depois
// da hora. Limite: prova que o comando está escrito, e onde; não que o Orquestrador o roda.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = join(import.meta.dirname, '..', '..', '..')
const PASSO_8 = '.claude/skills/seguir/passos/8-validacao-e-pouso.md'
const VALIDAR = '.claude/skills/validar/SKILL.md'

/** Em cada arquivo, os comandos na ordem em que têm de aparecer. Cada um é procurado depois do anterior. */
const ORDEM: Record<string, string[]> = {
  [PASSO_8]: [
    'node tools/processo/pouso.ts trazer',
    'node tools/processo/pouso.ts validar)',
    'reinicie o `Validador`',
    'node tools/processo/pouso.ts validar --fim <funcionalidade>',
    '**Pousar**',
    'node tools/processo/pouso.ts trazer',
    'node tools/processo/pouso.ts conferir',
    'Só com a palavra do Joaquim, e a partir do térreo',
    'node tools/processo/pouso.ts pegar',
    'maestri floor land "<andar>" --into develop',
    'git push origin develop',
    'node tools/processo/pouso.ts soltar <funcionalidade> --pousou',
    '**A retro',
    'node tools/processo/pouso.ts trazer',
  ],
  // Na skill, a devolução é dita junto da tomada, e as duas antes do reinício.
  [VALIDAR]: ['node tools/processo/pouso.ts validar\n```', 'node tools/processo/pouso.ts validar --fim <funcionalidade>', 'Reinicie o `Validador`'],
}

/** O primeiro termo que não aparece depois do anterior, ou `null`. */
function foraDaOrdem(texto: string, termos: readonly string[]): string | null {
  let de = 0
  for (const termo of termos) {
    const achado = texto.indexOf(termo, de)
    if (achado === -1) return termo
    de = achado + termo.length
  }
  return null
}

const ler = (arquivo: string) => readFileSync(join(RAIZ, arquivo), 'utf8')

describe.each(Object.entries(ORDEM))('o pouso em %s', (arquivo, termos) => {
  it('tem os comandos, na ordem', () => {
    expect(foraDaOrdem(ler(arquivo), termos)).toBeNull()
  })

  it.each(termos.map((termo, indice) => [termo, indice] as const))('sem "%s" no lugar dele (%i), vermelho', (termo, indice) => {
    const texto = ler(arquivo)
    let posicao = 0
    for (const anterior of termos.slice(0, indice)) posicao = texto.indexOf(anterior, posicao) + anterior.length
    // Tira todas as ocorrências dali em diante: sobrar uma mais abaixo é outro lugar, e a ordem acusa o termo seguinte.
    const sem = texto.slice(0, posicao) + texto.slice(posicao).replaceAll(termo, 'x')
    expect(foraDaOrdem(sem, termos)).toBe(termo)
  })
})

describe('os comandos citados', () => {
  it('existem no pouso.ts', () => {
    const caminho = join(RAIZ, 'tools/processo/pouso.ts')
    expect(existsSync(caminho)).toBe(true)
    const fonte = readFileSync(caminho, 'utf8')
    const citados = new Set([...ler(PASSO_8).concat(ler(VALIDAR)).matchAll(/pouso\.ts ([a-z]+)/g)].map((achado) => achado[1] ?? ''))
    expect([...citados].sort()).toEqual(['conferir', 'pegar', 'soltar', 'trazer', 'validar'])
    for (const comando of citados) expect(fonte).toContain(`comando === '${comando}'`)
  })

  it('o merge da develop à mão saiu do passo 8', () => {
    expect(ler(PASSO_8)).not.toContain('git -C <andar> merge develop')
    expect(ler(PASSO_8)).not.toContain('git pull --no-rebase origin develop')
  })
})
