import type { AtividadeAplicada } from '@educa/shared'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useSearch } from 'wouter'
import { atividadesAplicadasQueryOptions } from './api/atividades'
import { turmaAbertaQueryOptions } from '../../../api/estrutura'
import { caminhoDaCorrecaoDoProfessor, caminhoDoArtefatoDoProfessor, PROFESSOR_ROUTES } from '../../../paths'
import { Button } from '../../../components/ui/Button'
import { SECONDARY_LINK_CLASSES } from '../../../components/ui/button-variants'
import { LoadingState, ErrorState, EmptyState } from '../../../components/states/index'
import { ListItem } from '../../../components/ui/ListItem'
import { Sheet } from '../../../components/ui/overlays/Sheet'
import { SegmentedControl } from '../../../components/ui/fields/SegmentedControl'
import { StatusBadge, type StatusFamily } from '../../../components/ui/StatusBadge'
import { errorText } from '../../../components/error-text'
import { SectionHeader } from '../../../components/ui/Page'
import { formatDateTime } from '../../../format'
import { avisoDaAvaliativaAberta, isSoDiscursivaNoPapel, semCorrecao, situacaoDaAplicacao, situacaoNaLista, hasJanela, textoSemCorrecao } from './aprovar'
import { useCorrigirDeNovo } from './corrigir-de-novo'
import { enderecoComFiltros } from '../artefatos/criados'
import { Acompanhamento } from './Acompanhamento'
import { EncerramentoDaAtividade } from './EncerramentoDaAtividade'
import { MudarJanela } from './MudarJanela'
import { SegundaChamada } from './SegundaChamada'
import { resumoDaProva } from './prova-online'
import { IconeDeFerramenta } from '../ferramentas/icones-de-ferramenta'
import { PainelNoPapel } from '../prova-no-papel/PainelNoPapel'

/**
 * O estado de uma atividade aplicada, como a professora o lê: aberta, ou encerrada com a correção por revisar, aprovada,
 * rejeitada, ou sem correção (ninguém abriu a atividade, ou a coordenação suspendeu a função). Sai de `estado` e da entrega do
 * lote, e de mais nada: não há número de acerto aqui, e a lista não se ordena por ele (D46, D69).
 */
export type EstadoDaAtividade = 'aberta' | 'para_revisar' | 'aprovada' | 'rejeitada' | 'sem_correcao'

export function estadoDaAtividade(aplicada: Pick<AtividadeAplicada, 'estado' | 'entrega'>): EstadoDaAtividade {
  if (aplicada.estado === 'aberta') return 'aberta'
  if (aplicada.entrega === null) return 'sem_correcao'
  if (aplicada.entrega.estado === 'pendente') return 'para_revisar'
  return aplicada.entrega.estado === 'aprovada' ? 'aprovada' : 'rejeitada'
}

/** O selo de cada estado: o texto diz tudo, a família só repete (estado nunca é só cor). A correção por revisar é a que espera a professora. */
export const SELO_DA_ATIVIDADE: Readonly<Record<EstadoDaAtividade, { readonly familia: StatusFamily; readonly texto: string }>> = {
  aberta: { familia: 'info', texto: 'Aberta' },
  para_revisar: { familia: 'pendente', texto: 'Correção para revisar' },
  aprovada: { familia: 'ok', texto: 'Correção aprovada' },
  rejeitada: { familia: 'erro', texto: 'Correção rejeitada' },
  sem_correcao: { familia: 'info', texto: 'Sem correção' },
}

function textoDoGabaritoDeAntes(estado: EstadoDaAtividade): string {
  if (estado === 'aprovada') return 'O gabarito foi corrigido, e a correção aprovada ainda é a do gabarito de antes: é ela que os alunos veem. Peça a correção de novo, e o resultado muda quando você aprovar.'
  return 'O gabarito foi corrigido, e a correção que espera você ainda é a do gabarito de antes. Peça a correção de novo antes de aprovar.'
}

/** Encerrada sem lote que valha (a função suspensa, ou o lote rejeitado), ou com o lote vigente no gabarito de antes: encerrar de novo corrige de novo. */
function canCorrigirDeNovo(aplicada: AtividadeAplicada): boolean {
  const motivo = semCorrecao(aplicada)
  return motivo === 'correcao_suspensa' || motivo === 'lote_rejeitado' || aplicada.gabaritoDesatualizado === true
}

/** A frase da atividade aberta: no papel ninguém responde pelo sistema, e sem objetiva o Assistente não corrige nada. */
function textoDaAtividadeAberta(aplicada: Pick<AtividadeAplicada, 'janela' | 'modo' | 'questoes'>): string {
  // A prova no papel tem janela (o dia), mas ninguém responde pelo sistema e nada a encerra sozinha (a rotina das vencidas a deixa de fora): "Os alunos estão respondendo" e "encerra sozinha" não são verdade nela (prova-no-papel, 17.0).
  if (aplicada.modo === 'papel_foto') return isSoDiscursivaNoPapel(aplicada) ? TEXTO_DA_PROVA_SO_DISCURSIVA_NO_PAPEL_ABERTA : TEXTO_DA_PROVA_NO_PAPEL_ABERTA
  // Sem objetiva o Assistente não corrige nada, e a tela não diz que corrige (D55).
  if (aplicada.questoes === 0) return textoDaAbertaSemObjetiva(aplicada)
  // A prova com janela encerra sozinha quando a janela fecha, ou quando acaba o tempo de quem recebeu mais (Tech Spec §5.10, item 6); encerrar antes continua possível.
  if (hasJanela(aplicada)) return 'Os alunos estão respondendo. A prova encerra sozinha quando a janela fecha (ou quando acaba o tempo de quem recebeu mais), e o Assistente corrige. Se a turma terminar antes, você pode encerrar agora: as respostas param.'
  // A atividade sem janela (a avaliativa de antes da F6, e a prática) só termina quando a professora encerra.
  return 'Os alunos estão respondendo. Quando a turma terminar, encerre a atividade: as respostas param e o Assistente corrige.'
}

/** O que a professora faz com a atividade nesse estado, em texto: é a frase do painel, logo abaixo da situação. */
export function oQueFazer(aplicada: Pick<AtividadeAplicada, 'estado' | 'entrega' | 'participacao' | 'janela' | 'modo' | 'questoes' | 'gabaritoDesatualizado'>): string {
  const estado = estadoDaAtividade(aplicada)
  // O lote vigente ficou no gabarito de antes (a recorreção esperou a função, ou o recorrigido foi rejeitado e o aprovado continua): é o que o "Corrigir de novo" refaz (correcao-e-atencao, 10.0).
  if (aplicada.gabaritoDesatualizado === true) return textoDoGabaritoDeAntes(estado)
  if (estado === 'aberta') return textoDaAtividadeAberta(aplicada)
  if (estado === 'para_revisar') return aplicada.questoes === 0 ? TEXTO_DAS_DISCURSIVAS_ESPERANDO : textoDaCorrecaoEsperando(aplicada.modo)
  if (estado === 'aprovada') return 'Você aprovou a correção. O diagnóstico por habilidade já chegou aos alunos da turma.'
  return textoSemCorrecao(semCorrecao(aplicada) ?? 'correcao_suspensa', aplicada)
}

/** O que fazer com a prova no papel aberta: depois da prova, ler as folhas e encerrar, e a correção sai pelo gabarito e espera a professora, sem dizer "o Assistente corrige" (D83). Os cadernos se imprimem pelo painel ao lado. */
const TEXTO_DA_PROVA_NO_PAPEL_ABERTA = 'A prova é no papel. Depois dela, leia as folhas e encerre: a correção sai pelo gabarito e espera você aprovar.'

/** O papel só de discursivas: não há folha a ler nem gabarito, e o que se faz antes de encerrar é marcar a presença. */
const TEXTO_DA_PROVA_SO_DISCURSIVA_NO_PAPEL_ABERTA = 'A prova é no papel. Depois dela, marque quem esteve presente e encerre: a correção das discursivas é sua.'

/** A atividade online só de discursivas, aberta: o que encerra é o mesmo, e a correção é da professora. */
function textoDaAbertaSemObjetiva(aplicada: Pick<AtividadeAplicada, 'janela'>): string {
  if (hasJanela(aplicada)) return 'Os alunos estão respondendo. A prova encerra sozinha quando a janela fecha (ou quando acaba o tempo de quem recebeu mais). A correção das discursivas é sua. Se a turma terminar antes, você pode encerrar agora: as respostas param.'
  return 'Os alunos estão respondendo. Quando a turma terminar, encerre a atividade: as respostas param, e a correção das discursivas é sua.'
}

/** As discursivas esperando a professora, na prova sem objetiva: não há destaque de gabarito nem diagnóstico do Assistente a dizer (D55). */
const TEXTO_DAS_DISCURSIVAS_ESPERANDO = 'A correção das discursivas é sua. Aprove antes de os alunos verem o resultado.'

/**
 * A correção esperando a professora, e o diagnóstico só chega ao aluno depois da aprovação (regra 70, item 3). No papel ela sai pelo gabarito, sem IA na leitura nem na conta (D83; PRD §6):
 * "o Assistente corrigiu" é só da prova online.
 */
function textoDaCorrecaoEsperando(modo: AtividadeAplicada['modo']): string {
  const abertura = modo === 'papel_foto' ? 'A correção pelo gabarito espera você.' : 'O Assistente corrigiu, e a correção espera você.'
  return `${abertura} ${TEXTO_DA_APROVACAO_ANTES_DO_ALUNO}`
}

/** A segunda frase da correção esperando, igual no papel e na online: a aprovação humana vem antes de o aluno ver o diagnóstico (regra 70, item 3). */
const TEXTO_DA_APROVACAO_ANTES_DO_ALUNO = 'Revise os destaques e aprove antes de os alunos verem o diagnóstico.'

/** Os jeitos de ver a lista, quando ela é longa. "Para revisar" é a que tem correção esperando a professora. */
export const FILTROS_DAS_ATIVIDADES = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'abertas', rotulo: 'Abertas' },
  { valor: 'para_revisar', rotulo: 'Para revisar' },
  { valor: 'encerradas', rotulo: 'Encerradas' },
] as const
export type FiltroDasAtividades = (typeof FILTROS_DAS_ATIVIDADES)[number]['valor']

/** Com mais linhas que isto a lista ganha o filtro; com até isto, ela cabe na vista e o filtro só atrapalharia. */
export const LIMITE_PARA_FILTRAR = 8

export function passaNoFiltro(aplicada: Pick<AtividadeAplicada, 'estado' | 'entrega'>, filtro: FiltroDasAtividades): boolean {
  if (filtro === 'todas') return true
  if (filtro === 'abertas') return aplicada.estado === 'aberta'
  if (filtro === 'para_revisar') return estadoDaAtividade(aplicada) === 'para_revisar'
  return aplicada.estado === 'encerrada'
}

/** A mais nova primeiro, pelo instante em que foi aplicada; instante igual desempata pelo id, para a ordem não depender de quem a API devolveu antes. */
export function maisNovaPrimeiro<A extends Pick<AtividadeAplicada, 'id' | 'aplicadaEm'>>(aplicadas: readonly A[]): A[] {
  return [...aplicadas].sort((a, b) => Date.parse(b.aplicadaEm) - Date.parse(a.aplicadaEm) || b.id.localeCompare(a.id))
}

/** O painel da atividade mora no endereço, como o resto da turma aberta: recarregar e o Voltar do navegador devolvem o mesmo painel. */
export const ATIVIDADE_PARAM = 'atividade'

/** A atividade que o endereço pede para abrir ao lado. Só o id: nunca o título nem nome de aluno (regra 20, item 9). */
export function atividadeDoEndereco(busca: string): string | null {
  return new URLSearchParams(busca).get(ATIVIDADE_PARAM)
}

/** O endereço da aba com o painel posto (`id`) ou tirado (`null`), sem mexer nos outros parâmetros. */
export function enderecoComAAtividade(caminho: string, busca: string, id: string | null): string {
  const parametros = new URLSearchParams(busca)
  parametros.set('aba', 'atividades')
  if (id === null) parametros.delete(ATIVIDADE_PARAM)
  else parametros.set(ATIVIDADE_PARAM, id)
  return `${caminho}?${parametros.toString()}`
}

/** "Aplicar uma atividade" leva a Criados já filtrado pela turma e pelo tipo, só com ids e valor de lista fechada no endereço. */
export function enderecoParaAplicar(turmaId: string): string {
  return enderecoComFiltros(PROFESSOR_ROUTES.criados, '', { turma: turmaId, tipo: 'atividade_objetiva' })
}

/**
 * A aba Atividades da turma aberta (`docs/interface.md` 11.1; telas do professor, 11.0; RF17, RF22; D46, D55, D69): as atividades
 * aplicadas à turma, **uma linha por atividade, a mais nova primeiro**, com o estado em texto, quantos enviaram e, quando há, quantas contestações estão abertas. A linha inteira
 * abre o painel ao lado, que fica no endereço (`?atividade=<id>`) e traz o que fazer: abrir a atividade, revisar a correção,
 * corrigir de novo e encerrar.
 *
 * - **A atividade pode ter discursiva** (discursiva-e-redacao; D55): o sistema só organiza, e a correção dela é da professora, questão por questão, a partir de Revisar a correção. A tela não diz nota, média, conceito nem
 *   pontuação, e nada ordena por acerto.
 * - **O painel só abre atividade desta turma.** O id que a lista não tem (de outra turma, de outra escola, inventado) não abre nada,
 *   e a lista segue: a tela não confirma que o id existe (regra 10, item 6).
 * - **Encerrar é a mesma peça do documento** (`EncerramentoDaAtividade`), com a mesma confirmação que diz o que acontece.
 * - **O filtro** só existe com mais de oito linhas, é desta aba (não vai ao endereço) e não fecha o painel aberto.
 * - **Trocar de turma recomeça a aba** (`key`): o filtro, o pedido de encerrar que ainda está no ar e o aviso da correção são da turma
 *   que a professora saiu, e a resposta que chega depois não toca a turma nova.
 */
export default function AtividadesDaTurma({ turmaId }: { turmaId: string }) {
  return <AbaDeAtividades key={turmaId} turmaId={turmaId} />
}

function AbaDeAtividades({ turmaId }: { turmaId: string }) {
  const [caminho, navegar] = useLocation()
  const busca = useSearch()
  const atividades = useQuery(atividadesAplicadasQueryOptions(turmaId))
  // A turma já foi lida pela moldura da página (a aba só existe com ela); aqui é leitura do cache, para o nome na confirmação.
  const turma = useQuery(turmaAbertaQueryOptions(turmaId))
  const [filtro, definirFiltro] = useState<FiltroDasAtividades>('todas')
  const [pedidoDeFoco, definirPedidoDeFoco] = useState(0)
  const idDasAtividades = useId()
  const linhas = useRef(new Map<string, HTMLLIElement>())
  const filtroNaTela = useRef<HTMLDivElement>(null)

  const todas = maisNovaPrimeiro(atividades.data?.itens ?? [])
  const comFiltro = todas.length > LIMITE_PARA_FILTRAR
  // A lista que encolheu para o limite (a decisão de uma atividade não a encolhe, mas a releitura pode) volta a todas.
  const filtroEmUso = comFiltro ? filtro : 'todas'
  const visiveis = todas.filter((aplicada) => passaNoFiltro(aplicada, filtroEmUso))
  // O painel abre pela lista inteira, e não pela filtrada: o filtro não fecha o que a professora está lendo.
  const aberta = todas.find((aplicada) => aplicada.id === atividadeDoEndereco(busca))
  const idDoPainel = aberta?.id
  const lida = atividades.data !== undefined

  // O painel aberto pelo endereço (recarregar, ou o Voltar do histórico) não tem a linha que o tenha aberto: o foco devolvido a "quem
  // abriu" cai no `body`. Ao fechar, se ele está no `body`, vai à linha da atividade, e não se perde.
  useEffect(() => {
    if (idDoPainel === undefined) return
    const daLista = linhas.current
    return () => {
      if (document.activeElement === document.body) daLista.get(idDoPainel)?.querySelector('button')?.focus()
    }
  }, [idDoPainel])

  // "Limpar filtro" tira o vazio, e o botão que tinha o foco sai da tela: o foco vai ao filtro, que é onde a professora estava.
  useEffect(() => {
    if (pedidoDeFoco > 0) filtroNaTela.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus()
  }, [pedidoDeFoco])

  const open = (id: string): void => navegar(enderecoComAAtividade(caminho, busca, id))
  const close = (): void => navegar(enderecoComAAtividade(caminho, busca, null), { replace: true })
  function clearOFiltro(): void {
    definirFiltro('todas')
    definirPedidoDeFoco((n) => n + 1)
  }

  return (
    <section aria-labelledby={idDasAtividades} className="flex min-w-0 flex-col gap-3">
      <SectionHeader
        id={idDasAtividades}
        titulo="Atividades da turma"
        // Sem atividade, a ação mora no vazio: um convite só, e não dois botões com o mesmo nome.
        {...(todas.length > 0
          ? {
              acao: (
                <Link to={enderecoParaAplicar(turmaId)} className={SECONDARY_LINK_CLASSES}>
                  Aplicar uma atividade
                </Link>
              ),
            }
          : {})}
      />
      {atividades.isPending && <LoadingState rotulo="Carregando as atividades da turma…" />}
      {atividades.isError && !lida && <ErrorState erro={atividades.error} tentando={atividades.isFetching} aoTentarDeNovo={() => void atividades.refetch({ cancelRefetch: false })} />}
      {lida && todas.length === 0 && (
        <EmptyState
          titulo="Nenhuma atividade aplicada a esta turma"
          descricao="Abra uma atividade em Criados e use “Aplicar à turma”, na aba “Na turma”. Ela aparece aqui, com quantos alunos já enviaram."
          acao={{ rotulo: 'Aplicar uma atividade', aoAcionar: () => navegar(enderecoParaAplicar(turmaId)) }}
        />
      )}
      {comFiltro && (
        <div ref={filtroNaTela}>
          <SegmentedControl rotulo="Filtrar as atividades" opcoes={FILTROS_DAS_ATIVIDADES} valor={filtroEmUso} aoMudar={definirFiltro} emDuasColunasNoCelular />
        </div>
      )}
      {todas.length > 0 && visiveis.length === 0 && (
        <EmptyState titulo="Nada com este filtro" descricao="Nenhuma atividade desta turma está nesta situação." acao={{ rotulo: 'Limpar filtro', aoAcionar: clearOFiltro }} />
      )}
      {visiveis.length > 0 && (
        <ul className="divide-y-2 divide-borda overflow-hidden rounded-cartao border-2 border-borda bg-superficie">
          {visiveis.map((aplicada) => {
            const selo = SELO_DA_ATIVIDADE[estadoDaAtividade(aplicada)]
            return (
              <li
                key={aplicada.id}
                ref={(elemento) => {
                  if (elemento === null) linhas.current.delete(aplicada.id)
                  else linhas.current.set(aplicada.id, elemento)
                }}
                data-atividade-aplicada={aplicada.estado}
                data-estado-da-atividade={estadoDaAtividade(aplicada)}
              >
                <ListItem
                  aoAcionar={() => open(aplicada.id)}
                  titulo={aplicada.titulo}
                  inicio={<IconeDeFerramenta ferramenta="atividade_objetiva" tamanho={40} />}
                  abaixo={situacaoNaLista(aplicada)}
                  fim={<StatusBadge familia={selo.familia}>{selo.texto}</StatusBadge>}
                />
              </li>
            )
          })}
        </ul>
      )}
      {aberta !== undefined && <PainelDaAtividade aplicada={aberta} nomeDaTurma={turma.data?.nome ?? 'Turma da atividade'} turmaId={turmaId} aoFechar={close} />}
    </section>
  )
}

/** A prova da atividade em uma frase, no fuso da escola: a janela, a duração e quantos têm tempo adicional. Sem janela (a atividade de antes), nada. */
function ProvaDaAtividade({ aplicada, nomeDaTurma }: { readonly aplicada: AtividadeAplicada; readonly nomeDaTurma: string }) {
  if (aplicada.janela == null) return null
  return (
    <p data-prova-da-atividade="" className="min-w-0 text-sm break-words text-sutil">
      {resumoDaProva({ turma: nomeDaTurma, janela: aplicada.janela, duracaoMin: aplicada.duracaoMin ?? undefined, comTempoAdicional: aplicada.comTempoAdicional ?? 0 })}
    </p>
  )
}

/**
 * O que acompanha a prova no painel da atividade: "Acompanhar" na prova online, e o painel das folhas na prova no papel (prova-no-papel, 12.0), que não tem relógio de aluno para acompanhar.
 * Cada uma só aparece onde faz sentido: a atividade prática não tem nenhuma das duas.
 */
function AcompanhamentoDaProva({ aplicada, nomeDaTurma, focoDeReserva }: { readonly aplicada: AtividadeAplicada; readonly nomeDaTurma: string; readonly focoDeReserva: () => void }) {
  // A `key` é da aplicação: o erro de marcar a presença, as marcas lembradas e a folha aberta de uma prova não passam a outra, que tem os mesmos alunos.
  if (aplicada.modo === 'papel_foto') return <PainelNoPapel key={aplicada.id} aplicada={aplicada} focoDeReserva={focoDeReserva} />
  return <Acompanhamento aplicada={aplicada} nomeDaTurma={nomeDaTurma} focoDeReserva={focoDeReserva} />
}

interface PropsDoPainel {
  readonly aplicada: AtividadeAplicada
  readonly nomeDaTurma: string
  readonly turmaId: string
  readonly aoFechar: () => void
}

/**
 * O painel da atividade (`?atividade=<id>`; folha de baixo a 360 px): a situação, o que fazer e as ações. Abrir a atividade, revisar
 * ou ver a correção são links; "Corrigir de novo" só existe quando a atividade encerrou sem correção que valha (a função suspensa, ou
 * o lote rejeitado) ou quando o lote vigente ficou no gabarito de antes (`gabaritoDesatualizado`); "Encerrar a atividade" só existe na aberta, e passa pela confirmação. **Aprovar a correção não é daqui**: a
 * aprovação é a tela de revisar (14.0), onde a professora abre cada destaque.
 *
 * Na prova com relógio (avaliativa com janela) o painel ganha **"Acompanhar"** (um cartão por aluno, com "Estender") e, com a prova encerrada, **"Segunda chamada"**
 * (avaliacao-e-correcao, 11.0; RF4, RF10): o acompanhamento mora aqui, em Atividades, e nunca na aba Hoje, que a professora projeta em sala.
 */
function PainelDaAtividade({ aplicada, nomeDaTurma, turmaId, aoFechar }: PropsDoPainel) {
  const idDaDescricao = useId()
  const reserva = useRef<HTMLElement>(null)
  const { corrigirDeNovo, aviso, falha, corrigindo } = useCorrigirDeNovo(turmaId)
  const estado = estadoDaAtividade(aplicada)
  const selo = SELO_DA_ATIVIDADE[estado]

  // Encerrar e corrigir de novo mudam o estado e tiram do painel o botão que tinha o foco. O diálogo de encerrar fecha antes ou depois da
  // releitura, conforme a ordem das duas atualizações, e o foco pode voltar ao botão que está saindo: se ele acabou no corpo da página, vai
  // ao bloco "O que fazer", que continua ali (regra 50, item 11). Só na mudança: ao abrir o painel o foco é do miolo, e não se mexe.
  const estadoAnterior = useRef(estado)
  useEffect(() => {
    if (estadoAnterior.current === estado) return
    estadoAnterior.current = estado
    if (document.activeElement === document.body) reserva.current?.focus()
  }, [estado])

  return (
    <Sheet
      titulo={aplicada.titulo}
      aoFechar={aoFechar}
      descritoPor={idDaDescricao}
      focoDeReserva={() => reserva.current?.focus()}
      rodape={
        <>
          {/* Relativos à área: o `Route` aninhado em `/professor` resolve o `to` a partir da base dela. */}
          <Link to={caminhoDoArtefatoDoProfessor(aplicada.artefatoId)} className={SECONDARY_LINK_CLASSES}>
            Abrir a atividade
          </Link>
          {aplicada.entrega !== null && (
            <Link to={caminhoDaCorrecaoDoProfessor(aplicada.id)} className={SECONDARY_LINK_CLASSES}>
              {aplicada.entrega.estado === 'pendente' ? 'Revisar a correção' : 'Ver a correção'}
            </Link>
          )}
          {canCorrigirDeNovo(aplicada) && (
            <Button variante="secundario" disabled={corrigindo !== undefined} onClick={() => corrigirDeNovo(aplicada)}>
              {corrigindo === aplicada.id ? 'Corrigindo…' : 'Corrigir de novo'}
            </Button>
          )}
          <MudarJanela aplicada={aplicada} nomeDaTurma={nomeDaTurma} focoDeReserva={() => reserva.current?.focus()} />
          <SegundaChamada aplicada={aplicada} nomeDaTurma={nomeDaTurma} focoDeReserva={() => reserva.current?.focus()} />
          <EncerramentoDaAtividade aplicada={aplicada} nomeDaTurma={nomeDaTurma} focoDeReserva={() => reserva.current?.focus()} />
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        <p id={idDaDescricao} className="min-w-0 text-sm break-words text-apoio">
          Situação da atividade e o que fazer agora.
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <StatusBadge familia={selo.familia}>{selo.texto}</StatusBadge>
        </div>
        <p className="min-w-0 font-medium break-words text-tinta">{situacaoDaAplicacao(aplicada)}</p>
        <p className="min-w-0 text-sm break-words text-sutil">
          {nomeDaTurma} · aplicada em {formatDateTime(aplicada.aplicadaEm)}
          {aplicada.encerradaEm !== null && ` · encerrada em ${formatDateTime(aplicada.encerradaEm)}`}
        </p>
        {aplicada.avaliativa && aplicada.estado === 'aberta' && <p className="min-w-0 rounded-controle bg-info-cx p-3 break-words text-info">{avisoDaAvaliativaAberta(aplicada)}</p>}
        <ProvaDaAtividade aplicada={aplicada} nomeDaTurma={nomeDaTurma} />
        <section ref={reserva} tabIndex={-1} aria-label="O que fazer" className="flex min-w-0 flex-col gap-3 rounded-cartao outline-offset-4">
          <p data-o-que-fazer={estado} className="min-w-0 break-words text-tinta">
            {oQueFazer(aplicada)}
          </p>
          <p role="status" className="min-w-0 rounded-controle bg-info-cx p-3 break-words text-info empty:hidden">
            {aviso}
          </p>
          {falha !== undefined && (
            <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
              {errorText(falha)}
            </p>
          )}
        </section>
        <AcompanhamentoDaProva aplicada={aplicada} nomeDaTurma={nomeDaTurma} focoDeReserva={() => reserva.current?.focus()} />
      </div>
    </Sheet>
  )
}
