import { ErrorCode, ROTULO_SEM_HABILIDADE, type Destaque, type DestaqueAbertoResponse, type RecorrecaoDaTela } from '@educa/shared'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearch } from 'wouter'
import { caminhoDaCorrecaoDaDiscursivaDoProfessor, caminhoDoLancamentoDasDiscursivasDoProfessor } from '../../../paths'
import { openDestaque, aprovarLote, correcaoDoLoteQueryOptions, recarregarDepoisDoLote } from './api/atividades'
import { Contestacoes } from './ContestacoesDaQuestao'
import { CorrigirGabarito } from './CorrigirGabarito'
import { ApiError, errorMessage } from '../../../api/client'
import { entregasQueryOptions, decidirEntrega } from '../artefatos/api/entregas'
import { funcaoSuspensa, timeQueryOptions } from '../assistente/api/time'
import { AvisoNaEntregaDeFuncaoSuspensa } from '../comum/avisos'
import { meusVinculosQueryOptions } from '../comum/api/vinculos'
import { Tabs } from '../../../components/ui/Tabs'
import { Alert } from '../../../components/ui/Alert'
import { StickyFooter } from '../../../components/ui/StickyFooter'
import { ProgressBar } from '../../../components/ui/ProgressBar'
import { Button } from '../../../components/ui/Button'
import { SECONDARY_LINK_CLASSES } from '../../../components/ui/button-variants'
import { Textarea } from '../../../components/ui/fields/Textarea'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'
import { LoadingState, ErrorState, EmptyState } from '../../../components/states/index'
import { AgentSignature } from '../../../components/ui/ai/AgentSignature'
import { ApprovalLine } from '../../../components/ui/ai/ApprovalLine'
import { ListItem } from '../../../components/ui/ListItem'
import { StatCard } from '../../../components/ui/StatCard'
import { Sheet } from '../../../components/ui/overlays/Sheet'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { Table } from '../../../components/ui/Table'
import { SectionHeader, Page } from '../../../components/ui/Page'
import { problemaDoTexto } from '../../../components/ui/fields/text-limits'
import { usePageTitle } from '../../../document-title'
import {
  ABAS_DA_CORRECAO,
  abaDoEndereco,
  acertaramNaQuestao,
  acertosDoAluno,
  antesEAgora,
  APOIO_DAS_OUTRAS,
  avisoDaRejeicaoDoLote,
  AVISO_DA_SAIDA_DA_ABA,
  AVISO_DO_GABARITO,
  AVISO_DO_LOTE_SUSPENSO,
  APOIO_DAS_DISCURSIVAS,
  APOIO_DAS_DISCURSIVAS_NO_PAPEL,
  QUEM_CORRIGIU_SEM_OBJETIVA,
  QUEM_CORRIGIU_SEM_OBJETIVA_NO_PAPEL,
  isLoteDoPapel,
  TEXTO_DE_REVER_NO_PAPEL,
  ROTULO_DE_REVER_A_CORRECAO,
  caminhoDeVoltaDaCorrecao,
  type CorrecaoDeAluno,
  contadorDosDestaques,
  corrigirOGabaritoDaQuestao,
  destaqueDoEndereco,
  efeitoDeRejeitarOLote,
  enderecoDaCorrecao,
  estadoDoDestaque,
  explicacoesDoDestaque,
  hasAnulada,
  hasOrigem,
  letraDaAlternativa,
  LINHAS_DESENHADAS_DE_UMA_VEZ,
  marcouNaQuestao,
  motivosDoDestaque,
  detalheDoDestaque,
  abasDoLote,
  corrigidosDoLote,
  efeitoDeAprovarOLote,
  FALHA_AO_APROVAR,
  semObjetivas,
  textoDeQuemCorrigiu,
  numerosDoLote,
  numerosDoLoteNoPapel,
  outrasEmOrdemDeNome,
  PORQUE_DA_SUSPENSAO,
  resultadoDaQuestao,
  resumoDoLote,
  rotuloDaFaixa,
  ROTULO_DAS_ABAS_DA_CORRECAO,
  ROTULO_DE_CORRIGIR_O_GABARITO,
  ROTULO_DE_REJEITAR_O_LOTE,
  ROTULO_DA_SAIDA_DA_ABA,
  rotuloDeAprovar,
  hasSaidaDaAba,
  textoDaOrigem,
  textoDasAnuladas,
  textoDasSaidas,
  textoDaQuestaoRecorrigida,
  textoDeAlunos,
  textoDeQuemMudou,
  TEXTO_DO_RESULTADO_ANTERIOR,
  tituloDasOutras,
  tituloDosDestaques,
} from './aprovar'
import { ROTULO_DE_CORRIGIR, textoDasPendentes } from './corrigir'
import { TITULO_DO_LANCAMENTO } from '../prova-no-papel/lancar-discursivas'
import { ReverCorrecao } from './ReverCorrecao'
import { aprovacaoDaEntrega, AUTOR_QUE_SAIU, LIMITES_DA_JUSTIFICATIVA, VERBO_DA_ENTREGA } from '../artefatos/entregas'
import { nomesDasTurmas } from '../comum/turmas-da-professora'

const idDoDestaque = (alunoId: string) => `destaque-${alunoId}`

type DestaquesLidos = Readonly<Record<string, DestaqueAbertoResponse>>
const NENHUM_LIDO: DestaquesLidos = {}

/**
 * O que a tela diz quando a decisão não foi registrada por um motivo que não é erro de ninguém. O `CONFLITO` é o lote que
 * mudou desde a leitura (a aprovação vale para o que a pessoa leu: a API confere); o indisponível é o registro que não pôde
 * ser gravado agora. Nesses, nada foi aprovado. O `TEMPO_ESGOTADO` é outra coisa: a chamada passou do prazo do navegador (20 s) e o
 * servidor pode ter gravado a decisão, então o texto não afirma o resultado e manda conferir. Em todos, a tela relê a correção.
 */
const AVISO_DA_DECISAO: Partial<Record<ErrorCode, string>> = {
  [ErrorCode.ENTREGA_JA_DECIDIDA]: 'Esta correção já tinha sido decidida. A tela foi atualizada com a decisão.',
  [ErrorCode.DESTAQUES_NAO_ABERTOS]: 'Ainda há destaque para abrir. A tela foi atualizada: abra o que falta e aprove de novo.',
  [ErrorCode.DISCURSIVAS_PENDENTES]: 'Ainda há discursiva esperando a sua correção. A tela foi atualizada: corrija o que falta e aprove de novo.',
  [ErrorCode.CONFLITO]: 'A correção mudou desde que você abriu. Confira de novo antes de aprovar.',
  [ErrorCode.FUNCAO_SUSPENSA]: 'Nada foi aprovado. Fale com a coordenação.',
  [ErrorCode.INDISPONIVEL_TENTE_DE_NOVO]: 'Não foi possível registrar a decisão agora, e nada foi aprovado. Confira a correção e tente de novo em instantes.',
  [ErrorCode.TEMPO_ESGOTADO]: 'Não foi possível confirmar a decisão. Confira a situação da correção na tela antes de tentar de novo.',
}

/**
 * O que o painel ao lado mostra de um destaque aberto: por que ele foi destacado (em texto, como fato do trabalho), as
 * respostas do aluno questão a questão e o acerto dele nos lotes aprovados antes.
 */
function DestaqueAberto({ aberto }: { aberto: DestaqueAbertoResponse }) {
  const origem = aberto.destaque.origem
  return (
    <div data-destaque-aberto="" className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-medium break-words text-apoio">{motivosDoDestaque(aberto.destaque)}</p>
        <p className="text-sm break-words text-apoio">{explicacoesDoDestaque(aberto.destaque)}</p>
        <p className="text-sm break-words text-sutil">{acertosDoAluno(aberto.destaque)}</p>
        {origem !== undefined && <p className="text-sm break-words text-sutil">Como entrou: {textoDaOrigem(origem)}.</p>}
      </div>
      <Table
        rotulo={`Respostas de ${aberto.destaque.nome}`}
        colunas={[
          { chave: 'questao', titulo: 'Questão', celula: (resposta) => String(resposta.questao) },
          { chave: 'marcou', titulo: 'Marcou', celula: marcouNaQuestao },
          { chave: 'gabarito', titulo: 'Gabarito', celula: (resposta) => letraDaAlternativa(resposta.gabarito) },
          { chave: 'resultado', titulo: 'Resultado', celula: resultadoDaQuestao },
        ]}
        linhas={aberto.respostas}
        chaveDaLinha={(resposta) => String(resposta.questao)}
      />
      {aberto.historico.length === 0 ? (
        <p className="text-sm text-sutil">Este aluno ainda não tem correção aprovada antes desta.</p>
      ) : (
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm font-medium text-tinta">Nas correções aprovadas antes</p>
          <ul className="flex min-w-0 flex-col gap-0.5 text-sm text-apoio">
            {aberto.historico.map((lote, indice) => (
              <li key={indice} className="break-words">
                {lote.titulo}: {String(lote.acertos)} de {String(lote.total)} {lote.total === 1 ? 'acerto' : 'acertos'}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/**
 * O lote recorrigido, no alto (correcao-e-atencao, 10.0; PRD, RF2, §7): cada questão cujo gabarito mudou, com quem corrigiu e quando, e, quando ele substitui um aprovado, quem mudou de acerto, recolhido,
 * em ordem de nome (nunca de acerto). Com muitas linhas, o navegador pula o desenho das que estão fora da vista; todas continuam no documento, para o leitor de tela e a busca da página.
 */
function Recorrigido({ recorrecao, esperando }: { recorrecao: RecorrecaoDaTela; esperando: boolean }) {
  const mudaram = recorrecao.alunosQueMudaram
  const longa = (mudaram?.length ?? 0) > LINHAS_DESENHADAS_DE_UMA_VEZ
  return (
    <section aria-label="O que mudou no gabarito" className="flex min-w-0 flex-col gap-2 rounded-cartao border-2 border-azul-borda bg-azul-claro p-4 text-tinta">
      {recorrecao.questoes.map((questao) => (
        <p key={questao.numero} className="font-medium break-words">
          {textoDaQuestaoRecorrigida(questao)}
        </p>
      ))}
      {mudaram !== undefined &&
        (mudaram.length === 0 ? (
          <p className="break-words">{textoDeQuemMudou(0)}.</p>
        ) : (
          <details className="min-w-0">
            <summary className="min-h-11 cursor-pointer py-2 underline">{textoDeQuemMudou(mudaram.length)}</summary>
            <ul aria-label="Alunos que mudaram de acertos" className="m-0 flex min-w-0 list-none flex-col divide-y-2 divide-borda overflow-hidden rounded-controle border-2 border-borda bg-superficie p-0">
              {outrasEmOrdemDeNome(mudaram).map((aluno) => (
                <li key={aluno.alunoId} className={`flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 px-3 py-2 ${longa ? '[contain-intrinsic-size:auto_2.75rem] [content-visibility:auto]' : ''}`}>
                  <span className="min-w-0 break-words">{aluno.nome}</span>
                  <span className="text-sm text-apoio">{antesEAgora(aluno)}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      {mudaram !== undefined && esperando && <p className="break-words">{TEXTO_DO_RESULTADO_ANTERIOR}</p>}
    </section>
  )
}

/**
 * **Aprovar a correção de objetiva** (`docs/interface.md` 11.5; D33, D46, D56; regra 50, item 8; regra 70): a tela em que
 * a supervisão humana não pode virar clique reflexo. O Assistente corrigiu pelo gabarito; quem faz o resultado valer é a
 * professora, depois de olhar o que precisa ser olhado.
 *
 * - **A faixa de números** abre a tela: quantas correções, quantos destaques já abertos e o acerto médio em questões.
 *   **É diagnóstico, não nota**: a tela fala em acertos e habilidades.
 * - **Três abas no endereço** (`?aba=destaques|outras|resumo`; trocar usa `replace`, e o que não é aba cai em Destaques):
 *   Destaques, com o "Abra estes N antes de aprovar"; Outras, em ordem de nome; Resumo, com a distribuição, o acerto por
 *   habilidade e por questão. A assinatura da função com o selo de IA fica no alto, fora das abas.
 * - **Abrir um destaque** chama a rota que registra a abertura (uma vez, mesmo com dois cliques) e mostra as respostas num
 *   painel ao lado (`?ver=<alunoId>`). O painel só abre pelo endereço para destaque **já aberto**: recarregar com `?ver=` de um
 *   destaque fechado não abre nada e não registra nada (D56).
 * - **O botão de aprovar é o único `oficial` da tela**, na barra presa, **fora das abas**: está nas três e fica desligado até
 *   o último destaque ser aberto, com o contador ao lado dizendo por quê. Quem libera é a API (`podeAprovar`).
 * - **O gabarito errado se corrige aqui** (correcao-e-atencao, 10.0): no resumo por questão, "Corrigir o gabarito" abre o diálogo (`CorrigirGabarito`). A correção é refeita e o lote novo, pendente,
 *   traz no alto o que mudou. **Os destaques abertos são do lote**: outro lote é outra leitura, e nada do que foi aberto no anterior vale nele.
 * - **As contestações abertas** (11.0) ficam na aba Resumo, por questão (`Contestacoes`): "Aceitar" abre o mesmo diálogo com a alternativa do aluno, e "Recusar" pede a justificativa que ele lê.
 * - **Com a correção de objetiva suspensa na escola** o lote pendente não se aprova, só se rejeita (D60; AIA da correção, 1.7): a tela diz isso no alto, e o botão oficial fica desligado. Quem recusa é a API. **Enquanto o time carrega, ou se a leitura dele falha, o botão liga, de
 *   propósito**: a tela não afirma suspensão que não leu, a API diz (`FUNCAO_SUSPENSA`), e a tela relê o time.
 * - **Confirmar diz o que vai acontecer**: a atividade, a turma, quantas correções, e que o diagnóstico chega aos alunos.
 *   Depois, a tela mostra "Validação registrada por … · quando". **Rejeitar** é `perigo` e pede justificativa.
 *
 * A tela não manda o que mostrou: o "apresentado" do registro é montado pelo servidor.
 */
export default function Aprovar({ atividadeAplicadaId }: { atividadeAplicadaId: string }) {
  usePageTitle('Revisar a correção')
  const cliente = useQueryClient()
  const [caminho, navegar] = useLocation()
  const busca = useSearch()
  const correcao = useQuery(correcaoDoLoteQueryOptions(atividadeAplicadaId))
  const entregas = useInfiniteQuery(entregasQueryOptions)
  const vinculos = useInfiniteQuery(meusVinculosQueryOptions)
  const time = useQuery(timeQueryOptions)
  // O que foi aberto é **do lote em que foi aberto**: recorrigido o gabarito, o lote é outro, e abrir de novo é o que fica registrado nele (D56).
  const [lidos, definirLidos] = useState<{ readonly entregaId: string; readonly porAluno: DestaquesLidos } | undefined>(undefined)
  // A questão cujo gabarito se corrige; quem chega pelo "Aceitar" de uma contestação traz a alternativa do aluno já escolhida.
  const [noDialogo, definirNoDialogo] = useState<{ readonly questao: number; readonly escolha?: number } | undefined>(undefined)
  const [decisao, definirDecisao] = useState<'aprovar' | 'rejeitar' | undefined>(undefined)
  const [justificativa, definirJustificativa] = useState('')
  const [tentouRejeitar, definirTentouRejeitar] = useState(false)
  const [aviso, definirAviso] = useState('')
  const decidindo = useRef(false)
  // A abertura que está no ar: o segundo clique, ou o endereço relido, não manda outra (regra 80, item 7).
  const emAbertura = useRef(new Set<string>())
  const situacao = useRef<HTMLDivElement>(null)
  const idDosDestaques = useId()
  const idDasOutras = useId()
  const idDoContador = useId()
  const dados = correcao.data
  const entregaId = dados?.entrega.id
  const abertos = lidos !== undefined && lidos.entregaId === entregaId ? lidos.porAluno : NENHUM_LIDO
  const aba = abaDoEndereco(busca, dados === undefined ? ABAS_DA_CORRECAO : abasDoLote(dados))
  const abertosAgora = useMemo(() => new Set(Object.keys(abertos)), [abertos])
  const doPainel = dados === undefined ? undefined : destaqueDoEndereco(busca, dados.destaques, abertosAgora)
  const verId = doPainel?.alunoId
  const doAberto = verId === undefined ? undefined : abertos[verId]

  const abrir = useMutation({
    mutationFn: ({ alunoId }: { alunoId: string; entregaId: string }) => openDestaque(atividadeAplicadaId, alunoId),
    // O lote vai no pedido: a resposta que chega depois de o lote mudar fica no lote dela.
    onSuccess: (aberto, pedido) => {
      definirLidos((atuais) => ({ entregaId: pedido.entregaId, porAluno: { ...(atuais?.entregaId === pedido.entregaId ? atuais.porAluno : NENHUM_LIDO), [aberto.destaque.alunoId]: aberto } }))
      // A abertura ficou registrada: a tela relê o lote, que traz a hora e libera o botão quando for a última. O painel não espera por isso.
      void cliente.invalidateQueries({ queryKey: correcaoDoLoteQueryOptions(atividadeAplicadaId).queryKey })
    },
    onSettled: (_resposta, _erro, { alunoId }) => {
      emAbertura.current.delete(alunoId)
    },
  })
  const lerAbertura = abrir.mutate

  /** Abre o destaque: registra a abertura (a primeira vez) e depois mostra o painel. O que já foi lido nesta tela não chama a API de novo. */
  function openOuMostrar(alunoId: string): void {
    // O destaque que o endereço já mostra não ganha outro passo no histórico (o "Tentar de novo" do painel cai aqui).
    const mostrar = () => (verId === alunoId ? undefined : navegar(enderecoDaCorrecao(caminho, busca, { ver: alunoId })))
    if (abertos[alunoId] !== undefined) return mostrar()
    if (emAbertura.current.size > 0 || entregaId === undefined) return
    emAbertura.current.add(alunoId)
    abrir.mutate({ alunoId, entregaId }, { onSuccess: mostrar })
  }

  // O endereço de um destaque que a lista já tem aberto, mas que esta tela ainda não leu (recarregar, ou o link): lê as respostas
  // de novo. A API devolve o mesmo e a primeira hora, e não registra outra abertura.
  useEffect(() => {
    if (verId === undefined || entregaId === undefined || abertos[verId] !== undefined || emAbertura.current.size > 0) return
    emAbertura.current.add(verId)
    lerAbertura({ alunoId: verId, entregaId })
  }, [verId, entregaId, abertos, lerAbertura])

  const closePainel = (): void => navegar(enderecoDaCorrecao(caminho, busca, { ver: null }), { replace: true })
  const trocarAba = (id: string): void => {
    const nova = ABAS_DA_CORRECAO.find((candidata) => candidata.id === id)
    if (nova !== undefined) navegar(enderecoDaCorrecao(caminho, busca, { aba: nova.id }), { replace: true })
  }

  const close = () => definirDecisao(undefined)
  const decidir = useMutation({
    mutationFn: async (escolha: 'aprovar' | 'rejeitar') => {
      if (dados === undefined) throw new ApiError(ErrorCode.ERRO_INTERNO)
      if (escolha === 'aprovar') await aprovarLote(dados.entrega.id)
      else await decidirEntrega(dados.entrega.id, { decisao: 'rejeitar', justificativa: justificativa.trim() })
    },
    onSuccess: async () => {
      definirAviso('')
      // A tela relê o lote antes de o diálogo fechar: a barra de decisão já saiu, e o foco vai para a situação registrada.
      await recarregarDepoisDoLote(cliente)
      close()
    },
    onError: async (erro) => {
      if (!(erro instanceof ApiError)) return
      // Outra aba já decidiu, um destaque deixou de estar aberto, o lote mudou desde que a tela o leu, ou o registro não
      // pôde ser gravado agora, ou a resposta não chegou no prazo: a tela se atualiza e diz o que houve, com calma, sem erro cru.
      const texto = AVISO_DA_DECISAO[erro.codigo]
      if (texto === undefined) return
      definirAviso(texto)
      if (erro.codigo === ErrorCode.FUNCAO_SUSPENSA) void cliente.invalidateQueries({ queryKey: timeQueryOptions.queryKey })
      await recarregarDepoisDoLote(cliente)
      close()
    },
    onSettled: () => {
      decidindo.current = false
    },
  })

  // A entrega inteira traz a turma; enquanto ela não chegou (ou se a leitura falhou), o caminho de volta é a lista de turmas.
  const entregaInteira = dados === undefined ? undefined : entregas.data?.pages.flatMap((pagina) => pagina.itens).find((entrega) => entrega.id === dados.entrega.id)
  const voltar = (
    // Relativo à área: o `Route` aninhado em `/professor` resolve o `to` a partir da base dela.
    <Link to={caminhoDeVoltaDaCorrecao(entregaInteira?.turmaId)} className="inline-flex min-h-11 items-center gap-2 self-start text-caramelo-texto underline">
      <ArrowLeft aria-hidden="true" size={18} />
      Voltar para a turma
    </Link>
  )

  if (dados === undefined) {
    const naoEncontrada = correcao.error instanceof ApiError && correcao.error.codigo === ErrorCode.NAO_ENCONTRADO
    return (
      <Page titulo="Revisar a correção" largura="leitura" antes={voltar}>
        {correcao.isPending ? (
          <LoadingState rotulo="Carregando a correção…" />
        ) : naoEncontrada ? (
          <EmptyState titulo="Esta correção não está disponível" descricao="A atividade pode ainda estar aberta, ser de uma turma que não é mais sua, ou o endereço está errado. A correção nasce quando você encerra a atividade, e aparece em “Esperando você”, no sino." />
        ) : (
          <ErrorState erro={correcao.error} tentando={correcao.isFetching} aoTentarDeNovo={() => void correcao.refetch({ cancelRefetch: false })} />
        )}
      </Page>
    )
  }

  const { resumo, destaques, outras } = dados
  // Só o lote da prova no papel traz a origem de cada aluno e, na questão que tem uma, as anuladas (prova-no-papel, 17.0): a coluna "Anuladas" só existe com elas.
  const comOrigem = hasOrigem(dados)
  // Só o lote de avaliativa **online** traz as saídas da aba (D70): a coluna, o aviso fixo e a contagem no cartão vêm juntos, ou nenhum deles. O lote da prova no papel não as traz: não há aba de prova (17.0).
  const comSaidas = hasSaidaDaAba(dados)
  const comAnulada = hasAnulada(resumo)
  const pendente = dados.entrega.estado === 'pendente'
  const contador = contadorDosDestaques(dados)
  const semObjetiva = semObjetivas(dados)
  const comDiscursivas = dados.discursivasPendentes !== undefined
  const noPapel = isLoteDoPapel(dados)
  const lancamento = caminhoDoLancamentoDasDiscursivasDoProfessor(atividadeAplicadaId)
  const suspensa = pendente && funcaoSuspensa(time.data, 'correcao_de_objetiva')
  const porQueNaoAprova = suspensa ? PORQUE_DA_SUSPENSAO : contador.porQue
  const turma = entregaInteira === undefined ? undefined : nomesDasTurmas(vinculos.data?.pages.flatMap((pagina) => pagina.itens) ?? [])[entregaInteira.turmaId]
  const problemaDaJustificativa = problemaDoTexto(justificativa, LIMITES_DA_JUSTIFICATIVA)
  const falhaNaoTratada = decidir.isError && !(decidir.error instanceof ApiError && AVISO_DA_DECISAO[decidir.error.codigo] !== undefined)
  // Aprovar que falha por motivo que a tela não conhece diz que nada foi publicado: o lote segue pendente até a API responder que decidiu (D56).
  const falha = !falhaNaoTratada ? undefined : decisao === 'aprovar' ? FALHA_AO_APROVAR : errorMessage(decidir.error)

  function openDecisao(escolha: 'aprovar' | 'rejeitar'): void {
    decidir.reset()
    definirJustificativa('')
    definirTentouRejeitar(false)
    definirAviso('')
    definirDecisao(escolha)
  }

  function confirmar(): void {
    if (decisao === undefined || decidindo.current) return
    if (decisao === 'rejeitar') {
      definirTentouRejeitar(true)
      if (problemaDaJustificativa !== undefined) return
    }
    decidindo.current = true
    decidir.mutate(decisao)
  }

  function linhaDoDestaque(destaque: Destaque) {
    const estado = estadoDoDestaque(destaque)
    const abrindo = abrir.isPending && abrir.variables.alunoId === destaque.alunoId
    // Abrir é o que fica registrado (D56). O já aberto pode ser visto de novo: a hora registrada continua a primeira. Lote já
    // decidido não abre o que ficou fechado: não há mais o que registrar.
    const acionavel = estado.aberto || pendente
    return (
      <li key={destaque.alunoId} id={idDoDestaque(destaque.alunoId)} data-destaque={estado.aberto ? 'aberto' : 'fechado'} className="flex min-w-0 flex-col">
        <ListItem
          titulo={destaque.nome}
          abaixo={detalheDoDestaque(destaque, { comSaidas })}
          fim={abrindo ? <StatusBadge familia="pendente">Abrindo…</StatusBadge> : estado.aberto ? <StatusBadge familia="ok">{estado.texto}</StatusBadge> : <StatusBadge familia="pendente">{estado.texto}</StatusBadge>}
          {...(acionavel ? { aoAcionar: () => openOuMostrar(destaque.alunoId) } : {})}
        />
        {abrir.isError && abrir.variables.alunoId === destaque.alunoId && doPainel?.alunoId !== destaque.alunoId && (
          <p role="alert" className="mx-4 mb-3 rounded-controle bg-erro-cx p-3 break-words text-erro">
            {errorMessage(abrir.error)}
          </p>
        )}
      </li>
    )
  }

  const outrasEmOrdem = outrasEmOrdemDeNome(outras)
  const doDialogoDoGabarito = resumo.porQuestao.find((questao) => questao.numero === noDialogo?.questao)

  return (
    <Page titulo="Revisar a correção" largura="leitura" objeto descricao={turma === undefined ? dados.titulo : `${dados.titulo} · ${turma}`} antes={voltar}>
      <div className="flex min-w-0 flex-col gap-2">
        {semObjetiva ? (
          // Sem objetiva o Assistente não corrigiu nada (D55): nem assinatura de IA nem selo; a correção é da professora, e a tela diz isso.
          <p className="min-w-0 text-sm break-words text-sutil">{noPapel ? QUEM_CORRIGIU_SEM_OBJETIVA_NO_PAPEL : QUEM_CORRIGIU_SEM_OBJETIVA}</p>
        ) : (
          <>
            {/* A correção é saída de IA: leva a assinatura da função e o selo, como toda saída de IA do produto. */}
            <AgentSignature funcao="correcao_de_objetiva" />
            <p className="min-w-0 text-sm break-words text-sutil">
              Corrigi pelo gabarito e somei os acertos por habilidade. {comDiscursivas ? 'As discursivas são suas, corrigidas por você. ' : ''}É diagnóstico: o resultado só chega aos alunos depois que você aprovar.
            </p>
          </>
        )}
      </div>

      <div ref={situacao} tabIndex={-1} data-situacao-do-lote={dados.entrega.estado} className="flex min-w-0 flex-col items-start gap-2 rounded-cartao">
        {dados.validacao !== null ? (
          <ApprovalLine aprovacao={{ estado: 'aprovada', por: dados.validacao.confirmadaPor?.nome ?? AUTOR_QUE_SAIU, quando: dados.validacao.confirmadaEm }} verbo="Validação registrada por" />
        ) : dados.entrega.estado === 'pendente' ? (
          <ApprovalLine aprovacao={{ estado: 'pendente' }} />
        ) : entregaInteira !== undefined ? (
          <ApprovalLine aprovacao={aprovacaoDaEntrega(entregaInteira)} verbo={VERBO_DA_ENTREGA} />
        ) : (
          // A decisão só é afirmada com quem decidiu (regra 70, item 6): sem a leitura da entrega, a tela diz onde ver.
          <p className="text-sm text-sutil">{dados.entrega.estado === 'rejeitada' ? 'Esta correção foi rejeitada. Quem rejeitou e por quê está em “O que o Assistente fez”, pelo sino.' : 'Esta correção já foi decidida. A decisão está em “O que o Assistente fez”, pelo sino.'}</p>
        )}
        {dados.validacao !== null && <p className="text-sm break-words text-sutil">Os alunos já podem ver o diagnóstico deles. O registro guarda o que esta tela mostrou e os destaques que foram abertos.</p>}
      </div>

      <p role="status" className="rounded-controle bg-info-cx p-3 break-words text-info empty:hidden">
        {aviso}
      </p>

      {suspensa && <AvisoNaEntregaDeFuncaoSuspensa texto={AVISO_DO_LOTE_SUSPENSO} />}

      {dados.recorrecao !== undefined && <Recorrigido key={dados.entrega.id} recorrecao={dados.recorrecao} esperando={pendente} />}

      {dados.discursivasPendentes !== undefined && pendente && (
        <section aria-label="Questões discursivas" className="flex min-w-0 flex-col gap-2">
          <SectionHeader
            titulo="Questões discursivas"
            apoio={noPapel ? APOIO_DAS_DISCURSIVAS_NO_PAPEL : APOIO_DAS_DISCURSIVAS}
            acao={
              noPapel ? (
                <Link to={lancamento} className={SECONDARY_LINK_CLASSES}>
                  {TITULO_DO_LANCAMENTO}
                </Link>
              ) : null
            }
          />
          {dados.discursivas !== undefined && dados.discursivas.corrigidas > 0 && <p className="min-w-0 text-sm break-words text-sutil">Corrigidas por {textoDeQuemCorrigiu(dados.discursivas.corrigidasPor)}.</p>}
          <ul className="m-0 flex min-w-0 list-none flex-col divide-y-2 divide-borda overflow-hidden rounded-cartao border-2 border-borda bg-superficie p-0">
            {Object.entries(dados.discursivasPendentes)
              .map(([numero, pendentes]) => ({ numero: Number(numero), pendentes }))
              .sort((a, b) => a.numero - b.numero)
              .map(({ numero, pendentes }) => (
                <li key={numero} className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2">
                  <span className="min-w-0 break-words">
                    Questão {String(numero)} · {textoDasPendentes(pendentes)}
                  </span>
                  {!noPapel ? (
                    <Link to={caminhoDaCorrecaoDaDiscursivaDoProfessor(atividadeAplicadaId, numero)} aria-label={`${ROTULO_DE_CORRIGIR} a questão ${String(numero)}`} className={SECONDARY_LINK_CLASSES}>
                      {ROTULO_DE_CORRIGIR}
                    </Link>
                  ) : null}
                </li>
              ))}
          </ul>
        </section>
      )}

      {/* No papel a reabertura é no lançamento do aluno: a peça de rever lê respostas com texto, que o papel não tem. */}
      {noPapel && comDiscursivas && dados.entrega.estado === 'aprovada' ? (
        <section aria-label={ROTULO_DE_REVER_A_CORRECAO} className="flex min-w-0 flex-col gap-2">
          <SectionHeader
            titulo={ROTULO_DE_REVER_A_CORRECAO}
            apoio={TEXTO_DE_REVER_NO_PAPEL}
            acao={
              <Link to={lancamento} className={SECONDARY_LINK_CLASSES}>
                {TITULO_DO_LANCAMENTO}
              </Link>
            }
          />
        </section>
      ) : null}

      {!noPapel && dados.discursivasPendentes !== undefined && dados.entrega.estado === 'aprovada' ? (
        <ReverCorrecao
          atividadeAplicadaId={atividadeAplicadaId}
          numeros={Object.keys(dados.discursivasPendentes).map(Number).sort((a, b) => a - b)}
          aoReabrir={definirAviso}
          focoDeReserva={() => situacao.current?.focus()}
        />
      ) : null}

      <div role="group" aria-label="Números da correção" className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        {(comOrigem ? numerosDoLoteNoPapel(dados) : numerosDoLote(dados)).map((numero) => (
          <StatCard key={numero.rotulo} rotulo={numero.rotulo} valor={numero.valor} apoio={numero.apoio} />
        ))}
      </div>

      {/* Sem objetiva não há destaque, "outras" nem resumo: as abas são da correção por gabarito, e a atividade só de discursivas se aprova pela seção acima. */}
      {!semObjetiva && (
        <Tabs rotulo={ROTULO_DAS_ABAS_DA_CORRECAO} abas={ABAS_DA_CORRECAO} ativa={aba} aoMudar={trocarAba}>
          {aba === 'destaques' && (
            <section aria-labelledby={idDosDestaques} className="flex min-w-0 flex-col gap-3">
              <SectionHeader
                id={idDosDestaques}
                titulo={tituloDosDestaques(destaques.length)}
                apoio={destaques.length === 0 ? 'Nenhuma correção deste lote ficou fora do esperado. Confira o resumo e aprove.' : 'São as correções fora da curva. Abrir cada uma fica registrado, com a hora.'}
              />
              {comSaidas && destaques.length > 0 && <Alert tom="info">{AVISO_DA_SAIDA_DA_ABA}</Alert>}
              {destaques.length > 0 && <ul className="m-0 flex min-w-0 list-none flex-col divide-y-2 divide-borda overflow-hidden rounded-cartao border-2 border-borda bg-superficie p-0">{destaques.map(linhaDoDestaque)}</ul>}
            </section>
          )}

          {aba === 'outras' && (
            <section aria-labelledby={idDasOutras} className="flex min-w-0 flex-col gap-3">
              <SectionHeader id={idDasOutras} titulo={tituloDasOutras(outras.length)} apoio={outras.length === 0 ? 'Todas as correções deste lote estão nos destaques.' : APOIO_DAS_OUTRAS} />
              {comSaidas && outras.length > 0 && <Alert tom="info">{AVISO_DA_SAIDA_DA_ABA}</Alert>}
              {outras.length > 0 && (
                <Table
                  rotulo="As outras correções"
                  colunas={[
                    { chave: 'nome', titulo: 'Aluno', celula: (aluno) => aluno.nome },
                    { chave: 'acertos', titulo: 'Acertos', celula: (aluno: CorrecaoDeAluno) => acertosDoAluno(aluno) },
                    ...(comOrigem ? [{ chave: 'origem', titulo: 'Como entrou', celula: (aluno: CorrecaoDeAluno) => (aluno.origem === undefined ? '' : textoDaOrigem(aluno.origem)) }] : []),
                    ...(comSaidas ? [{ chave: 'saidas', titulo: ROTULO_DA_SAIDA_DA_ABA, celula: (aluno: CorrecaoDeAluno) => textoDasSaidas(aluno), alinhamento: 'fim' as const }] : []),
                  ]}
                  linhas={outrasEmOrdem}
                  chaveDaLinha={(aluno) => aluno.alunoId}
                />
              )}
            </section>
          )}

          {aba === 'resumo' && (
            <div className="flex min-w-0 flex-col gap-6">
              <section className="flex min-w-0 flex-col gap-3" aria-label="Distribuição dos acertos">
                <SectionHeader titulo="Distribuição dos acertos" apoio="Quantos alunos ficaram em cada faixa de acertos." />
                <div className="flex min-w-0 flex-col gap-3 rounded-cartao border-2 border-borda bg-superficie p-4">
                  {resumo.distribuicao.map((faixa) => (
                    <ProgressBar key={`${String(faixa.de)}-${String(faixa.ate)}`} rotulo={rotuloDaFaixa(faixa)} valor={faixa.alunos} maximo={Math.max(resumo.corrigidos, 1)} texto={textoDeAlunos(faixa.alunos)} />
                  ))}
                </div>
              </section>

              <section className="flex min-w-0 flex-col gap-3" aria-label="Acerto por habilidade">
                <SectionHeader titulo="Acerto por habilidade" apoio="As respostas certas da turma em cada habilidade, somadas." />
                <div className="flex min-w-0 flex-col gap-3 rounded-cartao border-2 border-borda bg-superficie p-4">
                  {resumo.porHabilidade.map((item) => (
                    <ProgressBar key={item.habilidade?.codigo ?? 'sem-habilidade'} rotulo={item.habilidade === null ? ROTULO_SEM_HABILIDADE : `${item.habilidade.codigo} · ${item.habilidade.descricao}`} valor={item.acertos} maximo={item.total} texto={`${String(item.acertos)} de ${String(item.total)}`} />
                  ))}
                </div>
              </section>

              <section className="flex min-w-0 flex-col gap-3" aria-label="Por questão">
                <SectionHeader titulo="Por questão" />
                <Alert tom="atencao">{AVISO_DO_GABARITO}</Alert>
                <Table
                  rotulo="Acertos por questão"
                  colunas={[
                    { chave: 'numero', titulo: 'Questão', celula: (questao) => String(questao.numero) },
                    { chave: 'habilidade', titulo: 'Habilidade', celula: (questao) => questao.habilidade?.codigo ?? ROTULO_SEM_HABILIDADE },
                    {
                      chave: 'gabarito',
                      titulo: 'Gabarito',
                      celula: (questao) => (
                        <div className="flex min-w-0 flex-col items-end gap-1 md:items-start">
                          <span>{letraDaAlternativa(questao.gabarito)}</span>
                          <Button variante="secundario" tamanho="compacto" aria-label={corrigirOGabaritoDaQuestao(questao.numero)} onClick={() => definirNoDialogo({ questao: questao.numero })}>
                            {ROTULO_DE_CORRIGIR_O_GABARITO}
                          </Button>
                        </div>
                      ),
                    },
                    { chave: 'acertos', titulo: 'Acertaram', celula: (questao) => acertaramNaQuestao(questao, resumo.corrigidos) },
                    { chave: 'marcacoes', titulo: 'Marcaram', celula: (questao) => questao.porAlternativa.map((quantos, alternativa) => `${letraDaAlternativa(alternativa)}: ${String(quantos)}`).join(' · ') },
                    { chave: 'branco', titulo: 'Em branco', celula: (questao) => String(questao.emBranco) },
                    ...(comAnulada ? [{ chave: 'anuladas', titulo: 'Anuladas', celula: (questao: (typeof resumo.porQuestao)[number]) => textoDasAnuladas(questao.anuladas) }] : []),
                  ]}
                  linhas={resumo.porQuestao}
                  chaveDaLinha={(questao) => String(questao.numero)}
                />
              </section>

              <Contestacoes atividadeAplicadaId={atividadeAplicadaId} aoAceitar={(contestacao) => definirNoDialogo({ questao: contestacao.questao, escolha: contestacao.alternativa })} />
            </div>
          )}
        </Tabs>
      )}

      {pendente && (
        <StickyFooter
          rotulo="Aprovação do lote"
          informacao={
            <span id={idDoContador} data-contador-dos-destaques="">
              {!semObjetiva && <span className="font-medium text-tinta">{contador.texto}. </span>}
              {contador.discursivas !== undefined ? (
                <span data-discursivas-que-faltam="" className="font-medium text-tinta">
                  {noPapel ? (
                    <Link to={lancamento} className="inline-flex min-h-11 items-center text-caramelo-texto underline">
                      {contador.discursivas}
                    </Link>
                  ) : (
                    contador.discursivas
                  )}
                  .{' '}
                </span>
              ) : null}
              {porQueNaoAprova ?? (comDiscursivas ? 'Tudo pronto: a aprovação está liberada.' : 'Tudo aberto: a aprovação está liberada.')}
            </span>
          }
        >
          <Button variante="perigo" onClick={() => openDecisao('rejeitar')}>
            {ROTULO_DE_REJEITAR_O_LOTE}
          </Button>
          {/* O contador diz por que o botão está desligado: o leitor de tela o lê junto do botão. */}
          <Button variante="oficial" disabled={!dados.podeAprovar || suspensa} aria-describedby={idDoContador} onClick={() => openDecisao('aprovar')}>
            {rotuloDeAprovar(corrigidosDoLote(dados))}
          </Button>
        </StickyFooter>
      )}

      {doDialogoDoGabarito !== undefined && (
        <CorrigirGabarito
          key={doDialogoDoGabarito.numero}
          atividadeAplicadaId={atividadeAplicadaId}
          numeroDaQuestao={doDialogoDoGabarito.numero}
          habilidade={doDialogoDoGabarito.habilidade}
          {...(noDialogo?.escolha === undefined ? {} : { escolhaInicial: noDialogo.escolha })}
          aoFechar={() => definirNoDialogo(undefined)}
          focoDeReserva={() => situacao.current?.focus()}
        />
      )}

      {doPainel !== undefined && (
        <Sheet key={doPainel.alunoId} titulo={`Correção de ${doPainel.nome}`} aoFechar={closePainel} focoDeReserva={() => situacao.current?.focus()}>
          {doAberto !== undefined ? (
            <DestaqueAberto aberto={doAberto} />
          ) : abrir.isError && abrir.variables.alunoId === doPainel.alunoId ? (
            <div className="flex min-w-0 flex-col items-start gap-3">
              <p role="alert" className="rounded-controle bg-erro-cx p-3 break-words text-erro">
                {errorMessage(abrir.error)}
              </p>
              <Button variante="secundario" onClick={() => openOuMostrar(doPainel.alunoId)}>
                Tentar de novo
              </Button>
            </div>
          ) : (
            <LoadingState rotulo="Abrindo a correção…" />
          )}
        </Sheet>
      )}

      {decisao === 'aprovar' && (
        <ConfirmDialog
          titulo={rotuloDeAprovar(corrigidosDoLote(dados))}
          familia="oficial"
          resumo={resumoDoLote(dados, turma)}
          efeito={efeitoDeAprovarOLote(dados)}
          rotuloDeConfirmar={rotuloDeAprovar(corrigidosDoLote(dados))}
          rotuloConfirmando="Aprovando…"
          aoConfirmar={confirmar}
          aoFechar={close}
          confirmando={decidir.isPending}
          focoDeReserva={() => situacao.current?.focus()}
          {...(falha === undefined ? {} : { falha })}
        />
      )}
      {decisao === 'rejeitar' && (
        <ConfirmDialog
          titulo={ROTULO_DE_REJEITAR_O_LOTE}
          familia="perigo"
          resumo={resumoDoLote(dados, turma)}
          efeito={efeitoDeRejeitarOLote(dados)}
          rotuloDeConfirmar={ROTULO_DE_REJEITAR_O_LOTE}
          rotuloConfirmando="Rejeitando…"
          aoConfirmar={confirmar}
          aoFechar={close}
          confirmando={decidir.isPending}
          focoDeReserva={() => situacao.current?.focus()}
          {...(falha === undefined ? {} : { falha })}
        >
          <Textarea
            rotulo="Por que você está rejeitando?"
            dica={avisoDaRejeicaoDoLote(dados)}
            valor={justificativa}
            aoMudar={definirJustificativa}
            obrigatorio
            desligado={decidir.isPending}
            erro={tentouRejeitar ? problemaDaJustificativa : undefined}
            {...LIMITES_DA_JUSTIFICATIVA}
          />
        </ConfirmDialog>
      )}
    </Page>
  )
}
