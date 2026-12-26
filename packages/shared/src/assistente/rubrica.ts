import { z } from 'zod'
import { idempotencyKeySchema } from '../time/idempotency-key.js'
import {
  camposDaDiscursiva,
  criterioDaRubricaSchema,
  FORMATOS_DA_DISCURSIVA,
  MAXIMO_DE_CRITERIOS_DA_RUBRICA,
  MAXIMO_DE_NIVEIS_DO_CRITERIO,
  MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA,
  MINIMO_DE_NIVEIS_DO_CRITERIO,
  nivelDaRubricaSchema,
} from './conteudo.js'

/**
 * O que o cartão Rubrica manda (assistente-e-papel-na-discursiva; RF2, Tech Spec §3): a turma, a disciplina e o que o professor quer avaliar, em campos próprios. **Não é lugar de texto de aluno** (D55): o enunciado é o da
 * atividade, e nada aqui pede correção, nota nem devolutiva. Estrito: escola, ano e professor vêm da sessão.
 */
export const parametrosDaRubricaSchema = z
  .strictObject({
    turmaId: z.uuid(),
    disciplinaId: z.uuid(),
    formato: z.enum(FORMATOS_DA_DISCURSIVA),
    /** Na redação, o tema. */
    enunciado: camposDaDiscursiva.enunciado,
    /** Obrigatório na redação. */
    genero: camposDaDiscursiva.genero,
    /** Os nomes dos critérios que o professor quer; sem isto, a IA os propõe. */
    criterios: z.array(criterioDaRubricaSchema.shape.nome).min(1).max(MAXIMO_DE_CRITERIOS_DA_RUBRICA).optional(),
    /** Quantos níveis cada critério tem. */
    niveis: z.number().int().min(MINIMO_DE_NIVEIS_DO_CRITERIO).max(MAXIMO_DE_NIVEIS_DO_CRITERIO),
    /** Os nomes dos níveis, na ordem: um para cada nível. Podem ser números ("120"): são texto. */
    nomesDosNiveis: z.array(nivelDaRubricaSchema.shape.nome).optional(),
  })
  .superRefine((parametros, contexto) => {
    const recusar = (campo: string, message: string) => contexto.addIssue({ code: 'custom', path: [campo], message })
    if (parametros.enunciado.length > MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[parametros.formato]) recusar('enunciado', 'enunciado acima do teto do formato')
    if (parametros.formato === 'redacao' && parametros.genero === undefined) recusar('genero', 'a redação tem gênero')
    if (parametros.nomesDosNiveis !== undefined && parametros.nomesDosNiveis.length !== parametros.niveis) recusar('nomesDosNiveis', 'um nome para cada nível')
  })
export type ParametrosDaRubrica = z.infer<typeof parametrosDaRubricaSchema>

/** Corpo de `POST /v1/ferramentas/rubrica/gerar`: responde `202` com a execução, ou `422 JULGAMENTO_DE_TEXTO_DE_ALUNO` sem criar execução. `conversaId` é o da conversa em que o cartão está (F7; RF2). */
export const gerarRubricaRequestSchema = parametrosDaRubricaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema, conversaId: z.uuid().optional() })
export type GerarRubricaRequest = z.infer<typeof gerarRubricaRequestSchema>
