import { ErrorCode, TAMANHO_MAXIMO_DO_PEDIDO, type ChaveDeFuncao, type Ferramenta } from '@educa/shared'
import { LayoutGrid, MessagesSquare } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { PromptInput } from '../../../components/ui/ai/PromptInput'
import { contagemDoPedido } from '../../../components/ui/ai/prompt-input'
import { Menu, type MenuItem } from '../../../components/ui/overlays/Menu'
import { Select } from '../../../components/ui/fields/Select'
import { AtalhosDeFerramenta } from './AtalhosDeFerramenta'
import { CATALOGO_DE_FERRAMENTAS, isFerramenta, ferramentaDoCatalogo, iniciaisDoPedido } from '../ferramentas/ferramentas'
import { openCartaoNaConversa, cartaoDaConversa, cicloDaConversa, recusadoJaMexido, CONTEXTO_ESCOLHIDO, type PedidoDaConversa } from './memoria-do-professor'
import { useTabStore } from '../../../api/tab-store'
import type { CicloDeExecucao } from '../../../api/ciclo-de-execucao'
import type { TurmaDaProfessora } from '../comum/turmas-da-professora'

/** O pedido sem ferramenta escolhida: o Assistente lê o pedido e pergunta antes de abrir uma (D18). */
const SEM_FERRAMENTA = 'nenhuma'

/**
 * O menu **Ferramenta** da caixa de pedido (11.2; P17): lê o mesmo catálogo da página de Ferramentas, e só o que existe.
 * A primeira linha desfaz a escolha.
 */
const ITENS_DO_MENU: readonly MenuItem[] = [
  { id: SEM_FERRAMENTA, rotulo: 'Sem ferramenta', descricao: 'O Assistente lê o pedido e pergunta antes de abrir uma.', icone: MessagesSquare },
  ...CATALOGO_DE_FERRAMENTAS.map((item) => ({ id: item.ferramenta, rotulo: item.nome, descricao: item.descricao, icone: item.icone })),
]

interface PropsDaCaixa {
  /** As turmas com vínculo confirmado da professora, e a escolhida. Sem turma não há caixa: quem usa mostra o que falta. */
  readonly turmas: readonly TurmaDaProfessora[]
  readonly turma: TurmaDaProfessora
  /** A conversa em que o cartão abre e que o pedido enviado fecha: o id dela, ou `CONVERSA_NOVA`. */
  readonly conversa: string
  /** Manda o pedido ao Assistente. Na conversa, devolve `false`, sem mandar, com outro pedido dela ainda no ar; no Início sempre manda. */
  readonly start: (pedido: PedidoDaConversa) => boolean
  /** Um pedido ao Assistente está no ar: outro não sai. */
  readonly respondendo: boolean
  /** A função está suspensa na escola, ou um cartão de ferramenta está aberto: a caixa não aceita pedido. */
  readonly desligada: boolean
  /** O que a caixa já traz escrito ao montar: o pedido que a conversa de ano encerrado recusou. */
  readonly textoInicial?: string | undefined
  /** O pedido saiu, ou o cartão de uma ferramenta abriu: a Home leva à conversa. */
  readonly depois?: () => void
  /**
   * Depois da recusa por tamanho, o texto da caixa passou do limite e ela diz a frase ela mesma: quem mostra a falha do
   * pedido a tira, e a frase fica num lugar só.
   */
  readonly aoDizerARecusa?: (chaveEnvio: string) => void
  /** A recusa por tamanho chegou com outro texto na caixa, que fica: quem mostra a falha diz que ela é do pedido anterior. */
  readonly aoManterOutroTexto?: (chaveEnvio: string) => void
  /**
   * O Início: a caixa sem o menu **Ferramenta**, e no lugar dele os atalhos embaixo (`AtalhosDeFerramenta`). Sem o menu, o
   * pedido escrito nunca leva ferramenta escolhida: vai ao Assistente, que pergunta antes (D18).
   */
  readonly semMenu?: boolean
  /** Só com `semMenu`: a função suspensa na escola (pela coordenação ou pela Turmma) desliga o atalho da ferramenta que ela executa (D60). */
  readonly funcaoSuspensa?: (funcao: ChaveDeFuncao) => boolean
}

/** Conta a quem mostra a falha do pedido, antes de desenhar, o que a caixa fez com a recusa. */
function useAvisoDaRecusa(chaveEnvio: string | undefined, avisar: ((chaveEnvio: string) => void) | undefined): void {
  useLayoutEffect(() => {
    if (chaveEnvio !== undefined) avisar?.(chaveEnvio)
  }, [chaveEnvio, avisar])
}

interface RecusaTratada {
  readonly chaveEnvio: string
  readonly voltou: boolean
  readonly ficouOutro: boolean
}

/** O pedido do ciclo, se o que houve com ele foi a recusa por tamanho. */
function recusaPorTamanho(ciclo: CicloDeExecucao<PedidoDaConversa> | undefined) {
  return ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.MENSAGEM_LONGA_DEMAIS ? ciclo : undefined
}

/** O texto recusado volta à caixa vazia, se ela ainda não mexeu nele; com outro já escrito, fica o mais novo. */
function tratamentoDaRecusa(chaveEnvio: string, texto: string, mexida: string | undefined): RecusaTratada {
  const ficouOutro = texto !== ''
  return { chaveEnvio, ficouOutro, voltou: !ficouOutro && mexida !== chaveEnvio }
}

interface RecusaNaCaixa {
  readonly conversa: string
  readonly texto: string
  readonly definirTexto: (texto: string) => void
  readonly aoDizerARecusa: PropsDaCaixa['aoDizerARecusa'] | undefined
  readonly aoManterOutroTexto: PropsDaCaixa['aoManterOutroTexto'] | undefined
}

/** A recusa que a caixa passou a dizer ela mesma, com o texto de novo acima do limite. */
function useAvisoDaRecusaDitaAqui(texto: string, chaveEnvio: string | undefined, avisar: ((chaveEnvio: string) => void) | undefined): void {
  useAvisoDaRecusa(contagemDoPedido(texto, TAMANHO_MAXIMO_DO_PEDIDO).acima ? chaveEnvio : undefined, avisar)
}

/**
 * O que a caixa faz com o pedido que a API recusou por tamanho (RF7). Ele não foi gravado: o texto volta à caixa, se ela
 * não escreveu outro, e volta a cada caixa montada enquanto ela não mexer nele. A falha continua na memória da aba, com a
 * marca de "mexeu" ao lado. Devolve o que grava essa marca, chamado quando ela muda o texto ou o usa num cartão.
 */
function useRecusaPorTamanho({ conversa, texto, definirTexto, aoDizerARecusa, aoManterOutroTexto }: RecusaNaCaixa): () => void {
  // Ajuste de estado durante o desenho: a caixa já nasce com ele em quem chega depois da recusa.
  const recusa = recusaPorTamanho(useTabStore(cicloDaConversa(conversa)))
  const [recusaTratada, definirRecusaTratada] = useState<RecusaTratada>()
  if (recusa !== undefined && recusa.chaveEnvio !== recusaTratada?.chaveEnvio) {
    const tratamento = tratamentoDaRecusa(recusa.chaveEnvio, texto, recusadoJaMexido(conversa).read())
    definirRecusaTratada(tratamento)
    if (tratamento.voltou) definirTexto(recusa.pedido.texto)
  }
  const devolvido = recusaTratada?.voltou === true ? recusaTratada.chaveEnvio : undefined

  const doAnterior = recusaTratada?.ficouOutro === true ? recusaTratada.chaveEnvio : undefined
  useAvisoDaRecusa(doAnterior, aoManterOutroTexto)
  useAvisoDaRecusaDitaAqui(texto, recusa?.chaveEnvio, aoDizerARecusa)

  // Só o recusado que voltou a esta caixa: mexer no texto mais novo, que ficou no lugar dele, não é mexer no recusado.
  return () => {
    if (devolvido !== undefined) recusadoJaMexido(conversa).guardar(devolvido)
  }
}

/**
 * A caixa de pedido do Assistente de ensino, a mesma na Home e no pé da conversa (`docs/interface.md` 11.2 e 11.3). À
 * esquerda o que muda o pedido (a **Ferramenta**), à direita o contexto (a **turma e a disciplina**). Enviar:
 * - sem ferramenta, manda o pedido ao Assistente, que responde ou pergunta se ela quer a ferramenta (D18);
 * - com a atividade ou o plano escolhidos, abre o cartão da ferramenta com a turma e o tema do pedido, sem gastar um
 *   pedido perguntando o que ela já disse;
 * - a **Adaptação** abre o cartão dela ao ser escolhida, e **nunca recebe o que foi escrito na caixa** (D35, D67).
 *
 * No Início (`semMenu`) a caixa não tem o menu: os atalhos vêm embaixo, e cada um faz a mesma coisa que escolher a
 * ferramenta e enviar — abre o cartão com a turma e, como tema, o que já está escrito —, menos a Adaptação, que não lê a
 * caixa. O pedido enviado sem atalho vai sempre ao Assistente.
 *
 * O texto é limpo e o estado muda na hora do envio, sem esperar resposta nenhuma: o segundo Enter não manda de novo.
 * Com mais de 600 caracteres nada sai nem abre cartão pelo enviar (`PromptInput`); se a API recusar por tamanho, o texto volta,
 * e, com outro já escrito, fica o mais novo.
 */
export function CaixaDoAssistente({ turmas, turma, conversa, start: iniciar, respondendo, desligada, textoInicial = '', depois, aoDizerARecusa, aoManterOutroTexto, semMenu = false, funcaoSuspensa = () => false }: PropsDaCaixa) {
  const [texto, definirTexto] = useState(textoInicial)
  const [ferramenta, definirFerramenta] = useState<Ferramenta | typeof SEM_FERRAMENTA>(SEM_FERRAMENTA)
  const escolhida = ferramenta === SEM_FERRAMENTA ? undefined : ferramentaDoCatalogo(ferramenta)

  const marcarRecusadoMexido = useRecusaPorTamanho({ conversa, texto, definirTexto, aoDizerARecusa, aoManterOutroTexto })

  function openCartao(daFerramenta: Ferramenta, pedido: string): void {
    const iniciais = iniciaisDoPedido(daFerramenta, pedido, turma.valor)
    // Usar o recusado num cartão é levar o texto como tema: a Adaptação e a Rubrica não o recebem.
    if (iniciais.tema !== undefined) marcarRecusadoMexido()
    openCartaoNaConversa(conversa, { ferramenta: daFerramenta, iniciais })
    definirFerramenta(SEM_FERRAMENTA)
    depois?.()
  }

  function aoEscolherFerramenta(id: string): void {
    if (!isFerramenta(id)) {
      definirFerramenta(SEM_FERRAMENTA)
      return
    }
    // A Adaptação e a Rubrica não esperam o enviar nem leem a caixa: abrem o cartão delas, com os campos próprios.
    if (id === 'adaptacao' || id === 'rubrica') openCartao(id, '')
    else definirFerramenta(id)
  }

  function aoEnviar(pedido: string): void {
    if (ferramenta !== SEM_FERRAMENTA) {
      definirTexto('')
      openCartao(ferramenta, pedido)
      return
    }
    // `iniciar` grava o pedido como enviado antes de devolver, e o texto sai da caixa: o segundo Enter não manda de novo.
    if (!iniciar({ texto: pedido, turmaId: turma.turmaId, disciplinaId: turma.disciplinaId })) return
    definirTexto('')
    cartaoDaConversa(conversa).guardar(undefined)
    depois?.()
  }

  function aoMudarOTexto(novo: string): void {
    marcarRecusadoMexido()
    definirTexto(novo)
  }

  const menu = (
    <Menu
      rotulo={escolhida?.nome ?? 'Ferramenta'}
      {...(escolhida === undefined ? {} : { prefixo: 'Ferramenta' })}
      icone={LayoutGrid}
      titulo="Ferramentas"
      itens={ITENS_DO_MENU}
      escolhido={ferramenta}
      aoEscolher={aoEscolherFerramenta}
      variante="discreto"
      desligado={desligada}
    />
  )

  const caixa = (
    <PromptInput
      rotulo="Pedido ao Assistente de ensino"
      exemplo={escolhida === undefined ? 'Peça uma atividade, um plano de aula…' : `O tema para ${escolhida.nome.toLocaleLowerCase('pt-BR')}…`}
      valor={texto}
      aoMudar={aoMudarOTexto}
      aoEnviar={aoEnviar}
      estado={desligada ? 'desligada' : respondendo ? 'gerando' : 'pronta'}
      {...(semMenu ? {} : { esquerda: menu })}
      direita={<Select variante="pilula" rotulo="Turma e disciplina" opcoes={turmas.map((item) => ({ valor: item.valor, rotulo: item.rotulo }))} valor={turma.valor} aoMudar={CONTEXTO_ESCOLHIDO.guardar} desligada={desligada} />}
    />
  )
  if (!semMenu) return caixa

  // O atalho é a escolha da ferramenta com o que já está escrito: o texto da caixa vira o tema. A Adaptação nunca o recebe
  // (`iniciaisDoPedido`, D35, D67).
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {caixa}
      <AtalhosDeFerramenta aoAbrir={(daFerramenta) => openCartao(daFerramenta, texto)} desligado={(funcao) => desligada || funcaoSuspensa(funcao)} />
    </div>
  )
}
