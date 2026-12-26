import { InvariantException, type PapelDoTitular, type VersaoDoArquivo } from '@educa/shared'
import { sql, type SQL } from 'drizzle-orm'
import { ACOES_DA_LISTA_POR_ALVO, ACOES_DA_PROVA_NO_PAPEL_POR_ALVO, ACOES_DO_USUARIO_POR_ALVO, PAPEL_NO_ARQUIVO_DA_GERACAO, literaisDeSql } from '../auditoria/acoes-por-alvo.js'
import { requireEscolaId } from '../context/context-escola.js'
import type { Database, DatabaseTransaction } from '../db/database.js'
import { CompartilhamentoRepository } from './compartilhamento.repository.js'

/**
 * O que a escola guarda do titular, como o arquivo o leva (F3, tarefa 13.0; RF11 e RF12; Tech Spec do F3, seção 3,
 * "Cada tabela da classificação diz se entra no arquivo" e seção 5, "Arquivo"; regra 20, itens 4 e 19; regra 70, itens 3,
 * 6 e 8). Esta é a lista, tabela a tabela, e é por ela que o teste de arquitetura confere a `CLASSIFICACAO_DAS_TABELAS`:
 * tabela que a classificação diz que entra tem leitura aqui, e a leitura daqui é de tabela que a classificação diz que
 * entra.
 *
 * **O critério de cada coluna** (decisão da 13.0, registrada na Tech Spec do F3, seção 5):
 *
 * 1. **Só o que é do titular.** Cada leitura devolve as colunas por **lista permitida**, nunca a linha inteira: coluna
 *    nova numa tabela do arquivo não chega a ele sozinha, e o teste confere que toda coluna da tabela está numa das duas
 *    listas, a do que entra e a do `fora`, cada uma com o motivo.
 * 2. **O id de outra pessoa não entra.** `criado_por`, `decidida_por`, `registrado_por`, `concluido_por`, `cancelado_por`,
 *    `enviado_por`... são o id de quem da escola agiu sobre o titular: ficam na auditoria da escola, e não no arquivo.
 *    Quando o titular é **o autor** de um ato sobre outra pessoa (o professor que aprovou o lote, que decidiu uma
 *    reivindicação, que abriu um destaque), a linha entra só com o ato: o quê, sobre qual lote, e quando, **nunca o dado
 *    da outra pessoa** (o diagnóstico do aluno, o nome na lista).
 * 3. **O que nunca entra, em nenhuma versão** (`COLUNAS_FORA_DO_ARQUIVO`): hash, segredo, chave de envio, chave de objeto,
 *    `sub` da conta externa. Cada uma delas aparece abaixo na lista `fora` da sua tabela.
 * 4. **A saída de IA que o professor não aprovou não chega.** A correção de lote pendente ou rejeitado sai só como o
 *    estado dele ("em validação pelo professor", "rejeitada pelo professor"), sem acertos nem diagnóstico, **nas duas
 *    versões** (regra 70, item 3). O conteúdo do artefato nunca sai: o aluno não lê o artefato, que tem gabarito.
 * 5. **A versão da coordenação** (`coordenacao`, do titular sem conta ativa) nunca traz a conversa do professor com o
 *    Assistente (`thread_agente`, `mensagem_agente`), a `entrada` das execuções que ele pediu, a `entrada` e a `saida` do
 *    consumo de IA, nem a `justificativa` das entregas (regra 70, item 8). Traz a conversa do Tutor, pela exceção
 *    declarada no PRD, seção 6. Também não traz a `introducao_vista_em` do professor (D64); a do aluno vai nas duas. **Nem o
 *    registro da aula** (`aula.conteudo`, F2b): é o texto da professora sobre o que deu, e pode trazer nome de aluno.
 *    **O tempo adicional do aluno** (`tempo_adicional`, F6) **e a contagem de saídas da aba** (`saida_da_aba`, e
 *    `tentativa_atividade.saidas_da_aba`) **vão nas duas versões**, por exceção declarada (PRD da avaliacao-e-correcao, §4 e §6, a
 *    mesma razão da conversa do Tutor): o titular sem conta ativa só recebe o arquivo por esta versão, e o direito de acesso (LGPD,
 *    art. 18) pede o arquivo completo. O tempo adicional leva o percentual, nunca quem concedeu nem o motivo (a tabela não o tem); a
 *    saída da aba é a contagem por prova, sem horário, sem o id da linha e sem a chave do cliente (D70).
 */

/** Uma tabela do arquivo: a descrição que o resumo mostra e as leituras, que dependem da versão. */
interface LeituraDaTabela {
  /** O que a tabela é, em linguagem comum: é o texto do resumo que o titular lê. */
  readonly descricao: string
  /** Se a tabela entra na versão. Sem isto, entra nas duas. */
  readonly naVersao?: (versao: VersaoDoArquivo) => boolean
  /**
   * Os `select`s da tabela, cada um com as colunas que o titular vê **nessa ligação**. Todos devolvem a coluna `id`, que
   * é o que junta duas ligações da mesma linha. O escopo é a escola do contexto, e a pessoa vem de quem monta o arquivo.
   */
  readonly consultas: (alvo: AlvoDaLeitura) => readonly SQL[]
  /**
   * O que a tabela tem e o arquivo **não** leva, por coluna e com o motivo. Junto com as colunas que entram, cobre a tabela
   * inteira: é o que prende o critério quando uma coluna nasce.
   */
  readonly fora: Readonly<Record<string, string>>
  /** As colunas **da tabela** que o arquivo leva (na versão completa), para a conferência de cobertura. */
  readonly colunas: readonly string[]
  /** As que a consulta calcula e a tabela não tem, como a `situacao` da correção. */
  readonly derivadas?: readonly string[]
}

interface AlvoDaLeitura {
  readonly escolaId: string
  readonly titularId: string
  readonly versao: VersaoDoArquivo
}

const NOME_DE_COLUNA = /^[a-z][a-z0-9_]*$/

/** `t.a, t.b, ...`: as colunas de uma lista permitida, conferidas pelo formato, nunca vindas de fora. */
export function selectColumns(...nomes: readonly string[]): SQL {
  for (const nome of nomes) if (!NOME_DE_COLUNA.test(nome)) throw new InvariantException('nome de coluna fora do formato')
  return sql.raw(nomes.map((nome) => `t.${nome}`).join(', '))
}

/** As colunas de uma versão: as que entram sempre, e as que só a `completa` leva (critério 5). */
const porVersao = (versao: VersaoDoArquivo, sempre: readonly string[], soNaCompleta: readonly string[]): readonly string[] =>
  versao === 'completa' ? [...sempre, ...soNaCompleta] : sempre

/** O motivo-padrão do id de outra pessoa (critério 2): ele vive na auditoria da escola. */
const OUTRA_PESSOA = 'id de outra pessoa da escola: fica na auditoria da escola'
const SEGREDO = 'segredo ou chave de envio: nunca entra, em nenhuma versão'
const ESCOPO = 'a escola do contexto: o arquivo é todo dela'

/** As listas da leitura por alvo da auditoria (D85) e o papel de quem gerou a provisória, como literais de SQL: a fonte é `auditoria/acoes-por-alvo.ts`, a mesma do índice. */
const AS_DO_USUARIO = sql.raw(literaisDeSql(ACOES_DO_USUARIO_POR_ALVO))
const AS_DA_LISTA = sql.raw(literaisDeSql(ACOES_DA_LISTA_POR_ALVO))
/** As duas da prova no papel, que o professor assina com o aluno como alvo: fora do arquivo do professor (a lista de literais do `not in`), e com o papel fixo "professor" no do aluno (um `when` por ação, sem vírgula dentro do `select`; 5.0). */
const AS_DA_PROVA_NO_PAPEL = sql.raw(literaisDeSql(ACOES_DA_PROVA_NO_PAPEL_POR_ALVO))
const PAPEL_DA_PROVA_NO_PAPEL = sql.raw(ACOES_DA_PROVA_NO_PAPEL_POR_ALVO.map((acao) => `when t.acao = '${acao}' then 'professor'`).join(' '))
const PAPEL_DA_GERACAO = sql.raw(
  Object.entries(PAPEL_NO_ARQUIVO_DA_GERACAO)
    .map(([papel, texto]) => `when '${papel}' then '${texto}'`)
    .join(' '),
)

/**
 * As leituras, na ordem do arquivo. A chave é o nome da tabela. Cada `consultas` recebe a escola, o titular e a versão, e
 * devolve instruções cujo resultado é uma linha por registro, com as colunas permitidas.
 */
export const LEITURAS_DO_ARQUIVO: Readonly<Record<string, LeituraDaTabela>> = {
  usuario: {
    descricao: 'O seu cadastro na escola',
    colunas: ['id', 'papel', 'nome', 'desativado_em', 'introducao_vista_em'],
    fora: {
      escola_id: ESCOPO,
      conta_id: 'ligação interna com a conta global; o e-mail da conta vem em `conta`',
      eliminacao_agendada_em: 'espelho do pedido de eliminação (14.0): a data do pedido e o `eliminar_em` dele já estão em `pedido_titular`',
    },
    consultas: ({ escolaId, titularId, versao }) => [
      // A data da introdução é do titular: o aluno a recebe nas duas versões (art. 18), e a do professor só na completa (D64).
      sql`select ${selectColumns('id', 'papel', 'nome', 'desativado_em')}, ${versao === 'completa' ? sql.raw('t.introducao_vista_em') : sql.raw("case when t.papel = 'aluno' then t.introducao_vista_em end as introducao_vista_em")} from usuario t where t.escola_id = ${escolaId} and t.id = ${titularId}`,
    ],
  },
  conta: {
    descricao: 'O e-mail da sua conta de acesso',
    colunas: ['id', 'email'],
    fora: {
      senha_hash: SEGREDO,
      mfa_segredo_cifrado: SEGREDO,
      mfa_chave_versao: SEGREDO,
      mfa_ativado_em: 'estado do segundo fator: configuração de segurança, não dado do titular',
      mfa_ultimo_passo: SEGREDO,
      email_verificado_em: 'estado de segurança da conta (a posse do e-mail), como o do segundo fator: configuração, não dado do titular. O fato e o instante chegam ao titular pelo registro `conta.email_verificado` da auditoria, que o arquivo já leva; a Tech Spec do F3 leva só o e-mail',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'email')} from conta t join usuario u on u.conta_id = t.id where u.escola_id = ${escolaId} and u.id = ${titularId}`,
    ],
  },
  credencial_matricula: {
    descricao: 'A sua matrícula de acesso',
    colunas: ['id', 'matricula', 'criada_em'],
    fora: {
      escola_id: ESCOPO,
      usuario_id: 'o próprio titular',
      senha_hash: SEGREDO,
      provisoria_hash: SEGREDO,
      provisoria_expira_em: 'estado transitório da senha provisória (24 h): o fato de ela ter sido gerada chega ao titular pelo registro `senha_provisoria.gerada` da auditoria, por alvo (D85, tarefa 11.0)',
      provisoria_gerada_por: OUTRA_PESSOA,
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'matricula', 'criada_em')} from credencial_matricula t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
    ],
  },
  conta_externa: {
    descricao: 'A ligação com a conta Google ou Microsoft da escola',
    colunas: ['id', 'provedor'],
    fora: { escola_id: ESCOPO, usuario_id: 'o próprio titular', tenant: SEGREDO, sujeito: SEGREDO, ligada_em: 'a Tech Spec, seção 3, diz "só o provedor"' },
    consultas: ({ escolaId, titularId }) => [sql`select ${selectColumns('id', 'provedor')} from conta_externa t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`],
  },
  vinculo: {
    descricao: 'Os seus vínculos com turmas e disciplinas',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'disciplina_id', 'papel', 'estado', 'origem', 'contestacao', 'complemento', 'motivo_encerramento', 'criado_em', 'decidido_em', 'encerrado_em'],
    fora: { escola_id: ESCOPO, usuario_id: 'o próprio titular', criado_por: OUTRA_PESSOA },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'disciplina_id', 'papel', 'estado', 'origem', 'contestacao', 'complemento', 'motivo_encerramento', 'criado_em', 'decidido_em', 'encerrado_em')} from vinculo t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
    ],
  },
  alocacao: {
    descricao: 'As suas aulas na grade horária (dia, horário e sala)',
    colunas: ['id', 'ano_letivo_id', 'vinculo_id', 'dia_semana', 'inicio', 'fim', 'sala'],
    fora: { escola_id: ESCOPO },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'vinculo_id', 'dia_semana', 'inicio', 'fim', 'sala')} from alocacao t
          where t.escola_id = ${escolaId} and t.vinculo_id in (select v.id from vinculo v where v.escola_id = ${escolaId} and v.usuario_id = ${titularId} and v.papel = 'professor')`,
    ],
  },
  aula: {
    descricao: 'O que você escreveu sobre o que vai dar ou deu em cada aula da sua semana',
    // O texto é da professora (critério 5): a versão da coordenação não o traz, nem a tabela.
    naVersao: (versao) => versao === 'completa',
    colunas: ['id', 'ano_letivo_id', 'vinculo_id', 'data', 'inicio', 'fim', 'conteudo', 'atualizado_em'],
    fora: { escola_id: ESCOPO },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'vinculo_id', 'data', 'inicio', 'fim', 'conteudo', 'atualizado_em')} from aula t
          where t.escola_id = ${escolaId} and t.vinculo_id in (select v.id from vinculo v where v.escola_id = ${escolaId} and v.usuario_id = ${titularId} and v.papel = 'professor')`,
    ],
  },
  lista_nome: {
    descricao: 'O seu nome na lista da turma',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'nome', 'matricula', 'estado', 'criado_em'],
    fora: { escola_id: ESCOPO, usuario_id: 'o próprio titular', criado_por: OUTRA_PESSOA },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'nome', 'matricula', 'estado', 'criado_em')} from lista_nome t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
    ],
  },
  reivindicacao: {
    descricao: 'Os pedidos de entrada na turma feitos com o seu nome ou decididos por você',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'lista_nome_id', 'estado', 'solicitada_em', 'decidida_em', 'decidida_como'],
    fora: {
      escola_id: ESCOPO,
      chave_envio: SEGREDO,
      senha_hash: SEGREDO,
      conta_externa: 'identificador opaco da conta da escola no provedor, só no pedido pendente: a aprovação o leva para a ligação e a decisão o apaga; nunca entra no arquivo',
      teve_matricula_errada: 'sinal de segurança sobre tentativas de outra pessoa naquele nome, não dado do titular',
      decidida_por: OUTRA_PESSOA,
    },
    consultas: ({ escolaId, titularId }) => [
      // O aluno: todo pedido ligado à linha dele na lista de nomes (`lista_nome.usuario_id`): o que o aprovou e também o
      // recusado antes naquele nome, que pode ter sido de outra pessoa. A recusa devolve o nome a `livre` e o pedido continua
      // apontando para a linha (`devolverNome`, `packages/core/src/estrutura/decisao.repository.ts`). Entra de propósito, e não
      // identifica ninguém: a linha leva `id`, `ano_letivo_id`, `turma_id`, `lista_nome_id`, o estado, as datas e `decidida_como`,
      // e `decidida_por`, `chave_envio`, `senha_hash` e `teve_matricula_errada` ficam na `fora`.
      // Por isso o texto diz "feitos com o seu nome", e não "que você fez".
      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'lista_nome_id', 'estado', 'solicitada_em', 'decidida_em', 'decidida_como')} from reivindicacao t
          where t.escola_id = ${escolaId} and t.lista_nome_id in (select l.id from lista_nome l where l.escola_id = ${escolaId} and l.usuario_id = ${titularId})`,
      // Quem decidiu (o professor): só o ato. A turma e a linha da lista são do aluno que pediu (critério 2).
      sql`select t.id, t.estado, t.decidida_em, t.decidida_como from reivindicacao t where t.escola_id = ${escolaId} and t.decidida_por = ${titularId}`,
    ],
  },
  sessao: {
    descricao: 'As suas sessões abertas no sistema',
    colunas: ['id', 'metodo', 'ultimo_uso_em', 'expira_em', 'encerrada_em', 'motivo'],
    fora: {
      escola_id: ESCOPO,
      conta_id: 'ligação interna com a conta global',
      usuario_id: 'o próprio titular',
      familia: 'identificador técnico da rotação do token',
      refresh_hash: SEGREDO,
      refresh_hash_anterior: SEGREDO,
      atual_apresentado: 'estado técnico da rotação do token',
      rotacionado_em: 'estado técnico da rotação do token',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'metodo', 'ultimo_uso_em', 'expira_em', 'encerrada_em', 'motivo')} from sessao t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
    ],
  },
  registro_acesso: {
    descricao: 'Os registros de entrada no sistema, com data, hora e IP',
    colunas: ['id', 'evento', 'ip', 'em'],
    fora: { escola_id: ESCOPO, usuario_id: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'evento', 'ip', 'em')} from registro_acesso t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
    ],
  },
  mensagem_tutor: {
    descricao: 'Sua conversa com o Tutor',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'execucao_id', 'atividade_aplicada_id', 'questao', 'material_id', 'pagina', 'autor', 'tipo', 'texto', 'citacoes', 'criada_em'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'execucao_id', 'atividade_aplicada_id', 'questao', 'material_id', 'pagina', 'autor', 'tipo', 'texto', 'citacoes', 'criada_em')} from mensagem_tutor t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  sinal_tutor: {
    descricao: 'Os sinais que o Tutor deu ao professor sobre a sua dúvida',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'execucao_id', 'tipo', 'atividade_aplicada_id', 'questao', 'material_id', 'pagina', 'criado_em'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'execucao_id', 'tipo', 'atividade_aplicada_id', 'questao', 'material_id', 'pagina', 'criado_em')} from sinal_tutor t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  thread_agente: {
    descricao: 'As suas conversas com o Assistente de ensino',
    naVersao: (versao) => versao === 'completa',
    colunas: ['id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'atualizada_em', 'apagada_em'],
    fora: { escola_id: ESCOPO, usuario_id: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'atualizada_em', 'apagada_em')} from thread_agente t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
    ],
  },
  mensagem_agente: {
    descricao: 'O que você escreveu ao Assistente de ensino e o que ele respondeu',
    naVersao: (versao) => versao === 'completa',
    colunas: ['id', 'ano_letivo_id', 'thread_id', 'execucao_id', 'autor', 'conteudo', 'turma_id', 'disciplina_id', 'criada_em'],
    fora: { escola_id: ESCOPO },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'thread_id', 'execucao_id', 'autor', 'conteudo', 'turma_id', 'disciplina_id', 'criada_em')} from mensagem_agente t
          where t.escola_id = ${escolaId} and t.thread_id in (select h.id from thread_agente h where h.escola_id = ${escolaId} and h.usuario_id = ${titularId})`,
    ],
  },
  execucao_agente: {
    descricao: 'Os pedidos que você fez à IA',
    colunas: ['id', 'ano_letivo_id', 'funcao', 'tarefa', 'estado', 'entrada', 'resultado', 'erro', 'criada_em', 'iniciada_em', 'concluida_em', 'anonimizada_em'],
    fora: { escola_id: ESCOPO, solicitada_por: 'o próprio titular', chave_envio: SEGREDO },
    consultas: ({ escolaId, titularId, versao }) => [
      // A `entrada` leva o tema que o professor escreveu: só na versão completa (critério 5).
      sql`select ${selectColumns(...porVersao(versao, ['id', 'ano_letivo_id', 'funcao', 'tarefa', 'estado', 'resultado', 'erro', 'criada_em', 'iniciada_em', 'concluida_em', 'anonimizada_em'], ['entrada']))} from execucao_agente t
          where t.escola_id = ${escolaId} and t.solicitada_por = ${titularId}`,
    ],
  },
  consumo_ia: {
    descricao: 'As chamadas à IA feitas por você ou para você: modelo, tamanho e custo',
    colunas: [
      'id', 'execucao_id', 'tarefa', 'funcao', 'perfil', 'origem', 'modelo', 'prompt_versao', 'tokens_de_entrada', 'tokens_de_saida', 'custo_micros', 'duracao_ms',
      'envio_externo', 'provedor', 'tentativas', 'estado', 'codigo_de_erro', 'entrada', 'saida', 'em',
    ],
    fora: {
      escola_id: ESCOPO,
      aluno_id: 'o próprio titular, quando a chamada é do Tutor',
      pelo_provedor_de_reserva: 'o contador da Operação (quantas chamadas foram enviadas à reserva); para onde o dado foi já está em `provedor`, que é o que o titular lê',
    },
    consultas: ({ escolaId, titularId, versao }) => {
      // O `entrada` e a `saida` são o que foi enviado ao modelo e o que ele respondeu: só na versão completa (critério 5).
      const colunas = selectColumns(
        ...porVersao(
          versao,
          ['id', 'execucao_id', 'tarefa', 'funcao', 'perfil', 'origem', 'modelo', 'prompt_versao', 'tokens_de_entrada', 'tokens_de_saida', 'custo_micros', 'duracao_ms', 'envio_externo', 'provedor', 'tentativas', 'estado', 'codigo_de_erro', 'em'],
          ['entrada', 'saida'],
        ),
      )
      return [
        // Os dois ramos descem por índice que começa na escola: o do `aluno_id` e o da execução que o titular pediu.
        sql`select ${colunas} from consumo_ia t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
        sql`select ${colunas} from consumo_ia t join execucao_agente e on e.escola_id = t.escola_id and e.id = t.execucao_id
            where t.escola_id = ${escolaId} and e.solicitada_por = ${titularId}`,
      ]
    },
  },
  tentativa_atividade: {
    descricao: 'As atividades que você começou e enviou',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'iniciada_em', 'enviada_em', 'limite_base_em', 'ordem', 'saidas_da_aba', 'envio'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'iniciada_em', 'enviada_em', 'limite_base_em', 'ordem', 'saidas_da_aba', 'envio')} from tentativa_atividade t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  // A prova online (avaliacao-e-correcao, 1.0): as quatro tabelas do aluno entram pelo `aluno_id`, e só o dele. O autor (quem concedeu) e a `chave` do cliente não entram:
  // o autor vive na auditoria da escola (critério 2), e o professor que concedeu não traz o adicional no arquivo dele, porque a ligação é o aluno.
  saida_da_aba: {
    descricao: 'Quantas vezes você saiu da aba durante cada prova',
    colunas: ['ano_letivo_id', 'atividade_aplicada_id'],
    derivadas: ['id', 'saidas'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular', chave: 'a chave do cliente, só para a mesma saída não contar duas vezes: nunca entra, e a saída não tem horário (D70)' },
    // A linha não tem `id` (nem horário): o arquivo leva a contagem por prova, e o `id` é o da tentativa, a que as chaves pertencem.
    consultas: ({ escolaId, titularId }) => [
      sql`select t.id, t.ano_letivo_id, t.atividade_aplicada_id, count(*)::int as saidas
          from tentativa_atividade t
          join saida_da_aba s on s.escola_id = t.escola_id and s.ano_letivo_id = t.ano_letivo_id and s.atividade_aplicada_id = t.atividade_aplicada_id and s.aluno_id = t.aluno_id
          where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}
          group by t.id, t.ano_letivo_id, t.atividade_aplicada_id`,
    ],
  },
  tempo_adicional: {
    descricao: 'O tempo adicional que o professor deu a você em cada prova',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'percentual', 'concedido_em'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular', concedido_por: OUTRA_PESSOA },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'percentual', 'concedido_em')} from tempo_adicional t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  extensao_de_tempo: {
    descricao: 'Os minutos a mais que o professor deu a você durante uma prova',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'minutos', 'concedida_em'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular (a extensão da turma, sem aluno, não é dado dele)', concedida_por: OUTRA_PESSOA, chave: 'a chave do cliente, para o clique duplo não valer duas vezes: nunca entra' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'minutos', 'concedida_em')} from extensao_de_tempo t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  convocado_da_segunda_chamada: {
    descricao: 'As provas de segunda chamada para as quais você foi convocado',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id')} from convocado_da_segunda_chamada t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  // A folha da prova no papel (prova-no-papel, 1.0): a versão sorteada e as datas, pelo `aluno_id`. O `codigo` do QR não entra (identificador técnico, como uma chave: quem o tem lê a folha), e nenhuma versão da prova (`versao_da_prova`) é do aluno.
  folha_resposta: {
    descricao: 'As folhas de resposta das provas no papel que foram impressas para você',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'versao', 'criada_em', 'substituida_em'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular', codigo: 'o código do QR da folha: identificador técnico, que dá a leitura da folha a quem o tem; nunca entra' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'versao', 'criada_em', 'substituida_em')} from folha_resposta t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  // A contestação de questão (correcao-e-atencao, 1.0; PRD, seção 8; D85): **nas duas versões**, por exceção declarada (o titular sem conta ativa só recebe o arquivo pela versão da coordenação, e o direito de acesso, LGPD art. 18, pede o
  // arquivo completo; a mesma razão do tempo adicional). Leva a questão, a alternativa que o aluno marcou, o estado, as datas e a **justificativa**, que é texto do professor ao aluno sobre a questão. Fica de fora quem decidiu (o id de outra pessoa) e a
  // ligação com a correção do gabarito, que é ato de professor. Fora do arquivo, a coordenação não vê contestação.
  contestacao_de_questao: {
    descricao: 'As suas contestações de questão e o que o professor respondeu',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em', 'justificativa'],
    fora: {
      escola_id: ESCOPO,
      aluno_id: 'o próprio titular',
      decidida_por: OUTRA_PESSOA,
      gabarito_corrigido_id: 'ligação interna com a correção do gabarito, que é ato do professor: a correção não entra no arquivo do aluno',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'criada_em', 'estado', 'decidida_em', 'justificativa')} from contestacao_de_questao t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  // O gabarito que o professor corrigiu depois da aprovação (correcao-e-atencao, 1.0): ato dele, só no arquivo de quem corrigiu. A linha leva o artefato, a questão, as duas alternativas e a data: nenhum dado de aluno. A lista permitida não
  // tem `corrigido_por` (o próprio titular, e é por ele que a linha entra).
  gabarito_corrigido: {
    descricao: 'Os gabaritos que você corrigiu depois de a correção ser aprovada',
    colunas: ['id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'anterior', 'corrigido_em'],
    fora: { escola_id: ESCOPO, corrigido_por: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'artefato_id', 'questao', 'alternativa', 'anterior', 'corrigido_em')} from gabarito_corrigido t where t.escola_id = ${escolaId} and t.corrigido_por = ${titularId}`,
    ],
  },
  // `origem` (como a resposta entrou: lida, conferida ou lançada à mão) e `anulada` vão **nas duas versões**; `registrada_por`, o professor que a registrou, é o id de outra pessoa e não entra (D85). `alternativa` nula é a questão em branco.
  resposta_atividade: {
    descricao: 'As suas respostas nas atividades',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'sequencia', 'respondida_em', 'origem', 'anulada'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular', registrada_por: OUTRA_PESSOA },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'questao', 'alternativa', 'sequencia', 'respondida_em', 'origem', 'anulada')} from resposta_atividade t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  // O texto que o aluno escreveu (discursiva-e-redacao, 1.0): é dele, e vai nas duas versões.
  resposta_discursiva: {
    descricao: 'Os textos que você escreveu nas questões discursivas e na redação',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'numero', 'texto', 'sequencia', 'respondida_em'],
    fora: { escola_id: ESCOPO, aluno_id: 'o próprio titular' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'atividade_aplicada_id', 'numero', 'texto', 'sequencia', 'respondida_em')} from resposta_discursiva t where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
    ],
  },
  correcao_discursiva: {
    descricao: 'As correções do professor em discursivas e redação: as das suas respostas, ou o registro das que você fez',
    colunas: ['id', 'ano_letivo_id', 'atividade_aplicada_id', 'numero', 'versao', 'niveis', 'devolutiva', 'cega', 'corrigida_em', 'aprovada_em'],
    derivadas: ['situacao'],
    fora: {
      escola_id: ESCOPO,
      aluno_id: 'o próprio titular',
      corrigida_por: OUTRA_PESSOA,
      validacao_id: 'registro interno da validação do professor sobre o lote',
    },
    consultas: ({ escolaId, titularId }) => [
      // O aluno: toda versão aprovada, a substituída também, nas duas versões do arquivo, sem quem corrigiu (D85). A devolutiva é texto do professor ao aluno, exceção declarada como a `justificativa` da contestação. A
      // pendente sai só como "em validação pelo professor": o nível e a devolutiva nem chegam ao `select` (regra 70, item 3). Cada estado é nomeado, sem `else`.
      sql`select t.id, t.ano_letivo_id, t.atividade_aplicada_id, t.numero, t.versao,
            case when t.aprovada_em is not null then 'aprovada_pelo_professor' when t.aprovada_em is null then 'em_validacao_pelo_professor' end as situacao,
            case when t.aprovada_em is not null then t.niveis end as niveis,
            case when t.aprovada_em is not null then t.devolutiva end as devolutiva,
            case when t.aprovada_em is not null then t.cega end as cega,
            case when t.aprovada_em is not null then t.corrigida_em end as corrigida_em,
            t.aprovada_em
          from correcao_discursiva t
          where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
      // Quem corrigiu (o professor): só o ato, em qual atividade e quando, sem o aluno, o nível e a devolutiva (D85).
      sql`select t.id, t.atividade_aplicada_id, t.corrigida_em from correcao_discursiva t where t.escola_id = ${escolaId} and t.corrigida_por = ${titularId}`,
    ],
  },
  correcao: {
    descricao: 'A correção e o diagnóstico das suas atividades, depois de aprovados pelo professor',
    colunas: ['id', 'ano_letivo_id', 'entrega_id', 'atividade_aplicada_id', 'acertos', 'total', 'em_branco', 'por_habilidade', 'destaques', 'corrigida_em'],
    derivadas: ['situacao'],
    fora: {
      escola_id: ESCOPO,
      aluno_id: 'o próprio titular',
      destaque_aberto_em: 'registro interno da validação do professor sobre o lote',
      destaque_aberto_por: OUTRA_PESSOA,
    },
    consultas: ({ escolaId, titularId }) => [
      // O aluno: o resultado só com o lote aprovado, ou o que foi aprovado e depois substituído por nova correção (o aluno o leu: sai "substituída por nova correção", com os números). Lote pendente ou rejeitado sai só
      // como o estado dele (regra 70, item 3): os números e o diagnóstico nem chegam ao `select`, para não haver caminho que os devolva. Cada estado é nomeado, sem `else`: o estado que o `select` não conhece sai sem
      // `situacao` e sem número, e não como "em validação".
      sql`select t.id, t.ano_letivo_id, t.entrega_id, t.atividade_aplicada_id,
            case e.estado when 'aprovada' then 'aprovada_pelo_professor' when 'substituida' then 'substituida_por_nova_correcao' when 'rejeitada' then 'rejeitada_pelo_professor' when 'pendente' then 'em_validacao_pelo_professor' end as situacao,
            case when e.estado in ('aprovada', 'substituida') then t.acertos end as acertos,
            case when e.estado in ('aprovada', 'substituida') then t.total end as total,
            case when e.estado in ('aprovada', 'substituida') then t.em_branco end as em_branco,
            case when e.estado in ('aprovada', 'substituida') then t.por_habilidade end as por_habilidade,
            case when e.estado in ('aprovada', 'substituida') then t.destaques end as destaques,
            case when e.estado in ('aprovada', 'substituida') then t.corrigida_em end as corrigida_em
          from correcao t join entrega e on e.escola_id = t.escola_id and e.id = t.entrega_id
          where t.escola_id = ${escolaId} and t.aluno_id = ${titularId}`,
      // Quem abriu o destaque (o professor): só o ato, sobre qual lote e quando (critério 2).
      sql`select t.id, t.entrega_id from correcao t where t.escola_id = ${escolaId} and t.destaque_aberto_por = ${titularId}`,
    ],
  },
  artefato: {
    descricao: 'Os materiais que você gerou com a IA: título, tipo e datas (nunca o conteúdo)',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'disciplina_id', 'tipo', 'titulo', 'origem_id', 'execucao_id', 'criado_em', 'atualizado_em'],
    fora: {
      escola_id: ESCOPO,
      criado_por: 'o próprio titular',
      chave_envio: SEGREDO,
      conteudo: 'o conteúdo do artefato aplicado tem gabarito, e o aluno nunca o lê (Tech Spec do F3, seção 3)',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'disciplina_id', 'tipo', 'titulo', 'origem_id', 'execucao_id', 'criado_em', 'atualizado_em')} from artefato t where t.escola_id = ${escolaId} and t.criado_por = ${titularId}`,
    ],
  },
  entrega: {
    descricao: 'As entregas da IA que você aprovou ou rejeitou',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'funcao', 'tipo', 'artefato_id', 'atividade_aplicada_id', 'execucao_id', 'estado', 'decidida_em', 'justificativa', 'criada_em'],
    fora: {
      escola_id: ESCOPO,
      decidida_por: 'o próprio titular',
      gabarito: 'o gabarito do lote (as respostas certas da prova, sem dado de pessoa): é do material, não do ato do professor',
      substitui_id: 'ligação interna com o lote que este substituiu: o arquivo mostra a entrega, não a cadeia de correções',
    },
    consultas: ({ escolaId, titularId, versao }) => [
      // A `justificativa` é texto do professor: só na versão completa (critério 5).
      sql`select ${selectColumns(...porVersao(versao, ['id', 'ano_letivo_id', 'turma_id', 'funcao', 'tipo', 'artefato_id', 'atividade_aplicada_id', 'execucao_id', 'estado', 'decidida_em', 'criada_em'], ['justificativa']))} from entrega t
          where t.escola_id = ${escolaId} and t.decidida_por = ${titularId}`,
    ],
  },
  atividade_aplicada: {
    descricao: 'As atividades que você aplicou à turma',
    colunas: ['id', 'ano_letivo_id', 'turma_id', 'artefato_id', 'avaliativa', 'estado', 'aplicada_em', 'encerrada_em', 'abre_em', 'fecha_em', 'duracao_min', 'embaralhar_questoes', 'embaralhar_alternativas', 'segunda_chamada_de', 'modo', 'versoes', 'mostrar_rubrica', 'correcao_cega'],
    fora: { escola_id: ESCOPO, aplicada_por: 'o próprio titular', semente_da_cega: 'a semente que ordena a correção cega: nunca sai da API' },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'turma_id', 'artefato_id', 'avaliativa', 'estado', 'aplicada_em', 'encerrada_em', 'abre_em', 'fecha_em', 'duracao_min', 'embaralhar_questoes', 'embaralhar_alternativas', 'segunda_chamada_de', 'modo', 'versoes', 'mostrar_rubrica', 'correcao_cega')} from atividade_aplicada t where t.escola_id = ${escolaId} and t.aplicada_por = ${titularId}`,
    ],
  },
  validacao_do_lote: {
    descricao: 'O registro de que você validou a correção de um lote',
    colunas: ['id', 'ano_letivo_id', 'entrega_id', 'atividade_aplicada_id', 'confirmada_em'],
    fora: {
      escola_id: ESCOPO,
      confirmada_por: 'o próprio titular',
      apresentado: 'o resumo do lote e dos destaques, com o id e o motivo de outros alunos (critério 2)',
      aberto: 'quais destaques foram abertos, com o id de outros alunos (critério 2)',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'ano_letivo_id', 'entrega_id', 'atividade_aplicada_id', 'confirmada_em')} from validacao_do_lote t where t.escola_id = ${escolaId} and t.confirmada_por = ${titularId}`,
    ],
  },
  material: {
    descricao: 'Os materiais da escola que você enviou ou excluiu',
    colunas: ['id', 'disciplina_id', 'titulo', 'edicao', 'titularidade', 'licenca', 'declaracao', 'tamanho_bytes', 'paginas', 'estado', 'enviado_em', 'excluido_em'],
    fora: {
      escola_id: ESCOPO,
      licenciante: 'o nome do dono do direito, que é de terceiro',
      licenca_id: 'ligação interna com a licença registrada; a licença que o titular registrou vem em `licenca_de_material`',
      substitui_id: 'ligação interna com o material que a edição substitui',
      substituido_por: 'ligação interna com a edição que substituiu o material',
      sha256: 'identificador técnico do arquivo',
      falha: 'código técnico da extração',
      processado_em: 'instante técnico em que a extração terminou',
      objeto_apagado_em: 'instante técnico em que o arquivo temporário saiu do storage',
      enviado_por: 'o próprio titular',
      excluido_por: 'o próprio titular',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'disciplina_id', 'titulo', 'edicao', 'titularidade', 'licenca', 'declaracao', 'tamanho_bytes', 'paginas', 'estado', 'enviado_em', 'excluido_em')} from material t
          where t.escola_id = ${escolaId} and (t.enviado_por = ${titularId} or t.excluido_por = ${titularId})`,
    ],
  },
  licenca_de_material: {
    descricao: 'As licenças de material que você registrou',
    colunas: ['id', 'cobertura', 'vigente_desde', 'vigente_ate', 'registrada_em', 'alterada_em'],
    fora: {
      escola_id: ESCOPO,
      licenciante: 'o nome do dono do direito, que é de terceiro e pode ser uma pessoa',
      referencia: 'a referência do documento da licença, que é do contrato com o terceiro',
      registrada_por: 'o próprio titular',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'cobertura', 'vigente_desde', 'vigente_ate', 'registrada_em', 'alterada_em')} from licenca_de_material t
          where t.escola_id = ${escolaId} and t.registrada_por = ${titularId}`,
    ],
  },
  secao_do_material: {
    descricao: 'Os capítulos de material cujas habilidades da BNCC você corrigiu',
    colunas: ['id', 'material_id', 'ordem', 'pagina_inicial', 'pagina_final', 'corrigida_em'],
    fora: {
      escola_id: ESCOPO,
      capitulo_id: 'ligação interna com o capítulo lido do PDF',
      execucao_id: 'ligação interna com a execução da IA que classificou a seção',
      falhas_seguidas: 'contagem técnica das noites em que a classificação falhou',
      classificada_em: 'instante técnico em que a IA classificou a seção',
      corrigida_por: 'o próprio titular',
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'material_id', 'ordem', 'pagina_inicial', 'pagina_final', 'corrigida_em')} from secao_do_material t
          where t.escola_id = ${escolaId} and t.corrigida_por = ${titularId}`,
    ],
  },
  suspensao_de_funcao: {
    descricao: 'As suspensões de função da IA que você registrou ou retomou',
    colunas: ['id', 'funcao', 'motivo', 'suspensa_em', 'retomada_em'],
    fora: { escola_id: ESCOPO, suspensa_por: 'o próprio titular', retomada_por: 'o próprio titular ou ' + OUTRA_PESSOA },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'funcao', 'motivo', 'suspensa_em', 'retomada_em')} from suspensao_de_funcao t
          where t.escola_id = ${escolaId} and (t.suspensa_por = ${titularId} or t.retomada_por = ${titularId})`,
    ],
  },
  auditoria: {
    descricao: 'O registro do que você fez no sistema',
    colunas: ['id', 'acao', 'entidade', 'entidade_id', 'finalidade', 'em'],
    fora: {
      escola_id: ESCOPO,
      autor_usuario_id: 'o próprio titular',
      autor_operador: 'só existe em ato da nossa equipe',
      requisicao_id: 'identificador técnico da requisição',
      antes: 'pode levar o id e o motivo de outra pessoa (o aluno de um destaque, o usuário de um convite)',
      depois: 'pode levar o id e o motivo de outra pessoa (o aluno de um destaque, o usuário de um convite); na leitura por alvo só o `papel` da `senha_provisoria.gerada` sai dele, como `papel` (D85)',
    },
    derivadas: ['papel'],
    consultas: ({ escolaId, titularId }) => [
      // Só o ato: a ação, a entidade, a finalidade e o instante (critério 2). `senha_provisoria.gerada`, `.alvo_lido` e as duas `prova_papel.*` (`leitura_substituida` e `respostas_desfeitas`, 5.0) ficam de fora: quem as assina é o professor ou a coordenação, e o `entidade_id` delas é o do aluno (outra
      // pessoa; a segunda é leitura, não ato sobre o titular, e não está na lista por alvo). Só a `.gerada` e as duas da prova no papel chegam ao aluno, sem o autor, pela leitura por alvo abaixo (D85, tarefa 11.0); a `.alvo_lido` não chega ao arquivo de ninguém, nem ao de quem a fez: fica só na auditoria da escola. A `senha_provisoria.usada` o aluno assina e é o alvo: as duas leituras a trazem, e
      // a segunda (a por alvo, com o `papel`) vence na junção por `id`, então ela sai uma vez.
      sql`select ${selectColumns('id', 'acao', 'entidade', 'entidade_id', 'finalidade', 'em')} from auditoria t
          where t.escola_id = ${escolaId} and t.autor_usuario_id = ${titularId} and t.acao not in ('senha_provisoria.gerada', 'senha_provisoria.alvo_lido', ${AS_DA_PROVA_NO_PAPEL})`,
      // Por alvo (D85): o ato de **outra pessoa** sobre o titular, numa lista fechada de nove ações (o índice parcial `auditoria_por_alvo_idx` tem a mesma lista). Sai a ação, a
      // entidade, a finalidade, a data e o **papel** de quem fez, nunca o id nem o nome dele (`autor_usuario_id`, `autor_operador`), nem o `antes` e o `depois`. O papel é fixo nas
      // ações da coordenação (a planilha de alunos e o `usuario.email_corrigido`, que caem no `else`) e nas duas da prova no papel, que são do professor; vem do `depois` na `.gerada` e é o próprio aluno na `.usada`. Leitura auditada (quem abriu o dado dele) não está
      // na lista. Escopo: a escola e o `entidade_id` do titular; a linha de outra escola com o mesmo `entidade_id` não casa.
      sql`select ${selectColumns('id', 'acao', 'entidade', 'entidade_id', 'finalidade', 'em')},
            case
              when t.acao = 'senha_provisoria.gerada' then case t.depois->>'papel' ${PAPEL_DA_GERACAO} end
              when t.acao = 'senha_provisoria.usada' then 'aluno'
              ${PAPEL_DA_PROVA_NO_PAPEL}
              else 'coordenação'
            end as papel
          from auditoria t
          where t.escola_id = ${escolaId} and t.entidade_id = ${titularId}
            and t.acao in (${AS_DO_USUARIO})`,
      // As duas ações da lista de nomes têm por `entidade_id` a linha da lista, e não o aluno: a linha só é dele depois de aprovada (`lista_nome.usuario_id`, que a decisão grava).
      // Nome ainda livre ou reivindicado não tem titular, e o ato sobre ele não chega a arquivo nenhum.
      // O `l.escola_id` da subconsulta não muda resultado, e quem o garante é o banco: a FK composta `lista_nome_usuario_da_escola_fk` `(escola_id, usuario_id)` amarra o `usuario_id` à escola da
      // linha, e o `titularId` é de um usuário só. Se essa FK deixar de ser composta, o filtro passa a valer e ganha o seu bloco de mutação. O escopo da leitura é o `t.escola_id` de fora.
      sql`select ${selectColumns('id', 'acao', 'entidade', 'entidade_id', 'finalidade', 'em')}, 'coordenação' as papel from auditoria t
          where t.escola_id = ${escolaId} and t.acao in (${AS_DA_LISTA})
            and t.entidade_id in (select l.id from lista_nome l where l.escola_id = ${escolaId} and l.usuario_id = ${titularId})`,
    ],
  },
  pedido_titular: {
    descricao: 'Os pedidos que a escola registrou sobre os seus dados',
    colunas: ['id', 'papel_titular', 'tipo', 'solicitante', 'chegou_em', 'estado', 'eliminar_em', 'compartilhamento', 'nome_trocado', 'homonimo', 'registrado_em', 'concluido_em', 'cancelado_em'],
    fora: {
      escola_id: ESCOPO,
      titular_id: 'o próprio titular',
      eliminacao_enfileirada_em: 'marca técnica da fila de eliminação',
      registrado_por: OUTRA_PESSOA,
      concluido_por: OUTRA_PESSOA,
      cancelado_por: OUTRA_PESSOA,
      chave_envio: SEGREDO,
    },
    consultas: ({ escolaId, titularId }) => [
      sql`select ${selectColumns('id', 'papel_titular', 'tipo', 'solicitante', 'chegou_em', 'estado', 'eliminar_em', 'compartilhamento', 'nome_trocado', 'homonimo', 'registrado_em', 'concluido_em', 'cancelado_em')} from pedido_titular t
          where t.escola_id = ${escolaId} and t.titular_id = ${titularId}`,
    ],
  },
}

/** Uma tabela do arquivo, como o JSON a leva. */
export type TableRows = Array<Record<string, unknown>>

/**
 * Por onde o dado do titular passou. `empresas` é a foto que o pedido guardou e que a coordenação vê (para o professor, só
 * por período: D64). `usoReal` são as datas reais de uso da IA por empresa, e **só a versão completa do professor as leva**:
 * é o dado que a coordenação nunca vê, e que ele, baixando o próprio arquivo, pode ver (D64; Tech Spec do F3, seção 5).
 */
export interface CompartilhamentoDoArquivo {
  readonly empresas: unknown
  readonly usoReal?: ReadonlyArray<{ readonly provedor: string | null; readonly primeiroEm: string; readonly ultimoEm: string }>
}

export interface DocumentoDoTitular {
  /** A versão que este documento é: `completa` ou `coordenacao`. */
  readonly versao: VersaoDoArquivo
  readonly geradoEm: string
  readonly titular: { readonly id: string; readonly papel: PapelDoTitular }
  /** O que o arquivo leva, em linguagem comum: uma linha por tabela que tem registro, com a quantidade. */
  readonly resumo: ReadonlyArray<{ readonly conteudo: string; readonly registros: number }>
  readonly compartilhamento: CompartilhamentoDoArquivo
  readonly tabelas: Readonly<Record<string, TableRows>>
}

/** O que o `montar` precisa além do titular: a versão, a foto do compartilhamento do pedido e o relógio. */
export interface PedidoDeLeitura {
  readonly titularId: string
  readonly papel: PapelDoTitular
  readonly versao: VersaoDoArquivo
  readonly compartilhamento: unknown
  readonly geradoEm: Date
}

/**
 * Monta o documento do titular na escola do contexto (F3, 13.0). **A escola nunca é argumento**: vem do contexto (regra 10,
 * item 3), e cada consulta a leva na cláusula. O resultado de cada consulta sai como `jsonb` do próprio banco, então datas,
 * `inet` e `bigint` chegam como texto e número, e o que o arquivo guarda é o que o Postgres escreveu.
 */
export class LeituraDoTitular {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  async build(pedido: PedidoDeLeitura): Promise<DocumentoDoTitular> {
    const alvo: AlvoDaLeitura = { escolaId: requireEscolaId(), titularId: pedido.titularId, versao: pedido.versao }
    const tabelas: Record<string, TableRows> = {}
    const resumo: Array<{ conteudo: string; registros: number }> = []
    for (const [nome, leitura] of Object.entries(LEITURAS_DO_ARQUIVO)) {
      if (leitura.naVersao !== undefined && !leitura.naVersao(pedido.versao)) continue
      const porId = new Map<string, Record<string, unknown>>()
      for (const consulta of leitura.consultas(alvo)) {
        const { rows } = await this.banco.execute<{ linha: Record<string, unknown> }>(sql`select to_jsonb(x) as linha from (${consulta}) x order by x.id`)
        // A mesma linha por duas ligações (o consumo do Tutor casa pelo aluno e pela execução) entra uma vez, pelo `id`.
        for (const { linha } of rows) porId.set(String(linha['id']), semNulosDaCorrecao(nome, linha))
      }
      const linhas = [...porId.values()]
      if (linhas.length === 0) continue
      tabelas[nome] = linhas
      resumo.push({ conteudo: leitura.descricao, registros: linhas.length })
    }
    // As datas reais de uso só no arquivo completo do professor, que ele mesmo baixa (D64).
    const usoReal = pedido.versao === 'completa' && pedido.papel === 'professor' ? await new CompartilhamentoRepository(this.banco).usoRealDoProfessor(pedido.titularId) : undefined
    return {
      versao: pedido.versao,
      geradoEm: pedido.geradoEm.toISOString(),
      titular: { id: pedido.titularId, papel: pedido.papel },
      resumo,
      compartilhamento: {
        empresas: pedido.compartilhamento,
        ...(usoReal === undefined ? {} : { usoReal: usoReal.map(({ provedor, primeiro, ultimo }) => ({ provedor, primeiroEm: primeiro.toISOString(), ultimoEm: ultimo.toISOString() })) }),
      },
      tabelas,
    }
  }
}

/**
 * A correção que o professor não aprovou sai só com o estado dela: na do lote (a que ele aprovou e depois substituiu leva os números), saem os números e o diagnóstico; na da discursiva pendente, o nível, a devolutiva e as marcas
 * dela. As colunas saem do JSON, e não como `null`, para o arquivo não dizer nem "tem diagnóstico, escondido".
 */
function semNulosDaCorrecao(tabela: string, linha: Record<string, unknown>): Record<string, unknown> {
  // Só a linha do aluno (a que tem `situacao`) passa por aqui: a de quem abriu o destaque ou corrigiu a discursiva é só o ato.
  if (!('situacao' in linha)) return linha
  if (tabela === 'correcao' && linha['situacao'] !== 'aprovada_pelo_professor' && linha['situacao'] !== 'substituida_por_nova_correcao') {
    const { acertos: _a, total: _t, em_branco: _e, por_habilidade: _p, destaques: _d, corrigida_em: _c, ...resto } = linha
    return resto
  }
  if (tabela === 'correcao_discursiva' && linha['situacao'] !== 'aprovada_pelo_professor') {
    const { niveis: _n, devolutiva: _d, cega: _g, corrigida_em: _c, aprovada_em: _a, ...resto } = linha
    return resto
  }
  return linha
}
