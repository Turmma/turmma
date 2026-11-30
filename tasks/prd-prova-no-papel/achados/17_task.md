# Achados das revisões — `tasks/prd-prova-no-papel/17_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 08:50:08 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma. A tarefa 17.0 não tem migration nem schema. O diff só mexe em `apps/web`, `e2e`, `docs` e `tasks`, e não toca em `apps/api` nem em `packages/`.

**Queries verificadas:** a tarefa não cria repository nem endpoint. A tela só passou a ler dois endpoints que já existiam:
- `folhasQueryOptions(aplicada.id)`, que faz `GET /v1/atividades-aplicadas/:id/papel/folhas`, em `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx`.
- `POST …/encerrar`.

Nenhuma chamada nova manda `escolaId` ou `anoLetivoId` do cliente, nem no corpo nem na query. O e2e usa duas rotas que já existiam: `PUT …/papel/alunos/:alunoId/respostas`, no `lancarAMaoDe` novo, e `PUT …/papel/leituras/:codigo`. As duas estão em `e2e/support/atividade-db.ts`. Os ids continuam UUID. Não há `@Unscoped()` novo e não há consulta da camada rede.

**Teste de isolamento:** presente e efetivo, no nível da tela. O caso `a segunda pessoa na mesma aba, com o mesmo endereço do lote…`, em `e2e/professor-painel-no-papel.spec.ts`, cria a outra pessoa com `criarEquipeComSenha`. Essa função monta outra rede e outra escola, então o caso é de fato entre escolas. A segunda pessoa abre o mesmo `/professor/aprovar/:id` e o teste espera três coisas: a mensagem genérica "Esta correção não está disponível", nenhum "Ana Souza" no corpo da página e nenhum grupo "Aprovação do lote". Se o escopo do repository do lote fosse removido, o lote da escola A apareceria e o caso quebraria. A mensagem genérica não diz se o lote existe.

**Bloqueantes:** nenhum

**Recomendações:**
- Em `e2e/support/atividade-db.ts`, o `lancarAMaoDe` acha o aluno pelo nome na lista das folhas da própria professora, então não testa nada entre escolas. Isso está certo para um helper. Só convém confirmar que `PUT …/papel/alunos/:alunoId/respostas` com um `alunoId` de outra escola continua coberto por um teste de integração da 6.0, que é onde essa prova pertence.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-11-30 08:50:14 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: não. A vitrine fixa não tem prova no papel aplicada nem lote, e as fotos vieram indisponíveis. Revisei pelo código, pelos testes de unidade e pelo diff do e2e. A tela será vista na validação. Não executei os testes nem o e2e.

Estados: ok.
- O lote e o painel mantêm carregando, vazio, erro e com dado, porque a tarefa só acrescenta colunas e frases.
- A confirmação sem a leitura das folhas (rede falhou) segue sem a frase e nunca diz zero. Isso está documentado e coberto por teste.

Acessibilidade: ok pelo código.
- O aviso fica dentro da descrição do diálogo, então o leitor de tela o ouve ao abrir.
- A origem aparece em texto, não só em cor.
- O e2e cobre foco, axe e o diálogo.

Chromebook fraco: ok.
- Não há lista nova, só uma coluna e uma frase por aluno.
- A releitura das folhas usa a mesma chave de 15 s do painel, sem polling novo.
- A medida do encerrar (p95 de 41 ms, sem concorrência) está registrada na tarefa, com a divergência explicada.

Celular: ok pelo código e pelo e2e declarado.
- A coluna "Como entrou" e a coluna "Anuladas" entram na `Table`, que vira lista a 360 px.
- O botão "Encerrar e corrigir" tem 44 px, com e2e no projeto `celular`.
- Nada depende de hover.

Ação oficial protegida: sim.
- `ConfirmDialog` com `familia="oficial"` mostra atividade, turma, "Com respostas: n de total", o efeito e "<n> alunos ficam sem folha".
- O e2e confere que um duplo clique gera um POST só.
- O texto não diz "o Assistente corrige", o que está certo, porque a leitura é visão computacional sem IA (D83).
- "Conferida" não afirma que a professora abriu a foto (D56, AIA 1.10).

Bloqueantes:
- `apps/web/src/areas/professor/atividades/Aprovar.tsx:98`: o painel do destaque aberto escreve `Respostas {textoDaOrigem(origem)}.`, o que dá "Respostas lida.", "Respostas lançada à mão." e "Respostas conferida nas questões 3 e 7."
  - O substantivo plural não concorda com o adjetivo singular. É erro de português (item 7) numa tela de revisão que leva decisão oficial.
  - O texto já está travado em `Aprovar.test.tsx:694` (`toContain('Respostas lida.')`) e escrito em `docs/interface.md` (1.9: `"Respostas lida."`).
  - Correção exigida: trocar o prefixo por um que concorde com as três frases, por exemplo `Como entrou: lida.` (o mesmo rótulo da coluna "Como entrou") ou `Folha lida.`. Ajustar o teste da linha 694 e a frase em `docs/interface.md` 1.9. Esse ajuste inclui o texto da seção 1.9 que cita "Respostas lida.".

Recomendações:
- `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx`, `useAvisoDeQuemFicaSemFolha`: o botão de confirmar vale antes de a releitura de `staleTime: 0` chegar. Se o cache do painel estiver velho, a professora pode confirmar vendo um n antigo ou nenhum. Considere desligar o confirmar enquanto `folhas.isFetching` na abertura, ou aceitar o risco. O e2e do n atual cobre só a lista relida com a confirmação aberta.
- `AtividadesDaTurma.tsx`: `TEXTO_DA_PROVA_NO_PAPEL_ABERTA` tem quatro frases seguidas. Dá para encurtar, porque o painel ao lado já traz "Imprimir cadernos" e "Ler folhas".
- Tela vista: na validação, tire as fotos do painel no papel com "Encerrar e corrigir" aberto e de `/professor/aprovar/:id` a 360 px, para conferir a quebra da coluna "Como entrou" e do aviso do diálogo. A vitrine ainda não tem prova no papel aplicada.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 08:50:25 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO

A tarefa 17.0 só mexe na tela e nos testes: não há migration, repository, endpoint nem DTO novo. A tela lê `GET …/papel/folhas` e o lote `CorrecaoDoLoteResponse`, os dois já existentes, e mostra só o que o contrato da 7.0 já mandava (`origem`, `anuladas`, `anulada`).

**Campos pessoais tocados:** nenhum campo novo. A tela passou a mostrar a origem da resposta de cada aluno ("lida", "conferida nas questões 3 e 7", "lançada à mão") e as anuladas por questão. Isso aparece só no lote do professor, que já mostrava o nome do aluno da turma dele. A frase de origem vale para uma prova só: não soma entre provas nem por professor (`aprovar.ts`, `textoDaOrigem`). "Conferida" diz que a professora resolveu a dúvida na tela, e nunca que abriu a foto, o que respeita D56 e D89.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. Não há rota nova, e a tela usa as rotas de lote e folhas que já existiam. O e2e `professor-painel-no-papel.spec.ts › a segunda pessoa na mesma aba, com o mesmo endereço do lote…` prova que outra professora, abrindo o mesmo endereço do lote, recebe "Esta correção não está disponível", sem o nome do aluno na página. "Não encontrado" e "sem permissão" continuam com a mesma resposta, que vem da API e não mudou.

**Exposição:** o erro de encerrar vira texto em português. O e2e confere que a mensagem não traz número de status nem código (`/\b4\d\d\b|ATIVIDADE_|LIMITE_/`). Não há stack trace nem dado pessoal no corpo do erro.

**Logs:** limpos. Não há `console` nem `logger` em nenhum arquivo alterado.

**Auditoria:** não precisa de registro novo. O encerrar e a aprovação do lote usam o caminho que já existia, e esta tarefa não lê dado de aluno pela coordenação ou pela rede, não exporta, não altera nota nem permissão.

**Envio externo:** nenhum. A leitura da folha continua sendo feita no navegador, sem IA (D83). O texto do papel tirou "o Assistente corrige" (`aprovar.ts`, `EFEITO_DE_ENCERRAR_NO_PAPEL`).

**Seed/fixture:** sintético. Os nomes são "Ana Souza", "Bia Lima", "Caio Rocha", "Dora Alves" e "Aluno sintético NN", sem e-mail, CPF, telefone ou nascimento. O `e2e/support/atividade-db.ts` só ganhou `lancarAMaoDe` e o campo `conferida` em `lerFolhaDe`, e os dois chamam a API pela sessão da professora.

**Regra 70, item 7 (tom sobre o aluno):** o padrão de erro de um lote com questão anulada ganha a frase "…ele aponta a sua decisão de anular, e não o aluno." (`apps/web/src/areas/professor/atividades/aprovar.ts`, `EXPLICACAO_DO_PADRAO_COM_ANULADA`). A frase atribui a decisão à professora e não lança suspeita sobre o aluno.

**Pergunta de fechamento:** a resposta não muda com esta tarefa. Ela não guarda dado novo, não envia nada para fora e não abre caminho novo de leitura. O que o sistema guarda da leitura e do lançamento à mão foi definido e coberto nas tarefas anteriores (5.0, 6.0 e 7.0), e o arquivo do titular já trazia esses registros.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Na rodada da tela do aluno (18.0) e em qualquer tela futura da coordenação, conferir que a origem e as conferidas não aparecem fora do lote do professor da turma. Elas são fato do trabalho daquela prova e não podem virar indicador nem histórico do aluno.
2. O encerrar do papel ficou fora do cenário de carga k6 e foi para o `TODO.md`. Isso não é da regra 20, mas fica registrado para o revisor de infra.

Arquivos auditados:
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx
- apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
- apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts
- e2e/professor-painel-no-papel.spec.ts
- e2e/support/atividade-db.ts

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 08:50:32 · `tasks/prd-prova-no-papel/17_task.md`

**VEREDITO: APROVADO**

Não encontrei bloqueante. A tarefa só mexe na tela e nos textos: não há migration, endpoint nem caminho novo de escrita, e o fluxo de aprovação do lote continua o mesmo.

**Caminhos de escrita em Nota:** nenhum novo. "Encerrar e corrigir" chama o mesmo `encerrarAtividade(aplicada.id)` da prova online (`EncerramentoDaAtividade.tsx`). O lote nasce pendente e só a professora aprova. Os dois atalhos do e2e, `lerFolhaDe` e `lancarAMaoDe`, gravam leitura e resposta, não Nota. Todos com autor humano? sim.

**Decisão autônoma sobre aluno:** ausente. O aviso "<n> alunos ficam sem folha. Eles entram na segunda chamada, se você abrir." deixa a segunda chamada para a professora, e nada é aplicado sozinho.

**Aprovação registrada:** ok. O botão de aprovar, a rejeição e o registro em `Aprovar.tsx` não mudaram. O destaque aberto mostra antes da aprovação a origem e "Anulada (conta como erro)" (D56).

**Supervisão do tutor:** a tarefa não toca o tutor.

**Autonomia declarada e visível:** sim, sem mudança.

**Itens 7, 8 e 9 e a D55:**
- **Saiu da aba:** a coluna e o aviso somem no lote do papel (`Aprovar.tsx`, `comSaidas = hasSaidaDaAba(dados) && !comOrigem`). Isso evita mostrar um zero que não mede nada, e um caso de teste prova.
- **Origem:** é por aluno e por prova, sem soma entre provas nem por professor.
- **"Conferida":** quer dizer que a professora resolveu a dúvida na tela, nunca que abriu a foto (D56, AIA 1.10).
- **Questão anulada:** a frase extra do padrão de erro, "…ele aponta a sua decisão de anular, e não o aluno.", tira a suspeita de cima do aluno. Teste com `not.toMatch(/suspeit|cola|fraude/i)` em `aprovar.test.ts`.
- **Vocabulário de nota:** é conferido na confirmação e no lote pelo e2e (`VOCABULARIO_DE_NOTA`), e na unidade (`VOCABULARIO_PROIBIDO`).
- **Nota em discursiva ou redação (D55):** não se aplica, é prova objetiva. Nenhum campo de nota ou conceito é novo.
- **Professor:** nenhuma métrica nova sobre ele.

**Fotos da tela:** não vieram (a vitrine não tem prova no papel aplicada). Revisei pelo código e pelos e2e.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Motivo fechado na lista.** Na aba Destaques, o motivo fechado mostra só "Padrão de erro para conferir" (`Aprovar.tsx:307`, via `motivosDoDestaque`). A frase que diz "isso é decisão sua" só aparece com o destaque aberto, e a tarefa pedia que "o que a tela mostra dele" deixasse isso claro. O texto fechado é neutro, então não bloqueia. Vale estudar uma pista curta na linha quando `comAnulada` for verdadeiro.
2. **Assistente ou não.** A confirmação do papel tira o "o Assistente corrige" (`aprovar.ts:239`, D83). Já o lote do papel segue com o selo de IA e com "Corrigi pelo gabarito…" na voz do Assistente (`Aprovar.tsx:325-327`, código anterior a esta tarefa). Vale decidir uma vez se a correção pelo gabarito no papel é saída do Assistente e alinhar as duas telas. Rotular a mais como IA não viola a regra 70, mas a professora lê duas versões.
3. **Concordância.** "Respostas lida." e "Respostas conferida nas questões 3 e 7." no destaque aberto (`Aprovar.tsx:98`) erram a concordância. Sugiro "Respostas lidas." ou "Folha: lida.". É assunto do `frontend-reviewer`.
4. **Teste de carga.** O encerrar do papel ficou fora do k6, com medida feita à parte (p95 = 41 ms, sem concorrência) e pendência em `TODO.md`. Não é assunto da regra 70; cabe ao `infra-guardian`.

Arquivos auditados:
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx`
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`
- `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts`
- `e2e/professor-painel-no-papel.spec.ts`
- `e2e/support/atividade-db.ts`
- `docs/interface.md`

## infra-guardian · 1ª rodada · REPROVADO · 2026-11-30 08:50:49 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes:
- `tasks/prd-prova-no-papel/17_task.md:90` e `TODO.md:4860`. **O que está errado:** o encerrar da prova no papel não entrou no cenário de carga.
  - O `infra-guardian` da 7.0 só aprovou com essa condição, e ela foi passada à 17.0. Está no "Contexto necessário" da tarefa: turma de 40 alunos, 20 questões, p95 de `duracaoHttp` conferido.
  - O `POST …/encerrar` do papel corrige o lote dentro da mesma transação (`encerrarProva`). Agora o botão está na tela e entra na manhã de segunda.
  - A tarefa troca isso por uma medida à parte: dez provas em sequência, uma escola só, sem concorrência, cronometradas pelo cliente. Essa medida não leu `duracaoHttp`, como a própria divergência admite. Ela não diz o que acontece com várias turmas encerrando juntas, disputando o `for update` da aplicação com leituras e lançamentos em `for share`.
  - A divergência diz que o pendente "fica em `TODO.md`", mas o `TODO.md` não mudou nesta tarefa. A linha 4860 continua dizendo "Na 17.0 … Dono: Implementador da 17.0" e está aberta. A obrigação ficou sem destino nem dono.
  - **Correção exigida:** acrescentar a fase do encerrar no papel em `infra/k6/prova-online.js` e `infra/scripts/carga-prova.ts`, com uma turma de 40 alunos e 20 questões por escola e as respostas gravadas por leitura e à mão, encerrando ao mesmo tempo nas dez escolas. Pôr o limite do p95 de `duracaoHttp` dessa rota em `infra/scripts/conferir-carga-prova.ts`. Depois, fechar a linha 4860 do `TODO.md` e corrigir a divergência da linha 90 do `17_task.md`.
  - Se o Arquiteto decidir tirar isso da 17.0, a única alternativa aceitável é ele mesmo trocar a linha 4860 do `TODO.md` por uma tarefa com dono e momento antes do portão da primeira escola real (`docs/infra.md` §11). Uma divergência do Implementador não basta.

Recomendações:
- Na próxima medida, ler `duracaoHttp` no servidor, e não o tempo de ida e volta do cliente.

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-30 08:50:58 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: REPROVADO
Escopo: incompleto
Aderência à Tech Spec: divergência no registro da validação (D56), que a §9 (e) não trata, e na carga (regra 80), que ficou registrada só no `17_task.md`
Portão local: carimbo válido

**Bloqueantes:**

1. **A tela esconde "Saiu da aba", mas o registro da validação continua dizendo que a coluna foi mostrada.**
   - Onde: `apps/web/src/areas/professor/atividades/Aprovar.tsx:271`, que faz `comSaidas = hasSaidaDaAba(dados) && !comOrigem`. Do outro lado, `apps/api/src/atividade/correcao/correcao.service.ts:127` monta o `apresentado` com `saidaDaAbaMostrada: lote.avaliativa`. A prova no papel é sempre avaliativa, então todo lote do papel aprovado grava `saidaDaAbaMostrada: true`.
   - Por que é bug: o contrato (`packages/shared/src/atividade/correcao.ts`, docblock de `saidaDaAbaMostrada`) define esse campo como "a coluna 'Saiu da aba' foi mostrada à professora". Depois desta tarefa o registro afirma algo que a tela não mostrou. A D56 e a regra 70 exigem que o registro guarde o que foi mostrado.
   - Onde a spec falha: a `techspec.md` §9 (e), linha 245, diz "é uma decisão da tela, e não da API" e não trata essa consequência.
   - Correção exigida, um dos dois caminhos:
     - **(a)** No servidor, o lote do papel deixa de mandar `saidasDaAba` e de gravar `saidaDaAbaMostrada` (`lote.avaliativa && lote.modo !== 'papel_foto'`). Isso vem com um caso de integração que prova o registro do papel sem a chave, e com a §9 (e) e o `cenarios.md` atualizados.
     - **(b)** Parar e reportar ao Orquestrador que a correção exige mudar a API, fora dos "Arquivos previstos".
   - O que não pode ficar é a tela escondendo a coluna enquanto o registro afirma que ela foi mostrada.

2. **O cenário de carga pedido no contexto não foi feito, e a divergência ficou registrada só no documento da tarefa.**
   - Onde: `tasks/prd-prova-no-papel/17_task.md:90`.
   - O que a tarefa pedia: o "Contexto necessário" manda pôr o encerrar do papel no cenário de carga, com 40 alunos e 20 questões, e conferir o p95 de `duracaoHttp`.
   - O que foi entregue: uma medida sequencial, sem concorrência e sem ler o `duracaoHttp`.
   - Onde a divergência não está: a `techspec.md` §7c ("Carga e falha") e o `cenarios.md` (linha 101, a do k6) não a citam. A coluna "Onde está na spec" aponta para o `TODO.md`, mas ele não foi alterado: o item em `TODO.md:4860` continua com "Dono: Implementador da 17.0" e "Está no 17_task.md".
   - Correção exigida, um dos dois caminhos:
     - **(a)** Fazer a fase no k6 e registrar o p95.
     - **(b)** Registrar a divergência na `techspec.md` §7c e no `cenarios.md` (a linha da carga) e atualizar o item do `TODO.md`, com a medida feita, o que falta e o dono novo. Como isso muda o que a 7.0 combinou com o `infra-guardian`, a decisão sobe ao Orquestrador.

**Recomendações:**

- `hasOrigem` (`aprovar.ts`) descobre que o lote é do papel pela `origem` dos alunos. Num lote do papel sem nenhum aluno corrigido, a tela volta ao jeito da online: "Saiu da aba", o aviso fixo e "Quem não abriu a atividade…". Um sinal do lote em si (o modo, ou `origemDasRespostas`) seria mais firme.
- `numerosDoLote(dados, comOrigem)` e `explicacoesDoDestaque(destaque, comAnulada = false)` recebem um booleano posicional com valor padrão. Isso deixa as chamadas pouco legíveis e permite esquecer o argumento sem erro do compilador.
- A frase de `EXPLICACAO_DO_PADRAO_COM_ANULADA` só aparece no destaque aberto. A linha da lista continua dizendo só "Padrão de erro para conferir". Fica para o `conformidade-reviewer` dizer se isso basta para o "o que a tela mostra dele" pedido no contexto da tarefa.

## test-engineer · 1ª rodada · REPROVADO · 2026-11-30 08:51:40 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- Caminho feliz: "Encerrar e corrigir" com a confirmação que diz o n. No lote, aparecem "lida", "conferida nas questões 3 e 7", "lançada à mão" e "<n> anuladas".
- Bordas do domínio:
  - aluno que entrou na turma depois de aplicar e nunca teve folha (soma `faltam + semFolha`);
  - ninguém sem folha (a confirmação não diz "0");
  - só `faltam` ou só `semFolha`;
  - questão anulada, que não pode aparecer como "Em branco" nem como "Não respondeu";
  - prova toda anulada com a turma acertando: o padrão de erro aponta a decisão da professora, sem suspeita sobre o aluno;
  - lote online, que fica sem origem e sem anuladas;
  - prova no papel, que fica sem "Saiu da aba" mesmo com `saidasDaAba: 0`;
  - lista relida com a confirmação aberta;
  - falha de rede no encerrar e na leitura das folhas.
- Permissão e isolamento: outra professora, de outra escola, com o mesmo endereço do lote.
- Concorrência: duplo clique em confirmar.
- Carga: encerrar com 40 alunos e 20 questões.

**Cobertos:** todas as linhas da tabela "Testes que provam a regra" têm o teste citado e ele existe. Na unidade:
- `EncerramentoDaAtividade.test.tsx`: oito casos novos, incluindo o "só `faltam`/só `semFolha`", o "sem frase com zero", a relida e o 429 nas folhas.
- `Aprovar.test.tsx`: nove casos novos.
- `aprovar.test.ts`: sete casos novos.
- `painel-no-papel.test.ts`: um caso novo, que prova a soma com `{faltam: 0, semFolha: 2}`.

No e2e (`e2e/professor-painel-no-papel.spec.ts`):
- o 44 px, o n = 2 de 4, o `dblclick` contado em `pedidos` (um POST);
- o relógio da página na relida, e o 503 uma vez com `page.route`;
- a origem e as anuladas contra a API real;
- os 45 alunos;
- a segunda pessoa de outra escola, que recebe "não está disponível".

Rodei as quatro suítes de unidade e todas passaram: 40, 18, 70 e 7 casos. Não há `.skip`, nem mock que esconda a regra, nem IA envolvida. O `--faltando` sai vazio, mas deixa passar as cláusulas abaixo.

**Bloqueantes:** são quatro cláusulas novas sem bloco de mutação. As três primeiras ficam dentro de `${}` de template string, que o `condicoesDaLinha` apaga antes de procurar o ternário, e por isso o `--faltando` não as lista. A quarta o `--faltando` dá por alcançada por um bloco que não a muta. Os testes que já existem ficariam vermelhos nas três primeiras; falta declarar o bloco no `17_task.md`, seção "Mutações".
1. `apps/web/src/areas/professor/atividades/Aprovar.tsx:307`: o `destaque.origem === undefined ? '' : ...` na linha de cada destaque (`abaixo`) não tem bloco.
   - **Correção:** um bloco que troque `${destaque.origem === undefined ? '' : ` · ${textoDaOrigem(destaque.origem)}`}` por `${''}`, com teste em `Aprovar.test.tsx › na aba Destaques, a origem vem na linha de cada destaque…`.
2. `apps/web/src/areas/professor/atividades/aprovar.ts:83`: o singular e plural `anuladas === 1 ? 'anulada' : 'anuladas'` não tem bloco.
   - **Correção:** um bloco que fixe `'anuladas'`, com teste em `aprovar.test.ts › "<n> anuladas" por questão…`.
3. `apps/web/src/areas/professor/atividades/aprovar.ts:114`: o `questoes.length === 1 ? 'na questão' : 'nas questões'` não tem bloco.
   - **Correção:** um bloco que fixe `'nas questões'`, com teste em `aprovar.test.ts › a origem diz "lida", "conferida nas questões 3 e 7"…` (o caso `[5]`).
4. `apps/web/src/areas/professor/atividades/Aprovar.tsx:377`: o ternário de dentro, `aluno.origem === undefined ? '' : textoDaOrigem(aluno.origem)`, não tem bloco que o mute. O bloco que existe só troca `comOrigem` por `false` e usa essa linha como contexto.
   - **Correção:** um bloco que troque `''` por um texto visível, com um caso de lote do papel em que um aluno vem sem `origem`. Ou então a linha de motivo na seção "Mutações", como já foi feito com o `aplicada.estado === 'aberta'`.

**Recomendações:**
- **Soma sem bloco.** O `faltam + semFolha` (`painel-no-papel.ts:61`) é a regra da divergência (b) e não tem bloco. O `--faltando` não lista essa linha porque ela não tem condição. O teste pega a troca por `faltam`; vale declarar o bloco mesmo assim.
- **Numeração original não provada.** A linha da tabela diz que a origem vem "na numeração original", mas nenhum teste citado prova isso:
  - a unidade só prova a ordenação;
  - o e2e confere só `conferida na questão \d`, com duas versões.
  Asserir o número exato no e2e, sabendo a versão do Caio e da Dora, fecharia a prova de ponta a ponta. Hoje a numeração fica só com a 7.0.
- **Citação errada na tabela.** Na linha "lançada à mão", o "(a mão antes da conferida)" está citado em `Aprovar.test.tsx`, mas quem prova é `aprovar.test.ts` (o caso `conferidas: [3], manual: true`).
- **Carga fora do k6.** O contexto da tarefa pedia o encerrar do papel no cenário de carga, com o p95 de `duracaoHttp` conferido. O que existe é uma medida à parte, sem concorrência e sem `duracaoHttp`, e a fase do k6 ficou no `TODO.md`. A validação deve confirmar que aceita essa divergência.
- **Ferramenta, para a retro.** O `tools/processo/mutacoes.ts` (`condicoesDaLinha`, ao apagar o texto literal) não vê o ternário dentro de `${}` de template string. Foi o que deixou os bloqueantes 1 a 3 fora do `--faltando`.

Arquivos auditados:
- `tasks/prd-prova-no-papel/17_task.md`
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts`
- `e2e/professor-painel-no-papel.spec.ts`

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 09:22:58 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

A correção exigida na 1ª rodada foi atendida pelo caminho (b). Conferi três pontos:
- **TODO.md:4860.** A linha da 7.0 ("Na 17.0") foi fechada, e a parte da carga saiu dela por decisão do Arquiteto, datada de 30/11.
- **TODO.md:4861.** Ficou no lugar uma tarefa nova, com tudo o que exigi:
  - **O que medir:** a fase em `infra/k6/prova-online.js` e `infra/scripts/carga-prova.ts`, com as dez escolas encerrando ao mesmo tempo, uma turma de 40 alunos e 20 questões, o papel com respostas lidas e lançadas à mão e também a online.
  - **Limite:** o p95 de `duracaoHttp` vai para `conferir-carga-prova.ts`.
  - **Gatilho:** passou de 2 s, ou travou a prova de outra escola, a correção vira job.
  - **Momento:** antes do portão da primeira escola real (`docs/infra.md` §11, que traz o item "Teste de carga manhã de segunda").
  - **Dono:** o Arquiteto da F16.
- **Os dois documentos da spec.** `techspec.md` §7c ("Encerrar no papel") e `cenarios.md` trazem a decisão e a medida feita à parte. A 4ª linha da tabela "Divergências resolvidas" do `17_task.md` também foi corrigida.

A mudança na API (`correcao.service.ts:37`, `mostraASaidaDaAba`) é só uma condição sobre campos que o lote já lê. Ela não acrescenta consulta, trava, escrita nem migration, e não muda a latência do encerrar nem da revisão do lote. Os registros antigos de lote do papel continuam válidos, porque `saidaDaAbaMostrada` é opcional no contrato.

Recomendações:
- A autoria da linha 4861 vem do registro no `17_task.md` e na `techspec.md` §7c. Não há commit que eu possa conferir, porque o `TODO.md` está modificado e ainda sem commit. Se o pouso levar a linha com o texto atual, basta.
- A tarefa da F16 só existe no `TODO.md`. Vale citar a fase do encerrar em `docs/infra.md` §10 (cenário "manhã de segunda") ou na entrada da F16 no `ROADMAP.md`, para o PRD da F16 não depender de alguém varrer o `TODO.md`.
- A recomendação da 1ª rodada continua valendo para a fase da F16: ler o p95 em `duracaoHttp` no servidor, e não cronometrar no cliente.

Arquivos:
- TODO.md
- tasks/prd-prova-no-papel/17_task.md
- tasks/prd-prova-no-papel/techspec.md
- apps/api/src/atividade/correcao/correcao.service.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 09:23:05 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. As duas divergências desta rodada estão nos três documentos. A primeira tira "Saiu da aba" do lote do papel no servidor e está na `techspec.md` §9 (e), no `cenarios.md` (RF17 e a linha "Lote") e no `17_task.md`. A segunda deixa o encerrar fora do k6 e está na `techspec.md` §7c, linha "Encerrar no papel", na linha de medida do `cenarios.md` e no `TODO.md`. A pista curta na linha fechada do destaque também está na §9 (f), no `docs/interface.md` 1.9 e no `cenarios.md`.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Correções exigidas na 1ª rodada:
1. **Feita pelo caminho (a).** `apps/api/src/atividade/correcao/correcao.service.ts:40` agora tem `mostraASaidaDaAba = avaliativa && modo !== 'papel_foto'`. Ela vale nos quatro lugares: a lista, a abertura do destaque e `saidaDaAbaMostrada` no `loteApresentado`, que serve também ao `aprovarLote`.
   - O caso novo em `encerrar-no-papel.int.test.ts` confere três coisas: o lote do papel não traz `saidasDaAba`, a abertura do destaque também não, e a linha gravada em `validacao_do_lote` não tem a chave.
   - A online avaliativa continua coberta por `saida-da-aba.int.test.ts:300`, e os blocos de mutação dos dois lados estão declarados.
   - A tela voltou a `comSaidas = hasSaidaDaAba(dados)`, sem o remendo do lado do cliente.
2. **Feita pelo caminho (b).** A medida está registrada: p95 de 41 ms, sem concorrência. Também está escrito o que falta medir. A linha antiga do `TODO.md` (dono "Implementador da 17.0") foi fechada. A linha nova tem dono (Arquiteto da F16), momento (antes do portão da primeira escola real, `docs/infra.md` §11) e o gatilho para virar job. Isso atende ao que o `infra-guardian` disse ser a única saída aceitável. A decisão é atribuída ao Arquiteto em 30/11, e foi o Orquestrador quem relatou isso.

Bloqueantes: nenhum

Recomendações:
- `e2e/professor-painel-no-papel.spec.ts:415`: o comentário ainda diz "que a API ainda manda em todo lote avaliativo". Depois da correção 1 isso é falso, e o comentário deve dizer que o lote do papel não traz a contagem.
- `Aprovar.tsx`: a importação de `detalheDoDestaque` está fora da ordem alfabética do bloco. É só forma.
- A pista "Há questão anulada: pode ser a sua decisão" na linha fechada é texto novo de tela. Vale conferir na revisão de textos da 12.0 e da 17.0, que já está no `TODO.md`.
- Seguem as da 1ª rodada que viraram linhas do `TODO.md`: `hasOrigem` reconhece o lote do papel pela origem dos alunos, e o selo de IA continua no lote do papel.

Arquivos citados:
- apps/api/src/atividade/correcao/correcao.service.ts
- apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts
- apps/api/src/atividade/saida-da-aba.int.test.ts
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- e2e/professor-painel-no-papel.spec.ts
- tasks/prd-prova-no-papel/techspec.md
- tasks/prd-prova-no-papel/cenarios.md
- TODO.md

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-30 09:23:09 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO
Tela vista: não (a vitrine fixa não tem prova no papel aplicada nem lote. Revisei pelo código, pelos testes e pelo e2e do diff, e a tela será vista na validação.)
Estados: ok. O diff não mexe em carregando, vazio nem erro. O `ErrorState` do lote continua em `Aprovar.tsx:263`, com o botão de tentar de novo.
Acessibilidade: sem mudança de estrutura. A pista nova entra como texto na linha do `ListItem`, e o painel aberto continua com `break-words` e `min-w-0`.
Chromebook fraco: sem impacto. O diff só troca funções puras de texto e a chave da API.
Celular: a pista é texto na mesma linha do destaque, que já quebra. Não vi problema, mas não pude fotografar a 360 px.
Ação oficial protegida: sim. A aprovação não mudou. O registro da validação (D56) agora grava só o que foi mostrado: o lote do papel não grava `saidaDaAbaMostrada`, e o teste de integração novo em `encerrar-no-papel.int.test.ts` confere isso.

**Correção exigida da rodada 1: feita.**
- `Aprovar.tsx:101` agora escreve `Como entrou: {textoDaOrigem(origem)}.`. Isso dá "Como entrou: lida." e "Como entrou: conferida nas questões 3 e 7.", e a concordância está certa.
- O teste em `Aprovar.test.tsx:704` e a frase em `docs/interface.md:612` foram ajustados. Não sobrou "Respostas lida" em código, e2e nem doc.

**O que mudou desde a rodada 1:**
- **Saída da aba no papel.** `correcao.service.ts` ganhou `mostraASaidaDaAba` (avaliativa e `modo !== 'papel_foto'`). Ela vale para o lote, para a abertura do destaque e para o registro da validação. No front, `comSaidas = hasSaidaDaAba(dados)` não depende mais de `comOrigem`. Isso é coerente, porque a API não manda mais o campo no papel. O teste de integração cobre a contagem por aluno, a abertura do destaque e o registro gravado.
- **Pista na linha fechada do destaque.** `detalheDoDestaque` (`aprovar.ts:~88`) acrescenta "Há questão anulada: pode ser a sua decisão". Só entra no padrão de erro e só quando o lote tem anulada. O texto aponta a decisão da professora, não o aluno (regra 70, item 7), e não tem vocabulário de nota. O teste de `aprovar.test.ts:328-333` cobre os casos com e sem a pista, e `Aprovar.test.tsx:718` cobre a tela. A `interface.md` 1.9 descreve a pista.
- **E2E.** O caso de "conferida" agora usa um caderno só (`semEmbaralhar`). Isso deixa a numeração original determinística, e o teste confere "conferida nas questões 1 e 3" e "conferida na questão 1".

Bloqueantes: nenhum.

Recomendações:
- Continuam da rodada 1: desligar o confirmar enquanto `folhas.isFetching`, e encurtar `TEXTO_DA_PROVA_NO_PAPEL_ABERTA`.
- Fotografar na validação, com a prova no papel aplicada e o lote encerrado, a 1366 e a 360 px. Vale olhar a linha fechada do padrão de erro com a pista. Ela fica longa ("motivo · acertos · origem · pista") e pode ocupar três linhas a 360 px.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-30 09:23:11 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration desde a rodada 1. `validacao_do_lote` aparece só como leitura no teste. O campo `apresentado.saidaDaAbaMostrada` deixa de ser gravado no lote do papel, e nenhuma coluna mudou.

Queries verificadas: `apps/api/src/atividade/correcao/correcao.service.ts`. A mudança é a função pura `mostraASaidaDaAba(lote)`, que lê `avaliativa` e `modo` de um lote que já chega pelo repository com escopo. Ela só decide o que aparece em `correcaoDoAluno`, `destaqueParaATela` e `loteApresentado`. Não entra query, repository, endpoint nem `@Unscoped()` novos. O lote, a abertura do destaque e a aprovação continuam pelos mesmos caminhos com escopo da rodada 1, e nenhum parâmetro vindo do cliente passou a decidir o que se lê. O diff do web e do e2e não traz rota nova nem `escolaId` vindo do cliente. Em `e2e/support/atividade-db.ts`, o parâmetro novo `embaralhar` só muda o corpo do POST da aplicação.

Teste de isolamento: presente e efetivo. É o da rodada 1, e não mudou nada que ele cubra. O teste novo em `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts:474` prova D56 e D70 no lote do papel, não o isolamento, e não precisava provar isolamento.

Bloqueantes: nenhum

Recomendações:
- Não confirmei se algum teste garante que o lote da avaliativa **online** continua trazendo `saidasDaAba` e gravando `saidaDaAbaMostrada` agora que a condição passa por `mostraASaidaDaAba`. Esse é assunto do `conformidade-reviewer` e não bloqueia o isolamento.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 09:23:26 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. Nesta rodada só muda quanto da contagem de "Saiu da aba", que já existia, aparece no lote do papel. Agora ela aparece menos.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nem repository mudou. A única mudança na API é a função `mostraASaidaDaAba` (`apps/api/src/atividade/correcao/correcao.service.ts:37`). Ela decide se a contagem entra na resposta já autorizada, nas linhas 133, 151, 152, 184 e 186. O escopo e a checagem de dono continuam onde estavam.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente, sem mudança. A aprovação do lote continua com o registro da validação. Agora esse registro diz o que de fato foi mostrado: no papel, `saidaDaAbaMostrada` fica fora, como pede a D56. O caso novo em `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts:474` confere isso tanto na resposta quanto no `validacao_do_lote.apresentado` gravado. Ele também confere que `saidasDaAba` não vem por aluno nem na abertura do destaque. O schema em `packages/shared/src/atividade/correcao.ts:88` (`z.literal(true).optional()`) faz o `false` sair como campo ausente, e é isso que o teste espera.

Envio externo: nenhum. A correção do papel é feita pelo gabarito, sem IA nem provedor.

Seed/fixture: sintético. As fixtures da unidade usam "… Sintético(a)". O e2e usa nomes inventados que já existiam e cria a escola na hora.

Pergunta de fechamento: nada aqui piora a resposta do arquivo do titular. O registro da validação continua consultável, e nesta rodada ficou mais fiel, porque deixou de afirmar que mostrou uma coluna que a tela escondia.

Bloqueantes: nenhum.

Na tela (`Aprovar.tsx:218`), a guarda `&& !comOrigem` saiu e `comSaidas` agora vem só do que a API manda. Isso é coerente, porque o servidor já não manda a contagem no papel, e assim a regra fica num lugar só. A mutação `lote.avaliativa` está ligada ao `encerrar-no-papel.int.test.ts`. A mutação que deixaria a online sem a coluna está ligada ao `saida-da-aba.int.test.ts`. Os dois lados ficam provados.

Recomendações:
- Na 18.0 e em telas futuras da coordenação, "como entrou" ("lida", "conferida nas questões…", "lançada à mão") e a pista "Há questão anulada: pode ser a sua decisão" continuam só no lote do professor da turma. Já está registrado na tabela de recomendações do `17_task.md`, então é só para não perder de vista.
- A pista nova na linha fechada do destaque não leva nome nem dado de aluno, só um texto fixo. Nada a fazer.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 09:23:31 · `tasks/prd-prova-no-papel/17_task.md`

**VEREDITO: APROVADO**

Esta é a 2ª rodada. Auditei o diff entre `aa0e8087` e `954a380f` e o que ele afeta. Sem fotos da tela; revisei pelo código e pelos e2e. A 1ª rodada não exigiu correção, e as três recomendações dela foram tratadas.

- **Caminhos de escrita em Nota:** nenhum caminho novo e nenhum alterado. O diff não toca a escrita de `Nota` nem o `aprovarLote` além do registro da validação. Todos com autor humano? sim.
- **Decisão autônoma sobre aluno:** ausente.
- **Aprovação registrada:** ok.
  - O lote continua aprovado pela professora, que confirma a correção da turma inteira de uma vez, só depois de abrir os destaques (`podeAprovar` em `apps/api/src/atividade/correcao/correcao.service.ts:155`).
  - A marca do que foi lido e o registro gravado vêm do mesmo `montado.apresentado` (linhas 158, 200 e 208). O registro da validação continua guardando exatamente o que a tela mostrou (D56).
  - Um lote pendente lido antes desta mudança cai em `CONFLITO` e a professora relê. É o comportamento certo.
- **Supervisão do tutor:** fora do escopo desta tarefa, sem mudança.
- **Autonomia declarada e visível:** sim, sem mudança.
- **Bloqueantes:** nenhum.

**O que mudou e conferi**

1. **"Saiu da aba" saiu do lote do papel no servidor.** `mostraASaidaDaAba` está em `apps/api/src/atividade/correcao/correcao.service.ts:37`: vale `avaliativa && modo !== 'papel_foto'`.
   - Vale para as quatro saídas: o registro da validação (`saidaDaAbaMostrada`), os destaques, as outras correções e a abertura do destaque. Antes, a tela escondia a coluna enquanto o registro dizia que ela tinha sido mostrada.
   - Um caso de integração cobre isso em `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts:474`. Ele confere a resposta da API, a abertura do destaque, a resposta da aprovação e a linha gravada em `validacao_do_lote`.
   - As três mudanças que esse caso precisa pegar estão registradas no `17_task.md`. A prova online avaliativa segue coberta por `saida-da-aba.int.test.ts`.
   - Regra 70, item 7 (D70): a contagem continua presa à prova online, só para o professor da turma, e não volta ao registro.
2. **A pista curta na linha fechada do destaque** (recomendação da 1ª rodada). `PISTA_DO_PADRAO_COM_ANULADA` está em `apps/web/src/areas/professor/atividades/aprovar.ts:321`.
   - Aparece só no padrão de erro e só quando o lote tem questão anulada, e põe a causa na decisão da professora.
   - Não tem tom de suspeita sobre o aluno e passa pelo teste do vocabulário proibido.
   - Está provada por unidade (`aprovar.test.ts`) e pela tela (`Aprovar.test.tsx`), inclusive o caso sem anulada.
3. **"Respostas lida."** virou "Como entrou: lida." (`Aprovar.tsx:107`), o mesmo rótulo da coluna.
4. **Nenhuma nota proposta (D55, D46):** nenhum texto novo fala em nota, conceito ou pontuação. O e2e continua conferindo isso contra `VOCABULARIO_DE_NOTA`.
5. **Medir o professor (D45, D64):** nada novo. "Conferida" continua sem ser somada por aluno ou por professor.

**Recomendações (não bloqueiam)**

- O comentário em `e2e/professor-painel-no-papel.spec.ts:415` ficou desatualizado. Ele ainda diz "que a API ainda manda em todo lote avaliativo", e agora a API não manda mais no papel. Basta trocar o texto.
- Fica em aberto no `TODO.md`, com dono, a decisão sobre o selo de IA e o texto "Corrigi pelo gabarito…" na voz do Assistente no lote do papel. O dono é o Arquiteto. Vale fechar antes do piloto, porque define se a correção por gabarito no papel conta como saída de IA (regra 70, item 3) ou como conta feita pelo sistema.

Arquivos principais:
- `apps/api/src/atividade/correcao/correcao.service.ts`
- `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`
- `apps/web/src/areas/professor/atividades/aprovar.ts`
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`
- `e2e/professor-painel-no-papel.spec.ts`

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 09:24:10 · `tasks/prd-prova-no-papel/17_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os da 1ª rodada, mais o que esta rodada trouxe:
- O lote do papel não traz `saidasDaAba`, nem na lista nem quando o destaque é aberto.
- O registro da validação não grava `saidaDaAbaMostrada` (D56, D70).
- A pista curta da questão anulada aparece só no padrão de erro e só quando o lote tem anulada.
- O aluno do lote do papel que vem sem `origem` fica com a célula vazia.
- O e2e prova a numeração original com o número exato.
- A avaliativa online continua mostrando a coluna e gravando o campo.

**Cobertos:** as quatro correções exigidas foram feitas.
1. A origem na linha do destaque (antes em `Aprovar.tsx:307`) foi para `detalheDoDestaque`, em `apps/web/src/areas/professor/atividades/aprovar.ts`. Há um bloco que remove o `if (destaque.origem !== undefined)`, e `aprovar.test.ts › o detalhe do destaque na lista…` compara a frase inteira.
2. Há um bloco que fixa `'anuladas'` no plural.
3. Há um bloco que fixa `'nas questões'`.
4. Há um bloco que troca o `''` por `'sem origem'` na célula "Como entrou", com um caso novo: `Aprovar.test.tsx › o aluno do lote do papel que veio sem origem fica com a célula vazia…` (Caio sem origem `''`, Clara `'lida'`).

O que entrou depois da 1ª rodada também tem bloco:
- `mostraASaidaDaAba` em `correcao.service.ts`: um bloco tira o `modo`, contra `encerrar-no-papel.int.test.ts` (o caso novo confere a lista, a abertura do destaque, a resposta do aprovar e a linha gravada no banco). Outro bloco tira o `avaliativa`, contra `saida-da-aba.int.test.ts:248`, onde a não avaliativa fica sem o campo. A online avaliativa continua provada em `saida-da-aba.int.test.ts:300`.
- Na tela, os dois ternários novos de `Aprovar.tsx` (a explicação com anulada e a faixa de números do papel) têm bloco.
- Os quatro `if` de `detalheDoDestaque` têm cinco blocos: a pista com e sem o motivo, e as saídas da aba.
- Ficou fechada também a recomendação do `faltam + semFolha` em `painel-no-papel.ts`.
- O e2e agora exige "conferida nas questões 1 e 3" e "conferida na questão 1", com o caderno sem embaralhar.
- A citação da linha "lançada à mão" na tabela foi corrigida.

O `mutacoes.ts --faltando` não acusa nenhuma linha de produção sem bloco. As três suítes de unidade da tela passam: 80 casos em `aprovar.test.ts`, `Aprovar.test.tsx` e `painel-no-papel.test.ts`.

Não consegui rodar o `encerrar-no-papel.int.test.ts` aqui: o Nest aborta na inicialização (SIGABRT), sinal de ambiente sem banco, e não do teste. A prova dele fica com o portão.

Não há `.skip`, mock que esconda a regra, nem chamada a provedor de IA. Esta rodada não trouxe operação concorrente nova.

**Bloqueantes:** nenhum.

**Recomendações:**
- O comentário em `e2e/professor-painel-no-papel.spec.ts:415` ficou falso: ainda diz que a API "ainda manda em todo lote avaliativo", e ela não manda mais no papel.
- Na tabela "Testes que provam a regra" de `tasks/prd-prova-no-papel/17_task.md`, faltam duas linhas. A primeira é a do comportamento novo do servidor (lote do papel sem `saidasDaAba` e registro sem `saidaDaAbaMostrada`), citando `encerrar-no-papel.int.test.ts › o lote do papel não traz "Saiu da aba"…`. Hoje ele só está em `cenarios.md`, RF17, e na tabela de divergências. A segunda é a da pista "Há questão anulada: pode ser a sua decisão", citando `Aprovar.test.tsx › na lista, só o padrão de erro…` e `aprovar.test.ts › o detalhe do destaque na lista…`.
- O caso `Aprovar.test.tsx › a prova no papel não mostra "Saiu da aba"…` agora passa no papel sem esforço, porque a tela já não tem guarda própria. Valeria dizer no nome ou num comentário que quem prova a parte do papel é o caso de integração, e que este prova a online.
- O caso da pista na lista só conta uma ocorrência. Que os outros motivos ficam sem a pista é provado na unidade (`em_branco`), e não na tela. Basta saber disso; não precisa mudar nada.
