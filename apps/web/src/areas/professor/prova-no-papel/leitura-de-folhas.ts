import { InvariantException, codigoDaFolhaSchema, type FolhasResponse, type LerFolhaRequest, type MarcaDaFolha, type MarcaLida } from '@educa/shared'
import { alunosDoAcompanhamento } from '../atividades/prova-online'
import { createConferencias, createTrocas, marcasConferidas, type ConferenciaDaFolha, type ContextoDaConferencia, type DesfechoDaConfirmacao, type DesfechoDaTroca, type DuasLeiturasDaFolha } from './conferencia-de-folhas'
import { createFilaDeEnvio, type EstadoDoEnvio, type FilaDeEnvio } from './fila-de-envio'
import { TEXTO_DO_AVISO, type AvisoDeLeitura } from './leitor/constantes'
import type { QuestaoLida } from './leitor/leitor'
import type { RespostaDeLeitura } from './leitor/protocolo'

/**
 * A leitura das folhas, do lado da tela (prova-no-papel, 15.0; RF5 a RF8, RF13 e RF14; Tech Spec §5, passo 4, e §9, "Leitura"): o que cada resposta do leitor vira na lista, o que sobe à API e as contagens de
 * quem está lendo. **Nada daqui vai ao armazenamento do navegador, e nenhuma imagem passa por aqui**: o leitor devolve o código e a leitura de cada questão, e só isso fica na memória da página.
 *
 * O código lido do QR é texto que veio do aparelho: ele só vale se está **na lista que a API devolveu** (`GET …/papel/folhas`), e a folha que não está nela nunca chega à API (RF7). A API confere de novo, com a escola e a
 * aplicação do token.
 */
export const TEXTO_DA_FOLHA_FORA_DA_PROVA = 'Esta folha não é desta prova.'
export const TEXTO_DA_LEITURA_DIFERENTE = 'Esta folha já foi lida com outras marcas.'
export const TEXTO_DA_FOLHA_NAO_ENVIADA = 'Não enviada, tentando de novo'
export const TEXTO_DA_FOTO_QUE_NAO_ABRIU = 'Não foi possível ler esta foto. Escolha outra.'
export const TEXTO_DA_LISTA_NAO_CARREGADA = 'Não foi possível carregar a turma. Tente de novo.'
export const TEXTO_PREPARANDO_A_LEITURA = 'Preparando a leitura…'
export const TEXTO_DO_LEITOR_QUE_NAO_ABRIU = 'Não foi possível preparar a leitura. Tente de novo.'
export const TEXTO_DA_FOLHA_RECUSADA = 'Não foi possível salvar. Escolha a foto desta folha de novo.'
export const TEXTO_CAMERA_SEM_FOLHA = 'Aponte a câmera para uma folha inteira, com o código à vista.'
export const TEXTO_SEM_CAMERA = 'Sem câmera. Escolha as fotos das folhas.'
/** O aviso fixo junto do seletor de fotos: a foto da galeria nasce fora do produto, e ela leva o nome do aluno (AIA, N20). */
export const AVISO_DA_GALERIA = 'Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura.'

export type FolhaDaLista = FolhasResponse['alunos'][number]

export type EstadoDaLinha = 'enviando' | 'lida' | 'mantida' | 'nao_enviada' | 'conferir' | 'diferente' | 'fora_da_prova' | 'recusada' | 'dica' | 'ilegivel'

export interface LeituraRow {
  readonly id: number
  readonly estado: EstadoDaLinha
  /** O código da folha, quando a linha é de uma folha da lista. Não vai à tela. */
  readonly codigo?: string
  /** O nome como a lista da turma o escreve ("Ana Souza (1 de 2)"). */
  readonly nome?: string
  /** Quantas questões esperam a conferência (16.0), no estado `conferir`. */
  readonly duvidas?: number
  readonly aviso?: AvisoDeLeitura
  /** De qual foto da escolha veio a linha (de 1), nas linhas que não são de folha da lista (a que não é desta prova, a que não abriu). */
  readonly foto?: number
}

/** As três contagens de quem está lendo (RF14), que o painel completa com as da API. */
export interface ContagensLocais {
  readonly lidas: number
  readonly emConferencia: number
  readonly naoEnviadas: number
  /** A folha que espera vaga na fila ou está no ar: não entra no texto das contagens (RF14), mas sair da leitura a perderia (`fila.stop()`), e por isso conta como pendente na saída (regra 80, item 6). */
  readonly enviando: number
}

/** As contagens de quem está lendo, em texto (RF14): "2 lidas · 1 em conferência · 0 não enviadas". Quem lê vê o que é dele agora; o painel soma o que a API já tem. */
export function textoDasContagensLocais({ lidas, emConferencia, naoEnviadas }: ContagensLocais): string {
  return `${String(lidas)} lidas · ${String(emConferencia)} em conferência · ${String(naoEnviadas)} não enviadas`
}

/** "Confira <n> questões" (e "Confira 1 questão"). */
export const textoDaConferencia = (duvidas: number): string => `Confira ${String(duvidas)} ${duvidas === 1 ? 'questão' : 'questões'}`

interface TextoDaLinha {
  readonly principal: string
  readonly detalhe?: string
}

/** O que cada estado diz: a frase principal e, quando o nome vem sozinho, o que fazer. A foto, quando a linha é de uma, abre a frase ("Foto 3: …"). */
const TEXTO_POR_ESTADO: Readonly<Record<EstadoDaLinha, (linha: LeituraRow, daFoto: string) => TextoDaLinha>> = {
  lida: (linha) => ({ principal: `Lida: ${linha.nome ?? ''}` }),
  mantida: (linha) => ({ principal: `Leitura anterior mantida: ${linha.nome ?? ''}` }),
  enviando: (linha) => ({ principal: `Enviando: ${linha.nome ?? ''}` }),
  nao_enviada: (linha) => ({ principal: linha.nome ?? '', detalhe: TEXTO_DA_FOLHA_NAO_ENVIADA }),
  conferir: (linha) => ({ principal: linha.nome ?? '', detalhe: textoDaConferencia(linha.duvidas ?? 0) }),
  diferente: (linha) => ({ principal: linha.nome ?? '', detalhe: TEXTO_DA_LEITURA_DIFERENTE }),
  recusada: (linha) => ({ principal: linha.nome ?? '', detalhe: TEXTO_DA_FOLHA_RECUSADA }),
  fora_da_prova: (_linha, daFoto) => ({ principal: `${daFoto}${TEXTO_DA_FOLHA_FORA_DA_PROVA}` }),
  dica: (linha, daFoto) => ({ principal: `${daFoto}${linha.aviso === undefined ? '' : TEXTO_DO_AVISO[linha.aviso]}` }),
  ilegivel: (_linha, daFoto) => ({ principal: `${daFoto}${TEXTO_DA_FOTO_QUE_NAO_ABRIU}` }),
}

export function textoDaLinha(linha: LeituraRow): TextoDaLinha {
  return TEXTO_POR_ESTADO[linha.estado](linha, linha.foto === undefined ? '' : `Foto ${String(linha.foto)}: `)
}

/** As marcas de uma folha lida sem nenhuma escolha do professor. **Folha com uma questão em conferência não vira corpo**: `undefined`, e a tela mostra "Confira <n> questões" e abre a conferência (16.0). */
export const marcasDaLeitura = (questoes: readonly QuestaoLida[]): MarcaLida[] | undefined => marcasConferidas(questoes, new Map())

/** A foto lida de novo com as mesmas marcas não manda nada de novo: é o que o quadro seguinte da câmera, com a folha parada na frente dela, produz. */
const assinaturaDasMarcas = (questoes: readonly QuestaoLida[]): string => questoes.map((questao) => `${String(questao.posicao)}${questao.leitura.resultado === 'letra' ? questao.leitura.letra : questao.leitura.resultado}`).join('|')

export interface LeituraDeFolhas {
  /** As linhas, a mais nova primeiro. A mesma lista até a próxima mudança. */
  readonly linhas: () => readonly LeituraRow[]
  readonly contagens: () => ContagensLocais
  /** A conferência da folha com dúvida (16.0), ou `undefined` se ela não espera nenhuma escolha. */
  readonly conferencia: (codigo: string) => ConferenciaDaFolha | undefined
  /** O professor escolheu a marca da questão em dúvida (`conferida: true` só nela). A última da folha sobe a folha inteira, na hora, e **não passa pela fila**: o erro volta ao diálogo. */
  readonly confirmar: (codigo: string, posicao: number, marca: MarcaDaFolha) => Promise<DesfechoDaConfirmacao>
  /** As duas leituras da folha que a API recusou com `LEITURA_DIFERENTE`, ou `undefined` sem elas. */
  readonly duasLeituras: (codigo: string) => DuasLeiturasDaFolha | undefined
  /** "Usar a nova": o mesmo corpo da leitura, agora com `substituir`. */
  readonly usarANova: (codigo: string) => Promise<DesfechoDaTroca>
  /** "Ficar com a anterior": nada sobe, e a folha deixa de esperar. */
  readonly ficarComAAnterior: (codigo: string) => void
  /** O que o leitor respondeu para uma foto (`foto` é o número dela na escolha) ou para um quadro da câmera (`foto` ausente). `aguardando` não muda nada. */
  readonly receber: (resposta: RespostaDeLeitura, foto?: number) => void
  readonly assinar: (ouvinte: () => void) => () => void
  /** A sessão acabou, ou a tela saiu: nenhum envio sai depois, e as linhas somem. */
  readonly encerrar: () => void
}

interface PartesDaLeitura {
  /** A lista de agora, relida pela tela: `undefined` até ela chegar. Sem ela, nada é lido. */
  readonly lista: () => readonly FolhaDaLista[] | undefined
  /** O `PUT …/papel/leituras/:codigo`. */
  readonly save: (codigo: string, corpo: LerFolhaRequest) => Promise<unknown>
  readonly agendar?: (funcao: () => void, esperaMs: number) => () => void
  readonly sortear?: () => number
}

const ESTADO_DA_LINHA_DO_ENVIO: Readonly<Record<EstadoDoEnvio, EstadoDaLinha>> = {
  esperando: 'enviando',
  enviando: 'enviando',
  recuando: 'nao_enviada',
  enviada: 'lida',
  diferente: 'diferente',
  fora_da_prova: 'fora_da_prova',
  recusada: 'recusada',
}

/** O nome da folha pelo código, **só dentro da lista** (RF7): o formato do código vem antes da procura, e quem não está nela não chega à API. */
function nomeDaFolha(alunos: readonly FolhaDaLista[] | undefined, codigo: string): string | undefined {
  if (alunos === undefined || !codigoDaFolhaSchema.safeParse(codigo).success) return undefined
  return alunosDoAcompanhamento(alunos).find((item) => item.aluno.codigo === codigo)?.nomeNaTela
}

/** As linhas depois de uma folha lida: a dica da câmera, que já não vale, sai; a folha lida de novo fica na linha dela, e a nova vai ao topo. */
function comAFolha(linhas: readonly LeituraRow[], id: number, nova: Omit<LeituraRow, 'id'> & { readonly codigo: string }): readonly LeituraRow[] {
  const semDica = linhas.filter((linha) => linha.estado !== 'dica')
  const existente = semDica.find((linha) => linha.codigo === nova.codigo)
  if (existente === undefined) return [{ id, ...nova }, ...semDica]
  return semDica.map((linha) => (linha === existente ? { id: linha.id, ...nova } : linha))
}

/** As linhas com o estado que a fila de envio dá a cada folha: a resposta de um envio marca a linha da folha dele, pelo código, e nunca a última. */
function comOEstadoDosEnvios(linhas: readonly LeituraRow[], estadoDe: (codigo: string) => EstadoDoEnvio | undefined): readonly LeituraRow[] | undefined {
  let mudou = false
  const novas = linhas.map((linha) => {
    const doEnvio = linha.codigo === undefined ? undefined : estadoDe(linha.codigo)
    const estado = doEnvio === undefined ? undefined : ESTADO_DA_LINHA_DO_ENVIO[doEnvio]
    if (estado === undefined || estado === linha.estado) return linha
    mudou = true
    return { ...linha, estado }
  })
  return mudou ? novas : undefined
}

interface PartesDaFila {
  readonly save: PartesDaLeitura['save']
  readonly marcas: ReadonlyMap<string, MarcaLida[]>
  readonly guardarAnterior: (codigo: string, erro: unknown) => void
  readonly linhas: () => readonly LeituraRow[]
  /** A fila mudou de estado: a linha de cada folha dela diz o estado novo. */
  readonly publish: (novas: readonly LeituraRow[]) => void
  readonly agendar?: PartesDaLeitura['agendar']
  readonly sortear?: PartesDaLeitura['sortear']
}

/** A fila de envio das folhas sem dúvida: cada envio lê as marcas da folha **na hora de mandar**, e o `LEITURA_DIFERENTE` guarda as marcas que a API já tinha antes de a linha dizer "outras marcas". */
function filaDasFolhas({ save, marcas, guardarAnterior, linhas, publish, agendar, sortear }: PartesDaFila): FilaDeEnvio {
  const fila = createFilaDeEnvio({
    send: async (codigo) => {
      const doEnvio = marcas.get(codigo)
      if (doEnvio === undefined) throw new InvariantException('folha na fila sem marcas')
      try {
        await save(codigo, { marcas: doEnvio, substituir: false })
      } catch (erro) {
        guardarAnterior(codigo, erro)
        throw erro
      }
    },
    ...(agendar === undefined ? {} : { agendar }),
    ...(sortear === undefined ? {} : { sortear }),
  })
  fila.assinar(() => {
    const novas = comOEstadoDosEnvios(linhas(), fila.estadoDe)
    if (novas !== undefined) publish(novas)
  })
  return fila
}

/** Quem ouve a leitura: a tela assina, e cada mudança (nas linhas ou só na conferência) avisa a todos. */
function createAvisos(): { readonly assinar: LeituraDeFolhas['assinar']; readonly notificar: () => void } {
  const ouvintes = new Set<() => void>()
  return {
    assinar: (ouvinte) => {
      ouvintes.add(ouvinte)
      return () => void ouvintes.delete(ouvinte)
    },
    notificar: () => ouvintes.forEach((ouvinte) => ouvinte()),
  }
}

/** A foto que não deve mexer na folha: a recusada que a câmera não reenvia, a que espera ou está no ar, e a que repete as marcas da última leitura. */
function deveEsperar(doEnvio: EstadoDoEnvio | undefined, repetida: boolean, daCamera: boolean): boolean {
  if (doEnvio === 'recusada') return daCamera
  return doEnvio === 'esperando' || doEnvio === 'enviando' || repetida
}

/** As contagens de quem está lendo, das linhas de agora: a folha cuja leitura anterior ficou conta como lida. */
const contagensDasLinhas = (linhas: readonly LeituraRow[]): ContagensLocais => ({
  lidas: linhas.filter((linha) => linha.estado === 'lida' || linha.estado === 'mantida').length,
  emConferencia: linhas.filter((linha) => linha.estado === 'conferir' || linha.estado === 'diferente').length,
  naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada' || linha.estado === 'recusada').length,
  enviando: linhas.filter((linha) => linha.estado === 'enviando').length,
})

/** O que não é folha da lista (a que não é desta prova, a dica, a foto que o navegador não abriu) entra no topo. O quadro seguinte da câmera, com o mesmo problema à frente dela, não acrescenta outra linha igual: `undefined`. */
function comOAviso(linhas: readonly LeituraRow[], id: number, estado: 'fora_da_prova' | 'dica' | 'ilegivel', foto: number | undefined, aviso?: AvisoDeLeitura): readonly LeituraRow[] | undefined {
  if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return undefined
  const mantidas = foto === undefined ? linhas.filter((linha) => linha.estado !== 'dica') : linhas
  return [{ id, estado, ...(aviso === undefined ? {} : { aviso }), ...(foto === undefined ? {} : { foto }) }, ...mantidas]
}

export function createLeituraDeFolhas({ lista, save, agendar, sortear }: PartesDaLeitura): LeituraDeFolhas {
  let linhas: readonly LeituraRow[] = []
  let proximoId = 1
  let encerrada = false
  /** As marcas de cada folha da lista que já foi lida, lidas pelo envio **na hora de mandar**: a leitura mais nova de uma folha que recuava vale. */
  const marcasPorCodigo = new Map<string, MarcaLida[]>()
  /** A última leitura de cada folha, pelas marcas: a mesma de novo (o quadro seguinte da câmera) não muda nada. */
  const assinaturas = new Map<string, string>()
  const { assinar, notificar } = createAvisos()
  const publish = (novas: readonly LeituraRow[]): void => {
    linhas = novas
    notificar()
  }
  const contexto: ContextoDaConferencia = {
    nomeDaFolha: (codigo) => nomeDaFolha(lista(), codigo),
    save,
    marcas: marcasPorCodigo,
    gravando: new Set(),
    estaDiferente: (codigo) => linhas.some((linha) => linha.codigo === codigo && linha.estado === 'diferente'),
    pousar: (codigo, nome, estado) => publish(comAFolha(linhas, proximoId++, { estado, codigo, nome })),
    esquecerNaFila: (codigo) => fila.descartar(codigo),
    encerrada: () => encerrada,
    notificar,
  }
  const trocas = createTrocas(contexto)
  const conferencias = createConferencias(contexto, trocas.guardarAnterior)
  const fila = filaDasFolhas({
    save,
    marcas: marcasPorCodigo,
    guardarAnterior: trocas.guardarAnterior,
    linhas: () => linhas,
    publish,
    ...(agendar === undefined ? {} : { agendar }),
    ...(sortear === undefined ? {} : { sortear }),
  })

  function avisar(estado: 'fora_da_prova' | 'dica' | 'ilegivel', foto: number | undefined, aviso?: AvisoDeLeitura): void {
    const novas = comOAviso(linhas, proximoId++, estado, foto, aviso)
    if (novas !== undefined) publish(novas)
  }

  function receberLida(codigo: string, questoes: readonly QuestaoLida[], foto: number | undefined): void {
    const nome = nomeDaFolha(lista(), codigo)
    if (nome === undefined) return avisar('fora_da_prova', foto)
    // A folha que está sendo gravada pela conferência ou pela troca não muda de marcas debaixo do `PUT`.
    if (contexto.gravando.has(codigo)) return
    // A folha que espera ou está no ar sai com as marcas que já tem: a leitura nova dela, igual ou não, espera o fim do envio.
    const assinatura = assinaturaDasMarcas(questoes)
    // A folha recusada (o erro que o recuo não resolve) só volta à fila pela foto escolhida de novo: o quadro da câmera não a reenvia, nem com outras marcas, para a câmera parada diante dela não virar um PUT a cada quadro (regra 80; Tech Spec §9).
    if (deveEsperar(fila.estadoDe(codigo), assinaturas.get(codigo) === assinatura, foto === undefined)) return
    assinaturas.set(codigo, assinatura)
    const marcas = marcasDaLeitura(questoes)
    if (marcas === undefined) {
      fila.descartar(codigo)
      return publish(comAFolha(linhas, proximoId++, { estado: 'conferir', codigo, nome, duvidas: conferencias.guardar(codigo, questoes) }))
    }
    conferencias.largar(codigo)
    marcasPorCodigo.set(codigo, marcas)
    publish(comAFolha(linhas, proximoId++, { estado: 'enviando', codigo, nome }))
    fila.enfileirar(codigo)
  }

  return {
    linhas: () => linhas,
    contagens: () => contagensDasLinhas(linhas),
    conferencia: conferencias.conferencia,
    confirmar: conferencias.confirmar,
    duasLeituras: trocas.duasLeituras,
    usarANova: trocas.usarANova,
    ficarComAAnterior: trocas.ficarComAAnterior,
    receber: (resposta, foto) => {
      if (encerrada || resposta.tipo === 'aguardando') return
      if (resposta.tipo === 'lida') return receberLida(resposta.codigo, resposta.questoes, foto)
      // O quadro da câmera que não abriu não é erro de ninguém: o seguinte vem logo.
      if (resposta.tipo === 'ilegivel') return foto === undefined ? undefined : avisar('ilegivel', foto)
      avisar('dica', foto, resposta.aviso)
    },
    assinar,
    encerrar: () => {
      encerrada = true
      fila.stop()
      marcasPorCodigo.clear()
      assinaturas.clear()
      conferencias.clear()
      trocas.clear()
      publish([])
    },
  }
}
