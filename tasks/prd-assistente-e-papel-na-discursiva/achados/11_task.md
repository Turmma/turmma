# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-15 00:57:04 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nem migration nova. O diff não mexe em `apps/api` nem no schema de `packages/core`. A única escrita em tabela de domínio é a do seed do e2e (`e2e/support/atividade-db.ts`). O insert em `artefato` grava `escola_id` e `ano_letivo_id`, e a turma e a disciplina são buscadas com `escola_id = $1`.
Queries verificadas: nenhuma query nova no servidor. Os pedidos novos da tela usam rotas que já existiam e que tiram a escola do token. São eles: `GET …/papel/discursivas.pdf`, que vai sem parâmetro; `marcarPresenca`, que é o `PUT …/respostas` com `marcas: []`; a reimpressão de quem não tem folha; e o `DELETE` do desfazer. Nenhum desses pedidos leva `escolaId` no corpo, na rota ou na query. Em "No papel", o pedido de aplicar só deixa de levar `correcaoCega`. O `MODO_INVALIDO` saiu de `error-code.ts`, `messages.ts` e `domain.exception.ts`, e o código-fonte em `apps`, `packages`, `e2e` e `tools` não cita mais esse código. Sobra a menção em `packages/shared/dist`, que é saída de build.
Teste de isolamento: não se aplica a esta tarefa, porque ela não cria repository, query nem endpoint. As rotas que a tela passou a chamar vieram das tarefas 5.0 e 6.0 e foram auditadas nelas.
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:21`: o texto de erro da presença não distingue prova de outra escola de prova inexistente, e isso está certo. Só que a tela trata apenas o `NAO_ENCONTRADO` e manda todo o resto para a frase genérica. Se a API um dia responder `403` para objeto de outra escola, a tela vai mostrar uma frase diferente e confirmar que o registro existe. Vale um teste de tela que fixe a mesma frase para os dois códigos, ou um comentário dizendo que só o `404` é esperado ali.
- `packages/shared/dist/errors/error-code.d.ts:184` ainda traz o `MODO_INVALIDO`. É artefato de build. Confirme que `dist` não está versionado, ou recompile para não sobrar o código morto.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 00:57:11 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo e nenhuma migration. A tela passa a mostrar a situação de presença ("Presente" ou "Sem presença marcada") e "Discursivas: N de M lançadas" por aluno. Os dois saem de campos que a API já devolvia em `FolhasResponse` (`situacao`, `discursivas.lancadas` e `discursivas.total`). "Marcar presente" grava a tentativa que já existia, pelo `PUT …/respostas` com `marcas: []`, que vem da 6.0. "Desfazer" usa o `DELETE` de sempre.

Fora da tabela de dados do `docs/lgpd.md`: nada.

Autorização por objeto: ok. A tarefa só mexe no web e não cria rota. As chamadas são todas rotas que já existiam e que são escopadas no servidor pela escola e pela aplicação do token: `GET …/papel/discursivas.pdf` (da 5.0), `PUT` e `DELETE …/respostas`, `POST` de reimpressão e `GET` do artefato. Com outra escola ou outra aplicação, a presença recusada continua respondendo 404. A tela trata esse 404 como "a prova pode ter sido encerrada" (`apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts`, `textoDoErroDaPresenca`) e não distingue "não existe" de "não é sua". O PDF das discursivas é baixado pela sessão, nunca por link, e é uma cópia só, sem nome de aluno (`apps/web/src/areas/professor/prova-no-papel/api.ts`, `baixarAsDiscursivas`).

Logs: limpos. Nenhuma linha adicionada tem `console`, `logger` nem `localStorage` ou `sessionStorage`.

Auditoria: presente onde a regra pede. Marcar ou desfazer presença não muda nota, permissão nem aprovação de saída de IA. Quem faz isso é a professora da turma, e a coordenação não lê aluno por esse caminho.

Envio externo: nenhum. Não há chamada de IA. O painel diz expressamente que o Assistente não corrige a discursiva (D55).

Seed/fixture: sintético. `e2e/support/atividade-db.ts` gera discursiva com enunciado e rubrica de mentira. Os testes usam "Ana Souza", "Caio Rocha", "Bia Lima" e "Aluno 1", e as fotos mostram "Aluno Sintético Caio 64d088f8" e "Colégio sintético da vitrine cheia".

Fotos: o que aparece de pessoa é o nome do aluno, mostrado só à professora da turma, no painel da aplicação dela. Isso vale para `cheia-painel-so-discursiva-aberta--computador.png` e `cheia-painel-so-discursiva-encerrada--computador.png`, e o nome sai de `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx` (`LinhaDaFolha`). Nenhuma foto mostra matrícula, código da folha, resposta ou nota. As contagens são agregadas ("1 presente · 4 sem presença marcada"), e o diálogo de aplicar (`cheia-aplicar-*`, `vazia-aplicar-*`) não mostra dado de aluno nenhum.

Pergunta de fechamento: a tarefa não cria dado novo. A presença é a tentativa que já existia e que o arquivo do titular (D85, da 6.0) cobre, e não houve envio para fora. Hoje o código ainda responde à pergunta.

Bloqueantes: nenhum.

Recomendações:
- O "Desfazer" mexe numa tentativa com escrita, e o efeito dele só aparece no texto da confirmação ("sem presença não há discursiva a lançar"). Vale conferir, na tarefa 12.0 (a de lançar), se desfazer a presença de quem já tem nível lançado apaga esses níveis. Se apagar, a ação deveria ser registrada em auditoria como alteração de correção.
- Na prova encerrada só de discursivas, "Imprimir as discursivas" continua como botão principal (`cheia-painel-so-discursiva-encerrada--computador.png`). Não é questão de privacidade; fica registrado para o `frontend-reviewer`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 00:57:46 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx:585: a tela decide se chama a reimpressão antes do PUT olhando `aluno.situacao`, que pode estar desatualizada (lista lida pela consulta periódica). Se outra aba já criou a folha, a reimpressão troca o código sem precisar. O dado não se perde: a tentativa é por aplicação e aluno, o PUT com `marcas: []` grava "repetida" e o servidor serializa com `for update` na folha ativa. Mas sobra uma troca de código e, se a reimpressão for auditada, um registro a mais. A correção cabe no servidor: o PUT da prova sem objetiva cria a primeira folha. Ou a tela só reimprime depois de receber `404 FOLHA_NAO_E_DESTA_PROVA`.
- apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx:588-592: cada "Marcar presente" invalida a lista das folhas e também a lista das atividades da turma. Com 45 alunos marcados em seguida, são cerca de 90 leituras somadas à consulta periódica do painel. Só o professor faz isso, então a carga é baixa, mas a releitura da lista de atividades pode ser agrupada (debounce) ou ficar para quando a confirmação de encerrar abrir.
- `MODO_INVALIDO` ainda aparece em `packages/shared/dist` e `packages/core/dist`. São artefatos de build: confirmar que estão no `.gitignore` e que o build da esteira os refaz, para o `grep` vazio da tarefa valer também no pacote publicado.
```

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 00:58:04 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta tarefa. A diff só mexe na tela, em textos e no seed do e2e. O seed (`e2e/support/atividade-db.ts:47-63`) acrescenta discursivas com rubrica ao `artefato` e não grava `Nota`, correção nem nível. "Marcar presente" (`apps/web/src/areas/professor/prova-no-papel/api.ts`, `marcarPresenca`) é o lançamento à mão com `marcas: []`, feito pela professora. Ele só registra que o aluno fez a prova (a tentativa) e não gera nota. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A presença é marcada pela professora, botão por botão. Quem não foi marcado apenas "entra na segunda chamada, se você abrir": nada é decidido sozinho.

Aprovação registrada: ok. Os textos da prova sem objetiva dizem que a correção é da professora e que os alunos só veem o resultado depois da aprovação. É o caso de `EFEITO_DE_ENCERRAR_NO_PAPEL_SEM_OBJETIVA` e `TEXTO_DAS_DISCURSIVAS_ESPERANDO` (`aprovar.ts`, `AtividadesDaTurma.tsx`). O "Desfazer" da presença pede confirmação antes. Não há saída de IA nova nesta tarefa.

Supervisão do tutor: ok. O Tutor não foi tocado. As fotos mostram só a frase de antes, "o Tutor fica pausado para a turma durante a prova".

Autonomia declarada e visível: sim. Nada mudou nesta tarefa.

**D55 (item 8 do pedido):** nenhuma tela, campo ou texto propõe nota, conceito ou pontuação em discursiva.
- **Diálogo Aplicar:** o efeito diz que "o Assistente não corrige nem sugere nível" (`EFEITO_DE_APLICAR_NO_PAPEL_COM_DISCURSIVA` e `EFEITO_DE_APLICAR_NO_PAPEL_SEM_OBJETIVA`).
- **Painel da prova sem objetiva:** a frase do Assistente corrigindo foi trocada por "a correção das discursivas é sua" (`AtividadesDaTurma.tsx`, `textoDaAtividadeAberta` e `TEXTO_DAS_DISCURSIVAS_ESPERANDO`).
- **Botão de encerrar:** passou de "Encerrar e corrigir" para "Encerrar a prova".
- **"Discursivas: N de M lançadas":** conta níveis lançados pela professora (`painel-no-papel.ts`, `textoDasLancadas`), e os números vêm da API.
- **Fotos:** confirmam esses textos em `cheia-painel-so-discursiva-aberta--computador.png`, `cheia-painel-so-discursiva-encerrada--computador.png` e `vazia-painel-so-discursiva-aberta--computador.png`. Nenhuma delas mostra nota, conceito ou sugestão de nota.
- **Testes:** há asserção contra `VOCABULARIO_DE_NOTA` no e2e do painel e do diálogo. `AtividadesDaTurma.test.tsx` tem o bloco "a atividade sem objetiva: nada diz que o Assistente corrige…".
- **Código morto:** `MODO_INVALIDO` e a frase antiga saíram (`grep` vazio em `apps`, `packages`, `e2e` e `docs/interface.md`).

**Supervisão não é vigilância e medir o professor (itens 7 e 9):** presença numa prova presencial é um fato que a professora lança, não monitoramento. Não há métrica de professor, ranking nem nada que a coordenação veja.

Bloqueantes: nenhum.

Recomendações:
1. **"Correção para revisar" na prova só de discursivas, encerrada e sem nada lançado.** Aparece em `cheia-painel-so-discursiva-encerrada--computador.png` e `--celular.png`. O selo vem de `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:46` e o botão "Revisar a correção" de `AtividadesDaTurma.tsx:353` (e `AplicacaoDoArtefato.tsx:441`). Com "Discursivas: 0 de 2 lançadas", "revisar a correção" dá a entender que já existe uma correção pronta para conferir, o que lembra pré-correção. A frase logo abaixo desfaz o engano ("A correção das discursivas é sua"), e por isso não bloqueia. Para `questoes === 0`, vale considerar "Discursivas para lançar" e "Lançar as discursivas". Os rótulos são anteriores a esta tarefa e valem também na online sem objetiva: decisão de texto para a 12.0 ou para a retro.
2. **O efeito "o Assistente não corrige nem sugere nível" fica no alto do diálogo Aplicar** e não aparece em nenhuma das fotos, que mostram o trecho rolado. Não bloqueia porque os testes o cobrem. Para a próxima, vale fotografar também o topo do diálogo, porque é a frase da D55 que a professora lê antes de confirmar.

Arquivos auditados:
- apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
- apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
- apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx
- apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx
- apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
- apps/web/src/areas/professor/prova-no-papel/api.ts
- e2e/support/atividade-db.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-15 00:58:41 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As três subtarefas foram feitas:
- **Aplicar:** "No papel" fica liberado com discursiva, a correção cega sai e a tela diz por quê, e o interruptor da rubrica passa a falar da folha.
- **Prova no papel:** tem "Imprimir as discursivas", "Marcar presente" e "Desfazer" na prova sem objetiva, e "Discursivas: N de M lançadas" na encerrada.
- **Leitores:** nenhum diz "0 de 0".

O `MODO_INVALIDO` saiu do código de erro, da mensagem e do status. O `grep` só o acha nos `dist/` de build, que não contam. As três divergências do `11_task.md` estão na Tech Spec (§5, item 4) e no `cenarios.md` §6. Nada da tela de lançar (12.0) entrou.

As fotos batem com o RF e a spec, com o vocabulário do glossário:
- O diálogo só discursiva vem sem "Versões" nem embaralhar e cabe a 1366 × 768.
- O painel da mista põe "Imprimir as discursivas" depois de "Ler folhas".
- A só discursiva aberta mostra "1 presente · 4 sem presença marcada", coerente com "1 de 5 alunos presentes" na lista.
- A encerrada mostra "Discursivas: 0 de 2 lançadas" só em quem esteve presente.
- O rodapé diz "Encerrar a prova".

Recomendações:
1. **Escolha de embaralhar invisível vai no pedido.** Em `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:236` o embaralhar fica escondido na prova no papel sem objetiva, mas `conferirAProvaNoPapel` (`prova-online.ts:254`) continua mandando `formulario.embaralhar`. Quem marcou "Embaralhar questões" em "No computador" e depois trocou para "No papel" manda `embaralhar: { questoes: true }` para uma prova sem caderno, uma escolha que ela não vê. Com `versoes: 1` a API aceita, então não quebra nada. Mesmo assim o pedido sem caderno deveria levar `{ questoes: false, alternativas: false }`.
2. **Selo e contagem discordam no caso `lida`.** Em `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:64` o `SELO_DA_PRESENCA.lida` diz "Presente" e `PresencaDaLinha.tsx:58` trata `lida` como presente, mas `textoDasPresencas` (`painel-no-papel.ts:68`) só soma `manuais`. Hoje isso não acontece, porque a prova sem objetiva não tem folha lida. Mas a regra fica dita de dois jeitos: ou somar `lidas + manuais`, ou tirar `lida` do selo e da linha.
3. **Ordem dos pedidos decidida na tela.** Em `apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx:31`, no "Marcar presente" de quem entrou depois, a tela chama a reimpressão e só depois grava a presença. A divergência está registrada, mas a ordem fica no cliente: se o segundo pedido falha, a folha já nasceu. É inofensivo, porque na nova tentativa a situação já é `falta`. Vale lembrar dela se a API um dia ganhar a presença de quem não tem folha.
4. **"Como testar" desatualizado.** A seção do `11_task.md` ainda cita os e2e antigos pelo número da linha (52, 72, 133). Esses números mudaram com os casos novos, então vale citar pelo nome do caso.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-15 00:58:42 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Tela vista: sim (23 fotos lidas, cheia e vazia). Li as 14 entregues e 9 minhas, com o diálogo "Encerrar a prova", o "Desfazer a presença", o topo do "Aplicar à turma" e as linhas com "Marcar presente".

Estados:
- Ok nas telas desta tarefa. Com dado e vazio foram vistos na foto; o vazio convida: "Imprima as discursivas e, depois da prova, marque quem esteve presente."
- Carregando e erro conferidos só pelo código. O erro da presença fica na linha do aluno. A falha ao ler o artefato diz o que houve e oferece "Tentar de novo". Não executei o e2e.

Acessibilidade:
- Os botões de linha levam o nome do aluno no nome acessível.
- O foco volta ao cartão depois de marcar.
- A contagem tem `role="status"` e os erros têm `role="alert"`.
- Trocar "Marcar" por "Desfazer" cria um botão novo, então um segundo Enter não desfaz o que acabou de gravar.

Chromebook fraco:
- Sem objetiva, o painel não faz leitura extra.
- Com objetiva, há uma leitura a mais do artefato, sem entrar na releitura de 15 s.
- Nenhuma tela rola a 1366 × 768.
- Não medi com rede ou CPU limitadas.

Celular:
- A 360 px não há rolagem horizontal nem texto cortado.
- "Marcar presente" e a ação principal têm pelo menos 44 px; "Desfazer" é o botão compacto, de 36 px.
- A faixa abaixo de 800 px nas fotos do painel é efeito da captura de página inteira, não defeito.

Ação oficial protegida: sim
- "Aplicar à turma" mostra atividade, turma, questões, rubrica, correção e o efeito.
- "Encerrar a prova" mostra os presentes e quantos ficam sem presença.
- "Desfazer a presença" mostra o aluno e a prova antes de confirmar.
- Nenhum texto sem objetiva promete correção por IA.

Bloqueantes: nenhum

Recomendações (os caminhos partem de `apps/web/src/areas/professor/prova-no-papel/`):
- `painel-no-papel.ts:80`: o painel da mista mostra "0 lidas · 1 faltam" (foto `cheia-painel-mista-aberta`). Falta o singular "1 falta". O texto é anterior a esta tarefa.
- `PresencaDaLinha.tsx:86`: durante a gravação o botão mostra "Marcando…", mas o `aria-label` continua "Marcar presente: <nome>". O rótulo acessível deveria acompanhar o estado.
- `painel-no-papel.ts:61`: o selo "Sem presença marcada" quebra em duas linhas no painel a 1366 px. Não esconde nada; um texto mais curto resolveria, ajustando também `docs/interface.md`.
- No celular, os botões do rodapé do painel empilham e ocupam de 135 a 195 px dos 800, e a lista de alunos fica numa área pequena. O padrão vem do `Sheet`, anterior a esta tarefa.

As fotos que tirei estão em `.processo/vitrine/`. Não editei código nem cliquei em nada que gravasse dado.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-15 01:01:09 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Aplicar.** "No papel" fica liberado com discursiva. A correção cega sai, com o porquê na tela. Aparece "Imprimir a rubrica na folha das discursivas". O pedido não leva `correcaoCega`. A prova só discursiva não pede versões nem embaralhar. Quem escolheu "No papel" e voltou a "É prática" vê a correção cega de novo.
- **Painel.** "Imprimir as discursivas" aparece na prova só discursiva e na mista, e não aparece na prova só de objetivas. Enquanto o artefato é lido não há botão nem alerta. Se a leitura falha, a tela diz que não sabe e oferece "Tentar de novo".
- **Presença.** "Marcar presente" e "Desfazer" funcionam. Quem entrou depois ganha a folha antes da presença. O `404` depois de encerrar deixa o erro na linha do aluno.
- **Encerrada.** Cada aluno do lote mostra "Discursivas: N de M lançadas", com singular e plural, e quem faltou não mostra nada.
- **Leitores.** Nenhum diz "0 de 0". O encerramento, a lista, o texto da prova aberta e o da correção esperando contam presentes e não prometem correção do Assistente.
- **Textos desmentidos.** A frase antiga e o `MODO_INVALIDO` saíram.
- **Erros.** `PDF_OCUPADO` mostra a frase do usuário.
- **Recomeço.** A outra prova não herda "Marcando…" nem o erro que chega atrasado.
- **Concorrência.** O clique duplo em "Marcar presente" manda um pedido só. Os dois PDFs nunca saem ao mesmo tempo, porque a vaga é uma só por usuário (contexto da 5.0).
- **Tela.** 45 alunos, 1366 × 768, 360 px, alvos de 44 px, `VOCABULARIO_DE_NOTA`.
- **Isolamento.** Não se aplica: a tarefa só mexe em tela e usa rotas que já existem.

**Cobertos:** todos os itens acima, menos a concorrência entre os dois PDFs na prova mista. Cada linha da tabela tem o seu teste, citado pelo nome, e conferi que todos existem. Rodei 38 arquivos (714 casos) e todos passaram.
- O clique duplo é testado de verdade: dois `click()` no mesmo `act`, antes de o botão se desligar, e o teste confere que saiu um `PUT` só, com `{ marcas: [], substituir: false }`. O e2e faz o mesmo com `dblclick` contra a API real.
- O `grep` por `MODO_INVALIDO`, pela frase antiga e por `TEXTO_DO_PAPEL_COM_DISCURSIVA` em `apps`, `packages`, `e2e` e `docs/interface.md` só acha `packages/shared/dist/*.d.ts`, que é artefato de build.
- Não há `.skip` nem teste comentado. Não há IA envolvida.
- As mutações batem com o diff. Os três termos sem bloco têm o motivo escrito e conferem.

**Bloqueantes:**
1. **A vaga única dos dois PDFs na prova mista não tem teste.** O contexto da tarefa (item "Da 5.0") avisa que, se "Imprimir cadernos" e "Imprimir as discursivas" saírem juntos, o segundo volta `429 PDF_OCUPADO`.
   - **O que está no código:** a proteção é a mutação `pdf` compartilhada e o `impressao.ocupado` lido pelos dois botões (`apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts:31` e `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx:313` e `:321`).
   - **O que os testes provam:** o caso citado, `PresencaNoPapel.test.tsx › "Imprimir as discursivas" baixa o PDF delas, um por vez…` (`apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx:190`), roda na prova só discursiva, que tem um botão só. Ele prova que o botão das discursivas se desliga durante o próprio download, não que um PDF trava o outro.
   - **Os outros testes também não chegam lá:** os de "Imprimir cadernos" em `PainelNoPapel.test.tsx` usam `redeDoPainel()` com um artefato sem discursiva, então o botão das discursivas nem existe neles. O e2e da mista (`e2e/professor-painel-no-papel.spec.ts`, "com objetiva e discursiva…") só baixa as discursivas.
   - **O risco:** separar `pdf` em duas mutações, uma por documento, deixa todos os testes verdes e traz o 429 de volta.
   - **Correção exigida:** um caso em `PresencaNoPapel.test.tsx` com `MISTA` e o artefato com discursiva. O caso segura `cadernos.pdf` (`rede.segurar()` ou uma promessa presa) e afirma que "Imprimir as discursivas" está desligado. Depois segura `discursivas.pdf` e afirma que "Imprimir cadernos" está desligado. Por fim confere que só saiu um GET de PDF enquanto o primeiro estava no ar. Esse teste também precisa de um bloco de mutação: as duas mutações separadas, ou `disabled={impressao.ocupado}` trocado por `disabled={impressao.pdf.isPending && impressao.pdf.variables?.documento === 'discursivas'}` em `ImprimirAsDiscursivas`.

**Recomendações:**
- **Embaralhar herdado no pedido.** Na prova só discursiva, quem marca "Embaralhar questões" em "No computador" e depois escolhe "No papel" manda `embaralhar: { questoes: true }` num campo que não vê mais (`apps/web/src/areas/professor/atividades/prova-online.ts:254`, com o grupo escondido em `AplicacaoDoArtefato.tsx` pelo `semCaderno`). Hoje a API aceita, porque a prova tem uma versão só. Vale mandar `embaralhar` falso quando não há caderno, e testar esse caminho, porque o e2e só testa partindo dos padrões.
- **Asserção de "0 de 0" que não testa nada.** A nova linha `expect(screen.queryByText(/0 de 0/)).toBeNull()` em `apps/web/src/areas/aluno/Atividade.test.tsx:1000` roda com uma resposta sem contagem nenhuma, e o `ProvaNoPapel.tsx` só lê `titulo` e `janela`: ela não falha em caso algum. Para provar alguma coisa, ela precisa de uma resposta de prova só discursiva. O `cenarios.md` §6 também pedia "Prova no papel · 2 discursivas" na porta do aluno, e esse texto não foi coberto nem declarado como divergência.
- **Homônimos no "Marcar presente".** Falta o caso de dois alunos com o mesmo nome: o `PUT` tem de ir ao aluno clicado, com "(1 de 2)" no `aria-label`. A reimpressão já tem esse caso, a presença não.
- **Alvo do "Desfazer".** O botão "Desfazer" da presença usa `tamanho="compacto"` (`PresencaDaLinha.tsx:80`), e o e2e só mede o alvo de 44 px do "Marcar presente". Fica com o `frontend-reviewer` decidir se ele é ação principal da linha.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-15 01:40:41 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

O diff desta rodada fecha os pontos que a rodada anterior deixou abertos:
- **Embaralhar na prova só discursiva no papel.** O campo some da tela e o pedido não o leva mais (`prova-online.ts:248`). O teste marca as duas opções em "No computador" antes e confere que o pedido sai com as duas falsas.
- **Contagem de presentes.** Agora soma `lidas + manuais`, coerente com o selo da linha. A API conta as duas situações em separado (`prova-no-papel.service.ts:86`), então nada é contado duas vezes.
- **Nome do botão no leitor de tela.** Enquanto grava, o nome acessível passa a "Marcando…: <nome>". O e2e foi ajustado para esse nome, e nenhum outro localizador usa o nome antigo com o pedido no ar.
- **Testes novos.** Um prova que os dois PDFs usam a mesma vaga. Outro prova que, com duas alunas de mesmo nome, a presença vai para a que foi clicada. Os dois estão na tabela da tarefa, e cada mudança nova tem a sua mutação.
- **Fotos.** Mostram o que o RF e a §9 descrevem, com os nomes do glossário. A mista diz "0 lidas · 1 falta" e tem "Imprimir as discursivas" ao lado dos cadernos. A só discursiva não tem caderno, leitura nem versões, diz "1 presente · 4 sem presença marcada" e, encerrada, "Discursivas: 0 de 2 lançadas". Nenhum texto promete correção da IA.

Recomendações:
- **Contagem ainda no plural com 1 lida.** O singular de "falta" entrou, mas "lidas" não. A tela mostra "1 lidas · 1 falta", e o teste fixa essa frase (`apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:82`, `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx:495`). Vale corrigir o singular de "lida" junto e registrar em `docs/interface.md`.
- **Celular, só discursiva aberta, escola cheia.** Na foto (`cheia-painel-so-discursiva-aberta--celular.png`) o rodapé da folha de baixo corta a seção "Prova no papel", e aparece uma faixa branca com um elemento pela metade embaixo. Quem confirma se isso é defeito é o `frontend-reviewer`; fica registrado aqui para a validação.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-15 01:40:41 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma nova nem alterada nesta rodada. O diff `.processo/ordens/11_task-r2.diff` não traz migration, schema nem tabela.

Queries verificadas: nenhuma nova nem alterada. O diff não mexe em repository, service da API nem endpoint. Tudo o que mudou fica no `apps/web`, no e2e, nos docs e no documento da tarefa:
- `apps/web/src/areas/professor/atividades/prova-online.ts`: o pedido "No papel" sem objetiva passa a mandar `embaralhar` zerado. O pedido continua sem `escolaId` e sem `anoLetivoId`.
- `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts`: muda o texto das contagens (singular e plural, e a folha lida passa a contar como presente). Os números continuam vindo de `contagens` da API.
- `apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx`: muda só o `aria-label`.
- O `PUT` da presença continua indo pelo id do aluno que foi clicado. O teste novo "duas alunas com o mesmo nome" confirma isso.
- Não há `escolaId` vindo do cliente em `api.ts` nem em `prova-online.ts`.

Teste de isolamento: presente e efetivo. O da 1ª rodada não foi tocado, e esta rodada não cria escopo novo que precise de teste.

Mensagem de erro: o tratamento continua só com o `404`, igual para a prova encerrada e para a que o professor não alcança. Não aparece nenhum `403` no cliente (`painel-no-papel.ts:182`), o que está de acordo com o item 6 da regra 10.

Bloqueantes: nenhum.

Recomendações:
- O comentário em `painel-no-papel.ts:182` diz que a API responde `404` também para a prova de outra turma ou de outra escola. Essa afirmação depende do backend, que esta rodada não tocou. Convém citar ali o teste de integração que prova isso, para o comentário não ficar sem lastro se a API mudar.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-15 01:40:42 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. As mudanças da rodada só exibem dados que já existiam: o nome do aluno na lista de presença do painel, que a professora da turma já via, e as contagens agregadas que vêm da API (`lidas`, `manuais`, `faltam`, `semFolha`).

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, DTO nem endpoint novo. O diff só mexe em frontend, testes, `docs/interface.md` e no documento da tarefa.

Autorização por objeto: ok. Nenhuma rota nova. O comentário que entrou em `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:181` confirma o que a API já fazia: aluno de outra turma ou de outra escola recebe o mesmo `404` que a prova encerrada. Por isso o frontend só trata `NAO_ENCONTRADO`, e não há `403` que denuncie que o registro existe. O teste novo das duas alunas com o mesmo nome (`PresencaNoPapel.test.tsx`, "duas alunas com o mesmo nome") prova que o `PUT` vai para a aluna clicada pelo id dela, não pelo nome.

Logs: limpos. O diff não acrescenta nenhum `console` nem logger. O `aria-label` de `apps/web/src/areas/professor/prova-no-papel/PresencaDaLinha.tsx:86` agora diz "Marcando…: <nome>" enquanto grava. O nome já estava ali antes, só aparece para a professora da turma e não sai do navegador.

Auditoria: presente. Esta rodada não traz ação nova que precise de auditoria: o "Marcar presente" e a aplicação já eram da 1ª rodada.

Envio externo: nenhum. A correção do embaralhar (`apps/web/src/areas/professor/atividades/prova-online.ts:248`) muda menos dados: uma prova sem objetiva deixa de mandar ao servidor uma opção de embaralhar que a tela tinha escondido. Não há IA envolvida.

Seed/fixture: sintético. As fotos mostram só nomes sintéticos com sufixo de id ("Aluno Sintético Caio 64d088f8", "Ana Sintética Souza", "Professora Sintética Helena 64d088f8", "Colégio sintético da vitrine cheia 07c9b4c5"). Os testes de unidade usam nomes de fixture como "Ana Souza" e "Caio Rocha".

Fotos (em `.processo/ordens/fotos/11-r2/`):
- `cheia-painel-so-discursiva-aberta--computador.png`, `cheia-painel-so-discursiva-encerrada--computador.png` e `cheia-painel-so-discursiva-aberta--celular.png`: o nome do aluno aparece só no painel da turma dela, com o selo de presença e "Discursivas: 0 de 2 lançadas". Não aparece matrícula, nota nem conteúdo de resposta.
- `cheia-painel-mista-aberta--computador.png` e `vazia-painel-so-discursiva-aberta--computador.png`: só contagens agregadas ("0 lidas · 1 falta", "0 presentes · 1 sem presença marcada").
- `cheia-aplicar-so-discursiva-topo--computador.png` e `cheia-aplicar-mista--computador.png`: o diálogo de aplicar não mostra dado de aluno. "Correção: Com o nome do aluno" descreve como o papel funciona e não expõe nenhum aluno.

Pergunta de fechamento: a rodada não muda o que o sistema guarda sobre um aluno nem para onde isso vai, então o arquivo do titular da 1ª rodada continua respondendo.

Bloqueantes: nenhum.

Recomendações:
- O sufixo "(1 de 2)" / "(2 de 2)" que separa alunas com o mesmo nome é a escolha certa para a regra 20: separa pela posição, não pela matrícula. Vale manter assim e não trocar por matrícula numa próxima rodada.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-15 01:41:13 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Tela vista: sim (18 fotos lidas, cheia e vazia)

Estados: ok. Com dado e vazio conferidos nas fotos. O vazio convida: "Imprima as discursivas e, depois da prova, marque quem esteve presente". Carregando e erro conferidos pelo código: `LoadingState` das folhas e, se não dá para saber se há discursiva, alerta com "Tentar de novo".

O diff desde a 1ª rodada, no que afeta a tela:
- **Contagens:** "1 falta" sai no singular, e a foto da mista aberta mostra "0 lidas · 1 falta". "Presentes" passa a somar lidas e marcadas à mão.
- **Embaralhar:** o que estava marcado em "No computador" não vai mais no pedido da prova só discursiva no papel. A opção não aparece nesse caso.
- **Nome acessível:** o botão de presença agora diz "Marcando…: <aluno>", igual ao texto visível. O e2e foi ajustado.

Acessibilidade: ok. O nome acessível acompanha o rótulo visível, e há teste para duas alunas com o mesmo nome. Os dois PDFs ficam desligados enquanto um é gerado, com o aviso "Gerando o PDF…" em região de status.

Chromebook fraco: o diff não muda a renderização. Nenhuma tela da lista passa de 1366 × 768, e há e2e com 45 alunos. Não rodei throttling nesta rodada.

Celular: sem rolagem horizontal nem texto cortado em 360 px. A ação principal do rodapé e "Imprimir as discursivas" têm 44 px ou mais.

As três fotos do painel no celular da escola cheia têm 914 px de altura e mostram um pedaço de cartão abaixo do rodapé. Atribuo isso à captura de página inteira: a da escola vazia, com 800 px, não mostra, e este diff não mexe no componente do painel. Não confirmei num viewport real.

Ação oficial protegida: sim. O diálogo de aplicar mostra atividade, turma, questões, rubrica e correção antes de confirmar, e diz que o Assistente não corrige nem sugere nível.

Bloqueantes: nenhum

Recomendações (nenhuma vem deste diff):
- **"Falta" na prova mista:** o topo diz "0 de 5 alunos com respostas" e a seção diz "0 lidas · 1 falta", porque os quatro sem folha não entram em "faltam". A professora pode entender que só falta um aluno. Vale somar "N sem folha" à contagem, em `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:202`.
- **Rodapé do painel a 360 px:** os botões empilhados ocupam de 135 a 200 px, e a lista de presença só aparece depois de rolar. Vale pôr as ações secundárias lado a lado ou movê-las para o corpo do painel.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-15 01:41:15 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff muda o embaralhar que vai no pedido de aplicar (`prova-online.ts:247-256`), o plural "falta/faltam", o `aria-label` que passa a dizer "Marcando…" e a contagem de presentes, que agora soma `lidas + manuais` (`painel-no-papel.ts:70-73`). "Marcar presente" continua sendo o `PUT …/respostas` com `marcas: []` feito pela professora, e não grava nota. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A presença é marcada à mão e desfeita com confirmação. Quem fica sem presença "entra na segunda chamada, se você abrir": a decisão é da professora.

Aprovação registrada: ok. A mista continua em "Encerrar e corrigir", com a correção da objetiva esperando aprovação (D33). Na encerrada só discursiva, a tela diz "Aprove antes de os alunos verem o resultado" (`cheia-painel-so-discursiva-encerrada--computador.png`).

Supervisão do tutor: ok. Nada mudou. O diálogo e o painel avisam que o Tutor fica pausado durante a prova avaliativa.

Autonomia declarada e visível: sim. Nada mudou nesta rodada, e nenhum agente foi tocado.

O que as fotos mostram sobre a regra 70:
- **D55 (discursiva e redação), no diálogo de aplicar:** a mista e a só discursiva, nas escolas cheia e vazia, dizem "o Assistente não corrige nem sugere nível" e "você lança os níveis pelo nome dele" (`cheia-aplicar-mista-topo--computador.png`, `cheia-aplicar-so-discursiva-topo--computador.png`, `vazia-aplicar-so-discursiva--computador.png`).
- **D55, nos painéis:** não aparece nota, conceito, média nem nível sugerido. A encerrada mostra só "Discursivas: 0 de 2 lançadas", que é contagem de lançamentos da professora, não avaliação.
- **Vigilância (item 7):** o painel mostra presença marcada à mão, sem tempo nem navegação. O selo "Presente" vem da situação da folha, sem inferir nada.
- **Professor (itens 8 e 9):** nada desta tarefa chega à coordenação.

Bloqueantes: nenhum.

Recomendações:
- Na prova só discursiva encerrada, o selo "Correção para revisar" (`apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:46`) e o botão "Revisar a correção" (`AtividadesDaTurma.tsx:353`) podem dar a entender que já existe uma correção pronta a ser conferida, quando é a professora quem corrige do zero. Fotos: `cheia-painel-so-discursiva-encerrada--computador.png` e `--celular.png`. O texto da seção ("A correção das discursivas é sua") desfaz a dúvida, então não bloqueia. Para a prova sem objetiva, sugiro algo como "Discursivas para corrigir" e "Corrigir as discursivas". O trecho não mudou nesta rodada e já estava na 1ª. Fica para a 12.0, que é a tela de lançar.

Arquivos lidos nesta rodada:
- `.processo/ordens/11_task-r2.diff`
- `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`
- `.processo/ordens/fotos/11-r2/` (10 das 18 fotos)

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 01:41:55 · `tasks/prd-assistente-e-papel-na-discursiva/11_task.md`

VEREDITO: APROVADO

Cenários exigidos (a correção da 1ª rodada):
- Na prova mista, com o PDF dos cadernos ainda baixando, "Imprimir as discursivas" fica desligado.
- O contrário também vale: com o PDF das discursivas baixando, "Imprimir cadernos" fica desligado.
- Enquanto o primeiro PDF não termina, sai só um GET de PDF.
- Cada um dos dois botões tem o seu bloco de mutação.

Cobertos:
- **Correção 1, feita.** O caso novo é `PresencaNoPapel.test.tsx › os dois PDFs dividem a vaga…` (`apps/web/src/areas/professor/prova-no-papel/PresencaNoPapel.test.tsx:225`). Ele monta a `MISTA` com o artefato com discursiva e segura `cadernos.pdf` e `discursivas.pdf` com uma promessa presa. Nas duas ordens, afirma que o outro botão fica desligado. Também confere que o clique no botão desligado não manda pedido: um GET de PDF na primeira vez, dois no total.
- **Os dois blocos novos ficam vermelhos pelo motivo certo.**
  - Com o `disabled` das discursivas preso só ao próprio documento (`PainelNoPapel.tsx:115`), o teste cai já na primeira fase, em `dasDiscursivas.disabled`.
  - Com o `desligado` dos cadernos (`PainelNoPapel.tsx:123`) preso só aos cadernos, ele cai na segunda fase, em `dosCadernos.disabled`.
  - Nos dois casos o cenário chega à cláusula. A tabela da tarefa, na linha "erros", já cita o teste pelo nome.
- **O resto do diff também tem teste e bloco.**
  - O embaralhar marcado em "No computador" não vai no pedido da prova só discursiva no papel. Há dois blocos, e a asserção é `embaralhar: { questoes: false, alternativas: false }`.
  - Folha lida agora conta como presente: há um bloco para `presentes = lidas + manuais`, e a asserção é "2 presentes".
  - "1 falta" no singular tem bloco próprio.
  - O nome que o leitor de tela diz no botão, "Marcando…: Ana Souza", tem bloco na unidade e asserção no e2e.
  - O caso novo das duas alunas com o mesmo nome verifica que o `PUT` vai para a aluna clicada, e não para a outra.
- Rodei `npx vitest run` na pasta `prova-no-papel/` e em `AplicacaoDoArtefato.test.tsx`: 33 arquivos, 469 testes, todos passaram.
- Não há `.skip`, a rede usada é falsa e nenhum teste chama provedor de IA.

Bloqueantes: nenhum.

Recomendações:
- No caso novo, `expect(pdfsPedidos()).toBe(1)` é lido logo depois do clique, sem `waitFor`. Hoje isso basta, porque o botão está desligado e o clique não chega ao código. Se um dia a proteção mudar para uma checagem dentro de `imprimirAsDiscursivas` (por exemplo, um `if (ocupado) return`), vale trocar a leitura imediata por uma espera curta, para pegar um pedido que saia depois de um passo assíncrono.
- No fim do caso novo, conferir também que "Imprimir cadernos" volta a ligar depois que o primeiro PDF termina. Hoje só o botão das discursivas é checado nesse ponto.
