import { useQuery } from '@tanstack/react-query'
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefCallback, type RefObject } from 'react'
import { Link, useLocation } from 'wouter'
import { euQueryOptions } from '../api/eu'
import { esquecerEspelhosDeOutroDono } from '../api/espelho-da-fila'
import { assinarSessao, estadoDaSessao, lembrarQuemEsta, sair } from '../api/sessao'
import { PERSON_MENU, NAVIGATION, NOME_DO_RODAPE, NOME_DO_SO_NO_TRILHO, SIDEBAR_FOOTER, SO_NO_TRILHO, type NavItem } from '../areas/navigation'
import { isTelaDeFoco, isTurmasDoProfessor, ROUTES } from '../paths'
import { ROLE_LABELS } from '../roles'
import { useIdleTimeout } from '../sessao/idle-timeout'
import { SinoAnchorContext, type SinoAnchorContextValue } from './sino-anchor-context'
import { ConversasAnchorContext, type ConversasAnchorContextValue } from './conversas/conversas-anchor-context'
import { BarraDeBaixo, ondeFicamOsItens } from './BarraDeBaixo'
import { SECONDARY_BUTTON_CLASSES } from './ui/button-variants'
import { DrawerContext, type DrawerContextValue } from './drawer-context'
import { Tooltip, ItemDaLateral, ListaDeItens } from './itens-da-lateral'
import { guardarRecolhida, readRecolhida } from './lateral-recolhida'
import { Logo } from './ui/Logo'
import { BotaoSair, DadosDaPessoa, MenuDaPessoa } from './MenuDaPessoa'
import { SignOutContext, type SignOutContextValue } from './sign-out-context'
import { SeletorDeEscola } from './SeletorDeEscola'

/**
 * As três larguras da casca (`docs/interface.md` 11.1, "Responsivo"; D51): abaixo de 768 px, a barra no topo com a
 * gaveta; de 768 a 1023 px, o trilho de 88 px, que abre a lateral por cima do conteúdo; a partir de 1024 px (o
 * Chromebook de 1366 × 768 cai aqui), a lateral aberta de 256 px, que recolhe para o trilho por escolha. Em Turmas do
 * professor, que se projeta, ela começa recolhida, qualquer que seja a escolha, para os títulos das conversas não
 * aparecerem para a turma. Sem a lateral ali, o seletor também não está na tela, e o nome da escola ativa vai à fileira
 * do sino (regra 50, item 13).
 *
 * Decidido em JavaScript, e não só no CSS, para existir na página **uma** lateral por vez: esconder as outras com
 * `display: none` deixaria dois seletores de escola e duas navegações no DOM, com os mesmos ids.
 */
type Faixa = 'estreita' | 'media' | 'larga'

const CONSULTA_MEDIA = '(min-width: 768px)'
const CONSULTA_LARGA = '(min-width: 1024px)'

function faixaDeAgora(): Faixa {
  if (window.matchMedia(CONSULTA_LARGA).matches) return 'larga'
  return window.matchMedia(CONSULTA_MEDIA).matches ? 'media' : 'estreita'
}

function assinarFaixa(aoMudar: () => void): () => void {
  const consultas = [CONSULTA_MEDIA, CONSULTA_LARGA].map((consulta) => window.matchMedia(consulta))
  for (const consulta of consultas) consulta.addEventListener('change', aoMudar)
  return () => {
    for (const consulta of consultas) consulta.removeEventListener('change', aoMudar)
  }
}

/** O botão só de ícone da lateral: 44 px, o nome para o leitor de tela e, no computador, a dica. */
const CLASSE_DO_BOTAO_DE_ICONE = 'group relative flex size-11 shrink-0 items-center justify-center rounded-controle text-sutil hover:bg-fundo-suave hover:text-tinta'

interface DadosDaPessoa {
  readonly nome: string
  readonly papel: string
}

interface PropsDaLateralAberta {
  readonly pessoa: DadosDaPessoa | undefined
  readonly itens: (typeof NAVIGATION)[keyof typeof NAVIGATION]
  /** O rodapé fixo (aluno: "Privacidade") e os links do menu da pessoa (professor: "Meus dados"); vazios, nada aparece. */
  readonly rodape: readonly NavItem[]
  readonly menuDaPessoa: readonly NavItem[]
  readonly seletor: ReactNode
  /** O botão do topo, ao lado da marca: "Recolher a lateral" no computador, "Fechar o menu" na gaveta. */
  readonly botaoDoTopo: ReactNode
  readonly aoSair: () => void
  readonly saindo: boolean
  /** Quem tem a lista de conversas (o professor): a lateral dele reparte o pé de outro jeito. */
  readonly temConversas: boolean
  /** A âncora da lista, ou nada: a gaveta fechada não a tem, para a lista não ser lida sem ninguém vê-la. */
  readonly ancoraDasConversas: ((elemento: HTMLElement | null) => void) | undefined
}

/**
 * A lateral aberta, de 256 px no computador e dentro da gaveta: marca, escola, navegação e a pessoa no pé. Só o alto rola,
 * e é o `flex-1 min-h-0` dele que segura o que é fixo dentro da janela em qualquer altura (RF15, A18; D59): o alto encolhe e
 * rola, o pé não. Na coordenação e no aluno, o alto é marca, escola e navegação, e fixos ficam a pessoa, a Aparência e o
 * "Sair". A folga de 6 px do alto
 * guarda o anel de foco (3 px de contorno e 2 de afastamento), que o `overflow` cortaria.
 *
 * Quem tem conversas (o professor) tem, abaixo da navegação, a âncora delas (`conversas/conversas-anchor-context.ts`): ocupa o que
 * sobra, rola por dentro e tem uma altura mínima. Para ela caber no Chromebook, o pé dele **fica fixo só no "Sair"**: o
 * nome, os links e a Aparência descem para o que rola, e numa janela alta aparecem onde sempre estiveram. Abaixo de 1024 px
 * de altura o bloco de cima (marca, escola, navegação e lista) toma a altura inteira do que rola, e o da pessoa começa depois
 * da dobra: ou aparece inteiro, ou não aparece, e nunca cortado ao meio.
 */
function LateralAberta({ pessoa, itens, rodape, menuDaPessoa, seletor, botaoDoTopo, aoSair, saindo, temConversas, ancoraDasConversas }: PropsDaLateralAberta) {
  const linksDoPe = <ListaDeItens itens={rodape} rotulo={NOME_DO_RODAPE} trilho={false} />
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      <div className="-m-1.5 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-1.5">
        <div className="flex shrink-0 grow flex-col gap-3 [@media(max-height:1023px)]:min-h-full">
          <div className="flex items-center justify-between gap-2">
            <Link to={ROUTES.inicio} aria-label="Turmma, página inicial" className="rounded-controle px-2 py-1.5 hover:bg-fundo-suave">
              <Logo />
            </Link>
            {botaoDoTopo}
          </div>
          <div>{seletor}</div>
          {itens.length > 0 && (
            <nav aria-label="Seções">
              <ul className="flex flex-col gap-2">
                {itens.map((item) => (
                  <ItemDaLateral key={item.caminho} item={item} trilho={false} />
                ))}
              </ul>
            </nav>
          )}
          {temConversas && ancoraDasConversas !== undefined && (
            <div ref={ancoraDasConversas} data-ancora-das-conversas="" className="flex min-h-64 flex-1 basis-0 flex-col border-t-2 border-borda pt-3 empty:hidden" />
          )}
        </div>
        {temConversas && (
          <div data-pe-da-pessoa="" className="flex shrink-0 flex-col gap-2 border-t-2 border-borda pt-2">
            {linksDoPe}
            <DadosDaPessoa nome={pessoa?.nome} papel={pessoa?.papel} itens={menuDaPessoa} />
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-2">
        {temConversas ? (
          <div className="border-t-2 border-borda pt-2">
            <BotaoSair aoSair={aoSair} saindo={saindo} />
          </div>
        ) : (
          <>
            {linksDoPe}
            <MenuDaPessoa nome={pessoa?.nome} papel={pessoa?.papel} aoSair={aoSair} saindo={saindo} itens={menuDaPessoa} />
          </>
        )}
      </div>
    </div>
  )
}

interface PropsDoTrilho {
  readonly itens: (typeof NAVIGATION)[keyof typeof NAVIGATION]
  /** O que só o trilho leva (`SO_NO_TRILHO`): o professor tem "Conversas". */
  readonly soNoTrilho: readonly NavItem[]
  readonly rodape: readonly NavItem[]
  readonly menuDaPessoa: readonly NavItem[]
  readonly botaoDeAbrir: RefObject<HTMLButtonElement | null>
  /** A caixa do trilho na página: é por ela que a casca sabe que lugar tinha o foco quando ele sai. */
  readonly caixa: RefCallback<HTMLDivElement>
  readonly aoAbrir: () => void
  readonly lateralAberta: boolean
  readonly aoSair: () => void
  readonly saindo: boolean
}

/**
 * O trilho de 88 px (D80): a pinta e o "Abrir a lateral", de 44 px, e os ícones com a dica de cada um e o "Sair", do
 * tamanho de um lugar (52 px). Nenhum rótulo sobra cortado (P04): ou aparece inteiro, na dica, ou não aparece. Não anima a
 * largura. Não rola (a dica `absolute` seria cortada): o "Sair" fica à vista porque a pilha inteira cabe em 600 px de
 * altura, o que o e2e de A18 mede; um lugar a mais na coordenação pede medir de novo. Com o "Conversas" do professor, o vão
 * e a folga do trilho são de 8 px: com 12, a pilha passaria dos 600 px e a marca encolheria de 44 para 28 px.
 */
function Trilho({ itens, soNoTrilho, rodape, menuDaPessoa, botaoDeAbrir, caixa, aoAbrir, lateralAberta, aoSair, saindo }: PropsDoTrilho) {
  return (
    <div ref={caixa} className="sticky top-0 z-10 flex h-screen w-22 shrink-0 flex-col items-center gap-2 self-start border-r-2 border-borda bg-lateral py-2">
      <Link to={ROUTES.inicio} aria-label="Turmma, página inicial" className="flex size-11 items-center justify-center rounded-controle hover:bg-fundo-suave">
        <img src="/marca/turmma-pinta.svg" alt="" width={28} height={28} className="h-7 w-7" />
      </Link>
      <button ref={botaoDeAbrir} type="button" onClick={aoAbrir} aria-expanded={lateralAberta} className={CLASSE_DO_BOTAO_DE_ICONE}>
        <PanelLeftOpen aria-hidden="true" size={20} strokeWidth={2.5} />
        <span className="sr-only">Abrir a lateral</span>
        <Tooltip>Abrir a lateral</Tooltip>
      </button>
      {itens.length > 0 && (
        <nav aria-label="Seções">
          <ul className="flex flex-col items-center gap-2">
            {itens.map((item) => (
              <ItemDaLateral key={item.caminho} item={item} trilho />
            ))}
          </ul>
        </nav>
      )}
      <ListaDeItens itens={soNoTrilho} rotulo={NOME_DO_SO_NO_TRILHO} trilho />
      <div className="mt-auto flex shrink-0 flex-col items-center gap-2">
        <ListaDeItens itens={rodape} rotulo={NOME_DO_RODAPE} trilho />
        <MenuDaPessoa aoSair={aoSair} saindo={saindo} itens={menuDaPessoa} trilho />
      </div>
    </div>
  )
}

/**
 * A casca da escola, igual nos três papéis (`docs/interface.md` 11.1; D72, D73): a lateral com a marca, o seletor de
 * escola (regra 50, item 13), a navegação do papel (`areas/navigation.ts`) e a pessoa no rodapé, com o "Sair" a um
 * clique (P18, D59). O conteúdo da rota vem no `<main>`, em coluna, na moldura de 1200 px, com a margem de 16 px no
 * celular e 32 px a partir de 768 px (`docs/interface.md` 9.3; P03).
 *
 * Abaixo de 768 px a lateral vira **gaveta**, num `dialog` modal: o navegador prende o foco nela, o Esc fecha, e o que
 * está atrás fica inerte. A barra do topo, de 56 px, mostra o botão do menu, a pinta, a escola (cortada com reticências
 * quando não cabe) e o **Sair**, que continua a um toque também no celular (D59). Os itens de navegação do professor e do
 * aluno (de um a quatro) ficam na **barra de baixo**, fixa, e saem da gaveta, que leva o resto: a escola, o
 * rodapé e a conta. A coordenação, com os quatro lugares dela (X2), também fica na barra de baixo; só quem passa de quatro itens
 * mantém os itens na gaveta (`ondeFicamOsItens`, `MAXIMO_NA_BARRA`). A gaveta fecha ao escolher
 * um item, e fecha sozinha quando uma fronteira de erro assume a tela (`AreaErrorBoundary`).
 *
 * Esta é a única peça que existe em toda tela com sessão, e por isso é daqui que saem o relógio de inatividade (RF13
 * do F1) e a memória de quem está na aba, que o login por cima usa para reconhecer quem volta. Os dois dependem do
 * `/v1/eu`, que é a mesma consulta da navegação.
 *
 * "Sair" encerra a sessão na API, o que apaga o cookie de renovação, e só então volta à entrada: no Chromebook do
 * carrinho, o aluno seguinte não herda nada do anterior.
 */
export function CascaDaEscola({ children }: { children: ReactNode }) {
  const [caminho, navegar] = useLocation()
  const [saindo, definirSaindo] = useState(false)
  const estado = useSyncExternalStore(assinarSessao, estadoDaSessao)
  const eu = useQuery(euQueryOptions)
  const dados = eu.data
  const faixa = useSyncExternalStore(assinarFaixa, faixaDeAgora)
  const [recolhida, definirRecolhida] = useState(readRecolhida)
  const [gavetaAberta, definirGavetaAberta] = useState(false)
  const gaveta = useRef<HTMLDialogElement>(null)
  const botaoDeAbrir = useRef<HTMLButtonElement>(null)
  const botaoDeRecolher = useRef<HTMLButtonElement>(null)
  // Em Turmas a lateral começa recolhida, e abrir ali vale só até sair dela: não é a escolha guardada. Decidido no desenho,
  // e não num efeito, para a lista de conversas não chegar a existir na página projetada, nem a ser lida.
  const emTurmas = isTurmasDoProfessor(caminho)
  const [abertaEmTurmas, definirAbertaEmTurmas] = useState(false)
  if (!emTurmas && abertaEmTurmas) definirAbertaEmTurmas(false)
  const recolhidaAgora = emTurmas ? !abertaEmTurmas : recolhida
  // A lateral de 256 px está na página? Sem ela, e a partir de 768 px, está o trilho.
  const lateralNaPagina = faixa === 'larga' && !recolhidaAgora
  // Só o trilho de Turmas pede o nome: com a lateral, o seletor já o diz, e no celular ele está na barra de topo. É o da
  // sessão (`/v1/eu`): sem ela lida, não há nome, e na troca de escola o cache esvaziado não deixa o anterior.
  const escolaNoTopo = emTurmas && !lateralNaPagina ? dados?.escola.nome : undefined

  // Trocar a lateral pelo trilho, ou o contrário, tira da página o que tinha o foco. Aqui fica para onde ele vai: o
  // endereço do lugar da navegação, ou `''`, o botão que faz o contrário. Sem isto ele se perderia no `body`.
  const focoQueSaiu = useRef<string | null>(null)
  const navegacaoNaPagina = useRef<HTMLDivElement>(null)
  const caixaDaNavegacao = useCallback((caixa: HTMLDivElement) => {
    navegacaoNaPagina.current = caixa
    // A limpeza do `ref` roda com a caixa ainda na página, e o foco ainda dentro dela.
    return () => {
      navegacaoNaPagina.current = null
      const comFoco = document.activeElement
      if (caixa.contains(comFoco)) focoQueSaiu.current ??= comFoco?.getAttribute('href') ?? ''
    }
  }, [])

  useEffect(() => {
    if (dados === undefined) return
    // Outra pessoa entrou depois de a sessão anterior vencer: é o Chromebook do carrinho passando de mão. A tela que
    // estava aberta sai da frente dela, e com ela o que a pessoa anterior tinha escrito (RF13 do F1).
    if (lembrarQuemEsta(dados)) navegar(ROUTES.inicio, { replace: true })
    // A escolha de prova que a pessoa anterior deixou no espelho não fica ao alcance de quem entrou, abra ela uma atividade ou não (53.0).
    esquecerEspelhosDeOutroDono(dados.usuarioId)
  }, [dados, navegar])
  // Com a sessão já vencida, o relógio para: quem conta o tempo daí em diante é o login por cima da tela.
  useIdleTimeout({ inatividadeMin: dados?.inatividadeMin, ativa: estado === 'aberta' })

  const fecharGaveta = useCallback(() => {
    // `close()` devolve o foco ao botão que abriu a gaveta, e o `onClose` do `dialog` atualiza o estado. Com a gaveta
    // já fechada, não faz nada.
    gaveta.current?.close()
  }, [])
  const contextoDaGaveta = useMemo<DrawerContextValue>(() => ({ close: fecharGaveta }), [fecharGaveta])
  // A âncora do sino: o elemento vazio de cada largura (`sino-anchor-context.ts`). Estado, e não ref: o sino só se desenha quando ele existe.
  const [ancora, definirAncora] = useState<HTMLElement | null>(null)
  const contextoDaAncora = useMemo<SinoAnchorContextValue>(() => ({ elemento: ancora }), [ancora])
  // A das conversas vive dentro da lateral aberta, e é a mesma coisa: um elemento que a área preenche.
  const [ancoraDasConversas, definirAncoraDasConversas] = useState<HTMLElement | null>(null)
  const contextoDasConversas = useMemo<ConversasAnchorContextValue>(() => ({ elemento: ancoraDasConversas }), [ancoraDasConversas])

  function openGaveta(): void {
    // Com a gaveta aberta, o resto da página fica inerte: o botão que a abre não é tocado duas vezes.
    gaveta.current?.showModal()
    definirGavetaAberta(true)
  }

  // A gaveta não sobrevive à troca de rota, à de pessoa (o login por cima) nem à de largura: a tela nova aparece sem nada por
  // cima dela. A troca de escola pelo seletor a fecha porque muda a rota ou a pessoa, e não pela escola em si; quem prova isso é o
  // e2e `areas.spec.ts › troca de escola pelo seletor…`. O usuário entra nas dependências só para disparar o fechamento.
  // A pessoa que a consulta ainda não trouxe (`undefined`) não é outra pessoa: o `/v1/eu` que volta depois do toque no menu
  // (CPU lenta, rede de escola) passa de ninguém a alguém e deixa a gaveta onde está. Só a troca de uma pessoa por outra a fecha.
  const usuarioDaSessao = dados?.usuarioId
  const usuarioDaGaveta = useRef(usuarioDaSessao)
  useEffect(() => {
    if (usuarioDaSessao === undefined) return
    const trocouDePessoa = usuarioDaGaveta.current !== undefined && usuarioDaGaveta.current !== usuarioDaSessao
    usuarioDaGaveta.current = usuarioDaSessao
    if (trocouDePessoa) fecharGaveta()
  }, [usuarioDaSessao, fecharGaveta])
  const caminhoDaGaveta = useRef(caminho)
  useEffect(() => {
    if (caminhoDaGaveta.current === caminho) return
    caminhoDaGaveta.current = caminho
    fecharGaveta()
  }, [caminho, fecharGaveta])
  // Entrar na largura do computador desmonta a gaveta sem o `onClose`: o estado acompanha já no render, como a React
  // recomenda para estado que depende de outro valor, e não num efeito que pintaria a tela duas vezes. Entre o celular e
  // o trilho a gaveta continua montada, e aberta se estava: o estado fica como está.
  const [faixaDaGaveta, definirFaixaDaGaveta] = useState(faixa)
  if (faixaDaGaveta !== faixa) {
    definirFaixaDaGaveta(faixa)
    if (faixa === 'larga') definirGavetaAberta(false)
  }

  useEffect(() => {
    const destino = focoQueSaiu.current
    if (destino === null) return
    focoQueSaiu.current = null
    const lugares = Array.from(navegacaoNaPagina.current?.querySelectorAll('a') ?? [])
    const mesmoLugar = lugares.find((lugar) => lugar.getAttribute('href') === destino)
    ;(mesmoLugar ?? botaoDeAbrir.current ?? botaoDeRecolher.current)?.focus()
  })

  function recolher(valor: boolean): void {
    // Quem toca no botão pede o contrário dele, tenha o navegador posto o foco no botão ou não.
    focoQueSaiu.current = ''
    if (emTurmas) {
      definirAbertaEmTurmas(!valor)
      return
    }
    definirRecolhida(valor)
    guardarRecolhida(valor)
  }

  async function encerrar(): Promise<void> {
    if (saindo) return
    definirSaindo(true)
    // `sair` não lança: a sessão desta aba é esquecida mesmo se a API não respondeu, e a entrada é o lugar certo de
    // qualquer jeito. Quando o encerramento não foi confirmado, é lá que o aviso aparece.
    await sair()
    navegar(ROUTES.entrar, { replace: true })
  }
  const aoSair = () => void encerrar()
  const saida: SignOutContextValue = { sair: aoSair, saindo }

  const itens = dados === undefined ? [] : NAVIGATION[dados.papel]
  // Só abaixo de 768 px os itens saem da gaveta: de 768 a 1023 px o trilho abre por cima com todos eles (A20).
  const naBarraDeBaixo = faixa === 'estreita' && ondeFicamOsItens(itens) === 'barra'
  const rodape = dados === undefined ? [] : SIDEBAR_FOOTER[dados.papel]
  const menuDaPessoa = dados === undefined ? [] : PERSON_MENU[dados.papel]
  const soNoTrilho = dados === undefined ? [] : SO_NO_TRILHO[dados.papel]
  // Só o professor tem a lista de conversas: nos outros papéis a lateral não ganha a âncora, e não há o que preencher.
  const temConversas = dados?.papel === 'professor'
  const pessoa = dados === undefined ? undefined : { nome: dados.nome, papel: ROLE_LABELS[dados.papel] }
  const seletor = dados !== undefined && <SeletorDeEscola escolaAtual={dados.escola.nome} acessos={dados.acessos} usuarioAtual={dados.usuarioId} />

  const conteudo = (
    <main className="mx-auto flex w-full max-w-[1200px] min-w-0 flex-1 flex-col gap-6 px-4 pt-4 pb-[calc(var(--barra-baixo,0px)+2rem)] md:px-8 md:pt-5">
      {/* A âncora do sino, no alto do conteúdo (a partir de 768 px; abaixo disso está na barra do topo), e à esquerda dela o
          nome da escola, quando há. A caixa em volta existe sempre, para a âncora ser o mesmo elemento quando o nome entra e
          sai (o sino perderia a lista aberta); sem nome ela é `contents`, e a âncora vazia continua sem ocupar lugar. A
          margem negativa fica na âncora: a fileira não passa da altura do sino, e o conteúdo não desce quando o nome aparece. */}
      {faixa !== 'estreita' && (
        <div className={escolaNoTopo === undefined ? 'contents' : 'flex items-center gap-3'}>
          {escolaNoTopo !== undefined && (
            <p className="t-apoio -mb-1 min-w-0 truncate font-bold">
              <span className="sr-only">Escola: </span>
              {escolaNoTopo}
            </p>
          )}
          <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 ml-auto flex shrink-0 empty:hidden" />
        </div>
      )}
      {children}
    </main>
  )

  // A tela de foco (a introdução de cada papel): sem lateral, trilho, barra do topo, gaveta nem barra de baixo. Fica o `<main>`,
  // o "Sair" (que a `TelaDeFoco` desenha pelo contexto) e, acima, o relógio de inatividade e a memória de quem está na aba.
  if (isTelaDeFoco(caminho)) {
    return (
      <SignOutContext value={saida}>
        <main className="flex min-h-screen w-full min-w-0 flex-col bg-fundo px-4 py-4 text-tinta md:px-8 md:py-6">{children}</main>
      </SignOutContext>
    )
  }

  const gavetaNaPagina = faixa !== 'larga' && (
    // O `dialog` fica na página fechado e só abre por `showModal()`: fechado, é `display: none`, e nem o leitor de tela
    // nem o Tab o alcançam. O clique fora da lateral cai no próprio `dialog` (o fundo escurecido) e fecha.
    <dialog
      ref={gaveta}
      aria-label="Menu"
      onClose={() => definirGavetaAberta(false)}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) fecharGaveta()
      }}
      className="m-0 h-full max-h-none w-[260px] max-w-[85vw] bg-lateral p-0 text-tinta shadow-flutua"
    >
      <LateralAberta
        pessoa={pessoa}
        itens={naBarraDeBaixo ? [] : itens}
        rodape={rodape}
        menuDaPessoa={menuDaPessoa}
        seletor={seletor}
        aoSair={aoSair}
        saindo={saindo}
        temConversas={temConversas}
        ancoraDasConversas={gavetaAberta ? definirAncoraDasConversas : undefined}
        botaoDoTopo={
          <button type="button" onClick={fecharGaveta} className={CLASSE_DO_BOTAO_DE_ICONE}>
            <X aria-hidden="true" size={20} strokeWidth={2.5} />
            <span className="sr-only">Fechar o menu</span>
          </button>
        }
      />
    </dialog>
  )

  return (
    <SinoAnchorContext value={contextoDaAncora}>
      <ConversasAnchorContext value={contextoDasConversas}>
      <DrawerContext value={contextoDaGaveta}>
        <SignOutContext value={saida}>
        <div className="flex min-h-screen flex-col bg-fundo text-tinta md:flex-row">
          {faixa === 'estreita' && (
            <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b-2 border-borda bg-fundo px-2">
              <button
                type="button"
                onClick={openGaveta}
                aria-haspopup="dialog"
                aria-expanded={gavetaAberta}
                className={CLASSE_DO_BOTAO_DE_ICONE}
              >
                <Menu aria-hidden="true" size={20} strokeWidth={2.5} />
                <span className="sr-only">Abrir o menu</span>
              </button>
              <Link to={ROUTES.inicio} aria-label="Turmma, página inicial" className="flex size-11 shrink-0 items-center justify-center rounded-controle hover:bg-fundo-suave">
                <img src="/marca/turmma-pinta.svg" alt="" width={24} height={24} className="h-6 w-6" />
              </Link>
              <p className="t-cartao min-w-0 flex-1 truncate">{dados?.escola.nome}</p>
              <div ref={definirAncora} data-ancora-do-sino="" className="flex shrink-0 empty:hidden" />
              <button type="button" onClick={aoSair} disabled={saindo} className={`${SECONDARY_BUTTON_CLASSES} shrink-0`}>
                {saindo ? 'Saindo…' : 'Sair'}
              </button>
            </header>
          )}
          {lateralNaPagina ? (
            <div ref={caixaDaNavegacao} className="sticky top-0 flex h-screen w-64 shrink-0 flex-col self-start border-r-2 border-borda bg-lateral">
              <LateralAberta
                pessoa={pessoa}
                itens={itens}
                rodape={rodape}
                menuDaPessoa={menuDaPessoa}
                seletor={seletor}
                aoSair={aoSair}
                saindo={saindo}
                temConversas={temConversas}
                ancoraDasConversas={definirAncoraDasConversas}
                botaoDoTopo={
                  <button ref={botaoDeRecolher} type="button" onClick={() => recolher(true)} className={CLASSE_DO_BOTAO_DE_ICONE}>
                    <PanelLeftClose aria-hidden="true" size={20} strokeWidth={2.5} />
                    <span className="sr-only">Recolher a lateral</span>
                  </button>
                }
              />
            </div>
          ) : (
            faixa !== 'estreita' && (
              <Trilho
                itens={itens}
                soNoTrilho={soNoTrilho}
                rodape={rodape}
                menuDaPessoa={menuDaPessoa}
                botaoDeAbrir={botaoDeAbrir}
                caixa={caixaDaNavegacao}
                // No computador, abrir desfaz a escolha de recolher (em Turmas vale só até sair dela, e a escolha guardada não muda);
                // entre 768 e 1023 px, a lateral abre por cima.
                aoAbrir={() => (faixa === 'larga' ? recolher(false) : openGaveta())}
                lateralAberta={faixa === 'media' && gavetaAberta}
                aoSair={aoSair}
                saindo={saindo}
              />
            )
          )}
          {gavetaNaPagina}
          {conteudo}
          {naBarraDeBaixo && <BarraDeBaixo itens={itens} />}
        </div>
        </SignOutContext>
      </DrawerContext>
      </ConversasAnchorContext>
    </SinoAnchorContext>
  )
}
