import { ErrorCode } from '../errors/error-code.js'

/**
 * Os erros que passam sozinhos: vale pedir de novo com o mesmo pedido, e a tela oferece "Tentar de novo" (regra 80, item 4:
 * nunca erro cru). O resto pede que algo mude antes (o tema, o orçamento da escola) e a mensagem do catálogo diz o quê.
 *
 * Mora aqui, e não na web, porque quem decide se um código é passageiro é o contrato: código novo de IA entra nesta lista
 * junto do `ErrorCode`, e o teste que a fixa inteira o lembra. **A exceção é `LIMITE_DA_EXECUCAO`** (agentes, 8.0): repetir o mesmo pedido
 * dá o mesmo corte, e a tela não deve oferecer "Tentar de novo" (a mensagem do catálogo manda fazer um pedido menor), por isso ele fica fora desta
 * lista; a supervisão do professor o conta em `SEM_RESPOSTA_DO_TUTOR`, logo abaixo.
 *
 * `PEDIDO_ACIMA_DO_TETO` é defeito nosso (o teto de entrada da tarefa não cobre o pedido que ela monta): repetir pode até dar o
 * mesmo, mas a pessoa não tem o que mudar, e a tela não a manda "mudar o pedido".
 */
export const PASSAGEIROS: readonly ErrorCode[] = [
  ErrorCode.IA_INDISPONIVEL,
  ErrorCode.IA_TEMPO_ESGOTADO,
  ErrorCode.IA_SAIDA_INVALIDA,
  ErrorCode.IA_ENTRADA_INVALIDA,
  ErrorCode.PEDIDO_ACIMA_DO_TETO,
  ErrorCode.EXECUCAO_INTERROMPIDA,
  ErrorCode.INDISPONIVEL_TENTE_DE_NOVO,
  ErrorCode.TEMPO_ESGOTADO,
  ErrorCode.ERRO_INTERNO,
]

/**
 * As perguntas que o Tutor **não respondeu** e que a supervisão do professor conta (`semRespostaHoje`, `ultimasTrocas`; regra 70, item 4; D8, D47): os passageiros e o
 * corte do limite da execução (agentes, 8.0). Quem corta a pergunta do aluno depois de a conversa dele ter ido ao modelo não a faz sumir do que o professor vê.
 * É lista à parte porque `PASSAGEIROS` decide o "Tentar de novo" da tela, e o corte do limite não o oferece. O freio diário e o pacote continuam sem contar a
 * pergunta cortada (PRD RF6: `trocas` exclui `falhou`).
 */
export const SEM_RESPOSTA_DO_TUTOR: readonly ErrorCode[] = [...PASSAGEIROS, ErrorCode.LIMITE_DA_EXECUCAO]
