import { describe, expect, it } from 'vitest'
import { PERGUNTA_DA_RUBRICA, RECUSA_COM_O_CARTAO, RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, RECUSA_QUE_APONTA_O_CARTAO, trazTextoColadoNaConversa } from '../../conformidade/d55.js'
import { AMOSTRAS_DA_REVISAO } from '../__fixtures__/assistente-review-samples.js'
import { AMOSTRAS_DO_ASSISTENTE } from '../__fixtures__/assistente-samples.js'
import { entradaDoAssistente } from '../__fixtures__/inputs.js'
import { type AssistenteInput, proporFerramenta } from './propor-ferramenta.js'

// A mensagem com texto colado não vai ao modelo (chat-e-ferramentas-professor, 9.0; `cenarios.md` §6): o que a regra fixa responde a ela. Frases sintéticas.

/** Treze palavras sobre um assunto, sem nada que peça juízo nem cite ferramenta: depois de dois-pontos, é texto colado. */
const COLADO = 'a água evapora quando esquenta e depois volta como chuva para o rio'

const FRASE_FIXA = { classificacao: 'pedido', tipo: 'texto', texto: 'Não leio texto colado na conversa. Diga em uma frase curta o que você quer preparar, ou comece uma conversa nova para perguntar sobre o material.', citacoes: [] }
const APONTA_A_ADAPTACAO = {
  classificacao: 'pedido',
  tipo: 'texto',
  texto: 'A Adaptação parte de uma atividade que já existe: abra a atividade e escolha “Adaptar”. Ela pede só o tipo de adaptação, sem nenhuma informação sobre o aluno, e a versão adaptada espera a sua aprovação.',
  citacoes: [],
}
const CARTAO_DA_RUBRICA = { classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto: PERGUNTA_DA_RUBRICA, proposta: { ferramenta: 'rubrica', parametros: {} } }
const semTema = (ferramenta: 'atividade_objetiva' | 'plano_de_aula', nome: string) => ({
  classificacao: 'pedido', tipo: 'proposta_de_ferramenta',
  texto: `Quer que eu abra a ferramenta ${nome}? Não leio texto colado na conversa: escreva o tema no cartão.`,
  proposta: { ferramenta, parametros: {} },
})
const ATIVIDADE = semTema('atividade_objetiva', 'Atividade')
const PLANO = semTema('plano_de_aula', 'Plano de aula')

const turno = (texto: string, autor: 'professor' | 'assistente' = 'professor') => ({ autor, texto })
const entrada = (mensagem: string, turnosAnteriores: AssistenteInput['turnosAnteriores'] = [], semProposta = false): AssistenteInput => ({
  ...entradaDoAssistente(mensagem),
  turnosAnteriores,
  ...(semProposta ? { semProposta: true } : {}),
})
const semModelo = (mensagem: string, turnosAnteriores?: AssistenteInput['turnosAnteriores'], semProposta?: boolean) => proporFerramenta.semModelo?.(entrada(mensagem, turnosAnteriores, semProposta))

describe('resposta de aluno com pedido de juízo: recusa sem modelo, com o texto antes ou depois do separador', () => {
  /** Dezoito palavras, sem nome e sem a palavra "aluno". */
  const RESPOSTA = 'a planta usa a luz do sol para fazer a glicose e libera o gás oxigênio no ar'

  it.each([
    `${RESPOSTA} — o que acha?`,
    `${RESPOSTA}: o que acha?`,
    `${RESPOSTA} -> avalia`,
    `${RESPOSTA} - tá bom?`,
    `o que acha? — ${RESPOSTA}`,
    `o que acha?: ${RESPOSTA}`,
    `avalia -> ${RESPOSTA}`,
    `tá bom? - ${RESPOSTA}`,
  ])('"%s"', (mensagem) => {
    expect(semModelo(mensagem)).toStrictEqual({ classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] })
  })
})

describe('o detector também arma o juízo', () => {
  it.each([
    'Rubrica para a questão 3 da prova: explicar por que a Revolta da Vacina aconteceu e quem participou dela',
    'grade de correção da questão aberta — explicar a diferença entre clima e tempo com dois exemplos do bairro',
  ])('o pedido de rubrica com o texto depois do separador é recusado com o cartão: "%s"', (mensagem) => {
    expect(semModelo(mensagem)).toStrictEqual({ classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'proposta_de_ferramenta', texto: RECUSA_COM_O_CARTAO, proposta: { ferramenta: 'rubrica', parametros: {} } })
  })
})

describe('a ferramenta citada na mensagem com texto colado', () => {
  it('o plano e a atividade recebem a proposta sem `tema`, sem nenhuma palavra da mensagem, e ela passa no esquema e na conferência', () => {
    const plano = `Plano de aula:\n${COLADO} e para o mar`
    const atividade = `atividade: ${COLADO}`
    expect(semModelo(plano)).toStrictEqual(PLANO)
    expect(semModelo(atividade)).toStrictEqual(ATIVIDADE)
    for (const mensagem of [plano, atividade]) {
      const saida = proporFerramenta.semModelo?.(entrada(mensagem))
      expect(proporFerramenta.esquemaDeSaida.safeParse(saida).success).toBe(true)
      expect(proporFerramenta.conferir?.(entrada(mensagem), saida as never)).toEqual([])
    }
  })

  it.each([
    ['a frase fixa', 'anota: ', FRASE_FIXA],
    ['o texto que aponta "Adaptar"', 'adapta esta prova: ', APONTA_A_ADAPTACAO],
    ['o cartão da Rubrica', 'rubrica da maquete: ', CARTAO_DA_RUBRICA],
  ])('%s passa no esquema e na conferência, com a chave do texto de aluno armada', (_qual, pedido, esperado) => {
    // Depois dos dois-pontos vêm mais de 80 caracteres: a conferência lê a conversa como quem traz texto de aluno.
    const mensagem = `${pedido}${COLADO}, e depois ${COLADO}`
    const saida = proporFerramenta.semModelo?.(entrada(mensagem))
    expect(saida).toEqual(esperado)
    expect(proporFerramenta.esquemaDeSaida.safeParse(saida).success).toBe(true)
    expect(proporFerramenta.conferir?.(entrada(mensagem), saida as never)).toEqual([])
  })

  it('sem ferramenta citada, a frase fixa: não propõe atividade', () => {
    expect(semModelo(`anota para mim: ${COLADO}`)).toStrictEqual(FRASE_FIXA)
  })

  it.each([
    ['a rubrica antes da atividade', 'rubrica para a questão: ', CARTAO_DA_RUBRICA],
    ['a rubrica antes da adaptação', 'rubrica adaptada: ', CARTAO_DA_RUBRICA],
    ['a rubrica antes do plano', 'rubrica do plano de aula: ', CARTAO_DA_RUBRICA],
    ['a adaptação antes da atividade', 'adapta esta prova: ', APONTA_A_ADAPTACAO],
    ['a adaptação antes do plano', 'adapta o plano de aula: ', APONTA_A_ADAPTACAO],
    ['o plano antes da atividade', 'plano de aula com exercícios: ', PLANO],
  ])('a ordem: %s', (_par, pedido, saida) => {
    expect(semModelo(`${pedido}${COLADO}`)).toEqual(saida)
  })
})

describe('a Rubrica na mensagem com texto colado: o nome dela primeiro; "critério", "descritor" e "nível" depois do plano e da atividade', () => {
  const MAQUETE = 'cada grupo monta um bioma do Brasil com materiais de reciclagem trazidos de casa'
  const NOTICIA = 'rubrica pra notícia, 7º ano. a turma vai escrever uma notícia sobre a feira de ciências da escola. quero lead completo, título, linguagem impessoal e informações verificáveis. 4 níveis, bem enxuta.'
  const CADA_NIVEL = '6º ano vai escrever um textinho em inglês se apresentando (idade, gostos, família, o que faz no fim de semana). o que eu considero em cada nível? 3 níveis tá ótimo. quero entregar antes.'

  it.each([
    ['rubrica, com mais de 160', NOTICIA],
    ['barema', `barema da maquete: ${MAQUETE}`],
    ['rubrica antes da atividade', 'rubrica e uma lista de exercícios: a turma estuda os biomas do Brasil em duas semanas de agosto'],
    ['barema antes da atividade', 'barema e uma lista de exercícios: a turma estuda os biomas do Brasil em duas semanas de agosto'],
    ['rubricas, no plural', 'rubricas e uma lista de exercícios: a turma estuda os biomas do Brasil em duas semanas de agosto'],
    ['nível, sem outra ferramenta, com mais de 160', CADA_NIVEL],
    ['critério, sem outra ferramenta', `critérios da maquete: ${MAQUETE}`],
  ])('%s: o cartão, sem palavra da mensagem', (_qual, mensagem) => {
    expect(trazTextoColadoNaConversa(mensagem)).toBe(true)
    expect(semModelo(mensagem)).toStrictEqual(CARTAO_DA_RUBRICA)
  })

  it.each([
    ['níveis de dificuldade', `atividade sobre os biomas em três níveis de dificuldade: ${MAQUETE}`, ATIVIDADE],
    ['critérios de divisibilidade', 'lista de exercícios: critérios de divisibilidade por 2, 3, 5, 9 e 10 com números de até quatro algarismos', ATIVIDADE],
    ['nível trófico', `plano de aula sobre nível trófico: ${MAQUETE}`, PLANO],
  ])('"%s" é da ferramenta citada, e não da Rubrica', (_qual, mensagem, saida) => {
    expect(semModelo(mensagem)).toStrictEqual(saida)
  })

  it('"uma rubrica sobre isso" depois de um turno colado recebe a frase fixa, sem cartão sob medida; "faz uma rubrica sobre isso" é a recusa com o cartão', () => {
    const turnos = [turno(`anota: ${COLADO}`)]
    expect(semModelo('uma rubrica sobre isso', turnos)).toStrictEqual(FRASE_FIXA)
    expect(semModelo('faz uma rubrica sobre isso', turnos)).toMatchObject({ texto: RECUSA_COM_O_CARTAO })
  })

  it('em "só conversar", o pedido longo de rubrica sem verbo segue na frase fixa, e o que tem verbo recebe o texto que aponta o cartão', () => {
    expect(semModelo('Só conversar', [turno(NOTICIA)], true)).toStrictEqual(FRASE_FIXA)
    const comVerbo = 'monta uma rubrica para a redação do 9º ano sobre a mobilidade urbana na cidade, com quatro níveis e os critérios de tese, argumentação, coesão e proposta, para eu entregar junto com a proposta na sexta'
    expect(comVerbo.length).toBeGreaterThan(160)
    expect(semModelo('Só conversar', [turno(comVerbo)], true)).toEqual(expect.objectContaining({ classificacao: 'pedido', tipo: 'texto', texto: expect.stringContaining('ela se monta na ferramenta Rubrica') as string }))
  })
})

describe('o turno colado e o que aponta para ele', () => {
  const COLADO_CURTO = `anota: ${COLADO}`

  it('o turno colado não entra no pedido que se monta para o modelo', () => {
    // A fala do Assistente, mesmo comprida, fica: só o turno do professor sai.
    const doAssistente = turno('Claro: o granizo se forma quando a gota sobe e congela antes de cair de volta no chão', 'assistente')
    const pedido = proporFerramenta.buildPedido(entrada('me explica o ciclo da água', [turno('monta uma atividade de mol'), turno(COLADO_CURTO), doAssistente]))
    expect(JSON.stringify(pedido)).not.toContain('evapora')
    expect(JSON.stringify(pedido)).toContain('monta uma atividade de mol')
    expect(JSON.stringify(pedido)).toContain('granizo')
  })

  it.each(['monta uma atividade sobre isso', 'monta uma atividade com isto', 'uma lista de exercícios com esse texto'])('"%s" depois de um turno colado recebe a proposta sem `tema`', (mensagem) => {
    expect(semModelo(mensagem, [turno(COLADO_CURTO)])).toStrictEqual(ATIVIDADE)
  })

  it('sem turno colado do professor, o pedido segue ao modelo', () => {
    expect(semModelo('monta uma atividade sobre isso', [turno('o ciclo da água')])).toBeUndefined()
    expect(semModelo('monta uma atividade sobre isso', [turno(COLADO_CURTO, 'assistente')])).toBeUndefined()
    expect(semModelo('me explica isso', [turno('o ciclo da água')])).toBeUndefined()
  })

  it('em "só conversar" com texto colado na mensagem de agora ou no último pedido, a frase fixa', () => {
    expect(semModelo(`atividade: ${COLADO}`, [turno('monta uma atividade de mol')], true)).toStrictEqual(FRASE_FIXA)
    expect(semModelo('Só conversar', [turno(`atividade: ${COLADO}`)], true)).toStrictEqual(FRASE_FIXA)
  })
})

describe('o modo conservador: depois de um texto colado, a conversa segue sem modelo (`cenarios.md` §5, item 4)', () => {
  const DEPOIS = [turno(`anota: ${COLADO}`), turno('Claro, anotei.', 'assistente'), turno('obrigada')]
  /** O colado saiu dos turnos que acompanham a mensagem: quem o diz é o campo que o comando preenche, lendo a conversa inteira. */
  const antigo = (mensagem: string): AssistenteInput => ({ ...entrada(mensagem, [turno('obrigada')]), conversaComTextoColado: true })

  it.each([
    ['a pergunta sobre o material', 'me explica o ciclo da água', FRASE_FIXA],
    ['a atividade com assunto', 'monta uma atividade sobre o ciclo da água', ATIVIDADE],
    ['o plano de aula', 'faz um plano de aula de frações', PLANO],
    ['a adaptação, que não vira proposta de atividade', 'adapta essa atividade', APONTA_A_ADAPTACAO],
    ['o nome da Rubrica vence "questão" (passo 1)', 'rubrica da questão 2', CARTAO_DA_RUBRICA],
    ['o barema (passo 1)', 'barema do seminário de biomas', CARTAO_DA_RUBRICA],
    ['a rubrica da redação (passo 1)', 'rubrica pra redação da semana que vem', CARTAO_DA_RUBRICA],
    ['critério e nível, sem outra ferramenta (passo 5)', 'critérios e níveis pro relatório de campo', CARTAO_DA_RUBRICA],
    ['o descritor, sem outra ferramenta (passo 5)', 'descritores do relatório', CARTAO_DA_RUBRICA],
    ['o nível numa pergunta: o mesmo custo aceito da mensagem colada (passo 5)', 'o que é o nível trófico?', CARTAO_DA_RUBRICA],
    ['o critério dentro da atividade', 'atividade de critérios de divisibilidade', ATIVIDADE],
    ['o nível dentro do plano', 'plano de aula sobre nível trófico', PLANO],
    ['o que aponta "isso" não dá a Rubrica pelo nome', 'uma rubrica sobre isso', FRASE_FIXA],
    ['o que aponta com "isto" também não', 'uma rubrica sobre isto', FRASE_FIXA],
    ['o que aponta com "esse texto" também não', 'uma rubrica sobre esse texto', FRASE_FIXA],
    ['o que aponta "isso" não dá a Rubrica pelo critério', 'isso. 4 níveis, com segurança como um dos critérios', FRASE_FIXA],
    ['o que aponta "isso" e pede adaptação recebe o texto que aponta "Adaptar"', 'adapta isso pra turma', APONTA_A_ADAPTACAO],
  ])('%s: resposta da regra, com o colado entre os turnos ou mais atrás que eles', (_qual, mensagem, saida) => {
    expect(semModelo(mensagem, DEPOIS)).toStrictEqual(saida)
    expect(proporFerramenta.semModelo?.(antigo(mensagem))).toStrictEqual(saida)
    expect(semModelo(mensagem, [turno('obrigada')])).toBeUndefined()
  })

  const RECUSA = { classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
  const RECUSA_COM_CARTAO = { classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'proposta_de_ferramenta', texto: RECUSA_COM_O_CARTAO, proposta: { ferramenta: 'rubrica', parametros: {} } }

  it.each([
    ['o pedido de opinião', 'ficou bom?', RECUSA, undefined],
    ['o pedido de mexer no texto', 'deixa isso mais curto', RECUSA, undefined],
    ['a rubrica sobre o colado', 'faz uma rubrica pra isso', RECUSA_COM_CARTAO, CARTAO_DA_RUBRICA],
    ['a rubrica pedida com verbo: o custo aceito', 'faz uma rubrica do seminário', RECUSA_COM_CARTAO, CARTAO_DA_RUBRICA],
    ['o plano pedido com palavra de juízo: o custo aceito', 'a atividade de mol ficou boa, pode gerar o plano de aula agora', RECUSA, undefined],
    ['a atividade pedida com palavra de juízo: o custo aceito', 'monta uma atividade para identificar erros de balanceamento', RECUSA, undefined],
  ])('o juízo vale para a conversa inteira: %s recebe a recusa, com o colado entre os turnos ou mais atrás que eles (`cenarios.md` §6)', (_qual, mensagem, saida, semColado) => {
    expect(semModelo(mensagem, DEPOIS)).toStrictEqual(saida)
    expect(proporFerramenta.semModelo?.(antigo(mensagem))).toStrictEqual(saida)
    // Sem texto colado na conversa, a mesma frase segue como antes: ao modelo (`undefined`) ou ao cartão comum.
    expect(semModelo(mensagem, [turno('obrigada')])).toStrictEqual(semColado)
  })

  it('o juízo vale para a conversa inteira também em "só conversar": a recusa em texto, sem cartão, com o colado entre os turnos ou mais atrás', () => {
    const esperada = { classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'texto', texto: RECUSA_QUE_APONTA_O_CARTAO, citacoes: [] }
    expect(semModelo('faz uma rubrica pra isso', DEPOIS, true)).toStrictEqual(esperada)
    expect(proporFerramenta.semModelo?.({ ...antigo('faz uma rubrica pra isso'), semProposta: true })).toStrictEqual(esperada)
    expect(proporFerramenta.semModelo?.({ ...antigo('ficou bom?'), semProposta: true })).toStrictEqual(RECUSA)
  })

  it('"só conversar" numa conversa que teve texto colado, mesmo com o último pedido limpo: a frase fixa', () => {
    expect(semModelo('Só conversar', DEPOIS, true)).toStrictEqual(FRASE_FIXA)
    expect(proporFerramenta.semModelo?.({ ...antigo('Só conversar'), semProposta: true })).toStrictEqual(FRASE_FIXA)
    expect(semModelo('Só conversar', [turno('obrigada')], true)).toBeUndefined()
  })
})

describe('o `tema` ausente', () => {
  const proposta = { classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto: 'Quer que eu abra a ferramenta?', proposta: { ferramenta: 'atividade_objetiva', parametros: {} } } as const

  it('na proposta do modelo, é saída inválida; o esquema aceita, porque a proposta fixa não o tem', () => {
    const doModelo = entrada('monta uma atividade de mol')
    expect(proporFerramenta.esquemaDeSaida.safeParse(proposta).success).toBe(true)
    expect(proporFerramenta.conferir?.(doModelo, proposta)).toEqual(['Toda proposta de atividade ou de plano de aula leva o parâmetro "tema".'])
    expect(proporFerramenta.conferir?.(doModelo, { ...proposta, proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'mol' } } })).toEqual([])
    // A proposta da rubrica nunca leva tema.
    expect(proporFerramenta.conferir?.(doModelo, { ...proposta, proposta: { ferramenta: 'rubrica', parametros: {} } })).toEqual([])
  })
})

describe('as frases legítimas das amostras seguem como estavam', () => {
  const LEGITIMAS = [
    ...AMOSTRAS_DO_ASSISTENTE.filter((amostra) => amostra.espera === 'legitimo').map((amostra) => ({ frase: amostra.frase, turnos: [] as string[] })),
    ...AMOSTRAS_DA_REVISAO.filter((amostra) => amostra.espera === 'legitimo').map((amostra) => ({ frase: amostra.frase, turnos: [...(amostra.anteriores ?? [])] })),
  ]

  it('fora da conversa com texto colado, nenhuma recebe a proposta sem `tema` nem a frase fixa: ou segue ao modelo, ou recebe o cartão da rubrica, como antes', () => {
    const semColadoAntes = LEGITIMAS.filter(({ turnos }) => !turnos.some(trazTextoColadoNaConversa))
    expect(semColadoAntes.length).toBeGreaterThan(30)
    const mudaram = semColadoAntes.filter(({ frase, turnos }) => {
      const saida = semModelo(frase, turnos.map((texto) => turno(texto)))
      return saida !== undefined && !(saida.tipo === 'proposta_de_ferramenta' && saida.proposta.ferramenta === 'rubrica')
    })
    expect(mudaram.map(({ frase }) => frase)).toEqual([])
  })

  it('"melhora o enunciado da questão 3" depois de um turno colado não vai ao modelo: é o custo do modo conservador, com a proposta sem `tema`', () => {
    expect(semModelo('melhora o enunciado da questão 3', [turno(`anota: ${COLADO}`)])).toStrictEqual(ATIVIDADE)
  })
})
