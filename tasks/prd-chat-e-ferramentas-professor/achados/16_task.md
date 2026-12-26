# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/16_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-24 03:55:20 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: **APROVADO**

**Caminhos de escrita em Nota:** nenhum tocado. O diff só mexe em `apps/web`, `e2e`, `docs/lgpd.md` e no arquivo da tarefa; não há mudança em `apps/api`, `apps/worker` nem `packages`. Todos com autor humano? Sem alteração nesta tarefa; não reauditei os caminhos que já existiam.

**Decisão autônoma sobre aluno:** ausente no diff.

**Aprovação registrada:** ok. Nenhum fluxo de saída de IA muda, e a exceção do Tutor (D47) não se estende a outro agente. Os passos 1 a 3 da introdução ficaram como estavam.

**Supervisão do tutor:** ok. "Sinais da turma", "Ver o uso do Tutor por aluno" e "O que o Tutor faz sozinho, e o que você vê aqui" continuam à vista na turma, com a lateral recolhida ou aberta.

**Autonomia declarada e visível:** sim, sem mudança. Os selos "IA" do Tutor e do Assistente de ensino aparecem nas fotos.

**O que conferi nesta tarefa**
- **Promessa nova ao professor:** "em Turmas ela começa recolhida" vale pelo código.
  - A decisão sai no desenho, não num efeito (`apps/web/src/components/CascaDaEscola.tsx`, `recolhidaAgora`).
  - `isTurmasDoProfessor` cobre a lista e uma turma. A aba Semana também fica coberta, porque é `?ver=semana` no mesmo caminho.
- **Conversa do professor (item 8):** a frase "não aparece para a coordenação" foi mantida, e nada abre a conversa a outro papel. A mudança reduz a exposição dos títulos à turma.
- **Recusa e indicador (D64):** a escolha feita em Turmas fica só no estado da tela. Nada é medido nem enviado.
- **Sair (item 4b):** "Sair" continua a um clique no trilho, na lateral aberta, no celular e na introdução, com "Fechar" ao lado.
- **Fotos:** nenhuma nota, conceito ou sugestão de nota em discursiva; nenhum ranking, sequência ou estímulo a uso.
- **Testes:** rodei os de unidade da casca, de `paths`, da introdução e da fronteira de erro, e os 98 passaram. Não rodei os e2e; li os casos novos de `e2e/professor-conversas.spec.ts`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O aviso sobre projetar fica abaixo da dobra no passo 4.**
   - No computador a frase aparece cortada em "recolha antes de" (`professora--professor-bem-vindo--Continuar-Continuar-Continuar--computador.png`). No celular ela não aparece sem rolar (`professora--professor-bem-vindo--Continuar-Continuar-Continuar--celular.png`).
   - "Role para ler mais" sinaliza que há mais texto, e a região que rola foi planejada (`apps/web/src/areas/professor/introducao/BemVindo.tsx`, `ScrollArea` com `max-h-[34dvh]`), por isso não bloqueia. Mas o professor pode tocar em "Continuar" sem ler o aviso que o `docs/lgpd.md` §4 conta como defesa.
   - Vale encurtar a frase ou dar mais altura à região, sem perder o cabe em 1366 × 768.
2. **As fotos com "Abrir a lateral" não têm nenhuma conversa semeada.** Elas mostram "Suas conversas com o Assistente aparecem aqui", então o contraste entre título à vista e título escondido só está provado pelos testes. Semear uma conversa sintética na vitrine cheia deixaria isso visível.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-24 03:55:22 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

```
VEREDITO: APROVADO
Campos pessoais tocados: nenhum campo novo. A tarefa reduz a exposição do título da conversa do professor com o Assistente, que pode trazer nome de aluno.
Fora da tabela de dados do docs/lgpd.md: nada. O título já está na linha 70; o furo da tela projetada entrou na seção 4 (linha 290), com a defesa e o risco aceito, que confere com o TODO.md:6429.
Autorização por objeto: ok. Nenhuma rota, query ou DTO mudou; a escola e a dona da lista continuam vindo do token.
Logs: limpos (nenhum log novo).
Auditoria: não se aplica (sem leitura por coordenação, exportação, nota, permissão ou aprovação de IA).
Envio externo: nenhum.
Seed/fixture: sintético (título "Reforço sintético de estequiometria", escola e equipe de teste; escolas das fotos sintéticas).
Bloqueantes: nenhum.
Recomendações: quatro, abaixo.
```

**O que conferi**

- **Sem título desenhado nem lido:** o recolhimento é decidido no desenho, não num efeito (`apps/web/src/components/CascaDaEscola.tsx:320-323` no diff). `ConversasNaLateral.tsx` devolve `null` sem a âncora, então a lista não é montada nem lida. O e2e novo prova zero leituras por endereço digitado e ao recarregar.
- **Rotas cobertas:** `isTurmasDoProfessor` pega a lista e a turma aberta, também com barra no fim e com maiúscula. Não há outra rota do professor sob `/turmas`.
- **Navegador:** a abertura em Turmas fica só em memória. O `localStorage` continua só com a preferência de tela, sem identificador.
- **Fotos:** no computador, Turmas e a turma aberta mostram só o trilho, sem nome de aluno nem título. No celular, a gaveta fica fechada.
- **Testes:** rodei os de unidade da casca, dos caminhos, da introdução e do `AreaErrorBoundary`, e passaram. Não rodei o e2e; li os casos.

**Recomendações (não bloqueiam)**

1. **O aviso do passo 4 chega cortado.**
   - No computador (`professora--professor-bem-vindo--Continuar-Continuar-Continuar--computador.png`), a frase para em "recolha antes de". No celular, a terceira linha nem aparece.
   - A causa é a região de `max-h-[34dvh]` em `apps/web/src/areas/professor/introducao/BemVindo.tsx:21`. A faixa "Role para ler mais" avisa, mas nada na introdução prende o "Continuar" à leitura.
   - O `docs/lgpd.md` conta essa frase como defesa nas outras telas. Vale fazê-la caber ou subi-la na lista.
2. **Quem já passou pela introdução não vê o aviso**, a menos que a reveja. Antes do piloto, levar a mesma frase à orientação de uso do professor.
3. **A vitrine da "escola cheia" não tem conversa nenhuma.** As fotos com a lateral aberta mostram "Suas conversas com o Assistente aparecem aqui", então a diferença entre título à vista e título escondido só se prova pelo e2e. Semear uma ou duas conversas sintéticas na vitrine.
4. **Precisão em `docs/lgpd.md:290`:** dizer que o recolhimento vale a partir de 1024 px. Abaixo disso a lista já só existe na gaveta que o professor abre.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-24 03:55:22 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só web: casca do professor, textos da introdução, docs e testes)
Rate limit: ok (nenhum endpoint ou limite novo ou alterado)
Fila e prioridade: ok (nenhum job)
Concorrência: protegida (nenhuma escrita no servidor; a abertura em Turmas é estado local da aba)
Índice e paginação: ok (nenhuma query nova; `GET /v1/assistente/conversas` segue paginada por cursor)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no servidor a medir)
Bloqueantes: nenhum
Recomendações:
- Releitura ao sair de Turmas: a lateral volta a existir e a `ListaDeConversas` monta de novo. Se a lista foi lida há mais de 30 s (`staleTime` em apps/web/src/api/query-client.ts:28), a consulta infinita relê em sequência todas as páginas já abertas. A carga é pequena: é por professor, só na saída, e entrar ou recarregar em Turmas deixa de ler a lista. Se o `GET` das conversas aparecer nas métricas do piloto, dê um `staleTime` maior a `conversasQueryOptions` (apps/web/src/areas/professor/conversas/api/conversas.ts:15). As invalidações por envio, renomear e apagar já a mantêm atual.
- tasks/prd-chat-e-ferramentas-professor/16_task.md: `e2e/support/casca.ts` e `AreaErrorBoundary.test.tsx` foram alterados, mas não estão em "Arquivos previstos", e "Divergências" diz "Nenhuma". Registre os dois.
```

Rodei os quatro arquivos de teste de unidade alterados: 76 testes, todos passaram. Não rodei o e2e; o que digo dele vem só da leitura do código.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-24 03:56:23 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: APROVADO
Tela vista: sim (21 fotos lidas: as 20 do pedido, cheia e vazia, e 1 que tirei depois de clicar em "Turmas" vindo de `/professor/nova-conversa`)
Estados: ok. A tarefa não cria tela nem leitura. Os vazios de Turmas, dos sinais, do acerto por habilidade e da lista de conversas orientam o próximo passo. Carregando e erro não aparecem na vitrine e não mudaram neste diff.
Acessibilidade: ok. O foco é tratado nas duas trocas, lateral por trilho e trilho por lateral, com testes em `CascaDaEscola.test.tsx` e no e2e. Depois do clique com mouse não fica dica nem anel preso no "Turmas" do trilho. Li esses testes, mas não os rodei.
Chromebook fraco: ok. Em Turmas a lista de conversas não é desenhada nem lida, o que é uma leitura a menos, e nenhuma tela rola a 1366 × 768. Não fiz medição com throttling de rede e CPU.
Celular: ok. Abaixo de 768 px nada muda, e as fotos a 360 px não têm rolagem lateral. A foto de "Abrir a lateral" no celular é igual à sem clique, porque o botão não existe nessa largura.
Ação oficial protegida: sim (a tarefa não cria nem altera ação oficial)
Bloqueantes: nenhum

Os caminhos abaixo são relativos a ``.

Recomendações:

1. **O aviso novo do passo 4 fica cortado dentro da caixa que rola.**
   - Fotos: `.processo/vitrine/professora--professor-bem-vindo--Continuar-Continuar-Continuar--computador.png` e `--celular.png`.
   - A 1366 × 768 a frase para em "recolha antes de", sem o "projetar". A 360 px só aparece a borda do terceiro balão.
   - O "Role para ler mais" indica que há mais texto e a página não rola, por isso não bloqueia. Mas o passo se pula e o "Continuar" não exige rolar.
   - No computador há uns 50 px livres até o botão. Aumentar o `alturaMaxima` de `apps/web/src/areas/professor/introducao/BemVindo.tsx:22` mostraria a frase inteira, ou quase. No celular o corte continua sem encurtar ou reordenar o texto, o que é decisão do Arquiteto (`cenarios.md` §3).
   - Nenhum teste mede se a terceira linha está visível.

2. **Em Turmas, a 1366 px, nada na tela diz de qual escola são as turmas.** Esta vai para o Arquiteto e o Joaquim.
   - Foto: `.processo/vitrine/professora--professor-turmas--computador.png`.
   - O trilho (`apps/web/src/components/CascaDaEscola.tsx:161`) não tem o seletor nem o nome da escola. Quem dá aula em duas escolas precisa abrir a lateral para conferir ou trocar.
   - Segue o `docs/interface.md` 11.1 e o trilho que já existe de 768 a 1023 px, por isso não bloqueia. O que muda é que agora esse é o padrão do Chromebook, na tela mais presa à escola, e a regra 50, item 13, pede o seletor no topo.
   - Saída possível: o nome da escola no cabeçalho de Turmas quando a pessoa tiver mais de um acesso.

3. **Já registrado no `TODO.md` e anterior à tarefa:** a 360 px aparecem "FERRAMEN…" na barra de baixo e "Colég…" no topo.

A vitrine gravou dois arquivos novos, `.processo/vitrine/professora--professor-nova-conversa--link-name-Turmas--computador.png` e `--celular.png`. Não editei nenhum arquivo do código.

## test-engineer · 1ª rodada · APROVADO · 2026-12-24 03:56:29 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (tabela do documento mais `cenarios.md` §3, linhas 124 e 131):
- **Lateral recolhida:** ao chegar pela lateral, por endereço digitado e ao recarregar, sem ler nem desenhar a lista.
- **Endereços:** a lista e uma turma, e só elas.
- **Abrir em Turmas:** vale da lista para uma turma; sair e voltar recolhe outra vez.
- **Escolha guardada:** ausente e "sim", intocada em Turmas.
- **Foco:** nas duas direções.
- **O que não muda:** abaixo de 1024 px e nos outros papéis.
- **Passo 4:** o aviso com o texto exato, sem rolar a página.

Isolamento, concorrência e IA não se aplicam, porque a tarefa não cria leitura, gravação nem chamada de modelo. Mesmo assim, os e2e de troca de escola a partir de Turmas continuam provando o isolamento (`e2e/troca-de-escola.spec.ts` e `e2e/escola-e-vinculos.spec.ts`).

**Cobertos:** todos. Cada linha da tabela tem um caso com o nome citado e asserção sobre o resultado.
- **Unidade:** rodei os quatro arquivos alterados, com 76 testes verdes.
- **E2e:** não rodei. O carimbo do portão (`.processo/portao.json`) registra `professor-conversas`, `professor-introducao`, `troca-de-escola`, `escola-e-vinculos` e `professor-semana`, e as 29 mutações.
- **Mutações:** `--faltando` e `--alternativas` não listam nada. Li os 29 blocos contra o diff e cada caso citado chega à cláusula. O motivo do termo `abertaEmTurmas` sem bloco procede.
- **Testes que mudaram de endereço:** os que saíram de `ROUTES.turmas` para outra tela continuam provando a regra original. Nos outros e2e que abrem Turmas, li os que procuram algo na lateral; nenhum fica vazio nem quebra com o trilho.
- **Proibidos:** não há `.skip`, teste comentado nem mock que esconda a regra. A API simulada do e2e só fornece a lista e conta as leituras.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Bloco para a limpeza do foco.** `apps/web/src/components/CascaDaEscola.tsx:305` (`focoQueSaiu.current = null`) não tem bloco, e a ferramenta não a lista por não ser condição. O teste existe ("o foco guardado de uma troca não é usado de novo na seguinte") e, pela leitura, falharia sem a linha. Falta declarar o bloco.
2. **Linha sem prova possível.** `CascaDaEscola.tsx:238` (`navegacaoNaPagina.current = null`) parece não ter efeito observável: sem ela, o foco iria a um elemento já fora da página. Escreva o motivo ao lado do de `abertaEmTurmas`, ou tire a linha.
3. **Controle positivo no contador de leituras.** Em `e2e/professor-conversas.spec.ts`, o caso "por endereço digitado e ao recarregar" só afirma `leituras === 0`. No fim, acione "Abrir a lateral" e espere o título e uma leitura, para o zero não depender de a simulação estar ligada.
4. **Lista de turmas por endereço digitado.** O e2e só digita o endereço de uma turma; `/professor/turmas` está provado apenas na unidade.
5. **Papel do aluno.** Acrescente `/aluno/inicio` aos casos falsos de `apps/web/src/paths.test.ts`. "Outros papéis" hoje só exercita a coordenação.
6. **Arquivos fora da previsão.** `e2e/support/casca.ts` e `apps/web/src/components/AreaErrorBoundary.test.tsx` mudaram, não estão em "Arquivos previstos", e "Divergências" diz "Nenhuma". Registre os dois.
7. **Comentário desatualizado.** `e2e/professor-introducao.spec.ts:56` diz que no computador a lateral já está aberta, mas o caso "rever pelo menu da pessoa" parte de Turmas, onde agora é o trilho. O teste continua válido, porque o trilho tem o mesmo link.

Arquivos relevantes:
- tasks/prd-chat-e-ferramentas-professor/16_task.md
- apps/web/src/components/CascaDaEscola.tsx
- apps/web/src/components/CascaDaEscola.test.tsx
- apps/web/src/paths.test.ts
- e2e/professor-conversas.spec.ts
- e2e/professor-introducao.spec.ts
- e2e/support/casca.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-24 03:56:37 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (§7, §9 e §13; cenarios.md §3, linhas 124 e 131)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: cinco, abaixo
```

**Recomendações**

1. **O aviso do passo 4 aparece cortado.**
   - No computador, a frase some depois de "recolha antes de" (`.processo/vitrine/professora--professor-bem-vindo--Continuar-Continuar-Continuar--computador.png`). No celular, a terceira linha não aparece sem rolar (`.processo/vitrine/professora--professor-bem-vindo--Continuar-Continuar-Continuar--celular.png`).
   - A causa é o `max-h-[34dvh]` da `ScrollArea` em `apps/web/src/areas/professor/introducao/BemVindo.tsx`, com o texto de `textos-da-introducao.ts:75`.
   - Não bloqueia: o cenário pede só que a página não role, e "Role para ler mais" avisa que há mais. Mas o `docs/lgpd.md` §4 conta essa frase como defesa, e a professora pode tocar em "Continuar" sem lê-la.
   - Dar mais altura à região resolve. Mudar o texto ou a ordem das linhas exige mudar antes o `cenarios.md` §3 e o `docs/interface.md` 11.1.

2. **Dois arquivos alterados estão fora de "Arquivos previstos"** (`16_task.md:28-39`): `e2e/support/casca.ts` e `apps/web/src/components/AreaErrorBoundary.test.tsx`. As duas mudanças decorrem da tarefa e não colidem com os arquivos da 15.0. Mas a tabela é o que o processo usa para rodar tarefas em paralelo, então acrescente os dois.

3. **`e2e/areas.spec.ts` não está entre os alvos do carimbo**, e o documento mandava começar por ele e por `troca-de-escola` (`16_task.md:61-62`). Li os casos dele que abrem Turmas e nenhum procura na lateral algo que o trilho não tenha. Não o executei. Vale rodá-lo antes da validação.

4. **As fotos com a lateral aberta não têm nenhuma conversa.** `professora--professor-turmas--Abrir-a-lateral--computador.png` mostra "Suas conversas com o Assistente aparecem aqui". Uma conversa sintética na vitrine cheia deixaria ver o que a tarefa esconde.

5. **O comentário de `CascaDaEscola.tsx:451` ficou incompleto.** Ele diz que, no computador, abrir "desfaz a escolha de recolher", mas em Turmas a escolha guardada não muda.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-24 04:21:24 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: **APROVADO**

**Tabelas verificadas:** nenhuma. O diff não toca `apps/api`, `packages` nem `apps/worker`, e não traz migration nem schema.

**Queries verificadas:**
- Nenhuma query, endpoint ou repository é novo ou alterado, e não há `@Unscoped()` novo.
- No cliente, a única leitura afetada é a lista de conversas. Com a lateral recolhida em Turmas a âncora não existe, `ConversasNaLateral` devolve `null`, e a lista não é montada nem lida.
- `isTurmasDoProfessor` só decide a apresentação, não autorização nem escopo. Nenhuma `escolaId` passa a sair do cliente.
- `abertaEmTurmas` não atravessa escola nem pessoa. A troca de escola e a entrada de outra pessoa navegam para fora de Turmas, e isso zera o estado.
- A escolha guardada no `localStorage` continua sendo só `sim` ou ausente, sem dado de escola.

**Teste de isolamento:** não se aplica teste novo, porque a tarefa não cria módulo, tabela nem query.
- Os dois casos que cobrem a lista entre escolas e pessoas seguem no arquivo, sem alteração: `e2e/professor-conversas.spec.ts:322` (troca de escola) e `:349` (outra professora na mesma aba).
- Rodei os quatro arquivos de unidade tocados: 76 testes passaram. Não rodei os e2e; a conferência deles foi por leitura.

**Bloqueantes:** nenhum.

**Recomendações:**
- `apps/web/src/components/CascaDaEscola.tsx:228`: a partir de 1024 px, quem dá aula em duas escolas chega a Turmas sem ver na tela qual é a escola ativa, porque o trilho não tem o nome nem o seletor. Os dados continuam só da escola da sessão, então não há vazamento, e o comportamento está previsto em `docs/interface.md` 11.1. Levar à validação se vale mostrar o nome da escola ativa no conteúdo de Turmas quando a conta tem mais de um acesso (regra 50, item 13; D87).

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-24 04:42:25 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

```
VEREDITO: APROVADO
Campos pessoais tocados: nenhum novo. A tarefa só reduz a exposição do título da conversa do professor com o Assistente, que pode trazer nome de aluno.
Fora da tabela de dados do docs/lgpd.md: nada. O título já está na linha 70, e o furo da tela projetada na linha 290.
Autorização por objeto: ok (nenhuma rota, query ou DTO no diff)
Logs: limpos (nenhum log novo)
Auditoria: não se aplica (sem leitura por coordenação, exportação, nota, permissão ou aprovação de IA)
Envio externo: nenhum
Seed/fixture: sintético
Bloqueantes: nenhum
Recomendações: nenhuma nova. As duas da 1ª rodada que ficaram pendentes estão no TODO.md, com dono.
```

**Correções exigidas na 1ª rodada:** nenhuma. Situação das quatro recomendações que fiz:

1. **Aviso do passo 4 cortado: resolvido no computador.**
   - A 1366 × 768 a frase agora se lê inteira, até "projetar.", com a base das letras encostada na faixa "Role para ler mais". Foto: `professora--professor-bem-vindo--Continuar-Continuar-Continuar--computador.png`; altura em `apps/web/src/areas/professor/introducao/BemVindo.tsx:22`.
   - A 360 px o aviso continua abaixo da dobra. Está no `TODO.md`, para o Arquiteto. Não bloqueia: a tela sinaliza que há mais texto, e no celular a lista só aparece no menu que o professor abre.
2. **Quem já passou pela introdução não vê o aviso:** está no `TODO.md`, com o Joaquim como dono e prazo antes do piloto.
3. **Vitrine sem conversa semeada:** está no `TODO.md`. Por isso as fotos com a lateral aberta ainda não mostram nenhum título, e a prova continua sendo dos testes.
4. **Precisão do `docs/lgpd.md`: feita, e o texto confere com o código.**
   - A partir de 1024 px, `recolhidaAgora` decide o recolhimento já no desenho.
   - Abaixo disso, a âncora das conversas só existe com `gavetaAberta`, e a gaveta fecha ao trocar de rota ou de pessoa (`apps/web/src/components/CascaDaEscola.tsx`).

**O resto do diff**
- **Teste mais forte:** o e2e em `e2e/professor-conversas.spec.ts` agora também digita `/professor/turmas`. No fim ele abre a lateral e espera uma leitura e o título, então o "zero leituras" deixou de poder passar por acidente.
- **Fotos:** Turmas e a turma aberta, cheia e vazia, não mostram nome de aluno, matrícula nem título de conversa. O acerto por habilidade aparece só agregado ("Menos de 3 alunos abaixo da metade").
- **Registros da tarefa:** o `TODO.md` e os achados não trazem dado pessoal de aluno.

**Testes:** rodei os cinco arquivos de unidade da casca, dos caminhos, da introdução e da fronteira de erro, e os 98 testes passaram. Não rodei o e2e; o que digo dele vem da leitura do código.

**Pergunta de fechamento:** a tarefa não guarda nem envia nada novo sobre aluno, então a resposta do sistema ao titular não muda.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-24 04:42:26 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: **APROVADO**

**Caminhos de escrita em Nota:** nenhum tocado, porque a tarefa só mexe em `apps/web`, `e2e` e documentos. Todos com autor humano? Sem alteração aqui; não reauditei os caminhos que já existiam.

**Decisão autônoma sobre aluno:** ausente no diff.

**Aprovação registrada:** ok. Nenhum fluxo de saída de IA mudou, e a exceção do Tutor (D47) não se estende a outro agente.

**Supervisão do tutor:** ok. "Sinais da turma", "Ver o uso do Tutor por aluno" e "O que o Tutor faz sozinho, e o que você vê aqui" continuam na turma, com a lateral recolhida ou aberta.

**Autonomia declarada e visível:** sim, sem mudança. O selo "IA" aparece no Tutor e no Assistente de ensino.

**O que conferi nesta rodada**
- **Correções exigidas:** não havia nenhuma.
- **Código de produção desde a 1ª rodada:** mudou só a altura da região que rola, de 34 para 37,5 dvh em `apps/web/src/areas/professor/introducao/BemVindo.tsx`, e um comentário em `CascaDaEscola.tsx`. O comentário descreve o que o código faz.
- **Aviso do passo 4, minha recomendação 1:**
  - No computador, a frase agora se lê inteira, até "projetar". A última linha encosta na faixa "Role para ler mais" (`professora--professor-bem-vindo--Continuar-Continuar-Continuar--computador.png`).
  - No celular, só a primeira linha do aviso aparece sem rolar. Está no `TODO.md`, com o Arquiteto como dono.
- **`docs/lgpd.md` §4:** o texto agora diz que o recolhimento vale a partir de 1024 px, o que confere com o código.
- **Promessas ao professor (regra 70, itens 8 e 9):** "não aparece para a coordenação" e "não vira indicador, aviso nem cobrança" ficaram como estavam. Nada passou a ser medido ou enviado.
- **Sair (item 4b):** "Sair" segue a um clique em todas as fotos, e "Fechar" está ao lado dele na introdução.
- **Fotos:** li as 21. Nenhuma mostra nota, conceito ou sugestão de nota em discursiva, ranking ou estímulo a uso.
- **Testes:** rodei os de unidade da casca, dos caminhos, da introdução e da fronteira de erro, e os 98 passaram. Não rodei os e2e. Li no diff o caso alterado, que agora também prova que a lista é lida uma vez quando a lateral é aberta.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova. As duas da 1ª rodada tiveram destino: o aviso foi corrigido no computador, e o `TODO.md` guarda a parte do celular e a conversa sintética na vitrine cheia.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-24 04:42:30 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: **APROVADO**

**Tabelas verificadas:** nenhuma. A tarefa não altera `apps/api`, `apps/worker` nem `packages`, e não traz migration nem schema.

**Queries verificadas:**
- Não há query, repository, endpoint nem `@Unscoped()` novo ou alterado. Nenhuma `escolaId` passa a sair do cliente.
- Desde a 1ª rodada, o código de produção mudou só na altura da região que rola em `BemVindo.tsx` e num comentário de `CascaDaEscola.tsx`. Nenhum dos dois afeta escopo, sessão ou leitura.
- A linha de `docs/lgpd.md` sobre a tela projetada agora diz que o recolhimento vale a partir de 1024 px, como está no código.

**Teste de isolamento:** não se aplica teste novo, porque a tarefa não cria módulo, tabela nem query.
- Os dois casos que já provam a separação da lista seguem sem alteração em `e2e/professor-conversas.spec.ts`: a troca de escola (linha 322) e outra professora na mesma aba (linha 349).
- O caso de Turmas por endereço digitado (linha 412) ganhou um controle positivo. Depois de abrir a lateral, ele exige uma leitura e o título à vista, então o zero de leituras deixou de depender só da simulação.
- Rodei os testes de unidade da casca, dos caminhos, da introdução e do `AreaErrorBoundary`, e os 98 passaram. Não rodei os e2e; conferi por leitura.

**Correções exigidas na 1ª rodada:** nenhuma.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova. A da 1ª rodada, de que em Turmas com o trilho nada na tela diz qual é a escola ativa, está no `TODO.md` para o Arquiteto e o Joaquim. Ela não envolve vazamento, porque os dados continuam sendo só os da escola da sessão.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-24 04:42:37 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só web, textos, docs e testes)
Rate limit: ok (nenhum endpoint ou limite novo ou alterado)
Fila e prioridade: ok (nenhum job)
Concorrência: protegida (nenhuma escrita no servidor; a abertura em Turmas é estado local da aba)
Índice e paginação: ok (nenhuma query nova ou alterada)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no servidor a medir)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

**Diff desde a 1ª rodada:** no código de produto mudaram só a altura da região que rola no passo 4 da introdução (`max-h-[34dvh]` para `max-h-[37.5dvh]`) e um comentário na casca. O resto são testes, documentação e o arquivo da tarefa. Nada disso cria chamada nova ao servidor.

**Recomendações da 1ª rodada:**
- O `staleTime` de `conversasQueryOptions` está no `TODO.md`, com a condição de o `GET` das conversas aparecer nas métricas do piloto.
- `e2e/support/casca.ts` e `apps/web/src/components/AreaErrorBoundary.test.tsx` entraram em "Arquivos previstos".

**Leitura da lista em Turmas:** pelo código, o e2e agora também cobre `/professor/turmas` digitado. No fim, abre a lateral e espera exatamente uma leitura, o que valida o zero anterior.

**Testes:** rodei os de unidade da casca, dos caminhos e do `AreaErrorBoundary`, e os 55 passaram. Não rodei o e2e nem abri as fotos.

Arquivos relevantes:
- `apps/web/src/components/CascaDaEscola.tsx`
- `apps/web/src/areas/professor/introducao/BemVindo.tsx`
- `e2e/professor-conversas.spec.ts`

## test-engineer · 2ª rodada · APROVADO · 2026-12-24 04:43:00 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da 1ª rodada (tabela do documento e `cenarios.md` §3).
- **Turmas:** começa recolhida ao chegar pela lateral, por endereço digitado e ao recarregar, sem ler nem desenhar a lista. Vale só para os endereços de Turmas do professor.
- **Abrir, sair e voltar:** fica aberta da lista para uma turma e recolhe outra vez na volta.
- **Escolha guardada:** não muda.
- **Foco:** vai ao lugar certo nas duas direções.
- **Outras larguras e papéis:** nada muda.
- **Passo 4:** aviso com o texto exato, sem a página rolar.

Isolamento, permissão no servidor, concorrência e IA não se aplicam: a tarefa não cria leitura, gravação nem chamada de modelo.

**Cobertos:** todos. Nesta rodada conferi o diff desde a 1ª e o que ele afeta. Não havia correção exigida.

Situação das minhas sete recomendações:
1. **Bloco para `focoQueSaiu.current = null`: feito.** O caso citado, "o foco guardado de uma troca não é usado de novo na seguinte", chega à cláusula. Pela leitura, sem a linha o foco volta para "Turmas" e a asserção sobre o conteúdo falha.
2. **`navegacaoNaPagina.current = null`: feito.** O motivo de não ter bloco está escrito e procede.
3. **Controle positivo do contador de leituras: feito.** O e2e abre a lateral no fim e exige o título à vista e exatamente uma leitura. O zero deixou de depender de a simulação estar ligada.
4. **`/professor/turmas` por endereço digitado: feito,** no mesmo caso.
5. **`/aluno/inicio` entre os endereços falsos: feito,** em `paths.test.ts`.
6. **Arquivos fora da previsão: feito.** Os dois entraram na tabela, e `BemVindo.tsx` também.
7. **Comentário de `e2e/professor-introducao.spec.ts:56`:** adiado para o `TODO.md`, com dono.

O que verifiquei:
- **Unidade:** rodei os cinco arquivos da casca, dos caminhos, da introdução e da fronteira de erro; os 98 testes passaram.
- **Mutações:** `--faltando` não lista nada. O carimbo do portão registra as 30.
- **E2e:** não rodei; li o caso alterado. O carimbo lista os seis alvos, agora com `e2e/areas.spec.ts`.
- **Altura nova da região (34 para 37,5 dvh):** `e2e/professor-introducao.spec.ts:101` falha se a página passar a rolar a 1366 × 768.
- **Fotos:** li duas, as de computador do passo 4 e de Turmas (escola cheia). O aviso se lê até "projetar." e Turmas mostra só o trilho.
- **Proibidos:** o diff desta rodada não traz `.skip`, teste comentado nem mock que esconda a regra.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Nada prende o limite de baixo da altura.** O comentário em `BemVindo.tsx:19-20` diz que o aviso se lê sem rolar a região, mas nenhum teste falharia se ela voltasse a 34 dvh, porque o e2e só mede se a página rola. Para segurar isso, meça a 1366 × 768, em `e2e/professor-introducao.spec.ts`, se o texto da terceira linha termina antes da faixa "Role para ler mais". A folga hoje é negativa em cerca de 2 px, então a medida precisa dessa tolerância. Não bloqueia: o cenário pede só a frase e a página sem rolar, e os dois têm teste.

Arquivos relevantes:
- tasks/prd-chat-e-ferramentas-professor/16_task.md
- apps/web/src/areas/professor/introducao/BemVindo.tsx
- apps/web/src/components/CascaDaEscola.tsx
- apps/web/src/components/CascaDaEscola.test.tsx
- apps/web/src/paths.test.ts
- e2e/professor-conversas.spec.ts
- e2e/professor-introducao.spec.ts

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-24 04:43:01 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

VEREDITO: APROVADO

Tela vista: sim (as 20 fotos do pedido lidas, cheia e vazia; as duas `celular-2` da turma são só uma tira em branco)

Estados: ok. O diff desta rodada não cria tela nem leitura. Os vazios de Turmas, dos sinais, do acerto por habilidade e da lista de conversas continuam dizendo o próximo passo. Carregando e erro não aparecem na vitrine e não mudaram.

Acessibilidade: ok. O diff não muda foco, rótulo nem contraste. A região que rola no passo 4 continua focável por teclado, com nome (`apps/web/src/components/introducao/ScrollArea.tsx:46-48`).

Chromebook fraco: ok. Nas fotos, a 1366 × 768 a página do passo 4 não rola, e o aviso dos títulos agora se lê inteiro. O e2e que mede isso (`e2e/professor-introducao.spec.ts`) está entre os alvos do carimbo do portão. Não rodei testes nesta rodada nem medi com throttling.

Celular: ok. A 360 px não há rolagem lateral, e "Continuar", "Fechar" e "Sair" continuam grandes. A terceira frase do passo 4 segue abaixo da dobra, com "Role para ler mais", o que já está no `TODO.md`.

Ação oficial protegida: sim (nenhuma ação oficial criada ou alterada)

A 1ª rodada não exigiu correção. Das minhas recomendações dela:
- **Aviso cortado no passo 4:** resolvido no computador, com `max-h-[37.5dvh]` em `apps/web/src/areas/professor/introducao/BemVindo.tsx:23`. As pernas das letras de "projetar." ainda encostam na faixa, mas a frase se lê.
- **Escola ativa não aparece em Turmas e cortes a 360 px:** registrados ou já presentes no `TODO.md`.

O resto do diff (comentário na casca, caso `/aluno/inicio` em `paths.test.ts`, texto do `docs/lgpd.md` e controle positivo no e2e) não muda a tela.

Bloqueantes: nenhum

Recomendações:
- **Telas com menos de 768 px de altura útil** (conta minha, não medida): a região maior usa quase toda a folga do passo 4. Num Chromebook com a barra do navegador, perto de 650 px, a página já devia rolar antes e agora rola cerca de 23 px a mais. O RF20 mede 1366 × 768 e continua atendido, então não peço mudança. Se o piloto reclamar, o caminho é encurtar ou reordenar o texto, o que já está anotado para o Arquiteto.

Fotos principais:
- `.processo/vitrine/professora--professor-bem-vindo--Continuar-Continuar-Continuar--computador.png`
- `.processo/vitrine/professora--professor-bem-vindo--Continuar-Continuar-Continuar--celular.png`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-24 04:43:05 · `tasks/prd-chat-e-ferramentas-professor/16_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (techspec.md §7, §9 e §13; cenarios.md §3, linhas 124 e 131)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: uma, abaixo
```

**Correções da rodada anterior**

Conferi os dez itens da ordem `.processo/ordens/16_task-r1.md` contra o diff, e todos foram feitos:
- **Aviso do passo 4:** a 1366 × 768 a frase agora se lê até "projetar". O texto e a ordem das linhas não mudaram.
- **Documento da tarefa:** os três arquivos que faltavam entraram em "Arquivos previstos". O bloco de `focoQueSaiu.current = null` e o motivo de `navegacaoNaPagina.current = null` estão em "Mutações".
- **`docs/lgpd.md` §4:** diz que o recolhimento vale a partir de 1024 px, o que confere com o código.
- **Comentário do trilho em `CascaDaEscola.tsx`:** agora distingue Turmas das outras telas.
- **Testes:** o e2e digita também `/professor/turmas` e termina com o controle positivo, título à vista e uma leitura. `/aluno/inicio` entrou em `paths.test.ts`.
- **`e2e/areas.spec.ts`:** está entre os alvos do carimbo.

As recomendações não aplicadas têm destino ou motivo no documento, e as que foram adiadas estão no `TODO.md`. Não rodei os testes de novo; me apoiei no carimbo e na leitura do código.

**Recomendação (não bloqueia)**

1. **Nenhum teste segura a altura nova da região.**
   - Fica em `apps/web/src/areas/professor/introducao/BemVindo.tsx:22` (`max-h-[37.5dvh]`).
   - `e2e/professor-introducao.spec.ts` só mede que a página não rola. Se a altura voltar a `34dvh`, o aviso volta a ficar cortado e tudo continua verde.
   - O `docs/lgpd.md` §4 conta essa frase como defesa. Vale uma asserção, no computador, de que a terceira linha aparece dentro da região sem rolar.
   - Ela precisa tolerar os cerca de 2 px que a faixa "Role para ler mais" cobre, já registrados no `TODO.md`. Pode entrar junto com a decisão do Arquiteto sobre o texto a 360 px.
