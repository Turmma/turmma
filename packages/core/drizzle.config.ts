import { defineConfig } from 'drizzle-kit'
import { readdirSync } from 'node:fs'

// Os arquivos de esquema, sem os testes que moram ao lado deles: o drizzle-kit não carrega o Vitest.
const PASTA_DO_ESQUEMA = './packages/core/src/db/schema'

// Gera a migration a partir do schema: `npm run db:gerar` (`tools/processo/migrations.ts`), da raiz do repositório.
// A migration gerada é revisada e versionada; quem aplica é o serviço `migrar` (src/db/migrar.ts).
export default defineConfig({
  dialect: 'postgresql',
  casing: 'snake_case',
  schema: readdirSync(PASTA_DO_ESQUEMA)
    .filter((arquivo) => arquivo.endsWith('.ts') && !arquivo.endsWith('.test.ts'))
    .map((arquivo) => `${PASTA_DO_ESQUEMA}/${arquivo}`),
  out: './packages/core/drizzle',
})
