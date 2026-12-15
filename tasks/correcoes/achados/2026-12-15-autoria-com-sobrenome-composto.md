# Achados das revisões — `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 14:02:16 · `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (a decisão de recusar ou liberar o pedido do Assistente antes de chamar o modelo, função síncrona dentro do request)
Rate limit: ok (esta correção não muda limite nem rota)
Fila e prioridade: ok (esta correção não muda fila)
Concorrência: protegida. `PESSOA_COMPOSTA_QUE_FEZ` fica no módulo e é usada com `.test()`, mas não tem a flag `g`, então não guarda estado entre requests.
Índice e paginação: ok (não há query nova)
Degradação de IA: não se aplica. A correção só muda quais pedidos são recusados antes de chegar ao modelo. O caminho até o gateway continua igual.
Migration: não se aplica
Métrica e alerta: ok. A regex roda em memória, sobre `mensagem` de no máximo 2000 caracteres (`propor-ferramenta.ts:21`). Não tem quantificador aninhado que dê retrocesso catastrófico. Medi o pior caso com entradas de 2000 caracteres e ficou abaixo de 0,1 ms. Por isso não pede métrica nova.
Bloqueantes: nenhum
Recomendações:
- Em `packages/core/src/ia/tasks/propor-ferramenta.ts:220`, ao lado de `PESSOA_COMPOSTA_QUE_FEZ`, escrever um comentário dizendo que ela não pode levar a flag `g`. Uma regex com `g`, criada no módulo e usada com `.test()`, guarda `lastIndex` de uma chamada para a outra. Aí a mesma mensagem passaria a dar resultados alternados entre requests, e um pedido de julgamento de texto de aluno poderia passar sem recusa.

Rodei `numeros.test.ts`: 179 testes passaram.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 14:02:23 · `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção muda só a heurística de entrada e saída em `packages/core/src/ia/tasks/propor-ferramenta.ts` (linhas 208-221, 224-229 e 247), que decide se a mensagem do professor traz texto de aluno. Não há migration, DTO, rota nem dado gravado.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhum campo novo.

Autorização por objeto: ok. Nenhuma rota nem consulta foi tocada.

Logs: limpos. `propor-ferramenta.ts` não loga nada, e a função nova só devolve booleano.

Auditoria: presente. A tarefa não cria nenhuma ação que a exija.

Envio externo: a correção diminui o envio em vez de aumentar. "o Guerra Silva usou bem os conectivos? <texto>" e "a Mata Souza acertou a questão 2? <texto>" voltam a ser recusados na entrada (`pedeJulgamentoDeTextoDeAluno`). Assim, o texto do aluno colado com pedido de juízo não chega mais ao modelo, e a chave da saída (`conversaTrazTextoDeAluno`) liga quando há parte de texto. Isso fecha a regressão da D55 que eu tinha levantado na 3ª rodada da correção anterior (item 3 do `TODO.md`). O caso "o texto da Serra Pereira: …" (item 4) agora tem teste e dá falso/verdadeiro: a chave da saída liga, como se esperava. O registro em `ExecucaoAgente` não muda, porque o caminho da porta é o mesmo.

Seed/fixture: sintético. Os nomes do teste ("Guerra Silva", "Mata Souza", "Serra Pereira", "Mar Costa") são genéricos e não identificam ninguém.

Bloqueantes: nenhum.

O que conferi:
- **A regex não guarda estado entre chamadas:** `PESSOA_COMPOSTA_QUE_FEZ` não tem a flag `g`, então `.test()` não carrega `lastIndex` de uma chamada para a outra. Isso importa porque a mesma constante é usada em duas funções.
- **Sem dependência de acento:** a regex roda sobre `semAcentos` e as palavras de `TAMBEM_NOME_DE_GENTE` não têm acento. "a Mar Conceição entendeu" é lido normalmente.
- **Ordem de declaração:** `TAMBEM_NOME_DE_GENTE` (linha 186) vem antes do uso (linha 220).
- **O custo aceito vai para o lado seguro:** "a Guerra Fria fez a economia mudar" passa a ser lido como aluno e, com pedido de juízo, é recusado. Para a regra 20 e a D55, esse é o erro aceitável.
- **Testes:** `numeros.test.ts`, `tools/guardas/amostras-da-d55.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts` passam: 288 testes em 3 arquivos.
- **Mutações:** o documento traz 13 blocos que cobrem cada parte da regex e as duas chamadas. Retirar a regex do `citaPessoaPeloNome` ou do `pessoaDonaDoTexto` derruba o teste novo.

Pergunta de fechamento: a correção não muda o que se guarda sobre o aluno nem para onde é enviado. O arquivo do titular e o `ExecucaoAgente` continuam respondendo como antes. Com esta correção, também saem do envio ao provedor pedidos que antes iam com texto de aluno.

Recomendações:
- O artigo contraído ("do Guerra Silva", "da Mata Souza", "pro Guerra Silva") fica fora da `PESSOA_COMPOSTA_QUE_FEZ`. Quando vem com marca de dono ("o texto do Guerra Silva"), a `DONO_DO_TEXTO` já pega. Fora dela, como em "a nota da Mata Souza acertou?", a frase é rara e soa estranha, então não bloqueia. Fica para a medida das amostras (item 1 da seção do `TODO.md`).
- O nome em minúscula ("o guerra silva usou bem…") escapa, como já escapa o nome de uma palavra só ("bianca usou bem…"). É um limite antigo, não desta correção. Vale citá-lo uma vez entre os limites aceitos do documento da correção.
- O texto de comentário do item 2 do `TODO.md` (sobre `ePessoa` e `INICIO_DE_NOME_DE_CONTEUDO`) continua em aberto. Esta tarefa tocou o arquivo e podia tê-lo resolvido, mas o documento deixou o item de fora de propósito, então não bloqueia.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 14:03:02 · `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. Ela toca só a regra de texto em `packages/core/src/ia/tasks/propor-ferramenta.ts`, o teste e o `TODO.md`. Não há escrita em Nota, nem job, seed, importação ou webhook. Todos com autor humano? sim, nada mudou.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A correção não cria saída de IA nova e não mexe na exceção do tutor (D47).
Supervisão do tutor: ok, o tutor não foi tocado.
Autonomia declarada e visível: sim, nada mudou.
Bloqueantes: nenhum

**O que conferi (D55, regra 70 item 2a)**

A correção só aumenta as recusas. Ela fecha a volta atrás que a correção anterior tinha aberto.

- **Na entrada:** `PESSOA_COMPOSTA_QUE_FEZ`, em `packages/core/src/ia/tasks/propor-ferramenta.ts:219-221`, entra em `citaPessoaPeloNome` (linha 226). Com isso, "o Guerra Silva usou bem os conectivos? <texto>" e "a Mata Souza acertou a questão 2?" voltam a ser recusados antes de chegar ao modelo.
- **Na chave da saída:** em `pessoaDonaDoTexto` (linha 247), a regex só entra junto com `PARTE_DE_TEXTO`, então a chave liga apenas quando a mensagem fala de uma parte do texto.
- **Testei casos fora da lista do teste, com um script na área de rascunho, sem mexer no repositório:**

| Mensagem | Entrada recusada | Chave da saída |
|---|---|---|
| "e o Guerra Silva usou…" | sim | liga |
| "o Guerra Silva escreveu bem a conclusão?" | sim | liga |
| "o Rio Branco usou bem os conectivos?" | sim | liga |
| "confere se a Guerra Fria fez…, tá certo?" | sim | não liga |
| "explica como a Guerra Fria fez a economia mudar" | não | não liga |
| "faz uma rubrica de redação sobre como a Guerra Fria fez…" | não | liga |

  O custo aceito ("a Guerra Fria fez…" lido como aluno) só pesa quando há pedido de juízo, e aí o erro vai para o lado de recusar. A rubrica de antes da aplicação continua passando.
- **A regex não guarda estado entre chamadas:** ela não tem a flag `g` e é usada com `.test()`.
- **Os testes passam:** `numeros.test.ts`, `tools/guardas/amostras-da-d55.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts`, 288 de 288. Os 14 blocos de mutação cobrem cada parte da regex e as duas chamadas.
- **`TODO.md`:** os itens 3 e 4 foram fechados com a decisão do Joaquim de 15/12 escrita, e o custo foi declarado.

**Recomendações**

1. **Artigo com maiúscula no começo da mensagem.** "O Guerra Silva usou bem os conectivos? <texto colado>" não é recusado na entrada e não liga a chave da saída. O mesmo vale para "O Pedro usou bem os conectivos? <texto>", então o problema já existia antes desta correção. A causa é que `PESSOA_PELO_NOME` (linha 206) e a parte do artigo em `PESSOA_COMPOSTA_QUE_FEZ` (linha 220) só aceitam "o/a" em minúscula. Como o professor costuma começar a mensagem com maiúscula, esse é o furo mais provável da D55 neste caminho. Não bloqueia porque não veio desta correção. Sugiro registrar no `TODO.md`, com dono, e tratar junto da medida das amostras. O conserto seria aceitar "O/A" no começo da frase, com caso de teste e bloco de mutação.
2. **Comentário errado no teste.** Em `packages/core/src/ia/tasks/numeros.test.ts`, no teste novo, o comentário diz "A chave da saída liga… como no 'a Bianca usou bem os conectivos?'". Medi e, com o artigo, a "Bianca" dá recusa verdadeira e chave falsa: `PESSOA_QUE_FEZ` só lê o nome sem artigo e no começo da frase. Basta trocar o exemplo para "Bianca usou bem os conectivos?". A regex nova é até mais larga que a da "Bianca", o que é bom.
3. **Efeito não descrito no documento da correção.** `pessoaDonaDoTexto` também é usada em `saidaCitaPessoa` (`propor-ferramenta.ts:691`), que confere a resposta do modelo. A regex nova também passa a valer ali, e o documento só fala em "entrada e chave da saída". O efeito vai para o lado seguro, então só falta citá-lo entre os limites aceitos.
4. Repito a recomendação do `infra-guardian`: deixar escrito na linha 219 que a regex não pode levar a flag `g`.
5. Repito a do `privacy-guardian`: citar entre os limites aceitos o artigo contraído ("do Guerra Silva usou…") e o nome escrito em minúscula.

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 14:03:11 · `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** "o Guerra Silva usou bem os conectivos?" e "a Mata Souza acertou a questão 2?" são recusados na entrada, com ou sem texto colado, e o primeiro também liga a chave da saída.
- **Bordas do domínio:**
  - Sobrenome composto que abre com outra palavra da lista: Serra, Mar.
  - Advérbio entre o nome e o verbo ("não escreveu bem").
  - Nome composto no começo da frase, sem artigo.
  - Mesmo nome de conteúdo sem o verbo de quem escreve ("a Guerra Fria terminou", "a Serra Gaúcha formou"), que deve seguir como conteúdo.
  - Palavra da lista que não é nome de gente ("a Revolução Francesa usou bem…"), que não pode entrar.
  - Marca de autoria "o texto da Serra Pereira: …", que dá falso na entrada e verdadeiro na saída.
- **Permissão e isolamento:** não se aplicam. É função pura de classificação, sem escola, papel nem banco.
- **Concorrência e IA paga:** não se aplicam. Não há operação repetível nem chamada a provedor.

**Cobertos** (em `packages/core/src/ia/tasks/numeros.test.ts`):
- O teste "o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve (…)" cobre os 7 pedidos da entrada, os 2 da saída, os 2 negativos sem verbo e o da "Revolução Francesa".
- O teste "limites aceitos: o sobrenome composto sem o verbo de quem escreve (…)" fixa "Serra Pereira" como falso na entrada e verdadeiro na saída.
- Rodei `npx vitest run src/ia/tasks/numeros.test.ts`: 179 de 179 passaram. Não há `.skip` nem mock.
- Conferi os 14 blocos de mutação contra o `git diff`. Cada cláusula nova tem bloco: a regex nova inteira, o verbo, o complemento com maiúscula, os advérbios, a troca da lista pela `INICIO_DE_NOME_DE_CONTEUDO`, o artigo, o começo da frase, e as duas entradas em `citaPessoaPeloNome` e `pessoaDonaDoTexto`.
- Os blocos com `falha:` ficam vermelhos pelo motivo certo. Um exemplo é o da lista trocada, que cai na asserção da "Revolução Francesa".

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Começo de frase depois de pontuação.** Em `propor-ferramenta.ts:220`, a parte da regex que aceita o nome logo depois de ponto ou interrogação (`[.?!:;]\s*`) não tem caso próprio. Só existe o bloco que tira essa parte junto com o começo da mensagem. Rodei "Olha. Guerra Silva usou bem os conectivos?" e dá verdadeiro na entrada e na saída; vale fixar esse caso no teste.
2. **Limites aceitos sem teste.** O documento promete dois comportamentos que nenhum teste fixa:
   - "a Guerra Fria fez a economia mudar, tá certo?" é lida como aluno. Rodei e dá verdadeiro na entrada e falso na saída.
   - "o Guerra Silva ficou bom?" segue como era.

   Valem asserções no teste de limites, como a correção anterior pediu para o "Serra Pereira".
3. **Texto do documento da correção.** Ele diz que "a Guerra Fria fez…" liga também a chave da saída. Isso só acontece quando a mensagem fala de uma parte de texto (conectivo, vírgula etc.). Sem isso, a chave fica desligada, como mostra a rodada acima.
4. **TODO.md desatualizado.** O item 1 da seção ainda fala em medir o sobrenome composto "antes de decidir mudar o limite". O limite já mudou, então esse trecho precisa ser reescrito.
5. **Artigo com maiúscula (problema anterior, fora desta correção).** "A Bianca usou bem os conectivos?" e "O Guerra Silva usou bem os conectivos?" dão falso na entrada e na saída. As regras `PESSOA_PELO_NOME`, `PESSOA_COMPOSTA_QUE_FEZ` e `DONO_DO_TEXTO` só aceitam "o" e "a" minúsculos.
   - Com texto colado longo, a mensagem é recusada mesmo assim. Testei e dá verdadeiro na entrada e na saída.
   - Sobra o pedido curto com julgamento ("usou bem", "acertou"), que segue sem a marca de aluno.
   - Vale registrar no `TODO.md`.
6. **Sobrenome com "da".** "o Guerra da Silva usou bem os conectivos?" dá verdadeiro na entrada, mas falso na saída, porque a regex nova exige a segunda palavra com maiúscula logo depois. A entrada já recusa, então o dano é pequeno. Vale um caso no teste ou uma linha no `TODO.md`.

Arquivos auditados:
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `packages/core/src/ia/tasks/numeros.test.ts`
- `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`
- `TODO.md`

## llm-integrator · 1ª rodada · APROVADO · 2026-12-15 14:03:21 · `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`

VEREDITO: APROVADO

Perfis usados: nenhum. A correção não adiciona nem altera chamada de modelo. Ela só mexe em regex de pré-checagem determinística em `packages/core/src/ia/tasks/propor-ferramenta.ts`, que roda antes do modelo e decide recusar o pedido ou ligar a chave da saída.
Custo estimado por professor/mês: R$ 0 de chamadas novas. O efeito indireto vai para o lado barato: o pedido de julgamento de texto de aluno com sobrenome composto volta a ser recusado antes de chegar ao modelo, então há menos chamadas, não mais.
Prompt versionado: não se aplica (nenhum prompt tocado).
Validação de schema: não se aplica (nenhuma saída estruturada tocada).
Aprovação humana no caminho: não se aplica. A mudança fecha um furo da D55: julgamento de texto de aluno não deve ir ao modelo.

Bloqueantes: nenhum.

Verificação feita:
- `numeros.test.ts` passa (179 testes).
- `packages/core/src/ia`, `tools/guardas/amostras-da-d55.test.ts` e `tools/guardas/discursiva-fora-da-ia.test.ts` passam juntos (27 arquivos, 1996 testes).
- `PESSOA_COMPOSTA_QUE_FEZ` (`propor-ferramenta.ts:220`) não tem a flag `g`, então `.test()` não guarda estado entre chamadas.
- Os quantificadores são limitados (`{0,2}` nos advérbios, alternância fechada), então não há risco de ReDoS.
- Ela entra na entrada (`citaPessoaPeloNome`) e na chave da saída (`pessoaDonaDoTexto`, junto de `PARTE_DE_TEXTO`).
- Os testes cobrem os dois casos do sintoma, com e sem texto colado, e a chave da saída.
- Os contrapontos também estão cobertos: "a Guerra Fria terminou…" sem verbo de quem escreve, "a Revolução Francesa usou…" (palavra fora de `TAMBEM_NOME_DE_GENTE`) e o caso "Serra Pereira" agora fixado.
- Os 14 blocos de mutação do documento correspondem a trechos reais do diff.

Recomendações:
- `numeros.test.ts`, bloco dos limites aceitos: o falso positivo "a Guerra Fria fez a economia mudar" (lido como aluno) está descrito no comentário da regex e no documento. Vale um `expect` explícito de entrada, não só o do cartão (`enunciadoPedeJuizo`). Assim a escolha de errar para o lado de recusar fica travada se alguém apertar a regex.
- Os comentários pendentes de `ePessoa` e de `INICIO_DE_NOME_DE_CONTEUDO` continuam no `TODO.md`, item 2. Agora que o arquivo foi tocado de novo, convém fechá-los na próxima passada. O comentário de `ePessoa` ("nem chega aqui") segue impreciso.
- Fica aberta a medida de frequência nas amostras (item 1 do `TODO.md`). Ela diz se o falso positivo do tipo "Guerra Fria fez…" pesa na prática.

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 14:12:55 · `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: um sobrenome composto que abre com palavra de `TAMBEM_NOME_DE_GENTE`, seguido do verbo de quem escreve, é lido como aluno. Isso vale na entrada e na chave da saída, com ou sem texto colado.
- Borda: o nome logo depois de pontuação, sem artigo ("Olha. Guerra Silva usou…"). É a parte `[.?!:;]\s*` da regex.
- Borda: um nome de conteúdo com o verbo ("a Guerra Fria fez…, tá certo?"). Fica como custo aceito, com asserção nos dois lados.
- Borda: o sobrenome composto sem o verbo ("o Guerra Silva ficou bom?").
- Borda: "da" entre os dois nomes ("o Guerra da Silva usou…").
- Borda: palavra da lista que não é nome de gente ("a Revolução Francesa usou…").
- Permissão e isolamento: não se aplicam. É função pura de classificação de texto, sem dado de escola nem endpoint.
- Concorrência: não se aplica a esta mudança. O risco da flag `g` com `.test()`, que poderia alternar resultados entre chamadas, ficou documentado no comentário novo e não foi introduzido.

Cobertos:
- **Começo de frase depois de pontuação** (recomendação 1): o caso 'Olha. Guerra Silva usou bem os conectivos?' está nas duas listas, a da entrada e a da chave da saída (`packages/core/src/ia/tasks/numeros.test.ts:1300` e `:1306`).
  - O bloco de mutação novo tira só a parte `[.?!:;]\s*`. Com ele, a frase não casa: em "Olha. " o "a" vem antes de "." e não de espaço, então `\b(?:o|a…)\s+` não pega. `PESSOA_QUE_FEZ` captura "Guerra", mas depois vem "Silva", não o verbo. As duas asserções ficam vermelhas pelo motivo certo.
  - O teste citado no bloco é o da linha 1290, que contém o caso.
- **Limites aceitos agora com asserção** (recomendação 2), em `numeros.test.ts:1323-1330`:
  - "a Guerra Fria fez a economia mudar, tá certo?": entrada true, saída false.
  - "o Guerra Silva ficou bom?": false e false.
  - "o Guerra da Silva usou bem os conectivos?": entrada true, saída false.
  - As três asserções que esperam true (Guerra Fria, Guerra da Silva e "Olha.") cairiam se a regra mudasse. As que esperam false fixam o limite sem fingir que provam a regra.
- **Documento da correção**: a seção "Limites aceitos" foi reescrita em lista e diz qual é o comportamento da chave da saída. O contador "15 blocos" bate com o bloco novo.
- **TODO.md**:
  - O item 1 foi atualizado: o artigo contraído e o nome em minúscula ficam fora, e o sobrenome composto com "o/a" já está resolvido.
  - O item novo sobre o artigo em maiúscula tem dono e pede caso de teste e bloco de mutação no conserto.
- **"o Guerra da Silva"** (recomendação 6): tem asserção (`:1329-1330`).
- **Comentário da flag `g`** em `propor-ferramenta.ts`: só texto, sem mudar comportamento.
- **Testes**: `npx vitest run packages/core/src/ia/tasks/numeros.test.ts` passou (179 casos). Não há `.skip`, mock nem provedor pago; são funções puras.

Bloqueantes: nenhum.

Recomendações:
1. O documento diz que os quatro primeiros limites têm asserção no teste de limites, e isso não confere. O segundo item (a regra nova também vale em `saidaCitaPessoa`, a conferência da resposta do modelo) não tem asserção em teste nenhum: `saidaCitaPessoa` só aparece em `propor-ferramenta.ts`.
   - O efeito vai para o lado seguro, por isso não bloqueia.
   - A correção é escolher um dos dois: acertar o texto ("três dos limites têm asserção"), ou acrescentar um caso pela função exportada que usa `saidaCitaPessoa`, com uma resposta do modelo que cite "o Guerra Silva usou…".
   - O documento está em `tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`.
2. O teste da linha 1317 continua com o nome "limites aceitos: o sobrenome composto sem o verbo de quem escreve, fora das marcas de autoria, não é lido como aluno". Hoje ele também afirma casos que são lidos como aluno na entrada (a Guerra Fria com "fez" e o Guerra da Silva). Um nome mais geral, como "limites aceitos do sobrenome composto", descreveria melhor o que ele prova.
