# Guia do desenvolvedor

Para quem chega no código do Turmma. Em meia hora você sabe onde cada coisa fica, como uma requisição anda, como criar
um endpoint, uma tabela, um job ou uma tela, e o que a máquina não deixa você fazer errado.

A skill `receitas-de-codigo` aponta a receita da §5 pelo assunto, e a esteira confere que ela continua apontando para cá.

Antes deste guia, leia o `CLAUDE.md`, ao menos "Em uma frase" e "As seis regras que não se negociam". Depois deste,
leia a regra de `.claude/rules/` da área em que você vai mexer.

> **A regra de idioma (D81).** A peça técnica tem o nome do framework, em inglês: `Controller`, `Service`,
> `Repository`, `Module`, `Pipe`, `Guard`, os hooks `use…`. O conceito do domínio fica em português, pelo
> `docs/glossario.md`: `turma`, `nota`, `matricula`, `anoLetivo`. Por isso você vai ver `TurmaController` e
> `turma.repository.ts`. O que ainda tem nome próprio, por misturar uma palavra do domínio com a peça, está na §9 com o padrão que implementa.

---

## 1. Em cinco minutos

**Stack:**
- **Backend:** NestJS 12 e TypeScript, com Postgres 18 pelo Drizzle e BullMQ sobre Redis.
- **Frontend:** React 19, Vite, TanStack Query, wouter e Tailwind 4.
- **Testes:** Vitest e Playwright.
- **Infra:** tudo sobe com `docker compose up`.

É um monorepo com npm workspaces, o equivalente a um projeto Maven multi-módulo:

```
packages/shared      contrato: esquemas zod de pedido e resposta, ErrorCode, matriz de permissão, filas
packages/core      infraestrutura do backend: contexto, guardas, erro, schema e migrations, fila, IA, log
apps/api             API REST (NestJS): controllers, services, repositories, por módulo de domínio
apps/despachante     lê o outbox (job_registro) e publica no BullMQ, respeitando as vagas de cada escola
apps/worker          executa os jobs do BullMQ, por fila (interativa, normal, lote)
apps/realtime        WebSocket (socket.io). Hoje só o canal /sistema
apps/web             SPA React: coordenação, professor e aluno; a operação Turmma em rota própria
e2e/                 testes Playwright do fluxo inteiro
infra/               compose, Dockerfiles, borda (Caddy), observabilidade, carga (k6), testes de infra
tools/               guardas de lint, scripts da esteira, apoio de teste, processo de construção
docs/                produto, decisões, LGPD, regulação, arquitetura, infra, runbook
```

**A direção das dependências é uma só: `shared` ← `core` ← `apps`.** A web depende só de `shared` e nunca de
`core`, porque o navegador não pode ver código de servidor. Os pacotes compilam nesta ordem: shared, core, api,
realtime, despachante, worker, web.

**O que não muda nunca** (o motivo está no `CLAUDE.md`):
1. Uma escola não vê nada de outra. O escopo é aplicado no repository, a partir do contexto, nunca de um parâmetro
   do cliente.
2. Aluno não tem e-mail, telefone, CPF, foto, endereço, data de nascimento nem diagnóstico (regra 20.2). Log nunca
   leva nome, matrícula, resposta, nota, conversa de tutor nem conteúdo de prompt (regra 20.9).
3. Nota só existe com autor humano. Em redação e discursiva, a IA não corrige, não avalia, não dá nota nem conceito,
   e não pré-corrige nem sugere nota ao professor (D55, regra 70.2a).
4. Nenhum módulo chama o provedor de IA direto: tudo passa pela porta `LLMProvider`.
5. Teste prova regra de negócio, não "retornou 200".
6. O horário de aula é sagrado: nada demorado dentro de request, e limite por usuário e por escola.

---

## 2. Se você vem do Spring Boot

| No Spring Boot | Aqui | Onde ver |
|---|---|---|
| Projeto Maven multi-módulo | npm workspaces (`apps/*`, `packages/*`) | `package.json` |
| Módulo `-api` com os DTOs, compartilhado | `packages/shared` (esquemas zod) | `packages/shared/src/estrutura/disciplina.ts` |
| `@Configuration` + `@Bean` | `@Module` do NestJS; o módulo que recebe configuração usa `static forRoot(config): DynamicModule` | `apps/api/src/app.module.ts`, `estrutura/estrutura.module.ts` |
| `@RestController` + `@RequestMapping("/v1/x")` | `@Controller('v1/x')` | `apps/api/src/estrutura/disciplina/disciplina.controller.ts` |
| `@Service` | classe de service, criada pelo módulo com `useFactory` | `estrutura/disciplina/disciplina.service.ts` |
| `@Repository` + filtro de tenant do Hibernate | repository do Drizzle que lê a escola por `requireEscolaId()` | `packages/core/src/estrutura/disciplina.repository.ts` |
| Entidade JPA | tabela do Drizzle, sem lazy loading e sem entidade gerenciada | `packages/core/src/db/schema/disciplina.ts` |
| Flyway | migrations do `drizzle-kit`, aplicadas pelo serviço `migrar` do compose | `packages/core/drizzle/` |
| Bean Validation (`@Valid` no `@RequestBody`) | esquema zod de `shared` com o `ZodValidationPipe` do NestJS | §5.1 |
| DTO de resposta (record) | esquema de resposta zod, aplicado com `.parse` no service | `disciplinaResponseSchema` |
| Spring Security filter chain | quatro guardas globais, nesta ordem: autenticação, limite, sessão, permissão | `app.module.ts`, `APP_GUARD` |
| `@PreAuthorize("hasRole(...)")` na rota | `@RequirePermissao('disciplina', 'criar')` sobre a `MATRIZ`: cobre **a rota e o papel**, não o objeto | `core/src/permissao/require-permissao.decorator.ts`, `shared/src/permissao/matriz.ts` |
| `@PostAuthorize` / `hasPermission(obj)` no objeto | o alcance `turma_vinculada` ou `proprio`, aplicado **no repository** com o usuário do contexto | `assistente/turma-do-professor.repository.ts` |
| `SecurityContextHolder` / `RequestContextHolder` (ThreadLocal) | contexto da requisição em `AsyncLocalStorage` | `core/src/context/context.ts` |
| Exceção de negócio + `@ControllerAdvice` | `DomainException(ErrorCode.X)` + `AllExceptionsFilter` | `core/src/error/` |
| `@ConfigurationProperties` + `@Validated` | `config.ts` com zod, que lista todos os erros de uma vez | `apps/api/src/config.ts` |
| `ApplicationEventPublisher` transacional / outbox | `JobOutbox` (transactional outbox) + despachante | `core/src/queue/job-outbox.ts`, `apps/despachante/` |
| `@RabbitListener` / `@KafkaListener` | processador do worker, registrado por tipo de job | `apps/worker/src/composition.ts` |
| `@Scheduled` | `JOB_SCHEDULES` (job scheduler do BullMQ) | `apps/worker/src/job-schedules.ts` |
| Spring AI `ChatClient` atrás de uma interface | porta `LLMProvider` e gateway `LLMGateway` | `core/src/ia/port.ts`, `llm-gateway.ts` |
| Actuator `/health`, graceful shutdown | `/saude` e `ReadinessController`; `GracefulShutdown` | `apps/api/src/system/readiness.controller.ts`, `core/src/runtime/graceful-shutdown.ts` |
| JUnit + Mockito | Vitest, projeto `unidade` (`x.test.ts`) | `vitest.config.ts` |
| `@SpringBootTest` + Testcontainers | Vitest, projeto `integracao` (`x.int.test.ts`), com Postgres e Redis reais no compose de teste | `tools/testes/integracao.setup.ts` |
| ArchUnit / Checkstyle | regras de ESLint em `tools/guardas/`, `dependency-cruiser` e testes de arquitetura | §7 |
| `mvn verify` | `npm run typecheck && npm run lint && npm run test` | §8 |

**O que é diferente de propósito:**
- **Outra escola responde 404, não 403** (regra 10.6): o 403 confirmaria que o id existe. O filtro global já
  converte o 403 do Nest em 404.
- **A guarda não protege o objeto.** A `PermissaoGuard` só barra o alcance `nunca`. Ter o papel de professor
  passa pela guarda; **aquela turma ser dele** é conferido no repository (regra 10.4). Sem isso, o professor lê
  qualquer turma da escola.
- **O service não recebe a escola por parâmetro.** O repository lê do contexto. Se você se pegar passando `escolaId`
  como argumento, pare e releia a regra 10.
- **A validação de saída é explícita.** O service passa a resposta pelo esquema de `shared`, e campo que não está no
  esquema não sai. Nunca se serializa a linha do banco.
- **Não há ORM com entidade gerenciada.** O Drizzle é SQL tipado: o que você escreve é a consulta que roda.

---

## 3. O caminho de uma requisição

```
navegador ──HTTP──▶ borda (Caddy) ──▶ api
  1. contextMiddleware           abre o contexto com o requisicaoId
  2. AuthGuard                   confere o JWT do "Authorization: Bearer", sem tocar o banco
  3. RateLimitGuard              rate limit por usuário e por escola (nunca só por IP)
  4. SessaoGuard                 lê a sessão no Postgres e grava escola, ano letivo, papel e usuário no contexto
  5. PermissaoGuard              @RequirePermissao(recurso, acao) contra a MATRIZ; só barra "nunca", que vira 404
  6. Controller                  valida a entrada pelo esquema de shared e chama o service
  7. Service                     regra de negócio; valida a resposta pelo esquema de shared
  8. Repository                  SQL com o escopo da escola (e do ano letivo) lido do contexto, e o alcance do objeto
                                 (turma_vinculada, proprio) pelo usuário do contexto
  ◀── AllExceptionsFilter        DomainException vira { erro: { codigo, mensagem, requisicaoId } }
```

- **O boot falha** se uma rota não tiver `@RequirePermissao` nem `@Public` (`PermissaoBootCheck`).
- **O access token** é um JWT de vida curta, guardado só na memória da web. A renovação é pelo cookie `educa_sessao`
  (`HttpOnly`, `SameSite=Strict`, `Path=/v1/sessao`).
- **O erro tem código, nunca texto livre.** A web decide pelo `codigo` (`ENTRADA_INVALIDA`, `CONFLITO`,
  `NAO_ENCONTRADO`…), nunca pelo status nem pela mensagem.

---

## 4. Onde fica cada coisa

**Na API, uma pasta por módulo de domínio** e, nos módulos que têm vários recursos (`estrutura/`, `operacao/`, `sala/` e
`atividade/`), uma subpasta por recurso, como o `nest g resource`, com o controller, o service e o repository dele lado a lado
(`estrutura/turma/turma.controller.ts`, `turma.service.ts`, `turma.repository.ts`). **Na web, a pasta se parte por assunto**
quando passa de ~20 arquivos de produção. Em toda a API e na web, um teste reprova a pasta que passar de 25
(`tools/guardas/tamanho-das-pastas.test.ts`).

```
apps/api/src/
  app.module.ts                módulos montados, guardas globais
  <modulo>/                    estrutura, professores, material, ia, assistente, artefato, entrega,
                               atividade, tutor, governanca, privacidade, sala, operacao, sistema, sessao
    <modulo>.module.ts
    turma/                     um recurso: o trio abaixo e os testes dele (nos módulos com vários recursos)
      turma.controller.ts
      turma.service.ts
      turma.repository.ts
    *.test.ts                  unidade, ao lado do código
  sessao/                      uma subpasta por fluxo (login/, convite/, refresh/, external/...) e tenant/, a
                               resolução da escola antes de haver sessão; de fora, só pelo sessao/index.ts
  credencial/                  as primitivas da entrada, sem módulo Nest: senha, hash, cookie, desafio,
                               LoginLockout e, em senha/, WindowCounter e HashBulkhead; de fora de
                               sessao/, só pelo credencial/index.ts
  http/pagination.ts            paginar e paginarPor, o corte da página de uma listagem
  operacao/escola/             criarRede e criarEscola, que o painel e o comando ops:escola chamam
  ops/                         só os comandos de terminal (npm run ops:*) e os repositories deles; nada de
                               apps/api/src importa daqui
apps/api/test/                 testes de integração: entre outros, os que cruzam módulos, os de arquitetura e os
                               HTTP de vários módulos; muitos módulos também têm *.int.test.ts ao lado do código

packages/shared/src/<modulo>/  esquemas zod de pedido e resposta do módulo
packages/core/src/
  db/schema/                   uma tabela por arquivo
  context/ identidade/ permissao/ error/ queue/ ia/ rate-limit/ log/ auditoria/ titular/ ...

apps/web/src/
  routes.tsx                    as rotas de topo; cada área carrega as dela com lazy
  api/                         cliente HTTP (apiRequest), sessão, consultas comuns
  components/ui/              o kit visual: Button, FormField, Dialog, Tabs, Table...
  components/                 peças de domínio usadas por mais de uma área
  areas/<papel>/<assunto>/     ex.: areas/professor/turmas/ — telas, hooks e consultas do assunto
  operacao/                    o painel da operação Turmma
```

---

## 5. Receitas

Cada receita aponta um exemplo real. Copie o exemplo e troque os nomes.

### 5.1 Um endpoint novo

Exemplo: a disciplina (`apps/api/src/estrutura/`, `packages/shared/src/estrutura/disciplina.ts`).

1. **Contrato em `shared`.** Escreva o esquema do pedido, sempre `.strict()`, e o da resposta. Exporte os dois em
   `packages/shared/src/index.ts`.
   ```ts
   export const criarDisciplinaRequestSchema = z
     .object({
       nome: z.string().trim().min(1).max(TAMANHO_MAXIMO_NOME_DISCIPLINA),
       area: z.enum(AREAS_DO_CONHECIMENTO).optional(),
     })
     .strict()
   export const disciplinaResponseSchema = disciplinaSchema
   ```
2. **Permissão.** Acrescente a ação na `MATRIZ` (`packages/shared/src/permissao/matriz.ts`), com o alcance de cada
   papel. O teste da matriz diz o que falta. **A guarda só aplica o `nunca`.** O `turma_vinculada` e o `proprio` são
   promessa da matriz que só o repository cumpre (passo 5): marcar a célula não protege nada sozinho.
3. **Controller.** Ele não tem regra: valida, chama o service e devolve.
   ```ts
   @Controller('v1/disciplinas')
   export class DisciplinaController {
     @Post()
     @RequirePermissao('disciplina', 'criar')
     create(@Body(new ZodValidationPipe(criarDisciplinaRequestSchema)) pedido: CriarDisciplinaRequest) {
       return this.disciplinas.create(pedido)
     }

     @Delete(':id')
     @RequirePermissao('disciplina', 'excluir')
     delete(@Param('id', IdPipe) id: string) { ... }   // id fora do formato responde 404, como o inexistente
   }
   ```
   O `ZodValidationPipe` é o da documentação do NestJS (*Pipes → Object schema validation*). Entrada inválida
   responde `ENTRADA_INVALIDA`. Em todo `*.controller.ts` de `apps/api/src` o lint não deixa passar `@Body()`, `@Query()`
   nem `@Param()` sem pipe, nem `@Req()` cru (só `sessao/` e `operacao/` leem cookie e IP da requisição). O parâmetro
   de caminho que não é um id e que, fora do formato, deve responder como o inexistente (`ferramenta`, `questao`, `slug`)
   leva `new ZodValidationPipe(esquema, { errorCode: ErrorCode.NAO_ENCONTRADO })`. A rota que aceita não receber corpo
   usa o esquema vazio com `.default({})` (`emptyOrMissingBodyRequestSchema`).
4. **Service.** A regra de negócio fica aqui, e a resposta passa pelo esquema:
   `return disciplinaResponseSchema.parse(linha)`. Quando não achar, lance `new DomainException(ErrorCode.NAO_ENCONTRADO)`.
5. **Repository.** É o único lugar que toca o banco. A escola vem do contexto, nunca do argumento:
   ```ts
   .where(and(eq(disciplina.escolaId, requireEscolaId()), eq(disciplina.id, id)))
   ```
   Tabela que varia por ano usa também `requireAnoEmCurso()`. Listagem é paginada por cursor (`paginar`, de
   `apps/api/src/http/pagination.ts`).
   **O alcance do objeto também é do repository**, e cada alcance tem o seu jeito:
   - **`turma_vinculada`:** um `exists` sobre o vínculo `confirmado` do usuário do contexto na turma da linha.
     - **Linha com disciplina** (artefato, atividade aplicada, entrega): o vínculo precisa ser também naquela
       disciplina. Use o `comVinculoConfirmadoDoProfessor` de `apps/api/src/assistente/turma-do-professor.repository.ts`.
     - **Linha sem disciplina** (a própria turma e os alunos dela): basta o vínculo na turma, em qualquer disciplina.
       Veja o `#comVinculoDoProfessor` de `packages/core/src/estrutura/turma.repository.ts`.
     - **Linha com disciplina e sem turma** (o material): basta o vínculo confirmado naquela disciplina no ano em
       curso, sem olhar a turma (`#noAlcance` de `apps/api/src/material/material.repository.ts`).
     - No ano em curso, vínculo pendente, contestado ou encerrado não dá alcance. Na leitura de um ano encerrado, a
       turma aceita também o vínculo encerrado pela virada (`fim_do_ano`) que tinha sido confirmado e não foi
       contestado (`#confirmadoAteOFimDoAno`, no mesmo arquivo).
   - **`proprio`:** a coluna do dono da linha é o usuário do contexto. Por exemplo,
     `eq(threadAgente.usuarioId, requireUsuarioId())` ou `eq(mensagemTutor.alunoId, requireUsuarioId())`,
     em `apps/api/src/ia/execucao.repository.ts`. Aqui não há vínculo.
6. **Registro.** Ponha o controller e o service no `<modulo>.module.ts`.
7. **Testes:**
   - integração (`*.int.test.ts`), com a regra e não com o status, no mesmo lugar em que o módulo já guarda os seus
     (§6);
   - o **teste de isolamento** (§5.6), com os dois casos: outra escola, e o professor da mesma escola sem vínculo;
   - um e2e em `e2e/` se for um fluxo que alguém faz na tela.

### 5.2 Uma tabela nova

Exemplo: `packages/core/src/db/schema/disciplina.ts` e `turma.ts`.

1. **Dado pessoal primeiro.** Se a tabela guarda dado de pessoa, a linha vai antes para a tabela de
   `docs/lgpd.md`, com finalidade e retenção (regra 20.1). Sem isso o campo não entra.
2. **O arquivo do schema**, um por tabela:
   - id `uuid().primaryKey().default(sql\`uuidv7()\`)`;
   - `escolaId` sempre; `anoLetivoId` se a tabela varia por ano;
   - `unique(escola_id, id)` para servir de alvo;
   - **FK composta com a escola**, para que uma linha não aponte para outra escola;
   - índice que começa por `escola_id` (regra 80.8).
3. **A migration:** rode `npm run db:gerar`, leia o SQL gerado em `packages/core/drizzle/` e faça o commit dele.
   Ela é aplicada pelo serviço `migrar` do compose e pela integração. A migration precisa ser compatível com a versão
   anterior do código: expandir, migrar, contrair. Com duas specs abertas, leia "Migration com duas specs", abaixo.
4. **As classificações que o teste cobra:** o `apps/api/test/architecture.test.ts` reprova tabela sem `escola_id`
   fora das exceções de `docs/modelo-de-dados.md`, e tabela sem classificação de retenção e de arquivo do titular. A
   classificação fica em `packages/shared/src/privacidade/classificacao.ts`. Atualize também o
   `docs/modelo-de-dados.md`.

#### Migration com duas specs

O migrador do drizzle **pula, sem erro,** a migration de `when` menor que o da última aplicada. Com duas specs gerando
migration, a que foi escrita antes e pousou depois ficaria fora do banco já migrado. Por isso:

- **A reserva.** Cada spec escreve no `tasks.md` os números dela: `**Migrations reservadas:** 0083 a 0085`, ou
  `nenhuma`. O `npm run db:gerar` dá à migration o próximo número da reserva. Numa branch que não é de spec, dá o maior
  mais um, fora da faixa das outras specs abertas. Argumentos do `drizzle-kit generate` passam:
  `npm run db:gerar -- --custom --name <nome>`.
- **A conferência.** `node tools/processo/migrations.ts conferir` recusa o diário quebrado, faixas que se cruzam, a
  faixa que a `develop` já passou e a spec sem reserva com tarefa que prevê migration. A guarda
  `tools/guardas/diario-de-migrations.test.ts` roda na unidade e acusa também o último snapshot diferente do esquema.
- **A junção.** Depois de trazer a `develop`, se a guarda acusar, rode `node tools/processo/migrations.ts juntar`: ele
  põe as migrations da branch depois das que chegaram, refaz número, `when`, `id`, `prevId` e o último snapshot, acerta
  a reserva no `tasks.md` e lista onde o nome antigo ainda aparece. Ele roda com `packages/core/drizzle/` sem alteração
  pendente, e o que ele muda vai num commit revisado, como correção.
- **O banco local que já tinha aplicado as próprias.** Depois da junção elas têm `when` novo, o migrador tentaria
  aplicá-las outra vez e um `CREATE TABLE` falharia: o banco precisa ser recriado. O de teste se recria sozinho (abaixo);
  no de desenvolvimento, `docker compose down --volumes`, que apaga os volumes, e suba de novo.
- **O banco do ambiente de teste.** Antes de migrar, o preparo da integração e o do e2e (`tools/ci/banco-do-ambiente.ts`)
  comparam as migrations aplicadas com o diário do checkout. Se não forem o começo dele, o projeto do compose cai com os
  volumes, sobe de novo, e a saída diz qual migration sobrava. No ambiente 0, o preparo recusa enquanto o Validador for de
  outra spec. Recusa também quando não consegue ler de quem é a vez: sem `flock` na máquina (instale o `util-linux`) ou
  com a pasta de um andar apagada sem `git worktree prune`. A trava do ambiente e a fila de carga, sem `flock`, só avisam.
  A integração e o e2e seguram a trava do ambiente do preparo ao fim: no mesmo ambiente, uma corrida espera a outra.
- **O banco das migrations é o banco do código.** `packages/core/src/db/esquema-e-banco.int.test.ts` cria um banco pelas
  migrations e outro pelo esquema e compara colunas, restrições, índices, gatilhos e funções: restrição, índice, gatilho
  ou função que uma junção perdeu fica vermelha aqui, com o nome do objeto.
- **As diferenças aceitas** são o SQL escrito à mão que o drizzle não declara (gatilho, função, `NOT VALID`,
  `ON DELETE SET NULL (coluna)`, `INCLUDE`, `NULLS NOT DISTINCT`) e moram em
  `packages/core/src/db/esquema-e-banco.diferencas.json`: uma linha por objeto, com o texto do banco das migrations
  (`migracoes`), o do banco do esquema (`esquema`, `null` quando só as migrations o têm) e o motivo. Quem acrescenta ou
  refaz um objeto desses numa migration acrescenta ou atualiza a linha no mesmo commit; linha cuja diferença deixou de
  existir reprova. O texto é o que o Postgres devolve (`pg_get_constraintdef`, `pg_get_indexdef`, `pg_get_triggerdef`,
  o corpo da função), e o caso que reprova diz qual objeto olhar.
- **O mesmo objeto refeito pelos dois lados** (restrição, índice, função ou gatilho) é recusado: junte as duas mudanças
  no seu `.sql` e declare, numa linha só dele, `-- soma: <objeto> de <migration>`, citando a última que chegou e o
  refez. Em restrição e gatilho, o objeto leva a tabela: `-- soma: auditoria.auditoria_escola_ou_rede de 0086_nome`.

O merge do `_journal.json` usa o driver que o `npm run prepare` grava no `git config`. Num checkout instalado antes
dele, rode `npm run prepare`.

### 5.3 Um job novo

Exemplo: a montagem do arquivo do titular (`privacidade.service.ts`, `apps/worker/src/processors/`).

1. **Declare o tipo em `JOB_DEFINITIONS`** (`packages/shared/src/system/job-definitions.ts`), com `defineJob`:
   as filas em que ele pode nascer (a primeira é a padrão), o escopo (`escola` ou `sistema`), quem executa, o esquema
   estrito dos `dados`, a retentativa, o prazo (`prazoMs`) e se é não urgente. Os `dados` levam **só ids**, nunca nome
   nem conteúdo (regra 20). Rotina sem escola tem escopo `sistema` e o tipo começa por `sistema.`.
2. **Enfileire na transação de quem pede:** `enfileirador.enfileirar(tx, tipo, dados)`, dentro do
   `banco.transaction`. O job existe se, e somente se, o que o originou foi gravado: é o transactional outbox. Os
   `dados` passam pelo esquema do tipo antes de gravar, e o pedido que a definição recusa lança `JobRequestRejectedError`.
   Se o mesmo pedido pode chegar duas vezes (dois cliques, reenvio do cliente), use
   `enfileirarUmaVez(tx, tipo, dados, chave)`: o id do job não deduplica dois jobs do mesmo pedido, e a chave sim.
3. **Escreva o processador** em `apps/worker/src/processors/<nome>.ts`. Ele **precisa ser idempotente**: a entrega
   é pelo menos uma vez (D49), e a mesma execução pode rodar de novo com o mesmo id de job, que é a chave que o
   processador recebe.
4. **Registre o processador** em `apps/worker/src/composition.ts`, na réplica que atende a fila. Se for periódico,
   acrescente em `job-schedules.ts`.
5. **Teste** em `apps/worker/test/*.int.test.ts`, com a reexecução: rodar duas vezes não pode duplicar efeito.

Qual fila usar:

| Fila | Para quê | Exemplo |
|---|---|---|
| `interativa` | alguém está esperando na tela | o turno do Tutor (`ia.executar`, no `worker-ia`). A `ferramenta` (ferramentas, artefato e proposta) e a `normal` (o Analista) levam o mesmo tipo |
| `normal` | o resto | montar o arquivo do titular |
| `lote` | pesado e sem pressa; o não urgente espera o fim do horário letivo | expurgo da escola, eliminação do titular |

### 5.4 Chamar a IA

Exemplo: `apps/api/src/artefato/ferramentas.service.ts`.

1. **A tarefa** fica em `packages/core/src/ia/tasks/<tarefa>.ts`, com `defineTask`, o perfil (`rapido`,
   `padrao`, `complexo`, `visao`) e os esquemas de entrada e saída. O prompt é versionado em `ia/prompts/`. Registre
   em `TASK_CATALOG`.
2. **O módulo dono tem um comando por tarefa** (`ExecucaoCommand`, em `<módulo>/<tarefa>.command.ts`): o `preparar`
   relê do banco, pelo id da execução, o que a tarefa precisa e repete o alcance do `POST`; o `concluir` grava o que ela
   produz na transação que conclui a execução. O módulo o registra na subida com `comRegistro(registro, new …)`
   (`apps/api/src/ia/registro-de-comandos.ts`). Exemplo: `apps/api/src/artefato/ferramentas.command.ts`.
3. **O service chama** o `ExecucaoScheduler.agendar({ comando, chaveEnvio, entradaDaExecucao, aoGravar? })`. A resposta
   é 202 com `execucaoId`: o `agendar` grava a execução `pendente` e o job `ia.executar` na mesma transação, e quem roda é o
   `main-worker` (`apps/api/src/main-worker.ts`), pelo gateway: orçamento, suspensão da função, prazo e validação da saída. A API
   não tem o `LLM_PROVIDER`. O teste de integração sobe a IA pela bancada `apps/api/test/fila-de-ia.fixture.ts`, e a guarda
   `tools/guardas/executor-so-na-bancada.test.ts` reprova o teste que monte o provedor, o processador ou o worker por fora. O `aoGravar` é o que fica na requisição, na mesma transação do `pendente`. O pedido não leva
   closure de entrada nem de conclusão: toda tarefa tem comando, o Tutor também (`tutor/turno.command.ts`), e a única sem
   é a que ninguém chama (`TAREFAS_SEM_CHAMADOR`). O teste `registro-de-comandos.test.ts` reprova a tarefa nova sem comando.
4. **Nunca chame o adaptador nem a porta direto.** O lint barra só o import de SDK de IA. Chamar o
   `OpenAICompatAdapter` ou o `LLMProvider` sem passar pelo `ExecucaoScheduler` e pelo gateway não tem trava de
   máquina: é proibido pela regra 30, e quem segura é a revisão.
5. **Teste com o `FakeAdapter`.** Nenhum teste chama provedor pago.
6. **Funcionalidade de alto risco** só entra com a AIA escrita em `docs/aia/` (regra 70.6a). A lista da regra é:
   Tutor, correção de objetiva, diagnóstico por habilidade, sinais e alertas, e adaptação. Na dúvida, leia a regra e
   não a lista. Saída de IA que chega ao aluno nasce pendente de aprovação humana, com uma só exceção:
   a resposta do Tutor.

### 5.5 Uma tela nova

Exemplo: as disciplinas da coordenação (`apps/web/src/api/estrutura.ts` e a tela que usa `disciplinasQueryOptions`).

1. **A consulta**, com `queryOptions` e a chave do assunto:
   ```ts
   export const disciplinasQueryOptions = queryOptions({
     queryKey: [...ESTRUTURA_QUERY_KEY, 'disciplinas'],
     queryFn: ({ signal }) => lerPaginas<Disciplina>('/v1/disciplinas', listaDeDisciplinasResponseSchema, signal),
   })
   ```
   A resposta é validada pelo mesmo esquema de `shared` que a API usa.
2. **A tela** faz `useQuery(disciplinasQueryOptions)` e trata os quatro estados da regra 50.5:
   - carregando, com `LoadingState`;
   - erro, com `ErrorState`, que tem "Tentar de novo";
   - vazio, com `EmptyState`;
   - com dado.
   
   Os três primeiros ficam em `components/states/`.
3. **A mutação** usa `useSingleSubmit` (`components/dialogs.tsx`), que trava o duplo clique, com `onSuccess`
   invalidando a chave do assunto.
4. **A rota** entra no `routes.tsx` da área.
5. **O visual:**
   - só os tokens de `index.css`, porque o teste reprova cor fora da lista;
   - os componentes de `components/ui/`;
   - nada que pese no Chromebook (regra 50);
   - a tela funciona em 360 px de largura, com alvo de toque de pelo menos 24 px, e de 44 px na ação principal.
6. **Teste:**
   - de componente, para a regra da tela (`*.test.tsx`, com jsdom);
   - e2e em `e2e/`, que roda nos projetos `chromebook` (1366×768, CPU lenta) e `celular` (360×800, toque);
   - toda tela precisa funcionar nos dois (D51).

### 5.6 O teste de isolamento

Todo módulo novo entrega um (regra 10.5). Exemplo: `apps/api/test/estrutura-isolamento.int.test.ts`.

O exemplo monta duas escolas completas, A e B, com a `SessaoFixtures`:

```ts
const coordenacao = await bancada.escolaComSessao('coordenador')
const disciplina = await criado(post(coordenacao, '/v1/disciplinas', { nome: 'Química' }))
```

Depois, ele confere que a A não lê, não altera nem descobre nada da B: a resposta é 404, igual à de um id que não
existe, porque o 403 confirmaria que o id existe. Ele também confere que o estado da B no banco ficou idêntico.

**O segundo caso, que se esquece,** depende do alcance (§5.1, passo 5). A outra escola é barrada pelo `escolaId`; o
colega da mesma escola, só pelo alcance do objeto. Os dois recebem o mesmo 404:
- **`turma_vinculada`:** o professor da mesma escola sem vínculo confirmado naquela turma, ou com o vínculo pendente,
  contestado ou encerrado. Quando a linha tem disciplina, também o professor com vínculo na turma em **outra**
  disciplina.
- **`proprio`:** outra pessoa da mesma escola, com o mesmo papel, pedindo a linha que não é dela.

A pergunta que valida o teste: **se eu apagar o `eq(x.escolaId, requireEscolaId())`, ou a conferência do
vínculo, do repository, ele quebra?** Se não quebra, ele não testa nada.

---

## 6. Testes

| Projeto | Arquivo | O que tem | Comando |
|---|---|---|---|
| `unidade` | `x.test.ts`, ao lado do código | regra pura, sem banco. `.tsx` com `// @vitest-environment jsdom` | `npm run test:unidade` |
| `integracao` | `x.int.test.ts`, em dois lugares (abaixo) | service, repository e HTTP com Postgres e Redis reais | `npm run test:integracao` |
| `infra` | `infra/test/*.int.test.ts` | borda, métricas, alertas e jobs contra o compose inteiro | `npm run test:infra` |
| `processo` | `tools/processo/**/*.int.test.ts` | o git hook nativo contra um git de verdade, num repositório temporário, sem compose | `npm run test:processo` |
| e2e | `e2e/*.spec.ts` | o fluxo como a pessoa faz, em `chromebook` e `celular` | `npm run test:e2e` |

**Onde fica a integração da API.** Em dois lugares, e nos dois há teste que sobe a API com o `subirApi`:
- **Ao lado do módulo** (`apps/api/src/<modulo>/x.int.test.ts`): o do service e do repository, e muitas vezes também
  o HTTP. Por exemplo, `atividade/atividade-isolamento.int.test.ts` e `tutor/tutor.int.test.ts` sobem a API, e
  `sessao/convite/convite.repository.int.test.ts` testa o repository sem HTTP.
- **`apps/api/test/`:** o que cruza mais de um módulo (`virada-do-ano`, `ciclo-de-vida`), o `architecture.test.ts`, e os
  HTTP de módulos que já os guardavam lá (`sessao-matricula`, `estrutura`). A sessão usa os dois lugares.

Teste novo vai para onde o módulo já guarda os seus.

**Como a integração roda:**
- Ela sobe sozinha o compose de teste (`educa-teste`, com as portas de `infra/teste.env`) e aplica as migrations.
- `EDUCA_BANCO_NOVO=1` começa com o banco limpo.
- Uma corrida por vez em cada ambiente: a segunda espera e diz que espera. Para rodar ao mesmo tempo, use outro número de ambiente (`EDUCA_AMBIENTE_TESTE`, no README).
- O banco de teste acumula escolas de outras execuções, então o teste filtra pelo que ele mesmo criou.

**Onde estão os apoios:**
- `apps/api/test/test-api.ts`: `subirApi` e `chamar`;
- `apps/api/test/sessao.fixture.ts`: `SessaoFixtures`;
- `e2e/support/`.

**O que é proibido:** `.skip`, `.only`, teste comentado, `any` para calar o compilador e asserção que sempre passa. O
lint barra parte disso. A pergunta da regra 40 vale para todo teste: **se eu apagar a regra de negócio, este teste
falha?**

---

## 7. As travas: o que a máquina não deixa passar

| Trava | O que barra | Onde |
|---|---|---|
| Boot da API | rota sem `@RequirePermissao` ou `@Public` | `PermissaoBootCheck` |
| Lint `guardas/log-sem-dado-pessoal` e `log-sem-conteudo-montado` | nome, nota ou conteúdo em log | `tools/guardas/regras-log.mjs` |
| Lint `guardas/sdk-de-ia-so-no-adaptador` | import de SDK de IA fora do adaptador (não a chamada ao adaptador: essa é da revisão) | `tools/guardas/regras-ia.mjs` |
| Lint `guardas/teste-sem-desligar` | `.skip`, `.only`, `.todo` | `tools/guardas/regras-teste.mjs` |
| Lint de entrada | `@Body()`, `@Query()` ou `@Param()` sem pipe em todo controller da API, e `@Req()` cru fora de `sessao/` e `operacao/` | `eslint.config.mjs` |
| Lint do kit | `components/ui/` importando `api/`, `areas/` ou `sessao/` | `eslint.config.mjs` |
| Lint de tabela | importar tabela do core fora de um repository | `tools/guardas/tabelas-do-nucleo.mjs` |
| Lint `guardas/erro-tipado` | `throw new Error(...)` ou literal lançado em produção, e `InvariantException` com motivo que não é texto fixo | `tools/guardas/regras-erro.mjs` |
| `dependency-cruiser` | import contra a direção `shared ← core ← apps`, app importando app, produção importando teste, controller importando repository ou Drizzle, service importando Drizzle, repository importando service, `sessao/` e `credencial/` por fora do `index.ts`, e ciclo | `tools/guardas/camadas.cjs`, `npm run guarda:camadas` (dentro do `npm run lint`) |
| ESLint `complexity`, `max-lines-per-function`, `max-depth` | função acima de 10 de complexidade, 80 linhas de código ou 4 níveis de aninhamento. O que já passava disso em 22/10/2026 está em `eslint-suppressions.json`, que só encolhe: supressão nova reprova | `eslint.config.mjs`, `tools/guardas/catraca.test.ts` |
| Teste dos repositories | repository sem prova de escopo nem motivo escrito | `tools/guardas/repositories-com-escopo.test.ts`, sobre `escopo-dos-repositories.ts` |
| Teste do tamanho de pasta | pasta de produção da API ou da web com mais de 25 arquivos direto nela | `tools/guardas/tamanho-das-pastas.test.ts` |
| Teste da entrega única | cópia de `envioDaTentativa` em `apps/` (função, variável, método ou propriedade-função com o nome): quem diz "enviou" é a do `packages/core` | `tools/guardas/envio-da-tentativa-unico.test.ts` |
| Teste da discursiva fora da IA | código de IA (`packages/core/src/ia/`, os processadores de IA do worker) ou qualquer arquivo fora dos permitidos que importa `resposta_discursiva`, `correcao_discursiva` ou `atividade/discursiva/` (também pelo barril `@educa/core`), ou escreve as duas tabelas em SQL; a pasta da prova no papel (`atividade/prova-no-papel/`) é permitida, e nela reprova o arquivo que importa a IA (D83); reprova também se a tabela, a pasta ou o barril somem (D55). A prova em execução é `apps/api/src/atividade/discursiva/sentinela.int.test.ts` | `tools/guardas/discursiva-fora-da-ia.test.ts` |
| `architecture.test.ts` | tabela sem `escola_id` fora das exceções, tabela sem classificação de retenção, leitura entre escolas fora do lugar certo, classe cercada (`PainelRepository`, `ContaGlobalRepository`, `TenantResolutionRepository`) citada fora da zona dela | `apps/api/test/architecture.test.ts` |
| Teste de tokens | cor fora da paleta | `apps/web/src/estilos.test.ts` |
| `size-limit` | bundle da web acima do teto | `.size-limit.json` |
| `gitleaks`, `npm audit` e `knip` | segredo no código, dependência vulnerável, dependência usada sem estar declarada ou declarada sem uso | `npm run guarda:segredo`, `guarda:dependencias` |

---

## 8. Comandos

```bash
npm ci                         # dependências (sempre ci, nunca install, para respeitar o lock)
docker compose up              # sobe tudo; web em http://127.0.0.1:58080, API pela borda em :53000/saude, Grafana em :53300
npm run build                  # compila os pacotes na ordem certa
npm run typecheck              # tipos da raiz, do e2e, da infra e de cada workspace
npm run lint                   # ESLint sem aviso tolerado, as guardas e o dependency-cruiser (guarda:camadas)
npm run test                   # unidade e integração
npm run test:e2e               # Playwright nos projetos chromebook e celular
npm run test:infra             # contra o compose inteiro (~16 min)
npm run guarda:dependencias    # npm audit e knip
npm run db:gerar               # gera a migration a partir do schema, com o número da reserva da spec
npm run ops:<comando>          # operação de terminal (escola, convite, retenção...)
```

Ainda não há `npm run dev` com recarga a quente: a stack sobe pelo compose. O processo de construção com agentes
(portão da tarefa, esteira, revisores) está no `README.md` e em `.claude/skills/seguir/`.

---

## 9. Nomes nossos e o padrão que eles implementam

A X8 deu às peças técnicas o nome que o mercado dá (D81). O que sobrou com nome próprio é o que mistura uma palavra do
domínio com a peça, ou o que o nome sozinho não diz. A tabela traz só esses, com o padrão que cada um implementa.

**Método e função** seguem a mesma ideia: o verbo técnico vai em inglês e o domínio fica em português, como no Spring Data
e no Drizzle (`findByTurma`, `listAtivos`, `countPendentes`, `create`, `deleteConsolidado`, `isAtivo`, `hasVaga`). A
correção `2026-11-19-metodos-de-mercado` trocou o que existia de uma vez, e a guarda `guardas/verbo-de-mercado`
(`tools/guardas/regras-metodo.mjs`) recusa o verbo antigo no `src` de cada app e pacote, com a sugestão na mensagem. Ela lê
também o método e a propriedade privados com `#` (`#lerTurma` vira `#readTurma`). **A trava vale só no `src` de `apps/*` e
`packages/*`**: não alcança os testes, `tools/`, `infra/scripts/` nem `infra/k6/`. Ali a correção trocou só o chamador das
APIs renomeadas, e as funções próprias que já estavam com verbo em português (`verificarRepositories`, `gerarAcesso`)
continuam como estão; função nova em `tools/` e `infra/` deve nascer com o verbo de mercado, mesmo sem a trava:

| Em português | De mercado | Quando |
|---|---|---|
| `ler`, `obter` | `read`, `get` | leitura que sempre acha (ou lança) |
| `buscar`, `consultar` | `find` | leitura que pode não achar (devolve `null` ou `undefined`) |
| `listar`, `contar` | `list`, `count` | lista e contagem |
| `criar`, `inserir`, `gravar`, `salvar` | `create`, `insert`, `save` | escrita nova; `save` é o upsert |
| `atualizar`, `alterar` | `update` | |
| `apagar`, `excluir` | `delete` (`softDelete` na exclusão lógica) | |
| `travar`, `liberar` | `lock`, `release` | trava e semáforo |
| `montar`, `gerar` | `build`, `generate` | |
| `formatar`, `ordenar`, `filtrar`, `normalizar` | `format`, `sort`, `filter`, `normalize` | |
| `validar`, `verificar` | `validate`, `verify` | |
| `executar`, `iniciar`, `parar`, `esperar`, `tentar` | `run`, `start`, `stop`, `wait`, `try` (`retry`) | |
| `enviar`, `publicar`, `consumir` | `send`, `publish`, `consume` | |
| `limpar`, `abrir`, `fechar` | `clear`, `open`, `close` | |
| `eh`, `tem`, `pode` | `is`, `has`, `can` | predicado |

O **verbo de domínio** fica em português, porque é o que a escola faz e está no glossário: `aprovar`, `lancar`,
`corrigir`, `matricular`, `encerrar`, `eliminar`, `esquecer`, `entregar`, `registrar`, `conferir`, `renomear`. O ajudante de
teste (`criarEscolaComProfessor`) é cenário, não API, e fica como está. O que não muda com o nome do método: código de
permissão (`'disciplina', 'criar'`), nome de evento de log, rota, valor gravado no banco e texto de tela.

| Aqui | Padrão de mercado |
|---|---|
| `JobOutbox` + tabela `job_registro` | Transactional outbox |
| despachante (`apps/despachante`) | Outbox relay |
| `EscolaConcurrencyLimiter` | Limite de concorrência por tenant (semáforo distribuído no Redis, em Lua) |
| `@RequirePermissao` + `MATRIZ` | Autorização declarativa (`@PreAuthorize`) com matriz de permissões |
| `PermissaoBootCheck` | Verificação fail-fast no boot |
| `AuditoriaRecorder` | Audit log |
| `ExecucaoScheduler` | Comando assíncrono idempotente (202 Accepted) |
| `SessaoFixtures` | Test fixture builder |

As outras peças já têm o nome do padrão, e por isso não estão na tabela:

- **Fila e jobs:** `OutboxSweeper` (republica o que o Redis perdeu), `JobNotificationListener` (o `LISTEN` do Postgres que
  acorda o despachante), `JobExecutor` e `JobProcessor` (registro de job handlers por tipo).
- **Erro:** `DomainException` com `ErrorCode`, `AllExceptionsFilter` (o `@ControllerAdvice`) e `InvariantException`
  (o `IllegalStateException`: o que não pode acontecer, com motivo em texto fixo).
- **Entrada e limite:** `AuthGuard` e as outras guardas globais, `RateLimiter` (Redis, com reserva em memória),
  `WindowCounter` (a janela de tempo do login, da sala e dos pedidos de IA do Assistente), `LoginLockout` (proteção
  contra força bruta) e `HashBulkhead` (limita o argon2 ao mesmo tempo).
- **Escopo:** `@Unscoped`, o bypass explícito e justificado do filtro de tenant, e o contexto em `AsyncLocalStorage`,
  que faz o papel do ThreadLocal.
- **Processo:** `GracefulShutdown`, `Heartbeat` (a liveness do processo sem HTTP), `UsageMeter` (usage metering), e
  `LLMProvider` com `LLMGateway`, que são a porta e o gateway de LLM; `FakeAdapter` é o test double dela.

---

## 10. Para ler depois

| Documento | O que tem |
|---|---|
| `docs/arquitetura.md` | o desenho e as camadas |
| `docs/modelo-de-dados.md` | as tabelas e as exceções de escopo |
| `docs/lgpd.md` | o mapa de dados pessoais; leitura obrigatória antes de tocar campo de pessoa |
| `docs/agentes.md` | os agentes de IA e a autonomia de cada um |
| `docs/infra.md` e `docs/runbook.md` | carga, topologia e o que fazer quando um alerta toca |
| `docs/decisoes.md` | toda decisão, com o motivo; leia antes de rediscutir uma |
| `.claude/rules/` | as regras de cada área, a resumida de cada documento |
