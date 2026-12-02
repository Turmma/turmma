import { sql, type AnyColumn, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { entrega } from '../db/schema/entrega.js'

/** O lote candidato, com outro nome: a consulta de fora também lê `entrega`, e as duas não podem se confundir. */
const NOME_DO_LOTE_CANDIDATO = 'lote_da_tela'
export const loteCandidato = alias(entrega, NOME_DO_LOTE_CANDIDATO)

/**
 * As colunas da aplicação a que o lote pertence: a escola, o ano e a turma dela (é por elas que o índice da entrega começa) e o id.
 * **Têm de vir de uma consulta já escopada pelo contexto** (escola e ano do token, alcance da professora; regra 10, item 3): o `loteDaTela` só herda o escopo de quem o chama.
 */
export interface AplicacaoDoLote {
  readonly escolaId: AnyColumn
  readonly anoLetivoId: AnyColumn
  readonly turmaId: AnyColumn
  readonly id: AnyColumn
}

/**
 * O **lote da tela** da aplicação (correcao-e-atencao, Tech Spec, seção 5.8): o pendente, senão o aprovado, senão o
 * rejeitado mais novo (o id é `uuidv7`). **Nunca o substituído**: ele já foi aprovado e deu lugar ao recorrigido, e a
 * tela mostra um lote por aplicação. É a **única** expressão dessa regra: a correção, a lista da turma e a Semana a usam,
 * cada uma com a sua projeção, e nenhuma reescreve a ordem.
 *
 * `projecao` é o que se lê do lote escolhido, escrito com `loteCandidato` (`sql\`${loteCandidato.id}\``). Sem lote
 * (a aplicação não encerrou, ou só tem o substituído), o resultado é `null`. Só olha o lote de correção: a versão
 * adaptada não é lote.
 *
 * **Não escopa por conta própria:** a escola, o ano e a turma que ele compara são os da `aplicacao` que o chamador passa, e a consulta de fora é que limita a escola do contexto e o alcance da professora (regra 10, item 3).
 */
export function loteDaTela<Lido>(aplicacao: AplicacaoDoLote, projecao: SQL<Lido>): SQL<Lido | null> {
  return sql<Lido | null>`(
    select ${projecao}
      from ${entrega} as ${sql.identifier(NOME_DO_LOTE_CANDIDATO)}
     where ${loteCandidato.escolaId} = ${aplicacao.escolaId}
       and ${loteCandidato.anoLetivoId} = ${aplicacao.anoLetivoId}
       and ${loteCandidato.turmaId} = ${aplicacao.turmaId}
       and ${loteCandidato.atividadeAplicadaId} = ${aplicacao.id}
       and ${loteCandidato.tipo} = 'lote_de_correcao'
       and ${loteCandidato.estado} <> 'substituida'
     order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 1 else 2 end,
              ${loteCandidato.id} desc
     limit 1
  )`
}

/** O id do lote da tela da aplicação, ou `null`. */
export function idDoLoteDaTela(aplicacao: AplicacaoDoLote): SQL<string | null> {
  return loteDaTela(aplicacao, sql<string>`${loteCandidato.id}`)
}
