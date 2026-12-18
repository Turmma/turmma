import {
  conteudoDeAtividadeSchema,
  MAXIMO_DE_CARACTERES_DA_HABILIDADE,
  MAXIMO_DE_CRITERIOS_DA_RUBRICA,
  MAXIMO_DE_ITENS_NA_ATIVIDADE,
  MAXIMO_DE_NIVEIS_DO_CRITERIO,
  MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA,
  MAXIMO_DO_LIMITE_DE_CARACTERES,
  ROTULO_SEM_HABILIDADE,
  type ConteudoDeAtividade,
  type ConteudoDePlanoDeAula,
  type Discursiva,
  type FonteDoArtefato,
  type QuestaoObjetiva,
  type Rubrica,
} from '@educa/shared'
import { describe, expect, it, vi } from 'vitest'
import { extrairTextoPorPagina } from '../../../../tools/demonstracao/extrair-texto.ts'
import { lentidaoDaMaquina, medirReferencia } from '../../test/teto-de-tempo.fixture.js'
import { AVISO_DE_IA_NO_PDF, AVISO_DE_IA_NO_RASCUNHO, generatePdfDoArtefato, MARCA_DE_RASCUNHO, nomeDoArquivoDoPdf, textoParaAFontePadrao } from './pdf-do-artefato.js'

// Cada caso gera e lê PDFs de verdade: com a máquina carregada o de pior caso passa dos 5 s do padrão sem ter mudado nada.
vi.setConfig({ testTimeout: 60_000 })

/**
 * O tempo de CPU desta thread, em ms. Os limites de 2 s no total e de 100 ms sem ceder são sobre o trabalho que a geração faz
 * dentro do request, todo ele nesta thread. O relógio de parede soma a esse trabalho a espera por um núcleo, e com a máquina
 * carregada o caso caía sem a geração ter mudado. O que o relógio de CPU não vê é a espera síncrona sem CPU, que trava o
 * request do mesmo jeito: I/O síncrono lento, `execSync` ou `Atomics.wait`. Se a geração ganhar uma, esta medida não a pega.
 */
const cpuEmMs = (): number => {
  const { user, system } = process.threadCpuUsage()
  return (user + system) / 1_000
}

const MATERIAL = '0190f5a0-0000-7000-8000-0000000000a1'
const TITULO_DO_MATERIAL = 'Química 2 — Capítulo 7: Estequiometria'
/** As `fontes` do artefato como o PDF as recebe: o título, a edição e se a edição foi substituída. */
const comFonte = (fonte: Partial<FonteDoArtefato> = {}) => new Map<string, FonteDoArtefato>([[MATERIAL, { materialId: MATERIAL, titulo: TITULO_DO_MATERIAL, edicao: null, substituido: false, ...fonte }]])
const TITULOS = comFonte()
const umaLinha = (texto: string): string => texto.replace(/\s+/g, ' ').trim()

function questao(numero: number, gabarito = numero % 4): QuestaoObjetiva {
  return {
    enunciado: `Segundo o material, o que acontece na reação ${String(numero)}: 2 H₂ + O₂ → 2 H₂O, com 6,02 × 10²³ partículas?`,
    alternativas: [`A água da questão ${String(numero)} é formada.`, 'O CO₂ é consumido.', 'Nada reage; a massa “some”.', 'O rendimento é de 80%.'],
    gabarito,
    habilidade: { codigo: 'QUI.EM.04', descricao: 'Usar a proporção da equação balanceada.' },
    citacao: { materialId: MATERIAL, pagina: (numero % 6) + 1, trecho: 'A proporção em mol é dada pelos coeficientes.' },
    explicacao: 'Na página citada, o material diz isso.',
  }
}

const atividade = (quantidade: number): ConteudoDeAtividade => ({ tipo: 'atividade_objetiva', titulo: 'Atividade — estequiometria', questoes: Array.from({ length: quantidade }, (_, indice) => questao(indice + 1)) })

describe('textoParaAFontePadrao: o que a fonte padrão do PDF não escreve vira o equivalente que ela tem', () => {
  it.each([
    ['H₂O e CO₂', 'H2O e CO2'],
    ['2 H₂ + O₂ → 2 H₂O', '2 H2 + O2 -> 2 H2O'],
    ['N₂ + 3 H₂ ⇌ 2 NH₃', 'N2 + 3 H2 <-> 2 NH3'],
    ['6,02 × 10²³', '6,02 × 10²³'],
    ['1 × 10⁻⁴ mol', '1 × 10^-4 mol'],
    ['Na⁺ e Ca²⁺', 'Na+ e Ca^2+'],
    ['ΔH ≥ 0', 'Delta H >= 0'],
    ['50 µg — “aspas” e reticências…', '50 µg — “aspas” e reticências…'],
    ['espaço duro​ e\ttab', 'espaço duro e tab'],
    ['ação, coração, PÃO', 'ação, coração, PÃO'],
    ['ș e 中', 's e ?'],
  ])('%s → %s', (entrada, esperado) => {
    expect(textoParaAFontePadrao(entrada)).toBe(esperado)
  })

  it('o que o material de demonstração escreve (H2O, CO2, -> e 10²³) passa sem mudar', () => {
    const doMaterial = 'CH4 + 2 O2 -> CO2 + 2 H2O; 1 mol corresponde a 6,02 × 10²³ partículas.'
    expect(textoParaAFontePadrao(doMaterial)).toBe(doMaterial)
  })
})

describe('nomeDoArquivoDoPdf: nada do título entra cru no cabeçalho', () => {
  it('só letras minúsculas, algarismos e hífen; título vazio de letra vira "artefato"', () => {
    expect(nomeDoArquivoDoPdf('Atividade — Estequiometria (2ºB)')).toBe('atividade-estequiometria-2-b.pdf')
    expect(nomeDoArquivoDoPdf('x"\r\nSet-Cookie: a=b')).toBe('x-set-cookie-a-b.pdf')
    expect(nomeDoArquivoDoPdf('—')).toBe('artefato.pdf')
    expect(nomeDoArquivoDoPdf('a'.repeat(200))).toBe(`${'a'.repeat(60)}.pdf`)
  })
})

const pdfDe = async (...argumentos: Parameters<typeof generatePdfDoArtefato>): Promise<Buffer> => (await generatePdfDoArtefato(...argumentos)).pdf

describe('generatePdfDoArtefato', () => {
  it('a atividade de 20 questões sai bem abaixo de dois segundos, com as questões, as alternativas, a página de origem e o gabarito numa página à parte', async () => {
    const conteudo = atividade(20)
    await pdfDe(atividade(1), TITULOS) // a primeira geração do processo carrega as métricas da fonte
    const referenciaAntes = await medirReferencia(cpuEmMs)
    // Como no pior caso: o maior trecho e o total no tempo de CPU, e os tetos conforme a máquina.
    const relogio = vi.spyOn(performance, 'now').mockImplementation(cpuEmMs)
    const inicio = cpuEmMs()
    const { pdf: bytes, maiorTrechoMs } = await generatePdfDoArtefato(conteudo, TITULOS).finally(() => relogio.mockRestore())
    const duracaoMs = cpuEmMs() - inicio
    const lentidao = lentidaoDaMaquina(referenciaAntes, await medirReferencia(cpuEmMs))
    expect(duracaoMs).toBeLessThan(2_000 * lentidao)
    // Objetivas não cedem: o maior trecho é a geração inteira.
    expect(maiorTrechoMs).toBeLessThan(100 * lentidao)

    expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-')
    const paginas = (await extrairTextoPorPagina(bytes)).map(umaLinha)
    const gabarito = paginas.at(-1) ?? ''
    const folhas = paginas.slice(0, -1).join(' ')
    expect(paginas.length).toBeGreaterThan(2)
    expect(paginas[0]).toContain('Atividade — estequiometria')
    expect(paginas[0]).toContain(umaLinha(AVISO_DE_IA_NO_PDF))
    for (const numero of [1, 7, 20]) {
      expect(folhas).toContain(`${String(numero)}. Segundo o material, o que acontece na reação ${String(numero)}: 2 H2 + O2 -> 2 H2O, com 6,02 × 10²³ partículas?`)
      expect(folhas).toContain(`A) A água da questão ${String(numero)} é formada.`)
    }
    expect(folhas).toContain('B) O CO2 é consumido.')
    expect(folhas).toContain('C) Nada reage; a massa “some”.')
    expect(folhas).toContain('Fonte: Química 2 — Capítulo 7: Estequiometria, p. 2')
    // O gabarito só na última página, e a folha do aluno sem ele.
    expect(gabarito).toContain('Gabarito — Atividade — estequiometria')
    expect(gabarito).toContain('1. B — QUI.EM.04')
    expect(gabarito).toContain('20. A — QUI.EM.04')
    expect(folhas).not.toContain('Gabarito')
    expect(folhas).not.toContain('QUI.EM.04')
    // Nenhum caractere quebrado: o que a fonte não tem foi trocado antes, e as únicas interrogações são as dos 20 enunciados.
    expect(paginas.join(' ')).not.toMatch(/[₀-₉→\uFFFD]/u)
    expect(paginas.join(' ').match(/\?/gu)).toHaveLength(20)
  })

  it('o rodapé de cada questão diz o título, a edição e "edição anterior" da fonte; sem edição, só o título', async () => {
    const rodape = async (fontes: ReturnType<typeof comFonte>, conteudo: ConteudoDeAtividade | ConteudoDePlanoDeAula = atividade(1)) =>
      (await extrairTextoPorPagina(await pdfDe(conteudo, fontes))).map(umaLinha).join(' ')
    expect(await rodape(comFonte())).toContain(`Fonte: ${TITULO_DO_MATERIAL}, p. 2`)
    expect(await rodape(comFonte({ edicao: '2025' }))).toContain(`Fonte: ${TITULO_DO_MATERIAL} (2025), p. 2`)
    expect(await rodape(comFonte({ edicao: '2024', substituido: true }))).toContain(`Fonte: ${TITULO_DO_MATERIAL} (2024, edição anterior), p. 2`)
    expect(await rodape(comFonte({ substituido: true }))).toContain(`Fonte: ${TITULO_DO_MATERIAL} (edição anterior), p. 2`)
    // A lista de fontes do plano usa o mesmo texto.
    const citacao = { materialId: MATERIAL, pagina: 3, trecho: 'A proporção em mol é dada pelos coeficientes.' }
    const plano: ConteudoDePlanoDeAula = {
      tipo: 'plano_de_aula',
      titulo: 'Plano',
      duracaoMinutos: 50,
      objetivos: ['Explicar a proporção.'],
      habilidades: [{ codigo: 'QUI.EM.05', descricao: 'Identificar o reagente limitante.' }],
      etapas: [{ titulo: 'Abertura', minutos: 10, descricao: 'Pergunte à turma.', citacao }],
      avaliacao: 'Atividade curta.',
      citacoes: [citacao],
    }
    const doPlano = await rodape(comFonte({ edicao: '2024', substituido: true }), plano)
    expect(doPlano).toContain(`Fonte: ${TITULO_DO_MATERIAL} (2024, edição anterior), p. 3`)
    expect(doPlano).toContain(`• ${TITULO_DO_MATERIAL} (2024, edição anterior), p. 3`)
  })

  it('não tem de onde tirar nome de pessoa nem de turma: só o conteúdo e o título do material entram, e os metadados do arquivo não levam autor', async () => {
    const bytes = await pdfDe(atividade(2), TITULOS)
    const cru = bytes.toString('latin1')
    expect(cru).not.toMatch(/\/Author/u)
    expect(cru).toContain('(Turmma)')
    const texto = (await extrairTextoPorPagina(bytes)).map(umaLinha).join(' ')
    expect(texto).not.toMatch(/Professor[a]?:|Turma:|Aluno[a]?:|Nome:/u)
    // Material fora do mapa (de outra escola, ou eliminado) não ganha título inventado.
    const semTitulo = (await extrairTextoPorPagina(await pdfDe(atividade(1), new Map()))).map(umaLinha).join(' ')
    expect(semTitulo).toContain('Fonte: material da escola, p. 2')
  })

  it('a versão adaptada sai com a fonte ampliada, e os tipos de adaptação aparecem só na página do gabarito', async () => {
    const original = atividade(12)
    const adaptada: ConteudoDeAtividade = { ...original, titulo: 'Atividade — estequiometria (versão adaptada)', adaptacao: { tipos: ['fonte_ampliada', 'tempo_adicional'], tempoExtraPercentual: 25 } }
    const paginasDoOriginal = await extrairTextoPorPagina(await pdfDe(original, TITULOS))
    const paginas = (await extrairTextoPorPagina(await pdfDe(adaptada, TITULOS))).map(umaLinha)
    expect(paginas.length).toBeGreaterThan(paginasDoOriginal.length)
    expect(paginas.at(-1)).toContain('Versão adaptada: Fonte ampliada, Tempo adicional (+25%).')
    expect(paginas.slice(0, -1).join(' ')).not.toMatch(/Fonte ampliada|Tempo adicional/u)
  })

  it('o rascunho leva a marca em toda página, inclusive nas que a quebra criou e na do gabarito, e não diz que foi revisado', async () => {
    const adaptada: ConteudoDeAtividade = { ...atividade(12), adaptacao: { tipos: ['fonte_ampliada'] } }
    const paginas = (await extrairTextoPorPagina(await pdfDe(adaptada, TITULOS, { rascunho: true }))).map(umaLinha)
    const limpas = (await extrairTextoPorPagina(await pdfDe(adaptada, TITULOS))).map(umaLinha)
    // A marca fica fora do fluxo do texto: não cria página nem empurra questão.
    expect(paginas.length).toBe(limpas.length)
    expect(paginas.length).toBeGreaterThan(3)
    for (const pagina of paginas) expect(pagina).toContain(MARCA_DE_RASCUNHO)
    expect(paginas.join(' ')).toContain(umaLinha(AVISO_DE_IA_NO_RASCUNHO))
    expect(paginas.join(' ')).not.toContain('revisado')
    expect(paginas.join(' ')).toContain('12. Segundo o material')
    // Sem a opção, nada de rascunho, e o aviso é o de quem revisou.
    expect(limpas.join(' ')).not.toContain('Rascunho')
    expect(limpas.join(' ')).toContain(umaLinha(AVISO_DE_IA_NO_PDF))
    expect(AVISO_DE_IA_NO_RASCUNHO).not.toMatch(/revisad/u)
  })

  it('o rascunho com a fonte de "edição anterior": a marca em toda página e o rodapé novo aparecem no mesmo PDF, sem um esconder o outro', async () => {
    const fontes = comFonte({ edicao: '2024', substituido: true })
    const paginas = (await extrairTextoPorPagina(await pdfDe(atividade(12), fontes, { rascunho: true }))).map(umaLinha)
    for (const pagina of paginas) expect(pagina).toContain(MARCA_DE_RASCUNHO)
    const todas = paginas.join(' ')
    expect(todas).toContain(`Fonte: ${TITULO_DO_MATERIAL} (2024, edição anterior), p. 2`)
    expect(todas).toContain(umaLinha(AVISO_DE_IA_NO_RASCUNHO))
    expect(todas).not.toContain('revisado')
  })

  it('o plano de aula sai com a duração, os objetivos, as etapas com a página de origem, a avaliação e as fontes', async () => {
    const citacao = { materialId: MATERIAL, pagina: 3, trecho: 'O reagente limitante é o que acaba primeiro.' }
    const plano: ConteudoDePlanoDeAula = {
      tipo: 'plano_de_aula',
      titulo: 'Plano de aula — reagente limitante',
      objetivos: ['Explicar o conceito de reagente limitante.'],
      habilidades: [{ codigo: 'QUI.EM.05', descricao: 'Identificar o reagente limitante e o reagente em excesso.' }],
      duracaoMinutos: 50,
      etapas: [
        { titulo: 'Abertura', minutos: 10, descricao: 'Pergunte à turma o que ela entende por reagente limitante.', citacao },
        { titulo: 'Prática em duplas', minutos: 40, descricao: 'Em duplas, os alunos resolvem N₂ + 3 H₂ → 2 NH₃.', citacao: { ...citacao, pagina: 4 } },
      ],
      avaliacao: 'Atividade objetiva curta no fim da aula.',
      citacoes: [citacao, { ...citacao, pagina: 4 }],
    }
    const texto = (await extrairTextoPorPagina(await pdfDe(plano, TITULOS))).map(umaLinha).join(' ')
    for (const trecho of [
      'Plano de aula — reagente limitante',
      umaLinha(AVISO_DE_IA_NO_PDF),
      'Duração: 50 minutos',
      'Explicar o conceito de reagente limitante.',
      'QUI.EM.05 — Identificar o reagente limitante e o reagente em excesso.',
      '1. Abertura (10 min)',
      '2. Prática em duplas (40 min)',
      'N2 + 3 H2 -> 2 NH3',
      'Fonte: Química 2 — Capítulo 7: Estequiometria, p. 4',
      'Atividade objetiva curta no fim da aula.',
      'Química 2 — Capítulo 7: Estequiometria, p. 3',
    ]) {
      expect(texto).toContain(trecho)
    }
    // O plano que tem habilidade não leva o rótulo de "sem habilidade" (o lado contrário da seção do plano sem habilidade).
    expect(texto).not.toContain(ROTULO_SEM_HABILIDADE)
  })
  it('a questão sem habilidade sai com o rótulo no gabarito, e o plano sem habilidade, com o rótulo na seção (correção 2026-11-20-leitura-de-habilidade-nula)', async () => {
    const base = atividade(2)
    const semHabilidade: ConteudoDeAtividade = { ...base, questoes: base.questoes.map((item, indice) => (indice === 0 ? { ...item, habilidade: null } : item)) }
    const paginas = (await extrairTextoPorPagina(await pdfDe(semHabilidade, TITULOS))).map(umaLinha)
    const gabarito = paginas.at(-1) ?? ''
    expect(gabarito).toContain('1. B — sem habilidade da BNCC')
    expect(gabarito).toContain('2. C — QUI.EM.04')
    expect(paginas.slice(0, -1).join(' ')).not.toContain('sem habilidade da BNCC')

    const citacao = { materialId: MATERIAL, pagina: 3, trecho: 'O reagente limitante é o que acaba primeiro.' }
    const plano: ConteudoDePlanoDeAula = {
      tipo: 'plano_de_aula',
      titulo: 'Plano sem habilidade',
      objetivos: ['Explicar o conceito.'],
      habilidades: [],
      duracaoMinutos: 50,
      etapas: [{ titulo: 'Abertura', minutos: 50, descricao: 'Pergunte à turma.', citacao }],
      avaliacao: 'Atividade curta.',
      citacoes: [citacao],
    }
    const texto = (await extrairTextoPorPagina(await pdfDe(plano, TITULOS))).map(umaLinha).join(' ')
    expect(texto).toContain(`Habilidades • ${ROTULO_SEM_HABILIDADE} Etapas`)
  })
  it('a página do gabarito diz o gabarito efetivo (correcao-e-atencao, 9.0): a questão corrigida sai com a alternativa nova, as outras com a do conteúdo, e nenhuma explicação sai no arquivo', async () => {
    const conteudo = atividade(3)
    // Os gabaritos do conteúdo são B, C e D. A professora corrigiu a 2 para A; a 1 e a 3 ficam.
    const paginas = (await extrairTextoPorPagina(await pdfDe(conteudo, TITULOS, { gabaritoEfetivo: [1, 0, 3] }))).map(umaLinha)
    const gabarito = paginas.at(-1) ?? ''
    expect(gabarito).toContain('1. B — QUI.EM.04')
    expect(gabarito).toContain('2. A — QUI.EM.04')
    expect(gabarito).not.toContain('2. C — QUI.EM.04')
    expect(gabarito).toContain('3. D — QUI.EM.04')
    // A explicação da IA, escrita para o gabarito do modelo, não vai ao PDF: nem a da questão corrigida nem a das outras.
    expect(paginas.join(' ')).not.toContain('Na página citada, o material diz isso.')
    // Sem o efetivo, vale o do conteúdo (B, C, D).
    const semEfetivo = (await extrairTextoPorPagina(await pdfDe(conteudo, TITULOS))).map(umaLinha).at(-1) ?? ''
    expect(semEfetivo).toContain('2. C — QUI.EM.04')
  })
})

describe('generatePdfDoArtefato com discursivas e redação (discursiva-e-redacao, 3.0)', () => {
  const AVISO_DE_IA = /inteligência artificial/u
  const rubrica = (...criterios: readonly [string, readonly string[]][]): Rubrica => ({ criterios: criterios.map(([nome, niveis]) => ({ nome, niveis: niveis.map((nivel) => ({ nome: nivel, descricao: `Descrição sintética de ${nome}, nível ${nivel}.` })) })) })
  const discursiva = (enunciado: string, outros: Partial<Discursiva> = {}): Discursiva => ({ formato: 'discursiva', enunciado, habilidade: null, limiteDeCaracteres: 800, rubrica: rubrica(['Argumentação', ['Insuficiente', 'Suficiente']]), ...outros })
  const redacao = (outros: Partial<Discursiva> = {}): Discursiva => ({ formato: 'redacao', enunciado: 'Os usos da água na cidade', genero: 'Artigo de opinião', textoMotivador: 'Um bairro sintético ficou dois dias sem água.', habilidade: null, limiteDeCaracteres: 3000, rubrica: rubrica(['Tese', ['Ausente', 'Clara']], ['Coesão', ['Fraca', 'Boa']]), ...outros })
  const soDiscursivas = (...discursivas: Discursiva[]): ConteudoDeAtividade => conteudoDeAtividadeSchema.parse({ tipo: 'atividade_objetiva', titulo: 'Produção escrita', questoes: [], discursivas })
  const planoCurto: ConteudoDePlanoDeAula = { tipo: 'plano_de_aula', titulo: 'Plano curto', objetivos: ['Explicar o conceito.'], habilidades: [], duracaoMinutos: 50, etapas: [{ titulo: 'Abertura', minutos: 50, descricao: 'Pergunte à turma.' }], avaliacao: 'Atividade curta.', citacoes: [] }
  const paginasDe = async (conteudo: ConteudoDeAtividade, opcoes: Parameters<typeof generatePdfDoArtefato>[2] = {}) => (await extrairTextoPorPagina(await pdfDe(conteudo, TITULOS, opcoes))).map(umaLinha)

  it('a mista de 3 objetivas e 2 discursivas: as discursivas saem como 4 e 5, depois das objetivas e antes do gabarito, com limite, habilidade e a rubrica', async () => {
    const conteudo = conteudoDeAtividadeSchema.parse({
      ...atividade(3),
      discursivas: [
        discursiva('Explique o reagente limitante.', { limiteDeCaracteres: 1500, habilidade: { codigo: 'EM13CNT101', descricao: 'Analisar e representar transformações.' }, rubrica: rubrica(['Conceito', ['Parcial', 'Completo']], ['Exemplo', ['Sem exemplo', 'Com exemplo']]) }),
        discursiva('Compare os dois rendimentos.', { genero: 'Resposta curta' }),
      ],
    })
    const paginas = await paginasDe(conteudo)
    const folhas = paginas.slice(0, -1).join(' ')
    const gabarito = paginas.at(-1) ?? ''

    const posicoes = ['3. Segundo o material', '4. Explique o reagente limitante.', '5. Compare os dois rendimentos.'].map((trecho) => folhas.indexOf(trecho))
    expect(posicoes.every((posicao) => posicao >= 0)).toBe(true)
    expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b))
    const aQuarta = folhas.slice(posicoes[1], posicoes[2])
    expect(aQuarta).toContain('Resposta de até 1.500 caracteres.')
    expect(aQuarta).toContain('Habilidade: EM13CNT101 — Analisar e representar transformações.')
    for (const trecho of ['Rubrica — Conceito', 'Parcial Descrição sintética de Conceito, nível Parcial.', 'Completo Descrição sintética de Conceito, nível Completo.', 'Rubrica — Exemplo', 'Com exemplo Descrição sintética de Exemplo, nível Com exemplo.']) expect(aQuarta).toContain(trecho)
    const aQuinta = folhas.slice(posicoes[2])
    for (const trecho of ['Gênero: Resposta curta', 'Resposta de até 800 caracteres.', ROTULO_SEM_HABILIDADE, 'Rubrica — Argumentação', 'Suficiente Descrição sintética de Argumentação, nível Suficiente.']) expect(aQuinta).toContain(trecho)
    // A discursiva sem gênero não escreve a linha, e nenhuma delas é redação.
    expect(aQuarta).not.toContain('Gênero')
    expect(folhas).not.toContain('Redação')
    // O gabarito continua só das objetivas.
    expect(gabarito).toContain('Gabarito — Atividade — estequiometria')
    expect(gabarito).toContain('3. D — QUI.EM.04')
    expect(gabarito).not.toMatch(/4\.|Rubrica/u)
  })

  it('a discursiva que cita o material sai com a página dela, e a escrita à mão não ganha linha de fonte (assistente-e-papel-na-discursiva; RF1)', async () => {
    const conteudo = soDiscursivas(discursiva('Explique o reagente limitante.', { citacao: { materialId: MATERIAL, pagina: 5, trecho: 'O reagente limitante acaba primeiro.' } }), discursiva('Compare os dois rendimentos.'))
    const texto = (await paginasDe(conteudo)).join(' ')
    const [primeira = '', segunda = ''] = texto.split('2. Compare os dois rendimentos.')
    expect(primeira).toContain(`Fonte: ${TITULO_DO_MATERIAL}, p. 5`)
    expect(segunda).toContain('Rubrica — Argumentação')
    expect(segunda).not.toContain('Fonte:')
  })

  it('a redação sai com o tema, o gênero, o texto motivador e a rubrica, e sem página de gabarito; sem motivador, a linha dele não existe', async () => {
    const paginas = await paginasDe(soDiscursivas(redacao()), { escritoAMao: true })
    const texto = paginas.join(' ')
    for (const trecho of ['Produção escrita', '1. Redação — tema: Os usos da água na cidade', 'Gênero: Artigo de opinião', 'Texto motivador: Um bairro sintético ficou dois dias sem água.', 'Resposta de até 3.000 caracteres.', 'Rubrica — Tese', 'Clara Descrição sintética de Tese, nível Clara.', 'Rubrica — Coesão', 'Boa Descrição sintética de Coesão, nível Boa.']) {
      expect(texto).toContain(trecho)
    }
    expect(paginas).toHaveLength(1)
    expect(texto).not.toMatch(/Gabarito|Para o professor/u)

    const semMotivador = (await paginasDe(soDiscursivas(redacao({ textoMotivador: undefined })))).join(' ')
    expect(semMotivador).toContain('Gênero: Artigo de opinião')
    expect(semMotivador).not.toContain('Texto motivador')
  })

  it('o escrito à mão sai sem aviso de IA em página nenhuma; o gerado que ganhou discursiva leva o aviso na primeira página e na do gabarito', async () => {
    const aMao = await paginasDe(soDiscursivas(discursiva('Explique o reagente limitante.')), { escritoAMao: true })
    expect(aMao.join(' ')).toContain('1. Explique o reagente limitante.')
    for (const pagina of aMao) expect(pagina).not.toMatch(AVISO_DE_IA)
    // No lugar do aviso não sai nada.
    expect(aMao.join(' ')).not.toContain('undefined')

    const gerada = await paginasDe(conteudoDeAtividadeSchema.parse({ ...atividade(1), discursivas: [discursiva('Explique o reagente limitante.')] }), { escritoAMao: false })
    expect(gerada[0]).toContain(umaLinha(AVISO_DE_IA_NO_PDF))
    expect(gerada.at(-1)).toContain(umaLinha(AVISO_DE_IA_NO_PDF))
  })

  it('a versão adaptada do escrito à mão: os tipos numa página para o professor, fora da folha do aluno; pendente, leva a marca de rascunho em toda página e nenhum aviso de IA', async () => {
    const adaptada: ConteudoDeAtividade = { ...soDiscursivas(redacao()), adaptacao: { tipos: ['fonte_ampliada'] } }
    for (const rascunho of [false, true]) {
      const paginas = await paginasDe(adaptada, { escritoAMao: true, rascunho })
      const doProfessor = paginas.at(-1) ?? ''
      expect(paginas.length).toBeGreaterThan(1)
      expect(doProfessor).toContain('Para o professor — Produção escrita')
      expect(doProfessor).toContain('Versão adaptada: Fonte ampliada.')
      expect(paginas.slice(0, -1).join(' ')).not.toContain('Fonte ampliada')
      expect(paginas.join(' ')).not.toContain('Gabarito')
      for (const pagina of paginas) {
        expect(pagina).not.toMatch(AVISO_DE_IA)
        expect(pagina.includes(MARCA_DE_RASCUNHO)).toBe(rascunho)
      }
    }
  })

  it('a fonte ampliada da versão adaptada alcança a rubrica: uma discursiva de enunciado curto e rubrica 6 × 6 ocupa mais páginas', async () => {
    const longa: Rubrica = {
      criterios: Array.from({ length: MAXIMO_DE_CRITERIOS_DA_RUBRICA }, (_, criterio) => ({
        nome: `Critério ${String(criterio + 1)}`,
        niveis: Array.from({ length: MAXIMO_DE_NIVEIS_DO_CRITERIO }, (_, nivel) => ({ nome: `N${String(nivel + 1)}`, descricao: 'descrição sintética do nível '.repeat(13).trim() })),
      })),
    }
    const original = soDiscursivas(discursiva('Curto.', { rubrica: longa }))
    const folhasDoOriginal = await paginasDe(original, { escritoAMao: true })
    const comAmpliada = await paginasDe({ ...original, adaptacao: { tipos: ['fonte_ampliada'] } }, { escritoAMao: true })
    // A última página da adaptada é a do professor, e não conta.
    expect(comAmpliada.length - 1).toBeGreaterThan(folhasDoOriginal.length)
  })

  it('a fonte ampliada da versão adaptada alcança as discursivas', async () => {
    const original = soDiscursivas(...Array.from({ length: MAXIMO_DE_ITENS_NA_ATIVIDADE }, (_, item) => discursiva(`Enunciado sintético ${String(item + 1)}.`)))
    const folhasDoOriginal = await paginasDe(original, { escritoAMao: true })
    const comAmpliada = await paginasDe({ ...original, adaptacao: { tipos: ['fonte_ampliada'] } }, { escritoAMao: true })
    // A última página da adaptada é a do professor, e não conta.
    expect(comAmpliada.length - 1).toBeGreaterThan(folhasDoOriginal.length)
  })

  it('o nível com nome de número sai como texto: nada soma, converte nem abre espaço para nota', async () => {
    const competencias = rubrica(['Competência 1', ['40', '80', '120']], ['Competência 2', ['40', '80', '120']])
    const texto = (await paginasDe(soDiscursivas(redacao({ rubrica: competencias })), { escritoAMao: true })).join(' ')
    expect(texto).toContain('120 Descrição sintética de Competência 1, nível 120.')
    expect(texto).toContain('120 Descrição sintética de Competência 2, nível 120.')
    expect(texto).not.toMatch(/240|360|480|Total|Nota|Conceito|pontos/iu)
  })

  it('o critério não fica sozinho no pé da página: o título dele e o primeiro nível saem sempre na mesma página', async () => {
    let quebrou = false
    // Cada linha a mais no texto motivador empurra a rubrica um pouco para baixo; a faixa atravessa o fim da primeira página.
    for (let linhas = 40; linhas <= 62; linhas += 1) {
      const paginas = await paginasDe(soDiscursivas(redacao({ textoMotivador: Array.from({ length: linhas }, () => 'linha').join('\n') })), { escritoAMao: true })
      const doTitulo = paginas.findIndex((pagina) => pagina.includes('Rubrica — Tese'))
      expect(paginas[doTitulo], `${String(linhas)} linhas`).toContain('Descrição sintética de Tese, nível Ausente.')
      quebrou ||= doTitulo > 0
    }
    expect(quebrou).toBe(true)
  })

  it('a descrição com muitas quebras de linha vira um parágrafo na célula, e sai inteira', async () => {
    const comQuebras = `${'a\n'.repeat(190)}fim da descrição`
    const longa: Rubrica = { criterios: [{ nome: 'Forma', niveis: [{ nome: 'Um', descricao: comQuebras }, { nome: 'Dois', descricao: 'Outra descrição.' }] }] }
    const paginas = await paginasDe(soDiscursivas(discursiva('Enunciado sintético.', { rubrica: longa })), { escritoAMao: true })
    expect(paginas).toHaveLength(1)
    expect(paginas[0]).toContain('a a fim da descrição')
    expect(paginas[0]).toContain('Dois Outra descrição.')
  })

  it('cede o event loop antes de cada discursiva: três chamam a função de ceder três vezes; a atividade só de objetivas e o plano, nenhuma', async () => {
    const chamadas = async (conteudo: Parameters<typeof generatePdfDoArtefato>[0]): Promise<number> => {
      const ceder = vi.fn(() => Promise.resolve())
      await generatePdfDoArtefato(conteudo, TITULOS, {}, ceder)
      return ceder.mock.calls.length
    }
    expect(await chamadas(soDiscursivas(discursiva('Um.'), discursiva('Dois.'), discursiva('Três.')))).toBe(3)
    expect(await chamadas(atividade(3))).toBe(0)
    expect(await chamadas(planoCurto)).toBe(0)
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
    await generatePdfDoArtefato(soDiscursivas(discursiva('Um.'), discursiva('Dois.'), discursiva('Três.')), TITULOS)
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
      const gerado = await generatePdfDoArtefato(soDiscursivas(discursiva('Um.'), discursiva('Dois.')), TITULOS, {}, () => Promise.resolve())
      expect(gerado.maiorTrechoMs).toBe(maior)
      expect(relogio).toHaveBeenCalledTimes(6)
    } finally {
      relogio.mockRestore()
    }
  })

  it('o pior caso aceito (20 discursivas, rubricas 6 × 6, os textos no teto, fonte ampliada) sai com tudo escrito, em menos de 2 s no total e de 100 ms no maior trecho sem ceder', async () => {
    const encher = (comeco: string, tamanho: number): string => `${comeco} ${'água H₂O → vapor ≥ gelo; '.repeat(Math.ceil(tamanho / 20))}`.slice(0, tamanho).trim()
    /** O texto no teto que termina numa marca própria: só sai no arquivo se a célula saiu até o fim. */
    const encherAte = (comeco: string, tamanho: number, fim: string): string => `${encher(comeco, tamanho - fim.length - 1)} ${fim}`
    const fimDaUltimaDescricao = (item: number, criterio: number): string => `FIM_${String(item)}x${String(criterio)}z`
    const pior = conteudoDeAtividadeSchema.parse({
      tipo: 'atividade_objetiva',
      titulo: encher('Pior caso', 160),
      questoes: [],
      adaptacao: { tipos: ['fonte_ampliada'] },
      discursivas: Array.from({ length: MAXIMO_DE_ITENS_NA_ATIVIDADE }, (_, item) => ({
        formato: 'discursiva',
        enunciado: encher(`Enunciado ${String(item + 1)}`, MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA.discursiva),
        genero: encher('Gênero', 80),
        habilidade: { codigo: 'EM13CNT101', descricao: encher('Habilidade', MAXIMO_DE_CARACTERES_DA_HABILIDADE) },
        limiteDeCaracteres: MAXIMO_DO_LIMITE_DE_CARACTERES.discursiva,
        rubrica: {
          criterios: Array.from({ length: MAXIMO_DE_CRITERIOS_DA_RUBRICA }, (_, criterio) => ({
            nome: encher(`Critério ${String(item + 1)}.${String(criterio + 1)}`, 80),
            niveis: Array.from({ length: MAXIMO_DE_NIVEIS_DO_CRITERIO }, (_, nivel) => {
              const comeco = `Descrição ${String(item + 1)}.${String(criterio + 1)}.${String(nivel + 1)}`
              const noFim = nivel === MAXIMO_DE_NIVEIS_DO_CRITERIO - 1
              return { nome: encher(`N${String(nivel + 1)}`, 40), descricao: noFim ? encherAte(comeco, 400, fimDaUltimaDescricao(item + 1, criterio + 1)) : encher(comeco, 400) }
            }),
          })),
        },
      })),
    })
    await pdfDe(atividade(1), TITULOS) // a primeira geração do processo carrega as métricas da fonte
    const referenciaAntes = await medirReferencia(cpuEmMs)
    // A geração mede o maior trecho com `performance.now`: aqui ele anda no tempo de CPU, como o total.
    const relogio = vi.spyOn(performance, 'now').mockImplementation(cpuEmMs)
    const inicio = cpuEmMs()
    const { pdf: bytes, maiorTrechoMs } = await generatePdfDoArtefato(pior, TITULOS, { escritoAMao: true, rascunho: true }).finally(() => relogio.mockRestore())
    const duracaoMs = cpuEmMs() - inicio
    // Os tetos de 2 s e 100 ms são da máquina de referência: nesta, crescem com ela (`teto-de-tempo.fixture.ts`).
    const lentidao = lentidaoDaMaquina(referenciaAntes, await medirReferencia(cpuEmMs))
    process.stdout.write(`[medida] pior caso das discursivas: ${duracaoMs.toFixed(0)} ms, maior trecho sem ceder ${maiorTrechoMs.toFixed(0)} ms, fator da máquina ${lentidao.toFixed(2)}\n`)
    expect(duracaoMs).toBeLessThan(2_000 * lentidao)
    // Acima disto o PDF vira job (`docs/arquitetura.md`, "síncrono enquanto couber").
    expect(maiorTrechoMs).toBeLessThan(100 * lentidao)
    const texto = (await extrairTextoPorPagina(bytes)).map(umaLinha).join(' ')
    expect(texto).toContain('20. Enunciado 20 ')
    expect(texto).toContain('Descrição 20.6.6 ')
    // Nenhuma célula cortada pela biblioteca: a última descrição de cada um dos 120 critérios sai até o fim, e não há reticências.
    for (let item = 1; item <= MAXIMO_DE_ITENS_NA_ATIVIDADE; item += 1) {
      for (let criterio = 1; criterio <= MAXIMO_DE_CRITERIOS_DA_RUBRICA; criterio += 1) expect(texto).toContain(fimDaUltimaDescricao(item, criterio))
    }
    expect(texto).not.toContain('…')
  })

  it('a atividade com discursivas não tem de onde tirar autor: os metadados do arquivo seguem só com o título e o produto', async () => {
    const cru = (await pdfDe(soDiscursivas(redacao()), TITULOS, { escritoAMao: true })).toString('latin1')
    expect(cru).not.toMatch(/\/Author/u)
    expect(cru).toContain('(Turmma)')
  })
})
