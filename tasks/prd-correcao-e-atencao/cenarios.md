# Cenários — Correção e atenção (F6d: a correção)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba. Os nomes de arquivo são os
> prováveis; a tarefa fixa o caminho. Precedentes: `apps/api/src/atividade/correcao/correcao.int.test.ts` (o lote, a
> marca de leitura, os destaques, a aprovação, o diagnóstico do aluno), `apps/api/test/atividade.fixture.ts`
> (`criarAtividade` com `conteudoDeTeste(…, gabarito)`, `aplicarAtividade`, `responderProva`, `encerrarAtividade`,
> `aprovarOLote`), `packages/core/src/atividade/correcao-de-objetiva.test.ts` (os destaques, função pura),
> `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`, `WriteBlockTrigger`; uso em `segunda-chamada.int.test.ts`) e
> `apps/api/test/arquivo-do-titular.int.test.ts`. Nenhum teste dorme.

## 1. Por RF

| RF | Cenário | Camada e arquivo | Mutação que o derruba |
|---|---|---|---|
| RF1 | Aluno que erra só as questões que 9 de 10 colegas acertaram, com respostas variadas: nenhum destaque | unidade, `correcao-de-objetiva.test.ts` | devolver `errouOndeATurmaAcertou` ao `padrao_de_erro` |
| RF1 | A mesma alternativa em 4 respondidas, com erro: `padrao_de_erro`; em branco: `em_branco`; 40 pontos abaixo do histórico aprovado (≥ 5 questões): `fora_do_historico`; 39 pontos: nada | unidade | trocar o `>=` por `>` na distância |
| RF1 | `porQuestao[].quaseTodosAcertaram`: 9 de 10 corrigidos acertaram, sim; 8 de 10, não; 4 de 4, não (menos de 5 corrigidos) | unidade, `lote.test.ts` | tirar o mínimo de corrigidos |
| RF1 | O `apresentado` gravado na validação traz `quaseTodosAcertaram` igual ao que `GET …/correcao` mostrou | integração, `correcao.int.test.ts` | montar o `apresentado` por outra função |
| RF2 | Lote **aprovado**, gabarito da questão 2 corrigido de B para C: nasce um lote pendente com `substitui_id`; o aluno continua lendo o diagnóstico e o gabarito anteriores (`meu-diagnostico`, desempenho, memória do Tutor) até a aprovação | integração, `gabarito.int.test.ts` | o aluno ler o gabarito efetivo em vez do `gabaritoDoLote` |
| RF2 | Aprovar o recorrigido: o anterior passa a `substituida`, o novo a `aprovada`, **duas** linhas em `validacao_do_lote`, auditoria `lote.aprovado` com `substituiu`; o aluno lê o novo | integração | não mudar o anterior (o índice de um aprovado recusa) |
| RF2 | Lote **pendente**, gabarito corrigido: o mesmo lote, recalculado (correções trocadas, `gabarito` novo); a leitura anterior não aprova mais (`CONFLITO`) | integração | recalcular sem trocar o `gabarito` do lote |
| RF2 | O `recorrecao` do lote novo lista a questão (B → C) e os alunos cujos acertos mudaram, com antes e agora; quem não mudou não aparece | integração | comparar com o lote errado |
| RF2 | Atividade aplicada em 7A e 7B (encerradas, com lote) e em 7C (aberta): corrigir em 7A recorrige 7A e 7B; 7C, ao encerrar, já corrige com o gabarito novo | integração | recorrigir só a aplicação do `:id` |
| RF2 | Segunda chamada da mesma atividade: recorrigida junto | integração | filtrar a aplicação original só |
| RF2 | Função suspensa: o gabarito grava, as contestações viram aceitas, nenhum lote muda (`esperando_a_funcao`); retomada, `encerrar` ("Corrigir de novo") recorrige | integração | conferir a suspensão antes de gravar o gabarito |
| RF2 | O encerrar repetido com o lote vigente no gabarito efetivo não escreve nada (nenhuma correção nem lote novo) | integração | comparar o gabarito do lote com o do artefato |
| RF2 | Rejeitar o recorrigido: o aprovado anterior continua valendo; `encerrar` cria outro recorrigido | integração | apagar o anterior na rejeição |
| RF2 | O histórico do `fora_do_historico` no recorrigido não conta o lote aprovado da mesma aplicação | integração | tirar a exclusão da aplicação |
| RF2 | Corrigir para a alternativa que já é a efetiva: `ENTRADA_INVALIDA`, nada gravado | integração | aceitar e gravar a linha |
| RF2 | Lote de antes da F6d (`gabarito` nulo) lê o gabarito do artefato | integração | ler o efetivo |
| RF2 | O PDF do artefato traz o gabarito efetivo | unidade, `pdf-do-artefato.test.ts` | ler o gabarito do conteúdo |
| RF2 | As contagens da governança somam aprovada e substituída como aprovadas por pessoa | integração, `governanca.int.test.ts` | contar só `aprovada` |
| RF3 | Aluno com resultado aprovado contesta a questão 3 com `nenhuma_certa`: 201; a segunda, na mesma questão, com outro motivo: `JA_CONTESTADA`, e uma linha só | integração, `contestacao.int.test.ts` | trocar o `on conflict do nothing` por upsert |
| RF3 | Corpo com texto livre (qualquer chave a mais) ou motivo fora da lista: `ENTRADA_INVALIDA` | unidade, `packages/shared` | schema sem `.strict()` |
| RF3 | Lote pendente, rejeitado ou sem lote; questão 9 numa atividade de 8: `NAO_ENCONTRADO` e `ENTRADA_INVALIDA`, sem linha | integração | contestar sem o lote aprovado |
| RF3 | Ano letivo virado: a contestação do ano anterior é `NAO_ENCONTRADO` | integração | tirar o ano em curso do alcance |
| RF3 | 31ª contestação no minuto: 429 (`rl:contestacao`), e a de outra rota não conta no balde | integração | balde compartilhado |
| RF4 | O professor lista as contestações da aplicação, com nome, questão, motivo e estado; recusa com justificativa de 8 a 500; o aluno lê o estado e a justificativa em `meu-diagnostico`, sem quem decidiu | integração | devolver `decidida_por` ao aluno |
| RF4 | Recusar sem justificativa, ou com 7 caracteres: `ENTRADA_INVALIDA` | unidade e integração | aceitar vazia |
| RF4 | Corrigir o gabarito da questão 3 aceita as abertas dela **em todas as aplicações** do artefato, com `gabarito_corrigido_id`; as recusadas e as de outra questão não mudam | integração | aceitar só as da aplicação do `:id` |
| RF4 | A justificativa não aparece em log nem em auditoria | integração (auditoria) e `guardas/log-sem-conteudo-montado` | gravar a justificativa no `depois` |
| RF5 | As etapas 2 a 6 da AIA preenchidas ou marcadas "depende de advogado"; a etapa 5 diz o que se sabe do `blur` no ChromeOS | revisão, `conformidade-reviewer` | — |

## 2. Isolamento e alcance

| Cenário | Camada | Mutação |
|---|---|---|
| Professor da escola B, com o id da aplicação de A: `NAO_ENCONTRADO` em `GET`/`POST …/gabarito`, `GET …/contestacoes`; `POST /v1/contestacoes/:id/recusar` com o id de A, idem; nada gravado em A | integração, `gabarito.int.test.ts`, `contestacao.int.test.ts` | tirar o `escola_id` do repository |
| Professor da escola A sem vínculo na turma, ou com vínculo em outra disciplina: o mesmo `NAO_ENCONTRADO` | integração | conferir só o papel |
| Aluno de outra turma, de outra escola, transferido (vínculo encerrado) e o que não fez a atividade: `NAO_ENCONTRADO` ao contestar | integração | conferir só a tentativa |
| Repository novo no contexto de A com o id de B (gabarito, contestação): vazio | integração | `requireEscolaId` trocado por parâmetro |
| A recorreção da atividade de A não toca lote nenhum de B, mesmo com B aberta em paralelo | integração | listar aplicações sem a escola |
| Coordenação e rede: `nunca` nas ações novas da matriz | unidade, `packages/shared/src/permissao/matriz.test.ts` | — |
| Arquivo do titular: a contestação nas versões `completa` e `coordenacao`, sem `decidida_por`; o gabarito corrigido no arquivo do professor, sem aluno | integração, `arquivo-do-titular.int.test.ts` | tirar a tabela da versão `coordenacao` |

## 3. Corridas

| Trava | Ordem forçada | Cenário | Mutação que o deixa vermelho |
|---|---|---|---|
| Correção × encerrar | o encerrar segura a aplicação aberta (`esperarNaTrava` no `for update`); a correção do gabarito chega e espera | o lote do encerrar sai recorrigido, ou já nasce no gabarito novo: **nunca** um lote no gabarito antigo sem pendente que o substitua | a correção travar só as aplicações encerradas |
| Correção × correção (mesma atividade, questões diferentes) | a primeira segura o artefato (`for update`) | o lote final tem as duas correções no `gabarito`; dois `gabarito_corrigido` | tirar a trava do artefato (o segundo recalcula sem o primeiro) |
| Correção × aprovar | a aprovação segura o lote pendente (`lockLote`); a correção chega | a correção, depois, acha o lote aprovado no gabarito antigo e cria o recorrigido; ou, se vier antes, a aprovação responde `CONFLITO` | recalcular o pendente sem travá-lo nem reler o estado |
| Aprovar o recorrigido | — | o anterior passa a `substituida` antes de o novo virar `aprovada`; com a ordem inversa, 23505 | inverter os dois `update` |
| Dois cliques em aprovar o recorrigido | os dois na mesma trava | uma validação, uma substituição; o segundo, `ENTREGA_JA_DECIDIDA` | — (o de hoje, repetido no lote que substitui) |
| Contestar duas vezes ao mesmo tempo | `WriteBlockTrigger` no insert | uma linha; o outro, `JA_CONTESTADA` | trocar o índice único por "verifica e grava" |
| Recusar × corrigir o gabarito da questão | a recusa segura a contestação | a correção acha a recusada e não a aceita; o inverso: a recusa responde `CONTESTACAO_JA_DECIDIDA` | `update` sem `where estado = 'aberta'` |
| Rejeitar × corrigir de novo | a rejeição segura o lote | a correção depois cria outro recorrigido; o aprovado anterior fica | — |

A ordem das travas é sempre a mesma: artefato, aplicações por id, lote pendente, lote aprovado.

## 4. Textos, estados e acessibilidade

- **Aprovar, relatório por questão:** a marca "Quase todos acertaram" em texto, sem cor só; nenhuma linha de aluno
  ganha marca por ela.
- **Corrigir o gabarito** (diálogo, ação oficial): a questão, o gabarito de agora e o novo; "A atividade foi aplicada
  em 7A, 7B e 7C. Cada turma volta a 'para revisar', e o resultado anterior vale até você aprovar de novo."; as
  contestações abertas da questão que serão aceitas; "Corrigir o gabarito" e "Cancelar". Com a função suspensa: "O
  gabarito fica corrigido, e a correção espera a função voltar."
- **Lote recorrigido**, no alto: "Gabarito corrigido: questão 2, de B para C (Ana, 01/12, 10h40)"; "N alunos mudaram",
  com antes e agora; "O resultado anterior vale até você aprovar."
- **Contestações**, por questão: o motivo em texto; "Aceitar" (abre o diálogo acima) e "Recusar" (justificativa
  obrigatória, com o aviso "Escreva sobre a questão, não sobre o aluno"). Sem contestação: nada.
- **Atividades da turma:** "Correção para revisar" no recorrigido; "N contestações abertas".
- **Aluno, resultado:** "Contestar esta questão" por questão, os três motivos, o efeito antes de enviar ("Quem dá a
  aula vai ver a sua contestação e responder aqui."); depois, "Contestação enviada", "Aceita: o gabarito foi corrigido"
  ou "Recusada" com a justificativa. Nenhum campo de texto. "Como estou indo" troca o "Fale com quem dá a aula" por
  "Achou uma questão corrigida errado? Conteste no resultado da atividade."
- **Galeria e textos desmentidos:** os da Tech Spec §9, cada um trocado na tarefa da sua tela, com o teste que lê o
  texto novo.
- Teclado em todo diálogo, foco devolvido a quem abriu, `aria-live="polite"` no resultado de enviar; 360 px com a folha
  de baixo; alvo de toque de 44 px pela peça (`docs/interface.md` 10.2).

## 4b. E2E

| Fluxo | Arquivo provável | Perfis |
|---|---|---|
| A professora aprova o lote, corrige o gabarito de uma questão, vê o que mudou e reaprova | `e2e/professor-gabarito.spec.ts` | `chromebook`, `celular`, axe |
| O aluno contesta uma questão, a professora recusa com justificativa, e o aluno lê | `e2e/aluno-contestacao.spec.ts` | `chromebook`, `celular`, axe |
