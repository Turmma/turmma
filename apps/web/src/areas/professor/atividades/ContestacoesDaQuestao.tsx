import { ErrorCode, type ContestacaoDoProfessor } from '@educa/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'
import { ApiError, AVISO_DE_SALVAMENTO_INCERTO, errorMessage, isSalvamentoIncerto } from '../../../api/client'
import { EmptyState, ErrorState, LoadingState } from '../../../components/states/index'
import { Button } from '../../../components/ui/Button'
import { Textarea } from '../../../components/ui/fields/Textarea'
import { problemaDoTexto } from '../../../components/ui/fields/text-limits'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'
import { SectionHeader } from '../../../components/ui/Page'
import { LIMITES_DA_JUSTIFICATIVA } from '../artefatos/entregas'
import { recarregarDepoisDoLote } from './api/atividades'
import { contestacoesQueryOptions, recusarContestacao } from './api/contestacoes'
import { letraDoGabarito, LINHAS_DESENHADAS_DE_UMA_VEZ } from './aprovar'

const TITULO = 'Contestações abertas'
const APOIO = 'Aceitar é corrigir o gabarito da questão. Recusar pede uma justificativa, que o aluno lê.'
const QUANDO_APARECE = 'Quando um aluno contestar uma questão, ela aparece aqui.'
const TITULO_DA_RECUSA = 'Recusar a contestação'
// Curto para caber numa linha do botão; o título do diálogo diz o que se recusa.
const ROTULO_DE_RECUSAR = 'Recusar'
const EFEITO_DE_RECUSAR = 'O aluno lê a sua justificativa no resultado. O gabarito e o resultado não mudam. Fica registrado que você recusou, com a data e a hora.'
const AVISO_DA_JUSTIFICATIVA_DA_RECUSA = 'Escreva sobre a questão, não sobre o aluno. O aluno lê o que você escrever.'
const CONTESTACAO_RECUSADA = 'Contestação recusada. A justificativa fica no resultado do aluno.'

const isJaDecidida = (erro: unknown) => erro instanceof ApiError && erro.codigo === ErrorCode.CONTESTACAO_JA_DECIDIDA

interface PropsDaQuestao {
  readonly numero: number
  /** Só as abertas desta questão, na ordem em que a API as manda (por nome). */
  readonly abertas: readonly ContestacaoDoProfessor[]
  /** A lista inteira é longa: o navegador pula o desenho das linhas fora da vista, e todas continuam no documento. */
  readonly longa: boolean
  readonly aoAceitar: (contestacao: ContestacaoDoProfessor) => void
  readonly aoRecusar: (contestacao: ContestacaoDoProfessor) => void
}

/** As contestações abertas de uma questão: quem contestou, a alternativa que o aluno acha certa (não a que respondeu na prova: PRD, RF3), e as duas respostas, do mesmo tamanho. */
export function ContestacoesDaQuestao({ numero, abertas, longa, aoAceitar, aoRecusar }: PropsDaQuestao) {
  const titulo = useId()
  // O nome acessível começa pelo texto que se vê e diz de quem é e de qual questão: são muitos botões iguais na lista.
  const nomeDoBotao = (verbo: string, aluno: string) => `${verbo} a contestação de ${aluno}, questão ${String(numero)}`
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 id={titulo} className="text-sm font-semibold text-tinta">
        Questão {String(numero)}
      </h3>
      <ul aria-labelledby={titulo} className="m-0 flex min-w-0 list-none flex-col divide-y-2 divide-borda overflow-hidden rounded-cartao border-2 border-borda bg-superficie p-0">
        {abertas.map((contestacao) => (
          <li key={contestacao.id} className={`flex min-w-0 flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${longa ? '[contain-intrinsic-size:auto_4.5rem] [content-visibility:auto]' : ''}`}>
            <p className="min-w-0 break-words text-tinta">
              <span className="font-medium">{contestacao.aluno.nome}</span> · acha que a certa é {letraDoGabarito(contestacao.alternativa)}
            </p>
            <div className="grid shrink-0 grid-cols-2 gap-3">
              <Button variante="secundario" aria-label={nomeDoBotao('Aceitar', contestacao.aluno.nome)} onClick={() => aoAceitar(contestacao)} className="w-full min-w-0">
                Aceitar
              </Button>
              <Button variante="perigo" aria-label={nomeDoBotao('Recusar', contestacao.aluno.nome)} onClick={() => aoRecusar(contestacao)} className="w-full min-w-0">
                Recusar
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface PropsDaRecusa {
  readonly contestacao: ContestacaoDoProfessor
  readonly aoFechar: () => void
  /** A contestação saiu das abertas (recusada agora, ou já respondida): o diálogo fecha e a seção diz o que houve. */
  readonly aoResolver: (aviso: string) => void
  readonly focoDeReserva: () => void
}

/** O pedido da recusa: sai uma vez só, e relê o lote e a lista quando entra e quando o que está na tela pode estar velho. */
function useRecusa(contestacaoId: string, aoResolver: (aviso: string) => void) {
  const cliente = useQueryClient()
  const enviando = useRef(false)
  const recusa = useMutation({
    mutationFn: (justificativa: string) => recusarContestacao(contestacaoId, { justificativa }),
    // As releituras moram aqui, e não no `mutate`: valem também para o pedido cujo diálogo já saiu da tela. Elas terminam antes de o diálogo fechar, e o botão que o abriu já saiu da lista.
    onSuccess: () => recarregarDepoisDoLote(cliente),
    onError: (erro) => (isJaDecidida(erro) || isSalvamentoIncerto(erro) ? recarregarDepoisDoLote(cliente) : undefined),
    onSettled: () => (enviando.current = false),
  })

  function send(justificativa: string): void {
    if (enviando.current) return
    enviando.current = true
    recusa.mutate(justificativa, {
      onSuccess: () => aoResolver(CONTESTACAO_RECUSADA),
      onError: (erro) => (isJaDecidida(erro) ? aoResolver(errorMessage(erro)) : undefined),
    })
  }

  return { recusa, send }
}

function avisoDaRecusaQueFalhou(erro: Error | null): string | undefined {
  if (erro === null) return undefined
  return isSalvamentoIncerto(erro) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(erro)
}

/** O que o aluno vai ler, enquanto a justificativa é digitada; sem texto, nada. */
function PreviaDaRecusa({ texto }: { readonly texto: string }) {
  if (texto === '') return null
  return (
    <div data-previa-da-recusa="" className="flex min-w-0 flex-col gap-1 rounded-controle bg-info-cx p-3 text-info">
      <p className="font-medium">O aluno vai ler:</p>
      <p className="min-w-0 break-words whitespace-pre-wrap">{texto}</p>
    </div>
  )
}

/**
 * **Recusar uma contestação** (PRD, RF4; regra 50, item 8): o aluno, a questão e a alternativa no alto; a justificativa, de 8 a 500 caracteres, sobre a questão; e o que o aluno vai ler, como está sendo digitado. O estado é de
 * cada diálogo: a lista relida por baixo não o fecha nem apaga o que foi escrito.
 */
function RecusarContestacao({ contestacao, aoFechar, aoResolver, focoDeReserva }: PropsDaRecusa) {
  const [justificativa, definirJustificativa] = useState('')
  const [tentou, definirTentou] = useState(false)
  const { recusa, send } = useRecusa(contestacao.id, aoResolver)
  const problema = problemaDoTexto(justificativa, LIMITES_DA_JUSTIFICATIVA)
  const escrito = justificativa.trim()
  const falha = avisoDaRecusaQueFalhou(recusa.error)

  function confirmar(): void {
    definirTentou(true)
    if (problema === undefined) send(escrito)
  }

  return (
    <ConfirmDialog
      titulo={TITULO_DA_RECUSA}
      familia="perigo"
      resumo={[
        { rotulo: 'Aluno', valor: contestacao.aluno.nome },
        { rotulo: 'Questão', valor: String(contestacao.questao) },
        { rotulo: 'Acha que a certa é', valor: letraDoGabarito(contestacao.alternativa) },
      ]}
      efeito={EFEITO_DE_RECUSAR}
      rotuloDeConfirmar={ROTULO_DE_RECUSAR}
      rotuloConfirmando="Recusando…"
      aoConfirmar={confirmar}
      aoFechar={aoFechar}
      confirmando={recusa.isPending}
      focoDeReserva={focoDeReserva}
      {...(falha === undefined ? {} : { falha })}
    >
      <Textarea
        rotulo="Por que você está recusando?"
        dica={AVISO_DA_JUSTIFICATIVA_DA_RECUSA}
        valor={justificativa}
        aoMudar={definirJustificativa}
        obrigatorio
        desligado={recusa.isPending}
        erro={tentou ? problema : undefined}
        {...LIMITES_DA_JUSTIFICATIVA}
      />
      <PreviaDaRecusa texto={escrito} />
    </ConfirmDialog>
  )
}

/** As abertas agrupadas por questão. A API já as manda primeiro, por questão e por nome: aqui só se separa. */
function porQuestao(abertas: readonly ContestacaoDoProfessor[]): readonly (readonly [number, readonly ContestacaoDoProfessor[]])[] {
  const grupos = new Map<number, ContestacaoDoProfessor[]>()
  for (const contestacao of abertas) grupos.set(contestacao.questao, [...(grupos.get(contestacao.questao) ?? []), contestacao])
  return [...grupos]
}

interface PropsDaLista {
  readonly contestacoes: readonly ContestacaoDoProfessor[]
  readonly aoAceitar: (contestacao: ContestacaoDoProfessor) => void
  readonly aoRecusar: (contestacao: ContestacaoDoProfessor) => void
}

/** As abertas, questão a questão. O vazio diz o que aparece ali, e não afirma "nenhuma" quando as que houve já foram respondidas. */
function AbertasDaAtividade({ contestacoes, aoAceitar, aoRecusar }: PropsDaLista) {
  const abertas = contestacoes.filter((contestacao) => contestacao.estado === 'aberta')
  if (abertas.length === 0) return <EmptyState titulo={contestacoes.length === 0 ? 'Nenhuma contestação nesta atividade.' : 'Nenhuma contestação aberta nesta atividade.'} descricao={QUANDO_APARECE} />
  return (
    <>
      {porQuestao(abertas).map(([numero, daQuestao]) => (
        <ContestacoesDaQuestao key={numero} numero={numero} abertas={daQuestao} longa={abertas.length > LINHAS_DESENHADAS_DE_UMA_VEZ} aoAceitar={aoAceitar} aoRecusar={aoRecusar} />
      ))}
    </>
  )
}

interface Props {
  readonly atividadeAplicadaId: string
  /** Aceitar abre o diálogo de corrigir o gabarito, que é da tela. */
  readonly aoAceitar: (contestacao: ContestacaoDoProfessor) => void
}

/**
 * **As contestações abertas da atividade**, na aba Resumo de "Revisar a correção" (correcao-e-atencao, 11.0; PRD, RF4; Tech Spec, seção 8; D55, D88): por questão, quem contestou e a alternativa que o aluno acha certa, em ordem de nome,
 * com "Aceitar" (corrige o gabarito) e "Recusar" (com justificativa). A aceita e a recusada saem da lista. Sem IA, e nada aqui compara aluno nem soma contestação por aluno (regra 70, item 7).
 */
export function Contestacoes({ atividadeAplicadaId, aoAceitar }: Props) {
  const leitura = useQuery(contestacoesQueryOptions(atividadeAplicadaId))
  // A contestação do diálogo é a que a professora escolheu: a lista relida por baixo não a troca nem o fecha.
  const [recusando, definirRecusando] = useState<ContestacaoDoProfessor | undefined>(undefined)
  const [aviso, definirAviso] = useState('')
  const secao = useRef<HTMLElement>(null)
  const idDoTitulo = useId()

  function openRecusa(contestacao: ContestacaoDoProfessor): void {
    definirAviso('')
    definirRecusando(contestacao)
  }

  function resolver(texto: string): void {
    definirAviso(texto)
    definirRecusando(undefined)
  }

  return (
    <section ref={secao} tabIndex={-1} aria-labelledby={idDoTitulo} className="flex min-w-0 flex-col gap-3 rounded-cartao outline-offset-4">
      <SectionHeader id={idDoTitulo} titulo={TITULO} apoio={APOIO} />
      {/* Vazia, continua na árvore de acessibilidade (`sr-only`, e não `hidden`): a região que nasce fora dela pode perder o primeiro anúncio. */}
      <p role="status" className="rounded-controle bg-info-cx p-3 break-words text-info empty:sr-only">
        {aviso}
      </p>
      {leitura.data !== undefined ? (
        <AbertasDaAtividade contestacoes={leitura.data.contestacoes} aoAceitar={aoAceitar} aoRecusar={openRecusa} />
      ) : leitura.isError ? (
        <ErrorState erro={leitura.error} tentando={leitura.isFetching} aoTentarDeNovo={() => void leitura.refetch({ cancelRefetch: false })} />
      ) : (
        <LoadingState rotulo="Carregando as contestações…" />
      )}
      {recusando !== undefined && <RecusarContestacao key={recusando.id} contestacao={recusando} aoFechar={() => definirRecusando(undefined)} aoResolver={resolver} focoDeReserva={() => secao.current?.focus()} />}
    </section>
  )
}
