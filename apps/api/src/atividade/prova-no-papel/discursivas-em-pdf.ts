import { InvariantException, type ConteudoDeAtividade, type FormatoDaDiscursiva, type Rubrica } from '@educa/shared'
import PDFDocument from 'pdfkit'
import { AVISO_DE_IA_NO_PDF, cederOEventLoop, estilosDoPdf, Folha, MARGEM, textoParaAFontePadrao, type Ceder, type Documento, type Estilos, type PdfGerado } from '../../artefato/pdf-do-artefato.js'

/**
 * A folha das discursivas da prova no papel (assistente-e-papel-na-discursiva, 5.0; RF4; Tech Spec §5, passo 4): **uma cópia sem nome**, que o professor imprime quantas vezes precisar, com "Nome" e "Turma" em branco e, para cada discursiva, o número
 * dela na prova, o enunciado (na redação, o tema, o gênero e o texto motivador), a rubrica se o aluno a lê e as linhas para escrever.
 *
 * - **Sem pessoa nenhuma**: não recebe aluno, professor nem turma, e os metadados levam só o título e o produto.
 * - **Sem habilidade nem página do material**: `discursivasParaImprimir` copia campo a campo, como `questoesDaProva`, e o que a prova online não mostra ao aluno não tem como sair no papel.
 * - **Com o aviso de IA** no que um modelo escreveu (regra 70, item 4a), como o PDF do artefato; a atividade escrita à mão sai sem ele.
 * - **Cede o event loop** antes de cada discursiva (regra 80, item 3), e o PDF volta em memória, sem arquivo guardado.
 */

/** Quantos caracteres de resposta cabem numa linha escrita à mão, na largura da folha: o limite da discursiva vira linhas por aqui. */
export const CARACTERES_POR_PAUTA = 70
/** A altura de cada linha de escrever: 8 mm, a pauta de caderno. */
const ALTURA_DA_PAUTA = (8 * 72) / 25.4
const COR_DA_PAUTA = '#8C8C8C'

export interface DiscursivaImpressa {
  readonly formato: FormatoDaDiscursiva
  readonly enunciado: string
  readonly genero?: string | undefined
  readonly textoMotivador?: string | undefined
  readonly limiteDeCaracteres: number
  /** Ausente quando o professor escolheu que o aluno não a lê. */
  readonly rubrica?: Rubrica | undefined
}

export interface ProvaDasDiscursivas {
  readonly titulo: string
  /** O número da primeira discursiva na prova: as objetivas vêm antes. */
  readonly primeiroNumero: number
  readonly discursivas: readonly DiscursivaImpressa[]
  readonly comAvisoDeIa: boolean
}

/** As discursivas do artefato como vão para o papel: campo a campo, e a rubrica só com `mostrarRubrica`. */
export function discursivasParaImprimir(conteudo: ConteudoDeAtividade, mostrarRubrica: boolean): DiscursivaImpressa[] {
  return (conteudo.discursivas ?? []).map((discursiva) => ({
    formato: discursiva.formato,
    enunciado: discursiva.enunciado,
    genero: discursiva.genero,
    textoMotivador: discursiva.textoMotivador,
    limiteDeCaracteres: discursiva.limiteDeCaracteres,
    rubrica: mostrarRubrica ? discursiva.rubrica : undefined,
  }))
}

/** As linhas de escrever, uma abaixo da outra, passando de página quando a próxima não cabe. */
function desenharPautas(documento: Documento, quantas: number): void {
  for (let pauta = 0; pauta < quantas; pauta += 1) {
    if (documento.y + ALTURA_DA_PAUTA > documento.page.height - MARGEM) documento.addPage()
    documento.y += ALTURA_DA_PAUTA
    documento
      .moveTo(MARGEM, documento.y)
      .lineTo(documento.page.width - MARGEM, documento.y)
      .lineWidth(0.5)
      .strokeColor(COR_DA_PAUTA)
      .stroke()
  }
}

function escreverDiscursiva(documento: Documento, folha: Folha, numero: number, discursiva: DiscursivaImpressa, estilos: Estilos): void {
  folha.junto([
    [`${String(numero)}. ${discursiva.formato === 'redacao' ? 'Redação — tema: ' : ''}${discursiva.enunciado}`, { ...estilos.corpo, depois: 8 }],
    ...(discursiva.genero === undefined ? [] : [[`Gênero: ${discursiva.genero}`, estilos.item] as const]),
    ...(discursiva.textoMotivador === undefined ? [] : [[`Texto motivador: ${discursiva.textoMotivador}`, estilos.item] as const]),
  ])
  for (const criterio of discursiva.rubrica?.criterios ?? []) {
    folha.tabela(`Rubrica — ${criterio.nome}`, criterio.niveis.map((nivel) => [nivel.nome, nivel.descricao] as const), { ...estilos.item, depois: 12 })
  }
  desenharPautas(documento, Math.ceil(discursiva.limiteDeCaracteres / CARACTERES_POR_PAUTA))
  documento.y += 18
}

/** A folha em memória. `ceder` é injetada para o teste contar as chamadas. Sem discursiva é defeito de quem chamou: a rota responde `404` antes. */
export async function generateDiscursivasEmPdf(prova: ProvaDasDiscursivas, ceder: Ceder = cederOEventLoop): Promise<PdfGerado> {
  if (prova.discursivas.length === 0) throw new InvariantException('folha das discursivas sem discursiva')
  let maiorTrechoMs = 0
  let inicio = performance.now()
  const closeTrecho = (): void => {
    maiorTrechoMs = Math.max(maiorTrechoMs, performance.now() - inicio)
  }
  const documento = new PDFDocument({ size: 'A4', margin: MARGEM, info: { Title: textoParaAFontePadrao(`Discursivas — ${prova.titulo}`), Creator: 'Turmma', Producer: 'Turmma' } })
  const pedacos: Buffer[] = []
  const terminou = new Promise<Buffer>((resolver, rejeitar) => {
    documento.on('data', (pedaco: Buffer) => pedacos.push(pedaco))
    documento.on('end', () => resolver(Buffer.concat(pedacos)))
    documento.on('error', rejeitar)
  })
  const estilos = estilosDoPdf(false)
  const folha = new Folha(documento)
  folha.escrever(prova.titulo, estilos.titulo)
  folha.escrever('Nome: ______________________________________________', { ...estilos.corpo, depois: 10 })
  folha.escrever('Turma: _______________', { ...estilos.corpo, depois: 12 })
  if (prova.comAvisoDeIa) folha.escrever(AVISO_DE_IA_NO_PDF, estilos.aviso)
  for (const [indice, discursiva] of prova.discursivas.entries()) {
    closeTrecho()
    await ceder()
    inicio = performance.now()
    escreverDiscursiva(documento, folha, prova.primeiroNumero + indice, discursiva, estilos)
  }
  documento.end()
  closeTrecho()
  return { pdf: await terminou, maiorTrechoMs }
}
