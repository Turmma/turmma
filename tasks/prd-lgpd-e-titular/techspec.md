# Tech Spec — LGPD e titular

**PRD:** `tasks/prd-lgpd-e-titular/prd.md`
**Status:** implementada em 11/10/2026 (aprovada na revisão da spec, rodada 6, 05/10/2026)

> **Teto de 2.000 palavras excedido, com aceite do Joaquim (05/10/2026): ~3.700 aceitas; as rodadas 2 a 5 da revisão
> levaram a ~4.800, à espera de confirmação.** São três fatias independentes num documento
> só, e a rodada 1 da revisão exigiu por escrito a classificação de toda tabela, as exceções de escopo e as travas.
> Os cenários de teste ficam em `cenarios.md`. Cada tarefa lê só a seção dela.

## 1. Resumo da abordagem

1. **Retenção.** Um catálogo de categorias em código guarda o padrão, o piso, o teto e a âncora de cada prazo, e a
   `retencao_escola` guarda só o ajuste da escola. Toda noite, uma rotina abre um job **por escola**, no contexto
   dela: ele apaga ou anonimiza o que venceu e enfileira, uma vez, as eliminações cujo prazo chegou.
2. **Suboperador e incidente.** Ficam em tabelas da operação, escritas por `ops:*`. A escola lê pela ligação com ela,
   e o incidente tem os números e os textos por escola.
3. **Pedido do titular.** A API registra o pedido e enfileira. O worker monta o JSON no storage privado e elimina. Para
   isso, o `CicloDeVidaService` sai de `apps/api` e vai para `packages/nucleo`.

Nada aqui usa IA.

## 2. Módulos afetados

| Módulo | Novo ou alterado | O quê |
|---|---|---|
| `packages/shared/src/privacidade` | novo | catálogo, classificação das tabelas, contratos, erros (`RETENCAO_FORA_DO_LIMITE`, `PEDIDO_EM_ESTADO_INVALIDO`, `ACESSO_SUSPENSO`) |
| `packages/nucleo/src/ciclo-de-vida` | movido de `apps/api/src/sessao` | `CicloDeVidaService`, repositórios e testes; a `ContaGlobalRepository` com os `@SemEscopo` da conta (seção 6). Na tarefa 1.0: os três métodos que o serviço chamava em repositórios da API (`TurmaRepository.travarContraOGerarDoProfessor`, `EscritaDeSessaoRepository.encerrarDoUsuario`, agora `encerrarSessoesDoUsuario`, e `AcessoDaTurmaRepository.revogarDeQuemSaiu`) vieram para o `CicloDeVidaRepository` sem mudar a instrução, e o `VinculoService.encerrar` usa a revogação daqui; a API importa pelos subcaminhos `@educa/nucleo/ciclo-de-vida` e `@educa/nucleo/conta-global`. `desativar` e `eliminar` recebem a transação de quem chama como terceiro argumento, sem ponto de salvamento. Os testes de integração continuam em `apps/api/test`, porque provam o efeito pela API; só a importação mudou |
| `packages/nucleo/src/retencao` | alterado | `ExpurgoDaEscolaRepository`, `RetencaoDaEscolaRepository` (escopo do contexto) |
| `packages/nucleo/src/rotina` | novo | `EscolasDaRotinaRepository` |
| `packages/nucleo/src/titular` | novo | `LeituraDoTitular`, `TrocaDeNome`, `Compartilhamento`, porta `ArmazemDeArquivos` (S3 e falso) |
| `packages/nucleo/src/config` e `ia` | alterado | `IA_PROVEDOR_ID` e o caminho até `consumo_ia.provedor` (seção 3) |
| `apps/api/src/privacidade` | novo | rotas da seção 4 |
| `apps/api/src/sessao` | alterado | a guarda recusa `eliminacao_agendada_em` com 401; logins e renovação, com `ACESSO_SUSPENSO` depois da credencial |
| `apps/api/src/ops` | alterado | `ops:retencao`, `ops:suboperador`, `ops:incidente`, `ops:privacidade`, a `OperacaoPrivacidadeRepository` (escreve) e a `ContagensDePrivacidadeRepository` (as contagens do `ops:privacidade`, tarefa 19.0) |
| `apps/worker` | alterado | processadores e agendamento da seção 5 |
| `apps/web` | alterado | seção 9 |
| `docs/` | alterado | `lgpd.md` (na tarefa da migration); `modelo-de-dados.md` (exceções); `arquitetura.md`; `interface.md` (Privacidade); `runbook.md` |

## 3. Modelo de dados

**Catálogo** (`CATEGORIAS_DE_RETENCAO`), em meses. Os valores foram aprovados pelo Joaquim em 05/10/2026.

| Categoria | O expurgo | Conta de | Padrão | Piso | Teto |
|---|---|---|---|---|---|
| `conversa_tutor` | apaga `mensagem_tutor` | mensagem | 12 | 6 | 24 |
| `sinal_tutor` | apaga `sinal_tutor` | sinal | 12 | 6 | 24 |
| `conversa_professor` | apaga `mensagem_agente`; a `thread_agente` vazia sai | mensagem | 12 | 3 | 24 |
| `execucao_agente` | `entrada = {tarefa}`, `solicitada_por` nulo, `anonimizada_em`; mantém `resultado`, `erro` e a linha | criação | 12 | 3 | 24 |
| `texto_do_modelo` | anula `consumo_ia.entrada` e `saida` | `em` | 12 | 1 | 12 |
| `consumo_por_aluno` | anula `consumo_ia.aluno_id` e anonimiza a execução do Tutor (tarefa 4.0) | `em` (a execução, a criação) | 12 | 3 | 24 |
| `trabalho_do_aluno` | apaga `tentativa_atividade` (resposta e correção em cascata) | `fim` do ano com `situacao = encerrado` | 12 | 6 | 60 |
| `reivindicacao_decidida` | apaga | decisão (solicitação, no `encerrada`) | 60 | 12 | 60 |
| `autoria_de_artefato` | anula `artefato.criado_por` | `fim` do ano encerrado | 60 | 12 | 60 |
| `material_excluido` | apaga a linha | `excluido_em` | 60 | 12 | 60 |
| `vinculo_encerrado` | apaga o vínculo encerrado | fim do vínculo | 60 | 12 | 60 |
| `pessoa_desativada` | elimina pelo ciclo de vida; pula quem tem pedido `agendado` | `desativado_em` | 60 | 12 | 60 |

**Travas entre categorias.** O prazo efetivo de `execucao_agente` e de `texto_do_modelo` é o menor entre o deles e o de
`conversa_professor`, e o de `consumo_por_aluno` é o menor entre o dele e o de `conversa_tutor`. Um ajuste que
desrespeite isso dá `RETENCAO_FORA_DO_LIMITE`. A execução do Tutor, que tem o aluno em `solicitada_por` e a que o consumo
dele aponta, perde o aluno no menor entre o prazo de `execucao_agente` e o de `consumo_por_aluno` (tarefa 4.0).

**Classificação de toda tabela** (`CLASSIFICACAO_DAS_TABELAS`), conferida contra as migrations por um teste de
arquitetura:

| Classe | Tabelas |
|---|---|
| categoria acima | as doze linhas acima, mais `resposta_atividade`, `correcao` e `thread_agente` (cascata ou vazio) |
| prazo fixo, com quem aplica | `registro_acesso`, `sessao`, `convite`, `acesso_turma`: `sistema.expurgar-acesso`. `conta`, `codigo_recuperacao`: limpeza da conta (F1). `credencial_matricula`, `conta_externa`: desativação e eliminação. `lista_nome`: virada do ano (A1) e eliminação. `operador`, `convite_operador`, `sessao_operador`, `acesso_operacao`, `codigo_recuperacao_operador`: A0 e `sistema.expurgar-acesso`. `job_registro`: 7 dias (F0). `auditoria`, `auditoria_operacao`, `entrega`, `validacao_do_lote`, `suspensao_de_funcao`, `atividade_aplicada`, `pedido_titular`: vigência + 5 anos, no fim de contrato (F12). `arquivo_titular`: 7 dias, no prazo fixo `arquivo_do_titular` (tarefa 13.0: o décimo de `PRAZOS_FIXOS`). `incidente` e `incidente_escola`: 5 anos do registro, no prazo fixo `registro_de_incidente` (tarefa 9.0: o nono de `PRAZOS_FIXOS`, com texto próprio na tela de Retenção, porque "enquanto durar o contrato, e mais 5 anos" do `registro_de_decisao` não descreve o incidente), aplicado pelo `sistema.expurgar-acesso`, fora do arquivo do titular (quem confirma é coordenação). `expurgo_execucao`: 5 anos (tarefa 3.0: no grupo `registro_de_decisao` de `PRAZOS_FIXOS`, que são dez e fechados; quem aplica é o expurgo da escola, no fim de cada noite: tarefa 5.0) |
| sem pessoa | `rede`, `escola`, `ano_letivo`, `serie`, `disciplina`, `turma`, `provedor_escola`, `configuracao_operacional_escola`, `uso_infra_diario`, `trecho`, `resumo_do_analista`, `retencao_escola`, `suboperador`, `suboperador_escola` |

Também `usuario` ativo e `material` vigente ficam enquanto existem; saem pela eliminação e pelas duas categorias acima.

Na tarefa 2.0 a classificação traz só as tabelas que já existem: o teste a confere contra as migrations nos dois
sentidos, e cada tabela nova (as desta seção) entra na lista, e as colunas dela em `COLUNAS_FORA_DO_ARQUIVO`, na tarefa
da migration dela. Os prazos fixos são dez grupos (`PRAZOS_FIXOS`: registro de acesso, sessão, convite e acesso da
turma, credencial, lista de nomes, registro de decisão, tarefa em segundo plano, equipe Turmma, registro de incidente
e arquivo do titular; eram nove até a tarefa 13.0, que trouxe o último com a tabela dele), e a tela de Retenção mostra
os dez.

Cada tabela da classificação diz se **entra no arquivo do titular** e por qual coluna se liga a ele. Entram: `usuario`,
`credencial_matricula` (só a matrícula), `conta` (só o e-mail, nas duas versões), `conta_externa` (só o provedor),
`vinculo`, `lista_nome`, `reivindicacao`, `sessao` e `registro_acesso` (datas e IP), as tabelas do Tutor, do trabalho
do aluno, das execuções e do consumo, `artefato` (título; nunca o conteúdo de artefato aplicado, que tem gabarito),
`entrega`, `atividade_aplicada`, `validacao_do_lote`, `material`, `suspensao_de_funcao` e a `auditoria` em que ele é
autor. **Colunas que nunca entram**, em nenhuma versão (`COLUNAS_FORA_DO_ARQUIVO`): todo hash de senha, de token e de
cookie, o segredo do segundo fator, os códigos de recuperação, `chave_envio`, `chave_objeto` e o `sub` da conta
externa.

**Migrations de expansão**, uma por tarefa a partir da 0024, na ordem do `tasks.md` (o bloco abaixo é o conjunto):

```
retencao_escola     escola_id*, categoria* (PK), meses*, referencia_contrato* (inteiro > 0: o número do contrato, tarefa 2.0),
                    alterada_em*, alterada_por*
pedido_titular      id uuid, escola_id*, titular_id* (sem FK; gatilho confere na inserção, e escola_id e titular_id
                    imutáveis), papel_titular*, tipo*, solicitante* (titular|responsavel_legal), chegou_em* (date,
                    não futura), estado* (recebido|em_preparacao|pronto|agendado|concluido|cancelado), eliminar_em?,
                    eliminacao_enfileirada_em?, compartilhamento* jsonb, nome_trocado?, homonimo?, registrado_por*,
                    registrado_em*, concluido_*?, cancelado_*?, chave_envio*
arquivo_titular     id uuid, escola_id*, pedido_id*, versao* (completa|coordenacao), chave_objeto*, bytes*, pronto_em*,
                    expira_em*, apagado_em?
suboperador         id uuid, chave*, nome*, finalidade*, categorias*, pais*, contrato*, veda_treinamento*,
                    alcance* (todas|lista), inicio*, fim?, registrado_por*   (chave única onde fim is null; tarefa 8.0: a
                    chave tem o formato do `IA_PROVEDOR_ID`, `categorias` é a lista fechada de oito de `@educa/shared`, `pais`
                    é o código ISO de duas letras, `contrato` é um código curto e nunca texto)
suboperador_escola  suboperador_id*, escola_id*, inicio*, fim?   (tarefa 8.0: chave primária `(escola_id, suboperador_id)`,
                    índice por `suboperador_id`)
incidente           id uuid, conhecido_em*, registrado_por*, registrado_em*   (tarefa 9.0: `conhecido_em <= registrado_em`;
                    `registrado_por` é o apelido do operador; sem `escola_id`)
incidente_escola    incidente_id*, escola_id*, circunstancias* (≤1000), categorias* (lista fechada),
                    titulares_estimados*, risco* (baixo|relevante|alto), contencao* (≤1000), correcao* (≤1000),
                    avisado_em*, confirmado_em?, confirmado_por?   (tarefa 9.0, migration 0031: `id uuid` próprio, o que a escola
                    vê e confirma, e único `(escola_id, incidente_id)`; `incidente_id` com `on delete cascade`; `confirmado_por` por FK
                    composta com a escola, `on delete set null ("confirmado_por")`, e só existe com `confirmado_em`; 0 a 100 milhões
                    de titulares; os três textos de 1 a 1.000 caracteres; `avisado_em` é o `now()` do registro)
expurgo_execucao    id uuid, escola_id*, categoria*, linhas*, concluida* (`true` só quando a categoria terminou; `false` quando parou pela janela), em*
execucao_agente     + anonimizada_em?
usuario             + eliminacao_agendada_em?
escola              + criada_em*  (correção da 8.0: `default now()`; nas que já existem, o `em` da auditoria
                    `escola.criada`. Seção 6, "A vigência nunca é anterior à escola")
consumo_ia          + provedor?  check (provedor is null or envio_externo), que o código anterior cumpre
job_registro        + chave_idempotencia?  único parcial (escola_id, tipo, chave_idempotencia) onde não nula e o
                    estado não é concluido nem falhou; check (chave_idempotencia is null or escola_id is not null)
arquivo_titular     único (escola_id, pedido_id, versao)
auditoria           tarefa 8.0: `auditoria_escola_ou_operacao_global` no lugar de `auditoria_escola_ou_rede_pelo_operador`:
                    sem escola, além da rede criada, só o `suboperador` cadastrado ou encerrado, sempre por operador (migration
                    0029, mais larga que o check anterior, então compatível com o código anterior).
auditoria           check: `autor_operador = 'rotina'` só com `usuario.eliminado`, `acesso_turma.revogado`,
                    `titular.nome_trocado` e `pedido.concluido` (NOT VALID, depois VALIDATE). O apelido `rotina` fica
                    reservado na criação de operador
```

**`consumo_ia.provedor`.**
- `IA_PROVEDOR_ID` entra no `esquemaAmbienteDeIa`, com formato `^[a-z][a-z0-9_-]{1,39}$`, e é obrigatória com
  `openai_compat` sem processamento local. Sem ela, a subida é recusada.
- A porta tipa os dois juntos, `{ envioExterno: true; provedorId: string } | { envioExterno: false; provedorId: null }`,
  e o valor passa por `MedicaoDaGeracao`, `ConsumoDeIa` e `ConsumoRepository`. A reserva futura terá o próprio id. A
  `suboperador.chave` tem o mesmo formato.
- Vazio, falso, local e `regra_fixa` gravam nulo. A gravação do consumo nunca falha por causa dessa coluna.
- Tarefa 7.0, como ficou no código:
  - o par é `EnvioDaChamada` (`ia/porta.ts`), e `MedicaoDaGeracao` e `ConsumoDeIa` passaram a ser o tipo de dados
    **intersectado** com ele (uma interface não estende união). O adaptador deixou de ter `envioExterno` e passou a ter
    `envio: EnvioDaChamada`, porque uma classe não implementa união: o `ProvedorDeIa` espalha `adaptador.envio` na medição
    quando alguma chamada saiu (`tentativas > 0`) e `SEM_ENVIO_EXTERNO` quando não saiu, e é só isso que deixa a regra
    fixa (zero tentativas) e a falha antes da chamada sem provedor;
  - `ConfiguracaoDoModelo.provedorId` é opcional no tipo, porque a obrigação mora no esquema da subida; o construtor do
    `AdaptadorOpenAICompat` repete a exigência (`ConfiguracaoInvalida(['IA_PROVEDOR_ID'])`) para quem monta a configuração
    à mão. Com `LLM_PROCESSAMENTO_LOCAL=true` o id é dispensado e, se vier, o adaptador o ignora;
  - o fixture `AdaptadorRoteirizado` externo leva o id `provedor-roteirizado` (`PROVEDOR_ROTEIRIZADO`);
  - a migration é a `0028_consumo_ia_provedor`: a coluna e o check, validado na própria migration (toda linha existente
    tem `provedor` nulo; ainda não há staging). O `compose.yml` passa `IA_PROVEDOR_ID` às APIs como valor obrigatório (`${IA_PROVEDOR_ID:?…}`; o padrão vazio `:-` é proibido por `tools/ci/ambiente.test.ts`); o `.env.example` traz o placeholder `provedor-de-exemplo`, que a subida recusa fora de `AMBIENTE=local` quando há envio externo.
- **A contração fica fora do F3.** O `migrar` aplica toda migration pendente antes de as instâncias subirem, então um
  check que exige `provedor` no mesmo release quebraria o rollback. A exigência vai numa migration de um release
  **posterior** ao que leva o código do F3: o check `not envio_externo or provedor is not null or em < '<corte>'`, em
  arquivo próprio, `NOT VALID` e depois `VALIDATE`. O `<corte>` é o instante, tirado do registro do deploy, a partir do
  qual todas as instâncias rodam o código do F3. O runbook diz, num comando, que voltar o código para antes do F3 com
  essa contração aplicada exige antes o `drop constraint` dela. Até lá, quem garante é o tipo da porta. A contração
  entra no `TODO.md` quando o Joaquim propagar o recorte.

## 4. API

O escopo é a escola do token. `/v1/privacidade/*` é da coordenação, com MFA; `/v1/meus-dados` é do aluno e do
professor.

| Rota | Detalhe |
|---|---|
| `GET retencao` | categorias e prazos fixos: descrição comum, de quando conta, meses (o efetivo, com a trava), origem (`padrao` ou `ajustada`) e a categoria que a encurtou, se houver; sem quem ajustou nem o contrato |
| `GET suboperadores` | pelo `SuboperadorDaEscolaRepository` (seção 6); nome, finalidade, país, categorias, veda treinamento, vigência |
| `GET incidentes` · `POST incidentes/:id/confirmar` | DTO só da linha da escola: `id` (o da seção, tarefa 9.0), `conhecidoEm`, `circunstancias`, `categorias`, `titularesEstimados`, `risco`, `contencao`, `correcao`, `avisadoEm`, `confirmadoEm` e o texto fixo do prazo legal da escola; confirmar é `update … where confirmado_em is null`, 204 |
| `POST titulares/busca` | `{ termo }` com 3 letras ou mais, contadas depois de `comEspacosSimples` (o termo só de espaços ou controles é recusado); o termo casa o nome pela leitura do `nomeComparavel` (acento em NFC ou NFD, apóstrofo e hífen numa grafia só, espaços e controles seguidos como um, sem caixa), a mesma do homônimo; até 20 resultados: id, nome, papel, matrícula, turma do ano (aluno) ou disciplinas e turmas desta escola (professor), estado. Audita `titular.buscado` com os ids e a finalidade fixa, nunca o termo |
| `GET titulares/:id/previa` | aluno: contagem por categoria e `homonimo` (a mesma regra da troca de nome). Professor: só as categorias de cadastro e vínculo; as de uso da IA não aparecem, e a resposta é igual para quem usou e quem não usou (D64). Sem compartilhamento. Audita `titular.previa_lida` |
| `POST pedidos` | `titularId`, `tipo`, `solicitante`, `chegouEm`, `chaveEnvio` |
| `GET pedidos` · `GET pedidos/:id` | página de 50, a chegada mais recente primeiro e o id no empate (o cursor `pagina` é o id do último item, e o de outra escola, o que não existe ou o do pedido sobre a própria pessoa de quem lê devolve a página vazia); nome e turma enquanto o titular existe, "Titular eliminado" depois. A lista audita `pedidos.listados` com os ids da página; o detalhe traz o compartilhamento salvo, `nomeTrocado` e `homonimo`, e audita `pedido.lido`. Finalidade fixa nas duas |
| `POST pedidos/:id/cancelar` · `concluir` · `corrigir-nome` | cancelar só `agendado`; concluir acesso, portabilidade, compartilhamento e correção; corrigir nome com `{ nome }` (1 a 200 caracteres, erro tipado) só em pedido de correção `recebido` ou `pronto`, auditado com ids; o arquivo já gerado não é refeito |
| `POST pedidos/:id/arquivo` | `{ finalidade }`: URL de 5 min da versão `coordenacao`, auditada (`titular.arquivo_baixado`); resposta com `no-store` |
| `GET /v1/meus-dados` · `POST …/:id/baixar` | os pedidos do próprio usuário nesta escola, com estado, contagem por categoria e validade do arquivo; URL de 5 min |

- **Mesmo que inexistente** (`NAO_ENCONTRADO`): titular, pedido, arquivo e incidente de outra escola ou de outra
  pessoa, a versão `coordenacao` quando ela não existe, e o pedido sobre si mesmo (mesma `conta_id`, não só o mesmo
  id). O corpo e o status são os do id inexistente.
- **Conta ativa** é por escola: um usuário desta escola sem `desativado_em` nem `eliminacao_agendada_em`.
- **Aluno só na lista de nomes.** A busca não o acha, e a tela de Privacidade explica o caminho da A1. O acesso é a
  leitura auditada da lista (`turma.lista_lida`). A correção é retirar o nome livre e acrescentar de novo. Com
  reivindicação pendente, a coordenação primeiro a decide (`decidida_como = coordenacao`) e depois retira. Nada disso
  é código novo.
- **Login suspenso.** O `ACESSO_SUSPENSO` só sai depois de a credencial ser conferida (senha certa, ou token válido da
  conta Google ou Microsoft), pelo mesmo caminho de tempo e de contador. Com senha errada, a resposta é igual à da
  matrícula inexistente. No login por e-mail e no seletor, a escola com eliminação agendada não aparece.

**Tarefa 11.0, como ficou no código.**

- **Migration `0032_pedido_titular`.** A tabela é a do bloco da seção 3, com as decisões que o texto não fechava:
  - `titular_id` e `registrado_por` **sem FK**, como o autor da auditoria (0013), e conferidos na inserção pelos
    gatilhos `pedido_titular_titular_da_escola` e `pedido_titular_registrado_por_da_escola`, que reaproveitam o
    `exigir_usuario_da_escola` dela: o erro é o da FK, com o nome da restrição, e a eliminação da pessoa não apaga o
    pedido, que fica pela retenção legal com os ids;
  - `escola_id` e `titular_id` são **imutáveis**, pelo gatilho `pedido_titular_imutavel`, que recusa o `update` como
    um check (23514) com o nome da restrição;
  - `chegou_em` é `date`, com o check `pedido_titular_chegou_em_nao_futura` (o `current_date` do banco); o código
    recusa antes, com `ENTRADA_INVALIDA`. Os outros checks — `papel_titular`, `tipo`, `solicitante`, `estado`, a
    conclusão e o cancelamento com data e autor juntos, e o enfileiramento só depois do agendamento — e o único
    `(escola_id, chave_envio)` são a segunda camada, provados por inserção crua no teste. Índices: `(escola_id, id)`
    para a página, `(escola_id, titular_id)` para os pedidos da pessoa, e o parcial dos `agendados` para o job da
    eliminação (15.0);
  - `papel_titular` é `aluno` ou `professor`, como a RF10 ("o pedido de aluno ou professor da escola"). **O caso da
    PRD, seção 7 ("a única coordenadora quer a própria eliminação") não cabe nesta lista**: ele pede um pedido cujo
    titular é um coordenador, que a RF10 e a prévia abaixo não prevêem. Fica para a tarefa da eliminação decidir, com
    a migration que ampliar o check se precisar;
  - `CLASSIFICACAO_DAS_TABELAS` a coloca em `registro_de_decisao` (vigência + 5 anos, no fim de contrato), entra no
    arquivo por `titular_id` e `registrado_por`, e a `chave_envio` entra em `COLUNAS_FORA_DO_ARQUIVO`.
- **Prévia (D64).** A resposta é uma união discriminada por `papel`:
  - **aluno:** `categorias: [{ categoria, quantidade }]`, com a contagem de cada categoria de retenção que tem linha
    ligada a ele, na ordem do catálogo e só as com linha, mais `homonimo`;
  - **professor:** `categorias: [categoria]` **sem contagem e sem período**, só `pessoa_desativada` e
    `vinculo_encerrado` (as de cadastro e vínculo). As de uso da IA não aparecem, e a resposta é igual para quem usou
    e para quem não usou (D64). O compartilhamento nunca vem na prévia, só no detalhe do pedido registrado;
  - a contagem é das **linhas que o arquivo do titular leva** (a ligação de `CLASSIFICACAO_DAS_TABELAS`), agrupadas
    pela categoria da tabela: um vínculo em curso conta em `vinculo_encerrado`, que é a categoria da tabela dele;
  - `homonimo` é a mesma regra da etapa 2 da eliminação (15.0): outro aluno ativo com o mesmo nome completo nesta
    escola, ou nome livre igual na lista, sem identificar o outro. A marca fica no registro e volta no detalhe.
- **Rotas.** Sob `/v1/privacidade`, todas com `Cache-Control: no-store` e célula própria da matriz
  (`privacidade_titulares: buscar, previa`; `privacidade_pedidos: registrar, listar, ler, concluir, corrigir_nome`),
  só da coordenação. `POST titulares/busca` responde 200, leva o termo no corpo e o balde próprio
  `rl:busca-titular` (`LIMITE_DA_BUSCA_DE_TITULARES_POR_MINUTO = 30`, em `@educa/shared`), **além** do balde do F0,
  que continua valendo; `POST pedidos` responde 201, e `concluir` e `corrigir-nome`, 204.
- **Estados.** O `POST pedidos` nasce `recebido`, com a foto do compartilhamento calculada no registro (12.0). `concluir`
  aceita `recebido`, `em_preparacao` e `pronto` nos tipos acesso, portabilidade, compartilhamento e correção — a
  eliminação conclui pelo job (15.0) — e `corrigir-nome` só em correção `recebido` ou `pronto`; fora daí,
  `PEDIDO_EM_ESTADO_INVALIDO` (409). As duas decisões moram no `where` do `update`, que também decide o clique duplo:
  só a chamada que mudou audita.
- **Sobre si mesmo.** O pedido cujo titular é a própria pessoa de quem pediu (mesma `conta_id`, não só o mesmo id)
  responde `NAO_ENCONTRADO` em toda rota que o alcança **e não aparece na lista**.
- **A chave de envio é de quem registrou.** A chave repetida só devolve o pedido quando ele é do **mesmo**
  `registrado_por` de quem pede **e** tem o mesmo titular, tipo, solicitante e chegada do corpo: é o reenvio. Em
  qualquer outro caso (a chave de outra coordenação, ou a mesma chave com um desses quatro campos diferente) a resposta
  é `NAO_ENCONTRADO`, sem gravar nem auditar nada, e o pedido gravado não é devolvido (regra 10, itens 4 e 6; regra 20,
  itens 5 e 6). É `NAO_ENCONTRADO` também para a chave da própria pessoa com outro conteúdo, e não o `CONFLITO` da
  execução de agente: uma resposta só para todo caso em que a chave não devolve este pedido. A tela (16.0) sorteia a
  chave por diálogo de confirmação, que tem conteúdo fixo; a chave repetida com outro conteúdo é defeito da tela, e não
  um fluxo.
- **O `corrigir-nome` em clique duplo** aplica o mesmo nome e audita duas vezes; o nome final é o mesmo e o desenho
  aceita isso.
- **O "hoje" do `chegouEm`** é o dia de São Paulo (`diaDeUso`); o check `pedido_titular_chegou_em_nao_futura` usa o
  `current_date` da sessão e é só a segunda camada, mais frouxa.
- **Auditoria.** Sete ações novas: `titular.buscado` e `pedidos.listados` (entidade `escola`, que é o alcance da
  leitura, com `depois.ids`), `titular.previa_lida` (entidade `titular`) e `pedido.lido`, `pedido.registrado`,
  `pedido.concluido` e `pedido.nome_corrigido` (entidade `pedido_titular`). As quatro leituras levam a finalidade fixa
  `atender_o_pedido_do_titular`; o registro, a conclusão e a correção de nome levam ids, estado e datas — **nunca o
  nome, nem o anterior nem o novo, e nunca o termo da busca**, que também não vai a log (RF17). O harness de captura
  do log e das respostas é `apps/api/test/captura-de-dado-pessoal.ts`, que a 13.0 reusa para a URL assinada.

## 5. Fluxo

**Expurgo.**
- `sistema.expurgar-dado-pessoal` roda à 1h, na fila de lote, e lista as escolas.
- No contexto de cada escola, ele grava um `retencao.expurgar-escola` não urgente pelo `Enfileirador`, que passa a
  aceitar `chaveIdempotencia` (`on conflict` com o predicado do índice parcial, `do nothing`; na colisão, devolve o id
  do job que já existe, ou nulo se ele terminou nesse intervalo, e quem chama trata os dois como "já enfileirado"), com
  a chave "escola + data local". Um segundo job depois de o primeiro terminar é inofensivo, porque o expurgo é idempotente.
  Rodar duas vezes na mesma
  noite não cria dois jobs.
- O job da escola, primeiro:
  - num `update … set eliminacao_enfileirada_em = now() where estado = 'agendado' and eliminar_em <= now() and
    (eliminacao_enfileirada_em is null or eliminacao_enfileirada_em < now() - interval '20 hours') returning id`,
    enfileira um `titular.eliminar` por pedido, na mesma transação;
  - remove do storage os objetos dos `arquivo_titular` vencidos ou com `apagado_em`, e só então a linha.
- Depois percorre as categorias com o prazo efetivo, em lotes de 5.000 (`for update skip locked`, ou `for no key update
  skip locked` nas de anonimização, uma transação por lote), e grava `expurgo_execucao`. **A cada lote** confere a janela
  letiva: se ela abriu, para; o resto sai na noite seguinte, que começa pela categoria que ficou pendente; o alerta de
  duas noites pega a repetição.
- Tarefa 3.0, como ficou no código:
  - a categoria pendente é a da última linha de `expurgo_execucao` da escola (por `em`, e pelo id no empate), se ela ficou
    `false`; a noite começa por ela e dá a volta no catálogo (`ordemDaNoite`), então toda noite completa tem uma linha
    `true` de cada categoria;
  - `em` é o relógio do job, e o corte é contado de um `agora` lido no começo; a janela, do relógio a cada lote, com o
    horário letivo da escola (`configuracao_operacional_escola`, ou o padrão `JANELA_LETIVA_*`, que o worker-lote passa a
    ler, como o despachante);
  - a `thread_agente` vazia sai **só se foi criada antes do corte**: a thread que o professor acabou de abrir, ainda sem
    mensagem, fica. Sai em duas instruções numa transação (trava as candidatas com `skip locked` e reconfere que estão
    vazias antes do delete), para uma mensagem confirmada entre a visão da primeira instrução e a trava não sair em
    cascata; `linhas` da conversa do professor soma as mensagens e as threads;
  - o `Enfileirador.enfileirarUmaVez` devolve `{ situacao: 'enfileirado', id }` ou `{ situacao: 'ja_enfileirado', id }`, com
    `id` nulo quando o job da chave terminou entre a colisão e a leitura: é o "id ou nulo" desta seção, com o "já
    enfileirado" dito no tipo;
  - o log leva a categoria sob `tipo` (a guarda de log não aceita `categoria` como chave operacional) e só contagens.
- Tarefa 4.0, como ficou no código:
  - as quatro categorias de anonimização entram em `CATEGORIAS_DO_EXPURGO` depois das três que apagam, na ordem do
    catálogo, e o método do lote passa a se chamar `expurgarLote(alvo, prazo, limite)`, com `prazo = { agora, meses,
    fuso }` (apaga ou anonimiza, como o alvo diz). Os alvos são `execucao_agente`, `consumo_ia_texto`,
    `consumo_ia_aluno`, `execucao_agente_do_tutor` e `artefato_autoria`;
  - o consumo por aluno anonimiza também a execução do Tutor (`execucao_agente_do_tutor`, só `funcao =
    'tutor_com_o_aluno'`, pelo índice parcial dela): o consumo do Tutor aponta para ela, e ela tem o aluno; a contagem da
    categoria soma consumos e execuções (correção exigida pelo `privacy-guardian`). O filtro é a função: hoje o Tutor é a
    única que o aluno pede (o check `execucao_agente_tarefa_da_funcao` só tem `turno_do_tutor` nela); uma função nova pedida
    pelo aluno entra neste filtro e no índice dele. O `resultado` da execução do Tutor anonimizada continua com ids de
    `mensagem_tutor`; isso não traz o aluno de volta só porque a trava `consumo_por_aluno ≤ conversa_tutor` faz a mensagem
    sair antes, e afrouxar a trava exige rever isto;
  - cada lote lê só as linhas que ainda têm pessoa (`anonimizada_em is null`, `entrada is not null or saida is not null`,
    `aluno_id is not null`, `criado_por is not null`), pelo índice parcial da 0026, e trava com **`for no key update skip
    locked`**, e não `for update`: o update não muda coluna de índice único, então a conferência de FK de quem grava uma
    mensagem, um consumo ou uma entrega apontando para a linha não segura o lote, nem o lote a pula;
  - `anonimizada_em` recebe o `agora` do job, como o `em` de `expurgo_execucao`;
  - na autoria, sai o artefato cujo ano está `encerrado` e cujo `fim`, somado o prazo, é anterior ao dia de `agora` no
    fuso da escola (o do horário letivo, que o job passa ao lote em `PrazoDoLote`; o dia de UTC já virou às 21h de São
    Paulo, e o job segurado pela janela pode rodar a essa hora); o lote trava só o artefato (`of a`); sem `order by`,
    porque a idade é a do ano;
  - são **sete** as FKs que apontam para `execucao_agente` (a 0023 trocou as de seis tabelas pela versão com o ano, e a de
    `consumo_ia` ficou sem ano), e não oito: o teste lê a lista de `pg_constraint`.
- Tarefa 5.0, como ficou no código:
  - com ela, `CATEGORIAS_DO_EXPURGO` é o catálogo inteiro (as doze, na ordem de `CHAVES_DE_RETENCAO`) e a lista de pendentes de
    tarefa deixa de existir: o teste de unidade confere a igualdade. Os alvos novos são `tentativa_atividade`,
    `reivindicacao`, `material`, `vinculo` e `usuario`;
  - **trabalho do aluno:** apaga a `tentativa_atividade` do ano `encerrado` cujo `fim`, somado o prazo, é anterior ao dia de
    `agora` no fuso da escola, com a mesma regra da autoria (`ANO_ENCERRADO_ALEM_DO_PRAZO`, um fragmento só para os dois).
    Trava só a tentativa (`for update of t skip locked`); a resposta e a correção saem em cascata, e a atividade aplicada e o
    lote de correção ficam. O lote de 5.000 tentativas com 20 respostas e a correção cada (100.000 respostas) levou 78 ms no
    compose de teste, contra os 2 s do `statement_timeout`: o lote fica no tamanho do job;
  - **reivindicação:** apaga a que não está `pendente`, contada de `coalesce(decidida_em, solicitada_em)`, porque o
    `encerrada` que a virada do ano gera não tem decisão. Qualquer decisor conta; o `pendente` nunca sai;
  - **material:** apaga o `excluido_em` além do prazo que nenhuma `mensagem_tutor` nem `sinal_tutor` cita (as duas FKs para o
    material não têm ação, e a conversa pode viver mais que o material: piso do material 12 meses, teto da conversa 24). O
    material citado sai na noite em que a conversa sai, porque a conversa vem antes na ordem do catálogo. Os trechos saem em
    cascata;
  - **vínculo:** apaga o `encerrado` além do prazo, contado de `encerrado_em`;
  - **pessoa desativada:** o lote escolhe até `LOTE_MAXIMO_DO_ALVO.usuario` (100) ids, do mais antigo, e chama
    `CicloDeVidaService.eliminar` com `autorOperador: AUTOR_DA_ROTINA` (`'rotina'`, em `packages/shared`), uma pessoa por vez,
    cada uma na transação que o repositório do expurgo abre, trava e reconfere o prazo, e que o `eliminar` reutiliza (a
    transação é por pessoa, como diz a seção 5, e não do lote inteiro). O `NAO_ENCONTRADO` de quem sumiu entre a escolha e a
    trava, ou que voltou a ser ativa (convite aceito) nesse intervalo, é pulado sem auditoria e fora da contagem; qualquer outro erro sobe e grava a categoria `false`. O
    lote diz `cheio` pelo número de escolhidos. A pessoa com pedido `agendado` é pulada na tarefa 14.0;
  - **`expurgo_execucao`:** depois das categorias, `expurgarRegistroDoExpurgo` apaga em lotes as linhas com mais de 5 anos (60
    meses de `agora`), sem linha própria nem categoria, e confere a janela letiva a cada lote; o log leva
    `registroApagadoTotal`;
  - **migration 0027:** só índices, nove: um por alvo de data (`reivindicacao` pela expressão acima, `material`,
    `usuario`, `vinculo`), `tentativa_atividade (escola_id, aluno_id)`, `(escola_id, material_id)` em `mensagem_tutor` e
    `sinal_tutor`, e os dois do `set null` da pessoa eliminada, `execucao_agente (escola_id, solicitada_por)` e
    `artefato (escola_id, criado_por)`. O trabalho do aluno desce pelo ano letivo, que a chave única da tentativa já cobre.
- O `incidente` com mais de 5 anos é alvo do `sistema.expurgar-acesso`.

**Arquivo.**
- O pedido nasce `em_preparacao`, com o compartilhamento salvo, e enfileira `titular.montar-arquivo` (normal). O job
  leva só ids, e o nome é lido dentro dele.
- O job grava `titular/<escola>/<pedido>/<versao>.json`. A versão `coordenacao` só existe quando o titular não tem
  conta ativa nesta escola.
- A versão `coordenacao` nunca traz:
  - `thread_agente` e `mensagem_agente`;
  - a `entrada` das execuções que o titular pediu;
  - a `entrada` e a `saida` do consumo dessas execuções;
  - `entrega.justificativa`.

  Ela traz a conversa do Tutor, pela exceção do PRD, seção 6.
- **Nas duas versões**, a correção de lote não aprovado sai só como "em validação pelo professor" ou "rejeitada pelo
  professor", sem acertos nem diagnóstico (regra 70, item 3).
- O único `(escola_id, pedido_id, versao)` com `on conflict do update`, e a passagem condicional `em_preparacao →
  pronto`, tornam dois jobs do mesmo pedido inofensivos; a mesma chave do objeto sobrescreve o órfão.
- A URL é assinada com `response-cache-control=no-store` e `content-disposition=attachment`, com o nome
  `meus-dados-AAAA-MM-DD.json`, e as respostas de `arquivo` e `baixar` levam `Cache-Control: no-store`.

**Compartilhamento** (foto no pedido, sem pessoa: `{ suboperadorId | null, chave, primeiroEm, ultimoEm, origem }`).
É gravado no registro e refeito no início da etapa 3 da eliminação, antes de anonimizar e de eliminar. Todo
suboperador sai do `SuboperadorDaEscolaRepository`: nada de outra escola entra.
- **Aluno:** o rastro, por `consumo_ia.aluno_id` e pela execução que ele pediu, com envio externo, agrupado por
  `provedor` e casado com a `chave` vigente no período. Um provedor que não casa com suboperador da escola aparece como
  "provedor não cadastrado". As linhas antigas sem `provedor` e o período anterior ao prazo (rastro expirado) somam os
  suboperadores de IA da escola vigentes no período, com `origem = periodo` e o rótulo "a escola usava X enquanto você
  estava nela".
- **Professor:** **só por período** (os suboperadores de IA da escola vigentes durante o vínculo), na foto e no
  detalhe; a prévia não traz compartilhamento. As datas reais de uso saem só na versão `completa`, que ele mesmo baixa (D64).
- A hospedagem aparece sempre.
- **O período é o do titular na escola, nunca o da empresa** (triagem de 09/10/2026, lacuna que a 8.0 deixou). Ele
  começa na entrada do titular: no aluno, a mais antiga entre `credencial_matricula.criada_em` e
  `conta_externa.ligada_em` dele (a aprovação da reivindicação cria a credencial; `usuario` não tem data de criação); no
  professor, é o do vínculo, como acima. Com `origem = periodo`, `primeiroEm` e `ultimoEm` são a **interseção** da
  vigência do suboperador para a escola com esse período, e a interseção vazia não entra na foto. No rastro, a `chave`
  casa com o suboperador vigente na data da chamada (`consumo_ia.em`), não com o de hoje. Por isso o `todas` encerrado
  antes de a escola existir, ou antes de o titular entrar, não aparece, e nenhuma data da foto é anterior à entrada
  dele: o `inicio` e o `fim` que o `SuboperadorDaEscolaRepository` devolve nunca vão direto para a foto. O aluno sem
  nenhuma das duas datas não tem período anterior ao rastro.

**Tarefa 12.0, como ficou no código** (`packages/nucleo/src/titular/compartilhamento.ts`, a regra; as consultas, em
`compartilhamento.repository.ts`; chamado pelo `POST pedidos` e,
na 15.0, pelo `titular.eliminar`, com o relógio injetado):

- **A hospedagem** é a empresa de `alcance = 'todas'` (a que atende toda escola, como o `ops:suboperador` e
  `packages/shared` dizem), e a linha `periodo` dela entra sempre que a vigência corta o período do titular. As de
  `lista` entram pelo rastro ou pela reserva. O modelo não tem outra marca de hospedagem: é o `alcance` que separa a
  empresa que sempre esteve com o dado da contratada, e a linha do `todas` não se repete na reserva.
- **A reserva entra** quando: (i) há chamada atribuível ao titular com `envio_externo` e sem `provedor` (a linha antiga,
  anterior à 7.0); (ii) a entrada do titular é conhecida e anterior ao horizonte do rastro (é o "período anterior ao
  prazo" do rastro expirado); (iii) o titular é professor, sempre (D64). Sem data de entrada, o titular não tem período
  anterior ao rastro: para ele a reserva só entra pelas linhas antigas.
- **O horizonte do rastro** é o prazo de `consumo_por_aluno` da escola (a categoria que `docs/lgpd.md` liga à lista de
  compartilhamento), pela aritmética de calendário do banco.
- **O período sem data de entrada começa no horizonte**, e o fim é o fim do dia de uso (São Paulo) — o que torna a foto
  igual para dois titulares no mesmo dia (D64); com o vínculo encerrado, vale o `encerrado_em` dele.
- **O casamento do rastro** é por (`provedor`, suboperador vigente na data da chamada): a chave encerrada e
  recadastrada casa com a empresa de cada época, e o mesmo `provedor` pode render duas linhas. A chamada sem casa é a
  "não cadastrada" (`suboperadorId: null`), com a chave do provedor.
- **A atribuição do rastro** é por `consumo_ia.aluno_id` e pela execução que o titular pediu (`solicitada_por`), sempre
  na escola do contexto; o professor não tem rastro nenhum, e a chamada sem `envio_externo` não sai de casa.
- **O índice do rastro** (triagem de 09/10/2026, 1ª rodada da 12.0) nasce na **tarefa 13.0**, subtarefa 13.1, e não
  na 12.0.
  - **O que falta.** A consulta do rastro nasce na 12.0 como `aluno_id = … or execucao_id in (as execuções que ele
    pediu)`. O `or` com subconsulta não desce pelo `consumo_ia_aluno_idx`, e `consumo_ia (escola_id, execucao_id)`
    ainda não existe: a consulta lê o consumo da escola inteiro (regra 80, item 8). Esse índice já está na seção 7c
    ("Índices novos") e ficou sem tarefa dona na lista de tarefas.
  - **O que a 13.0 entrega.** (i) O índice `consumo_ia (escola_id, execucao_id) where execucao_id is not null`, na
    migration dela e no schema, sem `concurrently` (seção 7c, "Migration"). (ii) O rastro em `union all` de dois ramos,
    os dois com `escola_id` do contexto e `envio_externo`: o do `aluno_id`, pelo `consumo_ia_aluno_idx`, e o da
    execução, por junção com `execucao_agente` pelo `execucao_agente_solicitada_por_idx` e pelo índice novo. (iii) O
    teste de plano dos dois ramos e da contagem `texto_do_modelo` da prévia (11.0, `titulares.repository.ts ›
    contagemPorCategoria`), que usa a mesma junção e hoje também não tem índice.
  - **O que não muda.** A foto: a chamada do Tutor que casa pelos dois ramos vem repetida, e o agrupamento só usa a
    primeira e a última data de cada (`provedor`, suboperador). As chamadas continuam vindo uma a uma para a memória,
    porque o casamento é pelo instante de cada uma; o teto é o de um aluno dentro do horizonte (300 trocas por mês,
    D38). Os testes da 12.0 continuam valendo como estão.
  - **Por que na 13.0.** É a tarefa seguinte, depende da 12.0, já tem migration própria e `infra-guardian`, e a triagem
    da 11.0 já tinha mandado o mesmo índice para ela. A spec pousa inteira e com dado sintético: nenhum ambiente recebe
    a 12.0 sem a 13.0. Até lá o `statement_timeout` de 2 s limita a consulta.

**Tarefa 13.0, como ficou no código** (`packages/nucleo/src/titular/`: `leitura-do-titular.ts`, `arquivo-do-titular.repository.ts`,
`armazem-de-arquivos.ts`, `armazem-s3.ts`; o job, em `apps/worker/src/processadores/montar-arquivo.ts`):

- **O pedido nasce `em_preparacao`, e só para acesso e portabilidade.** O `POST pedidos` grava o estado e enfileira o
  `titular.montar-arquivo` (fila `normal`, `{ pedidoId }`) **na mesma transação**, e só quando gravou (o reenvio da chave não
  enfileira de novo). Compartilhamento e correção nascem `recebido`, sem job (RF11 fala só de acesso e portabilidade). O `concluir`
  devolve o estado anterior do próprio `update` (uma subconsulta `for update` na mesma instrução), e é ele que vai para o `antes` da
  auditoria: o job passa `em_preparacao` para `pronto` por fora, e um estado lido antes da escrita podia não ser o trocado.
- **A migration é a `0033_arquivo_titular`**: a tabela, o único `(escola_id, pedido_id, versao)`, o check que amarra `chave_objeto` a
  `titular/<escola>/<pedido>/<versao>.json`, a FK composta com `pedido_titular (escola_id, id)` (para isso o pedido ganha `unique
  (escola_id, id)`), e três índices: `arquivo_titular (escola_id, expira_em)`, `consumo_ia (escola_id, execucao_id) where
  execucao_id is not null` (o "índice do rastro", acima) e `auditoria (escola_id, autor_usuario_id, em) where autor_usuario_id is
  not null`, o terceiro porque o arquivo lê a auditoria em que a pessoa é autora e, sem ele, lê a da escola inteira. Sem
  `concurrently`, como a seção 7c manda enquanto não há staging. A leitura do arquivo ainda pede três índices em tabelas que crescem com o aluno (`resposta_atividade (escola_id, aluno_id)`,
  `registro_acesso (escola_id, usuario_id, em)` e `correcao (escola_id, destaque_aberto_por)` parcial), que entram na
  `0034_indices_da_leitura_do_arquivo`, também sem `concurrently`.
- **O rastro e a contagem do texto do modelo** passam a ser instruções exportadas (`instrucaoDoRastroDoAluno`,
  `instrucaoDoTextoDoModelo`), o rastro em `union all` de dois ramos, e o plano dos dois é testado com os índices que servem a
  consulta (o teste desliga a varredura sequencial, o bitmap, o hash e o merge: ele prova que o índice serve, e não que o
  planejador o prefere pelo custo).
- **O que entra no arquivo é lista permitida, por coluna** (`LEITURAS_DO_ARQUIVO`), e a conferência contra as migrations
  (`arquitetura.test.ts`) exige que toda coluna de toda tabela do arquivo ou entre ou esteja em `fora`, com o motivo. O critério:
  1. **só o que é do titular**; 2. **o id de outra pessoa não entra** (`criado_por`, `decidida_por`, `registrado_por`,
  `concluido_por`, `cancelado_por`...), e, quando o titular é o **autor** de um ato sobre outra pessoa (o professor que decidiu uma
  reivindicação ou abriu um destaque), a linha entra só com o ato, sem o dado da outra pessoa; 3. nunca o que
  `COLUNAS_FORA_DO_ARQUIVO` lista; 4. a correção de lote que o professor não aprovou sai só como `em_validacao_pelo_professor` ou
  `rejeitada_pelo_professor`, **nas duas versões**, e o conteúdo do artefato nunca sai (só o título); 5. a versão da coordenação não
  traz `thread_agente`, `mensagem_agente`, a `entrada` das execuções, a `entrada` e a `saida` do consumo nem a `justificativa` da
  entrega. O `apresentado` e o `aberto` da `validacao_do_lote` ficam fora (trazem o id e o motivo de outros alunos), e o `licenciante`
  do material também (é de terceiro).
- **Pedido e quem o atendeu.** `pedido_titular` entra pelo `titular_id`; `registrado_por`, `concluido_por` e `cancelado_por` ficam de
  fora (a decisão que a 11.0 deixou para esta tarefa), e a `classificacao.ts` passa a ligar só `titular_id`. A auditoria entra pelo
  `autor_usuario_id`; **as leituras da coordenação sobre o titular** (`titular.previa_lida`, `pedido.lido`) **não entram**, porque
  trariam o id de quem leu, que é de outra pessoa (critério 2). A auditoria entra **sem `antes` e `depois`**: o `depois` de
  `correcao.destaque_aberto`, `reivindicacao.decidida` e dos convites leva o id e o motivo de outra pessoa (critério 2);
  ficam a ação, a entidade, o id da entidade, a finalidade e o instante.
- **O arquivo tem `resumo` legível** (uma linha por tabela que tem registro, com a descrição em português e a quantidade) e
  `compartilhamento`: `empresas` é a foto do pedido, a mesma que a coordenação vê (por período, para o professor), e `usoReal`, só na
  versão **completa do professor**, é a primeira e a última chamada com envio externo de cada empresa (as datas reais de uso da D64).
  O registro de uso do professor (execuções, consumo sem texto e artefatos) vai também na versão da escola, por exceção declarada no
  PRD, seção 6.
- **"Conta ativa" é `usuario.desativado_em is null`** nesta escola, num só lugar (`ArquivoDoTitularRepository.contaAtiva`). A 14.0, que
  cria `eliminacao_agendada_em`, soma a coluna ali. A versão da escola é gerada só quando o titular está sem conta ativa **no
  momento do job**, e a rota ainda confere de novo, na hora de baixar, que ele segue sem ela: se voltou a ter, ele baixa a dele.
- **O job** grava todos os objetos antes da transação que grava as linhas e passa o pedido para `pronto` (`update … where estado =
  'em_preparacao'`): o objeto órfão de uma tentativa que morreu é sobrescrito pela mesma chave, e dois jobs do mesmo pedido deixam uma
  linha por versão. O titular que já não existe, o pedido que não gera arquivo e o pedido de outra escola terminam sem efeito. O job
  repetido depois de pronto grava a mesma linha e **conta os 7 dias de novo** (a entrega é pelo menos uma vez, D49); `apagado_em`
  nunca é limpo por ele.
- **O download** (`POST pedidos/:id/arquivo`, `POST meus-dados/:id/baixar`) confere que o arquivo vale (`apagado_em` nulo e `expira_em`
  depois de agora), que o objeto existe no armazém e só então assina; armazém fora, ou objeto que a linha diz que existe e o storage
  não tem, dá `INDISPONIVEL_TENTE_DE_NOVO` (503). A auditoria `titular.arquivo_baixado` leva a versão e a finalidade, de lista
  fechada: `entregar_ao_titular` e `entregar_ao_responsavel_legal` na coordenação, `acesso_do_proprio_titular` em "Meus dados".
  A conferência do objeto e a assinatura acontecem **fora de transação** (a leitura do pedido e do arquivo é curta e solta a conexão; a
  auditoria é a transação seguinte, antes de a resposta sair), e o cliente S3 da API usa uma tentativa só e prazo de 5 s: o storage lento
  não prende conexão do pool de todas as escolas (regra 80, itens 3 e 4). O do worker repete, com o prazo dele.
  A URL assinada leva o caminho do objeto, como toda URL de storage, e nele só há ids; nenhum campo de resposta traz a chave.
- **`GET /v1/meus-dados`** lista os pedidos da própria pessoa (todos os tipos, até 50), com a validade do arquivo (`disponivel` ou
  `expirado`), mais a contagem do que a escola guarda dela por categoria. A célula da matriz é `meus_dados` (`proprio` para aluno e
  professor, `nunca` para a coordenação e a rede), e `privacidade_pedidos.arquivo`, só da coordenação.
- **A API ganha as variáveis do storage** (`STORAGE_URL`, `STORAGE_URL_PUBLICA`, `STORAGE_REGIAO`, `STORAGE_BUCKET`,
  `STORAGE_CHAVE_ACESSO`, `STORAGE_CHAVE_SECRETA`): `STORAGE_URL_PUBLICA` é o endereço que entra na assinatura (a assinatura cobre o
  host, e `storage:8333` não resolve fora do compose). O `worker-interativo`, que atende a fila `normal`, também lê o storage; a
  réplica que atende só a interativa, não.
- **O expurgo** apaga os arquivos vencidos (`expira_em` antes do `agora`, comparação estrita: com 7 dias fica, com 8 sai) ou com
  `apagado_em`, **primeiro** no job da escola, em lotes de 100, sem passar da janela letiva: o objeto sai do armazém e só então a
  linha. Falha ao apagar um objeto não derruba o job (log `retencao.arquivo_nao_apagado`), e a noite seguinte repete.
- **O alerta** é `arquivo.horas_em_preparacao{escola_id}` (as horas do pedido `em_preparacao` mais antigo, pelo `registrado_em`, medido
  pelo worker-lote a cada 5 min), a regra `infra/grafana/alertas/arquivo-em-preparacao.yaml` dispara acima de 2 por 1 min, e o
  parágrafo do runbook diz o que fazer. O pedido de acesso de um titular eliminado depois de pedir fica `em_preparacao` e dispara
  o alerta: é o sinal previsto, e a coordenação o conclui (a 15.0 pode decidir de outro jeito).

**Tarefa 14.0, como ficou no código.**
- **O gatilho `exigir_usuario_da_escola` entrou em `cancelado_por`, e não em `concluido_por`** (migration `0035_eliminacao_agendada`):
  o job da eliminação (15.0) conclui com o autor `rotina` quando quem registrou já saiu da escola, e o gatilho o impediria.
- **A marca `usuario.eliminacao_agendada_em` é gravada na mesma transação do registro**, pelo `CicloDeVidaService.agendarEliminacao`
  (que trava o usuário, grava a marca e encerra as sessões com o motivo `eliminacao_agendada`), e o pedido nasce `agendado` já
  com `eliminar_em = now() + 7 dias`, pelo relógio do banco. O cancelamento trava o pedido e depois o usuário.
- **O `ACESSO_SUSPENSO` do login por e-mail sai só quando a conta não tem nenhuma escola utilizável e tem uma suspensa**; com
  outra escola ativa, a pessoa entra nela, sem a suspensa no seletor (seção 4, "Login suspenso").
- **A renovação responde `ACESSO_SUSPENSO` pelo cookie de renovação** (a credencial dela), e a senha errada na matrícula
  suspensa é idêntica à matrícula inexistente (status, corpo, hash e contador).
- **A redefinição do segundo fator usa `usuariosAtivosDaConta(contaId, { comSuspensos: true })`**: a auditoria lista todos os
  acessos da conta, inclusive o suspenso, que a guarda recusa mas que existe.
- **A tela "Login suspenso" (seção 9) não estava em nenhuma tarefa da 14.0 à 19.0**, e o 403 da renovação caía em
  `indisponivel` em `apps/web/src/api/sessao.ts`: em 10/10/2026 ela ficou com a **tarefa 20.0** (seção 9, "Login suspenso"). A
  API entrega o código `ACESSO_SUSPENSO` (403) e, na conta externa, `?falha=acesso_suspenso`, com o texto do catálogo
  compartilhado.
- **A renovação só diz `ACESSO_SUSPENSO` ao cookie que valeria sem a suspensão** (o atual, de sessão aberta ou encerrada com
  `eliminacao_agendada`, dentro de `expira_em` e da inatividade); o vencido, o encerrado por outro motivo e o já rotacionado dão
  401, como o desconhecido (seção 4, "Login suspenso").

**Eliminação.**
- **Registro.** O `POST` faz `insert … on conflict (escola_id, chave_envio) do nothing`; se nada voltar, devolve o
  pedido daquela chave, quando ele é de quem pede e é o mesmo registro (seção 4, "A chave de envio é de quem
  registrou"). A mesma chave, com o mesmo conteúdo e da mesma coordenação, é sempre o mesmo pedido, seja qual for o
  tipo do pedido. Uma chave diferente para um titular
  já `agendado` cai no único parcial e responde `PEDIDO_EM_ESTADO_INVALIDO`.
- Na mesma transação: `eliminar_em = now() + 7 dias`, `usuario.eliminacao_agendada_em`, as sessões encerradas
  (`eliminacao_agendada`) e a auditoria.
- **Cancelar.** `update … where estado = 'agendado' and eliminar_em > now() and eliminacao_enfileirada_em is null`,
  e na mesma transação, com a trava pedido → usuário, `usuario.eliminacao_agendada_em` volta a nulo. Sem linha, responde
  `PEDIDO_EM_ESTADO_INVALIDO`. O relógio é sempre o `now()` do banco.
- **`titular.eliminar`, na fila de lote:**
  1. **Confere.** O pedido está `agendado` e com `eliminar_em <= now()`; senão, termina sem fazer nada.
  2. **Troca de nome.** Só se o titular é aluno e não há homônimo ativo nem nome livre igual na lista. Para cada coluna
     da lista (`execucao_agente.entrada`, `consumo_ia.entrada` e `saida`, `artefato.titulo` e `conteudo`,
     `mensagem_agente.conteudo`, `entrega.justificativa`), percorre faixas de 1.000 linhas **examinadas** num índice
     `(escola_id, id)` parcial de texto não nulo, e troca o nome por `[nome removido]`, sem caixa e com fronteira de palavra. O nome é escapado
     para regex e, no `jsonb`, lido como o documento ("A troca de nome", abaixo), e o resultado tem de ser JSON válido, senão o lote falha inteiro. Cada linha alterada de
     artefato, entrega, execução e consumo grava `titular.nome_trocado` com a tabela, o id e o pedido, na mesma
     transação da faixa, a partir do `returning`. O nome procurado é o atual: o nome anterior a uma correção não é
     procurado (seção 13). **Entre as faixas, confere a janela letiva:** se ela abriu, o job termina sem rodar a etapa
     3, o pedido continua `agendado`, e o reenfileiramento da noite seguinte retoma a troca do começo (o que já foi
     trocado não casa mais) e elimina.
  3. **Transação**, com a ordem de travas pedido → usuário: `select … for update` do pedido (fora de `agendado`,
     termina sem efeito); refaz o compartilhamento; anonimiza as execuções do titular e o texto do consumo delas; roda
     `CicloDeVidaService.eliminar`, que passa a aceitar a transação de quem chama; marca `apagado_em` nos arquivos
     dele; conclui o pedido. Autor: quem registrou, se ainda é usuário ativo da escola (o gatilho da auditoria
     exige); senão, `rotina`. Uma execução `pendente` de quem tem eliminação agendada já perdeu a sessão; a varredura
     do executor a encerra.
- Os objetos saem do storage na noite seguinte, pelo `apagado_em`.
- **Tarefa 15.0, como ficou no código.**
  - **Migration `0036_eliminacao_do_titular`**, num arquivo só (o `migrar` roda numa transação, e a trava de `NOT VALID` seguido de
    `VALIDATE` não alivia nela; a partir do staging, cada check vai em arquivo próprio): `auditoria_rotina_so_nas_acoes`
    (`autor_operador is distinct from 'rotina' or acao in ('usuario.eliminado', 'acesso_turma.revogado', 'titular.nome_trocado',
    'pedido.concluido')`), `operador_apelido_formato` redefinido com `apelido <> 'rotina'` (o `apelidoValido` do `ops:operador` já
    o recusava), e os quatro índices `(escola_id, id)` parciais de texto não nulo que a troca percorre
    (`consumo_ia` entrada e saída, `entrega` justificativa, `mensagem_agente`; `execucao_agente` e `artefato` já têm o índice
    pela escola e pelo `id`).
  - **O enfileiramento é da rotina da escola**, no primeiro passo do `retencao.expurgar-escola` (e não um job novo): numa
    transação, `update pedido_titular set eliminacao_enfileirada_em = now()` nos `agendado` vencidos sem marca ou com marca de
    mais de 20 h, até 500 por noite, do `eliminar_em` mais antigo, em `for update skip locked`, e o `titular.eliminar` (fila de
    lote, não urgente, `{ pedidoId }`, chave `eliminacao:<pedido>`) gravado nela. O cancelamento em curso fica para a noite
    seguinte; o que passa de 500 também.
  - **A troca de nome** é a `TrocaDeNome`: por coluna, faixas de 1.000 linhas examinadas por `id`, uma transação por faixa, com a
    janela conferida antes de cada uma. O padrão é montado no Node, sem a flag `i` (a letra sem acento vira `[aA]`, e a com acento, uma alternação das duas caixas nas formas do acento, para não depender
    da configuração de caractere do banco), com fronteira de palavra por `lookaround`; no `jsonb` a procura não
    casa o que termina uma **chave** (`"nome":`). O que ela lê como o mesmo nome (correção `2026-12-23-eliminacao-quebras-e-controles`):
    - **o acento** na letra (NFC), à parte (NFD) ou, na letra de dois acentos, com um deles à parte (`formasDaLetra`), qualquer que seja
      a forma do cadastro e a do texto, sem reescrever o resto dele; o acento à parte conta como parte da palavra. Os dois acentos soltos
      na ordem trocada não casam (`TODO.md`);
    - **o apóstrofo e o hífen** em qualquer grafia de `APOSTROFOS_DO_NOME` e `HIFENS_DO_NOME`;
    - **entre as palavras**, um ou mais espaços, inclusive os que não quebram linha, e os controles de U+0001 a U+001F e de
      U+007F a U+009F. A lista é uma só (`SEPARADORES_DO_NOME`, em `packages/shared`), para a troca, o homônimo e a busca. No nome do cadastro, os mesmos viram um espaço só e saem das pontas; o nome só deles não é procurado;
    - **a barra escrita no texto**, sozinha ou com a letra `n`, `t`, `r`, `b` ou `f`, também separa as palavras e não esconde o nome que
      vem depois dela. O nome que começa por uma dessas letras casa ainda quando ela é a de depois da barra (`\nelson silva` escrito é
      lido como "Nelson Silva", e, na dúvida, `\nElson Silva` também sai). A palavra do meio que começa por uma delas, logo depois da
      barra (`ana\nunes`), não casa.

    **No `jsonb` a procura é no `::text` lido como o texto solto** (`ESCAPES_DO_JSON`): cada escape dos 31 controles, o de letra (`\n`) e o
    `\u00XX`, volta a ser o caractere, e a barra escrita (`\\`) vira um não caractere (U+FDD0). A letra depois da barra vira outro (U+FDD1 a
    U+FDD5), no `jsonb` e no `text`. Depois da troca tudo volta ao que era; na linha trocada, o texto que já trazia um desses não
    caracteres volta com a barra ou a letra. Do nome, no `jsonb`, a barra vira a mesma marca e a aspa é escapada. Os `replace` dos 26
    `\u00XX` só rodam no documento que tem algum, pelo custo da faixa. Em
    `text` com limite (`artefato.titulo`, 160; `entrega.justificativa`, 500) o resultado é cortado no limite, para o check não
    derrubar a eliminação. **`titular.nome_trocado` grava uma entrada por linha** (tabela e id), mesmo quando duas colunas da
    linha mudam, e não uma por coluna; a conversa do professor (`mensagem_agente`) é trocada sem entrada por linha. A
    entidade da ação é `texto_livre` (não `usuario`: o `entidade_id` é de uma linha de texto).
  - **A faixa da troca de nome tem dois tetos**: 1.000 linhas examinadas e 4 MB de texto (`ORCAMENTO_DA_FAIXA_EM_BYTES`), com ao
    menos uma linha por faixa. O custo do regex cresce com os bytes: 1.000 linhas de ~50 KB passam do `statement_timeout` de 2 s
    (medido pelo infra-guardian na 1ª rodada). A faixa cortada pelo orçamento não é o fim da coluna: o cursor é o último `id` que
    entrou, e a faixa seguinte continua dele.
  - **A chave** de um documento JSON que é igual ao nome completo fica na coluna; só os **valores** são trocados (a chave é do
    formato que o schema estrito de cada tarefa fixa).
  - **O que a lista de colunas deixa de fora, e por quê**, está no comentário de `COLUNAS_DA_TROCA_DE_NOME`: `incidente` e
    `incidente_escola` (texto da nossa equipe; a regra "nenhum dado de titular" é do runbook, "Ao registrar o incidente"), a
    conversa do Tutor e os sinais (saem inteiros, em cascata, com o aluno), a lista de nomes e a matrícula (saem pelo ciclo de
    vida), o texto da contestação do vínculo e o complemento do pedido (que não existe).
  - **O homônimo é uma consulta só, em SQL** (`haHomonimoDoTitular`): outro aluno **ativo** com o mesmo `nomeComparavel(nome)` (NFC, o apóstrofo e o
    hífen numa grafia só, os espaços e controles seguidos como um, sem pontas e sem caixa: o que a troca casa, salvo a barra escrita, que
    separa as palavras na troca e não aqui), ou nome livre igual na lista de qualquer turma. A prévia, o registro e o job a chamam; a comparação em JS saiu. Dois homônimos
    eliminados no mesmo minuto podem, cada um, não ver o outro (a eliminação do primeiro ainda não tinha saído quando o segundo
    leu): os dois ficam com `homonimo = true` e sem troca. É o lado seguro, e o texto fica até o prazo da categoria.
  - **O autor é decidido sob a trava**: `registrado_por` se ainda é usuário ativo da escola (`for key share`, como o gatilho da
    auditoria), senão `rotina`. `concluido_por` fica sempre `registrado_por` (sem gatilho nessa coluna, 0035). O pedido sobre
    a pessoa que já saiu da escola conclui sem `usuario.eliminado` e sem refazer a foto.
  - **Os outros pedidos abertos do titular** (`recebido`, `em_preparacao`, `pronto`) são concluídos na mesma transação, cada um
    com `pedido.concluido`: o de acesso `em_preparacao` ficaria disparando o alerta de 2 h (pendência da 13.0).
  - **A pessoa que sai por outro caminho entre a leitura e a trava** faz o `eliminar` responder `NAO_ENCONTRADO`: o job falha, a
    etapa 3 desfaz, e a tentativa seguinte conclui o pedido sem eliminar. Não há `catch` para isso.
  - **A coordenação como titular** não existe nesta fase: `pedido_titular.papel_titular` segue `aluno` ou `professor`
    (divergência da 11.0, decidida aqui). A única coordenadora que quer a própria eliminação fala com a operação (`TODO.md`).
  - **A medição** é `eliminacao.horas_vencida{escola_id}`, do `ExpurgoDaEscolaRepository.vencimentoDoAgendadoMaisAntigo` (o
    `min(eliminar_em)` dos `agendado` já vencidos), a cada 5 min no worker-lote, e a regra
    `infra/grafana/alertas/eliminacao-vencida.yaml` dispara acima de 48 por 1 min.

**Incidente.**
- `ops:incidente registrar` lê um arquivo com uma seção por escola e grava as ligações no contexto de cada escola.
- O comando recusa texto que cite o nome ou o id de outra escola afetada.
- A casca da coordenação lê os pendentes uma vez por sessão (tarefa 10.0: a leitura é do aviso da área da coordenação, seção 9).
- **Tarefa 9.0, como ficou no código.** O arquivo é um JSON `{ conhecidoEm, escolas: [{ escola, circunstancias, categorias, titularesEstimados, risco, contencao, correcao }] }`,
  de até 256 KB, 200 escolas e 1.000 caracteres por texto, conferido antes de abrir o banco (o erro cita o caminho do campo, nunca o
  valor). A transação começa pelo autor, lê o nome de cada escola no contexto dela (inexistente: `NAO_ENCONTRADO`, e desfaz tudo),
  confere os textos e só então grava o incidente, uma seção por escola no contexto dela e `incidente.registrado` na auditoria
  dela. O texto de uma seção cita outra escola afetada quando contém o **nome inteiro** dela (sem caixa nem acento, entre
  fronteiras de palavra, depois de tirar o nome da própria escola do texto) ou o **id** dela (com ou sem hífen); é erro de argumento
  (código 2), com a posição da seção. `conhecidoEm` não pode ser futuro. Confirmar é `update … where confirmado_em is null`: a
  chamada que confirma audita `incidente.confirmado`; a que chega depois responde 204 igual, sem segunda linha; o id que não é da
  escola, o inexistente e o que nem é UUID respondem o mesmo `NAO_ENCONTRADO`. A resposta de `GET incidentes` traz o `id` da seção
  (não o do incidente, que as escolas dividem), os sem confirmação primeiro e até 50.

## 6. Isolamento (obrigatório)

Todo repository novo tira a escola do contexto. O job da escola roda com a escola do `job_registro`.

**Consultas sem escopo** (regra 10, item 9), cada uma com docblock e no teste de arquitetura:

| Repository.método | O que faz | Justificativa |
|---|---|---|
| `EscolasDaRotinaRepository.listarIds` | ids das escolas, nada mais | a rotina noturna precisa abrir o contexto de cada escola; é infraestrutura de rotina, não de retenção. Na tarefa 3.0, a medição do alerta de duas noites, no worker-lote, usa a mesma lista para abrir o contexto de cada escola e ler as noites dela pelo `ExpurgoDaEscolaRepository`, com escopo; o teste de arquitetura lista quem a usa (só o worker-lote) |
| `ContaGlobalRepository.travarConta`, `limparContaSemUso`, `encerrarSessoesDaConta` | os três da conta global, **movidos** de `ResolucaoDeTenantRepository` (o terceiro na tarefa 1.0: o `limparContaSemUso` o chama, e a redefinição do MFA, no `sessao`, também) | a conta é global por desenho; a exceção da `Conta` em `modelo-de-dados.md` passa a dizer "só `sessao` e `nucleo/ciclo-de-vida`" (e o expurgo de acesso, que já a limpava), e o `arquitetura.test.ts` passa a aceitar os dois caminhos |
| `OperacaoPrivacidadeRepository` (escrever `suboperador` e `incidente`) | comandos da operação | mesma justificativa do painel; só ids, números e as tabelas da operação |
| `ContagensDePrivacidadeRepository.doAtendimento` | contagens de `pedido_titular`, `arquivo_titular` e `expurgo_execucao` de **uma** escola, para o `ops:privacidade` (tarefa 19.0) | só estado, datas e categoria, nenhuma coluna de pessoa; o `escola_id` é o do contexto que o comando abriu, e nenhum método é `@SemEscopo`. Fica fora do `OperacaoPrivacidadeRepository`: as três tabelas não são da operação, e o teste de arquitetura dá dono único às tabelas dela |
| `ExpurgoDeAcessoRepository.apagarLoteVencido('incidente')` | incidente com mais de 5 anos do `registrado_em`, e a cascata das ligações | a justificativa do método passa a citar o incidente (tarefa 9.0) |

Os comandos `ops:retencao`, `ops:suboperador` e `ops:incidente` abrem o contexto de cada escola antes de escrever a
ligação ou o ajuste. `suboperador` e `incidente` entram em `TABELAS_DA_OPERACAO`. A escola as lê só por dois
repositórios de leitura no `nucleo` (a API e o worker os usam), que entram em `QUEM_PODE_TOCAR_A_OPERACAO` como
só-leitura:
- `SuboperadorDaEscolaRepository`: `where (alcance = 'todas' or exists (ligação com escola_id = contexto))`, com os
  parênteses;
- `IncidenteDaEscolaRepository`: só por junção com `incidente_escola.escola_id = contexto`. **Tarefa 9.0:** ele não é só de leitura (a
  confirmação é um `update` da `incidente_escola` no escopo da escola, pois a tabela tem `escola_id`); o que ele nunca faz é escrever
  em `incidente`, e nenhum método dele é `@SemEscopo`. O `OperacaoPrivacidadeRepository` ganha `registrarIncidente` e
  `ligarEscolaAoIncidente`, e o teste de arquitetura tem um grupo próprio (escritor, leitor da escola e expurgo).

A `ContaGlobalRepository` não sai pelo barrel do `@educa/nucleo` nem pelo subcaminho do ciclo de vida, só pelo
`@educa/nucleo/conta-global`, e o teste lista quem a importa: o `CicloDeVidaService` e o `sessao` (a redefinição do MFA), e os testes deles. A justificativa do `EscolasDaRotinaRepository` é o papel da rotina, registrada em `modelo-de-dados.md`.

Tarefa 8.0, como ficou no código:
- `OperacaoPrivacidadeRepository` (`apps/api/src/ops/operacao-privacidade.repository.ts`): `cadastrar`, `ligarEscola`, `travarVigente`,
  `encerrar` e `encerrarLigacoes`. Só o último é `@SemEscopo` (fecha as ligações de um suboperador em todas as escolas, por id); as
  demais ou tocam só `suboperador`, que não tem escola, ou escrevem a ligação no contexto da escola que o comando abriu.
  `cadastrar` é `insert … on conflict do nothing`, sem alvo nem predicado: o único índice único além da chave primária é o
  parcial da chave vigente (`fim is null`), então o alvo era redundante. Dois cadastros da mesma chave não dão erro cru:
  o segundo não insere e o comando responde `CONFLITO`. Risco aceito: um índice único novo em `suboperador` passa a ser
  engolido do mesmo jeito e respondido como `CONFLITO`; quem criar o índice troca por um alvo explícito.
- **As duas tabelas ficam num grupo à parte no teste de arquitetura**, e não dentro das seis do operador (`TABELAS_DA_OPERACAO`): os
  testes das seis afirmam que só o `OperadorRepository` e o expurgo as tocam e que o `OperadorRepository` não toca outra. O
  grupo do suboperador tem a lista fechada `OperacaoPrivacidadeRepository` (escreve) e `SuboperadorDaEscolaRepository` (lê, sem
  nenhum `insert`, `update` nem `delete`, conferido sobre o código sem comentário). `suboperador` entra na exceção do item 1 de
  `docs/modelo-de-dados.md`.
- `SuboperadorDaEscolaRepository` (`packages/nucleo/src/titular/`): `(alcance = 'todas' or exists (ligação correlacionada com a
  escola do contexto))`, mais um `left join` com a ligação da escola só para trazer o início e o fim dela. A vigência da escola é o
  início da ligação (ou o do suboperador, em `todas`) e o mais cedo entre os dois `fim`.
- **A vigência nunca é anterior à escola (decisão do Joaquim em 09/10/2026; correção da 8.0).** Como o `todas` não tem
  ligação, a aba mostrava como passada a empresa encerrada antes de a escola existir, e "Desde" com data anterior à
  escola: dizia que recebeu dado da escola quem nunca recebeu. O que vale:
  - **Coluna.** `escola.criada_em timestamptz not null default now()`. Nenhum código a informa nem a altera: o `insert`
    do `RedeEEscolaRepository.criarEscola` não muda, e o valor é o instante da transação que cria a escola, a mesma
    da auditoria `escola.criada`. Não é dado de pessoa e não entra em DTO nenhum.
  - **Migration**, em arquivo próprio, só expande (regra 80, item 9): o código anterior insere sem a coluna e recebe o
    padrão. Depois do `add column`, um `update` preenche as escolas que já existem com o `em` mais antigo da auditoria
    `escola.criada` de cada uma, por subconsulta correlacionada em `auditoria.escola_id = escola.id` (o índice
    `auditoria_escola_em_idx` começa pela escola). A escola sem essa linha fica com o instante da migration: só
    acontece em banco local, porque ainda não há staging nem piloto.
  - **Regra**, no `SuboperadorDaEscolaRepository.daEscola`, na mesma consulta, por junção com a `escola` do contexto
    (`escola.id = contexto`), com a comparação feita no banco, e só para a linha **sem ligação** (alcance `todas`):
    o início é `greatest(suboperador.inicio, escola.criada_em)`, e a linha com `suboperador.fim <= escola.criada_em`
    não é devolvida (o igual também fica fora: não houve um instante em comum). O filtro novo entra no `and` com o
    escopo, que continua entre parênteses.
  - **Com ligação (alcance `lista`) nada muda:** a ligação nasce com `inicio = now()` depois de a escola existir (a
    FK exige a escola), e o `ops:suboperador` não recebe data.
  - **Todo método de leitura que o repositório ganhar** (o da 12.0, com o id e por período) aplica a mesma regra.
  - **Arquitetura.** O leitor passa a ler `escola`, só a do contexto, e continua sem escrever. O teste do leitor
    passa a afirmar que os schemas que o arquivo importa são exatamente `suboperador` e `escola`: o detector de
    hoje não enxerga import por caminho relativo, e sem isso a tabela nova passaria sem ninguém ver.
  - **Não muda:** o DTO, a tela, os textos, o e2e (a fixture só cadastra `lista`), o `OperacaoPrivacidadeRepository` e
    o compartilhamento (seção 5, "O período é o do titular").
  - `docs/modelo-de-dados.md` (a escola e "Os suboperadores") entra na mesma correção. Os cenários e o teste a copiar
    estão em `cenarios.md`, RF7, "Correção da 8.0".
- **Auditoria sem escola.** `suboperador.cadastrado` e `suboperador.encerrado` não têm escola no contexto (o ato é da operação, e a empresa
  pode atender toda escola; uma linha por escola seria uma linha por escola existente a cada cadastro de `todas`). Por isso o check da
  `auditoria` passou a aceitar sem escola, além da rede criada, a entidade `suboperador`, sempre por operador
  (`ENTIDADES_DE_AUDITORIA_SEM_ESCOLA`). A auditoria não aceita texto livre, então leva só o alcance e contagens (`escolas`,
  `ligacoesEncerradas`); a chave, o nome e o contrato ficam na tabela, pelo `entidade_id`.
- `GET /v1/privacidade/suboperadores` é o recurso `privacidade_suboperadores` da matriz (coordenação: unidade; os outros: nunca); o
  DTO é `{ chave, nome, finalidade, pais, categorias, vedaTreinamento, inicio, fim }`, sem id, contrato, operador nem as outras escolas
  da lista. A `chave` vai porque é o que distingue as linhas na tela (a mesma empresa pode ter saído e voltado: a chave mais o início).

Os testes, cada um quebrando sem a cláusula de escopo, estão em `cenarios.md`, seção "Isolamento".

## 7. Dado pessoal (obrigatório)

| Item | Resposta |
|---|---|
| Campos pessoais tocados | todos os do mapa, para ler, apagar, anonimizar, trocar nome e corrigir nome |
| Novos campos | `pedido_titular`, `arquivo_titular`, `incidente_escola.confirmado_por`, `usuario.eliminacao_agendada_em`, `consumo_ia.provedor`, e o apelido do operador em `retencao_escola`, `suboperador` e `incidente`: no mapa **na tarefa da migration** |
| O que vai para log | ids, categoria, contagens, estado. Nunca nome, termo, conteúdo, URL. Os jobs levam só ids |
| O que entra em auditoria | sempre com finalidade fixa: `titular.buscado`, `titular.previa_lida`, `pedidos.listados`, `pedido.lido`, pedido registrado, agendado, cancelado, concluído, nome corrigido, `titular.nome_trocado`, `titular.arquivo_baixado`, `usuario.eliminado`; na operação: `retencao.ajustada` (entidade `retencao_escola`, id da escola, o prazo anterior e a origem dele, a categoria, os meses e o número do contrato; finalidade `contrato_da_escola`), `suboperador.cadastrado` e `encerrado` (sem escola, só o alcance e contagens: tarefa 8.0), `incidente.registrado`; e `incidente.confirmado` |
| Enviado a provedor externo | nada |
| Retenção e expurgo | seção 3 |
| Autorização por objeto | seção 4 |
| DTO de saída | explícito por rota; nenhum traz `chave_objeto` |

## 7b. Conformidade CNE

Não há IA no caminho. O que a funcionalidade preserva:
- **Regra 70, itens 8 e 9; D64.** A versão da coordenação não traz nada do que o professor escreveu ao Assistente.
  Em tudo o que a coordenação vê, fora da versão `coordenacao` de professor sem conta ativa, a resposta é a mesma para
  o professor que usou a IA e para o que não usou. O registro de uso dele só vai na versão da coordenação quando ele não tem conta ativa, por exceção declarada no
  PRD.
- **Regra 70, itens 3 e 6.** Correção não aprovada não chega ao aluno pelo arquivo. A entrega, a validação e a
  execução anonimizada ficam com os ids. A troca de nome em saída aprovada fica registrada por linha.

## 7c. Carga e falha (obrigatório)

| Item | Resposta |
|---|---|
| Está no caminho quente? | só a guarda, que lê uma coluna a mais da linha que já lê |
| Carga na manhã de segunda | nenhuma: lote não urgente, que para no lote em que a janela abre e termina na noite seguinte |
| Fila e prioridade | expurgo e eliminação no lote; arquivo na normal |
| Limite por escola | vaga do F0 (lote 2); lote de 5.000; faixa de 1.000 linhas e 4 MB de texto na troca de nome, com ao menos uma linha por faixa; `statement_timeout` de 2 s |
| Rate limit | balde do F0; `rl:busca-titular` com 30 por minuto por usuário, que recusa com 429 |
| Corridas de concorrência | seção 5: a chave de envio decide primeiro; a chave de idempotência "escola + data local"; o único parcial de `agendado`; cancelar contra enfileirar por `eliminacao_enfileirada_em`; dois `ops:retencao ajustar` da mesma escola em fila pela trava `for no key update` da escola (tarefa 2.0); travas pedido → usuário; `skip locked` no expurgo; confirmação do incidente por `where confirmado_em is null`. Cada uma com um cenário em paralelo em `cenarios.md` |
| Índices novos | por titular, parciais `is not null`: `execucao_agente (escola_id, solicitada_por)`, `artefato (escola_id, criado_por)`, `tentativa_atividade (escola_id, aluno_id)` (não existia: a chave única começa pelo ano), e `consumo_ia (escola_id, execucao_id) where execucao_id is not null` (tarefa 13.0: seção 5, "O índice do rastro"); e, para as FKs sem ação do material, `mensagem_tutor` e `sinal_tutor (escola_id, material_id)` parciais (tarefa 5.0). De anonimização: `execucao_agente (escola_id, criada_em) where anonimizada_em is null`, e o mesmo com `and funcao = 'tutor_com_o_aluno'` (tarefa 4.0); `consumo_ia (escola_id, em) where entrada is not null or saida is not null`; `consumo_ia (escola_id, em) where aluno_id is not null`; `artefato (escola_id, ano_letivo_id) where criado_por is not null`. De data: `(escola_id, <data>)` em `mensagem_tutor`, `sinal_tutor` e `mensagem_agente`; `reivindicacao` (decididas); `material` (excluídos); `usuario (escola_id, desativado_em)` parcial; `vinculo` (encerrados). Troca de nome: `(escola_id, id)` parcial de texto não nulo em cada coluna da lista. Novas: as de `pedido_titular`, `arquivo_titular (escola_id, expira_em)`, `incidente_escola (escola_id) where confirmado_em is null`. A tarefa da migration entrega o `EXPLAIN` da eliminação (aluno e professor, com volume de Tutor na escola), da prévia e de cada lote |
| Migration | compatível: a 0024 e a 0028 (`consumo_ia_provedor`: a coluna `provedor` e o check que a prende ao envio externo) só expandem, e a exigência de `provedor` vai num release posterior (seção 3). O `migrar` roda numa transação, então `NOT VALID` seguido de `VALIDATE` no mesmo arquivo não alivia a trava: a partir do staging, cada check vai em arquivo próprio. Índice sem `concurrently` enquanto não há staging nem piloto; a partir do staging, `concurrently` fora de transação. Rollback: o código anterior ignora `eliminacao_agendada_em`, e isso fica no runbook |
| Quando cada dependência cai | banco: 503 tipado e nova tentativa; Redis de fila: aceito e despachado depois; storage: "em preparação", e baixar dá `INDISPONIVEL` |
| Métrica e alerta | duas noites seguidas sem todas as categorias da escola com `concluida = true` (tarefa 3.0: `expurgo.noites_incompletas{escola_id}`, de 0 a 2, medida pelo worker-lote a cada 5 min; a noite é o dia local de `em` no fuso da escola, de ontem para trás; a categoria sem linha conta como não concluída; a noite anterior à primeira execução da escola não conta, e a escola que nunca rodou não tem série; a regra dispara com a série em 2 por 1 min, `infra/grafana/alertas/expurgo-noites-incompletas.yaml`; o lote que falha grava a categoria com `concluida = false` antes de o erro subir, para a escola cujo expurgo falha desde a primeira noite também ter série; numa escola a oeste de São Paulo, uma execução que passa da meia-noite local divide as categorias entre dois dias, pendência no `TODO.md`); incidente sem confirmação em 24 h (tarefa 9.0: `incidente.horas_sem_confirmacao{escola_id}`, medida pelo worker-lote a cada 5 min, em horas desde o `conhecido_em` do incidente mais antigo da escola sem confirmação, e só a escola com pendente tem série; a regra `infra/grafana/alertas/incidente-sem-confirmacao.yaml` dispara acima de 24 por 1 min; a base `MedicaoPorEscola` é do laço, da lista de escolas e da exportação, e a medição do expurgo passou a herdar dela); pedido `agendado` mais de 48 h depois de `eliminar_em` (tarefa 15.0: `eliminacao.horas_vencida{escola_id}`, em horas desde o `eliminar_em` do mais antigo já vencido, medida pelo worker-lote a cada 5 min, e só a escola com eliminação vencida tem série; `infra/grafana/alertas/eliminacao-vencida.yaml` dispara acima de 48 por 1 min; uma interrupção pela janela letiva é esperada e cabe nas 48 h); `em_preparacao` por mais de 2 h. Cada um com parágrafo no runbook e linha no `test:infra` |
| Cenário de teste de carga | o "justiça entre escolas" ganha uma fase, entre a base e a carga (`infra/scripts/expurgo-da-carga.ts`, chamada por `infra/scripts/carga.ts`): a escola A expurga 1 milhão de linhas vencidas e troca um nome, pelo worker de lote, enquanto a B usa a fila interativa e o Tutor pela rota, com o adaptador falso de latência simulada (`IA_LATENCIA_FALSA_MS`). |

Tarefa 19.0, como ficou no código:
- **A semente da A** é SQL (`semearEscolaA`): 250 mil execuções do Tutor, as 500 mil mensagens delas e 250 mil consumos com texto,
  todos de 13 meses atrás (acima do padrão de 12), o ano de uso de um titular (execuções do Tutor, trocas recentes, artefatos e
  execuções do professor com o nome) e o `pedido_titular` de eliminação `agendado` e vencido. A A fica sem dia letivo na fase
  (`liberarJanelaDaA`), para o lote rodar na hora.
- **O job do expurgo da A** é gravado em `job_registro` como a rotina da noite o grava (lote, prioridade 3, não urgente, a data da
  noite como chave), 10 s depois de o k6 começar; o worker de lote o executa e enfileira o `titular.eliminar`. O k6 da fase é o da
  carga da B, com o p95 da base mais 500 ms no threshold.
- **O que reprova**, em `julgarResultadoDoExpurgo`: `statement_acima_de_2s` (o `max_exec_time` do `pg_stat_statements`, que o compose
  de carga carrega, a partir de `TETO_DA_MEDIDA_MS` = 1,5 s, abaixo do `statement_timeout`; **ou** statement cancelado pelo
  `statement_timeout`, contado no log do Postgres da fase por `contarStatementsCancelados`, porque o cancelado não entra no
  `max_exec_time` e o executor repete o job), `statements_sem_amostra` (inclui o log que não foi lido), `espera_b_no_expurgo` (o p95
  dos jobs da B **criados durante o trabalho da A**, e não o dos dois minutos do k6, porque o trabalho dura segundos),
  `turno_b_no_expurgo` (o p95 do turno do Tutor da B nesse intervalo, na base mais 500 ms), `sem_amostra_da_b` (menos de 10 jobs da
  B, ou menos de 5 turnos do Tutor da B, nesse intervalo), `expurgo_incompleto`, `troca_de_nome_incompleta` e `job_da_a`.
- **O Tutor da B** exerce o turno pela rota `POST /v1/tutor/mensagens`, lido em `GET /v1/execucoes/:id`, com 30 alunos sintéticos
  (grupo `b_tutor` de `ops:sessao-sintetica`), 1,5 turno por segundo na `base` e na `expurgo` (não na `carga`), com o adaptador falso de
  latência simulada: a variável nova `IA_LATENCIA_FALSA_MS` (`config-ia.ts`, `provedor.ts`, `infra/compose.yml`, `.env.example`; 300
  em `infra/carga.env`). A semente é SQL (`semearTutorDaB`): o ano em curso, uma turma e o vínculo confirmado de cada aluno da B; sem
  sala, atividade nem material, o turno não lê trechos. O mínimo de 5 turnos vem do teto de 120 pedidos de IA por minuto por
  escola. O `turno_b` do k6 vai do POST à conclusão (a API não devolve datas) e o critério da fase lê `criada_em` a `concluida_em`
  no banco (`lerTurnoDaBNaJanela`). O cenário "Tutor em sala", com sala e material, segue em `TODO.md`.
- **O controle negativo** (`VAGAS_POR_ESCOLA_DESLIGADAS=true`) não roda a fase: ela não depende da vaga por escola.
- **A escrita a mais dos índices** de anonimização por turno do Tutor (4.0) é medida por linha, em `execucao_agente` e `consumo_ia`, e
  só informada (`medirEscritaDosIndices`).

## 8. Uso de IA

Não se aplica.

## 9. Frontend

**Coordenação.** O item **Privacidade** ("Seus dados e a lei") entra no grupo Conformidade, com a aba no endereço:
- **Onde o item fica (validação, rodada 1, M2).** A lateral da coordenação é uma lista plana desde o MVP: os três grupos
  de `docs/interface.md` 11.1 são *proposta*, e nenhum item tem grupo (`apps/web/src/areas/navegacao.ts`). Por isso
  Privacidade entrou no **fim da lista**, que é onde o grupo Conformidade fica, sem rótulo de grupo, e passa a ele
  quando a lateral ganhar os grupos (`TODO.md`, "Marca e interface"). O RF20 não muda: o item, as quatro abas e a
  prova dele (e2e em `chromebook` e `celular`, com acessibilidade) são os mesmos. Construir os grupos mexe na casca de
  todos os itens da coordenação e não é desta funcionalidade.
- **Pedidos:**
  - "Registrar pedido" abre uma busca disparada por Enter ou botão, com o resultado anunciado por `aria-live` e o 429
    em texto;
  - na lista, cada titular aparece com turma ou vínculos;
  - o diálogo de confirmação mostra nome, papel, turma, tipo, quem pediu, chegada e a prévia. Com `homonimo`, avisa:
    "Há outro aluno com o mesmo nome completo nesta escola. O nome não será trocado nos textos livres." Na eliminação,
    usa a família `perigo` e explica os 7 dias e o que a escola guarda no sistema de gestão;
  - o detalhe tem o prazo ("faltam 4 dias, até 20/10"; vencido com texto e ícone), o compartilhamento, **Concluir**,
    **Cancelar** (com diálogo dizendo que o acesso volta), **Corrigir nome** (no pedido de correção) e **Baixar a
    versão da escola**. Este último é um botão `oficial` com diálogo que diz o que o arquivo contém, que traz a
    conversa do Tutor, que pede a finalidade, que fica registrado, e que o arquivo deve ser entregue ao titular e
    apagado do computador em seguida;
  - **Corrigir nome** mostra o nome atual e o novo antes de confirmar, e aponta para a lista e a turma da A1 quando a
    correção é de turma ou vínculo;
  - "em preparação" atualiza a cada 10 s, até ficar pronto, e para com a aba escondida;
  - a tela avisa que o aluno que nunca reivindicou o nome está na lista da turma.
  - **Tarefa 16.0, como ficou no código** (`apps/web/src/areas/coordenacao/privacidade/`: `Pedidos.tsx`, `RegistrarPedido.tsx` e
    `textos-dos-pedidos.ts`; `apps/web/src/api/privacidade.ts`):
    - **A aba `pedidos` é a primeira e a que a Privacidade abre** (`ABA_INICIAL_DA_PRIVACIDADE`); a retenção, as empresas e os
      incidentes seguem na ordem em que nasceram. Endereço sem aba, ou com aba que não existe, abre os pedidos.
    - **A lista** é `useInfiniteQuery` sobre `GET pedidos` (a lista não fica guardada fora da tela, `gcTime: 0`, e por isso cada
      abertura lê de novo: outra pessoa da coordenação pode ter registrado, e a eliminação muda de estado na fila, não na tela;
      nenhuma leitura sai sozinha depois, nem ao voltar o foco nem quando a rede volta, porque cada uma é auditada). Cada linha tem pessoa, turma, pedido, quem pediu,
      chegada e a situação em texto com o selo (Recebido, Em preparação, Pronto, Eliminação agendada, Concluído, Cancelado). O
      titular que já saiu aparece como "Titular eliminado", com "Não consta" na turma. A API entrega a página **na chegada mais
      recente primeiro e no id no empate** (correção `2026-10-10-ordem-da-lista-de-pedidos`, que fechou a dívida desta tarefa:
      até ela a API paginava por id e a tela só ordenava as páginas já lidas); a tela mantém a mesma chave, e o pedido
      recém-registrado abre a primeira página. "Ver mais pedidos" lê a seguinte (50 por página). Quatro estados: carregando, erro com "Tentar de novo", vazio (o
      convite a registrar) e o dado. O aviso do aluno da lista é uma faixa fixa, com o link para a Estrutura.
    - **A busca** é `POST titulares/busca`, disparada **só** por Enter ou pelo botão, e só com 3 letras ou mais (o campo diz
      o que falta; nenhuma requisição sai). O resultado mora **só no estado do diálogo** (`useEnvioUnico`, `gcTime: 0`), nunca
      no cache de consultas, e é anunciado por região viva (`role="status"`, "N pessoas encontradas"). Cada pessoa é um
      `radio` com o nome, o papel, a turma e a matrícula, que separam dois homônimos. O 429 (`LIMITE_EXCEDIDO`) tem texto
      próprio que diz esperar um minuto.
    - **O pedido tem três campos** (tipo, quem pediu, o dia em que chegou, que começa em hoje no fuso de São Paulo e não passa
      de hoje, como a API), conferidos antes de abrir a confirmação (`validarOPedido`, com o dia que não existe, como o 31/02,
      recusado). O pedido nasce com a pessoa escolhida, e escolher outra recomeça tipo e quem pediu. O que a pessoa digitou e escolheu não passa de um diálogo para o seguinte.
    - **A confirmação** é o `DialogoDeConfirmacao`: quem, papel, turma, pedido, quem pediu e chegada, o efeito de cada tipo e
      a **prévia lida na hora** (`GET previa`, `gcTime: 0`, porque cada leitura é auditada e traz o que a escola guarda da pessoa). O botão só liga
      com a prévia na tela, que é onde mora o `homonimo`; a prévia que falha mostra o erro com "Tentar de novo" e mantém o
      botão desligado. Aluno: contagem por categoria; professor: só as categorias de cadastro e vínculo, **sem número**
      (D64). A eliminação é `perigo`, com os 7 dias e o aviso do que a escola guarda fora do sistema; os outros tipos são
      `oficial`. Cancelar fecha tudo e não registra.
    - **A `chaveEnvio` nasce quando a confirmação abre** (`sortearIdDoPedido`, agora em `componentes/id-do-pedido.ts`, com o
      reexport em `operacao/pedidos-do-painel.ts`, para a escola não baixar o chunk da operação) e vale até o diálogo fechar:
      o clique duplo e o reenvio depois de a rede cair levam a mesma chave e o servidor devolve o mesmo pedido; uma abertura
      nova sorteia outra. A queda de rede diz que o pedido não será registrado duas vezes.
    - **Depois do registro**, a mutação espera `invalidateQueries` da lista (que cancela a leitura que estava no ar: a resposta
      atrasada de antes não vence) e só então o diálogo fecha, com o anúncio "Pedido registrado: <tipo>, de <nome>." e o foco
      de volta no botão "Registrar pedido".
    - **Testes:** `textos-dos-pedidos.test.ts` (as regras sem React) e `e2e/pedidos-do-titular.spec.ts`, nos projetos
      `chromebook` e `celular`; `e2e/privacidade.spec.ts` passou a abrir a retenção pela aba. O que o clique fez se confere no
      banco (`pedido_titular`), e não só na tela.
  - **Tarefa 17.0, como ficou no código** (`apps/web/src/areas/coordenacao/privacidade/`: `DetalheDoPedido.tsx`,
    `AcoesDoPedido.tsx`, `textos-do-pedido.ts` e `preparacao-do-arquivo.ts`; `apps/web/src/api/privacidade.ts`):
    - **O detalhe é uma rota**, `/coordenacao/privacidade/pedidos/<id do pedido>`, aberta pelo nome da pessoa na lista, num
      pedaço (`lazy`) só dele para a aba não pagar pelos diálogos. O endereço leva só o id; o título da aba é "Pedido de
      titular" e nunca diz o nome. "Voltar para os pedidos" volta à aba.
    - **Cada leitura do detalhe é auditada** (`pedido.lido`), e por isso a consulta não relê ao voltar o foco nem quando a
      rede volta, e o pedido não fica guardado fora da tela (`gcTime: 0`). Lê ao abrir, depois de cada ação e no
      "Atualizar". A única leitura sozinha é a do pedido **`em_preparacao`**: a cada 10 s e só com a aba à vista
      (`agendarPreparacao`, que usa a mesma `agendarRelitura` dos 15 s da lista do professor). Ao ficar pronto, anuncia "O
      arquivo ficou pronto." e deixa de reler.
    - **O que cada seção diz.** "O pedido": pessoa e turma (ou "Titular eliminado"), tipo, quem pediu, chegada, situação em
      texto com o selo, e a orientação do tipo e do estado (a eliminação agendada diz que o acesso está suspenso e que o
      cancelamento o devolve; a concluída diz se o nome foi trocado nos textos livres, sem dizer onde, RF15). "Prazo da
      declaração completa": 15 dias de calendário contados da chegada (`PRAZO_DA_DECLARACAO_COMPLETA_DIAS`, LGPD, art. 19, II),
      "Faltam N dias, até DD/MM/AAAA" em `pendente`, o dia do vencimento ainda é prazo, o vencido diz "vencido há N dias" em
      `erro` com o ícone do selo, e o concluído ou cancelado diz que não há prazo. "Empresas que receberam dado desta
      pessoa": a foto do pedido em tabela (vira lista abaixo de 768 px), com o nome pelo cadastro da escola (casa pela chave, e
      na chave recadastrada vale a empresa vigente na última chamada), "Provedor não cadastrado: <chave>" quando não há, o
      período e a origem (rastro ou período), e o aviso de que a escola precisa avisar cada uma (LGPD, art. 18, § 6º).
    - **As ações dependem do tipo e do estado**, as mesmas regras da API (`acoesDoPedido`): **Concluir** em acesso,
      portabilidade, compartilhamento e correção abertos; **Cancelar eliminação** só em `agendado`; **Corrigir nome** no
      pedido de correção `recebido` ou `pronto`, com a pessoa ainda existindo; **Baixar a versão da escola** em acesso e
      portabilidade `pronto`. O que a API recusaria a tela não oferece.
    - **Os diálogos** são o `DialogoDeConfirmacao` (o foco começa no texto, o botão de recusar tem o mesmo tamanho): o
      resumo (quem, pedido, quem pediu, chegada, situação), o efeito e o aviso do que fica registrado. Concluir e baixar são
      `oficial`. O cancelamento diz que o acesso volta com a mesma senha e que nada é apagado, e o botão que fecha se chama
      "Manter a eliminação", porque "Cancelar" ao lado de "Cancelar a eliminação" não diria qual desfaz o quê. Corrigir o
      nome mostra "Nome atual" e "Nome novo" no resumo enquanto se digita, recusa o nome igual ao atual e avisa que o nome
      anterior em texto livre só sai quando o prazo de guarda dele passa (seção 13). Baixar pede a **finalidade**, em lista
      fechada (entregar à própria pessoa ou ao responsável legal), diz o que o arquivo traz, que traz a conversa do Tutor e
      nunca a do professor com o Assistente, que o download fica registrado e que o arquivo se entrega e se apaga do
      computador em seguida.
    - **O download** é um `POST pedidos/:id/arquivo` (cada clique é um registro), e a URL assinada de 5 minutos vai direto a
      um link temporário clicado (`baixarPorUrl`): não passa por estado, texto da tela nem endereço. O anúncio depois
      diz o nome do arquivo e repete o que fazer com ele.
    - **A ação só termina com a leitura nova**: a mutação espera `invalidateQueries` do detalhe (que cancela a leitura
      que estava no ar, e por isso a resposta atrasada de antes não vence), e só então o diálogo fecha com o anúncio; a lista
      não entra: está em outra rota, tem `gcTime: 0` e é relida quando a aba abre de novo. Um
      clique só decide (`useEnvioUnico`). A falha que diz que o pedido mudou (`PEDIDO_EM_ESTADO_INVALIDO`, `NAO_ENCONTRADO`) relê a
      página, deixa o diálogo com o texto do que mudou e só "Fechar", e a página mostra a situação de agora. O foco, quando o
      botão que abriu o diálogo saiu junto com a ação, fica no bloco do pedido.
    - **O que o DTO não traz**, e a tela por isso não diz: o papel do titular, o dia da eliminação (`eliminarEm`) e se a pessoa
      tem conta ativa. A orientação fala em "7 dias depois do registro" e não numa data; a versão da escola que não existe
      (conta ativa, ou arquivo com mais de 7 dias) é a falha do download, com o texto dos dois casos, e não um botão escondido.
    - **Testes:** `textos-do-pedido.test.ts` (prazo, ações por tipo e estado, nome novo, textos da eliminação e das empresas),
      `preparacao-do-arquivo.test.ts` (o relógio de 10 s e a aba escondida), `api/privacidade.test.ts` (as leituras que não
      saem sozinhas e as ações) e `e2e/pedido-do-titular.spec.ts`, nos projetos `chromebook` e `celular`, com o worker de
      verdade e a auditoria conferida no banco.
- **Por quanto tempo guardamos** (retenção).
- **Empresas que recebem dados** (suboperadores).
- **Incidentes.** Tarefa 10.0, como ficou no código: os incidentes da escola (os sem confirmação primeiro), um cartão por
  incidente com todos os campos do DTO, o estado dito por extenso ("Aguardando a confirmação da coordenação" ou "Recebimento
  confirmado em <data e hora>") e, nos que esperam, "Confirmo que recebi". O prazo legal da escola vem em texto fixo, numa
  faixa `info` no alto. **Sempre relê ao abrir** (`refetchOnMount: 'always'`), porque o aviso da coordenação lê uma vez por
  sessão e outra pessoa pode ter confirmado desde então. Quatro estados: carregando, erro com "Tentar de novo", vazio
  ("Nenhum incidente afetou esta escola") e o dado.

**Aviso de incidente.** É um diálogo com todos os campos do DTO, "Confirmo que recebi" e "Ver depois". Com "Ver
depois", fica uma faixa fixa até a confirmação, e o Sair continua alcançável.
- **Tarefa 10.0, como ficou no código.** O aviso mora na **área da coordenação** (`areas/coordenacao/rotas.tsx`, num pedaço
  próprio por `import()`), e não na `CascaDaEscola`, que é dos três papéis: a área só monta para a coordenação, e a casca ficaria
  com a leitura e o diálogo de um papel só. Aparece antes de qualquer tela da coordenação.
- **Uma leitura por sessão** é `staleTime: Infinity` na consulta do aviso; a sessão nova esvazia o cache (`main.tsx`), a aba
  Incidentes relê ao abrir e a confirmação relê. A consulta é a mesma nos dois lugares (`consultaIncidentes`), e a confirmação
  numa delas atualiza a outra.
- **Um aviso por vez.** Com mais de um pendente, o diálogo mostra o primeiro da lista com "N avisos esperam a sua confirmação.
  Este é o primeiro." e, confirmado, o seguinte; a faixa conta quantos esperam.
- **"Ver depois"** e o Esc fecham o diálogo e deixam a faixa (`role="region"`, sem botão de fechar), com "Ver o aviso", que reabre
  o diálogo e recebe o foco. O adiamento é estado da área: sair, entrar de novo (a coordenação sempre passa pelo segundo fator, que
  é tela própria) e trocar de escola o desfazem. "Sair" fica à mostra na casca (barra do topo a 360 px, lateral no computador).
- **O foco começa no texto**, e não no botão que confirma. Os dois botões têm o mesmo tamanho. Falha da confirmação aparece no
  diálogo (ou no cartão) em texto do catálogo, sem fechar nada. Se a leitura falha, o aviso não aparece e a tela não quebra: a
  aba tem o erro e o "Tentar de novo".

**"Meus dados".** Esta fatia cria o item **Privacidade** no rodapé fixo do aluno (`docs/interface.md` 11.1), por
enquanto só com "Meus dados", alcançável também na gaveta a 360 px. O professor o acha no menu da pessoa.
- **Vazio:** "Para receber uma cópia dos seus dados, peça à coordenação da escola."
- **Outros estados:** "Estamos preparando o seu arquivo. Volte em alguns minutos." (atualiza a cada 10 s, como a da
  coordenação) e "O arquivo ficou disponível por 7 dias e foi apagado. Para receber de novo, peça à coordenação."
- **Escola:** a tela diz que mostra só os pedidos da escola ativa.
- **Antes de baixar:** avisa o que o arquivo contém e que, em computador da escola, é preciso apagá-lo depois.
- **Tarefa 18.0, como ficou no código** (`apps/web/src/componentes/meus-dados/`: `MeusDados.tsx` e `regras.ts`;
  `apps/web/src/api/meus-dados.ts`). Uma tela só para as duas áreas, em `componentes/` (a convenção dos pedaços: tela de duas
  áreas não mora em uma delas, e vira `parte-*`), com o `titulo` e a `secao` que cada área dá: "Privacidade", com a seção "Meus
  dados" dentro, no aluno (`/aluno/privacidade`); "Meus dados", no professor (`/professor/meus-dados`).
  - **O lugar.** `areas/navegacao.ts` ganhou `RODAPE_DA_LATERAL` (o aluno tem "Privacidade") e `MENU_DA_PESSOA` (o professor tem
    "Meus dados"), e a coordenação não tem nenhum. A casca os desenha em dois `nav` com nome ("Rodapé", "Sua conta"), com o mesmo
    `ItemDaLateral` das seções: mesmo alvo, mesmo foco e, no trilho, o ícone com a dica. Nenhum dos dois entra em `NAVEGACAO`, e o
    `navegacao.test.ts` prova que nenhum caminho do pé repete o de uma seção.
  - **A leitura.** `consultaMeusDados` (`GET /v1/meus-dados`, `gcTime: 0`): a resposta é de uma pessoa sobre ela mesma e não
    fica na memória do computador depois de a tela sair; a troca de pessoa ou de escola esvazia o cache (`main.tsx`). A lista é
    ordenada na tela, pela chegada, porque a API entrega pelo id (uuidv7), que não é a chegada.
  - **O resumo.** `linhasDoResumo` devolve só as categorias com registro, na ordem do catálogo de retenção, com o rótulo do
    titular (`ROTULO_DA_CATEGORIA_PARA_O_TITULAR`, em `regras.ts`): segunda pessoa e o que existe da pessoa. É a variante da
    `ROTULO_DA_CATEGORIA_NA_PREVIA` da prévia da coordenação (`areas/coordenacao/privacidade/textos-dos-pedidos.ts`, que fala da
    pessoa em terceira); a `descricao` do catálogo de retenção é a regra de guarda e não aparece nesta tela.
    Cada rótulo é conferido contra a cláusula de `contagemPorCategoria` (`apps/api/src/privacidade/titulares.repository.ts`), para
    o aluno e para o professor: onde a contagem liga a linha à pessoa por dois caminhos (`reivindicacao_decidida`: o pedido feito
    no nome dela na lista, ou o que ela decidiu; `material_excluido`: o que ela enviou ou excluiu), o rótulo diz os dois.
  - **Os estados do arquivo** (`situacaoDoArquivo`): `preparando` (acesso ou portabilidade `em_preparacao`, sem arquivo);
    `disponivel` (a API diz que vale **e** o `expiraEm` ainda não passou: a aba aberta por dias não oferece o botão de um
    arquivo que já saiu); `apagado` (`expirado` na API, ou passou); `nenhum` (compartilhamento, correção, eliminação). O botão
    só existe em `disponivel`. O relógio de 10 s (`agendarPreparacao`) reaproveita `agendarRelitura` da coordenação: só com
    pedido `em_preparacao`, com a aba à vista, relendo na hora ao voltar; o anúncio "O seu arquivo ficou pronto." sai quando um
    pedido que estava em preparação passa a `pronto`.
  - **O download.** `baixarMeuArquivo` é `POST /v1/meus-dados/:id/baixar` com corpo `{}`, com o id escapado; o endereço assinado
    de 5 minutos sai direto para `baixarPorUrl` (sem estado, sem texto, sem endereço da tela). O diálogo é o
    `DialogoDeConfirmacao` em `oficial`, com o resumo (o pedido, a chegada, "Disponível até"), o que o arquivo traz e o aviso do
    computador compartilhado; o clique duplo manda uma chamada só (`useEnvioUnico`). O `NAO_ENCONTRADO` (o arquivo saiu enquanto
    a pessoa lia) diz que ele não está mais disponível, desliga o botão e relê a lista.
  - **Nenhuma regra nova no servidor.** A API é a da 13.0; a leitura de "Meus dados" não é auditada, e o download é
    (`titular.arquivo_baixado`, finalidade `acesso_do_proprio_titular`).

**Login suspenso.** "Seu acesso está suspenso a pedido. Fale com a coordenação da escola."
(`MENSAGENS_DE_ERRO.ACESSO_SUSPENSO`). É a tarefa 20.0, e nada muda na API.
- **Nas entradas, é o texto da falha, onde a falha da entrada já aparece:** o e-mail, a matrícula, o login por cima da tela e a
  volta da conta Google ou Microsoft (`?falha=acesso_suspenso`). O código já chega lá pelo catálogo; a 20.0 só prova.
- **Na renovação, a sessão da aba acaba.** O 403 `ACESSO_SUSPENSO` de `POST /v1/sessao/renovar` é tratado num lugar só, em
  `renovarSessao` (`apps/web/src/api/sessao.ts`), que serve à aba que abre pelo cookie, à chamada com o token vencido e ao
  "Sair": a aba esquece o token, esvazia o cache de consultas e passa ao estado `suspensa`. Até a 20.0 ele caía em
  `indisponivel`, com um "Tentar de novo" que não adianta, ou subia como erro de cada consulta, com o dado da pessoa em cache.
- **A tela "Acesso suspenso"** é o que `Protegida` mostra em `suspensa`: o texto, sem "Tentar de novo" e sem formulário, e o
  link "Ir para a entrada", que deixa a aba `anonima`. O link leva a `/e/<slug>` quando a aba sabe que quem estava era aluno,
  e a `/entrar` no resto, inclusive depois de recarregar, quando a memória já não tem o endereço da escola.
- **O que não muda:** 5xx e queda de rede continuam `indisponivel`, sem deslogar ninguém (regra 80, item 6), e o 401 continua
  como era. Em `suspensa` nenhuma chamada sai da aba, e o "Sair" não deixa aviso de saída pendente: a API já encerrou as
  sessões e apagou o cookie.
- **Como ficou no código (tarefa 20.0).** `suspensa` é um destino de `encerrarLocalmente` (`apps/web/src/api/sessao.ts`),
  com o cache esvaziado uma vez e a memória de quem estava (`quemEstaNaSessao`) mantida, para o link saber o caminho. Vale
  de qualquer estado **menos `anonima`**: a renovação que estava no ar quando a pessoa clicou em "Sair" e volta 403 depois
  dele não devolve a aba à tela, porque a saída é final (a mesma barreira que o `vencida` já tem). Em `suspensa`,
  `renovarSessao` e `chamarComSessao` recusam sem chamar a API com `ACESSO_SUSPENSO` (a consulta, a renovação e o aviso de
  atividade), `abrirSessaoPeloCookie` não tenta de novo, e o `ACESSO_SUSPENSO` da renovação no "Sair" é tratado como o
  `NAO_AUTENTICADO` (a API já encerrou, não há o que avisar). O link "Ir para a entrada" chama `sairDaSessaoSuspensa`, que só
  age em `suspensa`, e troca a entrada do histórico (`replace`), para o Voltar não levar à área de quem estava.
- **Limite declarado:** a segunda aba do mesmo navegador não mostra a tela. O 403 da primeira apagou o cookie, a renovação da
  segunda recebe 401 e abre o login por cima, em que a senha certa mostra o mesmo texto.

**Peças da A1.** Tabela que vira lista abaixo de 768 px, diálogos e os quatro estados. O JSON nunca é renderizado.

## 10. Testes

Estão em `cenarios.md`, por RF e por camada: unidade, integração com Postgres real e relógio injetado, E2E em
`chromebook` e `celular` com acessibilidade, `test:infra` dos alertas, isolamento e concorrência em paralelo. As
sentinelas do arquivo e da troca de nome saem da mesma `CLASSIFICACAO_DAS_TABELAS` do teste de arquitetura, então uma
tabela nova entra nelas sozinha.

## 11. Conformidade com as regras

| Regra | Como é atendida | Desvio e justificativa | Documento |
|---|---|---|---|
| 00 | trabalho demorado em fila; ciclo de vida no nucleo | — | — |
| 10 | escopo do contexto | os quatro da seção 6; o único novo é o da rotina | seção 6 |
| 20 | mapa na tarefa da migration; storage privado; auditoria de leitura | a conversa do Tutor na versão da coordenação | PRD, seção 6 |
| 70 | seção 7b | — | — |
| 80 | lote não urgente, vaga por escola, travas no banco | índice sem `concurrently` até o staging | seção 7c |

As regras 40 e 50 são atendidas sem desvio (`cenarios.md`; seção 9).

## 12. Premissas não verificadas

- ✅ **VERIFICADO na 13.0** (`packages/nucleo/src/titular/armazem-s3.int.test.ts`, contra o SeaweedFS do compose): o SDK S3 assina a
  URL de GET, o SeaweedFS a aceita, devolve `Cache-Control: no-store` e `Content-Disposition: attachment; filename="…"` pelos
  `response-*` assinados, recusa a URL de outra chave e a vencida, e não abre o objeto sem assinatura. A API assina (não serve o
  objeto), com o endereço público (`STORAGE_URL_PUBLICA`); a porta tem uma implementação falsa (`ArmazemEmMemoria`).
- A portabilidade não tem regulamento da ANPD (LGPD, art. 18, V).

## 13. Riscos técnicos

- **Mover o ciclo de vida** quebra importações. É a primeira tarefa, sem mudar comportamento.
- **Troca de nome em `jsonb::text`.** É coberta pelo teste com apóstrofo, acento e metacaractere (15.0: o padrão é testado no
  próprio Postgres, com aspas, barra invertida e colchetes; o resultado que não é JSON falha a faixa e o job).
- **Autor `rotina`.** O check restringe as ações em que ele pode aparecer (0036, testado nas quatro aceitas e em cinco recusadas); o apelido
  `rotina` é recusado na criação de operador, no comando e no check da tabela.
- **Lote de `trabalho_do_aluno`** com a cascata pode passar de 2 s. A tarefa mede, e baixa o lote se precisar.
- **Limite conhecido:** a troca de nome procura só o nome atual. O nome anterior a uma correção que tenha ficado em
  texto livre só sai pelo expurgo, no prazo da categoria. A tela de Corrigir nome avisa isso.
- **Limite conhecido da grafia** (correção `2026-12-23-eliminacao-quebras-e-controles`; linhas no `TODO.md`): a troca não acha o nome
  com caractere invisível no meio (U+00AD, U+200B a U+200D), com travessão ou sinal de menos no lugar do
  hífen, nem logo depois de um `\u000b` escrito como texto.
- **Realtime:** hoje só o namespace `/sistema`, sem dado de pessoa. O modo sala (F10) derruba o socket da sessão
  encerrada.
