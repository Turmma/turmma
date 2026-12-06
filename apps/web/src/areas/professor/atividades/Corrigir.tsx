import type { QuestaoParaCorrigir, RespostasDiscursivasResponse } from '@educa/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'
import { Link, useLocation } from 'wouter'
import { aoTrocarDeSessao } from '../../../api/sessao'
import { Button } from '../../../components/ui/Button'
import { FIELD_BOX } from '../../../components/ui/fields/field-styles'
import { Page } from '../../../components/ui/Page'
import { StickyFooter } from '../../../components/ui/StickyFooter'
import { EmptyState, ErrorState, LoadingState } from '../../../components/states/index'
import { usePageTitle } from '../../../document-title'
import { caminhoDaCorrecaoDoProfessor } from '../../../paths'
import { chaveDasRespostas, corrigirRespostaDiscursiva, respostasDaDiscursivaQueryOptions } from './api/discursivas'
import {
  DESCRICAO_DA_INDISPONIVEL,
  DESCRICAO_DO_VAZIO,
  esperaCorrecao,
  estadoDaCorrecao,
  leituraNaoEncontrada,
  limitarADevolutiva,
  numeroDoEndereco,
  pedidoDeCorrecao,
  porqueDoBotao,
  posicaoDaPrimeiraPendente,
  posicaoNaLista,
  rascunhoDaResposta,
  ROTULO_DA_ANTERIOR,
  rotuloDoPrincipal,
  ROTULO_DE_VOLTAR_A_CORRECAO,
  TEXTO_DA_APROVADA,
  TEXTO_DA_CEGA,
  TEXTO_DA_RESPOSTA_EM_BRANCO,
  TEXTO_DE_RESPOSTA_QUE_SAIU,
  textoDaFalhaDeSalvar,
  textoDoContadorDaDevolutiva,
  TITULO_DA_INDISPONIVEL,
  TITULO_DO_VAZIO,
  tituloDaResposta,
  tituloDaTela,
  type EstadoDaCorrecao,
  type Rascunho,
  type RespostaParaCorrigir,
} from './corrigir'

type Lista = RespostasDiscursivasResponse
type Rascunhos = Readonly<Record<string, Rascunho>>
const NENHUM_RASCUNHO: Rascunhos = {}

/** O enunciado da questão (na redação, o tema, o gênero e o texto motivador), recolhido: a professora o lê uma vez e corrige trinta respostas. */
function Enunciado({ questao }: { readonly questao: QuestaoParaCorrigir }) {
  const redacao = questao.formato === 'redacao'
  return (
    <details className="min-w-0 rounded-controle border-2 border-borda bg-fundo-suave p-3">
      <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold text-tinta">{redacao ? 'Tema e texto motivador' : 'Enunciado'}</summary>
      <div className="flex min-w-0 flex-col gap-2 pt-1">
        <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-tinta">{questao.enunciado}</p>
        {questao.genero !== undefined && (
          <p className="min-w-0 text-base break-words text-apoio">
            <span className="font-semibold text-tinta">Gênero:</span> {questao.genero}
          </p>
        )}
        {questao.textoMotivador !== undefined && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
      </div>
    </details>
  )
}

interface PropsDaRubrica {
  readonly questao: QuestaoParaCorrigir
  readonly niveis: Rascunho['niveis']
  readonly desligada: boolean
  readonly aoMarcar: (criterio: number, nivel: number) => void
}

/** A rubrica como a professora a escreveu: um `fieldset` por critério, com um rádio por nível, na ordem escrita. Cada nível é um alvo de 44 px, com o nome e a descrição dele. Nada é somado. */
function Rubrica({ questao, niveis, desligada, aoMarcar }: PropsDaRubrica) {
  const base = useId()
  return (
    <>
      {questao.rubrica.criterios.map((criterio, posicao) => (
        // Dois critérios podem ter o mesmo nome: a posição, que não muda, desempata a chave.
        <fieldset key={`${String(posicao)}:${criterio.nome}`} className="flex min-w-0 flex-col gap-1.5 rounded-controle border-2 border-borda p-2" disabled={desligada}>
          <legend className="px-1 text-base font-semibold break-words text-tinta">{criterio.nome}</legend>
          {criterio.niveis.map((nivel, indice) => {
            const marcado = niveis[posicao] === indice
            return (
              <label
                key={`${String(indice)}:${nivel.nome}`}
                className={`relative flex min-h-11 min-w-0 cursor-pointer items-start gap-3 rounded-controle border-2 px-3 py-2 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-solid focus-within:outline-foco ${marcado ? 'border-azul-borda bg-azul-claro text-azul-texto' : 'border-borda bg-fundo text-tinta hover:bg-fundo-suave'}`}
              >
                <input type="radio" name={`${base}-${String(posicao)}`} value={indice} checked={marcado} onChange={() => aoMarcar(posicao, indice)} className="sr-only" />
                <span aria-hidden="true" className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${marcado ? 'border-azul bg-azul text-sobre-cor' : 'border-borda-campo bg-campo'}`}>
                  {marcado && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0 text-base break-words">
                  <span className="font-semibold">{nivel.nome}</span>: {nivel.descricao}
                </span>
              </label>
            )
          })}
        </fieldset>
      ))}
    </>
  )
}

/**
 * **Corrigir uma questão discursiva** (discursiva-e-redacao, 13.0; RF12, RF13, RF14; `docs/interface.md` 1.10): a tela de trabalho em que a professora lê uma resposta de cada vez, marca um nível por critério, escreve a devolutiva e vai à próxima.
 * **A IA não participa** (D55; regra 70, item 2a): nenhum campo vem preenchido, e o texto do aluno só é lido por quem corrige.
 *
 * - **Às cegas**: a resposta é "Resposta 7", sem nome. O nome chega quando a API o manda (`revelada`, ou a correção que não é cega), e a tela não o guarda: a leitura não fica em cache depois de a tela sair, e a troca de escola ou de pessoa esvazia os rascunhos, e a casca leva a tela embora.
 * - **Abre na primeira que espera correção**; "Salvar e ir para a próxima" grava e abre a seguinte, com o foco no começo dela. O que foi marcado e escrito numa resposta e não salvo fica com ela, enquanto a tela estiver aberta.
 * - **A resposta aberta é a da `ref`**, e não a posição na lista: reler a lista não troca a resposta aberta, nem apaga o que foi escrito. O salvar que volta depois de a professora ter saído (ou de a escola ter mudado) não faz nada na tela.
 * - **Em branco** não tem rubrica para marcar; a devolutiva é opcional. **Devolutiva vazia com os níveis marcados avisa e salva** (RF12).
 * - **A 1366 × 768 a página não rola**: o texto e a rubrica rolam por dentro, e a barra com o botão fica à vista; a 360 px a página rola na vertical.
 */
export default function Corrigir({ atividadeAplicadaId, numero: numeroDoCaminho }: { atividadeAplicadaId: string; numero: string }) {
  const numero = numeroDoEndereco(numeroDoCaminho)
  const leitura = useQuery({ ...respostasDaDiscursivaQueryOptions(atividadeAplicadaId, numero ?? 0), enabled: numero !== undefined })
  const lista = leitura.data
  usePageTitle(lista?.questao.formato === 'redacao' ? 'Corrigir a redação' : 'Corrigir a questão')
  const titulo = tituloDaTela(lista?.questao, numero)
  const voltar = (
    <Link to={caminhoDaCorrecaoDoProfessor(atividadeAplicadaId)} className="inline-flex min-h-11 items-center gap-2 text-caramelo-texto underline">
      <ArrowLeft aria-hidden="true" size={18} />
      {ROTULO_DE_VOLTAR_A_CORRECAO}
    </Link>
  )

  if (numero === undefined || leituraNaoEncontrada(leitura.error)) {
    return (
      <Page titulo={titulo} largura="leitura" acoes={voltar}>
        <EmptyState titulo={TITULO_DA_INDISPONIVEL} descricao={DESCRICAO_DA_INDISPONIVEL} />
      </Page>
    )
  }
  if (lista === undefined) {
    return (
      <Page titulo={titulo} largura="leitura" acoes={voltar}>
        {leitura.isPending ? <LoadingState rotulo="Carregando as respostas…" /> : <ErrorState erro={leitura.error} tentando={leitura.isFetching} aoTentarDeNovo={() => void leitura.refetch({ cancelRefetch: false })} />}
      </Page>
    )
  }
  return <TelaDeTrabalho atividadeAplicadaId={atividadeAplicadaId} numero={numero} lista={lista} titulo={titulo} voltar={voltar} />
}

interface PropsDoTrabalho {
  readonly atividadeAplicadaId: string
  readonly numero: number
  readonly lista: Lista
  readonly titulo: string
  readonly voltar: ReactNode
}

/** A resposta aberta, pela `ref`: abre na primeira que espera correção, uma vez, e depois só a professora a muda. A `ref` que saiu da lista (a tentativa apagada) volta à primeira pendente, e a tela diz. */
function useRespostaAberta(respostas: readonly RespostaParaCorrigir[]) {
  const [refAberta, definirRefAberta] = useState<string | undefined>(undefined)
  const [avisoDeSaida, definirAvisoDeSaida] = useState(false)
  const titulo = useRef<HTMLHeadingElement>(null)
  const anterior = useRef<string | undefined>(undefined)
  const abertaNaLista = respostas.find((resposta) => resposta.ref === refAberta)
  if (respostas.length > 0 && abertaNaLista === undefined) {
    if (refAberta !== undefined) definirAvisoDeSaida(true)
    definirRefAberta(respostas[posicaoDaPrimeiraPendente(respostas)]?.ref)
  }
  // O foco acompanha a resposta: mudou a aberta (a próxima, a anterior, ou a que saiu da lista), o foco vai ao título dela, e nunca fica no que sumiu. Na primeira abertura, ninguém o pediu.
  useEffect(() => {
    if (anterior.current !== undefined && refAberta !== undefined && anterior.current !== refAberta) titulo.current?.focus()
    if (refAberta !== undefined) anterior.current = refAberta
  }, [refAberta])
  const reiniciar = useCallback(() => {
    definirRefAberta(undefined)
    definirAvisoDeSaida(false)
  }, [])
  return { atual: abertaNaLista, avisoDeSaida, titulo, definirRefAberta, reiniciar }
}

/**
 * O que vale enquanto a tela está montada e a sessão é a mesma. `ativa` diz se a tela ainda está na página; `geracao` sobe quando a escola ou a pessoa muda (D87) e esvazia o que a tela guarda: o salvar que saiu antes não age sobre a tela de depois.
 * Quem leva a tela embora é a casca, que navega depois da troca; o cache já foi esvaziado.
 */
function useVidaDaTela(aoTrocarDaSessao: () => void) {
  const ativa = useRef(true)
  const geracao = useRef(0)
  useEffect(() => {
    ativa.current = true
    return () => {
      ativa.current = false
    }
  }, [])
  useEffect(
    () =>
      aoTrocarDeSessao(() => {
        geracao.current += 1
        aoTrocarDaSessao()
      }),
    [aoTrocarDaSessao],
  )
  return { ativa, geracao }
}

function TelaDeTrabalho({ atividadeAplicadaId, numero, lista, titulo, voltar }: PropsDoTrabalho) {
  const [rascunhos, definirRascunhos] = useState<Rascunhos>(NENHUM_RASCUNHO)
  const aberta = useRespostaAberta(lista.respostas)
  const { reiniciar } = aberta
  const esvaziar = useCallback(() => {
    definirRascunhos(NENHUM_RASCUNHO)
    reiniciar()
  }, [reiniciar])
  const vida = useVidaDaTela(esvaziar)
  const { atual } = aberta
  if (lista.respostas.length === 0 || atual === undefined) {
    return (
      <Page titulo={titulo} largura="leitura" acoes={voltar}>
        <EmptyState titulo={TITULO_DO_VAZIO} descricao={DESCRICAO_DO_VAZIO} />
      </Page>
    )
  }
  return (
    <Page titulo={titulo} largura="grade" acoes={voltar}>
      <AreaDeTrabalho atividadeAplicadaId={atividadeAplicadaId} numero={numero} lista={lista} atual={atual} aberta={aberta} rascunhos={rascunhos} definirRascunhos={definirRascunhos} vida={vida} />
    </Page>
  )
}

interface PropsDaArea {
  readonly atividadeAplicadaId: string
  readonly numero: number
  readonly lista: Lista
  readonly atual: RespostaParaCorrigir
  readonly aberta: ReturnType<typeof useRespostaAberta>
  readonly rascunhos: Rascunhos
  readonly definirRascunhos: Dispatch<SetStateAction<Rascunhos>>
  readonly vida: ReturnType<typeof useVidaDaTela>
}

interface PropsDoSalvar {
  readonly atividadeAplicadaId: string
  readonly numero: number
  readonly respostas: readonly RespostaParaCorrigir[]
  readonly atual: RespostaParaCorrigir
  readonly rascunho: Rascunho
  readonly estado: EstadoDaCorrecao
  readonly vida: ReturnType<typeof useVidaDaTela>
  readonly clearRascunho: (ref: string) => void
  readonly irParaAProxima: () => void
}

/** A lista com a correção que o servidor devolveu na resposta `ref`; as outras ficam como estão. */
function comACorrecao(respostas: readonly RespostaParaCorrigir[], ref: string, salva: Awaited<ReturnType<typeof corrigirRespostaDiscursiva>>): RespostaParaCorrigir[] {
  return respostas.map((resposta) => (resposta.ref === ref ? { ...resposta, correcao: salva.correcao, ...(salva.aluno === undefined ? {} : { aluno: salva.aluno }) } : resposta))
}

/** O salvar: um pedido de cada vez, e o que ele devolve só age na tela se ela ainda é a mesma (nem saiu da página, nem mudou de escola). */
function useSalvarCorrecao(p: PropsDoSalvar) {
  const cliente = useQueryClient()
  const salvandoAgora = useRef(false)
  const salvar = useMutation({
    mutationFn: ({ ref, pedido }: { readonly ref: string; readonly pedido: ReturnType<typeof pedidoDeCorrecao> }) => corrigirRespostaDiscursiva(p.atividadeAplicadaId, p.numero, ref, pedido),
  })

  function aplicarNaLista(alvo: RespostaParaCorrigir, salva: Awaited<ReturnType<typeof corrigirRespostaDiscursiva>>): void {
    const chave = chaveDasRespostas(p.atividadeAplicadaId, p.numero)
    // A correção entra sobre a lista que está no cache agora, e não sobre a da hora do clique: uma releitura com o salvar no ar não pode desfazer o que já foi corrigido.
    cliente.setQueryData<Lista>(chave, (lida) => (lida === undefined ? lida : { ...lida, respostas: comACorrecao(lida.respostas, alvo.ref, salva) }))
    p.clearRascunho(alvo.ref)
    // O nome só se revela quando nada mais espera correção em toda a atividade, e isso só pode acontecer na correção que zera esta lista: só então a tela relê.
    const depois = cliente.getQueryData<Lista>(chave)
    if (depois !== undefined && !depois.respostas.some(esperaCorrecao)) void cliente.invalidateQueries({ queryKey: chave })
    p.irParaAProxima()
  }

  async function saveEIr(): Promise<void> {
    if (salvandoAgora.current || p.estado.faltaMarcar || p.estado.devolutivaLonga) return
    if (!p.estado.vaiSalvar) return p.irParaAProxima()
    salvandoAgora.current = true
    const dosAlunos = p.vida.geracao.current
    try {
      const salva = await salvar.mutateAsync({ ref: p.atual.ref, pedido: pedidoDeCorrecao(p.atual, p.rascunho) })
      // A professora saiu da tela, ou a escola mudou, enquanto o pedido estava no ar: o que gravou, gravou, e a tela de agora não é a dele.
      if (!p.vida.ativa.current || p.vida.geracao.current !== dosAlunos) return
      aplicarNaLista(p.atual, salva)
    } catch {
      // A falha fica em `salvar.error`, e o que foi marcado e escrito continua no rascunho.
    } finally {
      salvandoAgora.current = false
    }
  }
  return { salvar, saveEIr }
}

/** O erro do salvar é da resposta em que ocorreu: nas outras, o alerta "pode ter sido salva" seria falso; ao voltar a ela, ele continua. */
function erroDaResposta(salvar: { readonly isError: boolean; readonly error: unknown; readonly variables?: { readonly ref: string } | undefined }, ref: string): unknown {
  return salvar.isError && salvar.variables?.ref === ref ? salvar.error : undefined
}

function AreaDeTrabalho({ atividadeAplicadaId, numero, lista, atual, aberta, rascunhos, definirRascunhos, vida }: PropsDaArea) {
  const { questao, respostas } = lista
  const [, navegar] = useLocation()
  const idDoPorque = useId()
  const posicao = respostas.indexOf(atual)
  const ultima = posicao === respostas.length - 1
  const rascunho = rascunhos[atual.ref] ?? rascunhoDaResposta(atual, questao)
  const estado = estadoDaCorrecao(atual, rascunho, questao)

  function update(mudanca: Partial<Rascunho>): void {
    definirRascunhos((atuais) => ({ ...atuais, [atual.ref]: { ...(atuais[atual.ref] ?? rascunhoDaResposta(atual, questao)), ...mudanca } }))
  }
  function marcar(criterio: number, nivel: number): void {
    update({ niveis: rascunho.niveis.map((atualDoCriterio, indice) => (indice === criterio ? nivel : atualDoCriterio)) })
  }
  function openResposta(ref: string | undefined): void {
    if (ref === undefined) navegar(caminhoDaCorrecaoDoProfessor(atividadeAplicadaId))
    else aberta.definirRefAberta(ref)
  }
  function irParaAProxima(): void {
    openResposta(respostas[posicao + 1]?.ref)
  }
  const { salvar, saveEIr } = useSalvarCorrecao({
    atividadeAplicadaId,
    numero,
    respostas,
    atual,
    rascunho,
    estado,
    vida,
    clearRascunho: (ref) => definirRascunhos(({ [ref]: _salvo, ...resto }) => resto),
    irParaAProxima,
  })

  return (
    <div data-tela-de-trabalho="" className="flex min-w-0 flex-col gap-3 lg:h-[calc(100dvh-13rem)] lg:min-h-0">
      {aberta.avisoDeSaida && (
        <p role="status" className="rounded-controle bg-info-cx p-3 break-words text-info">
          {TEXTO_DE_RESPOSTA_QUE_SAIU}
        </p>
      )}
      <div className="grid min-w-0 gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)]">
        <RespostaDoAluno atual={atual} lista={lista} titulo={aberta.titulo} />
        <FormularioDaCorrecao atual={atual} questao={questao} rascunho={rascunho} estado={estado} erro={erroDaResposta(salvar, atual.ref)} aoMarcar={marcar} aoEscrever={update} />
      </div>
      <StickyFooter rotulo="Correção da resposta" informacao={<span id={idDoPorque}>{porqueDoBotao(estado, respostas.filter(esperaCorrecao).length)}</span>}>
        <Button variante="secundario" disabled={salvar.isPending || posicao === 0} onClick={() => openResposta(respostas[posicao - 1]?.ref)}>
          {ROTULO_DA_ANTERIOR}
        </Button>
        {!ultima && (
          <Button variante="secundario" disabled={salvar.isPending} onClick={irParaAProxima}>
            Deixar para depois
          </Button>
        )}
        <Button disabled={salvar.isPending || estado.faltaMarcar || estado.devolutivaLonga} aria-describedby={idDoPorque} onClick={() => void saveEIr()}>
          {rotuloDoPrincipal(salvar.isPending, estado.vaiSalvar, ultima)}
        </Button>
      </StickyFooter>
    </div>
  )
}

/** A resposta que a professora lê: o título sem nome, a posição, o enunciado recolhido e o texto, que rola por dentro. */
function RespostaDoAluno({ atual, lista, titulo }: { readonly atual: RespostaParaCorrigir; readonly lista: Lista; readonly titulo: RefObject<HTMLHeadingElement | null> }) {
  const aluno = atual.aluno
  return (
    <section key={atual.ref} aria-label="Resposta do aluno" className="flex min-w-0 flex-col gap-2 lg:min-h-0">
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 ref={titulo} tabIndex={-1} className="t-secao min-w-0 rounded-controle break-words text-tinta">
          {tituloDaResposta(atual.ordem)}
        </h2>
        <p className="text-sm text-sutil">{posicaoNaLista(atual.ordem, lista.respostas.length)}</p>
      </div>
      {aluno !== undefined ? (
        <p className="min-w-0 text-base break-words text-apoio">
          <span className="font-semibold text-tinta">Aluno:</span> {aluno.nome}
        </p>
      ) : (
        lista.cega &&
        !lista.revelada && <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DA_CEGA}</p>
      )}
      <div role="group" aria-label="Texto da resposta" tabIndex={0} className="flex min-h-0 min-w-0 flex-col gap-3 rounded-controle border-2 border-borda bg-superficie p-3 lg:flex-1 lg:overflow-y-auto">
        <Enunciado questao={lista.questao} />
        {atual.emBranco ? (
          <p className="min-w-0 text-base break-words text-apoio">{TEXTO_DA_RESPOSTA_EM_BRANCO}</p>
        ) : (
          <p lang="pt-BR" className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-tinta">
            {atual.texto}
          </p>
        )}
      </div>
    </section>
  )
}

interface PropsDoFormulario {
  readonly atual: RespostaParaCorrigir
  readonly questao: QuestaoParaCorrigir
  readonly rascunho: Rascunho
  readonly estado: EstadoDaCorrecao
  readonly erro: unknown
  readonly aoMarcar: (criterio: number, nivel: number) => void
  readonly aoEscrever: (mudanca: Partial<Rascunho>) => void
}

/** A rubrica, a devolutiva com o contador, o aviso e a falha de salvar. A em branco não tem rubrica para marcar; a aprovada só se lê. */
function FormularioDaCorrecao({ atual, questao, rascunho, estado, erro, aoMarcar, aoEscrever }: PropsDoFormulario) {
  const idDaDevolutiva = useId()
  const idDoContador = useId()
  return (
    <form key={`${atual.ref}:correcao`} aria-label="Correção da resposta" onSubmit={(evento) => evento.preventDefault()} className="flex min-w-0 flex-col gap-2 lg:min-h-0">
      {atual.emBranco ? (
        <p className="min-w-0 rounded-controle border-2 border-borda bg-fundo-suave p-3 text-base break-words text-apoio">Resposta em branco: não há nível a marcar. Se quiser, escreva uma devolutiva.</p>
      ) : (
        <div role="group" aria-label="Rubrica" tabIndex={0} className="flex min-h-0 min-w-0 flex-col gap-2 lg:flex-1 lg:overflow-y-auto lg:pr-1">
          <Rubrica questao={questao} niveis={rascunho.niveis} desligada={estado.aprovada} aoMarcar={aoMarcar} />
        </div>
      )}
      <div className="flex min-w-0 shrink-0 flex-col gap-1">
        <label htmlFor={idDaDevolutiva} className="text-base font-semibold text-tinta">
          Devolutiva para o aluno
        </label>
        <textarea
          id={idDaDevolutiva}
          value={rascunho.devolutiva}
          readOnly={estado.aprovada}
          rows={3}
          lang="pt-BR"
          autoComplete="off"
          aria-describedby={idDoContador}
          onChange={(evento) => aoEscrever({ devolutiva: limitarADevolutiva(evento.target.value, questao) })}
          // Sem `maxLength`: ele conta unidades UTF-16 (o emoji vale duas), e o teto da API é em pontos de código. Quem corta é `limitarADevolutiva`, no `onChange`, como a API conta.
          className={`max-h-32 min-h-20 w-full min-w-0 resize-y px-3.5 py-2 t-corpo read-only:bg-fundo-suave read-only:text-apoio ${FIELD_BOX}`}
        />
        <p id={idDoContador} className="text-sm text-sutil tabular-nums">
          {textoDoContadorDaDevolutiva(rascunho.devolutiva, questao)}
        </p>
      </div>
      <div role="status" className="min-w-0 text-sm break-words text-apoio empty:hidden">
        {estado.aprovada ? TEXTO_DA_APROVADA : estado.aviso}
      </div>
      {erro !== undefined && (
        <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
          {textoDaFalhaDeSalvar(erro)}
        </p>
      )}
    </form>
  )
}
