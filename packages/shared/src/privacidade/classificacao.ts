import type { CategoriaDeRetencao, ChaveDePrazoFixo } from './retencao.js'

/**
 * Toda tabela das migrations, com o que a faz sair e se ela entra no arquivo do titular (F3, RF1 e RF11; Tech Spec do
 * F3, seção 3, "Classificação de toda tabela"). O teste de arquitetura (`apps/api/test/architecture.test.ts`) confere esta
 * lista contra as migrations, nos dois sentidos: tabela criada sem classificação, ou classificação de tabela que não
 * existe, deixa o teste vermelho. Cada tarefa que cria tabela a classifica aqui na mesma tarefa: as do pedido do
 * titular entram com a migration dela (tarefa 11.0); as do incidente entraram na 9.0 e as do suboperador, na 8.0; a do expurgo entrou na 3.0.
 *
 * As sentinelas do arquivo e da troca de nome (tarefas 13.0 e 15.0) saem desta lista, então uma tabela nova entra nelas
 * sozinha.
 */

/** Como a tabela sai, quando sai. */
export type ClasseDaTabela =
  /** O expurgo da categoria apaga ou anonimiza a linha no prazo da escola (`retencao_escola`). */
  | { readonly classe: 'categoria'; readonly categorias: readonly CategoriaDeRetencao[] }
  /** Um prazo que não se ajusta, aplicado por quem `aplicadoPor` diz. */
  | { readonly classe: 'prazo_fixo'; readonly prazo: ChaveDePrazoFixo; readonly aplicadoPor: string }
  /** A tabela não guarda pessoa: fica enquanto a escola existe. */
  | { readonly classe: 'sem_pessoa' }

/**
 * Se a tabela entra no arquivo do titular, e por quais colunas dela a linha se liga a ele (o id do usuário, da conta ou
 * da linha que aponta para ele). As colunas de `COLUNAS_FORA_DO_ARQUIVO` nunca entram, mesmo de tabela que entra.
 */
export type ArquivoDaTabela = { readonly entra: false } | { readonly entra: true; readonly ligacao: readonly string[] }

export type ClassificacaoDaTabela = ClasseDaTabela & { readonly arquivo: ArquivoDaTabela }

const FORA: ArquivoDaTabela = { entra: false }
const SEM_PESSOA: ClassificacaoDaTabela = { classe: 'sem_pessoa', arquivo: FORA }
const EXPURGO_DE_ACESSO = 'sistema.expurgar-acesso'
const FIM_DE_CONTRATO = 'fim de contrato (F12)'

function categoria(categorias: readonly CategoriaDeRetencao[], ...ligacao: string[]): ClassificacaoDaTabela {
  return { classe: 'categoria', categorias, arquivo: { entra: true, ligacao } }
}

function fixo(prazo: ChaveDePrazoFixo, aplicadoPor: string, ...ligacao: string[]): ClassificacaoDaTabela {
  return { classe: 'prazo_fixo', prazo, aplicadoPor, arquivo: ligacao.length === 0 ? FORA : { entra: true, ligacao } }
}

export const CLASSIFICACAO_DAS_TABELAS: Readonly<Record<string, ClassificacaoDaTabela>> = {
  // Com categoria: o expurgo noturno da escola (tarefas 3.0 a 5.0).
  mensagem_tutor: categoria(['conversa_tutor'], 'aluno_id'),
  sinal_tutor: categoria(['sinal_tutor'], 'aluno_id'),
  mensagem_agente: categoria(['conversa_professor'], 'thread_id'),
  // A conversa (várias por pessoa a partir da F7), com o título, a data da última mensagem e a exclusão: a thread vazia sai junto com a última mensagem dela.
  thread_agente: categoria(['conversa_professor'], 'usuario_id'),
  execucao_agente: categoria(['execucao_agente'], 'solicitada_por'),
  // A entrada e a saída saem pelo texto do modelo; o aluno, pelo consumo por aluno. A linha, com os números, fica.
  consumo_ia: categoria(['texto_do_modelo', 'consumo_por_aluno'], 'aluno_id', 'execucao_id'),
  tentativa_atividade: categoria(['trabalho_do_aluno'], 'aluno_id'),
  // Saem em cascata com a tentativa.
  resposta_atividade: categoria(['trabalho_do_aluno'], 'aluno_id'),
  correcao: categoria(['trabalho_do_aluno'], 'aluno_id', 'destaque_aberto_por'),
  // A prova online (avaliacao-e-correcao, 1.0): saem com o ano encerrado além do prazo, e com o aluno eliminado (`on delete cascade`). A `saida_da_aba` leva a tentativa
  // pela FK, e entra pelo `aluno_id`. O arquivo do titular traz o aluno, sem o autor (`concedido_por`, `concedida_por`) e sem a `chave` (D85). A extensão da turma (sem aluno) sai com a aplicação.
  saida_da_aba: categoria(['trabalho_do_aluno'], 'aluno_id'),
  tempo_adicional: categoria(['trabalho_do_aluno'], 'aluno_id'),
  extensao_de_tempo: categoria(['trabalho_do_aluno'], 'aluno_id'),
  convocado_da_segunda_chamada: categoria(['trabalho_do_aluno'], 'aluno_id'),
  // A prova no papel (prova-no-papel, 1.0): a folha do aluno sai com o ano encerrado além do prazo e com o aluno eliminado (`on delete cascade`), como a tentativa, e entra no arquivo pelo `aluno_id`, sem o `codigo` do QR (identificador técnico,
  // D85) e com a versão e as datas. A versão da prova (`versao_da_prova`) é só a ordem das questões e das alternativas do caderno: não tem pessoa, e fica enquanto a aplicação existir.
  folha_resposta: categoria(['trabalho_do_aluno'], 'aluno_id'),
  versao_da_prova: SEM_PESSOA,
  // A contestação de questão (correcao-e-atencao, 1.0): trabalho do aluno, que sai com a tentativa (`on delete cascade`: o expurgo do ano encerrado e a eliminação do aluno) e entra no arquivo do titular pelo `aluno_id`, nas duas versões e sem
  // quem decidiu (`decidida_por`, D85) nem a ligação com a correção do gabarito. A justificativa é texto do professor sobre a questão, e vai ao aluno que a recebeu.
  contestacao_de_questao: categoria(['trabalho_do_aluno'], 'aluno_id'),
  // A discursiva e a redação (discursiva-e-redacao, 1.0): o texto do aluno e o juízo do professor sobre ele são trabalho do aluno, e saem com a tentativa (`on delete cascade`). A correção entra no arquivo do titular pelo `aluno_id` e, no
  // de quem corrigiu, pelo `corrigida_por`, só com o ato (D85).
  resposta_discursiva: categoria(['trabalho_do_aluno'], 'aluno_id'),
  correcao_discursiva: categoria(['trabalho_do_aluno'], 'aluno_id', 'corrigida_por'),
  // Fato global do nosso sistema, sem escola e sem pessoa: a queda da API e o pulso que a mede. A indisponibilidade sai aos 13 meses (2.0).
  pulso_da_api: SEM_PESSOA,
  indisponibilidade: SEM_PESSOA,
  reivindicacao: categoria(['reivindicacao_decidida'], 'lista_nome_id', 'decidida_por'),
  artefato: categoria(['autoria_de_artefato'], 'criado_por'),
  material: categoria(['material_excluido'], 'enviado_por', 'excluido_por'),
  // A licença do material de terceiro (ingestao-do-material, 5.0): sai no expurgo de `material_excluido`, contada de `vigente_ate` e só depois do último material que a cite; a sem fim fica até a coordenação a encerrar.
  // Entra no arquivo de quem a registrou (`registrada_por`); o `licenciante` e a `referencia` ficam fora (nome de terceiro e número do documento).
  licenca_de_material: categoria(['material_excluido'], 'registrada_por'),
  // A seção do material (classificacao-bncc, 2.0): sai em cascata com o material expurgado. Entra no arquivo de quem a corrigiu (`corrigida_por`, a coordenação), com a marca da correção e a faixa de páginas; o `corrigida_por`
  // fica fora, e a eliminação da pessoa o anula sem desfazer a correção (`corrigida_em` fica). A execução e as falhas seguidas são técnicas.
  secao_do_material: categoria(['material_excluido'], 'corrigida_por'),
  vinculo: categoria(['vinculo_encerrado'], 'usuario_id'),
  usuario: categoria(['pessoa_desativada'], 'id'),
  // A aula da grade (F2, 2.0) é do professor pelo vínculo e sai com ele, em cascata: o vínculo encerrado vai pelo prazo de
  // `vinculo_encerrado`, e a eliminação do professor apaga o vínculo. Ela não tem coluna de pessoa, e liga ao titular pelo `vinculo_id`: a
  // 11.0, que a grava, a põe no arquivo do professor (dia, horário e sala; regra 20, item 19), pela leitura das aulas dos vínculos dele.
  alocacao: { classe: 'categoria', categorias: ['vinculo_encerrado'], arquivo: { entra: true, ligacao: ['vinculo_id'] } },

  // Prazo fixo, com quem aplica.
  registro_acesso: fixo('registro_acesso', EXPURGO_DE_ACESSO, 'usuario_id'),
  sessao: fixo('sessao', EXPURGO_DE_ACESSO, 'usuario_id'),
  convite: fixo('convite_e_acesso_da_turma', EXPURGO_DE_ACESSO),
  acesso_turma: fixo('convite_e_acesso_da_turma', EXPURGO_DE_ACESSO),
  conta: fixo('credencial', 'limpeza da conta (F1)', 'id'),
  codigo_recuperacao: fixo('credencial', 'limpeza da conta (F1)'),
  // O link da conta (acesso-e-convites, 5.0): hash do token, finalidade, validade e uso, mais o token e o endereço cifrados enquanto o envio
  // espera. Prazo fixo: 30 dias depois do uso ou do vencimento pelo `sistema.expurgar-acesso`, e com a conta (`on delete cascade`). É
  // credencial da conta global e não tem coluna de pessoa: sai do arquivo do titular, como o código de recuperação.
  link_da_conta: fixo('credencial', EXPURGO_DE_ACESSO),
  credencial_matricula: fixo('credencial', 'desativação e eliminação', 'usuario_id'),
  conta_externa: fixo('credencial', 'desativação e eliminação', 'usuario_id'),
  lista_nome: fixo('lista_de_nomes', 'virada do ano (A1) e eliminação', 'usuario_id'),
  // O registro da aula (F2b, 1.0): o texto do professor sobre o que vai dar ou deu, preso ao vínculo dele. Sai na virada do ano, na
  // transação do encerramento (`VinculoRepository.virarAno`), e antes dela em cascata com o vínculo. Entra no arquivo do titular só
  // na versão `completa` (`naVersao`, critério 5), pelo `vinculo_id`; nunca vira categoria nem contagem da prévia (D64), e fica fora da
  // troca de nome (o nome de aluno eliminado não passa da virada). O texto pode trazer nome de aluno.
  aula: fixo('registro_da_aula', 'virada do ano (F2b)', 'vinculo_id'),
  // A planilha gravada (F2, 2.0): o texto em trânsito (`linhas` e `marcas`, com nome e matrícula) é apagado em toda troca de estado e,
  // na pior hipótese, some em ~25 h; a linha que fica (tipo, estado, contagens, código do erro, sem pessoa) sai em 90 dias pelo
  // `sistema.expurgar-acesso` (5.0). O autor é da coordenação, que não é titular de pedido: a tabela fica fora do arquivo.
  importacao_planilha: fixo('planilha_importada', EXPURGO_DE_ACESSO),
  operador: fixo('equipe_turmma', 'desativação do operador (A0)'),
  convite_operador: fixo('equipe_turmma', EXPURGO_DE_ACESSO),
  sessao_operador: fixo('equipe_turmma', EXPURGO_DE_ACESSO),
  acesso_operacao: fixo('equipe_turmma', EXPURGO_DE_ACESSO),
  codigo_recuperacao_operador: fixo('equipe_turmma', 'uso do código e desativação do operador (A0)'),
  auditoria_operacao: fixo('equipe_turmma', FIM_DE_CONTRATO),
  job_registro: fixo('tarefa_em_segundo_plano', 'sistema.expurgar-jobs (F0)'),
  auditoria: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'autor_usuario_id'),
  entrega: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'decidida_por'),
  validacao_do_lote: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'confirmada_por'),
  // O gabarito corrigido (correcao-e-atencao, 1.0): registro de decisão, como a entrega (vigência + 5 anos). Fica depois da eliminação do professor, só com o id dele (sem FK): o último registro é o gabarito que vale, e a contestação aceita
  // aponta para ele. Entra no arquivo de quem corrigiu (`corrigido_por`), como ato dele, sem dado de aluno; nunca no do aluno.
  gabarito_corrigido: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'corrigido_por'),
  suspensao_de_funcao: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'suspensa_por', 'retomada_por'),
  // A suspensão pela Turmma (agentes, 1.0): registro de decisão como a da coordenação, mas de quem é da nossa equipe: `suspensa_por` e `retomada_por` são o apelido do operador, não o id de pessoa da escola, e a tabela fica fora do arquivo do titular. A linha "em todas" não tem escola.
  suspensao_pela_turmma: fixo('registro_de_decisao', FIM_DE_CONTRATO),
  atividade_aplicada: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'aplicada_por'),
  // O registro do que o expurgo da escola apagou, só com a categoria e a contagem: 5 anos, pelo próprio expurgo (tarefa
  // 5.0). Sem pessoa, e fora do arquivo; fica no grupo do registro de decisão, que é o dos registros de prestação de contas.
  expurgo_execucao: fixo('registro_de_decisao', 'expurgo da escola, 5 anos (tarefa 5.0)'),
  // O incidente de segurança e a seção de cada escola, com quem da escola confirmou o aviso (F3, 9.0): 5 anos do registro, pelo
  // `sistema.expurgar-acesso`, que apaga o incidente e leva as ligações em cascata. Quem confirma é coordenação, que não é titular
  // de pedido (PRD, seção 4), então a tabela fica fora do arquivo.
  incidente: fixo('registro_de_incidente', EXPURGO_DE_ACESSO),
  incidente_escola: fixo('registro_de_incidente', EXPURGO_DE_ACESSO),
  // O pedido do titular à escola (F3, 11.0): id, tipo, quem pediu, datas, estado e a foto do compartilhamento, sem nome nem
  // texto. Vigência + 5 anos, no fim de contrato (F12), como a auditoria que o registra; entra no arquivo do titular, e o
  // registro também entra no de quem o registrou (o `autor` do mapa, `docs/lgpd.md`).
  //
  // A ligação é só `titular_id`, o critério da 13.0 para `registrado_por`, `concluido_por` e `cancelado_por`: o id de quem da
  // coordenação atendeu o pedido é de **outra pessoa**, e não entra no arquivo de quem pediu. A coordenação não é titular
  // de pedido (PRD, seção 4), então o registro dela não tem arquivo para entrar.
  pedido_titular: fixo('registro_de_decisao', FIM_DE_CONTRATO, 'titular_id'),
  // O próprio arquivo do titular (F3, 13.0): o JSON no storage privado, só com a chave do objeto e as datas. 7 dias depois de
  // pronto, apagado do storage e da tabela pela rotina da escola (`retencao.expurgar-escola`); a eliminação da pessoa marca
  // `apagado_em` e os objetos saem na noite seguinte (15.0). Fora do arquivo: seria o arquivo dentro do arquivo.
  arquivo_titular: fixo('arquivo_do_titular', 'retencao.expurgar-escola (13.0)'),

  // Sem pessoa.
  rede: SEM_PESSOA,
  escola: SEM_PESSOA,
  ano_letivo: SEM_PESSOA,
  serie: SEM_PESSOA,
  disciplina: SEM_PESSOA,
  // As habilidades da BNCC (classificacao-bncc, 1.0): tabela pública, sem escola e sem pessoa; a carga é o texto oficial.
  habilidade_bncc: SEM_PESSOA,
  // O envio de material em andamento (ingestao-do-material, 2.0): só a escola, o id do material que vai nascer e um instante. Dura minutos; a varredura horária a apaga.
  envio_de_material: SEM_PESSOA,
  turma: SEM_PESSOA,
  // O calendário do ano (F2, 2.0): tipo, datas e descrição de até 120 caracteres, sem nome de pessoa por desenho.
  evento_calendario: SEM_PESSOA,
  provedor_escola: SEM_PESSOA,
  configuracao_operacional_escola: SEM_PESSOA,
  uso_infra_diario: SEM_PESSOA,
  // O retrato do orçamento de IA da escola por mês (camada-ia, 2.0): a escola, o mês e números (alunos ativos, valor por aluno, teto). Nenhuma pessoa; a linha fica com a escola.
  orcamento_ia_do_mes: SEM_PESSOA,
  trecho: SEM_PESSOA,
  // Os capítulos lidos do PDF (ingestao-do-material, 4.0): número, título do material didático e faixa de páginas. Saem em cascata com o material expurgado.
  capitulo_do_material: SEM_PESSOA,
  // As séries declaradas do material (ingestao-do-material, 7.0): só ids da escola. Saem em cascata com o material expurgado.
  material_serie: SEM_PESSOA,
  // As habilidades da BNCC de cada seção (classificacao-bncc, 2.0): códigos da tabela pública e a origem (`ia` ou `coordenacao`). Sem pessoa; saem em cascata com a seção.
  habilidade_da_secao: SEM_PESSOA,
  resumo_do_analista: SEM_PESSOA,
  // Guarda o apelido do operador que ajustou, da nossa equipe, e nenhuma pessoa da escola.
  retencao_escola: SEM_PESSOA,
  // A empresa que recebe dado da escola (F3, 8.0): nome, finalidade, país e contrato dela, mais o apelido do operador que a
  // cadastrou. Nenhuma pessoa da escola.
  suboperador: SEM_PESSOA,
  suboperador_escola: SEM_PESSOA,
}

/**
 * Colunas que nunca entram no arquivo do titular, em nenhuma versão (Tech Spec do F3, seção 3): todo hash de senha, de
 * token e de cookie, o segredo do segundo fator e o que o acompanha, os códigos de recuperação, a chave de envio e o
 * identificador opaco da conta externa (`sujeito` e `tenant`), mais o token e o endereço cifrados do convite que espera o e-mail
 * (`convite.token_cifrado` e `convite.destino_cifrado`, acesso-e-convites 1.0). Como `tabela.coluna`; o teste de arquitetura confere que
 * cada uma existe, e que toda coluna com nome de segredo (inclusive o estado do segundo fator, `mfa_*`, menos a data de
 * ativação) está aqui. A `chave_objeto` do arquivo (13.0) e a `chave_envio` do pedido (11.0) entraram com as tabelas deles.
 */
export const COLUNAS_FORA_DO_ARQUIVO: readonly string[] = [
  'conta.senha_hash',
  'conta.mfa_segredo_cifrado',
  'conta.mfa_chave_versao',
  'conta.mfa_ultimo_passo',
  'codigo_recuperacao.hmac',
  'credencial_matricula.senha_hash',
  'credencial_matricula.provisoria_hash',
  'conta_externa.sujeito',
  'conta_externa.tenant',
  'sessao.refresh_hash',
  'sessao.refresh_hash_anterior',
  'convite.token_hash',
  'convite.token_cifrado',
  'convite.destino_cifrado',
  'link_da_conta.token_hash',
  'link_da_conta.token_cifrado',
  'link_da_conta.destino_cifrado',
  'acesso_turma.token_hash',
  'acesso_turma.codigo_hmac',
  'reivindicacao.senha_hash',
  'reivindicacao.conta_externa',
  'reivindicacao.chave_envio',
  'execucao_agente.chave_envio',
  'pedido_titular.chave_envio',
  'artefato.chave_envio',
  'arquivo_titular.chave_objeto',
  'saida_da_aba.chave',
  'extensao_de_tempo.chave',
  'operador.senha_hash',
  'operador.mfa_segredo_cifrado',
  'operador.mfa_chave_versao',
  'operador.mfa_versao',
  'operador.mfa_ultimo_passo',
  'codigo_recuperacao_operador.hmac',
  'convite_operador.token_hash',
  'sessao_operador.refresh_hash',
  'sessao_operador.refresh_hash_anterior',
]
