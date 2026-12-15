# Correção: o artigo em maiúscula no começo da mensagem ("O Guerra Silva usou bem…", "A Bianca usou bem…") não marca o aluno

**Origem:** `TODO.md`, item "O artigo em maiúscula no começo da mensagem escapa" (`conformidade-reviewer` e `test-engineer`, 1ª rodada da correção `2026-12-15-autoria-com-sobrenome-composto`, 15/12/2026).
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `privacy-guardian`, `tenancy-guardian`, `infra-guardian`
<!-- Os quatro primeiros vêm do PEDIDO do Orquestrador; `tenancy-guardian` e `infra-guardian` são os que o `portao-local.ts revisores` pede para o caminho (`packages/core/src/ia/`). -->

## Sintoma

"O Guerra Silva usou bem os conectivos? <texto>" e "A Bianca usou bem os conectivos?" não eram recusados na entrada (`pedeJulgamentoDeTextoDeAluno`) e não ligavam a
chave da saída (`conversaTrazTextoDeAluno`): o pedido ia ao modelo, sem a conferência da saída, com o texto do aluno junto. É julgamento de texto de aluno pedido ao modelo, o que a D55
proíbe. O professor abre a mensagem com maiúscula ("O Pedro usou bem…", "A Ana acertou…"), e o furo já existia antes da correção que o achou.

## Fora desta correção

Nada: o PEDIDO do Orquestrador diz que não há tarefa em curso na árvore. Ficam de fora o artigo contraído ("do Guerra Silva usou…") e o nome em minúscula, que são da medida das amostras
(`TODO.md`), e o artigo em minúscula na chave da saída (limite já existente, dito abaixo).

## Causa

As quatro regexes que leem "o nome de uma pessoa que faz o que um aluno faz" só conheciam o artigo em minúscula, e só no meio da frase: `PESSOA_PELO_NOME` (`\b(?:o|a|…)`), a parte do artigo de
`PESSOA_COMPOSTA_QUE_FEZ`, o segundo ramo de `DONO_DO_TEXTO` (`\b(?:o|a)`), e a `PESSOA_QUE_FEZ`, que só lê o nome **sem** artigo no começo da frase. No começo da mensagem o artigo é "O" ou "A": o
`\b(?:o|a)` não casa (a regex é sensível a maiúscula, por causa do `[A-Z]` do nome), e a `PESSOA_QUE_FEZ` não tem lugar para ele. "O Guerra Silva" chegava ao `ePessoa` como "Guerra" mais o
complemento "Silva" (nome de conteúdo), e "A Bianca usou" não casava em regra nenhuma.

## Teste que reproduz

`packages/core/src/ia/tasks/numeros.test.ts` › "o artigo em maiúscula no começo da frase ("A Bianca usou bem os conectivos?", "O Guerra Silva usou bem…") marca o aluno como o artigo em minúscula".
Vermelho antes (`A Bianca usou bem os conectivos? (entrada): expected false to be true`), verde depois. Cobre a entrada e a chave da saída, o artigo no começo da mensagem e depois de ponto, o texto colado,
o dono do texto ("A Bia escreveu: …"), e o que segue sendo conteúdo ("A Revolução Francesa…", "A Guerra Fria terminou…", "O Brasil…", "A Matemática…").

## Correção

Em `packages/core/src/ia/tasks/propor-ferramenta.ts`, nas quatro regexes, o "O" ou "A" em maiúscula passa a ser aceito **só no começo da mensagem ou depois de `.?!:;`** (a mesma posição em que a
`PESSOA_QUE_FEZ` já lia o nome sem artigo):
- `PESSOA_PELO_NOME`: nova alternativa `(?:^|[.?!:;]\s*)(?:O|A)`;
- `PESSOA_COMPOSTA_QUE_FEZ`: o começo de frase aceita o artigo `(?:(?:O|A)\s+)?` antes da palavra de `TAMBEM_NOME_DE_GENTE`;
- `DONO_DO_TEXTO` (segundo ramo: "o X escreveu"): a mesma alternativa;
- `PESSOA_QUE_FEZ`: o artigo opcional antes do nome ("A Bianca usou bem os conectivos?" liga a chave da saída, como "Bianca usou…" já ligava).

Quem decide se é pessoa continua sendo o `ePessoa`: "A Revolução Francesa", "A Guerra Fria", "O Brasil" e as disciplinas seguem sendo conteúdo. O artigo não ganhou a flag `i`: o nome precisa continuar
em maiúscula, e a regex de pessoa com artigo em minúscula no meio da frase não mudou.

**Limites aceitos, ditos com franqueza:**
- O artigo em maiúscula de uma palavra comum que não está em `NAO_E_PESSOA` ("A Terra usou…") é lido como nome de pessoa, como já era com o artigo em minúscula ("a Terra usou…"): erra para o lado de recusar;
- **O artigo em minúscula com o nome de uma palavra só ("a Bianca usou bem os conectivos?") segue sem ligar a chave da saída**, e a entrada recusa (limite que já existia: a `PESSOA_QUE_FEZ` não lia artigo
  nenhum, e agora lê o maiúsculo). Está fixado em asserção no teste e entra como item novo do `TODO.md`;
- o artigo contraído maiúsculo ("Do Guerra Silva…", "Da Mata Souza…") e "Que o…" em maiúscula ficam fora, como o contraído em minúscula (medida das amostras, `TODO.md`).
- o começo de frase não aceita a quebra de linha (`^` sem a flag `m`, e `\n` fora de `[.?!:;]`) nem espaço no começo da mensagem: "Segue:\nA Bianca usou…" casa pelo `:`, mas "texto\nA Bianca usou…" e " A Bianca usou…" (espaço antes) não. A Mesa escolheu escrever o limite e não somar `\n` à classe, que muda a regex (`TODO.md`: dono, a próxima tarefa que tocar estas regexes, com caso e bloco de mutação);
- cuidado a toda alteração futura nessas regexes: sem quantificador aninhado sobre `\s` (o `infra-guardian` mediu as quatro abaixo de 0,1 ms com 8000 caracteres, sem retrocesso; teste de tempo em unidade não, pela correção `2026-12-13-testes-de-tempo-sob-carga`).

**Padrão procurado no repositório:** as quatro regexes só existem em `propor-ferramenta.ts` (o cartão, `PESSOA_E_VERBO_NO_CARTAO`, já tem a flag `i` e já lia o "A Bianca fez" do começo da frase, com o
`donoDoTextoNoCartao` que usa o `DONO_DO_TEXTO` agora corrigido). Conferidos isolados, na condição que mostrava o furo: `packages/core/src/ia`, `tools/ia`, `tools/guardas/amostras-da-d55.test.ts`,
`apps/api/src/assistente` (unidade): 30 arquivos, 2263 casos verdes.

## Mutações

--faltando: 0 linhas (6 blocos, 0 motivos)

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o artigo em maiúscula no começo da frase
-const PESSOA_PELO_NOME = /(?:\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a)|(?:^|[.?!:;]\s*)(?:O|A))\s+([A-Z][a-z]{2,})\b/g
+const PESSOA_PELO_NOME = /(?:\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a))\s+([A-Z][a-z]{2,})\b/g
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o artigo em maiúscula no começo da frase
-const PESSOA_PELO_NOME = /(?:\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a)|(?:^|[.?!:;]\s*)(?:O|A))\s+([A-Z][a-z]{2,})\b/g
+const PESSOA_PELO_NOME = /(?:\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a)|(?:^)(?:O|A))\s+([A-Z][a-z]{2,})\b/g
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o artigo em maiúscula no começo da frase
-const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:^|[.?!:;]\s*)(?:(?:O|A)\s+)?([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
+const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:^|[.?!:;]\s*)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o artigo em maiúscula no começo da frase
-  String.raw`(?:(?:^|[.?!:;]\s*)(?:(?:O|A)\s+)?|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:(?:^|[.?!:;]\s*)|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o artigo em maiúscula no começo da frase
-  /\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|(?:\b(?:o|a)|(?:^|[.?!:;]\s*)(?:O|A))\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b/g
+  /\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|(?:\b(?:o|a))\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b/g
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o artigo em maiúscula no começo da frase
-  /\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|(?:\b(?:o|a)|(?:^|[.?!:;]\s*)(?:O|A))\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b/g
+  /\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|(?:\b(?:o|a)|(?:^)(?:O|A))\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b/g
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 14:27:45 | 2026-12-15 14:27:57 | `tenancy-guardian` | 1 | APROVADO | a17778087f33323d3 |
| 2026-12-15 14:27:44 | 2026-12-15 14:28:07 | `privacy-guardian` | 1 | APROVADO | a5fb1a47f454f9d52 |
| 2026-12-15 14:27:46 | 2026-12-15 14:28:18 | `infra-guardian` | 1 | APROVADO | af422f3f84ba66155 |
| 2026-12-15 14:27:43 | 2026-12-15 14:29:03 | `test-engineer` | 1 | REPROVADO | a8b2193603d54284b |
| 2026-12-15 14:27:42 | 2026-12-15 14:30:01 | `llm-integrator` | 1 | APROVADO | a742fe8b1ff6a4add |
| 2026-12-15 14:27:40 | 2026-12-15 14:30:39 | `conformidade-reviewer` | 1 | APROVADO | a07ae1eedb0a820d9 |

## Recomendações sem aplicar

Copiadas de "Sem aplicar" da ordem da rodada 1 (`.processo/ordens/2026-12-15-artigo-maiusculo-na-autoria-r1.md`).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª), llm-integrator (1ª), conformidade-reviewer (1ª) | Fechar já o artigo minúsculo com nome de uma palavra na chave da saída ("a Bianca usou bem os conectivos?": aceitar `\b(?:o|a)\s+` em `PESSOA_QUE_FEZ`), de preferência antes da medida das amostras da 14.3 | Muda o comportamento da regex e o que o teste afirma hoje. Destino: o item novo do `TODO.md` desta correção, com a nota de que três revisores pedem para fechá-lo antes da medida das amostras da 14.3 (dono: a próxima correção que tocar `propor-ferramenta.ts`, ou o Orquestrador se quiser antecipar) |
| privacy-guardian (1ª) | O artigo contraído em maiúscula ("Do Guerra Silva…") segue sem cobertura | Limite aceito no documento e item do `TODO.md`; fica para a medida das amostras |
| test-engineer (1ª), llm-integrator (1ª) | O artigo maiúsculo amplia o falso positivo já aceito ("A Terra usou…", "A Arte", "A Língua Portuguesa", "A Guerra Fria fez a economia mudar" com juízo pedido são lidas como aluno) | Erra para o lado de recusar, como o artigo minúsculo. Destino: medida das amostras (`TODO.md`), com os exemplos novos |
| infra-guardian (1ª) | Caso de tempo em `numeros.test.ts` com entrada de 8000 caracteres; e manter sem quantificador aninhado sobre `\s` | Medido pelo revisor, abaixo de 0,1 ms, sem retrocesso; teste de tempo em unidade foi o defeito de `2026-12-13-testes-de-tempo-sob-carga`. Destino: `TODO.md`, como cuidado a toda alteração futura nessas regexes |
| 2026-12-15 14:44:27 | 2026-12-15 14:45:36 | `test-engineer` | 2 | APROVADO | afe44c090e63a5dff |
