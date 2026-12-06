import { escreverArtefatoRequestSchema, type EscreverArtefatoRequest, type FormatoDaDiscursiva } from '@educa/shared'
import { useInfiniteQuery, useMutation, useQueryClient, type UseInfiniteQueryResult } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ARTEFATOS_QUERY_KEY } from '../../../api/chaves-do-professor'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/fields/FormField'
import { OptionCard } from '../../../components/ui/fields/OptionCard'
import { Select } from '../../../components/ui/fields/Select'
import { Dialog } from '../../../components/ui/overlays/Dialog'
import { ErrorState, LoadingState } from '../../../components/states/index'
import { meusVinculosQueryOptions } from '../comum/api/vinculos'
import { turmaEscolhida, turmasDaProfessora } from '../comum/turmas-da-professora'
import { artefatoQueryOptions, escreverArtefatoAMao } from './api/artefatos'
import { conferirDiscursivas, discursivaVazia, textoDaFalhaDoEditor, TEXTO_DA_FALHA_DA_CRIACAO, type DiscursivaRascunho, type ErrosDoFormulario } from './editor-de-discursivas'
import { FormularioDeDiscursivas } from './EditorDeDiscursivas'

const MAXIMO_DO_TITULO = 160

export const TEXTO_DO_TITULO_VAZIO = 'Dê um título à atividade.'
export const TEXTO_DO_TITULO_LONGO = `O título passa de ${String(MAXIMO_DO_TITULO)} caracteres. Encurte e tente de novo.`
export const TEXTO_SEM_TURMA = 'Você ainda não tem turma confirmada. Confirme o seu vínculo para escrever uma atividade.'
export const TEXTO_DA_HABILIDADE_DEPOIS = 'A habilidade da BNCC você escolhe depois, no documento criado.'

interface PropsDeEscreverAMao {
  /** Fechar sem criar. */
  readonly aoFechar: () => void
  /** A atividade foi criada: a tela abre o documento. */
  readonly aoCriar: (artefatoId: string) => void
  readonly focoDeReserva?: () => void
}

/** A chave de envio da última tentativa e o que ela levava: a mesma chave só se repete com o mesmo corpo (o reenvio da rede que demorou). */
interface UltimoEnvio {
  readonly chave: string
  readonly assinatura: string
}

function erroDoTitulo(titulo: string): string | undefined {
  if (titulo === '') return TEXTO_DO_TITULO_VAZIO
  return titulo.length > MAXIMO_DO_TITULO ? TEXTO_DO_TITULO_LONGO : undefined
}

/** A chave do envio: a da tentativa anterior só se repete com o mesmo corpo (a rede que demorou, o clique duplo); mudado qualquer campo, é outra. */
function chaveDoEnvio(anterior: UltimoEnvio | undefined, assinatura: string): string {
  return anterior?.assinatura === assinatura ? anterior.chave : crypto.randomUUID()
}

/** As turmas confirmadas da professora, das páginas de vínculos lidas até agora. */
function turmasDosVinculos(dados: { pages: readonly { itens: Parameters<typeof turmasDaProfessora>[0] }[] } | undefined): ReturnType<typeof turmasDaProfessora> {
  return turmasDaProfessora(dados?.pages.flatMap((pagina) => pagina.itens) ?? [])
}

type Turma = NonNullable<ReturnType<typeof turmaEscolhida>>

/** O pedido de criar, com a chave dele, quando a turma, o título e as discursivas estão em ordem; `undefined` quando algum campo ainda tem erro. */
function prepararEnvio(turma: Turma | undefined, titulo: string, erroDoCampoTitulo: string | undefined, discursivas: ReturnType<typeof conferirDiscursivas>['pedido'], anterior: UltimoEnvio | undefined): { pedido: EscreverArtefatoRequest; envio: UltimoEnvio } | undefined {
  if (turma === undefined || erroDoCampoTitulo !== undefined || discursivas === undefined) return undefined
  const corpo = { turmaId: turma.turmaId, disciplinaId: turma.disciplinaId, titulo, discursivas }
  const assinatura = JSON.stringify(corpo)
  const chave = chaveDoEnvio(anterior, assinatura)
  const pedido = escreverArtefatoRequestSchema.safeParse({ chaveEnvio: chave, ...corpo })
  return pedido.success ? { pedido: pedido.data, envio: { chave, assinatura } } : undefined
}

/** A criação: o `POST`, e o que vem depois dele (o artefato no cache, a lista relida, a tela abre o documento). `enviando` é a trava do clique duplo, e sai quando a resposta chega, boa ou ruim. */
function useCriacaoAMao(aoCriar: (artefatoId: string) => void) {
  const cliente = useQueryClient()
  const enviando = useRef(false)
  const criar = useMutation({
    mutationFn: (pedido: EscreverArtefatoRequest) => escreverArtefatoAMao(pedido),
    onSuccess: (criado) => {
      cliente.setQueryData(artefatoQueryOptions(criado.id).queryKey, criado)
      void cliente.invalidateQueries({ queryKey: ARTEFATOS_QUERY_KEY })
      aoCriar(criado.id)
    },
    onSettled: () => {
      enviando.current = false
    },
  })
  /** Segura o segundo clique antes de a tela desligar o botão: `true` quando o pedido pode sair. */
  const reservarEnvio = (): boolean => {
    if (enviando.current) return false
    enviando.current = true
    return true
  }
  return { criar, reservarEnvio }
}

interface PropsDoEstadoDasTurmas {
  readonly vinculos: Pick<UseInfiniteQueryResult, 'isPending' | 'isError' | 'error' | 'isFetching' | 'refetch'>
  readonly semTurma: boolean
}

/** Os estados da leitura dos vínculos: carregando, erro com "Tentar de novo", e, só com a leitura terminada sem erro, o vazio. */
function EstadoDasTurmas({ vinculos, semTurma }: PropsDoEstadoDasTurmas) {
  if (vinculos.isPending) return <LoadingState rotulo="Carregando as suas turmas…" />
  if (vinculos.isError) return <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />
  return semTurma ? <p className="text-sm break-words text-sutil">{TEXTO_SEM_TURMA}</p> : null
}

interface PropsDoRodape {
  readonly falha: string
  readonly criando: boolean
  readonly semTurma: boolean
  readonly aoCancelar: () => void
}

/** A falha de criar (que deixa o que foi escrito) e os dois botões, "Criar" o único cheio. */
function RodapeDoDialogo({ falha, criando, semTurma, aoCancelar }: PropsDoRodape) {
  return (
    <>
      <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro empty:hidden">
        {falha}
      </p>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={criando || semTurma}>
          {criando ? 'Criando…' : 'Criar'}
        </Button>
      </div>
    </>
  )
}

interface PropsDosCamposDaCriacao {
  readonly formato: FormatoDaDiscursiva
  readonly aoTrocarFormato: (formato: FormatoDaDiscursiva) => void
  readonly turmas: ReturnType<typeof turmasDaProfessora>
  readonly turma: ReturnType<typeof turmaEscolhida>
  readonly aoEscolherTurma: (valor: string) => void
  readonly titulo: string
  readonly aoMudarTitulo: (titulo: string) => void
  readonly erroDoTitulo: string | undefined
  readonly rascunhos: readonly DiscursivaRascunho[]
  readonly aoMudarRascunhos: (rascunhos: readonly DiscursivaRascunho[]) => void
  readonly erros: ErrosDoFormulario | undefined
  readonly desligado: boolean
}

/** Os campos do diálogo, com turma: o que vai escrever, a turma e a disciplina, o título e a primeira questão. */
function CamposDaCriacao({ formato, aoTrocarFormato, turmas, turma, aoEscolherTurma, titulo, aoMudarTitulo, erroDoTitulo: erroDoCampo, rascunhos, aoMudarRascunhos, erros, desligado }: PropsDosCamposDaCriacao) {
  return (
    <>
      <fieldset className="flex min-w-0 flex-col gap-2" disabled={desligado}>
        <legend className="mb-2 font-medium">O que você vai escrever</legend>
        <OptionCard tipo="radio" nome="formato-a-mao" valor="redacao" rotulo="Uma redação" marcada={formato === 'redacao'} desligada={desligado} aoMudar={(marcada) => marcada && aoTrocarFormato('redacao')} />
        <OptionCard tipo="radio" nome="formato-a-mao" valor="discursiva" rotulo="Questões discursivas" marcada={formato === 'discursiva'} desligada={desligado} aoMudar={(marcada) => marcada && aoTrocarFormato('discursiva')} />
      </fieldset>
      <Select rotulo="Turma e disciplina" opcoes={turmas.map((opcao) => ({ valor: opcao.valor, rotulo: opcao.rotulo }))} valor={turma?.valor ?? ''} aoMudar={aoEscolherTurma} desligada={desligado} />
      <FormField rotulo="Título" obrigatorio value={titulo} onChange={(evento) => aoMudarTitulo(evento.target.value)} erro={erroDoCampo} autoComplete="off" disabled={desligado} />
      <FormularioDeDiscursivas rascunhos={rascunhos} aoMudar={aoMudarRascunhos} erros={erros} objetivas={0} artefatoId={undefined} desligado={desligado} podeAcrescentar={formato === 'discursiva'} />
    </>
  )
}

/**
 * "Escrever à mão" em Criados (discursiva-e-redacao, 11.0; RF1, RF2): a redação, ou as discursivas, que a professora escreve do zero, com a turma, a disciplina, o título e a primeira questão. A rubrica pode ser completada
 * no documento criado, que a tela abre. **Nenhum campo vem preenchido** e nada passa por modelo (D55).
 *
 * A `chaveEnvio` é sorteada por tentativa de conteúdo: repetida com o **mesmo** corpo (a rede que demorou, o clique duplo), a API devolve o artefato já gravado; mudado o título, a turma ou qualquer campo, a chave é outra, e
 * a API nunca devolve uma atividade antiga no lugar da que a professora acabou de escrever.
 */
export function EscreverAMao({ aoFechar, aoCriar, focoDeReserva }: PropsDeEscreverAMao) {
  const vinculos = useInfiniteQuery(meusVinculosQueryOptions)
  const turmas = turmasDosVinculos(vinculos.data)
  const [turmaEscolhidaNoSeletor, definirTurma] = useState<string | undefined>(undefined)
  const [formato, definirFormato] = useState<FormatoDaDiscursiva>('redacao')
  const [titulo, definirTitulo] = useState('')
  const [rascunhos, definirRascunhos] = useState<readonly DiscursivaRascunho[]>(() => [discursivaVazia('redacao')])
  const [tentou, definirTentou] = useState(false)
  const ultimoEnvio = useRef<UltimoEnvio | undefined>(undefined)

  const turma = turmaEscolhida(turmas, turmaEscolhidaNoSeletor)
  const tituloLimpo = titulo.trim()
  const erroDoCampoTitulo = erroDoTitulo(tituloLimpo)
  const conferido = conferirDiscursivas(rascunhos, 0)

  const { criar, reservarEnvio } = useCriacaoAMao(aoCriar)

  const trocarFormato = (novo: FormatoDaDiscursiva): void => {
    if (novo === formato) return
    definirFormato(novo)
    definirRascunhos([discursivaVazia(novo)])
    definirTentou(false)
  }

  const confirmar = (): void => {
    definirTentou(true)
    const preparado = prepararEnvio(turma, tituloLimpo, erroDoCampoTitulo, conferido.pedido, ultimoEnvio.current)
    if (preparado === undefined) return
    ultimoEnvio.current = preparado.envio
    if (reservarEnvio()) criar.mutate(preparado.pedido)
  }

  return (
    <Dialog titulo="Escrever à mão" aoFechar={aoFechar} {...(focoDeReserva === undefined ? {} : { focoDeReserva })}>
      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          confirmar()
        }}
        className="mt-4 flex min-w-0 flex-col gap-4"
      >
        <p className="text-sm break-words text-apoio">Você escreve a questão e a rubrica; a correção é sempre sua. Nenhum campo vem preenchido pelo Assistente. {TEXTO_DA_HABILIDADE_DEPOIS}</p>
        <EstadoDasTurmas vinculos={vinculos} semTurma={turmas.length === 0} />
        {turmas.length > 0 && (
          <CamposDaCriacao
            formato={formato}
            aoTrocarFormato={trocarFormato}
            turmas={turmas}
            turma={turma}
            aoEscolherTurma={definirTurma}
            titulo={titulo}
            aoMudarTitulo={definirTitulo}
            erroDoTitulo={tentou ? erroDoCampoTitulo : undefined}
            rascunhos={rascunhos}
            aoMudarRascunhos={definirRascunhos}
            erros={tentou ? conferido.erros : undefined}
            desligado={criar.isPending}
          />
        )}
        <RodapeDoDialogo falha={criar.isError ? textoDaFalhaDoEditor(criar.error, TEXTO_DA_FALHA_DA_CRIACAO) : ''} criando={criar.isPending} semTurma={turmas.length === 0} aoCancelar={aoFechar} />
      </form>
    </Dialog>
  )
}
