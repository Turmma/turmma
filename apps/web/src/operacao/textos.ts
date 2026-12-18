import {
  ErrorCode,
  formatEspera,
  MENSAGENS_DE_ERRO,
  mensagemDaEntrada,
  mensagemDoSegundoFator,
  MICROS_POR_CENTAVO,
  TETO_MAXIMO_DE_SEGURANCA_PERCENTUAL,
  TETO_MINIMO_DE_SEGURANCA_PERCENTUAL,
  TETO_PADRAO_PERCENTUAL,
  VALOR_MAXIMO_DE_IA_POR_ALUNO_CENTAVOS,
  VALOR_MINIMO_DE_IA_POR_ALUNO_CENTAVOS,
  type OrcamentoDeIaDoPainel,
  type SituacaoDoOrcamento,
  type TarefaDeIa,
  type TipoDeRede,
} from '@educa/shared'
import { ApiError, estourouNoCliente } from '../api/client'
import { RespostaForaDoContrato, TEXTO_PARA_ATUALIZAR } from '../api/contrato/resposta-fora-do-contrato'
import { formatNumber } from '../format'
import type { FalhaDoConvite } from '../components/DialogoDoConvite'
import { errorText as textoDaFalhaPeloCodigo } from '../components/error-text'
import { TEXTO_DO_CONVITE_QUE_MUDOU, TEXTO_DO_CONVITE_QUE_NAO_VALE } from '../components/textos-do-convite'

/**
 * Os textos da área do operador (Tech Spec da A0, seção 9). Ficam aqui, no chunk da operação, e não no catálogo de
 * `packages/shared`: nenhuma tela da escola os mostra, e o catálogo inteiro vai na entrada que o Chromebook baixa.
 */

/** A sessão que terminou (30 min parada, 8 h, saída, operador desativado): a pessoa volta à entrada com isto. */
export const TEXTO_DA_SESSAO_ENCERRADA = MENSAGENS_DE_ERRO[ErrorCode.SESSAO_ENCERRADA]

/** A linha fixa embaixo do título "Operação", em toda tela dela: o que a operação não alcança (D76). */
export const TEXTO_DA_OPERACAO_SEM_DADO_DE_PESSOA = 'A operação não vê dado de aluno nem de professor: nem nome, nem nota, nem conversa.'

/** O 503 da operação (banco ou Redis fora): diz o que fazer e a tela fica onde está. */
export const TEXTO_DA_OPERACAO_INDISPONIVEL = 'O Turmma está indisponível agora. Tente de novo em instantes.'

/**
 * O código do segundo fator que não passou: a API queima o desafio em toda tentativa (tarefa 7.0), certa ou errada, e
 * o caminho é refazer o e-mail e a senha. A tela não diz se o código estava errado, já usado ou se o desafio venceu.
 */
export const TEXTO_DO_CODIGO_RECUSADO = 'O código não foi aceito. Entre de novo com o e-mail e a senha, e use o código que o aplicativo mostrar então.'

/** O "Sair" que a API não confirmou: o cookie da sessão pode continuar valendo neste navegador. */
export const TEXTO_DA_SAIDA_NAO_CONFIRMADA =
  'Não foi possível confirmar a saída com o servidor. Se este computador é compartilhado, feche o navegador antes de deixá-lo.'

// A resposta fora do contrato e o texto que a acompanha moram em `api/` (a Governança da coordenação também os usa, camada-ia 6.0): aqui só se reexportam.
export { RespostaForaDoContrato, TEXTO_PARA_ATUALIZAR }

/** O código da falha, ou erro interno para o que não veio da API. */
function codigoDe(erro: unknown): ErrorCode {
  return erro instanceof ApiError ? erro.codigo : ErrorCode.ERRO_INTERNO
}

/**
 * O 503 `TEMPO_ESGOTADO` (a espera da trava ou da consulta passou do `statement_timeout`): nada foi gravado, e tentar de
 * novo resolve (cenário W10 da A0b).
 */
export const TEXTO_DO_TEMPO_ESGOTADO = 'A operação demorou demais. Tente de novo em instantes.'

/**
 * O 429 do limite do operador (`rl:op`), com a espera que a API mandou no `Retry-After` (cenário W10 da A0b). O número
 * vem da nossa resposta, nunca do que foi digitado; sem ele, "em instantes".
 */
export function textoDoLimite(esperaSegundos: number | undefined): string {
  if (esperaSegundos === undefined || !Number.isFinite(esperaSegundos)) return 'Muitas ações seguidas. Tente de novo em instantes.'
  return `Muitas ações seguidas. Tente de novo em ${formatEspera(esperaSegundos)}.`
}

/**
 * O texto de uma falha numa tela com sessão: o 503 da operação, o 503 `TEMPO_ESGOTADO` e o 429 têm o texto deles; o
 * resto, o do catálogo, pela mesma função das telas da escola (`components/error-text.ts`). O 401 `SESSAO_ENCERRADA` não chega a aparecer aqui: `operadorAuthedRequest` já levou a aba à
 * entrada, com a mensagem de sessão encerrada.
 */
export function textoDaFalha(erro: unknown): string {
  if (erro instanceof RespostaForaDoContrato) return TEXTO_PARA_ATUALIZAR
  return textoDaFalhaPeloCodigo(erro, {
    [ErrorCode.INDISPONIVEL_TENTE_DE_NOVO]: TEXTO_DA_OPERACAO_INDISPONIVEL,
    [ErrorCode.TEMPO_ESGOTADO]: TEXTO_DO_TEMPO_ESGOTADO,
    [ErrorCode.LIMITE_EXCEDIDO]: textoDoLimite(erro instanceof ApiError ? erro.esperaSegundos : undefined),
  })
}

/**
 * O mesmo texto de falha, com o nome que as telas novas da operação usam (a aba Funções): o nome da função acima é de um mapa de
 * renomeação já aplicado, e o `restos` (`tools/renomear`) só o libera nos arquivos que o mapa classificou.
 */
export const textoDoErroDaOperacao = textoDaFalha

/**
 * O endereço (`slug`) que já é de outra escola: o `CONFLITO` do `POST /v1/operacao/escolas` (Tech Spec da A0b, seção 7c).
 * Aparece no próprio campo, que é onde está o que corrigir (cenário W10).
 */
export const TEXTO_DO_ENDERECO_REPETIDO = 'Esse endereço já é de outra escola. Escolha outro.'

/** A falha do criar escola é o endereço repetido? É a única que volta ao campo; as outras ficam no alerta do diálogo. */
export function isEnderecoRepetido(erro: unknown): boolean {
  return codigoDe(erro) === ErrorCode.CONFLITO
}

/**
 * A falha em que não se sabe se o servidor criou: a conexão caiu (a resposta pode ter se perdido depois da gravação), a
 * resposta veio fora do contrato, ou o prazo da chamada estourou no navegador (52.0: o pedido pode ter sido gravado e a resposta
 * não chegou). O 503 da trava (`TEMPO_ESGOTADO` **da API**, sem `origem`), o 429 e os 4xx são recusas: nada foi gravado.
 */
export function isResultadoIncerto(erro: unknown): boolean {
  const codigo = codigoDe(erro)
  return codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO || codigo === ErrorCode.ERRO_INTERNO || estourouNoCliente(erro)
}

/**
 * O `CONFLITO` depois de uma tentativa de resultado incerto, com os dados mudados: o servidor pode ter criado a escola na
 * tentativa anterior, com o mesmo id e os dados de antes, e é isso que ele recusa agora, e não um endereço de outra
 * escola. A tela não chama isso de endereço repetido; manda conferir a lista, em vez de o operador criar a segunda.
 */
export const TEXTO_DA_TENTATIVA_INCERTA =
  'A tentativa anterior pode ter criado a escola antes de a conexão cair. Feche este diálogo e confira a lista antes de tentar de novo.'

/** O `CONFLITO` do gerar: a escola já tem convite em aberto, ou a coordenação já entrou (cenário W10). */
export const TEXTO_DA_ESCOLA_COM_CONVITE = 'Esta escola já tem convite. Use Refazer para um link novo.'

/**
 * O `NAO_ENCONTRADO` do gerar: a escola do caminho não existe (cenário W10). No MVP nenhuma escola sai do sistema (F16),
 * e ele quase não aparece; o texto segue o dos outros dois, dizendo que a lista foi atualizada.
 */
export const TEXTO_DA_ESCOLA_QUE_NAO_EXISTE = 'Essa escola não foi encontrada. A lista foi atualizada.'

/**
 * O texto de uma falha de gerar, refazer ou revogar (cenário W10): `CONFLITO` e `NAO_ENCONTRADO` têm o texto de cada
 * ação (os do refazer e do revogar, em `components/textos-do-convite.ts`, com a escola) e mandam recarregar a lista; o
 * resto (429, 503, 503 `TEMPO_ESGOTADO`) é o de `errorText`, e o mesmo botão tenta de novo. Nenhum texto diz o código.
 */
export function falhaDoConvite(acao: 'gerar' | 'refazer' | 'revogar', erro: unknown): FalhaDoConvite {
  const codigo = codigoDe(erro)
  if (codigo === ErrorCode.CONFLITO) return { texto: acao === 'gerar' ? TEXTO_DA_ESCOLA_COM_CONVITE : TEXTO_DO_CONVITE_QUE_MUDOU, listaMudou: true }
  if (codigo === ErrorCode.NAO_ENCONTRADO) return { texto: acao === 'gerar' ? TEXTO_DA_ESCOLA_QUE_NAO_EXISTE : TEXTO_DO_CONVITE_QUE_NAO_VALE, listaMudou: true }
  return { texto: textoDaFalha(erro), listaMudou: false }
}

/** Os tipos de rede, como o operador os lê no diálogo Nova rede. */
export const ROTULO_DO_TIPO_DE_REDE: Readonly<Record<TipoDeRede, string>> = {
  prefeitura: 'Prefeitura ou estado',
  grupo: 'Grupo educacional',
  independente: 'Escola independente',
}

/** A regra do endereço da escola, visível junto do campo: é a mesma do contrato (`slugDaEscolaSchema`). */
export const REGRA_DO_ENDERECO = 'Só letras minúsculas sem acento, números e hífen entre eles, até 63. Exemplo: colegio-horizonte.'

/** A lista vazia de verdade (nenhuma escola no sistema): o vazio convida a começar pela rede (cenário W7). */
export const TEXTO_DA_LISTA_VAZIA = { titulo: 'Nenhuma escola ainda.', descricao: 'Comece criando a rede.' } as const

/**
 * O Uso sem escola nenhuma: o uso nasce com a escola, e o caminho é a tela Escolas, por um link (cenário W7). A escola
 * nova aparece aqui já no dia em que é criada, com zero, e o uso dela entra depois da consolidação.
 */
export const TEXTO_DO_USO_VAZIO = {
  titulo: 'Nenhuma escola criada ainda.',
  descricao: 'O uso de cada escola aparece aqui assim que ela é criada.',
  link: 'Ir para Escolas',
} as const

/** O diálogo Nova escola sem rede nenhuma: a escola pertence a uma rede, que vem antes (cenário W7). */
export const TEXTO_SEM_REDE = 'Crie a rede primeiro. A escola pertence a uma rede, mesmo quando é a única dela.'

/** O texto de uma falha da entrada por e-mail e senha, com a espera da conta segurada quando a API a informou. */
export function textoDaFalhaDaEntrada(erro: unknown): string {
  const codigo = codigoDe(erro)
  if (codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO) return TEXTO_DA_OPERACAO_INDISPONIVEL
  return mensagemDaEntrada(codigo, erro instanceof ApiError ? erro.esperaSegundos : undefined)
}

/** O texto de uma falha do segundo fator que deixa a pessoa na tela (formato do código, 503). */
export function textoDaFalhaDoSegundoFator(erro: unknown): string {
  const codigo = codigoDe(erro)
  if (codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO) return TEXTO_DA_OPERACAO_INDISPONIVEL
  return mensagemDoSegundoFator(codigo, erro instanceof ApiError ? erro.esperaSegundos : undefined)
}

/**
 * O convite que não vale: usado, vencido, revogado, de operador desativado ou inexistente. A API responde igual aos
 * cinco (C9), e a tela também: nada aqui diz qual deles foi.
 */
export const TEXTO_DO_CONVITE_INVALIDO = 'Este convite não vale mais. Peça um novo à equipe.'

/**
 * "Configure de novo": o 409 `CONFLITO` do código, quando outra aba (ou janela) configurou o segundo fator depois desta
 * (tarefa 7.0, C18). A API gastou o desafio sem conferir o código, e o QR desta tela não vale mais; o caminho de volta ao
 * começo do configurar é o e-mail e a senha, que devolvem a etapa de configurar enquanto o segundo fator não estiver ativo.
 */
export const TEXTO_DO_CONFIGURE_DE_NOVO =
  'O segundo fator foi configurado de novo em outra aba, e o código QR desta não vale mais. Entre com o e-mail e a senha para configurar outra vez.'

/**
 * O código recusado durante a configuração: a API gastou o desafio (tarefa 7.0), e o segundo fator não ficou ativo. A
 * próxima configuração troca o segredo e os códigos de recuperação, e por isso a mensagem diz que os desta tela caem.
 */
export const TEXTO_DA_CONFIGURACAO_RECUSADA =
  'O código não foi aceito, e o segundo fator não foi ativado. Entre de novo com o e-mail e a senha para configurar outra vez: o código QR e os códigos de recuperação desta tela deixam de valer.'

/** Sem o desafio de configurar (F5, endereço digitado, desafio vencido): o caminho é entrar de novo. */
export const TEXTO_DO_CONFIGURAR_SEM_DESAFIO = 'Para configurar o segundo fator, entre de novo com o seu e-mail e a sua senha.'

/**
 * O texto da recusa do `PUT` do orçamento de IA: o 429 com os minutos, o 503 e a resposta fora do contrato, os mesmos de qualquer falha da
 * operação. É `textoDaFalha` com outro nome de propósito: `textoDaFalha` é homônimo liberado pelo mapa da onda de nomes só nos arquivos que
 * ele lista (`tools/renomear/mapas/10.json`), e um arquivo novo que o citasse deixaria o `restos` vermelho.
 */
export function textoDoErroAoSalvar(erro: unknown): string {
  return textoDaFalha(erro)
}

/** Quantos micros (milionésimos de real) vale um real: cem centavos. */
const MICROS_POR_REAL = MICROS_POR_CENTAVO * 100
const DUAS_CASAS = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** O valor em micros como o operador o digita, em reais com vírgula e duas casas: `4_000_000` → `4,00`. */
export function valorDoCampoEmReais(micros: number): string {
  return DUAS_CASAS.format(micros / MICROS_POR_REAL)
}

/** `5_000_000` → `R$ 5,00`, com o espaço comum, como o texto da tela o escreve (`cenarios.md`, seção 4). */
export function reais(micros: number): string {
  return `R$ ${valorDoCampoEmReais(micros)}`
}

/** Os dois limites do valor por aluno e do teto, nos textos de campo recusado: saem das constantes do contrato, e não de um número à parte. */
export const TEXTO_DO_VALOR_FORA_DO_INTERVALO = `Use um valor entre ${reais(VALOR_MINIMO_DE_IA_POR_ALUNO_CENTAVOS * MICROS_POR_CENTAVO)} e ${reais(VALOR_MAXIMO_DE_IA_POR_ALUNO_CENTAVOS * MICROS_POR_CENTAVO)}.`
export const TEXTO_DO_TETO_FORA_DO_INTERVALO = `Use de ${String(TETO_MINIMO_DE_SEGURANCA_PERCENTUAL)}% a ${String(TETO_MAXIMO_DE_SEGURANCA_PERCENTUAL)}%.`

/** O carregamento do diálogo Orçamento de IA que falhou (cenário "erro" da seção 4); o "Tentar de novo" é do botão ao lado. */
export const TEXTO_DO_CARREGAMENTO_QUE_FALHOU = 'Não foi possível carregar.'

/** A ajuda abaixo do valor: a rede pode deixá-lo em branco, e a escola o troca pela caixa "Usar o valor da rede". */
export const DICA_DO_VALOR_DA_REDE = 'Em reais, por aluno ativo. Em branco: a rede não define valor, e cada escola define o dela.'
export const DICA_DO_VALOR_DA_ESCOLA = 'Em reais, por aluno ativo.'

/** A ajuda abaixo do teto: o operador não precisa saber o que é "teto de segurança" para preencher (recomendação do `frontend-reviewer`, 7.1). */
export const DICA_DO_TETO_DA_REDE = `Quando o uso do mês passa deste percentual do orçamento, só o trabalho em lote espera; o resto da IA continua. Em branco: vale ${String(TETO_PADRAO_PERCENTUAL)}%.`
export const DICA_DO_TETO_DA_ESCOLA = `Quando o uso do mês passa deste percentual do orçamento, só o trabalho em lote espera; o resto da IA continua. Em branco: vale o da rede ou, sem ele, ${String(TETO_PADRAO_PERCENTUAL)}%.`

type Vigente = OrcamentoDeIaDoPainel['vigente']

function valorPorAluno(micros: number | null): string {
  return micros === null ? 'sem valor por aluno' : `${reais(micros)} por aluno`
}

/** "Vale hoje: R$ 5,00 por aluno, da rede." Sem valor em nenhum dos dois, "Vale hoje: sem valor por aluno." */
export function textoDoValeHoje(vigente: Vigente): string {
  if (vigente.origemDoValor === 'nenhuma') return `Vale hoje: ${valorPorAluno(null)}.`
  return `Vale hoje: ${valorPorAluno(vigente.valorPorAlunoMicros)}, da ${vigente.origemDoValor}.`
}

function valorETeto(vigente: Vigente): string {
  return `${valorPorAluno(vigente.valorPorAlunoMicros)}, teto ${formatNumber(vigente.tetoDeSegurancaPercentual)}%`
}

/** "Antes: R$ 5,00 por aluno, teto 200%. Depois: R$ 4,00 por aluno, teto 200%." É o que o operador confere antes de salvar. */
export function textoDoAntesEDepois(antes: Vigente, depois: Vigente): string {
  return `Antes: ${valorETeto(antes)}. Depois: ${valorETeto(depois)}.`
}

/** Quantas escolas mudam junto, no diálogo da rede: as que usam o valor ou o teto da rede. */
export function textoDasEscolasQueMudam(quantas: number): string {
  return quantas === 1 ? 'Muda o orçamento de 1 escola que usa o valor da rede.' : `Muda o orçamento de ${formatNumber(quantas)} escolas que usam o valor da rede.`
}

/** O título do grupo de IA da aba Uso: a IA mostra hoje (até agora) e o mês, e a infra, o último dia fechado (camada-ia, 8.0). */
export const TITULO_DO_GRUPO_DE_IA = 'IA (hoje, até agora, e mês)'

/** A frase que diz os dois períodos da aba Uso: o da infra e o da IA não são o mesmo, e a tela não os deixa parecer um (camada-ia, 8.0). */
export const TEXTO_DOS_DOIS_PERIODOS_DO_USO = 'A infra mostra o último dia fechado; a IA mostra hoje, até agora, e o mês corrente.'

/** O nome de cada tarefa de IA na aba Uso, em "Ver por tarefa" (agentes, 10.0): a chave do catálogo nunca vai à tela. */
export const NOME_DA_TAREFA_DE_IA = {
  propor_ferramenta: 'Proposta de ferramenta na conversa',
  gerar_atividade_objetiva: 'Atividade objetiva',
  gerar_plano_de_aula: 'Plano de aula',
  adaptar_atividade: 'Adaptação de atividade',
  turno_do_tutor: 'Resposta do Tutor',
  relatorio_da_correcao: 'Relatório da correção',
  resumo_do_analista: 'Resumo do Analista',
  classificar_secoes: 'Classificação do material',
  gerar_rubrica: 'Rubrica',
} as const satisfies Record<TarefaDeIa, string>

/** O título da coluna e da linha do cartão das execuções que pararam no limite (agentes, 10.0). */
export const TITULO_DAS_PARADAS_NO_LIMITE = 'Paradas no limite'

/** Os estados do orçamento de uma escola na aba Uso (cenário da seção 4): em texto, e nunca só em cor. */
export const TEXTO_SEM_ORCAMENTO_DEFINIDO = 'sem orçamento definido'
export const TEXTO_SEM_ALUNO_ATIVO = 'sem aluno ativo'
export const TEXTO_SEM_PORCENTAGEM = 'sem porcentagem'
export const TEXTO_DO_MES_SEM_RETRATO = 'sem retrato (antes da medição)'

/** "Ver meses" sem nenhum mês com retrato: a medição ainda não fechou o primeiro mês. */
export const TEXTO_SEM_MES_FECHADO = 'Ainda não há mês fechado com retrato.'

/**
 * O custo por aluno do mês contra o valor que vale: "R$ 0,18 de R$ 5,00", ou só "R$ 0,18" quando não há valor definido.
 * Sem aluno ativo não há divisão: "sem aluno ativo". É a única conta da tela, e é a que a Tech Spec manda dividir aqui
 * (`ia.mes.custoMicros` ÷ `ia.alunosAtivos`); a porcentagem, não: essa vem pronta da API.
 */
export function textoDoCustoPorAluno(custoMicros: number, alunosAtivos: number | null, valorPorAlunoMicros: number | null): string {
  if (alunosAtivos === null || alunosAtivos === 0) return TEXTO_SEM_ALUNO_ATIVO
  const custo = reais(custoMicros / alunosAtivos)
  return valorPorAlunoMicros === null ? custo : `${custo} de ${reais(valorPorAlunoMicros)}`
}

/** A porcentagem que a API calculou, dita com palavra ("62% do orçamento"); fora de `definido`, o texto do estado. */
export function textoDoOrcamentoDoMes(situacao: SituacaoDoOrcamento, porcentagem: number | null): string {
  if (situacao === 'sem_orcamento') return TEXTO_SEM_ORCAMENTO_DEFINIDO
  if (situacao === 'sem_retrato') return TEXTO_DO_MES_SEM_RETRATO
  if (situacao === 'sem_aluno_ativo' || porcentagem === null) return TEXTO_SEM_PORCENTAGEM
  return `${formatNumber(porcentagem)}% do orçamento`
}
