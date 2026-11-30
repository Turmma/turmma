import { InvariantException, codigoDaFolhaSchema, type FolhasResponse, type LerFolhaRequest, type MarcaLida } from '@educa/shared'
import { alunosDoAcompanhamento } from '../atividades/prova-online'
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
export const TEXTO_SEM_CAMERA = 'Sem câmera. Escolha as fotos das folhas.'
/** O aviso fixo junto do seletor de fotos: a foto da galeria nasce fora do produto, e ela leva o nome do aluno (AIA, N20). */
export const AVISO_DA_GALERIA = 'Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura.'

export type FolhaDaLista = FolhasResponse['alunos'][number]

export type EstadoDaLinha = 'enviando' | 'lida' | 'nao_enviada' | 'conferir' | 'diferente' | 'fora_da_prova' | 'recusada' | 'dica' | 'ilegivel'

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

/**
 * As marcas de uma folha lida, na posição do caderno: a letra, ou "em branco". **Folha com uma questão em conferência não vira corpo**: `undefined`, e a tela mostra "Confira <n> questões" (a conferência é da 16.0). Nenhuma marca sai
 * `conferida` daqui, e `anulada` nunca: a leitora não decide que uma questão está anulada (RF8).
 */
export function marcasDaLeitura(questoes: readonly QuestaoLida[]): MarcaLida[] | undefined {
  const marcas: MarcaLida[] = []
  for (const questao of questoes) {
    if (questao.leitura.resultado === 'conferencia') return undefined
    marcas.push({ posicao: questao.posicao, marca: questao.leitura.resultado === 'letra' ? questao.leitura.letra : 'branco', conferida: false })
  }
  return marcas
}

/** A foto lida de novo com as mesmas marcas não manda nada de novo: é o que o quadro seguinte da câmera, com a folha parada na frente dela, produz. */
const assinaturaDasMarcas = (questoes: readonly QuestaoLida[]): string => questoes.map((questao) => `${String(questao.posicao)}${questao.leitura.resultado === 'letra' ? questao.leitura.letra : questao.leitura.resultado}`).join('|')

export interface LeituraDeFolhas {
  /** As linhas, a mais nova primeiro. A mesma lista até a próxima mudança. */
  readonly linhas: () => readonly LeituraRow[]
  readonly contagens: () => ContagensLocais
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

export function createLeituraDeFolhas({ lista, save, agendar, sortear }: PartesDaLeitura): LeituraDeFolhas {
  let linhas: readonly LeituraRow[] = []
  let proximoId = 1
  let encerrada = false
  /** As marcas de cada folha da lista que já foi lida, lidas pelo envio **na hora de mandar**: a leitura mais nova de uma folha que recuava vale. */
  const marcasPorCodigo = new Map<string, MarcaLida[]>()
  /** A última leitura de cada folha, pelas marcas: a mesma de novo (o quadro seguinte da câmera) não muda nada. */
  const assinaturas = new Map<string, string>()
  const ouvintes = new Set<() => void>()

  const fila: FilaDeEnvio = createFilaDeEnvio({
    send: async (codigo) => {
      const marcas = marcasPorCodigo.get(codigo)
      if (marcas === undefined) throw new InvariantException('folha na fila sem marcas')
      await save(codigo, { marcas, substituir: false })
    },
    ...(agendar === undefined ? {} : { agendar }),
    ...(sortear === undefined ? {} : { sortear }),
  })

  function publish(novas: readonly LeituraRow[]): void {
    linhas = novas
    for (const ouvinte of ouvintes) ouvinte()
  }

  fila.assinar(() => {
    const novas = comOEstadoDosEnvios(linhas, fila.estadoDe)
    if (novas !== undefined) publish(novas)
  })

  /** O que não é folha da lista: a que não é desta prova, a dica e a foto que o navegador não abriu. O quadro seguinte da câmera, com o mesmo problema à frente dela, não acrescenta outra linha igual. */
  function avisar(estado: 'fora_da_prova' | 'dica' | 'ilegivel', foto: number | undefined, aviso?: AvisoDeLeitura): void {
    if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return
    const anteriores = foto === undefined ? linhas.filter((linha) => linha.estado !== 'dica') : linhas
    publish([{ id: proximoId++, estado, ...(aviso === undefined ? {} : { aviso }), ...(foto === undefined ? {} : { foto }) }, ...anteriores])
  }

  function receberLida(codigo: string, questoes: readonly QuestaoLida[], foto: number | undefined): void {
    const nome = nomeDaFolha(lista(), codigo)
    if (nome === undefined) return avisar('fora_da_prova', foto)
    // A folha que espera ou está no ar sai com as marcas que já tem: a leitura nova dela, igual ou não, espera o fim do envio.
    const doEnvio = fila.estadoDe(codigo)
    const assinatura = assinaturaDasMarcas(questoes)
    // A folha recusada (o erro que o recuo não resolve) só volta à fila pela foto escolhida de novo: o quadro da câmera não a reenvia, nem com outras marcas, para a câmera parada diante dela não virar um PUT a cada quadro (regra 80; Tech Spec §9).
    if (doEnvio === 'recusada' && foto === undefined) return
    const repetida = assinaturas.get(codigo) === assinatura && doEnvio !== 'recusada'
    if (doEnvio === 'esperando' || doEnvio === 'enviando' || repetida) return
    assinaturas.set(codigo, assinatura)
    const marcas = marcasDaLeitura(questoes)
    if (marcas === undefined) {
      marcasPorCodigo.delete(codigo)
      fila.descartar(codigo)
      const duvidas = questoes.filter((questao) => questao.leitura.resultado === 'conferencia').length
      return publish(comAFolha(linhas, proximoId++, { estado: 'conferir', codigo, nome, duvidas }))
    }
    marcasPorCodigo.set(codigo, marcas)
    publish(comAFolha(linhas, proximoId++, { estado: 'enviando', codigo, nome }))
    fila.enfileirar(codigo)
  }

  return {
    linhas: () => linhas,
    contagens: () => ({
      lidas: linhas.filter((linha) => linha.estado === 'lida').length,
      emConferencia: linhas.filter((linha) => linha.estado === 'conferir' || linha.estado === 'diferente').length,
      naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada' || linha.estado === 'recusada').length,
    }),
    receber: (resposta, foto) => {
      if (encerrada || resposta.tipo === 'aguardando') return
      if (resposta.tipo === 'lida') return receberLida(resposta.codigo, resposta.questoes, foto)
      // O quadro da câmera que não abriu não é erro de ninguém: o seguinte vem logo.
      if (resposta.tipo === 'ilegivel') return foto === undefined ? undefined : avisar('ilegivel', foto)
      avisar('dica', foto, resposta.aviso)
    },
    assinar: (ouvinte) => {
      ouvintes.add(ouvinte)
      return () => {
        ouvintes.delete(ouvinte)
      }
    },
    encerrar: () => {
      encerrada = true
      fila.stop()
      marcasPorCodigo.clear()
      assinaturas.clear()
      publish([])
    },
  }
}
