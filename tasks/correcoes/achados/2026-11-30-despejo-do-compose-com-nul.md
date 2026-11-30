# Achados das revisões — `tasks/correcoes/2026-11-30-despejo-do-compose-com-nul.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 19:19:16 · `tasks/correcoes/2026-11-30-despejo-do-compose-com-nul.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (não se aplica; a mudança fica em `tools/ci/`, e só os testes usam `lerLinhaDoDespejo`)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (não se aplica; função pura sem estado)
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica; não há código novo no caminho quente nem alerta novo)
Bloqueantes: nenhum
Recomendações:
- `tools/ci/despejo-da-falha.test.ts:50`: falta o espaço depois da vírgula em `['serviço sem carimbo nenhum','postgres-1  | LOG:  ok']`. Rode o formatador antes do commit para o lint não acusar.
- `tools/ci/despejo-da-falha.test.ts:49`: o nome do caso diz "NULs depois do carimbo do Docker, e não antes dele", mas a entrada é `LOG:\u0000 <carimbo>`, com o NUL depois do começo da mensagem e antes do carimbo. O nome que a tarefa usa, "NUL depois do começo da mensagem", descreve melhor o caso. Vale alinhar o nome do teste e o da mutação em `tasks/correcoes/2026-11-30-despejo-do-compose-com-nul.md`.

Rodei `tools/ci/despejo-da-falha.test.ts` nesta árvore e os 17 testes passaram. Não repeti as dez rodadas do caso de integração que a tarefa registra.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 19:19:26 · `tasks/correcoes/2026-11-30-despejo-do-compose-com-nul.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção de esteira em `tools/ci/` e não toca a arquitetura da F6b. A tolerância nova fica só no ajudante de teste, e `compose.int.test.ts` continua exigindo o carimbo do Docker em toda linha.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- `tools/ci/despejo-da-falha.test.ts:50`: o nome do caso diz "NULs depois do carimbo do Docker, e não antes dele", mas a entrada `'postgres-1  | LOG:\u0000 2026-10-24T13:04:00.513Z ok'` tem um NUL só, e ele vem **antes** do carimbo, depois do começo da mensagem. O documento da correção descreve o caso certo ("NUL depois do começo da mensagem"). Um nome melhor seria "NUL depois do começo da mensagem: o carimbo do Docker não está logo depois do prefixo". Se renomear, o campo `teste:` do segundo bloco `mutacao` do documento precisa acompanhar.
- `tools/ci/despejo-da-falha.test.ts:51`: a linha `['serviço sem carimbo nenhum','postgres-1  | LOG:  ok']` mudou só porque perdeu o espaço depois da vírgula. Essa mudança não tem nada a ver com a correção e deixa a linha fora do padrão das vizinhas. É melhor desfazer.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 19:19:46 · `tasks/correcoes/2026-11-30-despejo-do-compose-com-nul.md`

VEREDITO: APROVADO

**Cenários exigidos** (é uma correção de ferramenta de CI, sem dado de escola, então não cabe teste de permissão, de isolamento nem de concorrência):
- Caminho feliz: a linha literal da esteira 46470828140, com dois NULs entre o prefixo do compose e o carimbo do Docker, é lida com o serviço e o instante certos.
- Borda 1: NULs sem carimbo nenhum depois continuam recusados.
- Borda 2: NUL fora da posição logo depois do prefixo, já no meio da mensagem, continua recusado.
- Regressão: as linhas aceitas antes continuam aceitas e as recusas antigas continuam recusadas. Isso inclui o carimbo do próprio Postgres, do Redis e do Caddy, o deslocamento `-03:00` e o mês 13.

**Cobertos:**
- Caminho feliz em `tools/ci/despejo-da-falha.test.ts:20` ("lê a linha da esteira 46470828140…"). Ele confere `servico` e `instante`, então afirma o resultado e não só que o código rodou.
- Borda 1 em `tools/ci/despejo-da-falha.test.ts:48`.
- Borda 2 em `tools/ci/despejo-da-falha.test.ts:49`.
- As recusas antigas seguem nas linhas 40 a 47 e 50 e 51.
- Os 17 casos passam (`npx vitest run tools/ci/despejo-da-falha.test.ts`), e o eslint dos dois arquivos não acusa nada.
- Mutação 1 (sai o `\0*`): o caso da linha 20 falha pelo motivo certo. O `\s` do JavaScript não casa o byte NUL, então a regex antiga devolve `undefined` e a asserção recebe `expected undefined to be 'postgres-1'`, como o documento diz.
- Mutação 2 (`[\s\S]*?` no lugar do `\0*`): a linha 49 passaria a ser aceita, então o teste fica vermelho. O caso antigo da linha 44 também a pegaria.
- Os nomes nos blocos de mutação batem com os nomes dos testes, inclusive o do `it.each`, que vira "recusa %s".
- A única cláusula nova do diff é o `\0*`, e ela tem bloco próprio.
- Não há `.skip`, teste comentado nem mock, e nada aqui chama provedor de IA.
- A afirmação de que a mensagem da asserção já usa `JSON.stringify` confere: está em `tools/ci/compose.int.test.ts:267`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Nome do caso enganoso, em `tools/ci/despejo-da-falha.test.ts:49`.** O nome diz "NULs depois do carimbo do Docker, e não antes dele", mas na linha de teste (`'postgres-1  | LOG:\u0000 2026-…Z ok'`) o NUL vem antes do carimbo, logo depois de `LOG:`. O documento descreve certo ("NUL depois do começo da mensagem"). Sugestão de nome: "NUL no meio da mensagem: o carimbo do Docker não está logo depois do prefixo". O bloco de mutação 2 precisa mudar junto, porque cita esse nome.
2. **O documento promete mais do que os testes provam.** Ele diz "Só o byte NUL é tolerado ali; qualquer outro caractere … segue recusado", mas nenhum caso põe outro byte de controle logo depois do prefixo. Por exemplo, `'postgres-1  | \u00012026-10-24T13:04:00.513Z ok'` não aparece. Uma mutação que troque `\0*` por `[\0-\x1f]*` passaria sem nenhum teste vermelho. Falta um caso de recusa com `\u0001` ou com `\r` nessa posição.
3. **Ruído no diff, em `tools/ci/despejo-da-falha.test.ts:50`.** A linha "serviço sem carimbo nenhum" mudou só porque perdeu o espaço depois da vírgula. Convém devolver o espaço, para o diff mostrar só o que a correção muda.
