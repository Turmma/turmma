import { ALTERNATIVAS_POR_QUESTAO, InvariantException, geometriaDaFolha, type GeometriaDaFolha, type QuestaoDaProva } from '@educa/shared'
import PDFDocument from 'pdfkit'
import qrcode from 'qrcode-generator'
import { AVISO_DE_IA_NO_PDF, cederOEventLoop, COR_DO_TEXTO, estilosDoPdf, Folha as BlocosDaPagina, LETRAS, MARGEM, textoParaAFontePadrao, type Ceder, type Documento } from '../../artefato/pdf-do-artefato.js'
import { naOrdemDoAluno, type OrdemDaProva } from '../minha-atividade/ordem-da-prova.js'

/**
 * O PDF dos cadernos e das folhas da prova no papel (prova-no-papel, 4.0; RF2 e RF3; Tech Spec §5, passo 3, e §7c): para cada aluno, em ordem alfabética, **o caderno na versão dele** e **a folha de respostas** com o QR do código.
 *
 * - **Sem gabarito, sem explicação e sem versão** (RF2). O gerador recebe `QuestaoDaProva`, que não tem `gabarito` nem `explicacao` (o objeto é estrito: quem monta as questões copia campo a campo), e o aluno chega só com o nome, o código e a **ordem** do caderno: a
 *   versão, que é um número que o professor nunca vê, não entra aqui, e nada no papel diz qual é.
 * - **O QR leva só o código opaco** da folha (RF3): 12 caracteres sorteados, sem relação com versão, aluno ou gabarito. Das folhas de uma turma não se tira a versão de ninguém.
 * - **O caderno leva o aviso de IA do artefato** (regra 70, item 4a), o mesmo texto de `pdf-do-artefato.ts`, de onde vêm também a fonte padrão e o escritor de blocos.
 * - **Cede o event loop** (regra 00, item 4, e regra 80, item 3): o trecho de um aluno (caderno e folha) é síncrono, e entre um aluno e o próximo o gerador chama a função de ceder. A turma de 45 alunos são 44 cedências, e o trecho mais longo é o que a métrica
 *   `prova_papel.pdf.atraso_event_loop` mede. A função é injetada para o teste contar as chamadas.
 * - **Em memória, nada guardado**: o PDF volta como `Buffer`, e nenhum arquivo é gravado (D63; o PDF não fica conosco além do download).
 */

/** Quanto vale um milímetro em pontos do PDF (72 pontos por polegada). */
const PONTOS_POR_MM = 72 / 25.4
const pt = (mm: number): number => mm * PONTOS_POR_MM

export { cederOEventLoop, type Ceder }

/** O que identifica a prova no papel: o título do artefato, a turma e o dia (já formatado). As questões são as originais, na ordem original. */
export interface ProvaDosCadernos {
  readonly titulo: string
  readonly turma: string
  readonly dia: string
  readonly questoes: readonly QuestaoDaProva[]
  /** Quantas discursivas (ou a redação) a prova tem: o caderno só aponta a folha delas, com os números que têm na prova. */
  readonly discursivas: number
}

const EM_LISTA = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/** A linha que aponta a folha das discursivas. Os números são os da prova: depois das objetivas, em qualquer versão. */
function apontarAFolhaDasDiscursivas(objetivas: number, discursivas: number): string {
  const numeros = Array.from({ length: discursivas }, (_, indice) => String(objetivas + indice + 1))
  return discursivas === 1 ? `A questão ${EM_LISTA.format(numeros)} está na folha das discursivas.` : `As questões ${EM_LISTA.format(numeros)} estão na folha das discursivas.`
}

/** Um aluno do PDF: o nome, o código da folha ativa e a ordem do caderno **da versão dele**. Nenhum número de versão. */
export interface AlunoDoCaderno {
  readonly nome: string
  readonly codigo: string
  readonly ordem: OrdemDaProva
}

export interface CadernosGerados {
  readonly pdf: Buffer
  /** O maior trecho, em milissegundos, em que o gerador segurou o event loop sem ceder: o atraso que este PDF impôs ao resto da instância. */
  readonly maiorTrechoMs: number
}

/**
 * A matriz de módulos do QR do código (`qrcode-generator`, nível M, tamanho automático): **a mesma peça que o leitor da web desenha nas fotos de teste** (`leitor/folha-desenhada.ts`), e é por ela que o teste decodifica o QR com o `jsqr`.
 * O conteúdo é o código e nada mais.
 */
export function matrizDoQr(codigo: string): boolean[][] {
  const qr = qrcode(0, 'M')
  qr.addData(codigo)
  qr.make()
  const lado = qr.getModuleCount()
  return Array.from({ length: lado }, (_, linha) => Array.from({ length: lado }, (_, coluna) => qr.isDark(linha, coluna)))
}

/** Um texto que cabe em `larguraPt` na fonte e no tamanho já escolhidos: o que passa disso termina em reticências. O nome comprido não invade o QR. */
function quePassaNaLargura(documento: Documento, texto: string, larguraPt: number): string {
  const limpo = textoParaAFontePadrao(texto)
  if (documento.widthOfString(limpo) <= larguraPt) return limpo
  let corte = limpo.length
  while (corte > 1 && documento.widthOfString(`${limpo.slice(0, corte)}…`) > larguraPt) corte -= 1
  return `${limpo.slice(0, corte).trimEnd()}…`
}

function escreverCaderno(documento: Documento, prova: ProvaDosCadernos, aluno: AlunoDoCaderno): void {
  const estilos = estilosDoPdf(false)
  // A página primeiro: o escritor de blocos mede a largura dela ao nascer.
  documento.addPage()
  const folha = new BlocosDaPagina(documento)
  folha.escrever(prova.titulo, estilos.titulo)
  folha.escrever(`Aluno: ${aluno.nome}`, { ...estilos.corpo, fonte: 'Helvetica-Bold', depois: 2 })
  folha.escrever(`Turma: ${prova.turma}  ·  ${prova.dia}`, { ...estilos.corpo, depois: 8 })
  folha.escrever(AVISO_DE_IA_NO_PDF, estilos.aviso)
  naOrdemDoAluno(prova.questoes, aluno.ordem).forEach((questao, indice) => {
    folha.junto([
      [`${String(indice + 1)}. ${questao.enunciado}`, { ...estilos.corpo, depois: 8 }],
      ...questao.alternativas.map((alternativa, posicao) => [`${LETRAS[posicao] ?? '?'}) ${alternativa}`, { ...estilos.item, depois: posicao === ALTERNATIVAS_POR_QUESTAO - 1 ? 14 : 4 }] as const),
    ])
  })
  if (prova.discursivas > 0) folha.escrever(apontarAFolhaDasDiscursivas(prova.questoes.length, prova.discursivas), { ...estilos.corpo, fonte: 'Helvetica-Bold' })
}

/** O QR no retângulo da geometria: uma linha de módulos escuros por vez, juntando os vizinhos num retângulo só (o que evita a emenda fina entre módulos). */
function desenharQr(documento: Documento, geometria: GeometriaDaFolha, codigo: string): void {
  const modulos = matrizDoQr(codigo)
  const lado = modulos.length
  const tamanho = geometria.qr.largura / lado
  documento.fillColor('#000000')
  modulos.forEach((linha, y) => {
    let inicio = -1
    for (let x = 0; x <= lado; x += 1) {
      const escuro = x < lado && linha[x] === true
      if (escuro && inicio < 0) inicio = x
      if (!escuro && inicio >= 0) {
        documento.rect(pt(geometria.qr.x + inicio * tamanho), pt(geometria.qr.y + y * tamanho), pt((x - inicio) * tamanho), pt(tamanho)).fill()
        inicio = -1
      }
    }
  })
}

/** A folha de respostas, na geometria única de `folha.ts` (a do PDF e a do leitor): marcas de canto, cabeçalho, QR, as letras A a D em cima e embaixo, uma linha por questão do caderno e a instrução. */
function escreverFolha(documento: Documento, prova: ProvaDosCadernos, aluno: AlunoDoCaderno): void {
  const geometria = geometriaDaFolha(prova.questoes.length)
  documento.addPage({ size: 'A4', margin: 0 })
  documento.fillColor('#000000')
  for (const marca of geometria.marcasDeCanto) documento.rect(pt(marca.x), pt(marca.y), pt(marca.largura), pt(marca.altura)).fill()
  desenharQr(documento, geometria, aluno.codigo)

  const largura = pt(geometria.cabecalho.largura - 4)
  documento.font('Helvetica-Bold').fontSize(10).fillColor(COR_DO_TEXTO)
  documento.text(quePassaNaLargura(documento, `Nome: ${aluno.nome}`, largura), pt(22), pt(25.5), { lineBreak: false })
  documento.font('Helvetica')
  documento.text(quePassaNaLargura(documento, `Turma: ${prova.turma}  ·  ${prova.dia}`, largura), pt(22), pt(31.5), { lineBreak: false })
  documento.text(quePassaNaLargura(documento, `Prova: ${prova.titulo}`, largura), pt(22), pt(37.5), { lineBreak: false })

  const centros = geometria.bolinhas.filter((bolinha) => bolinha.linha === 1).map((bolinha) => bolinha.centroX)
  documento.font('Helvetica-Bold').fontSize(11)
  centros.forEach((centro, alternativa) => {
    for (const y of [geometria.letrasDeCimaY, geometria.letrasDeBaixoY]) documento.text(LETRAS[alternativa] ?? '?', pt(centro - 5), pt(y + 0.9), { width: pt(10), align: 'center', lineBreak: false })
  })

  documento.font('Helvetica').fontSize(10)
  for (let linha = 1; linha <= geometria.linhas; linha += 1) {
    const doNumero = geometria.bolinhas.find((bolinha) => bolinha.linha === linha)
    if (doNumero === undefined) throw new InvariantException('linha da folha sem bolinha')
    documento.text(String(linha), pt(geometria.numeroX - 6), pt(doNumero.centroY - 1.7), { width: pt(8), align: 'right', lineBreak: false })
  }
  documento.lineWidth(pt(0.3)).strokeColor('#6E6E6E')
  for (const bolinha of geometria.bolinhas) documento.circle(pt(bolinha.centroX), pt(bolinha.centroY), pt(bolinha.raio)).stroke()

  documento.font('Helvetica').fontSize(9).fillColor(COR_DO_TEXTO)
  documento.text('Preencha completamente a bolinha da alternativa escolhida.', pt(22), pt(geometria.instrucaoY + 1), { lineBreak: false })
}

/**
 * O PDF de toda a turma: **o chamador já entregou os alunos em ordem alfabética**, e cada um vira duas páginas ou mais (o caderno) e uma (a folha). Entre um aluno e o próximo, `ceder()`: n alunos, n − 1 cedências.
 * Sem aluno nenhum é defeito de quem chamou, e não um PDF em branco.
 */
export async function generateCadernosEmPdf(prova: ProvaDosCadernos, alunos: readonly AlunoDoCaderno[], ceder: Ceder = cederOEventLoop): Promise<CadernosGerados> {
  if (alunos.length === 0) throw new InvariantException('cadernos sem aluno')
  const documento = new PDFDocument({
    size: 'A4',
    margin: MARGEM,
    autoFirstPage: false,
    // Só o título e o produto: nenhum nome de aluno nos metadados do arquivo.
    info: { Title: textoParaAFontePadrao(`Cadernos — ${prova.titulo}`), Creator: 'Turmma', Producer: 'Turmma' },
  })
  const pedacos: Buffer[] = []
  const terminou = new Promise<Buffer>((resolver, rejeitar) => {
    documento.on('data', (pedaco: Buffer) => pedacos.push(pedaco))
    documento.on('end', () => resolver(Buffer.concat(pedacos)))
    documento.on('error', rejeitar)
  })
  let maiorTrechoMs = 0
  try {
    for (const [indice, aluno] of alunos.entries()) {
      if (indice > 0) await ceder()
      const inicio = performance.now()
      escreverCaderno(documento, prova, aluno)
      escreverFolha(documento, prova, aluno)
      if (indice === alunos.length - 1) documento.end()
      maiorTrechoMs = Math.max(maiorTrechoMs, performance.now() - inicio)
    }
  } catch (erro) {
    // Quem lançou não leva o arquivo pela metade: o fluxo se fecha, e o que ele escreveu até aqui é descartado.
    documento.end()
    terminou.catch(() => undefined)
    throw erro
  }
  return { pdf: await terminou, maiorTrechoMs }
}
