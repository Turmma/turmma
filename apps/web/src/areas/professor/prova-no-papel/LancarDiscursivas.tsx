import { ErrorCode, type CorrecaoDaDiscursivaNoPapel, type DiscursivasDoAlunoNoPapelResponse, type LancarDiscursivaRequest } from '@educa/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import { ApiError, AVISO_DE_SALVAMENTO_INCERTO, errorMessage, isSalvamentoIncerto } from '../../../api/client'
import { EmptyState, ErrorState, LoadingState } from '../../../components/states/index'
import { Button } from '../../../components/ui/Button'
import { FIELD_BOX } from '../../../components/ui/fields/field-styles'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'
import { Page } from '../../../components/ui/Page'
import { StickyFooter } from '../../../components/ui/StickyFooter'
import { usePageTitle } from '../../../document-title'
import { caminhoDaCorrecaoDoProfessor } from '../../../paths'
import { correcaoDoLoteQueryOptions, recarregarDepoisDoLote } from '../atividades/api/atividades'
import { resumoDeRever, ROTULO_DE_REABRIR_A_CORRECAO, ROTULO_DE_REVER_A_CORRECAO } from '../atividades/aprovar'
import { limitarADevolutiva, ROTULO_DE_VOLTAR_A_CORRECAO, textoDoContadorDaDevolutiva } from '../atividades/corrigir'
import { Enunciado, Rubrica } from '../atividades/PecasDaCorrecao'
import { useVidaDaTela } from '../atividades/vida-da-tela'
import { discursivasDoAlunoQueryOptions, folhasQueryOptions, lancarDiscursiva } from './api'
import {
  alunosDoLancamento,
  chaveDoRascunho,
  DESCRICAO_DO_LANCAMENTO_INDISPONIVEL,
  DESCRICAO_DO_LOTE_VAZIO,
  EFEITO_DE_REVER_NO_PAPEL,
  estadoDoAluno,
  isAprovada,
  porqueDoSalvar,
  posicaoDoAluno,
  primeiroQueFalta,
  quantosFaltam,
  rascunhoDoLancamento,
  ROTULO_DA_EM_BRANCO,
  ROTULO_DE_DEIXAR_PARA_DEPOIS,
  ROTULO_DO_ALUNO_ANTERIOR,
  rotuloDoSalvar,
  situacaoDaDiscursiva,
  textoDaFalhaDoLancamento,
  TITULO_DO_LANCAMENTO,
  TITULO_DO_LANCAMENTO_INDISPONIVEL,
  TITULO_DO_LOTE_VAZIO,
  type AlunoDoLancamento,
  type DiscursivaDoPapel,
  type EstadoDoAluno,
  type RascunhoDoLancamento,
} from './lancar-discursivas'

type Rascunhos = Readonly<Record<string, RascunhoDoLancamento>>
const NENHUM_RASCUNHO: Rascunhos = {}

/**
 * **Lançar as discursivas da prova no papel** (assistente-e-papel-na-discursiva; RF5; `docs/interface.md` 1.10): a professora lê a folha e, aluno por aluno, marca um nível por critério (ou "Em branco"), escreve a devolutiva e vai ao próximo.
 * **A IA não participa** (D55; regra 70, item 2a): não há texto do aluno na tela, e nenhum campo vem preenchido pelo sistema.
 *
 * - **Quem aparece** é o aluno do lote (a folha lida ou a presença marcada), em ordem de nome, e a tela abre no primeiro que ainda falta.
 * - **O salvar** manda só o que mudou, uma discursiva por vez, e para na que falhar: o erro fica nela, o que foi marcado continua, e o que já foi gravado não volta a ser mandado.
 * - **A aprovada só muda por "Rever correção"**, com a confirmação antes do pedido (regra 50, item 8).
 * - **Cada aluno é uma leitura com a chave dele**: a resposta atrasada de um não preenche a tela do outro, e a troca de escola ou de pessoa esvazia os rascunhos.
 * - **A 1366 × 768 a página não rola**: as discursivas rolam por dentro, e a barra com o botão fica à vista; a 360 px a página rola na vertical.
 */
export default function LancarDiscursivas({ atividadeAplicadaId }: { atividadeAplicadaId: string }) {
  usePageTitle(TITULO_DO_LANCAMENTO)
  const folhas = useQuery(folhasQueryOptions(atividadeAplicadaId))
  const voltar = (
    <Link to={caminhoDaCorrecaoDoProfessor(atividadeAplicadaId)} className="inline-flex min-h-11 items-center gap-2 text-caramelo-texto underline">
      <ArrowLeft aria-hidden="true" size={18} />
      {ROTULO_DE_VOLTAR_A_CORRECAO}
    </Link>
  )

  if (folhas.data === undefined) {
    const naoEncontrada = folhas.error instanceof ApiError && folhas.error.codigo === ErrorCode.NAO_ENCONTRADO
    return (
      <Page titulo={TITULO_DO_LANCAMENTO} largura="leitura" acoes={voltar}>
        {folhas.isPending ? (
          <LoadingState rotulo="Carregando os alunos…" />
        ) : naoEncontrada ? (
          <EmptyState titulo={TITULO_DO_LANCAMENTO_INDISPONIVEL} descricao={DESCRICAO_DO_LANCAMENTO_INDISPONIVEL} />
        ) : (
          <ErrorState erro={folhas.error} tentando={folhas.isFetching} aoTentarDeNovo={() => void folhas.refetch({ cancelRefetch: false })} />
        )}
      </Page>
    )
  }
  return <TelaDoLancamento atividadeAplicadaId={atividadeAplicadaId} alunos={alunosDoLancamento(folhas.data.alunos)} voltar={voltar} />
}

/** O aluno aberto: o primeiro que falta, escolhido uma vez, e depois só a professora o muda. A releitura da lista (as contagens novas) não troca o aluno. */
function useAlunoAberto(alunos: readonly AlunoDoLancamento[]) {
  const [alunoId, definirAlunoId] = useState<string | undefined>(undefined)
  const titulo = useRef<HTMLHeadingElement>(null)
  const anterior = useRef<string | undefined>(undefined)
  const aberto = alunos.find(({ aluno }) => aluno.alunoId === alunoId)
  if (alunos.length > 0 && aberto === undefined) definirAlunoId(primeiroQueFalta(alunos))
  // O foco acompanha o aluno: mudou quem está aberto, vai ao nome dele. Na primeira abertura, ninguém o pediu.
  useEffect(() => {
    if (anterior.current !== undefined && alunoId !== undefined && anterior.current !== alunoId) titulo.current?.focus()
    if (alunoId !== undefined) anterior.current = alunoId
  }, [alunoId])
  const reiniciar = useCallback(() => definirAlunoId(undefined), [])
  return { aberto, titulo, definirAlunoId, reiniciar }
}

function TelaDoLancamento({ atividadeAplicadaId, alunos, voltar }: { readonly atividadeAplicadaId: string; readonly alunos: readonly AlunoDoLancamento[]; readonly voltar: ReactNode }) {
  const [rascunhos, definirRascunhos] = useState<Rascunhos>(NENHUM_RASCUNHO)
  const { aberto, titulo, definirAlunoId, reiniciar } = useAlunoAberto(alunos)
  const esvaziar = useCallback(() => {
    definirRascunhos(NENHUM_RASCUNHO)
    reiniciar()
  }, [reiniciar])
  const vida = useVidaDaTela(esvaziar)
  const [, navegar] = useLocation()
  const salvar = useSalvarLancamento(atividadeAplicadaId, vida, (chave) => definirRascunhos(({ [chave]: _salvo, ...resto }) => resto))
  const salvandoAgora = useRef(false)

  if (aberto === undefined) {
    return (
      <Page titulo={TITULO_DO_LANCAMENTO} largura="leitura" acoes={voltar}>
        {alunos.length === 0 && <EmptyState titulo={TITULO_DO_LOTE_VAZIO} descricao={DESCRICAO_DO_LOTE_VAZIO} />}
      </Page>
    )
  }
  const { aluno, nomeNaTela } = aberto
  const posicao = alunos.indexOf(aberto)
  const ultimo = posicao === alunos.length - 1

  const openAluno = (alunoId: string | undefined): void => {
    if (alunoId === undefined) navegar(caminhoDaCorrecaoDoProfessor(atividadeAplicadaId))
    else definirAlunoId(alunoId)
  }
  const irParaOProximo = (): void => openAluno(alunos[posicao + 1]?.aluno.alunoId)

  async function saveEIr(estado: EstadoDoAluno): Promise<void> {
    // Com critério por marcar o botão está desligado; a trava é do segundo clique antes de a tela redesenhar.
    if (salvandoAgora.current) return
    if (estado.aSalvar.length === 0) return irParaOProximo()
    salvandoAgora.current = true
    const sessao = vida.geracao.current
    try {
      const falha = await salvar.mutateAsync({ alunoId: aluno.alunoId, itens: estado.aSalvar, sessao })
      // A professora saiu da tela, ou a escola mudou, enquanto o pedido estava no ar: a tela de agora não é a dele.
      if (falha === null && vida.ativa.current && vida.geracao.current === sessao) irParaOProximo()
    } finally {
      salvandoAgora.current = false
    }
  }

  return (
    <Page titulo={TITULO_DO_LANCAMENTO} largura="grade" acoes={voltar}>
      <div data-tela-de-trabalho="" className="flex min-w-0 flex-col gap-3 lg:h-[calc(100dvh-13rem)] lg:min-h-0">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 ref={titulo} tabIndex={-1} className="t-secao min-w-0 rounded-controle break-words text-tinta">
            {nomeNaTela}
          </h2>
          <p className="text-sm text-sutil">{posicaoDoAluno(posicao + 1, alunos.length)}</p>
        </div>
        <DiscursivasDoAluno
          key={aluno.alunoId}
          atividadeAplicadaId={atividadeAplicadaId}
          alunoId={aluno.alunoId}
          nomeNaTela={nomeNaTela}
          rascunhos={rascunhos}
          definirRascunhos={definirRascunhos}
          falha={salvar.variables?.alunoId === aluno.alunoId ? (salvar.data ?? null) : null}
          salvando={salvar.isPending}
          aoReabrir={salvar.reset}
          focoDeReserva={() => titulo.current?.focus()}
          barra={(estado) => (
            <BarraDoLancamento
              estado={estado}
              faltam={quantosFaltam(alunos)}
              salvando={salvar.isPending}
              primeiro={posicao === 0}
              ultimo={ultimo}
              aoVoltar={() => openAluno(alunos[posicao - 1]?.aluno.alunoId)}
              aoPular={irParaOProximo}
              aoSalvar={(pronto) => void saveEIr(pronto)}
            />
          )}
        />
      </div>
    </Page>
  )
}

interface FalhaDoSalvar {
  readonly numero: number
  readonly erro: unknown
}

interface PedidoDoAluno {
  readonly alunoId: string
  readonly itens: EstadoDoAluno['aSalvar']
  /** A geração da sessão na hora do clique: trocada a escola ou a pessoa, nada mais é mandado. */
  readonly sessao: number
}

/** A leitura do aluno com a correção que o servidor devolveu na discursiva `numero`. */
function comOLancamento(lida: DiscursivasDoAlunoNoPapelResponse, numero: number, correcao: CorrecaoDaDiscursivaNoPapel): DiscursivasDoAlunoNoPapelResponse {
  return { ...lida, discursivas: lida.discursivas.map((discursiva) => (discursiva.numero === numero ? { ...discursiva, correcao } : discursiva)) }
}

/** O salvar do aluno: um `PUT` por discursiva, na ordem, parando na primeira que falhar. Devolve a falha, ou `null`. O que gravou entra na leitura e sai do rascunho na hora. */
function useSalvarLancamento(atividadeAplicadaId: string, vida: ReturnType<typeof useVidaDaTela>, clearRascunho: (chave: string) => void) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: async ({ alunoId, itens, sessao }: PedidoDoAluno): Promise<FalhaDoSalvar | null> => {
      const chave = discursivasDoAlunoQueryOptions(atividadeAplicadaId, alunoId).queryKey
      for (const { numero, pedido } of itens) {
        if (vida.geracao.current !== sessao) return null
        try {
          const salva = await lancarDiscursiva(atividadeAplicadaId, alunoId, numero, pedido)
          cliente.setQueryData(chave, (lida) => (lida === undefined ? lida : comOLancamento(lida, numero, salva)))
          clearRascunho(chaveDoRascunho(alunoId, numero))
        } catch (erro) {
          // A aprovação veio no meio: a leitura é refeita, e a discursiva aparece aprovada, com o "Rever correção".
          if (erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO) void cliente.invalidateQueries({ queryKey: chave })
          return { numero, erro }
        }
      }
      return null
    },
    // Gravou ou não: as contagens da lista e a correção que o Aprovar mostra são da API.
    onSettled: () => {
      void cliente.invalidateQueries({ queryKey: folhasQueryOptions(atividadeAplicadaId).queryKey })
      void cliente.invalidateQueries({ queryKey: correcaoDoLoteQueryOptions(atividadeAplicadaId).queryKey })
    },
  })
}

interface PropsDoAluno {
  readonly atividadeAplicadaId: string
  readonly alunoId: string
  readonly nomeNaTela: string
  readonly rascunhos: Rascunhos
  readonly definirRascunhos: (mudar: (atuais: Rascunhos) => Rascunhos) => void
  readonly falha: FalhaDoSalvar | null
  readonly salvando: boolean
  /** A reabertura gravada tira o erro do salvar de antes: o "Reabra para corrigir" já foi atendido. */
  readonly aoReabrir: () => void
  readonly focoDeReserva: () => void
  readonly barra: (estado: EstadoDoAluno | undefined) => ReactNode
}

/** As discursivas do aluno aberto, com os quatro estados da leitura, e a barra presa embaixo, que existe em todos: a falha de um aluno não prende a professora nele. */
function DiscursivasDoAluno({ atividadeAplicadaId, alunoId, nomeNaTela, rascunhos, definirRascunhos, falha, salvando, aoReabrir, focoDeReserva, barra }: PropsDoAluno) {
  const leitura = useQuery(discursivasDoAlunoQueryOptions(atividadeAplicadaId, alunoId))
  const discursivas = leitura.data?.discursivas
  const rascunhoDe = (discursiva: DiscursivaDoPapel): RascunhoDoLancamento => rascunhos[chaveDoRascunho(alunoId, discursiva.numero)] ?? rascunhoDoLancamento(discursiva)

  function update(discursiva: DiscursivaDoPapel, mudanca: Partial<RascunhoDoLancamento>): void {
    const chave = chaveDoRascunho(alunoId, discursiva.numero)
    definirRascunhos((atuais) => ({ ...atuais, [chave]: { ...(atuais[chave] ?? rascunhoDoLancamento(discursiva)), ...mudanca } }))
  }

  return (
    <>
      <div role="group" aria-label="Discursivas do aluno" tabIndex={0} className="flex min-w-0 flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
        {discursivas === undefined ? (
          leitura.isError ? (
            <ErrorState erro={leitura.error} tentando={leitura.isFetching} aoTentarDeNovo={() => void leitura.refetch({ cancelRefetch: false })} />
          ) : (
            <LoadingState rotulo="Carregando as discursivas…" />
          )
        ) : (
          discursivas.map((discursiva) => (
            <Discursiva
              key={discursiva.numero}
              atividadeAplicadaId={atividadeAplicadaId}
              alunoId={alunoId}
              nomeNaTela={nomeNaTela}
              discursiva={discursiva}
              rascunho={isAprovada(discursiva) ? rascunhoDoLancamento(discursiva) : rascunhoDe(discursiva)}
              desligada={salvando}
              erro={falha?.numero === discursiva.numero ? falha.erro : undefined}
              aoMudar={(mudanca) => update(discursiva, mudanca)}
              aoReabrir={aoReabrir}
              focoDeReserva={focoDeReserva}
            />
          ))
        )}
      </div>
      {barra(discursivas === undefined ? undefined : estadoDoAluno(discursivas, rascunhoDe))}
    </>
  )
}

interface PropsDaBarra {
  /** Ausente enquanto a leitura do aluno não chega: nada a salvar ainda. */
  readonly estado: EstadoDoAluno | undefined
  readonly faltam: number
  readonly salvando: boolean
  readonly primeiro: boolean
  readonly ultimo: boolean
  readonly aoVoltar: () => void
  readonly aoPular: () => void
  readonly aoSalvar: (estado: EstadoDoAluno) => void
}

function BarraDoLancamento({ estado, faltam, salvando, primeiro, ultimo, aoVoltar, aoPular, aoSalvar }: PropsDaBarra) {
  const idDoPorque = useId()
  const faltaMarcar = estado?.faltaMarcar === true
  return (
    <StickyFooter rotulo="Lançamento do aluno" informacao={<span id={idDoPorque}>{porqueDoSalvar(faltaMarcar, faltam, ultimo)}</span>}>
      <Button variante="secundario" disabled={salvando || primeiro} onClick={aoVoltar}>
        {ROTULO_DO_ALUNO_ANTERIOR}
      </Button>
      {!ultimo ? (
        <Button variante="secundario" disabled={salvando} onClick={aoPular}>
          {ROTULO_DE_DEIXAR_PARA_DEPOIS}
        </Button>
      ) : null}
      <Button disabled={salvando || estado === undefined || faltaMarcar} aria-describedby={idDoPorque} onClick={() => (estado === undefined ? undefined : aoSalvar(estado))}>
        {/* Sem a leitura, ou com critério sem nível, o botão desligado continua dizendo "Salvar": nada foi salvo ainda. */}
        {rotuloDoSalvar(salvando, estado === undefined || faltaMarcar || estado.aSalvar.length > 0, ultimo)}
      </Button>
    </StickyFooter>
  )
}

interface PropsDaDiscursiva {
  readonly atividadeAplicadaId: string
  readonly alunoId: string
  readonly nomeNaTela: string
  readonly discursiva: DiscursivaDoPapel
  readonly rascunho: RascunhoDoLancamento
  readonly desligada: boolean
  readonly erro: unknown
  readonly aoMudar: (mudanca: Partial<RascunhoDoLancamento>) => void
  readonly aoReabrir: () => void
  readonly focoDeReserva: () => void
}

interface PropsDoQueSeEscreve {
  readonly questao: DiscursivaDoPapel['questao']
  readonly rascunho: RascunhoDoLancamento
  /** A aprovada: só se lê. */
  readonly travada: boolean
  /** Enquanto o salvar está no ar. */
  readonly desligada: boolean
  readonly aoMudar: (mudanca: Partial<RascunhoDoLancamento>) => void
}

/** "Em branco" e a devolutiva, com o contador e o teto do formato. */
function OQueSeEscreve({ questao, rascunho, travada, desligada, aoMudar }: PropsDoQueSeEscreve) {
  const idDaDevolutiva = useId()
  const idDoContador = useId()
  return (
    <>
      <label className="flex min-h-11 min-w-0 items-center gap-2 text-tinta">
        <input type="checkbox" checked={rascunho.emBranco} disabled={desligada || travada} onChange={(evento) => aoMudar({ emBranco: evento.target.checked })} className="h-6 w-6 shrink-0 accent-noite" />
        <span className="min-w-0 break-words">{ROTULO_DA_EM_BRANCO}</span>
      </label>
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={idDaDevolutiva} className="text-base font-semibold text-tinta">
          Devolutiva para o aluno
        </label>
        <textarea
          id={idDaDevolutiva}
          value={rascunho.devolutiva}
          readOnly={travada}
          disabled={desligada}
          rows={3}
          lang="pt-BR"
          autoComplete="off"
          aria-describedby={idDoContador}
          // Sem `maxLength`, que conta unidades UTF-16: quem corta é `limitarADevolutiva`, em pontos de código, como a API conta.
          onChange={(evento) => aoMudar({ devolutiva: limitarADevolutiva(evento.target.value, questao) })}
          className={`min-h-20 w-full min-w-0 resize-y px-3.5 py-2 t-corpo read-only:bg-fundo-suave read-only:text-apoio ${FIELD_BOX}`}
        />
        <p id={idDoContador} className="text-sm text-sutil tabular-nums">
          {textoDoContadorDaDevolutiva(rascunho.devolutiva, questao)}
        </p>
      </div>
    </>
  )
}

/** Uma discursiva do aluno: a rubrica de um lado; "Em branco", a devolutiva, o aviso, o erro e o "Rever correção" do outro. */
function Discursiva({ atividadeAplicadaId, alunoId, nomeNaTela, discursiva, rascunho, desligada, erro, aoMudar, aoReabrir, focoDeReserva }: PropsDaDiscursiva) {
  const { numero, questao } = discursiva
  const aprovada = isAprovada(discursiva)
  const idDoTitulo = useId()
  const rever = useReverNoPapel(atividadeAplicadaId, alunoId, discursiva, aoReabrir)
  const titulo = questao.formato === 'redacao' ? 'Redação' : `Questão ${String(numero)}`

  return (
    <section aria-labelledby={idDoTitulo} className="flex min-w-0 shrink-0 flex-col gap-2 rounded-cartao border-2 border-borda bg-superficie p-3">
      <h3 id={idDoTitulo} className="min-w-0 text-base font-semibold text-tinta">
        {titulo}
      </h3>
      <Enunciado questao={questao} />
      <div className="grid min-w-0 gap-3 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-2">
          <Rubrica
            questao={questao}
            niveis={rascunho.emBranco ? [] : rascunho.niveis}
            desligada={desligada || aprovada || rascunho.emBranco}
            aoMarcar={(criterio, nivel) => aoMudar({ niveis: rascunho.niveis.map((atual, indice) => (indice === criterio ? nivel : atual)) })}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <OQueSeEscreve questao={questao} rascunho={rascunho} travada={aprovada} desligada={desligada} aoMudar={aoMudar} />
          <div role="status" className="min-w-0 text-sm break-words text-apoio empty:hidden">
            {situacaoDaDiscursiva(aprovada, rever.reaberta, rascunho)}
          </div>
          {erro !== undefined ? (
            <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
              {textoDaFalhaDoLancamento(erro)}
            </p>
          ) : null}
          {aprovada ? (
            <Button variante="secundario" className="self-start" aria-label={`${ROTULO_DE_REVER_A_CORRECAO} de ${nomeNaTela}, questão ${String(numero)}`} onClick={rever.pedir}>
              {ROTULO_DE_REVER_A_CORRECAO}
            </Button>
          ) : null}
        </div>
      </div>
      {rever.confirmando ? (
        <ConfirmDialog
          titulo={ROTULO_DE_REVER_A_CORRECAO}
          familia="oficial"
          resumo={resumoDeRever(nomeNaTela, numero)}
          efeito={EFEITO_DE_REVER_NO_PAPEL}
          rotuloDeConfirmar={ROTULO_DE_REABRIR_A_CORRECAO}
          rotuloConfirmando="Reabrindo…"
          aoConfirmar={rever.confirmar}
          aoFechar={rever.close}
          confirmando={rever.gravando}
          focoDeReserva={focoDeReserva}
          {...(rever.falha === undefined ? {} : { falha: rever.falha })}
        />
      ) : null}
    </section>
  )
}

/** "Rever correção" de uma discursiva do papel: a confirmação, um pedido só, e a correção volta a ser a pendente, com o que já estava gravado. */
function useReverNoPapel(atividadeAplicadaId: string, alunoId: string, { numero, correcao }: DiscursivaDoPapel, aoReabrir: () => void) {
  const cliente = useQueryClient()
  const chave = discursivasDoAlunoQueryOptions(atividadeAplicadaId, alunoId).queryKey
  // A versão da correção que se pediu para rever: a confirmação fecha junto com o botão que a abriu, quando a correção muda de versão (a reabertura grava outra).
  const [pedida, definirPedida] = useState<number | null>(null)
  const decidindo = useRef(false)
  const reabrir = useMutation({
    mutationFn: (pedido: LancarDiscursivaRequest) => lancarDiscursiva(atividadeAplicadaId, alunoId, numero, pedido),
    onSuccess: async (salva) => {
      cliente.setQueryData(chave, (lida) => (lida === undefined ? lida : comOLancamento(lida, numero, salva)))
      aoReabrir()
      // O lote aprovado deu lugar ao pendente: o Aprovar, as entregas e o sino releem.
      await recarregarDepoisDoLote(cliente)
    },
    onError: (erro) => {
      // O pedido pode ter sido gravado: a tela relê e diz que não sabe (regra 80, item 6).
      if (isSalvamentoIncerto(erro)) void cliente.invalidateQueries({ queryKey: chave })
    },
    onSettled: () => {
      decidindo.current = false
    },
  })

  return {
    // O pedido que falhou deixa a confirmação aberta, com a falha: é onde a dúvida de "gravou?" é dita.
    confirmando: pedida !== null && (reabrir.isError || pedida === correcao?.versao),
    gravando: reabrir.isPending,
    reaberta: reabrir.isSuccess,
    falha: reabrir.isError ? (isSalvamentoIncerto(reabrir.error) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(reabrir.error)) : undefined,
    pedir: () => {
      reabrir.reset()
      definirPedida(correcao?.versao ?? null)
    },
    close: () => definirPedida(null),
    confirmar: () => {
      if (correcao === undefined || decidindo.current) return
      decidindo.current = true
      reabrir.mutate({ niveis: correcao.niveis, devolutiva: correcao.devolutiva, reabrir: true })
    },
  }
}
