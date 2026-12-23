/**
 * Quem pode chamar o quê, declarado num lugar só (RF17). Toda rota autenticada da API aponta para uma célula
 * daqui com `@RequirePermissao(recurso, acao)`, e a guarda de permissão barra pelo papel da sessão.
 *
 * O alcance diz até onde a célula chega, e é o repository que o aplica ao objeto (regra 10, item 4):
 * - `nunca`: o papel não chama a rota, e ela responde como inexistente;
 * - `proprio`: só o que é da própria pessoa (a sessão, o próprio vínculo, o próprio indicador);
 * - `turma_vinculada`: só turma com vínculo confirmado da pessoa;
 * - `unidade`: a escola do contexto inteira;
 * - `agregado`: só números somados, nunca uma pessoa identificável;
 * - `nominal_auditado`: pessoa identificada, com finalidade e registro em auditoria.
 *
 * A matriz de visibilidade da regra 60, item 11: a rede vê agregado; a coordenação vê a unidade; o professor
 * vê as turmas dele; o aluno vê a si. O indicador de professor segue a regra 70, item 8 (D45).
 */

/** O papel da pessoa na escola. A rede só é declarada aqui: no F1 ela não tem usuário nem rota (F14). */
export const PAPEIS = ['rede', 'coordenador', 'professor', 'aluno'] as const
export type Papel = (typeof PAPEIS)[number]

/** Os papéis que um `usuario` pode ter numa escola. */
export const PAPEIS_DE_USUARIO = ['coordenador', 'professor', 'aluno'] as const satisfies readonly Papel[]
export type PapelDeUsuario = (typeof PAPEIS_DE_USUARIO)[number]

export const ALCANCES = ['nunca', 'proprio', 'turma_vinculada', 'unidade', 'agregado', 'nominal_auditado'] as const
export type Alcance = (typeof ALCANCES)[number]

/** Os alcances que identificam uma pessoa. A rede nunca tem nenhum deles (regra 10, item 8). */
export const ALCANCES_INDIVIDUAIS = ['proprio', 'turma_vinculada', 'unidade', 'nominal_auditado'] as const satisfies readonly Alcance[]

/** Os recursos e as ações de cada um: as rotas do F1 (Tech Spec, seção 4), as do F0 e o indicador de professor. */
export const RECURSOS = {
  /** `GET /v1/sistema/contexto`: a própria sessão. */
  sistema_contexto: ['ler'],
  /** `/v1/sistema/jobs-sinteticos`: só teste e carga, com `ROTAS_SINTETICAS=true`. */
  sistema_job_sintetico: ['criar', 'ler'],
  /** `GET /v1/eu`; `concluir_introducao` é `POST /v1/eu/introducao`, a pessoa marcando que viu a introdução. */
  eu: ['ler', 'concluir_introducao'],
  /** `POST /v1/sessao/atividade`, `DELETE /v1/sessao` e `POST /v1/sessao/escola` com token. */
  sessao: ['registrar_atividade', 'encerrar', 'trocar_escola'],
  /** `PUT /v1/escola/provedores` e `PUT /v1/escola/sessao`. */
  escola_configuracao: ['alterar'],
  ano_letivo: ['ler', 'criar', 'abrir', 'encerrar'],
  serie: ['ler', 'criar'],
  /** `renomear` e `excluir` são `PATCH` e `DELETE /v1/disciplinas/:id` (A1, 1.0), só da coordenação. */
  disciplina: ['ler', 'criar', 'renomear', 'excluir'],
  /**
   * `ler` é a turma aberta por id (`GET /v1/turmas/:id`, 9.0); `listar` é a listagem do ano em curso, só da coordenação;
   * `renomear` e `excluir` são `PATCH` e `DELETE /v1/turmas/:id` (A1, 1.0), também só dela.
   */
  turma: ['ler', 'listar', 'criar', 'renomear', 'excluir'],
  /** `GET /v1/turmas/:id/alunos`. */
  aluno_da_turma: ['ler'],
  /**
   * A lista de nomes da turma (A1, 2.0), só da coordenação: `previa` e `gravar` são `POST /v1/turmas/:id/lista/previa` e
   * `POST /v1/turmas/:id/lista`; `acrescentar`, `POST /v1/turmas/:id/lista/nome`; `retirar`, `DELETE /v1/lista-nomes/:id`;
   * `ler`, `GET /v1/turmas/:id/lista`, com finalidade e auditoria.
   */
  lista_nome: ['ler', 'previa', 'gravar', 'acrescentar', 'retirar'],
  /**
   * O acesso da turma (A1, 4.0), só do professor com vínculo confirmado na turma: `gerar` é `POST /v1/turmas/:id/acesso`;
   * `ler`, `GET /v1/turmas/:id/acesso` (só a validade); `revogar`, `POST /v1/turmas/:id/acesso/revogar`. A coordenação não
   * gera acesso (E27): decide os pedidos, na 8.0.
   */
  acesso_turma: ['gerar', 'ler', 'revogar'],
  /**
   * Os pedidos de reivindicação da turma (A1, 8.0): `ler` é `GET /v1/turmas/:id/reivindicacoes`, os pendentes com nome e
   * hora; `decidir`, `POST /v1/reivindicacoes/decidir`, aprovar ou recusar os selecionados. O professor só na turma com
   * vínculo confirmado; a coordenação em qualquer turma, e a leitura com finalidade e auditoria.
   */
  reivindicacao: ['ler', 'decidir'],
  /** `GET /v1/minha-turma` (A1, 8.0): o aluno aprovado vê a própria turma, e só ele. */
  minha_turma: ['ler'],
  /** Criar e encerrar é da coordenação; confirmar e contestar, do professor dono. */
  vinculo: ['ler', 'criar', 'encerrar', 'ler_proprios', 'confirmar', 'contestar'],
  /** `POST /v1/usuarios/:id/mfa/redefinir`. */
  usuario_mfa: ['redefinir'],
  /**
   * A senha provisória do aluno (acesso-e-convites, 9.0), `POST /v1/usuarios/:usuarioId/senha-provisoria`: a coordenação gera para qualquer aluno
   * aprovado da escola; o professor, só para o aluno de turma em que tem vínculo `confirmado`, no ano em curso. O aluno e a rede não geram.
   */
  senha_provisoria: ['gerar'],
  /**
   * Os professores da escola (A1, 3.0), só da coordenação: `listar` e `cadastrar` são `GET` e `POST /v1/professores`;
   * `refazer_convite` e `revogar_convite`, `POST /v1/professores/:usuarioId/convite/{refazer,revogar}`; `corrigir_email`, `POST /v1/professores/:usuarioId/email`
   * (acesso-e-convites, 18.0): liga o professor que nunca entrou à conta do e-mail certo.
   */
  professor: ['listar', 'cadastrar', 'refazer_convite', 'revogar_convite', 'corrigir_email'],
  /** Uso e desempenho das turmas de um professor (D45): o agregado e o nominal são leituras diferentes. */
  indicador_professor: ['ler_agregado', 'ler_nominal'],
  /**
   * O material da escola (MVP, A2; D75): `enviar`, `listar`, `ler` e `excluir` são `POST`, `GET`, `GET /:id` e `DELETE` de
   * `/v1/materiais`; `buscar`, `GET /v1/materiais/busca`. Só a coordenação envia e exclui. O professor lê e busca só o das
   * disciplinas em que tem vínculo confirmado; o aluno não lê material (o Tutor lê por ele, no servidor). `resumir` é `GET /v1/materiais/resumo` (ingestao-do-material, 11.0; RF18): só a coordenação, a unidade
   * toda; o professor, o aluno e a rede nunca o alcançam (a recusa por licença é assunto da coordenação).
   */
  material: ['enviar', 'listar', 'ler', 'excluir', 'buscar', 'resumir', 'corrigir_classificacao', 'reclassificar'],
  /**
   * As habilidades da BNCC que um material ou o artefato pode receber (classificacao-bncc, 7.0), `GET /v1/habilidades-bncc`: a coordenação, as do material da escola; o professor, as do material das disciplinas em que tem vínculo
   * confirmado e as do artefato dele. O aluno e a rede nunca a alcançam. **O `artefatoId` é só do professor dono:** para a coordenação, mesmo com a célula `unidade`, o artefato dá `NAO_ENCONTRADO` (o filtro exige que quem pede o tenha criado, com vínculo confirmado), e a coordenação alcança só o `materialId`; a tela da 8.0 não deve oferecê-lo a ela.
   */
  habilidade_bncc: ['listar'],
  /**
   * A licença do material de terceiro (ingestao-do-material, 5.0; PRD, RF16): `listar`, `registrar` e `alterar` são `GET`, `POST` e `PATCH /:id` de
   * `/v1/licencas`. Só a coordenação: o professor, o aluno e a rede nunca a alcançam (o licenciante pode ser nome de pessoa). Não se exclui.
   */
  licenca: ['listar', 'registrar', 'alterar'],
  /**
   * As planilhas da escola (F2, 4.0; Tech Spec, seção 4), só da coordenação: `previa` é `POST /v1/importacoes/:tipo/previa`
   * e `gravar`, `POST /v1/importacoes/:tipo` (202); `ler` é `GET /v1/importacoes/:id` (5.0), o estado e as contagens da
   * importação da escola, sem linha da planilha.
   */
  importacao_planilha: ['previa', 'gravar', 'ler'],
  /**
   * O calendário do ano (F2, 5.0), `GET /v1/calendario`: a coordenação lê o da escola, no ano em curso ou no planejado que
   * ela escolhe; o professor lê o do ano em curso, só com vínculo confirmado nele. O aluno e a rede não o leem.
   */
  calendario: ['ler'],
  /**
   * A grade da turma (F2, 12.0), `GET /v1/grade?turmaId=`: as aulas da turma no ano, com o id e o nome do professor de cada uma, nunca o e-mail.
   * A coordenação lê a de qualquer turma da escola, no ano em curso ou no planejado; o professor lê a da turma em que tem vínculo `confirmado`,
   * no ano em curso. O aluno e a rede não a leem. Não há leitura por professor: a grade é da turma, e não medida de quem a dá (regra 70, item 8).
   */
  grade: ['ler'],
  /**
   * O registro da aula (F2b, 1.0; Tech Spec da semana-do-professor, seções 3 e 4), só da professora, e só a dela: `ler` é
   * `GET /v1/semana`, a semana com o texto de cada aula; `gravar`, `PUT /v1/aulas`. `proprio`, e não `turma_vinculada`: o texto é
   * do vínculo da pessoa da sessão, e o de um colega da mesma turma e disciplina não se lê (R4). A coordenação, a rede e o aluno
   * nunca o alcançam, nem pelo arquivo do titular da versão `coordenacao` (regra 70, item 8).
   */
  aula: ['ler', 'gravar'],
  /** `GET /v1/time` (MVP, A2): os agentes, as funções, a autonomia e a suspensão na escola. Catálogo, sem dado de pessoa. */
  time: ['ler'],
  /**
   * A conversa do professor com o Assistente de ensino (MVP, A2): `ler_conversa` é `GET /v1/assistente/conversa`;
   * `enviar_mensagem`, `POST /v1/assistente/mensagens`. Com várias conversas (F7): `listar_conversas` é
   * `GET /v1/assistente/conversas`; `ler_conversa` é também `GET /v1/assistente/conversas/:id/mensagens`; `gerir_conversa`,
   * renomear e apagar. Só o próprio professor: a coordenação nunca a lê (regra 70, item 8).
   */
  assistente: ['ler_conversa', 'enviar_mensagem', 'listar_conversas', 'gerir_conversa'],
  /** `GET /v1/execucoes/:id` (MVP): só quem pediu a execução a consulta. */
  execucao: ['ler'],
  /** `POST /v1/ferramentas/:ferramenta/gerar` (MVP, A2; D18) e `POST /v1/ferramentas/rubrica/gerar` (assistente-e-papel-na-discursiva): o professor, para turma e disciplina com vínculo confirmado dele. */
  ferramenta: ['gerar'],
  /**
   * O artefato (MVP, A2): `listar` e `ler` são `GET /v1/artefatos` e `GET /v1/artefatos/:id`; `renomear`, o `PATCH`;
   * `exportar`, `GET /v1/artefatos/:id/pdf`; `adaptar`, `POST /v1/artefatos/:id/adaptar`; `trocar_habilidade`, `PATCH /v1/artefatos/:id/questoes/:indice/habilidade` (classificacao-bncc, 11.0; RF9);
   * `escrever_a_mao`, `POST /v1/artefatos/a-mao`; `editar_discursivas`, `PUT /v1/artefatos/:id/discursivas` (discursiva-e-redacao, 2.0). Só o professor da turma do
   * artefato. O aluno nunca lê artefato: recebe a prova pela atividade aplicada.
   */
  artefato: ['listar', 'ler', 'renomear', 'exportar', 'adaptar', 'trocar_habilidade', 'escrever_a_mao', 'editar_discursivas'],
  /**
   * A entrega pendente de decisão (MVP; regra 70, item 3): `listar` é `GET /v1/entregas`; `decidir`,
   * `POST /v1/entregas/:id/decidir`; `aprovar_lote`, `POST /v1/entregas/:id/aprovar-lote`, com o registro da validação
   * (D56). Só o professor da turma decide: a coordenação não aprova no lugar dele.
   */
  entrega: ['listar', 'decidir', 'aprovar_lote'],
  /**
   * A atividade aplicada (MVP, A3), do professor da turma: `aplicar`, `listar` e `encerrar` são as três rotas de `/v1/atividades-aplicadas`.
   * Na prova online (avaliacao-e-correcao): `janela` é `PATCH …/:id/janela`; `estender`, `POST …/:id/extensoes`; `acompanhar`, `GET …/:id/acompanhamento`;
   * `segunda_chamada`, `POST …/:id/segunda-chamada`. Coordenação, rede e aluno nunca as alcançam: tempo adicional é adaptação, dado sensível (D35).
   * Na prova no papel (prova-no-papel, 2.0; D83): `imprimir` é `GET …/papel/cadernos.pdf` e `POST …/papel/folhas/:alunoId/reimpressao`; `ler_folha`, `PUT …/papel/leituras/:codigo`; `lancar`, `PUT …/papel/alunos/:alunoId/respostas`;
   * `desfazer`, `DELETE` da mesma rota; `ver_folhas`, `GET …/papel/folhas`. Com a discursiva no papel (assistente-e-papel-na-discursiva): `imprimir` é também `GET …/papel/discursivas.pdf`; `ver_folhas`, `GET …/papel/alunos/:alunoId/discursivas`; `lancar`, `PUT …/papel/alunos/:alunoId/discursivas/:numero`. Só o professor da turma e da disciplina: a coordenação e a rede nunca leem folha nem leitura de aluno (PRD §4).
   */
  atividade_aplicada: ['aplicar', 'listar', 'encerrar', 'janela', 'estender', 'acompanhar', 'segunda_chamada', 'imprimir', 'ler_folha', 'lancar', 'desfazer', 'ver_folhas'],
  /**
   * O lado do aluno na atividade (MVP, A3), só dele: `listar` é `GET /v1/minhas-atividades`; `ler_prova`, `responder`,
   * `enviar` e `ler_diagnostico` são `GET …/prova`, `PUT …/respostas/:questao`, `POST …/enviar` e `GET …/meu-diagnostico`. Na prova online
   * (avaliacao-e-correcao): `comecar` é `POST …/comecar`; `ler_tempo`, `GET …/tempo`; `registrar_saida`, `POST …/saidas-da-aba`. Na correção do gabarito (correcao-e-atencao): `contestar` é `POST …/contestacoes`, a contestação de uma questão pelo próprio aluno.
   * Na discursiva (discursiva-e-redacao): `escrever_discursiva` é `PUT …/discursivas/:numero`, o texto do próprio aluno.
   */
  minha_atividade: ['listar', 'ler_prova', 'responder', 'enviar', 'ler_diagnostico', 'comecar', 'ler_tempo', 'registrar_saida', 'contestar', 'escrever_discursiva'],
  /**
   * A correção do lote (MVP, A3; D33, D56), do professor da turma: `ler` é `GET …/correcao`; `abrir_destaque`, o `POST …/destaques/:alunoId/abrir`. Na discursiva (discursiva-e-redacao): `ler_discursivas` é
   * `GET …/discursivas/:numero/respostas`, e `corrigir_discursiva`, o `PUT …/respostas/:ref`. A coordenação e a rede nunca leem texto de aluno, nível nem devolutiva.
   */
  correcao: ['ler', 'abrir_destaque', 'ler_discursivas', 'corrigir_discursiva'],
  /**
   * O gabarito depois da aprovação (correcao-e-atencao, 1.0; D56): `ler` é `GET /v1/atividades-aplicadas/:id/gabarito`; `corrigir`, `POST …/:id/gabarito`. Só o professor da turma e da disciplina. A coordenação e a rede
   * nunca corrigem nem leem: corrigir o gabarito muda o resultado do aluno, e quem o aprova é o professor (regra 70, item 1).
   */
  gabarito: ['ler', 'corrigir'],
  /**
   * A contestação de questão (correcao-e-atencao, 1.0; D88), do lado do professor da turma: `ler` é `GET /v1/atividades-aplicadas/:id/contestacoes`; `recusar`, `POST /v1/contestacoes/:id/recusar`. O aluno contesta pela
   * `minha_atividade`. A coordenação e a rede nunca a leem: só o arquivo do titular a leva à coordenação, na versão sem conta ativa.
   */
  contestacao: ['ler', 'recusar'],
  /**
   * `GET /v1/turmas/:id/desempenho` (MVP, A3): o professor lê a turma dele. A coordenação lê com finalidade e auditoria,
   * porque a resposta nomeia alunos (D34) e a turma numa disciplina é de um professor só (D45).
   */
  desempenho_da_turma: ['ler'],
  /**
   * "Atenção na turma" (atencao-na-turma, 1.0; D88), as três leituras do professor da turma, pelas rotas da Tech Spec dela, seção 4: `ler` é a de `GET /v1/turmas/:id/atencao`; `ler_ficha`, a de `GET /v1/turmas/:id/alunos/:alunoId/ficha`;
   * `ler_evolucao`, a de `GET /v1/turmas/:id/evolucao`. A coordenação, a rede e o aluno nunca as alcançam: a coordenação não vê atenção de um aluno (PRD §4).
   */
  atencao_na_turma: ['ler', 'ler_ficha', 'ler_evolucao'],
  /** O Tutor (MVP, A4), só do aluno: `enviar_mensagem`, `ler_conversa` e `ler_memoria` são as três rotas de `/v1/tutor`. */
  tutor: ['enviar_mensagem', 'ler_conversa', 'ler_memoria'],
  /** `GET /v1/sinais` (MVP, A4): os sinais do Tutor, só para o professor da turma (D34). A coordenação vê só a soma, no Analista. */
  sinal: ['ler'],
  /**
   * `GET /v1/tutor/uso` (MVP, A4; D8, D47; regra 70, item 4): o uso do Tutor por aluno, só para o professor da turma. É o
   * que faz não existir uso invisível a ele. A coordenação não lê uso nominal de aluno, e o aluno não lê o dos colegas.
   */
  uso_do_tutor: ['ler'],
  /**
   * A governança de IA (MVP, A5), só da coordenação: `ler_resumo`, `ler_funcoes` e `ler_consumo` são os três `GET` de
   * `/v1/governanca`; `suspender_funcao` e `retomar_funcao`, os dois `POST` de `/v1/governanca/funcoes/:chave`. O resumo
   * e o consumo são agregados: sem professor, sem turma, sem aluno.
   */
  governanca: ['ler_resumo', 'ler_funcoes', 'suspender_funcao', 'retomar_funcao', 'ler_consumo'],
  /**
   * O Analista de desempenho escolar (MVP, A5), só da coordenação: `ler_resumo` é `GET /v1/analista/resumo`, agregado
   * com grupo mínimo (D45); `gerar`, `POST /v1/analista/gerar`; `ler_nominal`, `GET /v1/analista/nominal`, com
   * finalidade e auditoria.
   */
  analista: ['ler_resumo', 'gerar', 'ler_nominal'],
  /**
   * A privacidade da escola (F3), só da coordenação: `ler` é `GET /v1/privacidade/retencao`, o prazo de cada categoria,
   * sem pessoa. Ajustar é só da operação, por comando (`ops:retencao`), e não tem rota.
   */
  privacidade_retencao: ['ler'],
  /**
   * Os suboperadores da escola (F3, 8.0), só da coordenação: `ler` é `GET /v1/privacidade/suboperadores`, as empresas que
   * recebem dado da escola dela, vigentes e passadas, sem pessoa. Cadastrar e encerrar é só da operação, por comando
   * (`ops:suboperador`), e não tem rota.
   */
  privacidade_suboperadores: ['ler'],
  /**
   * Os incidentes de segurança que afetaram a escola (F3, 9.0), só da coordenação: `ler` é `GET /v1/privacidade/incidentes`,
   * só a seção da escola dela; `confirmar`, `POST /v1/privacidade/incidentes/:id/confirmar`, que guarda quem recebeu o aviso e
   * quando. Registrar é só da operação, por comando (`ops:incidente`), e não tem rota.
   */
  privacidade_incidentes: ['ler', 'confirmar'],
  /**
   * Achar o titular antes de registrar o pedido (F3, 11.0), só da coordenação: `buscar` é `POST
   * /v1/privacidade/titulares/busca`, com o limite próprio `rl:busca-titular`; `previa`, `GET
   * /v1/privacidade/titulares/:id/previa`, com finalidade e auditoria. Só quem é `usuario` da escola é achado: o aluno
   * que só está na lista de nomes é atendido pela lista da turma (A1).
   */
  privacidade_titulares: ['buscar', 'previa'],
  /**
   * Os pedidos do titular (F3, 11.0), só da coordenação: `registrar`, `listar` e `ler` são `POST`, `GET` e `GET /:id` de
   * `/v1/privacidade/pedidos`; `concluir`, `cancelar` e `corrigir_nome`, os `POST /:id/concluir`, `/:id/cancelar` (14.0: só a eliminação `agendada`, que devolve
   * o acesso) e `/:id/corrigir-nome`. Cada leitura
   * vai para a auditoria com finalidade, e nada alcança o pedido sobre a própria pessoa (mesma `conta_id`). `arquivo` é
   * `POST /:id/arquivo` (13.0): a URL de 5 minutos da versão da escola do titular sem conta ativa, com a finalidade e a
   * auditoria `titular.arquivo_baixado`. A versão completa **nunca** sai por aqui.
   */
  privacidade_pedidos: ['registrar', 'listar', 'ler', 'concluir', 'cancelar', 'corrigir_nome', 'arquivo'],
  /**
   * "Meus dados", do aluno e do professor (F3, 13.0): `listar` é `GET /v1/meus-dados`, os pedidos da própria pessoa na
   * escola ativa; `baixar`, `POST /v1/meus-dados/:id/baixar`, a URL de 5 minutos da versão completa do arquivo dela. É o
   * único caminho da versão completa. A coordenação não é titular de pedido, então não tem a célula.
   */
  meus_dados: ['listar', 'baixar'],
} as const satisfies Record<string, readonly string[]>

export type Recurso = keyof typeof RECURSOS
export type AcaoDe<R extends Recurso> = (typeof RECURSOS)[R][number]

type CelulasDoPapel = { readonly [R in Recurso]: { readonly [A in AcaoDe<R>]: Alcance } }

export const MATRIZ: { readonly [P in Papel]: CelulasDoPapel } = {
  rede: {
    sistema_contexto: { ler: 'nunca' },
    sistema_job_sintetico: { criar: 'nunca', ler: 'nunca' },
    eu: { ler: 'nunca', concluir_introducao: 'nunca' },
    sessao: { registrar_atividade: 'nunca', encerrar: 'nunca', trocar_escola: 'nunca' },
    escola_configuracao: { alterar: 'nunca' },
    ano_letivo: { ler: 'nunca', criar: 'nunca', abrir: 'nunca', encerrar: 'nunca' },
    serie: { ler: 'nunca', criar: 'nunca' },
    disciplina: { ler: 'nunca', criar: 'nunca', renomear: 'nunca', excluir: 'nunca' },
    turma: { ler: 'nunca', listar: 'nunca', criar: 'nunca', renomear: 'nunca', excluir: 'nunca' },
    aluno_da_turma: { ler: 'nunca' },
    lista_nome: { ler: 'nunca', previa: 'nunca', gravar: 'nunca', acrescentar: 'nunca', retirar: 'nunca' },
    acesso_turma: { gerar: 'nunca', ler: 'nunca', revogar: 'nunca' },
    reivindicacao: { ler: 'nunca', decidir: 'nunca' },
    minha_turma: { ler: 'nunca' },
    vinculo: { ler: 'nunca', criar: 'nunca', encerrar: 'nunca', ler_proprios: 'nunca', confirmar: 'nunca', contestar: 'nunca' },
    usuario_mfa: { redefinir: 'nunca' },
    senha_provisoria: { gerar: 'nunca' },
    professor: { listar: 'nunca', cadastrar: 'nunca', refazer_convite: 'nunca', revogar_convite: 'nunca', corrigir_email: 'nunca' },
    indicador_professor: { ler_agregado: 'agregado', ler_nominal: 'nunca' },
    material: { enviar: 'nunca', listar: 'nunca', ler: 'nunca', excluir: 'nunca', buscar: 'nunca', resumir: 'nunca', corrigir_classificacao: 'nunca', reclassificar: 'nunca' },
    habilidade_bncc: { listar: 'nunca' },
    licenca: { listar: 'nunca', registrar: 'nunca', alterar: 'nunca' },
    importacao_planilha: { previa: 'nunca', gravar: 'nunca', ler: 'nunca' },
    calendario: { ler: 'nunca' },
    grade: { ler: 'nunca' },
    aula: { ler: 'nunca', gravar: 'nunca' },
    time: { ler: 'nunca' },
    assistente: { ler_conversa: 'nunca', enviar_mensagem: 'nunca', listar_conversas: 'nunca', gerir_conversa: 'nunca' },
    execucao: { ler: 'nunca' },
    ferramenta: { gerar: 'nunca' },
    artefato: { listar: 'nunca', ler: 'nunca', renomear: 'nunca', exportar: 'nunca', adaptar: 'nunca', trocar_habilidade: 'nunca', escrever_a_mao: 'nunca', editar_discursivas: 'nunca' },
    entrega: { listar: 'nunca', decidir: 'nunca', aprovar_lote: 'nunca' },
    atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'nunca' },
    minha_atividade: { listar: 'nunca', ler_prova: 'nunca', responder: 'nunca', enviar: 'nunca', ler_diagnostico: 'nunca', comecar: 'nunca', ler_tempo: 'nunca', registrar_saida: 'nunca', contestar: 'nunca', escrever_discursiva: 'nunca' },
    correcao: { ler: 'nunca', abrir_destaque: 'nunca', ler_discursivas: 'nunca', corrigir_discursiva: 'nunca' },
    gabarito: { ler: 'nunca', corrigir: 'nunca' },
    contestacao: { ler: 'nunca', recusar: 'nunca' },
    desempenho_da_turma: { ler: 'nunca' },
    atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
    tutor: { enviar_mensagem: 'nunca', ler_conversa: 'nunca', ler_memoria: 'nunca' },
    sinal: { ler: 'nunca' },
    uso_do_tutor: { ler: 'nunca' },
    governanca: { ler_resumo: 'nunca', ler_funcoes: 'nunca', suspender_funcao: 'nunca', retomar_funcao: 'nunca', ler_consumo: 'nunca' },
    analista: { ler_resumo: 'nunca', gerar: 'nunca', ler_nominal: 'nunca' },
    privacidade_retencao: { ler: 'nunca' },
    privacidade_suboperadores: { ler: 'nunca' },
    privacidade_incidentes: { ler: 'nunca', confirmar: 'nunca' },
    privacidade_titulares: { buscar: 'nunca', previa: 'nunca' },
    privacidade_pedidos: { registrar: 'nunca', listar: 'nunca', ler: 'nunca', concluir: 'nunca', cancelar: 'nunca', corrigir_nome: 'nunca', arquivo: 'nunca' },
    meus_dados: { listar: 'nunca', baixar: 'nunca' },
  },
  coordenador: {
    sistema_contexto: { ler: 'proprio' },
    sistema_job_sintetico: { criar: 'unidade', ler: 'unidade' },
    eu: { ler: 'proprio', concluir_introducao: 'proprio' },
    sessao: { registrar_atividade: 'proprio', encerrar: 'proprio', trocar_escola: 'proprio' },
    escola_configuracao: { alterar: 'unidade' },
    ano_letivo: { ler: 'unidade', criar: 'unidade', abrir: 'unidade', encerrar: 'unidade' },
    serie: { ler: 'unidade', criar: 'unidade' },
    disciplina: { ler: 'unidade', criar: 'unidade', renomear: 'unidade', excluir: 'unidade' },
    turma: { ler: 'unidade', listar: 'unidade', criar: 'unidade', renomear: 'unidade', excluir: 'unidade' },
    aluno_da_turma: { ler: 'nominal_auditado' },
    lista_nome: { ler: 'nominal_auditado', previa: 'unidade', gravar: 'unidade', acrescentar: 'unidade', retirar: 'unidade' },
    acesso_turma: { gerar: 'nunca', ler: 'nunca', revogar: 'nunca' },
    reivindicacao: { ler: 'nominal_auditado', decidir: 'unidade' },
    minha_turma: { ler: 'nunca' },
    vinculo: { ler: 'unidade', criar: 'unidade', encerrar: 'unidade', ler_proprios: 'nunca', confirmar: 'nunca', contestar: 'nunca' },
    usuario_mfa: { redefinir: 'unidade' },
    senha_provisoria: { gerar: 'unidade' },
    professor: { listar: 'unidade', cadastrar: 'unidade', refazer_convite: 'unidade', revogar_convite: 'unidade', corrigir_email: 'unidade' },
    indicador_professor: { ler_agregado: 'agregado', ler_nominal: 'nominal_auditado' },
    material: { enviar: 'unidade', listar: 'unidade', ler: 'unidade', excluir: 'unidade', buscar: 'unidade', resumir: 'unidade', corrigir_classificacao: 'unidade', reclassificar: 'unidade' },
    habilidade_bncc: { listar: 'unidade' },
    licenca: { listar: 'unidade', registrar: 'unidade', alterar: 'unidade' },
    importacao_planilha: { previa: 'unidade', gravar: 'unidade', ler: 'unidade' },
    calendario: { ler: 'unidade' },
    grade: { ler: 'unidade' },
    aula: { ler: 'nunca', gravar: 'nunca' },
    time: { ler: 'unidade' },
    assistente: { ler_conversa: 'nunca', enviar_mensagem: 'nunca', listar_conversas: 'nunca', gerir_conversa: 'nunca' },
    execucao: { ler: 'proprio' },
    ferramenta: { gerar: 'nunca' },
    artefato: { listar: 'nunca', ler: 'nunca', renomear: 'nunca', exportar: 'nunca', adaptar: 'nunca', trocar_habilidade: 'nunca', escrever_a_mao: 'nunca', editar_discursivas: 'nunca' },
    entrega: { listar: 'nunca', decidir: 'nunca', aprovar_lote: 'nunca' },
    atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'nunca' },
    minha_atividade: { listar: 'nunca', ler_prova: 'nunca', responder: 'nunca', enviar: 'nunca', ler_diagnostico: 'nunca', comecar: 'nunca', ler_tempo: 'nunca', registrar_saida: 'nunca', contestar: 'nunca', escrever_discursiva: 'nunca' },
    correcao: { ler: 'nunca', abrir_destaque: 'nunca', ler_discursivas: 'nunca', corrigir_discursiva: 'nunca' },
    gabarito: { ler: 'nunca', corrigir: 'nunca' },
    contestacao: { ler: 'nunca', recusar: 'nunca' },
    desempenho_da_turma: { ler: 'nominal_auditado' },
    atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
    tutor: { enviar_mensagem: 'nunca', ler_conversa: 'nunca', ler_memoria: 'nunca' },
    sinal: { ler: 'nunca' },
    uso_do_tutor: { ler: 'nunca' },
    governanca: { ler_resumo: 'agregado', ler_funcoes: 'unidade', suspender_funcao: 'unidade', retomar_funcao: 'unidade', ler_consumo: 'agregado' },
    analista: { ler_resumo: 'agregado', gerar: 'unidade', ler_nominal: 'nominal_auditado' },
    privacidade_retencao: { ler: 'unidade' },
    privacidade_suboperadores: { ler: 'unidade' },
    privacidade_incidentes: { ler: 'unidade', confirmar: 'unidade' },
    privacidade_titulares: { buscar: 'unidade', previa: 'unidade' },
    privacidade_pedidos: { registrar: 'unidade', listar: 'unidade', ler: 'unidade', concluir: 'unidade', cancelar: 'unidade', corrigir_nome: 'unidade', arquivo: 'unidade' },
    meus_dados: { listar: 'nunca', baixar: 'nunca' },
  },
  professor: {
    sistema_contexto: { ler: 'proprio' },
    sistema_job_sintetico: { criar: 'unidade', ler: 'unidade' },
    eu: { ler: 'proprio', concluir_introducao: 'proprio' },
    sessao: { registrar_atividade: 'proprio', encerrar: 'proprio', trocar_escola: 'proprio' },
    escola_configuracao: { alterar: 'nunca' },
    ano_letivo: { ler: 'nunca', criar: 'nunca', abrir: 'nunca', encerrar: 'nunca' },
    serie: { ler: 'nunca', criar: 'nunca' },
    disciplina: { ler: 'nunca', criar: 'nunca', renomear: 'nunca', excluir: 'nunca' },
    turma: { ler: 'turma_vinculada', listar: 'nunca', criar: 'nunca', renomear: 'nunca', excluir: 'nunca' },
    aluno_da_turma: { ler: 'turma_vinculada' },
    lista_nome: { ler: 'nunca', previa: 'nunca', gravar: 'nunca', acrescentar: 'nunca', retirar: 'nunca' },
    acesso_turma: { gerar: 'turma_vinculada', ler: 'turma_vinculada', revogar: 'turma_vinculada' },
    reivindicacao: { ler: 'turma_vinculada', decidir: 'turma_vinculada' },
    minha_turma: { ler: 'nunca' },
    vinculo: { ler: 'nunca', criar: 'nunca', encerrar: 'nunca', ler_proprios: 'proprio', confirmar: 'proprio', contestar: 'proprio' },
    usuario_mfa: { redefinir: 'nunca' },
    senha_provisoria: { gerar: 'turma_vinculada' },
    professor: { listar: 'nunca', cadastrar: 'nunca', refazer_convite: 'nunca', revogar_convite: 'nunca', corrigir_email: 'nunca' },
    indicador_professor: { ler_agregado: 'nunca', ler_nominal: 'proprio' },
    material: { enviar: 'nunca', listar: 'turma_vinculada', ler: 'turma_vinculada', excluir: 'nunca', buscar: 'turma_vinculada', resumir: 'nunca', corrigir_classificacao: 'nunca', reclassificar: 'nunca' },
    habilidade_bncc: { listar: 'turma_vinculada' },
    licenca: { listar: 'nunca', registrar: 'nunca', alterar: 'nunca' },
    importacao_planilha: { previa: 'nunca', gravar: 'nunca', ler: 'nunca' },
    calendario: { ler: 'turma_vinculada' },
    grade: { ler: 'turma_vinculada' },
    aula: { ler: 'proprio', gravar: 'proprio' },
    time: { ler: 'unidade' },
    assistente: { ler_conversa: 'proprio', enviar_mensagem: 'proprio', listar_conversas: 'proprio', gerir_conversa: 'proprio' },
    execucao: { ler: 'proprio' },
    ferramenta: { gerar: 'turma_vinculada' },
    artefato: { listar: 'turma_vinculada', ler: 'turma_vinculada', renomear: 'turma_vinculada', exportar: 'turma_vinculada', adaptar: 'turma_vinculada', trocar_habilidade: 'turma_vinculada', escrever_a_mao: 'turma_vinculada', editar_discursivas: 'turma_vinculada' },
    entrega: { listar: 'turma_vinculada', decidir: 'turma_vinculada', aprovar_lote: 'turma_vinculada' },
    atividade_aplicada: { aplicar: 'turma_vinculada', listar: 'turma_vinculada', encerrar: 'turma_vinculada', janela: 'turma_vinculada', estender: 'turma_vinculada', acompanhar: 'turma_vinculada', segunda_chamada: 'turma_vinculada', imprimir: 'turma_vinculada', ler_folha: 'turma_vinculada', lancar: 'turma_vinculada', desfazer: 'turma_vinculada', ver_folhas: 'turma_vinculada' },
    minha_atividade: { listar: 'nunca', ler_prova: 'nunca', responder: 'nunca', enviar: 'nunca', ler_diagnostico: 'nunca', comecar: 'nunca', ler_tempo: 'nunca', registrar_saida: 'nunca', contestar: 'nunca', escrever_discursiva: 'nunca' },
    correcao: { ler: 'turma_vinculada', abrir_destaque: 'turma_vinculada', ler_discursivas: 'turma_vinculada', corrigir_discursiva: 'turma_vinculada' },
    gabarito: { ler: 'turma_vinculada', corrigir: 'turma_vinculada' },
    contestacao: { ler: 'turma_vinculada', recusar: 'turma_vinculada' },
    desempenho_da_turma: { ler: 'turma_vinculada' },
    atencao_na_turma: { ler: 'turma_vinculada', ler_ficha: 'turma_vinculada', ler_evolucao: 'turma_vinculada' },
    tutor: { enviar_mensagem: 'nunca', ler_conversa: 'nunca', ler_memoria: 'nunca' },
    sinal: { ler: 'turma_vinculada' },
    uso_do_tutor: { ler: 'turma_vinculada' },
    governanca: { ler_resumo: 'nunca', ler_funcoes: 'nunca', suspender_funcao: 'nunca', retomar_funcao: 'nunca', ler_consumo: 'nunca' },
    analista: { ler_resumo: 'nunca', gerar: 'nunca', ler_nominal: 'nunca' },
    privacidade_retencao: { ler: 'nunca' },
    privacidade_suboperadores: { ler: 'nunca' },
    privacidade_incidentes: { ler: 'nunca', confirmar: 'nunca' },
    privacidade_titulares: { buscar: 'nunca', previa: 'nunca' },
    privacidade_pedidos: { registrar: 'nunca', listar: 'nunca', ler: 'nunca', concluir: 'nunca', cancelar: 'nunca', corrigir_nome: 'nunca', arquivo: 'nunca' },
    meus_dados: { listar: 'proprio', baixar: 'proprio' },
  },
  aluno: {
    sistema_contexto: { ler: 'proprio' },
    sistema_job_sintetico: { criar: 'nunca', ler: 'nunca' },
    eu: { ler: 'proprio', concluir_introducao: 'proprio' },
    sessao: { registrar_atividade: 'proprio', encerrar: 'proprio', trocar_escola: 'nunca' },
    escola_configuracao: { alterar: 'nunca' },
    ano_letivo: { ler: 'nunca', criar: 'nunca', abrir: 'nunca', encerrar: 'nunca' },
    serie: { ler: 'nunca', criar: 'nunca' },
    disciplina: { ler: 'nunca', criar: 'nunca', renomear: 'nunca', excluir: 'nunca' },
    turma: { ler: 'nunca', listar: 'nunca', criar: 'nunca', renomear: 'nunca', excluir: 'nunca' },
    aluno_da_turma: { ler: 'nunca' },
    lista_nome: { ler: 'nunca', previa: 'nunca', gravar: 'nunca', acrescentar: 'nunca', retirar: 'nunca' },
    acesso_turma: { gerar: 'nunca', ler: 'nunca', revogar: 'nunca' },
    reivindicacao: { ler: 'nunca', decidir: 'nunca' },
    minha_turma: { ler: 'proprio' },
    vinculo: { ler: 'nunca', criar: 'nunca', encerrar: 'nunca', ler_proprios: 'nunca', confirmar: 'nunca', contestar: 'nunca' },
    usuario_mfa: { redefinir: 'nunca' },
    senha_provisoria: { gerar: 'nunca' },
    professor: { listar: 'nunca', cadastrar: 'nunca', refazer_convite: 'nunca', revogar_convite: 'nunca', corrigir_email: 'nunca' },
    indicador_professor: { ler_agregado: 'nunca', ler_nominal: 'nunca' },
    material: { enviar: 'nunca', listar: 'nunca', ler: 'nunca', excluir: 'nunca', buscar: 'nunca', resumir: 'nunca', corrigir_classificacao: 'nunca', reclassificar: 'nunca' },
    habilidade_bncc: { listar: 'nunca' },
    licenca: { listar: 'nunca', registrar: 'nunca', alterar: 'nunca' },
    importacao_planilha: { previa: 'nunca', gravar: 'nunca', ler: 'nunca' },
    calendario: { ler: 'nunca' },
    grade: { ler: 'nunca' },
    aula: { ler: 'nunca', gravar: 'nunca' },
    time: { ler: 'nunca' },
    assistente: { ler_conversa: 'nunca', enviar_mensagem: 'nunca', listar_conversas: 'nunca', gerir_conversa: 'nunca' },
    execucao: { ler: 'proprio' },
    ferramenta: { gerar: 'nunca' },
    artefato: { listar: 'nunca', ler: 'nunca', renomear: 'nunca', exportar: 'nunca', adaptar: 'nunca', trocar_habilidade: 'nunca', escrever_a_mao: 'nunca', editar_discursivas: 'nunca' },
    entrega: { listar: 'nunca', decidir: 'nunca', aprovar_lote: 'nunca' },
    atividade_aplicada: { aplicar: 'nunca', listar: 'nunca', encerrar: 'nunca', janela: 'nunca', estender: 'nunca', acompanhar: 'nunca', segunda_chamada: 'nunca', imprimir: 'nunca', ler_folha: 'nunca', lancar: 'nunca', desfazer: 'nunca', ver_folhas: 'nunca' },
    minha_atividade: { listar: 'proprio', ler_prova: 'proprio', responder: 'proprio', enviar: 'proprio', ler_diagnostico: 'proprio', comecar: 'proprio', ler_tempo: 'proprio', registrar_saida: 'proprio', contestar: 'proprio', escrever_discursiva: 'proprio' },
    correcao: { ler: 'nunca', abrir_destaque: 'nunca', ler_discursivas: 'nunca', corrigir_discursiva: 'nunca' },
    gabarito: { ler: 'nunca', corrigir: 'nunca' },
    contestacao: { ler: 'nunca', recusar: 'nunca' },
    desempenho_da_turma: { ler: 'nunca' },
    atencao_na_turma: { ler: 'nunca', ler_ficha: 'nunca', ler_evolucao: 'nunca' },
    tutor: { enviar_mensagem: 'proprio', ler_conversa: 'proprio', ler_memoria: 'proprio' },
    sinal: { ler: 'nunca' },
    uso_do_tutor: { ler: 'nunca' },
    governanca: { ler_resumo: 'nunca', ler_funcoes: 'nunca', suspender_funcao: 'nunca', retomar_funcao: 'nunca', ler_consumo: 'nunca' },
    analista: { ler_resumo: 'nunca', gerar: 'nunca', ler_nominal: 'nunca' },
    privacidade_retencao: { ler: 'nunca' },
    privacidade_suboperadores: { ler: 'nunca' },
    privacidade_incidentes: { ler: 'nunca', confirmar: 'nunca' },
    privacidade_titulares: { buscar: 'nunca', previa: 'nunca' },
    privacidade_pedidos: { registrar: 'nunca', listar: 'nunca', ler: 'nunca', concluir: 'nunca', cancelar: 'nunca', corrigir_nome: 'nunca', arquivo: 'nunca' },
    meus_dados: { listar: 'proprio', baixar: 'proprio' },
  },
}

/**
 * O alcance da célula. Recurso, ação ou papel fora da matriz dão `nunca`: o que ninguém declarou nasce
 * fechado, mesmo chegando por um texto que o tipo não pegou.
 */
export function alcanceDe(papel: string, recurso: string, acao: string): Alcance {
  if (!Object.hasOwn(MATRIZ, papel)) return 'nunca'
  const celulas: Readonly<Record<string, Readonly<Record<string, Alcance>>>> = MATRIZ[papel as Papel]
  if (!Object.hasOwn(celulas, recurso)) return 'nunca'
  const doRecurso = celulas[recurso] ?? {}
  return Object.hasOwn(doRecurso, acao) ? (doRecurso[acao] ?? 'nunca') : 'nunca'
}
