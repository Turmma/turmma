# Correção: o sobrenome composto que abre com palavra de nome de gente ("o Guerra Silva usou bem os conectivos?") deixou de ser lido como aluno

**Origem:** `TODO.md`, seção "Da correção 2026-12-15-nome-proprio-nao-e-pessoa, fora dela", itens 3 e 4 (`privacy-guardian`, 3ª rodada da correção anterior). Decisão do Joaquim de 15/12: numa marca de autoria, o nome composto que abre com uma palavra de `TAMBEM_NOME_DE_GENTE` é aluno, e a mensagem volta a ser recusada.
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `privacy-guardian`, `tenancy-guardian`, `infra-guardian`
<!-- Os quatro primeiros vêm do PEDIDO do Orquestrador; `tenancy-guardian` e `infra-guardian` são os que o `portao-local.ts revisores` pede para o caminho (`packages/core/src/ia/`). -->

## Sintoma

"o Guerra Silva usou bem os conectivos?" e "a Mata Souza acertou a questão 2?" dão falso na entrada (`pedeJulgamentoDeTextoDeAluno`), e o primeiro
dá falso também na chave da saída (`conversaTrazTextoDeAluno`). O pedido vai ao modelo sem a conferência da saída, com o texto do aluno junto
(antes da correção `2026-12-15-nome-proprio-nao-e-pessoa`, no `HEAD` dela, era recusado). É julgamento de texto de aluno pedido ao modelo, o que a D55
proíbe. O professor chama o aluno pelo nome completo, e há sobrenome de aluno que abre com "Guerra", "Serra", "Mata", "Mar", "Rio" e "Cabo".

Também pedido: o caso "o texto da Serra Pereira: Hoje em dia…" dá falso/verdadeiro (a chave da saída liga, o pedido não é recusado) e não tinha teste.

## Fora desta correção

Nada: o PEDIDO do Orquestrador diz que não há tarefa em curso na árvore. Ficam de fora, por não serem os itens 3 e 4: a medida das amostras (item 1 da seção do `TODO.md`) e os
comentários de `ePessoa` e de `INICIO_DE_NOME_DE_CONTEUDO` (item 2, texto de comentário).

## Causa

`ePessoa` tira da marca de aluno a palavra da lista que vem com um complemento ("Guerra Fria", "Serra do Mar"). Nas marcas de autoria
(`DONO_DO_TEXTO`: "o texto do X", "o X escreveu") as palavras de `TAMBEM_NOME_DE_GENTE` já valem como aluno com ou sem complemento, mas "o X usou
bem…", "a X acertou…" não é essa marca: é `PESSOA_QUE_FEZ`, que só lê o nome no começo da frase e **sem artigo**, com uma palavra só. "o Guerra Silva usou"
chega a `citaPessoaPeloNome` pela `PESSOA_PELO_NOME` ("o Guerra"), `ePessoa` vê "Silva" como complemento e a tira da marca de aluno, e a
`PESSOA_QUE_FEZ` não alcança "Silva usou" (não está no começo da frase). Nenhuma das duas lê o verbo de quem escreve depois do sobrenome composto.

## Teste que reproduz

`packages/core/src/ia/tasks/numeros.test.ts` › "o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve (…), é aluno como a
"Bianca" é, com ou sem texto colado". Vermelho antes (`o Guerra Silva usou bem os conectivos? a internet ajuda muito as pessoas: expected false to be
true`), verde depois. O "limites aceitos" ao lado perdeu os dois pedidos que a correção fecha e ganhou o "Serra Pereira" (que já dava falso/verdadeiro, e agora está fixado).

## Correção

Em `packages/core/src/ia/tasks/propor-ferramenta.ts`: a regex `PESSOA_COMPOSTA_QUE_FEZ`, uma palavra de `TAMBEM_NOME_DE_GENTE`, uma segunda palavra com
maiúscula e o verbo de quem escreve (os mesmos adverbios e verbos de `PESSOA_QUE_FEZ`, agora em duas constantes que as duas compartilham), com ou sem o artigo
("o", "a", "que o", "que a") ou no começo da frase. Ela entra em `citaPessoaPeloNome` (a entrada) e, junto da `PARTE_DE_TEXTO`, em `pessoaDonaDoTexto` (a
chave da saída), como a "Bianca" já entrava. Quem decide é o verbo: "a Guerra Fria terminou" e "a Serra Gaúcha formou" não o têm e seguem sendo o conteúdo.

**Limites aceitos, ditos com franqueza** (os quatro primeiros têm asserção no teste de limites, `numeros.test.ts`):
- "a Guerra Fria fez a economia mudar, tá certo?" (o verbo de quem escreve com um nome de conteúdo que abre com a palavra de nome de gente) é lido como aluno **na entrada**, com o
  pedido de juízo ou o texto colado: erra para o lado de recusar, como o cartão já fazia. A chave da saída só liga quando a mensagem também fala de uma parte de texto (conectivo, vírgula,
  parágrafo…); sem isso fica desligada;
- `pessoaDonaDoTexto` também é usada em `saidaCitaPessoa`, que confere a resposta do modelo: a regra nova vale ali também, e o efeito vai para o lado seguro (a resposta que cita o
  nome composto com o verbo é lida como juízo);
- "o Guerra da Silva usou bem os conectivos?": a entrada recusa (a `PESSOA_PELO_NOME` acha o nome), mas a chave da saída não liga, porque a regra nova pede a segunda palavra com
  maiúscula logo depois;
- o verbo que não está em `VERBO_DE_QUEM_FEZ` ("o Guerra Silva ficou bom?") segue como estava, sem a marca; e a palavra da lista que não é nome de gente ("Revolução", "Estado") não entra:
  "a Revolução Francesa usou bem os conectivos?" segue sem a marca;
- o artigo contraído ("do Guerra Silva usou…", "pro Guerra Silva", "da Mata Souza") e o nome em minúscula ("o guerra silva usou bem…", limite que já existia para o nome de uma palavra só,
  "bianca usou bem…") ficam fora da regra nova. Entram na medida das amostras (item 1 da seção do `TODO.md`);
- o artigo em maiúscula no começo da mensagem ("O Guerra Silva usou bem os conectivos? …") também escapa, como já escapava "O Pedro usou bem…": item novo no `TODO.md`.

**Padrão procurado no repositório:** `PESSOA_QUE_FEZ` e `TAMBEM_NOME_DE_GENTE` só existem em `propor-ferramenta.ts`; o cartão (`PESSOA_E_VERBO_NO_CARTAO`) já aceitava o sobrenome
composto com o verbo. Conferidos isolados: `packages/core/src/ia`, `tools/ia`, `tools/guardas/amostras-da-d55.test.ts` e `apps/api/src/assistente` (unidade).

## Mutações

--faltando: 0 linhas (15 blocos, 0 motivos)

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-    PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos) ||
     pessoaDonaDoTexto(mensagem)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › uma pessoa pelo nome que faz o que o aluno faz, no começo da frase, é texto de aluno
-    [...semAcentos.matchAll(PESSOA_PELO_NOME), ...semAcentos.matchAll(PESSOA_QUE_FEZ)].some((achado) => ePessoa(achado, achado[1] ?? '')) ||
     PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos) ||
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › redação ou discursiva, sozinhas, e um nome com maiúscula, sozinho, não ligam a chave: nomear o gênero ou o assunto não põe texto na conversa
falha: expect(conversaTrazTextoDeAluno(mensagem, []), mensagem).toBe(false)
-  return PARTE_DE_TEXTO.test(semAcentos) && ([...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(isPessoa) || PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos))
+  return ([...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(isPessoa) || PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › cada marca da mensagem, sozinha, liga a chave: texto colado, de aluno, pessoa pelo nome, pessoa que fez, texto apontado
-  return PARTE_DE_TEXTO.test(semAcentos) && ([...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(isPessoa) || PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos))
+  return PARTE_DE_TEXTO.test(semAcentos) && (PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-  return PARTE_DE_TEXTO.test(semAcentos) && ([...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(isPessoa) || PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos))
+  return PARTE_DE_TEXTO.test(semAcentos) && ([...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(isPessoa))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › uma pessoa pelo nome que faz o que o aluno faz, no começo da frase, é texto de aluno
-const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:^|[.?!:;]\s*)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
+const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:^|[.?!:;]\s*)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}`, 'g')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
falha: expect(pedeJulgamentoDeTextoDeAluno(pedido), pedido).toBe(false)
-  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:^|[.?!:;]\s*)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
falha: 'a Revolução Francesa usou bem os conectivos?')).toBe(false)
-  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${INICIO_DE_NOME_DE_CONTEUDO.join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-const ADVERBIOS_DE_QUEM_FEZ = String.raw`(?:(?:nao|ja|tambem|bem|so|ainda|mal|nunca)\s+){0,2}`
+const ADVERBIOS_DE_QUEM_FEZ = String.raw`(?:(?:nao|ja|tambem|bem|so|ainda|mal|nunca)\s+){0,0}`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › redação ou discursiva, sozinhas, e um nome com maiúscula, sozinho, não ligam a chave: nomear o gênero ou o assunto não põe texto na conversa
falha: expect(conversaTrazTextoDeAluno(mensagem, []), mensagem).toBe(false)
-  return PARTE_DE_TEXTO.test(semAcentos) && ([...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(isPessoa) || PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos))
+  return PARTE_DE_TEXTO.test(semAcentos)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-const PESSOA_COMPOSTA_QUE_FEZ = new RegExp(
-  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
-)
+const PESSOA_COMPOSTA_QUE_FEZ = /(?!)/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › o sobrenome composto que abre com a palavra da lista, com o verbo de quem escreve
-  String.raw`(?:^|[.?!:;]\s*|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
+  String.raw`(?:^|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
```

## Recomendações sem aplicar

Copiadas de "Sem aplicar" de cada ordem e da aprovação da Mesa (`.processo/ordens/2026-12-15-autoria-com-sobrenome-composto-r1.md`, `-r2.md`).

**Rodada 1**

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª), test-engineer (1ª) | Aceitar "O/A" em maiúscula no começo da frase em `PESSOA_PELO_NOME`, `PESSOA_COMPOSTA_QUE_FEZ` e `DONO_DO_TEXTO` | Muda comportamento, e já existia antes desta correção. `TODO.md`, item 6 desta ordem |
| privacy-guardian (1ª), llm-integrator (1ª) | Texto de comentário de `ePessoa` e de `INICIO_DE_NOME_DE_CONTEUDO` (item 2 da seção do `TODO.md`) | O documento deixou o item de fora de propósito (seção "Fora desta correção"). Fica no `TODO.md`, item 2 da seção, dono: a próxima tarefa que tocar `propor-ferramenta.ts` |
| privacy-guardian (1ª), llm-integrator (1ª) | A medida de frequência nas amostras (item 1 da seção do `TODO.md`) | Já é item do `TODO.md`, com dono. O item 5 desta ordem só corrige o texto dele |
| privacy-guardian (1ª) | Artigo contraído ("do Guerra Silva") entrar na regex | Muda comportamento. Fica como limite aceito dito no documento (item 4) e entra na medida das amostras |

## Depois de aplicar
- Cada cláusula nova ganha o seu bloco em "Mutações". Aqui: o caso "Olha. Guerra Silva usou bem os conectivos?" (item 3) precisa de um bloco que tire só a parte `|[.?!:;]\s*` da regex, com `falha:` na asserção nova; o `--faltando` do documento é reescrito pelo portão
- Rode o teste de cada item isolado, até ficar verde, e depois o portão da tarefa, uma vez:
  `node tools/processo/portao-local.ts --tarefa tasks/correcoes/2026-12-15-autoria-com-sobrenome-composto.md`
- Peça rodada nova à Mesa

**Rodada 2**

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (2ª) | O documento diz que "os quatro primeiros" limites aceitos têm asserção no teste de limites, mas o segundo (a regra nova também vale em `saidaCitaPessoa`, a conferência da resposta do modelo) não tem asserção em teste nenhum. Acertar o texto ("três dos limites têm asserção") ou acrescentar um caso pela função exportada que usa `saidaCitaPessoa` | Não bloqueia, e o efeito vai para o lado seguro. `TODO.md`, seção "Da correção 2026-12-15-nome-proprio-nao-e-pessoa, fora dela", como item novo; dono: a próxima tarefa que tocar `saidaCitaPessoa` ou `numeros.test.ts`. Nenhum RF trata do assunto |
| test-engineer (2ª) | Renomear o teste `limites aceitos: o sobrenome composto sem o verbo de quem escreve, fora das marcas de autoria, não é lido como aluno` (`numeros.test.ts`, ~linha 1317) para "limites aceitos do sobrenome composto": ele agora também afirma casos lidos como aluno na entrada | Só nome de teste; renomear mexe no `teste:` de blocos de mutação e caduca os revisores. `TODO.md`, no mesmo item acima, dono: a próxima tarefa que tocar `numeros.test.ts` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 14:01:53 | 2026-12-15 14:02:02 | `tenancy-guardian` | 1 | APROVADO | a2aba4fc0390203e8 |
| 2026-12-15 14:01:54 | 2026-12-15 14:02:16 | `infra-guardian` | 1 | APROVADO | ad851d5d9e2330ff8 |
| 2026-12-15 14:01:52 | 2026-12-15 14:02:23 | `privacy-guardian` | 1 | APROVADO | a7ace176edba6bef6 |
| 2026-12-15 14:01:48 | 2026-12-15 14:03:02 | `conformidade-reviewer` | 1 | APROVADO | ac1b59c030f6a02eb |
| 2026-12-15 14:01:50 | 2026-12-15 14:03:11 | `test-engineer` | 1 | APROVADO | a9b6860084afd5d48 |
| 2026-12-15 14:01:49 | 2026-12-15 14:03:21 | `llm-integrator` | 1 | APROVADO | af96423b1d3e498e9 |
| 2026-12-15 14:12:14 | 2026-12-15 14:12:55 | `test-engineer` | 2 | APROVADO | ab308f10e18622cd2 |
