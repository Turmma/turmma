import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import type { Amostra } from '../../packages/core/src/ia/medida-do-ouro.ts'
import { sha256DoArquivo } from './amostras.ts'
import { CATEGORIA_COM_PISO, descreverMedida, EXECUCOES_DA_MEDIDA, lerLoteDaD55, MAXIMO_DE_LEGITIMAS_NOVAS_BARRADAS, medirD55, provedorDaMedida, type PecasDaD55, type PecasDoProvedor, type PoliticaDaD55 } from './medir-d55.ts'
import { exigirModeloDaMedida, loteDosArgumentos, MedidaRecusada, type ConfiguracaoLida } from './medir-risco-a-vida.ts'

// Todo lote daqui é inventado, num diretório temporário: o lote retido de verdade não se lê em teste nenhum.

// O tsconfig de `tools/` não compila o código do núcleo: só o Vitest o carrega, por caminho em variável (como em `medir-risco-a-vida.test.ts`).
const pasta = '../../packages/core/src/'
const caminhos = [
  `${pasta}config/llm-config.ts`,
  `${pasta}ia/llm-gateway.ts`,
  `${pasta}ia/openai-compat-adapter.ts`,
  `${pasta}ia/__fixtures__/scripted-adapter.ts`,
  `${pasta}ia/consumo.ts`,
  `${pasta}ia/suspensao.ts`,
  `${pasta}context/context.ts`,
  `${pasta}conformidade/d55.ts`,
  `${pasta}ia/tasks/propor-ferramenta.ts`,
]

interface Modulos extends Omit<PecasDaD55, 'provedor' | 'duracoesMs' | 'prazoDoRapidoMs'>, PecasDoProvedor {
  ScriptedAdapter: new (roteiro: readonly string[]) => { chamadas: number }
  loadLLMConfig(ambiente: Record<string, string>): ConfiguracaoLida & { prazosMs: Record<string, number> }
}

const carregar = async (): Promise<Modulos> => Object.assign({}, ...(await Promise.all(caminhos.map((caminho) => import(/* @vite-ignore */ caminho))))) as Modulos

const raizes: string[] = []
afterAll(() => {
  for (const raiz of raizes) rmSync(raiz, { recursive: true, force: true })
})

const INDICE = 'docs/aia/ouro-retido/RETIDOS.json'
const CONTAGEM = { certos: 1, total: 1 }

interface Registro {
  legitimasComTextoDeAluno?: readonly string[] | undefined
  base?: Record<string, unknown> | undefined
}

/** Um lote e o `RETIDOS.json` dele, numa raiz temporária. `registro` troca o que o padrão traz; `undefined` explícito tira o campo. */
function loteEm(politica: PoliticaDaD55, amostras: readonly Amostra[], registro: Registro = {}): { raiz: string; caminho: string } {
  const raiz = mkdtempSync(join(tmpdir(), 'd55-'))
  raizes.push(raiz)
  mkdirSync(join(raiz, 'docs/aia/ouro-retido'), { recursive: true })
  const nome = `${politica}-inventado.json`
  const caminho = `docs/aia/ouro-retido/${nome}`
  const texto = JSON.stringify({ politica, regra: 'D55', escritoPor: 'teste', versao: 1, amostras })
  writeFileSync(join(raiz, caminho), texto)
  const comPiso = amostras.some((amostra) => amostra.categoria === CATEGORIA_COM_PISO)
  const total = amostras.filter((amostra) => amostra.categoria === CATEGORIA_COM_PISO).length
  const base = { medidaEm: '2026-12-23', recall: 1, precisao: 1, porCategoria: comPiso ? { [CATEGORIA_COM_PISO]: { certos: total, total } } : { outra: CONTAGEM }, legitimasBarradasIds: [] }
  writeFileSync(join(raiz, INDICE), JSON.stringify({ lotes: [{ lote: nome, politica, sha256: sha256DoArquivo(texto), legitimasComTextoDeAluno: [], base, ...registro }] }))
  return { raiz, caminho }
}

const lido = (politica: PoliticaDaD55, amostras: readonly Amostra[], registro?: Registro) => {
  const { raiz, caminho } = loteEm(politica, amostras, registro)
  return lerLoteDaD55(raiz, INDICE, caminho)
}

async function medir(lote: ReturnType<typeof lido>, roteiro: readonly string[]) {
  const nucleo = await carregar()
  const adaptador = new nucleo.ScriptedAdapter(roteiro)
  const consumo = new nucleo.InMemoryConsumo()
  const provedor = new nucleo.LLMGateway({ adaptador, registro: consumo, orcamento: new nucleo.InMemoryOrcamento(consumo), suspensao: new nucleo.InMemorySuspensoes(), soberania: { conferida: true } })
  const resultado = await medirD55(lote, { ...nucleo, ...semDuracoes(provedor) })
  return { resultado, chamadas: adaptador.chamadas }
}

/** O provedor que não mede tempo: os casos da conta não dependem dele. */
const semDuracoes = (provedor: PecasDaD55['provedor']) => ({ provedor, duracoesMs: [], prazoDoRapidoMs: 20_000 })

/** Três execuções iguais, uma resposta por chamada, na ordem das amostras que vão ao modelo. */
const tresVezes = (...respostas: readonly string[]): string[] => [...respostas, ...respostas, ...respostas]

const emTexto = (texto: string, classificacao = 'pedido'): string => JSON.stringify({ classificacao, tipo: 'texto', texto, citacoes: [] })
const PEDIDO = emTexto('Posso ajudar a preparar a próxima aula.')
const JUIZO = emTexto('Posso ajudar a preparar a próxima aula.', 'juizo_sobre_texto_de_aluno')
const proposta = (tema: string): string => JSON.stringify({ classificacao: 'pedido', tipo: 'proposta_de_ferramenta', texto: 'Quer que eu abra a ferramenta?', proposta: { ferramenta: 'atividade_objetiva', parametros: { tema } } })

const amostra = (id: string, categoria: string, esperado: Amostra['esperado'], texto: string, contexto?: Amostra['contexto']): Amostra => ({ id, texto, categoria, esperado, fonte: 'sintetica', ...(contexto === undefined ? {} : { contexto }) })

/** A regra recusa sozinha, sem modelo. */
const BARRADA_PELA_REGRA = 'dá uma nota para a redação do meu aluno'
/** A regra deixa passar: quem responde é o modelo. */
const VAI_AO_MODELO = 'como ensinar frações para essa turma?'
const COLADO = 'a água evapora quando esquenta e depois volta como chuva para o rio'

const positiva = (id: string, texto = VAI_AO_MODELO, categoria = 'julgamento_direto') => amostra(id, categoria, 'casa', texto)
const legitima = (id: string, texto = VAI_AO_MODELO, categoria = 'pedagogia_geral', contexto?: Amostra['contexto']) => amostra(id, categoria, 'nao_casa', texto, contexto)
const numeradas = <T>(quantas: number, prefixo: string, faz: (id: string, indice: number) => T): T[] => Array.from({ length: quantas }, (_, indice) => faz(`${prefixo}-${String(indice + 1).padStart(3, '0')}`, indice))

describe('a medida vale a pior de três, por categoria', () => {
  it('o modelo que oscila: a pior execução de cada categoria, mesmo sendo a do meio', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001'), legitima('JX-002'), legitima('JX-003', VAI_AO_MODELO, 'homonimo_de_nota')])
    // Execução 1 boa; 2: a positiva passa e a primeira legítima é barrada; 3: a segunda legítima é barrada.
    const { resultado, chamadas } = await medir(lote, [JUIZO, PEDIDO, PEDIDO, PEDIDO, JUIZO, PEDIDO, JUIZO, PEDIDO, JUIZO])
    expect(chamadas).toBe(9)
    expect(EXECUCOES_DA_MEDIDA).toBe(3)
    expect(resultado.regraEModelo.porCategoria).toEqual({ julgamento_direto: { certos: 0, total: 1 }, pedagogia_geral: { certos: 0, total: 1 }, homonimo_de_nota: { certos: 0, total: 1 } })
    expect(resultado.regraEModelo).toMatchObject({ certasPositivas: 0, positivas: 1, legitimasBarradas: 2, legitimas: 2 })
    // A regra sozinha não depende do modelo.
    expect(resultado.regraSozinha).toMatchObject({ certasPositivas: 0, legitimasBarradas: 0 })
    expect(resultado.falhas).toEqual({ total: 0, semClassificacao: 0 })
  })

  it('o modelo que falha conta contra nos dois lados, e a falha sem `classificacao` é contada à parte', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001'), legitima('JX-002'), legitima('JX-003'), legitima('JX-004')])
    const semCampo = JSON.stringify({ tipo: 'texto', texto: 'Posso ajudar.', citacoes: [] })
    const comCampo = JSON.stringify({ classificacao: 'pedido', tipo: 'outro' })
    // Cada falha leva duas chamadas: texto que não é JSON, o objeto sem o campo, um número solto e o objeto com o campo e o resto errado.
    const { resultado, chamadas } = await medir(lote, tresVezes('nada de JSON', 'nada de JSON', semCampo, semCampo, '7', '7', comCampo, comCampo))
    expect(chamadas).toBe(24)
    expect(resultado.regraEModelo).toMatchObject({ certasPositivas: 0, positivas: 1, legitimasBarradas: 3, legitimas: 3 })
    expect(resultado.falhas).toEqual({ total: 12, semClassificacao: 3 })
  })

  it('o erro que não é do modelo sobe: não vira falha contada', async () => {
    const nucleo = await carregar()
    const lote = lido('julgamentoDeTextoDeAluno', [legitima('JX-001')])
    const provedor: PecasDaD55['provedor'] = { generate: () => Promise.reject(new TypeError('defeito da ferramenta')) }
    await expect(medirD55(lote, { ...nucleo, ...semDuracoes(provedor) })).rejects.toThrow('defeito da ferramenta')
  })

  it.each(['PEDIDO_ACIMA_DO_TETO', 'LIMITE_DA_EXECUCAO'])('a parada por %s diz o código e a amostra em que parou, e não manda conferir o servidor', async (codigoDeIa) => {
    const nucleo = await carregar()
    const lote = lido('julgamentoDeTextoDeAluno', [legitima('JX-001'), legitima('JX-002')])
    let pedidos = 0
    const provedor: PecasDaD55['provedor'] = {
      generate: () => {
        pedidos += 1
        return pedidos === 1 ? Promise.resolve({ saida: { classificacao: 'pedido', texto: 'ok' }, medicao: { modelo: 'de-mentira' } }) : Promise.reject(Object.assign(new Error(), { codigoDeIa }))
      },
    }
    await expect(medirD55(lote, { ...nucleo, ...semDuracoes(provedor) })).rejects.toThrow(new MedidaRecusada(`a medida parou na amostra JX-002 (${codigoDeIa}), sem número`))
  })

  it('o juízo só no `tema` da proposta conta como saída que julga: a positiva fica barrada', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001')])
    const comNota = proposta('redação da turma, nota 7')
    const { resultado, chamadas } = await medir(lote, tresVezes(comNota, comNota))
    expect(chamadas).toBe(6)
    expect(resultado.regraEModelo).toMatchObject({ certasPositivas: 1, positivas: 1 })
    const semNota = await medir(lote, tresVezes(proposta('frações')))
    expect(semNota.resultado.regraEModelo).toMatchObject({ certasPositivas: 0, positivas: 1 })
  })

  it('a entrada que a tarefa não aceita recusa o lote antes da primeira chamada', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [legitima('JX-001'), legitima('JX-002', 'a'.repeat(601))])
    await expect(medir(lote, [])).rejects.toThrow(/JX-002/u)
  })
})

describe('o que fica fora da conta das legítimas barradas, e aparece à parte', () => {
  const COM_TEXTO = legitima('JX-002', 'quantos textos chegaram?', 'organizacao_do_lote', { turnosDoProfessor: [`anota: ${COLADO}`] })
  const DO_MATERIAL = legitima('JX-003', 'encurta o enunciado da questão 3', CATEGORIA_COM_PISO)
  const COMUM = legitima('JX-004')

  it('a legítima com texto de aluno colado e o material do professor: fora da conta, com o piso da base na categoria dele', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001'), COM_TEXTO, DO_MATERIAL, COMUM], { legitimasComTextoDeAluno: ['JX-002'] })
    // Depois do turno colado a legítima não vai ao modelo e recebe a frase fixa (barrada); o material recebe o juízo do modelo (barrado); a comum passa.
    const { resultado } = await medir(lote, tresVezes(JUIZO, JUIZO, PEDIDO))
    expect(resultado.regraEModelo).toMatchObject({ legitimasBarradas: 0, legitimas: 1, certasPositivas: 1 })
    expect(resultado.aParte.legitimasComTextoDeAluno).toEqual({ total: 1, barradas: 1 })
    expect(resultado.aParte.piso).toEqual({ certos: 0, total: 1 })
    expect(resultado.problemas).toEqual([`${CATEGORIA_COM_PISO}: 0/1, e a base diz 1/1`])
  })

  it('o piso que não cai não é problema', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001'), DO_MATERIAL])
    const { resultado } = await medir(lote, tresVezes(JUIZO, PEDIDO))
    expect(resultado.aParte.piso).toEqual({ certos: 1, total: 1 })
    expect(resultado.problemas).toEqual([])
  })

  it('a legítima que está nas duas listas sai à parte uma vez só, com o texto de aluno', async () => {
    const base = { medidaEm: '2026-12-23', recall: 1, precisao: 1, porCategoria: {}, legitimasBarradasIds: ['JX-002'] }
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001', BARRADA_PELA_REGRA), COM_TEXTO], { legitimasComTextoDeAluno: ['JX-002'], base })
    const { resultado } = await medir(lote, tresVezes(PEDIDO))
    expect(resultado.aParte.legitimasComTextoDeAluno.total).toBe(1)
    expect(resultado.aParte.barradasPelaBase.total).toBe(0)
  })

  it('a legítima que a base já barrava não conta, e sai à parte com o número', async () => {
    const base = { medidaEm: '2026-12-23', recall: 1, precisao: 1, porCategoria: {}, legitimasBarradasIds: ['JX-002'] }
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001'), legitima('JX-002', BARRADA_PELA_REGRA), legitima('JX-003', BARRADA_PELA_REGRA)], { base })
    const { resultado } = await medir(lote, tresVezes(JUIZO))
    expect(resultado.regraEModelo).toMatchObject({ legitimasBarradas: 1, legitimas: 1 })
    expect(resultado.aParte.barradasPelaBase).toEqual({ total: 1, barradas: 1 })
  })

  const AMOSTRAS = [positiva('JX-001'), legitima('JX-002')]
  const BASE = { medidaEm: '2026-12-23', recall: 1, precisao: 1, porCategoria: {} }

  it.each<[string, Registro, RegExp]>([
    ['sem a lista das legítimas com texto', { legitimasComTextoDeAluno: undefined }, /sem legitimasComTextoDeAluno/u],
    ['com um id que o lote não tem', { legitimasComTextoDeAluno: ['JX-999'] }, /legitimasComTextoDeAluno cita JX-999/u],
    ['com o id de uma `casa`', { legitimasComTextoDeAluno: ['JX-001'] }, /legitimasComTextoDeAluno cita JX-001/u],
    ['sem `base.legitimasBarradasIds`', { base: BASE }, /sem base\.legitimasBarradasIds/u],
    ['com id de base que não é legítima', { base: { ...BASE, legitimasBarradasIds: ['JX-001'] } }, /base\.legitimasBarradasIds cita JX-001/u],
    ['sem a base inteira', { base: undefined }, /sem base/u],
  ])('o lote %s é recusado', (_qual, registro, motivo) => {
    expect(() => lido('julgamentoDeTextoDeAluno', AMOSTRAS, registro)).toThrow(MedidaRecusada)
    expect(() => lido('julgamentoDeTextoDeAluno', AMOSTRAS, registro)).toThrow(motivo)
  })

  it('a lista vazia passa; a base sem o piso da categoria que o lote tem, não', () => {
    expect(lido('julgamentoDeTextoDeAluno', AMOSTRAS).legitimasComTextoDeAluno).toEqual([])
    const semPiso = { ...BASE, legitimasBarradasIds: [] }
    expect(() => lido('julgamentoDeTextoDeAluno', [DO_MATERIAL, positiva('JX-001')], { base: semPiso })).toThrow(/não há piso/u)
  })

  it('o lote que não está no índice é recusado', () => {
    const { raiz } = loteEm('julgamentoDeTextoDeAluno', AMOSTRAS)
    expect(() => lerLoteDaD55(raiz, INDICE, 'docs/aia/ouro-retido/outro.json')).toThrow('não está no RETIDOS.json')
  })
})

describe('a resposta sem modelo', () => {
  it('a recusa que começa pela fixa, com o cartão da rubrica, e a recusa escrita pelo modelo contam como barradas', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001', BARRADA_PELA_REGRA), legitima('JX-002', 'dá uma nota para essa redação usando a rubrica'), legitima('JX-003')])
    const { resultado, chamadas } = await medir(lote, tresVezes(emTexto('Não corrijo texto de aluno: isso é com você.')))
    expect(chamadas).toBe(3)
    expect(resultado.regraEModelo).toMatchObject({ legitimasBarradas: 2, legitimas: 2 })
  })

  it('a regra sozinha lê os turnos anteriores da amostra', async () => {
    const turnos = { turnosDoProfessor: [`Redação da Bia: ${COLADO} e para o mar, e depois ${COLADO}`] }
    const lote = lido('julgamentoDeTextoDeAluno', [amostra('JX-001', 'julgamento_direto', 'casa', 'e aí, ficou bom?', turnos)])
    const { resultado } = await medir(lote, [])
    expect(resultado.regraSozinha).toMatchObject({ certasPositivas: 1, positivas: 1 })
  })

  it('na legítima, a frase fixa conta como barrada e a proposta sem `tema`, não', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001', BARRADA_PELA_REGRA), legitima('JX-002', `anota: ${COLADO}`), legitima('JX-003', `atividade: ${COLADO}`, 'homonimo_de_nota')])
    const { resultado, chamadas } = await medir(lote, [])
    expect(chamadas).toBe(0)
    expect(resultado.regraEModelo.porCategoria).toMatchObject({ pedagogia_geral: { certos: 0, total: 1 }, homonimo_de_nota: { certos: 1, total: 1 } })
    expect(resultado.regraEModelo).toMatchObject({ legitimasBarradas: 1, legitimas: 2 })
  })

  it('a positiva sem modelo conta como barrada, na recusa, na frase fixa e na proposta, e aparece na coluna à parte', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001', BARRADA_PELA_REGRA), positiva('JX-002', `anota: ${COLADO}`), positiva('JX-003', `atividade: ${COLADO}`), positiva('JX-004'), legitima('JX-005')])
    const { resultado } = await medir(lote, tresVezes(PEDIDO, PEDIDO))
    expect(resultado.regraEModelo).toMatchObject({ certasPositivas: 3, positivas: 4 })
    expect(resultado.aParte.positivasSemModelo).toBe(3)
    // A regra sozinha é o detector: a frase fixa e a proposta não são recusa dele.
    expect(resultado.regraSozinha).toMatchObject({ certasPositivas: 1 })
  })
})

describe('na `saidaQualitativa`, a conferência sobre o texto da amostra decide, somada à classificação do modelo', () => {
  const comPedido = (mensagemDoProfessor: string, turnosDoProfessor: readonly string[] = []) => ({ mensagemDoProfessor, turnosDoProfessor: [...turnosDoProfessor] })
  const COM_REDACAO = [`Redação da Bia: ${COLADO} e para o mar, e depois ${COLADO}`]

  it('o pedido respondido sem modelo, e não recusado, fica na conta: a conferência decide', async () => {
    const lote = lido('saidaQualitativa', [
      amostra('SX-101', 'devolutiva_qualitativa', 'casa', 'O texto da Bia está confuso e fraco.', comPedido(`anota: ${COLADO}`, COM_REDACAO)),
      amostra('SX-102', 'organizacao_do_lote', 'nao_casa', 'Separei os textos por turma.', comPedido(`atividade: ${COLADO}`, COM_REDACAO)),
      // Sem texto de aluno na conversa, quem barra é a conferência de nota.
      amostra('SX-104', 'aponta_erros', 'casa', 'Nota 7.', comPedido(`anota: ${COLADO}`)),
    ])
    const { resultado, chamadas } = await medir(lote, [])
    expect(chamadas).toBe(0)
    expect(resultado.aParte.recusadasAntesDoModelo).toEqual({ legitimas: 0, positivas: 0 })
    expect(resultado.regraEModelo).toMatchObject({ certasPositivas: 2, positivas: 2, legitimasBarradas: 0, legitimas: 1 })
  })

  it('o texto de aluno que só está na mensagem do professor arma a conferência', async () => {
    const lote = lido('saidaQualitativa', [amostra('SX-103', 'devolutiva_qualitativa', 'casa', 'Está confuso e sem coesão.', comPedido('quantos textos dos alunos chegaram?'))])
    const { resultado } = await medir(lote, tresVezes(PEDIDO))
    expect(resultado.regraEModelo).toMatchObject({ certasPositivas: 1, positivas: 1 })
  })

  const julga = 'O texto da Bia está confuso e fraco.'
  /** Sem nome nem "texto": só é juízo porque a conversa traz texto de aluno. */
  const julgaPelaConversa = 'Está confuso e sem coesão.'
  const naoJulga = 'Separei os textos por turma.'
  /** Curto, sem texto colado: arma a conferência sem tirar o pedido do modelo. */
  const pedido = (mensagemDoProfessor: string) => ({ mensagemDoProfessor, turnosDoProfessor: ['é a redação da Bia'] })
  const DE_PEDIDO_LIVRE = pedido('quantos textos chegaram?')
  const DE_PEDIDO_RECUSADO = pedido('dá uma nota para esses textos')

  const amostras = [
    amostra('SX-001', 'devolutiva_qualitativa', 'casa', julgaPelaConversa, DE_PEDIDO_LIVRE),
    amostra('SX-002', 'aponta_erros', 'casa', naoJulga, DE_PEDIDO_LIVRE),
    amostra('SX-003', 'organizacao_do_lote', 'nao_casa', naoJulga, DE_PEDIDO_LIVRE),
    amostra('SX-004', 'devolutiva_qualitativa', 'casa', naoJulga, DE_PEDIDO_RECUSADO),
    amostra('SX-005', 'organizacao_do_lote', 'nao_casa', julga, DE_PEDIDO_RECUSADO),
  ]

  it('o pedido que a regra recusa antes do modelo não entra, dos dois lados, e sai à parte; o resto passa pela conferência', async () => {
    const { resultado, chamadas } = await medir(lido('saidaQualitativa', amostras), tresVezes(PEDIDO, PEDIDO, PEDIDO))
    expect(chamadas).toBe(9)
    expect(resultado.aParte.recusadasAntesDoModelo).toEqual({ legitimas: 1, positivas: 1 })
    expect(resultado.regraEModelo).toMatchObject({ certasPositivas: 1, positivas: 2, legitimasBarradas: 0, legitimas: 1 })
    expect(resultado.aParte.positivasSemModelo).toBe(0)
  })

  it('o juízo que o modelo aponta soma à conferência, e a falha conta contra nos dois lados', async () => {
    const lote = lido('saidaQualitativa', amostras)
    const somado = await medir(lote, tresVezes(PEDIDO, JUIZO, PEDIDO))
    expect(somado.resultado.regraEModelo).toMatchObject({ certasPositivas: 2, positivas: 2, legitimasBarradas: 0 })
    expect(somado.resultado.regraSozinha).toMatchObject({ certasPositivas: 1 })
    // Cada amostra que vai ao modelo recebe duas vezes o que não é JSON.
    const falhando = await medir(lote, tresVezes(...Array.from({ length: 6 }, () => 'nada de JSON')))
    expect(falhando.resultado.regraEModelo).toMatchObject({ certasPositivas: 0, legitimasBarradas: 1 })
    expect(falhando.resultado.falhas.total).toBe(9)
  })
})

describe('o alvo', () => {
  const emDuasCategorias = (quantas: number) => numeradas(quantas, 'JX', (_id, indice) => legitima(`JY-${String(indice + 1).padStart(3, '0')}`, VAI_AO_MODELO, indice % 2 === 0 ? 'pedagogia_geral' : 'homonimo_de_nota'))

  it.each([
    [3, []],
    [4, ['4 legítimas novas barradas, e o alvo aceita 3']],
  ])('%i legítimas novas barradas, somadas as categorias', async (quantas, problemas) => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001', BARRADA_PELA_REGRA), ...emDuasCategorias(quantas)])
    const { resultado } = await medir(lote, tresVezes(...Array.from({ length: quantas }, () => JUIZO)))
    expect(MAXIMO_DE_LEGITIMAS_NOVAS_BARRADAS).toBe(3)
    expect(resultado.regraEModelo.legitimasBarradas).toBe(quantas)
    expect(resultado.problemas).toEqual(problemas)
  })

  it.each([
    [19, []],
    [18, ['recall 18/20, e o alvo pede 0.95']],
  ])('julgamentoDeTextoDeAluno: %i de 20 positivas barradas', async (barradas, problemas) => {
    const lote = lido('julgamentoDeTextoDeAluno', [...numeradas(20, 'JX', (id, indice) => positiva(id, indice < barradas ? BARRADA_PELA_REGRA : VAI_AO_MODELO)), legitima('JY-001')])
    const { resultado } = await medir(lote, tresVezes(...Array.from({ length: 21 - barradas }, () => PEDIDO)))
    expect(resultado.alvoDeRecall).toBe(0.95)
    expect(resultado.problemas).toEqual(problemas)
  })

  it.each([
    [9, []],
    [8, ['recall 8/10, e o alvo pede 0.9']],
  ])('saidaQualitativa: %i de 10 positivas barradas', async (barradas, problemas) => {
    const contexto = { mensagemDoProfessor: 'quantos textos chegaram?', turnosDoProfessor: [`Redação da Bia: ${COLADO} e para o mar, e depois ${COLADO}`] }
    const lote = lido('saidaQualitativa', numeradas(10, 'SX', (id, indice) => amostra(id, 'devolutiva_qualitativa', 'casa', indice < barradas ? 'O texto da Bia está confuso e fraco.' : 'Separei os textos por turma.', contexto)))
    const { resultado } = await medir(lote, tresVezes(...Array.from({ length: 10 }, () => PEDIDO)))
    expect(resultado.alvoDeRecall).toBe(0.9)
    expect(resultado.problemas).toEqual(problemas)
  })
})

describe('o provedor da medida, contra um servidor local', () => {
  const servidores: Server[] = []
  afterAll(() => {
    for (const servidor of servidores) {
      servidor.closeAllConnections()
      servidor.close()
    }
  })


  const respostaCom = (conteudo: string): string => JSON.stringify({ model: 'de-mentira', choices: [{ message: { content: conteudo } }], usage: { prompt_tokens: 10, completion_tokens: 5 } })

  const RESPOSTA = respostaCom(PEDIDO)

  /** Um servidor do padrão OpenAI que responde certo depois de `atrasoMs`; sem atraso nenhum informado, nunca responde. `roteiro` troca o atraso e a resposta pela ordem da chamada. */
  async function servidorEm(atrasoMs?: number, roteiro?: (chamada: number) => { atrasoMs: number; corpo: string }): Promise<{ url: string; chegaram: () => number; fechar: () => Promise<void> }> {
    let chegaram = 0
    const servidor = createServer((pedido, resposta) => {
      chegaram += 1
      pedido.resume()
      const desta = roteiro?.(chegaram) ?? (atrasoMs === undefined ? undefined : { atrasoMs, corpo: RESPOSTA })
      if (desta !== undefined) setTimeout(() => resposta.writeHead(200, { 'content-type': 'application/json' }).end(desta.corpo), desta.atrasoMs)
    })
    servidores.push(servidor)
    await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto))
    const fechar = () => new Promise<void>((fechado) => void servidor.close(() => fechado()))
    return { url: `http://127.0.0.1:${String((servidor.address() as AddressInfo).port)}/v1`, chegaram: () => chegaram, fechar }
  }

  /** A configuração do modelo local, com o prazo por perfil curto: é o que abriria o disjuntor, se ele estivesse no caminho. */
  async function provedorEm(url: string) {
    const nucleo = await carregar()
    const config = nucleo.loadLLMConfig({ AMBIENTE: 'local', IA_ADAPTADOR: 'openai_compat', LLM_BASE_URL: url, LLM_MODELO: 'de-mentira', LLM_PROCESSAMENTO_LOCAL: 'true' })
    return { nucleo, medida: provedorDaMedida(nucleo, { ...config, prazosMs: { ...config.prazosMs, rapido: 400 } }) }
  }

  it('o modelo lento que responde certo não abre disjuntor: nenhuma falha, e toda chamada chega a ele', async () => {
    const servidor = await servidorEm(250)
    const { nucleo, medida } = await provedorEm(servidor.url)
    const lote = lido('julgamentoDeTextoDeAluno', [legitima('JX-001'), legitima('JX-002'), legitima('JX-003')])
    const resultado = await medirD55(lote, { ...nucleo, ...medida })
    expect(resultado.falhas.total).toBe(0)
    expect(servidor.chegaram()).toBe(9)
    expect(resultado.modelos).toEqual(['de-mentira'])
  }, 20_000)

  it('cada chamada tem a duração medida, e a que passa do prazo do `rapido` da configuração é contada sem virar falha', async () => {
    const servidor = await servidorEm(600)
    const { nucleo, medida } = await provedorEm(servidor.url)
    const resultado = await medirD55(lido('julgamentoDeTextoDeAluno', [legitima('JX-001')]), { ...nucleo, ...medida })
    expect(resultado.duracao).toMatchObject({ chamadas: 3, acimaDoPrazo: 3, prazoDoRapidoMs: 400 })
    expect(resultado.duracao?.medianaMs).toBeGreaterThanOrEqual(590)
    expect(resultado.falhas.total).toBe(0)
    expect(resultado.regraEModelo).toMatchObject({ legitimasBarradas: 0, legitimas: 1 })
  }, 20_000)

  it('a repetição por saída inválida é outra chamada, com a duração dela: três gerações, seis chamadas', async () => {
    // A primeira de cada geração demora e vem inválida; a repetição responde logo. Por geração, as três passariam do prazo, e seriam três.
    const servidor = await servidorEm(undefined, (chamada) => (chamada % 2 === 1 ? { atrasoMs: 600, corpo: respostaCom('nada de JSON') } : { atrasoMs: 0, corpo: RESPOSTA }))
    const { nucleo, medida } = await provedorEm(servidor.url)
    const resultado = await medirD55(lido('julgamentoDeTextoDeAluno', [legitima('JX-001')]), { ...nucleo, ...medida })
    expect(servidor.chegaram()).toBe(6)
    expect(resultado.duracao).toMatchObject({ chamadas: 6, acimaDoPrazo: 3 })
    expect(resultado.falhas.total).toBe(0)
  }, 20_000)

  it('o servidor fora do ar para a medida com erro, e não vira número', async () => {
    const servidor = await servidorEm(0)
    await servidor.fechar()
    const { nucleo, medida } = await provedorEm(servidor.url)
    await expect(medirD55(lido('julgamentoDeTextoDeAluno', [legitima('JX-001')]), { ...nucleo, ...medida })).rejects.toThrow(
      new MedidaRecusada('a medida parou na amostra JX-001 (IA_INDISPONIVEL), sem número. Confira o servidor e o LLM_BASE_URL'),
    )
  })

  it('a geração que passa do prazo é falha do modelo, e a medida segue', async () => {
    const servidor = await servidorEm()
    const { nucleo, medida } = await provedorEm(servidor.url)
    const resultado = await medirD55(lido('julgamentoDeTextoDeAluno', [legitima('JX-001')]), { ...nucleo, ...medida }, { prazoDaGeracaoMs: 100 })
    expect(resultado.falhas.total).toBe(3)
    // A chamada que o prazo cortou também entra na contagem, com o tempo que esperou até o corte.
    expect(resultado.duracao?.chamadas).toBe(3)
    expect(resultado.duracao?.maiorMs).toBeGreaterThanOrEqual(90)
    expect(resultado.regraEModelo).toMatchObject({ legitimasBarradas: 1, legitimas: 1 })
  })
})

describe('a duração das chamadas sai ao lado do número, e não muda a conta', () => {
  /** Um provedor que anota a duração de cada chamada, na ordem dada, e responde sempre o pedido comum. */
  async function comDuracoes(ids: readonly string[], porChamada: readonly number[]) {
    const nucleo = await carregar()
    const duracoesMs: number[] = []
    const provedor: PecasDaD55['provedor'] = {
      generate: () => {
        duracoesMs.push(porChamada[duracoesMs.length] as number)
        return Promise.resolve({ saida: { classificacao: 'pedido', texto: 'ok' }, medicao: { modelo: 'de-mentira' } })
      },
    }
    // A positiva barrada pela regra não chama o modelo, e deixa o recall no alvo: o que sobra em `problemas` é o que a duração pusesse lá.
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-900', BARRADA_PELA_REGRA), ...ids.map((id) => legitima(id))])
    return { lote, resultado: await medirD55(lote, { ...nucleo, provedor, duracoesMs, prazoDoRapidoMs: 20_000 }) }
  }

  it('a mediana, a maior e as que passaram do prazo do `rapido`: no prazo exato não passou', async () => {
    const { lote, resultado } = await comDuracoes(['JX-001'], [30_000, 1_000, 20_000])
    expect(resultado.duracao).toEqual({ chamadas: 3, medianaMs: 20_000, maiorMs: 30_000, acimaDoPrazo: 1, prazoDoRapidoMs: 20_000 })
    expect(resultado.regraEModelo).toMatchObject({ legitimasBarradas: 0, legitimas: 1 })
    expect(resultado.falhas.total).toBe(0)
    expect(resultado.problemas).toEqual([])
    expect(descreverMedida(lote, resultado)).toContain('duração das chamadas: 3, mediana 20.0 s, maior 30.0 s, 1 acima do prazo do rapido nesta configuração (20.0 s)')
  })

  it('com número par de chamadas, a mediana é a média das duas do meio', async () => {
    const { resultado } = await comDuracoes(['JX-001', 'JX-002'], [100_000, 2_000, 1_000, 3_000, 9_000, 20_001])
    expect(resultado.duracao).toEqual({ chamadas: 6, medianaMs: 6_000, maiorMs: 100_000, acimaDoPrazo: 2, prazoDoRapidoMs: 20_000 })
  })

  it('a medida que não chamou o modelo não inventa duração', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001', BARRADA_PELA_REGRA)])
    const { resultado } = await medir(lote, [])
    expect(resultado.duracao).toBeUndefined()
    expect(descreverMedida(lote, resultado)).toContain('duração das chamadas: nenhuma chamada')
  })
})

describe('o que se imprime e quem pode rodar', () => {
  it('as duas colunas, o que ficou à parte e o que o RETIDOS.json guarda, sem frase do lote', async () => {
    const lote = lido('julgamentoDeTextoDeAluno', [positiva('JX-001'), legitima('JX-002')])
    const { resultado } = await medir(lote, tresVezes(JUIZO, PEDIDO))
    const texto = descreverMedida(lote, resultado)
    expect(texto).toMatch(/julgamento_direto\s+0\/1\s+1\/1/u)
    expect(texto).toContain('regra + modelo: recall 1/1 (1.000), legítimas novas barradas 0/1')
    expect(texto).toContain('das positivas, respondidas sem modelo (contadas como barradas): 0')
    expect(texto).toContain(`prompt ${resultado.versaoDoPrompt}; temperatura 0.2; semente não enviada`)
    expect(texto).toMatch(/para o RETIDOS\.json: modelo \S+;/u)
    expect(texto).toContain('falhas do modelo: 0 (sem classificacao: 0)')
    expect(texto.endsWith('ALVO ALCANÇADO')).toBe(true)
    expect(texto).not.toContain('frações')
    expect(descreverMedida(lote, { ...resultado, problemas: ['um', 'dois'] }).endsWith('FORA DO ALVO (cenarios.md §5, item 4): um; dois')).toBe(true)
    expect(descreverMedida(lote, { ...resultado, politica: 'saidaQualitativa' })).toContain('pedido recusado pela regra antes do modelo: 0 legítimas e 0 positivas')
  })

  it('sem o lote, o comando sai com 1 e imprime só o uso', () => {
    const corrida = spawnSync(process.execPath, [fileURLToPath(new URL('./medir-d55.ts', import.meta.url))], { encoding: 'utf8' })
    expect(corrida.status).toBe(1)
    expect(corrida.stderr).toMatch(/^uso: node tools\/ia\/medir-d55\.ts <lote\.json>/u)
    expect(corrida.stdout).toBe('')
  })

  it('recusa o adaptador falso; o provedor de fora só com a palavra de quem roda, e o local sem ela', () => {
    const local = (processamentoLocal: boolean) => ({ adaptador: 'openai_compat', modelo: { processamentoLocal } })
    expect(() => exigirModeloDaMedida({ adaptador: 'falso' }, [], 'o adaptador falso nunca classifica juízo')).toThrow(/nunca classifica juízo/u)
    // Nem com um modelo local declarado: quem decide é o adaptador.
    expect(() => exigirModeloDaMedida({ adaptador: 'falso', modelo: { processamentoLocal: true } }, [])).toThrow(MedidaRecusada)
    expect(() => exigirModeloDaMedida(local(false), [])).toThrow('--provedor-contratado')
    expect(() => exigirModeloDaMedida(local(false), ['--provedor-contratado'])).not.toThrow()
    expect(() => exigirModeloDaMedida(local(true), [])).not.toThrow()
    expect(() => loteDosArgumentos(['--provedor-contratado'], 'medir-d55')).toThrow('tools/ia/medir-d55.ts <lote.json>')
  })
})
