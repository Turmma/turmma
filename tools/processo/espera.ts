// A espera por uma linha (X9, techspec §5.1, item 2 e "Correção") e a linha da correção avulsa.
//
//   node tools/processo/linhas.ts avulsa <n> <checkout>     dá a linha n à correção do andar, com o ambiente n
//   node tools/processo/linhas.ts avulsa --soltar <slug>    solta a linha dela
//   node tools/processo/linhas.ts avulsa --desistir <slug>  tira a correção da espera (avulsa ou de spec)
//
// A correção avulsa e a da spec atual que não acham linha entram em `espera`, no registro da máquina, por ordem de chegada:
// a primeira linha que se soltar é delas, antes de tarefa nova das duas specs. Na fila só conta quem tem andar e ainda não
// tem linha: andar apagado não segura ninguém, e a morte entre a gravação da linha e a saída da fila não trava. A entrada
// que essa morte deixa sai de vez quando a correção deixa a linha: no `encontro`, no `abandonar` e no `--soltar`.
//
// Não importa `prioridade.ts` nem `linhas.ts`, que o importam.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  type Andar,
  CAMINHO_DA_AVULSA,
  comAMaquina,
  DONA_AVULSA,
  type EmEspera,
  linhasLivres,
  type Maquina,
  ocupacoes,
  type OpcoesDaMaquina,
  ORQUESTRADOR_SEM_DONO,
  PREFIXO_DA_BRANCH_DE_CORRECAO,
  quadroValido,
  recusaDaLinhaDeOutra,
  type Registro,
} from './maquina.ts'
import { branchDe, gravarPorRenomeacao, hora, MAXIMO_DE_LINHAS, PREFIXO_DA_BRANCH_DE_SPEC, recusa, type Resultado, terminaisDa, tenta } from './quadro.ts'
import { anotar } from './tempo.ts'

const branchDeQuemEspera = (item: EmEspera) =>
  item.dona === DONA_AVULSA ? `${PREFIXO_DA_BRANCH_DE_CORRECAO}${item.slug}` : `${PREFIXO_DA_BRANCH_DE_SPEC}${item.dona}`

const temLinha = (andar: Andar, item: EmEspera): boolean =>
  item.dona === DONA_AVULSA ? ocupacoes([andar]).length > 0 : (quadroValido(andar)?.linhas.some((linha) => linha.correcao === item.slug) ?? false)

/** Quem conta na espera, em ordem de chegada: tem andar, e ainda não tem linha. */
export function naFila(registro: Registro, andares: readonly Andar[]): EmEspera[] {
  return registro.espera.filter((item) => {
    const andar = andares.find((candidato) => candidato.branch === branchDeQuemEspera(item))
    return andar !== undefined && !temLinha(andar, item)
  })
}

/** Quem está à frente de quem pede: quem chegou antes dele. Quem não está na fila tem a fila inteira à frente. */
export function aFrenteDe(fila: readonly EmEspera[], ehQuemPede: (item: EmEspera) => boolean): EmEspera[] {
  const posicao = fila.findIndex(ehQuemPede)
  return posicao === -1 ? [...fila] : fila.slice(0, posicao)
}

/** Item 2 da partida: as linhas livres não passam de quem está à frente. `null` quando sobra linha para quem pede. */
export function recusaDaEspera(frente: readonly EmEspera[], livres: number): string | null {
  const [primeira] = frente
  if (primeira === undefined || livres > frente.length) return null
  return `a correção ${primeira.slug} espera linha desde ${hora(primeira.desde)}, e vem antes.`
}

const ehA = (dona: string, slug: string | null) => (item: EmEspera) => item.dona === dona && item.slug === slug

/** Põe a correção no fim da fila (quem já está mantém o lugar) e diz a posição dela. Sai com 1: ela não partiu. */
export function entrarNaEspera({ registro, andares, gravar }: Maquina, pedido: Omit<EmEspera, 'desde'>, agora = new Date()): Resultado {
  const mesma = ehA(pedido.dona, pedido.slug)
  if (!registro.espera.some(mesma)) {
    registro.espera.push({ ...pedido, desde: agora.toISOString() })
    gravar()
  }
  const posicao = naFila(registro, andares).findIndex(mesma) + 1
  return { codigo: 1, texto: `Sem linha livre: a correção ${pedido.slug} está na espera, em ${String(posicao)}º lugar. Ela recebe a primeira que terminar.` }
}

/** Sem slug (a linha era de tarefa), não tira ninguém. */
export function sairDaEspera(registro: Registro, dona: string, slug: string | null): void {
  const mesma = ehA(dona, slug)
  registro.espera = registro.espera.filter((item) => !mesma(item))
}

/** Quem o encontro manda avisar pela espera: os primeiros da fila, tantos quantas linhas há livres. */
export function avisoDaEspera({ registro, andares }: Pick<Maquina, 'registro' | 'andares'>): string[] {
  return naFila(registro, andares)
    .slice(0, linhasLivres(ocupacoes(andares)).length)
    .map((item) => `Avise o ${item.orquestrador}: a correção ${item.slug} espera linha, e a que se soltou é dela.`)
}

export interface OpcoesDaAvulsa extends OpcoesDaMaquina {
  /** O `MAESTRI_TERMINAL_ID` de quem pede: é por ele que se acha o Orquestrador a avisar. */
  terminalId?: string | undefined
  agora?: Date
}

/** Dá a linha `numero` à correção avulsa do checkout, ou a põe na espera. */
export async function avulsa(raiz: string, numero: number, checkoutDado: string, opcoes: OpcoesDaAvulsa = {}): Promise<Resultado> {
  if (!Number.isInteger(numero) || numero < 1 || numero > MAXIMO_DE_LINHAS) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
  const checkout = resolve(raiz, checkoutDado)
  if (!existsSync(checkout)) return recusa(`${checkout} não existe`)
  const branch = branchDe(checkout)
  if (!branch.startsWith(PREFIXO_DA_BRANCH_DE_CORRECAO)) return recusa(`${checkout} está na branch "${branch}", e a linha avulsa é de um andar ${PREFIXO_DA_BRANCH_DE_CORRECAO}<slug>`)
  const comum = (pasta: string) => tenta(pasta, 'rev-parse', '--path-format=absolute', '--git-common-dir').saida
  if (comum(checkout) !== comum(raiz)) return recusa(`${checkout} não é um checkout deste repositório`)
  const slug = branch.slice(PREFIXO_DA_BRANCH_DE_CORRECAO.length)
  return comAMaquina(raiz, opcoes, (maquina): Resultado => {
    const { registro, andares, gravar } = maquina
    const emUso = ocupacoes(andares)
    const jaTem = emUso.find((ocupacao) => ocupacao.dona === branch)
    if (jaTem !== undefined && jaTem.linha !== numero) {
      return recusa(`a correção avulsa ${slug} já está na linha ${String(jaTem.linha)}. Solte com \`node tools/processo/linhas.ts avulsa --soltar ${slug}\``)
    }
    if (jaTem === undefined) {
      const livres = linhasLivres(emUso)
      if (livres.length <= aFrenteDe(naFila(registro, andares), ehA(DONA_AVULSA, slug)).length) {
        const orquestrador = registro.specs.find((spec) => spec.terminalId === opcoes.terminalId)?.orquestrador || ORQUESTRADOR_SEM_DONO
        return entrarNaEspera(maquina, { slug, dona: DONA_AVULSA, orquestrador }, opcoes.agora)
      }
      const deOutra = recusaDaLinhaDeOutra(emUso, numero, branch)
      if (deOutra !== null) return recusa(deOutra)
    }
    mkdirSync(join(checkout, '.processo'), { recursive: true })
    writeFileSync(join(checkout, '.processo', 'ambiente'), `${String(numero)}\n`)
    gravarPorRenomeacao(join(checkout, CAMINHO_DA_AVULSA), { slug, linha: numero, desde: (opcoes.agora ?? new Date()).toISOString() })
    sairDaEspera(registro, DONA_AVULSA, slug)
    gravar()
    const aviso = anotar(raiz, { dono: DONA_AVULSA, linha: numero, evento: 'avulsa', correcao: slug }, opcoes.agora)
    const feito = `Linha ${String(numero)} com a correção avulsa ${slug}, em ${checkout}, com o ambiente de teste ${String(numero)}. Terminais: ${terminaisDa(numero)}.`
    return { codigo: 0, texto: [feito, aviso].filter((parte) => parte !== '').join('\n') }
  })
}

export async function soltarAvulsa(raiz: string, slug: string, opcoes: OpcoesDaAvulsa = {}): Promise<Resultado> {
  return comAMaquina(raiz, opcoes, ({ registro, andares, gravar }): Resultado => {
    const andar = andares.find((candidato) => candidato.branch === `${PREFIXO_DA_BRANCH_DE_CORRECAO}${slug}`)
    const [ocupacao] = andar === undefined ? [] : ocupacoes([andar])
    if (andar === undefined || ocupacao === undefined) return recusa(`a correção ${slug} não tem linha`)
    rmSync(join(andar.pasta, CAMINHO_DA_AVULSA))
    sairDaEspera(registro, DONA_AVULSA, slug)
    gravar()
    const aviso = anotar(raiz, { dono: DONA_AVULSA, linha: ocupacao.linha, evento: 'soltou', correcao: slug }, opcoes.agora)
    return { codigo: 0, texto: [`Linha ${String(ocupacao.linha)} solta: a correção avulsa ${slug} deixou de ser dela.`, aviso].filter((parte) => parte !== '').join('\n') }
  })
}

/** Tira a correção da espera, seja avulsa ou de uma spec. */
export async function desistir(raiz: string, slug: string, opcoes: OpcoesDaMaquina = {}): Promise<Resultado> {
  return comAMaquina(raiz, opcoes, ({ registro, gravar }): Resultado => {
    const saem = registro.espera.filter((item) => item.slug === slug)
    if (saem.length === 0) return recusa(`a correção ${slug} não está na espera`)
    registro.espera = registro.espera.filter((item) => item.slug !== slug)
    gravar()
    return { codigo: 0, texto: `A correção ${slug} saiu da espera (${saem.map((item) => item.dona).join(', ')}).` }
  })
}
