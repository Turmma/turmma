import { conteudoDeAtividadeSchema, InvariantException, MAXIMO_DE_CRITERIOS_DA_RUBRICA, MAXIMO_DE_ITENS_NA_ATIVIDADE, MAXIMO_DE_NIVEIS_DO_CRITERIO, MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA, MAXIMO_DO_LIMITE_DE_CARACTERES, type ConteudoDeAtividade, type Rubrica } from '@educa/shared'
import { inflateSync } from 'node:zlib'
import { describe, expect, it, vi } from 'vitest'
import { metadadosDoPdf, textoPorPagina } from '../../../test/pdf-lido.fixture.js'
import { AVISO_DE_IA_NO_PDF, MARGEM } from '../../artefato/pdf-do-artefato.js'
import { generateCadernosEmPdf, type AlunoDoCaderno } from './cadernos-em-pdf.js'
import { CARACTERES_POR_PAUTA, discursivasParaImprimir, generateDiscursivasEmPdf, type DiscursivaImpressa, type ProvaDasDiscursivas } from './discursivas-em-pdf.js'

/**
 * O gerador da folha das discursivas (assistente-e-papel-na-discursiva, 5.0; RF4): puro, sem banco. O que sai é o que o professor imprime: o número de cada discursiva na prova, o enunciado, a rubrica quando o aluno a lê, as linhas do limite e nada de
 * pessoa. As linhas de escrever são contadas nos traços do arquivo. Tudo sintético.
 */

const RUBRICA: Rubrica = { criterios: [{ nome: 'Argumentação sintética', niveis: [{ nome: 'Ausente', descricao: 'Sentinela da rubrica, nível um.' }, { nome: 'Presente', descricao: 'Sentinela da rubrica, nível dois.' }] }] }
const discursiva = (enunciado: string, outros: Partial<DiscursivaImpressa> = {}): DiscursivaImpressa => ({ formato: 'discursiva', enunciado, limiteDeCaracteres: 800, ...outros })
const prova = (discursivas: readonly DiscursivaImpressa[], outros: Partial<ProvaDasDiscursivas> = {}): ProvaDasDiscursivas => ({ titulo: 'Prova sintética', primeiroNumero: 4, discursivas, comAvisoDeIa: false, ...outros })
const ceder = () => vi.fn(() => Promise.resolve())
const normalizar = (texto: string): string => texto.replace(/\s+/g, ' ').trim()
const textoDe = async (dados: ProvaDasDiscursivas): Promise<string> => (await textoPorPagina((await generateDiscursivasEmPdf(dados, ceder())).pdf)).map(normalizar).join(' ')

/** A altura, a partir do alto da página e em pontos, de cada linha de escrever: os traços que vão da margem esquerda à direita de uma A4. A tabela da rubrica não faz traço com essas pontas. */
function pautasDe(pdf: Buffer): number[] {
  const alturas: number[] = []
  const bruto = pdf.toString('latin1')
  for (const achado of bruto.matchAll(/stream\n([\s\S]*?)\nendstream/g)) {
    let operadores: string
    try {
      operadores = inflateSync(Buffer.from(achado[1] ?? '', 'latin1')).toString('latin1')
    } catch {
      continue
    }
    for (const traco of operadores.matchAll(/(?:^|\n)56 ([\d.]+) m\n539\.28 \1 l\n(?:[\d.]+ w\n)?(?:\/[A-Za-z0-9]+ CS\n)?(?:[\d.]+ [\d.]+ [\d.]+ SCN\n)?S(?=\n|$)/g)) alturas.push(Number(traco[1]))
  }
  return alturas
}
/** A altura de uma A4 em pontos. */
const ALTURA_DA_A4 = 841.89
const pautas = async (dados: ProvaDasDiscursivas): Promise<number[]> => pautasDe((await generateDiscursivasEmPdf(dados, ceder())).pdf)

describe('o que vai para a folha das discursivas (RF4)', () => {
  it('o título, "Nome" e "Turma" em branco, e cada discursiva com o número dela na prova e o enunciado', async () => {
    const texto = await textoDe(prova([discursiva('Explique o reagente limitante.'), discursiva('Compare os dois rendimentos.', { genero: 'Resposta curta' })]))
    expect(texto).toContain('Prova sintética')
    expect(texto).toMatch(/Nome: _{10,} Turma: _{5,}/)
    expect(texto).toContain('4. Explique o reagente limitante.')
    expect(texto).toContain('5. Compare os dois rendimentos. Gênero: Resposta curta')
    expect(texto).not.toContain('Redação')
    expect(texto).not.toContain('Texto motivador')
  })

  it('a redação de 5.000 caracteres sai com o tema, o gênero e o texto motivador, no teto dele', async () => {
    const motivador = `${'Um bairro sintético ficou dois dias sem água. '.repeat(70).slice(0, 2_980).trim()} FIM_DO_MOTIVADOR`
    const texto = await textoDe(prova([discursiva('Os usos da água na cidade', { formato: 'redacao', genero: 'Artigo de opinião', textoMotivador: motivador, limiteDeCaracteres: 5_000 })], { primeiroNumero: 1 }))
    expect(texto).toContain('1. Redação — tema: Os usos da água na cidade')
    expect(texto).toContain('Gênero: Artigo de opinião')
    expect(texto).toContain('Texto motivador: Um bairro sintético ficou dois dias sem água.')
    expect(texto).toContain('FIM_DO_MOTIVADOR')
  })

  it('a rubrica sai com o critério e os níveis quando vem, e não sai quando não vem', async () => {
    const com = await textoDe(prova([discursiva('Um.', { rubrica: RUBRICA })]))
    expect(com).toContain('Rubrica — Argumentação sintética')
    expect(com).toContain('Sentinela da rubrica, nível dois.')
    const sem = await textoDe(prova([discursiva('Um.')]))
    expect(sem).not.toContain('Rubrica')
    expect(sem).not.toContain('Sentinela da rubrica')
  })

  it('`discursivasParaImprimir` copia só o que o aluno lê: a rubrica com `mostrarRubrica`, e nunca a habilidade nem a página do material', () => {
    const conteudo: ConteudoDeAtividade = conteudoDeAtividadeSchema.parse({
      tipo: 'atividade_objetiva',
      titulo: 'Discursiva',
      questoes: [],
      discursivas: [{ formato: 'discursiva', enunciado: 'Explique.', genero: 'Resposta curta', limiteDeCaracteres: 800, rubrica: RUBRICA, habilidade: { codigo: 'EM13CNT101', descricao: 'Habilidade sintética.' }, citacao: { materialId: '01900000-0000-7000-8000-000000000001', pagina: 3, trecho: 'Trecho sintético.' } }],
    })
    const semMotivador = { formato: 'discursiva', enunciado: 'Explique.', genero: 'Resposta curta', textoMotivador: undefined, limiteDeCaracteres: 800 }
    expect(discursivasParaImprimir(conteudo, true)).toStrictEqual([{ ...semMotivador, rubrica: RUBRICA }])
    expect(discursivasParaImprimir(conteudo, false)).toStrictEqual([{ ...semMotivador, rubrica: undefined }])
    expect(discursivasParaImprimir(conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo: 'Só objetiva', questoes: [{ enunciado: 'Q', alternativas: ['a', 'b', 'c', 'd'], gabarito: 0, habilidade: null, citacao: { materialId: '01900000-0000-7000-8000-000000000001', pagina: 1, trecho: 't' }, explicacao: 'e' }] }), true)).toEqual([])
  })

  it('o que um modelo escreveu leva o aviso de IA; o escrito à mão, não', async () => {
    expect(await textoDe(prova([discursiva('Um.')], { comAvisoDeIa: true }))).toContain(normalizar(AVISO_DE_IA_NO_PDF))
    expect(await textoDe(prova([discursiva('Um.')], { comAvisoDeIa: false }))).not.toContain('inteligência artificial')
  })

  it('os metadados levam o título da prova e o produto, sem autor', async () => {
    const dados = await metadadosDoPdf((await generateDiscursivasEmPdf(prova([discursiva('Um.')]), ceder())).pdf)
    expect(dados['Title']).toBe('Discursivas — Prova sintética')
    expect([dados['Creator'], dados['Producer']]).toEqual(['Turmma', 'Turmma'])
    expect(dados['Author']).toBeUndefined()
  })

  it('sem discursiva é defeito de quem chamou, e não uma folha em branco', async () => {
    await expect(generateDiscursivasEmPdf(prova([]), ceder())).rejects.toBeInstanceOf(InvariantException)
  })
})

describe('as linhas para escrever', () => {
  it.each([
    { limite: 700, linhas: 10 },
    { limite: 701, linhas: 11 },
    { limite: 800, linhas: 12 },
  ])('o limite de $limite caracteres vira $linhas linhas, arredondando para cima', async ({ limite, linhas }) => {
    expect(CARACTERES_POR_PAUTA).toBe(70)
    expect(await pautas(prova([discursiva('Um.', { limiteDeCaracteres: limite })]))).toHaveLength(linhas)
  })

  it('cada discursiva tem as linhas do limite dela, com a rubrica no meio ou não', async () => {
    expect(await pautas(prova([discursiva('Um.', { limiteDeCaracteres: 700, rubrica: RUBRICA }), discursiva('Dois.', { limiteDeCaracteres: 1_200 })]))).toHaveLength(10 + 18)
  })

  it('as linhas que passam de uma página seguem na seguinte, dentro das margens, sem sumir nenhuma', async () => {
    const gerado = await generateDiscursivasEmPdf(prova([discursiva('Redação.', { formato: 'redacao', genero: 'Artigo', limiteDeCaracteres: 5_000 })]), ceder())
    const alturas = pautasDe(gerado.pdf)
    expect(alturas).toHaveLength(72)
    for (const altura of alturas) {
      expect(altura).toBeGreaterThan(MARGEM)
      expect(altura).toBeLessThanOrEqual(ALTURA_DA_A4 - MARGEM)
    }
    expect((await textoPorPagina(gerado.pdf)).length).toBeGreaterThanOrEqual(3)
  })
})

describe('a cedência do event loop (regra 80, item 3)', () => {
  it('cede uma vez antes de cada discursiva: três discursivas, três vezes', async () => {
    const chamadas = ceder()
    await generateDiscursivasEmPdf(prova([discursiva('Um.'), discursiva('Dois.'), discursiva('Três.')]), chamadas)
    expect(chamadas).toHaveBeenCalledTimes(3)
  })

  it('sem a função injetada, o que cede é o event loop de verdade: o que esperava a vez roda antes de o PDF sair', async () => {
    let voltas = 0
    let pronto = false
    const girar = (): void => {
      if (pronto) return
      voltas += 1
      setImmediate(girar)
    }
    setImmediate(girar)
    await generateDiscursivasEmPdf(prova([discursiva('Um.'), discursiva('Dois.'), discursiva('Três.')]))
    pronto = true
    expect(voltas).toBeGreaterThanOrEqual(3)
  })

  it.each([
    { nome: 'o do meio', marcas: [0, 10, 100, 140, 200, 205], maior: 40 },
    { nome: 'o último, que fecha o arquivo', marcas: [0, 10, 100, 140, 200, 245], maior: 45 },
  ])('o maior trecho sem ceder é o mais longo entre duas cedências, sem contar a espera: $nome', async ({ marcas, maior }) => {
    let proxima = 0
    const relogio = vi.spyOn(performance, 'now').mockImplementation(() => marcas[proxima++] ?? Number.NaN)
    try {
      const gerado = await generateDiscursivasEmPdf(prova([discursiva('Um.'), discursiva('Dois.')]), ceder())
      expect(gerado.maiorTrechoMs).toBe(maior)
      expect(relogio).toHaveBeenCalledTimes(6)
    } finally {
      relogio.mockRestore()
    }
  })
})

describe('a medida (cenarios.md §1, RF4): os números, sem afirmar tempo de parede', () => {
  const encher = (comeco: string, tamanho: number): string => `${comeco} ${'água H₂O → vapor ≥ gelo; '.repeat(Math.ceil(tamanho / 20))}`.slice(0, tamanho).trim()
  const rubricaNoTeto: Rubrica = {
    criterios: Array.from({ length: MAXIMO_DE_CRITERIOS_DA_RUBRICA }, (_, criterio) => ({
      nome: encher(`Critério ${String(criterio + 1)}`, 80),
      niveis: Array.from({ length: MAXIMO_DE_NIVEIS_DO_CRITERIO }, (_, nivel) => ({ nome: encher(`N${String(nivel + 1)}`, 40), descricao: encher(`Descrição ${String(nivel + 1)}`, 400) })),
    })),
  }

  /** `esperadas` prende o tamanho do pior caso: a folha que encolhesse sem ninguém ver mediria outra coisa. */
  async function medir(rotulo: string, gerar: () => Promise<{ pdf: Buffer; maiorTrechoMs: number }>, esperadas?: number): Promise<void> {
    const inicio = performance.now()
    const { pdf, maiorTrechoMs } = await gerar()
    const duracaoMs = performance.now() - inicio
    const paginas = (await textoPorPagina(pdf)).length
    process.stdout.write(`[medida 5.0] ${rotulo}: ${duracaoMs.toFixed(0)} ms, maior trecho sem ceder ${maiorTrechoMs.toFixed(0)} ms, ${String(paginas)} páginas\n`)
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-')
    if (esperadas !== undefined) expect(paginas, rotulo).toBe(esperadas)
  }

  it('uma cópia com 20 discursivas no teto, uma com a redação de 5.000 e os cadernos de 45 alunos da mista', async () => {
    await generateDiscursivasEmPdf(prova([discursiva('Aquece a fonte.')]))
    const vinte = Array.from({ length: MAXIMO_DE_ITENS_NA_ATIVIDADE }, (_, item) =>
      discursiva(encher(`Enunciado ${String(item + 1)}`, MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA.discursiva), { genero: encher('Gênero', 80), limiteDeCaracteres: MAXIMO_DO_LIMITE_DE_CARACTERES.discursiva, rubrica: rubricaNoTeto }),
    )
    await medir('uma cópia, 20 discursivas com rubrica 6 × 6 no teto', () => generateDiscursivasEmPdf(prova(vinte, { primeiroNumero: 1, comAvisoDeIa: true })), 140)
    await medir('uma cópia, a redação de 5.000 com texto motivador no teto e rubrica 6 × 6', () =>
      generateDiscursivasEmPdf(prova([discursiva(encher('Assunto da redação', MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA.redacao), { formato: 'redacao', genero: encher('Gênero', 80), textoMotivador: encher('Motivador', 3_000), limiteDeCaracteres: MAXIMO_DO_LIMITE_DE_CARACTERES.redacao, rubrica: rubricaNoTeto })], { primeiroNumero: 1, comAvisoDeIa: true })),
      11,
    )
    // Os cadernos da mista no pior caso: 19 objetivas (o teto é 20 itens, e um deles é a discursiva) e 45 alunos.
    const questoes = Array.from({ length: 19 }, (_, indice) => ({ numero: indice + 1, enunciado: `Segundo o material, o que acontece na reação ${String(indice + 1)}: 2 H₂ + O₂ → 2 H₂O, com 6,02 × 10²³ partículas?`, alternativas: ['A água é formada.', 'O CO₂ é consumido.', 'Nada reage; a massa “some”.', 'O rendimento é de 80%.'], ordemDasAlternativas: [0, 1, 2, 3] }))
    const ordem = { questoes: questoes.map((questao) => questao.numero), alternativas: questoes.map(() => [0, 1, 2, 3]) }
    const alunos = Array.from({ length: 45 }, (_, indice): AlunoDoCaderno => ({ nome: `Aluno Sintético da Medida ${String(indice + 1)}`, codigo: `0A1B2C3D4E${String(indice).padStart(2, '0')}`, ordem }))
    await medir('45 cadernos da mista, 19 objetivas e 1 discursiva', () => generateCadernosEmPdf({ titulo: 'Atividade — estequiometria', turma: '8ºA', dia: '03/12/2026', questoes, discursivas: 1 }, alunos))
  }, 120_000)
})
