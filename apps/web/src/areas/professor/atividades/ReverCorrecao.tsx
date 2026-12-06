import type { RespostasDiscursivasResponse } from '@educa/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link } from 'wouter'
import { AVISO_DE_SALVAMENTO_INCERTO, errorMessage, isSalvamentoIncerto } from '../../../api/client'
import { EmptyState, ErrorState, LoadingState } from '../../../components/states/index'
import { Button } from '../../../components/ui/Button'
import { SECONDARY_LINK_CLASSES } from '../../../components/ui/button-variants'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'
import { SectionHeader } from '../../../components/ui/Page'
import { caminhoDaCorrecaoDaDiscursivaDoProfessor } from '../../../paths'
import { chaveDasRespostas, corrigirRespostaDiscursiva, respostasDaDiscursivaQueryOptions } from './api/discursivas'
import { recarregarDepoisDoLote } from './api/atividades'
import {
  AVISO_DA_CORRECAO_REABERTA,
  EFEITO_DE_REVER_A_CORRECAO,
  canReabrir,
  quemEstaNaResposta,
  resumoDeRever,
  ROTULO_DE_REABRIR_A_CORRECAO,
  ROTULO_DE_REVER_A_CORRECAO,
  situacaoDaRespostaAprovada,
  TEXTO_DE_REVER_A_CORRECAO,
} from './aprovar'
import { ROTULO_DE_CORRIGIR } from './corrigir'

type Resposta = RespostasDiscursivasResponse['respostas'][number]

/** A resposta que a professora pediu para rever: o que a confirmação mostra (aluno ou "Resposta 7", questão) e o que o pedido leva (a correção como está, que vira a versão seguinte). */
interface Alvo {
  readonly numero: number
  readonly resposta: Resposta
  readonly quem: string
}

interface Props {
  readonly atividadeAplicadaId: string
  /** Os números das discursivas da atividade, em ordem. */
  readonly numeros: readonly number[]
  /** A reabertura foi gravada: quem usa a peça mostra o aviso e relê o lote (o lote volta a ser o pendente, e esta seção sai da tela). */
  readonly aoReabrir: (aviso: string) => void
  /** Onde o foco vai quando o diálogo fecha e o botão que o abriu não está mais na tela. */
  readonly focoDeReserva: () => void
}

/** Os alunos da questão por nome (a ordem de nome, nunca a de nível), com a "Resposta 7" onde a leitura não traz o nome. */
function emOrdemDeNome(respostas: readonly Resposta[]): readonly Resposta[] {
  return [...respostas].sort((a, b) => (a.aluno?.nome ?? '').localeCompare(b.aluno?.nome ?? '', 'pt-BR') || a.ordem - b.ordem)
}

/**
 * **Rever correção** (discursiva-e-redacao, 14.0; RF16; `docs/interface.md` 1.10): depois de aprovado o lote, a professora escolhe a questão e a resposta, e **uma confirmação** diz o aluno (ou "Resposta 7"), a questão, que ele segue
 * lendo a versão anterior e que o lote volta a esperar a aprovação. Só depois dela sai o pedido com `reabrir`, que leva a correção **como está** (a versão seguinte nasce igual, pendente, e é corrigida na tela de correção). A tela não tem
 * campo de nível, de devolutiva nem de valor: o que a professora muda, muda lá, e nenhuma sugestão da IA aparece (D55).
 *
 * - **A lista de cada questão só é lida quando a professora a abre**: ela traz o texto da turma inteira, e a maioria nunca será reaberta. O texto não é mostrado aqui, e a leitura não fica guardada depois de sair da tela (regra 20).
 * - **Um pedido só**: o clique duplo em "Reabrir a correção" manda uma reabertura (regra 80, item 7); a que já está reaberta não tem o botão.
 * - **Cancelar devolve o foco ao botão que abriu o diálogo**, e o teclado chega a tudo (regra 50, item 11).
 */
export function ReverCorrecao({ atividadeAplicadaId, numeros, aoReabrir, focoDeReserva }: Props) {
  const cliente = useQueryClient()
  const [alvo, definirAlvo] = useState<Alvo | undefined>(undefined)
  const decidindo = useRef(false)
  const reabrir = useMutation({
    mutationFn: ({ numero, resposta }: Alvo) =>
      corrigirRespostaDiscursiva(atividadeAplicadaId, numero, resposta.ref, { niveis: resposta.correcao?.niveis ?? null, devolutiva: resposta.correcao?.devolutiva ?? null, reabrir: true }),
    onSuccess: async (_gravada, { numero }) => {
      // A lista da questão é relida (a resposta passa a "Reaberta") e o lote também: a tela do lote é a que diz o que espera a professora agora.
      void cliente.invalidateQueries({ queryKey: chaveDasRespostas(atividadeAplicadaId, numero) })
      await recarregarDepoisDoLote(cliente)
      definirAlvo(undefined)
      aoReabrir(AVISO_DA_CORRECAO_REABERTA)
    },
    onError: (erro, { numero }) => {
      // O pedido pode ter sido gravado: a tela relê o que está na lista e diz que não sabe (regra 80, item 6).
      if (isSalvamentoIncerto(erro)) void cliente.invalidateQueries({ queryKey: chaveDasRespostas(atividadeAplicadaId, numero) })
    },
    onSettled: () => {
      decidindo.current = false
    },
  })

  function pedirParaRever(novo: Alvo): void {
    reabrir.reset()
    definirAlvo(novo)
  }

  function confirmar(): void {
    if (alvo === undefined || decidindo.current) return
    decidindo.current = true
    reabrir.mutate(alvo)
  }

  const falha = reabrir.isError ? (isSalvamentoIncerto(reabrir.error) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(reabrir.error)) : undefined

  return (
    <section aria-label={ROTULO_DE_REVER_A_CORRECAO} className="flex min-w-0 flex-col gap-2">
      <SectionHeader titulo={ROTULO_DE_REVER_A_CORRECAO} apoio={TEXTO_DE_REVER_A_CORRECAO} />
      <ul className="m-0 flex min-w-0 list-none flex-col divide-y-2 divide-borda overflow-hidden rounded-cartao border-2 border-borda bg-superficie p-0">
        {numeros.map((numero) => (
          <QuestaoParaRever key={numero} atividadeAplicadaId={atividadeAplicadaId} numero={numero} aoPedir={pedirParaRever} />
        ))}
      </ul>
      {alvo !== undefined && (
        <ConfirmDialog
          titulo={ROTULO_DE_REVER_A_CORRECAO}
          familia="oficial"
          resumo={resumoDeRever(alvo.quem, alvo.numero)}
          efeito={EFEITO_DE_REVER_A_CORRECAO}
          rotuloDeConfirmar={ROTULO_DE_REABRIR_A_CORRECAO}
          rotuloConfirmando="Reabrindo…"
          aoConfirmar={confirmar}
          aoFechar={() => definirAlvo(undefined)}
          confirmando={reabrir.isPending}
          focoDeReserva={focoDeReserva}
          {...(falha === undefined ? {} : { falha })}
        />
      )}
    </section>
  )
}

/** Uma questão: o botão que abre a lista, e a lista (carregando, vazia, com erro ou com dado) só depois de aberta. */
function QuestaoParaRever({ atividadeAplicadaId, numero, aoPedir }: { atividadeAplicadaId: string; numero: number; aoPedir: (alvo: Alvo) => void }) {
  const [aberta, definirAberta] = useState(false)
  const respostas = useQuery({ ...respostasDaDiscursivaQueryOptions(atividadeAplicadaId, numero), enabled: aberta })
  const dados = respostas.data
  return (
    <li className="flex min-w-0 flex-col">
      <button
        type="button"
        aria-expanded={aberta}
        onClick={() => definirAberta((antes) => !antes)}
        className="min-h-11 w-full px-4 py-2 text-left font-medium break-words text-tinta underline-offset-2 hover:underline"
      >
        Questão {String(numero)} · {aberta ? 'Esconder as respostas' : 'Escolher a resposta'}
      </button>
      {aberta && (
        <div className="flex min-w-0 flex-col gap-2 px-4 pb-3">
          {dados !== undefined ? (
            dados.respostas.length === 0 ? (
              <EmptyState titulo="Nenhuma resposta nesta questão" descricao="Ninguém abriu a atividade, ou a questão não tem resposta para rever." />
            ) : (
              <ul className="m-0 flex min-w-0 list-none flex-col divide-y divide-borda p-0">
                {emOrdemDeNome(dados.respostas).map((resposta) => (
                  <LinhaDaResposta key={resposta.ref} atividadeAplicadaId={atividadeAplicadaId} numero={numero} resposta={resposta} aoPedir={aoPedir} />
                ))}
              </ul>
            )
          ) : respostas.isError ? (
            <ErrorState erro={respostas.error} tentando={respostas.isFetching} aoTentarDeNovo={() => void respostas.refetch({ cancelRefetch: false })} />
          ) : (
            <LoadingState rotulo="Carregando as respostas…" />
          )}
        </div>
      )}
    </li>
  )
}

function LinhaDaResposta({ atividadeAplicadaId, numero, resposta, aoPedir }: { atividadeAplicadaId: string; numero: number; resposta: Resposta; aoPedir: (alvo: Alvo) => void }) {
  const quem = quemEstaNaResposta(resposta)
  return (
    <li className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2">
      <span className="min-w-0 break-words">
        {quem} · {situacaoDaRespostaAprovada(resposta)}
      </span>
      {canReabrir(resposta) ? (
        <Button variante="secundario" aria-label={`${ROTULO_DE_REVER_A_CORRECAO} de ${quem}, questão ${String(numero)}`} onClick={() => aoPedir({ numero, resposta, quem })}>
          {ROTULO_DE_REVER_A_CORRECAO}
        </Button>
      ) : (
        <Link to={caminhoDaCorrecaoDaDiscursivaDoProfessor(atividadeAplicadaId, numero)} aria-label={`${ROTULO_DE_CORRIGIR} a questão ${String(numero)}`} className={SECONDARY_LINK_CLASSES}>
          {ROTULO_DE_CORRIGIR}
        </Link>
      )}
    </li>
  )
}
