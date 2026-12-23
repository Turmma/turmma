import type { ErrorCode, MarcaGravada, MotivoDoPdfOcupado } from '@educa/shared'

/** Status HTTP padrão de cada código. Quem lança só muda quando o caso pede outro. */
export const HTTP_STATUS_BY_CODE: Readonly<Record<ErrorCode, number>> = {
  ERRO_INTERNO: 500,
  ENTRADA_INVALIDA: 400,
  NAO_AUTENTICADO: 401,
  NAO_ENCONTRADO: 404,
  CONFLITO: 409,
  TEMPO_ESGOTADO: 503,
  INDISPONIVEL_TENTE_DE_NOVO: 503,
  LIMITE_EXCEDIDO: 429,
  CONTA_SEGURADA: 429,
  JA_RENOVADO: 409,
  // O retorno do login externo responde com redirecionamento; o código só aparece se alguma rota JSON o lançar.
  CONTA_EXTERNA_NAO_LIGADA: 401,
  ACESSO_VENCIDO: 401,
  SESSAO_ENCERRADA: 401,
  // A1, tarefa 6.0: o pedido é bem formado, e o nome não foi tomado; o nome inexistente responde igual ao tomado.
  REIVINDICACAO_RECUSADA: 409,
  // MVP de apresentação (D77). 422: o pedido é bem formado, e a licença declarada não permite o uso (D5).
  MATERIAL_SEM_LICENCA: 422,
  // 7.0: o pedido é bem formado, e a licença registrada não vale hoje.
  LICENCA_VENCIDA: 422,
  // O pedido é bem formado, e o artefato cita uma edição que já não é a atual: a adaptação não a herda.
  EDICAO_SUBSTITUIDA: 422,
  // 8.0: o pedido é bem formado, e o material ainda está sendo lido, ou já tem uma edição sendo lida.
  EDICAO_EM_ANDAMENTO: 409,
  FUNCAO_SUSPENSA: 409,
  // Freio diário e pacote do mês do Tutor (D38): limite de uso, como o `LIMITE_EXCEDIDO`.
  LIMITE_DIARIO_DO_TUTOR: 429,
  PACOTE_DO_TUTOR_ESGOTADO: 429,
  TUTOR_PAUSADO_EM_AVALIACAO: 409,
  DESTAQUES_NAO_ABERTOS: 409,
  ENTREGA_JA_DECIDIDA: 409,
  VERSAO_ADAPTADA_NAO_APROVADA: 409,
  ATIVIDADE_ENCERRADA: 409,
  PROVA_JA_COMECOU: 409,
  PROVA_FORA_DA_JANELA: 409,
  // Camada de IA (regra 80, item 4). Na rota que responde 202 estes códigos chegam pela execução, e não pelo status.
  IA_INDISPONIVEL: 503,
  IA_TEMPO_ESGOTADO: 503,
  IA_SAIDA_INVALIDA: 502,
  IA_ORCAMENTO_ESGOTADO: 429,
  IA_ENTRADA_INVALIDA: 500,
  EXECUCAO_INTERROMPIDA: 503,
  // Só guarda de defeito: a execução em segundo plano o grava em `execucao_agente.erro`; nenhuma rota o devolve como status (`techspec.md` §8).
  PEDIDO_ACIMA_DO_TETO: 503,
  // Agentes, 8.0: só guarda de defeito, como o de cima: o worker o grava em `execucao_agente.erro` e nenhuma rota o devolve como status. 422 porque o pedido é bem formado e não cabe no limite da tarefa.
  LIMITE_DA_EXECUCAO: 422,
  MATERIAL_INSUFICIENTE: 422,
  // 9.0: o pedido é bem formado, e a escola não tem material pronto da série da turma (próprio ou de licença vigente hoje).
  SEM_MATERIAL_DA_SERIE: 422,
  // F3, RF2: o pedido é bem formado, e o prazo não cabe no catálogo da retenção.
  RETENCAO_FORA_DO_LIMITE: 422,
  // F3, RF16: o pedido do titular não está no estado que a ação pede (fora de correção, já fechado, eliminação).
  PEDIDO_EM_ESTADO_INVALIDO: 409,
  // F3, RF14: a credencial está certa, mas a eliminação da pessoa está agendada. 403, e não 401: a web não tenta renovar nem deslogar em laço.
  ACESSO_SUSPENSO: 403,
  // Acesso-e-convites, 7.0: o pedido é bem formado, mas o aceite espera a posse do e-mail; o convite continua valendo.
  VERIFICACAO_PENDENTE: 409,
  // Acesso-e-convites, 9.0: o aluno entra pela conta da escola; a senha provisória não tem o que fazer e a dele não muda.
  ENTRA_PELA_CONTA_DA_ESCOLA: 409,
  // Prova-no-papel, 3.0: o `alunoId` (e, na 5.0, o código) que não é desta prova responde um só `404`, igual para todos os casos.
  FOLHA_NAO_E_DESTA_PROVA: 404,
  // Prova-no-papel, 4.0: um dos três limites do PDF dos cadernos recusou; o `motivo` diz qual.
  PDF_OCUPADO: 429,
  // Prova-no-papel, 5.0: a folha já foi lida com outras marcas; o envelope leva as gravadas, na posição do caderno.
  LEITURA_DIFERENTE: 409,
  // Correcao-e-atencao, 1.0: a contestação repetida, a decisão repetida e o gabarito que já é o efetivo. Todos depois do alcance (regra 10, item 6).
  JA_CONTESTADA: 409,
  CONTESTACAO_JA_DECIDIDA: 409,
  GABARITO_JA_E_ESTE: 409,
  // Discursiva-e-redacao, 2.0: o texto, os níveis e o modo são pedidos bem formados que a questão ou a atividade não aceitam; as pendentes são o estado do lote. Todos depois do alcance (regra 10, item 6).
  TEXTO_ACIMA_DO_LIMITE: 422,
  NIVEL_INVALIDO: 422,
  DISCURSIVAS_PENDENTES: 409,
  // Assistente-e-papel-na-discursiva, 1.0: o enunciado da rubrica é bem formado, e o que ele pede a IA não faz (D55).
  JULGAMENTO_DE_TEXTO_DE_ALUNO: 422,
  // Chat-e-ferramentas-professor, 2.0: a conversa de outro ano. Só depois de dono e de não apagada (regra 10, item 6).
  CONVERSA_DE_ANO_ENCERRADO: 409,
  // Chat-e-ferramentas-professor, 7.0: pedido bem formado e grande demais. Antes de tudo, e sem dizer nada do texto (regra 20, item 9).
  MENSAGEM_LONGA_DEMAIS: 422,
}

/**
 * Espera sugerida ao cliente (`Retry-After`) quando o erro diz "tente de novo" e quem lançou não
 * sabe quanto: 503 de indisponibilidade ou de tempo esgotado. Igual à da borda (`infra/Caddyfile`).
 */
export const DEFAULT_RETRY_AFTER_SECONDS = 5

/**
 * Erro esperado do domínio. Carrega só o código, o status e, quando o cliente deve esperar, em
 * quantos segundos tentar de novo: não existe construtor com texto livre, então um erro de
 * domínio não tem onde levar nome, matrícula ou valor de campo para a resposta ou para o log.
 */
export class DomainException extends Error {
  readonly status: number

  constructor(
    readonly codigo: ErrorCode,
    status?: number,
    readonly tenteDeNovoEmSegundos?: number,
    /** Só o `PDF_OCUPADO` o leva: qual dos três limites recusou. Conjunto fechado, nunca texto livre. */
    readonly motivoDoPdf?: MotivoDoPdfOcupado,
    /** Só o `LEITURA_DIFERENTE` o leva: as marcas que já estão gravadas, na posição do caderno. Letras, nunca texto livre. */
    readonly marcasGravadas?: readonly MarcaGravada[],
  ) {
    super(codigo)
    this.name = 'DomainException'
    // "Não encontrado" nunca sai com outro status: um 403 confirmaria que o objeto existe (regra 10, item 6).
    this.status = codigo === 'NAO_ENCONTRADO' ? HTTP_STATUS_BY_CODE.NAO_ENCONTRADO : (status ?? HTTP_STATUS_BY_CODE[codigo])
  }
}
