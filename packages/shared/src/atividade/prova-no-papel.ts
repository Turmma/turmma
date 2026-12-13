import { z } from 'zod'
import { MAXIMO_DE_ITENS_NA_ATIVIDADE } from '../assistente/conteudo.js'
import { MAXIMO_DE_QUESTOES_POR_ATIVIDADE } from '../assistente/conversa.js'
import { MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA } from './atividade-aplicada.js'
import { correcaoDiscursivaSchema, corrigirRespostaDiscursivaRequestSchema, questaoParaCorrigirSchema } from './discursiva.js'
import { MAXIMO_DE_LINHAS_DA_FOLHA } from './folha.js'

/**
 * Os contratos da prova no papel (prova-no-papel, 2.0; Tech Spec §4; D83, D89): as rotas de `/v1/atividades-aplicadas/:id/papel/*`, todas do professor da turma e da disciplina. **Todos estritos**: campo a mais é
 * `ENTRADA_INVALIDA`, e nenhum aceita imagem (RF6): sobem só o código da folha e, por questão, a letra, "em branco" ou "anulada". Nenhuma saída traz `versao`, `ordem`, gabarito nem explicação: a versão é do caderno, e o
 * professor nunca a vê nem a escolhe (PRD §4).
 */

/** O alfabeto do código da folha: base32 de Crockford, sem `I`, `L`, `O` nem `U` (a letra que se confunde com número, e a que forma palavra). */
export const ALFABETO_DO_CODIGO_DA_FOLHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
/** 12 caracteres de 5 bits: 60 bits de `crypto.randomBytes`. O código é opaco: não leva versão, aluno nem gabarito. */
export const TAMANHO_DO_CODIGO_DA_FOLHA = 12
export const codigoDaFolhaSchema = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{12}$/)
export type CodigoDaFolha = z.infer<typeof codigoDaFolhaSchema>

/** O que uma posição da folha pode ter: uma das letras, nada marcado (`branco`), ou `anulada` (conta como erro, e só com a conferência do professor). */
export const MARCAS_DA_FOLHA = ['A', 'B', 'C', 'D', 'branco', 'anulada'] as const
export type MarcaDaFolha = (typeof MARCAS_DA_FOLHA)[number]
export const marcaDaFolhaSchema = z.enum(MARCAS_DA_FOLHA)

/** A posição da questão **no caderno do aluno**, de 1 a 20 (e sem repetição, `semPosicaoRepetida`: as listas de marcas têm de 1 a 20 itens sem um teto próprio): o servidor a leva à numeração original (§3). */
const posicaoNoCadernoSchema = z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)

const semPosicaoRepetida = (marcas: readonly { readonly posicao: number }[]): boolean => new Set(marcas.map((marca) => marca.posicao)).size === marcas.length

/**
 * Uma marca lida da folha. `conferida` diz que o professor resolveu a dúvida na tela. **`anulada` só com `conferida`**: a leitora nunca decide sozinha que uma questão está anulada, e o banco recusa a
 * anulada com origem `leitura`.
 */
export const marcaLidaSchema = z
  .strictObject({ posicao: posicaoNoCadernoSchema, marca: marcaDaFolhaSchema, conferida: z.boolean() })
  .refine((lida) => lida.marca !== 'anulada' || lida.conferida)
export type MarcaLida = z.infer<typeof marcaLidaSchema>

/**
 * Uma marca já gravada, **na posição do caderno** do aluno: é o que o `409 LEITURA_DIFERENTE` leva (prova-no-papel, 5.0) para a tela pôr a leitura anterior ao lado da nova. Letra, "branco" ou "anulada"; nenhuma origem, nenhuma numeração original, nenhuma versão.
 * `conferida` não entra: a comparação das leituras não a conta (Tech Spec §5, passo 5).
 */
export const marcaGravadaSchema = z.strictObject({ posicao: posicaoNoCadernoSchema, marca: marcaDaFolhaSchema })
export type MarcaGravada = z.infer<typeof marcaGravadaSchema>

/** O corpo do envelope do `409 LEITURA_DIFERENTE`: o envelope de sempre, mais as `marcas` gravadas (as da primeira leitura). */
export const leituraDiferenteResponseSchema = z.strictObject({
  erro: z.strictObject({ codigo: z.literal('LEITURA_DIFERENTE'), mensagem: z.string(), requisicaoId: z.string(), marcas: z.array(marcaGravadaSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE) }),
})
export type LeituraDiferenteResponse = z.infer<typeof leituraDiferenteResponseSchema>

/** `PUT …/papel/leituras/:codigo`: as marcas por posição e, para trocar uma leitura que já existe com outras marcas, `substituir` (auditado). */
export const lerFolhaRequestSchema = z.strictObject({
  marcas: z.array(marcaLidaSchema).min(1).refine(semPosicaoRepetida),
  substituir: z.boolean().default(false),
})
export type LerFolhaRequest = z.input<typeof lerFolhaRequestSchema>
export type LerFolhaLido = z.output<typeof lerFolhaRequestSchema>

/** `200` da leitura: de quem é a folha, para a tela mostrar "Lida: <nome>". */
export const leituraResponseSchema = z.strictObject({ alunoId: z.uuid() })
export type LeituraResponse = z.infer<typeof leituraResponseSchema>

/**
 * `PUT …/papel/alunos/:alunoId/respostas`: o lançamento à mão, na numeração do caderno do aluno. A origem é sempre `manual`, e o autor é a sessão, nunca o corpo. `marcas` vazia é o "Marcar presente" da prova sem objetiva
 * (assistente-e-papel-na-discursiva); em prova com objetiva o serviço a recusa com `ENTRADA_INVALIDA`.
 */
export const lancarRespostasRequestSchema = z.strictObject({
  marcas: z
    .array(z.strictObject({ posicao: posicaoNoCadernoSchema, marca: marcaDaFolhaSchema }))
    .refine(semPosicaoRepetida),
  substituir: z.boolean().default(false),
})
export type LancarRespostasRequest = z.input<typeof lancarRespostasRequestSchema>
export type LancarRespostasLido = z.output<typeof lancarRespostasRequestSchema>

/** Onde cada aluno está na prova no papel (RF14): sem folha (entrou depois), com folha e sem leitura (`falta`), lida, ou lançada à mão. */
export const SITUACOES_DA_FOLHA = ['sem_folha', 'falta', 'lida', 'manual'] as const
export type SituacaoDaFolha = (typeof SITUACOES_DA_FOLHA)[number]

/**
 * `GET …/papel/folhas`: as `questoes` da prova (as linhas da folha, até `MAXIMO_DE_LINHAS_DA_FOLHA`: a tela de leitura monta `geometriaDaFolha(questoes)` com elas, e nunca com o endereço), e um aluno por linha, com o código da folha ativa quando tem.
 * **Sem versão**: o número de questões é o mesmo em todas as versões.
 */
export const folhaNaListaSchema = z.strictObject({
  alunoId: z.uuid(),
  nome: z.string().min(1),
  codigo: codigoDaFolhaSchema.optional(),
  situacao: z.enum(SITUACOES_DA_FOLHA),
  /** Só na prova encerrada com discursiva: quantas das discursivas do aluno já têm o lançamento do professor. */
  discursivas: z.strictObject({ lancadas: z.number().int().nonnegative(), total: z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE) }).optional(),
})
export const contagensDasFolhasSchema = z.strictObject({
  alunos: z.number().int().nonnegative(),
  lidas: z.number().int().nonnegative(),
  manuais: z.number().int().nonnegative(),
  faltam: z.number().int().nonnegative(),
  semFolha: z.number().int().nonnegative(),
})
export const folhasResponseSchema = z.strictObject({
  /** Zero na prova só de discursivas ou de redação, que não tem folha a ler. */
  questoes: z.number().int().min(0).max(MAXIMO_DE_LINHAS_DA_FOLHA),
  alunos: z.array(folhaNaListaSchema).max(MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA),
  contagens: contagensDasFolhasSchema,
})
export type FolhasResponse = z.infer<typeof folhasResponseSchema>

/**
 * Os três limites do PDF dos cadernos (prova-no-papel, 4.0; Tech Spec §7c, "Limite"), na ordem em que são tomados: quantos o processo da API gera ao mesmo tempo (o teto padrão, que a montagem pode trocar), quantos o mesmo usuário (`rl:pdf:u`) e
 * quantos a mesma escola (`rl:pdf:e`). A vaga de usuário e a de escola valem 60 s se ninguém as devolver: o processo que morre no meio não prende a escola.
 */
export const PDFS_POR_INSTANCIA = 2
export const PDFS_POR_USUARIO = 1
export const PDFS_POR_ESCOLA = 3
export const VALIDADE_DA_VAGA_DO_PDF_MS = 60_000

/** `GET …/papel/cadernos.pdf?alunoId=`: um aluno, ou, sem o parâmetro, todos os que têm folha ativa. */
export const cadernosQuerySchema = z.strictObject({ alunoId: z.uuid().optional() })
export type CadernosQuery = z.infer<typeof cadernosQuerySchema>

/** `GET …/papel/discursivas.pdf`: a folha é uma só por prova, e a rota não tem parâmetro. */
export const discursivasDoPapelQuerySchema = z.strictObject({})
export type DiscursivasDoPapelQuery = z.infer<typeof discursivasDoPapelQuerySchema>

/** `POST …/papel/folhas/:alunoId/reimpressao`: o código novo da folha. O anterior deixa de valer. */
export const reimpressaoResponseSchema = z.strictObject({ codigo: codigoDaFolhaSchema })
export type ReimpressaoResponse = z.infer<typeof reimpressaoResponseSchema>

/** O lançamento de uma discursiva do papel, na versão mais nova: o nível de cada critério (nulo na em branco), a devolutiva, a versão e se o lote que a leva já foi aprovado. Sem texto do aluno, que não entra no sistema (D55). */
export const correcaoDaDiscursivaNoPapelSchema = correcaoDiscursivaSchema.pick({ niveis: true, devolutiva: true, aprovada: true }).extend({ versao: z.number().int().min(1) })
export type CorrecaoDaDiscursivaNoPapel = z.infer<typeof correcaoDaDiscursivaNoPapelSchema>

/**
 * `GET …/papel/alunos/:alunoId/discursivas`: o que a tela "Lançar as discursivas" mostra de um aluno do lote. `numero` é o da prova (depois das objetivas), `questao` é a do professor, com a rubrica, e `correcao` falta no que
 * ainda não foi lançado.
 */
export const discursivasDoAlunoNoPapelResponseSchema = z.strictObject({
  aluno: z.strictObject({ id: z.uuid(), nome: z.string().min(1) }),
  discursivas: z
    .array(z.strictObject({ numero: z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE), questao: questaoParaCorrigirSchema, correcao: correcaoDaDiscursivaNoPapelSchema.optional() }))
    .max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
})
export type DiscursivasDoAlunoNoPapelResponse = z.infer<typeof discursivasDoAlunoNoPapelResponseSchema>

/** Corpo de `PUT …/papel/alunos/:alunoId/discursivas/:numero`: o mesmo da correção online (`niveis` nulo é "em branco"). A resposta é a `correcaoDaDiscursivaNoPapelSchema`. */
export const lancarDiscursivaRequestSchema = corrigirRespostaDiscursivaRequestSchema
export type LancarDiscursivaRequest = z.infer<typeof lancarDiscursivaRequestSchema>
