// O teto da base fixa de contexto (X9, RF12; `techspec.md` §5.3): o `CLAUDE.md` mais as regras de `.claude/rules/` sem `paths:`,
// que todo terminal lê antes de qualquer pedido. Os git hooks `pre-commit` e `pre-merge-commit` chamam este módulo, com ou sem
// papel, quando o índice leva um dos dois; quem mede é o **índice**, que é o que vira commit. O `harness/base-fixa.test.ts` mede o
// disco com a mesma soma.
//
//   node tools/processo/base-fixa.ts     sai 1, com a recusa, se a base do índice passa do teto
//
// Limite: `git merge --no-verify`, `commit-tree` e `rebase` não rodam os hooks; ali quem acusa é o teste, na esteira.
import { execFileSync } from 'node:child_process'
import { basename } from 'node:path'

export const TETO_DA_BASE_FIXA = 40_000
export const PASTA_DAS_REGRAS = '.claude/rules'
/** Uma linha do índice de decisões do `CLAUDE.md`, arredondada para cima: em 01/01/2027 nove em cada dez cabiam em 86 B. */
export const BYTES_DE_UMA_LINHA_DE_INDICE = 100
/** Com menos que isto de folga, o commit passa com aviso (RF12.5). */
export const LINHAS_DE_FOLGA = 5

export const ehRegra = (nome: string): boolean => /^\d+-.+\.md$/.test(nome)

/** `paths:` no cabeçalho do arquivo, com ao menos um item de lista embaixo: a regra só entra ao se ler arquivo do caminho dela. */
export function temCaminho(texto: string): boolean {
  const cabecalho = /^---\n([\s\S]*?)\n---\n/.exec(texto)?.[1] ?? ''
  return /^paths:[ \t]*\n(?:[ \t]+-[ \t]+\S.*\n)+/m.test(`${cabecalho}\n`)
}

const emBytes = (texto: string): number => Buffer.byteLength(texto, 'utf8')

export const somaDaBaseFixa = (claude: string, regras: string[]): number =>
  regras.filter((regra) => !temCaminho(regra)).reduce((soma, regra) => soma + emBytes(regra), emBytes(claude))

const medida = (bytes: number): string => `${bytes.toLocaleString('pt-BR')} B`

/** O que se encurta para caber nunca é item das regras 10, 20 e 70: o `harness/base-fixa.test.ts` acusa o item que sai. */
export function julgarBaseFixa(bytes: number): { recusa: string | null; aviso: string | null } {
  const folga = TETO_DA_BASE_FIXA - bytes
  if (folga < 0) {
    return { recusa: `Base fixa em ${medida(bytes)}, ${(-folga).toLocaleString('pt-BR')} acima do teto de ${medida(TETO_DA_BASE_FIXA)}. Encurte o CLAUDE.md ou uma regra; o teto não sobe.`, aviso: null }
  }
  const apertada = folga < LINHAS_DE_FOLGA * BYTES_DE_UMA_LINHA_DE_INDICE
  return { recusa: null, aviso: apertada ? `Base fixa em ${medida(bytes)}, a ${medida(folga)} do teto de ${medida(TETO_DA_BASE_FIXA)}: cabem menos de ${String(LINHAS_DE_FOLGA)} linhas de índice.` : null }
}

/** A base fixa como o índice do git a guarda, e não como está no disco. */
export function baseDoIndice(raiz: string): number {
  const git = (...argumentos: string[]): string => execFileSync('git', argumentos, { cwd: raiz, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const noIndice = git('ls-files', '-z', '--', 'CLAUDE.md', PASTA_DAS_REGRAS).split('\0')
  const ler = (caminho: string): string => git('cat-file', 'blob', `:${caminho}`)
  const regras = noIndice.filter((caminho) => caminho === `${PASTA_DAS_REGRAS}/${basename(caminho)}` && ehRegra(basename(caminho)))
  return somaDaBaseFixa(noIndice.includes('CLAUDE.md') ? ler('CLAUDE.md') : '', regras.map(ler))
}

if (basename(process.argv[1] ?? '') === 'base-fixa.ts') {
  const { recusa, aviso } = julgarBaseFixa(baseDoIndice(process.cwd()))
  const dito = recusa ?? aviso
  if (dito !== null) process.stderr.write(`${dito}\n`)
  process.exitCode = recusa === null ? 0 : 1
}
