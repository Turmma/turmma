import { SetMetadata, type CustomDecorator } from '@nestjs/common'

export const CONTESTACAO_RATE_LIMIT_KEY = 'educa:limite-da-contestacao'

/**
 * `POST /v1/atividades-aplicadas/:id/contestacoes` (correcao-e-atencao, 7.0): além do rate limit do F0, conta no balde próprio `rl:contestacao`, de 30 por minuto por usuário, e acima dele responde `LIMITE_EXCEDIDO` (429). Cada chamada trava a aplicação e lê o
 * lote aprovado: o laço de reenvio de um aluno não esgota a cota dele nem a da escola. A chamada que responde `JA_CONTESTADA` também conta, porque a contagem é antes de a rota rodar.
 */
export function ContestacaoRateLimit(): CustomDecorator<string> {
  return SetMetadata(CONTESTACAO_RATE_LIMIT_KEY, true)
}
