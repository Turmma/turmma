import { ErrorCode, MENSAGENS_DE_ERRO, NOME_DA_FERRAMENTA, type MensagemDoAgente } from '@educa/shared'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { LayoutGrid, MessageCircle } from 'lucide-react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { conversaDoAssistenteQueryOptions, mensagensEmOrdem } from './api/assistente'
import { codigoDoErro, emCurso } from '../../../api/ciclo-de-execucao'
import { useExecutionLifecycle } from '../../../api/execucoes'
import { useTabStore } from '../../../api/tab-store'
import { timeQueryOptions, funcaoSuspensa } from './api/time'
import { titulosDosMateriaisQueryOptions } from '../artefatos/api/titulos-dos-materiais'
import { useTopoDoMiolo } from '../artefatos/miolo-do-documento'
import { meusVinculosQueryOptions } from '../comum/api/vinculos'
import { caminhoDaConversaDoProfessor, PROFESSOR_ROUTES } from '../../../paths'
import { StickyFooter } from '../../../components/ui/StickyFooter'
import { Button } from '../../../components/ui/Button'
import { buttonVariants } from '../../../components/ui/button-variants'
import { LoadingState, ErrorState, EmptyState } from '../../../components/states/index'
import { ChoicePrompt, type ChoiceOption } from '../../../components/ui/ai/ChoicePrompt'
import { Conversation as ListaDeMensagens, AIMessage, UserMessage, ThinkingIndicator } from '../../../components/ui/ai/Message'
import { AIText } from '../../../components/ui/ai/AIText'
import { Page } from '../../../components/ui/Page'
import { usePageTitle } from '../../../document-title'
import { AvisoDeIA, AvisoDeSuspensao, FalhaDoPedido } from '../comum/avisos'
import { CaixaDoAssistente } from './CaixaDoAssistente'
import { CartaoDeFerramenta } from '../ferramentas/CartaoDeFerramenta'
import { ArtefatoNaConversa } from './ArtefatoNaConversa'
import { useGerirConversa } from './GerirConversa'
import { cartaoDaProposta, ficaDepoisDoCartao, itensDaConversa, marcaDoFim, mensagensNaTela, pedidoDeSoConversar, pendenteNaConversa, propostaQuePergunta, type ItemDaConversa } from './conversa'
import { ferramentaDoCatalogo } from '../ferramentas/ferramentas'
import { anotarGeradoNoCartao, openCartaoNaConversa, cartaoDaConversa, cicloDaConversa, geracaoDaFerramenta, CONTEXTO_ESCOLHIDO, CONVERSA_NASCIDA, CONVERSA_NOVA, FOCAR_A_CAIXA, ESCOLHAS_DAS_PROPOSTAS, TEXTO_PARA_O_INICIO, useEnvioDaConversa, pedidoQueConta, recusadoJaMexido, type EscolhaDaProposta, type PedidoDaConversa } from './memoria-do-professor'
import { turmaEscolhida, turmasDaProfessora } from '../comum/turmas-da-professora'

/** "Só conversar" só promete o que vai fazer (regra 50, item 8): a rubrica não se escreve aqui, e o texto colado não é lido em nenhuma das duas saídas. */
function descricaoDeSoConversar(proposta: Extract<MensagemDoAgente, { tipo: 'proposta_de_ferramenta' }>['proposta']): string {
  if (proposta.ferramenta === 'rubrica') return 'Sigo aqui, sem abrir; a rubrica só se monta na ferramenta.'
  // A proposta sem tema é a da mensagem com texto colado, e "só conversar" depois dela recebe a frase fixa. A que nasce de
  // "sobre isso" também vem sem tema, e o "só conversar" dela vai ao modelo.
  return proposta.parametros.tema === undefined ? 'Sigo aqui, sem abrir; o texto colado continua sem ser lido.' : 'Sigo respondendo aqui, sem salvar nada.'
}

/** As duas respostas à pergunta da D18, **do mesmo peso**: nenhuma é a "certa" (D59), e a peça `ChoicePrompt` as desenha iguais. */
function opcoesDaProposta(mensagem: Extract<MensagemDoAgente, { tipo: 'proposta_de_ferramenta' }>): readonly [ChoiceOption, ChoiceOption] {
  // A rubrica cita a página quando o material tem o que dizer do enunciado, e é gerada sem ela quando não tem.
  const oQueSai = mensagem.proposta.ferramenta === 'rubrica' ? 'Salva em Criados, liga à turma e cita a página quando houver.' : 'Salva em Criados, liga à turma e cita a página.'
  return [
    { id: 'ferramenta' satisfies EscolhaDaProposta, titulo: `Usar a ferramenta ${NOME_DA_FERRAMENTA[mensagem.proposta.ferramenta]}`, descricao: oQueSai, icone: LayoutGrid },
    { id: 'conversa' satisfies EscolhaDaProposta, titulo: 'Só conversar', descricao: descricaoDeSoConversar(mensagem.proposta), icone: MessageCircle },
  ]
}

/** Recusas em que a conversa é lida de novo: ela pode ter sido apagada em outra aba, ou o ano dela pode ter acabado. */
const PEDEM_RELEITURA: readonly ErrorCode[] = [ErrorCode.NAO_ENCONTRADO, ErrorCode.CONVERSA_DE_ANO_ENCERRADO]

/**
 * Sem material da série o chat para (RF8), e o cartão Rubrica não pede material: abaixo da recusa, a tela aponta o cartão,
 * que abre como a pergunta da D18 abre, só com a turma e a disciplina **do pedido recusado**.
 */
function AtalhoDaRubrica({ conversa, pedido: { turmaId, disciplinaId } }: { readonly conversa: string; readonly pedido: PedidoDaConversa }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <p className="break-words">A rubrica não depende do material.</p>
      <Button variante="secundario" onClick={() => openCartaoNaConversa(conversa, cartaoDaProposta({ ferramenta: 'rubrica', parametros: { turmaId, disciplinaId } }))}>
        Abrir a rubrica
      </Button>
    </div>
  )
}

/**
 * O `202` chegou com um cartão de `/conversa` que já mandou gerar: a tela fica nele, e o caminho até a conversa do pedido
 * fica no lugar do pedido e do "pensando". Sem assinatura de agente: quem fala aqui é a tela.
 */
function LinhaDaConversaDoPedido({ conversaId }: { readonly conversaId: string }) {
  return (
    <div data-conversa-do-pedido="" className="flex min-w-0 flex-col items-start gap-2">
      <p className="break-words">O pedido que você enviou abriu uma conversa, e a resposta aparece nela.</p>
      <Link to={caminhoDaConversaDoProfessor(conversaId)} className={buttonVariants({ variante: 'secundario' })}>
        Abrir a conversa do pedido
      </Link>
    </div>
  )
}

/**
 * Uma conversa da professora com o Assistente de ensino (`docs/interface.md` 11.3), cada uma no endereço dela (regra 70,
 * item 8: só dela). Quem escreve fica à direita, em bolha; a IA não tem bolha e **sempre assina**, com o selo "IA".
 *
 * `/conversa`, sem id, é a que ainda não nasceu: tem o cartão aberto no Início ou o pedido que saiu de lá, e com o `202`
 * o endereço vira o dela, sem entrada nova no histórico. O cartão aberto passa junto, sem remontar; o que já mandou gerar
 * segura o endereço até fechar, com o link para a conversa que nasceu. Sem pedido nem cartão, vai ao Início.
 *
 * As etapas de um pedido, na ordem: o pedido aparece na hora; o "pensando", em texto; a resposta, com os chips de página
 * e as fontes; ou a **pergunta da D18**, com as duas opções do mesmo peso, e, com o sim, o **cartão da ferramenta** — o
 * formulário da própria ferramenta, já com o que o Assistente entendeu — que gera e mostra o resultado com as ações
 * sempre visíveis. Geração lenta ou que falha vira aviso dentro da conversa, nunca erro cru; a função suspensa pela
 * escola vira aviso que explica.
 *
 * No cabeçalho, depois que ela nasce, a professora a renomeia ou apaga (`GerirConversa.tsx`). A de **ano encerrado** só se
 * lê: sem caixa, sem botão em proposta nem cartão, e o que foi criado nela sem link (RF4).
 *
 * A conversa é da API e mora no cache de consultas, que toda troca de sessão esvazia: nada dela vai a `localStorage`. O
 * que ainda não chegou à API (o pedido no ar, o cartão aberto) mora na memória da aba, por conversa (`memoria-do-professor.ts`).
 */
export default function Conversa({ conversaId }: { readonly conversaId?: string | undefined }) {
  usePageTitle('Conversa com o Assistente')
  const [, navegar] = useLocation()
  // A conversa que nasce nesta tela troca de endereço sem virar outra tela: o foco e o que está na caixa ficam. Qualquer
  // outra troca de conversa é outra tela, sem o texto nem o formulário da anterior.
  const [nascidaAqui, definirNascidaAqui] = useState<string>()
  // Sem id nos dois lados (`/conversa`, e nada nasceu aqui) também é a tela da que não nasceu.
  const tela = conversaId === nascidaAqui ? CONVERSA_NOVA : conversaId
  // Chamada de dentro de um `useLayoutEffect`: o estado e o endereço mudam no mesmo desenho.
  const aoNascer = useCallback(
    (id: string) => {
      definirNascidaAqui(id)
      navegar(caminhoDaConversaDoProfessor(id), { replace: true })
    },
    [navegar],
  )
  return <TelaDaConversa key={tela} conversaId={conversaId} aoNascer={aoNascer} />
}

/**
 * A marca de "ela já mexeu", lida quando a conversa entra na tela, e não ao vivo: a recusa em que ela mexe com a tela aberta
 * só deixa de contar quando ela sai e volta. A conversa que nasce troca de `chave` sem remontar a tela, e a marca é relida.
 */
function useMexidaAoEntrar(chave: string): string | undefined {
  const [lida, definirLida] = useState(() => ({ chave, mexida: recusadoJaMexido(chave).read() }))
  if (lida.chave !== chave) definirLida({ chave, mexida: recusadoJaMexido(chave).read() })
  return lida.mexida
}

function TelaDaConversa({ conversaId, aoNascer }: { readonly conversaId: string | undefined; readonly aoNascer: (conversaId: string) => void }) {
  const [, navegar] = useLocation()
  const chave = conversaId ?? CONVERSA_NOVA
  const conversa = useInfiniteQuery({ ...conversaDoAssistenteQueryOptions(chave), enabled: conversaId !== undefined })
  const vinculos = useInfiniteQuery(meusVinculosQueryOptions)
  const time = useQuery(timeQueryOptions)
  const materiais = useQuery(titulosDosMateriaisQueryOptions)
  const contexto = useTabStore(CONTEXTO_ESCOLHIDO)
  const nascida = useTabStore(CONVERSA_NASCIDA)
  const cartaoDaNova = useTabStore(cartaoDaConversa(CONVERSA_NOVA))
  // O cartão sem gerar já passou à conversa que nasceu: a tela o lê lá até o endereço mudar, sem o desmontar.
  const lugarDoCartao = conversaId ?? (cartaoDaNova === undefined ? (nascida ?? CONVERSA_NOVA) : CONVERSA_NOVA)
  const cartaoNaMemoria = useTabStore(cartaoDaConversa(lugarDoCartao))
  const escolhas = useTabStore(ESCOLHAS_DAS_PROPOSTAS) ?? {}
  const { ciclo: cicloNaAba, demorando, start: iniciar, repetir } = useExecutionLifecycle(cicloDaConversa(chave), useEnvioDaConversa())
  const mexidaAoEntrar = useMexidaAoEntrar(chave)
  const ciclo = pedidoQueConta(cicloNaAba, mexidaAoEntrar)
  const fim = useRef<HTMLDivElement>(null)
  // Do `md` para cima a página não rola: a tela cabe na janela, e as mensagens rolam por dentro, com a caixa embaixo.
  const miolo = useTopoDoMiolo<HTMLDivElement>()
  // A geração do cartão aberto, para saber se ele ainda ocupa a tela e se o gerar dele foi recusado: quem a conduz é o próprio cartão.
  const geracaoDoCartao = useTabStore(geracaoDaFerramenta(cartaoNaMemoria?.ferramenta ?? 'atividade_objetiva', chave))
  const resumo = conversa.data?.pages[0]?.conversa
  const erroDoPedido = ciclo?.etapa === 'falhou' ? ciclo.erro : undefined
  // A recusa por tamanho que a caixa passou a dizer ela mesma, com o texto de novo acima do limite: a da conversa sai.
  const [recusaDitaNaCaixa, definirRecusaDitaNaCaixa] = useState<string>()
  // A que chegou com outro texto na caixa: a frase daqui é do pedido anterior, e fica mesmo com a caixa dizendo a dela.
  const [recusaDoAnterior, definirRecusaDoAnterior] = useState<string>()
  // A frase da recusa na conversa: a do pedido anterior fica; a de sempre sai quando a caixa passa a dizê-la.
  const doPedidoAnterior = recusaDoAnterior !== undefined && ciclo?.chaveEnvio === recusaDoAnterior
  const falhaNaConversa = doPedidoAnterior || ciclo?.chaveEnvio !== recusaDitaNaCaixa
  const erroDoCartao = geracaoDoCartao?.etapa === 'falhou' ? geracaoDoCartao.erro : undefined
  // O ano que acaba com a tela aberta chega pela recusa do pedido ou do cartão, antes de a conversa ser lida de novo.
  const recusadoPeloAno = erroDoPedido === ErrorCode.CONVERSA_DE_ANO_ENCERRADO || erroDoCartao === ErrorCode.CONVERSA_DE_ANO_ENCERRADO
  const encerrada = resumo?.somenteLeitura === true || recusadoPeloAno
  // Na de ano encerrado não há cartão: nada dele se gera mais nela.
  const cartao = encerrada ? undefined : cartaoNaMemoria
  // Com o cartão no formulário ou gerando, a ação da tela é a dele ("Gerar"): a caixa espera, e "Cancelar" a devolve.
  // Com o resultado pronto, a conversa segue: o pedido seguinte fecha o cartão.
  const cartaoOcupaATela = cartao !== undefined && geracaoDoCartao?.etapa !== 'concluida'
  const artefatoDoCartao = geracaoDoCartao?.etapa === 'concluida' && geracaoDoCartao.resultado.tipo === 'artefato' ? geracaoDoCartao.resultado.artefatoId : undefined
  // Antes de desenhar, e antes de a conversa ser lida de novo: a linha já nasce depois do cartão.
  useLayoutEffect(() => {
    if (artefatoDoCartao !== undefined) anotarGeradoNoCartao(chave, artefatoDoCartao)
  }, [chave, artefatoDoCartao])

  const lidas = conversa.data === undefined ? [] : mensagensEmOrdem(conversa.data.pages)
  // O pedido que a de ano encerrado não aceitou não fica na tela como se tivesse entrado, nem se oferece de novo.
  const pendente = encerrada && ciclo?.etapa === 'falhou' ? undefined : pendenteNaConversa(lidas, ciclo)
  const mensagens = mensagensNaTela(lidas, pendente)
  const perguntando = propostaQuePergunta(mensagens, escolhas, ciclo)
  const turmas = turmasDaProfessora(vinculos.data?.pages.flatMap((pagina) => pagina.itens) ?? [])
  const turma = turmaEscolhida(turmas, contexto)
  const suspensa = funcaoSuspensa(time.data, 'conversa_e_ferramentas')
  const titulos = materiais.data ?? {}

  // Alheia, apagada e inexistente respondem o mesmo código, e a tela é uma só (regra 10, item 6).
  const naoExiste = codigoDoErro(conversa.error) === ErrorCode.NAO_ENCONTRADO
  // O envio ou o gerar recusado com o mesmo código pode ser a conversa ou a turma: a conversa é lida de novo antes de a
  // tela mudar.
  const pedidoRecusado = erroDoPedido !== undefined && PEDEM_RELEITURA.includes(erroDoPedido)
  const cartaoRecusado = erroDoCartao !== undefined && PEDEM_RELEITURA.includes(erroDoCartao)
  const reler = conversa.refetch
  useEffect(() => {
    if (conversaId !== undefined && (pedidoRecusado || cartaoRecusado)) void reler()
  }, [conversaId, pedidoRecusado, cartaoRecusado, reler])
  const gerir = useGerirConversa(conversaId, resumo?.titulo, () => void reler())

  // A conversa do endereço vai em todo pedido daqui, lida ou não: a caixa nunca abre outra em silêncio. O Início não passa
  // por aqui: lá o pedido abre uma conversa nova.
  const startNestaConversa = (pedido: PedidoDaConversa) => iniciar(conversaId === undefined ? pedido : { ...pedido, conversaId })
  // A execução que falhou já pôs o pedido numa conversa: a repetição, com chave nova, continua nela em vez de abrir outra
  // com a mesma pergunta. O envio que não foi aceito repete como estava, com a mesma chave.
  const retryDoPedido = () => {
    if (ciclo?.etapa === 'falhou' && ciclo.execucaoId !== undefined) startNestaConversa(ciclo.pedido)
    else repetir()
  }

  // `/conversa` só existe com um pedido ou um cartão. Antes de desenhar, para o pedido que nasceu não piscar.
  const semMotivo = ciclo === undefined && cartao === undefined
  // O cartão que já mandou gerar não passou à conversa que nasceu: enquanto ele está aberto, o endereço fica.
  const seguraOEndereco = cartaoDaNova !== undefined
  useLayoutEffect(() => {
    if (conversaId !== undefined) return
    if (nascida !== undefined) {
      if (seguraOEndereco) return
      CONVERSA_NASCIDA.guardar(undefined)
      aoNascer(nascida)
    } else if (semMotivo) {
      FOCAR_A_CAIXA.guardar(true)
      navegar(PROFESSOR_ROUTES.novaConversa, { replace: true })
    }
  }, [conversaId, nascida, seguraOEndereco, semMotivo, aoNascer, navegar])

  function comecarNova(): void {
    FOCAR_A_CAIXA.guardar(true)
    navegar(PROFESSOR_ROUTES.novaConversa)
  }
  /** Da de ano encerrado, o que ela escreveu e não entrou vai junto. A fala de "Só conversar" não é texto dela. */
  function continuarEmNova(): void {
    if (ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.CONVERSA_DE_ANO_ENCERRADO && ciclo.pedido.resposta === undefined) TEXTO_PARA_O_INICIO.guardar(ciclo.pedido.texto)
    comecarNova()
  }
  const itens = itensDaConversa(lidas, pendente)
  // O que acabou de entrar fica à vista: o pedido e a resposta. Sem animação: a tela só vai até o fim. As mensagens
  // anteriores, trazidas por "Ver mensagens anteriores", não mudam o fim, e a tela fica onde a professora está.
  const marca = marcaDoFim(itens, ciclo?.etapa)
  const secaoDoCartao = useRef<HTMLElement>(null)
  const ferramentaDoCartao = cartao?.ferramenta
  useEffect(() => {
    // Quem está dentro do cartão fica onde está: o `202`, que troca o "pensando" de lugar, não a leva ao fim.
    if (secaoDoCartao.current?.contains(document.activeElement) === true) return
    fim.current?.scrollIntoView({ block: 'end' })
    // A frase do pedido anterior entra um desenho depois da do RF7, no mesmo lugar: a tela vai até o fim com ela.
  }, [marca, doPedidoAnterior])

  // O foco acompanha o que a professora acabou de fazer (regra 50, item 11). O botão que ela acionou sumiu — o enviar da
  // Home, a opção da pergunta, o "Cancelar" do cartão —, e sem isto o foco cairia no `body`:
  // - o cartão que abre recebe o foco; o que fecha o devolve à caixa de pedido;
  // - quem chega da Home com o pedido no ar, ou volta ao que falhou, continua na caixa, pronta para o pedido seguinte.
  const barra = useRef<HTMLDivElement>(null)
  const cartaoAnterior = useRef<string | undefined>(undefined)
  // Com o cartão aberto, o foco é dele, e não da caixa.
  const chegouComPedido = useRef(emCurso(ciclo) || (ciclo?.etapa === 'falhou' && cartao === undefined))
  // Há o que mostrar: a conversa foi lida, ou é a que ainda não nasceu, ou tem um pedido daqui esperando a leitura.
  const mostraLista = conversaId === undefined || conversa.data !== undefined || pendente !== undefined
  const temCaixa = turma !== undefined
  // O cartão que abre é mostrado pelo começo: ele é mais alto que a janela, e pelo fim ficariam de fora o nome, os avisos e
  // os primeiros campos. Vem depois da rolagem das mensagens, e vence quando as duas acontecem juntas.
  useEffect(() => {
    secaoDoCartao.current?.scrollIntoView({ block: 'start' })
  }, [ferramentaDoCartao, mostraLista])
  useEffect(() => {
    if (!mostraLista) return
    if (ferramentaDoCartao !== undefined) secaoDoCartao.current?.focus({ preventScroll: true })
    else if (cartaoAnterior.current !== undefined) barra.current?.querySelector('textarea')?.focus()
    cartaoAnterior.current = ferramentaDoCartao
  }, [ferramentaDoCartao, mostraLista])
  useEffect(() => {
    if (!temCaixa || !chegouComPedido.current) return
    chegouComPedido.current = false
    barra.current?.querySelector('textarea')?.focus()
  }, [temCaixa])

  function aoEscolher(mensagem: Extract<MensagemDoAgente, { tipo: 'proposta_de_ferramenta' }>, escolha: string): void {
    if (escolha !== 'ferramenta' && escolha !== 'conversa') return
    // "Só conversar" é pedido ao Assistente: ele responde em texto ao último pedido dela, sem propor a ferramenta de novo.
    // O pedido sai antes de a escolha ficar marcada: com outro pedido no ar, nada muda.
    if (escolha === 'conversa' && !startNestaConversa(pedidoDeSoConversar(mensagem.proposta))) return
    ESCOLHAS_DAS_PROPOSTAS.guardar({ ...escolhas, [mensagem.id]: escolha })
    if (escolha !== 'ferramenta') return
    // O cartão abre com o que o Assistente entendeu do pedido; a professora ajusta antes de gerar.
    openCartaoNaConversa(chave, cartaoDaProposta(mensagem.proposta))
  }

  // A caixa e o cartão saem com o foco dentro deles quando o ano acaba: ele vai para a ação que sobrou.
  const fimDoAno = useRef<HTMLDivElement>(null)
  const idDaFraseDoAno = useId()
  useEffect(() => {
    if (recusadoPeloAno) fimDoAno.current?.querySelector('button')?.focus()
  }, [recusadoPeloAno])

  // A tela troca por baixo de quem estava na caixa: o foco vai para a ação que sobrou (regra 50, item 11).
  const telaQueNaoExiste = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (naoExiste) telaQueNaoExiste.current?.querySelector('button')?.focus()
  }, [naoExiste])

  if (naoExiste)
    return (
      <Page titulo="Conversa com o Assistente de ensino" largura="conversa" tituloSoParaLeitor>
        <div ref={telaQueNaoExiste}>
          <EmptyState titulo="Esta conversa não existe mais." descricao="Para continuar com o Assistente, comece uma conversa nova." acao={{ rotulo: 'Começar uma nova', aoAcionar: comecarNova }} />
        </div>
      </Page>
    )

  const depoisDoCartao = (item: ItemDaConversa) => ficaDepoisDoCartao(item, cartao?.gerados ?? [])
  function desenhar(item: ItemDaConversa) {
    // O pedido que ainda não voltou da API: no lugar dele, antes da resposta.
    if (item.tipo === 'pedido') return <UserMessage key="pedido-no-ar">{item.texto}</UserMessage>
    const { mensagem } = item
    if (mensagem.autor === 'usuario') return <UserMessage key={mensagem.id}>{mensagem.texto}</UserMessage>
    if (mensagem.tipo === 'texto')
      return (
        <AIMessage key={mensagem.id} agente="assistente_de_ensino">
          <AIText texto={mensagem.texto} citacoes={mensagem.citacoes} materiais={titulos} />
        </AIMessage>
      )
    if (mensagem.tipo === 'artefato_gerado')
      return (
        <AIMessage key={mensagem.id} agente="assistente_de_ensino">
          <ArtefatoNaConversa mensagem={mensagem} encerrada={encerrada} ano={resumo?.anoLetivo.ano} />
        </AIMessage>
      )
    const escolhida = escolhas[mensagem.id]
    // Na de ano encerrado a proposta fica como texto, sem as duas opções.
    const aberta = !encerrada && perguntando === mensagem.id
    return (
      <AIMessage key={mensagem.id} agente="assistente_de_ensino">
        {aberta ? (
          <ChoicePrompt pergunta={mensagem.texto} opcoes={opcoesDaProposta(mensagem)} aoEscolher={(escolha) => aoEscolher(mensagem, escolha)} desligada={suspensa} />
        ) : (
          <div className="flex min-w-0 flex-col items-start gap-2">
            <AIText texto={mensagem.texto} citacoes={[]} materiais={titulos} />
            {escolhida !== undefined && <ChoicePrompt pergunta={mensagem.texto} opcoes={opcoesDaProposta(mensagem)} escolhida={escolhida} aoEscolher={() => undefined} />}
          </div>
        )}
      </AIMessage>
    )
  }

  const titulo = resumo?.titulo

  return (
    <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={titulo === undefined || gerir.renomeando} acoes={gerir.acoes}>
      <div ref={miolo} className="flex min-w-0 flex-col gap-4 md:-mb-8 md:max-h-[calc(100dvh-var(--topo-do-painel,12rem))]">
        {/* O que rola: alcançável pelo teclado (WCAG 2.1.1). O `p-1` é o espaço do contorno de foco, que a rolagem cortaria. */}
        <div role="group" aria-label="Mensagens da conversa" tabIndex={0} className="-m-1 flex min-w-0 flex-col gap-4 p-1 md:relative md:min-h-24 md:overflow-y-auto">
          {conversaId !== undefined && conversa.isPending && pendente === undefined && <LoadingState rotulo="Carregando a conversa…" />}
          {conversa.isError && conversa.data === undefined && <ErrorState erro={conversa.error} tentando={conversa.isFetching} aoTentarDeNovo={() => void conversa.refetch({ cancelRefetch: false })} />}

          {conversa.hasNextPage && (
            <Button variante="secundario" onClick={() => void conversa.fetchNextPage()} disabled={conversa.isFetchingNextPage} className="self-center">
              {conversa.isFetchingNextPage ? 'Carregando…' : 'Ver mensagens anteriores'}
            </Button>
          )}

          {mostraLista && (
            <ListaDeMensagens rotulo="Conversa com o Assistente de ensino" ocupada={pendente?.pensando === true}>
              {itens.filter((item) => !depoisDoCartao(item)).map(desenhar)}

              {pendente?.pensando === true && <ThinkingIndicator agente="assistente_de_ensino" demorando={demorando} />}
              {conversaId === undefined && seguraOEndereco && nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
              {pendente?.erro !== undefined && falhaNaConversa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" pedidoAnterior={doPedidoAnterior} aoTentarDeNovo={retryDoPedido} />}
              {!encerrada && ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica conversa={chave} pedido={ciclo.pedido} />}

              {cartao !== undefined && (
                <section ref={secaoDoCartao} tabIndex={-1} aria-label={`Ferramenta ${ferramentaDoCatalogo(cartao.ferramenta).nome}`} className="min-w-0 scroll-mt-20 md:scroll-mt-0 rounded-cartao border-2 border-borda bg-superficie p-4 lg:p-5">
                  {/* A `key` pela ferramenta e pelo que ela já sabe: outro cartão é outro formulário, e não o anterior com os valores dele. */}
                  <CartaoDeFerramenta key={`${cartao.ferramenta}-${JSON.stringify(cartao.iniciais)}`} ferramenta={cartao.ferramenta} conversa={chave} iniciais={cartao.iniciais} nivel={2} comIcone aoCancelar={() => cartaoDaConversa(chave).guardar(undefined)} />
                </section>
              )}
              {itens.filter(depoisDoCartao).map(desenhar)}
            </ListaDeMensagens>
          )}

          <div ref={fim} aria-hidden="true" />
        </div>
        {encerrada ? (
          <div ref={fimDoAno} className="flex min-w-0 flex-col items-start gap-2 pb-3">
            <p id={idDaFraseDoAno} className="break-words text-tinta">
              {resumo === undefined ? MENSAGENS_DE_ERRO.CONVERSA_DE_ANO_ENCERRADO : `Esta conversa é de ${String(resumo.anoLetivo.ano)}. Para continuar, comece uma nova.`}
            </p>
            <Button variante="secundario" onClick={continuarEmNova} aria-describedby={idDaFraseDoAno}>
              Começar uma nova
            </Button>
            {/* As respostas da IA seguem na tela para ler: o aviso continua, sem a caixa (regra 70, item 4a). */}
            <AvisoDeIA />
          </div>
        ) : (
          <>
            {vinculos.isError && <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />}
            {vinculos.data !== undefined && turma === undefined && (
              <EmptyState
                titulo="Falta uma turma confirmada"
                descricao="O Assistente trabalha a partir do material de uma turma e de uma disciplina suas. Confirme as suas turmas em Turmas; se nenhuma aparece lá, quem aloca é a coordenação."
                acao={{ rotulo: 'Ir para Turmas', aoAcionar: () => navegar(PROFESSOR_ROUTES.turmas) }}
              />
            )}
            {suspensa && <AvisoDeSuspensao funcao="conversa_e_ferramentas" />}
            {turma !== undefined && (
              <StickyFooter rotulo="Novo pedido" semLinha>
                {/* A barra já tem 12 px de folga; o `pb-3` leva a frase a 24 px do pé da janela. */}
                <div ref={barra} className="flex w-full min-w-0 flex-col gap-2 pb-3">
                  <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} aoDizerARecusa={definirRecusaDitaNaCaixa} aoManterOutroTexto={definirRecusaDoAnterior} />
                  <AvisoDeIA />
                </div>
              </StickyFooter>
            )}
          </>
        )}
        {gerir.dialogo}
      </div>
    </Page>
  )
}
