# Achados das revisões — `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 03:18:10 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. O caso novo só lê `questoes`, que é o número de questões do artefato da aplicação (`jsonb_array_length`). Isso é conteúdo da prova, não dado de pessoa. Nenhum campo, schema, DTO ou rota mudou.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok, sem mudança. O caso chama a rota já existente `GET /v1/atividades-aplicadas/:id/papel/folhas` com a sessão da professora da própria turma (`a.professora`, linha 79 do teste). Não abre caminho novo de acesso.

Logs: limpos. O arquivo de teste não tem `console` nem `logger`, e nenhum código de `apps/*/src` mudou.

Auditoria: não se aplica. A correção não cria leitura por coordenação ou rede, exportação, alteração de nota, alteração de permissão nem aprovação de saída de IA.

Envio externo: nenhum.

Seed/fixture: sintético. Os convocados são as sessões de teste `dani` e `edu`, já existentes e criadas pela bancada. A consulta direta ao banco no caso novo (`sql`, linha 53 do teste) só lê a contagem de questões do artefato, pelo id da aplicação.

Bloqueantes: nenhum.

Recomendações:
- A consulta `questoesNoBanco` faz o join `artefato` × `atividade_aplicada` por `escola_id`, como manda a regra 10. Vale manter esse padrão se ela virar um helper compartilhado.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado, então a resposta continua a mesma de antes desta correção.

Arquivos auditados:
- apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts
- tasks/correcoes/2026-11-30-questoes-dos-convocados.md

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 03:18:13 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (a correção só acrescenta um caso de teste, sem rota, limite ou código novo em `apps/*/src`)
Fila e prioridade: ok (não se aplica, nenhum job novo)
Concorrência: protegida (nenhuma operação nova de escrita, então o item 6 não pede teste de concorrência)
Índice e paginação: ok (nenhuma query nova em produção; a leitura de `questoes` em `folhas.repository.ts` é da 15.0 e não mudou aqui)
Degradação de IA: não se aplica (o caso não passa pelo gateway nem chama provedor pago; usa o banco da bancada e a API de teste)
Migration: não se aplica
Métrica e alerta: ok (não se aplica, nada novo no caminho quente)
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:244`: a comparação com a lista da original confere `questoes`, mas não confere o status 200 dela. Vale um `expect(...status).toBe(200)` antes, para que uma falha de rota não apareça só como divergência de número.
- `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:240`: o `select` cru não filtra o escopo da escola pelo contexto. É aceitável em teste, porque o join já casa `escola_id`. Se o padrão se repetir em outros casos, um helper de fixture com `escolaId` explícito deixa a intenção mais clara.

Arquivos auditados:
- apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts
- tasks/correcoes/2026-11-30-questoes-dos-convocados.md

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 03:18:13 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO

Escopo: respeitado. A correção acrescenta só o caso que a `9_task.md` (linhas 24 e 25) pedia e que a 9.0 deixou de fora. Nenhum código de `apps/*/src` mudou.

Aderência à Tech Spec: ok. O caso confere o que a `techspec.md` define para `GET /papel/folhas`: o campo `questoes` é o `jsonb_array_length(conteudo -> 'questoes')` do artefato da aplicação (linhas 80 e 200 a 203). A correção não abre divergência nova.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:236`: a `9_task.md` pedia que "o teste da lista dos convocados confere também `questoes`". A correção criou um caso separado em vez de pôr a asserção no caso já existente, "`GET /papel/folhas` traz só os convocados…". Com isso a suíte de integração ganha mais uma montagem inteira: `montarOriginal` (aplicar, ler, lançar, encerrar) e mais `abrirSegundaChamada`. Bastavam as três linhas de `expect` no caso que já existe, e as duas mutações continuariam ficando vermelhas.
- O `questoesNoBanco` é declarado dentro do caso como função e chamado uma única vez. Uma constante com a consulta direta leria melhor.
- `tasks/correcoes/2026-11-30-questoes-dos-convocados.md:25`: o documento admite que o caso nasce verde e que a prova do vermelho vem das duas mutações. A justificativa está certa (o defeito era a falta de teste, não de código). Vale lembrar isso na retro: a 9.0 foi entregue sem cumprir um item explícito do próprio contexto dela.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 03:18:13 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. O diff só acrescenta um caso de leitura (`GET /papel/folhas`) e um `select` de conferência no banco. Nenhum código de `apps/*/src` muda, então os caminhos que já existem continuam como estavam: todos com autor humano? sim, nada nesta correção os toca.

Decisão autônoma sobre aluno: ausente. O caso só confere o número de questões (`questoes`) da aplicação da segunda chamada. Ele não aprova, não reprova e não encaminha ninguém.

Aprovação registrada: ok. Não há saída de IA neste fluxo, porque a prova no papel é lida sem IA (D83, D89), e a correção não cria nenhum.

Supervisão do tutor: ok. A correção não toca o tutor.

Autonomia declarada e visível: sim. Nenhum agente foi criado ou alterado, e a declaração e a tela da governança não mudam.

Bloqueantes: nenhum.
- Em `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:236-247`, o caso novo só lê. Usa os auxiliares `montarOriginal`, `abrirSegundaChamada` e `lista`, que já existiam (linhas 79, 103, 114), e um `sql` de conferência que liga `atividade_aplicada` a `artefato` pela escola.
- O campo `questoes` é a contagem de linhas da folha. Não é nota, conceito nem sugestão de nota, e a modalidade é objetiva, então a D55 não se aplica.
- Não entra campo de pessoa, nem métrica de professor, nem sinal de comportamento.
- As duas mutações declaradas apontam para as linhas certas: `prova-no-papel.service.ts:85` e `folhas.repository.ts:105`.

Recomendações:
- Para a `tenancy-guardian`, não para esta regra: o `select` de conferência filtra só por `x.id`. Num teste isso basta, mas se o mesmo trecho for copiado para código de produção vai faltar o filtro de escola e de ano letivo.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 03:18:16 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration. A correção só acrescenta um teste. O teste lê `atividade_aplicada` e `artefato`, que já existiam.
Queries verificadas: `FolhasRepository.aplicacao()` em `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:103-110`, código que não mudou e que o caso novo exercita. O filtro vem de `#aplicacaoNoAlcance` (linhas 71-91), que usa `requireEscolaId()` e o ano letivo do contexto, não do cliente. A junção com `artefato` amarra `escolaId`, `anoLetivoId` e `artefatoId` da própria aplicação. A rota `GET /v1/atividades-aplicadas/:id/papel/folhas` não aceita `escolaId` do cliente. O SQL cru do teste (`segunda-chamada-no-papel.int.test.ts`, caso novo após a linha 236) fica no código de teste e só serve para conferir o valor no banco. Não é caminho de produção.
Teste de isolamento: não se aplica a esta correção (sem tabela, repository, endpoint nem query nova). O caso novo testa o conteúdo da resposta, não o isolamento. Ele quebra pelas duas mutações declaradas, então é efetivo para o que promete. O escopo de `aplicacao()` continua coberto pelos casos de 404 da mesma suíte (linhas 269-306).
Bloqueantes: nenhum
Recomendações:
- O SQL cru de `questoesNoBanco` junta `artefato` por `escola_id` e `artefato_id`, mas não por `ano_letivo_id`, ao contrário do repository. Não muda o resultado, porque o id é UUID. Alinhar a junção deixaria a conferência espelhando a leitura real.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 03:18:48 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO

O caso novo prova o que faltava. Se alguém tirar `questoes` da lista da segunda chamada, ou trocar o número por outro, o teste fica vermelho. Rodei o caso sozinho a partir da raiz do repositório e ele passou (1 passou, 18 pulados). Rodado de dentro de `apps/api`, o processo do vitest caiu com SIGABRT antes de executar qualquer caso. Isso é do ambiente e não diz nada sobre o teste.

Cenários exigidos:
- Caminho feliz: na segunda chamada com dois convocados, `GET /papel/folhas` traz `questoes` igual ao número de questões do artefato.
- Borda 1: a contagem não pode coincidir com uma constante. Uma prova de uma questão deixaria a mutação `questoes: 1` passar sem ser notada.
- Borda 2: o aluno que faltou à avaliação é convocado (Dani e Edu), numa turma com quem já enviou pela folha lida e pelo lançamento à mão.
- Borda 3: a original e a segunda chamada devolvem o mesmo `questoes`, porque a segunda chamada herda o artefato.
- Permissão e isolamento: o código não muda. Continuam valendo os casos que já existem, o de quem não foi convocado (`404`) e o de `prova-no-papel-isolamento.int.test.ts`.
- Concorrência: não se aplica. A correção só acrescenta uma leitura.

Cobertos (`apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:236-247`):
- `questoes` da lista é comparado ao `jsonb_array_length` do artefato da própria segunda chamada, lido no banco. A asserção olha o resultado, não só o `200`.
- `expect(total).toBeGreaterThan(1)` impede que a mutação para `1` dê o mesmo valor por acaso.
- A lista da original é conferida contra o mesmo número.
- As duas mutações do documento chegam à cláusula. Sem as duas, a lista devolve 1 e o banco tem 5 questões, então o caso cai pelo motivo certo. Tirar o campo da resposta faria o `folhasResponseSchema.parse` falhar, e o `expect(...status).toBe(200)` pega isso.
- O `--faltando` está zerado, e nenhum arquivo de `apps/*/src` mudou (conferido no `git diff`). Nada exige bloco novo, e os dois blocos são prova extra do vermelho.
- Não há `.skip`, teste comentado, mock da regra nem chamada de IA.

Bloqueantes: nenhum.

Recomendações:
1. `tasks/prd-prova-no-papel/9_task.md:57`: a linha "`GET /papel/folhas`" da tabela de testes ainda cita só o caso antigo. O pedido do Arquiteto (`9_task.md:25`) foi atendido com um caso separado, que a tabela não cita. Vale acrescentar uma linha para o caso novo, ou citar os dois casos nessa linha, para a validação achá-lo pelo nome.
2. Na mesma linha 240 do teste, um `expect(total).toBe(5)` ao lado do `> 1` deixaria explícito o tamanho que a fixture `criarAtividade` produz. É o mesmo 5 que o caso das versões já confere na linha 194, e o teste ficaria um pouco menos vulnerável a uma mudança na fixture.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 03:47:49 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- O caso agora tem `expect(total).toBeGreaterThan(1)` e `expect(total).toBe(5)` em seguida, no arquivo `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts`. O `toBe(5)` já cobre o outro, então dá para apagar o `toBeGreaterThan(1)`. O 5 bate com as 5 questões por versão que a linha 194 do mesmo arquivo confere.

Nesta rodada conferi só o diff desde a minha aprovação anterior, como pede a regra de rodada nova. O código de `apps/*/src` continua o mesmo. As três recomendações estão aplicadas: o status 200 da lista da original, o `toBe(5)` e o `ano_letivo_id` na junção do SQL de conferência. A tabela "Recomendações sem aplicar" em `tasks/correcoes/2026-11-30-questoes-dos-convocados.md` dá motivo ou destino para cada recomendação recusada.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 03:48:16 · `tasks/correcoes/2026-11-30-questoes-dos-convocados.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada. Na segunda chamada aberta para dois convocados (dani e edu), `GET /papel/folhas` devolve `questoes` com o número de questões do artefato. Esse número é conferido contra o banco, e a lista da original devolve o mesmo valor.

Cobertos:
- **Status da lista da original:** o caso "`GET /papel/folhas` da segunda chamada traz `questoes`, o número de questões do artefato da aplicação dos convocados" agora confere o status 200 da lista da original antes de ler `corpo['questoes']` (segunda-chamada-no-papel.int.test.ts:247-249). Uma resposta de erro sem o campo não passa mais por acaso.
- **Total fixo em 5:** `expect(total).toBe(5)` (linha 245) amarra o total ao que a fixture monta. As versões têm `questoes` com tamanho 5 na linha 194. A mutação do documento, `questoes: sql<number>\`1\``, continua vermelha (5 contra 1). A outra mutação do documento também continua vermelha, porque o caso compara a resposta com o banco e com 5.
- **`ano_letivo_id` na junção:** o SQL de conferência (linha 240) passou a juntar também por `ano_letivo_id`. As duas tabelas têm a coluna, a consulta roda e devolve o total esperado.
- **Execução:** `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts` passou com 19 de 19. Rodado de dentro de `apps/api`, sem `--project`, o worker morria na inicialização do Nest. É problema do ambiente, não do teste.
- **Documento da correção:** a tabela "Recomendações sem aplicar" registra cada recomendação que ficou de fora, com o motivo ou o destino. Não muda nenhum teste.
- **Correções exigidas da rodada anterior:** nenhuma havia.

Bloqueantes: nenhum.

Recomendações:
- `expect(total).toBeGreaterThan(1)` (linha 244) ficou redundante ao lado de `toBe(5)` e pode sair. É só limpeza.

Arquivos:
- apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts
- tasks/correcoes/2026-11-30-questoes-dos-convocados.md
