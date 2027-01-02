# Achados das revisões — `tasks/prd-specs-em-paralelo/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 03:40:30 · `tasks/prd-specs-em-paralelo/4_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (as quatro divergências do 4_task.md estão na techspec.md §5.5 e na nota de lista.ts do cenarios.md, parte A)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**O que conferi rodando:**
- **Fixtures:** batem com os documentos da árvore. Os `tasks.md` são idênticos e as tabelas "Arquivos previstos" estão completas nas 32 tarefas.
- **Só a primeira tabela como dependência:** comparei a leitura antiga e a nova em todos os `tasks/prd-*/tasks.md`. Nenhuma dependência real se perdeu. A única diferença acusada, na própria X9, não está nas dependências. Está na coluna de paralelismo, onde a tabela de apoio deixou de entrar.
- **Comandos no repositório real:** `lista.ts specs-em-paralelo` dá cadeia de 4 tarefas e 0,4 linha parada, igual ao que o `tasks.md` afirma. `--pode-gerar-tarefas` e `migrations.ts conferir` saem 0.

**Recomendações:**
1. **Instrução contraditória até a 11.0.** `.claude/skills/seguir/protocolo.md:79-83` ainda manda o Arquiteto usar `maestri floor status … --state blocked` e `--clear`. O `.claude/agents/arquiteto.md` manda ler o protocolo primeiro e agora usa `maquina.ts parada`. O `--clear` antigo apagaria a parada de outro terminal. A troca está prevista na 11.0; até lá, vale uma linha no `arquiteto.md` dizendo que, para a parada, vale o papel.
2. **Onde a `parada` roda.** O `arquiteto.md` perdeu a frase que explicava que o status sai no térreo porque o terminal mora lá. O cabeçalho de `tools/processo/maquina.ts` e o "Contexto necessário" da 11.0 dizem que ela precisa rodar num terminal do térreo. Recoloque isso em meia frase.
3. **Motivo da recusa.** `.claude/skills/criar-tasks/SKILL.md`, no item "Recusou", só cita a retro que falta. O comando também recusa com a `develop` ilegível e com a pasta do andar apagada, e esperar a retro não resolve nenhum dos dois. Diga "avise o Orquestrador com a saída". O mesmo vale para o relatório do `arquiteto.md`, que fixa "esperando a retro de…".
4. **Raiz do comando.** `tools/processo/estado.ts` usa `CLAUDE_PROJECT_DIR` antes do diretório atual. No meu Bash a variável vem vazia e o comando acerta. Se um terminal do térreo a tiver definida, a retro seria procurada no térreo, e não na branch de quem pede (o caso do RF3.4). Para `--pode-gerar-tarefas`, o diretório atual é mais seguro, e é o que o `lista.ts` já usa.
5. **Tarefa sem caminho em "Arquivos previstos".** O `lista.ts` a simula correndo sozinha, o que pode causar o fim estreito, mas a saída mostra "Arquivo que enfileira: nenhum". Citar essas tarefas na recusa pouparia a procura.
6. **Número antigo no documento.** O "Como testar" do `4_task.md` ainda diz 0,8 para `telas-do-professor`. O valor certo, 0,7, só aparece na tabela de divergências.

## test-engineer · 1ª rodada · APROVADO · 2027-01-02 03:40:50 · `tasks/prd-specs-em-paralelo/4_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** RF3.1 a RF3.6, RF4.1, RF15.1 a RF15.4, RF18.1 (a parte do `estado.test.ts`), a parte A (`lista.ts` e `--pode-gerar-tarefas`) e a parte E (`criar-tasks` e `arquiteto.md`). Isolamento entre escolas, permissão e IA não se aplicam: a tarefa só mexe em ferramenta de processo e não toca dado de escola.

**Cobertos:** todos. Cada linha da tabela de testes tem caso correspondente, com asserção sobre o resultado.
- **RF3:** usa repositório git e `worktree` de verdade, sem mock.
  - No RF3.1, a cópia velha na branch de `b` distingue ler no andar certo de ler na branch errada.
  - No RF3.2, `b` recusa com e sem `retro.md` no andar de `a`.
  - No RF3.3 e no RF3.4, a retro só na `develop` não libera.
- **RF15.1:** os dois `tasks.md` das fixtures são idênticos aos da árvore. O `lista.ts`, rodado nas listas reais, deu o mesmo que os testes esperam: F7 com 1,4 e `Conversa.tsx`, e `telas-do-professor` com 0,7. As duas fixtures têm todas as tarefas em `[x]`, então também provam que a marca não encurta a conta.
- **RF15.4:** a tabela de apoio do teste usa números de tarefa na primeira coluna, e a leitura da seção inteira o derrubaria. Nas seções de dependências da árvore, a primeira tabela é sempre a de dependências.
- **RF18.1:** o diff do `estado.test.ts` só acrescenta casos e importações.

**O que rodei:**
- Os três arquivos de teste da tarefa: 87 casos verdes.
- Os vizinhos (`linhas`, `linhas-sinal`, `vigia`, `migrations` e `harness`): 847 casos verdes.
- `mutacoes.ts --faltando` e `--alternativas`: nenhuma cláusula sem bloco.

Conferi os blocos de mutação contra o diff por leitura, sem reaplicá-los, e cada teste citado chega à cláusula dele. A exceção declarada (`andar === undefined`) procede: spec sem andar só vem das pousadas. Não há `.skip`, teste comentado nem operação concorrente nesta tarefa.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tools/processo/estado.test.ts`: falta o caso com duas outras specs ao mesmo tempo, uma pendente (que libera) e outra concluída ou pousada sem retro (que impede). Hoje cada teste tem no máximo uma que conta. Trocar `impedem.length > 0` por "todas impedem" passaria sem ser visto. O caso também provaria o `join('; ')` e a ordem.
2. `tools/processo/lista.test.ts:162`: o empate prova `.test.` e `.md`, mas não `.spec.`. Acrescente um `e2e/*.spec.ts` às listas do caso, porque o e2e é o teste que mais se divide entre tarefas de tela.
3. `tools/processo/harness/textos-do-criar-tasks.test.ts:41`: a tabela da tarefa promete "a frase inteira", mas o teste pula o trecho "e antes da tarefa seguinte", que diz quando aplicar a retro. Inclua-o.
4. `tools/processo/lista.ts:156`: o `feita: false` não tem efeito, porque o `simular` sobrescreve o campo na linha 82. Tire-o ou deixe o comentário só no `simular`.

**Arquivos relevantes:**
- `tools/processo/estado.ts`
- `tools/processo/estado.test.ts`
- `tools/processo/lista.ts`
- `tools/processo/lista.test.ts`
- `tools/processo/harness/textos-do-criar-tasks.test.ts`

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 03:58:43 · `tasks/prd-specs-em-paralelo/4_task.md`

VEREDITO: APROVADO

Auditei só o diff desde a 1ª rodada (APROVADO, sem correções exigidas) e o que ele afeta.

**Cenários exigidos:** os da 1ª rodada (RF3.1 a RF3.6, RF4.1, RF15.1 a RF15.4, RF18.1, partes A e E). Nesta rodada entram os que eu havia recomendado: duas outras specs ao mesmo tempo, o empate com `.spec.` e a frase inteira da retro. Isolamento entre escolas, permissão e IA não se aplicam, porque a tarefa só mexe em ferramenta de processo.

**Cobertos:** todos. As quatro recomendações que fiz na 1ª rodada foram atendidas:
- **Duas outras specs (RF3.2):** o caso novo do `estado.test.ts` compara a saída inteira.
  - Com `c` pronta e `d` construindo, recusa e cita só `c`. Isso derruba a troca por "todas impedem".
  - Com `a` pousada e `c` pronta, as duas saem em ordem. Isso derruba tirar o `.sort()`, porque `a` entra na conta depois dos andares, e também derruba citar só a primeira.
- **Empate no `lista.test.ts`:** `e2e/painel.spec.ts` vem antes de `tools/painel.ts` na ordem alfabética. Sem `spec` na expressão, o teste citaria o e2e e ficaria vermelho.
- **RF4.1:** a asserção agora traz a frase inteira, com "e antes da tarefa seguinte".
- **`feita: false` no `lista.ts`:** a retirada não muda o comportamento, porque o `simular` sobrescreve o campo. As duas fixtures têm tudo em `[x]` e seguem com os mesmos números.

**O que rodei:**
- Os três arquivos de teste da tarefa: 88 casos verdes, um a mais que na 1ª rodada.
- `mutacoes.ts --faltando`: nenhuma linha nova com condição fica sem bloco.

Conferi os quatro blocos de mutação novos contra o código por leitura, sem reaplicá-los. Cada teste citado chega à cláusula dele e falharia pelo motivo certo. A linha nova da tabela de testes cita o caso pelo nome. Não há `.skip`, teste comentado nem mock que esconda a regra.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tools/processo/harness/textos-do-criar-tasks.test.ts:44`: esta asserção ficou redundante, porque a da linha 45 já contém o mesmo trecho. Pode sair.

**Arquivos relevantes:**
- `tools/processo/estado.ts`
- `tools/processo/estado.test.ts`
- `tools/processo/lista.ts`
- `tools/processo/lista.test.ts`
- `tools/processo/harness/textos-do-criar-tasks.test.ts`
- `tasks/prd-specs-em-paralelo/4_task.md`

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 03:58:46 · `tasks/prd-specs-em-paralelo/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As quatro divergências do `4_task.md` estão na `techspec.md` §5.5. O acerto de 0,8 para 0,7 no "Como testar" bate com ela.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

A rodada anterior não deixou correção exigida. Das seis recomendações que fiz nela:
- **Aplicadas:** quatro. São o aviso sobre o `protocolo.md`, onde a `parada` roda, o motivo da recusa e o número antigo.
- **Adiadas:** duas, registradas no `TODO.md` com motivo que procede. Nenhuma tarefa pendente lista `estado.ts` nem `lista.ts` nos "Arquivos previstos".

Tirar o `feita: false` do `lista.ts` não muda o resultado, porque o `simular` já sobrescreve o campo. Rodei `lista.ts specs-em-paralelo` e `--pode-gerar-tarefas` no repositório real: o primeiro segue dando cadeia de 4 tarefas e 0,4 linha parada, e o segundo responde que pode.

Recomendações:
1. **Frase provisória sem dono.** `.claude/agents/arquiteto.md` agora diz "Para a parada, vale este papel, e não o comando que o `protocolo.md` ainda cita". A frase fica falsa quando a 11.0 trocar o `protocolo.md`, e a 11.0 põe o `arquiteto.md` fora do escopo dela (`tasks/prd-specs-em-paralelo/11_task.md:83`). Anote a retirada na 11.0 ou no `TODO.md`.
2. **A skill `retro` ainda ensina o comando antigo.** `.claude/skills/retro/SKILL.md:26` manda usar `maestri floor status "Arquiteto 2: …" --state blocked`. Isso contradiz o papel do Arquiteto e sobrescreve o status com as paradas dos outros terminais. Está fora dos arquivos desta tarefa; confira se alguma tarefa pendente cobre essa linha e, se não, registre.
3. **Texto da recusa com a pasta sumida.** Em `podeGerarTarefas` (`tools/processo/estado.ts`), a saída fica "espera a retro: a pasta do andar de X sumiu…", mas ali não é a retro que falta. Um prefixo neutro, como "não pode sair agora:", serviria aos três motivos.
