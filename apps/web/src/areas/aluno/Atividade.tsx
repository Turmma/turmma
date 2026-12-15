import { ErrorCode, ROTULO_SEM_HABILIDADE, type MeuDiagnosticoResponse, type ProvaResponse } from '@educa/shared'
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, CircleAlert, MessageCircleQuestion } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'wouter'
import { meuDiagnosticoQueryOptions, provaQueryKey, provaQueryOptions, sendAtividade, type PortaDaProva } from '../../api/atividades-do-aluno'
import { MINHAS_ATIVIDADES_QUERY_KEY } from '../../api/chaves-do-aluno'
import { ApiError, errorMessage } from '../../api/client'
import { euQueryOptions } from '../../api/eu'
import { caminhoDoTutorNaAtividade, ALUNO_ROUTES } from '../../paths'
import { StickyFooter } from '../../components/ui/StickyFooter'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Button } from '../../components/ui/Button'
import { SECONDARY_LINK_CLASSES } from '../../components/ui/button-variants'
import { Card } from '../../components/ui/Card'
import { Comemoracao } from '../../components/ui/Comemoracao'
import { ConfirmDialog } from '../../components/ui/overlays/ConfirmDialog'
import { LoadingState, ErrorState, EmptyState } from '../../components/states'
import { Banner } from '../../components/ui/Banner'
import { AgentSignature } from '../../components/ui/ai/AgentSignature'
import { CitationChip } from '../../components/ui/ai/CitationChip'
import { ApprovalLine } from '../../components/ui/ai/ApprovalLine'
import { MEDIA_LG, useMediaQuery } from '../../components/ui/media-query'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Page } from '../../components/ui/Page'
import { formatDayAndTime } from '../../format'
import { usePageTitle } from '../../document-title'
import { EXPLICACAO_SEM_HABILIDADE } from '../../components/habilidades/sem-habilidade'
import {
  alternativaComTexto,
  alternativaMarcada,
  alternativaOriginal,
  AVISO_DE_OUTRA_JANELA,
  avisoDeEscolhasPerdidas,
  comemoracaoNaTela,
  countRespostas,
  FALA_DA_ENTREGA,
  faseDaAtividade,
  impedimentoDoEnvio,
  letraDaAlternativa,
  marcaDaQuestao,
  posicaoDaQuestao,
  questaoPorNumero,
  QUEM_DAVA_AULA,
  questaoValida,
  respostasSalvas,
  resultadoNaTela,
  ROTULO_DA_ANULADA,
  ROTULO_DE_VOLTAR_AS_TAREFAS,
  rotuloNoMapa,
  hasResumoDeAcerto,
  textoDasEmBranco,
  textoDasRespondidas,
  textoDoAcerto,
  textoDoEnvioQueFalhou,
  tituloDoCartaoDoPapel,
  TEXTO_DA_MARCA,
  TEXTO_DO_PAPEL_JA_CORRIGIDO,
  TEXTO_DE_SAIR_DA_PROVA,
  type MarcaDaQuestao,
} from './atividade'
import { AVISO_DA_AVALIACAO, TEXTO_DA_ESPERA_PELA_CORRECAO, textoDoGabaritoCorrigido } from './atividades'
import { Contestar } from './contestacao/Contestar'
import { ResultadoDaDiscursiva } from './discursiva/ResultadoDaDiscursiva'
import { RespostaDiscursiva, useGravadorDaProva } from './discursiva/RespostaDiscursiva'
import { avisoDeTextosPerdidos, contagemDosTextos, marcaDoTexto, textoDaDiscursiva, type EstadoDosTextos, type GravadorDeTexto } from './discursiva/resposta-discursiva'
import { filaDaAtividade, type FilaDeRespostas } from './fila-de-respostas'
import { alteradaEmOutraJanela, type EstadoDaFila } from './respostas'
import { VoltarParaTarefas } from './VoltarParaTarefas'

/** O aluno não alcança o título do material (`GET /v1/materiais` é do professor e da coordenação): o chip diz a página. */
const SEM_TITULOS = {}

/**
 * Quanto cabe da lista "Questão por questão" antes de ela rolar por dentro, a partir de 1024 px: o resto do resultado fica à vista na janela.
 * `relative`: o que é absoluto dentro da lista (o texto só para leitor de tela do chip de fonte) só é recortado por um ancestral posicionado;
 * sem ele, esse texto escapa da rolagem e estica a página (1174 px a 1366 × 768, com a lista limitada a 192).
 */
const LISTA_QUE_ROLA = 'relative lg:max-h-[clamp(9rem,calc(100dvh_-_30rem),24rem)] lg:overflow-y-auto'

/**
 * O resultado da atividade **mista** (objetivas e discursivas), a partir de 1024 px: as duas partes rolam **juntas**, numa região só, e não cada uma na sua lista (duas rolagens uma dentro da outra, mais a da página, a 1366 × 768 não cabem:
 * a página passava da janela em 340 px). `relative` pelo mesmo motivo da lista acima.
 */
const RESULTADO_QUE_ROLA = 'relative lg:max-h-[clamp(14rem,calc(100dvh_-_26rem),60rem)] lg:overflow-y-auto'

/** Como cada questão aparece no mapa. O estado vai também no nome do botão e no ícone: cor sozinha não diz nada. */
const CLASSES_DO_MAPA: Readonly<Record<MarcaDaQuestao, string>> = {
  sem_resposta: 'border-borda-campo bg-superficie text-sutil',
  salvando: 'border-azul-borda bg-azul-claro text-azul-texto',
  salva: 'border-azul-borda bg-azul-claro text-azul-texto',
  nao_salva: 'border-dashed border-erro bg-erro-cx text-erro',
}

interface PropsDeQuemResponde {
  /** A prova em tela de foco (`ProvaEmFoco`): sem o aviso do Tutor, com o ponto de parada da prova, o foco na primeira questão ao entrar e o "Enviar a prova". */
  readonly emProva?: boolean
  readonly prova: ProvaResponse
  readonly fila: FilaDeRespostas
  readonly estadoDaFila: EstadoDaFila
  /** O texto da discursiva e da redação (12.0): o gravador e o que o servidor ainda não confirmou. As discursivas vêm depois das objetivas, na mesma sequência de questões. */
  readonly gravador: GravadorDeTexto
  readonly textos: EstadoDosTextos
  /** Para onde o foco vai quando o botão de enviar some, com a atividade enviada. */
  readonly focoDepoisDeEnviar: () => void
  /** Chamado uma vez, só quando o servidor confirmou o envio: quem guarda o estado de tela da comemoração é a tela, e não esta fase, que sai do ar com o envio. */
  readonly aoEntregar: () => void
}

/**
 * A atividade sendo respondida: **uma questão por vez**, com as alternativas em botões de rádio grandes (o rádio nativo,
 * que o teclado e o leitor de tela já conhecem), "Anterior" e "Próxima", e o mapa das questões dizendo quais já têm
 * resposta.
 *
 * **Cada escolha vai ao servidor na hora** (regra 80, item 6), pela fila de `fila-de-respostas.ts`. A tela diz "Resposta
 * salva" só quando o servidor confirmou; quando não consegue salvar, diz, mantém a escolha marcada e tenta de novo
 * sozinha. Este componente não observa a aba: na prova em foco, quem conta a saída é `ProvaEmFoco` (D70), e só durante a prova (regra 70, item 7).
 */
export function Respondendo({ emProva = false, prova, fila, estadoDaFila, gravador, textos, focoDepoisDeEnviar, aoEntregar }: PropsDeQuemResponde) {
  const cliente = useQueryClient()
  // A posição, a partir de 1, da questão que o aluno vê. Com a prova embaralhada ela não é o `numero` da questão: o `numero` é o original, e é ele que a fila, o servidor e a correção usam.
  const [atual, definirAtual] = useState(1)
  const [confirmando, definirConfirmando] = useState(false)
  // Trocar de questão leva o foco ao enunciado dela: o leitor de tela lê "Questão N: …", e o "Próxima" que fica desligado
  // na última questão não deixa o foco cair no `body`. Só quando o aluno troca: ao abrir a atividade o foco não se move.
  const enunciado = useRef<HTMLHeadingElement>(null)
  const trocou = useRef(false)
  function irParaQuestao(alvo: number): void {
    trocou.current = true
    definirAtual(alvo)
  }
  const discursivas = prova.discursivas ?? []
  const total = prova.questoes.length + discursivas.length
  // Na prova em tela de foco com discursiva, a página não rola a partir de 1024 px: o cartão ocupa o que sobra da janela, e o enunciado e a rubrica rolam por dentro.
  const contida = emProva && discursivas.length > 0
  const posicao = questaoValida(atual, total)
  const questao = prova.questoes[posicao - 1]
  // O item depois das objetivas é uma discursiva: o `numero` dela é a própria posição.
  const discursiva = questao === undefined ? discursivas[posicao - prova.questoes.length - 1] : undefined
  const numero = questao?.numero ?? discursiva?.numero ?? posicao
  const salvas = respostasSalvas(prova)
  const contagem = countRespostas(prova, estadoDaFila, contagemDosTextos(discursivas, textos))
  const marca = marcaDaQuestao(numero, salvas, estadoDaFila)
  const marcada = alternativaMarcada(numero, salvas, estadoDaFila)
  const impedimento = impedimentoDoEnvio(contagem)
  const ampliada = prova.adaptacao?.tipos.includes('fonte_ampliada') === true
  const provaId = prova.atividadeAplicadaId
  useEffect(() => {
    if (!trocou.current) return
    trocou.current = false
    enunciado.current?.focus()
  }, [posicao])
  // Ao entrar na prova em tela de foco, o foco vai ao enunciado da primeira questão (regra 50, item 11).
  useEffect(() => {
    if (emProva) enunciado.current?.focus()
  }, [emProva])

  const envio = useMutation({
    mutationFn: () => sendAtividade(provaId),
    onSuccess: (enviada) => {
      // Antes de a leitura da prova ganhar `enviadaEm` e esta fase sair do ar: a tela nunca passa pelo "enviada" sem saber que foi agora.
      aoEntregar()
      cliente.setQueryData<ProvaResponse>(provaQueryKey(provaId), (lida) => (lida === undefined ? lida : { ...lida, enviadaEm: enviada.enviadaEm }))
      void cliente.invalidateQueries({ queryKey: MINHAS_ATIVIDADES_QUERY_KEY })
      definirConfirmando(false)
    },
    onError: (erro) => {
      // A professora encerrou enquanto o diálogo estava aberto: a tela relê a atividade e mostra o que ficou.
      if (!(erro instanceof ApiError) || erro.codigo !== ErrorCode.ATIVIDADE_ENCERRADA) return
      definirConfirmando(false)
      void cliente.invalidateQueries({ queryKey: provaQueryKey(provaId) })
    },
  })

  if (questao === undefined && discursiva === undefined) return null

  return (
    <>
      {prova.avaliativa && !emProva && <Banner>{AVISO_DA_AVALIACAO}</Banner>}

      {/* Onde estou: o número em texto e uma marca por questão. Sem barra que enche para comemorar (D59). */}
      <nav aria-label="Questões" className="flex min-w-0 flex-col gap-3">
        <p className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="text-base font-semibold text-tinta">
            Questão {posicao} de {total}
          </span>
          <span className="text-sm text-sutil">{textoDasRespondidas(contagem)} com resposta</span>
        </p>
        <ol className="flex min-w-0 flex-wrap gap-1.5">
          {prova.questoes.map((item, indice) => {
            const marcaDoItem = marcaDaQuestao(item.numero, salvas, estadoDaFila)
            const aberta = indice + 1 === posicao
            return (
              <li key={item.numero}>
                <button
                  type="button"
                  onClick={() => irParaQuestao(indice + 1)}
                  aria-label={rotuloNoMapa(indice + 1, marcaDoItem)}
                  {...(aberta ? { 'aria-current': 'step' as const } : {})}
                  data-marca={marcaDoItem}
                  className={`relative grid size-11 place-items-center rounded-controle border text-base font-medium ${aberta ? 'border-noite bg-noite text-sobre-grafite' : CLASSES_DO_MAPA[marcaDoItem]}`}
                >
                  {indice + 1}
                  {marcaDoItem === 'salva' && <Check aria-hidden="true" size={12} strokeWidth={3} className="absolute top-0.5 right-0.5" />}
                  {marcaDoItem === 'nao_salva' && <CircleAlert aria-hidden="true" size={12} strokeWidth={2.4} className="absolute top-0.5 right-0.5" />}
                </button>
              </li>
            )
          })}
          {discursivas.map((item, indice) => {
            const posicaoDoItem = prova.questoes.length + indice + 1
            const marcaDoItem = marcaDoTexto(textos[item.numero])
            const aberta = posicaoDoItem === posicao
            return (
              <li key={item.numero}>
                <button
                  type="button"
                  onClick={() => irParaQuestao(posicaoDoItem)}
                  aria-label={rotuloNoMapa(posicaoDoItem, marcaDoItem)}
                  {...(aberta ? { 'aria-current': 'step' as const } : {})}
                  data-marca={marcaDoItem}
                  className={`relative grid size-11 place-items-center rounded-controle border text-base font-medium ${aberta ? 'border-noite bg-noite text-sobre-grafite' : CLASSES_DO_MAPA[marcaDoItem]}`}
                >
                  {posicaoDoItem}
                  {marcaDoItem === 'salva' && <Check aria-hidden="true" size={12} strokeWidth={3} className="absolute top-0.5 right-0.5" />}
                  {marcaDoItem === 'nao_salva' && <CircleAlert aria-hidden="true" size={12} strokeWidth={2.4} className="absolute top-0.5 right-0.5" />}
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <Card className={`flex flex-col gap-4 ${contida ? 'lg:min-h-0 lg:flex-1' : ''}`}>
        {discursiva !== undefined ? (
          <RespostaDiscursiva key={posicao} discursiva={discursiva} posicao={posicao} item={textos[discursiva.numero]} texto={textoDaDiscursiva(discursiva, textos)} gravador={gravador} emProva={emProva} ampliada={ampliada} enunciadoRef={enunciado} contida={contida} />
        ) : (
          questao !== undefined && (
            <>
              <h2 ref={enunciado} tabIndex={-1} className={`min-w-0 rounded-controle leading-relaxed font-normal break-words whitespace-pre-wrap text-tinta ${ampliada ? 'text-2xl' : 'text-[1.0625rem]'}`}>
                <span className="sr-only">Questão {posicao}: </span>
                {questao.enunciado}
              </h2>
              {/* A `key` pela questão: outra questão é outro grupo de rádio, e o foco não fica na alternativa da anterior. */}
              <fieldset key={posicao} className="flex min-w-0 flex-col gap-2">
                <legend className="sr-only">Alternativas da questão {posicao}</legend>
                {questao.alternativas.map((texto, indice) => {
                  // A identidade da alternativa no contrato é o índice original, e a prova pode chegar embaralhada: `alternativas` vem na ordem da tela, e `ordemDasAlternativas[indice]` é o índice original
                  // da que está na posição `indice`. É esse que se marca e que a fila manda, e nunca a posição da tela.
                  const original = alternativaOriginal(questao, indice)
                  const escolhida = marcada === original
                  return (
                    <label
                      key={indice}
                      data-alternativa={indice}
                      className={`flex min-h-14 min-w-0 cursor-pointer items-start gap-3 rounded-controle border p-3 ${escolhida ? 'border-noite bg-realce-suave' : 'border-borda-campo bg-superficie hover:bg-realce-suave'}`}
                    >
                      <input type="radio" name={`questao-${String(posicao)}`} value={indice} checked={escolhida} onChange={() => fila.escolher(numero, original)} className="mt-1 size-5 shrink-0 accent-noite" />
                      <span className={`min-w-0 break-words text-tinta ${ampliada ? 'text-xl' : 'text-base'}`}>
                        <span className="font-semibold">{letraDaAlternativa(indice)}.</span> {texto}
                      </span>
                    </label>
                  )
                })}
              </fieldset>

              {/* A ajuda é desta questão: fica no cartão dela, na linha do estado da resposta. Em avaliação o Tutor está pausado para a turma, e a tela não oferece um caminho que só levaria ao aviso. */}
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3">
                {/* Sempre na tela, mesmo vazia: é uma região de status, e o leitor de tela anuncia o que entra nela. */}
                {/* Na prova em tela de foco quem anuncia "Salvando…" e "Salvo" é a faixa do topo (`ProvaEmFoco`): dois avisos do mesmo fato, um em cada região, leriam duas vezes. */}
                <div {...(emProva ? {} : { role: 'status' })} data-resposta={marca} className="flex min-h-6 min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-base">
                  {marca === 'salva' && (
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-ok">
                      <Check aria-hidden="true" size={18} strokeWidth={2.4} className="shrink-0" />
                      {TEXTO_DA_MARCA.salva}
                    </span>
                  )}
                  {marca === 'salvando' && <span className="text-sutil">{TEXTO_DA_MARCA.salvando}</span>}
                  {marca === 'nao_salva' && estadoDaFila.falha === 'passageira' && <span className="min-w-0 break-words text-erro">{TEXTO_DA_MARCA.nao_salva}</span>}
                  {marca === 'nao_salva' && estadoDaFila.falha === 'recusada' && <span className="min-w-0 break-words text-erro">Não foi possível salvar esta resposta. Chame quem dá a aula.</span>}
                  {alteradaEmOutraJanela(estadoDaFila, numero) && <span className="min-w-0 break-words text-apoio">{AVISO_DE_OUTRA_JANELA}</span>}
                </div>
                {!prova.avaliativa && !emProva && (
                  <Link to={caminhoDoTutorNaAtividade(provaId, numero)} className={`${SECONDARY_LINK_CLASSES} gap-2`}>
                    <MessageCircleQuestion aria-hidden="true" size={18} className="shrink-0" />
                    Pedir ajuda ao Tutor nesta questão
                  </Link>
                )}
              </div>
              {marca === 'nao_salva' && estadoDaFila.falha === 'passageira' && (
                <Button variante="secundario" onClick={fila.tryAgora} className="self-start">
                  Tentar salvar agora
                </Button>
              )}
            </>
          )
        )}
      </Card>

      {/* No celular (`contents`) os três blocos são filhos da coluna: as ações, o ponto de parada e a barra presa embaixo, como na 6.1.
          A partir de 768 px é uma linha só: "Enviar a atividade", o ponto de parada e "Anterior" e "Próxima", que deixam de ser presas: presa,
          a barra cobria "Enviar a atividade" e o ponto de parada na janela do Chromebook (RF20), e a tela de trabalho tem de caber nela. */}
      <div className="contents md:flex md:flex-wrap md:items-center md:gap-x-4 md:gap-y-3">
        <div className="flex min-w-0 justify-end border-t border-linha pt-4 md:justify-start md:border-t-0 md:pt-0">
          <Button
            variante="oficial"
            onClick={() => {
              // O texto que o servidor ainda não confirmou sai agora, sem esperar a pausa: o diálogo diz se algo ainda não chegou.
              gravador.flushTodos()
              definirConfirmando(true)
            }}
          >
            {emProva ? 'Enviar a prova' : 'Enviar a atividade'}
          </Button>
        </div>
        {/* O ponto de parada, dito: sair não custa nada, e voltar é do mesmo tamanho (D59). Sempre à vista: em janela larga, no vão entre "Enviar" e a navegação. */}
        <p className="text-sm text-sutil md:min-w-56 md:flex-1">
          {emProva ? `Para sair, use ${TEXTO_DE_SAIR_DA_PROVA}. O tempo continua.` : 'Pode parar quando quiser. O que você respondeu fica guardado, e dá para continuar depois.'}
        </p>

        {/* Presa embaixo no celular: "Anterior" e "Próxima" ficam à mão enquanto a questão rola. */}
        <StickyFooter rotulo="Trocar de questão" className="md:static md:border-t-0 md:py-0">
          <div className="flex w-full min-w-0 items-center justify-between gap-3">
            <Button variante="secundario" disabled={posicao === 1} onClick={() => irParaQuestao(posicao - 1)}>
              <ArrowLeft aria-hidden="true" size={18} className="shrink-0" />
              Anterior
            </Button>
            <Button variante="secundario" disabled={posicao === total} onClick={() => irParaQuestao(posicao + 1)}>
              Próxima
              <ArrowRight aria-hidden="true" size={18} className="shrink-0" />
            </Button>
          </div>
        </StickyFooter>
      </div>

      {confirmando && (
        <ConfirmDialog
          titulo={emProva ? 'Enviar a prova?' : 'Enviar a atividade?'}
          familia="oficial"
          resumo={[
            { rotulo: emProva ? 'Prova' : 'Atividade', valor: prova.titulo },
            { rotulo: 'Com resposta', valor: textoDasRespondidas(contagem) },
            { rotulo: 'Em branco', valor: textoDasEmBranco(contagem.emBranco) },
          ]}
          efeito="Depois de enviar, não dá para mudar as respostas. Quem dá a aula revisa a correção antes de você ver o resultado."
          {...(impedimento !== undefined
            ? { aviso: impedimento }
            : contagem.emBranco > 0
              ? { aviso: `${textoDasEmBranco(contagem.emBranco)}. Dá para voltar e responder antes de enviar.` }
              : {})}
          rotuloDeConfirmar={emProva ? 'Enviar a prova' : 'Enviar a atividade'}
          rotuloConfirmando="Enviando…"
          rotuloDeCancelar="Continuar respondendo"
          aoConfirmar={() => envio.mutate()}
          aoFechar={() => {
            definirConfirmando(false)
            envio.reset()
          }}
          confirmando={envio.isPending}
          impedido={impedimento !== undefined}
          {...(envio.isError ? { falha: emProva ? textoDoEnvioQueFalhou(envio.error) : errorMessage(envio.error) } : {})}
          focoDeReserva={focoDepoisDeEnviar}
        />
      )}
    </>
  )
}

/** O que a questão que não foi acertada diz de si: a que a professora anulou no papel conta como erro e não é "em branco" (RF17); o branco e a errada são os de sempre. */
function rotuloDaQuestaoErrada(questao: Pick<MeuDiagnosticoResponse['questoes'][number], 'alternativa' | 'anulada'>): string {
  if (questao.anulada === true) return ROTULO_DA_ANULADA
  return questao.alternativa === null ? 'Ficou em branco' : 'Para rever'
}

/**
 * O bloco que a assinatura da IA assina: a **correção de objetiva** (o resumo de acerto, os acertos por habilidade e a lista questão por questão), com quem aprovou. A parte discursiva fica **fora** dele, com a assinatura da professora (RF17).
 * A lista rola por dentro a partir de 1024 px (`rolaPorDentro`), a menos que a atividade seja mista: ali o resultado inteiro rola numa região só (`mista`), e a lista não tem limite próprio.
 */
function CorrecaoDeObjetiva({ diagnostico, prova, rolaPorDentro, mista }: { diagnostico: MeuDiagnosticoResponse; prova: ProvaResponse; rolaPorDentro: boolean; mista: boolean }) {
  return (
    <div data-correcao-de-objetiva="" className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 flex-col items-start gap-2">
          <AgentSignature funcao="correcao_de_objetiva" />
          <ApprovalLine aprovacao={{ estado: 'aprovada', por: diagnostico.aprovadoPor?.nome ?? QUEM_DAVA_AULA, quando: diagnostico.aprovadoEm }} verbo="Correção aprovada por" />
        </div>
        <p className="text-base text-tinta">Você acertou {textoDoAcerto(diagnostico.acertos, diagnostico.total)}.</p>

        {diagnostico.porHabilidade.length > 0 && (
          <section aria-labelledby="titulo-por-habilidade" className="flex min-w-0 flex-col gap-3">
            <h3 id="titulo-por-habilidade" className="text-base font-semibold text-tinta">
              Acertos por habilidade
            </h3>
            {diagnostico.porHabilidade.map((item) => (
              <ProgressBar key={item.habilidade?.codigo ?? 'sem-habilidade'} rotulo={item.habilidade?.descricao ?? ROTULO_SEM_HABILIDADE} valor={item.acertos} maximo={item.total} texto={textoDoAcerto(item.acertos, item.total)} {...(item.habilidade === null ? { detalhe: EXPLICACAO_SEM_HABILIDADE } : {})} />
            ))}
          </section>
        )}
      </div>

      <section aria-labelledby="titulo-por-questao" className="flex min-w-0 flex-col gap-3">
        <h3 id="titulo-por-questao" className="text-base font-semibold text-tinta">
          Questão por questão
        </h3>
        <div {...(rolaPorDentro ? { role: 'group', 'aria-label': 'Questões corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${mista ? '' : LISTA_QUE_ROLA}`}>
          <ol className="flex min-w-0 flex-col gap-3">
            {/* Na ordem e com o número que o aluno viu na prova: a questão do diagnóstico leva o `numero` original, e as alternativas, o índice original (a prova pode ter chegado embaralhada). */}
            {[...diagnostico.questoes]
              .sort((a, b) => posicaoDaQuestao(prova, a.numero) - posicaoDaQuestao(prova, b.numero))
              .map((questao) => {
                const daProva = questaoPorNumero(prova, questao.numero)
                const comTexto = (original: number): string => alternativaComTexto(daProva, original)
                return (
                  <li key={questao.numero} data-questao-corrigida={questao.correta ? 'certa' : 'outra'} className="flex min-w-0 flex-col items-start gap-1.5 rounded-controle border border-linha p-3">
                    <p className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="font-semibold text-tinta">Questão {posicaoDaQuestao(prova, questao.numero)}</span>
                      {questao.correta ? <StatusBadge familia="ok">Você acertou</StatusBadge> : <StatusBadge familia="info">{rotuloDaQuestaoErrada(questao)}</StatusBadge>}
                    </p>
                    {questao.alternativa !== null && <p className="min-w-0 break-words text-apoio">Você marcou: {comTexto(questao.alternativa)}</p>}
                    {!questao.correta && <p className="min-w-0 break-words text-apoio">A resposta é: {comTexto(questao.gabarito)}</p>}
                    <p className="min-w-0 break-words text-tinta">
                      {/* Onde um professor corrigiu o gabarito, a explicação da IA foi escrita para o anterior e não vem: no lugar dela, o aviso. A citação (D6) fica. */}
                      {questao.explicacao ?? textoDoGabaritoCorrigido(questao.gabaritoCorrigidoEm)} <CitationChip citacao={questao.citacao} materiais={SEM_TITULOS} />
                    </p>
                    {daProva !== undefined && <Contestar atividadeAplicadaId={prova.atividadeAplicadaId} posicao={posicaoDaQuestao(prova, questao.numero)} questao={questao} daProva={daProva} />}
                  </li>
                )
              })}
          </ol>
        </div>
      </section>
    </div>
  )
}

/**
 * O diagnóstico do próprio aluno, **que só existe depois de a professora aprovar a correção** (regra 70, item 3): os
 * acertos por habilidade e questão por questão, em contagem. **Sem nota, sem conceito, sem percentual e sem comparação
 * com ninguém** (D46; regra 50, item 9). A correção de objetiva leva a assinatura da função que corrigiu, com o selo "IA", e quem aprovou. **As discursivas e a redação** (15.0; RF17) ficam fora desse bloco, em `ResultadoDaDiscursiva`, com o nome da
 * pessoa que corrigiu: a IA não escreveu nada ali (D55). Sem objetiva (`total = 0`) o bloco da IA não existe.
 */
function Diagnostico({ diagnostico, prova }: { diagnostico: MeuDiagnosticoResponse; prova: ProvaResponse }) {
  // A lista questão por questão é o que cresce com a atividade: a partir de 1024 px, na segunda coluna, ela rola por dentro, para o
  // resultado caber na janela do Chromebook (RF20), e ganha nome e foco para rolar pelo teclado (um nome só dele: o da seção é o do título). Abaixo disso rola a página, e não há o que focar nem o que nomear.
  const listaRola = useMediaQuery(MEDIA_LG)
  // O resumo de acerto, a assinatura da correção por IA e a lista por questão são das **objetivas**: sem nenhuma (`total = 0`, a redação) a IA não corrigiu nada, e a tela não diz que corrigiu (D55; discursiva-e-redacao, 15.0).
  const comObjetivas = hasResumoDeAcerto(diagnostico)
  const discursivas = diagnostico.discursivas ?? []
  // Na mista (objetivas e discursivas) o resultado rola numa região só; nos outros casos, cada lista rola por dentro, como sempre (a objetiva) ou como a da redação.
  const mista = comObjetivas && discursivas.length > 0
  return (
    <Card titulo="Seu resultado" className="flex flex-col gap-4">
      <div {...(listaRola && mista ? { role: 'group', 'aria-label': 'Objetivas e discursivas', tabIndex: 0 } : {})} className={`flex min-w-0 flex-col gap-4 ${mista ? RESULTADO_QUE_ROLA : ''}`}>
        {comObjetivas && <CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={listaRola && !mista} mista={mista} />}
        <ResultadoDaDiscursiva discursivas={discursivas} rolaSozinha={!mista} />
      </div>
    </Card>
  )
}

interface PropsDoFim {
  readonly prova: ProvaResponse
  /** O que a porta leu: o modo e a janela. No papel, o cartão do fim diz "Prova no papel · <dia>" no lugar de "Você respondeu" e "Enviada em". */
  readonly porta: PortaDaProva
  readonly estadoDaFila: EstadoDaFila
  readonly textos: EstadoDosTextos
  /** O envio foi confirmado nesta tela, nesta abertura (estado de tela, `comemoracaoNaTela`). */
  readonly entregueAgora: boolean
}

/**
 * O cartão do fim da atividade: no papel, "Prova no papel · <dia>" e que não dá mais para mudar; na online, quando foi enviada e quantas o aluno respondeu.
 * As escolhas que o servidor não confirmou, e que o aluno precisa saber que se perderam, entram aqui também.
 */
function CartaoDoFim({ prova, porta, estadoDaFila, textos }: Omit<PropsDoFim, 'entregueAgora'>) {
  const noPapel = porta.modo === 'papel_foto'
  const contagem = countRespostas(prova, { ...estadoDaFila, pendentes: [] }, contagemDosTextos(prova.discursivas, textos))
  const perdidas = [avisoDeEscolhasPerdidas(estadoDaFila, (numero) => posicaoDaQuestao(prova, numero)), avisoDeTextosPerdidos(textos)].filter((aviso) => aviso !== undefined).join(' ') || undefined
  const titulo = noPapel ? tituloDoCartaoDoPapel(porta.janela, prova.discursivas ?? []) : prova.enviadaEm === null ? 'Quem dá a aula encerrou esta atividade' : 'Atividade enviada'
  return (
    <Card titulo={titulo} className="flex flex-col gap-2">
      {noPapel ? (
        <p className="break-words text-apoio">{TEXTO_DO_PAPEL_JA_CORRIGIDO}</p>
      ) : (
        <p className="break-words text-apoio">
          {prova.enviadaEm === null ? '' : `Enviada em ${formatDayAndTime(prova.enviadaEm)}. `}
          Você respondeu {textoDasRespondidas(contagem)}. Não dá mais para mudar as respostas.
        </p>
      )}
      {perdidas !== undefined && (
        <p role="alert" className="rounded-controle bg-erro-cx p-3 break-words text-erro">
          {perdidas}
        </p>
      )}
    </Card>
  )
}

/**
 * A atividade que não recebe mais resposta: enviada pelo aluno, ou encerrada pela professora. A tela **não deixa mudar
 * nada**, e do resultado diz só o que já pode ser dito: enquanto a correção não foi aprovada, que ela vai ser revista.
 */
function SemMaisRespostas({ prova, porta, estadoDaFila, textos, entregueAgora }: PropsDoFim) {
  const noPapel = porta.modo === 'papel_foto'
  const fase = noPapel ? 'encerrada' : faseDaAtividade(prova)
  const diagnostico = useQuery(meuDiagnosticoQueryOptions(prova.atividadeAplicadaId))
  const resultado = resultadoNaTela(fase, diagnostico)

  return (
    <>
      {comemoracaoNaTela(entregueAgora, prova, resultado) && (
        <Card className="flex flex-col items-center gap-4">
          <Comemoracao agente="tutor">{FALA_DA_ENTREGA}</Comemoracao>
          <Link to={ALUNO_ROUTES.atividades} className={SECONDARY_LINK_CLASSES}>
            {ROTULO_DE_VOLTAR_AS_TAREFAS}
          </Link>
        </Card>
      )}
      <CartaoDoFim prova={prova} porta={porta} estadoDaFila={estadoDaFila} textos={textos} />

      {resultado.tipo === 'carregando' && <LoadingState rotulo="Procurando o resultado…" />}
      {resultado.tipo === 'aguardando' && (
        <div data-resultado="aguardando">
          <Banner>{`${TEXTO_DA_ESPERA_PELA_CORRECAO} O resultado aparece aqui depois que ela aprovar.`}</Banner>
        </div>
      )}
      {resultado.tipo === 'erro' && <ErrorState erro={resultado.erro} tentando={diagnostico.isFetching} aoTentarDeNovo={() => void diagnostico.refetch({ cancelRefetch: false })} />}
      {resultado.tipo === 'pronto' && <Diagnostico diagnostico={resultado.diagnostico} prova={prova} />}
    </>
  )
}

/** Os três estados de antes de haver atividade na tela: carregando, a que não existe para este aluno e o erro com "Tentar de novo". */
function SemAtividade({ prova }: { prova: UseQueryResult<ProvaResponse, Error> }) {
  const naoEncontrada = prova.error instanceof ApiError && prova.error.codigo === ErrorCode.NAO_ENCONTRADO
  return (
    <Page titulo="Atividade" antes={<VoltarParaTarefas />} largura="leitura">
      {prova.isPending ? (
        <LoadingState rotulo="Carregando a atividade…" />
      ) : naoEncontrada ? (
        <EmptyState titulo="Esta atividade não está disponível" descricao="Ela pode ser de outra turma, ou o endereço está errado. As tarefas da sua turma estão em Tarefas." />
      ) : (
        <ErrorState erro={prova.error} tentando={prova.isFetching} aoTentarDeNovo={() => void prova.refetch({ cancelRefetch: false })} />
      )}
    </Page>
  )
}

/**
 * Uma atividade aberta pelo aluno (MVP, A3): respondendo, uma questão por vez; depois de enviada ou encerrada, o que
 * ficou e, **só depois de a professora aprovar a correção**, o diagnóstico por habilidade. Os quatro estados: carregando,
 * a atividade que não existe para este aluno (igual à de outra turma: regra 10, item 6), o erro com "Tentar de novo" e a
 * atividade.
 *
 * É tela de objeto: o título é o nome da atividade, e aparece.
 */
export default function Atividade({ atividadeAplicadaId, porta }: { atividadeAplicadaId: string; porta: PortaDaProva }) {
  const cliente = useQueryClient()
  const prova = useQuery(provaQueryOptions(atividadeAplicadaId, porta))
  const fila = filaDaAtividade(cliente, atividadeAplicadaId)
  const estadoDaFila = useSyncExternalStore(fila.assinar, fila.read)
  const { gravador, textos } = useGravadorDaProva(atividadeAplicadaId, prova.data?.discursivas)
  // Quem é o aluno da sessão, lido do cache (a casca é quem busca o `/v1/eu`): `enabled: false` assina sem buscar de novo.
  const alunoDaSessao = useQuery({ ...euQueryOptions, enabled: false }).data?.usuarioId
  // As escolhas que o servidor ainda não confirmou e ficaram no espelho (o F5, a sessão vencida) voltam e saem, só com o mesmo aluno.
  useEffect(() => {
    fila.hidratar()
  }, [alunoDaSessao, fila])
  const topo = useRef<HTMLDivElement>(null)
  // O envio confirmado nesta tela, e só nela: estado de tela, sem `localStorage`, URL nem cache. A `key` da rota (`routes.tsx`) a zera ao trocar de tarefa.
  const [entregueAgora, definirEntregueAgora] = useState(false)
  usePageTitle(prova.data?.titulo ?? 'Atividade')

  // O que o servidor tem de mais novo que esta janela (uma leitura da prova, ou o que o `PUT` que perdeu devolveu) é adotado.
  const respostasLidas = prova.data?.respostas
  useEffect(() => {
    if (respostasLidas !== undefined) fila.adotar(respostasLidas)
  }, [respostasLidas, fila])

  // O servidor recusou uma resposta porque a atividade foi encerrada: a tela relê a atividade, que agora diz isso.
  const encerradaNoServidor = estadoDaFila.falha === 'encerrada'
  useEffect(() => {
    if (encerradaNoServidor) void cliente.invalidateQueries({ queryKey: provaQueryKey(atividadeAplicadaId) })
  }, [encerradaNoServidor, cliente, atividadeAplicadaId])

  if (prova.data === undefined) return <SemAtividade prova={prova} />

  const dados = prova.data
  return (
    <Page titulo={dados.titulo} objeto antes={<VoltarParaTarefas />} largura="leitura">
      {/* Quem recebe o foco quando o botão de enviar some: sem isto ele cairia no `body` (regra 50, item 11). */}
      <div ref={topo} tabIndex={-1} className="flex min-w-0 flex-col gap-4">
        {/* No papel nada se responde na tela, nem com a atividade ainda "aberta" na leitura: só o resultado. */}
        {porta.modo !== 'papel_foto' && faseDaAtividade(dados) === 'respondendo' ? (
          <Respondendo prova={dados} fila={fila} estadoDaFila={estadoDaFila} gravador={gravador} textos={textos} focoDepoisDeEnviar={() => topo.current?.focus()} aoEntregar={() => definirEntregueAgora(true)} />
        ) : (
          <SemMaisRespostas prova={dados} porta={porta} estadoDaFila={estadoDaFila} textos={textos} entregueAgora={entregueAgora} />
        )}
      </div>
    </Page>
  )
}
