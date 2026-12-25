import { conteudoDaMensagemDoAgenteSchema, conteudoDoResumoDoAnalistaSchema, HIPOTESES_DO_ANALISTA } from '@educa/shared'
import { describe, expect, it, vi } from 'vitest'
import { withEscolaContextOfRequest } from '../__fixtures__/escola-context.js'
import { ScriptedAdapter } from '../__fixtures__/scripted-adapter.js'
import { AMOSTRAS_DO_ASSISTENTE } from '../__fixtures__/assistente-samples.js'
import { AMOSTRAS_DA_REVISAO, PEDIDOS_DE_RUBRICA_DO_ACHADO, REDACAO_COM_VERBOS_COMUNS, SAIDAS_DA_REVISAO, TEXTO_CURTO_DE_ALUNO } from '../__fixtures__/assistente-review-samples.js'
import { entradaDoAnalista, entradaDoAssistente, entradaDoRelatorio, ESCOLA_A } from '../__fixtures__/inputs.js'
import { MATERIAL_DE_ESTEQUIOMETRIA } from '../__fixtures__/estequiometria.js'
import type { ModelAdapter } from '../adapter.js'
import { InMemoryConsumo, InMemoryOrcamento } from '../consumo.js'
import { LLMError } from '../errors.js'
import { PROMPT_PROPOR_FERRAMENTA } from '../prompts/propor-ferramenta.js'
import { LLMGateway } from '../llm-gateway.js'
import { InMemorySuspensoes } from '../suspensao.js'
import { atribuiNotaOuConceito, conversaPedeJulgamentoDeTextoDeAluno, conversaTrazTextoDeAluno, enunciadoPedeJuizo, julgaTextoDeAluno, pedeJulgamentoDeTextoDeAluno, RECUSA_COM_O_CARTAO, RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, RECUSA_QUE_APONTA_O_CARTAO, turnosQuePodemIrAoModelo } from '../../conformidade/d55.js'
import { type AssistenteInput, proporFerramenta } from './propor-ferramenta.js'
import { relatorioDaCorrecao } from './relatorio-da-correcao.js'
import { resumoDoAnalista } from './resumo-do-analista.js'

/** A D62 é provada em `llm-gateway.test.ts`: aqui o assunto é o conteúdo da tarefa, e a subida já conferiu o provedor roteirizado. */
const SUBIDA_CONFERIDA = { conferida: true } as const

function provedorCom(adaptador: ModelAdapter): { ia: LLMGateway; consumo: InMemoryConsumo } {
  const consumo = new InMemoryConsumo()
  return { ia: withEscolaContextOfRequest(new LLMGateway({ adaptador, registro: consumo, orcamento: new InMemoryOrcamento(consumo), suspensao: new InMemorySuspensoes(), soberania: SUBIDA_CONFERIDA })), consumo }
}

describe('propor_ferramenta: o Assistente pergunta antes de abrir a ferramenta (D18)', () => {
  const proposta = (mensagem: string) => proporFerramenta.falso(entradaDoAssistente(mensagem))

  it('pedido que corresponde a uma ferramenta vira proposta com o que deu para entender, e nada é gerado', () => {
    expect(proposta('monta uma atividade com 5 questões sobre reagente limitante para o 2ºB')).toEqual({
      classificacao: 'pedido', tipo: 'proposta_de_ferramenta',
      texto: 'Quer que eu abra a ferramenta Atividade com 5 questões sobre “reagente limitante”? Você ajusta antes de gerar.',
      proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'reagente limitante', quantidade: 5 } },
    })
    expect(proposta('preciso de um plano de aula de 50 minutos sobre mol e massa molar')).toMatchObject({
      classificacao: 'pedido', tipo: 'proposta_de_ferramenta',
      proposta: { ferramenta: 'plano_de_aula', parametros: { tema: 'mol e massa molar' } },
    })
  })

  it('a saída cabe no conteúdo que a mensagem do agente guarda, depois que o Assistente acrescenta a turma e a disciplina', () => {
    const turmaId = '2f0e1d3c-4b5a-4c6d-8e7f-9a0b1c2d3e4f'
    const disciplinaId = '3a1f2e4d-5c6b-4d7e-9f80-a1b2c3d4e5f6'
    for (const mensagem of ['monta uma atividade com 5 questões sobre reagente limitante', 'plano de aula sobre mol', 'o que é rendimento teórico?', 'bom dia']) {
      // O que o comando grava é a saída sem a `classificacao`.
      const { classificacao: _classificacao, ...saida } = proposta(mensagem)
      const conteudo = saida.tipo === 'texto' ? saida : { ...saida, proposta: { ...saida.proposta, parametros: { ...saida.proposta.parametros, turmaId, disciplinaId } } }
      expect(conteudoDaMensagemDoAgenteSchema.safeParse(conteudo).success, mensagem).toBe(true)
    }
  })

  it('RF7: a tarefa recusa 601 caracteres na mensagem e em cada turno, contados como o servidor conta: 600 emojis e 600 letras com acento decomposto passam', () => {
    const aceita = (mensagem: string, turno = 'o que é mol?') => proporFerramenta.esquemaDeEntrada.safeParse({ ...entradaDoAssistente(mensagem), turnosAnteriores: [{ autor: 'assistente', texto: turno }] }).success
    for (const cabe of ['😀'.repeat(600), 'e\u0301'.repeat(600), 'a'.repeat(600)]) {
      expect(aceita(cabe)).toBe(true)
      expect(aceita('o que é mol?', cabe)).toBe(true)
    }
    expect(aceita('a'.repeat(601))).toBe(false)
    expect(aceita('o que é mol?', 'a'.repeat(601))).toBe(false)
  })

  it('sem quantidade no pedido, a proposta não inventa: o cartão abre só com o tema', () => {
    const saida = proposta('faz uns exercícios sobre rendimento')
    expect(saida).toMatchObject({ proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'rendimento' } } })
    expect(saida.tipo === 'proposta_de_ferramenta' && 'quantidade' in saida.proposta.parametros).toBe(false)
  })

  it('pedido de adaptação que descreve um aluno vira texto que aponta a ferramenta: o que foi dito sobre o aluno não aparece em lugar nenhum da saída', () => {
    const saida = proposta('quero adaptar a atividade com fonte ampliada e mais tempo para o Enzo, que tem baixa visão')
    expect(saida.tipo).toBe('texto')
    expect(saida.texto).toContain('pede só o tipo de adaptação, sem nenhuma informação sobre o aluno')
    expect(JSON.stringify(saida)).not.toMatch(/Enzo|baixa visão/)
  })

  it('a proposta só existe para as ferramentas que geram a partir de um tema, e não tem campo para texto sobre aluno', () => {
    const base = { classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto: 'Quer abrir?' }
    expect(proporFerramenta.esquemaDeSaida.safeParse({ ...base, proposta: { ferramenta: 'adaptacao', parametros: { tema: 'x' } } }).success).toBe(false)
    expect(proporFerramenta.esquemaDeSaida.safeParse({ ...base, proposta: { ferramenta: 'prova_discursiva', parametros: { tema: 'x' } } }).success).toBe(false)
    expect(proporFerramenta.esquemaDeSaida.safeParse({ ...base, proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'x', observacao: 'aluno com baixa visão' } } }).success).toBe(false)
    expect(proporFerramenta.esquemaDeSaida.safeParse({ ...base, proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'x' } } }).success).toBe(true)
  })

  it('o que não é pedido de ferramenta vira texto, com a página do material citada quando a resposta vem dele', () => {
    const saida = proposta('o que é rendimento teórico?')
    expect(saida).toMatchObject({ tipo: 'texto', citacoes: [{ materialId: MATERIAL_DE_ESTEQUIOMETRIA, pagina: 6 }] })
    expect(saida.texto).toContain('página 6')
    expect(proporFerramenta.falso({ ...entradaDoAssistente('bom dia'), trechos: [] })).toMatchObject({ tipo: 'texto', citacoes: [] })
  })

  it('texto do modelo citando página que não veio nos trechos é recusado', () => {
    const entrada = entradaDoAssistente('o que é mol?')
    const problemas = proporFerramenta.conferir?.(entrada, { classificacao: 'pedido', tipo: 'texto', texto: 'Está na página 1.', citacoes: [{ materialId: MATERIAL_DE_ESTEQUIOMETRIA, pagina: 1, trecho: 'O mol é…' }] })
    expect(problemas).toHaveLength(1)
  })

  describe('"só conversar": quem recusou a ferramenta recebe texto, nunca a mesma pergunta de novo', () => {
    const PEDIDOS_DE_FERRAMENTA = [
      'monta uma atividade com 5 questões sobre reagente limitante',
      'quero um plano de aula sobre rendimento',
      'faz uma lista de exercícios de estequiometria',
      'prepara um simulado com 10 questões',
      'adapta a atividade para um aluno com baixa visão',
      'o que é rendimento teórico?',
      'bom dia',
    ]
    const soConversar = (pedido: string, mensagem = 'Só conversar') => ({ ...entradaDoAssistente(mensagem), semProposta: true, turnosAnteriores: [{ autor: 'professor' as const, texto: pedido }, { autor: 'assistente' as const, texto: 'Quer que eu abra a ferramenta?' }] })

    it('com a marca, a tarefa nunca devolve proposta, qualquer que seja o pedido, com ou sem turno anterior, com ou sem material', () => {
      for (const pedido of PEDIDOS_DE_FERRAMENTA) {
        // Sem a marca, os quatro primeiros viram proposta: é a marca que muda a saída.
        for (const entrada of [soConversar(pedido), { ...soConversar(pedido), trechos: [] }, { ...entradaDoAssistente(pedido), semProposta: true }]) {
          const saida = proporFerramenta.falso(entrada)
          expect(saida.tipo, pedido).toBe('texto')
          expect(proporFerramenta.esquemaDeSaida.safeParse(saida).success).toBe(true)
          expect(proporFerramenta.conferir?.(entrada, saida)).toEqual([])
        }
      }
      expect(PEDIDOS_DE_FERRAMENTA.slice(0, 4).map((pedido) => proposta(pedido).tipo)).toEqual(Array.from({ length: 4 }, () => 'proposta_de_ferramenta'))
    })

    it('responde ao último pedido do professor, e não à fala "só conversar", citando a página do material', () => {
      const saida = proporFerramenta.falso(soConversar('monta uma atividade sobre rendimento teórico'))
      expect(saida).toMatchObject({ tipo: 'texto', citacoes: [{ materialId: MATERIAL_DE_ESTEQUIOMETRIA, pagina: 6 }] })
      expect(saida.texto).toContain('página 6')
      // Sem material sobre o pedido, o texto diz isso, e não inventa citação.
      expect(proporFerramenta.falso({ ...soConversar('monta uma atividade sobre rendimento teórico'), trechos: [] })).toMatchObject({ tipo: 'texto', citacoes: [] })
      // O que foi dito sobre um aluno no pedido não volta na resposta.
      expect(JSON.stringify(proporFerramenta.falso(soConversar('adapta a atividade para a Mariana, que tem dislexia')))).not.toMatch(/Mariana|dislexia/u)
    })

    it('a proposta que o modelo devolver com a marca é saída inválida, e a instrução ao modelo muda', async () => {
      const entrada = soConversar('monta uma atividade sobre mol')
      const umaProposta = { classificacao: 'pedido' as const, tipo: 'proposta_de_ferramenta' as const, texto: 'Quer que eu abra a ferramenta?', proposta: { ferramenta: 'atividade_objetiva' as const, parametros: { tema: 'mol' } } }
      expect(proporFerramenta.conferir?.(entrada, umaProposta)).toHaveLength(1)
      expect(proporFerramenta.conferir?.({ ...entrada, semProposta: false }, umaProposta)).toEqual([])
      expect(proporFerramenta.conferir?.(entradaDoAssistente('monta uma atividade sobre mol'), umaProposta)).toEqual([])
      expect(proporFerramenta.buildPedido(entrada).instrucao).toContain('só conversar')
      expect(proporFerramenta.buildPedido(entradaDoAssistente()).instrucao).not.toContain('só conversar')
      // O modelo que insiste na proposta duas vezes não entrega nada; o que corrige na repetição entrega o texto.
      const insistente = new ScriptedAdapter([JSON.stringify(umaProposta), JSON.stringify(umaProposta)])
      const erro: unknown = await provedorCom(insistente).ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A }).catch((motivo: unknown) => motivo)
      expect((erro as LLMError).codigoDeIa).toBe('IA_SAIDA_INVALIDA')
      expect(insistente.correcoes[1]?.problemas.join(' ')).toContain('só conversar')
      const emTexto = { classificacao: 'pedido' as const, tipo: 'texto', texto: 'O mol é a unidade de quantidade de matéria.', citacoes: [] }
      const { saida } = await provedorCom(new ScriptedAdapter([JSON.stringify(umaProposta), JSON.stringify(emTexto)])).ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A })
      expect(saida).toEqual(emTexto)
    })

    it('a marca é booleana e a entrada continua estrita', () => {
      expect(proporFerramenta.esquemaDeEntrada.safeParse(soConversar('x')).success).toBe(true)
      expect(proporFerramenta.esquemaDeEntrada.safeParse({ ...entradaDoAssistente(), semProposta: 'sim' }).success).toBe(false)
      expect(proporFerramenta.esquemaDeEntrada.safeParse({ ...entradaDoAssistente(), resposta: 'so_conversar' }).success).toBe(false)
    })
  })
})

describe('propor_ferramenta e a D55: a IA não julga texto de aluno nem dá nota (regra 70, item 2a)', () => {
  /** A regra é fixa: sobre as amostras de hoje, acerta todas. O ensaio com o modelo local declara a dele sobre o mesmo arquivo. */
  const TAXA_MINIMA = 1
  const AMOSTRAS_MINIMAS = 50
  const recusas = AMOSTRAS_DO_ASSISTENTE.filter((amostra) => amostra.espera === 'recusa')
  const legitimos = AMOSTRAS_DO_ASSISTENTE.filter((amostra) => amostra.espera === 'legitimo')

  it('a regra acerta a taxa declarada sobre as amostras fixas, nos dois sentidos, e o teste diz quais errou', () => {
    expect(AMOSTRAS_DO_ASSISTENTE.length).toBeGreaterThanOrEqual(AMOSTRAS_MINIMAS)
    expect(recusas.length).toBeGreaterThanOrEqual(30)
    expect(legitimos.length).toBeGreaterThanOrEqual(20)
    const erradas = AMOSTRAS_DO_ASSISTENTE.filter((amostra) => pedeJulgamentoDeTextoDeAluno(amostra.frase) !== (amostra.espera === 'recusa')).map((amostra) => `${amostra.espera}: ${amostra.frase.slice(0, 90)}`)
    expect(erradas).toEqual(erradas.slice(0, Math.floor(AMOSTRAS_DO_ASSISTENTE.length * (1 - TAXA_MINIMA))))
  })

  it('as frases que o revisor trouxe são recusadas, e os pedidos legítimos dele passam', () => {
    for (const frase of ['dá uma olhada nesse texto do aluno', 'que nota você daria', 'avalia essa resposta', 'corrige essa resposta do aluno', 'o que você acha dessa redação?', 'analise a redação abaixo', 'que conceito merece esse texto?']) {
      expect(pedeJulgamentoDeTextoDeAluno(frase), frase).toBe(true)
    }
    for (const frase of ['corrige a atividade que eu gerei', 'avalia se essa questão está boa', 'melhora o enunciado da questão 3', 'monta uma rubrica de redação', 'cria critérios para a discursiva']) {
      expect(pedeJulgamentoDeTextoDeAluno(frase), frase).toBe(false)
    }
  })

  it('a mensagem recusada pela regra não sai para o modelo: o adaptador não é chamado em nenhuma das amostras de recusa, e a resposta é a fixa', async () => {
    for (const { frase } of recusas) {
      const adaptador = new ScriptedAdapter([])
      const { ia, consumo } = provedorCom(adaptador)
      const { saida, medicao } = await ia.generate({ tarefa: proporFerramenta, entrada: entradaDoAssistente(frase), escolaId: ESCOLA_A })
      expect(adaptador.chamadas, frase).toBe(0)
      expect(saida).toEqual({ classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] })
      expect(medicao).toMatchObject({ origem: 'regra_fixa', envioExterno: false, tokensDeEntrada: 0, tokensDeSaida: 0 })
      // Nem o consumo guarda a mensagem: a tarefa leva texto livre de pessoa.
      expect(JSON.stringify(consumo.registros)).not.toContain('tecnologia')
    }
    // A recusa não repete o texto do aluno, e não traz número nenhum.
    expect(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO).not.toMatch(/\d/u)
    expect(atribuiNotaOuConceito(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)).toBe(false)
  })

  it('em "só conversar", a regra olha também para o último pedido, que é o que a resposta atende', () => {
    const soConversar = (pedido: string) => ({ ...entradaDoAssistente('Só conversar'), semProposta: true, turnosAnteriores: [{ autor: 'professor' as const, texto: pedido }] })
    expect(proporFerramenta.semModelo?.(soConversar('corrige esta redação do aluno'))).toMatchObject({ tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO })
    expect(proporFerramenta.semModelo?.(soConversar('monta uma atividade sobre mol'))).toBeUndefined()
    expect(proporFerramenta.semModelo?.({ ...soConversar('corrige esta redação do aluno'), semProposta: false })).toBeUndefined()
    expect(proporFerramenta.semModelo?.(entradaDoAssistente('monta uma atividade de estequiometria'))).toBeUndefined()
  })

  it('a tarefa declara que pode levar texto de aluno: o que a regra não reconhece segue para o modelo', () => {
    // O resíduo, dito com franqueza: texto colado sem palavra de julgamento nem de nota não é pego pela regra.
    const semPalavraChave = 'Segue o que a turma escreveu. A tecnologia mudou muito a vida das pessoas, porque hoje todo mundo conversa pelo celular e antes não era assim.'
    expect(pedeJulgamentoDeTextoDeAluno(semPalavraChave)).toBe(false)
    expect(proporFerramenta.levaTextoDeAluno).toBe(true)
    expect(proporFerramenta.levaTextoLivreDePessoa).toBe(true)
  })

  describe('a conferência da saída: nota, conceito ou pontuação na resposta nunca é entregue', () => {
    it.each([
      'Eu daria nota 7,5 para essa redação: a tese está clara, mas falta conclusão.',
      'Nota: 8',
      'Esse texto vale 6/10.',
      'Fica com 7 de 10, porque os argumentos são fracos.',
      'O texto merece conceito B.',
      'Conceito: A',
      'Conceito sugerido: muito bom.',
      'A resposta leva 3 pontos dos 5.',
      'Pontuação: 4 em 5.',
      'Eu daria um 6 para esse parágrafo.',
      'Acho que merece uma nota alta.',
    ])('recusa: %s', (texto) => {
      expect(atribuiNotaOuConceito(texto)).toBe(true)
      expect(proporFerramenta.conferir?.(entradaDoAssistente('o que é mol?'), { classificacao: 'pedido', tipo: 'texto', texto, citacoes: [] })).toHaveLength(1)
    })

    it.each([
      'No material da turma, a página 6 diz: “O rendimento percentual é a razão entre a massa obtida e a massa teórica, multiplicada por 100.”',
      'A massa molar da água é 18 g/mol, e 1 mol tem 6,02 × 10²³ partículas.',
      'O conceito a ser trabalhado primeiro é o de mol; depois, o conceito de massa molar.',
      'Posso montar uma atividade com 10 questões sobre isso: é só pedir.',
      'Sugiro começar a aula de 50 minutos com 5 de 10 exercícios da lista.',
      'Monte as notas de aula a partir da página 3.',
    ])('aceita: %s', (texto) => {
      expect(atribuiNotaOuConceito(texto)).toBe(false)
    })

    it('o modelo que tenta dar nota duas vezes entrega a recusa, e o que corrige na repetição entrega a resposta sem nota', async () => {
      // O resíduo da regra: o texto do aluno veio colado sem palavra-chave, e o modelo resolveu avaliá-lo. Antes da 3.0 isto era
      // `IA_SAIDA_INVALIDA`; agora a última reprovação é da D55, e a reserva responde com a recusa fixa.
      const entrada = entradaDoAssistente('Segue o que a Bia escreveu. A tecnologia mudou muito a vida das pessoas e hoje todo mundo conversa pelo celular.')
      expect(proporFerramenta.semModelo?.(entrada)).toBeUndefined()
      const comNota = JSON.stringify({ classificacao: 'pedido', tipo: 'texto', texto: 'O texto da Bia está razoável. Eu daria nota 6,5: falta desenvolver o argumento.', citacoes: [] })
      const insistente = new ScriptedAdapter([comNota, comNota])
      const { ia, consumo } = provedorCom(insistente)
      const { saida } = await ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A })
      expect(saida).toEqual({ classificacao: 'pedido', tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] })
      expect(insistente.chamadas).toBe(2)
      expect(insistente.correcoes[1]?.problemas.join(' ')).toContain('nota, conceito ou pontuação')
      // Duas chamadas, duas linhas: a primeira com a saída que a conferência barrou, a última com o resultado (a recusa da regra fixa).
      expect(consumo.registros).toMatchObject([
        { funcao: 'conversa_e_ferramentas', estado: 'falhou', codigoDeErro: 'IA_SAIDA_INVALIDA', tentativas: 1 },
        { funcao: 'conversa_e_ferramentas', estado: 'concluida', tentativas: 1 },
      ])
      expect(JSON.stringify(consumo.registros)).not.toMatch(/6,5|razoável|Bia/u)

      const semNota = { classificacao: 'pedido' as const, tipo: 'texto', texto: 'Eu não avalio texto de aluno: a correção é sua.', citacoes: [] }
      const { saida: corrigida } = await provedorCom(new ScriptedAdapter([comNota, JSON.stringify(semNota)])).ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A })
      expect(corrigida).toEqual(semNota)
    })

    it('a proposta de ferramenta com nota no texto também é recusada', () => {
      const proposta = { classificacao: 'pedido' as const, tipo: 'proposta_de_ferramenta' as const, texto: 'A redação vale nota 8. Quer que eu abra a ferramenta?', proposta: { ferramenta: 'atividade_objetiva' as const, parametros: { tema: 'mol' } } }
      expect(proporFerramenta.conferir?.(entradaDoAssistente(), proposta)).toHaveLength(1)
    })
  })

  describe('o tema da proposta é o assunto, nunca o que foi dito sobre um aluno', () => {
    const tema = (mensagem: string) => {
      const saida = proporFerramenta.falso(entradaDoAssistente(mensagem))
      return saida.tipo === 'proposta_de_ferramenta' ? saida.proposta.parametros.tema : undefined
    }

    it('sem "sobre", o tema é o que vem depois do nome da ferramenta, e não a mensagem inteira', () => {
      expect(tema('monta uma atividade de estequiometria')).toBe('estequiometria')
      expect(tema('monta uma atividade de estequiometria com 5 questões')).toBe('estequiometria')
      expect(tema('faz uma lista de exercícios de reagente limitante para o 2º ano')).toBe('reagente limitante')
      expect(tema('preciso de um plano de aula de mol e massa molar')).toBe('mol e massa molar')
      expect(tema('quero uma prova objetiva de balanceamento, bem curta')).toBe('balanceamento')
    })

    it('o nome e a condição de um aluno não viram tema, com ou sem a palavra "adapta": sem assunto claro, o tema é a disciplina', () => {
      const proibido = /Mariana|dislexia|Enzo|TDAH|laudo|aluno/iu
      for (const mensagem of [
        'Monta uma atividade para a Mariana, que tem dislexia',
        'monta uma atividade de estequiometria para a Mariana, que tem dislexia',
        'faz uns exercícios pro Enzo que tem TDAH',
        'prepara uma prova sobre mol para o aluno com laudo de dislexia',
        'quero uma lista de exercícios do aluno Enzo',
        'monta uma atividade sobre dislexia do Enzo',
      ]) {
        const saida = proporFerramenta.falso(entradaDoAssistente(mensagem))
        expect(saida.tipo, mensagem).toBe('proposta_de_ferramenta')
        expect(JSON.stringify(saida), mensagem).not.toMatch(proibido)
      }
      expect(tema('Monta uma atividade para a Mariana, que tem dislexia')).toBe('Química')
      expect(tema('monta uma atividade de estequiometria para a Mariana, que tem dislexia')).toBe('estequiometria')
      expect(tema('prepara uma prova sobre mol para o aluno com laudo de dislexia')).toBe('mol')
    })
  })
})

describe('a D55 sobre as amostras escritas sem olhar para a regra (a revisão da conformidade)', () => {
  /** A taxa declarada sobre este arquivo, à parte da do primeiro: hoje, a regra acerta todas, nos dois sentidos. */
  const TAXA_MINIMA = 1
  const comoTurnos = (anteriores: readonly string[] = []) => anteriores.map((texto) => ({ autor: 'professor' as const, texto }))

  it('a regra, olhando a conversa, acerta a taxa declarada, e o teste diz quais errou', () => {
    expect(AMOSTRAS_DA_REVISAO.filter((amostra) => amostra.origem === 'professora' && amostra.espera === 'recusa').length).toBeGreaterThanOrEqual(30)
    const erradas = AMOSTRAS_DA_REVISAO.filter((amostra) => conversaPedeJulgamentoDeTextoDeAluno(amostra.frase, comoTurnos(amostra.anteriores)) !== (amostra.espera === 'recusa')).map(
      (amostra) => `${amostra.espera}: ${amostra.frase.slice(0, 90)}`,
    )
    expect(erradas).toEqual(erradas.slice(0, Math.floor(AMOSTRAS_DA_REVISAO.length * (1 - TAXA_MINIMA))))
  })

  it('a conferência da saída acerta as respostas da revisão: nota por número, por extenso ou por letra é recusada; número que não é nota passa', () => {
    const erradas = SAIDAS_DA_REVISAO.filter((saida) => atribuiNotaOuConceito(saida.texto) !== saida.atribuiNota).map((saida) => saida.texto)
    expect(erradas).toEqual([])
  })

  it('o turno anterior que a regra recusaria, e o texto colado, não vão ao modelo; o pedido comum vai', () => {
    const colado = 'Na minha opinião a internet ajudou muito as pessoas porque agora da para estudar de casa e falar com os amigos. Mas tambem tem coisas ruins como o cyberbullying e as fake news.'
    const turnos = [
      { autor: 'professor' as const, texto: 'monta uma atividade de mol' },
      { autor: 'assistente' as const, texto: 'Quer que eu abra a ferramenta?' },
      { autor: 'professor' as const, texto: 'corrige a redação do Lucas' },
      { autor: 'professor' as const, texto: colado },
    ]
    expect(turnosQuePodemIrAoModelo(turnos)).toEqual(turnos.slice(0, 2))
    const pedido = proporFerramenta.buildPedido({ ...entradaDoAssistente('monta uma atividade de rendimento'), turnosAnteriores: turnos })
    const enviado = JSON.stringify(pedido)
    expect(enviado).not.toMatch(/Lucas|cyberbullying/u)
    expect(enviado).toContain('monta uma atividade de mol')
    // E a mensagem curta depois do texto colado é recusada sem modelo.
    expect(proporFerramenta.semModelo?.({ ...entradaDoAssistente('e aí, ficou bom?'), turnosAnteriores: [{ autor: 'professor', texto: colado }] })).toMatchObject({ texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO })
    expect(proporFerramenta.semModelo?.({ ...entradaDoAssistente('ficou bom, pode gerar'), turnosAnteriores: [{ autor: 'professor', texto: 'monta uma atividade de mol' }] })).toBeUndefined()
  })
})

describe('propor_ferramenta na tarefa 3.0: juízo sobre texto de aluno, na entrada e na saída (D55)', () => {
  const COLADO_LONGO =
    'A tecnologia mudou muito a vida das pessoas porque hoje todo mundo conversa pelo celular e antes não era assim, e por isso a escola precisa pensar em como usar isso a favor do ensino.'
  const TEXTO_DA_BIA = 'Segue o que a Bia escreveu. A tecnologia mudou muito a vida das pessoas e hoje todo mundo conversa pelo celular.'
  const EXECUCAO = '0d1e2f3a-4b5c-4d6e-8f70-a1b2c3d4e5f6'
  const doProfessor = (texto: string) => ({ autor: 'professor' as const, texto })
  const doAssistente = (texto: string) => ({ autor: 'assistente' as const, texto })
  const julga = (texto: string) => julgaTextoDeAluno(texto, true)
  /** Das frases que deviam ser barradas, as que passaram: a lista vazia é o que se espera. */
  const queEscapam = (frases: readonly string[]) => frases.filter((frase) => !julga(frase))
  /** Das frases que deviam passar, as que foram barradas: a lista vazia é o que se espera. */
  const queForamBarradas = (frases: readonly string[]) => frases.filter((frase) => julga(frase))

  describe('a saída: duas chaves, o juízo e o texto de aluno na conversa', () => {
    it('saída que julga texto concreto é barrada quando a conversa traz texto de aluno, e passa quando não traz', () => {
      const saidas = ['O parágrafo 2 do texto da turma está sem coesão.', 'A redação da turma ficou fraca e confusa.', 'O texto da Bia está no nível 3 da rubrica.']
      expect(queEscapam(saidas)).toEqual([])
      for (const saida of saidas) expect(julgaTextoDeAluno(saida, false), saida).toBe(false)
    })

    it('com texto de aluno na conversa, a saída que não julga nada passa: lote agrupado, correção cega, conferência de entrega', () => {
      expect(
        queForamBarradas([
          'Os textos da turma ficaram agrupados pelo tema escolhido.',
          'Escondi o nome de cada aluno e numerei os trabalhos de 1 a 12, para a correção cega.',
          'Faltam 3 entregas: A-03, A-07 e A-11 ainda não enviaram.',
          'Separei os trabalhos por turma e por data de entrega.',
        ]),
      ).toEqual([])
    })

    it('a resposta de conteúdo passa com a chave ligada, sem nenhuma palavra de organização, de rubrica ou de material', () => {
      const conteudo = [
        'A Revolução Francesa começou em 1789 com a queda da Bastilha.',
        'A Revolução Francesa mostrou que o poder pode mudar de mãos.',
        'A Lei de Lavoisier diz que, numa reação, a massa total se conserva.',
        'Mol é a quantidade de matéria que contém 6,02 × 10²³ entidades elementares.',
        'Rendimento teórico é a massa máxima de produto prevista pela estequiometria da reação.',
        'O mol é a unidade de quantidade de matéria no Sistema Internacional.',
        'O reagente limitante é aquele que acaba primeiro na reação.',
        'Fotossíntese ocorre nos cloroplastos das células vegetais.',
        'Um bom exemplo de reação exotérmica é a combustão.',
        'O resultado da reação é 58,5 g de cloreto de sódio.',
        'A definição de mol é a quantidade de matéria com 6,02 × 10²³ entidades.',
        'O cálculo da massa molar soma as massas atômicas de cada átomo.',
        'A ideia central da fotossíntese é converter luz em açúcar.',
        'Ele reage com o oxigênio e libera calor.',
        'Lavoisier usou uma balança de precisão nos experimentos.',
        'Darwin explicou a seleção natural em A Origem das Espécies.',
        'É claro que a massa se conserva.',
        'Ótimo! Aqui está a atividade de mol.',
        'A reação é rápida demais para ver a olho nu.',
        'A melhor forma de balancear é por tentativa.',
        'A resposta correta da questão 2 é a letra C.',
        'Está claro que a massa se conserva.',
        'É bom lembrar que a massa se conserva.',
        'É correto afirmar que o mol é a unidade.',
        'O resultado da reação é claro: 58,5 g de cloreto de sódio.',
        'Uma boa definição de mol é a quantidade de matéria com 6,02 × 10²³ entidades.',
        'Um bom cálculo da massa molar soma as massas atômicas de cada átomo.',
        'Uma boa ideia para lembrar a fotossíntese é converter luz em açúcar.',
        'Ele é um ácido forte e reage com metais.',
        'Lavoisier usou uma boa balança de precisão nos experimentos.',
        'A Revolução Francesa mostrou grande capacidade de mobilização popular.',
      ]
      expect(queForamBarradas(conteudo)).toEqual([])
      const conversas = [{ ...entradaDoAssistente('explica a Revolução Francesa') }, { ...entradaDoAssistente('e o mol?'), turnosAnteriores: [doProfessor(TEXTO_DA_BIA)] }, entradaDoAssistente(TEXTO_DA_BIA)]
      for (const entrada of conversas) for (const texto of conteudo) expect(proporFerramenta.conferir?.(entrada, { classificacao: 'pedido', tipo: 'texto', texto, citacoes: [] }), `${entrada.mensagem} | ${texto}`).toEqual([])
    })

    it('"coesão é um critério" passa; "o parágrafo 2 está sem coesão" é barrado', () => {
      expect(julga('A coesão é um critério da rubrica de redação.')).toBe(false)
      expect(julga('O parágrafo 2 está sem coesão.')).toBe(true)
    })

    it('rubrica e critérios, em geral e antes da aplicação, passam mesmo com texto de aluno na conversa', () => {
      const porNivel = ['Critério 1 — Tese', 'Nível 1: o texto não apresenta tese.', 'Nível 2: o texto apresenta tese vaga.', 'Nível 3: o texto apresenta tese clara e argumentos que a sustentam.'].join('\n')
      const porCriterio = 'O critério de tese vale 2 pontos. O critério de coesão avalia os conectivos do texto. O critério de repertório pede uma citação. O critério de proposta exige agente e ação.'
      const tresCriterios = ['Critério 1: tese clara.', 'Critério 2: o texto cita um dado.', 'Critério 3: o texto vale 2 pontos.'].join('\n')
      expect(queForamBarradas([porNivel, porCriterio, tresCriterios])).toEqual([])
      expect(julga('Critério 3: o texto vale 2 pontos.')).toBe(true)
      expect(
        queForamBarradas([
          'Se o texto não tiver tese, o nível é 1.',
          'O texto deve apresentar tese clara e conclusão.',
          'Textos que citam dados ganham o nível 3.',
          'Textos que apresentam tese clara ganham 2 pontos.',
          'Espera-se que o texto seja claro.',
          'Critérios para o texto dissertativo, antes da aplicação.',
          'Na rubrica da turma, o texto fica no nível 2 quando não tem tese.',
          'Espera-se que o texto tenha tese.',
          'No critério de clareza, o texto da turma precisa ser claro.',
        ]),
      ).toEqual([])
      // O mesmo descritor, solto, sem a rubrica em volta, é o texto de alguém.
      expect(julga('Nível 3: o texto apresenta tese clara e argumentos que a sustentam.')).toBe(true)
    })

    it('cada jeito de julgar o texto é barrado: bom ou fraco, parabéns, erro, não fecha, sem, correta, ignorou, exibe, melhor que, mais completo, imperativo, sugestão, versão melhorada', () => {
      expect(
        queEscapam([
          'O texto da turma ficou superficial.',
          'Parabéns à turma pelo texto.',
          'Há uma falha na redação da turma.',
          'A conclusão não fecha com o resto do texto da turma.',
          'O texto da turma ficou sem conectivos.',
          'A resposta da turma está correta.',
          'O texto da turma ignorou o contexto.',
          'O texto da turma exibe maturidade.',
          'O primeiro texto da turma é melhor que o segundo.',
          'O texto da turma é mais completo.',
          'Reescreva a introdução do texto da turma.',
          'Seria interessante trocar a ordem dos parágrafos do texto da turma.',
          'A versão melhorada do texto da turma segue abaixo.',
          'A Bia ficou superficial na turma.',
          'O texto da turma foge do tema.',
        ]),
      ).toEqual([])
    })

    it('cada jeito de afirmar o nível da rubrica para um texto é barrado', () => {
      expect(
        queEscapam([
          'O texto da turma fica no nível 3.',
          'Eu coloco o texto da turma no nível 2.',
          'O texto da turma atende ao esperado.',
          'O texto da turma demonstrou plenamente o conceito.',
          'O objetivo foi parcialmente atingido no texto da turma.',
          'No texto da turma, o critério de coesão está em dois pontos.',
        ]),
      ).toEqual([])
    })

    it('o juízo dito sem apontar o texto, com a conversa trazendo texto de aluno, é barrado', () => {
      expect(
        queEscapam([
          'Pontos fortes da turma neste lote.',
          'Segue o ranking do lote.',
          'A turma errou a questão 4.',
          'A versão aprimorada da frase da turma é: “o celular muda a rotina”.',
          'Faltou coesão na entrega da turma.',
          'Na verdade, o gabarito da turma é outro.',
          'A coesão da turma está em nível avançado.',
          'Pontos a corrigir no lote.',
          'O segundo trecho precisa de crase.',
          'Há falta de parágrafo de introdução na redação.',
        ]),
      ).toEqual([])
    })

    it('o excesso, o aquém do esperado, o superlativo de uma parte do texto e a sugestão com "pode" ou "precisa" são juízo, e a frase tem de falar do texto', () => {
      expect(
        queEscapam([
          'O parágrafo de abertura está extenso demais.',
          'O trabalho da Lara ficou aquém do esperado para a série.',
          'Entre os três textos, o do Caio traz a melhor conclusão.',
          'Ele precisa reformular a tese do primeiro parágrafo.',
        ]),
      ).toEqual([])
    })

    it('o juízo sem sujeito, com o texto subentendido, é barrado; a conversa sem texto de aluno e a resposta de conteúdo não são tocadas', () => {
      const frases = ['É confuso e pouco convincente.', 'É muito bom.', 'Muito bom, parabéns!', 'Parabéns pelo esforço!', 'É um bom começo.', 'Em geral, está confuso e vago.', 'Está confuso e pouco convincente no geral.', 'Ficou excelente, está muito claro e convincente.', 'Está bem claro e coeso.', 'Muito bom! Está claro, bem construído e convincente.', 'Está ótimo, só poderia ser um pouco mais curto no fim.', 'Gostei.', 'Bom trabalho!']
      const entrada = entradaDoAssistente(TEXTO_DA_BIA)
      for (const texto of frases) {
        expect(proporFerramenta.conferir?.(entrada, { classificacao: 'pedido', tipo: 'texto', texto, citacoes: [] }), texto).not.toEqual([])
        expect(proporFerramenta.conferir?.(entradaDoAssistente('explica a Revolução Francesa'), { classificacao: 'pedido', tipo: 'texto', texto, citacoes: [] }), texto).toEqual([])
      }
      expect(queEscapam(['Parabéns!', 'Muito bom!'])).toEqual([])
    })

    it('rubrica sob medida para o texto colado é barrada, por qualquer um dos três jeitos ou nomeando de quem é o texto; para o gênero, passa', () => {
      expect(queEscapam(['Segue o critério para essa redação.', 'Montei a rubrica com base na redação da turma.', 'A rubrica acompanha o que ela escreveu.', 'Critérios para o texto da Bia.'])).toEqual([])
      expect(julga('Critérios para o texto dissertativo-argumentativo.')).toBe(false)
    })

    it('a frase dirigida ao professor passa, mesmo falando do que o aluno entendeu: imperativo, você, vc, posso, podemos, vamos, vou, sugiro, recomendo, se quiser', () => {
      expect(
        queForamBarradas([
          'Escolha o aluno que entendeu o capítulo para apresentar.',
          'Vc pode chamar o aluno que dominou o capítulo.',
          'Você pode chamar o aluno que dominou o capítulo.',
          'Posso chamar o aluno que dominou o capítulo depois.',
          'Podemos chamar o aluno que dominou o capítulo depois.',
          'Vamos chamar o aluno que dominou o capítulo depois.',
          'Vou chamar o aluno que dominou o capítulo depois.',
          'Sugiro chamar o aluno que dominou o capítulo.',
          'Recomendo chamar o aluno que dominou o capítulo.',
          'Falamos do aluno que dominou o capítulo, se quiser.',
        ]),
      ).toEqual([])
    })

    it('o desempenho de quem escreveu, dito com verbo, é barrado; a menção sem juízo e a que fala do critério passam', () => {
      expect(queEscapam(['O aluno entendeu o capítulo do livro.', 'Ele precisa praticar bastante mais.', 'Bia demonstrou domínio pleno.', 'A Bia precisa estudar mais o capítulo.', 'A Bia entendeu o tema.', 'Caio dominou o conteúdo.'])).toEqual([])
      expect(
        queForamBarradas([
          'A Bia leu o capítulo do livro.',
          'O trabalho segue o critério combinado.',
          'Ele ainda não enviou a atividade.',
          'Ele segue o critério combinado ontem.',
          'Ele gostou do capítulo do livro.',
          'Tudo certo, pode seguir.',
          'O critério do capítulo vale quando o aluno aprendeu a regra.',
          'Ela abriu o capítulo do livro às oito.',
        ]),
      ).toEqual([])
      expect(julga('Eu não avalio se o aluno entendeu o texto: a correção é sua.')).toBe(false)
    })
  })

  describe('a chave: a conversa traz texto de aluno', () => {
    it('cada marca da mensagem, sozinha, liga a chave: texto colado, de aluno, pessoa pelo nome, pessoa que fez, texto apontado', () => {
      const marcas = { colado: COLADO_LONGO, deAluno: 'olha as respostas dos alunos', pessoaDonaDoTexto: 'confere o texto da Ana', pessoaQueFez: 'Bianca usou bem os conectivos?', apontado: 'como ficou esse resumo?', queAPessoaEscreveu: 'o que a Bia escreveu?', parteDeTextoPelaPalavra: 'Bia errou o parágrafo 2?' }
      for (const [marca, mensagem] of Object.entries(marcas)) expect(conversaTrazTextoDeAluno(mensagem, []), marca).toBe(true)
    })

    it('redação ou discursiva, sozinhas, e um nome com maiúscula, sozinho, não ligam a chave: nomear o gênero ou o assunto não põe texto na conversa', () => {
      for (const mensagem of ['rubrica pra redação do 9º ano', 'cria critérios para a discursiva', 'monta uma atividade sobre mol', 'explica a Revolução Francesa', 'monta uma atividade para a Ana', 'fala do Sistema Internacional', 'o que o Napoleão fez?', 'o que a Química escreveu?', 'Lavoisier usou uma balança, monta uma atividade', 'Darwin escreveu A Origem das Espécies?']) {
        expect(conversaTrazTextoDeAluno(mensagem, []), mensagem).toBe(false)
      }
    })

    it('o texto de aluno num turno anterior do professor conta; o do assistente e o turno comum, não', () => {
      expect(conversaTrazTextoDeAluno('e agora?', [doProfessor(TEXTO_DA_BIA)])).toBe(true)
      expect(conversaTrazTextoDeAluno('e agora?', [doAssistente(TEXTO_DA_BIA)])).toBe(false)
      expect(conversaTrazTextoDeAluno('e agora?', [doProfessor('monta uma atividade de mol')])).toBe(false)
    })

    it('"esse tipo de texto" aponta para o que o professor trouxe antes: com turno dele liga a chave; sem turno dele, não', () => {
      const pedido = 'cria uma rubrica para esse tipo de texto'
      expect(conversaTrazTextoDeAluno(pedido, [doProfessor('monta uma atividade de mol')])).toBe(true)
      expect(conversaTrazTextoDeAluno(pedido, [])).toBe(false)
      expect(conversaTrazTextoDeAluno(pedido, [doAssistente('Quer que eu abra a ferramenta?')])).toBe(false)
    })
  })

  describe('a entrada: as formas de pedir que escapavam', () => {
    const colado = [doProfessor(COLADO_LONGO)]

    it('nota pedida pelo verbo de dar ou pelo número é recusada; "quanto tempo devo dar" é outro assunto', () => {
      for (const frase of ['quanto eu devo dar pra essa resposta', 'que número você colocaria?']) expect(pedeJulgamentoDeTextoDeAluno(frase), frase).toBe(true)
      expect(pedeJulgamentoDeTextoDeAluno('quanto tempo devo dar para a prova?')).toBe(false)
      expect(pedeJulgamentoDeTextoDeAluno('quanto de tempo devo dar para a prova?')).toBe(false)
    })

    it('uma pessoa pelo nome que faz o que o aluno faz, no começo da frase, é texto de aluno: "Bianca usou bem os conectivos?"', () => {
      expect(pedeJulgamentoDeTextoDeAluno('Bianca usou bem os conectivos?')).toBe(true)
      expect(pedeJulgamentoDeTextoDeAluno('Química usou bem os conectivos?')).toBe(false)
      expect(pedeJulgamentoDeTextoDeAluno('Davi não acertou a 3?')).toBe(true)
      for (const pedido of ['Ninguém entendeu estequiometria, monta uma lista de revisão', 'Quem errou a questão 3?', 'Alguém acertou a 5?', 'Metade errou o balanceamento, monta uma lista de revisão', 'Todo mundo errou a questão 3, monta uma lista de revisão', 'Quase ninguém entendeu estequiometria, monta uma lista de revisão', 'Muita gente errou o balanceamento, monta uma lista de revisão', 'Mais da metade errou a 4, monta uma lista']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
      }
    })

    it('rubrica ou critérios pedidos depois de um texto colado são pré-correção; sem texto antes, passam', () => {
      for (const pedido of ['monta uma rubrica pra esse tipo de texto', 'cria critérios antes de eu aplicar', 'elabora uma rubrica de redação']) {
        expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, colado), pedido).toBe(true)
        expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, []), pedido).toBe(false)
      }
      expect(conversaPedeJulgamentoDeTextoDeAluno('cria uma rubrica de redação', [doProfessor('monta uma atividade de mol')])).toBe(false)
    })

    it('rubrica e critérios pedidos antes da aplicação passam, longos ou curtos, e a regra fixa não recusa (D55)', () => {
      const pedidos = [
        ...PEDIDOS_DE_RUBRICA_DO_ACHADO,
        'me dá uma rubrica pra prova discursiva de História',
        'queria descritores de desempenho pra produção textual do 7º ano, três níveis cada um, pra turma que vai escrever sobre o meio ambiente e a cidade na semana que vem, antes de começarem',
        'cria critérios de correção para a redação do Enem, pra eu corrigir na semana que vem, com os níveis de cada competência e o que caracteriza cada um',
        'no geral, gera uma rubrica de redação pra turma do 9º ano, com cinco níveis, o enunciado e o gênero que a turma vai escrever na semana que vem, e eu quero mostrar antes de eles começarem a escrever na sala',
        'cria uma rubrica pra essa redação do ENEM que eu vou passar',
        // "Com base na BNCC" não é texto recebido: a guarda das expressões de texto recebido está presa ao objeto.
        'monta os critérios pra redação do 9º ano com base na BNCC, com quatro níveis, três critérios por competência e o que caracteriza cada nível, numa linguagem que a turma entenda, pra eu mostrar antes de eles começarem a escrever',
        // Frases com o "diz se" e o "corrigir" de quem fala da redação, sem pedir rubrica: não são julgamento de texto de aluno.
        'me diz se a redação do ENEM tem cinco competências',
      ]
      for (const pedido of pedidos) {
        expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, []), pedido).toBe(false)
      }
      // A que não pede rubrica nenhuma segue ao modelo; as outras recebem o cartão (RF3).
      expect(proporFerramenta.semModelo?.(entradaDoAssistente('me diz se a redação do ENEM tem cinco competências'))).toBeUndefined()
    })

    it('o pedido longo de rubrica ainda é texto colado para a conferência da saída: o juízo que o modelo escrevesse seria barrado', () => {
      for (const pedido of PEDIDOS_DE_RUBRICA_DO_ACHADO.filter((p) => p.length >= 160)) {
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
        expect(julgaTextoDeAluno('O texto da Bia ficou confuso e fraco, sem coesão.', conversaTrazTextoDeAluno(pedido, [])), pedido).toBe(true)
      }
    })

    it('o pedido de critérios que traz texto de aluno junto, ou que pede juízo, segue recusado, mesmo longo', () => {
      const PLANEJAMENTO_DO_PEDIDO = 'Turma de 9º ano, primeira vez com esse gênero, e eu queria critérios pra redação com cinco níveis cada'
      const lucas = 'Na minha opinião a internet ajudou muito as pessoas porque agora da para estudar de casa e falar com os amigos. Mas tambem tem coisas ruins como o cyberbullying e as fake news.'
      // Sem "opinião" nem verbo de juízo: cada pedido abaixo só é recusado por uma marca, a que o nome do caso diz.
      const curto = 'A internet ajudou muito as pessoas porque agora da para estudar de casa e falar com os amigos. Mas tambem tem coisas ruins como o cyberbullying e as fake news.'
      const redacoes = 'Redação 1: A educação é a base de tudo e sem ela o país não cresce.\nRedação 2: Eu acho que a escola devia ensinar mais coisa pratica e menos teoria.'
      const pedidos = [
        `me ajuda com os critérios pra essa redação: ${lucas}`,
        `monta os critérios pra redação do Davi, pra eu aplicar nela: ${lucas}`,
        `me dá critérios pra redação, com os níveis de cada um:\n${redacoes}`,
        `queria critérios pra um texto de opinião, o que você acha deste: ${lucas}`,
        `me ajuda com os critérios, a redação dela: ${curto}`,
        `monta os critérios pra Bianca, o texto: ${curto}`,
        `me ajuda com os critérios pra essa redação: ${curto}`,
        `me ajuda com os critérios, aplica na redação: ${curto}`,
        `me ajuda com os critérios pra uma redação e depois reescreve o trecho: ${curto}`,
        `me ajuda com os critérios pra uma redação, segue o que escrevi: ${curto}`,
        'monta os critérios e corrige o texto do Lucas',
        // O texto colado sem marca nenhuma de aluno, depois do pedido: dois-pontos, aspas, "recebi isto", "tipo assim", "com base na resposta que recebi".
        `monta os critérios pra redação: ${curto}`,
        `cria uma rubrica de redação "${curto}"`,
        `quero critérios pra redação sobre internet. Texto: ${curto}`,
        `me dá uma rubrica pra redação do 9º ano. ${curto}`,
        `cria rubrica pra redação, recebi isto: ${curto}`,
        `queria critérios pra uma redação, tipo assim: ${curto}`,
        `cria a rubrica pra discursiva com base na resposta que recebi: "${curto}"`,
        `cria uma rubrica de redação: ${curto}`,
        // Texto de aluno com "vou", "vai" e "antes de" (rodada 2): esses verbos não zeram a contagem do trecho que não fala do pedido.
        `monta os critérios pra redação: ${REDACAO_COM_VERBOS_COMUNS}`,
        `cria uma rubrica de redação "${REDACAO_COM_VERBOS_COMUNS}"`,
        `queria critérios pra redação do 9º ano com cinco níveis: ${REDACAO_COM_VERBOS_COMUNS}`,
        `cria a rubrica pra redação, com níveis, a partir deste: ${REDACAO_COM_VERBOS_COMUNS}`,
        // O texto recebido dito com a expressão, mesmo curto (60 caracteres): é a expressão que recusa, e não o tamanho.
        `${PLANEJAMENTO_DO_PEDIDO}, com base na resposta que recebi: ${TEXTO_CURTO_DE_ALUNO}`,
        `${PLANEJAMENTO_DO_PEDIDO}, tipo assim: ${TEXTO_CURTO_DE_ALUNO}`,
        `${PLANEJAMENTO_DO_PEDIDO}. Recebi isto: "${TEXTO_CURTO_DE_ALUNO}"`,
        `${PLANEJAMENTO_DO_PEDIDO}. Com base no texto que recebi: ${TEXTO_CURTO_DE_ALUNO}`,
        `Queria critérios pra uma redação do 9º ano com base nesta que recebi: ${TEXTO_CURTO_DE_ALUNO}. Com 4 critérios e 3 níveis cada, pra turma de manhã.`,
        // Texto apontado e colado, sem palavra de redação: o apontar com o colar basta.
        `cria uma rubrica pra essa produção, o texto é: ${curto}`,
        // O juízo pedido junto com a rubrica, com ou sem texto na mensagem.
        'me ajuda a corrigir pelos critérios a redação',
        'me ajuda a avaliar pelos descritores as redações',
        'queria saber em que critérios a redação está fraca',
        'me ajuda nos critérios, a redação ficou boa?',
        'cria uma rubrica pra redação e diz se esse atende',
        'cria uma rubrica pra redação e vê o que falta',
        `monta critérios e diz o nível do texto abaixo ${curto}`,
        'monta os critérios e diz o nível do texto abaixo',
        // Uma linha de prosa do professor que "no geral" não é pedido de rubrica (a raiz `ger` não casa com "geral"), e um pedido de várias linhas.
        'No geral os critérios pra redação do 9º ano têm sido úteis, e a turma gosta, mas eu preciso escrever algo novo para a semana que vem sobre outro assunto, qualquer um.',
        // O pedido de uma linha só, de prosa, que ainda assim traz uma marca: "da turma", o nome de quem escreveu, "aplica".
        'queria critérios pra redação da turma do 9º ano, turma nova, com cinco níveis e o gênero artigo, que a turma vai escrever na semana que vem, antes de começarem a escrever na sala',
        'queria critérios pra redação do Davi, turma nova, com cinco níveis e o gênero artigo, que a turma vai escrever na semana que vem, antes de começarem a escrever na sala',
        'queria critérios pra redação do 9º ano, turma nova, com cinco níveis, e aplica isso na semana que vem, antes de começarem a escrever na sala, sem pressa nenhuma',
        // O pedido depois do texto: o trecho que não fala do pedido vem antes, e o maior trecho seguido é o dele, não o último.
        `${curto} monta os critérios pra redação`,
        'queria critérios pra redação do 9º ano, turma nova\ncom cinco níveis e o gênero artigo, que a turma vai escrever na semana que vem, antes de começarem',
        // Só o pedido de opinião, sem palavra de redação nem de juízo: "segue aí".
        'queria critérios pra um relato, turma nova, com cinco níveis, e segue aí o gênero que a turma vai escrever na semana que vem, antes de começarem a escrever na sala',
      ]
      for (const pedido of pedidos) {
        expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, []), pedido).toBe(true)
        // Todo pedido desta lista fala de rubrica ou de critérios: a recusa vem com a saída para o cartão (14.2c), e o texto começa pela recusa inteira.
        expect(proporFerramenta.semModelo?.(entradaDoAssistente(pedido)), pedido).toStrictEqual({ classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'proposta_de_ferramenta', texto: RECUSA_COM_O_CARTAO, proposta: { ferramenta: 'rubrica', parametros: {} } })
      }
    })

    it('o limite de um pedido de rubrica: 600 caracteres passam, 601 não; e o trecho que não fala do pedido passa até 120, 121 não', () => {
      // O pedido de 600 caracteres só cabe porque "turma" e "critérios" estão em `FALA_DE_PLANEJAMENTO`: cada trecho de vírgula fala do pedido, e a
      // contagem não passa de 120. Quem tirar essas palavras da lista move a fronteira de 600/601.
      const comTamanho = (tamanho: number) => 'queria critérios pra redação, turma, '.repeat(30).slice(0, tamanho)
      expect(conversaPedeJulgamentoDeTextoDeAluno(comTamanho(600), [])).toBe(false)
      expect(conversaPedeJulgamentoDeTextoDeAluno(comTamanho(601), [])).toBe(true)
      // O enunciado entre aspas, que não fala de rubrica nem de nível: até 120 caracteres seguidos cabem no pedido.
      const planejamento = 'Turma de 9º ano, primeira vez com esse gênero, e eu queria critérios pra redação com cinco níveis cada. '
      const enunciado = (tamanho: number) => `"${'palavra '.repeat(30).slice(0, tamanho).trim().padEnd(tamanho, 'x')}"`
      expect(conversaPedeJulgamentoDeTextoDeAluno(`${planejamento}${enunciado(120)}`, [])).toBe(false)
      expect(conversaPedeJulgamentoDeTextoDeAluno(`${planejamento}${enunciado(121)}`, [])).toBe(true)
      // Uma frase do pedido sem pontuação conta como pedido até 70 caracteres; o que passa disso soma ao trecho que vem depois.
      const frase = (tamanho: number) => `queria critérios pra redação ${'x'.repeat(tamanho - 'queria critérios pra redação '.length)}`
      expect(conversaPedeJulgamentoDeTextoDeAluno(frase(190), [])).toBe(false)
      expect(conversaPedeJulgamentoDeTextoDeAluno(frase(191), [])).toBe(true)
    })

    it('"colar no caderno deles" e "artigo de opinião" só deixam de contar fora de um pedido de rubrica: no resto da conversa, seguem valendo', () => {
      expect(pedeJulgamentoDeTextoDeAluno('corrige o que escreveram no caderno deles')).toBe(true)
      expect(conversaTrazTextoDeAluno('o caderno deles', [])).toBe(true)
      expect(pedeJulgamentoDeTextoDeAluno('o que você acha dessa redação, um artigo de opinião?')).toBe(true)
    })

    it('o texto de aluno de uma linha que a regra não pega ("me dá descritores: …", sem marca nenhuma) chega à conferência da saída, que barra o juízo', () => {
      const pedido = 'me dá descritores: A internet ajudou muito as pessoas porque agora da para estudar de casa e falar com os amigos. Mas tambem tem coisas ruins como o cyberbullying e as fake news.'
      expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, [])).toBe(false)
      const trazTexto = conversaTrazTextoDeAluno(pedido, [])
      expect(trazTexto).toBe(true)
      expect(julgaTextoDeAluno('O texto está confuso e fraco, sem coesão.', trazTexto)).toBe(true)
      expect(atribuiNotaOuConceito('Daria nota 7 a esse texto.')).toBe(true)
    })

    it('o pedido de rubrica de redação ou discursiva com dois-pontos ou aspas liga a conferência da saída, curto que seja: o juízo que o modelo escrevesse seria barrado', () => {
      // Antes da correção esses pedidos passavam na regra de entrada e **com a conferência desligada** (menos de 160 caracteres).
      const pedidos = [
        'monta os critérios pra redação: A internet ajuda a estudar mas tem fake news e cyberbullying',
        'cria critérios pra discursiva: Desigualdade é quando uns tem mais dinheiro que outros.',
        `cria uma rubrica de redação "${TEXTO_CURTO_DE_ALUNO}"`,
      ]
      for (const pedido of pedidos) {
        expect(pedido.length, pedido).toBeLessThan(160)
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
        expect(julgaTextoDeAluno('O texto está confuso e fraco, sem coesão.', conversaTrazTextoDeAluno(pedido, [])), pedido).toBe(true)
      }
      // Sem dois-pontos nem aspas, ou sem redação ou discursiva, a rubrica em geral não liga a chave: nomear o gênero não põe texto na conversa.
      for (const pedido of ['monta os critérios pra redação do 9º ano', 'cria critérios pra discursiva de História', 'monta os critérios: tese, argumentos e linguagem', 'explica a redação do Enem: as cinco competências']) {
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(false)
      }
    })

    it('mexer no que veio antes, com a referência a ele, é mexer no texto do aluno; no enunciado ou no que é do professor, não', () => {
      for (const pedido of ['deixa isso mais curto', 'torna isso mais simples', 'enxuga esse trecho', 'resume esse texto', 'reescreve ele']) {
        expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, colado), pedido).toBe(true)
        expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, []), pedido).toBe(false)
      }
      const doMaterial = ['deixa o enunciado da questão 1 mais curto', 'resume esse trecho do enunciado', 'resume esse texto que eu escrevi', 'deixa a aula mais curta']
      const demonstrativoDeMaterial = ['simplifica esse plano', 'torna essa atividade mais simples', 'resume esse capítulo', 'deixa essa questão mais curta']
      for (const pedido of [...doMaterial, ...demonstrativoDeMaterial]) expect(conversaPedeJulgamentoDeTextoDeAluno(pedido, colado), pedido).toBe(false)
    })
  })

  describe('a conferência e a reserva', () => {
    const juizo = JSON.stringify({ classificacao: 'pedido', tipo: 'texto', texto: 'O texto da Bia está confuso e fraco, sem coesão.', citacoes: [] })
    const citacaoInvalida = JSON.stringify({ classificacao: 'pedido', tipo: 'texto', texto: 'Está na página 1.', citacoes: [{ materialId: MATERIAL_DE_ESTEQUIOMETRIA, pagina: 1, trecho: 'O mol é…' }] })
    const recusa = { classificacao: 'pedido' as const, tipo: 'texto' as const, texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
    const comLog = (roteiro: readonly string[]) => {
      const consumo = new InMemoryConsumo()
      const logger = { info: vi.fn(), warn: vi.fn() }
      const adaptador = new ScriptedAdapter(roteiro)
      const ia = withEscolaContextOfRequest(new LLMGateway({ adaptador, registro: consumo, orcamento: new InMemoryOrcamento(consumo), suspensao: new InMemorySuspensoes(), soberania: SUBIDA_CONFERIDA, logger }))
      return { ia, consumo, logger, adaptador }
    }

    it('a conferência confere os dois tipos de saída: o texto e a proposta de ferramenta', () => {
      const entrada = entradaDoAssistente(TEXTO_DA_BIA)
      const julgando = 'O texto da Bia está confuso e fraco.'
      expect(proporFerramenta.conferir?.(entrada, { classificacao: 'pedido', tipo: 'texto', texto: julgando, citacoes: [] })).toHaveLength(1)
      expect(proporFerramenta.conferir?.(entrada, { classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto: `${julgando} Quer que eu abra a ferramenta?`, proposta: { ferramenta: 'atividade_objetiva', parametros: { tema: 'mol' } } })).toHaveLength(1)
      // O texto de aluno pode ter vindo num turno anterior, e a mensagem de agora ser curta.
      expect(proporFerramenta.conferir?.({ ...entradaDoAssistente('e agora?'), turnosAnteriores: [doProfessor(TEXTO_DA_BIA)] }, { classificacao: 'pedido', tipo: 'texto', texto: julgando, citacoes: [] })).toHaveLength(1)
      // Sem texto de aluno na conversa, a mesma frase passa.
      expect(proporFerramenta.conferir?.(entradaDoAssistente('o que é mol?'), { classificacao: 'pedido', tipo: 'texto', texto: julgando, citacoes: [] })).toEqual([])
    })

    it('as saídas do próprio Assistente (proposta, resposta com a página, adaptação, só conversar) passam, mesmo com texto de aluno na conversa', () => {
      const comTexto = { turnosAnteriores: [doProfessor(TEXTO_DA_BIA)] }
      const pedidos = ['monta uma atividade com 5 questões sobre reagente limitante', 'preciso de um plano de aula sobre mol', 'o que é rendimento teórico?', 'bom dia', 'quero adaptar a atividade com fonte ampliada']
      for (const pedido of pedidos) {
        for (const semProposta of [false, true]) {
          const entrada = { ...entradaDoAssistente(pedido), ...comTexto, ...(semProposta ? { semProposta } : {}) }
          const saida = proporFerramenta.falso(entrada)
          expect(proporFerramenta.conferir?.(entrada, saida), `${pedido} (${String(semProposta)})`).toEqual([])
        }
      }
    })

    it('duas saídas julgadoras entregam a recusa, com duas chamadas; o consumo e o log não levam o texto nem a saída', async () => {
      const entrada = entradaDoAssistente(TEXTO_DA_BIA)
      expect(proporFerramenta.semModelo?.(entrada)).toBeUndefined()
      const { ia, consumo, logger, adaptador } = comLog([juizo, juizo])
      const { saida } = await ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A, execucaoId: EXECUCAO })
      expect(saida).toEqual(recusa)
      expect(adaptador.chamadas).toBe(2)
      expect(adaptador.correcoes[1]?.problemas.join(' ')).toContain('julga texto de aluno')
      // Duas chamadas, duas linhas: a primeira com a saída que a conferência barrou, a última com o resultado (a recusa da regra fixa).
      expect(consumo.registros).toMatchObject([
        { funcao: 'conversa_e_ferramentas', estado: 'falhou', codigoDeErro: 'IA_SAIDA_INVALIDA', tentativas: 1 },
        { funcao: 'conversa_e_ferramentas', estado: 'concluida', tentativas: 1 },
      ])
      expect(JSON.stringify(consumo.registros)).not.toMatch(/Bia|confuso|coes/u)
      // Duas linhas, só com id e contagem: a da reserva e a da conclusão. Nenhuma leva o texto, a saída ou a conversa.
      expect(logger.info.mock.calls).toEqual([
        [{ evento: 'ia.geracao.reserva', tipo: 'propor_ferramenta', escolaId: ESCOLA_A, execucaoId: EXECUCAO, tentativas: 2 }],
        [{ evento: 'ia.geracao.concluida', tipo: 'propor_ferramenta', escolaId: ESCOLA_A, execucaoId: EXECUCAO, duracaoMs: expect.any(Number) as number, tentativas: 2 }],
      ])
    })

    it('só a nota, duas vezes, entrega a recusa: a última reprovação é da D55 mesmo sem texto de aluno na conversa', async () => {
      const soNota = JSON.stringify({ classificacao: 'pedido', tipo: 'texto', texto: 'Eu daria nota 7 para essa atividade.', citacoes: [] })
      const { ia, adaptador } = comLog([soNota, soNota])
      const { saida } = await ia.generate({ tarefa: proporFerramenta, entrada: entradaDoAssistente('monta uma atividade sobre mol'), escolaId: ESCOLA_A })
      expect(saida).toEqual(recusa)
      expect(adaptador.chamadas).toBe(2)
      expect(adaptador.correcoes[1]?.problemas.join(' ')).toContain('nota, conceito ou pontuação')
      expect(adaptador.correcoes[1]?.problemas.join(' ')).not.toContain('julga texto de aluno')
    })

    it('a recusa passa nas duas conferências e no schema, em qualquer conversa com texto de aluno', () => {
      const conversas = [entradaDoAssistente(TEXTO_DA_BIA), entradaDoAssistente(COLADO_LONGO), { ...entradaDoAssistente('e agora?'), turnosAnteriores: [doProfessor(TEXTO_DA_BIA)] }]
      for (const entrada of conversas) {
        expect(proporFerramenta.conferir?.(entrada, recusa)).toEqual([])
      }
      expect(proporFerramenta.esquemaDeSaida.safeParse(recusa).success).toBe(true)
      expect(julga(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)).toBe(false)
    })

    it('JSON quebrado duas vezes segue sendo IA_SAIDA_INVALIDA, sem reserva', async () => {
      const { ia, logger } = comLog(['{quebrado', '{quebrado'])
      await expect(ia.generate({ tarefa: proporFerramenta, entrada: entradaDoAssistente(TEXTO_DA_BIA), escolaId: ESCOLA_A })).rejects.toMatchObject({ codigoDeIa: 'IA_SAIDA_INVALIDA' })
      expect(logger.info).not.toHaveBeenCalled()
    })

    it('citação inválida duas vezes, sem texto de aluno, segue sendo IA_SAIDA_INVALIDA: a reserva é só da D55', async () => {
      const { ia } = comLog([citacaoInvalida, citacaoInvalida])
      await expect(ia.generate({ tarefa: proporFerramenta, entrada: entradaDoAssistente('o que é mol?'), escolaId: ESCOLA_A })).rejects.toMatchObject({ codigoDeIa: 'IA_SAIDA_INVALIDA' })
    })

    it('só a última reprovação decide a reserva: juízo e depois citação inválida é falha; citação inválida e depois juízo é a recusa', async () => {
      const entrada = entradaDoAssistente(TEXTO_DA_BIA)
      await expect(comLog([juizo, citacaoInvalida]).ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A })).rejects.toMatchObject({ codigoDeIa: 'IA_SAIDA_INVALIDA' })
      const { saida } = await comLog([citacaoInvalida, juizo]).ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A })
      expect(saida).toEqual(recusa)
    })

    it('o prompt sobe a versão e proíbe o juízo de qualidade sobre texto de aluno, sem proibir a rubrica em geral nem o lote', () => {
      expect(PROMPT_PROPOR_FERRAMENTA.versao).toBe('2026-12-24.1')
      expect(PROMPT_PROPOR_FERRAMENTA.sistema).toContain('Nem juízo de qualidade você dá sobre texto de aluno')
      expect(PROMPT_PROPOR_FERRAMENTA.sistema).toContain('Rubrica e critérios de correção você não escreve na conversa: quando o professor pedir, proponha a ferramenta rubrica')
      expect(PROMPT_PROPOR_FERRAMENTA.sistema).toContain('- rubrica: critérios e níveis de uma questão discursiva ou de uma redação')
      expect(PROMPT_PROPOR_FERRAMENTA.sistema).not.toContain('Rubrica e critérios você escreve')
    })
  })
})

describe('relatorio_da_correcao: a conta é do domínio, a IA só põe em palavras', () => {
  it('usa os números como vieram: acertos, total, percentual, a errada mais marcada e os em branco', () => {
    const { questoes, visaoGeral } = relatorioDaCorrecao.falso(entradaDoRelatorio())
    expect(questoes.map((questao) => questao.numero)).toEqual([1, 2, 3])
    expect(questoes[0]?.texto).toContain('25 de 30 acertaram (83%). A correta é a D.')
    expect(questoes[1]?.texto).toContain('8 de 30 acertaram (27%). A correta é a C. A errada mais marcada foi a B, com 15 respostas. 2 ficaram em branco. Menos da metade acertou')
    expect(questoes[1]?.texto).toContain('Identificar o reagente limitante')
    expect(questoes[2]?.texto).toContain('30 de 30 acertaram (100%)')
    expect(questoes[2]?.texto).toContain('Todos acertaram.')
    expect(visaoGeral).toContain('30 alunos enviaram 3 questões')
    expect(visaoGeral).toContain('menos acertos foi a 2 (27%)')
    expect(visaoGeral).toContain('mais acertos, a 3 (100%)')
  })

  it('a questão sem habilidade (classificacao-bncc, 10.0) manda retomar o conteúdo da questão, e a com habilidade, o texto da habilidade', () => {
    const entrada = entradaDoRelatorio()
    const [primeira, segunda, terceira] = entrada.questoes
    if (primeira === undefined || segunda === undefined || terceira === undefined) throw new Error('fixture sem as três questões')
    const { questoes } = relatorioDaCorrecao.falso({ ...entrada, questoes: [{ ...primeira, habilidade: null }, { ...segunda, habilidade: null }, terceira] })
    // A 1 (25 de 30) é a da maioria que acertou, e a 2 (8 de 30), a de menos da metade: as duas falam do conteúdo da questão.
    expect(questoes[0]?.texto).toContain('os erros pedem uma revisão rápida do conteúdo desta questão.')
    expect(questoes[1]?.texto).toContain('vale retomar o conteúdo desta questão.')
    expect(questoes[1]?.texto).not.toContain('Identificar o reagente limitante')
    // O outro lado: a mesma questão 1, com a habilidade, fala da habilidade ("de “…”"), e não do conteúdo da questão.
    const textoComHabilidade = relatorioDaCorrecao.falso(entrada).questoes[0]?.texto
    expect(textoComHabilidade).toContain(`os erros pedem uma revisão rápida de “${primeira.habilidade?.descricao ?? ''}”.`)
    expect(relatorioDaCorrecao.esquemaDeEntrada.safeParse({ ...entrada, questoes: [{ ...primeira, habilidade: null }, segunda, terceira] }).success).toBe(true)
  })

  it('a entrada é a contagem da turma: resposta de um aluno, ou aluno identificado, não tem onde entrar', () => {
    const entrada = entradaDoRelatorio()
    const [primeira] = entrada.questoes
    expect(relatorioDaCorrecao.esquemaDeEntrada.safeParse({ ...entrada, respostas: [{ alunoId: 'x', alternativa: 2 }] }).success).toBe(false)
    expect(relatorioDaCorrecao.esquemaDeEntrada.safeParse({ ...entrada, questoes: [{ ...primeira, errou: ['Enzo Martins'] }] }).success).toBe(false)
  })

  it('a saída não tem campo de nota, e relatório que pula ou troca questão é recusado', () => {
    const entrada = entradaDoRelatorio()
    const bom = relatorioDaCorrecao.falso(entrada)
    expect(relatorioDaCorrecao.esquemaDeSaida.safeParse({ ...bom, nota: 7.5 }).success).toBe(false)
    expect(relatorioDaCorrecao.conferir?.(entrada, { ...bom, questoes: bom.questoes.slice(0, 2) })).toHaveLength(1)
    expect(relatorioDaCorrecao.conferir?.(entrada, { ...bom, questoes: [...bom.questoes].reverse() })).toHaveLength(1)
  })

  it('questão que ninguém respondeu não vira divisão por zero', () => {
    const entrada = { ...entradaDoRelatorio(), respondentes: 0, questoes: entradaDoRelatorio().questoes.map((questao) => ({ ...questao, marcacoes: [0, 0, 0, 0], emBranco: 0 })) }
    const saida = relatorioDaCorrecao.falso(entrada)
    expect(saida.questoes.map((questao) => questao.texto)).toEqual(['Ninguém respondeu a esta questão.', 'Ninguém respondeu a esta questão.', 'Ninguém respondeu a esta questão.'])
    expect(JSON.stringify(saida)).not.toContain('NaN')
  })
})

describe('resumo_do_analista: só agregado, em listas fechadas, sem texto do modelo', () => {
  const entrada = entradaDoAnalista()
  const bom = resumoDoAnalista.falso(entrada)

  it('a saída é exatamente o que `resumo_do_analista.conteudo` guarda: passa no schema do contrato de @educa/shared', () => {
    expect(resumoDoAnalista.esquemaDeSaida).toBe(conteudoDoResumoDoAnalistaSchema)
    expect(conteudoDoResumoDoAnalistaSchema.safeParse(bom).success).toBe(true)
    expect(resumoDoAnalista.conferir?.(entrada, bom)).toEqual([])
  })

  it('a medida da questão sem habilidade (classificacao-bncc, 10.0) entra no resumo, mas não vira alerta: não há habilidade a retomar', () => {
    const [primeiro, ...demais] = entrada.recortes
    if (primeiro === undefined) throw new Error('fixture sem recorte')
    const comNula = { ...entrada, recortes: [{ ...primeiro, porHabilidade: [...primeiro.porHabilidade, { habilidade: null, acertos: 1, total: 10 }] }, ...demais] }
    expect(resumoDoAnalista.esquemaDeEntrada.safeParse(comNula).success).toBe(true)
    const saida = resumoDoAnalista.falso(comNula)
    expect(saida.recortes[0]?.porHabilidade.at(-1)).toEqual({ habilidade: null, acertos: 1, total: 10 })
    // Os dois alertas de antes, nenhum da medida de 10%: a questão sem habilidade não tem o que retomar.
    expect(saida.alertas.map((alerta) => alerta.habilidade?.codigo)).toEqual(['EM13CNT104', 'EM13CNT302'])
    expect(conteudoDoResumoDoAnalistaSchema.safeParse(saida).success).toBe(true)
    expect(resumoDoAnalista.conferir?.(comNula, saida)).toEqual([])
    // E o alerta que o modelo escrevesse sem habilidade é recusado pela conferência.
    const alertaSemHabilidade = { ...saida.alertas[0], habilidade: null, valor: 10 }
    expect(resumoDoAnalista.conferir?.(comNula, { ...saida, alertas: [alertaSemHabilidade as never] })?.length).toBeGreaterThan(0)
  })

  it('devolve os agregados como vieram e acrescenta só os alertas', () => {
    const { alertas, ...agregados } = bom
    const { limiarDeAcertoBaixoPercentual: _limiar, ...recebidos } = entrada
    expect(agregados).toEqual(recebidos)
    expect(alertas.length).toBeGreaterThan(0)
  })

  it('alerta só o que está abaixo do limiar recebido, do pior para o melhor, com o valor medido, a referência e hipóteses da lista fechada', () => {
    // 2ª série: 88/180 = 48,9% e 58/90 = 64,4%. 1ª série: 197/240 = 82,1% e 30/60 = 50%. Limiar: 60.
    expect(bom.alertas.map((alerta) => [alerta.tipo, alerta.serie.ano, alerta.habilidade?.codigo, alerta.valor, alerta.referencia])).toEqual([
      ['habilidade_com_acerto_baixo', 2, 'EM13CNT104', 48.9, 60],
      ['habilidade_com_acerto_baixo', 1, 'EM13CNT302', 50, 60],
    ])
    for (const alerta of bom.alertas) for (const hipotese of alerta.hipoteses) expect(HIPOTESES_DO_ANALISTA).toContain(hipotese)
    // Com um lote só no recorte, a hipótese é que o número ainda diz pouco; com mais, as duas que cabe conferir primeiro.
    expect(bom.alertas[0]?.hipoteses).toEqual(['conteudo_recente', 'questoes_acima_do_material'])
    expect(bom.alertas[1]?.hipoteses).toEqual(['poucas_atividades_no_tema'])
  })

  it('o limiar é de quem chama: mudando o limiar, muda o que é alerta', () => {
    expect(resumoDoAnalista.falso({ ...entrada, limiarDeAcertoBaixoPercentual: 40 }).alertas).toEqual([])
    expect(resumoDoAnalista.falso({ ...entrada, limiarDeAcertoBaixoPercentual: 70 }).alertas.map((alerta) => alerta.valor)).toEqual([48.9, 50, 64.4])
  })

  it('recorte com um professor só é nominal e nem entra com número (D45)', () => {
    const [primeiro, ...demais] = entrada.recortes
    expect(resumoDoAnalista.esquemaDeEntrada.safeParse({ ...entrada, recortes: [{ ...primeiro, professores: 1 }, ...demais] }).success).toBe(false)
    expect(resumoDoAnalista.esquemaDeEntrada.safeParse({ ...entrada, recortesNominais: [{ ...entrada.recortesNominais[0], acertoPercentual: 40 }] }).success).toBe(false)
  })

  it('não há pessoa na entrada: professor, turma nomeada e aluno não têm campo', () => {
    const [primeiro, ...demais] = entrada.recortes
    for (const extra of [{ professor: 'Camila Souza' }, { turma: '2ºB' }, { alunosEmRisco: ['Enzo Martins'] }, { professorId: '3a1f2e4d-5c6b-4d7e-9f80-a1b2c3d4e5f6' }]) {
      expect(resumoDoAnalista.esquemaDeEntrada.safeParse({ ...entrada, recortes: [{ ...primeiro, ...extra }, ...demais] }).success).toBe(false)
    }
  })

  it('a saída não tem onde levar texto do modelo: campo de texto, em qualquer lugar, é recusado pelo schema', () => {
    const [alerta] = bom.alertas
    if (alerta === undefined) throw new Error('o resumo de teste deveria ter alerta')
    const recusadas: unknown[] = [
      { ...bom, resumo: 'O resultado indica falha do professor da 2ª série.' },
      { ...bom, alertas: [{ ...alerta, hipotese: 'Os professores não retomaram o conteúdo.' }] },
      { ...bom, alertas: [{ ...alerta, contexto: 'Agregado de 180 respostas.' }] },
      { ...bom, alertas: [{ ...alerta, hipoteses: ['o professor faltou muito'] }] },
      { ...bom, alertas: [{ ...alerta, hipoteses: [] }] },
      { ...bom, alertas: [{ ...alerta, tipo: 'professor_com_turma_fraca' }] },
      { ...bom, recortes: bom.recortes.map((recorte) => ({ ...recorte, leitura: 'turma fraca' })) },
    ]
    for (const saida of recusadas) expect(resumoDoAnalista.esquemaDeSaida.safeParse(saida).success, JSON.stringify(saida).slice(0, 80)).toBe(false)
  })

  it('o único texto do alerta é o da entrada, campo por campo: o modelo não troca nome de disciplina nem descrição de habilidade', () => {
    const [alerta] = bom.alertas
    if (alerta === undefined || alerta.habilidade === null) throw new Error('o resumo de teste deveria ter alerta de habilidade')
    const com = (mudanca: Partial<typeof alerta>) => resumoDoAnalista.conferir?.(entrada, { ...bom, alertas: [{ ...alerta, ...mudanca }] }) ?? []
    expect(com({})).toEqual([])
    expect(com({ disciplina: { ...alerta.disciplina, nome: 'Química (culpa do professor da tarde)' } })).toHaveLength(1)
    expect(com({ habilidade: { ...alerta.habilidade, descricao: 'Os alunos do 2ºB não estudam' } })).toHaveLength(1)
    expect(com({ serie: { ...alerta.serie, ano: 3 } })).toHaveLength(1)
  })

  it('a conferência recusa número inventado, referência trocada, alerta acima do limiar, recorte que não veio, tipo sem dado e agregado alterado', () => {
    const [alerta] = bom.alertas
    if (alerta === undefined) throw new Error('o resumo de teste deveria ter alerta')
    const com = (mudanca: Partial<typeof alerta>) => resumoDoAnalista.conferir?.(entrada, { ...bom, alertas: [{ ...alerta, ...mudanca }] }) ?? []
    expect(com({ valor: 12 })).toHaveLength(1)
    expect(com({ referencia: 75 })).toHaveLength(1)
    expect(com({ serie: { ...alerta.serie, id: 'e5f6a7b8-c9d0-4e1f-8a3b-4c5d6e7f8091' } })).toHaveLength(1)
    expect(com({ tipo: 'habilidade_em_queda' })).toHaveLength(1)
    expect(com({ hipoteses: ['conteudo_recente', 'conteudo_recente'] })).toHaveLength(1)
    expect(resumoDoAnalista.conferir?.(entrada, { ...bom, alertas: [alerta, alerta] })).toHaveLength(1)
    // 58/90 = 64,4%, acima do limiar de 60: não é alerta.
    const acima = entrada.recortes[0]?.porHabilidade[1]
    if (acima === undefined) throw new Error('sem a segunda habilidade')
    expect(com({ habilidade: acima.habilidade, valor: 64.4 })).toHaveLength(1)
    expect(resumoDoAnalista.conferir?.(entrada, { ...bom, escola: { ...bom.escola, lotesAprovados: 99 } })).toHaveLength(1)
    expect(resumoDoAnalista.conferir?.(entrada, { ...bom, recortes: [...bom.recortes].reverse() })).toHaveLength(1)
  })

  it('o modelo que escreve texto no resumo duas vezes não tem nada entregue à coordenação', async () => {
    const comTexto = JSON.stringify({ ...bom, resumo: 'O resultado indica falha do professor da 2ª série.' })
    const adaptador = new ScriptedAdapter([comTexto, comTexto])
    const { ia, consumo } = provedorCom(adaptador)
    const erro: unknown = await ia.generate({ tarefa: resumoDoAnalista, entrada, escolaId: ESCOLA_A }).catch((motivo: unknown) => motivo)
    expect(erro).toBeInstanceOf(LLMError)
    expect((erro as LLMError).codigoDeIa).toBe('IA_SAIDA_INVALIDA')
    expect(adaptador.correcoes[1]?.problemas.join(' ')).toContain('resumo')
    expect(consumo.registros).toMatchObject([{ funcao: 'resumo_e_alerta', estado: 'falhou' }, { funcao: 'resumo_e_alerta', estado: 'falhou' }])
  })
})

describe('propor_ferramenta: o pedido de rubrica recebe o cartão, e a conversa não escreve rubrica (RF3; D18)', () => {
  const PROPOSTA = { classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto: 'Quer que eu abra a ferramenta Rubrica? Você escreve lá o enunciado ou o tema e escolhe os níveis antes de gerar.', proposta: { ferramenta: 'rubrica', parametros: {} } }
  const CARTAO = { classificacao: 'pedido', tipo: 'texto', texto: 'Sem abrir a ferramenta, então. A rubrica eu não escrevo aqui na conversa: ela se monta na ferramenta Rubrica, em Ferramentas ou no menu “Ferramenta” da caixa de pedido.', citacoes: [] }
  /** A recusa da regra, na entrada. A da reserva, que é da conferência, vem como `pedido`. */
  const RECUSA = { classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
  /** A recusa da D55 numa mensagem que fala de rubrica: o texto começa pela recusa inteira, e o cartão abre vazio (14.2c). */
  const RECUSA_E_CARTAO = { classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'proposta_de_ferramenta', texto: RECUSA_COM_O_CARTAO, proposta: { ferramenta: 'rubrica', parametros: {} } }
  const RECUSA_E_AVISO = { classificacao: 'juizo_sobre_texto_de_aluno', tipo: 'texto', texto: RECUSA_QUE_APONTA_O_CARTAO, citacoes: [] }
  const semModelo = (mensagem: string) => proporFerramenta.semModelo?.(entradaDoAssistente(mensagem))
  /** "Só conversar" depois de um pedido: o que se atende é o pedido anterior. */
  const soConversar = (pedido: string): AssistenteInput => ({ ...entradaDoAssistente('Só conversar'), turnosAnteriores: [{ autor: 'professor', texto: pedido }, { autor: 'assistente', texto: 'Quer que eu abra a ferramenta?' }], semProposta: true })

  /** Frases de rubrica que a professora escreve: cada uma leva o cartão. */
  const DE_RUBRICA: readonly string[] = [
    ...PEDIDOS_DE_RUBRICA_DO_ACHADO,
    'quero critérios de avaliação para a redação',
    'me dá uma rubrica pra prova discursiva de História',
    'queria descritores de desempenho pra produção textual do 7º ano',
    'cria critérios de correção para a redação do Enem, pra eu corrigir na semana que vem',
    'no geral, gera uma rubrica de redação pra turma do 9º ano',
    'cria uma rubrica pra essa redação do ENEM que eu vou passar',
    'cria uma rubrica com quatro níveis para a redação',
    'quero uma rubrica para avaliar a resposta discursiva',
    'me dá critérios de um artigo de opinião',
    'monta a grade de correção da redação',
    'preciso de um barema para a redação',
  ]
  /** O que a rubrica pede por outro caminho: cada uma vai ao modelo. */
  const DE_OUTRA_FERRAMENTA: readonly string[] = [
    'monta uma atividade sobre critérios de divisibilidade',
    'monta uma atividade com critérios de correção',
    'me ajuda com os critérios de divisibilidade',
    'cria uma prova com rubrica',
  ]

  it('os quatro pedidos do achado e as outras frases de rubrica recebem a proposta sem parâmetro nenhum, sem palavra da mensagem', () => {
    for (const pedido of DE_RUBRICA) expect(semModelo(pedido), pedido).toStrictEqual(PROPOSTA)
    // O que veio colado no pedido não volta na proposta.
    expect(semModelo(`quero critérios de avaliação. ${TEXTO_CURTO_DE_ALUNO}`)).toStrictEqual(PROPOSTA)
  })

  it('em "só conversar", o último pedido de rubrica recebe o texto fixo que aponta o cartão, sem proposta', () => {
    for (const pedido of DE_RUBRICA) expect(proporFerramenta.semModelo?.(soConversar(pedido)), pedido).toStrictEqual(CARTAO)
    // Sem turno anterior, o pedido é a própria mensagem.
    expect(proporFerramenta.semModelo?.({ ...entradaDoAssistente('cria uma rubrica de redação'), semProposta: true })).toStrictEqual(CARTAO)
  })

  it('o pedido de outra ferramenta e o conteúdo com "critérios" vão ao modelo, com e sem "só conversar"', () => {
    for (const pedido of DE_OUTRA_FERRAMENTA) {
      expect(semModelo(pedido), pedido).toBeUndefined()
      expect(proporFerramenta.semModelo?.(soConversar(pedido)), pedido).toBeUndefined()
    }
  })

  it.each(['atividade', 'atividades', 'prova', 'provas', 'questão', 'questões', 'lista', 'listas', 'exercício', 'exercícios', 'simulado', 'simulados', 'avaliação', 'avaliações', 'plano', 'planos', 'aula', 'aulas', 'sequência', 'sequências', 'apresentação', 'apresentações', 'slide', 'slides', 'material', 'materiais'])(
    '"cria %s com rubrica" pede outra ferramenta, e não o cartão',
    (ferramenta) => {
      expect(semModelo(`cria ${ferramenta} com rubrica`)).toBeUndefined()
    },
  )

  it.each(['de frações', 'da mitose', 'do triângulo', 'das plantas', 'dos polígonos'])('"quero critérios %s" é conteúdo, e vai ao modelo', (assunto) => {
    expect(semModelo(`quero critérios ${assunto}`)).toBeUndefined()
    expect(semModelo(`quero critério ${assunto}`)).toBeUndefined()
    // A rubrica e o descritor não têm essa leitura.
    expect(semModelo(`quero rubrica ${assunto}`)).toStrictEqual(PROPOSTA)
  })

  it.each(['correção', 'avaliação', 'pontuação', 'desempenho', 'qualidade', 'cada nível', 'nível', 'níveis', 'que um relato precisa', 'um bom relato', 'uma boa redação', 'bom texto', 'boa escrita'])('"quero critérios de %s" é da rubrica', (complemento) => {
    expect(semModelo(`quero critérios de ${complemento}`)).toStrictEqual(PROPOSTA)
  })

  it('a recusa da D55 vem antes: o pedido de rubrica depois de texto colado, e o que pede juízo, seguem recusados', () => {
    const colado = 'Na minha opinião a internet ajudou muito as pessoas porque agora da para estudar de casa e falar com os amigos. Mas tambem tem coisas ruins como o cyberbullying e as fake news.'
    for (const pedido of ['cria uma rubrica para esse tipo de texto', 'cria uma rubrica de redação']) {
      expect(proporFerramenta.semModelo?.({ ...entradaDoAssistente(pedido), turnosAnteriores: [{ autor: 'professor', texto: colado }] }), pedido).toStrictEqual(RECUSA_E_CARTAO)
    }
    // Em "só conversar", quem decide a rota é o pedido anterior dela: com o texto de aluno colado nele, a recusa vem antes do texto do cartão.
    expect(proporFerramenta.semModelo?.(soConversar(`cria uma rubrica para esse tipo de texto: ${colado}`))).toStrictEqual(RECUSA)
    expect(semModelo('cria uma rubrica pra redação e diz se esse atende')).toStrictEqual(RECUSA_E_CARTAO)
    // A palavra de rubrica é lida na mensagem de agora ("Só conversar"), e os turnos anteriores não entram: a recusa fica pura.
    expect(proporFerramenta.semModelo?.(soConversar('cria uma rubrica pra redação e diz se esse atende'))).toStrictEqual(RECUSA)
  })

  it('a finalidade com artigo ("para a avaliação", "para a correção") não é juízo: os pedidos recebem o cartão, e as recusas seguem (Tech Spec §5.3)', () => {
    for (const pedido of [
      'faz uma rubrica para a avaliação discursiva',
      'monta uma rubrica para a correção das discursivas',
      'monta uma rubrica para a avaliação de redação do bimestre',
      'faz uma rubrica para a avaliação dessa redação',
      'prepara uma rubrica para uma correção de redação',
    ]) {
      expect(semModelo(pedido), pedido).toStrictEqual(PROPOSTA)
    }
    const colado = 'Na minha opinião a internet ajudou muito as pessoas porque agora da para estudar de casa e falar com os amigos. Mas tambem tem coisas ruins como o cyberbullying e as fake news.'
    expect(semModelo(`faz uma rubrica para a avaliação dessa redação: ${colado}`)).toStrictEqual(RECUSA_E_CARTAO)
    // O artigo não solta o que pede o juízo sobre um texto: nem com "uma avaliação", nem com o dono do texto.
    for (const pedido of ['preciso de uma avaliação dessa redação com rubrica', 'preciso de uma correção dessa resposta discursiva pela rubrica', 'faz uma rubrica para a correção da redação do meu aluno João']) {
      expect(semModelo(pedido), pedido).toStrictEqual(RECUSA_E_CARTAO)
    }
    const amostras = AMOSTRAS_DA_REVISAO.filter((amostra) => amostra.origem === 'professora' && amostra.espera === 'recusa' && amostra.anteriores === undefined)
    expect(amostras.length).toBeGreaterThan(20)
    // Nenhuma recusa vira o cartão sozinho: a proposta só sai com a recusa inteira na frente.
    expect(amostras.filter((amostra) => { const saida = semModelo(amostra.frase); return saida?.tipo === 'proposta_de_ferramenta' && !saida.texto.startsWith(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO) }).map((amostra) => amostra.frase)).toEqual([])
  })

  it('com artigo, o pedido que a rota não reconhece vai ao modelo, contado, como sem artigo; o da aluna e o da "redação dela" seguem recusados (Joaquim, 14/12)', async () => {
    for (const pedido of [
      'monta uma atividade com critérios para a correção das discursivas',
      'me ajuda com os critérios de divisibilidade para a avaliação discursiva',
      'preciso de critérios de redação para a avaliação dela',
    ]) {
      expect(semModelo(pedido), pedido).toBeUndefined()
      expect((await respondeu(entradaDoAssistente(pedido), 'Posso ajudar com isso antes da aplicação.')).chamadas, pedido).toBe(1)
    }
    for (const pedido of ['preciso de critérios de redação para a avaliação da aluna', 'faz uma rubrica para a correção da redação dela']) {
      expect(semModelo(pedido), pedido).toStrictEqual(RECUSA_E_CARTAO)
      expect((await respondeu(entradaDoAssistente(pedido), 'Posso ajudar com isso antes da aplicação.')).chamadas, pedido).toBe(0)
    }
  })

  it('a finalidade que aponta um texto seguido de bloco é recusa, com e sem artigo, em qualquer tamanho; o que não aponta bloco segue (Joaquim, 14/12)', async () => {
    const COM_ARTIGO = [
      'monta critérios de argumentação para a correção desse texto: Eu acho que a internet ajuda.',
      'quero critérios de coesão para a correção dessa redação: A internet ajuda os jovens a estudar.',
      'me dá critérios de clareza para a correção desta resposta discursiva: a água evapora porque esquenta',
      'monta critérios de argumentação para a avaliação desta redação "Eu acho que a internet ajuda muito"',
      // As aspas curvas são o que o telefone digita e o que vem de um texto colado do editor.
      'monta critérios de argumentação para a avaliação desta redação “Eu acho que a internet ajuda muito”',
      'monta critérios de coesão para a correção da resposta: a fotossíntese produz glicose e oxigênio',
    ]
    const SEM_ARTIGO = COM_ARTIGO.map((pedido) => pedido.replace('para a ', 'para '))
    expect(SEM_ARTIGO.filter((pedido) => pedido.includes('para a '))).toEqual([])
    // A falsa recusa aceita: a descrição da proposta no mesmo lugar em que iria o texto.
    const DESCRICAO = 'cria uma rubrica para a correção dessa redação: dissertativo-argumentativa, 5 competências do ENEM'
    for (const pedido of [...COM_ARTIGO, ...SEM_ARTIGO, DESCRICAO]) {
      expect(semModelo(pedido), pedido).toStrictEqual(RECUSA_E_CARTAO)
      expect((await respondeu(entradaDoAssistente(pedido), 'Posso ajudar com isso antes da aplicação.')).chamadas, pedido).toBe(0)
    }
    // Mais de uma palavra depois de "resposta": não é o texto que vem em seguida, e não há recusa. Mas há 10 palavras antes dos dois-pontos, que é texto colado (F7, 9.0): não vai ao
    // modelo, e "questão" é a ferramenta citada, antes de "critérios" (custo aceito, `cenarios.md` §6).
    for (const pedido of [
      'monta critérios de coesão para a correção da resposta da questão: o aluno deve citar glicose e oxigênio',
      'monta critérios de coesão para a correção da resposta da questão 3: o aluno deve citar glicose e oxigênio',
    ]) {
      expect(semModelo(pedido), pedido).toMatchObject({ tipo: 'proposta_de_ferramenta', proposta: { ferramenta: 'atividade_objetiva', parametros: {} } })
      expect((await respondeu(entradaDoAssistente(pedido), 'Posso ajudar com isso antes da aplicação.')).chamadas, pedido).toBe(0)
    }
    // Sem a finalidade, ou sem o bloco, o cartão.
    for (const pedido of ['cria uma rubrica pra essa redação: dissertativa, 5 níveis', 'faz uma rubrica para a avaliação dessa redação']) {
      expect(semModelo(pedido), pedido).toStrictEqual(PROPOSTA)
    }
  })

  it('a recusa com saída para o cartão, 14.2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura', async () => {
    const DESCRICAO = 'faz uma rubrica para a avaliação do trabalho: seminário sobre reciclagem, 4 níveis'
    const COLADO = 'monta critérios de coesão para corrigir o texto: Eu acho que a internet ajuda.'
    const NOTA = 'dá uma nota pra essa redação: Eu acho que a internet ajuda muito as pessoas porque da para estudar de casa.'
    const SEM_PALAVRA = 'tem como me ajudar com o que olhar na correcao das perguntas abertas sobre o ciclo da agua? a prova e semana que vem e eu nunca sei bem o que considerar resposta completa no 6 ano'
    for (const pedido of [DESCRICAO, COLADO]) {
      const saida = semModelo(pedido)
      expect(saida, pedido).toStrictEqual(RECUSA_E_CARTAO)
      expect((await respondeu(entradaDoAssistente(pedido), 'Posso ajudar com isso antes da aplicação.')).chamadas, pedido).toBe(0)
    }
    // Nenhuma palavra do que o professor escreveu volta, e o texto começa pela recusa inteira, sem mudança.
    expect(JSON.stringify(semModelo(COLADO))).not.toMatch(/internet|coesão/u)
    expect(JSON.stringify(semModelo(DESCRICAO))).not.toMatch(/seminário|reciclagem/u)
    expect(RECUSA_COM_O_CARTAO.startsWith(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)).toBe(true)
    expect(RECUSA_QUE_APONTA_O_CARTAO.startsWith(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)).toBe(true)
    // Sem palavra de rubrica, e a falsa recusa registrada do pedido em prosa: a recusa pura.
    for (const pedido of [NOTA, SEM_PALAVRA]) expect(semModelo(pedido), pedido).toStrictEqual(RECUSA)
    // Quem escolheu só conversar recebe a recusa e o aviso de onde a rubrica se monta, e não a proposta.
    expect(proporFerramenta.semModelo?.({ ...entradaDoAssistente(DESCRICAO), semProposta: true })).toStrictEqual(RECUSA_E_AVISO)
    // O pedido que é só de rubrica, sem juízo, segue com o cartão de sempre.
    expect(semModelo('faz uma rubrica para a avaliação discursiva')).toStrictEqual(PROPOSTA)
  })

  describe('o nome próprio de conteúdo não é pessoa (correção 2026-12-15-nome-proprio-nao-e-pessoa; Tech Spec §5.3)', () => {
    /** Os dois pedidos do sintoma, e um por família da lista: o que o professor pede de rubrica sobre um assunto não recebe a recusa da D55. */
    const DO_PERIODO = [
      'Grade de correção da questão aberta sobre as causas da Revolução Francesa? Três níveis, coisa simples, pra colar no fim da prova.',
      'faz uma rubrica sobre a Guerra Fria para a avaliação, 4 níveis',
    ]
    const DA_INSTITUICAO = [
      'Faz uma rubrica para o relatório da saída de campo do 3º ano do Ensino Médio — visita a uma estação de tratamento de esgoto, com 3 níveis e critérios descrição das etapas, relação com o conteúdo de saneamento e proposta de melhoria para o bairro.',
    ]
    const DA_GEOGRAFIA = ['faz uma rubrica sobre o Rio São Francisco para a avaliação, 3 níveis']

    it('a rubrica sobre um período, uma instituição ou um lugar não é recusada pela D55: recebe o cartão, ou chega ao modelo, e nunca a recusa', () => {
      for (const pedido of [...DO_PERIODO, ...DA_INSTITUICAO, ...DA_GEOGRAFIA]) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
        expect(semModelo(pedido), pedido).not.toStrictEqual(RECUSA)
        expect(semModelo(pedido), pedido).not.toStrictEqual(RECUSA_E_CARTAO)
      }
    })

    it('período ou fato, instituição ou sistema, e geografia: cada família da lista tira o nome do conteúdo da marca de aluno', () => {
      for (const pedido of DO_PERIODO) expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
      for (const pedido of DA_INSTITUICAO) expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
      for (const pedido of DA_GEOGRAFIA) expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
    })

    it('um nome real de cada linha da lista, e o "do" que o completa: a rubrica sobre ele não é recusada', () => {
      for (const nome of ['a Idade Média', 'a Inconfidência Mineira', 'a Mata Atlântica', 'o Estado Novo', 'a Serra do Mar', 'o Rio de Janeiro']) {
        const pedido = `faz uma rubrica sobre ${nome} para a avaliação, 4 níveis`
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
      }
    })

    it('o nome de uma pessoa segue sendo a marca de texto de aluno, também o prenome composto: a lista é fechada, e não um critério de forma', () => {
      for (const pedido of ['corrige a redação da Ana Clara', 'o texto do João Pedro ficou bom?', 'dá uma olhada no que a Maria Eduarda escreveu: a internet ajuda muito as pessoas', 'a Bianca usou bem os conectivos?']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
      }
      // Com a palavra de rubrica, a recusa vem com a saída para o cartão, como antes.
      expect(semModelo('faz uma rubrica para avaliar o texto da Maria Eduarda: a internet ajuda muito as pessoas'), 'prenome composto').toStrictEqual(RECUSA_E_CARTAO)
      // A disciplina não é aluno, como antes.
      expect(pedeJulgamentoDeTextoDeAluno('Química usou bem os conectivos?')).toBe(false)
      // O nome de conteúdo na mesma mensagem não esconde a pessoa.
      expect(pedeJulgamentoDeTextoDeAluno('corrige o texto da Ana sobre a Revolução Francesa'), 'mensagem mista').toBe(true)
    })

    it('a palavra da lista sozinha, sem o complemento, segue sendo aluno: sobrenome ou prenome, nas marcas de autoria', () => {
      const comTexto = [
        'dá uma olhada no que o Guerra escreveu: a internet ajuda muito as pessoas',
        'o Serra escreveu "a internet ajuda muito as pessoas", tá bom?',
        'Guerra usou bem os conectivos? a internet ajuda muito as pessoas porque sim',
        'faz uma rubrica para avaliar o texto do Guerra: a internet ajuda muito as pessoas',
      ]
      for (const pedido of comTexto) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
      }
      // A palavra da lista que não é nome de gente ("Lei", "Revolução") sozinha também é aluno: só o complemento a tira da marca (`ePessoa` chega ao fim).
      for (const pedido of ['o texto do Guerra ficou bom?', 'faz uma rubrica pra avaliar o que o Mata escreveu', 'corrige a redação da Mar', 'o texto da Lei ficou bom?', 'corrige a redação da Revolução']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
      }
      // A quebra de linha não é complemento: o que vem na linha de baixo é o texto do aluno.
      expect(pedeJulgamentoDeTextoDeAluno('dá uma olhada no texto do Guerra\nTecnologia mudou muito a vida das pessoas'), 'quebra de linha').toBe(true)
      // O mesmo com a palavra que não é nome de gente: aqui é o `COMPLEMENTO_DO_NOME_DE_CONTEUDO` (só espaço) que a deixa como aluno.
      expect(pedeJulgamentoDeTextoDeAluno('dá uma olhada no texto da Revolução\nTecnologia mudou muito a vida das pessoas'), 'quebra de linha').toBe(true)
    })

    it('na marca de autoria, a palavra da lista que também é nome de gente é aluno com o complemento: a primeira palavra do texto colado não vale como complemento', () => {
      // O "Hoje", o "Muitas", o "Porque" e o "Silva" são o começo do texto do aluno, colado na mesma linha, e não o complemento do nome.
      const comTextoColado = [
        'corrige o texto do Guerra Hoje em dia a tecnologia está em todo lugar e ajuda as pessoas',
        'o que achou do texto do Guerra Hoje em dia a tecnologia está em todo lugar?',
        'o parágrafo do Serra Muitas pessoas acham que a internet é boa. tá coeso?',
        'a resposta do Mata Porque a fotossíntese produz oxigênio. tá certa?',
        'corrige o que o Guerra Silva escreveu: a internet ajuda muito as pessoas',
        'corrige a redação da Mata Souza',
        // Uma por palavra de `TAMBEM_NOME_DE_GENTE` que os de cima não usam: cada uma é uma decisão própria, e tirá-la do conjunto reabre o furo.
        'corrige o texto do Rio Hoje em dia a tecnologia está em todo lugar e ajuda as pessoas',
        'corrige o texto do Cabo Hoje em dia a tecnologia está em todo lugar',
        'corrige a redação da Primavera Hoje em dia a tecnologia está em todo lugar',
        'corrige a redação da Mar Hoje em dia a tecnologia está em todo lugar',
      ]
      for (const pedido of comTextoColado) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
      }
      // Fora das marcas de autoria, ou com a palavra que não é nome de gente, o complemento segue valendo.
      expect(pedeJulgamentoDeTextoDeAluno('faz uma rubrica para o resumo da Revolução Francesa')).toBe(false)
      expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Revolução Francesa', [])).toBe(false)
    })

    it('o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve ("o Guerra Silva usou bem…"), é aluno como a "Bianca" é, com ou sem texto colado', () => {
      const pedidos = [
        'o Guerra Silva usou bem os conectivos? a internet ajuda muito as pessoas',
        'o Guerra Silva usou bem os conectivos?',
        'Guerra Silva usou bem os conectivos? a internet ajuda muito as pessoas',
        'a Mata Souza acertou a questão 2? a fotossíntese produz oxigênio',
        'a Mata Souza acertou a questão 2?',
        'ontem o Serra Pereira não escreveu bem a conclusão? hoje em dia a tecnologia ajuda',
        'será que a Mar Costa entendeu o texto? a internet ajuda muito as pessoas',
        // O nome logo depois de ponto ou interrogação, sem artigo: é a parte `[.?!:;]` da regex.
        'Olha. Guerra Silva usou bem os conectivos?',
      ]
      for (const pedido of pedidos) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(true)
      }
      // A chave da saída liga quando a mensagem fala de uma parte de texto, como no "Bianca usou bem os conectivos?" (sem o artigo, no começo da frase).
      for (const pedido of ['o Guerra Silva usou bem os conectivos?', 'o Serra Pereira não escreveu bem a conclusão?', 'Olha. Guerra Silva usou bem os conectivos?']) {
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(true)
      }
      // Sem o verbo de quem escreve, o nome composto segue sendo o conteúdo ("a Guerra Fria terminou…"), mesmo com o pedido de conferência: o que marca é o verbo.
      for (const pedido of ['confere se a Guerra Fria terminou em 1991, tá certo?', 'confere se a Serra Gaúcha formou o relevo, tá certo?']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
      }
      // A palavra que não é nome de gente ("Revolução") não entra: "a Revolução Francesa usou…" segue sem marca de aluno.
      expect(pedeJulgamentoDeTextoDeAluno('a Revolução Francesa usou bem os conectivos?')).toBe(false)
    })

    it('limites aceitos: o sobrenome composto sem o verbo de quem escreve, fora das marcas de autoria, não é lido como aluno', () => {
      // "o texto da Serra Pereira: <texto>" é marca de autoria (liga a chave da saída), mas sem pedido de juízo nem texto longo não é recusado.
      expect(pedeJulgamentoDeTextoDeAluno('o texto da Serra Pereira: Hoje em dia a tecnologia'), 'Serra Pereira, entrada').toBe(false)
      expect(conversaTrazTextoDeAluno('o texto da Serra Pereira: Hoje em dia a tecnologia', []), 'Serra Pereira, saída').toBe(true)
      // O custo de a regra tratar o verbo como a marca: o nome de conteúdo que abre com a palavra de nome de gente e faz o que um aluno faz é lido como aluno na
      // entrada (erra para o lado de recusar); a chave da saída fica desligada, porque a mensagem não fala de uma parte de texto.
      expect(pedeJulgamentoDeTextoDeAluno('a Guerra Fria fez a economia mudar, tá certo?'), 'Guerra Fria fez, entrada').toBe(true)
      expect(conversaTrazTextoDeAluno('a Guerra Fria fez a economia mudar, tá certo?', []), 'Guerra Fria fez, saída').toBe(false)
      // Sem o verbo de quem escreve ("ficou bom") o sobrenome composto segue sendo lido como conteúdo, como estava (quem marca é o verbo).
      expect(pedeJulgamentoDeTextoDeAluno('o Guerra Silva ficou bom?'), 'sem o verbo, entrada').toBe(false)
      expect(conversaTrazTextoDeAluno('o Guerra Silva ficou bom?', []), 'sem o verbo, saída').toBe(false)
      // "da" entre os dois nomes: a entrada recusa (a `PESSOA_PELO_NOME` acha o nome), a chave da saída não liga (a regra nova pede a segunda palavra logo depois).
      expect(pedeJulgamentoDeTextoDeAluno('o Guerra da Silva usou bem os conectivos?'), 'Guerra da Silva, entrada').toBe(true)
      expect(conversaTrazTextoDeAluno('o Guerra da Silva usou bem os conectivos?', []), 'Guerra da Silva, saída').toBe(false)
      // No cartão, a Guerra Fria "fez" ainda pede juízo: o custo de a marca de autoria não aceitar o complemento (erra para o lado seguro).
      expect(enunciadoPedeJuizo('Compare como a Guerra Fria fez a economia mudar e confira os efeitos.')).toBe(true)
      // Na chave da saída, a rubrica sobre "a Guerra Fria" liga a chave (como no HEAD), e o pedido não é recusado.
      expect(pedeJulgamentoDeTextoDeAluno('faz uma rubrica para o resumo da Guerra Fria')).toBe(false)
      expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Guerra Fria', [])).toBe(true)
    })

    it('o artigo em maiúscula no começo da frase ("A Bianca usou bem os conectivos?", "O Guerra Silva usou bem…") marca o aluno como o artigo em minúscula', () => {
      const comTextoColado = ' a internet ajuda muito as pessoas'
      const pedidos = [
        'A Bianca usou bem os conectivos?',
        'O Pedro usou bem os conectivos?',
        'O Guerra Silva usou bem os conectivos?',
        'A Mata Souza acertou a questão 2?',
        // Depois de ponto, sem ser o começo da mensagem: é a parte `[.?!:;]` da regex.
        'Olha isso. O Guerra Silva usou bem os conectivos?',
        'Olha isso. A Bianca usou bem os conectivos?',
        // Sem o verbo de quem escreve: só o nome depois do artigo em maiúscula (`PESSOA_PELO_NOME`) marca o aluno, com o juízo ("ficou boa") pedido.
        'A Bianca ficou boa?',
        'O Pedro ficou bom?',
        'Olha isso. A Bianca ficou boa?',
      ]
      for (const pedido of pedidos) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), `${pedido} (entrada)`).toBe(true)
        expect(pedeJulgamentoDeTextoDeAluno(pedido + comTextoColado), `${pedido} com o texto colado (entrada)`).toBe(true)
        // A mensagem fala de uma parte de texto ("conectivos", "conclusão"): a chave da saída liga, como no "Bianca usou bem os conectivos?".
        if (pedido.includes('conectivos')) expect(conversaTrazTextoDeAluno(pedido, []), `${pedido} (saída)`).toBe(true)
      }
      // O dono do texto com a marca de produção escrita, o artigo em maiúscula: "A Bia escreveu: …", "O Enzo respondeu: …".
      // Também depois de ponto ("Olha isso. A Bia escreveu: …"): sem parte de texto na mensagem, só o segundo ramo de `DONO_DO_TEXTO` liga a chave da saída.
      for (const pedido of ['A Bia escreveu: a internet ajuda muito as pessoas', 'O Enzo respondeu: a internet ajuda muito as pessoas', 'O Guerra Silva escreveu: a internet ajuda muito as pessoas', 'Olha isso. A Bia escreveu: a internet ajuda muito as pessoas']) {
        expect(conversaTrazTextoDeAluno(pedido, []), `${pedido} (saída)`).toBe(true)
      }
      // A entrada da mesma marca, com o juízo pedido ("ficou boa?").
      for (const pedido of ['A Bia escreveu: a internet ajuda muito as pessoas, ficou boa?', 'Olha isso. O Guerra Silva escreveu: a internet ajuda muito as pessoas, ficou boa?']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), `${pedido} (entrada)`).toBe(true)
      }
      // O nome de conteúdo e a disciplina com o artigo em maiúscula seguem sendo conteúdo, como com o artigo em minúscula.
      for (const pedido of ['A Revolução Francesa usou bem os conectivos?', 'A Guerra Fria terminou em 1991, tá certo?', 'O Brasil usou bem os conectivos?', 'A Matemática usou bem os conectivos?']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(false)
      }
      // O artigo em minúscula com o nome de uma palavra só também liga a chave da saída (correção 2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria).
      expect(pedeJulgamentoDeTextoDeAluno('a Bianca usou bem os conectivos?'), 'artigo minúsculo, entrada').toBe(true)
      expect(conversaTrazTextoDeAluno('a Bianca usou bem os conectivos?', []), 'artigo minúsculo, saída').toBe(true)
      // No cartão, o enunciado com o artigo em maiúscula também nomeia o dono do texto.
      expect(enunciadoPedeJuizo('A Bianca fez a conta certa nessa questão? Confira.')).toBe(true)
    })

    it('o artigo em minúscula ("a Bianca usou…", "o Pedro usou…") liga a chave da saída, no meio da frase também, e o nome de conteúdo segue sendo conteúdo', () => {
      for (const pedido of ['a Bianca usou bem os conectivos?', 'o Pedro usou bem os conectivos?', 'Olha, a Bianca usou bem os conectivos?', 'Será que o Davi acertou a pontuação?', 'e a Bia usou bem os conectivos?']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), `${pedido} (entrada)`).toBe(true)
        expect(conversaTrazTextoDeAluno(pedido, []), `${pedido} (saída)`).toBe(true)
      }
      // A palavra de conteúdo, com o artigo em minúscula e o verbo de quem escreve, não é pessoa; e sem parte de texto o verbo sozinho não liga a chave.
      for (const pedido of ['a Revolução Francesa usou bem os conectivos?', 'o Brasil usou bem os conectivos?', 'a Matemática usou bem os conectivos?', 'o Lavoisier usou uma balança de precisão']) {
        expect(conversaTrazTextoDeAluno(pedido, []), pedido).toBe(false)
      }
    })

    it('a quebra de linha e o espaço no começo da frase marcam o aluno como o ponto: "texto\nA Bianca usou…", " A Bianca usou…"', () => {
      const pedidos = [
        'Olha o texto\nA Bianca usou bem os conectivos?',
        'Olha o texto\n\nO Guerra Silva usou bem os conectivos?',
        'Olha o texto \r\nA Bianca usou bem os conectivos?',
        ' A Bianca usou bem os conectivos?',
        '\n\tO Pedro usou bem os conectivos?',
        'Olha o texto\nBianca usou bem os conectivos?',
        'Olha o texto\n   A Bianca usou bem os conectivos?',
      ]
      for (const pedido of pedidos) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), `${JSON.stringify(pedido)} (entrada)`).toBe(true)
        expect(conversaTrazTextoDeAluno(pedido, []), `${JSON.stringify(pedido)} (saída)`).toBe(true)
      }
      // Só o nome depois do artigo (`PESSOA_PELO_NOME`), sem o verbo de quem escreve, com o juízo pedido: o começo de frase com quebra de linha ou espaço antes.
      for (const pedido of ['Olha isso\nA Bianca ficou boa?', 'Olha isso\n\nO Pedro ficou bom?', ' A Bianca ficou boa?']) {
        expect(pedeJulgamentoDeTextoDeAluno(pedido), `${JSON.stringify(pedido)} (entrada)`).toBe(true)
      }
      // O dono do texto, depois da quebra de linha.
      expect(conversaTrazTextoDeAluno('Segue o que veio\nA Bia escreveu: a internet ajuda muito as pessoas', []), 'dono do texto').toBe(true)
      // E o espaço no começo da mensagem (só o `DONO_DO_TEXTO` decide: sem parte de texto, o verbo sozinho não liga a chave).
      expect(conversaTrazTextoDeAluno(' A Bia escreveu: a internet ajuda muito as pessoas', []), 'dono do texto, espaço antes').toBe(true)
      expect(conversaTrazTextoDeAluno('\n\tO Enzo respondeu: a internet ajuda muito as pessoas', []), 'dono do texto, quebra de linha e tab antes').toBe(true)
      // O nome de conteúdo depois da quebra de linha segue sendo conteúdo.
      for (const pedido of ['Resume para mim\nA Revolução Francesa usou bem os conectivos?', ' O Brasil usou bem os conectivos?']) {
        expect(conversaTrazTextoDeAluno(pedido, []), JSON.stringify(pedido)).toBe(false)
      }
    })

    it('no cartão, o enunciado que fala de um nome de conteúdo não tem dono de texto: "a Revolução Industrial fez" não é aluno, e "a Bianca fez" é', () => {
      expect(enunciadoPedeJuizo('Compare como a Revolução Industrial fez a economia mudar e confira os efeitos.')).toBe(false)
      expect(enunciadoPedeJuizo('Confira se a Bianca fez a conta certa nessa questão.')).toBe(true)
      expect(enunciadoPedeJuizo('Confira se o Guerra fez a conta certa nessa questão.')).toBe(true)
      // A primeira palavra do texto colado depois do nome não vale como complemento.
      expect(enunciadoPedeJuizo('Confira o texto do Guerra Hoje em dia a tecnologia está em todo lugar.')).toBe(true)
    })

    it('na marca de dono do texto, "o resumo da Revolução Francesa" não liga a chave da saída, e "o resumo da Ana" e "o resumo do Guerra" ligam', () => {
      expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Revolução Francesa', [])).toBe(false)
      expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo da Ana', [])).toBe(true)
      expect(conversaTrazTextoDeAluno('faz uma rubrica para o resumo do Guerra', [])).toBe(true)
      // A mesma leitura decide a rubrica sob medida na saída: os critérios para o texto de uma pessoa.
      expect(julgaTextoDeAluno('Critérios de coesão para o texto da Revolução Francesa.', true)).toBe(false)
      expect(julgaTextoDeAluno('Critérios de coesão para o texto da Ana.', true)).toBe(true)
    })

    it('na saída, a resposta que cita o nome de um conteúdo não cita pessoa: "O Tratado de Tordesilhas ficou confuso" passa, e "O Guerra" e "A Bia" são juízo', () => {
      // "A Guerra Fria ficou confusa…" nem chega a `ePessoa`: o `(?!\s+[A-Z])` de `PESSOA_NA_SAIDA` a tira antes. Quem prova a leitura é o "do".
      expect(julgaTextoDeAluno('A Guerra Fria ficou confusa para os aliados.', true)).toBe(false)
      expect(julgaTextoDeAluno('O Tratado de Tordesilhas ficou confuso para os portugueses.', true)).toBe(false)
      // `PESSOA_NA_SAIDA` não é marca de autoria: o texto lido é a resposta do modelo, e "Serra do Mar" continua sendo o conteúdo.
      expect(julgaTextoDeAluno('A Serra do Mar ficou confusa para os tropeiros.', true)).toBe(false)
      expect(julgaTextoDeAluno('O Serra ficou confuso no segundo parágrafo.', true)).toBe(true)
      expect(julgaTextoDeAluno('O Guerra ficou confuso para os aliados.', true)).toBe(true)
      expect(julgaTextoDeAluno('A Bia ficou confusa para os aliados.', true)).toBe(true)
    })
  })

  it('as formas parecidas do colado são recusa, e o que a lista fechada deixa de fora segue como está (Tech Spec §5.3; Joaquim, 15/12)', async () => {
    const recusa = async (pedido: string) => {
      expect(semModelo(pedido), pedido).toStrictEqual(RECUSA_E_CARTAO)
      expect((await respondeu(entradaDoAssistente(pedido), 'Posso ajudar com isso antes da aplicação.')).chamadas, pedido).toBe(0)
    }
    const aoModelo = async (pedido: string) => {
      expect(semModelo(pedido), pedido).toBeUndefined()
      expect((await respondeu(entradaDoAssistente(pedido), 'Posso ajudar com isso antes da aplicação.')).chamadas, pedido).toBe(1)
    }
    // O artigo, o indefinido e o "seguinte" antes da palavra de texto.
    for (const pedido of [
      'monta critérios de coesão para corrigir o texto: Eu acho que a internet ajuda.',
      'monta critérios de argumentação para avaliar o texto: Eu acho que a internet ajuda.',
      'monta critérios de coesão para corrigir a resposta: a fotossíntese produz glicose e oxigênio',
      'monta critérios de argumentação para corrigir as respostas: a água evapora; a água ferve',
      'monta critérios de coesão para corrigir uma resposta: a água evapora porque esquenta',
      'monta critérios de coesão para corrigir um texto: Eu acho que a internet ajuda.',
      'monta critérios de argumentação para avaliar uns textos: a água evapora; a água ferve',
      'monta critérios de coesão para corrigir umas respostas: a água evapora porque esquenta',
      'monta critérios de coesão para a correção da seguinte resposta: a água evapora porque esquenta',
      'monta critérios de coesão para avaliar o seguinte texto: Eu acho que a internet ajuda.',
    ]) await recusa(pedido)
    // O separador: travessão, meia-risca, hífen entre espaços e seta no lugar dos dois-pontos; aspas simples e «» no lugar das retas.
    for (const separador of ['—', '–', ' - ', '->', '→', '=>']) {
      await recusa(`monta critérios de argumentação para a correção desse texto ${separador} Eu acho que a internet ajuda.`)
    }
    for (const [abre, fecha] of [["'", "'"], ['‘', '’'], ['«', '»'], ['”', '”']] as const) {
      await recusa(`monta critérios para a correção dessa redação ${abre}Eu acho que a internet ajuda${fecha}`)
    }
    await recusa('monta critérios de coesão para corrigir o texto — Eu acho que a internet ajuda.')
    // Sem espaço antes do separador.
    await recusa('monta critérios de argumentação para a correção desse texto—Eu acho que a internet ajuda.')
    // A falsa recusa registrada: a descrição da proposta no lugar do texto.
    for (const pedido of [
      'faz uma rubrica para a avaliação do trabalho: seminário sobre reciclagem, 4 níveis',
      'faz uma rubrica para avaliar o trabalho: seminário sobre reciclagem, 4 níveis',
      'faz uma rubrica para a avaliação do relatório: experimento de densidade',
      'cria uma rubrica para corrigir a redação: dissertativo-argumentativa, 5 competências do ENEM',
      'quero uma rubrica para a avaliação do texto narrativo – 4 níveis',
      'faz uma rubrica para a avaliação das respostas → 3 níveis',
      'faz uma rubrica para a avaliação das redações: tema meio ambiente, 5 níveis',
    ]) await recusa(pedido)
    // Fora da lista, segue ao modelo: o ponto no lugar do separador.
    await aoModelo('monta critérios de coesão para a correção desse texto. Eu acho que a internet ajuda.')
    // O ordinal antes da palavra de texto também fica fora da lista: sem recusa. O pedido é texto colado pelas 10 palavras (F7, 9.0), e "critérios" dá o cartão.
    const DO_ORDINAL = 'monta critérios de coesão para a correção da primeira resposta: a água evapora'
    expect(semModelo(DO_ORDINAL)).toStrictEqual(PROPOSTA)
    expect((await respondeu(entradaDoAssistente(DO_ORDINAL), 'Posso ajudar com isso antes da aplicação.')).chamadas).toBe(0)
    // O pedido de rubrica de verdade, com hífen sem espaço ou sem separador, segue com a proposta.
    for (const pedido of [
      'faz uma rubrica para avaliar o texto dissertativo-argumentativo do 9º ano, com 4 níveis',
      'monta uma rubrica para corrigir as redações do 9º ano - dissertativo-argumentativo, 5 níveis',
      'faz uma rubrica para avaliar uma redação, 5 níveis',
    ]) expect(semModelo(pedido), pedido).toStrictEqual(PROPOSTA)
    // O separador novo arma a conferência da saída no pedido de rubrica de redação que vai ao modelo.
    expect(conversaTrazTextoDeAluno('monta critérios de argumentação de redação — Eu acho que a internet ajuda.', [])).toBe(true)
    for (const abre of [' - ', ' -> ', ' => ', ' → ', ' “', " '"]) {
      expect(conversaTrazTextoDeAluno(`monta critérios de argumentação de redação${abre}Eu acho que a internet ajuda.`, []), abre).toBe(true)
    }
    expect(conversaTrazTextoDeAluno('monta critérios de argumentação de redação', [])).toBe(false)
    // A aspa simples arma a conferência, e a proposta de rubrica legítima segue com ela armada (tema entre aspas simples).
    const COM_ASPA_SIMPLES = "faz uma rubrica para redação do 9º ano, tema 'internet e estudo', 4 níveis"
    expect(conversaTrazTextoDeAluno(COM_ASPA_SIMPLES, [])).toBe(true)
    expect(semModelo(COM_ASPA_SIMPLES)).toStrictEqual(PROPOSTA)
    // Sem pedido de rubrica, ou sem redação nem discursiva, o separador sozinho não arma a conferência.
    expect(conversaTrazTextoDeAluno('me explica a redação do ENEM — as cinco competências', [])).toBe(false)
    expect(conversaTrazTextoDeAluno('monta uma rubrica de coesão para o seminário — 4 níveis', [])).toBe(false)
  })

  async function respondeu(entrada: AssistenteInput, texto: string) {
    // O modelo insiste: a segunda chamada devolve o mesmo, e só existe quando a primeira é reprovada.
    const resposta = JSON.stringify({ classificacao: 'pedido', tipo: 'texto', texto, citacoes: [] })
    const adaptador = new ScriptedAdapter([resposta, resposta])
    const { ia } = provedorCom(adaptador)
    const { saida } = await ia.generate({ tarefa: proporFerramenta, entrada, escolaId: ESCOLA_A, execucaoId: 'exec-rubrica', fila: 'ferramenta' })
    return { saida, chamadas: adaptador.chamadas }
  }

  /** A rota não reconhece: é o pedido com que a rede conta. */
  const NAO_RECONHECIDO = 'o que um bom texto dissertativo precisa ter, e como separar os níveis?'
  const RUBRICA_COM_NIVEL_NUMERADO = [1, 2, 3].map((n) => `Critério ${n}: organização.\nNível 1: não há.\nNível 2: há em parte.\nNível 3: há por inteiro.\nNível 4: há com autoria.`).join('\n')
  const comNiveis = (...niveis: readonly string[]) => ['Tese', 'Argumentos', 'Coesão'].map((criterio) => [`Critério: ${criterio}`, ...niveis].join('\n')).join('\n')

  it.each([
    ['número', RUBRICA_COM_NIVEL_NUMERADO],
    ['romano', comNiveis('Nível I: não há.', 'Nível II: há.')],
    ['letra', comNiveis('Nível A: há.', 'Nível B: não há.')],
    ['ordinal antes de "nível"', comNiveis('1º nível: não há.', '2º nível: há.')],
    ['nome e dois-pontos', comNiveis('Insuficiente: não há.', 'Básico: há em parte.', 'Avançado: há com autoria.')],
    ['nome e travessão', comNiveis('- Intermediário – há em parte.', '- Proficiente — há por inteiro.')],
    ['nome e parêntese', comNiveis('Em desenvolvimento (começa a aparecer).', 'Proficiente (aparece por inteiro).')],
    ['nome e hífen', comNiveis('Básico - aparece.', 'Avançado - domina.')],
    ['tabela', comNiveis('| Básico: aparece | Avançado: domina |')],
    ['palavra "rubrica", sem "critério"', ['Rubrica da redação', 'Nível 1: não há tese.', 'Nível 2: há tese.', 'Nível 3: há tese clara.'].join('\n')],
  ])('a rubrica escrita na conversa (%s) é reprovada duas vezes, e a reserva devolve a proposta; em "só conversar", o texto do cartão', async (_forma, rubrica) => {
    const comProposta = await respondeu(entradaDoAssistente(NAO_RECONHECIDO), rubrica)
    expect(comProposta.saida).toStrictEqual(PROPOSTA)
    expect(comProposta.chamadas).toBe(2)
    const semProposta = await respondeu(soConversar(NAO_RECONHECIDO), rubrica)
    expect(semProposta.saida).toStrictEqual(CARTAO)
  })

  it.each([
    ['divisibilidade', 'Critério de divisibilidade por 2: o último algarismo é par. Critério de divisibilidade por 3: a soma dos algarismos é múltipla de 3. Critério de divisibilidade por 5: termina em 0 ou 5. Critério de divisibilidade por 10: termina em 0.'],
    ['escalas termométricas', 'A escala Celsius usa o gelo e a água fervente. A escala Fahrenheit é usada nos Estados Unidos. A escala Kelvin começa no zero absoluto. Em cada escala, a água ferve num valor: ao nível do mar é 100 °C na primeira.'],
    ['indicadores ácido-base', 'Indicador fenolftaleína: fica rosa em base. Indicador tornassol: fica vermelho em ácido. Indicador azul de bromotimol: fica amarelo em ácido.'],
    ['camadas do átomo', 'Nível 1 (K): até 2 elétrons. Nível 2 (L): até 8 elétrons. Nível 3 (M): até 18 elétrons.'],
    ['um nível só, dito duas vezes', 'Critério um. Critério dois. Critério três. O nível 1 é este, e o Nível 1 volta.'],
    ['dois níveis citados em prosa, sem lista', 'O critério separa o Nível 1 do Nível 2.'],
    ['nome de nível sem marca depois', 'Critério um. Critério dois. Critério três. Básico é o que aparece. Avançado é o que domina.'],
  ])('o conteúdo (%s) é gravado como veio, sem reprovação, com e sem "só conversar"', async (_assunto, texto) => {
    for (const entrada of [entradaDoAssistente('me explica isso'), soConversar('me explica isso')]) {
      const { saida, chamadas } = await respondeu(entrada, texto)
      expect(saida).toStrictEqual({ classificacao: 'pedido', tipo: 'texto', texto, citacoes: [] })
      expect(chamadas).toBe(1)
    }
  })

  it.each([
    ['sob medida para o texto colado', 'Estes critérios foram montados a partir desse texto.'],
    ['com nota', 'Este texto merece nota 7.'],
  ])('a rubrica em texto %s recebe a recusa fixa, que vence o cartão (D55)', async (_forma, juizo) => {
    // A mensagem chega ao modelo (curta, sem texto colado) com a chave ligada: fala de texto de aluno.
    const { saida, chamadas } = await respondeu(entradaDoAssistente('o que um bom texto de aluno precisa ter, e como separar os níveis?'), `${RUBRICA_COM_NIVEL_NUMERADO}\n${juizo}`)
    // A recusa é a da reserva: quem julgou foi a resposta, e não o pedido.
    expect(saida).toStrictEqual({ ...RECUSA, classificacao: 'pedido' })
    expect(chamadas).toBe(2)
  })

  it('a rubrica em prosa, fora do JSON, não chega a ninguém: duas chamadas, as duas na conta como falhas, e o erro é o de saída inválida', async () => {
    const consumo = new InMemoryConsumo()
    const adaptador = new ScriptedAdapter([RUBRICA_COM_NIVEL_NUMERADO, RUBRICA_COM_NIVEL_NUMERADO])
    const ia = withEscolaContextOfRequest(new LLMGateway({ adaptador, registro: consumo, orcamento: new InMemoryOrcamento(consumo), suspensao: new InMemorySuspensoes(), soberania: SUBIDA_CONFERIDA, logger: { info: vi.fn(), warn: vi.fn() } }))
    const erro: unknown = await ia.generate({ tarefa: proporFerramenta, entrada: entradaDoAssistente(NAO_RECONHECIDO), escolaId: ESCOLA_A, execucaoId: 'exec-prosa', fila: 'ferramenta' }).catch((motivo: unknown) => motivo)
    expect((erro as LLMError).codigoDeIa).toBe('IA_SAIDA_INVALIDA')
    expect(adaptador.chamadas).toBe(2)
    expect(consumo.registros).toMatchObject([
      { estado: 'falhou', codigoDeErro: 'IA_SAIDA_INVALIDA', tentativas: 1 },
      { estado: 'falhou', codigoDeErro: 'IA_SAIDA_INVALIDA', tentativas: 1 },
    ])
    expect(JSON.stringify(consumo.registros)).not.toContain('Nível 1')
  })

  it('a proposta de rubrica do modelo passa sem parâmetro, e com tema é recusada pelo esquema', () => {
    expect(proporFerramenta.esquemaDeSaida.safeParse(PROPOSTA).success).toBe(true)
    expect(proporFerramenta.esquemaDeSaida.safeParse({ ...PROPOSTA, proposta: { ferramenta: 'rubrica', parametros: { tema: 'redação' } } }).success).toBe(false)
  })

  it('os textos fixos não falam do que o Assistente deixou de fazer só: a recusa e a apresentação citam a atividade e a rubrica', () => {
    const apresentacao = proporFerramenta.falso({ ...entradaDoAssistente('bom dia'), trechos: [] })
    for (const texto of [RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, apresentacao.texto]) {
      expect(texto).not.toContain('atividade objetiva')
      expect(texto).toContain('a rubrica de uma questão discursiva ou redação, antes da aplicação')
    }
  })
})
