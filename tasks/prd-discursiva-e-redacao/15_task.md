# Tarefa 15.0 — O resultado da discursiva para o aluno, e o caminho de ponta a ponta

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 8.0, 14.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

Com o lote aprovado, o aluno lê o próprio texto, a rubrica com o nível marcado em cada critério e a devolutiva assinada pelo
professor, sem total; a redação não mostra resumo de acerto nem assinatura da IA; e o caminho inteiro, da redação escrita à mão
à devolutiva lida, passa em e2e.

## Contexto necessário

- `techspec.md` §4 (`meu-diagnostico`), §7b(d), §9 (a linha "Resultado do aluno")
- `prd.md` RF17, §2
- `cenarios.md` §1 (RF17 as linhas de tela, "Como estou indo" e o e2e de ponta a ponta), §6 (Resultado)
- `.claude/rules/50`, `70` (itens 1, 4a: a parte do professor não leva selo de IA), `20` (item 4)
- `docs/interface.md`, "Discursiva e redação" e §2 (área do aluno)
- Código: `apps/web/src/areas/aluno/Atividade.tsx` (o diagnóstico com o `AgentSignature`) e `atividade.ts`;
  `ComoEstouIndo.tsx` e `como-estou-indo.ts`; o contrato de `meu-diagnostico` da 2.0, preenchido pela 8.0

## Subtarefas

- [x] 15.1 — O resultado: cada discursiva com o texto, a rubrica com o nível marcado (os outros visíveis, na ordem escrita), a
  devolutiva e "Corrigida por <nome>"; em branco, "Você não respondeu esta questão.", sem rubrica vazia, com a devolutiva se
  houver; sem soma, total ou percentual
- [x] 15.2 — Na mista, a parte discursiva fora do bloco assinado pela IA; na redação (`total = 0`), sem resumo, sem "0 de 0" e
  sem a assinatura da correção por IA; "Como estou indo" sem o lote de `total = 0`
- [x] 15.3 — `docs/interface.md`, "Discursiva e redação": a Parte A do resultado, com a regra da medida (a 1366 × 768 a
  página não rola, o resultado rola por dentro; `techspec.md` §9 e regra 50)
- [x] 15.4 — `e2e/professor-discursiva.spec.ts`: a professora escreve a redação à mão, aplica, o aluno escreve, a professora
  encerra, corrige às cegas e aprova; o aluno lê a devolutiva
- [x] 15.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `apps/web/src/areas/aluno/atividade.ts` | alterado |
| `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx` | novo |
| `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` | novo |
| `apps/web/src/areas/aluno/Atividade.test.tsx` | alterado |
| `apps/web/src/areas/aluno/ComoEstouIndo.tsx` | alterado |
| `apps/web/src/areas/aluno/como-estou-indo.ts` | alterado |
| `apps/web/src/areas/aluno/como-estou-indo.test.ts` | alterado |
| `e2e/professor-discursiva.spec.ts` | novo |
| `e2e/support/professor/scenario.ts` | alterado (`VOCABULARIO_DE_NOTA` recusa "N pontos"; ver a divergência abaixo) |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| resultado aprovado | unidade de tela | texto, nível marcado, devolutiva, quem corrigiu | o nível de outro critério não marcado | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › mostra o texto, a rubrica com o nível marcado, a devolutiva e quem corrigiu; o nível de outro critério não vem marcado |
| nenhum total | unidade de tela | sem soma, "de 1000", percentual, nota (`VOCABULARIO_DE_NOTA`) | rubrica de "0" a "200" com cinco critérios | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › nenhum total, soma, média, percentual nem vocabulário de nota, com a rubrica de 0 a 200 em cinco critérios |
| em branco | unidade de tela | a frase, sem rubrica; a devolutiva se houver | | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › a resposta em branco diz "Você não respondeu esta questão.", sem rubrica vazia, e leva a devolutiva se houver; › a em branco que ninguém comentou não tem rubrica, devolutiva nem "Corrigida por" |
| mista | unidade de tela | a discursiva fora do bloco do `AgentSignature`, com a assinatura do professor | renderizar dentro deixa vermelho | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › a mista: a discursiva fica fora do bloco assinado pela IA, com a assinatura da pessoa e sem selo de IA |
| redação (`total = 0`) | unidade de tela | sem "0 de 0", resumo nem assinatura da IA | | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › a redação só de discursiva, com o total das objetivas em zero: sem "0 de 0", sem resumo, sem a assinatura nem o selo da correção por IA, e sem a lista questão por questão |
| "Como estou indo" | unidade | sem o lote de `total = 0` | o lote da mista entra | `apps/web/src/areas/aluno/Eu.test.tsx` › a redação aprovada (`resultado` nulo, porque o lote de `total = 0` não tem resumo) não entra, e a mista entra com o total das objetivas (discursiva-e-redacao, 15.0); › só a redação: é o vazio, e não "0 de 0 certas" |
| professor que saiu | unidade de tela | sem nome, a frase do contrato | | `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` › o professor que saiu da escola vem sem nome, com a frase da aprovação do lote, e nunca com um id |
| ponta a ponta | e2e | da redação à mão à devolutiva lida, com a cega | o nome não aparece antes da última corrigida | `e2e/professor-discursiva.spec.ts` › a redação de ponta a ponta, com a API de verdade (15.0) › 1. a 7. (sete casos em série; o 5 é a correção às cegas, e o 7 é o resultado lido pela aluna) |
| estados: carregando, erro, sem resultado ainda (o vazio) | e2e | | | `e2e/professor-discursiva.spec.ts` › o resultado da discursiva e da redação (15.0) › carregando e erro: a tela abre sem resultado, diz o que fazer, e "Tentar de novo" traz o resultado; › o vazio (a correção ainda não foi aprovada) e, com dado, o texto, o nível marcado e a devolutiva assinada, sem o bloco da IA |
| 1366 × 768: a página não rola (`paginaNaoRola`), o resultado rola por dentro | e2e | redação de 5.000 e rubrica 5 × 6 | | `e2e/professor-discursiva.spec.ts` › o resultado da discursiva e da redação (15.0) › a redação de 5.000 caracteres com a rubrica 5 × 6 (projeto `chromebook`) |
| 360 px sem rolar de lado | e2e | | | `e2e/professor-discursiva.spec.ts` › o mesmo caso da linha de cima, no projeto `celular` (`horizontalOverflow` e a lista que deixa de ser um segundo lugar de rolagem) |
| recomeço, um caso cada: (1) outro aluno na mesma aba, o diagnóstico do anterior no cache; (2) o mesmo endereço da atividade de novo; (3) a leitura atrasada da atividade anterior (`page.route`); (4) a falha da leitura e o "Tentar de novo" | e2e | nada do anterior | `e2e/professor-discursiva.spec.ts` › o recomeço: nada do anterior aparece no resultado seguinte (15.0) › `recomeço 1:` a `recomeço 4:`, um caso cada, com o nome do diagnóstico em cada um; o `recomeço 3:` segura a leitura da primeira atividade com `gate()` na rota (o `page.route` da rede simulada), e o `recomeço 4:` falha a da segunda |

## Como testar

- Resultado: `apps/web/src/areas/aluno/atividade.test.ts › com o lote pendente, rejeitado ou ainda não corrigido…` (86) e
  `› o diagnóstico que ficou no cache não aparece…` (92); `e2e/aluno-prova.spec.ts › o diagnóstico da prova embaralhada…` (244).
- Ponta a ponta: `e2e/professor-aplicacao.spec.ts › aplicar pede a escolha…` (16) e `e2e/roteiro-da-demonstracao.spec.ts` (110),
  com a aluna e a professora em duas páginas.
- Peças: `e2e/support/aluno.ts` (`diagnosticoDa`, `QUEM_APROVA`), `e2e/support/aluno-api.ts` (`entrarComoAlunoPelaApi`),
  `e2e/support/atividade-db.ts` (`ProfessoraApiClient`).
- Comando: `npx vitest run apps/web/src/areas/aluno/`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-discursiva.spec.ts`.
- **Telas** (`aluno`): `/atividades/:atividadeAplicadaId` com a redação aprovada, a mista aprovada e a em branco; "Como estou
  indo". Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por cláusula de regra (41 deles, 37 de unidade e 4 de e2e), com o `falha:` nas duas negativas (`not.toContain('0 de 0')` e `not.toContain('Corrigida por')`), e o `--faltando` declarado com o que sobra e por quê. Cada bloco foi aplicado e rodado isolado antes do portão, com o vermelho de uma asserção (e não de exceção): o `?.` no lugar do `.` na "Corrigida por" e o `!== undefined` no lugar do `!= null` foram escolhidos por isso.
2. **O texto novo já aparece no e2e?** `grep -rln` de "Sua redação", "Questões discursivas", "Nível marcado", "Corrigida por", "Respostas escritas e corrigidas", "Você não respondeu esta questão" e "0 de 0": só o `professor-discursiva.spec.ts` e o `professor-aprovar.spec.ts` (que cita "Questões discursivas" da tela Aprovar, outra tela). A tela "Seu resultado" é lida por `aluno-prova`, `aluno-atividade`, `aluno-fluxo`, `classificacao-bncc`, `aluno-prova-no-papel`, `prova-no-papel-ponta-a-ponta`, `roteiro-da-demonstracao`, `casca` e `escola-montada`, que rodaram isolados antes do portão.
3. **O que distingue está no teste:** o resultado tem dois critérios com o mesmo nome de nível (`40` e `160` em critérios diferentes) e só um nível marcado em cada; a redação tem cinco critérios de "0" a "200" para a soma que não pode acontecer; a lista tem uma atividade só de objetivas (a seção não nasce) e uma de uma discursiva comum (não é "Sua redação"); o e2e tem dois alunos na mesma aplicação, e o texto do colega é procurado na tela e no cache.
4. **Alguma checagem anterior responde antes?** A tela passa pela `ProvaEmFoco` e pela leitura da prova antes do diagnóstico: o unitário abre a atividade já enviada, com a leitura da prova e a do diagnóstico respondidas, e o e2e abre o endereço da atividade encerrada; o caso do vazio apaga o diagnóstico da rede simulada e prova que a tela não diz o que a correção achou. O "professor que saiu" vem do contrato (`corrigidaPor` nulo), e o teste o monta assim.
5. **A asserção olha o resultado?** As ausências (`not.toContain('0 de 0')`, `[data-assinatura]` nulo, o texto do colega) vêm depois de um positivo na mesma cena (a seção da discursiva ou o texto da Ana na tela), e as de rede esperam o resultado aparecer antes de negar. O `recomeço 3:` segura a leitura da primeira atividade e a solta com a segunda na tela; a consulta é cancelada ao sair da primeira (passa o `signal`), então o desfecho esperado é `cancelada`, e o caso espera o fim da leitura (respondida ou cancelada) antes de negar o texto dela e anota qual foi.
6. **Guarda nova:** nenhuma.
7. **Comentário que afirma o que o código não faz:** os docblocks de `Atividade.tsx`, `atividade.ts`, `ResultadoDaDiscursiva.tsx`, `como-estou-indo.ts` e o texto novo de `docs/interface.md` foram relidos contra o código; o de `como-estou-indo.ts` diz que a API e o contrato tiram o lote de `total = 0`, e o `Eu.test.tsx` o prova. Procurei o texto antigo ("Você acertou", "Seu resultado", `Correção aprovada por`) em `apps/web/src`, em `packages/shared/src/errors/` e em `docs/roteiro-da-demonstracao.md` (linha 263, da atividade objetiva, que continua verdadeira).
8. **A divergência cria regra, e a coluna "Onde está na spec" diz a verdade?** As duas divergências abaixo são de arquivo previsto, não de regra; as palavras do código (`resultado` nulo do lote de `total = 0`, `Resultado` da §6 do `cenarios.md`) estão na Tech Spec (linha 210 e §9) e no `cenarios.md` (RF17 e §6). O `prd.md` (RF17) não diz o contrário.
9. **Qual peça já faz isto?** `StatusBadge`, `useMediaQuery`/`MEDIA_LG`, `ApprovalLine` (a frase de quem saiu, agora a constante `QUEM_DAVA_AULA`, usada pelos dois lugares), `VOCABULARIO_DE_NOTA` do e2e, `paginaNaoRola`, `horizontalOverflow`, `seriousViolations`, `mockAlunoApi` e `ProfessoraApiClient`/`criarEquipeComSenha` do e2e. Nada foi copiado.
10. **Duas ao mesmo tempo / fora de ordem:** o resultado é leitura; a corrida que existe é a da leitura atrasada da atividade anterior, e o `recomeço 3:` a força com a leitura da primeira segurada por `gate()` até a segunda estar na tela (o ramo `respondida` só rodaria se a consulta deixasse de ser cancelada ao sair da tela).
11. **Isolamento e cada linha da tabela com o caso:** a tela não tem repository; o isolamento entre alunos é da 8.0 (`aprovar-com-discursiva.int.test.ts`), e aqui o caso de ponta a ponta confere que o texto do Bruno não chega à Ana (tela e cache). A coluna "Caso" está preenchida, e cada caso foi aberto e confere o que a linha diz.
12. **O que os guardiões verificam e o `achados/indice.md`:** lidos os blocos da 8.0, da 12.0 e da 14.0. A recomendação da 12.0 ao `conformidade-reviewer` ("Ampliar `VOCABULARIO_DE_NOTA`" para "N pontos") entra aqui: o e2e passa a recusar um número seguido de "ponto" ou "pontos", sem pegar o "ponto de parada" do aluno. A da 14.0 (a vitrine semear o lote com discursiva) é da vitrine e fica no `TODO.md`. O `privacy-guardian` confere que o diagnóstico só traz o texto do próprio aluno, e o `conformidade-reviewer`, que a parte do professor não leva selo de IA nem assinatura de função: os dois têm caso.
13. **A medida roda no pior caso:** a redação de 5.000 caracteres com a rubrica de 5 critérios de 6 níveis, a 1366 × 768 e a 360 px, no e2e (`a redação de 5.000 caracteres com a rubrica 5 × 6`), com a constante final da lista (`clamp(14rem, calc(100dvh - 28rem), 44rem)`); o primeiro valor (26rem) deixou a página 32 px maior que a janela, e foi o caso que o mostrou. A mista é a outra medida: o caso dela a 1366 × 768 mostrou a página 340 px maior com as duas listas rolando por dentro, e o desenho passou a uma região só (`clamp(14rem, calc(100dvh - 26rem), 60rem)`), com `paginaNaoRola`, `horizontalOverflow` e a conferência de que a região rola por dentro.

## Fora do escopo desta tarefa

O contrato e a leitura de `meu-diagnostico` (8.0); o Tutor e a governança (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| "Como estou indo": `ComoEstouIndo.tsx` e `como-estou-indo.test.ts` (previstos como alterados) não mudam de código; só o docblock de `como-estou-indo.ts` muda, e o caso "sem o lote de `total = 0`, e o da mista entra" é de `Eu.test.tsx`, que renderiza a tela inteira | O lote de `total = 0` já não chega à tela: a API o tira (`TutorDoAlunoRepository.trabalhos` só junta a `correcao` com `total > 0`, `resultado` nulo) e o contrato o recusa (`trabalhoNaMemoriaSchema.resultado.total` é de 1 em diante). Filtrar de novo na tela seria código morto (a primeira tentativa, `trabalhosComResumo`, falhou pelo parse do contrato e foi desfeita) | `techspec.md` linha 210, "A conta do lote de `total = 0` mora no repository (divergência da 10.0, 06/12/2026)", e §7b(d); `cenarios.md` RF17 (linha 95) e §1 ("Como estou indo"); o docblock de `como-estou-indo.ts` |
| `Atividade.test.tsx` (previsto como alterado) não muda: os casos novos moram em `ResultadoDaDiscursiva.test.tsx`, que renderiza a `Atividade` inteira | A mista só se prova com o resto da tela (a assinatura da IA está no bloco da objetiva); um arquivo próprio mantém junto o que a 15.0 provou, e o `Atividade.test.tsx` continua sendo o das 8 e outras tarefas que não mudaram | `techspec.md` §9, linha "Resultado do aluno"; `cenarios.md` §6, linha "Resultado" |
| `e2e/support/professor/scenario.ts` (fora dos arquivos previstos): `VOCABULARIO_DE_NOTA` passa a recusar um número seguido de "ponto" ou "pontos" | A 12.0 deixou a recomendação do `conformidade-reviewer` ("N pontos" é vocabulário de nota que o e2e não pegava), e o resultado do aluno é a primeira tela que a cobra. A constante vale para cerca de 20 specs: `\b\d+\s+pontos?\b` não pega "ponto de parada" (sem número antes), e nenhum texto de `apps/web/src` nem de `packages/shared/src` a casa | `techspec.md` §9 (nota da 15.0); `cenarios.md` §6, linha "Resultado" (nota da 15.0); autoconferência, item 12 |

## Mutações

--faltando: 4 linhas (41 blocos, 7 motivos)

Os blocos prendem as cláusulas de regra desta tarefa: o resumo de acerto só existe com objetiva (`hasResumoDeAcerto` e o bloco que a assinatura da IA assina, nas duas pontas: a redação não mostra "0 de 0" e a atividade só de objetivas não ganha seção de discursiva), a frase de quem saiu da escola (a constante e o `??` dela), o título do item e o da seção (os dois termos da condição, um bloco por termo), o nível marcado (a posição lida e o `data-nivel`), o selo "Nível marcado" só no marcado, o "Tema", o gênero e o texto motivador só da redação, o item em branco (o atributo, a frase no lugar do texto, a rubrica que não existe sem nível marcado, a devolutiva que só vem quando há), o "Corrigida por" que só vem com correção, a lista que só existe com discursiva, a que rola por dentro (a condição do `role`, a classe de rolagem no unitário e a medida a 1366 × 768 no e2e) e a região que rola as duas partes juntas na mista (a condição de ser mista, o `role` dela, a classe de rolagem e a lista que deixa de rolar sozinha). O que a mista tem de próprio nasceu do e2e: com as duas listas rolando por dentro a página passava da janela em 340 px (1366 × 768), e hoje o resultado inteiro é uma região só (`RESULTADO_QUE_ROLA`), com nome e foco. A condição `.length === 0` do `if` do `ResultadoDaDiscursiva` sai num bloco só, sem substituto. O `recomeço 2:` (a leitura de antes ao voltar para a atividade sem recarregar) tem o bloco do `staleTime` infinito. O `recomeço 3:` (a leitura atrasada) tem o bloco que tira a chave por atividade **e** o cancelamento da leitura (`signal`) juntos: com só a chave, a leitura da primeira é cancelada ao sair da tela (o caso anota `cancelada`) e o resultado não muda, porque a resposta atrasada nem chega; sem as duas, a segunda atividade reaproveita a leitura segurada da primeira e o caso fica vermelho **antes de o gate abrir**, na espera do `TEXTO-DA-SEGUNDA` (é o vermelho de um caso que rodou e falhou, mas não o da resposta atrasada sobrescrevendo a tela).

As outras linhas são de três tipos. (a) **O corpo da correção de objetiva que só mudou de lugar**, para a função `CorrecaoDeObjetiva` (a extração tirou a complexidade da `Diagnostico` do teto de 10): as linhas 384 a 429 de `Atividade.tsx` (a `ApprovalLine`, "Acertos por habilidade", a lista "Questão por questão", o `?:` do selo e o "Você marcou" e "A resposta é", a explicação e o `Contestar`) são as de antes, sem mudar uma palavra, e os casos da 8.0 e da correção-e-atenção as percorrem nos dois lados: `Atividade.test.tsx › a questão sem habilidade`, `› a lista "Questão por questão" rola por dentro`, `› depois do lote aprovado, "sua resposta" e "a certa"`, `› a questão cujo gabarito um professor corrigiu` e `› a anulada diz "Anulada (conta como erro)"`. As condições e os operandos dessas linhas, como estavam: `diagnostico.porHabilidade.length > 0`, `questao.alternativa !== null`, `<p className="min-w-0 break-words text-apoio">Você marcou: {comTexto(questao.alternativa)}</p>`, `!questao.correta`, `<p className="min-w-0 break-words text-apoio">A resposta é: {comTexto(questao.gabarito)}</p>`, `daProva !== undefined` e `<Contestar atividadeAplicadaId={prova.atividadeAplicadaId} posicao={posicaoDaQuestao(prova, questao.numero)} questao={questao} daProva={daProva} />}`. O `?? QUEM_DAVA_AULA` da linha 385 é o mesmo `??` que já existia, agora com a constante; ele, o `?:` do `ProgressBar` e o da borda do nível marcado têm bloco, além do valor da constante e do `??` da discursiva. (b) **O `(` que abre o JSX de várias linhas**, as quatro que o `--faltando` ainda lista (`{item.genero !== undefined && (`, `{item.textoMotivador !== undefined && (`, `{correcao?.devolutiva != null && (`, `{diagnostico.porHabilidade.length > 0 && (`): o termo é o parêntese, que não se tira sozinho sem deixar o arquivo sem compilar; a condição de cada uma tem o seu bloco, menos a de `diagnostico.porHabilidade.length > 0`, que não é desta tarefa (só mudou de lugar) e é percorrida pelos casos citados em (a). (c) **O operando do `&&`**, que é o JSX que a condição mostra, e a `className` da borda do nível marcado: `<StatusBadge familia="info">Nível marcado</StatusBadge>`, `<p className="text-sm font-semibold text-sutil">Tema</p>`, `<Rubrica item={item} />}` `<p className="min-w-0 text-sm break-words text-apoio">{textoDeQuemCorrigiu(correcao.corrigidaPor)}</p>` `<CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={listaRola && !mista} mista={mista} />}` e `correcao !== null` não se tiram sem tirar a condição, que tem o bloco; a borda do nível marcado (`border-noite bg-realce-suave`) só reforça o selo de texto, e a marca não depende de cor (regra 50, item 11).

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a redação só de discursiva
falha: not.toContain('0 de 0')
-  return diagnostico.total > 0
+  return diagnostico.total >= 0
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › o professor que saiu da escola
-export const QUEM_DAVA_AULA = 'quem dava aula para a turma'
+export const QUEM_DAVA_AULA = 'a professora'
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › o professor que saiu da escola
-  return `Corrigida por ${corrigidaPor?.nome ?? QUEM_DAVA_AULA}`
+  return `Corrigida por ${corrigidaPor?.nome ?? ''}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › o título da seção diz
-  return discursiva.formato === 'redacao' ? 'Redação' : `Discursiva ${String(discursiva.numero)}`
+  return discursiva.formato !== 'redacao' ? 'Redação' : `Discursiva ${String(discursiva.numero)}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › o título da seção diz
-  return discursivas.length === 1 && discursivas[0]?.formato === 'redacao' ? 'Sua redação' : 'Questões discursivas'
+  return discursivas[0]?.formato === 'redacao' ? 'Sua redação' : 'Questões discursivas'
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › o título da seção diz
-  return discursivas.length === 1 && discursivas[0]?.formato === 'redacao' ? 'Sua redação' : 'Questões discursivas'
+  return discursivas.length === 1 ? 'Sua redação' : 'Questões discursivas'
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › mostra o texto, a rubrica com o nível marcado
-  return correcao?.niveis?.[criterio]
+  return correcao?.niveis?.[0]
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › mostra o texto, a rubrica com o nível marcado
-                  data-nivel={marcado === indice ? 'marcado' : 'outro'}
+                  data-nivel={marcado !== indice ? 'marcado' : 'outro'}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › mostra o texto, a rubrica com o nível marcado
-                  {marcado === indice && <StatusBadge familia="info">Nível marcado</StatusBadge>}
+                  {<StatusBadge familia="info">Nível marcado</StatusBadge>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › mostra o texto, a rubrica com o nível marcado
-      {item.formato === 'redacao' && <p className="text-sm font-semibold text-sutil">Tema</p>}
+      {<p className="text-sm font-semibold text-sutil">Tema</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › mostra o texto, a rubrica com o nível marcado
-      {item.genero !== undefined && (
+      {(
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › mostra o texto, a rubrica com o nível marcado
-      {item.textoMotivador !== undefined && (
+      {(
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a resposta em branco diz
-    <li data-discursiva-corrigida={item.emBranco ? 'em_branco' : 'corrigida'} className="flex min-w-0 flex-col gap-3 rounded-controle border border-linha p-3">
+    <li data-discursiva-corrigida={item.emBranco ? 'corrigida' : 'em_branco'} className="flex min-w-0 flex-col gap-3 rounded-controle border border-linha p-3">
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a resposta em branco diz
-        {item.emBranco ? <p className="min-w-0 break-words text-apoio">{FALA_DA_DISCURSIVA_EM_BRANCO}</p> : <p className="min-w-0 leading-relaxed break-words whitespace-pre-wrap text-tinta">{item.texto}</p>}
+        {!item.emBranco ? <p className="min-w-0 break-words text-apoio">{FALA_DA_DISCURSIVA_EM_BRANCO}</p> : <p className="min-w-0 leading-relaxed break-words whitespace-pre-wrap text-tinta">{item.texto}</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a resposta em branco diz
-      {correcao?.niveis != null && <Rubrica item={item} />}
+      {correcao?.niveis !== undefined && <Rubrica item={item} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a correção sem devolutiva mostra os níveis
-      {correcao?.devolutiva != null && (
+      {correcao?.devolutiva !== undefined && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a em branco que ninguém comentou
falha: not.toContain('Corrigida por')
-      {correcao !== null && <p className="min-w-0 text-sm break-words text-apoio">{textoDeQuemCorrigiu(correcao.corrigidaPor)}</p>}
+      {<p className="min-w-0 text-sm break-words text-apoio">{textoDeQuemCorrigiu(correcao?.corrigidaPor)}</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a atividade só de objetivas não ganha seção
-  if (discursivas.length === 0) return null
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a lista rola por dentro e ganha nome e foco
-const LISTA_QUE_ROLA = 'relative lg:max-h-[clamp(14rem,calc(100dvh_-_28rem),44rem)] lg:overflow-y-auto'
+const LISTA_QUE_ROLA = 'relative lg:max-h-[clamp(14rem,calc(100dvh_-_28rem),44rem)]'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: e2e/professor-discursiva.spec.ts › a redação de 5.000 caracteres com a rubrica 5 × 6
-const LISTA_QUE_ROLA = 'relative lg:max-h-[clamp(14rem,calc(100dvh_-_28rem),44rem)] lg:overflow-y-auto'
+const LISTA_QUE_ROLA = 'relative lg:overflow-y-auto'
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a redação só de discursiva
falha: not.toContain('0 de 0')
-        {comObjetivas && <CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={listaRola && !mista} mista={mista} />}
+        {true && <CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={listaRola && !mista} mista={mista} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a atividade só de objetivas não ganha seção
-  const discursivas = diagnostico.discursivas ?? []
+  const discursivas = diagnostico.discursivas ?? [{ numero: 1, formato: 'discursiva', enunciado: 'Enunciado de fora.', rubrica: { criterios: [] }, texto: 'x', emBranco: false, correcao: null }]
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a mista
-        <ResultadoDaDiscursiva discursivas={discursivas} rolaSozinha={!mista} />
+        <ResultadoDaDiscursiva discursivas={[]} rolaSozinha={!mista} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a atividade só de objetivas fica com a rolagem de sempre
-  const mista = comObjetivas && discursivas.length > 0
+  const mista = comObjetivas
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a lista rola por dentro e ganha nome e foco
-  const mista = comObjetivas && discursivas.length > 0
+  const mista = discursivas.length > 0
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › na mista as duas partes rolam juntas
-      <div {...(listaRola && mista ? { role: 'group', 'aria-label': 'Objetivas e discursivas', tabIndex: 0 } : {})} className={`flex min-w-0 flex-col gap-4 ${mista ? RESULTADO_QUE_ROLA : ''}`}>
+      <div {...(mista ? { role: 'group', 'aria-label': 'Objetivas e discursivas', tabIndex: 0 } : {})} className={`flex min-w-0 flex-col gap-4 ${mista ? RESULTADO_QUE_ROLA : ''}`}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a atividade só de objetivas fica com a rolagem de sempre
-      <div {...(listaRola && mista ? { role: 'group', 'aria-label': 'Objetivas e discursivas', tabIndex: 0 } : {})} className={`flex min-w-0 flex-col gap-4 ${mista ? RESULTADO_QUE_ROLA : ''}`}>
+      <div {...(listaRola ? { role: 'group', 'aria-label': 'Objetivas e discursivas', tabIndex: 0 } : {})} className={`flex min-w-0 flex-col gap-4 ${RESULTADO_QUE_ROLA}`}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › na mista as duas partes rolam juntas
-      <div {...(listaRola && mista ? { role: 'group', 'aria-label': 'Objetivas e discursivas', tabIndex: 0 } : {})} className={`flex min-w-0 flex-col gap-4 ${mista ? RESULTADO_QUE_ROLA : ''}`}>
+      <div {...(listaRola && mista ? { role: 'group', 'aria-label': 'Objetivas e discursivas', tabIndex: 0 } : {})} className={`flex min-w-0 flex-col gap-4 ${true ? '' : ''}`}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › na mista as duas partes rolam juntas
-        {comObjetivas && <CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={listaRola && !mista} mista={mista} />}
+        {comObjetivas && <CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={listaRola} mista={mista} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx › a lista "Questão por questão" rola por dentro
-        {comObjetivas && <CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={listaRola && !mista} mista={mista} />}
+        {comObjetivas && <CorrecaoDeObjetiva diagnostico={diagnostico} prova={prova} rolaPorDentro={!mista} mista={mista} />}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › na mista as duas partes rolam juntas
-        <div {...(rolaPorDentro ? { role: 'group', 'aria-label': 'Questões corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${mista ? '' : LISTA_QUE_ROLA}`}>
+        <div {...(rolaPorDentro ? { role: 'group', 'aria-label': 'Questões corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${LISTA_QUE_ROLA}`}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › na mista as duas partes rolam juntas
-  const listaRola = useMediaQuery(MEDIA_LG) && rolaSozinha
+  const listaRola = useMediaQuery(MEDIA_LG)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › na mista as duas partes rolam juntas
-      <div {...(listaRola ? { role: 'group', 'aria-label': 'Respostas escritas e corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${rolaSozinha ? LISTA_QUE_ROLA : ''}`}>
+      <div {...(listaRola ? { role: 'group', 'aria-label': 'Respostas escritas e corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${LISTA_QUE_ROLA}`}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a lista rola por dentro e ganha nome e foco
-      <div {...(listaRola ? { role: 'group', 'aria-label': 'Respostas escritas e corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${rolaSozinha ? LISTA_QUE_ROLA : ''}`}>
+      <div {...(!listaRola ? { role: 'group', 'aria-label': 'Respostas escritas e corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${rolaSozinha ? LISTA_QUE_ROLA : ''}`}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: e2e/professor-discursiva.spec.ts › na mista, a parte discursiva fica fora
-const RESULTADO_QUE_ROLA = 'relative lg:max-h-[clamp(14rem,calc(100dvh_-_26rem),60rem)] lg:overflow-y-auto'
+const RESULTADO_QUE_ROLA = 'relative'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › a lista rola por dentro e ganha nome e foco
-  const listaRola = useMediaQuery(MEDIA_LG) && rolaSozinha
+  const listaRola = rolaSozinha
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › na mista, o professor que saiu da escola assina
-          <ApprovalLine aprovacao={{ estado: 'aprovada', por: diagnostico.aprovadoPor?.nome ?? QUEM_DAVA_AULA, quando: diagnostico.aprovadoEm }} verbo="Correção aprovada por" />
+          <ApprovalLine aprovacao={{ estado: 'aprovada', por: diagnostico.aprovadoPor?.nome, quando: diagnostico.aprovadoEm }} verbo="Correção aprovada por" />
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/Atividade.test.tsx › a questão sem habilidade
-              <ProgressBar key={item.habilidade?.codigo ?? 'sem-habilidade'} rotulo={item.habilidade?.descricao ?? ROTULO_SEM_HABILIDADE} valor={item.acertos} maximo={item.total} texto={textoDoAcerto(item.acertos, item.total)} {...(item.habilidade === null ? { detalhe: EXPLICACAO_SEM_HABILIDADE } : {})} />
+              <ProgressBar key={item.habilidade?.codigo ?? 'sem-habilidade'} rotulo={item.habilidade?.descricao ?? ROTULO_SEM_HABILIDADE} valor={item.acertos} maximo={item.total} texto={textoDoAcerto(item.acertos, item.total)} {...(item.habilidade !== null ? { detalhe: EXPLICACAO_SEM_HABILIDADE } : {})} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx › mostra o texto, a rubrica com o nível marcado
-                  className={`flex min-w-0 flex-col items-start gap-1 rounded-controle border p-2 ${marcado === indice ? 'border-noite bg-realce-suave' : 'border-transparent'}`}
+                  className={`flex min-w-0 flex-col items-start gap-1 rounded-controle border p-2 ${'border-transparent'}`}
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: e2e/professor-discursiva.spec.ts › recomeço 2: o mesmo endereço aberto de novo traz o resultado
-    queryFn: ({ signal }) => authedGet(`${caminhoDaAtividade(atividadeAplicadaId)}/meu-diagnostico`, meuDiagnosticoResponseSchema, signal),
-    staleTime: 0,
+    queryFn: ({ signal }) => authedGet(`${caminhoDaAtividade(atividadeAplicadaId)}/meu-diagnostico`, meuDiagnosticoResponseSchema, signal),
+    staleTime: Number.POSITIVE_INFINITY,
```

```mutacao
arquivo: apps/web/src/api/atividades-do-aluno.ts
teste: e2e/professor-discursiva.spec.ts › recomeço 3: a leitura atrasada da atividade anterior
-    queryKey: [...MEU_DIAGNOSTICO_QUERY_KEY, atividadeAplicadaId],
-    queryFn: ({ signal }) => authedGet(`${caminhoDaAtividade(atividadeAplicadaId)}/meu-diagnostico`, meuDiagnosticoResponseSchema, signal),
+    queryKey: [...MEU_DIAGNOSTICO_QUERY_KEY],
+    queryFn: () => authedGet(`${caminhoDaAtividade(atividadeAplicadaId)}/meu-diagnostico`, meuDiagnosticoResponseSchema),
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian 1ª; revisor-geral 1ª (rec. 4) | `Atividade` calcular uma vez se a lista rola e passar ao `ResultadoDaDiscursiva`; trocar `rolaPorDentro` e `mista` por um estado só | Mexe em código de produção que seis blocos de "Mutações" citam linha a linha e caduca todos os revisores; não muda comportamento. `TODO.md`, dono: a próxima tarefa que tocar `Atividade.tsx` ou `ResultadoDaDiscursiva.tsx` |
| infra-guardian 1ª; frontend-reviewer 1ª (rec. 2) | A vitrine semear aluno com lote discursivo aprovado (redação, mista, em branco); incluir a tela no cenário de carga | Já está no `TODO.md` (item da 14.0, "a vitrine semear o lote com discursiva"); dono: quem mexer na vitrine |
| privacy-guardian 1ª | O e2e conferir também que o cache da tela "Atividades" não guarda o texto do colega | O revisor a pôs para "numa tarefa que mexa na lista"; a 15.0 não toca a lista. `TODO.md`, dono: a próxima tarefa que tocar `atividades.ts` |
| privacy-guardian 1ª (rec. 2); frontend-reviewer 1ª (rec. 1); conformidade-reviewer 1ª (rec. 1); revisor-geral 1ª (rec. 2) | `detalheDaSituacao` (`atividades.ts:114`) diz "acertos por habilidade" na redação aprovada | Já está no `TODO.md` (item da 15.0, dono: Implementador, numa correção). Precisa de `MinhaAtividade` dizer se há objetiva (contrato). Os três revisores pedem a correção antes do fim da spec: o Orquestrador decide o momento |
| frontend-reviewer 1ª (rec. 3) | Borda do nível marcado só reforço no tema escuro | Não é pedido de mudança: o selo de texto é a marca (regra 50, item 11) |
| conformidade-reviewer 1ª (rec. 2) | Auditoria e dossiê dizerem que o lote da redação (`correcao_de_objetiva`) não teve saída de IA | Vem da 8.0 e da 14.0. `TODO.md`, dono: a tarefa que mexer na auditoria ou no dossiê (D61); o Implementador acrescenta a linha |
| conformidade-reviewer 1ª (rec. 3) | `VOCABULARIO_DE_NOTA` repetido em `ResultadoDaDiscursiva.test.tsx:34` | Uma constante compartilhada entre `apps/web` e `e2e/support` é arquivo novo e contrato entre pacotes. `TODO.md`, dono: a tarefa que ampliar a lista de novo |
| revisor-geral 1ª (rec. 5) | O caso 5 conferir que o nome aparece depois da última corrigida | A tabela de testes do documento só promete "o nome não aparece antes da última corrigida", que o caso confere; o nome depois é da tela Corrigir (13.0) |
| test-engineer 1ª | `Eu.test.tsx`: os dois casos novos não falhariam com mudança desta tarefa | Sem ação: registro do contrato, a regra mora na API (`tutor.int.test.ts:735`) |
| test-engineer 1ª | Conferir na esteira que nenhum texto com "N pontos" fica vermelho com o `VOCABULARIO_DE_NOTA` novo | A esteira (D52) é quem confere; o `revisor-geral` já procurou em `apps/web/src` e `packages/shared/src` e não achou |

**2ª rodada**

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer 2ª (rec. 1) | `15_task.md:67`: a coluna "Caso" ainda cita "(1), (2), (3) e (4)", e os títulos agora são "recomeço 1:" a "recomeço 4:" | Texto do documento: o Implementador troca pelos nomes novos no mesmo Edit em que copia esta tabela, antes do commit |
| test-engineer 2ª (rec. 2) | O bloco de mutação que tira o id da chave de `meu-diagnostico` provavelmente fica vermelho na linha 301, antes de o gate abrir; dizer isso em "Mutações", e atualizar os itens 5 e 10 da autoconferência ("soltar a leitura com a segunda na tela" × "cancelada") | Texto do documento: o Implementador ajusta no mesmo Edit, antes do commit. Não muda teste nem código |
| test-engineer 2ª (rec. 3) | Recomeço 2: com `staleTime: 0` a tela pode mostrar a DEVOLUTIVA-ANTIGA por um instante antes da nova | Sem ação: é a mesma aluna, versão já aprovada, não é vazamento, e nenhum RF pede que a versão anterior nunca apareça. Se o produto quiser, é decisão do Arquiteto |
| infra-guardian 2ª | Recomeço 3: decidir qual desfecho (`respondida` ou `cancelada`) é o esperado e verificar só ele | O `test-engineer` (dono do veredito de teste) aprovou o caso, que passa nos dois desfechos e anota qual aconteceu; o esperado é `cancelada` (a query passa o `signal`) |
| revisor-geral 2ª (rec. 1) | O ramo `respondida` do recomeço 3 nunca roda | É o mesmo ponto da linha acima |
| conformidade-reviewer 2ª (rec. 1) | O comentário do caso 4 ("A nota nem tem tabela ainda") fica velho quando a tabela `Nota` existir | `TODO.md`, dono: a tarefa que criar a tabela de nota; o Implementador acrescenta a linha |
| conformidade-reviewer 2ª (rec. 2); frontend-reviewer 2ª; revisor-geral 2ª (rec. 3) | `detalheDaSituacao` (`atividades.ts:114`) na redação aprovada | Já está no `TODO.md`. Quatro revisores pedem que entre antes do fim da spec: o Orquestrador decide o momento |
| frontend-reviewer 2ª | Calcular uma vez se a lista rola; a vitrine semear o lote discursivo | Já estão no `TODO.md` (as duas) |
| revisor-geral 2ª (rec. 2) | A seção "Revisões" sumiu na reescrita do documento | O hook a recriou: o comando `revisores` lê as sete rodadas. Confira que ela está no documento antes do commit |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 17:29:43 | 2026-12-06 17:30:06 | `tenancy-guardian` | 1 | APROVADO | ad03a4ce26e19bb88 |
| 2026-12-06 17:29:46 | 2026-12-06 17:30:10 | `infra-guardian` | 1 | APROVADO | a1f8dab08c54653ba |
| 2026-12-06 17:29:32 | 2026-12-06 17:30:13 | `privacy-guardian` | 1 | APROVADO | a3327e23423c0d407 |
| 2026-12-06 17:29:37 | 2026-12-06 17:30:25 | `frontend-reviewer` | 1 | APROVADO | a89a0fac729bc11a3 |
| 2026-12-06 17:29:34 | 2026-12-06 17:30:34 | `conformidade-reviewer` | 1 | APROVADO | a89ba42621acf392e |
| 2026-12-06 17:29:41 | 2026-12-06 17:31:11 | `revisor-geral` | 1 | APROVADO | ae4105e327d08af1b |
| 2026-12-06 17:29:39 | 2026-12-06 17:31:36 | `test-engineer` | 1 | REPROVADO | aed6af461cd6affb0 |
| 2026-12-06 18:22:28 | 2026-12-06 18:22:51 | `privacy-guardian` | 2 | APROVADO | a292003571c4362ea |
| 2026-12-06 18:22:38 | 2026-12-06 18:22:57 | `tenancy-guardian` | 2 | APROVADO | ac389af1be558b0dd |
| 2026-12-06 18:22:31 | 2026-12-06 18:22:57 | `conformidade-reviewer` | 2 | APROVADO | a698ac1abd37161a8 |
| 2026-12-06 18:22:41 | 2026-12-06 18:23:00 | `infra-guardian` | 2 | APROVADO | a216e4bf1e31313cd |
| 2026-12-06 18:22:35 | 2026-12-06 18:23:00 | `frontend-reviewer` | 2 | APROVADO | a702c59d0c5cbe931 |
| 2026-12-06 18:22:24 | 2026-12-06 18:23:11 | `revisor-geral` | 2 | APROVADO | a2d47b8e2bcfc867d |
| 2026-12-06 18:22:20 | 2026-12-06 18:23:58 | `test-engineer` | 2 | APROVADO | aa5867ba681a8e137 |
