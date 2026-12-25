import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { emCurso } from '../../../api/ciclo-de-execucao'
import { euQueryOptions } from '../../../api/eu'
import { useExecutionLifecycle } from '../../../api/execucoes'
import { useTabStore } from '../../../api/tab-store'
import { timeQueryOptions, funcaoSuspensa } from '../assistente/api/time'
import { meusVinculosQueryOptions } from '../comum/api/vinculos'
import { PROFESSOR_ROUTES } from '../../../paths'
import { LoadingState, ErrorState, EmptyState } from '../../../components/states/index'
import { AgentSignature } from '../../../components/ui/ai/AgentSignature'
import { Alert } from '../../../components/ui/Alert'
import { Page } from '../../../components/ui/Page'
import { usePageTitle } from '../../../document-title'
import { AvisoDeIA, AvisoDeSuspensao } from '../comum/avisos'
import { CaixaDoAssistente } from '../assistente/CaixaDoAssistente'
import { cartaoDaConversa, cicloDaConversa, pedidoQueConta, recusadoJaMexido, CONTEXTO_ESCOLHIDO, CONVERSA_APAGADA, CONVERSA_NOVA, FOCAR_A_CAIXA, TEXTO_PARA_O_INICIO, useEnvioDaConversa, type PedidoDaConversa } from '../assistente/memoria-do-professor'
import { saudacao } from './saudacao'
import { turmaEscolhida, turmasDaProfessora } from '../comum/turmas-da-professora'

/** O pedido do Início abre uma conversa nova: o anterior ainda sem resposta não o segura e sai da tela. Se a API o aceitar, ele fica na conversa dele. */
function usePedidoDoInicio() {
  const lugar = cicloDaConversa(CONVERSA_NOVA)
  const { ciclo, start } = useExecutionLifecycle(lugar, useEnvioDaConversa())
  const startConversaNova = (pedido: PedidoDaConversa): boolean => {
    lugar.guardar(undefined)
    return start(pedido)
  }
  return { ciclo, start: startConversaNova }
}

/** Quem veio de uma conversa que não existe, ou fechou o cartão dela, continua na caixa (regra 50, item 11). */
function useFocoNaCaixa(temCaixa: boolean) {
  const caixa = useRef<HTMLDivElement>(null)
  // A marca é desta chegada: sai da memória já, e sem caixa (sem turma confirmada) não sobra para a visita seguinte.
  const pedido = useRef(FOCAR_A_CAIXA.read() !== undefined)
  useEffect(() => FOCAR_A_CAIXA.guardar(undefined), [])
  // Sem caixa a referência é vazia, e nada acontece; quando ela aparece, o efeito roda de novo.
  useEffect(() => {
    if (pedido.current) caixa.current?.querySelector('textarea')?.focus()
  }, [temCaixa])
  return caixa
}

/** O que a conversa deixou para esta chegada: o aviso de que foi apagada e o pedido recusado pelo ano. Sai da memória já. */
function useChegadaDaConversa() {
  const [chegada] = useState(() => ({ apagada: CONVERSA_APAGADA.read() === true, texto: TEXTO_PARA_O_INICIO.read() }))
  // O texto do aviso entra depois de a região existir, para o leitor de tela o anunciar.
  const [avisar, definirAvisar] = useState(false)
  useEffect(() => {
    CONVERSA_APAGADA.guardar(undefined)
    TEXTO_PARA_O_INICIO.guardar(undefined)
    if (!chegada.apagada) return
    const depois = setTimeout(() => definirAvisar(true))
    return () => clearTimeout(depois)
  }, [chegada])
  return { avisar, texto: chegada.texto }
}

/**
 * A Home do professor, "Início" (D73, D80; `docs/interface.md` 11.5): o Assistente de ensino se apresenta — a onça, a
 * função e o selo "IA" (regra 70, item 4a) —, a saudação pela hora, a caixa de pedido e um atalho por ferramenta. **O que
 * espera a professora não está aqui: está no sino** (`SinoDoProfessor`), em toda tela; a Home não lê entrega nenhuma.
 * Não há enfeite no lugar, nem pílula da aula (a linha do dia nasce com a grade, F8), nem anexo ou busca na web (F7).
 *
 * É uma tela de conversa: o `h1` só para o leitor de tela, e o grupo inteiro a **um terço da altura livre**, com o dobro
 * de espaço embaixo do que em cima.
 *
 * Na caixa, o contexto é a **turma e a disciplina** (das turmas com vínculo confirmado dela), e embaixo ficam os atalhos
 * (`AtalhosDeFerramenta`). Enviar abre uma conversa nova, em `/conversa` até o `202` dar o endereço dela:
 * - o pedido escrito vai sempre ao Assistente, que responde ou pergunta se ela quer a ferramenta (D18);
 * - o atalho da atividade ou do plano abre o cartão da ferramenta já na conversa, com a turma e, como tema, o que está na
 *   caixa, e nenhum pedido é gasto perguntando o que ela já disse;
 * - o atalho da **Adaptação** abre o cartão dela direto, e **nunca recebe o que foi escrito na caixa** (D35, D67).
 *
 * Os quatro estados são os das turmas dela: carregando, erro, vazio (o que falta, e onde resolver) e com dado.
 */
export default function Home() {
  usePageTitle('Início')
  const [, navegar] = useLocation()
  const eu = useQuery(euQueryOptions)
  const vinculos = useInfiniteQuery(meusVinculosQueryOptions)
  const time = useQuery(timeQueryOptions)
  const contexto = useTabStore(CONTEXTO_ESCOLHIDO)
  const { ciclo, start } = usePedidoDoInicio()
  const cartao = useTabStore(cartaoDaConversa(CONVERSA_NOVA))
  // Ao vivo: na primeira tecla no recusado, `/conversa` deixa de ter o que mostrar, e o link para lá sai.
  const mexida = useTabStore(recusadoJaMexido(CONVERSA_NOVA))
  const haAQueVoltar = pedidoQueConta(ciclo, mexida) !== undefined || cartao !== undefined
  // A hora de quando a tela abriu: a saudação não muda com a professora olhando para ela.
  const [agora] = useState(() => new Date())

  const turmas = turmasDaProfessora(vinculos.data?.pages.flatMap((pagina) => pagina.itens) ?? [])
  const turma = turmaEscolhida(turmas, contexto)
  const suspensa = funcaoSuspensa(time.data, 'conversa_e_ferramentas')
  const adaptacaoSuspensa = funcaoSuspensa(time.data, 'adaptacao')
  const respondendo = emCurso(ciclo)
  const caixa = useFocoNaCaixa(turma !== undefined)
  const chegada = useChegadaDaConversa()

  return (
    <Page titulo="Início" largura="conversa" tituloSoParaLeitor>
      {/* Uma coluna de três linhas, 1fr · auto · 2fr: o grupo fica na do meio, a um terço da altura livre. O piso é a janela
          menos a casca (barra de cima, margens e a barra de baixo do celular), e a tela cresce além dele se o grupo pedir. */}
      <div className="grid min-h-[calc(100dvh-14rem)] min-w-0 grid-rows-[1fr_auto_2fr] md:min-h-[calc(100dvh-9rem)]">
        <div data-grupo-do-inicio="" className="row-start-2 flex min-w-0 flex-col gap-6 pb-4">
          <div role="status" className="empty:hidden">
            {chegada.avisar && <Alert tom="certo">Conversa apagada.</Alert>}
          </div>

          <div className="flex min-w-0 flex-col items-center gap-3 text-center">
            <AgentSignature agente="assistente_de_ensino" tamanho={40} />
            <div className="min-w-0">
              <p className="text-[28px] leading-tight break-words text-tinta">{saudacao(eu.data?.nome, agora)}</p>
              <p className="mt-1 text-lg text-sutil">O que vamos preparar hoje?</p>
            </div>
          </div>

          {vinculos.isPending && <LoadingState rotulo="Carregando as suas turmas…" />}
          {vinculos.isError && <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />}
          {vinculos.data !== undefined && turma === undefined && (
            <EmptyState
              titulo="Falta uma turma confirmada"
              descricao="O Assistente trabalha a partir do material de uma turma e de uma disciplina suas. Confirme as suas turmas em Turmas; se nenhuma aparece lá, quem aloca é a coordenação."
              acao={{ rotulo: 'Ir para Turmas', aoAcionar: () => navegar(PROFESSOR_ROUTES.turmas) }}
            />
          )}

          {turma !== undefined && (
            <div ref={caixa} className="flex min-w-0 flex-col gap-3">
              {suspensa && <AvisoDeSuspensao funcao="conversa_e_ferramentas" />}
              {adaptacaoSuspensa && <AvisoDeSuspensao funcao="adaptacao" />}
              <CaixaDoAssistente
                turmas={turmas}
                turma={turma}
                conversa={CONVERSA_NOVA}
                start={start}
                respondendo={false}
                desligada={suspensa}
                textoInicial={chegada.texto}
                depois={() => navegar(PROFESSOR_ROUTES.conversa)}
                semMenu
                funcaoSuspensa={(funcao) => funcaoSuspensa(time.data, funcao)}
              />
              <AvisoDeIA />
              {/* A altura do link fica reservada enquanto há pedido: ele sai na primeira tecla no recusado, e a caixa não muda de lugar. */}
              <p data-linha-do-pedido="" className={`flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 text-sm text-sutil ${ciclo === undefined ? '' : 'min-h-11 md:min-h-9'}`}>
                <span className="min-w-0 break-words" role="status">
                  {respondendo ? 'O Assistente ainda está respondendo ao seu último pedido.' : ''}
                </span>
                {/* Relativo à área: o `Route` aninhado em `/professor` resolve o `to` a partir da base dela. */}
                {haAQueVoltar && (
                  <Link to={PROFESSOR_ROUTES.conversa} className="inline-flex min-h-11 items-center gap-1 text-caramelo-texto underline md:min-h-9">
                    Voltar ao pedido
                  </Link>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </Page>
  )
}
