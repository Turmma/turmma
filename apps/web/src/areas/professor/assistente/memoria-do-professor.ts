import { FERRAMENTAS, type Ferramenta, type MensagemAoAssistenteRequest, type MensagemAceitaResponse, type ExecucaoAceitaResponse } from '@educa/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { adaptarArtefato } from '../artefatos/api/artefatos'
import { sendMensagemAoAssistente } from './api/assistente'
import { emCurso, type CicloDeExecucao } from '../../../api/ciclo-de-execucao'
import { useExecutionLifecycle, type CicloNaTela } from '../../../api/execucoes'
import { generateComFerramenta, generateRubrica } from '../ferramentas/api/ferramentas'
import { createTabStore, type TabStore } from '../../../api/tab-store'
import { CONVERSAS_QUERY_KEY } from '../../../api/chaves-do-professor'
import type { IniciaisDaFerramenta, PedidoDeFerramenta } from '../ferramentas/ferramentas'

/**
 * O que as telas do Assistente lembram entre uma rota e outra (`api/tab-store.ts`): só em memória, e esvaziado com
 * a sessão. **A conversa não mora aqui**: ela é da API (`api/assistente.ts`). Aqui fica o que ainda não chegou lá — o
 * pedido que saiu e está sendo respondido — e o que é só da tela. O pedido, o cartão e a geração dele são **de uma
 * conversa** cada um.
 */

/** A mensagem que a professora mandou ao Assistente, sem a `chaveEnvio`, que o ciclo sorteia. */
export type PedidoDaConversa = Omit<MensagemAoAssistenteRequest, 'chaveEnvio'>

/**
 * A chave da conversa que ainda não nasceu: a de `/conversa`, onde caem o pedido e o cartão que saem do Início. É vazia
 * porque o parâmetro da rota nunca é: nenhum endereço de conversa alcança o que está guardado nela.
 */
export const CONVERSA_NOVA = ''

type PorConversa<T> = Readonly<Record<string, T | undefined>>

/** Um lugar por conversa, dentro de um mapa só: o mapa é um `TabStore`, e a troca de sessão leva as conversas todas. */
function lugaresPorConversa<T>(mapa: TabStore<PorConversa<T>>): (chave: string) => TabStore<T> {
  return (chave) => ({
    read: () => mapa.read()?.[chave],
    guardar: (valor) => mapa.guardar({ ...mapa.read(), [chave]: valor }),
    assinar: mapa.assinar,
  })
}

/** O pedido ao Assistente de cada conversa: o que está no ar ou falhou numa nunca aparece em outra. */
export const cicloDaConversa = lugaresPorConversa(createTabStore<PorConversa<CicloDeExecucao<PedidoDaConversa>>>())

/**
 * A `chaveEnvio` do pedido recusado por tamanho em cujo texto ela já mexeu, em cada conversa (RF7): mudou o recusado na
 * caixa, ou o usou num cartão. Enquanto não há marca, o texto e a frase voltam a cada vez que ela sai e volta.
 */
export const recusadoJaMexido = lugaresPorConversa(createTabStore<PorConversa<string>>())

/**
 * O pedido que ainda conta como pedido na tela: a recusa por tamanho que ela já mexeu não conta. Não há frase dela,
 * `/conversa` não existe só por causa dela, e não há a que voltar.
 */
export function pedidoQueConta(ciclo: CicloDeExecucao<PedidoDaConversa> | undefined, mexida: string | undefined): CicloDeExecucao<PedidoDaConversa> | undefined {
  return ciclo?.chaveEnvio === mexida ? undefined : ciclo
}

/** O cartão de ferramenta aberto dentro da conversa (11.3): qual ferramenta, e o que ela já sabe do pedido. */
export interface CartaoAberto {
  readonly ferramenta: Ferramenta
  readonly iniciais: IniciaisDaFerramenta
  /** Os artefatos que este cartão já gerou: a conversa desenha a linha deles depois dele. Cartão novo começa sem nenhum. */
  readonly gerados?: readonly string[]
}
export const cartaoDaConversa = lugaresPorConversa(createTabStore<PorConversa<CartaoAberto>>())

/**
 * A conversa em que nasceu o pedido que estava em `/conversa`: a tela que está lá troca o endereço, ou, com um cartão que já
 * mandou gerar, mostra o link para ela até o cartão fechar. O `202` de um pedido que outro já substituiu não grava a marca.
 * Quem a apaga é o pedido novo ou o outro cartão **de `/conversa`** (o que sai do Início também) e o apagar dessa conversa:
 * pedido ou cartão em outra conversa não mexe nela.
 */
export const CONVERSA_NASCIDA = createTabStore<string>()

/** As chaves dos pedidos que saíram nesta sessão. A troca de sessão as apaga, e o `202` atrasado não escreve nada. */
const ENVIOS_DA_SESSAO = createTabStore<readonly string[]>()

/** O Início leva o foco à caixa uma vez: quem saiu de uma conversa que não existe ou fechou o cartão dela. */
export const FOCAR_A_CAIXA = createTabStore<true>()

/** O Início diz "Conversa apagada." uma vez, a quem acabou de apagar uma. */
export const CONVERSA_APAGADA = createTabStore<true>()

/** O pedido que a conversa de ano encerrado recusou: vai à caixa do Início pela memória da aba, nunca pelo endereço. */
export const TEXTO_PARA_O_INICIO = createTabStore<string>()

/**
 * O `202` diz em que conversa o pedido está: o ciclo fica nela, esperando a execução, ainda que a professora já tenha saído
 * ou mandado outro. Só o que ainda é o de `/conversa` leva junto o cartão e o endereço. **O cartão que já mandou gerar fica
 * em `/conversa`, e segura o endereço**: a geração dele saiu sem conversa, e a resposta dela volta para o lugar de onde saiu.
 */
function guardarNaConversa(pedido: PedidoDaConversa, chaveEnvio: string, desde: number, { conversaId, execucaoId }: MensagemAceitaResponse): void {
  if (ENVIOS_DA_SESSAO.read()?.includes(chaveEnvio) !== true) return
  cicloDaConversa(conversaId).guardar({ etapa: 'esperando', pedido, chaveEnvio, desde, execucaoId })
  const nova = cicloDaConversa(CONVERSA_NOVA)
  if (nova.read()?.chaveEnvio !== chaveEnvio) return
  CONVERSA_NASCIDA.guardar(conversaId)
  const cartao = cartaoDaConversa(CONVERSA_NOVA).read()
  if (cartao !== undefined && geracaoDaFerramenta(cartao.ferramenta, CONVERSA_NOVA).read() === undefined) {
    cartaoDaConversa(conversaId).guardar(cartao)
    cartaoDaConversa(CONVERSA_NOVA).guardar(undefined)
  }
  nova.guardar(undefined)
}

export async function sendPedidoDaConversa(pedido: PedidoDaConversa, chaveEnvio: string): Promise<ExecucaoAceitaResponse> {
  if (pedido.conversaId === undefined) CONVERSA_NASCIDA.guardar(undefined)
  ENVIOS_DA_SESSAO.guardar([...(ENVIOS_DA_SESSAO.read() ?? []), chaveEnvio])
  // A hora de quando saiu: o "está demorando" conta dela, e não do `202`.
  const desde = Date.now()
  const aceita = await sendMensagemAoAssistente({ ...pedido, chaveEnvio })
  guardarNaConversa(pedido, chaveEnvio, desde, aceita)
  return aceita
}

/**
 * O envio das telas. Com o `202` a conversa nova já existe, e a que recebeu a mensagem subiu na ordem: a lista é relida ali,
 * sem esperar a resposta do Assistente, que pode demorar ou falhar.
 */
export function useEnvioDaConversa(): (pedido: PedidoDaConversa, chaveEnvio: string) => Promise<ExecucaoAceitaResponse> {
  const cliente = useQueryClient()
  return useCallback(
    async (pedido: PedidoDaConversa, chaveEnvio: string) => {
      const aceita = await sendPedidoDaConversa(pedido, chaveEnvio)
      void cliente.invalidateQueries({ queryKey: CONVERSAS_QUERY_KEY })
      return aceita
    },
    [cliente],
  )
}

const geracoes = lugaresPorConversa(createTabStore<PorConversa<CicloDeExecucao<PedidoDeFerramenta>>>())

/** A geração da página Ferramentas, que não é de conversa nenhuma: o texto não é id de conversa nem `CONVERSA_NOVA`. */
const NA_PAGINA_DE_FERRAMENTAS = 'ferramentas'

/**
 * A geração de cada ferramenta **em cada lugar**: a de uma conversa não aparece em outra nem na página Ferramentas, que
 * tem a dela. O cartão e o formulário seguem sendo o mesmo motor (D18); o que cada um está gerando é de um lugar só.
 */
export function geracaoDaFerramenta(ferramenta: Ferramenta, conversa: string = NA_PAGINA_DE_FERRAMENTAS): TabStore<CicloDeExecucao<PedidoDeFerramenta>> {
  return geracoes(`${ferramenta}:${conversa}`)
}

/**
 * O `POST` de cada ferramenta. O cartão de uma conversa que já nasceu manda o id dela, e o que ele gerar fica nela; o de
 * `/conversa` e a página Ferramentas vão sem. Na Adaptação vão só os tipos e o tempo extra: o pedido não tem onde levar
 * texto, e a rota dela é outra, sem conversa.
 */
export function sendPedidoDeFerramenta(pedido: PedidoDeFerramenta, chaveEnvio: string, conversa?: string): Promise<ExecucaoAceitaResponse> {
  if (pedido.ferramenta === 'adaptacao')
    return adaptarArtefato(pedido.artefatoId, { tipos: [...pedido.tipos], ...(pedido.tempoExtraPercentual === undefined ? {} : { tempoExtraPercentual: pedido.tempoExtraPercentual }), chaveEnvio })
  const naConversa = conversa === undefined || conversa === CONVERSA_NOVA ? {} : { conversaId: conversa }
  if (pedido.ferramenta === 'rubrica') return generateRubrica({ ...pedido.parametros, ...naConversa, chaveEnvio })
  return generateComFerramenta(pedido.ferramenta, { ...pedido.parametros, ...naConversa, chaveEnvio })
}

/** O ciclo da geração de uma ferramenta no lugar em que ela está: a conversa do cartão, ou nenhuma, na página Ferramentas. */
export function useGeracaoDaFerramenta(ferramenta: Ferramenta, conversa: string | undefined): CicloNaTela<PedidoDeFerramenta> {
  const enviar = useCallback((pedido: PedidoDeFerramenta, chaveEnvio: string) => sendPedidoDeFerramenta(pedido, chaveEnvio, conversa), [conversa])
  return useExecutionLifecycle(geracaoDaFerramenta(ferramenta, conversa), enviar)
}

/**
 * A conversa apagada não deixa nada na aba: o último pedido, o cartão e a geração de cada ferramenta nela. A chave do
 * pedido que ainda está no ar sai junto, e o `202` dele não o grava de novo.
 */
export function esquecerConversa(conversa: string): void {
  const envio = cicloDaConversa(conversa).read()?.chaveEnvio
  ENVIOS_DA_SESSAO.guardar(ENVIOS_DA_SESSAO.read()?.filter((chave) => chave !== envio))
  cicloDaConversa(conversa).guardar(undefined)
  if (CONVERSA_NASCIDA.read() === conversa) CONVERSA_NASCIDA.guardar(undefined)
  recusadoJaMexido(conversa).guardar(undefined)
  cartaoDaConversa(conversa).guardar(undefined)
  for (const ferramenta of FERRAMENTAS) geracaoDaFerramenta(ferramenta, conversa).guardar(undefined)
}

/** A turma e a disciplina escolhidas na caixa de pedido (`turmas-da-professora.ts`): a Conversa abre com a mesma da Home. */
export const CONTEXTO_ESCOLHIDO = createTabStore<string>()

/**
 * Esquece a geração que já terminou (concluída ou falha) de uma ferramenta num lugar: o formulário que abre de novo
 * começa em branco, e não com o resultado do pedido anterior. A que ainda está no ar fica: é ela que o formulário vai mostrar.
 */
export function esquecerGeracaoTerminada(ferramenta: Ferramenta, conversa?: string): void {
  const lugar = geracaoDaFerramenta(ferramenta, conversa)
  if (!emCurso(lugar.read())) lugar.guardar(undefined)
}

/** O cartão aberto gerou este artefato. Sem cartão na conversa, não há o que anotar. */
export function anotarGeradoNoCartao(conversa: string, artefatoId: string): void {
  const lugar = cartaoDaConversa(conversa)
  const cartao = lugar.read()
  if (cartao !== undefined) lugar.guardar({ ...cartao, gerados: [...(cartao.gerados ?? []), artefatoId] })
}

/** Abre o cartão de uma ferramenta dentro de uma conversa, com o que ela já sabe do pedido. */
export function openCartaoNaConversa(conversa: string, cartao: CartaoAberto): void {
  esquecerGeracaoTerminada(cartao.ferramenta, conversa)
  if (conversa === CONVERSA_NOVA) CONVERSA_NASCIDA.guardar(undefined)
  cartaoDaConversa(conversa).guardar(cartao)
}

/** O que a professora respondeu à pergunta da D18 em cada proposta, pelo id da mensagem: a proposta respondida não pergunta de novo. */
export type EscolhaDaProposta = 'ferramenta' | 'conversa'
export const ESCOLHAS_DAS_PROPOSTAS = createTabStore<Readonly<Record<string, EscolhaDaProposta>>>()
