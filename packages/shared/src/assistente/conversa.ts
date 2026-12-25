import { z } from 'zod'
import { idempotencyKeySchema } from '../time/idempotency-key.js'
import { citacaoSchema, countCaracteres, MAXIMO_DE_ITENS_NA_ATIVIDADE } from './conteudo.js'

/**
 * As conversas do professor com o Assistente de ensino (MVP, A2; D18): `POST /v1/assistente/mensagens` e, com várias
 * conversas (F7), a lista, a leitura por id, o renomear e o apagar em `/v1/assistente/conversas`. **Só o próprio professor lê a conversa dele** (regra 70, item 8): não existe rota, schema
 * nem célula da matriz que a entregue à coordenação. Escola, ano e dono da thread vêm da sessão.
 */

/**
 * O maior pedido que o professor manda ao Assistente de uma vez, contado por `countCaracteresDoPedido` (F7; RF7): o mesmo número
 * na caixa, na rota e na tarefa de IA, que o aplica à mensagem e a cada turno anterior. Acima dele o envio é
 * `MENSAGEM_LONGA_DEMAIS`: nada é gravado nem chega ao modelo.
 */
export const TAMANHO_MAXIMO_DO_PEDIDO = 600
/** O teto da mensagem do professor **na leitura**, em unidades do JavaScript: a gravada antes do limite de 600 continua abrindo. */
const TAMANHO_MAXIMO_DA_MENSAGEM_GUARDADA = 2000

/**
 * Acima disto, em unidades UTF-16, o texto não é normalizado: a forma NFC custa o quadrado do tamanho quando as marcas vêm
 * fora de ordem, e o corpo da requisição é de quem pede (regra 80, item 3). Não recusa pedido legítimo: um ponto de código
 * em NFC vem de poucas unidades decompostas, e os 600 cabem com folga.
 */
const UNIDADES_MAXIMAS_A_NORMALIZAR = 4_800

/** O texto do pedido na forma em que o servidor o conta e grava, NFC. O que passa do teto bruto volta como veio. */
export function normalizeTextoDoPedido(texto: string): string {
  return texto.length > UNIDADES_MAXIMAS_A_NORMALIZAR ? texto : texto.normalize('NFC')
}

/**
 * Quantos caracteres o pedido ao Assistente tem: pontos de código **depois da forma NFC**. O emoji conta 1, e o acento
 * escrito à parte conta junto com a letra, como o que o professor vê. É outra conta, e não a `countCaracteres` do texto do
 * aluno, que não normaliza. Acima do teto bruto a conta é a do texto como veio, que já passa de 600.
 */
export function countCaracteresDoPedido(texto: string): number {
  return countCaracteres(normalizeTextoDoPedido(texto))
}

/** O começo do texto que cabe em `maximo` caracteres (`countCaracteresDoPedido`), na forma NFC: o emoji não é partido ao meio. */
export function cortarEmCaracteres(texto: string, maximo: number): string {
  return Array.from(texto.normalize('NFC')).slice(0, maximo).join('')
}
export const TAMANHO_MAXIMO_DO_TEMA = 300
/** @deprecated O nome antigo de `MAXIMO_DE_ITENS_NA_ATIVIDADE`, de antes de a atividade ter discursivas: os leitores que já o usam seguem; o código novo usa o outro. */
export const MAXIMO_DE_QUESTOES_POR_ATIVIDADE = MAXIMO_DE_ITENS_NA_ATIVIDADE
export const QUESTOES_PADRAO_POR_ATIVIDADE = 5
/** Quantas discursivas a geração pode pedir (assistente-e-papel-na-discursiva; RF1). */
export const MAXIMO_DE_DISCURSIVAS_GERADAS = 3
/** Uma discursiva com rubrica gasta a saída de umas cinco objetivas: é o peso dela no teto de itens da geração (Tech Spec §8). */
export const PESO_DA_DISCURSIVA_NA_GERACAO = 5
export const MAXIMO_DE_CITACOES_POR_MENSAGEM = 8

/** As ferramentas que geram um artefato a partir de um tema (D74). A Adaptação parte de um artefato, e tem rota própria. */
export const FERRAMENTAS_GERADORAS = ['atividade_objetiva', 'plano_de_aula'] as const
export type FerramentaGeradora = (typeof FERRAMENTAS_GERADORAS)[number]

export const NOME_DA_FERRAMENTA: Readonly<Record<FerramentaGeradora | 'adaptacao' | 'rubrica', string>> = {
  atividade_objetiva: 'Atividade',
  plano_de_aula: 'Plano de aula',
  adaptacao: 'Adaptação',
  rubrica: 'Rubrica',
}

/**
 * O que a ferramenta precisa para gerar: a turma, a disciplina, o tema e, na atividade, quantas questões e quantas discursivas. É o mesmo
 * objeto no formulário, no cartão da conversa e na proposta do Assistente: um motor só (D18). Cada discursiva pesa `PESO_DA_DISCURSIVA_NA_GERACAO` no teto de itens; sem `quantidade`, conta o padrão.
 */
const camposDaFerramenta = {
  turmaId: z.uuid(),
  disciplinaId: z.uuid(),
  tema: z.string().trim().min(1).max(TAMANHO_MAXIMO_DO_TEMA),
  quantidade: z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
  discursivas: z.number().int().min(0).max(MAXIMO_DE_DISCURSIVAS_GERADAS).optional(),
}

function conferirOPeso(parametros: { quantidade?: number | undefined; discursivas?: number | undefined }, contexto: z.RefinementCtx): void {
  const peso = (parametros.quantidade ?? QUESTOES_PADRAO_POR_ATIVIDADE) + PESO_DA_DISCURSIVA_NA_GERACAO * (parametros.discursivas ?? 0)
  if (peso > MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['quantidade'], message: 'as discursivas e as objetivas passam do teto da geração' })
}

export const parametrosDeFerramentaSchema = z.strictObject(camposDaFerramenta).superRefine(conferirOPeso)
export type ParametrosDeFerramenta = z.infer<typeof parametrosDeFerramentaSchema>

/** Os da proposta: sem `tema` na que responde a uma mensagem com texto colado, que o professor escreve no cartão. O pedido de geração o exige. */
const parametrosDaPropostaSchema = z.strictObject({ ...camposDaFerramenta, tema: camposDaFerramenta.tema.optional() }).superRefine(conferirOPeso)

/**
 * A pergunta da D18: o Assistente entendeu que o pedido cabe numa ferramenta e **pergunta antes de gerar**. A tela mostra
 * as duas opções com o mesmo peso (abrir a ferramenta ou seguir conversando) e, com o sim, abre o cartão já preenchido
 * com `parametros`, que o professor ajusta antes de mandar para `POST /v1/ferramentas/:ferramenta/gerar`. A proposta de `rubrica` leva só a turma e a disciplina, e o cartão dela manda para `POST /v1/ferramentas/rubrica/gerar`.
 */
export const propostaDeFerramentaSchema = z.discriminatedUnion('ferramenta', [
  z.strictObject({ ferramenta: z.enum(FERRAMENTAS_GERADORAS), parametros: parametrosDaPropostaSchema }),
  // A rubrica só leva a turma e a disciplina: nada do que o professor escreveu na conversa vai para o cartão (RF3).
  z.strictObject({ ferramenta: z.literal('rubrica'), parametros: z.strictObject({ turmaId: z.uuid(), disciplinaId: z.uuid() }) }),
])
export type PropostaDeFerramenta = z.infer<typeof propostaDeFerramentaSchema>

/**
 * O que o professor respondeu à pergunta da D18, quando a resposta **não** foi abrir a ferramenta. As duas opções têm o
 * mesmo peso: abrir a ferramenta é `POST /v1/ferramentas/:ferramenta/gerar`; "só conversar" é a mensagem seguinte com
 * esta marca, e o Assistente responde ao último pedido em texto, sem propor ferramenta de novo. Lista fechada: não é
 * campo de texto.
 */
export const RESPOSTAS_A_PROPOSTA = ['so_conversar'] as const
export type RespostaAProposta = (typeof RESPOSTAS_A_PROPOSTA)[number]

/**
 * Corpo de `POST /v1/assistente/mensagens`: o texto, a turma e a disciplina sobre as quais o professor está falando (com
 * vínculo confirmado dele; a de outra pessoa responde como inexistente) e a chave do envio. Responde 202 com a execução e
 * a conversa (`mensagemAceitaResponseSchema`).
 *
 * `conversaId` continua uma conversa do professor, do ano em curso; sem ele, o pedido abre uma conversa nova, com o título
 * de `tituloDaConversa` (F7; RF1).
 *
 * O contrato **não recusa por tamanho**: quem recusa é o serviço, com `MENSAGEM_LONGA_DEMAIS` e não `ENTRADA_INVALIDA`
 * (`TAMANHO_MAXIMO_DO_PEDIDO`; RF7), e o tamanho do corpo da requisição já tem o seu limite. O texto segue na forma NFC (`normalizeTextoDoPedido`).
 *
 * `resposta: 'so_conversar'` é opcional, e vai quando o professor escolheu "só conversar" na proposta de ferramenta: o
 * `texto` é a fala dele como a tela a mostra, e a resposta do Assistente é sempre texto, sobre o último pedido dele. Sem
 * a marca, nada muda.
 */
export const mensagemAoAssistenteRequestSchema = z.strictObject({
  texto: z.string().trim().overwrite(normalizeTextoDoPedido).min(1),
  turmaId: z.uuid(),
  disciplinaId: z.uuid(),
  chaveEnvio: idempotencyKeySchema,
  resposta: z.enum(RESPOSTAS_A_PROPOSTA).optional(),
  conversaId: z.uuid().optional(),
})
export type MensagemAoAssistenteRequest = z.infer<typeof mensagemAoAssistenteRequestSchema>

/** O `202` de `POST /v1/assistente/mensagens`: a execução e a conversa em que a pergunta da chave de envio está gravada. */
export const mensagemAceitaResponseSchema = z.strictObject({ execucaoId: z.uuid(), conversaId: z.uuid() })
export type MensagemAceitaResponse = z.infer<typeof mensagemAceitaResponseSchema>

/** O título da conversa sem frase de onde tirar um. É também o padrão da coluna `thread_agente.titulo`. */
export const TITULO_PADRAO_DA_CONVERSA = 'Conversa com o Assistente'
const TAMANHO_DO_TITULO_DERIVADO = 44

/**
 * O título de uma conversa nova: **um pedaço do que o professor escreveu**, nunca texto de modelo. É a primeira frase não
 * vazia, até `.`, `?`, `!` ou quebra de linha, com os espaços juntados e cortada em 44 letras, com reticências. Sem
 * frase nenhuma ("..." ou "?!"), o título padrão.
 */
export function tituloDaConversa(texto: string): string {
  const frase = texto
    .split(/[.?!\r\n]/u)
    .map((parte) => parte.replace(/\s+/gu, ' ').trim())
    .find((parte) => parte !== '')
  if (frase === undefined) return TITULO_PADRAO_DA_CONVERSA
  // Por ponto de código, como o `char_length` do check do título: a letra acentuada e o emoji não são partidos.
  const letras = [...frase]
  return letras.length <= TAMANHO_DO_TITULO_DERIVADO ? frase : `${letras.slice(0, TAMANHO_DO_TITULO_DERIVADO).join('').trimEnd()}…`
}

export const AUTORES_DE_MENSAGEM_DE_AGENTE = ['usuario', 'agente'] as const
export type AutorDeMensagemDeAgente = (typeof AUTORES_DE_MENSAGEM_DE_AGENTE)[number]

const textoDoAgenteSchema = z.strictObject({ tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema).max(MAXIMO_DE_CITACOES_POR_MENSAGEM) })
const propostaDoAgenteSchema = z.strictObject({ tipo: z.literal('proposta_de_ferramenta'), texto: z.string().min(1).max(1000), proposta: propostaDeFerramentaSchema })

/**
 * A linha do que um cartão da conversa gerou (F7; RF2): o artefato, a ferramenta e o título que ele tinha ao nascer. Quem a
 * grava é a conclusão da geração, e nenhum modelo a escreve.
 *
 * O `titulo` **não tem teto aqui**: quem o limita é o artefato, ao nascer (160), e a troca de nome da eliminação o alonga
 * quando o nome é mais curto que `[nome removido]`. Um teto na leitura derrubaria a conversa inteira (regra 20).
 */
const artefatoGeradoSchema = z.strictObject({
  tipo: z.literal('artefato_gerado'),
  artefatoId: z.uuid(),
  ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']),
  titulo: z.string().min(1),
})

/**
 * O que o Assistente **disse**: é o que acompanha a mensagem seguinte como turno anterior. A linha do artefato gerado não é
 * fala e não está aqui.
 */
export const conteudoDoTurnoDoAgenteSchema = z.discriminatedUnion('tipo', [textoDoAgenteSchema, propostaDoAgenteSchema])

/**
 * O que se guarda em `mensagem_agente.conteudo` quando quem fala é o agente: texto com as páginas citadas, a proposta
 * de ferramenta ou o `artefato_gerado`. Validado na saída do modelo e na leitura (regra 30, item 7).
 */
export const conteudoDaMensagemDoAgenteSchema = z.discriminatedUnion('tipo', [textoDoAgenteSchema, propostaDoAgenteSchema, artefatoGeradoSchema])
export type ConteudoDaMensagemDoAgente = z.infer<typeof conteudoDaMensagemDoAgenteSchema>

/** O que se guarda em `mensagem_agente.conteudo` quando quem fala é o professor: só o texto. A turma e a disciplina são colunas. */
export const conteudoDaMensagemDoUsuarioSchema = z.strictObject({ tipo: z.literal('texto'), texto: z.string().min(1).max(TAMANHO_MAXIMO_DA_MENSAGEM_GUARDADA) })
export type ConteudoDaMensagemDoUsuario = z.infer<typeof conteudoDaMensagemDoUsuarioSchema>

const camposDaMensagem = { id: z.uuid(), criadaEm: z.iso.datetime() }

/** Uma mensagem do Assistente, como a tela a mostra. Toda mensagem do agente é saída de IA e leva o selo de IA (regra 70, item 4a). */
export const mensagemDoAgenteSchema = z.discriminatedUnion('tipo', [
  z.strictObject({ ...camposDaMensagem, autor: z.literal('agente'), tipo: z.literal('texto'), texto: z.string().min(1), citacoes: z.array(citacaoSchema).max(MAXIMO_DE_CITACOES_POR_MENSAGEM) }),
  z.strictObject({ ...camposDaMensagem, autor: z.literal('agente'), tipo: z.literal('proposta_de_ferramenta'), texto: z.string().min(1), proposta: propostaDeFerramentaSchema }),
  // `artefatoId` é nulo quando o professor não alcança mais o artefato (outro ano, vínculo encerrado): fica o título, sem link.
  z.strictObject({ ...camposDaMensagem, ...artefatoGeradoSchema.shape, autor: z.literal('agente'), artefatoId: z.uuid().nullable() }),
])
export type MensagemDoAgente = z.infer<typeof mensagemDoAgenteSchema>

/** Uma mensagem do professor na conversa dele. */
export const mensagemDoUsuarioSchema = z.strictObject({
  ...camposDaMensagem,
  autor: z.literal('usuario'),
  tipo: z.literal('texto'),
  texto: z.string().min(1),
  turmaId: z.uuid(),
  disciplinaId: z.uuid(),
})
export type MensagemDoUsuario = z.infer<typeof mensagemDoUsuarioSchema>

export const mensagemDaConversaSchema = z.union([mensagemDoUsuarioSchema, mensagemDoAgenteSchema])
export type MensagemDaConversa = z.infer<typeof mensagemDaConversaSchema>

export const MENSAGENS_PADRAO_POR_PAGINA = 50
export const MAXIMO_DE_MENSAGENS_POR_PAGINA = 100

/**
 * Consulta das mensagens de uma conversa (`GET /v1/assistente/conversas/:id/mensagens` e `GET /v1/tutor/conversa`): sem nada, as mensagens mais
 * recentes; com `antes=<id>`, as anteriores àquela. Listagem sempre com teto (regra 80, item 8).
 */
export const camposDaConsultaDeConversa = {
  antes: z.uuid().optional(),
  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_MENSAGENS_POR_PAGINA).default(MENSAGENS_PADRAO_POR_PAGINA),
}
export const conversaDoAssistenteQuerySchema = z.strictObject(camposDaConsultaDeConversa)
export type ConversaDoAssistenteQuery = z.infer<typeof conversaDoAssistenteQuerySchema>

export const CONVERSAS_PADRAO_POR_PAGINA = 30
export const MAXIMO_DE_CONVERSAS_POR_PAGINA = 50
/** Folga sobre o cursor que o servidor escreve (cerca de 90 letras): o que passa disso não é dele. */
const TAMANHO_MAXIMO_DO_CURSOR = 200

/**
 * Consulta de `GET /v1/assistente/conversas`: sem nada, as conversas atualizadas há menos tempo; com `cursor=<proximo>`, as
 * seguintes. O cursor é opaco para a tela, e o conteúdo dele é conferido pelo servidor.
 */
export const conversasDoAssistenteQuerySchema = z.strictObject({
  cursor: z.string().min(1).max(TAMANHO_MAXIMO_DO_CURSOR).optional(),
  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA),
})
export type ConversasDoAssistenteQuery = z.infer<typeof conversasDoAssistenteQuerySchema>

/**
 * Uma conversa como a lista e a leitura a mostram. `somenteLeitura` é a que não é do ano letivo em curso (todas, quando
 * não há ano em curso): nela não se envia (F7; RF4). O título não tem teto aqui: quem o limita é o banco, que conta
 * letras, e não as unidades do JavaScript.
 */
export const resumoDaConversaSchema = z.strictObject({
  id: z.uuid(),
  titulo: z.string().min(1),
  atualizadaEm: z.iso.datetime(),
  anoLetivo: z.strictObject({ id: z.uuid(), ano: z.number().int() }),
  somenteLeitura: z.boolean(),
})
export type ResumoDaConversa = z.infer<typeof resumoDaConversaSchema>

/** Resposta de `GET /v1/assistente/conversas`: a da última mensagem mais nova primeiro, e `proximo` quando há mais. */
export const conversasDoAssistenteResponseSchema = z.strictObject({
  conversas: z.array(resumoDaConversaSchema).max(MAXIMO_DE_CONVERSAS_POR_PAGINA),
  proximo: z.string().optional(),
})
export type ConversasDoAssistenteResponse = z.infer<typeof conversasDoAssistenteResponseSchema>

/** O maior título que o professor dá a uma conversa, contado em letras (pontos de código), como o check de `thread_agente.titulo`. */
export const TAMANHO_MAXIMO_DO_TITULO_DA_CONVERSA = 80

/**
 * Corpo de `PATCH /v1/assistente/conversas/:id` (F7; RF3): só o título, aparado, de 1 a 80 letras e sem caractere de
 * controle. Vale para a conversa de qualquer ano.
 */
export const renomearConversaRequestSchema = z.strictObject({
  titulo: z
    .string()
    .trim()
    .min(1)
    .regex(/^\P{Cc}*$/u)
    .refine((titulo) => [...titulo].length <= TAMANHO_MAXIMO_DO_TITULO_DA_CONVERSA),
})
export type RenomearConversaRequest = z.infer<typeof renomearConversaRequestSchema>

/** Resposta do `PATCH`: a conversa, como a lista a mostra. */
export const renomearConversaResponseSchema = resumoDaConversaSchema
export type RenomearConversaResponse = z.infer<typeof renomearConversaResponseSchema>

/**
 * Resposta de `GET /v1/assistente/conversas/:id/mensagens`: a conversa e uma página das mensagens dela, da mais antiga para
 * a mais nova, com `anterior` (o id a mandar em `?antes=`) quando há mais para trás.
 */
export const mensagensDaConversaResponseSchema = z.strictObject({
  conversa: resumoDaConversaSchema,
  mensagens: z.array(mensagemDaConversaSchema).max(MAXIMO_DE_MENSAGENS_POR_PAGINA),
  anterior: z.uuid().optional(),
})
export type MensagensDaConversaResponse = z.infer<typeof mensagensDaConversaResponseSchema>
