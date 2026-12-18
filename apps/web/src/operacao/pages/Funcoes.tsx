import { NOME_DO_MOTIVO_DA_TURMMA, NOME_DO_MOTIVO_DE_SUSPENSAO, type ChaveDeFuncao, type EscolaDoPainel, type EscolasDoPainelResponse, type FuncaoDaEscolaNaOperacao, type FuncaoDaOperacao, type SuspensaoDaTurmma } from '@educa/shared'
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode, type Ref, type RefObject } from 'react'
import { useLocation } from 'wouter'
import { EmptyState, LoadingState } from '../../components/states'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/fields/FormField'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useDialogState } from '../../components/ui/overlays/dialog-state'
import { formatDateTime, formatQuantity } from '../../format'
import { StatusAnnouncement } from '../../components/dialogs'
import {
  escolasDaBuscaQueryOptions,
  funcoesDaEscolaQueryOptions,
  funcoesDaOperacaoQueryOptions,
  FUNCOES_QUERY_KEY,
  trocarFuncaoNaLista,
  type FuncaoAlterada,
} from '../api/funcoes'
import { ErroDaOperacao } from '../components/CascaDaOperacao'
import { DialogoDaFuncao, type AlvoDoDialogoDaFuncao } from '../components/DialogoDaFuncao'
import { ScrollableList } from '../components/ScrollableList'
import { useOperacaoPageTitle } from '../document-title'
import { INICIO_DA_OPERACAO } from '../paths'
import {
  anuncioDaRetomada,
  anuncioDaSuspensao,
  DICA_DA_BUSCA_DE_ESCOLA,
  ROTULO_DA_BUSCA_DE_ESCOLA,
  ROTULO_DA_LINHA,
  ROTULO_DO_BOTAO,
  SEM_SUSPENSAO_DA_COORDENACAO,
  SEM_SUSPENSAO_EM_TODAS,
  SEM_SUSPENSAO_NA_ESCOLA,
  SO_LEITURA_DA_COORDENACAO,
  TEXTO_DA_BUSCA_SEM_ACHADOS,
  TEXTO_SEM_ESCOLA_NAS_FUNCOES,
  textoDasEscolasAchadas,
  textoDasEscolasLidas,
  textoDaRede,
  type EscopoDaFuncao,
} from '../textos-das-funcoes'

/** Quantas escolas a busca mostra de uma vez: a lista de achadas não empurra a lista de funções para fora da janela (RF23). */
export const ESCOLAS_MOSTRADAS_NA_BUSCA = 5

/** A escola escolhida: o id, o nome e o nome da rede, como a lista a trouxe. É estado da tela, e morre com ela e com a sessão. */
interface EscolaEscolhida {
  readonly id: string
  readonly nome: string
  readonly rede: string
}

type TipoDoDialogo = 'suspender' | 'retomar'
type AoAcionar = (tipo: TipoDoDialogo, alvo: AlvoDoDialogoDaFuncao) => void

/** O atributo que marca o botão de cada linha de cada função: é por ele que o foco volta a ele depois de suspender ou retomar. */
const ATRIBUTO_DA_ACAO = 'data-acao-da-funcao'

/** Tira acento e caixa: a busca por "colegio" acha "Colégio". */
function paraBuscar(texto: string): string {
  return texto.normalize('NFD').replaceAll(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

function useEscolasDaBusca() {
  return useInfiniteQuery(escolasDaBuscaQueryOptions)
}
type EscolasDaBusca = ReturnType<typeof useEscolasDaBusca>

interface PropsDaBusca {
  readonly escolas: EscolasDaBusca
  /** Com uma escola escolhida o topo encolhe (sem a dica nem o "Ler mais" solto), para os botões das funções aparecerem a 1366 × 768. */
  readonly comEscolha: boolean
  readonly campo: RefObject<HTMLInputElement | null>
  readonly aoEscolher: (escola: EscolaEscolhida) => void
}

/**
 * A caixa das achadas. A partir de 768 px fica **por cima** da lista de funções, com altura limitada e rolagem própria: as achadas não
 * empurram a lista nem fazem a página rolar (RF23). Ali ela fecha quando o foco sai do bloco da busca e no Escape, que devolve o foco ao
 * campo, e reabre quando o foco volta de fora (regra 50, item 11). Abaixo de 768 px entra no fluxo da página, que rola, e **não fecha**:
 * sair do lugar faria o que vem depois subir antes do clique, e o primeiro toque num botão de função se perderia. Por isso fechar é só
 * escondê-la (`md:hidden`), nunca tirá-la.
 */
const CAIXA_DAS_ACHADAS = 'flex min-w-0 flex-col gap-2 md:absolute md:inset-x-0 md:top-full md:z-10 md:max-h-[55vh] md:overflow-y-auto md:rounded-cartao md:border-2 md:border-borda md:bg-superficie md:p-3'

/** As escolas que a busca achou entre as lidas: até cinco, cada uma com a rede, e quantas são. Sem nenhuma, o texto diz que não achou. */
function AchadasDaBusca({ achadas, aoEscolher }: { readonly achadas: readonly EscolaDoPainel[]; readonly aoEscolher: (escola: EscolaDoPainel) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p role="status" className="text-apoio">
        {achadas.length === 0 ? TEXTO_DA_BUSCA_SEM_ACHADOS : textoDasEscolasAchadas(achadas.length, ESCOLAS_MOSTRADAS_NA_BUSCA)}
      </p>
      <ul aria-label="Escolas achadas" className="flex min-w-0 flex-col gap-2 empty:hidden">
        {achadas.slice(0, ESCOLAS_MOSTRADAS_NA_BUSCA).map((escola) => (
          <li key={escola.id} className="min-w-0">
            <Button variante="secundario" onClick={() => aoEscolher(escola)} className="w-full min-w-0 justify-start text-left">
              <span className="flex min-w-0 flex-col">
                <span className="wrap-anywhere">{escola.nome}</span>
                <span className="text-sm font-normal wrap-anywhere text-sutil normal-case">{textoDaRede(escola.rede.nome)}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Quantas escolas a busca já leu, e o "Ler mais" das 25 seguintes. */
function LeituraDasEscolas({ lidas, total, escolas }: { readonly lidas: number; readonly total: number; readonly escolas: EscolasDaBusca }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <p className="text-sm text-sutil">{textoDasEscolasLidas(lidas, total)}</p>
      {escolas.hasNextPage && (
        <Button variante="secundario" onClick={() => void escolas.fetchNextPage()} disabled={escolas.isFetchingNextPage}>
          {escolas.isFetchingNextPage ? 'Lendo…' : 'Ler mais escolas'}
        </Button>
      )}
    </div>
  )
}

/**
 * O que a busca mostra depois do campo: com um termo, a caixa das achadas (fechada, escondida a partir de 768 px), com quanto já leu; sem termo, só o "Ler
 * mais" (sem escola escolhida). O erro de uma leitura que falhou com a lista já na tela aparece nos dois casos.
 */
function ResultadoDaBusca({ termo, aberta, caixa, paginas, escolas, comEscolha, aoEscolher }: { readonly termo: string; readonly aberta: boolean; readonly caixa: Ref<HTMLDivElement>; readonly paginas: readonly EscolasDoPainelResponse[]; readonly escolas: EscolasDaBusca; readonly comEscolha: boolean; readonly aoEscolher: (escola: EscolaDoPainel) => void }) {
  const lidas: readonly EscolaDoPainel[] = paginas.flatMap((pagina) => pagina.itens)
  // O total é o da última página lida: a API o repete em cada uma, e o mais novo vale.
  const total = paginas.at(-1)?.total ?? 0
  const leitura = <LeituraDasEscolas lidas={lidas.length} total={total} escolas={escolas} />
  const erro = escolas.isError && <ErroDaOperacao erro={escolas.error} aoTentarDeNovo={() => void escolas.refetch()} tentando={escolas.isFetching} />
  if (termo === '') {
    return (
      <>
        {!comEscolha && escolas.hasNextPage && leitura}
        {erro}
      </>
    )
  }
  return (
    // Recebe foco (`tabIndex`): o clique dentro dela não tira o foco do bloco, também em navegador que não foca botão no clique.
    <div ref={caixa} tabIndex={-1} className={aberta ? CAIXA_DAS_ACHADAS : `${CAIXA_DAS_ACHADAS} md:hidden`}>
      <AchadasDaBusca achadas={lidas.filter((escola) => paraBuscar(escola.nome).includes(termo))} aoEscolher={aoEscolher} />
      {leitura}
      {erro}
    </div>
  )
}

/** Se o foco vem de fora do bloco, ou vai para fora dele: o outro lado do `focus` ou do `blur` não é daqui. */
function deFora(evento: FocusEvent<HTMLDivElement>): boolean {
  return !(evento.relatedTarget instanceof Node) || !evento.currentTarget.contains(evento.relatedTarget)
}

/** O campo e o que vem dele, com as páginas já lidas. A caixa das achadas abre ao digitar e, a partir de 768 px, fecha quando o foco sai do bloco. */
function CampoDaBusca({ paginas, escolas, comEscolha, campo, aoEscolher }: PropsDaBusca & { readonly paginas: readonly EscolasDoPainelResponse[] }) {
  const [termo, definirTermo] = useState('')
  const [aberta, definirAberta] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)

  function aoPerderOFoco(evento: FocusEvent<HTMLDivElement>): void {
    if (!deFora(evento)) return
    // O botão que se desligou sozinho ("Ler mais", "Tentar de novo") perde o foco sem ninguém ter saído: o foco fica na caixa.
    if (evento.target instanceof HTMLButtonElement && evento.target.disabled) caixa.current?.focus()
    else definirAberta(false)
  }

  function aoTeclar(evento: KeyboardEvent<HTMLDivElement>): void {
    if (evento.key !== 'Escape' || !aberta || termo === '') return
    // Sem o `preventDefault` o campo `search` apagaria o termo: o primeiro Escape só fecha.
    evento.preventDefault()
    definirAberta(false)
    campo.current?.focus()
  }

  return (
    <div
      className="relative flex min-w-0 flex-col gap-3"
      onBlur={aoPerderOFoco}
      onFocus={(evento) => {
        if (deFora(evento)) definirAberta(true)
      }}
      onKeyDown={aoTeclar}
    >
      <FormField
        ref={campo}
        rotulo={ROTULO_DA_BUSCA_DE_ESCOLA}
        {...(comEscolha ? {} : { dica: DICA_DA_BUSCA_DE_ESCOLA })}
        name="escola"
        type="search"
        inputMode="search"
        autoComplete="off"
        value={termo}
        onChange={(evento) => {
          definirTermo(evento.target.value)
          definirAberta(true)
        }}
      />
      <ResultadoDaBusca
        termo={paraBuscar(termo)}
        aberta={aberta}
        caixa={caixa}
        paginas={paginas}
        escolas={escolas}
        comEscolha={comEscolha}
        aoEscolher={(escola) => {
          aoEscolher({ id: escola.id, nome: escola.nome, rede: escola.rede.nome })
          definirTermo('')
        }}
      />
    </div>
  )
}

/**
 * A escolha da escola, pelo nome (agentes, 12.0; Tech Spec, seção 9): o campo de busca e as achadas (até cinco). A API da lista
 * devolve 25 escolas por vez e não filtra: a busca percorre as já lidas, e "Ler mais" lê as 25 seguintes. A lista tem os seus quatro
 * estados: carregando, erro com "Tentar de novo", vazia (nenhuma escola no sistema, com o caminho até Escolas; a suspensão em todas
 * vale para a que vier) e com dado.
 */
function BuscaDaEscola(props: PropsDaBusca) {
  const { escolas } = props
  const [, navegar] = useLocation()
  if (escolas.isPending) return <LoadingState rotulo="Carregando as escolas…" />
  if (escolas.data === undefined) return <ErroDaOperacao erro={escolas.error} aoTentarDeNovo={() => void escolas.refetch()} tentando={escolas.isFetching} />
  if (escolas.data.pages[0]?.total === 0) {
    return (
      <EmptyState
        titulo={TEXTO_SEM_ESCOLA_NAS_FUNCOES.titulo}
        descricao={TEXTO_SEM_ESCOLA_NAS_FUNCOES.descricao}
        acao={{ rotulo: TEXTO_SEM_ESCOLA_NAS_FUNCOES.link, aoAcionar: () => navegar(INICIO_DA_OPERACAO) }}
      />
    )
  }
  return <CampoDaBusca {...props} paginas={escolas.data.pages} />
}

/**
 * O título da lista e, com uma escola escolhida, a rede dela e o caminho de volta a "todas as escolas": o nome da escola aparece uma
 * vez só. O título recebe o foco quando a escola é escolhida, porque o botão tocado sai da tela.
 */
function TituloDaLista({ escolhida, titulo, aoVoltarParaTodas }: { readonly escolhida: EscolaEscolhida | undefined; readonly titulo: Ref<HTMLHeadingElement>; readonly aoVoltarParaTodas: () => void }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 ref={titulo} tabIndex={-1} className="t-cartao min-w-0 break-words">
          {escolhida === undefined ? 'Funções em todas as escolas' : `Funções na escola ${escolhida.nome}`}
        </h2>
        {escolhida !== undefined && <p className="text-sm break-words text-apoio">{textoDaRede(escolhida.rede)}</p>}
      </div>
      {escolhida !== undefined && (
        <Button variante="secundario" onClick={aoVoltarParaTodas}>
          Ver todas as escolas
        </Button>
      )}
    </div>
  )
}

/** O estado da suspensão da Turmma numa abrangência: o selo, quando e por quê, e quem a pôs (o apelido só a Operação lê). */
function EstadoDaTurmma({ suspensao, onde, semSuspensao }: { suspensao: SuspensaoDaTurmma | null; onde: string; semSuspensao: string }) {
  if (suspensao === null) return <StatusBadge familia="ok">{semSuspensao}</StatusBadge>
  return (
    <>
      <StatusBadge familia="pendente">{`Suspensa ${onde} desde ${formatDateTime(suspensao.suspensaEm)}`}</StatusBadge>
      <p className="text-sm break-words text-apoio">{`Motivo: ${NOME_DO_MOTIVO_DA_TURMMA[suspensao.motivo]}. Suspensa por ${suspensao.suspensaPor}.`}</p>
    </>
  )
}

/** A linha da coordenação: só leitura. Sem botão, porque a Operação não retoma a suspensão que a escola fez (RF10). */
function EstadoDaCoordenacao({ suspensao }: { suspensao: FuncaoDaEscolaNaOperacao['pelaCoordenacao'] }) {
  if (suspensao === null) return <StatusBadge familia="ok">{SEM_SUSPENSAO_DA_COORDENACAO}</StatusBadge>
  return (
    <>
      <StatusBadge familia="pendente">{`Suspensa desde ${formatDateTime(suspensao.suspensaEm)}`}</StatusBadge>
      <p className="text-sm break-words text-apoio">{suspensao.motivo === null ? 'Sem motivo registrado.' : `Motivo: ${NOME_DO_MOTIVO_DE_SUSPENSAO[suspensao.motivo]}.`}</p>
      <p className="text-sm break-words text-apoio">{SO_LEITURA_DA_COORDENACAO}</p>
    </>
  )
}

interface PropsDaLinhaDaFuncao {
  readonly linha: EscopoDaFuncao
  readonly funcao: { readonly chave: ChaveDeFuncao; readonly nome: string }
  readonly children: ReactNode
  /** O botão da linha: sem ele (a coordenação), a linha é só texto. Desligado enquanto falta a contagem de escolas que a confirmação de "em todas" diz. */
  readonly acao?: { readonly rotulo: string; readonly aoAcionar: () => void; readonly desligada: boolean }
}

/** Uma linha de uma função: o que ela é (em todas, nesta escola, pela coordenação), o estado e, onde há o que fazer, um botão. */
function LinhaDaFuncao({ linha, funcao, children, acao }: PropsDaLinhaDaFuncao) {
  return (
    <li data-linha-da-funcao={`${funcao.chave}:${linha}`} className="flex min-w-0 flex-col items-start gap-1.5">
      <p className="t-selo text-sutil">{ROTULO_DA_LINHA[linha]}</p>
      {children}
      {acao !== undefined && (
        <Button variante="secundario" {...{ [ATRIBUTO_DA_ACAO]: `${funcao.chave}:${linha}` }} onClick={acao.aoAcionar} disabled={acao.desligada} className="mt-1">
          {acao.rotulo}
          <span className="sr-only"> da função {funcao.nome}</span>
        </Button>
      )}
    </li>
  )
}

/** O cartão de uma função: o nome e as linhas dela. Em todas, uma linha; com escola escolhida, três, lado a lado a partir de 768 px. */
function CartaoDaFuncao({ chave, nome, children, tresLinhas }: { chave: ChaveDeFuncao; nome: string; children: ReactNode; tresLinhas: boolean }) {
  return (
    <li data-funcao={chave} className="min-w-0 rounded-cartao border-2 border-borda bg-superficie p-4">
      <h3 className="t-cartao min-w-0 break-words text-tinta">{nome}</h3>
      <ul className={`mt-3 grid min-w-0 gap-4 ${tresLinhas ? 'md:grid-cols-3' : ''}`}>{children}</ul>
    </li>
  )
}

interface PropsDaLinhaDaTurmma {
  readonly linha: 'em-todas' | 'na-escola'
  readonly funcao: { readonly chave: ChaveDeFuncao; readonly nome: string }
  readonly suspensao: SuspensaoDaTurmma | null
  readonly onde: string
  readonly semSuspensao: string
  /** O que o botão faz; sem ele (a contagem de escolas ainda não chegou) o botão fica desligado. */
  readonly aoAcionar: ((tipo: TipoDoDialogo) => void) | undefined
}

/** A linha da Turmma de uma abrangência, com o botão que o estado permite: suspender sem suspensão, retomar com ela. */
function LinhaDaTurmma({ linha, funcao, suspensao, onde, semSuspensao, aoAcionar }: PropsDaLinhaDaTurmma) {
  const tipo = suspensao === null ? 'suspender' : 'retomar'
  return (
    <LinhaDaFuncao linha={linha} funcao={funcao} acao={{ rotulo: ROTULO_DO_BOTAO[linha][tipo], aoAcionar: () => aoAcionar?.(tipo), desligada: aoAcionar === undefined }}>
      <EstadoDaTurmma suspensao={suspensao} onde={onde} semSuspensao={semSuspensao} />
    </LinhaDaFuncao>
  )
}

/** A região da lista: a partir de 768 px rola por dentro, com o número de funções preso no pé (RF23). */
function RegiaoDasFuncoes({ rotulo, total, ocupada, children }: { rotulo: string; total: number; ocupada: boolean; children: ReactNode }) {
  return (
    <ScrollableList rotulo={rotulo} ocupada={ocupada} pe={<p className="text-sm text-sutil">{formatQuantity(total, 'função', 'funções')}</p>}>
      <ul aria-label={rotulo} className="flex min-w-0 flex-col gap-3">
        {children}
      </ul>
    </ScrollableList>
  )
}

/** O que o botão de "em todas" faz: abre a confirmação com o número de escolas que a API deu. Sem ele (`undefined`) o botão fica desligado (regra 50, item 8). */
function acionarEmTodas(aoAcionar: AoAcionar, funcao: { chave: ChaveDeFuncao; nome: string }, escolas: number | undefined): ((tipo: TipoDoDialogo) => void) | undefined {
  return escolas === undefined ? undefined : (tipo) => aoAcionar(tipo, { funcao, abrangencia: { tipo: 'todas', escolas }, linha: 'em-todas' })
}

/** As funções em todas as escolas: o estado de cada uma, com suspender ou retomar em todas. */
function FuncoesEmTodas({ escolas, aoAcionar }: { escolas: number | undefined; aoAcionar: AoAcionar }) {
  const funcoes = useQuery(funcoesDaOperacaoQueryOptions)
  if (funcoes.isPending) return <LoadingState rotulo="Carregando as funções…" />
  if (funcoes.isError) return <ErroDaOperacao erro={funcoes.error} aoTentarDeNovo={() => void funcoes.refetch()} tentando={funcoes.isFetching} />
  const lista: readonly FuncaoDaOperacao[] = funcoes.data.funcoes
  return (
    <RegiaoDasFuncoes rotulo="Funções em todas as escolas" total={lista.length} ocupada={funcoes.isFetching}>
      {lista.map((funcao) => (
        <CartaoDaFuncao key={funcao.chave} chave={funcao.chave} nome={funcao.nome} tresLinhas={false}>
          <LinhaDaTurmma
            linha="em-todas"
            funcao={funcao}
            suspensao={funcao.emTodas}
            onde="em todas as escolas"
            semSuspensao={SEM_SUSPENSAO_EM_TODAS}
            // Sem o número de escolas a confirmação de "em todas" não diz o que vai acontecer (regra 50, item 8): o botão espera a contagem.
            aoAcionar={acionarEmTodas(aoAcionar, funcao, escolas)}
          />
        </CartaoDaFuncao>
      ))}
    </RegiaoDasFuncoes>
  )
}

/** As funções numa escola: três linhas por função (em todas, nesta escola, pela coordenação), e cada botão só no que existe. */
function FuncoesDaEscola({ escola, escolas, aoAcionar }: { escola: EscolaEscolhida; escolas: number | undefined; aoAcionar: AoAcionar }) {
  const funcoes = useQuery(funcoesDaEscolaQueryOptions(escola.id))
  if (funcoes.isPending) return <LoadingState rotulo="Carregando as funções da escola…" />
  if (funcoes.isError) return <ErroDaOperacao erro={funcoes.error} aoTentarDeNovo={() => void funcoes.refetch()} tentando={funcoes.isFetching} />
  const lista: readonly FuncaoDaEscolaNaOperacao[] = funcoes.data.funcoes
  return (
    <RegiaoDasFuncoes rotulo={`Funções na escola ${escola.nome}`} total={lista.length} ocupada={funcoes.isFetching}>
      {lista.map((funcao) => (
        <CartaoDaFuncao key={funcao.chave} chave={funcao.chave} nome={funcao.nome} tresLinhas>
          <LinhaDaTurmma
            linha="em-todas"
            funcao={funcao}
            suspensao={funcao.emTodas}
            onde="em todas as escolas"
            semSuspensao={SEM_SUSPENSAO_EM_TODAS}
            aoAcionar={acionarEmTodas(aoAcionar, funcao, escolas)}
          />
          <LinhaDaTurmma
            linha="na-escola"
            funcao={funcao}
            suspensao={funcao.naEscola}
            onde="nesta escola"
            semSuspensao={SEM_SUSPENSAO_NA_ESCOLA}
            aoAcionar={(tipo) => aoAcionar(tipo, { funcao, abrangencia: { tipo: 'escola', id: escola.id, nome: escola.nome, rede: escola.rede }, linha: 'na-escola' })}
          />
          <LinhaDaFuncao linha="coordenacao" funcao={funcao}>
            <EstadoDaCoordenacao suspensao={funcao.pelaCoordenacao} />
          </LinhaDaFuncao>
        </CartaoDaFuncao>
      ))}
    </RegiaoDasFuncoes>
  )
}

/**
 * Funções (`/operacao/funcoes`; agentes, F11, 12.0; RF8 e RF10): o estado de cada função de IA em todas as escolas e, com uma escola
 * escolhida pela busca, também nela e pela coordenação (só leitura). Suspender e retomar abrem a confirmação (`DialogoDaFuncao`), e
 * cada ação age só no que existe: retomar só o que a Turmma suspendeu. O cache da Operação é próprio e se esvazia na troca de
 * sessão: o operador seguinte não vê a escola nem o diálogo do anterior.
 *
 * Os quatro estados (regra 50, item 5), na busca e em cada lista: carregando; erro, com "Tentar de novo"; vazio (nenhuma escola
 * no sistema); e com dado. No celular, cada função é um cartão e a página rola; a partir de 768 px a lista rola por dentro (RF23).
 */
export function Funcoes() {
  useOperacaoPageTitle('Funções')
  const cliente = useQueryClient()
  const escolas = useEscolasDaBusca()
  const total = escolas.data?.pages[0]?.total
  const [escolhida, definirEscolhida] = useState<EscolaEscolhida | undefined>(undefined)
  const [anuncio, definirAnuncio] = useState('')
  const dialogo = useDialogState<TipoDoDialogo, AlvoDoDialogoDaFuncao>()
  const aberta = dialogo.aberta
  // A abertura que tem sobre o que agir: só ela desenha o diálogo, e a resposta do pedido dela fecha só ela.
  const abertura = aberta?.alvo === undefined ? undefined : { tipo: aberta.tipo, numero: aberta.numero, alvo: aberta.alvo }
  const avisos = useRef<HTMLDivElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  // Quando o botão que tinha o foco sai da tela ou troca de rótulo (suspender, retomar, escolher a escola, voltar para todas), o foco vai a um alvo estável, e não ao `body`. O pedido fica numa ref e o efeito o cumpre depois do render.
  const focarDepois = useRef<(() => void) | undefined>(undefined)
  useEffect(() => {
    focarDepois.current?.()
    focarDepois.current = undefined
  })

  function escolher(escola: EscolaEscolhida): void {
    // A mesma escola de novo não muda nada: a leitura dela segue a que está na tela, e nenhuma outra sai. Só o foco, que estava na achada que some.
    if (escola.id === escolhida?.id) {
      titulo.current?.focus()
      return
    }
    definirAnuncio('')
    definirEscolhida(escola)
    focarDepois.current = () => titulo.current?.focus()
  }

  function voltarParaTodas(): void {
    definirAnuncio('')
    definirEscolhida(undefined)
    focarDepois.current = () => campo.current?.focus()
  }

  function concluir(alterada: FuncaoAlterada, tipo: TipoDoDialogo, alvo: AlvoDoDialogoDaFuncao): void {
    // A resposta vai para a lista da abrangência em que o pedido saiu, não para a que está na tela agora.
    if (alterada.tipo === 'todas') cliente.setQueryData(funcoesDaOperacaoQueryOptions.queryKey, (atual) => trocarFuncaoNaLista(atual, alterada.funcao))
    else cliente.setQueryData(funcoesDaEscolaQueryOptions(alterada.escolaId).queryKey, (atual) => trocarFuncaoNaLista(atual, alterada.funcao))
    // O estado em todas aparece nas duas listas, e o de uma escola, só na dela: as outras deixam de valer, e a leitura as traz.
    void cliente.invalidateQueries({ queryKey: FUNCOES_QUERY_KEY })
    const { nome } = alvo.funcao
    const livre = alterada.tipo === 'escola' && alterada.funcao.emTodas === null && alterada.funcao.naEscola === null && alterada.funcao.pelaCoordenacao === null
    definirAnuncio(tipo === 'suspender' ? anuncioDaSuspensao(nome, alvo.abrangencia) : anuncioDaRetomada(nome, alvo.abrangencia, livre))
    const chaveDoBotao = `${alvo.funcao.chave}:${alvo.linha}`
    focarDepois.current = () => document.querySelector<HTMLButtonElement>(`[${ATRIBUTO_DA_ACAO}="${CSS.escape(chaveDoBotao)}"]`)?.focus()
  }

  return (
    <>
      <section aria-label="Escola" className="flex min-w-0 flex-col gap-3">
        <BuscaDaEscola escolas={escolas} comEscolha={escolhida !== undefined} campo={campo} aoEscolher={escolher} />
      </section>

      <div ref={avisos} tabIndex={-1}>
        <StatusAnnouncement texto={anuncio} />
      </div>

      <TituloDaLista escolhida={escolhida} titulo={titulo} aoVoltarParaTodas={voltarParaTodas} />
      {escolhida === undefined ? <FuncoesEmTodas escolas={total} aoAcionar={dialogo.open} /> : <FuncoesDaEscola key={escolhida.id} escola={escolhida} escolas={total} aoAcionar={dialogo.open} />}

      {abertura !== undefined && (
        <DialogoDaFuncao
          key={abertura.numero}
          acao={abertura.tipo}
          alvo={abertura.alvo}
          aoFechar={dialogo.close}
          focoDeReserva={() => avisos.current?.focus()}
          aoConcluir={(alterada) => {
            concluir(alterada, abertura.tipo, abertura.alvo)
            dialogo.closeSeAinda(abertura)
          }}
          aoNaoEncontrar={() => void cliente.invalidateQueries({ queryKey: FUNCOES_QUERY_KEY })}
        />
      )}
    </>
  )
}
