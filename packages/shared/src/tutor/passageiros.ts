import { ErrorCode } from '../errors/error-code.js'

/**
 * Os erros que passam sozinhos: vale pedir de novo com o mesmo pedido, e a tela oferece "Tentar de novo" (regra 80, item 4:
 * nunca erro cru). O resto pede que algo mude antes (o tema, o orçamento da escola) e a mensagem do catálogo diz o quê.
 *
 * Mora aqui, e não na web, porque quem decide se um código é passageiro é o contrato: código novo de IA entra nesta lista
 * junto do `ErrorCode`, e o teste que a fixa inteira o lembra. **A exceção é `LIMITE_DA_EXECUCAO`** (agentes, 8.0): repetir o mesmo pedido
 * dá o mesmo corte, e a tela não deve oferecer "Tentar de novo" (a mensagem do catálogo manda fazer um pedido menor), por isso ele fica fora desta
 * lista; a supervisão do professor o conta mesmo assim (`SEM_RESPOSTA_POR_CODIGO`, logo abaixo).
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
 * O que a supervisão do professor faz com a pergunta cuja execução terminou em cada código (`semRespostaHoje`, `ultimasTrocas`; regra 70, item 4; D8, D47):
 * `sem_resposta` entra na contagem de perguntas que o Tutor **não respondeu**; `nao_conta` fica fora dela.
 *
 * É um registro exaustivo, e não uma lista do que conta: **código novo no `ErrorCode` não compila até alguém decidir aqui**. Na lista, ele nascia escondido do
 * professor sem ninguém decidir (agentes, 8.0).
 *
 * `sem_resposta` é a falha que corta a pergunta: todo código de `PASSAGEIROS` e o corte do limite da execução (agentes, 8.0), que não é passageiro porque
 * `PASSAGEIROS` decide o "Tentar de novo" da tela. O corte do limite conta porque pode vir depois de a conversa do aluno ter ido ao modelo, e a pergunta não pode
 * sumir do que o professor vê. O freio diário e o pacote continuam sem contar a pergunta cortada (PRD RF6: `trocas` exclui `falhou`).
 *
 * `nao_conta` é a recusa por regra, estado ou limite, e o código que nunca chega a `execucao_agente.erro` do Tutor. Os que encerram um turno já aceito:
 * - `TUTOR_PAUSADO_EM_AVALIACAO`: a avaliação aberta pausa o Tutor (regra 30, item 10). **Vale também quando a prova abre depois de o modelo responder** (no
 *   `concluir`): a conversa foi ao modelo e a pergunta não conta;
 * - `FUNCAO_SUSPENSA`: a escola ou a Turmma suspendeu a função (D60);
 * - `NAO_ENCONTRADO`: o aluno, a atividade ou o material saíram do alcance;
 * - `SEM_MATERIAL_DA_SERIE`: a escola ficou sem material da série na disciplina;
 * - `LIMITE_DIARIO_DO_TUTOR` e `PACOTE_DO_TUTOR_ESGOTADO`: o freio da D38, que o `POST` aplica e o gateway confere de novo no worker. A pergunta aceita e
 *   recusada ali não aparece para o professor; rever essa decisão está no `TODO.md`.
 *
 * `IA_ORCAMENTO_ESGOTADO` é só da fila de lote, e o Tutor é interativo.
 */
export const SEM_RESPOSTA_POR_CODIGO: Readonly<Record<ErrorCode, 'sem_resposta' | 'nao_conta'>> = {
  ERRO_INTERNO: 'sem_resposta',
  ENTRADA_INVALIDA: 'nao_conta',
  NAO_AUTENTICADO: 'nao_conta',
  NAO_ENCONTRADO: 'nao_conta',
  CONFLITO: 'nao_conta',
  TEMPO_ESGOTADO: 'sem_resposta',
  INDISPONIVEL_TENTE_DE_NOVO: 'sem_resposta',
  LIMITE_EXCEDIDO: 'nao_conta',
  CONTA_SEGURADA: 'nao_conta',
  JA_RENOVADO: 'nao_conta',
  CONTA_EXTERNA_NAO_LIGADA: 'nao_conta',
  ACESSO_VENCIDO: 'nao_conta',
  SESSAO_ENCERRADA: 'nao_conta',
  REIVINDICACAO_RECUSADA: 'nao_conta',
  MATERIAL_SEM_LICENCA: 'nao_conta',
  LICENCA_VENCIDA: 'nao_conta',
  EDICAO_SUBSTITUIDA: 'nao_conta',
  EDICAO_EM_ANDAMENTO: 'nao_conta',
  FUNCAO_SUSPENSA: 'nao_conta',
  LIMITE_DIARIO_DO_TUTOR: 'nao_conta',
  PACOTE_DO_TUTOR_ESGOTADO: 'nao_conta',
  TUTOR_PAUSADO_EM_AVALIACAO: 'nao_conta',
  DESTAQUES_NAO_ABERTOS: 'nao_conta',
  ENTREGA_JA_DECIDIDA: 'nao_conta',
  VERSAO_ADAPTADA_NAO_APROVADA: 'nao_conta',
  ATIVIDADE_ENCERRADA: 'nao_conta',
  PROVA_JA_COMECOU: 'nao_conta',
  PROVA_FORA_DA_JANELA: 'nao_conta',
  IA_INDISPONIVEL: 'sem_resposta',
  IA_TEMPO_ESGOTADO: 'sem_resposta',
  IA_SAIDA_INVALIDA: 'sem_resposta',
  IA_ORCAMENTO_ESGOTADO: 'nao_conta',
  IA_ENTRADA_INVALIDA: 'sem_resposta',
  EXECUCAO_INTERROMPIDA: 'sem_resposta',
  PEDIDO_ACIMA_DO_TETO: 'sem_resposta',
  LIMITE_DA_EXECUCAO: 'sem_resposta',
  MATERIAL_INSUFICIENTE: 'nao_conta',
  SEM_MATERIAL_DA_SERIE: 'nao_conta',
  RETENCAO_FORA_DO_LIMITE: 'nao_conta',
  PEDIDO_EM_ESTADO_INVALIDO: 'nao_conta',
  ACESSO_SUSPENSO: 'nao_conta',
  VERIFICACAO_PENDENTE: 'nao_conta',
  ENTRA_PELA_CONTA_DA_ESCOLA: 'nao_conta',
  FOLHA_NAO_E_DESTA_PROVA: 'nao_conta',
  PDF_OCUPADO: 'nao_conta',
  LEITURA_DIFERENTE: 'nao_conta',
  JA_CONTESTADA: 'nao_conta',
  CONTESTACAO_JA_DECIDIDA: 'nao_conta',
  GABARITO_JA_E_ESTE: 'nao_conta',
  TEXTO_ACIMA_DO_LIMITE: 'nao_conta',
  NIVEL_INVALIDO: 'nao_conta',
  DISCURSIVAS_PENDENTES: 'nao_conta',
  JULGAMENTO_DE_TEXTO_DE_ALUNO: 'nao_conta',
  CONVERSA_DE_ANO_ENCERRADO: 'nao_conta',
  MENSAGEM_LONGA_DEMAIS: 'nao_conta',
}

/** Os códigos que o registro marca `sem_resposta`, na forma que a consulta usa. */
export const SEM_RESPOSTA_DO_TUTOR: readonly ErrorCode[] = Object.values(ErrorCode).filter((codigo) => SEM_RESPOSTA_POR_CODIGO[codigo] === 'sem_resposta')
