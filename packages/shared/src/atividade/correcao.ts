import { z } from 'zod'
import { ALTERNATIVAS_POR_QUESTAO, habilidadeSchema } from '../assistente/conteudo.js'
import { MAXIMO_DE_QUESTOES_POR_ATIVIDADE } from '../assistente/conversa.js'
import { autorDaDecisaoSchema, entregaSchema, ESTADOS_DO_LOTE_DA_TELA } from '../assistente/entrega.js'
import { MODOS_DA_APLICACAO } from './atividade-aplicada.js'
import { abertasDaQuestaoSchema } from './contestacao.js'
import { acertoPorHabilidadeSchema, alternativaSchema, numeroDaQuestaoSchema } from './prova.js'

/**
 * A correção de objetiva e a aprovação do lote (MVP, A3; D33, D46, D55, D56): `GET /v1/atividades-aplicadas/:id/correcao`,
 * `POST …/correcao/destaques/:alunoId/abrir` e `POST /v1/entregas/:id/aprovar-lote`. A correção é **determinística**, pelo
 * gabarito; o que ela produz é diagnóstico formativo por habilidade, e **não existe `Nota`** nesta fatia (D46). Das
 * discursivas só entram contagens: nenhum campo daqui guarda nota, conceito ou devolutiva sobre texto de aluno (D55).
 */

/**
 * Por que a correção de um aluno é destacada e precisa ser aberta antes da aprovação (D33). São fatos sobre o trabalho,
 * e nenhum conclui sobre a pessoa (D57):
 * - `em_branco`: enviou, ou a atividade encerrou, sem resposta em nenhuma questão;
 * - `fora_do_historico`: o acerto ficou muito longe do que o próprio aluno teve nos lotes aprovados antes;
 * - `padrao_de_erro`: as respostas têm um padrão que pede olhar humano (a mesma alternativa em todas as respondidas, com erro).
 *
 * Nenhum motivo compara o aluno com os colegas (D88): a questão que quase todos acertaram é fato da questão (`quaseTodosAcertaram`).
 */
export const MOTIVOS_DE_DESTAQUE = ['em_branco', 'fora_do_historico', 'padrao_de_erro'] as const
export type MotivoDeDestaque = (typeof MOTIVOS_DE_DESTAQUE)[number]

export const NOME_DO_MOTIVO_DE_DESTAQUE: Readonly<Record<MotivoDeDestaque, string>> = {
  em_branco: 'Em branco',
  fora_do_historico: 'Muito fora do histórico do aluno',
  padrao_de_erro: 'Padrão de erro para conferir',
}

/**
 * O que se guarda em `correcao.por_habilidade`: por código da BNCC, quantas questões o aluno acertou, de quantas.
 * É o diagnóstico (D46). Só código e contagem: sem texto. `codigo: null` é a questão sem habilidade (classificacao-bncc, 10.0); o código
 * antigo (`QUI.EM.05`) das atividades de antes continua legível.
 */
export const diagnosticoGravadoSchema = z
  .array(z.strictObject({ codigo: z.string().min(1).max(20).nullable(), acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }))
  .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
export type DiagnosticoGravado = z.infer<typeof diagnosticoGravadoSchema>

/** Uma faixa da distribuição: quantos alunos acertaram de `de` a `ate` questões. */
export const faixaDeAcertosSchema = z.strictObject({ de: z.number().int().nonnegative(), ate: z.number().int().nonnegative(), alunos: z.number().int().nonnegative() })

/** Uma questão no lote: quantos acertaram, quantos marcaram cada alternativa e quantos deixaram em branco. É onde aparece o gabarito suspeito. */
export const questaoDoLoteSchema = z.strictObject({
  numero: numeroDaQuestaoSchema,
  habilidade: habilidadeSchema.nullable(),
  gabarito: alternativaSchema,
  acertos: z.number().int().nonnegative(),
  porAlternativa: z.array(z.number().int().nonnegative()).length(ALTERNATIVAS_POR_QUESTAO),
  emBranco: z.number().int().nonnegative(),
  /**
   * Quantos tiveram esta questão **anulada** na prova no papel (prova-no-papel; conta como erro, fora do `emBranco`). **Opcional no contrato**: o lote gravado antes da F6b não o tem e continua válido; a 7.0
   * é quem o preenche.
   */
  anuladas: z.number().int().nonnegative().optional(),
  /**
   * `true` quando 90% ou mais dos corrigidos acertaram a questão, com ao menos 5 corrigidos (correcao-e-atencao, 3.0; D88): é fato sobre a **questão**, mostrado como texto no relatório por questão, e nenhuma linha de aluno ganha marca por
   * ele. **Opcional no contrato**: o lote gravado antes da F6d não o tem e continua válido; a 3.0 é quem o preenche, igual no `GET …/correcao` e no `apresentado`.
   */
  quaseTodosAcertaram: z.boolean().optional(),
})

/**
 * O resumo do lote, só com número somado: quantos alunos a turma tem, quantos enviaram, a média de **acertos** (em
 * questões, não é nota), a distribuição, o acerto por habilidade e por questão. Nenhum nome.
 */
export const resumoDoLoteSchema = z.strictObject({
  alunosDaTurma: z.number().int().nonnegative(),
  corrigidos: z.number().int().nonnegative(),
  /** As questões objetivas: zero no lote da atividade só de discursivas ou de redação, e então `porQuestao` é vazia. */
  questoes: z.number().int().nonnegative().max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  mediaDeAcertos: z.number().nonnegative(),
  distribuicao: z.array(faixaDeAcertosSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE + 1),
  porHabilidade: z.array(acertoPorHabilidadeSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  porQuestao: z.array(questaoDoLoteSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
})
export type ResumoDoLote = z.infer<typeof resumoDoLoteSchema>

export const MAXIMO_DE_ALUNOS_NO_LOTE = 200

/** Uma questão cujo gabarito foi corrigido: de qual alternativa (`de`) para qual (`para`). */
export const questaoRecorrigidaSchema = z.strictObject({ numero: numeroDaQuestaoSchema, de: alternativaSchema, para: alternativaSchema })

/**
 * A recorreção **como o registro da validação a guarda** (correcao-e-atencao, 1.0; Tech Spec, seção 4; D56): as questões que mudaram (antes e depois), o lote aprovado que o recorrigido substitui e
 * **quantos** alunos mudaram de acerto. **Nem quem, nem os acertos**: o registro da validação não guarda número por aluno (regra 20, item 2), e o schema estrito recusa a lista por aluno. `substitui` e
 * `mudaram` só existem quando há lote aprovado a substituir: o pendente recalculado sem aprovado antes não os tem.
 */
export const recorrecaoApresentadaSchema = z.strictObject({
  questoes: z.array(questaoRecorrigidaSchema).min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  substitui: z.uuid().optional(),
  mudaram: z.number().int().nonnegative().optional(),
})
export type RecorrecaoApresentada = z.infer<typeof recorrecaoApresentadaSchema>

/** As discursivas de um lote, em contagem (discursiva-e-redacao; D56): quantas respostas o professor corrigiu, quantas ficaram em branco e se todas foram corrigidas sem o nome. */
const contagemDasDiscursivas = {
  corrigidas: z.number().int().nonnegative(),
  emBranco: z.number().int().nonnegative(),
  cega: z.boolean(),
}

/** As discursivas **como o registro da validação as guarda**: a contagem e quem corrigiu, só pelo id, como o aluno do destaque. Nenhum nível, devolutiva nem aluno. */
export const discursivasApresentadasSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.uuid()).max(MAXIMO_DE_ALUNOS_NO_LOTE) })
export type DiscursivasApresentadas = z.infer<typeof discursivasApresentadasSchema>

/** As mesmas, **como a tela do professor as lê** antes de aprovar: quem corrigiu vem com o nome, nulo se saiu da escola. */
export const discursivasDaTelaSchema = z.strictObject({ ...contagemDasDiscursivas, corrigidasPor: z.array(z.strictObject({ id: z.uuid(), nome: z.string().min(1).nullable() })).max(MAXIMO_DE_ALUNOS_NO_LOTE) })
export type DiscursivasDaTela = z.infer<typeof discursivasDaTelaSchema>

/** Quantas respostas discursivas esperam a correção do professor, pelo número da questão. */
export const discursivasPendentesSchema = z.record(z.string().regex(/^([1-9]|1\d|20)$/), z.number().int().nonnegative())
export type DiscursivasPendentes = z.infer<typeof discursivasPendentesSchema>

/**
 * O que se guarda em `validacao_do_lote.apresentado` (D56): o resumo que o professor viu e os destaques que a tela
 * mostrou, cada um com o aluno (só o id) e os motivos. É a prova do que foi **apresentado**; por isso é cópia, e não
 * referência às correções, que saem do banco se o aluno for eliminado.
 */
export const loteApresentadoSchema = z.strictObject({
  resumo: resumoDoLoteSchema,
  destaques: z.array(z.strictObject({ alunoId: z.uuid(), motivos: z.array(z.enum(MOTIVOS_DE_DESTAQUE)).min(1).max(MOTIVOS_DE_DESTAQUE.length) })).max(MAXIMO_DE_ALUNOS_NO_LOTE),
  /**
   * Presente, e verdadeira, só no lote de avaliativa: a coluna "Saiu da aba" foi mostrada à professora (D70, D88). **Não leva a contagem**: o registro da validação não vira linha do tempo
   * nem perfil do aluno. A validação anterior à F6 não a tem.
   */
  saidaDaAbaMostrada: z.literal(true).optional(),
  /**
   * Só no lote da **prova no papel** (prova-no-papel, 7.0; RF16, D56): quantos alunos do lote entraram lidos sem dúvida, lidos com ao menos uma dúvida que o professor resolveu na tela (`conferidas`) e lançados à mão.
   * As três contagens somam os corrigidos e não se sobrepõem. **`conferidas` diz que o professor escolheu a letra na tela, não que abriu o recorte que a tela mostrou**: o registro prova quem registrou e quando, nunca o que ele viu
   * (AIA da correção, 1.10). Só número somado: nenhum aluno, nenhum professor. O lote online e o gravado antes da F6b não o têm.
   */
  origemDasRespostas: z.strictObject({ lidas: z.number().int().nonnegative(), conferidas: z.number().int().nonnegative(), manuais: z.number().int().nonnegative() }).optional(),
  /** Só no lote **recorrigido** pela correção do gabarito (correcao-e-atencao, 5.0): o que mudou, e só em contagem. O lote de antes da F6d e o que não é recorreção não o têm. */
  recorrecao: recorrecaoApresentadaSchema.optional(),
  /** Só no lote da atividade com discursiva (discursiva-e-redacao). */
  discursivas: discursivasApresentadasSchema.optional(),
})
export type LoteApresentado = z.infer<typeof loteApresentadoSchema>

/** O que se guarda em `validacao_do_lote.aberto` (D56): cada destaque que o professor abriu, e quando. */
export const destaquesAbertosSchema = z.array(z.strictObject({ alunoId: z.uuid(), abertoEm: z.iso.datetime() })).max(MAXIMO_DE_ALUNOS_NO_LOTE)
export type DestaquesAbertos = z.infer<typeof destaquesAbertosSchema>

/**
 * O registro da validação (D56; glossário, "Validação qualificada e documentada"): o que foi apresentado, o que foi
 * aberto, quem confirmou e quando. O banco só o aceita com todos os destaques apresentados entre os abertos.
 */
export const validacaoDoLoteSchema = z.strictObject({
  id: z.uuid(),
  apresentado: loteApresentadoSchema,
  aberto: destaquesAbertosSchema,
  /** Nulo só se quem confirmou foi eliminado da escola depois: o id fica no banco e na auditoria. */
  confirmadaPor: autorDaDecisaoSchema.nullable(),
  confirmadaEm: z.iso.datetime(),
})
export type ValidacaoDoLote = z.infer<typeof validacaoDoLoteSchema>

/**
 * Como as respostas de um aluno entraram na **prova no papel** (prova-no-papel, 7.0; RF16): `leitura` é a folha lida, `manual` é o lançamento à mão, e `conferidas` são as questões em que o professor resolveu a dúvida na tela, **na numeração original**
 * (a do artefato, a que o lote mostra, e não a do caderno do aluno, que a versão embaralha). Fato sobre a entrada do dado, para o professor ver antes de aprovar: nunca é somado por aluno entre provas nem por professor (AIA, N23).
 */
export const origemDaCorrecaoSchema = z.strictObject({
  leitura: z.boolean(),
  conferidas: z.array(numeroDaQuestaoSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  manual: z.boolean(),
})
export type OrigemDaCorrecao = z.infer<typeof origemDaCorrecaoSchema>

/** A correção de um aluno na lista do lote: o nome (só o professor da turma o recebe, D34) e os acertos. */
export const correcaoDoAlunoSchema = z.strictObject({
  alunoId: z.uuid(),
  nome: z.string().min(1),
  acertos: z.number().int().nonnegative(),
  /** As objetivas: zero no lote da atividade só de discursivas ou de redação. */
  total: z.number().int().nonnegative(),
  emBranco: z.number().int().nonnegative(),
  /**
   * Quantas vezes a aba da prova perdeu o foco **nesta prova** (D70; avaliacao-e-correcao). **Só em avaliativa**: na atividade sem prova o campo não vem.
   * É fato mostrado ao professor da turma, no lote, com o aviso fixo da D88: não é destaque, não trava a aprovação, e nunca é somado por aluno entre provas.
   * Não entra no registro da validação, que guarda só que a coluna foi mostrada.
   */
  saidasDaAba: z.number().int().nonnegative().optional(),
  /** Só no lote da prova no papel: como as respostas do aluno entraram. Ausente na prova online. */
  origem: origemDaCorrecaoSchema.optional(),
})

/** Um destaque na lista: a correção do aluno, os motivos e, se já foi aberto, quando. */
export const destaqueSchema = correcaoDoAlunoSchema
  .extend({
    motivos: z.array(z.enum(MOTIVOS_DE_DESTAQUE)).min(1).max(MOTIVOS_DE_DESTAQUE.length),
    abertoEm: z.iso.datetime().nullable(),
  })
  .strict()
export type Destaque = z.infer<typeof destaqueSchema>

/**
 * A recorreção **como a tela do professor a lê** em `GET …/correcao` (correcao-e-atencao, 5.0; Tech Spec, seção 4): as questões, com quem corrigiu e quando, e, com `substitui`, **cada aluno que mudou**, antes e
 * agora (é a mesma lista do lote, que já tem o nome do aluno para o professor da turma, D34). A lista por aluno **não** vai para o `apresentado`.
 */
export const recorrecaoDaTelaSchema = z.strictObject({
  questoes: z
    .array(questaoRecorrigidaSchema.extend({ corrigidoPor: z.strictObject({ nome: z.string().min(1) }).nullable(), corrigidoEm: z.iso.datetime() }))
    .min(1)
    .max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  substitui: z.uuid().optional(),
  alunosQueMudaram: z
    .array(
      z.strictObject({
        alunoId: z.uuid(),
        nome: z.string().min(1),
        antes: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }),
        agora: z.strictObject({ acertos: z.number().int().nonnegative(), total: z.number().int().min(1) }),
      }),
    )
    .max(MAXIMO_DE_ALUNOS_NO_LOTE)
    .optional(),
})
export type RecorrecaoDaTela = z.infer<typeof recorrecaoDaTelaSchema>

/**
 * Resposta de `GET /v1/atividades-aplicadas/:id/correcao`, para o professor da turma: a entrega do lote, o resumo, os
 * destaques (abertos ou não), as outras correções e, depois de aprovado, o registro da validação. `podeAprovar` só é
 * verdadeiro com a entrega pendente e todos os destaques abertos: é o que libera o botão, e o contador diz por quê.
 */
export const correcaoDoLoteResponseSchema = z.strictObject({
  atividadeAplicadaId: z.uuid(),
  titulo: z.string().min(1),
  entrega: z.strictObject({ id: z.uuid(), estado: z.enum(ESTADOS_DO_LOTE_DA_TELA) }),
  resumo: resumoDoLoteSchema,
  destaques: z.array(destaqueSchema).max(MAXIMO_DE_ALUNOS_NO_LOTE),
  outras: z.array(correcaoDoAlunoSchema).max(MAXIMO_DE_ALUNOS_NO_LOTE),
  destaquesAbertos: z.number().int().nonnegative(),
  podeAprovar: z.boolean(),
  validacao: validacaoDoLoteSchema.nullable(),
  /**
   * Correcao-e-atencao (Tech Spec, seção 4). **Opcionais no contrato**, para a resposta de antes da F6d continuar lendo-se; quem os preenche são a 4.0 (`gabaritoDesatualizado`: o lote vigente não está no gabarito efetivo),
   * a 5.0 (`recorrecao`) e a 8.0 (`contestacoesAbertas`: só as da aplicação do `:id`, em estado `aberta`, por questão).
   */
  gabaritoDesatualizado: z.boolean().optional(),
  recorrecao: recorrecaoDaTelaSchema.optional(),
  contestacoesAbertas: z.array(abertasDaQuestaoSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
  /**
   * Onde a prova foi feita (assistente-e-papel-na-discursiva). No papel não há texto de aluno: o "Faltam N discursivas" leva ao lançamento, e não à correção resposta por resposta. A lista de alunos não o diz na prova sem objetiva, que
   * não tem `origem`. Opcional no contrato, para a resposta de antes continuar lendo-se.
   */
  modo: z.enum(MODOS_DA_APLICACAO).optional(),
  /** Só na atividade com discursiva (discursiva-e-redacao): quantas respostas esperam o professor em cada questão, e o que o diálogo de aprovar mostra. */
  discursivasPendentes: discursivasPendentesSchema.optional(),
  discursivas: discursivasDaTelaSchema.optional(),
})
export type CorrecaoDoLoteResponse = z.infer<typeof correcaoDoLoteResponseSchema>

/** Uma questão na correção aberta de um aluno: o que ele marcou, o gabarito e se acertou. */
export const corrigidaResponseSchema = z.strictObject({
  questao: numeroDaQuestaoSchema,
  alternativa: alternativaSchema.nullable(),
  gabarito: alternativaSchema,
  correta: z.boolean(),
  /** A questão que o professor **anulou** na prova no papel: `alternativa` é nula, e ela conta como respondida e errada, não como em branco. Ausente nas outras. */
  anulada: z.literal(true).optional(),
})

/**
 * Resposta de `POST /v1/atividades-aplicadas/:id/correcao/destaques/:alunoId/abrir`: o destaque, agora aberto, com as
 * respostas do aluno questão a questão e o acerto dele nos lotes aprovados antes (o histórico que explica o
 * `fora_do_historico`). **Abrir é o que fica registrado** (D56): grava quem abriu e quando, uma vez só, e vai para a
 * auditoria. Abrir de novo devolve o mesmo, com a primeira hora. O aluno fora dos destaques responde como inexistente.
 */
export const destaqueAbertoResponseSchema = z.strictObject({
  destaque: destaqueSchema,
  /** Vazia no destaque do lote sem objetiva: a prova em branco da atividade só de discursivas ou de redação. */
  respostas: z.array(corrigidaResponseSchema).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE),
  historico: z.array(z.strictObject({ titulo: z.string().min(1), acertos: z.number().int().nonnegative(), total: z.number().int().min(1) })).max(10),
})
export type DestaqueAbertoResponse = z.infer<typeof destaqueAbertoResponseSchema>

/**
 * Resposta de `POST /v1/entregas/:id/aprovar-lote` (corpo vazio e estrito, `emptyBodyRequestSchema`): a entrega aprovada
 * e o registro da validação que a aprovação gravou. Com destaque sem abrir responde `DESTAQUES_NAO_ABERTOS`; com a
 * entrega já decidida, `ENTREGA_JA_DECIDIDA`. É a partir daqui que o aluno alcança o diagnóstico dele.
 */
export const loteAprovadoResponseSchema = z.strictObject({
  entrega: entregaSchema,
  validacao: validacaoDoLoteSchema,
})
export type LoteAprovadoResponse = z.infer<typeof loteAprovadoResponseSchema>
