import type { ContestacaoDoAluno, MeuDiagnosticoResponse, QuestaoDaProva } from '@educa/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { contestarQuestao, meuDiagnosticoQueryOptions } from '../../../api/atividades-do-aluno'
import { Button } from '../../../components/ui/Button'
import { OptionCard } from '../../../components/ui/fields/OptionCard'
import { Sheet } from '../../../components/ui/overlays/Sheet'
import { alternativaComTexto } from '../atividade'
import {
  alternativasParaContestar,
  EFEITO_DE_CONTESTAR,
  falhaDaContestacao,
  PERGUNTA_DA_CONTESTACAO,
  ROTULO_DE_CONTESTAR,
  ROTULO_DE_ENVIAR_A_CONTESTACAO,
  ROTULO_ENVIANDO_A_CONTESTACAO,
  textoDaContestacao,
  tituloDaContestacao,
} from './contestacao'

interface PropsDaFolha {
  readonly posicao: number
  readonly daProva: QuestaoDaProva
  readonly gabarito: number
  readonly escolha: number | undefined
  readonly aoEscolher: (alternativa: number) => void
  readonly aoEnviar: (alternativa: number) => void
  readonly aoFechar: () => void
  readonly enviando: boolean
  readonly falha: string | undefined
}

/** A escolha da alternativa, na folha (de baixo a 360 px): a pergunta, as alternativas menos a do gabarito, o efeito antes de enviar e "Cancelar" ao lado de enviar. Só rádios: o aluno não escreve nada. */
function FolhaDaContestacao({ posicao, daProva, gabarito, escolha, aoEscolher, aoEnviar, aoFechar, enviando, falha }: PropsDaFolha) {
  const formulario = useId()
  const efeito = useId()
  const grupo = useId()
  const opcoes = alternativasParaContestar(daProva, gabarito)
  // O resultado relido com a folha aberta pode ter tornado gabarito a que estava marcada: ela deixa de valer.
  const aEnviar = escolha !== undefined && opcoes.includes(escolha) ? escolha : undefined

  function submit(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    if (aEnviar !== undefined) aoEnviar(aEnviar)
  }

  return (
    <Sheet
      titulo={tituloDaContestacao(posicao)}
      aoFechar={aoFechar}
      descritoPor={efeito}
      rodape={
        <>
          {/* O erro do envio fica no rodapé, fora do miolo que rola: no fim do miolo ele nascia abaixo da dobra da folha de baixo, e o aluno não via nada. */}
          <p role="alert" className="w-full rounded-controle bg-erro-cx p-3 break-words text-erro empty:hidden">
            {falha}
          </p>
          <Button variante="secundario" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button type="submit" form={formulario} disabled={aEnviar === undefined || enviando}>
            {enviando ? ROTULO_ENVIANDO_A_CONTESTACAO : ROTULO_DE_ENVIAR_A_CONTESTACAO}
          </Button>
        </>
      }
    >
      <form id={formulario} className="flex min-w-0 flex-col gap-4" onSubmit={submit}>
        <p className="min-w-0 break-words whitespace-pre-wrap text-tinta">{daProva.enunciado}</p>
        {/* O efeito vem antes das alternativas: na folha de baixo, o que fica no fim fica abaixo da dobra. */}
        <p id={efeito} className="rounded-controle bg-info-cx p-3 break-words text-info">
          {EFEITO_DE_CONTESTAR}
        </p>
        <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
          <legend className="t-cartao mb-2 p-0 text-tinta">{PERGUNTA_DA_CONTESTACAO}</legend>
          {opcoes.map((original) => (
            <OptionCard key={original} tipo="radio" nome={grupo} valor={String(original)} rotulo={alternativaComTexto(daProva, original)} marcada={aEnviar === original} aoMudar={() => aoEscolher(original)} desligada={enviando} />
          ))}
        </fieldset>
      </form>
    </Sheet>
  )
}

/** A contestação já feita, com a frase da `situacao` dela, num bloco da família `info`: é outra coisa que o texto da explicação logo acima. */
function ContestacaoFeita({ contestacao }: { contestacao: ContestacaoDoAluno }) {
  const { frase, justificativa, depois } = textoDaContestacao(contestacao)
  return (
    <div data-contestacao={contestacao.situacao} className="flex min-w-0 flex-col gap-1 rounded-controle bg-info-cx p-3 text-info">
      <p className="min-w-0 break-words">{frase}</p>
      {justificativa !== undefined && <p className="min-w-0 break-words whitespace-pre-wrap">{justificativa}</p>}
      {depois !== undefined && <p className="min-w-0 break-words">{depois}</p>}
    </div>
  )
}

/** O pedido da contestação: sai uma vez só, põe o que o servidor devolveu no resultado e o relê. */
function useContestacaoDaQuestao(atividadeAplicadaId: string, numero: number, aoResolver: () => void) {
  const cliente = useQueryClient()
  const enviando = useRef(false)
  const chave = meuDiagnosticoQueryOptions(atividadeAplicadaId).queryKey
  const releia = () => void cliente.invalidateQueries({ queryKey: chave })
  const envio = useMutation({
    mutationFn: (alternativa: number) => contestarQuestao(atividadeAplicadaId, { questao: numero, alternativa }),
    onSuccess: (contestacao) => {
      cliente.setQueryData<MeuDiagnosticoResponse>(chave, (lido) => (lido === undefined ? lido : { ...lido, questoes: lido.questoes.map((questao) => (questao.numero === numero ? { ...questao, contestacao } : questao)) }))
      releia()
      aoResolver()
    },
    onError: (erro) => {
      if (!falhaDaContestacao(erro).releia) return
      releia()
      aoResolver()
    },
    onSettled: () => (enviando.current = false),
  })

  function send(alternativa: number): void {
    if (enviando.current) return
    enviando.current = true
    envio.mutate(alternativa)
  }

  return { envio, send }
}

/** O nome acessível começa pelo texto que se vê e diz de qual questão é: são até vinte botões iguais na lista. */
function BotaoDeContestar({ posicao, aoAbrir }: { posicao: number; aoAbrir: () => void }) {
  return (
    <Button variante="secundario" aria-label={`${ROTULO_DE_CONTESTAR}: questão ${String(posicao)}`} onClick={aoAbrir}>
      {ROTULO_DE_CONTESTAR}
    </Button>
  )
}

interface Props {
  readonly atividadeAplicadaId: string
  /** O número que o aluno viu na prova, e não o original. */
  readonly posicao: number
  readonly questao: Pick<MeuDiagnosticoResponse['questoes'][number], 'numero' | 'gabarito' | 'contestacao'>
  readonly daProva: QuestaoDaProva
}

/**
 * **Contestar uma questão do resultado** (correcao-e-atencao, 12.0; PRD, RF3; LGPD, art. 20): sem contestação, o botão que abre a folha; com ela, a frase da `situacao`. Sair é um toque ("Cancelar", "Fechar" ou Esc), e
 * nada é enviado sem a alternativa marcada (D59).
 *
 * - **O resultado de enviar é anunciado** por uma região `aria-live` que está sempre na tela, e o foco vai a ela quando o botão que abriu a folha sai (regra 50, item 11).
 * - **`JA_CONTESTADA` e o salvamento em dúvida** fecham a folha, dizem a frase na questão e releem o resultado, que mostra o que ficou. O resto fica na folha, para tentar de novo.
 */
export function Contestar({ atividadeAplicadaId, posicao, questao, daProva }: Props) {
  const [aberta, definirAberta] = useState(false)
  const [escolha, definirEscolha] = useState<number | undefined>(undefined)
  const regiao = useRef<HTMLDivElement>(null)
  const irAoResultado = useRef(false)
  const { envio, send } = useContestacaoDaQuestao(atividadeAplicadaId, questao.numero, () => {
    irAoResultado.current = true
    definirAberta(false)
  })
  const falha = envio.isError ? falhaDaContestacao(envio.error).texto : undefined

  // Depois de a folha sair (ela devolve o foco a quem abriu, que vai sair junto): o foco vai ao resultado. O `status` cobre a folha fechada com o pedido ainda no ar.
  useEffect(() => {
    if (!irAoResultado.current) return
    irAoResultado.current = false
    regiao.current?.focus()
  }, [aberta, envio.status])

  function openSheet(): void {
    // Com o pedido no ar, a folha reaberta continua dizendo "Enviando…": zerar aqui o perderia de vista.
    if (!envio.isPending) {
      envio.reset()
      definirEscolha(undefined)
    }
    definirAberta(true)
  }

  function closeSheet(): void {
    // O erro que ficou na folha vai embora com ela; o do pedido que ainda está no ar aparece na questão quando chegar.
    if (!envio.isPending) envio.reset()
    definirAberta(false)
  }

  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5 self-stretch">
      <div ref={regiao} tabIndex={-1} aria-live="polite" data-resultado-da-contestacao="" className="flex min-w-0 flex-col gap-1 self-stretch rounded-controle empty:sr-only">
        {!aberta && falha !== undefined && <p className="min-w-0 break-words text-erro">{falha}</p>}
        {questao.contestacao !== undefined && <ContestacaoFeita contestacao={questao.contestacao} />}
      </div>
      {questao.contestacao === undefined && <BotaoDeContestar posicao={posicao} aoAbrir={openSheet} />}
      {aberta && <FolhaDaContestacao posicao={posicao} daProva={daProva} gabarito={questao.gabarito} escolha={escolha} aoEscolher={definirEscolha} aoEnviar={send} aoFechar={closeSheet} enviando={envio.isPending} falha={falha} />}
    </div>
  )
}
