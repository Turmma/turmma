import {
  MAXIMO_DE_CRITERIOS_DA_RUBRICA,
  MAXIMO_DE_NIVEIS_DO_CRITERIO,
  MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA,
  MINIMO_DE_NIVEIS_DO_CRITERIO,
  parametrosDaRubricaSchema,
  type FormatoDaDiscursiva,
  type ParametrosDaRubrica,
} from '@educa/shared'
import { formatNumber } from '../../../format'
import { readContexto } from '../comum/turmas-da-professora'

/**
 * O formulário do cartão Rubrica, sem React (assistente-e-papel-na-discursiva; RF2, Tech Spec §3 e §9): o rascunho, o que falta em cada campo e o que vai à API. O contrato (`parametrosDaRubricaSchema`) é quem
 * decide; aqui a tela diz o que corrigir antes de mandar. **Nada daqui vem da caixa de pedido** (RF3): o rascunho começa só com a turma.
 */

/** Os três avisos fixos do cartão: não é lugar de texto de aluno, a IA não corrige nem dá nota (D55) e a rubrica se lê antes de aplicar. */
export const AVISOS_DA_RUBRICA = [
  'Aqui não é lugar de texto de aluno: escreva o que a questão pede, e não o que um aluno escreveu.',
  'A IA monta a rubrica. Ela não corrige, não avalia nem dá nota: a correção é sua.',
  'Leia a rubrica antes de aplicar.',
] as const

export const NIVEIS_PADRAO = 4
export const MAXIMO_DO_GENERO = 80
export const MAXIMO_DO_NOME_DO_CRITERIO = 80
export const MAXIMO_DO_NOME_DO_NIVEL = 40

export const ROTULOS_DO_FORMATO: Readonly<Record<FormatoDaDiscursiva, string>> = { discursiva: 'Questão discursiva', redacao: 'Redação' }
export const rotuloDoEnunciadoDaRubrica = (formato: FormatoDaDiscursiva): string => (formato === 'redacao' ? 'Tema da redação' : 'Enunciado da questão')

/** As escolhas do campo "Níveis por critério": de 2 a 6. */
export const OPCOES_DE_NIVEIS = Array.from({ length: MAXIMO_DE_NIVEIS_DO_CRITERIO - MINIMO_DE_NIVEIS_DO_CRITERIO + 1 }, (_, indice) => String(MINIMO_DE_NIVEIS_DO_CRITERIO + indice)).map((valor) => ({ valor, rotulo: `${valor} níveis` }))

export interface CriterioDigitado {
  readonly chave: string
  readonly nome: string
}

export interface RascunhoDaRubrica {
  /** O valor do seletor de turma e disciplina, ou vazio. */
  readonly turma: string
  readonly formato: FormatoDaDiscursiva
  readonly enunciado: string
  readonly genero: string
  readonly criterios: readonly CriterioDigitado[]
  readonly niveis: number
  /** Um nome por posição, até o máximo de níveis: só os primeiros `niveis` valem. */
  readonly nomes: readonly string[]
}

export function rascunhoDaRubrica(turma: string): RascunhoDaRubrica {
  return { turma, formato: 'discursiva', enunciado: '', genero: '', criterios: [], niveis: NIVEIS_PADRAO, nomes: Array.from({ length: MAXIMO_DE_NIVEIS_DO_CRITERIO }, () => '') }
}

let contadorDeChaves = 0
/** Uma chave de lista que não muda quando a posição muda: tirar o critério 1 não passa o texto dele ao 2. */
export function criterioNovo(): CriterioDigitado {
  contadorDeChaves += 1
  return { chave: `r${String(contadorDeChaves)}`, nome: '' }
}

/** Pode acrescentar critério? O 6º entra, o 7º não. */
export const cabeOutroCriterio = (criterios: readonly CriterioDigitado[]): boolean => criterios.length < MAXIMO_DE_CRITERIOS_DA_RUBRICA

export interface Pendencia {
  /** O `data-campo` de quem recebe o foco. */
  readonly campo: string
  /** Como o resumo nomeia o campo. */
  readonly rotulo: string
  /** O que fazer, embaixo do campo. */
  readonly mensagem: string
}

export interface Conferencia {
  readonly pendencias: readonly Pendencia[]
  /** O que a API recebe, só sem pendência. */
  readonly parametros?: ParametrosDaRubrica
}

/** Como a conferência da saída compara nomes: sem caixa, acento nem espaço nas pontas. */
const comparavel = (texto: string): string => texto.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR')

function repetido(nomes: readonly string[], posicao: number): boolean {
  const nome = comparavel(nomes[posicao] ?? '')
  return nomes.slice(0, posicao).some((outro) => comparavel(outro) === nome)
}

/** O que falta na turma, no enunciado e no gênero. */
function pendenciasDaQuestao(rascunho: RascunhoDaRubrica): Pendencia[] {
  const pendencias: Pendencia[] = []
  const pedir = (campo: string, rotulo: string, mensagem: string) => pendencias.push({ campo, rotulo, mensagem })
  if (readContexto(rascunho.turma) === undefined) pedir('turma', 'Turma e disciplina', 'Escolha uma opção em "Turma e disciplina".')
  const rotuloDoEnunciado = rotuloDoEnunciadoDaRubrica(rascunho.formato)
  const enunciado = rascunho.enunciado.trim()
  const teto = MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[rascunho.formato]
  if (enunciado === '') pedir('enunciado', rotuloDoEnunciado, `Preencha "${rotuloDoEnunciado}".`)
  else if (enunciado.length > teto) pedir('enunciado', rotuloDoEnunciado, `Use até ${formatNumber(teto)} caracteres em "${rotuloDoEnunciado}".`)
  if (rascunho.formato === 'redacao' && rascunho.genero.trim() === '') pedir('genero', 'Gênero', 'Diga o gênero do texto que o aluno vai escrever.')
  return pendencias
}

/** Nome vazio ou repetido numa lista de nomes, com o campo e o rótulo de cada posição. */
function pendenciasDosNomes(nomes: readonly string[], campo: string, rotulo: string, vazio: string, igual: string): Pendencia[] {
  return nomes.flatMap((nome, posicao) => {
    const problema = nome === '' ? vazio : repetido(nomes, posicao) ? igual : undefined
    return problema === undefined ? [] : [{ campo: `${campo}-${String(posicao)}`, rotulo: `${rotulo} ${String(posicao + 1)}`, mensagem: problema }]
  })
}

export function conferirRubrica(rascunho: RascunhoDaRubrica): Conferencia {
  const criterios = rascunho.criterios.map((criterio) => criterio.nome.trim())
  // Os nomes dos níveis são todos ou nenhum: a API recusa a lista com contagem diferente da dos níveis.
  const nomes = rascunho.nomes.slice(0, rascunho.niveis).map((nome) => nome.trim())
  const comNomes = nomes.some((nome) => nome !== '')
  const pendencias = [
    ...pendenciasDaQuestao(rascunho),
    ...pendenciasDosNomes(criterios, 'criterio', 'Critério', 'Dê um nome ao critério, ou remova-o.', 'Este critério já foi escrito. Dê outro nome, ou remova-o.'),
    ...pendenciasDosNomes(comNomes ? nomes : [], 'nivel', 'Nome do nível', 'Escreva o nome deste nível, ou apague o nome de todos.', 'Este nome já foi usado em outro nível.'),
  ]
  if (pendencias.length > 0) return { pendencias }
  const genero = rascunho.genero.trim()
  const lido = parametrosDaRubricaSchema.safeParse({
    ...readContexto(rascunho.turma),
    formato: rascunho.formato,
    enunciado: rascunho.enunciado.trim(),
    ...(genero === '' ? {} : { genero }),
    ...(criterios.length === 0 ? {} : { criterios }),
    niveis: rascunho.niveis,
    ...(comNomes ? { nomesDosNiveis: nomes } : {}),
  })
  // O que os campos não pegam e o contrato recusa: a tela diz uma frase só, sem código.
  return lido.success ? { pendencias, parametros: lido.data } : { pendencias: [{ campo: 'enunciado', rotulo: rotuloDoEnunciadoDaRubrica(rascunho.formato), mensagem: 'Confira os campos e tente de novo.' }] }
}

/** O pedido numa linha, para o formulário recolhido. **Sem o enunciado**: é texto longo, e o que está na tela é a rubrica. */
export function resumoDaRubrica(parametros: Pick<ParametrosDaRubrica, 'formato' | 'niveis'>, turma: string): string {
  return [turma, ROTULOS_DO_FORMATO[parametros.formato], `${String(parametros.niveis)} níveis`].filter((parte) => parte !== '').join(' · ')
}
