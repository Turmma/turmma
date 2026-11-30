import { geometriaDaFolha, type FolhasResponse, type GeometriaDaFolha, type MarcaDaFolha } from '@educa/shared'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useContext, useEffect, useId, useMemo, useReducer, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { Link, useLocation } from 'wouter'
import { aoTrocarDeSessao } from '../../../api/sessao'
import { LoadingState } from '../../../components/states/index'
import { SignOutContext } from '../../../components/sign-out-context'
import { Button } from '../../../components/ui/Button'
import { Page } from '../../../components/ui/Page'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'
import { usePageTitle } from '../../../document-title'
import { Conferencia } from './Conferencia'
import { DuasLeituras } from './DuasLeituras'
import { folhasQueryOptions, readFolha } from './api'
import {
  AVISO_DA_GALERIA,
  createLeituraDeFolhas,
  textoDaLinha,
  textoDasContagensLocais,
  TEXTO_CAMERA_SEM_FOLHA,
  TEXTO_DA_LISTA_NAO_CARREGADA,
  TEXTO_DO_LEITOR_QUE_NAO_ABRIU,
  TEXTO_PREPARANDO_A_LEITURA,
  TEXTO_SEM_CAMERA,
  type ContagensLocais,
  type LeituraDeFolhas as Leitura,
  type LeituraRow,
} from './leitura-de-folhas'
import type { LeitorDeFolha } from './leitor/abrir-leitor'
import { LADO_MAIOR_DO_BITMAP_PX } from './leitor/constantes'
import type { RespostaDeLeitura } from './leitor/protocolo'

/**
 * A tela de leitura das folhas (prova-no-papel, 15.0; RF5 a RF8 e RF14; Tech Spec §5, passo 4, e §9, "Leitura"; `docs/interface.md` 1.9). Em tela de foco (`isTelaDeFoco`), na escola ativa: a câmera traseira ou "Escolher fotos".
 *
 * - **Nada da prova fica no aparelho** (RF6): a imagem é lida no navegador, por um Web Worker, e **nunca** vira URL de objeto, nem aparece na tela, nem sobe. Sobem só o código e as marcas, e a fila de envio mora na memória da página.
 * - **O leitor só abre com a lista na mão** (`GET …/papel/folhas`): a geometria sai do número de linhas dela (`questoes`), e o nome de cada folha, dela também. Sem a lista, nada é lido.
 * - **Uma leitura por vez**: as fotos uma a uma, e o quadro da câmera seguinte só depois da resposta do anterior, para os bitmaps não se acumularem na fila do worker. Cada leitura tem prazo, e o estouro vira "não abriu".
 */
const PRAZO_DA_LEITURA_MS = 15_000
const ESPERA_ENTRE_QUADROS_MS = 250
/** O lado maior do quadro da câmera que vai ao worker: ele reduz de novo, mas o bitmap que cruza a fronteira já nasce no tamanho de leitura (3072 px, Tech Spec §5.4, "A resolução"). */
const LADO_DO_QUADRO_PX = LADO_MAIOR_DO_BITMAP_PX

type SituacaoDaCamera = 'pedindo' | 'ligada' | 'sem_camera'

/** Roda uma leitura com prazo: o worker que não responde vira `ilegivel`, e o botão não fica preso. O bitmap que o worker não chegou a fechar, fecha-se aqui. */
async function readComPrazo(leitor: LeitorDeFolha, fonte: Blob | ImageBitmap, geometria: GeometriaDaFolha, origem: 'foto' | 'camera'): Promise<RespostaDeLeitura> {
  let relogio: ReturnType<typeof setTimeout> | undefined
  const prazo = new Promise<RespostaDeLeitura>((resolver) => {
    relogio = setTimeout(() => resolver({ tipo: 'ilegivel', id: 0 }), PRAZO_DA_LEITURA_MS)
  })
  try {
    return await Promise.race([leitor.read(fonte, geometria, origem), prazo])
  } finally {
    clearTimeout(relogio)
    if (!(fonte instanceof Blob)) fonte.close()
  }
}

/** O quadro da câmera como bitmap, ou `undefined` se o vídeo ainda não tem imagem. */
async function quadroDaCamera(video: HTMLVideoElement): Promise<ImageBitmap | undefined> {
  if (video.videoWidth === 0 || video.videoHeight === 0) return undefined
  const razao = Math.min(1, LADO_DO_QUADRO_PX / Math.max(video.videoWidth, video.videoHeight))
  return createImageBitmap(video, { resizeWidth: Math.round(video.videoWidth * razao), resizeHeight: Math.round(video.videoHeight * razao) })
}

/** A câmera traseira, parada quando a aba sai da frente e religada quando volta; negada ou ausente, a tela segue só com as fotos. */
function useCamera(): { readonly situacao: SituacaoDaCamera; readonly video: RefObject<HTMLVideoElement | null> } {
  const video = useRef<HTMLVideoElement | null>(null)
  const [situacao, setSituacao] = useState<SituacaoDaCamera>('pedindo')
  useEffect(() => {
    let corrente: MediaStream | undefined
    let abrindo = false
    let vivo = true
    const stop = (): void => {
      for (const trilha of corrente?.getTracks() ?? []) trilha.stop()
      corrente = undefined
      if (video.current !== null) video.current.srcObject = null
    }
    const open = async (): Promise<void> => {
      // A aba que esconde e volta enquanto a câmera ainda é pedida não pede outra: o primeiro fluxo seria sobrescrito e as trilhas dele nunca parariam.
      if (abrindo) return
      abrindo = true
      try {
        // O aparelho sem câmera (ou a página sem contexto seguro) lança aqui, e cai no mesmo lugar da câmera negada.
        const fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: LADO_DO_QUADRO_PX } }, audio: false })
        if (!vivo || document.visibilityState === 'hidden') {
          for (const trilha of fluxo.getTracks()) trilha.stop()
          return
        }
        corrente = fluxo
        if (video.current !== null) {
          video.current.srcObject = fluxo
          await video.current.play().catch(() => undefined)
        }
        setSituacao('ligada')
      } catch {
        if (vivo) setSituacao('sem_camera')
      } finally {
        abrindo = false
      }
    }
    const aoMudarAVisibilidade = (): void => {
      if (document.visibilityState === 'hidden') stop()
      else if (corrente === undefined) void open()
    }
    document.addEventListener('visibilitychange', aoMudarAVisibilidade)
    void open()
    return () => {
      vivo = false
      document.removeEventListener('visibilitychange', aoMudarAVisibilidade)
      stop()
    }
  }, [])
  return { situacao, video }
}

/** O leitor é o pedaço `leitor-folha-*`: sai do primeiro carregamento e só chega com a tela (regra 50, item 1). Encerra quando a tela sai. */
function useLeitor(): { readonly leitor: RefObject<LeitorDeFolha | undefined>; readonly pronto: boolean; readonly falhou: boolean; readonly retry: () => void } {
  const leitor = useRef<LeitorDeFolha | undefined>(undefined)
  const [pronto, setPronto] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  useEffect(() => {
    let vivo = true
    void import('./leitor/abrir-leitor')
      .then(({ openLeitorDeFolha }) => {
        if (!vivo) return
        leitor.current = openLeitorDeFolha()
        setPronto(true)
      })
      // O chunk que não baixou (a rede da escola) ou o Worker que não abriu: a tela diz o que fazer, em vez de deixar o botão desligado sem explicação.
      .catch(() => {
        if (vivo) setFalhou(true)
      })
    return () => {
      vivo = false
      leitor.current?.encerrar()
      leitor.current = undefined
    }
  }, [tentativa])
  const retry = useCallback(() => {
    setFalhou(false)
    setTentativa((n) => n + 1)
  }, [])
  return { leitor, pronto, falhou, retry }
}

interface LeitorEmUso {
  readonly leitura: Leitura
  readonly geometria: GeometriaDaFolha
  readonly leitor: RefObject<LeitorDeFolha | undefined>
  readonly pronto: boolean
}

/** A câmera lê um quadro por vez: o seguinte só vai depois da resposta do anterior. */
function useQuadrosDaCamera({ leitura, geometria, leitor, pronto }: LeitorEmUso, situacao: SituacaoDaCamera, video: RefObject<HTMLVideoElement | null>): void {
  useEffect(() => {
    if (!pronto || situacao !== 'ligada') return undefined
    let vivo = true
    let relogio: ReturnType<typeof setTimeout> | undefined
    const proximo = async (): Promise<void> => {
      const aberto = leitor.current
      const elemento = video.current
      if (!vivo || aberto === undefined || elemento === null) return
      try {
        const quadro = await quadroDaCamera(elemento)
        if (quadro !== undefined && vivo) leitura.receber(await readComPrazo(aberto, quadro, geometria, 'camera'))
      } catch {
        // O quadro que o navegador não abriu (ou a câmera que parou no meio) não é erro de ninguém: o seguinte vem logo.
      } finally {
        if (vivo) relogio = setTimeout(() => void proximo(), ESPERA_ENTRE_QUADROS_MS)
      }
    }
    relogio = setTimeout(() => void proximo(), ESPERA_ENTRE_QUADROS_MS)
    return () => {
      vivo = false
      clearTimeout(relogio)
    }
  }, [pronto, situacao, geometria, leitura, leitor, video])
}

/** As fotos escolhidas, uma por vez: a segunda só abre depois da resposta da primeira. */
function useFotos({ leitura, geometria, leitor }: LeitorEmUso): { readonly lendo: boolean; readonly readFotos: (arquivos: readonly File[]) => Promise<void> } {
  const [lendo, setLendo] = useState(false)
  const readFotos = useCallback(
    async (arquivos: readonly File[]): Promise<void> => {
      const aberto = leitor.current
      if (aberto === undefined) return
      setLendo(true)
      try {
        for (const [indice, arquivo] of arquivos.entries()) leitura.receber(await readComPrazo(aberto, arquivo, geometria, 'foto'), indice + 1)
      } finally {
        setLendo(false)
      }
    },
    [geometria, leitura, leitor],
  )
  return { lendo, readFotos }
}

/** Fechar a aba com folha por conferir ou por enviar pergunta antes: o navegador mostra o aviso dele. */
function useAvisoAoFechar(ligado: boolean): void {
  useEffect(() => {
    if (!ligado) return undefined
    const avisar = (evento: BeforeUnloadEvent): void => evento.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [ligado])
}

interface AcoesDaLinha {
  readonly aoConferir: (codigo: string) => void
  readonly aoVerAsDuas: (codigo: string) => void
}

/** A linha da folha com dúvida oferece "Conferir"; a que a API recusou com outras marcas, "Ver as duas leituras". Os dois de 44 px, com o nome do aluno no nome acessível. */
function AcaoDaLinha({ linha, aoConferir, aoVerAsDuas }: AcoesDaLinha & { readonly linha: LeituraRow }) {
  if (linha.codigo === undefined) return null
  const { codigo } = linha
  if (linha.estado === 'conferir') {
    return (
      <Button variante="secundario" className="mt-2 min-h-11" aria-label={`Conferir a folha de ${linha.nome ?? ''}`} onClick={() => aoConferir(codigo)}>
        Conferir
      </Button>
    )
  }
  if (linha.estado === 'diferente') {
    return (
      <Button variante="secundario" className="mt-2 min-h-11" aria-label={`Ver as duas leituras de ${linha.nome ?? ''}`} onClick={() => aoVerAsDuas(codigo)}>
        Ver as duas leituras
      </Button>
    )
  }
  return null
}

function LinhasDaLeitura({ linhas, aoConferir, aoVerAsDuas }: AcoesDaLinha & { readonly linhas: readonly LeituraRow[] }) {
  return (
    <ul aria-live="polite" aria-label="Folhas lidas" className="m-0 flex min-w-0 list-none flex-col gap-2 p-0">
      {linhas.map((linha) => {
        const { principal, detalhe } = textoDaLinha(linha)
        return (
          <li key={linha.id} data-estado={linha.estado} className="min-w-0 rounded-controle border border-borda bg-superficie p-3 break-words">
            <span className="font-medium text-tinta">{principal}</span>
            {detalhe !== undefined && <span className="mt-1 block text-sm text-sutil">{detalhe}</span>}
            <AcaoDaLinha linha={linha} aoConferir={aoConferir} aoVerAsDuas={aoVerAsDuas} />
          </li>
        )
      })}
    </ul>
  )
}

function PedindoACamera() {
  return (
    <p role="status" className="p-3 text-sm text-sutil">
      Pedindo a câmera…
    </p>
  )
}

function CameraDaLeitura({ situacao, video, semLinhas }: { readonly situacao: SituacaoDaCamera; readonly video: RefObject<HTMLVideoElement | null>; readonly semLinhas: boolean }) {
  if (situacao === 'sem_camera') {
    return (
      <p role="status" className="min-w-0 text-sm break-words text-sutil">
        {TEXTO_SEM_CAMERA}
      </p>
    )
  }
  return (
    <div className="min-w-0 overflow-hidden rounded-cartao border border-borda bg-superficie">
      <video ref={video} muted playsInline aria-label="Câmera da leitura" className="block max-h-[40vh] w-full object-cover" />
      {situacao === 'pedindo' && <PedindoACamera />}
      {situacao === 'ligada' && semLinhas && <p role="status" className="p-3 text-sm text-sutil">{TEXTO_CAMERA_SEM_FOLHA}</p>}
    </div>
  )
}

interface AcoesProps {
  readonly pronto: boolean
  readonly lendo: boolean
  readonly aoEscolher: (arquivos: readonly File[]) => void
  readonly aoTerminar: () => void
}

/** "Escolher fotos" (com o aviso da galeria descrevendo o campo), "Terminar a leitura" e "Sair": os três de 44 px, e os dois de saída com o mesmo peso do que entra (D59). */
function AcoesDaLeitura({ pronto, lendo, aoEscolher, aoTerminar }: AcoesProps) {
  const { sair, saindo } = useContext(SignOutContext)
  const idDoAviso = useId()
  const entrada = useRef<HTMLInputElement | null>(null)
  return (
    <>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button disabled={!pronto || lendo} onClick={() => entrada.current?.click()} className="min-h-11">
          {lendo ? 'Lendo…' : 'Escolher fotos'}
        </Button>
        <input
          ref={entrada}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-describedby={idDoAviso}
          onChange={(evento) => {
            const escolhidas = Array.from(evento.target.files ?? [])
            evento.target.value = ''
            if (escolhidas.length > 0) aoEscolher(escolhidas)
          }}
        />
        <Button variante="secundario" className="min-h-11" onClick={aoTerminar}>
          Terminar a leitura
        </Button>
        <Button variante="secundario" className="min-h-11" onClick={sair} disabled={saindo}>
          {saindo ? 'Saindo…' : 'Sair'}
        </Button>
      </div>
      <p id={idDoAviso} className="min-w-0 text-sm break-words text-sutil">
        {AVISO_DA_GALERIA}
      </p>
    </>
  )
}

/** "Terminar a leitura?" com folha por conferir, por enviar ou enviando: o que se perde vem no resumo, e cancelar é o botão que vem antes. */
function ConfirmarOFim({ contagens, aoConfirmar, aoFechar }: { readonly contagens: ContagensLocais; readonly aoConfirmar: () => void; readonly aoFechar: () => void }) {
  return (
    <ConfirmDialog
      titulo="Terminar a leitura?"
      familia="perigo"
      resumo={[
        { rotulo: 'Em conferência', valor: String(contagens.emConferencia) },
        { rotulo: 'Não enviadas', valor: String(contagens.naoEnviadas) },
        { rotulo: 'Enviando', valor: String(contagens.enviando) },
      ]}
      efeito="As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo."
      rotuloDeConfirmar="Terminar a leitura"
      rotuloDeCancelar="Continuar lendo"
      aoConfirmar={aoConfirmar}
      aoFechar={aoFechar}
    />
  )
}

/** O que está aberto sobre a leitura: a conferência de uma folha, ou as duas leituras de uma. Cada abertura é nova (`abertura`): a que o `409` atrasado trouxe de uma abertura já fechada não acha o que mostrar. */
interface Aberta {
  readonly tipo: 'conferencia' | 'duas'
  readonly codigo: string
  readonly abertura: number
}

/** A tela relê a leitura a cada mudança dela, inclusive a que não mexe nas linhas (a questão seguinte da conferência). */
function useAssinatura(leitura: Leitura): void {
  const [, forcar] = useReducer((n: number) => n + 1, 0)
  useEffect(() => leitura.assinar(forcar), [leitura])
}

/** A resposta de uma gravação só mexe na tela se a janela que a pediu ainda está aberta: a que fechou, ou foi trocada, não reabre nada sobre outra folha. */
function useAindaAberta(): RefObject<boolean> {
  const viva = useRef(true)
  useEffect(() => {
    viva.current = true
    return () => {
      viva.current = false
    }
  }, [])
  return viva
}

interface JanelaProps {
  readonly leitura: Leitura
  readonly aberta: Aberta
  readonly aoFechar: () => void
  readonly aoAbrir: (tipo: Aberta['tipo']) => void
  readonly focoDeReserva: () => void
}

/** A conferência da folha com dúvida: uma questão por vez, e só a última sobe a folha. O erro de gravar fica na janela, onde o professor está. */
function ConferenciaDaTela({ leitura, aberta, aoFechar, aoAbrir, focoDeReserva }: JanelaProps) {
  useAssinatura(leitura)
  const viva = useAindaAberta()
  const [salvando, setSalvando] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const atual = leitura.conferencia(aberta.codigo)
  const semConferencia = atual === undefined
  // A folha que deixou de esperar a escolha (a leitura acabou, a folha subiu) leva a janela com ela.
  useEffect(() => {
    if (semConferencia) aoFechar()
  }, [semConferencia, aoFechar])
  if (atual === undefined) return null
  const confirmar = async (marca: MarcaDaFolha): Promise<void> => {
    setFalhou(false)
    setSalvando(true)
    const desfecho = await leitura.confirmar(atual.codigo, atual.posicao, marca)
    if (!viva.current) return
    setSalvando(false)
    if (desfecho === 'erro') setFalhou(true)
    else if (desfecho === 'diferente') aoAbrir('duas')
    // Os outros desfechos (a folha subiu, saiu da prova, a leitura acabou) tiram a folha da conferência, e é o efeito acima que fecha a janela.
  }
  return (
    <Conferencia
      nome={atual.nome}
      posicao={atual.posicao}
      ordem={atual.ordem}
      total={atual.total}
      recorte={atual.recorte}
      salvando={salvando}
      falhou={falhou}
      aoConfirmar={(marca) => void confirmar(marca)}
      aoFechar={aoFechar}
      focoDeReserva={focoDeReserva}
    />
  )
}

/** As duas leituras da folha que a API recusou: "Ficar com a anterior" não manda nada, "Usar a nova" manda a nova com `substituir`. */
function DuasLeiturasDaTela({ leitura, aberta, aoFechar, focoDeReserva }: JanelaProps) {
  useAssinatura(leitura)
  const [salvando, setSalvando] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const atual = leitura.duasLeituras(aberta.codigo)
  const semLeituras = atual === undefined
  useEffect(() => {
    if (semLeituras) aoFechar()
  }, [semLeituras, aoFechar])
  if (atual === undefined) return null
  const usarANova = async (): Promise<void> => {
    setFalhou(false)
    setSalvando(true)
    const desfecho = await leitura.usarANova(atual.codigo)
    // Sem `viva`: o `aoFechar` desta janela só fecha a própria abertura, e o `setState` de uma tela que já saiu não faz nada.
    setSalvando(false)
    if (desfecho === 'erro') setFalhou(true)
    else aoFechar()
  }
  return (
    <DuasLeituras
      nome={atual.nome}
      anterior={atual.anterior}
      nova={atual.nova}
      salvando={salvando}
      falhou={falhou}
      aoFicarComAAnterior={() => {
        leitura.ficarComAAnterior(atual.codigo)
        aoFechar()
      }}
      aoUsarANova={() => void usarANova()}
      aoFechar={aoFechar}
      focoDeReserva={focoDeReserva}
    />
  )
}

function CorpoDaLeitura({ leitura, questoes, aoTerminar }: { readonly leitura: Leitura; readonly questoes: number; readonly aoTerminar: () => void }) {
  const geometria = useMemo(() => geometriaDaFolha(questoes), [questoes])
  const { situacao, video } = useCamera()
  const { leitor, pronto, falhou, retry } = useLeitor()
  const emUso: LeitorEmUso = { leitura, geometria, leitor, pronto }
  const { lendo, readFotos } = useFotos(emUso)
  useQuadrosDaCamera(emUso, situacao, video)
  const linhas = useSyncExternalStore(leitura.assinar, leitura.linhas)
  const contagens = useRef<HTMLParagraphElement>(null)
  const [aberta, definirAberta] = useState<Aberta | undefined>(undefined)
  const abertura = useRef(0)
  const abrir = useCallback((tipo: Aberta['tipo'], codigo: string): void => {
    abertura.current += 1
    definirAberta({ tipo, codigo, abertura: abertura.current })
  }, [])
  // Fecha só a janela que pediu: a resposta que chega depois de outra abrir não a derruba.
  const fechar = useCallback((numero: number): void => definirAberta((atual) => (atual?.abertura === numero ? undefined : atual)), [])
  // Quando quem abriu a janela saiu da lista (a folha ficou "Lida"), o foco volta ao que a pessoa lê: as contagens.
  const focoDeReserva = useCallback((): void => contagens.current?.focus(), [])
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p ref={contagens} tabIndex={-1} role="status" data-contagens-locais="" className="min-w-0 font-medium break-words text-tinta">
        {textoDasContagensLocais(leitura.contagens())}
      </p>
      <AvisoDoLeitor pronto={pronto} falhou={falhou} aoTentarDeNovo={retry} />
      <CameraDaLeitura situacao={situacao} video={video} semLinhas={linhas.length === 0} />
      <AcoesDaLeitura pronto={pronto} lendo={lendo} aoEscolher={(arquivos) => void readFotos(arquivos)} aoTerminar={aoTerminar} />
      <LinhasDaLeitura linhas={linhas} aoConferir={(codigo) => abrir('conferencia', codigo)} aoVerAsDuas={(codigo) => abrir('duas', codigo)} />
      {aberta !== undefined && (
        <JanelaDaLeitura key={aberta.abertura} leitura={leitura} aberta={aberta} aoFechar={() => fechar(aberta.abertura)} aoAbrir={(tipo) => abrir(tipo, aberta.codigo)} focoDeReserva={focoDeReserva} />
      )}
    </div>
  )
}

function JanelaDaLeitura(props: JanelaProps) {
  return props.aberta.tipo === 'conferencia' ? <ConferenciaDaTela {...props} /> : <DuasLeiturasDaTela {...props} />
}

/** Enquanto o leitor baixa, diz que prepara; se o chunk não veio (a rede da escola), diz o que fazer e oferece tentar de novo. */
function AvisoDoLeitor({ pronto, falhou, aoTentarDeNovo }: { readonly pronto: boolean; readonly falhou: boolean; readonly aoTentarDeNovo: () => void }) {
  if (falhou) {
    return (
      <div className="rounded-cartao border-2 border-erro bg-erro-cx p-4">
        <p role="alert" className="t-apoio text-erro">
          {TEXTO_DO_LEITOR_QUE_NAO_ABRIU}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button className="min-h-11" onClick={aoTentarDeNovo}>
            Tentar de novo
          </Button>
          {/* O `import()` que falhou pode ficar guardado pelo navegador: só recarregar a página o refaz de verdade. */}
          <Button variante="secundario" className="min-h-11" onClick={() => window.location.reload()}>
            Recarregar a página
          </Button>
        </div>
      </div>
    )
  }
  return pronto ? null : (
    <p role="status" className="min-w-0 text-sm break-words text-sutil">
      {TEXTO_PREPARANDO_A_LEITURA}
    </p>
  )
}

/**
 * Quem guarda a leitura: ela nasce **num efeito** e morre no mesmo (a tela que sai, a sessão que troca), e por isso o modo estrito, que monta duas vezes, recebe uma leitura viva na segunda. A fila e as linhas são desta
 * sessão e desta tela: a pessoa seguinte no mesmo aparelho não herda nem manda nada. A lista de agora chega por uma ref, que o efeito de baixo atualiza a cada releitura da consulta.
 */
function useLeituraDaTela(atividadeAplicadaId: string, alunos: FolhasResponse['alunos']): Leitura | undefined {
  const alunosAgora = useRef(alunos)
  useEffect(() => {
    alunosAgora.current = alunos
  }, [alunos])
  const [leitura, setLeitura] = useState<Leitura | undefined>(undefined)
  useEffect(() => {
    const nova = createLeituraDeFolhas({ lista: () => alunosAgora.current, save: (codigo, corpo) => readFolha(atividadeAplicadaId, codigo, corpo) })
    setLeitura(nova)
    const largar = aoTrocarDeSessao(() => nova.encerrar())
    return () => {
      largar()
      nova.encerrar()
    }
  }, [atividadeAplicadaId])
  return leitura
}

/** A falha da lista: a frase da tela e "Tentar de novo". Sem a lista, o leitor nem abre. */
function ErroDaLista({ aoTentarDeNovo }: { readonly aoTentarDeNovo: () => void }) {
  return (
    <div className="rounded-cartao border-2 border-erro bg-erro-cx p-4">
      <p role="alert" className="t-apoio text-erro">
        {TEXTO_DA_LISTA_NAO_CARREGADA}
      </p>
      <div className="mt-3">
        <Button onClick={aoTentarDeNovo}>Tentar de novo</Button>
      </div>
    </div>
  )
}

/** O que sair da leitura pede: com folha em conferência ou não enviada, confirma antes; o navegador também avisa se a aba fecha. Sair é uma regra só, por "Voltar" ou por "Terminar a leitura". */
function useSaidaDaLeitura(leitura: Leitura) {
  const [, navegar] = useLocation()
  useSyncExternalStore(leitura.assinar, leitura.linhas)
  const [confirmando, setConfirmando] = useState(false)
  const contagens = leitura.contagens()
  // A folha "Enviando" também se perderia: `fila.stop()` descarta a que espera vaga e o resultado da que está no ar (regra 80, item 6).
  const pendencias = contagens.emConferencia > 0 || contagens.naoEnviadas > 0 || contagens.enviando > 0
  useAvisoAoFechar(pendencias)
  const terminar = (): void => {
    leitura.encerrar()
    if (window.history.length > 1) window.history.back()
    else navegar('/turmas')
  }
  const pedirParaSair = (): void => (pendencias ? setConfirmando(true) : terminar())
  return { contagens, confirmando, continuarLendo: () => setConfirmando(false), terminar, pedirParaSair }
}

/** O "Voltar" do alto: o que ele faz é de quem o recebe (a leitura, que pergunta se há folha pendente, ou a lista que ainda não carregou, que volta direto). */
function Voltar({ aoVoltar }: { readonly aoVoltar: () => void }) {
  return (
    <Link
      to="/turmas"
      className="inline-flex min-h-11 items-center gap-2 self-start text-caramelo-texto underline"
      onClick={(evento) => {
        evento.preventDefault()
        aoVoltar()
      }}
    >
      Voltar
    </Link>
  )
}

/** A tela com a leitura viva: o corpo, o "Voltar" e a pergunta de quem sai com folha pendente. */
function DaLeitura({ leitura, questoes }: { readonly leitura: Leitura; readonly questoes: number }) {
  const { contagens, confirmando, continuarLendo, terminar, pedirParaSair } = useSaidaDaLeitura(leitura)
  return (
    <Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={pedirParaSair} />}>
      <CorpoDaLeitura leitura={leitura} questoes={questoes} aoTerminar={pedirParaSair} />
      {confirmando && <ConfirmarOFim contagens={contagens} aoConfirmar={terminar} aoFechar={continuarLendo} />}
    </Page>
  )
}

/** A leitura nasce aqui, num efeito, e a tela só aparece com ela. */
function ComALeitura({ atividadeAplicadaId, questoes, alunos }: { readonly atividadeAplicadaId: string; readonly questoes: number; readonly alunos: FolhasResponse['alunos'] }) {
  const leitura = useLeituraDaTela(atividadeAplicadaId, alunos)
  return leitura === undefined ? null : <DaLeitura leitura={leitura} questoes={questoes} />
}

/** A moldura: título, a volta, e os estados de antes do dado (regra 50, item 5). O leitor só abre com a lista. */
export default function LeituraDeFolhas({ atividadeAplicadaId }: { readonly atividadeAplicadaId: string }) {
  usePageTitle('Ler folhas')
  const [, navegar] = useLocation()
  const folhas = useQuery(folhasQueryOptions(atividadeAplicadaId))
  if (folhas.data !== undefined) return <ComALeitura key={atividadeAplicadaId} atividadeAplicadaId={atividadeAplicadaId} questoes={folhas.data.questoes} alunos={folhas.data.alunos} />
  return (
    <Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={() => (window.history.length > 1 ? window.history.back() : navegar('/turmas'))} />}>
      {folhas.isPending && <LoadingState rotulo="Carregando a turma…" />}
      {folhas.isError && <ErroDaLista aoTentarDeNovo={() => void folhas.refetch({ cancelRefetch: false })} />}
    </Page>
  )
}
