import { randomUUID } from 'node:crypto'
import { expect } from 'vitest'

/**
 * O volume das tabelas que as consultas da atividade juntam, para o `EXPLAIN` não depender do que as outras suítes deixaram no banco: com uma tabela da junção quase vazia, dois caminhos custam o mesmo e o planejador
 * desempata pela estatística acumulada (cinco correções entre 23/11 e 01/12/2026; `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`). A prova de cada caso continua no próprio caso: aqui só entra dado.
 *
 * **Todo `EXPLAIN` faz o `analyze` de toda tabela do plano, inclusive das que não semeia.** O `analyze` dentro de transação desfeita grava `reltuples` e `relpages` direto no catálogo, o `rollback` não desfaz
 * essa parte, e estas bancadas espalham isso por tabelas que todas as suítes dividem: sem o próprio `analyze`, o caso volta a depender do que veio antes.
 */

/** Quantas linhas o volume põe em cada tabela pedida. */
export const LINHAS_DO_VOLUME = 4000
/** Em quantas turmas ele se espalha: a turma medida fica com uma em quarenta, como numa escola de verdade, e as outras 39 só existem nas linhas. */
const TURMAS_DO_VOLUME = 40

export interface OndeOVolume {
  readonly escolaId: string
  readonly anoLetivoId: string
  readonly turmaId: string
  readonly disciplinaId: string
  /** Quem aplicou, criou e concedeu. */
  readonly autorId: string
}

/**
 * A linha `n` do volume: os mesmos ids em todas as tabelas (o aluno, o artefato e a aplicação `n` se citam), saídos de um sal sorteado a cada chamada.
 * As outras turmas começam por `00` e ordenam **antes** da medida, cujo id é v7 (começa pelo instante). Com ids sorteados, quase todas ordenavam depois: o `merge join` pela turma parava logo depois da
 * medida, e ler os vínculos de `(escola, ano)` sem a turma custava o mesmo que entrar por ela.
 */
const LINHAS = `with v as (
  select n, $1::uuid as escola, $2::uuid as ano, case when n % ${String(TURMAS_DO_VOLUME)} = 0 then $3::uuid else ('00' || substr(md5($6::text || 'turma' || (n % ${String(TURMAS_DO_VOLUME)})), 3))::uuid end as turma,
         $4::uuid as disciplina, $5::uuid as autor, md5($6::text || 'aluno' || n)::uuid as aluno, md5($6::text || 'artefato' || n)::uuid as artefato, md5($6::text || 'aplicacao' || n)::uuid as aplicacao
  from generate_series(1, ${String(LINHAS_DO_VOLUME)}) as n
)`

const INSERCOES = {
  usuario: `insert into usuario (id, escola_id, papel, nome) select aluno, escola, 'aluno', 'Aluno sintético de volume ' || n from v`,
  vinculo: `insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, origem, criado_por) select escola, ano, aluno, turma, 'aluno', 'confirmado', 'coordenacao', autor from v`,
  artefato: `insert into artefato (id, escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) select artefato, escola, ano, turma, disciplina, 'atividade_objetiva', 'Artefato de volume ' || n, '{"tipo":"atividade_objetiva"}'::jsonb, autor from v`,
  atividade_aplicada: `insert into atividade_aplicada (id, escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em) select aplicacao, escola, ano, turma, artefato, false, 'encerrada', autor, now() from v`,
  tentativa_atividade: `insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) select escola, ano, aplicacao, aluno from v`,
  tempo_adicional: `insert into tempo_adicional (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, percentual, concedido_por) select escola, ano, aplicacao, aluno, 25, autor from v`,
  convocado_da_segunda_chamada: `insert into convocado_da_segunda_chamada (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id) select escola, ano, aplicacao, aluno from v`,
  contestacao_de_questao: `insert into contestacao_de_questao (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa) select escola, ano, aplicacao, aluno, 1 + n % 20, 1 from v`,
  // Uma em quarenta é da pessoa medida; as outras são de quem só existe nas linhas.
  thread_agente: `insert into thread_agente (escola_id, ano_letivo_id, usuario_id, agente, atualizada_em) select escola, ano, case when n % ${String(TURMAS_DO_VOLUME)} = 0 then autor else aluno end, 'assistente_de_ensino', now() - n * interval '1 minute' from v`,
  entrega: `insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id, estado) select escola, ano, turma, 'correcao_de_objetiva', 'lote_de_correcao', aplicacao, 'pendente' from v`,
} as const

/** Recusa quem chama fora de transação (o `savepoint` só existe dentro de uma: erro 25P01), antes de apagar ou gravar qualquer linha. Não garante o `rollback`: esse é de quem chama. */
async function exigirTransacao(cliente: { query: (texto: string) => Promise<unknown> }): Promise<void> {
  await cliente.query('savepoint volume_do_plano')
  await cliente.query('release savepoint volume_do_plano')
}

/**
 * Põe `LINHAS_DO_VOLUME` linhas em cada tabela pedida, roda o `analyze` delas e **exige que todas tenham entrado**: sem isso o empate voltaria calado. Roda na transação que o chamador desfaz, com as FKs e os gatilhos
 * desligados dali em diante (`session_replication_role = replica`): chame depois das sementes do próprio caso, e nunca numa transação que termina em `commit`.
 */
export async function semearVolumeDoPlano(
  cliente: { query: (texto: string, valores?: unknown[]) => Promise<{ rowCount: number | null; rows: unknown[] }> },
  onde: OndeOVolume,
  tabelas: ReadonlyArray<keyof typeof INSERCOES>,
): Promise<void> {
  await exigirTransacao(cliente)
  await cliente.query('set local session_replication_role = replica')
  const valores = [onde.escolaId, onde.anoLetivoId, onde.turmaId, onde.disciplinaId, onde.autorId, randomUUID()]
  // As outras turmas ordenam antes da medida (o prefixo `00`, no `LINHAS`): com ids sorteados, a falha voltaria como intermitente, só no banco acumulado.
  const { rows: turmas } = await cliente.query(`${LINHAS} select count(distinct turma)::int as antes from v where turma < $3::uuid`, valores)
  expect(turmas).toEqual([{ antes: TURMAS_DO_VOLUME - 1 }])
  const inseridas: Record<string, number | null> = {}
  for (const tabela of tabelas) {
    inseridas[tabela] = (await cliente.query(`${LINHAS} ${INSERCOES[tabela]}`, valores)).rowCount
    await cliente.query(`analyze ${tabela}`)
  }
  expect(inseridas).toEqual(Object.fromEntries(tabelas.map((tabela) => [tabela, LINHAS_DO_VOLUME])))
}

/**
 * Tira das tabelas pedidas, **só na transação que o chamador desfaz**, as linhas das outras escolas, antes do `analyze`. Volume não basta onde o plano exigido concorre com outro que também começa pela escola
 * (`(escola, ano)` na `entrega`, `(escola, aluno)` na `tentativa_atividade`, `(escola, ano)` sem a turma no `vinculo`): o planejador multiplica a fração da escola pela do ano (ou pela do aluno) como se fossem
 * independentes, e no banco acumulado, com muitas escolas, estima quase nada para o caminho que lê demais. Chame **antes** de semear o volume. Desliga as FKs e os gatilhos dali em diante: nada sai em cascata.
 *
 * - **Só em transação que termina em `rollback`.** Fora de transação a função recusa; em transação com `commit` ela apagaria o banco de teste compartilhado.
 * - **Os `delete` travam as linhas das outras escolas até o `rollback`.** Só vale porque a integração roda um arquivo por vez (`fileParallelism: false`): em paralelo, outro arquivo, ou um processo do compose de pé,
 *   que escreva nelas espera, estoura o prazo ou entra em deadlock com quem segura transação aberta (os casos do `WriteBlockTrigger`).
 * - **O rastro no catálogo é para menos.** O `analyze` seguinte conta as linhas apagadas aqui como mortas e grava em `reltuples` o tamanho de "uma escola mais o volume", abaixo do real num banco acumulado
 *   grande; o `rollback` não desfaz o `reltuples` nem o `relpages`, que ficam assim até o próximo autovacuum.
 * - **O plano é medido com a estatística de uma escola só:** quem chama isto não prova o plano num banco com muitas escolas; o escopo continua provado só pela condição do índice.
 */
export async function tirarAsOutrasEscolas(
  cliente: { query: (texto: string, valores?: unknown[]) => Promise<unknown> },
  escolaId: string,
  tabelas: ReadonlyArray<'entrega' | 'tentativa_atividade' | 'vinculo'>,
): Promise<void> {
  await exigirTransacao(cliente)
  await cliente.query('set local session_replication_role = replica')
  for (const tabela of tabelas) await cliente.query(`delete from ${tabela} where escola_id <> $1`, [escolaId])
}
