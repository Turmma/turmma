import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** O bloco de SQL do runbook que abre com o marcador, que existe **uma vez só**: o que se copia é o que está provado. */
export function blocoDoRunbook(marcador: string): string {
  const runbook = readFileSync(fileURLToPath(new URL('../../../docs/runbook.md', import.meta.url)), 'utf8')
  const achados = [...runbook.matchAll(new RegExp('```sql\\n-- ' + marcador + '[^\\n]*\\n([\\s\\S]*?)```', 'gu'))]
  if (achados.length !== 1) throw new Error(`o runbook deveria ter o bloco "${marcador}" uma vez, e tem ${String(achados.length)}`)
  return achados[0]?.[1] ?? ''
}
