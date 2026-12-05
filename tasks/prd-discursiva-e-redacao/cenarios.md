# Cenários — Discursiva e redação (F6c)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os prováveis; a
> tarefa fixa o caminho. Precedentes: `apps/api/test/atividade.fixture.ts` (`criarAtividade`, `criarVersaoAdaptada`,
> `aplicarAtividade`, `responderProva` com `enviar = false`, `encerrarAtividade`, `aprovarOLote`, `semearLote`);
> `apps/api/src/atividade/atividade.int.test.ts:173` e `:216` (resposta idempotente e a `sequencia` nas duas ordens);
> `apps/api/src/atividade/correcao/substituicao.int.test.ts:113` e `:182` (lote substituído, duas validações, a ordem dos
> `update`); `apps/api/src/atividade/atividade-isolamento.int.test.ts`; `apps/api/test/write-block-trigger.ts`
> (`esperarNaTrava`); `apps/api/test/input-boundary-late-modules.int.test.ts` (id malformado); `e2e/aluno-prova.spec.ts` e
> `e2e/professor-aprovar.spec.ts`. Nenhum teste dorme; datas pelo banco; nomes e textos inventados (regra 20, item 17). A frase
> sentinela dos testes de texto é única por teste (`SENTINELA-<uuid>`), para a busca no banco e no log não achar outro teste.

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | 3 objetivas e 2 discursivas: schema aceita; 21 itens no total, recusa; 0 objetivas e 0 discursivas, recusa | unidade, `packages/shared/src/assistente/discursiva.test.ts` | `max(20)` só em `questoes`; `min(1)` tirado |
| RF1 | Limite de caracteres da discursiva: 1.500 passa, 1.501 recusa, 99 recusa | unidade | trocar 1500 por 5000 |
| RF1 | A atividade mista é aplicada, respondida, encerrada e aprovada; o lote tem a correção das 3 objetivas e as 2 discursivas corrigidas | integração, `apps/api/src/atividade/discursiva/discursiva.int.test.ts` | — (caminho feliz; prova a costura) |
| RF1 | Numeração: com 3 objetivas, a 1ª discursiva é a 4; com "embaralhar questões", as objetivas trocam de ordem e as discursivas seguem 4 e 5 | unidade e integração (`embaralhamento.int.test.ts` de precedente) | embaralhar as discursivas junto |
| RF2 | Redação com objetiva junto: recusa; redação com 2 itens: recusa; redação de 5.000 passa, 5.001 recusa | unidade | tirar o `refine` da redação sozinha |
| RF2 | Redação à mão (`POST /v1/artefatos/a-mao`) aplicada e encerrada: `correcao` com `total = 0`, `por_habilidade` vazio, sem destaque `em_branco` se a redação foi escrita | integração | `em_branco` só pelas objetivas (`emBranco == total` com 0) |
| RF3a | `PUT /v1/artefatos/:id/discursivas` antes de aplicar grava; depois de aplicar, `CONFLITO` e nada muda; depois de adaptar, `CONFLITO` | integração, `apps/api/src/artefato/discursiva-a-mao.int.test.ts` | tirar a conferência da aplicação; tirar a da adaptação |
| RF3a | A versão adaptada de uma atividade mista leva as discursivas iguais, e o adaptador falso não recebe nenhum enunciado de discursiva | integração (`adaptacao.command`) | mandar as discursivas ao modelo |
| RF4 | Rubrica: 0 critérios recusa, 7 recusa; nível com 1 recusa, 7 recusa; 5 critérios com 6 níveis "0" a "200" passa | unidade | `min(2)` nos níveis tirado |
| RF7 | `mostrarRubrica` falso: `GET :id/prova` não traz `rubrica`; verdadeiro: traz | integração | devolver sempre a rubrica |
| RF7 | Aplicada a atividade, o `PUT` das discursivas (e portanto da rubrica) é `CONFLITO` | integração | (o mesmo da RF3a) |
| RF8 | Texto gravado e relido: `GET :id/prova` devolve o texto e a `sequencia` | integração | não devolver o texto salvo |
| RF8 | Texto chegado depois do limite (`TEMPO_ESGOTADO`) não grava; o encerramento corrige com o anterior | integração (`prova-online-aluno.int.test.ts` de precedente) | comparar o limite com o relógio do cliente |
| RF8 | Queda de rede (e2e): o aluno digita, a rota cai (`page.route` aborta), "Resposta salva" não aparece; a rota volta, o texto sobe e "Resposta salva" aparece; recarregar mantém o texto | e2e, `e2e/aluno-discursiva.spec.ts` | mostrar "Resposta salva" antes da confirmação |
| RF9 | 1.501 caracteres na discursiva de 1.500: `TEXTO_ACIMA_DO_LIMITE` antes de gravar, também por `fetch` direto | integração | conferir só no web |
| RF9 | O contador diz "faltam N caracteres" e o campo não aceita passar do limite | unidade de tela | `maxLength` tirado |
| RF10 | Na discursiva, nenhum "Pedir ajuda ao Tutor"; na objetiva da mesma atividade, sim | e2e e unidade de tela | mostrar o botão por atividade e não por item |
| RF10 | `turno.command`: `?questao=4` (discursiva) não leva questão ao Tutor | integração, `apps/api/src/tutor/tutor.int.test.ts` | ler `discursivas` em `questaoSemGabarito` |
| RF11 | Encerrada a mista com 30 alunos e 5 em branco na discursiva 4: `discursivasPendentes` = `{4: 25, 5: …}`; a fala da entrega diz "25 + … discursivas esperam você" | integração e unidade de `falaDaEntrega` | contar a em branco como pendente |
| RF12 | Salvar a correção com um nível por critério e a devolutiva grava `corrigida_por` = professor da sessão; salvar de novo antes de aprovar atualiza a mesma linha (versão 1) | integração | inserir versão nova a cada salvar |
| RF12 | Nível fora da rubrica (índice 6 num critério de 6 níveis) ou número de níveis diferente do de critérios: `NIVEL_INVALIDO` | integração | não comparar com a rubrica |
| RF12 | Devolutiva de 1.501 na discursiva e de 3.001 na redação: recusa | integração | um teto só |
| RF12 | O aluno não lê a correção antes da aprovação (`meu-diagnostico` responde `NAO_ENCONTRADO`) | integração | ler a versão pendente |
| RF13 | Cega: a resposta do `GET …/respostas` não traz `aluno`, nem id nem nome, nem o id da tentativa; a busca pelo id e pelo nome de cada aluno no corpo inteiro não acha | integração | devolver `aluno` com `cega` |
| RF13 | A ordem é a mesma em duas leituras, e diferente da ordem de nome e da de id em 30 alunos | integração | ordenar por nome; ordenar por id |
| RF13 | `semente_da_cega` não aparece em nenhuma rota (busca no corpo de todas as rotas do professor sobre a aplicação) | integração | expor a semente no `GET :id/correcao` |
| RF13 | Com todas as discursivas corrigidas, menos uma, `revelada` falso; corrigida a última, verdadeiro e com `aluno` | integração | revelar por questão e não pelo lote |
| RF13 | `correcaoCega` falso: `aluno` vem desde o começo, e a correção grava `cega = false` | integração | ignorar a opção |
| RF14 | Resposta vazia ou só de espaços conta como em branco: `emBranco`, sem pendência; correção com devolutiva e `niveis` nulo é aceita; com `niveis` é `NIVEL_INVALIDO` | integração | `texto is null` sem `btrim` |
| RF15 | Uma discursiva pendente: `aprovar-lote` responde `DISCURSIVAS_PENDENTES` e nada grava; inserir a validação direto no banco é recusado pelo gatilho | integração | tirar a conferência do service (o gatilho segura); tirar o gatilho (o teste do banco) |
| RF15 | Aprovado: `apresentado.discursivas` com corrigidas, em branco, `cega` e `corrigidasPor`; as versões pendentes ganham `aprovada_em` e `validacao_id` na mesma transação | integração | marcar `aprovada_em` fora da transação |
| RF16 | Aprovado, `PUT` sem `reabrir`: `CONFLITO`; com `reabrir`: versão 2 pendente, lote novo pendente com `substituiId`, auditoria `correcao_discursiva.reaberta`; o aluno lê a versão 1 | integração (`substituicao.int.test.ts` de precedente) | atualizar a versão 1 no lugar |
| RF16 | Reaprovado: o lote anterior `substituida`, duas validações, o aluno lê a versão 2; as objetivas com o mesmo resultado | integração | recorrigir as objetivas com outro gabarito |
| RF16 | A versão aprovada não muda nem some por `update`/`delete` direto no banco (gatilho) | integração | tirar o gatilho de imutável |
| RF17 | `meu-diagnostico` aprovado traz texto, rubrica, nível por critério, devolutiva e o nome de quem corrigiu; nenhum campo de total, soma, média ou percentual | integração e contrato (`apps/api/test/contracts.test.ts`) | somar os níveis |
| RF17 | E2E de ponta a ponta: o professor escreve a redação à mão, aplica, o aluno escreve, o professor encerra, corrige às cegas, aprova; o aluno lê a devolutiva | e2e, `e2e/professor-discursiva.spec.ts` | — |

## 2. Isolamento

Cada rota nova e cada leitura que ganhou discursiva, com o mesmo corpo de 404 para: id da escola B; turma da mesma escola sem
vínculo; vínculo encerrado, pendente e contestado; aluno de outra turma (a resposta e o resultado de outro aluno); `posicao` de
outro lote; id malformado. No repository, contexto da escola A com os ids da B não acha nada (remover o `eq(escolaId)` de
cada leitura deixa o teste vermelho). Arquivo: `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts`.

## 3. Corridas

| Trava | Ordem forçada | Mutação que o deixa vermelho |
|---|---|---|
| Texto em duas abas | `PUT` com `sequencia` 7 segura a trava da tentativa (`esperarNaTrava`); o de 5 chega depois; nas duas ordens, fica o 7 | `where excluded.sequencia > …` tirado |
| Correção × aprovação | com tudo corrigido, a aprovação segura a trava da aplicação; a edição de uma correção pendente chega depois e responde `CONFLITO` (a versão virou aprovada; sem `reabrir`); na ordem inversa, a edição entra e a aprovação leva a versão editada | correção sem travar a aplicação |
| Aprovação × correção que falta | a correção de uma discursiva pendente segura a trava; a aprovação chega depois e só passa depois dela, vendo zero pendente | conferir pendentes antes da trava |
| Duas correções da mesma resposta | as duas ao mesmo tempo: uma linha pendente, com o último texto | tirar o índice parcial único |
| Edição × aplicar | o `PUT` das discursivas segura a trava do artefato; o `aplicar` chega depois e aplica o novo; na ordem inversa, o `PUT` recebe `CONFLITO` | conferir a aplicação antes da trava |
| Reabrir duas vezes | dois `reabrir` da mesma resposta: uma versão 2 só, um lote novo só | sem trava na reabertura |

## 4. A IA não chega ao texto (§7b)

| Cenário | Camada | Mutação |
|---|---|---|
| Guarda estática: importar `respostaDiscursiva` num arquivo de `packages/core/src/ia/` (arquivo temporário do teste) faz a guarda falhar | unidade, `tools/guardas/discursiva-fora-da-ia.test.ts` | tirar a pasta da lista |
| Ponta a ponta com o adaptador falso: a sentinela escrita pelo aluno não está em nenhuma `execucao_agente.entrada`, no log capturado, no `apresentado` nem no relatório do lote, depois de encerrar, corrigir, aprovar, rodar o Tutor numa objetiva e o Assistente na turma | integração | mandar a resposta ao relatório do lote |
| `correcao_discursiva` sem `corrigida_por`, ou com um aluno no lugar, é recusada pelo banco | integração (`mvp-tables.int.test.ts` de precedente) | tirar o gatilho da equipe |

## 5. Dado pessoal

| Cenário | Camada |
|---|---|
| Arquivo do titular, versão do aluno e da coordenação: traz o texto, os níveis e a devolutiva aprovados, sem `corrigida_por`, e não traz a versão pendente | integração, `apps/api/test/arquivo-do-titular.int.test.ts` |
| Expurgo e eliminação: as duas tabelas somem com a tentativa | integração, `apps/worker/test/expurgo.int.test.ts`, `apps/api/test/ciclo-de-vida.int.test.ts` |
| Log: gravar e corrigir não escrevem texto nem devolutiva (a sentinela não está no log capturado) | integração |
| O espelho do texto some do `sessionStorage` ao confirmar | unidade, `apps/web/src/api/espelho-da-fila.test.ts` |

## 6. Telas e textos

O texto exato mora no `docs/interface.md`, seção "Discursiva e redação" (a tarefa do editor a escreve). Estados que cada tela
mostra: carregando, vazio, erro e com dado (regra 50, item 5); a 360 px e a 1366 × 768, com foco visível e rótulo em todo campo.

| Tela | O que a foto mostra |
|---|---|
| Editor | rubrica com 5 critérios e 6 níveis; erro de nível sem nome; só leitura depois de aplicar, com a frase do porquê |
| Aplicar | os dois interruptores só com discursiva; o papel desligado com a frase |
| Aluno | contador, "Salvando…", "Resposta salva", o aviso de texto não salvo, a rubrica recolhida e aberta, a redação com texto motivador |
| Corrigir | "Resposta 7", "7 de 32", em branco, a rubrica com os rádios, "Salvar e ir para a próxima"; revelado, com o nome |
| Aprovar | "Faltam N discursivas" junto do botão travado; depois, "Corrigir de novo" |
| Resultado | texto, níveis marcados, devolutiva assinada; nenhum total |
