# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/18_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-25 02:34:21 · `tasks/prd-chat-e-ferramentas-professor/18_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As duas subtarefas foram feitas e só os três arquivos previstos mudaram, mais o documento da tarefa. Nada da 17.0, e nada fora de Turmas.

Aderência à Tech Spec: ok. O código e as fotos conferem com `techspec.md` §9, com a linha "Turmas, escola ativa" do `cenarios.md` §3 e com o `docs/interface.md` 11.1:
- O nome vem de `escola.nome` do `/v1/eu`, sem leitura nova.
- Ele aparece no trilho a 1366 e a 800 px, some com a lateral aberta e, no celular, fica só na barra de topo.
- A âncora do sino continua sendo o mesmo elemento ao abrir e recolher a lateral.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

Recomendações:
- **Alinhamento do nome com o sino:** em `apps/web/src/components/CascaDaEscola.tsx:357-364`, o `-mb-2` da âncora entra na conta do `items-center`.
  - A fileira fica com 36 px e o botão do sino tem 44 px. Pelas classes, o centro do nome fica cerca de 4 px acima do centro do botão. A diferença é pequena, mas visível em `.processo/vitrine/professora--professor-turmas--computador.png`.
  - O caso de unidade "com o nome e o sino no mesmo eixo" (`CascaDaEscola.test.tsx`) só confere classes e não prova o que o título diz. Corrija o alinhamento ou ajuste o título.
- **Entrada em A no caso W3:** em `e2e/troca-de-escola.spec.ts:123-124`, a entrada passou da tela para a API para o caso caber nos 15 s.
  - O motivo está só no comentário do spec, e a escolha da escola no login continua exercida por outros casos do arquivo. Vale uma linha no `18_task.md`, porque o caso W3 já existia e mudou de preparação.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-25 02:34:30 · `tasks/prd-chat-e-ferramentas-professor/18_task.md`

VEREDITO: APROVADO

Tela vista: sim (13 fotos lidas, cheia e vazia). As fotos são posteriores à última mudança em `CascaDaEscola.tsx`.

Estados: ok. A tarefa só acrescenta o nome na casca. Sem o `/v1/eu` lido não há nome, o que confirmei pelo código (`CascaDaEscola.tsx:234`), e o teste de outra pessoa na mesma aba cobre esse caso. A escola vazia mostra o nome normalmente.

Acessibilidade: ok.
- O nome é texto, não botão nem link, e leva "Escola: " só para o leitor de tela.
- Fica antes do sino e do `h1` na ordem do documento.
- A âncora do sino continua sendo o mesmo elemento quando o nome entra e sai.
- O contraste é o do texto principal.

Chromebook fraco: ok. Não há requisição nova, porque usa o `/v1/eu` que já existia. A fileira não passa da altura do sino, e nenhuma tela rola a 1366 × 768.

Celular: ok para o que a tarefa muda. Abaixo de 768 px o nome continua só na barra de topo, sem rolagem horizontal a 360 px. A recomendação 1 trata do corte do nome ali.

Ação oficial protegida: não se aplica (a tarefa não tem ação oficial).

Bloqueantes: nenhum.

O que as fotos confirmam:
- A 1366 e a 800 px, na lista e numa turma, o nome da escola está em negrito à esquerda da fileira do sino.
- Com a lateral aberta o nome sai, o seletor o diz e o sino continua no canto direito.

Recomendações:
1. **Nome cortado no celular.** A 360 px, com o sino com número, a barra de topo mostra só "Colég..." (`vitrine/professora--professor-turmas--celular.png`), o que não distingue duas escolas. O corte é anterior a esta tarefa (`apps/web/src/components/CascaDaEscola.tsx:435`) e segue o desenho de cortar com reticências. O `toContainText` do e2e na barra de topo prova o texto no documento, não que dá para lê-lo. Vale registrar no `TODO.md` para a validação.
2. **Alinhamento vertical.** Pela conta das classes, o nome fica cerca de 4 px acima do centro do sino, porque o `-mb-2` da âncora encurta a caixa de margem dela (`CascaDaEscola.tsx:359` e `:364`). Pôr `-mb-2` também no `<p>` alinha os centros sem mudar a altura da fileira.
3. **Título de teste.** O teste "com o nome, a caixa vira a fileira, com o nome e o sino no mesmo eixo" (`apps/web/src/components/CascaDaEscola.test.tsx`) só confere as classes `flex` e `items-center`. Ajuste o título, ou meça os dois centros no e2e do nome de 80 letras.

Não rodei os testes de unidade nem o e2e: a revisão foi pelas fotos e pelo código. Não editei nenhum arquivo.

## test-engineer · 1ª rodada · APROVADO · 2026-12-25 02:34:45 · `tasks/prd-chat-e-ferramentas-professor/18_task.md`

VEREDITO: APROVADO

Rodei `CascaDaEscola.test.tsx`: 43 de 43 verdes. Não reexecutei o e2e. O `.processo/e2e-duracao.json` traz os dois casos alterados verdes nos projetos `chromebook` e `celular`. O carimbo do portão registra as 17 mutações. Não alterei nenhum arquivo.

**Cenários exigidos:** as 13 linhas da tabela do documento e a linha "Turmas, escola ativa" de `cenarios.md`:
- **Caminho feliz:** o nome na lista e numa turma, com o trilho.
- **Bordas do domínio:**
  - professora de duas escolas, com a ativa em segundo lugar em `acessos`;
  - uma escola só;
  - nome de 80 letras;
  - outra pessoa na mesma aba;
  - `/v1/eu` ainda sem resposta.
- **Quem não deve ver:** a coordenação numa turma dela, o aluno, e qualquer tela fora de Turmas.
- **Isolamento:** trocada a escola de A para B, nada de A na tela, nas respostas nem no cache.

**Cobertos:** todos, cada um com teste localizado pelo nome.
- **As asserções são sobre o resultado:** texto no `<main>`, ausência do nome, identidade do nó da âncora e medidas no navegador.
- **Os controles distinguem o erro provável:**
  - ler `acessos[0]` mostraria a outra escola;
  - em "fora de Turmas" e "coordenação", o teste confirma antes que o trilho está na tela;
  - no W3, o nome de A é visto em Turmas antes da troca.
- **As classes que o `jsdom` não aplica** são medidas no e2e: reticências, uma linha, sino com 44 px, título na mesma altura com e sem o nome, e página sem rolar.
- **Mutações:** toda condição nova tem bloco. O `--faltando` lista só os dois termos `(`, que são abertura de JSX, como o documento explica.
- **W3 com entrada pela API:** não enfraquece o caso. O controle do cache de A e o `tokensAntes.size > 0` continuam lá.
- **Não se aplicam:** não há `.skip`, teste comentado, mock que esconda a regra nem chamada de IA. A tarefa só mostra um dado já lido, sem escrita que peça teste de concorrência.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Primeiro bloco de mutação (`18_task.md:80-85`), sem a linha `falha:`.** Pela leitura do código (não rodei a mutação), o vermelho vem do `findByText('Camila Souza')` de `abrirCasca`. Ele acharia o nome duas vezes, na lateral e na gaveta, antes de chegar à asserção da âncora. O cenário alcança a cláusula, porque a lateral dobrada é efeito dela, e por isso não bloqueia. Fica mais claro com um caso em `media`, fora de Turmas, que exija não existir o botão "Recolher a lateral", e com o `falha:` apontando para ele.
2. **Lateral aberta em Turmas a partir de 1024 px e janela reduzida para 768 a 1023 px** (zoom ou tablet girado). O código acerta, porque usa `!lateralNaPagina`. Mas trocar isso por `recolhidaAgora` em `CascaDaEscola.tsx:234` tiraria o nome nesse caso, e nenhum teste ficaria vermelho. O teste pede um `matchMedia` que avise a mudança, porque o `instalarLargura` de hoje tem os ouvintes vazios.

**Arquivos relevantes:**
- `apps/web/src/components/CascaDaEscola.tsx`
- `apps/web/src/components/CascaDaEscola.test.tsx`
- `e2e/troca-de-escola.spec.ts`
- `tasks/prd-chat-e-ferramentas-professor/18_task.md`

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-25 02:55:03 · `tasks/prd-chat-e-ferramentas-professor/18_task.md`

VEREDITO: APROVADO
Tela vista: sim (13 fotos lidas, cheia e vazia; posteriores à mudança no componente)
Estados: ok. O diff desde a 1ª rodada não mexe em carregando nem em erro, e o vazio continua convidando nas fotos da escola vazia.
Acessibilidade: ok. O prefixo "Escola: " para leitor de tela se mantém, e o nome continua sendo texto, não controle. O `-mb-1` em `apps/web/src/components/CascaDaEscola.tsx:359` é só margem e não corta o texto. A 800 e a 1366 px, o nome e o sino aparecem alinhados no mesmo eixo, e o e2e passou a medir isso em `e2e/troca-de-escola.spec.ts:197`.
Chromebook fraco: sem impacto. A mudança no produto é uma classe CSS, sem requisição, imagem ou lista nova. Não rodei teste com throttling nem a suíte e2e nesta rodada.
Celular: ok. Abaixo de 768 px o bloco alterado não é renderizado, e as fotos a 360 px não mostram rolagem horizontal nem conteúdo cortado novo.
Ação oficial protegida: sim (a tarefa não cria nem altera ação oficial).
Bloqueantes: nenhum
Recomendações:
- O nome cortado na barra de topo a 360 px ("Colég...") e "FERRAMEN..." na barra de baixo seguem visíveis. São anteriores a esta tarefa e já estão em `TODO.md` (linhas 1889, 1893 e 4293). Nada novo a registrar.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-25 02:55:39 · `tasks/prd-chat-e-ferramentas-professor/18_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As duas subtarefas estão feitas, só mudaram os três arquivos previstos e o documento da tarefa, e nada entrou da 17.0. O que o diff da 2ª rodada traz:
- a classe `-mb-1` no nome da escola;
- dois casos de unidade novos;
- a medida de alinhamento no e2e;
- a nota sobre a entrada pela API no W3.

Aderência à Tech Spec: ok. O código e as fotos conferem com a `techspec.md` §9, a linha "escola ativa" do `cenarios.md` §3 e o `docs/interface.md` 11.1:
- **Com o trilho:** o nome aparece a 1366 e a 800 px, na lista (escola cheia e vazia, esta vista só a 1366 px); numa turma, vi a foto de 800 px.
- **Com a lateral aberta:** o nome some e o título "Turmas" fica na mesma altura.
- **A 360 px:** o nome fica só na barra de topo.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). O alvo inclui `e2e/troca-de-escola.spec.ts` e `e2e/professor-sino.spec.ts`.

Minhas recomendações da 1ª rodada foram atendidas:
- **Alinhamento do nome com o sino:** corrigido em `CascaDaEscola.tsx:359`. O e2e agora mede os centros (`e2e/troca-de-escola.spec.ts:197`), e o caso passou na última execução registrada. O título do caso de unidade diz só o que ele prova.
- **Entrada em A no W3:** o motivo está no "Como testar" do documento. A entrada pela tela, com `entrarEmA`, continua em outros cinco casos do arquivo.

Bloqueantes: nenhum

Recomendações:
- **Comentário incompleto:** em `apps/web/src/components/CascaDaEscola.tsx:354-355`, o texto diz que "a margem negativa fica na âncora", mas agora o nome também tem uma (`-mb-1`, linha 359). Falta dizer que ela compensa a da âncora, para o nome e o botão do sino ficarem centrados. Sem isso, alguém pode tirá-la achando que sobra.

Arquivos relevantes:
- `apps/web/src/components/CascaDaEscola.tsx`
- `apps/web/src/components/CascaDaEscola.test.tsx`
- `e2e/troca-de-escola.spec.ts`
- `tasks/prd-chat-e-ferramentas-professor/18_task.md`
