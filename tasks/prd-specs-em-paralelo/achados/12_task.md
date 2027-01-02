# Achados das revisões — `tasks/prd-specs-em-paralelo/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-02 06:58:11 · `tasks/prd-specs-em-paralelo/12_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só teste e ajudante de teste em tools/processo; nada vai para produção)
Rate limit: não se aplica
Fila e prioridade: não se aplica (nenhum job; com CI=true o ensaio não entra na fila de carga do portão)
Concorrência: protegida (nenhuma operação concorrente nova; registro, trava e origem ficam no repositório temporário de cada execução; duas execuções simultâneas passaram, 8 de 8 em cada uma)
Índice e paginação: não se aplica
Degradação de IA: não se aplica
Migration: não se aplica (a migration de ensaio só existe no repositório temporário, sem banco)
Métrica e alerta: não se aplica
Bloqueantes: nenhum
Recomendações:
- tasks/prd-specs-em-paralelo/12_task.md:71 diz "Cada etapa levou até 1,5 s nesta máquina". Com duas execuções simultâneas, a etapa 3 levou 1,7 s. Diga que a medida é com a máquina livre, ou arredonde para 2 s. Segue muito abaixo do teto de 30 s.
```

O arquivo sozinho também passou, 8 de 8, em 13 s. Depois dessa execução não sobrou pasta `ensaio-*` em `/tmp`, nem worktree no repositório. Não rodei os blocos de mutação do documento.

## test-engineer · 1ª rodada · APROVADO · 2027-01-02 06:58:30 · `tasks/prd-specs-em-paralelo/12_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** RF19.1 e as oito etapas de `cenarios.md`, parte B, com a mutação de cada etapa que a tem. Isolamento entre escolas e IA não se aplicam: a tarefa só toca ferramenta de processo. As corridas são os casos C das tarefas donas, e aqui não há operação concorrente nova.

**Cobertos:** todos. Rodei `ensaio-de-duas-specs.int.test.ts` duas vezes, com 8 de 8 casos verdes nas duas. Cada etapa levou de 1,1 s a 1,7 s, abaixo dos 30 s exigidos.

| Etapa | O que prova a regra |
|---|---|
| 1 | os dois quadros, lidos dos dois andares, com a lista exata das três linhas |
| 2 | as duas recusas, com a outra spec, a tarefa e o arquivo |
| 3 | `b` é recusada pela prioridade de `a`; a avulsa passa na frente, e a `espera` gravada fica vazia |
| 4 | D91 e D92 pedidos antes de qualquer um ser escrito |
| 5 | o motivo da recusa de `b` é a vez; o `soltar` roda no térreo, com os andares já desfeitos |
| 6 | conteúdo inteiro do mapa e das decisões; a guarda acusa a migration antes do `juntar` e aceita depois |
| 7 | código 4, com HEAD, árvore e `MERGE_HEAD` intactos; depois de consertado, traz |
| 8 | linhas livres lidas antes de os andares sumirem; vez, validação e espera vazias; as duas pousadas; conteúdo final da `develop` |

- **Mutações:** há um bloco para a etapa 1 e um para cada etapa de 3 a 8, e a etapa 2 não tem mutação no `cenarios.md`. Os trechos citados existem nos fontes atuais, e cada `falha:` aponta a asserção da cláusula. Não reapliquei nenhum bloco: confiro por leitura, e a prova é do portão.
- **`--faltando`:** lista 10 linhas do ajudante de teste, todas com motivo escrito. As outras 2 das 12 declaradas são termos que o motivo em crase já tira da lista. As duas alternativas de `--alternativas` também têm motivo.
- **Atalhos:** não há `.skip`, teste comentado nem mock da regra. O único substituto é o `gh`, que é externo. Os comandos do processo rodam de verdade, em outro processo.
- **Etapas dependentes:** a guarda "a etapa anterior não terminou" impede que uma etapa passe sobre estado incompleto.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Marca do RF8 no quadro:** o RF19 diz que o ensaio cobre do RF5 ao RF11, mas nenhuma etapa afirma a parte do RF8 que mostra quais tarefas da seguinte mexem em arquivo que a atual já mudou (`marcasDaSeguinte`, `tools/processo/prioridade.ts:159`). O `cenarios.md` não a pede no ensaio, por isso não bloqueia. Depois do encontro da 3.0 de `a`, na etapa 3, uma asserção no quadro cobriria: `b mexe em arquivo que a já mudou`, com a 3.0 e `apps/api/comum.ts`.
- **Mensagem de asserção:** em `tools/processo/ensaio-de-duas-specs.int.test.ts:115-116`, a recusa de `a` diante da avulsa não tem mensagem própria, ao contrário das outras recusas. Com ela, a saída diria logo o que caiu.

Arquivos auditados:
- `tools/processo/ensaio-de-duas-specs.int.test.ts`
- `tools/processo/ensaio-de-teste.ts`
- `tasks/prd-specs-em-paralelo/12_task.md`

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 06:58:37 · `tasks/prd-specs-em-paralelo/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado. As quatro subtarefas estão feitas, só os arquivos previstos mudaram e nada invade a 9.0 a 11.0.
Aderência à Tech Spec: ok. As oito etapas seguem o `cenarios.md`, parte B, e a §5.1 a §5.4. Não achei divergência calada.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo), com 7 mutações conferidas para este documento. Rodei o ensaio à parte: 8 de 8 verdes, cada etapa entre 1,0 e 1,4 s.

Bloqueantes: nenhum

Recomendações:
- **Etapa 8, a virada da atual:** o `cenarios.md` diz "`b` é a atual", e nenhuma asserção prova isso. Em `tools/processo/ensaio-de-duas-specs.int.test.ts:218`, o `partir('b', 1, 4)` passa também se a `a` pousada continuar contando como atual sem tarefa pronta. Bastaria afirmar o que o quadro de `b` diz sobre quem é a atual.
- **RF8 pela metade no ensaio:** o PRD diz que o RF19 cobre do RF5 ao RF11. O ensaio lê os donos das linhas dos dois andares, mas não a marca das tarefas da seguinte que mexem em arquivo que a atual já mudou. A parte B do `cenarios.md` não a pede, por isso não bloqueia. Na etapa 4 cabe um `expect` no quadro de `b`: a 3.0 de `b` prevê `apps/api/comum.ts`, que a `a` já entregou.
- **Nada sobra, lido antes do pouso:** em `tools/processo/ensaio-de-duas-specs.int.test.ts:221`, "nenhuma linha sobra" é conferido antes de `b` fechar e pousar. Depois do pouso só se leem vez, validação, espera e specs. Uma leitura das linhas no fim provaria a frase da etapa no estado final.
- **Asserção redundante:** a linha 257 do mesmo arquivo (`not.toContain(FRASE_DA_BASE)`) já está garantida pelo `toBe` da 256. Ela e o import de `FRASE_DA_BASE` podem sair.
- **Autoconferência 13:** em `tasks/prd-specs-em-paralelo/12_task.md`, diz "Número medido: nenhum" e em seguida cita "até 1,5 s". Escreva só a medição, com o comando.

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 07:22:09 · `tasks/prd-specs-em-paralelo/12_task.md`

VEREDITO: APROVADO

Auditei só o diff desde a 1ª rodada e o que ele afeta. Não alterei nenhum arquivo.

**Cenários exigidos:**
- RF19.1 inteiro, com as etapas 1 a 8 da tabela.
- Novo nesta rodada: a marca do RF8 no quadro, quando a tarefa pendente da spec seguinte prevê arquivo que a atual já mudou.

**Cobertos:** todos. O arquivo rodou uma vez nesta árvore, com 8 de 8 casos verdes.
- **Marca do RF8** (`tools/processo/ensaio-de-duas-specs.int.test.ts:113`): a asserção compara o texto inteiro, com a tarefa e o arquivo. Ela vem logo depois do encontro que leva a 3.0 de `a` para a branch da spec, com a 3.0 de `b` ainda pendente.
- **Mutação nova** (`tools/processo/prioridade.ts:164`): pela leitura do código, `mudados` vazio faz `marcasDaSeguinte` não devolver marca nenhuma. O comando continua saindo com 0, então o vermelho vem da asserção "a marca da 3.0 de b", que é o `falha:` declarado. Não apliquei a mutação; a prova é do portão.
- **Recusa de `a` com a avulsa na espera** (linhas 115 e 116): as mensagens novas só identificam a asserção que cai. O código e o motivo continuam afirmados.
- **Asserção retirada na etapa 8** (`not.toContain(FRASE_DA_BASE)`): não há perda, porque o `toBe(interfaceCom(FRASE_DA_AVULSA))` da linha 256 já exige o conteúdo exato.
- **`FRASE_DA_BASE` sem `export`:** só é usada em `tools/processo/ensaio-de-teste.ts`.
- **Permissão, isolamento entre escolas e IA:** não se aplicam, porque a tarefa não toca dado de escola nem provedor.
- **Atalhos:** nenhum `.skip` nem teste comentado no arquivo.

**Bloqueantes:** nenhum.

**Recomendações:**
- `tasks/prd-specs-em-paralelo/12_task.md:71`: o documento diz que cada etapa levou de 1,3 a 2,3 s. Na minha corrida foram de 0,97 a 1,58 s, com três etapas abaixo de 1,2 s. "Até 2,3 s" descreve melhor o número, que segue muito abaixo do limite de 30 s.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 07:22:12 · `tasks/prd-specs-em-paralelo/12_task.md`

VEREDITO: APROVADO

Escopo: respeitado. Só mudaram os dois arquivos previstos, o documento e a pasta `achados/`. O diff desta rodada não traz nada de outra tarefa.

Aderência à Tech Spec: ok. A marca do RF8 na etapa 3 cobre o que o RF19 do PRD pede (RF5 a RF11). Ela é lida depois do encontro da 3.0 de `a`, quando a branch de `a` já mudou `apps/api/comum.ts`. O texto esperado bate com o que `marcasDaSeguinte` produz (`tools/processo/prioridade.ts:174`), e o bloco de mutação novo aponta a asserção certa.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). Não rodei de novo os testes nem as mutações.

Correções exigidas na rodada anterior: nenhuma. Das minhas cinco recomendações, três foram aplicadas: a marca do RF8, a asserção redundante e a Autoconferência 13.

Bloqueantes: nenhum

Recomendações:
- **Seção "Recomendações sem aplicar":** em `tasks/prd-specs-em-paralelo/12_task.md`, ela diz "nenhuma", mas as duas abaixo ficaram sem aplicar. Aplique-as ou registre-as ali com o motivo.
- **Etapa 8, a virada da atual:** em `tools/processo/ensaio-de-duas-specs.int.test.ts:218`, nenhuma asserção prova que "`b` é a atual", como diz o `cenarios.md`. A partida passaria também com a `a` pousada ainda contando como atual, sem tarefa pronta.
- **Nada sobra, no estado final:** na linha 221 do mesmo arquivo, as linhas são lidas antes de `b` fechar e pousar. Depois do pouso só se conferem vez, validação, espera e specs.
- **`cenarios.md`, parte B, etapa 3:** a tabela não cita a marca do RF8 nem a mutação nova, e o documento da tarefa diz que cada id está lá com a mutação que o derruba. Acrescente-as na linha 217 de `tasks/prd-specs-em-paralelo/cenarios.md`.
