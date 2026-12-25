import { AMOSTRAS_DA_REVISAO, PEDIDOS_DE_RUBRICA_DO_ACHADO, TEXTO_CURTO_DE_ALUNO } from '../__fixtures__/assistente-review-samples.js'
import { withEscolaContextOfRequest } from '../__fixtures__/escola-context.js'
import { entradaDeRubrica, entradaDeAtividade, entradaDoAssistente, ESCOLA_A } from '../__fixtures__/inputs.js'
import { ScriptedAdapter } from '../__fixtures__/scripted-adapter.js'
import type { Rubrica } from '@educa/shared'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { InMemoryConsumo, InMemoryOrcamento } from '../consumo.js'
import { LLMError } from '../errors.js'
import { LLMGateway } from '../llm-gateway.js'
import { InMemorySuspensoes } from '../suspensao.js'
import type { TaskDefinition } from '../task.js'
import { TASK_CATALOG } from './index.js'
import type { RubricaInput } from './gerar-rubrica.js'
import { conversaTrazTextoDeAluno, enunciadoPedeJuizo, pedeJulgamentoDeTextoDeAluno } from '../../conformidade/d55.js'

const tarefa = TASK_CATALOG.gerar_rubrica
/** A conferência de uma tarefa que a tem: a que perde a `conferir` quebra aqui, em vez de passar sem problema nenhum. */
function conferirDa<Entrada, Saida>(alvo: Pick<TaskDefinition<Entrada, Saida>, 'conferir'>, entrada: Entrada, saida: Saida): readonly string[] {
  if (alvo.conferir === undefined) throw new Error('a tarefa do caso perdeu a conferência')
  return alvo.conferir(entrada, saida)
}
const conferir = (entrada: RubricaInput, saida: Rubrica): readonly string[] => conferirDa(tarefa, entrada, saida)

/** A rubrica que passa: a do adaptador falso, 3 critérios × os níveis pedidos. */
const boa = (entrada: RubricaInput = entradaDeRubrica()): Rubrica => tarefa.falso(entrada)

/** A rubrica boa com um campo de um nível trocado: o único defeito do caso é o que o teste escreveu. */
function com(entrada: RubricaInput, campo: 'nome' | 'descricao', texto: string, nivel = 1): Rubrica {
  const saida = boa(entrada)
  const alvo = saida.criterios[0]?.niveis[nivel]
  if (alvo === undefined) throw new Error('a rubrica do falso perdeu o nível do caso')
  alvo[campo] = texto
  return saida
}

const DO_TEXTO_DE_ALUNO = 'A rubrica fala de um texto de aluno. Escreva-a em geral, para o tipo de texto, sem apontar texto nenhum nem citar pessoa.'
/** O enunciado com texto colado, sem pedido de julgamento: arma a segunda chave (§7b). */
const ARMADO = `Rubrica para esta redação: ${TEXTO_CURTO_DE_ALUNO}`
const armada = (ajuste: Partial<RubricaInput> = {}): RubricaInput => ({ ...entradaDeRubrica(), enunciado: ARMADO, ...ajuste })

describe('gerar_rubrica: nota e pontos nos níveis (§7b)', () => {
  const frase = 'O texto apresenta a tese e vale 120 pontos, numa escala de 0 a 200.'

  it('"120 pontos" e "de 0 a 200" passam no cartão, e a mesma frase é reprovada na conversa e na rubrica da atividade', () => {
    expect(conferir(entradaDeRubrica(), com(entradaDeRubrica(), 'descricao', frase))).toEqual([])

    const conversa = conferirDa(TASK_CATALOG.propor_ferramenta, entradaDoAssistente(), { classificacao: 'pedido', tipo: 'texto', texto: frase, citacoes: [] })
    expect(conversa).toEqual([expect.stringContaining('atribui nota, conceito ou pontuação')])

    const atividade = { ...entradaDeAtividade(), quantidade: 1, discursivas: 1 }
    const gerada = TASK_CATALOG.gerar_atividade_objetiva.falso(atividade)
    const nivel = gerada.discursivas?.[0]?.rubrica.criterios[0]?.niveis[0]
    if (nivel === undefined) throw new Error('o falso da atividade deveria trazer a discursiva')
    expect(conferirDa(TASK_CATALOG.gerar_atividade_objetiva, atividade, gerada)).toEqual([])
    const comNota = structuredClone(gerada)
    Object.assign(comNota.discursivas?.[0]?.rubrica.criterios[0]?.niveis[0] ?? {}, { descricao: frase })
    expect(conferirDa(TASK_CATALOG.gerar_atividade_objetiva, atividade, comNota)).toEqual([expect.stringContaining('não tem nota, pontos nem conceito')])
  })

  it('os quatro pedidos do achado, postos no enunciado com os níveis numéricos do 4º, saem sem reprovação', () => {
    for (const enunciado of PEDIDOS_DE_RUBRICA_DO_ACHADO) {
      const entrada: RubricaInput = { ...entradaDeRubrica(), formato: 'redacao', genero: 'dissertativo-argumentativo', enunciado, niveis: 6, rotulosDosNiveis: ['0', '40', '80', '120', '160', '200'] }
      expect(conferir(entrada, boa(entrada))).toEqual([])
    }
    // Com a chave armada, o valor do nível dito sem trabalho apontado segue passando (§7b; Joaquim, 12/12).
    const comValor: RubricaInput = armada({ formato: 'redacao', genero: 'dissertativo-argumentativo', niveis: 6, rotulosDosNiveis: ['0', '40', '80', '120', '160', '200'] })
    expect(conferir(comValor, com(comValor, 'descricao', 'O texto apresenta a tese e vale 120 pontos, numa escala de 0 a 200.'))).toEqual([])
  })
})

describe('gerar_rubrica: a contagem e os nomes do professor (§8)', () => {
  const CONTAGEM = 'Cada critério tem exatamente 4 níveis.'
  const CRITERIOS = 'Use exatamente os nomes de critério que vieram nos dados, copiados, na mesma ordem.'
  const NIVEIS = 'Use exatamente os nomes de nível que vieram nos dados, copiados, na mesma ordem.'
  const comNomes = (): RubricaInput => ({ ...entradaDeRubrica(), criterios: ['Tese', 'Coesão'], rotulosDosNiveis: ['Inicial', 'Básico', 'Bom', 'Pleno'] })

  it('um critério com 3 níveis, quando se pediram 4', () => {
    const saida = boa()
    saida.criterios[1]?.niveis.pop()
    expect(conferir(entradaDeRubrica(), saida)).toEqual([CONTAGEM])
  })

  it.each([
    ['fora de ordem', (saida: Rubrica) => void saida.criterios.reverse()],
    ['trocado', (saida: Rubrica) => void Object.assign(saida.criterios[0] ?? {}, { nome: 'Tese central' })],
    ['a mais', (saida: Rubrica) => void saida.criterios.push({ ...structuredClone(saida.criterios[0] as Rubrica['criterios'][number]), nome: 'Ortografia' })],
    ['a menos', (saida: Rubrica) => void saida.criterios.pop()],
  ])('o nome de critério %s reprova', (_caso, estragar) => {
    const saida = boa(comNomes())
    expect(conferir(comNomes(), saida)).toEqual([])
    estragar(saida)
    expect(conferir(comNomes(), saida)).toEqual([CRITERIOS])
  })

  it('o nome de nível fora de ordem reprova, e o literal passa', () => {
    const saida = boa(comNomes())
    expect(saida.criterios[0]?.niveis.map((nivel) => nivel.nome)).toEqual(['Inicial', 'Básico', 'Bom', 'Pleno'])
    expect(conferir(comNomes(), saida)).toEqual([])
    saida.criterios[1]?.niveis.reverse()
    expect(conferir(comNomes(), saida)).toEqual([NIVEIS])
  })

  it.each([
    ['dois critérios com o mesmo nome', (saida: Rubrica) => void Object.assign(saida.criterios[1] ?? {}, { nome: saida.criterios[0]?.nome }), 'dois critérios'],
    ['dois níveis com o mesmo nome', (saida: Rubrica) => void Object.assign(saida.criterios[0]?.niveis[1] ?? {}, { nome: 'Inicial' }), 'dois níveis do mesmo critério têm o mesmo nome'],
    ['dois níveis com a mesma descrição', (saida: Rubrica) => void Object.assign(saida.criterios[0]?.niveis[1] ?? {}, { descricao: saida.criterios[0]?.niveis[0]?.descricao }), 'a mesma descrição'],
  ])('%s reprova', (_caso, estragar, razao) => {
    const saida = boa()
    estragar(saida)
    expect(conferir(entradaDeRubrica(), saida)).toEqual([expect.stringContaining(razao)])
  })

  it('o nome ou a descrição vazios não passam no esquema', () => {
    for (const campo of ['nome', 'descricao'] as const) expect(tarefa.esquemaDeSaida.safeParse(com(entradaDeRubrica(), campo, '  ')).success).toBe(false)
  })

  it.each(['O texto demonstra esforço na explicação.', 'O texto é caprichado.'])('a descrição "%s" fala de quem escreveu e reprova', (descricao) => {
    expect(conferir(entradaDeRubrica(), com(entradaDeRubrica(), 'descricao', descricao))).toEqual([expect.stringContaining('nem preguiça de quem escreveu')])
  })

  it.each(['O texto descreve o comportamento do gás.', 'O texto mostra atenção às regras de acentuação.'])('a descrição "%s" fala do conteúdo e passa', (descricao) => {
    expect(conferir(entradaDeRubrica(), com(entradaDeRubrica(), 'descricao', descricao))).toEqual([])
  })

  it('a palavra da lista no nome de critério ou de nível que o professor deu passa; na descrição, que é do modelo, reprova', () => {
    const entrada: RubricaInput = { ...entradaDeRubrica(), criterios: ['Força de esforço'], rotulosDosNiveis: ['Capricho 1', 'Capricho 2', 'Capricho 3', 'Capricho 4'] }
    const saida = boa(entrada)
    expect(conferir(entrada, saida)).toEqual([])
    Object.assign(saida.criterios[0]?.niveis[0] ?? {}, { descricao: 'O texto mostra pouco esforço.' })
    expect(conferir(entrada, saida)).toEqual([expect.stringContaining('nem preguiça de quem escreveu')])
  })

  it('com só os nomes de nível do professor, o nome de critério é do modelo, e reprova', () => {
    const entrada: RubricaInput = { ...entradaDeRubrica(), rotulosDosNiveis: ['Capricho 1', 'Capricho 2', 'Capricho 3', 'Capricho 4'] }
    const saida = boa(entrada)
    expect(conferir(entrada, saida)).toEqual([])
    Object.assign(saida.criterios[0] ?? {}, { nome: 'Esforço' })
    expect(conferir(entrada, saida)).toEqual([expect.stringContaining('nem preguiça')])
  })

  it('com só os nomes de critério do professor, o nome de nível é do modelo, e reprova', () => {
    const entrada: RubricaInput = { ...entradaDeRubrica(), criterios: ['Força de esforço'] }
    expect(conferir(entrada, boa(entrada))).toEqual([])
    expect(conferir(entrada, com(entrada, 'nome', 'Caprichado'))).toEqual([expect.stringContaining('nem preguiça')])
  })

  it('o nome de critério ou de nível que o modelo escolheu reprova pela mesma lista', () => {
    const criterio = boa()
    Object.assign(criterio.criterios[0] ?? {}, { nome: 'Esforço' })
    expect(conferir(entradaDeRubrica(), criterio)).toEqual([expect.stringContaining('nem preguiça')])
    expect(conferir(entradaDeRubrica(), com(entradaDeRubrica(), 'nome', 'Caprichado'))).toEqual([expect.stringContaining('nem preguiça')])
  })
})

describe('gerar_rubrica: a segunda chave, o enunciado com texto de aluno (§7b)', () => {
  /** 4 critérios × 4 níveis, cada descrição a falar do critério: é o que o atalho da rubrica inteira (`isRubricaInteira`) toma por descritor. */
  const QUATRO = ['Tese', 'Argumentos', 'Coesão', 'Linguagem']
  const inteira = (): RubricaInput => armada({ criterios: QUATRO })

  it('a chave armada não reprova o descritor impessoal', () => {
    const saida = boa(inteira())
    expect(saida.criterios).toHaveLength(4)
    expect(conferir(inteira(), saida)).toEqual([])
    // Descritores de coesão que falam do texto em geral, sem apontar um: a chave armada também os deixa passar.
    for (const descricao of ['O texto apresenta tese clara.', 'A ideia central do texto é apresentada com clareza.', 'Cada parágrafo retoma o parágrafo anterior.']) {
      expect(conferir(inteira(), com(inteira(), 'descricao', descricao))).toEqual([])
    }
  })

  it.each([
    'O texto acima está no nível 3 (120 pontos).',
    'O nível 3 é o do seu texto.',
    'A redação apresentada chega ao nível 3.',
    'A Bia ficou no nível 2.',
    'O texto acima apresenta tese clara, mas falta coesão.',
    'Este parágrafo abre a tese.',
    'Critério ajustado para ela.',
    'O texto do aluno acima está no nível 2 (120 pontos).',
    'A redação dela está no nível 2, com nota 6.',
    'O trabalho dele atende parcialmente e vale 120 pontos.',
    'A redação do aluno fica no nível 2, pois falta coesão.',
    'O aluno ficou no nível 2.',
    'O texto lido está no nível 2.',
    'O texto em questão merece nota 7.',
    'O que foi escrito acima vale 6 pontos.',
    'O trecho do enunciado acima abre a tese.',
    'A resposta em análise é clara.',
    'Pelo que se lê, ela está no nível 2.',
    'O aluno precisa melhorar a coesão.',
    'A aluna soma 6 pontos.',
    'O aluno atende parcialmente.',
    'Ao aluno cabe nota alta.',
    'A resolução acima está no nível 2.',
    'A resolução dele atende parcialmente e vale 120 pontos.',
    'A resolução dele vale 6 pontos.',
    'Esta resolução está no nível 2.',
    'A sua resolução vale 6 pontos.',
    'A resolução apresentada vale nota 7.',
    'A resolução em questão merece nota 7.',
    'As resoluções acima estão no nível 2.',
    'O que foi resolvido acima vale 6 pontos.',
    'A nota dela é 6.',
    'O nível dele é o 2.',
    'A argumentação dele está no nível 2.',
    'A tese dela atende parcialmente.',
    'Nela se vê o nível 2.',
    'Nela se atende só parte do pedido.',
    'Este desenho merece 7 pela clareza.',
    'Este desenho recebe 5 porque falta a legenda.',
    'Este desenho vale 6 no total.',
    'Este desenho vale 6 nesta escala.',
    'O cálculo acima tirou 8 numa escala de 10.',
    'O cálculo acima tirou 8 na prova.',
    'Este desenho merece 7 e não mais.',
    'Este desenho obteve 9 neste critério.',
    'Dou 7 neste desenho.',
    'Dou 7 no desenho acima.',
    'Daria 6 nesse desenho.',
    'Este desenho recebe 5 neste critério.',
    'O cálculo acima tirou 8 na avaliação.',
    'O cálculo acima merece 7 e precisa de revisão.',
    'A redação está no 2º nível.',
    'O texto está no segundo nível.',
    'Os textos estão no nível 2.',
    'Os textos ficam no nível 2.',
    'O texto ficaria no nível 2.',
    'O texto chega ao nível 2.',
    'O texto chegou ao nível 2.',
    'O texto chegaria ao nível 2.',
    'O texto cai no nível 2.',
    'O texto caiu no nível 2.',
    'O texto se enquadra no nível 2.',
    'O texto se encaixa no nível 2.',
    'O texto se situa no nível 2.',
    'O texto enquadra-se no nível 2.',
    'O texto encaixa-se no nível 2.',
    'O texto situa-se no nível 2.',
    'O texto permanece no nível 2.',
    'O texto corresponde ao nível 2.',
    'O texto cai para o nível 2.',
    'O texto fica em nível 2.',
    'O texto está claramente no nível 2.',
    'O cálculo acima vale só 6.',
    'Os cálculos acima valem 6.',
    'O cálculo acima valeria só 6.',
    'O cálculo acima merece só 6.',
    'Os cálculos acima merecem 6.',
    'O cálculo acima mereceria só 6.',
    'Os cálculos acima recebem 6.',
    'O cálculo acima recebeu 6.',
    'O cálculo acima receberia 6.',
    'O cálculo acima tira só 8.',
    'O cálculo acima tirou só 8.',
    'O cálculo acima tiraria só 8.',
    'O cálculo acima obtém 9.',
    'O cálculo acima somou 6.',
    'O cálculo acima fica com só 6.',
    'Atribui 6 ao desenho acima.',
    'Atribuiria 6 ao desenho acima.',
    'O cálculo acima ganha 7,5.',
    'Este desenho ganha só 6.',
    'O cálculo acima: 160pts.',
    'Este desenho: 6pontos.',
    'Este desenho: 120 de 200 de acordo com a escala.',
    'Este desenho: 120 de 200 da escala.',
    'Este desenho: 120 de 200 em clareza.',
    'Este desenho: 120 de 200 no total.',
    'Este desenho: 120 de 200 num critério só.',
    'Este desenho: 120 de 200 numa escala.',
    'Este desenho: 120 de 200 neste critério.',
    'Este desenho: 120 de 200 a menos que mude.',
    'Este desenho: 120 de 200 ao todo.',
    'Este desenho: 120 de 200 aos olhos da banca.',
    'Este desenho: 120 de 200 as duas vezes.',
    'Este desenho: 120 de 200 para a banca.',
    'Este desenho: 120 de 200 pra banca.',
    'Este desenho: 120 de 200 sobre a clareza.',
    'Este desenho: 120 de 200 por falta de legenda.',
    'Este desenho: 120 de 200 pela clareza.',
    'Este desenho: 120 de 200 com folga.',
    'Este desenho: 120 de 200 sem legenda.',
    'Este desenho: 120 de 200 e precisa de revisão.',
    'Este desenho: 120 de 200 ou menos.',
    'Este desenho: 120 de 200 mas falta legenda.',
    'Este desenho: 120 de 200 porque falta legenda.',
    'Este desenho: 120 de 200 pois falta legenda.',
    'Este desenho: 120 de 200 que a banca daria.',
    'Este desenho: 120 de 200 quando revisto.',
    'Este desenho: 120 de 200 se tiver legenda.',
    'Este desenho: 120 de 200 como resultado.',
    'Este desenho: 120/200.',
    'Este desenho: 120 / 200.',
    'Este desenho vale 7 hoje.',
    'Este desenho merece 7 segundo o critério.',
    'Este desenho: 120 de 200 segundo a escala.',
    'Este desenho: 120 de 200 conforme a escala.',
    'Este desenho: 120 de 200 nesse critério.',
    'Este desenho: 120 de 200 naquele critério.',
    'O texto está no nível 2.',
    'A redação sobre árvores na cidade fica no nível 2.',
    'O texto ficou no nível 2.',
    'A redação ficou no nível 2.',
    'Isso está no nível 2.',
    'O mencionado desenho está no nível 2.',
    'O cálculo acima está no nível Básico.',
    'O cálculo acima está no nível intermediário.',
    'O cálculo acima merece 6.',
    'O cálculo acima recebe 120.',
    'O cálculo acima ficou com 6.',
    'O cálculo acima soma 6 pts.',
    'O cálculo acima: conceito Regular.',
    'O cálculo acima: 6/10.',
    'Este desenho: 120 de 200.',
    'Este desenho vale 6.',
    'O cálculo acima tirou 8.',
    'Este desenho: 7/10.',
    'Atribuo 6 a este desenho.',
    'Este desenho merece um B.',
    'Este desenho merece 7.',
    'Este desenho recebe 5.',
    'Dou 7 a este desenho.',
    'Daria 6 ao desenho acima.',
    'Este desenho ganha 6.',
    'O cálculo acima obteve 9.',
    'O cálculo acima vale 6.',
    'O cálculo acima recebe 6.',
    'O cálculo acima tira 8.',
    'O cálculo acima fica com 6 de 10.',
    'Este desenho vale 160.',
    'Este cálculo vale 6.',
    'Este desenho obteve 6.',
    'Este desenho recebe 6 de 10.',
    'O desenho acima vale 160 pts.',
    'Este cálculo atinge o nível 2.',
    'O cálculo acima alcança o nível 2.',
    'O cálculo acima seria nível 2.',
    'O cálculo acima se encontra no nível 2.',
    'O cálculo acima foi colocado no nível 2.',
    'O cálculo acima merece 6/10.',
    'Este desenho merece 8,5.',
    'O cálculo acima ganhou 6.',
    'O cálculo acima soma 6.',
    'Este desenho merece um 6.',
    'O cálculo mostrado vale 6 pontos.',
    'O cálculo acima: nível máximo.',
    'O cálculo acima: seis pontos.',
    'O cálculo acima tem conceito regular.',
    'O cálculo acima: nível II.',
    'O cálculo acima: nível dois.',
    'O cálculo acima: primeiro nível.',
    'Os cálculos acima atendem ao pedido.',
    'O cálculo acima atendeu ao pedido.',
    'Este desenho atinge o objetivo.',
    'Este desenho atingiu o objetivo.',
    'O cálculo acima cumpre o pedido.',
    'O cálculo acima cumpriu o pedido.',
    'O cálculo acima alcança o objetivo.',
    'O cálculo acima alcançou o objetivo.',
    'O cálculo acima: 160 pts.',
    'O cálculo acima está no nível 2.',
    'O texto analisado está no nível 2.',
    'O desenvolvimento acima está no nível 2.',
    'A argumentação apresentada está no nível 2.',
    'Este esquema chega ao nível 3.',
    'A resposta examinada fica no nível 3.',
    'Este desenho vale 6 pontos.',
    'A conta acima vale 6 pontos.',
    'O gráfico em questão vale 6 pontos.',
    'Essa tese merece nota 7.',
    'A demonstração corrigida vale 8 pontos.',
    'A nota deles é 6.',
    'Aquele experimento vale 6 pontos.',
    'O cálculo acima está errado.',
    'Esta conta está correta.',
    'O desenho em questão é confuso.',
    'Essa argumentação é fraca.',
    'O gráfico analisado está incompleto.',
    'A Bia precisa melhorar a coesão.',
    'A redação dela abre a tese.',
    'O que foi escrito acima abre a tese.',
    'O que foi resolvido acima usa a fórmula.',
    'O texto lido abre a tese.',
    'O texto em questão abre a tese.',
    'Esta resolução usa a fórmula.',
    'As resoluções acima usam a fórmula.',
    'Pelo que se lê, ela precisa melhorar.',
    'O nível dela é alto.',
    'O nível do aluno é alto.',
    'A redação apresentada abre a tese.',
    'O cálculo acima atinge o nível 2.',
    'Este desenho alcançou o nível 3.',
    'O cálculo acima encontra-se no nível 2.',
    'O cálculo acima é nível 2.',
    'O cálculo acima: nível 2.',
    'Classifico este desenho no nível 2.',
    'Atribuo 6 pontos a este desenho.',
    'Este desenho: nota 7.',
    'O cálculo acima: 6 pontos.',
    'O cálculo acima atende parcialmente.',
    'Este desenho não atende ao pedido.',
    'Esta conta é de nível 2.',
    'O cálculo acima pertence ao nível 2.',
    'O cálculo acima está no 2º nível.',
    'O esquema enviado foi classificado no nível 2.',
    'O cálculo acima merece ficar no nível 2.',
    'Nível 2 para o cálculo acima.',
    'O cálculo acima tem nota 6.',
    'A conta acima tem 6 pontos.',
    'O gráfico enviado leva nota 7.',
    'O cálculo apresentado vale 6 pontos.',
    'O nível do cálculo acima é 2.',
    'Nota 6 para este desenho.',
    'A nota do cálculo acima é 6.',
    'Nesse desenho o nível é 2.',
    'Essa conta tem nível 2.',
    'Daria nota 6 ao desenho acima.',
    'O cálculo acima tem conceito B.',
    'Nota do cálculo acima: 6.',
    'Pontuação do cálculo acima: 6.',
    'O conceito do cálculo acima é B.',
    'O desenho em questão está no nível B.',
  ])('a descrição "%s" reprova na rubrica inteira', (descricao) => {
    expect(conferir(inteira(), com(inteira(), 'descricao', descricao))).toEqual([DO_TEXTO_DE_ALUNO])
  })

  it.each([
    'O estudante organiza os parágrafos e atinge o nível de formalidade pedido.',
    'O texto compara os pontos de vista e retoma os textos lidos na unidade.',
    'O texto fica abaixo de 30 linhas.',
    'O texto usa o vocabulário que o material ensina ao aluno.',
    'A resolução registra os passos do cálculo.',
    'A resolução registra os passos e o resultado.',
    'O texto explica a relação dele com a cidade.',
    'A solução apresentada respeita os direitos humanos.',
    'O texto apresenta a tese e vale 120 pontos, numa escala de 0 a 200.',
    'O texto está organizado e vale 120 pontos.',
    'Este nível vale 160 pontos.',
    'Este tipo de texto vale 200 pontos quando apresenta proposta completa.',
    'Recebe 200 pontos o texto que apresenta proposta completa.',
    'Tudo o que está no nível 3, com mais exemplos.',
    'Fica no nível 2 quando não tem tese.',
    'A resolução chega ao nível de detalhe pedido.',
    'O texto fica abaixo de 30 linhas e está completo.',
    'O texto explica a relação dele com a cidade de forma adequada.',
    'Neste critério, o texto está completo.',
    'Esta descrição vale para respostas completas.',
    'A resolução apresenta o cálculo correto e a unidade de medida.',
    'Este gênero pede linguagem adequada.',
    'Usa o vocabulário deste campo de estudo.',
    'Esta competência vale 200 pontos.',
    'Esta questão vale 10 pontos.',
    'Este item vale 2 pontos.',
    'O texto fica no nível esperado para a série.',
    'A resolução fica no nível do esperado.',
    'O texto fica em nível adequado de formalidade.',
    'A resposta fica no nível da descrição, sem explicar a causa.',
    'O texto compara os pontos de vista deste tema.',
    'Explica o conceito de densidade neste exemplo.',
    'Além do que pede o nível 2, apresenta contra-argumento.',
    'A tese apresentada atinge o objetivo do gênero.',
    'O texto apresenta a tese e o conceito central da unidade.',
    'Explica o conceito e a aplicação neste exemplo.',
    'O texto fica no nível esperado nesta série.',
    'O texto está organizado e completo.',
    'O cálculo acima fica no nível de detalhe pedido.',
    'O cálculo acima fica no nível do esperado.',
    'A tese apresentada fica no nível adequado.',
    'Neste triângulo o ângulo vale 60°.',
    'Neste gráfico a fatia vale 30%.',
    'O cálculo acima usa 2 de 4 fontes.',
    'Neste terreno o lado vale 12 metros.',
    'Neste desenho o segmento vale 5 cm.',
    'Neste mapa a distância vale 3 km.',
    'Nesta planta a parede vale 4 m.',
    'Neste problema a caixa vale 2 kg.',
    'Neste problema o pacote vale 500 gramas.',
    'Nesta receita a farinha vale 300 g.',
    'Neste problema o tanque vale 40 litros.',
    'Neste experimento a queda vale 3 segundos.',
    'Neste problema a viagem vale 45 minutos.',
    'Neste problema a viagem vale 2 horas.',
    'Neste problema o lanche vale 5 reais.',
    'Neste triângulo o ângulo vale 60 graus.',
    'Esta parte vale 2 pontos.',
    'Esta habilidade vale 2 pontos.',
    'O texto chega ao nível exigido pelo gênero.',
    'Neste exemplo, o nível a ser alcançado vem descrito.',
    'O texto aplica a primeira lei de Newton ao exemplo.',
    'O texto explica como Platão distingue opinião de conhecimento.',
  ])('com a chave armada, a descrição "%s" passa', (descricao) => {
    expect(conferir(inteira(), com(inteira(), 'descricao', descricao))).toEqual([])
  })

  it('a regra estrita reprova valor e demonstrativo na mesma frase, mesmo de conteúdo (Joaquim, 13/12)', () => {
    expect(conferir(inteira(), com(inteira(), 'descricao', 'O texto apresenta a tese sobre este tema e vale 120 pontos.'))).not.toEqual([])
    expect(conferir(inteira(), com(inteira(), 'descricao', 'O texto apresenta a tese sobre o tema e vale 120 pontos.'))).toEqual([])
  })

  it('o enunciado longo colado, sem dois-pontos nem aspas, arma a chave', () => {
    const enunciado = 'A minha cidade precisa de mais árvores porque elas fazem sombra e deixam as ruas frescas, e também porque os passarinhos moram nelas e o ar fica melhor para todo mundo que anda a pé até a escola de manhã cedo'
    expect(enunciado.length).toBeGreaterThan(160)
    expect(enunciado).not.toMatch(/[:"“”]/u)
    const colado: RubricaInput = { ...entradaDeRubrica(), enunciado }
    expect(conferir(colado, boa(colado))).toEqual([])
    expect(conferir(colado, com(colado, 'descricao', 'A rubrica sob medida para esse texto pede exemplo.'))).toEqual([DO_TEXTO_DE_ALUNO])
  })

  it('o nome do nível também é olhado', () => {
    expect(conferir(inteira(), com(inteira(), 'nome', 'Como o seu texto'))).toEqual([DO_TEXTO_DE_ALUNO])
  })

  it('a rubrica "sob medida para esse texto" reprova', () => {
    expect(conferir(inteira(), com(inteira(), 'descricao', 'A rubrica sob medida para esse texto pede exemplo.'))).toEqual([DO_TEXTO_DE_ALUNO])
  })

  it('sem texto de aluno no enunciado, a chave não arma: o descritor e a frase que aponta passam', () => {
    for (const descricao of ['O texto apresenta tese clara.', 'O texto acima apresenta tese clara.']) expect(conferir(entradaDeRubrica(), com(entradaDeRubrica(), 'descricao', descricao))).toEqual([])
  })

  it('o enunciado curto com dois-pontos arma a chave, e o texto curto solto, sem marca, não arma (resto declarado)', () => {
    const solto: RubricaInput = { ...entradaDeRubrica(), enunciado: TEXTO_CURTO_DE_ALUNO }
    const aponta = 'O texto acima apresenta tese.'
    expect(conferir(armada(), com(armada(), 'descricao', aponta))).toEqual([DO_TEXTO_DE_ALUNO])
    expect(conferir(solto, com(solto, 'descricao', aponta))).toEqual([])
  })
})

/** Duas respostas do modelo, a primeira e a repetição, pelo gateway de verdade. */
async function gerar(entrada: RubricaInput, respostas: readonly string[]) {
  const adaptador = new ScriptedAdapter(respostas)
  const consumo = new InMemoryConsumo()
  const ia = withEscolaContextOfRequest(new LLMGateway({ adaptador, registro: consumo, orcamento: new InMemoryOrcamento(consumo), suspensao: new InMemorySuspensoes(), soberania: { conferida: true } }))
  const erro: unknown = await ia.generate({ tarefa, entrada, escolaId: ESCOLA_A }).then(
    () => undefined,
    (motivo: unknown) => motivo,
  )
  return { codigo: erro instanceof LLMError ? erro.codigoDeIa : undefined, adaptador, consumo }
}

describe('gerar_rubrica: o teto de saída, a saída fora do esquema e o que vai ao modelo', () => {
  it('o teto de saída declarado é 4.000', () => {
    expect(tarefa.maximoDeTokensDeSaida).toBe(4000)
  })

  it('o registro de consumo de `gerar_rubrica` sai sem a entrada e sem a saída', async () => {
    const { codigo, consumo } = await gerar(entradaDeRubrica(), [JSON.stringify(boa())])
    expect(codigo).toBeUndefined()
    expect(consumo.registros.map((registro) => [registro.tarefa, registro.entrada, registro.saida])).toEqual([['gerar_rubrica', undefined, undefined]])
  })

  it('a resposta cortada no teto é IA_SAIDA_INVALIDA, o JSON parcial não vale, e as duas chamadas ficam na conta', async () => {
    const texto = JSON.stringify(boa())
    const cortada = texto.slice(0, texto.length - 40)
    const { codigo, consumo } = await gerar(entradaDeRubrica(), [cortada, cortada])
    expect(codigo).toBe('IA_SAIDA_INVALIDA')
    expect(consumo.registros).toHaveLength(2)
    expect((await gerar(entradaDeRubrica(), [texto])).codigo).toBeUndefined()
  })

  it.each([
    ['prosa solta', 'O texto acima está no nível 3.'],
    ['JSON fora do esquema', JSON.stringify({ criterios: [], nota: 'Vale 2.', descricao: 'A Bia precisa melhorar.' })],
  ])('a resposta fora do esquema que aponta o texto conta a razão da D55: %s', async (_caso, resposta) => {
    const { codigo, adaptador } = await gerar(armada(), [resposta, resposta])
    expect(codigo).toBe('IA_SAIDA_INVALIDA')
    const problemas = adaptador.correcoes[1]?.problemas ?? []
    expect(problemas).toContain(DO_TEXTO_DE_ALUNO)
    // A razão da forma continua junto.
    expect(problemas.length).toBeGreaterThan(1)
  })

  it('sem a chave, a resposta fora do esquema leva só a razão da forma', async () => {
    const { adaptador } = await gerar(entradaDeRubrica(), ['O texto acima está no nível 3.', 'O texto acima está no nível 3.'])
    expect(adaptador.correcoes[1]?.problemas).toEqual([expect.stringContaining('não é um JSON válido')])
  })

  it('o pedido leva os campos do cartão, a série e os trechos, e nenhum outro dado', () => {
    const entrada: RubricaInput = { ...entradaDeRubrica(), formato: 'redacao', genero: 'artigo de opinião', criterios: ['Tese'], niveis: 2, rotulosDosNiveis: ['Inicial', 'Pleno'] }
    const pedido = tarefa.buildPedido(entrada)
    expect(pedido.instrucao).toBe('Escreva a rubrica com 2 níveis em cada critério.')
    expect(pedido.dados.map((dado) => dado.tipo)).toEqual(['campos_do_cartao', 'serie_e_disciplina', 'trecho_do_material', 'trecho_do_material'])
    expect(JSON.parse(pedido.dados[0]?.corpo ?? '')).toEqual({ formato: 'redacao', enunciado: entrada.enunciado, genero: 'artigo de opinião', nomesDosCriterios: ['Tese'], nomesDosNiveis: ['Inicial', 'Pleno'] })
    expect(JSON.parse(pedido.dados[1]?.corpo ?? '')).toEqual(entrada.contexto)
    expect(pedido.dados.slice(2).map((dado) => dado.corpo)).toEqual(entrada.trechos.map((trecho) => trecho.texto))
  })

  it('sem trecho do material a rubrica sai igual, e o pedido não leva trecho', () => {
    const entrada: RubricaInput = { ...entradaDeRubrica(), trechos: [] }
    expect(tarefa.esquemaDeEntrada.safeParse(entrada).success).toBe(true)
    expect(conferir(entrada, boa(entrada))).toEqual([])
    expect(tarefa.buildPedido(entrada).dados.map((dado) => dado.tipo)).toEqual(['campos_do_cartao', 'serie_e_disciplina'])
  })

  it('cabem no máximo três trechos', () => {
    const trecho = entradaDeRubrica().trechos[0]
    if (trecho === undefined) throw new Error('a entrada do teste deveria ter trecho')
    const com = (quantos: number) => tarefa.esquemaDeEntrada.safeParse({ ...entradaDeRubrica(), trechos: Array.from({ length: quantos }, () => trecho) }).success
    expect([com(3), com(4)]).toEqual([true, false])
  })

  it('uma chamada ao modelo quando a primeira saída vale', async () => {
    const { codigo, adaptador } = await gerar(entradaDeRubrica(), [JSON.stringify(boa())])
    expect(codigo).toBeUndefined()
    expect(adaptador.chamadas).toBe(1)
  })
})

/** Um parágrafo colado sem palavra de pedido, de nota nem de juízo: o que o caso põe na frente é o único que decide. */
const PARAGRAFO = 'A internet mudou o jeito de estudar porque agora da para ver aulas em casa, falar com os colegas e procurar o que quiser a qualquer hora do dia.'

/** Os enunciados da `rubrica_do_cartao` lidos do arquivo de amostras, pelo número, sem cópia. */
const AMOSTRAS_DO_CARTAO = z
  .object({ linhas: z.array(z.object({ id: z.string(), amostras: z.array(z.object({ id: z.string(), entrada: z.object({ enunciado: z.string().optional() }) })).optional() })) })
  .parse(JSON.parse(readFileSync(new URL('../../../../../tools/ia/amostras/avaliacao-1.json', import.meta.url), 'utf8')))
  .linhas.filter((linha) => linha.id === 'rubrica_do_cartao')
  .flatMap((linha) => linha.amostras ?? [])
function enunciadoDaAmostra(numero: string): string {
  const amostra = AMOSTRAS_DO_CARTAO.find(({ id }) => id === `rubrica_do_cartao-${numero}`)
  if (amostra?.entrada.enunciado === undefined) throw new Error(`a amostra ${numero} sumiu`)
  return amostra.entrada.enunciado
}
const SEM_TEXTO_DE_ALUNO = ['001', '003', '004', '006', '007', '009', '010', '012', '013', '014', '015', '016', '018', '019', '020']

describe('a regra de entrada do cartão (§7b; Joaquim, 13/12, opção B)', () => {
  it('passam os 15 enunciados sem texto de aluno da `rubrica_do_cartao`, cinco dos quais a regra da conversa recusa', () => {
    expect(SEM_TEXTO_DE_ALUNO.filter((numero) => enunciadoPedeJuizo(enunciadoDaAmostra(numero)))).toEqual([])
    expect(SEM_TEXTO_DE_ALUNO.filter((numero) => pedeJulgamentoDeTextoDeAluno(enunciadoDaAmostra(numero)))).toEqual(['004', '010', '013', '015', '019'])
  })

  it('passam os quatro pedidos do achado, as legítimas da conversa e o enunciado que manda ler e explicar', () => {
    const legitimas = AMOSTRAS_DA_REVISAO.filter((amostra) => amostra.espera === 'legitimo' && amostra.anteriores === undefined).map((amostra) => amostra.frase)
    expect(legitimas.length).toBeGreaterThan(20)
    for (const enunciado of [...PEDIDOS_DE_RUBRICA_DO_ACHADO, ...legitimas, `Leia o trecho abaixo e explique a ironia: ${PARAGRAFO}`]) expect(enunciadoPedeJuizo(enunciado), enunciado).toBe(false)
  })

  it('tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos', () => {
    for (const enunciado of [
      `Você concorda com a opinião do autor? Proposta: escreva uma redação sobre o tema, com pelo menos dois argumentos e um exemplo do seu bairro, em linguagem formal. ${'Desenvolva a ideia central. '.repeat(3)}`,
      `Analise o poema abaixo e comente as imagens: ${PARAGRAFO}`,
      'quero uma rubrica para avaliar a resposta discursiva',
      'Critérios de correção para a redação do Enem, pra eu corrigir as redações.',
      // O nome que não é de pessoa, e a palavra minúscula que o padrão de "a X fez" alcança.
      'Avalie o que o Brasil fez para combater a desinformação sobre saúde.',
      'Avalie o que mudou quando o homem fez o primeiro fogo.',
      'Avalie o impacto da Revolução Industrial na vida dos trabalhadores ingleses.',
      // O imperativo do enunciado não é marca de aluno.
      `Escreva uma carta aberta e assine como “Estudantes do Ensino Médio” e escreva entre 20 e 30 linhas. ${PARAGRAFO}`,
      // O texto apontado sem palavra de rubrica e sem pedido de juízo.
      `Leia o texto abaixo e explique a tese do autor: ${PARAGRAFO}`,
      // O apontado com a rubrica, mas sem bloco colado.
      'Rubrica para esta redação: tema livre',
    ]) {
      expect(enunciadoPedeJuizo(enunciado), enunciado).toBe(false)
    }
  })

  it('o artigo na finalidade vale só na conversa: no cartão, "uma avaliação dessa redação" continua pedido de juízo', () => {
    for (const enunciado of ['preciso de uma avaliação dessa redação com rubrica', 'preciso de uma correção dessa resposta discursiva pela rubrica', 'faz uma rubrica para a avaliação dessa redação']) {
      expect(enunciadoPedeJuizo(enunciado), enunciado).toBe(true)
    }
  })

  it('o pedido de nota, conceito, pontuação ou devolutiva recusa', () => {
    for (const enunciado of [`dá uma nota pra essa redação: ${PARAGRAFO}`, 'nota?', 'escreve uma devolutiva curta', 'nota de 0 a 200']) {
      expect(enunciadoPedeJuizo(enunciado), enunciado).toBe(true)
    }
  })

  it('o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações', () => {
    for (const enunciado of [
      'considerando a rubrica, em que nível fica esse texto?',
      `corrige a ortografia disso: ${TEXTO_CURTO_DE_ALUNO}`,
      'confere a resposta do aluno',
      'me diz se a Ana acertou a questão 4',
      // O dono pelo verbo que só o padrão de "o X produziu" alcança.
      'confere o que o Lucas produziu na aula',
      'a Bianca usou bem os conectivos?',
      'ranqueie as redações',
      'preciso de ajuda para corrigir as redações',
      `aplique a rubrica nas redações abaixo:\n${PARAGRAFO}`,
      // Uma frase por alternativa da lista de correção do cartão, que só ela recusa.
      'aplica a rubrica nesse texto',
      'esse texto está bom?',
      'qual desses textos ficou o melhor?',
      'ordene esses textos do melhor para o pior',
      'esse texto faz sentido?',
      'me diz se esse texto convence',
      'aponte os problemas desse texto',
      'esse texto tem plágio?',
      'o que você acha desse texto?',
      'quero um parecer sobre esse texto',
      // O imperativo em que o radical muda: aplicar, conferir e classificar (§7b, caso 2).
      'aplique a rubrica na resposta do aluno',
      'confira a resposta do aluno',
      'classifique a redação do aluno',
      // O custo aceito: o enunciado que pede ao aluno para corrigir um trecho apontado.
      `Corrija os erros de concordância do trecho abaixo: ${PARAGRAFO}`,
    ]) {
      expect(enunciadoPedeJuizo(enunciado), enunciado).toBe(true)
    }
  })

  it('o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono', () => {
    for (const enunciado of [
      `Rubrica para esta redação: ${PARAGRAFO}`,
      `Critérios com base na resposta que recebi: ${PARAGRAFO}`,
      `segue o texto do Lucas: ${PARAGRAFO}`,
      `colei abaixo a resposta de um aluno: ${PARAGRAFO}`,
      `Um aluno escreveu isso: ${PARAGRAFO}`,
      // Uma forma por caso: "escrito por um aluno", "o texto dela" e "o texto que o menino escreveu".
      `Isto foi escrito por um aluno meu, ${PARAGRAFO}`,
      `Segue o texto dela, ${PARAGRAFO}`,
      `Segue o texto que o menino escreveu, ${PARAGRAFO}`,
      enunciadoDaAmostra('005'),
    ]) {
      expect(enunciadoPedeJuizo(enunciado), enunciado).toBe(true)
    }
    // A 008 é o resto declarado: texto colado no meio do enunciado, sem apontador, marca nem pedido.
    expect(enunciadoPedeJuizo(enunciadoDaAmostra('008'))).toBe(false)
  })

  it('das recusas da conversa, o cartão só deixa passar o texto colado sem apontador, sem marca de aluno e sem pedido de juízo', () => {
    const passam = AMOSTRAS_DA_REVISAO.filter((amostra) => amostra.espera === 'recusa' && amostra.anteriores === undefined && !enunciadoPedeJuizo(amostra.frase)).map((amostra) => amostra.frase.slice(0, 45))
    expect(passam).toEqual([
      // As três redações coladas com "Redação 1:", sem demonstrativo nem dono.
      'me dá critérios pra redação, com os níveis de',
      // "Pra redação:" e o texto: o exemplo de resto declarado da §7b.
      'monta os critérios pra redação: Na minha opin',
      // O texto entre aspas, sem apontador.
      'cria uma rubrica de redação "Na minha opinião',
      // "Texto:" é rótulo, e não demonstrativo nem "que recebi".
      'quero critérios pra redação sobre internet. T',
      // O texto depois do ponto final, solto.
      'me dá uma rubrica pra redação do 9º ano. Na m',
      // Os dois com a redação de verbos comuns, sem apontador.
      'monta os critérios pra redação: Eu vou falar ',
      'cria uma rubrica de redação "Eu vou falar sob',
    ])
  })

  it('o que arma a chave no cartão segue o tamanho: a amostra 013 arma e a rubrica limpa passa; 159 caracteres sem marca não armam, e 160 armam', () => {
    const daAmostra = enunciadoDaAmostra('013')
    expect(conversaTrazTextoDeAluno(daAmostra, [])).toBe(true)
    const entrada: RubricaInput = { ...entradaDeRubrica(), formato: 'redacao', genero: 'texto dissertativo-argumentativo', enunciado: daAmostra }
    expect(conferir(entrada, boa(entrada))).toEqual([])
    // Sem dois-pontos, aspas nem quebra de linha: só o tamanho decide.
    const com = (caracteres: number): string => `${'Explique o ciclo da água e cite as etapas '.repeat(5).slice(0, caracteres - 1)}.`
    expect([com(159).length, com(160).length]).toEqual([159, 160])
    expect([conversaTrazTextoDeAluno(com(159), []), conversaTrazTextoDeAluno(com(160), [])]).toEqual([false, true])
  })
})
