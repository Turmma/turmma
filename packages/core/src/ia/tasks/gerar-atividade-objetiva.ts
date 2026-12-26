import {
  citacaoSchema,
  conteudoDeAtividadeDoModeloSchema,
  criterioDaRubricaSchema,
  discursivaSchema,
  MAXIMO_DE_DISCURSIVAS_GERADAS,
  MAXIMO_DE_QUESTOES_POR_ATIVIDADE,
  nivelDaRubricaSchema,
  TAMANHO_MAXIMO_DO_TEMA,
  type QuestaoObjetiva,
  type Rubrica,
} from '@educa/shared'
import { z } from 'zod'
import {
  citacaoDaFrase,
  citacaoVeioDosTrechos,
  dadoEmJson,
  dadosDosTrechosDeGeracao,
  contextoDaTurmaSchema,
  habilidadesDaPagina,
  habilidadesDosTrechos,
  trechoDeGeracaoSchema,
  extrairFatos,
  frasesDoMaterial,
  habilidadeMaisProxima,
  termoComArtigo,
  type Fato,
  type FraseDoMaterial,
  type TrechoDeGeracao,
} from '../material.js'
import { PROMPT_GERAR_ATIVIDADE_OBJETIVA } from '../prompts/gerar-atividade-objetiva.js'
import { problemasDaRubricaGerada } from '../rubrica-gerada.js'
import { defineTask, MaterialSemConteudoAproveitavelError } from '../task.js'
import { capitalizar, cortar, hashEstavel, normalize, palavras, palavrasEmComum } from '../text.js'
import { atribuiNotaOuConceito } from '../../conformidade/d55.js'

export const atividadeObjetivaInputSchema = z.strictObject({
  /** O que o professor pediu, com as palavras dele. Vai ao modelo como dado. */
  tema: z.string().min(1).max(TAMANHO_MAXIMO_DO_TEMA),
  quantidade: z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  /** Quantas discursivas, além das objetivas (assistente-e-papel-na-discursiva; RF1). Ausente, nenhuma. */
  discursivas: z.number().int().min(0).max(MAXIMO_DE_DISCURSIVAS_GERADAS).optional(),
  contexto: contextoDaTurmaSchema,
  /**
   * Os trechos que a busca achou para o tema, cada um com as habilidades da BNCC da seção da página (classificacao-bncc, 10.0). Sem trecho não há o que citar, e por isso não há atividade. A questão leva uma
   * das habilidades da página que cita, ou nenhuma.
   */
  trechos: z.array(trechoDeGeracaoSchema).min(1).max(12),
})
export type AtividadeObjetivaInput = z.infer<typeof atividadeObjetivaInputSchema>

/**
 * A rubrica que o **modelo** escreve na atividade é mais estreita que a do professor (Tech Spec §3 e §8): até 4 critérios de até 4 níveis, com descrição de até 240. É o que cabe no teto de saída com três discursivas. O professor
 * edita até o limite do contrato (6 × 6, 400), que é o `rubricaSchema`.
 */
const nivelGeradoSchema = nivelDaRubricaSchema.extend({ descricao: z.string().trim().min(1).max(240) })
const criterioGeradoSchema = criterioDaRubricaSchema.extend({ niveis: z.array(nivelGeradoSchema).min(2).max(4) })
const rubricaGeradaSchema = z.strictObject({ criterios: z.array(criterioGeradoSchema).min(1).max(4) })

/** A discursiva gerada é sempre `discursiva` (a redação vem sozinha, e a atividade gerada tem objetiva) e **cita a página**. O que depende do formato (o limite) segue conferido pelo schema do contrato. */
const discursivaGeradaSchema = discursivaSchema.safeExtend({
  formato: z.literal('discursiva'),
  rubrica: rubricaGeradaSchema,
  citacao: citacaoSchema,
})
export type DiscursivaGerada = z.infer<typeof discursivaGeradaSchema>

const conteudoDeAtividadeGeradaSchema = conteudoDeAtividadeDoModeloSchema.extend({ discursivas: z.array(discursivaGeradaSchema).max(MAXIMO_DE_DISCURSIVAS_GERADAS).optional() })
export type ConteudoDeAtividadeGerada = z.infer<typeof conteudoDeAtividadeGeradaSchema>

/**
 * Quantas palavras seguidas do material, no enunciado, fazem dele uma cópia: uma frase citada para o aluno comentar passa (as do material têm de 10 a 25); o parágrafo colado no lugar da pergunta, não.
 */
export const PALAVRAS_SEGUIDAS_DE_UMA_COPIA = 30

const palavrasNormalizadas = (texto: string): string[] => palavras(normalize(texto))

/** O texto do trecho como a busca da cópia o compara. Normaliza-se uma vez por saída conferida, e não a cada discursiva: isso roda no event loop do `worker-ia` (regra 80). */
const textoDoMaterial = (trecho: TrechoDeGeracao): string => ` ${palavrasNormalizadas(trecho.texto).join(' ')} `

function copiaTrechoLongo(enunciado: string, materiais: readonly string[]): boolean {
  const doEnunciado = palavrasNormalizadas(enunciado)
  return doEnunciado.some((_, inicio) => {
    const janela = doEnunciado.slice(inicio, inicio + PALAVRAS_SEGUIDAS_DE_UMA_COPIA)
    return janela.length === PALAVRAS_SEGUIDAS_DE_UMA_COPIA && materiais.some((material) => material.includes(` ${janela.join(' ')} `))
  })
}

/**
 * Nota, conceito ou pontuação no nível de uma rubrica que o modelo escreveu (Tech Spec §7b). O nível numérico é pedido do professor, no cartão, e não passa por aqui.
 *
 * O nome do critério fica fora: a nota se escreve no nível, e é sobre nome e descrição de nível que a §7b fala, tanto aqui quanto na isenção do cartão (Tech Spec §8, "O que a atividade fixou").
 */
export const atribuiNotaNosNiveis = (rubrica: Rubrica): boolean => rubrica.criterios.some((criterio) => criterio.niveis.some((nivel) => atribuiNotaOuConceito(nivel.nome) || atribuiNotaOuConceito(nivel.descricao)))

const codigosDosTrechos = (trechos: readonly TrechoDeGeracao[]): ReadonlySet<string> => new Set(habilidadesDosTrechos(trechos).map((habilidade) => habilidade.codigo))

/** A página citada veio nos trechos, e a habilidade veio em algum deles (ou nenhuma): a mesma regra para a objetiva e para a discursiva. */
function problemasDaOrigem(item: Pick<QuestaoObjetiva, 'citacao' | 'habilidade'>, onde: string, codigos: ReadonlySet<string>, trechos: readonly TrechoDeGeracao[]): string[] {
  const problemas: string[] = []
  if (!citacaoVeioDosTrechos(item.citacao, trechos)) problemas.push(`${onde}: a citação aponta para a página ${item.citacao.pagina}, que não está nos trechos recebidos. Cite só material e página que vieram nos dados.`)
  if (item.habilidade !== null && !codigos.has(item.habilidade.codigo)) problemas.push(`${onde}: a habilidade precisa ser uma das recebidas, copiada como veio, ou null.`)
  return problemas
}

/** A origem como a da objetiva, o enunciado sem cópia do material e a rubrica conferida. */
function problemasDasDiscursivas(discursivas: readonly DiscursivaGerada[], entrada: Pick<AtividadeObjetivaInput, 'trechos'>): string[] {
  const codigos = codigosDosTrechos(entrada.trechos)
  const materiais = entrada.trechos.map(textoDoMaterial)
  return discursivas.flatMap((discursiva, indice) => {
    const onde = `Discursiva ${indice + 1}`
    const problemas = problemasDaOrigem(discursiva, onde, codigos, entrada.trechos)
    if (copiaTrechoLongo(discursiva.enunciado, materiais)) problemas.push(`${onde}: o enunciado copia um trecho longo do material. Escreva a pergunta com as suas palavras.`)
    if (atribuiNotaNosNiveis(discursiva.rubrica)) problemas.push(`${onde}: a rubrica não tem nota, pontos nem conceito. Descreva o que o texto apresenta em cada nível.`)
    return [...problemas, ...problemasDaRubricaGerada(discursiva.rubrica, onde)]
  })
}

/**
 * Página citada que veio nos trechos, habilidade que veio em algum trecho (ou nenhuma), quatro alternativas diferentes. A habilidade que veio num trecho mas não na página citada **não** é saída inválida: o
 * `concluir` da ferramenta a anula na gravação (Tech Spec, seção 5, "Geração").
 */
export function problemasDasQuestoes(questoes: readonly QuestaoObjetiva[], entrada: Pick<AtividadeObjetivaInput, 'trechos'>): string[] {
  const codigos = codigosDosTrechos(entrada.trechos)
  return questoes.flatMap((questao, indice) => {
    const onde = `Questão ${indice + 1}`
    const problemas = problemasDaOrigem(questao, onde, codigos, entrada.trechos)
    if (new Set(questao.alternativas.map(normalize)).size !== questao.alternativas.length) problemas.push(`${onde}: as quatro alternativas precisam ser diferentes entre si.`)
    return problemas
  })
}

function alternativaDoFato(fato: Fato): string {
  return cortar(fato.numerico ? fato.complemento : `${capitalizar(fato.complemento)}.`, 400)
}

function enunciadoDoFato(fato: Fato): string {
  const alvo = termoComArtigo(fato)
  if (fato.copula !== 'é' && fato.copula !== 'são') return `Segundo o material, a que ${fato.copula.replace(/ a$/, '')} ${alvo}?`
  if (fato.numerico) return `Segundo o material, ${fato.copula === 'são' ? 'quais são' : 'qual é'} ${alvo}?`
  return `Segundo o material, o que ${fato.copula} ${alvo}?`
}

const textoDoFato = (fato: Fato): string => `${fato.termo} ${fato.complemento}`

/**
 * Os distratores são as definições de outros termos do mesmo material: primeiro as do mesmo tipo (valor com valor,
 * definição com definição), depois as que mais têm palavras em comum com a correta, que são as que um aluno
 * confundiria, e por fim as mais próximas no texto. Definição de outro assunto se elimina só de ler.
 */
function distratoresDoFato(fatos: readonly Fato[], indice: number, certo: Fato): string[] {
  const usados = new Set([normalize(alternativaDoFato(certo))])
  const candidatos = fatos
    .map((fato, posicao) => ({ fato, posicao, afinidade: palavrasEmComum(textoDoFato(certo), textoDoFato(fato)) }))
    .filter(({ posicao }) => posicao !== indice)
    .sort(
      (a, b) =>
        Number(b.fato.numerico === certo.numerico) - Number(a.fato.numerico === certo.numerico) ||
        b.afinidade - a.afinidade ||
        Math.abs(a.posicao - indice) - Math.abs(b.posicao - indice) ||
        a.posicao - b.posicao,
    )
  const distratores: string[] = []
  for (const { fato } of candidatos) {
    const alternativa = alternativaDoFato(fato)
    if (usados.has(normalize(alternativa))) continue
    usados.add(normalize(alternativa))
    distratores.push(alternativa)
    if (distratores.length === 3) break
  }
  return distratores
}

/** A posição da correta sai do próprio texto: muda de questão para questão e é sempre a mesma para a mesma questão. */
function comACorretaNaPosicao(correta: string, distratores: readonly string[], semente: string): { alternativas: string[]; gabarito: number } {
  const gabarito = hashEstavel(normalize(semente)) % (distratores.length + 1)
  const alternativas = [...distratores]
  alternativas.splice(gabarito, 0, correta)
  return { alternativas, gabarito }
}

function questaoDoFato(fatos: readonly Fato[], indice: number, trechos: readonly TrechoDeGeracao[]): QuestaoObjetiva | undefined {
  const fato = fatos[indice]
  if (fato === undefined) return undefined
  const distratores = distratoresDoFato(fatos, indice, fato)
  if (distratores.length < 3) return undefined
  return {
    enunciado: cortar(enunciadoDoFato(fato), 1200),
    ...comACorretaNaPosicao(alternativaDoFato(fato), distratores, fato.termo),
    habilidade: habilidadeMaisProxima(habilidadesDaPagina(trechos, fato), fato.frase),
    citacao: citacaoDaFrase(fato),
    explicacao: `Na página ${fato.pagina}, o material diz: “${cortar(fato.frase, 480)}”`,
  }
}

const PALAVRAS_MINIMAS_DA_LACUNA = 8
const LETRAS_MINIMAS_DA_PALAVRA_OMITIDA = 6

interface Lacuna extends FraseDoMaterial {
  readonly omitida: string
}

/** A palavra a esconder: a mais comprida da frase, fora a primeira; no empate, a que vem antes. */
function lacunaDaFrase(frase: FraseDoMaterial): Lacuna | undefined {
  const todas = palavras(frase.frase)
  if (todas.length < PALAVRAS_MINIMAS_DA_LACUNA || frase.frase.length > 400) return undefined
  let omitida: string | undefined
  for (const palavra of todas.slice(1)) {
    if (palavra.length < LETRAS_MINIMAS_DA_PALAVRA_OMITIDA || /\d/.test(palavra)) continue
    if (omitida === undefined || palavra.length > omitida.length) omitida = palavra
  }
  return omitida === undefined ? undefined : { ...frase, omitida }
}

function questaoDaLacuna(lacunas: readonly Lacuna[], indice: number, trechos: readonly TrechoDeGeracao[]): QuestaoObjetiva | undefined {
  const lacuna = lacunas[indice]
  if (lacuna === undefined) return undefined
  const usadas = new Set([normalize(lacuna.omitida)])
  const distratores: string[] = []
  const porProximidade = lacunas
    .map((outra, posicao) => ({ outra, posicao }))
    .filter(({ posicao }) => posicao !== indice)
    .sort((a, b) => Math.abs(a.posicao - indice) - Math.abs(b.posicao - indice) || a.posicao - b.posicao)
  for (const { outra } of porProximidade) {
    const palavra = outra.omitida.toLowerCase()
    // Palavra que já está na própria frase não serve de distrator: a frase a denuncia.
    if (usadas.has(normalize(palavra)) || normalize(lacuna.frase).includes(normalize(palavra))) continue
    usadas.add(normalize(palavra))
    distratores.push(palavra)
    if (distratores.length === 3) break
  }
  if (distratores.length < 3) return undefined
  return {
    enunciado: cortar(`Complete a frase do material: “${lacuna.frase.replace(lacuna.omitida, '______')}”`, 1200),
    ...comACorretaNaPosicao(lacuna.omitida.toLowerCase(), distratores, lacuna.frase),
    habilidade: habilidadeMaisProxima(habilidadesDaPagina(trechos, lacuna), lacuna.frase),
    citacao: citacaoDaFrase(lacuna),
    explicacao: `Na página ${lacuna.pagina}, o material diz: “${cortar(lacuna.frase, 480)}”`,
  }
}

/** Uma de cada página, depois a segunda de cada página: a atividade cobre o material inteiro antes de repetir assunto. */
function intercalarPorPagina<Item extends { materialId: string; pagina: number }>(itens: readonly Item[]): number[] {
  const porPagina = new Map<string, number[]>()
  itens.forEach((item, indice) => {
    const chave = `${item.materialId}:${item.pagina}`
    porPagina.set(chave, [...(porPagina.get(chave) ?? []), indice])
  })
  const filas = [...porPagina.values()]
  const ordem: number[] = []
  for (let rodada = 0; ordem.length < itens.length; rodada += 1) {
    for (const fila of filas) {
      const indice = fila[rodada]
      if (indice !== undefined) ordem.push(indice)
    }
  }
  return ordem
}

/**
 * Dentro de cada página, uma definição, um valor, uma definição: a atividade não fica só de "o que é X?" quando o
 * material também traz relações com número ("qual é a massa molar de…?"). A ordem das páginas não muda.
 */
function alternandoDefinicaoEValor(fatos: readonly Fato[]): Fato[] {
  const paginas = [...new Set(fatos.map((fato) => `${fato.materialId}:${fato.pagina}`))]
  return paginas.flatMap((pagina) => {
    const daPagina = fatos.filter((fato) => `${fato.materialId}:${fato.pagina}` === pagina)
    const definicoes = daPagina.filter((fato) => !fato.numerico)
    const valores = daPagina.filter((fato) => fato.numerico)
    return Array.from({ length: Math.max(definicoes.length, valores.length) }, (_, posicao) => [definicoes[posicao], valores[posicao]]).flat().filter((fato) => fato !== undefined)
  })
}

/**
 * O que fala do tema pedido vem antes, do que mais tem a ver para o que menos; o resto fica na ordem em que estava.
 * Com tema que não aparece em frase nenhuma, a ordem não muda.
 */
function primeiroODoTema(ordem: readonly number[], fatos: readonly Fato[], tema: string): number[] {
  const afinidade = (indice: number): number => palavrasEmComum(tema, `${fatos[indice]?.termo ?? ''} ${fatos[indice]?.frase ?? ''}`)
  return [...ordem].sort((a, b) => afinidade(b) - afinidade(a))
}

/**
 * Questões tiradas das frases definitórias do material ("X é Y", "X corresponde a Y", relação com número). Quando
 * elas não bastam, completa com lacuna: a frase do material com uma palavra escondida.
 */
export function questoesDoMaterial(entrada: Pick<AtividadeObjetivaInput, 'tema' | 'trechos' | 'quantidade'>): QuestaoObjetiva[] {
  const fatos = alternandoDefinicaoEValor(extrairFatos(entrada.trechos))
  const questoes: QuestaoObjetiva[] = []
  const frasesUsadas = new Set<string>()
  for (const indice of primeiroODoTema(intercalarPorPagina(fatos), fatos, entrada.tema)) {
    if (questoes.length === entrada.quantidade) break
    const questao = questaoDoFato(fatos, indice, entrada.trechos)
    if (questao === undefined) continue
    questoes.push(questao)
    frasesUsadas.add(fatos[indice]?.frase ?? '')
  }
  if (questoes.length < entrada.quantidade) {
    const lacunas = frasesDoMaterial(entrada.trechos).flatMap((frase) => lacunaDaFrase(frase) ?? [])
    for (const indice of intercalarPorPagina(lacunas)) {
      if (questoes.length === entrada.quantidade) break
      if (frasesUsadas.has(lacunas[indice]?.frase ?? '')) continue
      const questao = questaoDaLacuna(lacunas, indice, entrada.trechos)
      if (questao !== undefined) questoes.push(questao)
    }
  }
  return questoes
}

const LIMITE_DA_DISCURSIVA_DO_FALSO = 800

const RUBRICA_DA_DISCURSIVA_DO_FALSO: DiscursivaGerada['rubrica'] = {
  criterios: [
    {
      nome: 'Explicação do conceito',
      niveis: [
        { nome: 'Em desenvolvimento', descricao: 'O texto cita o assunto, sem explicar o que o material diz sobre ele.' },
        { nome: 'Adequado', descricao: 'O texto explica a ideia do material e a liga ao que foi perguntado.' },
      ],
    },
  ],
}

/** Uma discursiva por fato do material, primeiro os do tema, uma página de cada vez. Material sem frase definitória não dá discursiva: a tarefa devolve menos que o pedido. */
function discursivasDoMaterial(entrada: Pick<AtividadeObjetivaInput, 'tema' | 'trechos' | 'discursivas'>): DiscursivaGerada[] {
  const fatos = extrairFatos(entrada.trechos)
  return primeiroODoTema(intercalarPorPagina(fatos), fatos, entrada.tema)
    .flatMap((indice) => fatos[indice] ?? [])
    .slice(0, entrada.discursivas ?? 0)
    .map((fato) => ({
      formato: 'discursiva',
      enunciado: cortar(`Explique, com as suas palavras, o que o material diz sobre ${termoComArtigo(fato)}.`, 1200),
      limiteDeCaracteres: LIMITE_DA_DISCURSIVA_DO_FALSO,
      habilidade: habilidadeMaisProxima(habilidadesDaPagina(entrada.trechos, fato), fato.frase),
      citacao: citacaoDaFrase(fato),
      rubrica: RUBRICA_DA_DISCURSIVA_DO_FALSO,
    }))
}

export const gerarAtividadeObjetiva = defineTask({
  nome: 'gerar_atividade_objetiva',
  funcao: 'conversa_e_ferramentas',
  perfil: 'padrao',
  esquemaDeEntrada: atividadeObjetivaInputSchema,
  esquemaDeSaida: conteudoDeAtividadeGeradaSchema,
  prompt: PROMPT_GERAR_ATIVIDADE_OBJETIVA,
  maximoDeTokensDeSaida: 6000,
  maximoDeTokensDeEntrada: 32000,
  // O pior caminho ao preço-teto do perfil, com folga de até 10% (`limite-da-execucao.test.ts` o confere): 6 passos.
  limiteDaExecucao: { passos: 6, custoMicros: 3_550_000 },
  levaTextoLivreDePessoa: false,
  levaTextoDeAluno: false,
  categoriasEnviadas: ['material_da_escola'],

  /**
   * A atividade gerada nunca é versão adaptada: o `adaptacao` que o modelo acrescentar por conta própria sai antes do
   * schema (no ensaio com o Qwen de 04/10/2026, ele vinha em parte das respostas e reprovava a atividade inteira).
   */
  prepararResposta(_entrada, bruto) {
    if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) return bruto
    const campos = new Map<string, unknown>(Object.entries(bruto))
    campos.delete('adaptacao')
    // A lista vazia é "nenhuma discursiva": o artefato não a guarda (o campo ausente é que diz isso).
    const discursivas = campos.get('discursivas')
    if (Array.isArray(discursivas) && discursivas.length === 0) campos.delete('discursivas')
    return Object.fromEntries(campos)
  },

  buildPedido(entrada) {
    return {
      instrucao: `Monte uma atividade com ${entrada.quantidade} questões objetivas sobre o tema pedido, a partir dos trechos do material. Questões discursivas pedidas: ${entrada.discursivas ?? 0}.`,
      dados: [
        { tipo: 'tema_pedido_pelo_professor', corpo: entrada.tema },
        dadoEmJson('serie_e_disciplina', entrada.contexto),
        dadoEmJson('habilidades_da_bncc', habilidadesDosTrechos(entrada.trechos)),
        ...dadosDosTrechosDeGeracao(entrada.trechos),
      ],
    }
  },

  conferir(entrada, saida) {
    const problemas = problemasDasQuestoes(saida.questoes, entrada)
    if (saida.questoes.length > entrada.quantidade) problemas.push(`Foram pedidas ${entrada.quantidade} questões: não devolva mais que isso.`)
    if (saida.adaptacao !== undefined) problemas.push('A atividade gerada não tem "adaptacao": esse campo só existe na versão adaptada.')
    const discursivas = saida.discursivas ?? []
    if (discursivas.length > (entrada.discursivas ?? 0)) problemas.push(`Foram pedidas ${entrada.discursivas ?? 0} questões discursivas: não devolva mais que isso.`)
    return [...problemas, ...problemasDasDiscursivas(discursivas, entrada)]
  },

  falso(entrada): ConteudoDeAtividadeGerada {
    const questoes = questoesDoMaterial(entrada)
    // Material sem frase aproveitável não vira atividade inventada: falha como saída inválida, e o professor é avisado.
    if (questoes.length === 0) throw new MaterialSemConteudoAproveitavelError()
    const discursivas = discursivasDoMaterial(entrada)
    return { tipo: 'atividade_objetiva', titulo: cortar(`Atividade — ${entrada.tema}`, 160), questoes, ...(discursivas.length === 0 ? {} : { discursivas }) }
  },
})
