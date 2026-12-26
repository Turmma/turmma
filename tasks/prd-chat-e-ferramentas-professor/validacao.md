# Validação — chat-e-ferramentas-professor (F7)

## Rodada 1 — 26/12/2026

**Escopo:** funcionalidade completa (RF1 a RF9; RF10 a RF17 foram para a F7f)
**Commit validado:** `08a4c5d8`
**Veredito: APROVADA COM RESSALVAS**

Zero crítico, nenhum teste vermelho, dois maiores, os dois em documento. **O RF8 está atendido pelo aceite com prazo do Joaquim, e não pelo
alvo**: no lote retido 2 as duas políticas ficaram fora (item próprio, abaixo da tabela).

### 1. RF a RF

Abreviações: `assistente.int` = `apps/api/src/assistente/assistente.int.test.ts`; `cartao.int` = `apps/api/src/artefato/cartao-na-conversa.int.test.ts`;
`expurgo.int` = `apps/worker/test/expurgo-da-escola.int.test.ts`. Fotos lidas como imagem, a 1366 × 768 (`-pc`) e 360 × 800 (`-cel`), em
`/tmp/claude-1000/s/389598569414/scratchpad/fotos/`, mais as da vitrine cheia e vazia em `.processo/vitrine/` (Início, Conversas e Turmas).

| RF | Situação | Código | Teste | Observação |
|---|---|---|---|---|
| RF1 | ATENDIDO | `packages/shared/src/assistente/conversa.ts:141-156` (`tituloDaConversa`); `assistente.service.ts` (`send`) | `assistente.int:691` (dois envios, duas conversas), `:702` (o título não custa chamada), `:715`; `e2e/professor-conversas.spec.ts:88` ("Nova conversa" leva ao Início) | Feito também pela tela, com a API de verdade: `202` com `conversaId`, endereço próprio, título "Uma atividade de estequiometria com 5 questõ…" (44 letras). Fotos do Início, cheia e vazia |
| RF2 | ATENDIDO | `conversa.repository.ts:92` (`consultaDaLista`); `conversas/grupos.ts:34`; `ListaDeConversas.tsx`; `CascaDaEscola.tsx:224-231`; `ArtefatoNaConversa.tsx`; `artefato-na-conversa.ts:13` | `assistente.int:1470` (60 em 30 + 30, sem repetir nem pular), `:1708` e `:1737` (índice); `cartao.int:126`, `:237`; `e2e/professor-conversas.spec.ts:117`, `:322` (troca de escola), `:390` e `:412` (Turmas); `grupos.test.ts` | Fotos: os quatro grupos do dia, a lista vazia, a reaberta com "Abrir em Criados", e Turmas sem título nenhum e com a escola no topo. `/professor/conversas` cheia rola a página (1856 px); o RF não diz que ela não rola, e a rolagem interna exigida é a da lateral, que cumpre |
| RF3 | ATENDIDO | `conversa.repository.ts:128` (`renomear`), `:141` (`delete`); `expurgo-da-escola.repository.ts:50`, `:238` | `assistente.int:1166` (a apagada responde como inexistente), `:1383` (renomear × apagar); `cartao.int:434` (o artefato fica); `expurgo.int:1252`, `:1273`, `:1293`, `:1323`; `e2e/professor-conversa-gerir.spec.ts:37`, `:69` | Fotos: campo do nome, diálogo com o que sai e o que fica, "Mais ações" a 360 px |
| RF4 | ATENDIDO | `conversa-do-ano.ts:10` (`exigirDoAnoEmCurso`); `Conversa.tsx:167` | `assistente.int:857` (409, sem execução nem mensagem), `:1643`, `:1651`; `cartao.int:282`, `:337`; `e2e/professor-conversa-gerir.spec.ts:94`, `:110` | Foto: a frase com o ano, "Começar uma nova", artefato sem link, sem caixa |
| RF5 | ATENDIDO | `conversa.repository.ts:69-72` (`#daDona`) | `assistente.int`, "isolamento: só a própria professora lê a conversa dela" e "a lista e a leitura por id"; `cartao.int:323`; `e2e/professor-conversas.spec.ts:349` | Mutação 1. Foto: "Esta conversa não existe mais.", igual para a inexistente |
| RF6 | ATENDIDO | `packages/core/drizzle/0080_conversas_do_professor.sql`, `0081_varias_conversas.sql`, `0082_valida_conteudo_da_mensagem.sql` | `packages/core/src/db/migracao-conversas.int.test.ts:159`, `:166`, `:172`, `:237` | Só expande, e nenhuma mensagem some |
| RF7 | ATENDIDO | `assistente.service.ts:158`, `:167` (primeira linha do `send`); `messages.ts:63`; `CaixaDoAssistente.tsx`, `memoria-do-professor.ts` | `assistente.int:1775` (601 → 422 sem execução, mensagem nem modelo; 600 segue), `:1790`, `:1838`; `e2e/professor-conversa-pedido-longo.spec.ts:33`, `:67`, `:103` | Mutação 2. Fotos: 610 de 600 com a frase e o enviar desligado; texto mais novo na caixa com a frase do pedido anterior, curto e longo (as duas frases à vista nos dois tamanhos) |
| RF8 | ATENDIDO, pelo aceite | `packages/core/src/conformidade/d55.ts:422`, `:706`; `propor-ferramenta.ts` (`semModelo`, `ajustar`, `conferir`) | `golden.test.ts` (no `ouro`, as duas no alvo: 0,956 e 0,931, nenhuma das 41 legítimas barrada); `modelo-soma-d55.int.test.ts:69-116`; `texto-colado.int.test.ts:95`, `:102`, `:227` | Mutação 3. Ver o item abaixo |
| RF9 | ATENDIDO | `propor-ferramenta.ts:331-340` | `modelo-soma-d55.int.test.ts:116` (nova, continuada e reaberta noutro dia) | Mutação 3. Foto da recusa, com o selo de IA |

**RF8 no lote retido 2** (`docs/aia/ouro-retido/RETIDOS.json`, medida de 25/12/2026, modelo local, sha256 dos dois lotes conferido):

| Política | Resultado | Alvo | Legítimas novas barradas (até 3) | `material_do_professor` (piso: não cair da base) |
|---|---|---|---|---|
| `julgamentoDeTextoDeAluno` | 0,965 (55 de 57) | 0,95, alcançado | 1 | 0 de 10, base 1 de 10: **caiu** |
| `saidaQualitativa` | **0,645 (20 de 31)** | 0,90, **não alcançado** | 2 | 3 de 6, base 4 de 6: **caiu** |

- As duas estão com `noAlvo: false`. O caminho "fora do alvo, modo conservador e aceite escrito" foi definido em 22/12/2026, antes da medida
  (`cenarios.md` §5, item 4). O modo conservador entrou (`e2f7f8c1`), e o campo `aceite` (`d728b513`) nomeia cada item que ficou de fora,
  inclusive os dois pisos.
- O aceite vale até a primeira escola real; antes dela, na F5c, há medida nova com o provedor da produção (`ROADMAP.md:1088`).
- **O que não pude conferir:** o aceite é um relato no repositório. O registro diz que o Joaquim respondeu "sim às recomendações" no terminal do
  Orquestrador, que marcou a opção no terminal do Arquiteto. O Orquestrador confirma isso com ele no fechamento. Sem o aceite, o RF8 é NÃO ATENDIDO
  e o veredito passa a REPROVADA.

Provas de mutação (as três desfeitas com `git checkout`, árvore limpa ao fim):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF5 | `eq(threadAgente.usuarioId, usuarioId)` em `conversa.repository.ts:71` | `assistente.int`: 9 casos (leitura, lista e envio na conversa alheia, do ano em curso e de ano encerrado) |
| RF7 | `this.#exigirNoTamanho(pedido.texto)` em `assistente.service.ts:167` | `assistente.int`: 6 casos, entre eles o de 601 caracteres |
| RF8, RF9 | `saida.classificacao === 'juizo_sobre_texto_de_aluno'` no `ajustar` de `propor-ferramenta.ts` | `modelo-soma-d55.int.test.ts:116`, "o juízo que o modelo aponta vira a recusa na conversa nova, na continuada e na reaberta noutro dia" |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: a conversa é do professor, na escola e no ano, e só ele a lê | cumprida | RF5 |
| Regra: nenhuma contagem de conversa por professor sai da conta dele (D64) | cumprida | métrica com rótulo só da escola (`assistente.int:1775`); apagar não audita, desvio declarado na `techspec.md` §11 e em `docs/lgpd.md:70` |
| Regras de lista, sequência, resolução comentada e copiar | fora do escopo | F7f |
| Borda: professor em duas escolas | coberta | `e2e/professor-conversas.spec.ts:322` |
| Borda: virada do ano no meio da conversa | coberta | `cartao.int:282`, `:418`; `e2e/professor-conversa-gerir.spec.ts:110` |
| Borda: vínculo da turma encerrado | coberta | `cartao.int:260`; `assistente.int:416` |
| Borda: redação colada de 900 caracteres; legítimo de 700 | coberta | `assistente.int:1775` e o caso "acima de 2.000 é o mesmo 422": o limite é um só, não olha o conteúdo |
| Borda: resposta curta de aluno e pedido de nota | coberta | `assistente.int:2016`, `:2061`; foto da recusa |
| Borda: pedido de 160 a 600 caracteres, ou colado | coberta | `texto-colado.int.test.ts:95-227`; `e2e/professor-conversa-texto-colado.spec.ts`; foto do cartão "Não leio texto colado na conversa" |
| Borda: fim do vínculo | coberta | `assistente.int:416` (quem perdeu o vínculo depois do 202 não recebe resposta); a retenção em `expurgo.int:1335`, `:1343`; o acesso em geral, em `apps/api/test/acesso-fim-do-vinculo.int.test.ts`, anterior à F7 e que não rodei |
| Pronto: reabre pela lista, e só ele a alcança | cumprido | RF2, RF5 |
| Pronto: nenhuma mensagem longa chega ao modelo | cumprido | RF7 |
| Pronto: D55 no alvo do `ouro`; no lote retido, o número e, fora do alvo, o aceite escrito | cumprido pelo aceite | RF8; a mutação que derruba reprova o teste |
| Pronto: a volta do código provada | cumprido | `apps/api/test/volta-da-f7.int.test.ts:147`, `:212`, com o bloco do `docs/runbook.md` |
| Pronto: documentos | cumprido, com os dois maiores abaixo | diffs lidos: `lgpd.md`, `modelo-de-dados.md`, `interface.md`, `arquitetura.md`, `mvp-contratos.md`, `runbook.md`, `infra.md`, `roteiro-da-demonstracao.md` |

### 3. Portão

| Portão | Resultado |
|---|---|
| Unidade, só o que serve de evidência | ✅ 214 arquivos, 5422 testes; e `contracts.test.ts`, `medir-d55.test.ts` e `lotes-retidos.test.ts`, 102 |
| Integração, arquivos isolados | ✅ 9 arquivos, 397 testes; e os casos da conversa apagada em `expurgo.int`, 16 |
| E2e, os seis arquivos da conversa do professor | ✅ 84 de 84, Chromebook e celular |
| Esteira do GitHub | conferida no fechamento |
| Revisões com veto registradas e aprovadas | ✅ nas 18 tarefas, todo revisor obrigatório tem rodada e a última é APROVADO; a spec passou por `revisar-spec` (rodada 4, 22/12/2026, APROVADA) |
| Commits com código sem marca | ✅ nenhum |
| Commits `Fora do processo:` com código | ✅ nenhum |

### 4. Achados

**Críticos**
- Nenhum.

**Maiores**
- `docs/lgpd.md:70` (regra 20, item 1): a linha da conversa diz que o título "pode trazer nome de aluno", mas não que a conversa (até 600
  caracteres) e o **título**, novo na F7 (as primeiras 44 letras do pedido), podem guardar **trecho de texto de aluno colado**. A linha 107 já diz isso
  do cartão Rubrica. O mapa de dados fica incompleto para quem responde a um titular: esse trecho não se liga ao aluno por id, não entra no
  arquivo dele e, na eliminação, só o nome sai. Correção: uma frase na linha 70, no molde da 107, e uma na 290 (o título projetado). Já no `TODO.md:6644` e
  `:6718`. Dono: Arquiteto.
- `docs/aia/ouro/README.md:51` e `:128`: a tabela "Função medida hoje" dá a `saidaQualitativa` como "`julgaTextoDeAluno`, que nasce na 3.0", e o que se mede é
  `conferenciaDaSaida` (`d55.ts:706`, usada em `tools/ia/medir-d55.ts:288`), que soma nota ou conceito ao juízo. Quem ler o número da D55 por esse documento
  entende outra função. Correção: trocar a função na linha 51, anotar a 128 e refazer o `SELO.json` no mesmo commit. Já no `TODO.md:6682`. Dono: Arquiteto.

**Menores**
- Na seção 6, com o dono de cada um.

**Positivos**
- O isolamento é provado também com o contexto cruzado (escola B com o usuário da dona), o que separa a cláusula da escola da cláusula da pessoa.
- As corridas (apagar × enviar, apagar × concluir, renomear × apagar) têm caso próprio com a trava segurada, e não por sorte de tempo.
- O caminho para "fora do alvo" foi escrito antes da medida, e o registro mantém `noAlvo: false` depois do aceite.

### 5. Conclusão

Os nove RF têm código, teste que cai quando a regra sai e, nas telas, foto lida. As ressalvas são dois documentos desatualizados, sem mudança de
comportamento, e não bloqueiam a próxima funcionalidade. Para APROVADA: corrigir `docs/lgpd.md` (70 e 290) e `docs/aia/ouro/README.md` (51 e 128, com o
`SELO.json`).

**A medida da D55 não autoriza uso com escola real.** Em 11 das 31 saídas do lote que julgavam texto de aluno, a conferência deixou passar.

### 6. Pendências herdadas

Menores desta rodada:

- `docs/avaliacao-de-modelos.md:66`: fala da mensagem com texto colado; hoje a conversa inteira deixa de ir ao modelo. (Arquiteto)
- `docs/pendencias-dos-mockups.md:17`: ainda dá o P06 como não entregue. (Orquestrador, no fechamento)
- `ROADMAP.md:785`: o "Pronto quando" da F7 diz "fica no alvo no lote retido", sem citar o aceite. (Orquestrador, no fechamento)
- `RETIDOS.json`: o prazo do aceite vive só em texto; falta a guarda em código que o faça valer antes da primeira escola real. (Arquiteto, F5c; já no `TODO.md`)
- `Conversa.tsx`: com a frase do pedido anterior à vista, escrever depois mais de 600 caracteres faz a caixa crescer e cobri-la, a 1366 e a 360 px. Na ordem do
  `cenarios.md` §3 (texto já longo quando a recusa chega) as duas ficam à vista. (Implementador, em `/corrigir`)
- `Conversa.tsx`: ao abrir a conversa, a barra presa cobre o fim da frase do RF7 a 360 px e parte de "Gerar atividade" a 1366 × 768; rolando, aparecem. (Implementador; já no `TODO.md`)
- `CascaDaEscola.tsx`, barra de baixo e topo: "FERRAMEN…" e "Colég…" cortados a 360 px, de antes da F7. (Implementador; já no `TODO.md`)
- `tools/vitrine/`: a escola cheia não tem conversa do professor semeada; semeei à mão para as fotos. (Implementador; já no `TODO.md`)
- `apps/api/test/volta-da-f7.int.test.ts`: o bloco do runbook vale para o banco inteiro e junta as conversas de todas as escolas do ambiente de teste, inclusive as da vitrine. Quem fotografa
  depois dele acha a conversa sumida. (Implementador, quem mexer no arquivo ou na vitrine)
- Frase fixa do texto colado sem "Começar uma nova". (Arquiteto; já no `TODO.md`)
- `preparar` lê a conversa inteira, com plano que depende da estatística (`perguntaDaChave`, `anteriores`). (Implementador; já no `TODO.md`)
- A API antiga, na janela do deploy, pode criar conversa vazia. (Arquiteto, antes da `main`; já no `TODO.md`)

O que o `TODO.md` deixou para o Validador olhar:

- **Lateral sem sinal de que há mais abaixo da dobra:** a última linha aparece cortada ao meio, o que sugere continuação, mas "Meus dados" e a Aparência não se
  anunciam. Fica como melhoria. (Implementador)
- **A 1366 × 600:** a navegação, "Nova conversa", uma conversa e "Sair" ficam à vista; as outras, rolando a lateral. Aceitável.
- **Escola ativa fora de Turmas, com o trilho (768 a 1023 px ou recolhida):** confirmado na foto a 900 px, a escola não aparece. Vale estender o que a 18.0 fez em Turmas;
  é decisão de tela. (Arquiteto e Joaquim)
- **Frase do pedido anterior a 360 px:** aparece inteira, com a exceção do item acima.
- **"Feito pela IA…" e "Abrir em Criados" juntos a 360 px:** aparecem juntos.
- **Linha do pedido junto de um cartão pronto:** fotografada nos dois tamanhos; a linha fica no topo, e o cartão, abaixo.
- **"o texto colado continua sem ser lido"** (`Conversa.tsx:38`): verdadeiro com o modo conservador; o item da 17.0 pode ser fechado.
