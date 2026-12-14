/**
 * A regra do `up` que perde o daemon do Docker, num lugar só para as duas formas de subir o compose: o teste de infra
 * (`composeAssincronoOuFalha`, `tools/testes/compose.ts`) e a etapa da esteira (`etapaCompose`, `tools/ci/compose.ts`).
 * Este módulo não importa nada do compose, porque os dois o importam.
 */
export interface ResultadoComando {
  codigo: number
  saida: string
}

/**
 * O daemon do Docker caiu ou ainda não voltou: o build que perde a conexão com ele, e o comando que não o alcança. Erro de
 * build (`failed to solve`) e serviço que não fica são (`unhealthy`) não casam.
 */
const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m

/** Quantas subidas o daemon perdido ganha, e a espera antes de cada nova: na esteira, o reinício levou menos de 10 s. */
const TENTATIVAS_COM_O_DAEMON_PERDIDO = 5
const ESPERA_PELO_DAEMON_MS = 5_000

/**
 * Roda o `up` e o repete enquanto o que falhou for a perda do daemon. Só o `up`, que se repete sem efeito a mais. Com
 * `antesDeRepetir`, esse comando vai antes de cada nova volta, e a volta em que ele falha não tenta o `up` pedido.
 * Devolve o último comando que saiu junto do resultado dele, para quem chama nomear o que falhou.
 */
export async function subirComODaemonDeVolta(
  argumentos: readonly string[],
  executar: (...argumentos: string[]) => Promise<ResultadoComando>,
  antesDeRepetir: readonly string[] | null = null,
): Promise<ResultadoComando & { comando: readonly string[] }> {
  let comando = argumentos
  let resultado = await executar(...comando)
  for (let volta = 1; volta <= TENTATIVAS_COM_O_DAEMON_PERDIDO; volta++) {
    // O `up` é conferido aqui mesmo com o `etapaCompose` já o conferindo (lá, para decidir o `pipe` da saída): o teste de
    // infra chama por outro caminho, com qualquer comando, e a regra não repete o que não for `up`.
    if (resultado.codigo === 0 || argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
    await new Promise((resolver) => setTimeout(resolver, ESPERA_PELO_DAEMON_MS))
    if (antesDeRepetir !== null) {
      comando = antesDeRepetir
      resultado = await executar(...comando)
      if (resultado.codigo !== 0) continue
    }
    comando = argumentos
    resultado = await executar(...comando)
  }
  return { ...resultado, comando }
}
