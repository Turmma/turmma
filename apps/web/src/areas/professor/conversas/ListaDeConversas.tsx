import type { ConversasDoAssistenteResponse, ResumoDaConversa } from '@educa/shared'
import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query'
import { SquarePen } from 'lucide-react'
import { useContext, useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Link, useLocation } from 'wouter'
import { caminhoDaConversaDoProfessor, PROFESSOR_ROUTES } from '../../../paths'
import { DrawerContext } from '../../../components/drawer-context'
import { Button } from '../../../components/ui/Button'
import { SECONDARY_LINK_CLASSES } from '../../../components/ui/button-variants'
import { ErrorState, LoadingState } from '../../../components/states/index'
import { conversasDasPaginas, conversasQueryOptions } from './api/conversas'
import { agruparPorDia, type GrupoDeConversas } from './grupos'

const FORMA_DA_CONVERSA = 'flex min-h-11 min-w-0 items-center gap-2 rounded-controle border-2 px-2'
const CONVERSA_ABERTA = 'border-azul-borda bg-azul-claro text-azul-texto'
const CONVERSA_FECHADA = 'border-transparent text-tinta hover:bg-fundo-suave'

/** Uma linha da lista. O título é o da professora, numa linha só; a de ano encerrado traz o ano por escrito. */
function LinhaDaConversa({ conversa }: { readonly conversa: ResumoDaConversa }) {
  const [caminho] = useLocation()
  const { close: fechar } = useContext(DrawerContext)
  const destino = caminhoDaConversaDoProfessor(conversa.id)
  const aberta = caminho === destino
  return (
    <li data-conversa={conversa.id}>
      <Link to={destino} onClick={fechar} aria-current={aberta ? 'page' : undefined} className={`${FORMA_DA_CONVERSA} ${aberta ? CONVERSA_ABERTA : CONVERSA_FECHADA}`}>
        <span title={conversa.titulo} className="t-apoio min-w-0 flex-1 truncate">
          {conversa.titulo}
        </span>
        {conversa.somenteLeitura && <span className="t-apoio shrink-0 text-sutil">{conversa.anoLetivo.ano}</span>}
      </Link>
    </li>
  )
}

function Grupo({ grupo }: { readonly grupo: GrupoDeConversas }) {
  const idDoNome = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p id={idDoNome} className="t-selo px-2 text-sutil">
        {grupo.nome}
      </p>
      <ul aria-labelledby={idDoNome} className="flex min-w-0 flex-col gap-1">
        {grupo.conversas.map((conversa) => (
          <LinhaDaConversa key={conversa.id} conversa={conversa} />
        ))}
      </ul>
    </div>
  )
}

type LeituraDasConversas = ReturnType<typeof useInfiniteQuery<ConversasDoAssistenteResponse, Error, InfiniteData<ConversasDoAssistenteResponse>, readonly string[], string | undefined>>

/** Carregando, a falha da primeira leitura e o vazio. Com conversa na tela, nada daqui aparece. */
function EstadoDaLista({ consulta, vazia }: { readonly consulta: LeituraDasConversas; readonly vazia: boolean }) {
  if (consulta.isPending) return <LoadingState rotulo="Carregando as conversas…" />
  // A releitura que falha com a lista já na tela não a troca pela falha: o que foi lido continua ali.
  if (consulta.data === undefined)
    return <ErrorState erro={consulta.error} mensagem="Não foi possível carregar as conversas." tentando={consulta.isFetching} aoTentarDeNovo={() => void consulta.refetch({ cancelRefetch: false })} />
  if (!vazia) return null
  return <p className="t-apoio px-2 break-words text-sutil">Suas conversas com o Assistente aparecem aqui</p>
}

function rotuloDoBotao(consulta: LeituraDasConversas, buscando: boolean): string {
  if (buscando) return 'Carregando…'
  return consulta.isFetchNextPageError ? 'Tentar de novo' : 'Mostrar mais conversas'
}

/** As seguintes, **só pelo botão**, nunca ao rolar (D59). A falha mantém as que já vieram, e "Tentar de novo" toma o lugar dele. */
function MaisConversas({ consulta, buscando, aoPedir }: { readonly consulta: LeituraDasConversas; readonly buscando: boolean; readonly aoPedir: () => void }) {
  if (!consulta.hasNextPage) return null
  return (
    <div className="flex min-w-0 flex-col gap-2 pb-1">
      <p role="alert" className="t-apoio px-2 break-words text-erro empty:hidden">
        {consulta.isFetchNextPageError ? 'Não foi possível carregar mais conversas.' : ''}
      </p>
      <Button variante="secundario" onClick={aoPedir} className="shrink-0">
        {rotuloDoBotao(consulta, buscando)}
      </Button>
    </div>
  )
}

/**
 * As seguintes, mesmo com uma releitura da lista no meio. `cancelRefetch: false` faz o pedido entrar na leitura que já está no
 * ar, em vez de cancelá-la (ou de mandar outra, no segundo toque); e a releitura que chega durante o pedido o cancela. Nos dois
 * casos a resposta é só a releitura, sem página nova, e a página seguinte é pedida outra vez.
 */
async function pedirAsSeguintes(consulta: LeituraDasConversas, paginasNaTela: number) {
  for (;;) {
    const lida = await consulta.fetchNextPage({ cancelRefetch: false })
    const trouxe = (lida.data?.pages.length ?? 0) > paginasNaTela
    if (trouxe || lida.isFetchNextPageError || !lida.hasNextPage) return lida
  }
}

/**
 * O pedido das seguintes, com o foco na primeira conversa que ele trouxe (regra 50, item 11): o botão pode ter saído da tela.
 * A leitura que falha não traz nenhuma, e o foco fica onde está. `buscando` vale desde o toque, com a releitura ainda no ar.
 */
function useMostrarMais(consulta: LeituraDasConversas, lista: RefObject<HTMLDivElement | null>) {
  const paraFocar = useRef<string>(undefined)
  const [pedido, definirPedido] = useState(0)
  const [buscando, definirBuscando] = useState(false)

  useEffect(() => {
    if (paraFocar.current === undefined) return
    const link = lista.current?.querySelector<HTMLElement>(`[data-conversa="${paraFocar.current}"] a`)
    // A linha ainda não desenhada: a leitura que a traz acorda o efeito de novo.
    if (!link) return
    paraFocar.current = undefined
    link.focus()
  }, [pedido, consulta.data, lista])

  async function mostrarMais(): Promise<void> {
    const paginasNaTela = consulta.data?.pages.length ?? 0
    definirBuscando(true)
    const paginas = (await pedirAsSeguintes(consulta, paginasNaTela)).data?.pages ?? []
    definirBuscando(false)
    // Contra as páginas de antes **já relidas**: a conversa que a releitura pôs no topo não é a primeira da página nova.
    const antes = new Set(conversasDasPaginas(paginas.slice(0, paginasNaTela)).map((conversa) => conversa.id))
    paraFocar.current = conversasDasPaginas(paginas).find((conversa) => !antes.has(conversa.id))?.id
    definirPedido((vez) => vez + 1)
  }

  return { buscando, mostrarMais }
}

/**
 * A lista das conversas da professora na escola ativa (chat-e-ferramentas-professor, 6.0; RF2): "Nova conversa", que leva ao
 * Início, e as conversas nos grupos do dia (`grupos.ts`). É a mesma peça na lateral (`naLateral`: rola por dentro, abaixo dos
 * lugares) e na página `/conversas`, com a mesma leitura. Só a dona as lê: a escola e a pessoa vêm do token, e a troca de
 * sessão esvazia o cache.
 */
export function ListaDeConversas({ naLateral = false }: { readonly naLateral?: boolean }) {
  const consulta: LeituraDasConversas = useInfiniteQuery(conversasQueryOptions)
  const { close: fechar } = useContext(DrawerContext)
  const lista = useRef<HTMLDivElement>(null)
  const { buscando, mostrarMais } = useMostrarMais(consulta, lista)
  const conversas = conversasDasPaginas(consulta.data?.pages ?? [])
  const grupos = agruparPorDia(conversas, new Date())

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <Link to={PROFESSOR_ROUTES.novaConversa} onClick={fechar} className={`${SECONDARY_LINK_CLASSES} shrink-0 gap-2`}>
        <SquarePen aria-hidden="true" size={20} strokeWidth={2.5} />
        Nova conversa
      </Link>
      {/* O que rola na lateral. O `p-1.5` é o espaço do anel de foco (3 px de contorno e 2 de afastamento), que a rolagem cortaria. */}
      <div ref={lista} data-lista-de-conversas="" className={`flex min-w-0 flex-col gap-3 ${naLateral ? '-m-1.5 min-h-0 flex-1 overflow-y-auto p-1.5' : ''}`}>
        <EstadoDaLista consulta={consulta} vazia={conversas.length === 0} />
        {grupos.map((grupo) => (
          <Grupo key={grupo.nome} grupo={grupo} />
        ))}
        <MaisConversas consulta={consulta} buscando={buscando} aoPedir={() => void mostrarMais()} />
      </div>
    </div>
  )
}
