import { z } from 'zod'

/**
 * O que o Assistente de ensino produz e o que se guarda em `artefato.conteudo`: um formato só, validado na saída do
 * modelo e na leitura (regra 30: schema validado). Toda questão e toda etapa **cita a página** do material que a
 * escola subiu (D6): sem citação, o conteúdo é recusado.
 *
 * Aqui não há campo para texto sobre o aluno. A adaptação recebe um **tipo** (D35, D67); `tiposDeAdaptacao` é uma lista
 * fechada, nunca texto livre.
 */

export const citacaoSchema = z.strictObject({
  materialId: z.uuid(),
  /** Página do PDF, a partir de 1. */
  pagina: z.number().int().min(1),
  /** Um trecho curto da página, para a professora conferir de relance. */
  trecho: z.string().min(1).max(400),
})
export type Citacao = z.infer<typeof citacaoSchema>

/**
 * O teto da descrição de habilidade nos contratos da geração, do Tutor, do relatório e do Analista, cujos tetos de entrada de IA (regra 80; `teto-de-entrada.test.ts`) foram medidos com ele. A BNCC tem
 * descrição de até 1.500 caracteres (162 passam de 300): a que vem de `habilidade_bncc` para esses contratos passa por `descricaoParaOModelo`, e o texto inteiro segue na tabela pública (classificacao-bncc, 10.0).
 */
export const MAXIMO_DE_CARACTERES_DA_HABILIDADE = 300

/** A descrição da BNCC no tamanho do contrato: até o teto, com reticências no lugar do que passou (nunca corta no meio de uma palavra). */
export function descricaoParaOModelo(descricao: string): string {
  if (descricao.length <= MAXIMO_DE_CARACTERES_DA_HABILIDADE) return descricao
  const corte = descricao.slice(0, MAXIMO_DE_CARACTERES_DA_HABILIDADE - 1)
  const ultimoEspaco = corte.lastIndexOf(' ')
  return `${(ultimoEspaco > 0 ? corte.slice(0, ultimoEspaco) : corte).trimEnd()}…`
}

export const habilidadeSchema = z.strictObject({
  codigo: z.string().min(1).max(20),
  descricao: z.string().min(1).max(MAXIMO_DE_CARACTERES_DA_HABILIDADE),
})
export type Habilidade = z.infer<typeof habilidadeSchema>

/** O que as leituras mostram no lugar da habilidade da questão que não tem nenhuma (classificacao-bncc, 10.0; a explicação curta que acompanha é da 12.0). */
export const ROTULO_SEM_HABILIDADE = 'Sem habilidade'

export const TIPOS_DE_ADAPTACAO = [
  'fonte_ampliada',
  'tempo_adicional',
  'linguagem_direta',
  'enunciado_simplificado',
  'resposta_escrita_no_lugar_da_oral',
  'leitura_de_apoio',
] as const
export type TipoDeAdaptacao = (typeof TIPOS_DE_ADAPTACAO)[number]

export const ROTULOS_DA_ADAPTACAO: Readonly<Record<TipoDeAdaptacao, string>> = {
  fonte_ampliada: 'Fonte ampliada',
  tempo_adicional: 'Tempo adicional',
  linguagem_direta: 'Linguagem direta',
  enunciado_simplificado: 'Enunciado simplificado',
  resposta_escrita_no_lugar_da_oral: 'Resposta escrita no lugar da oral',
  leitura_de_apoio: 'Leitura de apoio',
}

export const adaptacaoAplicadaSchema = z.strictObject({
  tipos: z.array(z.enum(TIPOS_DE_ADAPTACAO)).min(1).max(TIPOS_DE_ADAPTACAO.length),
  /** Só com `tempo_adicional`, em % sobre o tempo da turma. */
  tempoExtraPercentual: z.number().int().min(10).max(100).optional(),
})
export type AdaptacaoAplicada = z.infer<typeof adaptacaoAplicadaSchema>

export const ALTERNATIVAS_POR_QUESTAO = 4

export const questaoObjetivaSchema = z.strictObject({
  enunciado: z.string().min(1).max(1200),
  alternativas: z.array(z.string().min(1).max(400)).length(ALTERNATIVAS_POR_QUESTAO),
  /** Índice da alternativa correta, de 0 a 3. */
  gabarito: z.number().int().min(0).max(ALTERNATIVAS_POR_QUESTAO - 1),
  /** Uma das habilidades da BNCC da seção da página citada, ou `null` quando a seção não tem nenhuma (classificacao-bncc, 10.0; RF7). */
  habilidade: habilidadeSchema.nullable(),
  citacao: citacaoSchema,
  /** Por que a alternativa é a correta: alimenta o relatório por questão. Nunca chega ao aluno antes da aprovação. */
  explicacao: z.string().min(1).max(600),
})
export type QuestaoObjetiva = z.infer<typeof questaoObjetivaSchema>

/** O teto de itens de uma atividade, somando as objetivas e as discursivas (discursiva-e-redacao, 2.0; RF1). */
export const MAXIMO_DE_ITENS_NA_ATIVIDADE = 20

/**
 * Quantos caracteres tem um texto, por **pontos de código**: um emoji conta 1, e o acento escrito à parte ("e" seguido do combinante) conta 2, porque o texto não é normalizado. A API e a web contam o texto do aluno por aqui, e o
 * `char_length` do banco conta igual (discursiva-e-redacao, 2.0; RF9).
 */
export function countCaracteres(texto: string): number {
  return Array.from(texto).length
}

export const FORMATOS_DA_DISCURSIVA = ['discursiva', 'redacao'] as const
export type FormatoDaDiscursiva = (typeof FORMATOS_DA_DISCURSIVA)[number]

export const MAXIMO_DE_CRITERIOS_DA_RUBRICA = 6
export const MINIMO_DE_NIVEIS_DO_CRITERIO = 2
export const MAXIMO_DE_NIVEIS_DO_CRITERIO = 6

/** O limite de caracteres da resposta, que o professor escolhe: o menor, e o teto de cada formato (RF1, RF2). */
export const MINIMO_DO_LIMITE_DE_CARACTERES: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 100, redacao: 500 }
export const MAXIMO_DO_LIMITE_DE_CARACTERES: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 1500, redacao: 5000 }

/** O teto do enunciado; na redação, ele é o tema. */
export const MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 1200, redacao: 600 }

/** O nível de um critério, na ordem escrita. O nome pode ser número ("120"): é texto, e nada o soma (RF4, RF17). */
export const nivelDaRubricaSchema = z.strictObject({ nome: z.string().trim().min(1).max(40), descricao: z.string().trim().min(1).max(400) })

export const criterioDaRubricaSchema = z.strictObject({
  nome: z.string().trim().min(1).max(80),
  niveis: z.array(nivelDaRubricaSchema).min(MINIMO_DE_NIVEIS_DO_CRITERIO).max(MAXIMO_DE_NIVEIS_DO_CRITERIO),
})

export const rubricaSchema = z.strictObject({ criterios: z.array(criterioDaRubricaSchema).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA) })
export type Rubrica = z.infer<typeof rubricaSchema>

/** Os campos de uma discursiva menos a habilidade, que o conteúdo guarda com a descrição e o pedido de escrita manda só com o código. */
export const camposDaDiscursiva = {
  formato: z.enum(FORMATOS_DA_DISCURSIVA),
  /** Na redação, o tema. */
  enunciado: z.string().trim().min(1).max(MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA.discursiva),
  genero: z.string().trim().min(1).max(80).optional(),
  /** Só na redação. */
  textoMotivador: z.string().trim().min(1).max(3000).optional(),
  limiteDeCaracteres: z.number().int(),
  rubrica: rubricaSchema,
  /** A página do material de onde a IA tirou a questão (assistente-e-papel-na-discursiva; RF1, RF2). Ausente na escrita à mão e na rubrica sem trecho do material. */
  citacao: citacaoSchema.optional(),
}

interface DiscursivaParaConferir {
  readonly formato: FormatoDaDiscursiva
  readonly enunciado: string
  readonly genero?: string | undefined
  readonly textoMotivador?: string | undefined
  readonly limiteDeCaracteres: number
}

/** O que depende do formato: o limite e o tema da redação, o gênero que ela exige (RF2) e o texto motivador, que só ela tem. */
export function conferirDiscursiva(discursiva: DiscursivaParaConferir, contexto: z.RefinementCtx): void {
  const { formato, limiteDeCaracteres } = discursiva
  const recusar = (campo: keyof DiscursivaParaConferir, message: string) => contexto.addIssue({ code: 'custom', path: [campo], message })
  if (limiteDeCaracteres < MINIMO_DO_LIMITE_DE_CARACTERES[formato] || limiteDeCaracteres > MAXIMO_DO_LIMITE_DE_CARACTERES[formato]) recusar('limiteDeCaracteres', 'limite fora do formato')
  if (discursiva.enunciado.length > MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[formato]) recusar('enunciado', 'enunciado acima do teto do formato')
  if (formato === 'redacao' && discursiva.genero === undefined) recusar('genero', 'a redação tem gênero')
  if (formato !== 'redacao' && discursiva.textoMotivador !== undefined) recusar('textoMotivador', 'texto motivador só na redação')
}

/** Uma questão discursiva, ou a redação, como o artefato a guarda. A habilidade é mostrada ao lado do enunciado e não entra em conta nenhuma. */
export const discursivaSchema = z.strictObject({ ...camposDaDiscursiva, habilidade: habilidadeSchema.nullable() }).superRefine(conferirDiscursiva)
export type Discursiva = z.infer<typeof discursivaSchema>

const camposDaAtividade = {
  tipo: z.literal('atividade_objetiva'),
  titulo: z.string().min(1).max(160),
  /** Presente só na versão adaptada. */
  adaptacao: adaptacaoAplicadaSchema.optional(),
}

/**
 * A atividade como o artefato a guarda. As discursivas ficam **ao lado** das objetivas, e `questoes` segue sendo só a lista com gabarito (discursiva-e-redacao, 2.0). O total das duas vai de 1 a 20, e a redação vem sozinha. O número
 * de uma discursiva é `questoes.length + índice + 1`.
 */
export const conteudoDeAtividadeSchema = z
  .strictObject({
    ...camposDaAtividade,
    questoes: z.array(questaoObjetivaSchema).max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
    discursivas: z.array(discursivaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE).optional(),
  })
  .superRefine((conteudo, contexto) => {
    const discursivas = conteudo.discursivas ?? []
    const total = conteudo.questoes.length + discursivas.length
    if (total < 1 || total > MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a atividade tem de 1 a 20 itens' })
    if (total > 1 && discursivas.some((discursiva) => discursiva.formato === 'redacao')) contexto.addIssue({ code: 'custom', path: ['discursivas'], message: 'a redação vem sozinha' })
  })
export type ConteudoDeAtividade = z.infer<typeof conteudoDeAtividadeSchema>

/**
 * As objetivas como o **modelo** as escreve e as recebe: ao menos uma. É o que a adaptação manda e lê de volta, sem onde pôr discursiva nem rubrica. A geração acrescenta as discursivas no esquema de saída dela
 * (assistente-e-papel-na-discursiva; RF1); texto de resposta de aluno não vai a modelo em nenhuma das duas (D55).
 */
export const conteudoDeAtividadeDoModeloSchema = z.strictObject({ ...camposDaAtividade, questoes: z.array(questaoObjetivaSchema).min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) })
export type ConteudoDeAtividadeDoModelo = z.infer<typeof conteudoDeAtividadeDoModeloSchema>

export const etapaDoPlanoSchema = z.strictObject({
  titulo: z.string().min(1).max(120),
  minutos: z.number().int().min(1).max(240),
  descricao: z.string().min(1).max(800),
  citacao: citacaoSchema.optional(),
})

/** Quantas habilidades da BNCC um plano de aula guarda: o teto de `conteudoDePlanoDeAulaSchema.habilidades`, que a tarefa de geração também corta. */
export const MAXIMO_DE_HABILIDADES_DO_PLANO = 6

export const conteudoDePlanoDeAulaSchema = z.strictObject({
  tipo: z.literal('plano_de_aula'),
  titulo: z.string().min(1).max(160),
  objetivos: z.array(z.string().min(1).max(300)).min(1).max(6),
  /** A união das habilidades das seções citadas que o plano cobre; vazia quando nenhuma seção citada tem habilidade. */
  habilidades: z.array(habilidadeSchema).max(MAXIMO_DE_HABILIDADES_DO_PLANO),
  duracaoMinutos: z.number().int().min(10).max(240),
  etapas: z.array(etapaDoPlanoSchema).min(1).max(8),
  avaliacao: z.string().min(1).max(600),
  citacoes: z.array(citacaoSchema).min(1).max(8),
})
export type ConteudoDePlanoDeAula = z.infer<typeof conteudoDePlanoDeAulaSchema>

export const conteudoDoArtefatoSchema = z.discriminatedUnion('tipo', [conteudoDeAtividadeSchema, conteudoDePlanoDeAulaSchema])
export type ConteudoDoArtefato = z.infer<typeof conteudoDoArtefatoSchema>

export const TIPOS_DE_ARTEFATO = ['atividade_objetiva', 'plano_de_aula'] as const
export type TipoDeArtefato = (typeof TIPOS_DE_ARTEFATO)[number]

/** As ferramentas do Assistente no MVP (D74): cada uma entrega um output próprio. */
export const FERRAMENTAS = ['atividade_objetiva', 'plano_de_aula', 'adaptacao', 'rubrica'] as const
export type Ferramenta = (typeof FERRAMENTAS)[number]
