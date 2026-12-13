import { InvariantException, type QuestaoDaProva } from '@educa/shared'
import { describe, expect, it, vi } from 'vitest'
import { decodificarQr, paginaComoImagem, qrDaPagina, textoPorPagina } from '../../../test/pdf-lido.fixture.js'
import { AVISO_DE_IA_NO_PDF } from '../../artefato/pdf-do-artefato.js'
import type { OrdemDaProva } from '../minha-atividade/ordem-da-prova.js'
import { generateCadernosEmPdf, matrizDoQr, type AlunoDoCaderno, type ProvaDosCadernos } from './cadernos-em-pdf.js'

/**
 * O gerador do PDF dos cadernos e das folhas (prova-no-papel, 4.0; RF2 e RF3): puro, sem banco. O que ele recebe é o que o service lhe dá, e o que sai é o que vai para o papel: a ordem de cada versão, o código no QR, o aviso de IA, e nenhuma palavra de gabarito, de
 * explicação ou de versão. A cedência do event loop é provada pela função injetada.
 */

const PROVA: ProvaDosCadernos = {
  titulo: 'Prova de Estequiometria',
  turma: '8ºA',
  dia: '03/12/2026',
  questoes: [1, 2, 3].map(
    (numero): QuestaoDaProva => ({
      numero,
      enunciado: `Enunciado da questão ${String(numero)}: quanto vale a proporção?`,
      alternativas: [0, 1, 2, 3].map((indice) => `Alternativa ${String(numero)}${'abcd'[indice] ?? '?'}`),
      ordemDasAlternativas: [0, 1, 2, 3],
    }),
  ),
  discursivas: 0,
}
const ORIGINAL: OrdemDaProva = { questoes: [1, 2, 3], alternativas: [[0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]] }
const INVERTIDA: OrdemDaProva = { questoes: [3, 2, 1], alternativas: [[3, 2, 1, 0], [3, 2, 1, 0], [3, 2, 1, 0]] }

const ana: AlunoDoCaderno = { nome: 'Ana Souza', codigo: '0A1B2C3D4E5F', ordem: ORIGINAL }
const bia: AlunoDoCaderno = { nome: 'Bia Lima', codigo: '7G8H9J0K1M2N', ordem: ORIGINAL }
const caio: AlunoDoCaderno = { nome: 'Caio Prado', codigo: 'PQRSTVWXYZ01', ordem: INVERTIDA }

/** Quem cede o event loop de mentira: conta as chamadas e segue. */
const ceder = () => vi.fn(() => Promise.resolve())
const normalizar = (texto: string): string => texto.replace(/\s+/g, ' ').trim()
/** Os números das questões como o caderno os mostra, na ordem em que aparecem: o que o aluno lê de cima para baixo. */
const sequenciaDeEnunciados = (texto: string): string[] => [...texto.matchAll(/Enunciado da questão (\d)/g)].map((achado) => achado[1] ?? '?')

describe('a cedência do event loop (RF2; Tech Spec §5, passo 3)', () => {
  it('n alunos chamam a função de ceder n − 1 vezes: três alunos, duas; um aluno, nenhuma', async () => {
    const tres = ceder()
    await generateCadernosEmPdf(PROVA, [ana, bia, caio], tres)
    expect(tres).toHaveBeenCalledTimes(2)
    const um = ceder()
    await generateCadernosEmPdf(PROVA, [ana], um)
    expect(um).toHaveBeenCalledTimes(0)
  })

  it('o maior trecho é o maior dos trechos de cada aluno, e não a soma, o último nem zero: três alunos de 10, 40 e 5 ms', async () => {
    // O relógio roteirizado: cada aluno lê o instante em que começa e o instante em que termina, nesta ordem (o do PDF inteiro não entra na conta).
    const marcas = [0, 10, 100, 140, 200, 205]
    let proxima = 0
    const relogio = vi.spyOn(performance, 'now').mockImplementation(() => marcas[proxima++] ?? Number.NaN)
    try {
      const gerado = await generateCadernosEmPdf(PROVA, [ana, bia, caio], ceder())
      expect(gerado.maiorTrechoMs).toBe(40)
      expect(relogio).toHaveBeenCalledTimes(6)
    } finally {
      relogio.mockRestore()
    }
  })

  it('turma sem aluno é defeito de quem chamou, e não um PDF em branco', async () => {
    await expect(generateCadernosEmPdf(PROVA, [], ceder())).rejects.toBeInstanceOf(InvariantException)
  })
})

describe('o caderno de cada aluno (RF2)', () => {
  it('cada aluno tem o caderno e a folha, na ordem em que o chamador os entregou, com o nome dele', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana, bia, caio], ceder())
    const paginas = (await textoPorPagina(pdf)).map(normalizar)
    expect(paginas).toHaveLength(6)
    expect(paginas[0]).toContain('Aluno: Ana Souza')
    expect(paginas[1]).toContain('Nome: Ana Souza')
    expect(paginas[2]).toContain('Aluno: Bia Lima')
    expect(paginas[3]).toContain('Nome: Bia Lima')
    expect(paginas[4]).toContain('Aluno: Caio Prado')
    expect(paginas[5]).toContain('Nome: Caio Prado')
    // Nome, turma, prova e dia, no caderno e na folha.
    for (const pagina of paginas) {
      expect(pagina).toContain('Prova')
      expect(pagina).toContain('8ºA')
      expect(pagina).toContain('03/12/2026')
    }
  })

  it('o caderno leva o aviso de IA do artefato, e a folha, que não tem texto de IA, não', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana], ceder())
    const [caderno, folha] = (await textoPorPagina(pdf)).map(normalizar)
    expect(caderno).toContain(normalizar(AVISO_DE_IA_NO_PDF))
    expect(folha).not.toContain('inteligência artificial')
  })

  it('o texto do PDF não diz gabarito, explicação nem versão, e a folha só traz as letras, os números das linhas e a instrução', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana, caio], ceder())
    const tudo = (await textoPorPagina(pdf)).map(normalizar).join('\n')
    expect(tudo).not.toMatch(/gabarito|explica|vers[ãa]o/i)
    const folha = normalizar((await textoPorPagina(pdf))[1] ?? '')
    expect(folha).toContain('Preencha completamente a bolinha')
    // As letras vêm duas vezes, em cima e embaixo da grade, e os números das três linhas.
    expect(folha).toContain('A A B B C C D D 1 2 3')
  })

  it('o mesmo caderno em dois alunos da mesma versão: a mesma sequência de enunciados', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana, bia], ceder())
    const [daAna, , daBia] = await textoPorPagina(pdf)
    expect(sequenciaDeEnunciados(daAna ?? '')).toEqual(['1', '2', '3'])
    expect(sequenciaDeEnunciados(daBia ?? '')).toEqual(sequenciaDeEnunciados(daAna ?? ''))
  })

  it('versões diferentes: a ordem do caderno do Caio, as questões de baixo para cima e as alternativas invertidas, numeradas pela posição', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana, caio], ceder())
    const [daAna, , doCaio] = await textoPorPagina(pdf)
    expect(sequenciaDeEnunciados(doCaio ?? '')).toEqual(['3', '2', '1'])
    expect(sequenciaDeEnunciados(doCaio ?? '')).not.toEqual(sequenciaDeEnunciados(daAna ?? ''))
    const lido = normalizar(doCaio ?? '')
    // O número é o da posição no caderno; a letra A é a alternativa que a ordem pôs primeiro (a de índice 3).
    expect(lido).toContain('1. Enunciado da questão 3')
    expect(lido).toContain('A) Alternativa 3d')
    expect(lido).toContain('D) Alternativa 3a')
    expect(normalizar(daAna ?? '')).toContain('A) Alternativa 1a')
  })
})

describe('a prova com discursiva (assistente-e-papel-na-discursiva, 5.0; RF4)', () => {
  const comDiscursivas = async (discursivas: number): Promise<string[]> => (await textoPorPagina((await generateCadernosEmPdf({ ...PROVA, discursivas }, [ana], ceder())).pdf)).map(normalizar)

  it.each([
    { discursivas: 1, frase: 'A questão 4 está na folha das discursivas.' },
    { discursivas: 2, frase: 'As questões 4 e 5 estão na folha das discursivas.' },
    { discursivas: 3, frase: 'As questões 4, 5 e 6 estão na folha das discursivas.' },
  ])('o caderno aponta a folha com os números da prova: $discursivas discursiva(s)', async ({ discursivas, frase }) => {
    const [caderno] = await comDiscursivas(discursivas)
    expect(caderno).toContain(frase)
  })

  it('sem discursiva o caderno não fala em folha à parte', async () => {
    const [caderno] = await comDiscursivas(0)
    expect(caderno).not.toContain('folha das discursivas')
  })

  it('a folha de respostas segue só com as objetivas: três linhas, com duas discursivas na prova', async () => {
    const paginas = await comDiscursivas(2)
    expect(paginas).toHaveLength(2)
    expect(paginas[1]).toContain('A A B B C C D D 1 2 3')
    expect(paginas[1]).not.toMatch(/1 2 3 4/)
    expect(paginas[1]).not.toContain('discursivas')
  })
})

describe('o nome na folha não invade o QR', () => {
  const longo: AlunoDoCaderno = { nome: 'Aluno Sintético de Sobrenome Muito Comprido Vasconcelos Figueiredo Cavalcanti Montenegro Sobrinho Neto', codigo: 'LONGO0000001', ordem: ORIGINAL }

  it('o nome que não cabe na largura do cabeçalho termina em reticências, e o que cabe sai inteiro e sem elas', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana, longo], ceder())
    const [, folhaDaAna, , folhaDoLongo] = (await textoPorPagina(pdf)).map(normalizar)
    expect(folhaDaAna).toContain('Nome: Ana Souza')
    expect(folhaDaAna).not.toContain('…')
    const linha = /Nome: (.*?) Turma:/.exec(folhaDoLongo ?? '')?.[1] ?? ''
    expect(linha.endsWith('…')).toBe(true)
    expect(linha.length).toBeLessThan(longo.nome.length)
    expect(longo.nome.startsWith(linha.slice(0, -1).trimEnd())).toBe(true)
  })

  it('o caderno, que tem espaço, leva o nome inteiro', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [longo], ceder())
    expect(normalizar((await textoPorPagina(pdf))[0] ?? '')).toContain(`Aluno: ${longo.nome}`)
  })
})

describe('o QR da folha (RF3)', () => {
  it('a matriz do `qrcode-generator` decodificada pelo `jsqr` é exatamente o código, sem versão nem aluno', () => {
    for (const aluno of [ana, bia, caio]) {
      const modulos = matrizDoQr(aluno.codigo)
      const lado = modulos.length
      const escala = 8
      const borda = 4 * escala
      const largura = lado * escala + 2 * borda
      const pixels = new Uint8ClampedArray(largura * largura * 4).fill(255)
      modulos.forEach((linha, y) =>
        linha.forEach((escuro, x) => {
          if (!escuro) return
          for (let dy = 0; dy < escala; dy += 1) {
            for (let dx = 0; dx < escala; dx += 1) {
              const indice = ((borda + y * escala + dy) * largura + borda + x * escala + dx) * 4
              pixels[indice] = pixels[indice + 1] = pixels[indice + 2] = 0
            }
          }
        }),
      )
      expect(decodificarQr(pixels, largura, largura)).toBe(aluno.codigo)
    }
  })

  it('o QR que está na página da folha, renderizada e lida pelo `jsqr`, é o código do aluno daquela folha: três alunos, três códigos', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana, bia, caio], ceder())
    expect(await qrDaPagina(pdf, 2)).toBe(ana.codigo)
    expect(await qrDaPagina(pdf, 4)).toBe(bia.codigo)
    expect(await qrDaPagina(pdf, 6)).toBe(caio.codigo)
  }, 30_000)

  it('a folha é uma A4: as quatro marcas de canto são tinta cheia nas posições da geometria única', async () => {
    const { pdf } = await generateCadernosEmPdf(PROVA, [ana], ceder())
    const { imagem } = await paginaComoImagem(pdf, 2)
    const porMm = imagem.largura / 210
    const escuro = (xMm: number, yMm: number): boolean => (imagem.pixels[(Math.round(yMm * porMm) * imagem.largura + Math.round(xMm * porMm)) * 4] ?? 255) < 60
    // O centro de cada marca de 8 mm: a 10 mm da borda, em cima e embaixo.
    for (const [x, y] of [[14, 14], [196, 14], [14, 283], [196, 283]] as const) expect(escuro(x, y), `${String(x)},${String(y)}`).toBe(true)
    // O miolo da folha, entre o cabeçalho e as bolinhas, é papel.
    expect(escuro(105, 46)).toBe(false)
  }, 30_000)
})
