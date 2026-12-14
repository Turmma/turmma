import { execucaoAceitaResponseSchema, type FerramentaGeradora, type GerarComFerramentaRequest, type GerarRubricaRequest, type ExecucaoAceitaResponse } from '@educa/shared'
import { authedRequest } from '../../../../api/sessao'

/**
 * `POST /v1/ferramentas/:ferramenta/gerar`: o mesmo caso de uso para o formulário de Ferramentas e para o cartão dentro
 * da conversa (D18). Responde 202 com a execução, e o resultado dela traz o artefato.
 */
export function generateComFerramenta(ferramenta: FerramentaGeradora, pedido: GerarComFerramentaRequest): Promise<ExecucaoAceitaResponse> {
  return authedRequest(`/v1/ferramentas/${encodeURIComponent(ferramenta)}/gerar`, execucaoAceitaResponseSchema, { metodo: 'POST', corpo: pedido })
}

/** `POST /v1/ferramentas/rubrica/gerar` (RF2): o cartão Rubrica, com campos próprios. O pedido de juízo no enunciado volta `422 JULGAMENTO_DE_TEXTO_DE_ALUNO`, sem execução (D55). */
export function generateRubrica(pedido: GerarRubricaRequest): Promise<ExecucaoAceitaResponse> {
  return authedRequest('/v1/ferramentas/rubrica/gerar', execucaoAceitaResponseSchema, { metodo: 'POST', corpo: pedido })
}
