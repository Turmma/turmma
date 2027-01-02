import { etapasDeEncerramento } from './compose.ts'
import { encerrarCom } from './executar.ts'
import { garantirFilaDeCarga } from './fila-de-carga.ts'
import { etapasDoE2e, executarComATravaDoAmbiente, tetoDoE2e } from './prazo-do-e2e.ts'

// A máquina é uma só: o e2e de duas linhas ao mesmo tempo estoura os 30 s. Sem o lugar na fila, este comando espera a vez
// (`tools/ci/fila-de-carga.ts`); na esteira não há fila.
await garantirFilaDeCarga()

// `npm run test:e2e` mantém o ambiente de pé para o desenvolvedor; a esteira sempre derruba.
const manterAmbiente = process.argv.includes('--manter-ambiente')
const naEsteira = process.env['CI'] === 'true'
// Mais estreito que `CI`, que se liga à mão: a etapa que mexe no apt só roda na máquina descartável do GitHub.
const noRunnerDoGithub = process.env['GITHUB_ACTIONS'] === 'true'

// As etapas, com a fatia e o aviso de prazo da etapa dos testes, vêm de `tools/ci/prazo-do-e2e.ts`, que as roda com a
// trava do ambiente de teste: uma corrida por vez em cada ambiente.
await encerrarCom(
  executarComATravaDoAmbiente(etapasDoE2e(process.argv.slice(2), tetoDoE2e(), naEsteira, undefined, noRunnerDoGithub), (codigo) =>
    etapasDeEncerramento(codigo, !manterAmbiente),
  ),
)
