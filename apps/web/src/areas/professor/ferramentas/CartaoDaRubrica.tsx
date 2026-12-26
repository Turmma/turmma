import { FORMATOS_DA_DISCURSIVA, MAXIMO_DE_CRITERIOS_DA_RUBRICA, MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA } from '@educa/shared'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { useLocation } from 'wouter'
import { emCurso } from '../../../api/ciclo-de-execucao'
import type { CicloNaTela } from '../../../api/execucoes'
import { PROFESSOR_ROUTES } from '../../../paths'
import { EmptyState, ErrorState, LoadingState } from '../../../components/states/index'
import { QueueAlert } from '../../../components/ui/ai/QueueAlert'
import { PedidoRecolhido } from '../../../components/ui/ai/SchemaForm'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/fields/FormField'
import { OptionCard } from '../../../components/ui/fields/OptionCard'
import { Select } from '../../../components/ui/fields/Select'
import { Textarea } from '../../../components/ui/fields/Textarea'
import type { HeadingLevel } from '../../../components/ui/Page'
import { timeQueryOptions, funcaoSuspensa } from '../assistente/api/time'
import { useGeracaoDaFerramenta } from '../assistente/memoria-do-professor'
import { AvisoDeSuspensao, FalhaDoPedido } from '../comum/avisos'
import { meusVinculosQueryOptions } from '../comum/api/vinculos'
import { turmasDaProfessora } from '../comum/turmas-da-professora'
import { ferramentaDoCatalogo, type IniciaisDaFerramenta, type PedidoDeFerramenta } from './ferramentas'
import {
  AVISOS_DA_RUBRICA,
  cabeOutroCriterio,
  conferirRubrica,
  criterioNovo,
  MAXIMO_DO_GENERO,
  MAXIMO_DO_NOME_DO_CRITERIO,
  MAXIMO_DO_NOME_DO_NIVEL,
  OPCOES_DE_NIVEIS,
  rascunhoDaRubrica,
  resumoDaRubrica,
  rotuloDoEnunciadoDaRubrica,
  ROTULOS_DO_FORMATO,
  type Pendencia,
  type RascunhoDaRubrica,
} from './formulario-da-rubrica'
import { IconeDeFerramenta } from './icones-de-ferramenta'
import { ResultadoDaFerramenta } from './ResultadoDaFerramenta'

interface PropsDaRubrica {
  /** A conversa em que o cartão está, ou nenhuma, na página Ferramentas: a geração é do lugar. */
  readonly conversa?: string | undefined
  readonly iniciais?: IniciaisDaFerramenta | undefined
  readonly aoCancelar?: (() => void) | undefined
  readonly nivel: HeadingLevel
  readonly comIcone: boolean
}

interface Turma {
  readonly valor: string
  readonly rotulo: string
}

type Ciclo = CicloNaTela<PedidoDeFerramenta>

interface PropsDosCampos {
  readonly rascunho: RascunhoDaRubrica
  readonly turmas: readonly Turma[]
  readonly erroDe: (campo: string) => string | undefined
  readonly aoMudar: (rascunho: RascunhoDaRubrica) => void
}

/** Os critérios que o professor quer, um campo por nome; sem nenhum, a IA os propõe. */
function CamposDosCriterios({ rascunho, erroDe, aoMudar }: PropsDosCampos) {
  const [aviso, definirAviso] = useState('')
  const acrescentar = useRef<HTMLButtonElement>(null)
  const idDaDica = useId()
  const mudar = (criterios: RascunhoDaRubrica['criterios']): void => {
    definirAviso('')
    aoMudar({ ...rascunho, criterios })
  }
  return (
    <fieldset className="flex min-w-0 flex-col gap-3" aria-describedby={idDaDica}>
      <legend className="t-apoio font-bold text-tinta">Critérios (opcional)</legend>
      <p id={idDaDica} className="t-apoio text-apoio">
        Sem nenhum, a IA propõe os critérios.
      </p>
      {rascunho.criterios.map((criterio, posicao) => (
        <div key={criterio.chave} data-campo={`criterio-${String(posicao)}`} className="flex min-w-0 flex-col items-start gap-1">
          <div className="w-full min-w-0">
            <FormField
              rotulo={`Critério ${String(posicao + 1)}`}
              value={criterio.nome}
              onChange={(evento) => mudar(rascunho.criterios.map((outro) => (outro.chave === criterio.chave ? { ...outro, nome: evento.target.value } : outro)))}
              erro={erroDe(`criterio-${String(posicao)}`)}
              maxLength={MAXIMO_DO_NOME_DO_CRITERIO}
              autoComplete="off"
            />
          </div>
          <Button
            variante="discreto"
            tamanho="compacto"
            aria-label={`Remover o critério ${String(posicao + 1)}`}
            onClick={() => {
              mudar(rascunho.criterios.filter((outro) => outro.chave !== criterio.chave))
              // O botão acionado sai da tela com o critério: o foco vai ao que acrescenta, e não ao `body`.
              acrescentar.current?.focus()
            }}
          >
            Remover
          </Button>
        </div>
      ))}
      <div role="status" className="t-apoio text-apoio empty:hidden">
        {aviso}
      </div>
      <Button
        ref={acrescentar}
        variante="secundario"
        className="self-start"
        onClick={() => {
          if (cabeOutroCriterio(rascunho.criterios)) mudar([...rascunho.criterios, criterioNovo()])
          else definirAviso(`A rubrica tem no máximo ${String(MAXIMO_DE_CRITERIOS_DA_RUBRICA)} critérios.`)
        }}
      >
        Acrescentar critério
      </Button>
    </fieldset>
  )
}

/** Quantos níveis e, se o professor quiser, o nome de cada um: todos ou nenhum. */
function CamposDosNiveis({ rascunho, erroDe, aoMudar }: PropsDosCampos) {
  const idDaDica = useId()
  return (
    <>
      <div data-campo="niveis" className="min-w-0">
        <Select rotulo="Níveis por critério" opcoes={OPCOES_DE_NIVEIS} valor={String(rascunho.niveis)} aoMudar={(niveis) => aoMudar({ ...rascunho, niveis: Number(niveis) })} />
      </div>
      <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={idDaDica}>
        <legend className="t-apoio font-bold text-tinta">Nomes dos níveis (opcional)</legend>
        <p id={idDaDica} className="t-apoio text-apoio">
          Pode ser um número, como 120. Do primeiro ao último nível: escreva todos, ou deixe todos em branco.
        </p>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {rascunho.nomes.slice(0, rascunho.niveis).map((nome, posicao) => (
            <div key={posicao} data-campo={`nivel-${String(posicao)}`} className="min-w-0">
              <FormField
                rotulo={`Nome do nível ${String(posicao + 1)}`}
                value={nome}
                onChange={(evento) => aoMudar({ ...rascunho, nomes: rascunho.nomes.map((outro, indice) => (indice === posicao ? evento.target.value : outro)) })}
                erro={erroDe(`nivel-${String(posicao)}`)}
                maxLength={MAXIMO_DO_NOME_DO_NIVEL}
                autoComplete="off"
              />
            </div>
          ))}
        </div>
      </fieldset>
    </>
  )
}

/** A turma, o formato e o que o professor escreve sobre a questão. */
function CamposDaQuestao({ rascunho, turmas, erroDe, aoMudar }: PropsDosCampos) {
  const idDoFormato = useId()
  const redacao = rascunho.formato === 'redacao'
  return (
    <>
      <div data-campo="turma" className="min-w-0">
        <Select rotulo="Turma e disciplina" opcoes={turmas} valor={rascunho.turma} aoMudar={(turma) => aoMudar({ ...rascunho, turma })} marcador="Escolha…" erro={erroDe('turma')} obrigatoria />
      </div>
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="t-apoio mb-2 font-bold text-tinta">O que será avaliado por você</legend>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {FORMATOS_DA_DISCURSIVA.map((formato) => (
            <OptionCard key={formato} tipo="radio" nome={idDoFormato} valor={formato} rotulo={ROTULOS_DO_FORMATO[formato]} marcada={rascunho.formato === formato} aoMudar={(marcada) => {
                if (marcada) aoMudar({ ...rascunho, formato })
              }} />
          ))}
        </div>
      </fieldset>
      <div data-campo="enunciado" className="min-w-0">
        <Textarea rotulo={rotuloDoEnunciadoDaRubrica(rascunho.formato)} valor={rascunho.enunciado} aoMudar={(enunciado) => aoMudar({ ...rascunho, enunciado })} obrigatorio linhas={4} maximo={MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[rascunho.formato]} erro={erroDe('enunciado')} />
      </div>
      <div data-campo="genero" className="min-w-0">
        <FormField
          rotulo={redacao ? 'Gênero' : 'Gênero (opcional)'}
          obrigatorio={redacao}
          dica="O gênero do texto que o aluno escreve, como dissertativo-argumentativo."
          value={rascunho.genero}
          onChange={(evento) => aoMudar({ ...rascunho, genero: evento.target.value })}
          erro={erroDe('genero')}
          maxLength={MAXIMO_DO_GENERO}
          autoComplete="off"
        />
      </div>
    </>
  )
}

type EtapaDoCartao = 'formulario' | 'gerando' | 'pronto'

interface Refs {
  readonly titulo: RefObject<HTMLHeadingElement | null>
  readonly recolhido: RefObject<HTMLDivElement | null>
  readonly falha: RefObject<HTMLDivElement | null>
}

interface Momento {
  readonly estado: EtapaDoCartao
  readonly falhou: boolean
}

/** Para onde o foco vai numa troca de estado, como no motor: do formulário para o pedido recolhido; na volta, ao título; e, quando a volta é uma falha (a recusa do `422` entre elas), ao que a explica. Sem troca, lugar nenhum. */
function alvoDoFoco(antes: Momento, agora: Momento): keyof Refs | undefined {
  if (agora.falhou) return antes.falhou ? undefined : 'falha'
  if (antes.estado === agora.estado) return undefined
  if (agora.estado === 'formulario') return 'titulo'
  return antes.estado === 'formulario' ? 'recolhido' : undefined
}

function useFocoDaTroca(estado: EtapaDoCartao, falhou: boolean, { titulo, recolhido, falha }: Refs): void {
  const anterior = useRef<Momento>({ estado, falhou })
  useEffect(() => {
    const alvo = alvoDoFoco(anterior.current, { estado, falhou })
    anterior.current = { estado, falhou }
    if (alvo !== undefined) ({ titulo, recolhido, falha })[alvo].current?.focus()
  }, [estado, falhou, titulo, recolhido, falha])
}

/** Leva o foco ao controle do primeiro campo que falta. */
function focarCampo(formulario: HTMLFormElement | null, campo: string | undefined): void {
  const alvo = Array.from(formulario?.querySelectorAll<HTMLElement>('[data-campo]') ?? []).find((elemento) => elemento.dataset['campo'] === campo)
  alvo?.querySelector<HTMLElement>('input, textarea, select')?.focus()
}

interface PropsDoPreenchimento {
  readonly campos: PropsDosCampos
  readonly pendencias: readonly Pendencia[]
  readonly nivel: HeadingLevel
  readonly idDoTitulo: string
  readonly icone: ReactNode
  readonly aoGerar: (evento: FormEvent<HTMLFormElement>) => void
  readonly aoCancelar?: (() => void) | undefined
  readonly formulario: RefObject<HTMLFormElement | null>
  readonly titulo: RefObject<HTMLHeadingElement | null>
}

/** O cartão no estado de preencher: o nome, os avisos fixos, os campos, o resumo do que falta e os botões. */
function Preenchimento({ campos, pendencias, nivel, idDoTitulo, icone, aoGerar, aoCancelar, formulario, titulo }: PropsDoPreenchimento) {
  const Titulo = `h${nivel}` as const
  return (
    <form ref={formulario} noValidate onSubmit={aoGerar} aria-labelledby={idDoTitulo} data-motor="formulario" className="flex min-w-0 flex-col gap-4">
      <Titulo ref={titulo} tabIndex={-1} id={idDoTitulo} className="t-cartao flex min-w-0 items-center gap-3 text-tinta">
        {icone}
        {ferramentaDoCatalogo('rubrica').nome}
      </Titulo>
      <ul data-avisos-da-rubrica="" className="flex min-w-0 flex-col gap-1 rounded-controle bg-info-cx p-3 text-info">
        {AVISOS_DA_RUBRICA.map((aviso) => (
          <li key={aviso} className="min-w-0 break-words">
            {aviso}
          </li>
        ))}
      </ul>
      <CamposDaQuestao {...campos} />
      <CamposDosCriterios {...campos} />
      <CamposDosNiveis {...campos} />
      <p role="alert" className="rounded-controle border-2 border-vermelho-borda bg-erro-cx p-3 break-words text-erro empty:hidden">
        {pendencias.length > 0 ? `Para gerar, confira: ${pendencias.map((pendencia) => pendencia.rotulo).join(', ')}.` : ''}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">Gerar rubrica</Button>
        {aoCancelar !== undefined && (
          <Button variante="secundario" onClick={aoCancelar}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  )
}

/** O que o cartão mostra, pelo ciclo do pedido: os três estados do motor de ferramentas, e se há uma falha a explicar. */
function leituraDoCiclo(ciclo: Ciclo['ciclo']) {
  const concluida = ciclo?.etapa === 'concluida' ? ciclo : undefined
  const artefato = concluida?.resultado.tipo === 'artefato' ? concluida.resultado : undefined
  const gerando = emCurso(ciclo)
  const estado: EtapaDoCartao = gerando ? 'gerando' : artefato !== undefined ? 'pronto' : 'formulario'
  return { estado, artefato, erro: ciclo?.etapa === 'falhou' ? ciclo.erro : undefined }
}

interface PropsDoFormulario extends PropsDaRubrica {
  readonly turmas: readonly Turma[]
  readonly execucao: Ciclo
}

/** A turma, o formato e os níveis do pedido que saiu, lidos do ciclo: o cartão que volta a abrir continua dizendo o que foi pedido. */
function resumoDoCiclo(ciclo: Ciclo['ciclo'], turmas: readonly Turma[]): string {
  if (ciclo?.pedido.ferramenta !== 'rubrica') return ''
  const { parametros } = ciclo.pedido
  const turma = turmas.find((outra) => outra.valor === `${parametros.turmaId}:${parametros.disciplinaId}`)
  return resumoDaRubrica(parametros, turma?.rotulo ?? '')
}

/** A turma que já vem escolhida: a do pedido que abriu o cartão, ou a única do professor. */
function turmaInicial(iniciais: IniciaisDaFerramenta | undefined, turmas: readonly Turma[]): string {
  if (iniciais?.turma !== undefined) return iniciais.turma
  return turmas.length === 1 ? (turmas[0]?.valor ?? '') : ''
}

/**
 * O formulário e o ciclo do pedido. O rascunho mora aqui e sobrevive à recusa: o professor corrige o que escreveu.
 */
function FormularioDaRubrica({ turmas, execucao, iniciais, aoCancelar, nivel, comIcone }: PropsDoFormulario) {
  const item = ferramentaDoCatalogo('rubrica')
  const { ciclo, demorando, start: iniciar, repetir, clear: limpar } = execucao
  const [rascunho, definirRascunho] = useState(() => rascunhoDaRubrica(turmaInicial(iniciais, turmas)))
  const [tentou, definirTentou] = useState(false)
  const formulario = useRef<HTMLFormElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const recolhido = useRef<HTMLDivElement>(null)
  const falha = useRef<HTMLDivElement>(null)
  const idDoTitulo = useId()
  const { estado, artefato, erro } = leituraDoCiclo(ciclo)
  useFocoDaTroca(estado, erro !== undefined, { titulo, recolhido, falha })

  const pendencias: readonly Pendencia[] = tentou ? conferirRubrica(rascunho).pendencias : []
  const erroDe = (campo: string) => pendencias.find((pendencia) => pendencia.campo === campo)?.mensagem
  const icone = comIcone ? <IconeDeFerramenta ferramenta="rubrica" tamanho={32} /> : undefined

  function aoGerar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    const { parametros, pendencias: faltando } = conferirRubrica(rascunho)
    definirTentou(parametros === undefined)
    if (parametros === undefined) {
      // A recusa do pedido anterior não fica ao lado do que falta agora.
      limpar()
      focarCampo(formulario.current, faltando[0]?.campo)
      return
    }
    // O estado muda aqui, na hora: `iniciar` grava o pedido como enviado antes de devolver, e o segundo toque não manda outro.
    iniciar({ ferramenta: 'rubrica', parametros })
  }

  return (
    <div data-cartao-de-ferramenta="rubrica" className="flex min-w-0 flex-col gap-3">
      {estado === 'formulario' ? (
        <Preenchimento campos={{ rascunho, turmas, erroDe, aoMudar: definirRascunho }} pendencias={pendencias} nivel={nivel} idDoTitulo={idDoTitulo} icone={icone} aoGerar={aoGerar} aoCancelar={aoCancelar} formulario={formulario} titulo={titulo} />
      ) : (
        <PedidoRecolhido ref={recolhido} estado={estado} nome={item.nome} resumo={resumoDoCiclo(ciclo, turmas)} idDoTitulo={idDoTitulo} icone={icone} aoEditar={limpar}>
          {artefato !== undefined && <ResultadoDaFerramenta artefatoId={artefato.artefatoId} entregaId={artefato.entregaId} funcao={item.funcao} />}
        </PedidoRecolhido>
      )}
      {/* Para quem não vê a tela: a troca de "Gerando…" pelo resultado é dita uma vez, com calma. */}
      <span role="status" data-anuncio-do-resultado="" className="sr-only">
        {estado === 'pronto' ? `${item.nome}: geração concluída. O resultado está logo abaixo do pedido.` : ''}
      </span>
      {demorando && <QueueAlert situacao="demora" />}
      {erro !== undefined && (
        <div ref={falha} tabIndex={-1} className="min-w-0">
          <FalhaDoPedido erro={erro} funcao={item.funcao} aoTentarDeNovo={repetir} />
        </div>
      )}
    </div>
  )
}

/**
 * **O cartão Rubrica** (assistente-e-papel-na-discursiva; RF2): o mesmo na tela de Ferramentas e dentro da conversa (D18), com o mesmo ciclo de execução das outras ferramentas. Tem formulário próprio porque pede texto longo e campos
 * que dependem de outro, que o motor de campos não tem. Só as turmas com vínculo confirmado na escola ativa (D87): a leitura é da sessão.
 */
export function CartaoDaRubrica(props: PropsDaRubrica) {
  const item = ferramentaDoCatalogo('rubrica')
  const [, navegar] = useLocation()
  const vinculos = useInfiniteQuery(meusVinculosQueryOptions)
  const time = useQuery(timeQueryOptions)
  const execucao = useGeracaoDaFerramenta('rubrica', props.conversa)

  if (funcaoSuspensa(time.data, item.funcao)) return <AvisoDeSuspensao funcao={item.funcao} />
  if (vinculos.isError) return <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />
  if (vinculos.data === undefined) return <LoadingState rotulo="Carregando a ferramenta…" />

  const turmas = turmasDaProfessora(vinculos.data.pages.flatMap((pagina) => pagina.itens))
  if (turmas.length === 0)
    return (
      <EmptyState
        titulo="Falta uma turma confirmada"
        descricao="A ferramenta gera a partir do material de uma turma e de uma disciplina suas. Confirme as suas turmas em Turmas; se nenhuma aparece lá, quem aloca é a coordenação."
        acao={{ rotulo: 'Ir para Turmas', aoAcionar: () => navegar(PROFESSOR_ROUTES.turmas) }}
      />
    )
  return <FormularioDaRubrica {...props} turmas={turmas.map((turma) => ({ valor: turma.valor, rotulo: turma.rotulo }))} execucao={execucao} />
}
