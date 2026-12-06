import { respostaCorrigidaResponseSchema, respostasDiscursivasResponseSchema, type CorrigirRespostaDiscursivaRequest, type RespostaCorrigidaResponse } from '@educa/shared'
import { queryOptions } from '@tanstack/react-query'
import { DISCURSIVAS_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { authedGet, authedRequest } from '../../../../api/sessao'

/**
 * A correção da discursiva e da redação, resposta por resposta (discursiva-e-redacao, 13.0; Tech Spec §4), pelo professor da turma e da disciplina, **só com a aplicação encerrada**. A escola, o ano e a pessoa vêm do token. Nenhuma
 * destas chamadas leva a IA ao texto do aluno (D55): a tela organiza, e quem marca o nível e escreve a devolutiva é a professora.
 */
const CAMINHO = '/v1/atividades-aplicadas'

const caminhoDasRespostas = (atividadeAplicadaId: string, numero: number): string => `${CAMINHO}/${encodeURIComponent(atividadeAplicadaId)}/discursivas/${String(numero)}/respostas`

/** A chave da leitura de uma questão: o que sai dela (a lista, a questão e o `cega`) é só desta aplicação e deste número. */
export const chaveDasRespostas = (atividadeAplicadaId: string, numero: number) => [...DISCURSIVAS_QUERY_KEY, atividadeAplicadaId, numero] as const

/**
 * `GET …/discursivas/:numero/respostas`: a questão (enunciado, formato, limite, rubrica) e a turma inteira que abriu a prova, na ordem da `ref`. Na correção cega, sem aluno até o lote ser corrigido. **`gcTime: 0`**: o texto de aluno
 * e o nome revelado não ficam guardados depois de a tela sair (regra 20).
 */
export function respostasDaDiscursivaQueryOptions(atividadeAplicadaId: string, numero: number) {
  return queryOptions({
    queryKey: chaveDasRespostas(atividadeAplicadaId, numero),
    queryFn: ({ signal }) => authedGet(caminhoDasRespostas(atividadeAplicadaId, numero), respostasDiscursivasResponseSchema, signal),
    gcTime: 0,
  })
}

/**
 * `PUT …/respostas/:ref`: grava o nível de cada critério e a devolutiva na versão pendente. Salvar de novo antes de aprovar muda a mesma linha (idempotente), e por isso a tela repete sem medo quando a resposta não chegou.
 * Depois da aprovação do lote, sem `reabrir`, responde `CONFLITO`.
 */
export function corrigirRespostaDiscursiva(atividadeAplicadaId: string, numero: number, ref: string, pedido: CorrigirRespostaDiscursivaRequest): Promise<RespostaCorrigidaResponse> {
  return authedRequest(`${caminhoDasRespostas(atividadeAplicadaId, numero)}/${encodeURIComponent(ref)}`, respostaCorrigidaResponseSchema, { metodo: 'PUT', corpo: pedido })
}
