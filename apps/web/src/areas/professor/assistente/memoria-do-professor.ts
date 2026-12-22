import type { Ferramenta, MensagemAoAssistenteRequest, ExecucaoAceitaResponse } from '@educa/shared'
import { adaptarArtefato } from '../artefatos/api/artefatos'
import { sendMensagemAoAssistente } from './api/assistente'
import { emCurso, type CicloDeExecucao } from '../../../api/ciclo-de-execucao'
import { generateComFerramenta, generateRubrica } from '../ferramentas/api/ferramentas'
import { createTabStore, type TabStore } from '../../../api/tab-store'
import type { IniciaisDaFerramenta, PedidoDeFerramenta } from '../ferramentas/ferramentas'

/**
 * O que as telas do Assistente lembram entre uma rota e outra (`api/tab-store.ts`): só em memória, e esvaziado com
 * a sessão. **A conversa não mora aqui**: ela é da API (`api/assistente.ts`). Aqui fica o que ainda não chegou lá — o
 * pedido que saiu e está sendo respondido — e o que é só da tela.
 */

/** A mensagem que a professora mandou ao Assistente, sem a `chaveEnvio`, que o ciclo sorteia. */
export type PedidoDaConversa = Omit<MensagemAoAssistenteRequest, 'chaveEnvio'>

/** O pedido ao Assistente que está no ar: sai da Home e é acompanhado na Conversa. */
export const CICLO_DA_CONVERSA = createTabStore<CicloDeExecucao<PedidoDaConversa>>()

/**
 * A conversa em que o último pedido aceito entrou, pelo `202`, com a chave do envio dele: a chave impede que o `202` de um
 * pedido que já não é o da tela conte. Vale até a conversa ser lida de novo (`conversa.ts`).
 */
export const CONVERSA_ACEITA = createTabStore<{ readonly chaveEnvio: string; readonly conversaId: string }>()

export async function sendPedidoDaConversa(pedido: PedidoDaConversa, chaveEnvio: string): Promise<ExecucaoAceitaResponse> {
  const aceita = await sendMensagemAoAssistente({ ...pedido, chaveEnvio })
  CONVERSA_ACEITA.guardar({ chaveEnvio, conversaId: aceita.conversaId })
  return aceita
}

/**
 * A geração de cada ferramenta que está no ar, uma por ferramenta: o cartão dentro da conversa e o formulário de
 * Ferramentas olham o mesmo lugar, porque são o mesmo caso de uso (D18).
 */
export const CICLO_DA_FERRAMENTA: Readonly<Record<Ferramenta, TabStore<CicloDeExecucao<PedidoDeFerramenta>>>> = {
  atividade_objetiva: createTabStore(),
  plano_de_aula: createTabStore(),
  adaptacao: createTabStore(),
  rubrica: createTabStore(),
}

/** O `POST` de cada ferramenta. Na Adaptação vão só os tipos e o tempo extra: o pedido não tem onde levar texto. */
export function sendPedidoDeFerramenta(pedido: PedidoDeFerramenta, chaveEnvio: string): Promise<ExecucaoAceitaResponse> {
  if (pedido.ferramenta === 'adaptacao')
    return adaptarArtefato(pedido.artefatoId, { tipos: [...pedido.tipos], ...(pedido.tempoExtraPercentual === undefined ? {} : { tempoExtraPercentual: pedido.tempoExtraPercentual }), chaveEnvio })
  if (pedido.ferramenta === 'rubrica') return generateRubrica({ ...pedido.parametros, chaveEnvio })
  return generateComFerramenta(pedido.ferramenta, { ...pedido.parametros, chaveEnvio })
}

/** A turma e a disciplina escolhidas na caixa de pedido (`turmas-da-professora.ts`): a Conversa abre com a mesma da Home. */
export const CONTEXTO_ESCOLHIDO = createTabStore<string>()

/** O cartão de ferramenta aberto dentro da conversa (11.3): qual ferramenta, e o que ela já sabe do pedido. */
export interface CartaoAberto {
  readonly ferramenta: Ferramenta
  readonly iniciais: IniciaisDaFerramenta
}
export const CARTAO_DA_CONVERSA = createTabStore<CartaoAberto>()

/**
 * Esquece a geração que já terminou (concluída ou falha) de uma ferramenta: o formulário que abre de novo começa em
 * branco, e não com o resultado do pedido anterior. A que ainda está no ar fica: é ela que o formulário vai mostrar.
 */
export function esquecerGeracaoTerminada(ferramenta: Ferramenta): void {
  const lugar = CICLO_DA_FERRAMENTA[ferramenta]
  if (!emCurso(lugar.read())) lugar.guardar(undefined)
}

/** Abre o cartão de uma ferramenta dentro da conversa, com o que ela já sabe do pedido. */
export function openCartaoNaConversa(cartao: CartaoAberto): void {
  esquecerGeracaoTerminada(cartao.ferramenta)
  CARTAO_DA_CONVERSA.guardar(cartao)
}

/** O que a professora respondeu à pergunta da D18 em cada proposta, pelo id da mensagem: a proposta respondida não pergunta de novo. */
export type EscolhaDaProposta = 'ferramenta' | 'conversa'
export const ESCOLHAS_DAS_PROPOSTAS = createTabStore<Readonly<Record<string, EscolhaDaProposta>>>()
