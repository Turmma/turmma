# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 15:35:42 · `tasks/prd-chat-e-ferramentas-professor/8_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As seis subtarefas estão feitas, e nenhum padrão, recusa ou vocabulário mudou (isso é da 9.0 e da 11.0).
Aderência à Tech Spec: ok. As cinco divergências do `8_task.md` estão na `techspec.md` §2 e no `cenarios.md` §7.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

**O que conferi por conta própria**
- **Retrato:** rodei o `d55.test.ts` contra o código do HEAD, com `propor-ferramenta.ts` ainda inteiro. Os casos passam, então o retrato corresponde ao comportamento de antes do movimento. O sha256 do arquivo é o declarado no documento.
- **Funções divididas:** comparei a versão antiga e a nova em 60.000 textos montados com pedaços das amostras. Foram zero diferenças em `pedeJulgamentoDeTextoDeAluno`, `atribuiNotaOuConceito`, `enunciadoPedeJuizo`, `pedeRubricaNaConversa`, `julgaTextoDeAluno` (com texto de aluno na conversa) e `rubricaApontaTextoDeAluno`.
- **Diff do texto movido:** só mudam as duas funções divididas, os `export` novos, o tipo `Turno` e comentários.

Recomendações:
1. **Regra 30 fora do alcance da pasta nova.** O `paths:` de `.claude/rules/30-camada-ia.md:2-6` cobre `packages/*/src/ia/**`, e `packages/core/src/conformidade/` não casa. Quem abrir só o `d55.ts` na 9.0 ou na 11.0 não recebe mais a regra, que antes carregava com `propor-ferramenta.ts`. Convém incluir `packages/*/src/conformidade/**`, pelo caminho de mudança de processo.
2. **"Arquivos previstos" incompleto.** Em `tasks/prd-chat-e-ferramentas-professor/8_task.md:44-60` faltam `eslint-suppressions.json`, `tools/guardas/camadas.cjs`, `tools/guardas/camadas.test.ts`, `tools/guardas/catraca.test.ts` e as fixtures das guardas. Todos têm motivo declarado em outra parte do documento.
3. **Terceira cláusula sem bloco de mutação.** A seção "Mutações" diz que três cláusulas ganharam caso próprio, mas só duas têm bloco apontando para ele. O caso "o número sobre dez dito do texto é nota na resposta" (`packages/core/src/conformidade/d55.test.ts:169`) ficou sem. Falta o bloco ou o motivo.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 15:37:56 · `tasks/prd-chat-e-ferramentas-professor/8_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado nem alterado no diff (nada em apps/, em packages/core/src/db/ ou em migration). Minha busca não achou tabela nem escrita de `Nota` no código atual; o que existe é a validação do lote de objetiva, com `confirmadaPor` notNull (packages/core/src/db/schema/validacao-do-lote.ts:52). — todos com autor humano? sim, no alcance do diff; os fluxos já existentes não foram reauditados
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo de aprovação tocado; a exceção da D47 não foi estendida a outro agente)
Supervisão do tutor: ok (o Tutor não foi tocado)
Autonomia declarada e visível: sim (sem mudança; nenhum agente nem nível alterado)
Bloqueantes: nenhum
Recomendações: uma, no fim
```

**O que conferi na D55 (regra 70, item 2a)**

- **A política não mudou de resposta.** Rodei a versão do HEAD contra a nova em 30.534 frases, com zero diferenças.
  - A base são as amostras do Assistente e quatro arquivos do `ouro`, mais 30.000 recombinações dessas frases, para sair do que o retrato já cobre.
  - Comparei os detectores de pedido, a conferência de nota e de juízo na saída, os turnos que vão ao modelo, e `semModelo` e `conferir` da tarefa.
  - Todas as funções comparadas deram resposta positiva milhares de vezes, então a igualdade não é vazia.
- **As recusas estão iguais, letra a letra.** Valem as três constantes, comparadas com o código antigo.
- **As funções divididas mantêm a ordem das saídas antecipadas.** Li `pedeJulgamentoDeTextoDeAluno` e `razaoNaFrase` antes e depois. O pedido de nota ou devolutiva continua recusado primeiro, e a exceção do pedido de rubrica não ficou mais larga.
- **O retrato é o declarado.** O sha256 confere com o do documento da tarefa, e o arquivo guarda id, bits e hash, sem texto de amostra. Com a variável de regravação ligada, o teste termina em erro e não passa por verde.
- **A guarda da discursiva acompanhou a política.**
  - `conformidade/` entrou em `PASTAS_DA_IA` e na leitura do barril.
  - O processador do worker que importa a política é tratado como de IA, e a pasta da prova no papel não pode importá-la.
  - A guarda reprova se a pasta ficar sem código ou se o barril deixar de exportar dela.
- **A regra de camadas** impede a política de importar a tarefa, a definição de tarefa ou o gateway, com fixture para os três casos.
- **Testes:** `packages/core/src/ia`, `packages/core/src/conformidade`, `tools/guardas` e `tools/ia` passaram, com 50 arquivos e 3.199 casos. As medidas do `ouro` não estão no diff.

Não rodei os blocos de mutação nem o typecheck. Não abri `docs/aia/ouro-retido/`. O prompt não trouxe fotos, e nenhuma tela muda.

**Recomendação (não bloqueia)**

- `.claude/rules/70-conformidade-cne.md`, item 2a: a linha "Checagem" pode passar a citar `packages/core/src/conformidade/d55.test.ts`, que agora prova a política por id de amostra. A regra ainda não menciona a pasta nova.

A sonda está em `/tmp/claude-1000/s/643999647591/scratchpad/conformidade-reviewer-r1/dif.mts`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-22 15:38:18 · `tasks/prd-chat-e-ferramentas-professor/8_task.md`

VEREDITO: REPROVADO

Há um bloqueante, pequeno e de impacto prático baixo hoje. O movimento em si está provado.

**Cenários exigidos:** as 13 linhas da tabela "Testes que provam a regra" do `8_task.md` e as linhas (8.0) do `cenarios.md` §1. Permissão, isolamento e concorrência não se aplicam: são funções puras, sem banco nem escola.

**Cobertos:** 12 das 13 linhas.

- **Retrato (pedido, saída com nota, juízo, cartão, turnos, recusa letra a letra):** é de fato anterior ao movimento. Rodei `d55.test.ts` e o JSON gravado contra o `propor-ferramenta.ts` do HEAD `0d3a07f0`, numa cópia no scratchpad, e os 6 casos passaram. O sha256 do JSON confere com o do documento.
- **Movimento:** comparei linha a linha com o HEAD. Os padrões e as listas são idênticos. Só mudaram as duas funções divididas, os `export` e alguns comentários. A ordem das saídas antecipadas é equivalente.
- **Prompt e medida do `ouro`:** nenhum hash e nenhum valor de `MEDIDAS` está no diff.
- **Camadas:** a fixture tem as três violações e os dois controles, com um bloco por alternativa.
- **Discursiva fora da IA:** a violação é plantada pelo barril e pelo caminho relativo. A pasta só com teste e o barril sem a política reprovam.
- **Mutações:** as cláusulas reescritas têm bloco. As 246 linhas de `--faltando` que conferi são código movido, com motivo escrito.
- **Execução:** `conformidade`, `ia`, `tools/guardas` e `tools/ia` deram 50 arquivos e 3199 testes verdes. Não achei `.skip`, provedor pago nem mock que esconda a regra. Não rodei `npm run typecheck` nem reapliquei as mutações, que são do portão.

**Bloqueantes:**

1. **`tools/ia/avaliar-modelos.ts:1661`: a linha "Barril e ferramentas" não tem teste que a prove.**
   - **O que está errado:** o que distingue o cenário é o "caminho novo em `MODULOS_DO_NUCLEO`". O caso citado usa a lista `caminhos` (`tools/ia/avaliar-modelos.test.ts:87`), que é uma cópia escrita no teste. A lista de produção não é exportada, e só `carregarONucleo` a usa, chamada por `principal`, que não tem teste.
   - **Por que nada falha:** se a linha voltar para `ia/tasks/propor-ferramenta.js`, o arquivo ainda existe e a guarda `ponto-de-entrada-da-avaliacao` continua verde. `importar` recebe texto, então o typecheck também não vê. `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO` chegaria `undefined` a `marcarAsBarradas`, sem erro. Isto é conclusão de leitura: não apliquei a mutação.
   - **Impacto hoje:** a recusa fixa ainda seria reconhecida pela `FRASE_DE_RECUSA` ("não corrijo"). O defeito ficaria calado até o texto da recusa mudar.
   - **Correção exigida:** exportar `MODULOS_DO_NUCLEO` e fazer o teste derivar dela os caminhos de `src` (`dist/x.js` vira `src/x.ts`), no lugar da cópia. Afirmar que os módulos carregados trazem `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO` e `MENSAGEM_DE_RISCO_A_VIDA` como texto não vazio. Incluir o bloco de mutação que devolve o caminho antigo e corrigir a coluna "Caso" da tabela. Só acrescentar `conformidade/d55` à lista esperada da guarda não resolve, porque o grafo já chega lá por `ia/tasks/index`.

**Recomendações:**

- `packages/core/src/conformidade/d55.test.ts:169` ("o número sobre dez dito do texto é nota na resposta") é o único dos três casos novos sem bloco. Acrescentar o que tira o padrão de `d55.ts:658`.
- No `8_task.md`, dizer que "um bloco por classe" quer dizer um por grupo de detector. `SAIDA_JULGA_O_TEXTO` e `SAIDA_COM_NOTA` têm vários padrões e só um bloco de padrão cada. A 9.0 e a 11.0, que mudam padrões, vão precisar de um por padrão alterado.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-22 15:38:36 · `tasks/prd-chat-e-ferramentas-professor/8_task.md`

VEREDITO: APROVADO

Perfis usados: `rapido` (`propor_ferramenta`, declaração inalterada). Nenhuma chamada de modelo, tarefa ou perfil novo.

Custo estimado por professor/mês: variação zero em relação ao HEAD. A tarefa só move funções puras, e as recusas continuam respondendo sem chamar modelo. Não estimei o custo absoluto do Assistente, que esta tarefa não muda.

Prompt versionado: sim (`ia/prompts/` fora do diff, e `prompts-caracterizados.test.ts` passou)

Validação de schema: sim (esquemas de entrada e saída inalterados)

Aprovação humana no caminho: não se aplica (não há entrega nova de agente)

Bloqueantes: nenhum

Recomendações:
1. **Regra 30 não carrega na pasta nova.** Os `paths:` de `.claude/rules/30-camada-ia.md:2-6` não cobrem `packages/core/src/conformidade/**`. Quem abrir só o `d55.ts` não recebe a regra 30. Vale incluir o caminho, com o aval do Joaquim, por ser arquivo de regra.
2. **A regra de camadas é mais estreita que o comentário.** `tools/guardas/camadas.cjs:74-78` proíbe `ia/tasks/`, `ia/task.ts` e `ia/llm-gateway.ts`, como a Tech Spec pede. Um `import` de `ia/*-adapter.ts` a partir de `conformidade/` passaria, embora o cabeçalho do `d55.ts` diga que "aqui nada chama modelo". Inverter para permitir só `ia/text.ts` fecharia isso.

O que conferi:
- **Declarações:** comparei pelo AST o `propor-ferramenta.ts` do HEAD com o `d55.ts` e a tarefa nova. Nada sumiu nem ficou duplicado. Só mudaram `pedeJulgamentoDeTextoDeAluno`, `razaoNaFrase` (divididas) e `Turno` (agora interface própria). A definição `proporFerramenta` é a mesma, e a ordem das saídas antecipadas foi preservada.
- **Retrato:** rodei o `d55.test.ts` e a fixture contra o código do HEAD, numa cópia na pasta temporária, e passaram 6 de 6. O retrato corresponde ao comportamento anterior ao movimento.
- **Diferencial:** comparei as 9 funções exportadas antes e depois em 40 mil entradas, gravadas e compostas (440 mil chamadas), sem nenhuma divergência.
- **Testes:** `packages/core/src/ia`, `conformidade`, `tools/guardas` e `tools/ia` passaram (50 arquivos, 3.199 testes), e a medida do `ouro` se manteve.
- **Tipos, lint e camadas:** a tipagem do core e da raiz, o lint de `conformidade/`, da tarefa e da guarda da discursiva, e a guarda de camadas passaram.

Deixei `tools/ia/lotes-retidos.test.ts` fora da execução, para não encostar no lote retido, e não abri `docs/aia/ouro-retido/`. Não rodei as mutações. Não editei nada no repositório. As sondas estão em `/tmp/claude-1000/s/643999647591/scratchpad/llm-integrator-r1/`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 15:51:13 · `tasks/prd-chat-e-ferramentas-professor/8_task.md`

VEREDITO: APROVADO

Escopo: respeitado. O diff desta rodada só exporta `MODULOS_DO_NUCLEO`, troca a cópia da lista no teste pela de produção, acrescenta um caso e atualiza o documento da tarefa.
Aderência à Tech Spec: ok. As cinco divergências do `8_task.md` seguem na `techspec.md` §2 e no `cenarios.md` §7. A rodada não criou outra.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

**O que conferi nesta rodada**
- **Lista de produção:** `tools/ia/avaliar-modelos.test.ts:89` deriva os caminhos de `MODULOS_DO_NUCLEO`. `propor-ferramenta.ts`, `tasks/index.ts` e `turno-do-tutor.ts` não exportam a recusa. Por leitura, voltar ao caminho antigo derruba o caso novo; não apliquei a mutação.
- **Minhas recomendações 2 e 3 da 1ª rodada:** aplicadas. "Arquivos previstos" está completo, e o caso "o número sobre dez" tem bloco, com a linha igual à de `d55.ts:658`. O documento tem 97 blocos, como declara.
- **Retrato:** o sha256 continua o declarado.
- **Execução:** `avaliar-modelos.test.ts`, `ponto-de-entrada-da-avaliacao.test.ts` e `conformidade/` passaram (3 arquivos, 240 testes).

Recomendações:
1. **Regra 30 fora do alcance da pasta nova (segue da 1ª rodada).** O `paths:` de `.claude/rules/30-camada-ia.md:2-6` não cobre `packages/*/src/conformidade/**`. Convém resolver antes da 9.0 e da 11.0, que vão editar só o `d55.ts`. É mudança de processo, fora desta tarefa.
2. **Registrar o que ficou sem aplicar.** A seção "Recomendações sem aplicar" do `8_task.md` ainda só diz que as recomendações entram com a aprovação. Precisam entrar nela:
   - o `paths:` da regra 30;
   - a linha "Checagem" do item 2a da regra 70 (`conformidade-reviewer`);
   - a regra de camadas que deixa passar `ia/*-adapter.ts` (`llm-integrator`).

Arquivos relevantes:
- `tools/ia/avaliar-modelos.ts`
- `tools/ia/avaliar-modelos.test.ts`
- `tasks/prd-chat-e-ferramentas-professor/8_task.md`
