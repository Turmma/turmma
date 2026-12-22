# Achados das revisões — `tasks/correcoes/2026-12-22-esperar-na-trava.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 11:33:00 · `tasks/correcoes/2026-12-22-esperar-na-trava.md`

VEREDITO: APROVADO
Escopo: respeitado. As 35 esperas trocadas batem com o diff. As que continuam pedindo 2 têm duas esperas de verdade.
Aderência à Tech Spec: ok. É uma correção em ajudante de teste. A diferença para a sugestão do `TODO.md` (ignorar todo `advisory`) está declarada e justificada no documento.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). Não rodei as suítes de novo. Os números de execução do documento (10 de 10, 863 casos) são os declarados por quem implementou.
Bloqueantes: nenhum

Recomendações:
1. **Texto do processo ficou falso.** `.claude/skills/criar-tasks/task-template.md:202-203`, item 10 (b), ainda diz que "`esperarNaTrava` conta também quem segura a trava: espere o número de processos certo".
   - Para quem está parado num `WriteBlockTrigger`, isso não vale mais. Quem seguir o texto pede 2 e a espera estoura em 15 s.
   - A falha é visível, por isso não bloqueia. Mas é o texto que os próximos implementadores leem.
   - Sugestão: dizer que a parada no gatilho não conta (para ela há o `esperarParadas`), que se pede só o número de chamadas na fila, e que os contadores escritos à mão continuam contando a parada.
2. **Comentário confuso.** Em `apps/api/src/atividade/prova-online-aluno.int.test.ts:173-174`, "sem a segunda, o `desarmar` a soltava antes de a segunda chegar ao banco" mistura o comportamento antigo com o atual, e o "a" fica ambíguo. Sugestão: "Se a espera contasse a primeira, o `desarmar` a soltaria antes de a segunda chegar ao banco, e a segunda acharia a tentativa pronta, sem passar pelo `on conflict`."
3. **Dois critérios de contagem convivem.** Os contadores à mão de `contestacao.int.test.ts:111`, `recusa.int.test.ts:598` (ambos em `apps/api/src/atividade/contestacao/`) e `apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts:46` ainda contam a parada no gatilho e pedem 2.
   - Estão corretos e comentados.
   - Quando um desses arquivos for tocado, vale usar o `contarNaTrava`, agora exportado, para haver um jeito só. Os de `contestacao` e `gabarito-corridas` não filtram por consulta, então o padrão seria `%`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-22 11:33:14 · `tasks/correcoes/2026-12-22-esperar-na-trava.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só código de teste, TODO.md e o arquivo da tarefa)
Rate limit: ok (não tocado)
Fila e prioridade: ok (não tocado)
Concorrência: protegida
Índice e paginação: ok (sem query de produção nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (sem código novo no caminho quente)
Bloqueantes: nenhum
Recomendações:
- apps/api/src/atividade/contestacao/contestacao.int.test.ts:111,
  apps/api/src/atividade/contestacao/recusa.int.test.ts:598 e
  apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts:46
  mantêm contador próprio, que soma a chamada parada no gatilho e por isso pede 2. Estão corretos hoje,
  mas agora há duas convenções no mesmo repositório. Migrar para `contarNaTrava`, pedindo 1, quando
  esses arquivos forem tocados.
```

**O que conferi**
- **Filtro do ajudante:** ele exclui só quem espera a trava da classe 8_000_001. As travas consultivas do código (convite da escola, vínculo da aula, operador, tutor, envio de material) usam outras chaves e continuam contando.
- **Trocas de 2 para 1:** são 35 no diff, o mesmo número declarado na tarefa. Em todas, a primeira chamada está parada no gatilho e a segunda é a única espera real.
- **Usos que continuam pedindo 2:** li os cinco (`introducao`, `contestacao`:405, `acesso-da-turma`:643, `gravar-planilha-alunos`, `desligamento-pela-planilha`). Todos têm duas esperas de verdade.

**O que rodei:** quatro arquivos de integração, com 84 de 84 casos verdes: `write-block-trigger`, `prova-online-aluno`, `pulso` e `execucao-interrompida`. Não rodei os outros arquivos alterados nem as três mutações. Para esses, vale o resultado declarado na tarefa.

## test-engineer · 1ª rodada · APROVADO · 2026-12-22 11:33:54 · `tasks/correcoes/2026-12-22-esperar-na-trava.md`

VEREDITO: APROVADO

**Cenários exigidos**
- Caminho feliz: a segunda chamada, na fila da linha, é a única contada.
- Bordas:
  - só a primeira está parada no gatilho, e a conta dá 0;
  - a segunda espera numa trava consultiva do código e conta;
  - quem já passou pelo gatilho solto, e ainda tem a trava dele, conta.
- Concorrência de verdade: duas escritas em paralelo, sem relógio de parede como prova.
- Usos existentes: nenhum pode continuar satisfeito só pela chamada parada no gatilho.
- Permissão e isolamento: não se aplicam. A mudança é só de código de teste, sem rota nem dado de escola.

**Cobertos: todos.**
- **Teste novo:** `apps/api/test/write-block-trigger.int.test.ts` rodou com 3 de 3 verdes. O primeiro caso confere 0, depois 1, e o efeito no banco (`[1, 0]`).
- **Amostra dos usos:** rodei `acesso-da-turma`, `operacao-funcoes`, `painel-escrita`, `contestacao` e `recusa`, com 137 de 137 verdes. Ela inclui os seis usos do `TODO.md`. Não rodei os outros arquivos alterados: para eles vale o que o documento declara (28 arquivos, 863 casos).
- **Trocas de 2 para 1:** contei 35 no diff, como diz o documento. Os cinco usos que ainda pedem 2 são os que ele lista.
- **Contadores escritos à mão:** nos arquivos com `WriteBlockTrigger`, conferi os padrões contra os gatilhos. Não achei nenhum satisfeito só pela chamada parada.
- **Mutações:** os três blocos correspondem à linha do diff, e cada um derruba o caso citado pelo motivo certo, por leitura. Não os reexecutei.
- Não há `.skip`, teste comentado, mock que esconda a regra nem provedor pago.

**Bloqueantes:** nenhum.

**Recomendações**
1. **`l.pid = a.pid` sem bloco e sem declaração.** Fica em `apps/api/test/write-block-trigger.ts:29`, e o documento só declara `locktype` e `objsubid`. Não bloqueia: é código de teste, fora da exigência de mutação da regra 40. O primeiro caso já a prende: sem ela, a primeira parada esconderia a segunda, e `esperarNaTrava` estouraria o prazo. Vale acrescentar o bloco ou a frase.
2. **Linha `falha:` nos blocos 2 e 3.** Só o primeiro a tem. Nos outros dois o vermelho esperado é o de `não aconteceu a tempo`, e declará-lo evita aceitar vermelho por outro motivo.
3. **Comentários em `apps/api/test/acesso-da-turma.int.test.ts:480` e `:547`.** Ainda descrevem as duas chamadas paradas (`:547` diz "os dois num update"), mas a espera agora conta só a segunda. O documento diz que os comentários foram acertados.
4. **Contadores à mão de `gabarito-corridas`, `contestacao` e `recusa`.** Continuam pedindo 2 e contando a parada no gatilho, ao contrário do ajudante. Estão corretos hoje, mas usar `contarNaTrava` com 1 deixaria uma só convenção.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 11:58:53 · `tasks/correcoes/2026-12-22-esperar-na-trava.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção sem Tech Spec própria. O desvio em relação à sugestão do `TODO.md` (ignorar todo `advisory`) está declarado e justificado na seção "Correção" do documento.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: nenhuma nova

Conferência da rodada 2, feita por leitura do diff e do que ele afeta. Não rodei testes nem as mutações.

- **Correções exigidas na 1ª rodada:** não havia.
- **Recomendações da 1ª rodada:** as duas estão em "Recomendações sem aplicar" e no fim do `TODO.md`, com dono e momento. São o item 10 (b) do `task-template.md` e os contadores escritos à mão em `contestacao`, `recusa` e `gabarito-corridas`.
- **Comentários reescritos:** os de `apps/api/src/atividade/prova-online-aluno.int.test.ts` e `apps/api/test/acesso-da-turma.int.test.ts` descrevem o que a espera conta agora. O diff da rodada não altera asserção nem espera nesses dois arquivos.
- **Bloco 4 de mutação:** a linha removida é idêntica à de `apps/api/test/write-block-trigger.ts`. Sem `l.pid = a.pid`, a primeira chamada parada no gatilho zera a contagem, e a espera pela segunda estoura na linha declarada em `falha`.
- **Blocos 2 e 3:** as linhas `falha` acrescentadas existem nos casos citados de `apps/api/test/write-block-trigger.int.test.ts`.
- **Esperas que ainda pedem 2:** as cinco que restam na busca são as cinco que o documento lista como tendo duas esperas de verdade.
