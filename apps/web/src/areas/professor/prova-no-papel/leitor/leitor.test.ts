import { geometriaDaFolha } from '@educa/shared'
import { describe, expect, it, vi } from 'vitest'
import { TEXTO_DO_AVISO } from './constantes'
import { esperadoDaQuestao, type QuestaoDesenhada } from './folha-desenhada'
import { generateFotoDeTeste, type Deformacao } from './gerar-foto.fixture'
import type { ImagemCinza } from './imagem'
import { readFolha, type ResultadoDaLeitura } from './leitor'

// Cada caso gera fotos e as lê, conta pura de CPU: os maiores levam uns 2 s com a máquina livre, e passam dos 5 s do padrão
// com ela carregada. É prazo de travamento, e não de velocidade: nenhuma asserção depende dele.
vi.setConfig({ testTimeout: 60_000 })

const CODIGO = '7K2M9QX4T8VB'

/** Oito questões: letras em todas as colunas e dois brancos. */
const MARCAS: readonly QuestaoDesenhada[] = [
  [{ alternativa: 0, fracao: 1 }],
  [{ alternativa: 1, fracao: 1 }],
  [],
  [{ alternativa: 3, fracao: 1 }],
  [{ alternativa: 2, fracao: 1 }],
  [],
  [{ alternativa: 1, fracao: 1 }],
  [{ alternativa: 0, fracao: 1 }],
]

function ler(deformacao: Deformacao, opcoes: { codigo?: string; marcas?: readonly QuestaoDesenhada[]; seed?: number } = {}): ResultadoDaLeitura {
  const marcas = opcoes.marcas ?? MARCAS
  const foto = generateFotoDeTeste({ codigo: opcoes.codigo ?? CODIGO, marcas, deformacao, seed: opcoes.seed ?? 7 })
  return readFolha(foto, geometriaDaFolha(marcas.length))
}

/** A leitura é a do desenho: o código e, por questão, a letra, o branco ou a conferência que o gerador pintou. */
function expectLidaComo(leitura: ResultadoDaLeitura, marcas: readonly QuestaoDesenhada[], codigo = CODIGO): void {
  if (leitura.tipo !== 'lida') throw new Error(`não leu: ${TEXTO_DO_AVISO[leitura.aviso]}`)
  expect(leitura.codigo).toBe(codigo)
  expect(leitura.questoes.map((q) => q.posicao)).toEqual(marcas.map((_, i) => i + 1))
  const lido = leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? `letra ${q.leitura.letra}` : q.leitura.resultado))
  const esperado = marcas.map((questao) => {
    const e = esperadoDaQuestao(questao)
    return e.resultado === 'letra' ? `letra ${'ABCD'[e.alternativa] ?? '?'}` : e.resultado
  })
  expect(lido).toEqual(esperado)
}

describe('o leitor da folha, sobre fotos geradas (RF8 e RF9)', () => {
  it('a folha reta e limpa: o código do QR e a letra, o branco ou a conferência de cada questão, como foram desenhados', () => {
    expectLidaComo(ler({}), MARCAS)
  })

  it('15° de inclinação, para os dois lados: lida', () => {
    expectLidaComo(ler({ rotacaoGraus: 15 }), MARCAS)
    expectLidaComo(ler({ rotacaoGraus: -15 }), MARCAS)
  })

  it('20% de perspectiva: lida (sem a homografia as bolinhas caem fora do lugar)', () => {
    expectLidaComo(ler({ perspectiva: 0.2 }), MARCAS)
    expectLidaComo(ler({ perspectiva: 0.2, rotacaoGraus: 8 }), MARCAS)
  })

  it('sombra em gradiente: lida, o limiar é local', () => {
    expectLidaComo(ler({ sombra: 0.5 }), MARCAS)
  })

  it('ruído: lido', () => {
    expectLidaComo(ler({ ruido: 12 }), MARCAS)
  })

  it('o QR no recorte: o código da folha gerada, e outro código na mesma foto dá outro resultado', () => {
    expectLidaComo(ler({ rotacaoGraus: 6 }, { codigo: '0000000000ZZ' }), MARCAS, '0000000000ZZ')
    expectLidaComo(ler({ rotacaoGraus: 6 }, { codigo: 'ZZ0000000000' }), MARCAS, 'ZZ0000000000')
  })

  it('a folha de cabeça para baixo e a deitada: lidas, o QR diz onde é o alto', () => {
    expectLidaComo(ler({ rotacaoGraus: 180 }), MARCAS)
    expectLidaComo(ler({ rotacaoGraus: 90 }), MARCAS)
  })

  it('sem um canto, em cada um dos quatro: "A folha inteira na foto"', () => {
    for (const canto of [0, 1, 2, 3]) {
      const leitura = ler({ semCanto: canto })
      expect(leitura).toEqual({ tipo: 'nao_lida', aviso: 'folha_inteira' })
    }
    expect(TEXTO_DO_AVISO.folha_inteira).toBe('A folha inteira na foto')
  })

  it('foto escura: "Mais luz"; a mesma folha só um pouco mais escura ainda lê', () => {
    expect(ler({ luz: 0.3 })).toEqual({ tipo: 'nao_lida', aviso: 'mais_luz' })
    expect(TEXTO_DO_AVISO.mais_luz).toBe('Mais luz')
    expectLidaComo(ler({ luz: 0.6 }), MARCAS)
  })

  it('as quatro marcas e nenhum QR (a folha de outra coisa): "A folha inteira na foto", e não uma leitura sem código', () => {
    const foto = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, deformacao: { rotacaoGraus: 4 }, seed: 7, semQr: true })
    expect(readFolha(foto, geometriaDaFolha(MARCAS.length))).toEqual({ tipo: 'nao_lida', aviso: 'folha_inteira' })
  })

  it('o QR sem texto (código vazio) não é um código: "A folha inteira na foto"', () => {
    const foto = generateFotoDeTeste({ codigo: '', marcas: MARCAS, deformacao: { rotacaoGraus: 2 }, seed: 7 })
    expect(readFolha(foto, geometriaDaFolha(MARCAS.length))).toEqual({ tipo: 'nao_lida', aviso: 'folha_inteira' })
  })

  it('uma imagem sem folha: "A folha inteira na foto", e não uma leitura inventada', () => {
    const vazia = { largura: 400, altura: 500, pixels: new Uint8ClampedArray(400 * 500).fill(220) }
    expect(readFolha(vazia, geometriaDaFolha(8))).toEqual({ tipo: 'nao_lida', aviso: 'folha_inteira' })
  })

  it('a bolinha em dúvida e a rasura vão à conferência, com o recorte da linha; a letra e o branco, sem recorte', () => {
    const marcas: QuestaoDesenhada[] = [[{ alternativa: 1, fracao: 0.4 }], [{ alternativa: 2, fracao: 1 }], [], [{ alternativa: 0, fracao: 0.45, forma: 'rasura' }]]
    const leitura = ler({ rotacaoGraus: 5 }, { marcas })
    expectLidaComo(leitura, marcas)
    if (leitura.tipo !== 'lida') return
    const recortes = leitura.questoes.map((q) => q.recorte)
    expect(recortes.map((r) => r !== undefined)).toEqual([true, false, false, true])
    const recorte = recortes[0]
    if (recorte === undefined) throw new Error('sem recorte')
    // Da coluna do número ao fim das bolinhas (152 mm) por 10 mm, a 5 px por mm; e a linha tem tinta (a bolinha em dúvida), não é papel em branco.
    expect([recorte.largura, recorte.altura]).toEqual([760, 50])
    const escuros = recorte.pixels.filter((valor, i) => i % 4 === 0 && valor < 110).length
    expect(escuros).toBeGreaterThan(50)
  })

  it('cada questão traz a fração de cada bolinha, A a D: a medida que a calibração lê', () => {
    const leitura = ler({}, { marcas: [[{ alternativa: 2, fracao: 1 }], []] })
    if (leitura.tipo !== 'lida') throw new Error('não leu')
    const [primeira, segunda] = leitura.questoes
    expect(primeira?.fracoes).toHaveLength(4)
    expect(primeira?.fracoes[2]).toBeGreaterThan(0.9)
    expect(primeira?.fracoes.filter((f) => f < 0.1)).toHaveLength(3)
    expect(Math.max(...(segunda?.fracoes ?? [1]))).toBeLessThan(0.1)
  })

  /** A foto de `MARCAS` (8 linhas) lida com a geometria de `linhas` linhas: as de baixo não têm contorno impresso na foto, e por isso não registram. */
  function lerComALinhasDeGeometria(linhas: number): ResultadoDaLeitura {
    const foto = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, deformacao: { rotacaoGraus: 3 }, seed: 7 })
    return readFolha(foto, geometriaDaFolha(linhas))
  }

  it('folha com menos da metade das linhas registradas, marcas e QR lidos: lida, com todas as questões à conferência, as registradas também (Tech Spec §5.4)', () => {
    // 8 linhas com contorno de 17: 8 × 2 < 17.
    const leitura = lerComALinhasDeGeometria(17)
    if (leitura.tipo !== 'lida') throw new Error('a folha sem registro não pode voltar a "não lida"')
    expect(leitura.codigo).toBe(CODIGO)
    expect(leitura.questoes).toHaveLength(17)
    expect(leitura.questoes.every((q) => q.leitura.resultado === 'conferencia' && q.recorte !== undefined)).toBe(true)
  })

  it('com a metade das linhas registrada (8 de 16), as registradas leem como o desenho e só as sem contorno vão à conferência', () => {
    const leitura = lerComALinhasDeGeometria(16)
    if (leitura.tipo !== 'lida') throw new Error('não leu')
    const lido = leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? q.leitura.letra : q.leitura.resultado === 'branco' ? '-' : '?'))
    expect(lido.slice(0, 8).join('')).toBe('AB-DC-BA')
    expect(lido.slice(8).every((r) => r === '?')).toBe(true)
  })

  /** A mesma foto com a marca em tinta clara: onde a foto difere da folha sem as marcas, o cinza passa a ser, no mínimo, `razao` do papel. */
  function fotoComLapisFraco(razao: number): ImagemCinza {
    const marcas: readonly QuestaoDesenhada[] = [[{ alternativa: 0, fracao: 1 }], [{ alternativa: 1, fracao: 1 }], [], [{ alternativa: 3, fracao: 1 }]]
    const pedido = { codigo: CODIGO, marcas, deformacao: {}, seed: 7 }
    const cheia = generateFotoDeTeste(pedido)
    const sem = generateFotoDeTeste({ ...pedido, marcas: marcas.map(() => []) })
    const pixels = cheia.pixels.map((v, i) => (v < (sem.pixels[i] as number) - 20 ? Math.max(v, Math.round((sem.pixels[i] as number) * razao)) : v))
    return { ...cheia, pixels }
  }

  const resultados = (imagem: ImagemCinza): string[] => {
    const leitura = readFolha(imagem, geometriaDaFolha(4))
    if (leitura.tipo !== 'lida') throw new Error(`não leu: ${TEXTO_DO_AVISO[leitura.aviso]}`)
    return leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? `letra ${q.leitura.letra}` : q.leitura.resultado))
  }

  it('lápis fraco, com a tinta plena a 0,22 do papel: a bolinha cheia em tinta até 0,45 do papel é letra, a 0,55 e além vai à conferência, e a clara de 0,88 em diante é branco', () => {
    // Os dois lados do limite de 0,60 da fração escura: a tinta a 0,45 mede 0,69, e a 0,55, 0,57 (a 0,50 mede 0,63, rente demais ao limite para um caso).
    expect(resultados(fotoComLapisFraco(0.2))).toEqual(['letra A', 'letra B', 'branco', 'letra D'])
    expect(resultados(fotoComLapisFraco(0.35))).toEqual(['letra A', 'letra B', 'branco', 'letra D'])
    expect(resultados(fotoComLapisFraco(0.45))).toEqual(['letra A', 'letra B', 'branco', 'letra D'])
    expect(resultados(fotoComLapisFraco(0.55))).toEqual(['conferencia', 'conferencia', 'branco', 'conferencia'])
    expect(resultados(fotoComLapisFraco(0.9))).toEqual(['branco', 'branco', 'branco', 'branco'])
  })

  it('a tinta clara nunca vira letra: de 0,55 a 0,85 do papel, toda bolinha cheia vai à conferência, sem letra no meio do caminho', () => {
    for (const razao of [0.55, 0.65, 0.75, 0.85]) {
      expect(resultados(fotoComLapisFraco(razao)), `tinta a ${String(razao)} do papel`).toEqual(['conferencia', 'conferencia', 'branco', 'conferencia'])
    }
  })
})
