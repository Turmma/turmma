/**
 * Os tipos do limite da execução e a porta do gasto (agentes, 8.0), num arquivo **sem importação**: `task.ts` e `consumo.ts` os leem, e `limite-da-execucao.ts` (que lê as duas) não pode ser quem os
 * define sem fechar um ciclo (a guarda de camadas, `tools/guardas/camadas.test.ts`).
 */

/**
 * O limite de uma execução de IA (agentes, 8.0; `techspec.md` §5, "Limite"): quantas chamadas ao modelo ela pode dar e quanto pode gastar, **no pior caso de cada passo**. É constante da tarefa, e não
 * configuração da escola, porque protege contra defeito (prompt que faz o modelo errar sem parar, repetição que não termina); a política comercial é o orçamento do mês, que a Operação configura
 * (regra 30, item 8). O gateway o confere antes de cada chamada que sai (`LLMGateway.conferirPasso`): o passo que não cabe não sai, e o pedido termina em `LIMITE_DA_EXECUCAO`.
 */
export interface LimiteDaExecucao {
  /** Chamadas ao modelo (ou a serviço externo) dentro da execução: a repetição por saída inválida, o 429, o modelo menor e a reserva contam cada uma. O retry interno do adaptador no 429 não é passo (não cobra). */
  readonly passos: number
  /** Em milionésimos de real (`consumo_ia.custo_micros`): o que já foi gasto mais o pior caso do passo, ao preço do modelo que o recebe. Inteiro. */
  readonly custoMicros: number
}

/** O que a execução já gastou antes da volta atual: a soma de `tentativas` (a linha sem chamada vale 0) e de `custo_micros` das linhas de `consumo_ia` dela. */
export interface GastoAnterior {
  readonly passos: number
  readonly custoMicros: number
}

/** Execução que ainda não gastou nada, ou pedido sem execução (a medição, a ferramenta de avaliação): só vale o gasto desta volta. */
export const SEM_GASTO_ANTERIOR: GastoAnterior = { passos: 0, custoMicros: 0 }

/**
 * Porta do gasto de uma execução, lida **antes da primeira chamada** (o lote que voltou a `pendente` e roda de novo gastou antes: RF3). A escola é a do contexto de quem pergunta e não vem na consulta
 * (regra 10, item 3): o id de execução de outra escola devolve zero. A implementação em Postgres é `ConsumoRepository.daExecucao`; `InMemoryConsumo` é o falso.
 */
export interface GastoDaExecucao {
  daExecucao(execucaoId: string): Promise<GastoAnterior>
}
