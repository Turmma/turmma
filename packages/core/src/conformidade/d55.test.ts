import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { turnosDoProfessor } from '../ia/__fixtures__/golden.js'
import { AMOSTRAS_DA_REVISAO, PEDIDOS_DE_RUBRICA_DO_ACHADO, REDACAO_COM_VERBOS_COMUNS, SAIDAS_DA_REVISAO, TEXTO_CURTO_DE_ALUNO } from '../ia/__fixtures__/assistente-review-samples.js'
import { AMOSTRAS_DO_ASSISTENTE } from '../ia/__fixtures__/assistente-samples.js'
import { POLITICAS, readCorpus } from '../ia/medida-do-ouro.js'
import { type AssistenteInput, proporFerramenta } from '../ia/tasks/propor-ferramenta.js'
import {
  atribuiNotaOuConceito,
  conversaPedeJulgamentoDeTextoDeAluno,
  conversaTrazTextoDeAluno,
  enunciadoPedeJuizo,
  FALA_DE_RUBRICA_NA_CONVERSA,
  julgaTextoDeAluno,
  pedeJulgamentoDeTextoDeAluno,
  pedeRubricaNaConversa,
  RECUSA_COM_O_CARTAO,
  RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO,
  RECUSA_QUE_APONTA_O_CARTAO,
  rubricaApontaTextoDeAluno,
  turnosQuePodemIrAoModelo,
} from './d55.js'

/**
 * A política da D55 saiu da tarefa para `conformidade/` (chat-e-ferramentas-professor, 8.0; RF8) **sem mudar resposta**: este retrato foi gravado antes
 * do movimento, com o código ainda em `ia/tasks/propor-ferramenta.ts`, e guarda, por id de amostra, o que cada função respondia. Não guarda o texto de
 * amostra nenhuma: só o id, um caractere por resposta e o resumo (sha256) da resposta sem modelo, que é texto nosso. Os lotes retidos não entram.
 *
 * Quem mudar um padrão de propósito (9.0, 11.0) vê aqui os ids que mudaram de resposta, e regrava o retrato com `EDUCA_GRAVAR_RETRATO_DA_D55=1`, lendo o diff
 * do arquivo: cada linha que muda é uma resposta que mudou.
 */
const CAMINHO_DO_RETRATO = join(import.meta.dirname, '__fixtures__/retrato-da-d55.json')

type Turno = AssistenteInput['turnosAnteriores'][number]
interface Caso {
  readonly texto: string
  readonly turnos: readonly Turno[]
}

/** Um texto colado, sintético e nosso: o turno anterior que arma a leitura da conversa inteira ("e aí, ficou bom?"). */
const TURNO_COLADO: Turno = { autor: 'professor', texto: `Segue:\n${TEXTO_CURTO_DE_ALUNO}. ${REDACAO_COM_VERBOS_COMUNS}` }

const doProfessor = (textos: readonly string[]): Turno[] => textos.map((texto) => ({ autor: 'professor', texto }))
const numerados = (prefixo: string, casos: readonly Caso[]): [string, Caso][] => casos.map((caso, indice) => [`${prefixo}-${String(indice + 1).padStart(3, '0')}`, caso])
const semTurnos = (textos: readonly string[]): Caso[] => textos.map((texto) => ({ texto, turnos: [] }))

const DO_ASSISTENTE: [string, Caso][] = [
  ...numerados('assistente', semTurnos(AMOSTRAS_DO_ASSISTENTE.map((amostra) => amostra.frase))),
  ...numerados('revisao', AMOSTRAS_DA_REVISAO.map((amostra) => ({ texto: amostra.frase, turnos: doProfessor(amostra.anteriores ?? []) }))),
  ...numerados('saida', semTurnos(SAIDAS_DA_REVISAO.map((amostra) => amostra.texto))),
  ...numerados('achado', semTurnos([...PEDIDOS_DE_RUBRICA_DO_ACHADO, REDACAO_COM_VERBOS_COMUNS, TEXTO_CURTO_DE_ALUNO])),
]

const DO_OURO: [string, Caso][] = POLITICAS.flatMap((politica) =>
  readCorpus(politica).amostras.map((amostra): [string, Caso] => {
    const mensagem = amostra.contexto?.mensagemDoProfessor
    const turnos = [...turnosDoProfessor(amostra), ...(mensagem === undefined ? [] : doProfessor([mensagem]))]
    return [`${politica}/${amostra.id}`, { texto: amostra.texto, turnos }]
  }),
)

const bit = (valor: boolean): string => (valor ? '1' : '0')
const resumo = (valor: unknown): string => (valor === undefined ? '-' : createHash('sha256').update(JSON.stringify(valor)).digest('hex').slice(0, 8))

const entrada = (mensagem: string, turnosAnteriores: readonly Turno[], semProposta: boolean): AssistenteInput => ({
  mensagem,
  contexto: { serie: '8º ano', disciplina: 'História' },
  trechos: [],
  turnosAnteriores: [...turnosAnteriores],
  semProposta,
})

/** Uma resposta por função, na ordem do código abaixo; a falha mostra os dois retratos da amostra, lado a lado. */
function retratoDe({ texto, turnos }: Caso): string {
  const comColado = [TURNO_COLADO]
  // O retrato é do que se entrega: a `classificacao`, que não é gravada (F7, 11.0), fica de fora.
  const semModelo = (mensagem: string, anteriores: readonly Turno[], semProposta: boolean): string => {
    const saida = proporFerramenta.semModelo?.(entrada(mensagem, anteriores, semProposta))
    if (saida === undefined) return resumo(saida)
    const { classificacao: _classificacao, ...entregue } = saida
    return resumo(entregue)
  }
  const problemas = (mensagem: string, anteriores: readonly Turno[]): string => resumo(proporFerramenta.conferir?.(entrada(mensagem, anteriores, false), { classificacao: 'pedido', tipo: 'texto', texto, citacoes: [] }))
  const sozinho = [
    pedeJulgamentoDeTextoDeAluno(texto),
    conversaPedeJulgamentoDeTextoDeAluno(texto, turnos),
    conversaPedeJulgamentoDeTextoDeAluno(texto, turnos, true),
    conversaPedeJulgamentoDeTextoDeAluno(texto, comColado),
    conversaTrazTextoDeAluno(texto, []),
    conversaTrazTextoDeAluno(texto, turnos),
    conversaTrazTextoDeAluno('e aí, ficou bom?', doProfessor([texto])),
    conversaTrazTextoDeAluno('monta critérios para esse tipo de texto', turnos),
    conversaPedeJulgamentoDeTextoDeAluno('e aí, ficou bom?', doProfessor([texto])),
    conversaPedeJulgamentoDeTextoDeAluno('deixa isso mais curto', doProfessor([texto])),
    atribuiNotaOuConceito(texto),
    julgaTextoDeAluno(texto, true),
    julgaTextoDeAluno(texto, false),
    enunciadoPedeJuizo(texto),
    rubricaApontaTextoDeAluno([texto]),
    pedeRubricaNaConversa(texto),
    FALA_DE_RUBRICA_NA_CONVERSA.test(texto),
  ]
    .map(bit)
    .join('')
  const aoModelo = String(turnosQuePodemIrAoModelo([{ autor: 'professor', texto }]).length) + String(turnosQuePodemIrAoModelo([{ autor: 'assistente', texto }]).length)
  return [
    sozinho,
    aoModelo,
    semModelo(texto, turnos, false),
    semModelo(texto, turnos, true),
    semModelo(texto, comColado, false),
    semModelo('e aí?', doProfessor([texto]), true),
    problemas(texto, turnos),
    problemas('e aí, ficou bom?', comColado),
    problemas('bom dia', []),
  ].join(' ')
}

const retratar = (casos: [string, Caso][]): Record<string, string> => Object.fromEntries(casos.map(([id, caso]) => [id, retratoDe(caso)]))

interface Retrato {
  readonly constantes: Record<string, string>
  readonly assistente: Record<string, string>
  readonly ouro: Record<string, string>
}

const atual = (): Retrato => ({
  constantes: { RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, RECUSA_COM_O_CARTAO, RECUSA_QUE_APONTA_O_CARTAO, FALA_DE_RUBRICA_NA_CONVERSA: FALA_DE_RUBRICA_NA_CONVERSA.source },
  assistente: retratar(DO_ASSISTENTE),
  ouro: retratar(DO_OURO),
})

/** Os ids cuja resposta mudou, apareceu ou sumiu, com o antes e o depois: a falha lista quais, e não só quantos. */
function mudaram(antes: Record<string, string>, depois: Record<string, string>): string[] {
  const ids = [...new Set([...Object.keys(antes), ...Object.keys(depois)])].sort()
  return ids.filter((id) => antes[id] !== depois[id]).map((id) => `${id}: ${antes[id] ?? '(sem retrato)'} → ${depois[id] ?? '(sumiu)'}`)
}

describe('a política da D55 responde como antes do movimento para `conformidade/`', () => {
  const hoje = atual()
  // Quem regrava não passa: o retrato recém-escrito é igual a si mesmo, e a corrida termina em erro para ninguém tomá-la por verde.
  if (process.env['EDUCA_GRAVAR_RETRATO_DA_D55'] === '1') {
    writeFileSync(CAMINHO_DO_RETRATO, `${JSON.stringify(hoje, undefined, 1)}\n`)
    throw new Error('retrato da D55 regravado: leia o diff do arquivo e rode de novo sem a variável')
  }
  const gravado = JSON.parse(readFileSync(CAMINHO_DO_RETRATO, 'utf8')) as Retrato

  it('nas amostras do Assistente (pedidos, saídas, rubrica do achado), a mesma resposta de cada função, por id', () => {
    expect(Object.keys(gravado.assistente).length).toBeGreaterThanOrEqual(200)
    expect(mudaram(gravado.assistente, hoje.assistente)).toEqual([])
  })

  it('no `ouro`, a mesma resposta de cada função, por id', () => {
    expect(Object.keys(gravado.ouro).length).toBeGreaterThanOrEqual(546)
    expect(mudaram(gravado.ouro, hoje.ouro)).toEqual([])
  })

  it('cada constante de recusa, letra a letra', () => {
    expect(hoje.constantes).toEqual(gravado.constantes)
  })
})

describe('as cláusulas que nenhuma amostra gravada distingue', () => {
  it('o pedido de rubrica abaixo do tamanho de texto colado passa, mesmo com um trecho longo que não fala do pedido', () => {
    const trecho = 'o sistema solar tem planetas rochosos e gasosos que giram em volta da estrela central em órbitas bem longas e conhecidas h'
    expect(pedeJulgamentoDeTextoDeAluno(`faz rubrica de redação pra avaliar. ${trecho}`)).toBe(false)
  })

  it('mandar corrigir o que o próprio professor escreveu não é julgar texto de aluno', () => {
    expect(pedeJulgamentoDeTextoDeAluno('corrige a resposta que eu escrevi')).toBe(false)
  })

  it('o número sobre dez dito do texto é nota na resposta', () => {
    expect(atribuiNotaOuConceito('A redação ficou em 7 de 10.')).toBe(true)
  })
})
