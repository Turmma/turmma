import { ALTERNATIVAS_POR_QUESTAO, ROTULO_SEM_HABILIDADE, type GabaritoCorrigidoResponse, type GabaritoLidoResponse, type ResumoDoLote } from '@educa/shared'
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { ErrorState, LoadingState } from '../../../components/states/index'
import { Button } from '../../../components/ui/Button'
import { OptionCard } from '../../../components/ui/fields/OptionCard'
import { Dialog } from '../../../components/ui/overlays/Dialog'
import { recarregarDepoisDoLote } from './api/atividades'
import { corrigirGabarito, gabaritoDepoisQueryOptions, gabaritoQueryOptions } from './api/gabarito'
import {
  contestacoesDaEscolha,
  corrigirOGabaritoDaQuestao,
  isGabaritoJaEEste,
  letraDoGabarito,
  MAXIMO_DE_TURMAS_A_VISTA,
  nomesDasTurmasDoGabarito,
  pedeReleituraDoGabarito,
  resultadoPorTurma,
  ROTULO_CORRIGINDO,
  ROTULO_DE_CORRIGIR_O_GABARITO,
  textoDaFalhaNoGabarito,
  textoDasAceitas,
  textoDasOutrasTurmas,
  textoDasQueContinuamAbertas,
  textoDasQueSeraoAceitas,
  textoDeOndeFoiAplicada,
} from './aprovar'

const ALTERNATIVAS = Array.from({ length: ALTERNATIVAS_POR_QUESTAO }, (_, indice) => indice)

type QuestaoDoGabarito = GabaritoLidoResponse['questoes'][number]

interface PropsDaEscolhaDoGabarito {
  readonly gabarito: GabaritoLidoResponse
  readonly questao: QuestaoDoGabarito
  readonly escolha: number | undefined
  readonly aoEscolher: (alternativa: number) => void
  readonly desligada: boolean
}

/** O que a professora lê antes de confirmar (regra 50, item 8): o de agora e o novo, onde a atividade foi aplicada e o que acontece com as contestações. */
function EscolhaDoGabarito({ gabarito, questao, escolha, aoEscolher, desligada }: PropsDaEscolhaDoGabarito) {
  const grupo = useId()
  const turmas = nomesDasTurmasDoGabarito(gabarito.aplicacoes)
  const abertas = questao.abertas.length > 0
  const contagem = escolha === undefined ? undefined : contestacoesDaEscolha(questao.abertas, escolha)
  const outras = textoDasOutrasTurmas(gabarito)
  return (
    <>
      <dl className="flex min-w-0 flex-col gap-1.5 rounded-controle border-2 border-borda p-3">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
          <dt className="t-apoio text-sutil">Gabarito de agora</dt>
          <dd className="t-apoio text-tinta">{letraDoGabarito(questao.gabaritoEfetivo)}</dd>
        </div>
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
          <dt className="t-apoio text-sutil">Gabarito novo</dt>
          <dd className="t-apoio text-tinta">{escolha === undefined ? 'a escolher' : letraDoGabarito(escolha)}</dd>
        </div>
      </dl>
      <p className="break-words text-apoio">{textoDeOndeFoiAplicada(turmas)}</p>
      {turmas.length > MAXIMO_DE_TURMAS_A_VISTA && (
        <details className="min-w-0">
          <summary className="min-h-11 cursor-pointer py-2 text-caramelo-texto underline">Ver as {String(turmas.length)} turmas</summary>
          <ul aria-label="Turmas em que a atividade foi aplicada" className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-sm text-apoio">
            {turmas.map((nome) => (
              <li key={nome}>{nome}</li>
            ))}
          </ul>
        </details>
      )}
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="t-cartao mb-2 p-0 text-tinta">Qual é a resposta certa?</legend>
        <div className="grid grid-cols-2 gap-3">
          {ALTERNATIVAS.map((alternativa) => (
            <OptionCard
              key={alternativa}
              tipo="radio"
              nome={grupo}
              valor={String(alternativa)}
              rotulo={alternativa === questao.gabaritoEfetivo ? `${letraDoGabarito(alternativa)} (a de agora)` : letraDoGabarito(alternativa)}
              marcada={escolha === alternativa}
              aoMudar={() => aoEscolher(alternativa)}
              desligada={desligada || alternativa === questao.gabaritoEfetivo}
            />
          ))}
        </div>
      </fieldset>
      {/* Vazia, continua na árvore de acessibilidade (`sr-only`, e não `hidden`): a região que nasce fora dela pode perder o primeiro anúncio. */}
      <div aria-live="polite" className="flex min-w-0 flex-col gap-2 empty:sr-only">
        {abertas && contagem !== undefined && escolha !== undefined && <p className="break-words text-apoio">{textoDasQueSeraoAceitas(contagem.aceitas, escolha)}</p>}
        {contagem !== undefined && contagem.continuam > 0 && <p className="break-words text-apoio">{textoDasQueContinuamAbertas(contagem.continuam)}</p>}
      </div>
      {outras !== undefined && <p className="text-sm break-words text-sutil">{outras}</p>}
    </>
  )
}

interface PropsDoResultado {
  readonly atividadeAplicadaId: string
  readonly numeroDaQuestao: number
  readonly feita: GabaritoCorrigidoResponse
  readonly enviadaEm: number
}

/** Depois da correção: o que aconteceu em cada turma, em texto, com o estado do lote lido **depois** dela. */
function ResultadoDaCorrecao({ atividadeAplicadaId, numeroDaQuestao, feita, enviadaEm }: PropsDoResultado) {
  const depois = useQuery(gabaritoDepoisQueryOptions(atividadeAplicadaId, enviadaEm))
  const inicio = useRef<HTMLDivElement>(null)
  // O botão que confirmou saiu da tela: o foco vai para o que foi feito.
  useEffect(() => inicio.current?.focus(), [])
  return (
    <>
      <div ref={inicio} tabIndex={-1} className="flex min-w-0 flex-col gap-1">
        <p className="font-medium break-words text-tinta">
          Gabarito da questão {String(numeroDaQuestao)} corrigido para {letraDoGabarito(feita.alternativa)}.
        </p>
        {feita.contestacoesAceitas > 0 && <p className="break-words text-apoio">{textoDasAceitas(feita.contestacoesAceitas)}</p>}
      </div>
      <div aria-live="polite" className="min-w-0">
        {depois.data !== undefined ? (
          <ul aria-label="Resultado por turma" className="m-0 flex list-none flex-col gap-1.5 p-0">
            {resultadoPorTurma(feita.aplicacoes, depois.data).map((linha) => (
              <li key={linha} className="break-words text-tinta">
                {linha}
              </li>
            ))}
          </ul>
        ) : depois.isError ? (
          <ErrorState erro={depois.error} tentando={depois.isFetching} aoTentarDeNovo={() => void depois.refetch({ cancelRefetch: false })} />
        ) : (
          <LoadingState rotulo="Lendo o resultado por turma…" />
        )}
      </div>
    </>
  )
}

/** O pedido da correção: sai uma vez só, e relê o lote quando entra e quando o que está na tela pode estar velho. */
function useCorrecaoDoGabarito(atividadeAplicadaId: string, numeroDaQuestao: number, aoVoltarAEscolha: () => void) {
  const cliente = useQueryClient()
  const enviando = useRef(false)
  const correcao = useMutation({
    mutationFn: (alternativa: number) => corrigirGabarito(atividadeAplicadaId, { questao: numeroDaQuestao, alternativa }),
    // As duas releituras moram aqui, e não no `mutate`: valem também para o pedido cujo diálogo já saiu da tela.
    onSuccess: () => void recarregarDepoisDoLote(cliente),
    onError: (erro) => {
      if (!pedeReleituraDoGabarito(erro)) return
      if (isGabaritoJaEEste(erro)) aoVoltarAEscolha()
      void recarregarDepoisDoLote(cliente)
    },
    onSettled: () => (enviando.current = false),
  })

  function send(alternativa: number): void {
    if (enviando.current) return
    enviando.current = true
    correcao.mutate(alternativa)
  }

  return { correcao, send }
}

/**
 * O foco não se perde: com o pedido no ar o botão que o tinha desliga, e ele vai ao aviso do andamento (também no diálogo reaberto); na falha, à frase dela. Mora em quem desenha o `Dialog`, para rodar
 * depois de ele abrir.
 */
function useFocoDoPedido(corrigindo: boolean, falhou: boolean, reaberturas: number) {
  const andamento = useRef<HTMLParagraphElement>(null)
  const falha = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (corrigindo) andamento.current?.focus()
  }, [corrigindo, reaberturas])
  useEffect(() => {
    if (falhou) falha.current?.focus()
  }, [falhou])
  return { andamento, falha }
}

interface PropsDoFormulario {
  readonly leitura: UseQueryResult<GabaritoLidoResponse>
  readonly numeroDaQuestao: number
  readonly escolha: number | undefined
  readonly aoEscolher: (alternativa: number) => void
  readonly aoConfirmar: (alternativa: number) => void
  readonly aoCancelar: () => void
  readonly corrigindo: boolean
  readonly erro: Error | null
  readonly andamento: RefObject<HTMLParagraphElement | null>
  readonly falha: RefObject<HTMLParagraphElement | null>
}

interface PropsDaLeitura {
  readonly leitura: UseQueryResult<GabaritoLidoResponse>
  readonly questao: QuestaoDoGabarito | undefined
  readonly escolha: number | undefined
  readonly aoEscolher: (alternativa: number) => void
  readonly desligada: boolean
}

/** O gabarito lido, com os estados da leitura: carregando, erro com "Tentar de novo" e com dado, a escolha. */
function GabaritoDaEscolha({ leitura, questao, escolha, aoEscolher, desligada }: PropsDaLeitura) {
  if (questao !== undefined && leitura.data !== undefined) return <EscolhaDoGabarito gabarito={leitura.data} questao={questao} escolha={escolha} aoEscolher={aoEscolher} desligada={desligada} />
  if (leitura.isError) return <ErrorState erro={leitura.error} tentando={leitura.isFetching} aoTentarDeNovo={() => void leitura.refetch({ cancelRefetch: false })} />
  return <LoadingState rotulo="Carregando o gabarito…" />
}

/** A escolha e a confirmação, até a correção entrar: a leitura, o andamento, a falha e os dois botões. */
function FormularioDaCorrecao({ leitura, numeroDaQuestao, escolha, aoEscolher, aoConfirmar, aoCancelar, corrigindo, erro, andamento, falha }: PropsDoFormulario) {
  const questao = leitura.data?.questoes.find((candidata) => candidata.numero === numeroDaQuestao)
  // A resposta de agora não se "corrige": a releitura pode ter tornado de agora a que estava escolhida.
  const aConfirmar = escolha === questao?.gabaritoEfetivo ? undefined : escolha
  return (
    <>
      <GabaritoDaEscolha leitura={leitura} questao={questao} escolha={escolha} aoEscolher={aoEscolher} desligada={corrigindo} />
      <p ref={andamento} role="status" tabIndex={-1} className="rounded-controle bg-info-cx p-3 break-words text-info empty:hidden">
        {corrigindo ? 'Corrigindo as turmas. Espere o resultado.' : ''}
      </p>
      <p ref={falha} role="alert" tabIndex={-1} className="rounded-controle bg-erro-cx p-3 break-words text-erro empty:hidden">
        {erro === null ? '' : textoDaFalhaNoGabarito(erro)}
      </p>
      {/* As duas colunas iguais da confirmação (D59): "Cancelar" vem antes, do mesmo tamanho. */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button variante="secundario" onClick={aoCancelar} disabled={corrigindo} className="w-full min-w-0">
          Cancelar
        </Button>
        <Button variante="oficial" onClick={() => (aConfirmar === undefined ? undefined : aoConfirmar(aConfirmar))} disabled={questao === undefined || aConfirmar === undefined || corrigindo} className="w-full min-w-0">
          {corrigindo ? ROTULO_CORRIGINDO : ROTULO_DE_CORRIGIR_O_GABARITO}
        </Button>
      </div>
    </>
  )
}

interface Props {
  readonly atividadeAplicadaId: string
  readonly numeroDaQuestao: number
  readonly habilidade: ResumoDoLote['porQuestao'][number]['habilidade']
  /** A alternativa com que o diálogo abre já escolhida: a que o aluno marcou, quando se chega pelo "Aceitar" de uma contestação (11.0). Confirmar continua sendo um clique à parte. */
  readonly escolhaInicial?: number
  readonly aoFechar: () => void
  readonly focoDeReserva?: () => void
}

/**
 * **Corrigir o gabarito de uma questão** (correcao-e-atencao, 10.0; PRD, RF2, §7; Tech Spec, seção 8; D55, D56): ação oficial, que diz o que vai acontecer antes de confirmar. O diálogo mostra a questão
 * pelo número e pela habilidade (o enunciado não vem), o gabarito de agora e o novo, as turmas e o que acontece com as contestações abertas. A correção é de uma pessoa, sem IA, e o lote que sai nasce
 * pendente: nada vai ao aluno antes da nova aprovação.
 *
 * - **Durante a recorreção o diálogo não fecha**: o "Cancelar" e as escolhas desligam, o Esc não vale, e o fechamento que o navegador faz sozinho (o segundo Esc sem gesto no meio) reabre o diálogo
 *   com o pedido ainda no ar.
 * - **O pedido sai uma vez só**: o segundo clique no mesmo instante não manda outro (regra 80, item 7).
 * - **O resultado por turma** sai de uma leitura feita depois da correção, em chave própria. A resposta de um diálogo que já saiu da tela não aparece em outro: o estado é de cada diálogo.
 */
export function CorrigirGabarito({ atividadeAplicadaId, numeroDaQuestao, habilidade, escolhaInicial, aoFechar, focoDeReserva }: Props) {
  const leitura = useQuery(gabaritoQueryOptions(atividadeAplicadaId))
  const [escolha, definirEscolha] = useState<number | undefined>(escolhaInicial)
  const [reaberturas, definirReaberturas] = useState(0)
  const { correcao, send } = useCorrecaoDoGabarito(atividadeAplicadaId, numeroDaQuestao, () => definirEscolha(undefined))
  const corrigindo = correcao.isPending
  const { andamento, falha } = useFocoDoPedido(corrigindo, correcao.isError, reaberturas)
  const inicio = useRef<HTMLDivElement>(null)
  const idDaDescricao = useId()

  function escolher(alternativa: number): void {
    correcao.reset()
    definirEscolha(alternativa)
  }

  return (
    <Dialog
      key={reaberturas}
      titulo={corrigirOGabaritoDaQuestao(numeroDaQuestao)}
      papel="alertdialog"
      descritoPor={idDaDescricao}
      focoInicial={inicio}
      aoFechar={() => (corrigindo ? undefined : aoFechar())}
      aoFecharPeloNavegador={() => (corrigindo ? definirReaberturas((vezes) => vezes + 1) : aoFechar())}
      {...(focoDeReserva === undefined ? {} : { focoDeReserva })}
    >
      <div className="mt-4 flex min-w-0 flex-col gap-4">
        <div ref={inicio} id={idDaDescricao} tabIndex={-1} className="flex min-w-0 flex-col gap-1">
          <p className="text-sm break-words text-apoio">
            Questão {String(numeroDaQuestao)} · {habilidade === null ? ROTULO_SEM_HABILIDADE : `${habilidade.codigo}: ${habilidade.descricao}`}
          </p>
        </div>
        {correcao.isSuccess ? (
          <>
            <ResultadoDaCorrecao atividadeAplicadaId={atividadeAplicadaId} numeroDaQuestao={numeroDaQuestao} feita={correcao.data} enviadaEm={correcao.submittedAt} />
            <Button variante="secundario" onClick={aoFechar} className="w-full min-w-0">
              Fechar
            </Button>
          </>
        ) : (
          <FormularioDaCorrecao leitura={leitura} numeroDaQuestao={numeroDaQuestao} escolha={escolha} aoEscolher={escolher} aoConfirmar={send} aoCancelar={aoFechar} corrigindo={corrigindo} erro={correcao.error} andamento={andamento} falha={falha} />
        )}
      </div>
    </Dialog>
  )
}
