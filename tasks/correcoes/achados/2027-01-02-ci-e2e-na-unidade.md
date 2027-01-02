# Achados das revisões — `tasks/correcoes/2027-01-02-ci-e2e-na-unidade.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · APROVADO · 2027-01-02 07:54:28 · `tasks/correcoes/2027-01-02-ci-e2e-na-unidade.md`

VEREDITO: APROVADO

**Cenários exigidos:**
1. `ci:e2e` verde sem Postgres de pé, como no job de unidade.
2. A etapa do banco continua sendo chamada, antes do `up`. A imitação não pode esconder a remoção dela.
3. O script roda com a trava do caso, e não com a de `/tmp`, que pode estar com outro checkout.
4. Playwright vermelho deixa o script vermelho pelo motivo certo e ainda derruba o compose.
5. O módulo real do banco continua provado em outro lugar.

Permissão, isolamento entre escolas e IA não se aplicam: a correção só toca ferramenta de esteira.

**Cobertos:**
- **Cenário 1:** rodei `unshare -rn npx vitest run --project unidade tools/ci/scripts.test.ts`, sem rede, e passaram 32 de 32. A corrida normal também deu 32 de 32.
- **Cenários 2 e 3:** estão nas asserções novas, em `tools/ci/scripts.test.ts:364-365`. O `toContain(BANCO_CONFERIDO)` vem antes da comparação de ordem, então um índice -1 não passa calado. A imitação só registra "trava tomada" se o `flock -n` no arquivo do caso sair com 1.
- **Cenário 4:** está nas linhas 367-370. A asserção exige o `down` depois do Playwright e o despejo carimbado, e por isso não fica satisfeita com uma queda na etapa do banco.
- **Cenário 5:** está em `banco-do-ambiente.test.ts` e `banco-do-ambiente.int.test.ts`. A imitação segue o mesmo limite do `vi.mock` dos testes irmãos.
- **Mutações:** os três blocos correspondem ao diff e ao código, e cobrem a imitação, a trava e a ordem da etapa. Não achei cláusula nova sem bloco. Conferi por leitura, sem aplicar as mutações.
- **Proibições:** não há `.skip`, teste comentado nem provedor pago. `registerHooks` funciona no Node do `.nvmrc` (22.23.2).

**Bloqueantes:** nenhum.

**Recomendações:**
1. **A primeira mutação ainda depende da máquina.** Em `tools/ci/scripts.test.ts:360`, `expect(verde.codigo).toBe(0)` vem antes de `toContain(BANCO_CONFERIDO)` (linha 364).
   - Com a imitação fora e sem Postgres, ou com a vez do Validador em outra spec, o caso cai na linha 360. O `falha:` declarado não seria o que aparece.
   - Mover a asserção do banco para antes da do código de saída resolve, e também deixa o diagnóstico mais direto.
2. **O vermelho do `size-limit` não prova a causa.** Nas linhas 382-384, o caso passa com qualquer falha anterior ao Playwright. Vale exigir que `npx size-limit` esteja em `vermelho.chamadas` e que `BANCO_CONFERIDO` não esteja. É anterior a esta correção, mas é o padrão que o documento descreve em "vermelhos pelo motivo errado".
3. **Máquina sem `flock`.** O script real segue sem trava e só avisa, mas o caso novo ficaria vermelho com "sem a trava deste teste". Basta um comentário dizendo que o teste exige `flock`.

Arquivos relevantes:
- `tools/ci/scripts.test.ts`
- `tasks/correcoes/2027-01-02-ci-e2e-na-unidade.md`
- `tools/ci/prazo-do-e2e.ts`

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 07:54:36 · `tasks/correcoes/2027-01-02-ci-e2e-na-unidade.md`

```
VEREDITO: APROVADO
Escopo: respeitado (só o teste e o documento da correção)
Aderência à Tech Spec: ok (nenhuma divergência; o script de produção não mudou)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
1. tools/ci/scripts.test.ts:360-365: a asserção `toContain(BANCO_CONFERIDO)` vem depois de
   `expect(verde.codigo).toBe(0)`. Sem a imitação e sem Postgres na porta 25442, o caso cai antes, no
   `toBe(0)`. O primeiro bloco de mutação declara `falha: toContain(BANCO_CONFERIDO)`, então ele só
   confere em máquina com o Postgres de teste de pé, a mesma dependência que a correção remove. Pôr essa
   asserção logo depois do `rodarScript`, antes do código de saída, tira a dependência e dá um vermelho
   que nomeia a causa. Concluí isso lendo o código; não rodei a mutação sem Postgres.
2. tools/ci/scripts.test.ts:86: a imitação casa pelo fim do caminho, escrito à mão. Se
   `banco-do-ambiente.ts` for movido ou renomeado, ela deixa de entrar e só o caso da linha 358 acusa.
   Os outros casos de `ci:e2e` voltam a alcançar o Postgres real sem dizer por quê. Comparar com a URL
   resolvida do arquivo, ou conferir que ele existe, daria a mensagem certa.
```

Rodei duas conferências com `unshare -rn`, ou seja, sem rede e sem Postgres alcançável:
- **`scripts.test.ts`:** 32 de 32 casos verdes, a condição que derrubou a esteira.
- **Arquivos do "Mesmo padrão":** os cinco listados, mais `banco-do-ambiente.test.ts`, passam com 52 de 52. A afirmação do documento se confirma.

Arquivos auditados:
- `tools/ci/scripts.test.ts`
- `tasks/correcoes/2027-01-02-ci-e2e-na-unidade.md`
