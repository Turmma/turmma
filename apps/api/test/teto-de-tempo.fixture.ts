import PDFDocument from 'pdfkit'

/**
 * Os tetos de tempo do PDF (2 s no total e 100 ms sem ceder o event loop; `docs/arquitetura.md`, "síncrono enquanto couber") valem
 * para a máquina de referência (a de `REFERENCIA_EM_MS`), e o tempo que a geração leva muda com a máquina mesmo medido em CPU: no runner carregado o
 * maior trecho do pior caso deu 116 ms sem a geração ter mudado. Por isso o teste mede, no mesmo relógio e antes e depois, um
 * trabalho fixo de PDF feito direto na biblioteca, e o teto cresce na proporção em que esse trabalho fica mais lento. Por não
 * passar pelo gerador, a geração que ficar mais pesada não leva o teto junto.
 */

/**
 * O que o trabalho de referência custa, em ms, na máquina de referência: AMD Ryzen 5 7600, Linux, Node 22.23, onde mediu de 94 a
 * 119 ms em 18/12/2026. Quem recalibrar compara com ela.
 */
export const REFERENCIA_EM_MS = 100

async function desenharTabelas(): Promise<void> {
  const documento = new PDFDocument({ size: 'A4', bufferPages: true })
  const terminou = new Promise<void>((resolver) => documento.on('end', resolver))
  documento.on('data', () => undefined)
  const descricao = 'agua e vapor em equilibrio com gelo; '.repeat(11)
  for (let tabela = 0; tabela < 70; tabela += 1) documento.table({ data: Array.from({ length: 6 }, (_, linha) => [`Nivel ${String(linha)}`, descricao]) })
  documento.end()
  await terminou
}

/** O custo do trabalho de referência agora, no relógio do chamador (o mesmo da medida que ele vai comparar). */
export async function medirReferencia(relogioEmMs: () => number): Promise<number> {
  await desenharTabelas() // a primeira corrida compila o desenho de tabela, e não vale como medida
  const inicio = relogioEmMs()
  await desenharTabelas()
  return relogioEmMs() - inicio
}

/** Por quanto o teto é multiplicado: nunca menos que 1, e pela menor das duas medidas, para um soluço numa delas não o subir. */
export const lentidaoDaMaquina = (antesMs: number, depoisMs: number): number => Math.max(1, Math.min(antesMs, depoisMs) / REFERENCIA_EM_MS)
