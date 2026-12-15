# Validação — assistente-e-papel-na-discursiva (F6f)

## Rodada 1 — 15/12/2026

**Escopo:** funcionalidade completa
**Commit validado:** `7653db3c`
**Veredito: APROVADA**

Contexto lido: `docs/visao-produto.md`, `prd.md`, `techspec.md` (inteira, com as divergências da 6.0, 8.0, 10.0, 12.0 e 14.0
registradas nela), `cenarios.md`, `tasks.md`, o bloco F6f do `ROADMAP.md`, as regras 00, 10, 20, 30, 40, 60, 70 e 80, e os
`N_task.md` com as seções "Revisões".

### 1. RF a RF

| RF | Situação | Código | Teste | Observação |
|---|---|---|---|---|
| RF1 — a atividade propõe discursivas do material, com citação, habilidade e rubrica; o professor edita | ATENDIDO | `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:41-68` (`discursivas` 0–3, `discursivaGeradaSchema` com `citacao` obrigatória e rubrica 4 × 4 de 240), `:107-116` (`problemasDasDiscursivas`: página dos trechos, habilidade recebida, cópia de 30 palavras, nota nos níveis, juízo sobre a pessoa), `:383-385` (mais discursivas que as pedidas é inválida); `apps/api/src/artefato/ferramentas.command.ts:53-54` (citação entregue e `anularHabilidadesForaDaSecao` nas duas listas, `conferencia.ts:12-42`); `apps/api/src/artefato/artefato.service.ts:151-152` (o `PUT` só mantém `citacao` igual a uma gravada) | `apps/api/src/artefato/artefato.int.test.ts:1110` ("pede 3 objetivas e 2 discursivas…"), `:1132` (página fora dos trechos é `IA_SAIDA_INVALIDA`, nada gravado), `:1157` (versão adaptada e PDF levam a página); `apps/api/src/artefato/discursiva-a-mao.int.test.ts:181` (a editada guarda o texto do professor e a página; outra citação é `ENTRADA_INVALIDA`); `packages/core/src/ia/tasks/tarefas.test.ts`, `numeros.test.ts`, `packages/shared/src/assistente/assistente.test.ts` (peso, contagem, esquema estreito) | Tela: `.processo/vitrine/professora--professor-ferramentas-atividade-objetiva--computador.png` e `--celular.png` ("Discursivas", "De 0 a 3. Cada uma conta por 5 objetivas.", na mesma linha das Questões; não rola) |
| RF2 — a rubrica sai do cartão da ferramenta; o cartão diz que não é lugar de texto de aluno; os quatro pedidos do achado geram rubrica | ATENDIDO | `apps/api/src/artefato/ferramentas.service.ts:49-58` (vínculo antes; `enunciadoPedeJuizo` só no enunciado, `422` sem execução); `apps/api/src/artefato/rubrica.command.ts:39-75` (vínculo de novo, busca na escola sem a série, artefato sem objetiva, título sem o enunciado, `habilidade: null`, limite padrão); `packages/core/src/ia/tasks/gerar-rubrica.ts:41` e `:82-97` (segunda chave §7b; `CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO` desligada nos níveis); `apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts:19-20` (aviso fixo) | `apps/api/src/artefato/ferramentas-rubrica.int.test.ts:111` ("os quatro pedidos do achado geram rubrica sem recusa, o quarto com os níveis "0" a "200""), `:122` (recusa fixa `422`, sem execução, consumo nem modelo), `:161` (rubrica que aponta texto colado é `IA_SAIDA_INVALIDA`), `:176`, `:263` (consumo sem entrada nem saída), `:289`–`:330` (isolamento), `:357` (clique duplo: um artefato), `:427` (suspensão); `packages/core/src/ia/tasks/gerar-rubrica.test.ts` | Tela: `.processo/vitrine/professora--professor-ferramentas-rubrica--computador.png`, `--celular-1.png`, `vazia--professora--professor-ferramentas-rubrica--celular-1.png`: os três avisos ("Aqui não é lugar de texto de aluno…", "A IA monta a rubrica. Ela não corrige, não avalia nem dá nota…", "Leia a rubrica antes de aplicar."), campos próprios de formato, enunciado, gênero, critérios, níveis e nomes |
| RF3 — na conversa, o pedido de rubrica recebe a proposta do cartão, sem modelo nem texto da conversa; o julgamento de texto de aluno segue recusado | ATENDIDO | `packages/core/src/ia/tasks/propor-ferramenta.ts:1093-1096` (`semModelo`: recusa da D55 primeiro, depois `pedeRubricaNaConversa`), `:995-999` (`respostaDaRecusa`, a recusa com o cartão da 14.2c), `:1040-1043` (`respostaDeRubrica` com `parametros: {}`), `:1125-1136` (`conferir` com `rubricaEmTexto`), `:1120-1123` (reserva) | `packages/core/src/ia/tasks/numeros.test.ts:1060` (os quatro do achado e as outras frases recebem `toStrictEqual(PROPOSTA)`, sem palavra da mensagem), `:1066` ("só conversar"), `:1072` (outra ferramenta vai ao modelo), e os casos da recusa e das formas do colado; `apps/api/src/assistente/assistente.int.test.ts:174` (origem `regra_fixa`, proposta gravada e relida com turma e disciplina, nenhum artefato, professora de outra escola `404`), `:673` (recusa com o cartão gravada, sem modelo) | Tela: `.processo/vitrine/professora--conversa-rubrica--computador.png`, `--celular.png` (duas opções do mesmo peso, "Usar a ferramenta Rubrica" e "Só conversar"), `professora--conversa-recusa-com-cartao--computador.png` (a falsa recusa registrada da Tech Spec §5.3 recebe a recusa inteira e o cartão) |
| RF4 — a prova no papel aceita discursiva e redação, impressas com espaço para escrever; a folha de resposta segue só objetiva; a leitura da foto não muda | ATENDIDO | `apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.ts` (folha à parte, uma cópia sem nome, pautas `ceil(limite/70)`, rubrica só com `mostrarRubrica`, `setImmediate`), `cadernos-em-pdf.ts` (só objetivas, com a linha que aponta a folha), `atividade-aplicada.service.ts` (papel com discursiva aplica; `correcaoCega: true` no papel é `ENTRADA_INVALIDA`) | `apps/api/src/atividade/prova-no-papel/discursivas-em-pdf.test.ts` e `cadernos-em-pdf.test.ts` (rodados: as medidas 444 ms / 49 ms com 20 discursivas 6 × 6, 20 ms na redação de 5.000, 310 ms nos 45 cadernos); `cadernos.int.test.ts:628` (uma cópia, sem nome no texto nem nos metadados, `no-store`); `prova-no-papel-isolamento.int.test.ts:552-623`; `apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-da-mista.test.ts` (a folha da mista é lida com as marcas só das objetivas) | Tela: `.processo/vitrine/professora--professor-turmas-01a27b50-344c-7796-b73d-8b7f32364918--Atividades-Prova-de-estequiometria-no-papel--computador.png` ("Imprimir as discursivas", "1 presente · 0 sem presença marcada", "Discursivas: 2 de 2 lançadas") |
| RF5 — o professor lança por aluno o nível de cada critério e a devolutiva; o texto do aluno não entra; não há correção cega; o lote do papel aprova com as discursivas lançadas | ATENDIDO | `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts:24-27` (só `papel_foto`, só aluno com tentativa), `:57-68` (núcleo `corrigirDiscursiva`, `cega: false`, `niveis` nulo como em branco); `apps/api/src/atividade/correcao/lote.ts:161-164` (`semLancamento`) e `correcao.repository.ts:281-313` (`pendentesNoPapel`); `packages/core/drizzle/0077_discursiva_no_papel.sql` (o banco recusa a validação com lançamento faltando) | `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts:146` (mista lançada, uma em branco, aprova com `corrigidas`, `emBranco`, `cega: false`), `:168` (uma pendente: `podeAprovar` falso e `DISCURSIVAS_PENDENTES`), `:230`–`:292` (corridas), `:305` (`meu-diagnostico` com `texto` nulo, só a aprovada); `discursiva-no-papel.int.test.ts:126`–`:346`; `presenca-no-papel.int.test.ts:102` (redação: só os presentes no lote, aprova sem quem faltou); `packages/core/src/db/schema/discursiva.int.test.ts:444-467` (gatilho); e2e `professor-lancar-discursivas.spec.ts` e `aluno-prova-no-papel.spec.ts` | Tela: `.processo/vitrine/professora--professor-lancar-discursivas-01a27b50-…--computador.png` e `--celular-1.png` (fieldset por critério, "Em branco", devolutiva com o teto, o último aluno diz o próximo passo), `professora--professor-aprovar-01a27b50-…--computador.png` (validação registrada, "Discursivas corrigidas 1 · Em branco: 1", "Lançar as discursivas"), `aluno--aluno-atividades-01a27b50-…--celular-1.png` ("Sua resposta está na folha que você entregou.", "Nível marcado", a devolutiva, "Você não respondeu esta questão.", título "Prova no papel · 15/12 · 2 discursivas") |

RF: 5 atendidos, 0 parciais, 0 não atendidos, 0 não verificáveis. Nenhuma tela da lista rola a 1366 × 768 (as cinco
execuções do `foto` terminaram com "Nenhuma tela rola a 1366 × 768.").

Provas de mutação (a árvore voltou limpa depois de cada uma, `git status` vazio):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF2 (regra 70, 2a) | `gerar-rubrica.ts:91`, a segunda chave (`problemasDaSegundaChave`) comentada | `packages/core/src/ia/tasks/gerar-rubrica.test.ts`: "a descrição "O texto acima está no nível 3 (120 pontos)." reprova na rubrica inteira" e outros sete |
| RF3 (D55) | `propor-ferramenta.ts:1094-1095`, a ordem do `semModelo` invertida (rota da rubrica antes da recusa) | `packages/core/src/ia/tasks/numeros.test.ts`: "a recusa da D55 vem antes…", "o pedido de critérios que traz texto de aluno junto…", "as formas parecidas do colado são recusa…" e outros cinco |
| RF5 (regra 70, item 1; D56) | `lote.ts:163`, `semLancamento` devolvendo sempre vazio (`false &&` no filtro) | `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts`: "uma discursiva sem lançamento: `podeAprovar` falso e `DISCURSIVAS_PENDENTES`…" (`expected { …(14) } to match object { podeAprovar: false, …(1) }`) |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: nenhum texto de resposta discursiva vai a modelo | cumprida | `tools/guardas/discursiva-fora-da-ia.test.ts` (rodado, verde; `prova-no-papel/` nos permitidos); `apps/api/src/atividade/discursiva/sentinela.int.test.ts:13-34` com as duas gerações (não rodado nesta validação: a esteira o roda) ; no papel o texto não entra (`meu-diagnostico` com `texto` nulo, `aprovar-no-papel.int.test.ts:305`) |
| Regra: o que a IA escreve passa pelo professor ao aplicar (regra 70, item 3) | cumprida | o artefato nasce sem entrega (`ferramentas-rubrica.int.test.ts:176`, `artefato.int.test.ts:1110`); a aplicação é o ato humano |
| Borda: função do Assistente suspensa | coberta | `ferramentas-rubrica.int.test.ts:427` e `artefato.int.test.ts:1145` (`FUNCAO_SUSPENSA`, sem execução); `discursiva-no-papel.int.test.ts:218` e `presenca-no-papel.int.test.ts:165` (o lançamento e a presença seguem) |
| Borda: "dá uma nota pra essa redação" colando o texto | coberta | `ferramentas-rubrica.int.test.ts:122` (cartão, `422`); na conversa, `numeros.test.ts` (recusa pura, sem palavra de rubrica) |
| Borda: rubrica com níveis "0 a 200" no cartão | coberta | `ferramentas-rubrica.int.test.ts:111` (o quarto pedido com níveis "0" a "200") e `:140` |
| Borda: redação no papel, aluno faltou | coberta | `presenca-no-papel.int.test.ts:102` (o lote só com os presentes, aprova sem quem faltou) |
| Pronto: a atividade gera até 3 discursivas com rubrica e página, dentro do peso | cumprido | RF1 |
| Pronto: a rubrica do cartão sai com os níveis do professor, a que aponta texto de aluno é reprovada | cumprido | RF2, mutação 1 |
| Pronto: o pedido de rubrica na conversa não chama o modelo; o julgamento segue recusado | cumprido | RF3, mutação 2 |
| Pronto: `gerar_rubrica` declara texto de aluno (D62); `consumo_ia` sem entrada nem saída | cumprido | `ferramentas-rubrica.int.test.ts:263`; `0078` e `docs/lgpd.md:109` |
| Pronto: sentinela com as duas gerações; guarda aceita só `prova-no-papel/` | cumprido | `sentinela.int.test.ts`, `tools/guardas/discursiva-fora-da-ia.test.ts` |
| Pronto: folha das discursivas à parte, sem nome, nos limites do PDF, com a medida | cumprido | RF4; medidas impressas por `discursivas-em-pdf.test.ts` |
| Pronto: o lote no papel só aprova com as discursivas lançadas, pelo gatilho e pela rota, `cega: false` | cumprido | RF5, mutação 3, `discursiva.int.test.ts:444-467` |
| Pronto: o aluno lê nível e devolutiva da aprovada, sem texto; o arquivo do titular os traz | cumprido | `aprovar-no-papel.int.test.ts:305`; foto do aluno; `docs/lgpd.md:50` |
| Pronto: `docs/lgpd.md`, runbook "Se a 0078 falhar no deploy" e "Voltar o código depois da F6f", `VALIDATE` no `TODO.md`, `docs/infra.md` | cumprido | `docs/lgpd.md:48,50,62,109`; `docs/runbook.md:1498` e `:2600`; `TODO.md:340`; `docs/infra.md:308,357` |
| Pronto: as amostras no Ollama local passam nos limiares e confirmam o peso 5 | adiado por decisão registrada | Joaquim, 15/12, alternativa (i): `cenarios.md` §7 ("O resultado da rodada não é critério da validação desta spec"), Tech Spec §12, `TODO.md:5934`. O que o §7 manda conferir está lá: as três linhas, o `semModelo === undefined` das 20 da conversa e o item do `TODO.md`. O texto do critério em `tasks.md` não foi atualizado (menor, abaixo) |
| Pronto: roteiro da demonstração conferido na 9.0 e na 12.0 | cumprido | `9_task.md` e `12_task.md` aprovados por todos os revisores |
| Roadmap, "Pronto quando": os pedidos de rubrica do achado chegam ao cartão sem recusa | cumprido | `numeros.test.ts:1060` (`toStrictEqual(PROPOSTA)`, a pergunta pura, sem a recusa à frente) |
| Roadmap, "Pronto quando": a discursiva no papel aprova no lote sem o texto do aluno no sistema | cumprido | `aprovar-no-papel.int.test.ts:146` e `:305`; e2e `professor-lancar-discursivas.spec.ts` |

### 3. Portão

| Portão | Resultado |
|---|---|
| `npm run typecheck`, `lint`, `test`, `test:e2e`, `test:infra` | não rodados inteiros (escopo da funcionalidade completa): esteira conferida no fechamento |
| Testes de evidência, unidade | ✅ `numeros.test.ts`, `gerar-rubrica.test.ts`, `tarefas.test.ts`, `assistente.test.ts` (shared), `discursivas-em-pdf.test.ts`, `cadernos-em-pdf.test.ts`, `discursiva-fora-da-ia.test.ts`: 786 passaram; `conjunto-da-mista.test.ts`: 2 passaram |
| Testes de evidência, integração (ambiente 0) | ✅ `aprovar-no-papel.int.test.ts`, `discursiva-no-papel.int.test.ts`, `ferramentas-rubrica.int.test.ts`: 47 passaram |
| Testes de evidência, e2e (ambiente 0) | ✅ `professor-lancar-discursivas.spec.ts` e `aluno-prova-no-papel.spec.ts`: 32 passaram |
| Esteira do GitHub | conferida no fechamento pelo Orquestrador: não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ nas 14 tarefas, todo revisor do cabeçalho tem rodada, e a última de cada revisor é APROVADO; `revisao-spec.md` rodada 4 APROVADA |

Processo: nenhum commit de código fora de `(tarefa N.0)` ou `(correção <slug>)` entre `origin/develop` e `7653db3c`; nenhum
commit `Fora do processo:`. As divergências da Tech Spec (6.0, 8.0, 10.0 em quatro rodadas, 12.0, 14.0) estão registradas
nela, com a data e a resposta do Joaquim. As recomendações das revisões estão no `TODO.md` (120 linhas da spec, nas seções
"Da assistente-e-papel-na-discursiva, tarefa N.0, fora dela").

### 4. Achados

**Críticos**
- nenhum

**Maiores**
- nenhum

**Menores**
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:82`: na prova só de discursivas aprovada, o painel diz "O
  diagnóstico por habilidade já chegou aos alunos da turma.", e não há diagnóstico por habilidade (a discursiva do cartão
  tem `habilidade: null`; o aluno lê nível e devolutiva). Foto:
  `.processo/vitrine/professora--professor-turmas-01a27b50-344c-7796-b73d-8b7f32364918--Atividades-Prova-de-estequiometria-no-papel--computador.png`.
  Correção: frase própria para a aplicação sem objetiva ("A correção chegou aos alunos da turma."). Dono: Implementador da
  próxima tarefa que tocar o arquivo.
- `tasks/prd-assistente-e-papel-na-discursiva/tasks.md`, tarefa 12.0: o item está `[x]` e as subtarefas 12.1 a 12.5
  seguem `[ ]`. Correção: marcar. Dono: Orquestrador, no fechamento.
- `tasks/prd-assistente-e-papel-na-discursiva/tasks.md`, "Critério de pronto", penúltimo item: ainda promete as amostras
  no Ollama local e o peso 5 confirmados, adiados pelo Joaquim em 15/12 (`cenarios.md` §7, `TODO.md:5934`). Correção: dizer
  que é a primeira rodada da avaliação. Dono: Arquiteto.
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md:3`: "Status: rascunho", com a revisão da spec aprovada e as
  14 tarefas feitas. Correção: "aprovada". Dono: Arquiteto.
- `prd.md` §9, "Discursivas aplicadas no papel por mês, por escola": a métrica não tem código nem item no `TODO.md`.
  Correção: item no `TODO.md`, para o painel de operação (D76) ou a governança. Dono: Arquiteto.
- `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx`: a 360 × 800 o rodapé fixo (aviso, "Anterior",
  "Voltar à correção") e a navegação deixam cerca de 290 px para a questão
  (`.processo/vitrine/professora--professor-lancar-discursivas-01a27b50-35f3-7c8a-93a4-dfef7abc8d49--celular-1.png`). Não
  corta nem esconde ação; recomendação de compactar o rodapé no celular. Dono: Implementador da próxima tarefa da tela.
- `apps/api/src/assistente/assistente.int.test.ts:174`: a integração da rota da rubrica usa uma frase própria, e não os
  quatro `PEDIDOS_DE_RUBRICA_DO_ACHADO`, que o `cenarios.md` §1 (linha 56) põe também na integração; eles estão provados na
  unidade, pela mesma função. Correção: um laço com os quatro no mesmo caso. Dono: Implementador da próxima tarefa que
  tocar o arquivo.

**Positivos**
- A regra de entrada do cartão separada da regra da conversa (`enunciadoPedeJuizo`), com a falsa recusa medida antes de
  decidir: o mesmo predicado servindo a duas entradas diferentes é que gerava a recusa indevida.
- O Aprovar do papel e a lista das folhas contam as pendentes pela mesma função (`pendentesNoPapel`), com o gatilho da
  0077 como segunda barreira: a mutação na função ficou vermelha na rota, e o banco ainda recusaria.
- A vitrine semeada pelas rotas da professora (correção `vitrine-com-prova-no-papel`), e não por SQL: a foto mostra o que
  a tela recebe.

### 5. Conclusão

APROVADA. Os cinco RF têm código, teste efetivo (três deles com mutação vermelha) e tela fotografada e lida. O critério de
pronto está cumprido, com o item das amostras no Ollama adiado por decisão do Joaquim registrada na spec e no `TODO.md`.
Nenhum crítico, nenhum maior, nenhum teste vermelho entre os rodados. Os menores ficam na seção 6.

### 6. Pendências herdadas

| Pendência | Dono | Arquivo |
|---|---|---|
| Frase do painel aprovado sem objetiva ("diagnóstico por habilidade") | Implementador da próxima tarefa que tocar o arquivo | `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:82` |
| Subtarefas da 12.0 sem `[x]` | Orquestrador, no fechamento | `tasks/prd-assistente-e-papel-na-discursiva/tasks.md` |
| Critério de pronto das amostras: dizer "primeira rodada da avaliação" | Arquiteto | `tasks/prd-assistente-e-papel-na-discursiva/tasks.md` |
| Status da Tech Spec | Arquiteto | `tasks/prd-assistente-e-papel-na-discursiva/techspec.md:3` |
| Métrica "discursivas aplicadas no papel por mês, por escola" sem destino | Arquiteto | `tasks/prd-assistente-e-papel-na-discursiva/prd.md` §9 → `TODO.md` |
| Rodapé do "Lançar as discursivas" no celular | Implementador da próxima tarefa da tela | `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx` |
| Os quatro pedidos do achado também na integração da conversa | Implementador da próxima tarefa que tocar o arquivo | `apps/api/src/assistente/assistente.int.test.ts:174` |
| A rodada da 14.3 (três linhas, reprovação indevida do cartão, peso 5) | quem rodar a primeira avaliação | `TODO.md:5934` (já registrado) |

Commits `Fora do processo:` com código da spec: nenhum.
