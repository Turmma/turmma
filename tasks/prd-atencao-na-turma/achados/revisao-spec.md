# Achados das revisões — `tasks/prd-atencao-na-turma/revisao-spec.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-04 13:12:57 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: APROVADO

Tela vista: não. É revisão de spec e não há código nem fotos. As telas serão vistas na revisão de cada tarefa de tela.

**Estados:** a spec garante os quatro na lista "Precisam de atenção" e na ficha (`cenarios.md` §4, `techspec.md` §9). Em Hoje › evolução, §4 só traz "ponto pequeno" e "contagem 1 ou 2". Faltam o carregando, o vazio e o erro da leitura de `/evolucao`. A §7c cobre só o erro em geral ("Tentar de novo", e a falha de uma leitura não derruba as outras). Vira recomendação, porque Hoje já tem esses estados hoje e só troca a fonte. O estado vazio de "Precisam de atenção" ("Ninguém precisa de atenção agora", com a regra) informa e não se desculpa.

**Feed de agentes:** não se aplica. A fase não mexe nele e não há IA (§8).

**Seletor de escola:** não se aplica. As rotas já escopam pela escola e pelo ano do contexto (§5 e §6), e o seletor existente do topo da área do professor não é tocado. O §9 não diz que a lista e a ficha o respeitam; está como recomendação.

**Ação oficial protegida:** sim, por inexistência. As três rotas são só de leitura, sem escrita, nota nem aprovação (§5, passo 7). Aprovar e contestar são da F6d. A ficha apenas mostra o estado das contestações.

**Acessibilidade:**
- Garantida: o nome é botão com nome acessível "Abrir a ficha de <nome>" (§4).
- Garantida: o foco volta ao nome ao fechar a ficha, ou ao título da seção se o nome saiu da tela.
- Garantida: o motivo é texto, sem depender de cor, e sem vermelho nem família `erro`.
- Garantida: a ficha é um `Sheet`, que tem foco preso e fecha com Esc.
- Lacuna menor: a spec não confere contraste nem o alvo de 44 px do botão de fechar a ficha.

**Chromebook fraco:**
- A API tem tetos (200 alunos, 200 atividades, 60 habilidades, 700 contestações).
- A leitura tem meta de 500 ms (§7c), medida com 45 alunos e 40 atividades.
- `staleTime` de 60 s evita releitura.
- Não há virtualização nem dizem o que fazer com 200 atividades na ficha. A lista de atenção é só um subconjunto, então o risco é baixo.
- Não há imagem nem upload.
- Não há teste de e2e com throttling de CPU e de rede, só os perfis `chromebook` e `celular`.

**Celular:**
- A ficha vira folha de baixo a 360 px.
- Os nomes têm alvo de 44 px.
- Não há rolagem horizontal (§4).
- Nada depende de hover.
- O e2e roda nos perfis `chromebook` e `celular` (§4b).
- Nenhum fluxo exige o celular.

**Português do Brasil:**
- A tela escreve a frase do motivo a partir do tipo (§4 e §9), então nenhum identificador técnico vaza.
- Datas saem como "12/11".
- Os textos do §9 e do §4 estão em português.

**Erro diz o que fazer:** "mensagem e Tentar de novo" está previsto, mas o texto da mensagem não está escrito. Está como recomendação.

**Bloqueantes:** nenhum. As regras com veto estão cobertas pelo desenho, sem ponto implícito:
- **Perfil individual e D88:** só correção aprovada e entrega, sem Tutor, tempo ou saída da aba (§7b).
- **Regra 20, item 5 (autorização por objeto):** o alcance vem antes de tudo, com `NAO_ENCONTRADO` igual ao inexistente (§5 e §6).
- **DTO explícito:** `/evolucao` sem id nem nome de aluno, com teste de busca no JSON (`cenarios.md` §1, RF3).
- **Piso de 3 aplicado na API:** o piso é aplicado na API, não só na tela (decisão 4).

**Recomendações:**
1. Acrescentar em `cenarios.md` §4 os estados carregando, vazio ("Nenhuma correção aprovada ainda: aprove o lote de uma atividade para ver a evolução") e erro de Hoje › Acerto por habilidade.
2. Escrever o texto exato do erro, por exemplo "Não foi possível carregar. Tente de novo em instantes", e conferir no e2e que o erro da ficha não derruba a lista.
3. Dizer no §9 que a lista e a ficha seguem a turma da escola ativa do seletor (D87), e confirmar isso no e2e.
4. Para o Chromebook, definir um limite de itens visíveis ou virtualização para a ficha com muitas atividades, e rodar o e2e com throttling.
5. Pedir contraste e alvo de 44 px também no botão de fechar a ficha.
6. Em Hoje, que é projetada, o "Ver quem" continua mostrando nomes na mesma aba (decisão 3). Vale confirmar que ele só abre por clique explícito e fecha ao sair da aba, para o argumento do PRD (§1) não se perder.

Arquivos lidos:
- `tasks/prd-atencao-na-turma/prd.md`
- `tasks/prd-atencao-na-turma/techspec.md`
- `tasks/prd-atencao-na-turma/cenarios.md`

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 13:13:20 · `tasks/prd-atencao-na-turma/revisao-spec.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela, coluna ou migration nova (§3). As leituras usam tabelas que já existem, e conferi o schema de cada uma: correcao, entrega, atividade_aplicada, artefato, tentativa_atividade, vinculo e contestacao_de_questao têm escola_id e ano_letivo_id; usuario e disciplina têm escola_id e não variam por período; habilidade_bncc é pública, a exceção da regra 10, item 1. Todos os ids são uuid (uuidv7).
Queries verificadas: as três rotas `GET /v1/turmas/:id/atencao`, `GET /v1/turmas/:id/alunos/:alunoId/ficha` e `GET /v1/turmas/:id/evolucao` (§4); os fatos (a) a (d) do §5; o alcance pelo `DesempenhoRepository.disciplinasDaProfessora` reaproveitado, que conferi: filtra por `requireEscolaId()`, `requireAnoEmCurso()`, o usuário da sessão, o papel professor e o vínculo `confirmado`; e a regra do §6 de "todo join pela escola e pelo ano".
Teste de isolamento: presente e efetivo (cenarios.md §2, cada caso com a sua mutação e a exigência de ficar vermelho)
Bloqueantes: nenhum
Recomendações:
- Techspec §5, passo 5: a ficha trata só o vínculo de aluno `confirmado` (ficha inteira), o `encerrado` e o usuário desativado (`saiuDaTurma`), e a ausência de vínculo (`NAO_ENCONTRADO`). Os estados `pendente` e `contestado` do vínculo de aluno ficam sem regra. Recomendo dizer que respondem `NAO_ENCONTRADO`, igual ao inexistente, e pôr a linha correspondente no cenarios.md §2 (mutação: "aceitar vínculo de aluno em qualquer estado não encerrado").
- cenarios.md §2: o caso "Coordenação e aluno nas três rotas" não cita a rede. O teste geral de `packages/shared/src/permissao/matriz.test.ts:34` já cobre a rede, mas vale um caso para a célula `atencao_na_turma` ser `nunca` para coordenação, aluno e rede, no padrão dos testes I9.
- cenarios.md §2, segunda linha: falta listar quais métodos novos do repository entram na repetição com a escola trocada e com o ano trocado (precedente `segunda-chamada.int.test.ts:425`). Recomendo exigir todos, inclusive o de contestações da ficha e o de aplicações com `segunda_chamada_de` e `origem_id`, para nenhum método novo ficar fora do teste de isolamento no nível do repository.
```

Como cada item da lista foi tratado:
1. **escolaId e anoLetivoId:** não se aplica a tabela nova, porque não há nenhuma. As tabelas lidas cumprem a regra.
2. **Escopo pelo token:** a Tech Spec garante (§5, alcance; §6).
3. **escolaId vindo do cliente:** não há. As rotas só recebem `:id` e `:alunoId` (§4).
4. **Teste de isolamento:** garantido (§6 e cenarios.md §2). Se a cláusula da escola, do ano ou do vínculo `confirmado` sair, o teste correspondente quebra.
5. **Existência revelada:** garantido. `NAO_ENCONTRADO` é igual ao inexistente nas três rotas, inclusive para o papel `nunca` e para o id malformado pelo `IdPipe`. `/evolucao` sai sem id ou nome de aluno, com schema estrito (§4).
6. **UUID:** garantido pelo `IdPipe` (cenarios.md §2).
7. **Camada rede:** a rede fica `nunca` nas três ações (§2, matriz). Não há leitura agregada nova para ela.
8. **`@Unscoped()`:** a Tech Spec declara que não há nenhum (§6).

Arquivos lidos:
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- tasks/prd-atencao-na-turma/prd.md
- apps/api/src/atividade/desempenho/desempenho.repository.ts

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-04 13:14:13 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

O desenho está quase todo certo do lado da regra 20. Ele não guarda nada novo, não chama IA, não manda nada para fora, deixa coordenação e rede em `nunca` e confere a autorização por objeto. O bloqueante é um só: em `/evolucao`, o piso de 3 que o próprio desenho exige se desfaz por subtração dentro da mesma resposta.

**Item a item**

| Item | Situação | Onde |
|---|---|---|
| Campo novo na tabela do `docs/lgpd.md` | Não há campo novo. "Precisa de atenção" é calculado na leitura e não é gravado | §3, §7; PRD §8 |
| Campo proibido para aluno | Nenhum é tocado | §7 |
| Adaptação, não diagnóstico | Não se aplica. A adaptada só entra como versão da atividade | §1, §13 |
| DTO explícito | Garantido. Os três contratos têm schema estrito, `/evolucao` não leva id nem nome de aluno, e a contestação sai sem justificativa e sem quem decidiu | §4; cenários RF1, RF2, RF3 |
| Autorização por objeto | Garantida. A escola e o ano vêm do contexto, o professor precisa de vínculo `confirmado` e só entram as disciplinas dele. Na ficha, aluno de outra turma, mesmo da mesma professora, dá `NAO_ENCONTRADO` | §5 (alcance e passo 5), §6; cenários §2 |
| "Não encontrado" igual a "sem permissão" | Garantido. Lista vazia, `nunca` na matriz e id malformado respondem `NAO_ENCONTRADO` | §5, §6; cenários §2 |
| Bucket e URL assinada | Não se aplica | — |
| Convite | Não se aplica | — |
| Exportação | Não se aplica | — |
| Erro sem stack | Garantido. Nenhum código novo, vale o filtro global | §4 |
| Log | Garantido. Só ids e códigos | §7 |
| Auditoria | Não é exigida aqui. É leitura do professor da própria turma, e a regra 20, item 10, cobre a coordenação e a rede, que ficam em `nunca` | §5 passo 7, §7 |
| IA e envio externo | Não se aplica | §8, §7 |
| Conversa de tutor longe da rede | Garantido. Não lê `sinal_tutor` nem `mensagem_tutor`, e a rede fica em `nunca` | §2, §7; cenário RF2 |
| Ciclo de vida e retenção | Nada novo. Lê o que já tem retenção (`trabalho_do_aluno`, vínculo) | §7, §7c |
| Seed | Implícito. Os cenários §4b e §13 falam em "semente", mas não escrevem que é sintética | §13; cenários §4b |
| Pergunta de fechamento | O código responde. Nada é gravado nem enviado, e os fatos de origem (tentativa, correção, contestação) já estão no arquivo do titular | §7 |

```
VEREDITO: REPROVADO
Campos pessoais tocados: nome do aluno; acerto por habilidade e atividade (correcao.por_habilidade), entrega (tentativa_atividade.enviada_em), contestação (contestacao_de_questao, sem justificativa nem decidida_por), início do vínculo (vinculo.decidido_em). Tudo só leitura.
Fora da tabela de dados do docs/lgpd.md: nenhum. Nada é gravado; a nota "calculado na leitura" entra em docs/lgpd.md (§7).
Autorização por objeto: ok (§5 alcance e passo 5, §6, cenários §2)
Logs: limpos (§7: só ids e códigos)
Auditoria: não exigida (leitura do professor da própria turma; coordenação e rede `nunca` na matriz, §2)
Envio externo: nenhum; sem IA, sem prompt, sem memória do Tutor (§7, §8)
Seed/fixture: implícito; a semente das fotos e do e2e não diz que é sintética
Bloqueantes:
  1. Tech Spec §4, linha de `/evolucao`, e §5 passo 6. O piso de 3 (decisão 4, RF4, D88 item 5) vale para
     o ponto por atividade, mas `porHabilidade[].acertos` e `total` saem sem piso e somam
     todos os pontos. Isso desfaz o piso de duas formas.
     (a) Habilidade com uma atividade só, de 2 alunos corrigidos: a barra de Hoje, que é a tela
         projetada (§9, "a barra de hoje"), mostra o acerto desses 2 enquanto o ponto diz
         "Menos de 3 alunos corrigidos".
     (b) Habilidade com uma atividade de 25 corrigidos e outra de 2: o acerto da habilidade
         menos o do ponto visível dá exatamente o acerto dos 2, na mesma resposta.
     Correção exigida:
       - a soma por habilidade entra só com os pontos que têm 3 ou mais corrigidos;
       - `porHabilidade[]` ganha `alunosCorrigidos` em contagem projetada, e `acertos`/`total`
         só saem com 3 ou mais alunos distintos corrigidos;
       - §9 diz o que a barra mostra sem número ("Menos de 3 alunos corrigidos");
       - o cenários.md, linha RF4, ganha os dois casos acima como teste de integração em
         `evolucao.int.test.ts`. Mutações que o teste precisa derrubar: somar todos os pontos
         na habilidade; tirar o piso da habilidade.
Recomendações:
  - O §13 e os cenários §4b devem dizer que a semente é sintética (nomes inventados), como
    pede a regra 20, item 17.
  - O §2 deve listar `docs/lgpd.md` entre os arquivos alterados, para alguma tarefa ser dona
    da nota "calculado na leitura" prometida no §7.
  - Os cenários §2 devem incluir a rede, ao lado de coordenação e aluno, nas três rotas.
    Hoje só o teste genérico da matriz cobre.
  - `docs/lgpd.md`, linha da lista de nomes (~94), diz que o professor da turma antiga
    "continua vendo o trabalho que o aluno fez lá". O §5 passo 5 e o "Por aluno" de hoje
    escondem esse trabalho. A ficha está do lado mais restritivo, então nada vaza, mas o mapa
    de dados precisa ser alinhado ao código nesta fase.
  - O §4 chama a alternativa da contestação de "alternativa marcada", e o mapa
    (`docs/lgpd.md`, ~65) diz que é "a alternativa que o aluno acha certa". O contrato deve
    usar o nome do mapa para não sair a resposta errada.
```

Arquivos auditados:
- tasks/prd-atencao-na-turma/prd.md
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-04 13:15:09 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum. A F6e não grava nada (Tech Spec §1, §3, §5 passo 7, §7c "Migration e volta"). A tabela `nota` não existe nesta fatia (cabeçalho de `packages/core/src/db/schema/correcao.ts`), e a correção usada é determinística e objetiva. Todos com autor humano? Não se aplica, porque não há escrita.

Decisão autônoma sobre aluno: ausente. "Precisa de atenção" é só aviso para o professor olhar. Não dispara fila, notificação à família, encaminhamento nem efeito sobre a trajetória (§5 passo 7, §7b).

Aprovação registrada: ok. Não há saída de IA (§8 "Nenhum"). Os números vêm só de lote `aprovada`, que já carrega o registro da validação (D56). O `substituida` fica fora e o aprovado anterior vale até a nova aprovação (§5, alcance; cenário RF2 da borda 5). A exceção do tutor (D47) não aparece em nenhum outro lugar.

Supervisão do tutor: ok. A F6e não lê `sinal_tutor` nem `mensagem_tutor` (§7, cenário RF2). O piso de 3 só muda o título em Hoje. O "Ver quem" continua com os nomes, conforme a decisão 3 e o cenário RF4 com os 2 nomes. O sinal de atenção humana (D36) continua visível, como "menos de 3" e não como zero.

Autonomia declarada e visível: não se aplica, porque não há agente nem IA (§7b). A decisão 1 ("sem chave" em `FUNCOES`) fecha o ponto 3 de 1.7 da AIA de sinais. Com isso a AIA revista passa a dizer que nenhuma chave alcança esta função (§7b, RF6).

Os outros itens da lista:
- **Auditoria (item 6):** não se aplica, sem saída de IA. A origem de cada número vem escrita na ficha (§9).
- **Supervisão não é vigilância (item 7):** ok. O motivo é uma união fechada de dois tipos (`abaixo_da_metade`, `nao_enviou`), com schema estrito. Não entra Tutor, tempo, saída da aba nem comparação com colegas (§4, §7b).
- **D55 (item 8):** não se aplica. O `correcao.por_habilidade` é só de objetiva.
- **Medir o professor (item 9):** ok. A coordenação está como `nunca` nas três rotas (§2, cenário §2), sem auditoria de uso e sem métrica nova (§7, §7c).

Bloqueantes:

1. **Tech Spec §5 passo 3 (`atividadesDevidas`), §4 ("Entrega" na ficha) e `cenarios.md` §1 RF1.** O "Não enviou" é calculado como "sem tentativa enviada". Mas quando a professora encerra a prova, o aluno que ainda tinha tempo fica com `enviada_em` nulo e mesmo assim é corrigido com o que salvou.
   - O comportamento está em `packages/core/src/atividade/encerramento.ts:61-63` e é provado em `apps/api/src/atividade/prova-online-aluno.int.test.ts:466` (a Bia fica com `[null, null]` e tem correção).
   - O resto do sistema já trata esse aluno como entregue. O acompanhamento mostra `enviou` (`apps/api/src/atividade/extensao.int.test.ts:437`).
   - Com o desenho atual, esse aluno entra em "Precisam de atenção" com "Não enviou: Prova de frações", enquanto a mesma ficha mostra "Prova de frações: 3 de 4". Fica um fato falso, numa marcação nominal de alto risco sobre um menor, e o que sustenta essa marcação é ser "fato declarado e verificável" (D57, D88; regra 70, quadro de perfilização).
   - **Correção exigida:**
     - O §5 passo 3 passa a definir que a atividade foi entregue quando há tentativa enviada **ou** correção do aluno no lote aprovado da atividade. Isso cobre a tentativa levada com o salvo no encerramento; o `envio` derivado `encerramento` segue o acompanhamento.
     - O §4 elimina a combinação `nao_enviou` com correção `aprovada`.
     - O `cenarios.md` §1 RF1 ganha o caso "encerrada pela professora com o aluno ainda no tempo: corrigido e sem `nao_enviou`", com a mutação "contar só `enviada_em`".

Recomendações:
- **§9 e `cenarios.md` §1:** "Das correções que você aprovou" e "Só das correções que você aprovou" pode ser falso. O lote pode ter sido aprovado por outro professor da mesma disciplina, ou por quem tinha a turma antes. Melhor dizer "das correções aprovadas nas suas disciplinas".
- **Cenário RF2:** incluir a tabela das saídas da aba (D70) na lista do que o repository não importa. Ela nunca pode ser somada por aluno, e hoje só `sinal_tutor` e `mensagem_tutor` estão citados.
- **Prova no papel:** um cenário de RF1 com `envio = 'papel'` contando como enviou. Vale registrar na AIA que, no papel, "Não enviou" quer dizer "sem folha lançada".
- **Etapa 6 da AIA (RF6), sobre a decisão 1 ("sem chave"):** descrever com franqueza o que existe de suspensão.
  - Suspender `correcao_de_objetiva` congela o `abaixo_da_metade`, e o `nao_enviou` continua.
  - A retirada é pela correção do gabarito e pela contestação.
  - Se isso basta para o "procedimento de suspensão" da D60 e da etapa 6 do MEC fica marcado **[advogado]**.
  - Na mesma etapa, deixar claro o caminho de contestação de cada motivo, inclusive o "não enviou".
- **PRD §9 ("professores que abrem a ficha"):** a Tech Spec diz "Métrica: nenhuma nova". Se um dia for medida, só agregada (D64) e nunca por professor. Melhor dizer isso no PRD, ou tirar a métrica.
- **Governança e dossiê:** explicar que "Precisa de atenção" é regra fixa, não IA, e que nenhuma chave a suspende. Assim a coordenação responde à família apontando para uma tela.

Arquivos auditados:
- tasks/prd-atencao-na-turma/prd.md
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md

## test-engineer · 1ª rodada · REPROVADO · 2026-12-04 13:15:17 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:** os três requisitos de leitura (RF1/RF2: lista e ficha; RF3: evolução sem nome; RF4: piso de 3; RF5: só as disciplinas da professora e só correção aprovada); as cinco bordas do PRD §7 (faltou e enviou na segunda chamada, transferido, duas disciplinas, chegou em maio, gabarito corrigido com recorreção pendente); isolamento e alcance nas três rotas (escola B, ano trocado, escola sem ano em curso, vínculo encerrado e outro aberto, para a professora e para o aluno); permissão (coordenação, rede e aluno com `nunca`; id malformado); a corrida de leitura da §3; o contrato (schema estrito, `no-store`, tetos com `truncada`); as telas (sem cor de erro, ficha fora do endereço, foco, piso no texto).

**Cobertos:** a regra da D88 na unidade (as três mutações de limiar estão certas: `≥2`, `≥4`, `<`); a questão sem habilidade; lote pendente e lote substituído; "não enviou" com a segunda chamada aberta e depois enviada; versão adaptada enviada ou ainda aberta; chegou em maio na lista; transferido na lista e na ficha; aluno de outra turma na ficha; duas disciplinas (no nível do alcance); `/evolucao` sem id nem nome, com busca no JSON; `pisoDeTres` e o ponto com 2 corrigidos; Hoje sem `/desempenho`; os textos de "menos de 3" em `sinais.test.ts`. O isolamento da §2 já traz escola B, ano trocado no repository, escola sem ano em curso, vínculo da professora encerrado na turma e aberto em outra, vínculo pendente ou contestado, `alunoId` de outra turma ou escola, coordenação e aluno, e o `IdPipe`. Os precedentes citados existem: fixtures, `segunda-chamada.int.test.ts:415/425`, `atividade-isolamento.int.test.ts:161`, `WriteBlockTrigger`.

**Bloqueantes:**

1. **A corrida da `cenarios.md` §3 não tem ordem que chegue à cláusula, e não fica vermelha na troca.**
   - O `repeatable read` (Tech Spec §5.1) só faz fechar as consultas de **uma** requisição. Ele não pode fazer `/atencao` e `/ficha`, que são duas requisições, concordarem com uma aprovação no meio. Assim como está escrito, o teste fica vermelho com ou sem a mutação, ou então compara dois números da mesma consulta (o motivo e o `porHabilidade`, ambos do fato (a)) e fica verde com ou sem a mutação.
   - O `WriteBlockTrigger` segura a escrita. Para o commit cair entre dois comandos de uma transação de leitura, quem precisa parar é a **leitura**.
   - Correção exigida: uma requisição só (`/ficha` ou `/evolucao`). O teste segura, numa conexão de apoio, um `lock table <tabela lida só por um fato posterior, por exemplo tentativa_atividade ou contestacao_de_questao> in access exclusive mode`. Confirma com `esperarNaTrava(pool, '%<tabela>%')` que a requisição já passou do primeiro comando, que é quando o snapshot nasce. Faz então o commit de uma aprovação ou da semente do lote por SQL, que não toque a tabela travada, e solta a trava.
   - A asserção tem de juntar números de **consultas diferentes**: na ficha, `entregas[].correcao = 'aprovada'` contra a atividade aparecer em `porHabilidade[].atividades`; na evolução, `lotesAprovados` contra as atividades de `porHabilidade`. A Tech Spec §5.1 precisa fixar a ordem dos fatos, para a tarefa saber qual tabela travar.
   - Retirar da §3 a frase de que lista e ficha "fecham entre si".

2. **Cláusulas novas da Tech Spec sem cenário nem mutação.**
   - §4: o `Cache-Control: no-store` nas três rotas. Precedente: `recusa.int.test.ts:211`. Mutação: tirar o cabeçalho.
   - §4: os tetos (200 alunos, 200 atividades, 60 habilidades, 700 contestações com as abertas primeiro) e `truncada`. Precedentes: `recusa.int.test.ts:613` e `folhas.int.test.ts:250`. Mutações: tirar o `limit`, e ordenar as contestações sem as abertas primeiro.
   - §5.4 e §5.5: o "usuário ativo" (aluno desativado, com vínculo confirmado, fora da lista e com `saiuDaTurma: true` na ficha). Mutação: tirar o filtro de usuário ativo.
   - §5.6: a evolução soma "os alunos na turma agora". Falta um transferido com acertos aprovados na turma antiga, que não pode entrar em `/evolucao`. Isso também é o caso "vínculo encerrado e outro aberto" que falta nessa rota. Mutação: somar toda correção aprovada da turma.
   - §5.1 (c): a tentativa só conta **enviada**. Aluno que começou e não enviou (`responderProva(..., enviar=false)`) numa atividade encerrada segue com `nao_enviou`. Mutação: contar a existência da tentativa.
   - §1: o título da atividade é o do original, e a data é a menor `aplicada_em` fora das segundas chamadas. Caso: segunda chamada e versão adaptada com outra data. Mutação: usar a data ou o título da aplicação.
   - §4: as entregas da ficha só desde `desde`, com `enviou`, `nao_enviou`, `aberta` e a correção `aprovada`, `esperando_voce` ou nenhuma. A linha do RF2 só tem a mutação "outra função de motivos". Mutação: tirar o `desde` das entregas.

3. **RF4: o piso de `alunosAbaixoDaMetade` não está na API.** A Tech Spec §4 o define como contagem projetada, mas só há cenário para `alunosCorrigidos`. Correção exigida:
   - um teste de integração com 2 alunos abaixo da metade dando `'menos_de_3'` (mutação: devolver o número cru nesse campo);
   - um teste de unidade em que o `contagemProjetadaSchema` recusa `1` e `2` (mutação: `z.number()` sem o piso).

4. **RF5 por consulta.** A mutação única `disciplinas = 'todas'` só derruba o alcance. Cada fato da Tech Spec §5.1 (acerto, aplicações, tentativas) e as contestações da ficha precisam do filtro de disciplina. Correção exigida: semear na Matemática um lote aprovado abaixo da metade, uma atividade encerrada sem envio e uma contestação, e conferir que a professora de Física não vê nenhum dos três. Uma mutação por consulta: tirar o filtro de disciplina do fato (a), depois o do (b), depois o das contestações.

5. **A ficha com vínculo de aluno `pendente`, `contestado` ou `recusado` não está definida.** A Tech Spec §5.5 só fala de "confirmado", "encerrado" e "sem vínculo". Uma reivindicação não aprovada (D4) não pode cair em `saiuDaTurma: true`. Correção exigida: a Tech Spec diz que é `NAO_ENCONTRADO`, e o teste cobre os três estados. Mutação: tratar todo vínculo que não está confirmado como "saiu".

6. **Permissão para a rede.** A Tech Spec §2 dá `nunca` também à rede na matriz. A §2 do `cenarios.md` cobre só coordenação e aluno. Correção exigida: a rede nas três rotas e a asserção em `packages/shared/src/permissao/matriz.test.ts`. Mutação: dar `agregado` à rede.

7. **A `cenarios.md` §4 (telas) não diz arquivo, camada nem mutação**, e o cabeçalho do documento promete as três coisas em cada linha. Correção exigida: dar o teste (`*.test.tsx`) e a mutação, pelo menos, para:
   - os motivos sem cor da família `erro` (RF1). Mutação: classe de erro no motivo;
   - a ficha fora do endereço (regra 50, item 7). Mutação: abrir por parâmetro de busca;
   - o foco voltando ao nome;
   - "Saiu da turma" sem número;
   - a ficha aberta também por "Por aluno" (Tech Spec §9);
   - a falha de uma leitura que não derruba as outras (Alunos e Hoje, Tech Spec §7c);
   - a linha de onde vêm os números (RF2).

**Recomendações:**
- Regra de negócio do PRD §6, "nunca de Tutor, tempo ou saída da aba": hoje fica a cargo do schema estrito com dois `tipo` e da leitura do revisor. Um teste de integração com `sinal_tutor` de "travou" e saídas da aba semeados, para um aluno com acerto acima da metade, que siga fora da lista e da ficha, deixa isso visível.
- Prova no papel (F6b): um cenário em que a tentativa com `envio = 'papel'` conta como enviada. Mutação: filtrar o envio online. Vale também deixar escrito o que acontece com a folha não lida quando a prova se encerra.
- Desempate por id entre dois alunos de mesmo nome: o valor esperado deve vir de ordenar os ids, e não da ordem de criação (regra 40: o v7 não desempata linhas do mesmo milissegundo). Mutação: tirar o `id` do `order by`.
- O isolamento no repository (§2, linha 2) deve percorrer cada método do repository novo (alcance, os fatos de (a) a (d), contestações), como o precedente `segunda-chamada.int.test.ts:425`, e não um método só.
- O acerto por habilidade em `/evolucao` sai sem piso (a decisão 4 fala só do ponto). Se a turma tem 1 ou 2 corrigidos numa habilidade, a barra projetada mostra o acerto deles. Vale a Tech Spec dizer se isso é intencional e ter um teste do que for decidido (cabe ao `conformidade-reviewer`).
- Aluno que saiu e voltou para a mesma turma: o `desde` é o do vínculo atual. Faltam esse caso e o da fronteira em que `aplicada_em` é igual a `decidido_em` ("em ou depois").
- A ordem de data dos pontos em `/evolucao` não tem cenário (só a da ficha tem).
- A medida de 500 ms da Tech Spec §7c deve continuar sendo medida com `EXPLAIN`, e nunca uma asserção de tempo no vitest.

Arquivos auditados:
- tasks/prd-atencao-na-turma/prd.md
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- apps/api/test/write-block-trigger.ts

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 13:18:27 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: APROVADO

O bloqueante da rodada 1 está resolvido, e as correções desta rodada não abriram outro problema de dado pessoal. As seções citadas são de `tasks/prd-atencao-na-turma/techspec.md`. Os cenários estão em `tasks/prd-atencao-na-turma/cenarios.md`.

**Como o bloqueante foi resolvido**
- **Tech Spec §5, passo 6:** o ponto com menos de 3 corrigidos não entra na soma da habilidade, que soma só os pontos com 3 ou mais. Se nenhum ponto chega a 3, a habilidade também sai sem acertos. Dentro de uma mesma resposta, a soma da habilidade é igual à soma dos pontos que aparecem. Por isso nem a barra nem a subtração entre a habilidade e os pontos chega ao acerto de 1 ou 2 alunos.
- **Tech Spec §4:** a habilidade ganhou `alunosCorrigidos` em contagem projetada, e `acertos`/`total` agora seguem a §5.6. O schema continua estrito e sem id ou nome de aluno.
- **cenarios.md §1, RF4:** há cenário com mutação para os dois casos. A habilidade com um ponto de 2 sai sem acertos. Com um ponto de 25 e outro de 2, acertos e total são iguais aos do ponto de 25. As mutações são "somar todos os pontos" e "tirar o piso da habilidade". O `contagemProjetadaSchema`, que recusa 1 e 2, e o `alunosAbaixoDaMetade: 'menos_de_3'` na API também ganharam teste.

**O que mais conferi no diff**
- Nenhum campo novo e nenhuma migration. O `docs/lgpd.md` entrou na lista de arquivos (§2) com a nota "calculado na leitura" e a linha da lista de nomes alinhada ao "Saiu da turma".
- Autorização por objeto: os vínculos `pendente`, `contestado` e `recusado` dão `NAO_ENCONTRADO` na ficha (§5, passo 5). A rede foi testada nas três rotas e na matriz (cenarios §2).
- O repository não lê `sinal_tutor`, `mensagem_tutor` nem `saida_da_aba` (§5.1), e há cenário com sinal `travou` e saídas da aba semeados (RF1).
- `no-store` tem cenário e mutação. A semente é sintética, com nomes inventados (cenarios, cabeçalho e §4b; §13).
- A contestação mostra "a alternativa que o aluno acha certa", sem justificativa e sem quem decidiu.

**Formato**

Campos pessoais tocados: nome do aluno; acerto por habilidade e atividade, entrega e contestação (`trabalho_do_aluno`). Tudo é só leitura e calculado na hora.
Fora da tabela de dados do docs/lgpd.md: nada. Não há campo novo, e o mapa ganha só a nota "calculado na leitura" (§2, §7).
Autorização por objeto: ok. Alcance pelo vínculo `confirmado` da professora e pelas disciplinas dela (§5). Ficha só com vínculo de aluno nesta turma, e os não confirmados dão `NAO_ENCONTRADO` (§5.5). Coordenação, aluno e rede são recusados nas três rotas (cenarios §2).
Logs: limpos. Só ids e códigos (§7).
Auditoria: não se aplica. É a leitura do professor da própria turma, e a regra 20, item 10, não pede auditoria nesse caso (§7).
Envio externo: nenhum. Não há IA, prompt, memória do Tutor nem indicador de professor (§7, §8).
Seed/fixture: sintético. Nomes inventados (cenarios §4b; Tech Spec §13).
Bloqueantes: nenhum.
Recomendações:
1. **§4 e §5.6:** definir de quais pontos vem o `alunosCorrigidos` da habilidade. O mais coerente é contar só os alunos dos pontos que entram na soma, para que a barra e a contagem ao lado falem dos mesmos alunos. Como está, não expõe acerto de ninguém, mas pode mostrar "26 corrigidos" ao lado de uma barra de 25.
2. **§13 ou etapa 6 da AIA do diagnóstico:** escrever que o piso vale para cada leitura e não resiste a comparar leituras de dias diferentes. Por exemplo, um ponto de 25 que passa a 26 com uma segunda chamada de 1 aluno, ou que cai de 4 para 3 com uma transferência. Isso não vaza nada novo para quem lê: o único leitor é a professora da turma, que já vê o acerto de cada aluno na ficha. Mas se Hoje for projetado em sala, fica registrado o limite do que o piso protege.

## conformidade-reviewer · 2ª rodada · REPROVADO · 2026-12-04 13:19:20 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum. As três rotas só leem, sem fila e sem escrita (Tech Spec §5 passo 7, §3). Todos com autor humano? Sim, porque não há escrita.
Decisão autônoma sobre aluno: ausente. A spec só mostra um aviso para o professor olhar (§7b, regra 70 item 2).
Aprovação registrada: ok. A conta da habilidade e da evolução lê só lote `aprovada` (§5 alcance e fato (a)). O lote pendente aparece só como `esperando_voce` e na existência da entrega, sem número.
Supervisão do tutor: ok. A spec não lê `sinal_tutor`, `mensagem_tutor` nem `saida_da_aba` (§5 passo 1). O cenário RF1 com "travou" e saídas da aba semeados é novo e cobre isso.
Autonomia declarada e visível: sim. Não há agente nem IA (§7b, §8), e não há nada a declarar.

**O bloqueante da rodada 1 foi resolvido só em parte.** O caso exato da rodada 1 está coberto: o aluno corrigido no encerramento, com lote pendente ou aprovado, deixa de aparecer como "Não enviou" (cenário RF1 novo, mutação "contar só `enviada_em`"). Só que a correção prendeu o fato "entregou" à existência de uma correção, e com isso o mesmo erro voltou por outro caminho.

Bloqueantes:
- **Tech Spec §5 passo 3, §7b e `cenarios.md` §1 RF1 (linha "tentativa começada e não enviada, sem correção").**
  - **O problema:** a §5.3 define entrega como "tentativa com `enviada_em` **ou** com correção em lote". Quando a função `correcao_de_objetiva` está suspensa, o encerramento fecha a aplicação mas não cria lote (`packages/core/src/atividade/encerramento.ts:66` e `:134`). O aluno que ainda estava no tempo fica com a tentativa salva, sem `enviada_em` e sem correção, e vira "Não enviou" mesmo tendo feito a prova. A §7b registra isso como intenção: "suspender `correcao_de_objetiva` congela o motivo de habilidade, e o 'Não enviou' segue".
  - **Professor e aluno veem coisas diferentes da mesma tentativa.** Para o aluno, ela já conta como enviada: `envioDaTentativa` devolve `envio: 'encerramento'` para toda tentativa em aplicação encerrada, sem olhar correção (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:58-64`). O professor veria "Não enviou".
  - **O cenário trava o erro.** Numa aplicação encerrada com a função ativa, toda tentativa é corrigida, até a sem resposta (`respostasPorAluno` cria entrada para toda tentativa, `correcao-de-objetiva.repository.ts:99-118`). Então "começada e não enviada, sem correção" só existe com a função suspensa. A mutação listada para derrubar esse cenário, "contar a existência da tentativa", é justamente a regra certa.
  - **É um sinal falso sobre o aluno** numa funcionalidade de alto risco (perfil acadêmico individual). E aparece justo quando a escola acionou o procedimento de suspensão da D60.
  - **Correção exigida:**
    1. Na §5.3, entrega passa a ser a tentativa com `enviada_em` ou **qualquer tentativa numa aplicação encerrada**, a mesma regra de `envioDaTentativa`, sem depender de lote. O estado do lote, lido no fato (c), serve só para o campo `correcao` da ficha.
    2. Na §7b, a frase passa a dizer que, com a função suspensa, o aluno que estava no tempo conta como entrega e o "Não enviou" vale só para quem não abriu a prova.
    3. Nos cenários de RF1, a linha "começada e não enviada, sem correção" sai. No lugar entram dois cenários:
       - Com `correcao_de_objetiva` suspensa, a professora encerra com o aluno ainda no tempo. Resultado esperado: sem `nao_enviou`, e a correção da entrega na ficha fica "nenhuma". Mutação: exigir correção ou lote para contar a entrega.
       - Tentativa começada numa segunda chamada ainda aberta não tira o motivo da original.
    4. Na §4, a data de `enviou` na ficha fica nula quando o envio é por encerramento ou no papel. O precedente é o mesmo `envioDaTentativa`: no papel, a hora é a da leitura da folha, não do aluno.

Nenhuma das outras correções desta rodada abriu problema da minha lista:
- O piso da habilidade na §5.6 e o cenário RF4 com os pontos de 25 e de 2.
- `NAO_ENCONTRADO` na ficha para vínculo pendente, contestado ou recusado (§5.5).
- A rede com `nunca` na matriz.
- A corrida numa requisição só.
- O texto "Das correções aprovadas nas suas disciplinas".
- A etapa 6 da AIA com **[advogado]**.
- A métrica do PRD §9, agregada (D64).

Não há indicador de professor, nota proposta (só existem `online_objetiva` e `papel_foto`, sem discursiva), inferência emocional nem comparação com colegas.

Recomendações:
- Na §5 passo 1 (c), dizer que o "estado do lote" lido é só para `correcao` na ficha, para não reabrir a dependência entre entrega e lote.
- Na etapa 6 da AIA (§7b), com a correção acima, a descrição da suspensão fica: "congela o motivo de habilidade; o 'Não enviou' segue contando quem abriu a prova como entrega".

Arquivos consultados:
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- packages/core/src/atividade/encerramento.ts
- packages/core/src/atividade/correcao-de-objetiva.repository.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts

## test-engineer · 2ª rodada · REPROVADO · 2026-12-04 13:20:01 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:** os mesmos da rodada 1, mais as duas correções que entraram por outros revisores:
- o piso na soma da habilidade em `/evolucao`;
- a entrega como tentativa enviada **ou** com correção no lote.

**Cobertos.** Dos sete bloqueantes da rodada 1, quatro estão fechados por inteiro e três em parte.

- **Corrida (§3): fechado.** A leitura vai na ordem (d), (b), (a), (c), (e) da §5.1. Conferi no código e na migration que nada antes do (c) toca `tentativa_atividade`:
  - o `acertosPorAlunoEHabilidade` lê `entrega`, `atividade_aplicada`, `artefato` e `correcao`;
  - a aprovação por SQL mexe em `entrega.estado` e grava `validacao_do_lote`, que não apontam para `tentativa_atividade`.

  Assim o `esperarNaTrava` só pega o (c), o snapshot já nasceu no (d), e a mutação `read committed` dá a resposta incoerente que o teste pede (`aprovada` sem o acerto).
- **Cláusulas da rodada 1, quase todas fechadas:**
  - `no-store`;
  - usuário desativado na lista e na ficha;
  - transferido fora de `/evolucao`;
  - tentativa começada e não enviada;
  - título e data da atividade com uma adaptada e uma segunda chamada;
  - entregas desde `desde`.

  Os tetos ficaram pela metade (bloqueante 1).
- **Piso de `alunosAbaixoDaMetade`: fechado.** Tem o teste de integração com `'menos_de_3'` e o `contagemProjetadaSchema` que recusa 1 e 2, com a mutação `z.number()`.
- **Ficha com vínculo `pendente`, `contestado` ou `recusado`: fechado** (§5.5 e a linha RF2).
- **Rede: fechado.** Entrou nas três rotas e na matriz, com a mutação `agregado`.
- **Piso na soma da habilidade: coberto** pela linha RF4 "um ponto de 25 e um de 2".
- **Entrega por correção sem `enviada_em`: coberta** na lista, com o lote pendente e com ele aprovado, e com a mutação "contar só `enviada_em`".
- **Recomendações da rodada 1 que entraram:** o sinal "travou" e as saídas da aba semeados, o papel, o desempate pelos ids ordenados, a fronteira `>=`, a ordem dos pontos, cada método do repository no isolamento e a semente sintética.

**Bloqueantes**

1. **Tetos pela metade (§4 da Tech Spec e `cenarios.md` §1, linha "Tetos").**
   - A §4 fixa quatro tetos: 200 alunos, 200 atividades, 60 habilidades e 700 contestações. Só os de atividades e contestações têm cenário. O de 200 alunos em `/atencao` e o de 60 habilidades (ficha e `/evolucao`) seguem sem bloco.
   - A §4 também não diz quais rotas levam `truncada`.
   - Correção: dizer em quais das três rotas cada teto vale e onde sai `truncada`, e pôr um cenário com o teto mais um e a mutação "tirar o `limit`" em cada teto que falta. Os dois primeiros itens da linha de tetos ficam como estão.

2. **`alunosCorrigidos` da habilidade em `/evolucao` sem definição e sem cenário (§4 e §5.6).** O campo é novo nesta rodada.
   - A Tech Spec não diz se ele conta os alunos distintos de todos os pontos ou só dos pontos com 3 ou mais.
   - Se conta todos, a barra mostra os acertos de uns alunos sobre a contagem de outros.
   - A linha RF4 "Habilidade com um ponto de 2 corrigidos" só confere que os acertos saem. Um número cru nesse campo passa.
   - Correção: definir o campo na §5.6 e afirmar o valor dele na linha RF4, com o caso de dois pontos de 2 alunos diferentes (4 alunos distintos, nenhum ponto com 3). Mutação: número cru, e contar todos os pontos.

3. **A correção da entrega abriu um buraco no contrato (§4 e §5.3).**
   - A §4 diz `enviou (data)`, mas a entrega reconhecida pela correção, do aluno ainda no tempo no encerramento, não tem `enviada_em`. A data fica indefinida, e um schema com data obrigatória quebra ou inventa um valor.
   - Correção: fixar na §4 de onde sai essa data (o encerramento da aplicação, por exemplo) ou deixá-la nula, e pôr uma linha RF2 com esse aluno na ficha: `enviou` e a data fixada. Mutação: ler só `enviada_em`.

4. **RF5 sem mutação no fato (c) (`cenarios.md` §1, linha RF5).** A exigência da rodada 1 era uma mutação por consulta. Estão o (a), o (b) e as contestações; falta o (c), as entregas.
   - O cenário de Matemática só tem uma atividade encerrada **sem** envio. Se o (c) não filtrar a disciplina e a ficha montar `entregas[]` a partir dele, a Física veria a entrega de Matemática e nenhum teste falharia.
   - Correção: semear uma tentativa enviada em Matemática, conferir que ela não aparece em `entregas[]` para a professora de Física, e pôr a mutação "tirar o filtro de disciplina do fato (c)". A outra saída é a §5.1 dizer que o (c) só lê as aplicações do (b), e o cenário provar isso.

5. **Telas (`cenarios.md` §4).**
   - **A linha "Ficha, carregando" sumiu nesta rodada.** A rodada 1 tinha "Ficha: carregando, erro". A regra 50, item 5, exige os quatro estados em toda tela. Correção: devolver a linha, com `FichaDoAluno.test.tsx` e a mutação "tirar o estado".
   - **A frase da D87, "trocar de escola fecha a ficha", não tem teste nem mutação.** É exatamente o que a rodada 1 exigiu em cada linha de tela. Correção: virar uma linha da tabela com arquivo e mutação (abrir a ficha, trocar a escola ativa e conferir que a ficha fechou; a mutação é manter a ficha aberta).

**Recomendações**
- Na linha "Contestações", devolver o vazio "Nenhuma contestação", que caiu nesta rodada.
- Dizer de que estados de lote vale a "correção em lote" que conta como entrega, e cobrir o lote `rejeitada` (estado válido em `entrega_estado_valido`).
- `/evolucao` "como o desempenho": um cenário com aluno desativado e vínculo confirmado fora da soma, porque o filtro de usuário ativo da evolução não tem mutação.
- Matriz: são nove células `nunca` (três papéis vezes três ações), não "as três".
- 44 px e "sem rolagem de lado": o e2e cita a medida, mas não diz qual mutação o derruba.
- Na ficha, se a pessoa tem vínculo `encerrado` e outro `pendente` na mesma turma, dizer qual vale (`saiuDaTurma` ou `NAO_ENCONTRADO`).

Os arquivos revistos foram:
- `tasks/prd-atencao-na-turma/techspec.md`
- `tasks/prd-atencao-na-turma/cenarios.md`

```
VEREDITO: REPROVADO
Cenários exigidos: RF1 a RF6, isolamento e alcance (três rotas, cada fato, rede), corrida numa requisição, piso na API, no schema e na soma da habilidade, entrega por enviada_em ou correção, quatro estados de cada tela
Cobertos: corrida §3; no-store; usuário ativo (lista e ficha); transferido em /evolucao; tentativa começada; título e data; entregas desde `desde`; piso de alunosAbaixoDaMetade (API e schema); piso na soma da habilidade; entrega por correção (lista); RF5 nos fatos (a), (b) e nas contestações; ficha com vínculo pendente, contestado ou recusado; rede; telas com arquivo e mutação
Bloqueantes: (1) Tech Spec §4: tetos de 200 alunos e 60 habilidades sem cenário, e onde sai `truncada` não definido; (2) §4 e §5.6: alunosCorrigidos da habilidade sem definição e sem cenário; (3) §4 e §5.3: data de `enviou` indefinida para a entrega por correção sem enviada_em, sem cenário na ficha; (4) cenarios §1 RF5: fato (c) sem tentativa de Matemática semeada e sem mutação; (5) cenarios §4: "Ficha, carregando" removida (regra 50, item 5) e a frase da D87 sem teste nem mutação
Recomendações: "Nenhuma contestação"; estados do lote que contam como entrega (rejeitada); desativado fora de /evolucao; nove células na matriz; mutação do e2e de 44 px; vínculo encerrado e pendente juntos na ficha
```

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-04 13:22:16 · `tasks/prd-atencao-na-turma/revisao-spec.md`

**VEREDITO: APROVADO**

O bloqueante da rodada 2 foi resolvido e as correções não abriram outro problema da minha lista.

**O bloqueante da rodada 2**
- **§5 passo 3:** a entrega agora é tentativa com `enviada_em` (inclui o papel) ou qualquer tentativa em aplicação encerrada. Não depende de lote e vale também com a correção suspensa. Conferi no código: segue a mesma regra de `envioDaTentativa`, em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:59-65`. Com isso o aluno que estava no tempo não vira "Não enviou" enquanto a tela dele diz "enviada".
- **§5 passo 1, fato (c):** a entrega sai de `tentativa_atividade`. O estado do lote só é lido para a coluna de correção da ficha.
- **§4:** `enviadaEm` vem nula no encerramento e no papel, e a correção pode ser `aprovada`, `esperando_voce` ou nenhuma. No papel o banco grava `enviada_em`; zerar o campo na saída repete o que a tela do aluno já faz.
- **§7b:** a suspensão congela só o motivo de habilidade. O "Não enviou" continua, e quem tem tentativa na prova conta como entrega.
- **`cenarios.md` §1, RF1 (linha 24):** o cenário cobre a correção ativa (lote pendente e aprovado) e a suspensa (sem lote). Tem as duas mutações certas, "contar só `enviada_em`" e "exigir correção ou lote", e confere a ficha com `enviadaEm` nula.

**O que as correções poderiam ter afetado.** Conferi os nove itens da lista contra o texto novo:
- Nenhuma escrita e nenhuma IA (§3, §5 passo 7, §8).
- O motivo não tem consequência automática (§7b).
- Nada lê `sinal_tutor`, `mensagem_tutor` ou a saída da aba (§5 passo 1). O RF1 da linha 33 testa isso com o sinal semeado.
- Não há tempo de uso nem comparação com colegas.
- O piso de 3 está na API, inclusive na soma da habilidade (§5 passo 6).
- Não há discursiva nem redação: o acerto vem só de `correcao.por_habilidade` da objetiva aprovada.
- Não há métrica de professor.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum (três leituras, sem escrita, sem fila; Tech Spec §3, §5 passo 7) — todos com autor humano? sim (não há caminho)
Decisão autônoma sobre aluno: ausente ("Precisa de atenção" é leitura do professor da turma, sem consequência automática nem gravação; §7b, §7)
Aprovação registrada: ok (nenhuma saída de IA; o acerto só conta de lote `aprovada`, o `substituida` fica fora; §5 Alcance)
Supervisão do tutor: ok (o Tutor não é lido nem alimentado; §5 passo 1, §7)
Autonomia declarada e visível: sim (não há agente; a suspensão de `correcao_de_objetiva` e o efeito dela no motivo estão descritos no §7b e vão para a etapa 6 da AIA)
Bloqueantes: nenhum
Recomendações:
- cenarios.md, precedentes: citar apps/api/src/atividade/atividade.int.test.ts:531 (encerrar com `correcao_de_objetiva` suspensa, por `suspensao_de_funcao`) como fixture do cenário RF1 da linha 24.
- Tech Spec §5 passo 3: avisar que `AtividadeAplicadaRepository.quemEnviou` (atividade-aplicada.repository.ts:507-528) não serve aqui. Ele conta só `enviada_em` e deixa convocável para segunda chamada quem a professora cortou no encerramento. Reaproveitá-lo traz o bug de volta. O cenário da linha 24 pega isso, mas a frase evita o erro antes do teste.
- Tech Spec §7b: trocar "quem abriu a prova" por "quem começou a prova". Ler a prova não grava tentativa; quem cria a tentativa é `comecar`.
- Tech Spec §4, Entrega: dizer o que a ficha mostra quando o limite do aluno venceu e a aplicação segue aberta. O aluno vê "enviada" e a ficha diria `aberta`. Não gera "Não enviou", mas a tela pode explicar a diferença.
- Ficam registradas as recomendações da rodada 2 (o piso vale por leitura e vai para a etapa 6 da AIA).
```

Arquivos lidos: `tasks/prd-atencao-na-turma/techspec.md`, `tasks/prd-atencao-na-turma/cenarios.md` e `tasks/prd-atencao-na-turma/revisao-spec.md`. Para o código, também `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` e `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`.

## test-engineer · 3ª rodada · REPROVADO · 2026-12-04 13:23:32 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:** os cinco bloqueantes da rodada 2, a correção do `conformidade-reviewer` e o que essas mudanças afetam.

**Cobertos:**
- **Tetos.** A Tech Spec §4 diz agora, rota por rota, qual teto vale e onde sai `truncada`: `/atencao` corta em 200 alunos, a ficha em 60 habilidades, 200 atividades e 700 contestações, e `/evolucao` em 60 habilidades e 200 atividades. Cada um tem cenário e mutação em `cenarios.md` §1: ficha na linha 41, `/atencao` na 42, `/evolucao` na 43.
- **`alunosCorrigidos` da habilidade.** A §5.6 conta só os alunos distintos dos pontos que entram na soma. O cenário da linha 50 tem os três casos certos. O de "dois pontos de 2 alunos diferentes" derruba a mutação "contar os alunos de todos os pontos", e o de "um de 25 e um de 2" derruba "somar todos os pontos".
- **Data de `enviou`.** A §4 diz que `enviadaEm` é nula no encerramento e no papel. No encerramento o teste existe (linha 24). No papel falta, ver bloqueante 2.
- **RF5, fato (c).** A linha 53 agora tem uma atividade com tentativa enviada e confere `entregas[]` na ficha, com a mutação "do (c)". Uma observação: o (c) só lê as aplicações que o (b) já filtrou. Por isso a mutação do (b) também derruba o teste, e a do (c) pode sobreviver sem que nada vaze. Isso é aceitável.
- **Telas.** "Ficha, carregando" voltou (linha 88). A troca de escola com a ficha aberta (D87) tem teste em `AlunosDaTurma.test.tsx` e mutação (linha 99).
- **Correção do `conformidade-reviewer`.** A §5.3 define a entrega como tentativa com `enviada_em` ou qualquer tentativa em aplicação encerrada, sem depender de lote. A §7b fala da suspensão. A linha 24 cobre os três casos: lote pendente, lote aprovado e `correcao_de_objetiva` suspensa sem lote. As mutações "contar só `enviada_em`" e "exigir correção ou lote" derrubam o teste.

**Bloqueantes:**

1. **Tech Spec §5.6, ainda sem resposta: de quais pontos sai `alunosAbaixoDaMetade` da habilidade.** A correção da rodada 2 diz que "a habilidade soma só os pontos com 3 ou mais". A mesma seção diz que `alunosAbaixoDaMetade` "usa o mesmo `abaixoDaMetade`". As duas frases não dizem se a contagem passa pelos pontos com menos de 3 corrigidos, e as duas leituras são plausíveis.
   - Se passa por todos os pontos, a contagem bate com `/atencao`. Nesse caso uma habilidade pode mostrar "Nenhuma atividade com 3 ou mais alunos corrigidos" ao lado de "3 alunos abaixo da metade". Exemplo: pontos {A,B}, {B,C} e {A,C}, em que cada aluno aparece em 2 atividades.
   - Se passa só pelos pontos que contam, as duas telas divergem.
   - Nenhum cenário decide. A única linha sobre o campo, "2 alunos abaixo da metade: `menos_de_3`" (linha 51), não separa as duas leituras. Também não separa outra regra qualquer de abaixo da metade.
   - **Correção exigida:** a §5.6 diz de quais pontos a contagem sai. A linha 51 ganha dois casos:
     - um ponto de 25 alunos e outro de 2 (A e B), com A e B abaixo da metade somando os dois. Todos os pontos dão `menos_de_3`; só os que contam dão `0`. O teste afirma a escolha da §5.6.
     - 3 alunos que cumprem a regra, mais um exatamente na metade e um com só 1 atividade. O resultado esperado é `3`, e a mutação é "contar por outra regra que não `abaixoDaMetade`".

2. **`cenarios.md` §1, linha 26: o papel sem `enviadaEm` não tem teste.** Hoje a tentativa de papel tem `enviada_em = now()` gravado (`respostas-do-papel.repository.ts:41`). Quem esconde essa hora é `envioDaTentativa` (`minha-atividade.service.ts:60`), porque ela é a hora em que o professor leu a folha, e não a do aluno. A §4 exige `enviadaEm` nula no papel. A linha 24 não protege isso: no encerramento a coluna já é nula no banco, então a mutação "devolver o `enviada_em` do banco" passa nela.
   - **Correção exigida:** a linha 26 afirma, na ficha, `enviou` com `enviadaEm: null` para a tentativa `envio = 'papel'`, com a mutação "devolver o `enviada_em` do banco".

**Recomendações:**
- **Tetos.** Na ficha, falta dizer qual lista leva o teto de 200 atividades: `porHabilidade[].atividades`, `entregas[]` ou as duas. Na ficha e em `/evolucao`, falta dizer quais itens ficam (as atividades mais recentes? quais habilidades?). Falta dizer também que o corte vale na saída, depois de calcular os motivos. Se cortar antes, numa turma com mais de 200 atividades os motivos da ficha deixam de bater com os da lista (linha 34). Com a ordem escrita, o teste das linhas 41 e 43 pode afirmar quais itens ficaram, e não só a quantidade.
- **Entrega (§5.3).** A spec diz "como `envioDaTentativa`" mas deixa de fora o terceiro caso dela: a tentativa vencida pelo limite numa aplicação aberta conta como enviada em toda leitura. Isso importa na segunda chamada aberta. Até o `encerrar-provas-vencidas` gravar o envio (cerca de um minuto, ou mais se o job falhar), a tela do aluno diz "enviada" e a do professor diz "Não enviou". O certo é incluir o caso, ou declarar essa janela. Na linha 25, deixar explícito que a tentativa começada está "dentro do tempo".
- **Ficha (§4).** Falta dizer o que `entregas[]` mostra para uma atividade ainda aberta em que o aluno já enviou: `enviou` ou `aberta`.

Arquivos auditados:
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md

## test-engineer · 4ª rodada · REPROVADO · 2026-12-04 13:26:15 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Fecho da rodada 3, primeiro ponto:** `alunosAbaixoDaMetade` em `/evolucao` contado sobre todos os pontos, como em `/atencao`, com casos que separam as duas leituras.
- **Fecho da rodada 3, segundo ponto:** o papel na ficha com `enviadaEm: null`.
- **Recomendações que entraram:** os tetos cortados na saída, depois dos motivos, dizendo quais itens ficam; a tentativa com limite vencido em aplicação aberta conta como entrega, como `envioDaTentativa`; `enviou` também na aplicação aberta já enviada.

**Cobertos:**
- **Primeiro ponto da rodada 3, resolvido.** A linha nova da RF4 ("um ponto de 25 e outro de 2 (A e B)") separa as leituras. Contando só os pontos que entram na soma, A e B ficam com 1 atividade cada, `abaixoDaMetade` dá falso e o campo sai `0`. Contando sobre todos os pontos, sai `'menos_de_3'`. A mutação "contar só os pontos que entram na soma" fica vermelha pelo motivo certo. A outra linha nova ("3 alunos que cumprem a regra, um exatamente na metade e um com 1 atividade só: `3`") derruba quem usa `<=` ou `atividades ≥ 1` no lugar de `abaixoDaMetade`. A §5 passo 6 diz a decisão sem ambiguidade.
- **Segundo ponto da rodada 3, resolvido.** O código confirma que a mutação pega. Em `minha-atividade.service.ts:59`, o papel nasce com `enviada_em` gravado ("nasce enviada, na hora em que o professor leu a folha"), e a leitura devolve `null`. Então "devolver o `enviada_em` do banco" dá um valor não nulo e o teste cai.
- **`enviou` na aplicação aberta já enviada:** a linha da RF2 cobre, com a mutação "`aberta` para quem já enviou".
- **Teto da ficha:** a linha diz quais itens ficam (as 200 mais recentes nas duas listas, as 60 primeiras por código) e que os motivos são iguais aos de `/atencao`.
- **Limite vencido:** há cenário de entrega com `limite_base_em` no passado, e o caso de quem ainda está no tempo.
- **Precedente:** `atividade.int.test.ts:531` foi citado.

**Bloqueantes:**

1. **O limite vencido é a cláusula nova da §5 passo 3, e o cenário dela não prova o que a cláusula diz** (Tech Spec §5 passos 1 e 3, §4 "Entrega"; `cenarios.md` §1, linha "Segunda chamada aberta com a tentativa do aluno de limite vencido").
   - **O limite que vale é outro.** A §5.3 manda contar a entrega "como `envioDaTentativa`". No código, essa função recebe o limite efetivo, calculado por `limiteDaTentativa` (`minha-atividade.service.ts:42-47`): o limite base mais as extensões do aluno e da turma e a queda do nosso sistema. O cenário só define "`limite_base_em` no passado". Uma implementação que compara com `limite_base_em` passa nas duas metades da linha e erra na borda do domínio: o aluno com tempo adicional (adaptação registrada), ou a prova que pegou uma queda da API (regra 80), aparece como entregue enquanto ainda faz a prova.
     - Correção exigida: um caso com o limite base vencido e uma extensão do aluno (e outro com uma indisponibilidade registrada) que leva o limite para frente. Nos dois, ainda no tempo, o `nao_enviou` continua.
     - Mutação: "comparar com `limite_base_em`, sem extensões nem queda".
     - A §5.1 tem de dizer que o fato (c) lê as extensões e as quedas. Com isso, o `cenarios.md` §2 ("cada método novo") alcança esse método também.
   - **A ficha não diz o que mostra no limite vencido.** A §4 escreve "`enviou` (também com a aplicação aberta; `enviadaEm` nula no encerramento e no papel)". Não diz o que a ficha mostra para a tentativa de limite vencido em aplicação aberta, nem qual é o `enviadaEm` dela (o `envioDaTentativa` devolve o próprio limite). Nenhuma linha da RF2 cobre o caso.
     - Correção exigida: na §4, `enviou` com `enviadaEm` igual ao limite efetivo. Na RF2, o cenário correspondente.
     - Mutações: "`aberta` para a tentativa vencida" e "`enviadaEm` = `limite_base_em`".

2. **Os tetos de `/evolucao` têm regra nova sem cenário, e as mutações dos tetos da ficha não chegam à regra nova** (Tech Spec §4, bullet dos tetos; `cenarios.md` §1, linhas "Tetos de `/evolucao`" e "Tetos da ficha").
   - **Linha de `/evolucao`.** Nesta rodada, a §4 passou a dizer também para `/evolucao` quais itens ficam (60 habilidades por código, as 200 atividades mais recentes em cada habilidade) e que o corte é na saída. A linha da RF3 continua só contando "60 e 200 e `truncada`", com a mutação "tirar o `limit`".
     - Mutações que passam hoje: "cortar as 200 mais antigas", "60 habilidades por id" e "cortar antes de somar".
     - Correção exigida: a linha afirma quais pontos e quais habilidades ficam. Afirma também que `acertos`, `total`, `alunosCorrigidos` e `alunosAbaixoDaMetade` da habilidade são os de antes do corte. Para isso, a semente precisa de um aluno cuja segunda atividade da habilidade seja a 201ª, a mais antiga. A coluna de mutação ganha "cortar as mais antigas" e "cortar antes de somar".
   - **Linha da ficha.** A asserção está lá, mas a coluna de mutação só tem "tirar o `limit`" e "ordenar sem as abertas primeiro". Como o portão prova as mutações listadas, a coluna ganha "cortar as mais antigas" e "cortar antes dos motivos". A linha também precisa fixar na semente que a atividade cortada, a mais antiga, é a de um motivo (um `nao_enviou` dela, ou uma das 2 atividades de um `abaixo_da_metade`). Sem isso, "motivos iguais aos de `/atencao`" fica verde mesmo com o corte feito antes.

**Recomendações:**
- **Caso do "triângulo":** os alunos A, B e C em três atividades de 2 corrigidos cada (X com A e B, Y com B e C, Z com A e C), cada um abaixo da metade. O esperado pela §5.6 é `alunosCorrigidos: 0`, sem acertos e `alunosAbaixoDaMetade: 3`. É a terceira leitura possível ("só os alunos dos pontos que somam"), e só esse caso a derruba. Vale também fixar no `cenarios.md` §4 o que Hoje mostra quando "Nenhuma atividade com 3 ou mais alunos corrigidos" aparece junto com "3 abaixo da metade".
- **Hoje:** a §9 perdeu "Os estados carregando, vazio e erro são os de hoje". O `cenarios.md` §4 só tem o erro da evolução ("a evolução cai e os sinais não"). Faltam as linhas de carregando e de vazio da evolução (`lotesAprovados: 0`), ou a frase de volta na §9.

Arquivos lidos:
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts

## conformidade-reviewer · 4ª rodada · REPROVADO · 2026-12-04 13:28:35 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum. A spec só lê e não tem escrita, fila nem migration (§5.7, §3). Todos com autor humano? sim, porque não há escrita.
Decisão autônoma sobre aluno: ausente (§7b). A marcação é só para o professor olhar e não tem consequência automática.
Aprovação registrada: ok. A spec não tem saída de IA (§8). Só lê lote `aprovada`, e o `substituida` fica de fora (§5).
Supervisão do tutor: ok. A spec não lê `sinal_tutor`, `mensagem_tutor` nem saída da aba (§5.1, cenário RF2).
Autonomia declarada e visível: sim. Não há agente nesta spec. O desligamento de `correcao_de_objetiva` está tratado no §7b.

Bloqueantes:

1. **Tech Spec §5 passo 3, `tasks/prd-atencao-na-turma/techspec.md:71-72`: a janela declarada "cerca de 1 min" é falsa, e isso gera um fato falso numa marcação de alto risco.**
   - **O que o código faz.** A rotina não grava o envio da tentativa vencida quando vence o limite do aluno. O único lugar que grava `envio = 'limite'` é o `registrarVencidas` (`packages/core/src/atividade/encerramento.repository.ts:125`). Ele só roda dentro do encerramento da aplicação inteira (`packages/core/src/atividade/encerramento.ts:69-79` e `:95-106`). A rotina encerra só quando passa o `fimEfetivo` (`encerramento.ts:85-88`): o `fecha_em` somado às extensões da turma, ou o último limite entre todos os alunos. Com o pulso velho, não encerra (`:98`).
   - **Consequência.** Na segunda chamada aberta, o aluno cujo tempo acabou continua com "Não enviou" até a professora encerrar a aplicação ou até o fim efetivo dela. Isso pode durar horas ou dias, não cerca de 1 min.
   - **Por que é fato falso.** No mesmo período, o próprio sistema trata esse aluno como entregue:
     - na tela do aluno, a prova aparece "enviada" (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:63`, a regra "vencida sem envio conta como enviada em toda leitura");
     - no acompanhamento da professora, aparece "Tempo esgotado" (`apps/api/src/atividade/atividade-aplicada/extensao.service.ts:17`).
   - "Precisam de atenção" seria a única leitura que diz o contrário. Isso contraria a borda 1 do PRD (`prd.md:54`, "até enviar na segunda chamada"). A limitação também iria errada para a etapa 6 da AIA (D60).
   - **O cenário não prova o que declara.** A linha de `cenarios.md:25` ("com o `enviada_em` gravado pela rotina, tira") descreve um estado que não existe com a aplicação aberta. Quando a rotina grava o envio, ela encerra a aplicação na mesma transação, e o caso cai no ramo da aplicação encerrada.
   - **Correção exigida:**
     - Em §5.3, a entrega na aplicação aberta passa a ser a tentativa com `enviada_em` **ou** a tentativa com limite efetivo vencido.
     - O limite efetivo vem da mesma `limiteDaTentativa` (`packages/shared/src/atividade/limite-da-tentativa.ts:65`) que o acompanhamento, a rotina e o Tutor já usam, sobre as extensões e as quedas lidas na mesma transação. Isso evita escrever uma regra nova de limite.
     - Em `cenarios.md`, a linha 25 é substituída por quatro casos na segunda chamada aberta, cada um com a sua mutação:
       - limite base vencido: tira o motivo;
       - aluno com extensão própria ainda no tempo: não tira;
       - extensão da turma: não tira;
       - limite empurrado por uma queda da API: não tira.

       Com esses casos, o bloqueante original do `test-engineer` na rodada 4 fica coberto sem tirar a cláusula.
     - Se o time preferir manter só o `enviada_em`, o §5.3 e a etapa 6 da AIA precisam declarar a janela verdadeira: até o encerramento da segunda chamada, pela professora ou pela rotina no fim efetivo. O `nao_enviou` nesse período também precisa ser reescrito para não contradizer o "Tempo esgotado" do acompanhamento. Esse caminho é pior e volta ao PRD.

O resto da mudança não abre problema da minha lista:
- Na aplicação encerrada, continua valendo toda tentativa, sem depender de lote nem da correção desligada (§5.3, §7b:110, precedente `atividade.int.test.ts:531`).
- O aluno no tempo, numa segunda chamada aberta, segue com o motivo, o que está certo pela borda 1.
- `alunosAbaixoDaMetade` é contado sobre todos os pontos (§5.6), com o piso de 3, e não expõe aluno.
- Os tetos são cortados depois dos motivos (§4). Assim, a ficha e `/atencao` não divergem num motivo.

Recomendações:
- §7b:110: "contando como entrega quem começou a prova" vale para a aplicação encerrada. Vale dizer isso, para não ser lido como regra também da aberta.
- Na ficha, a entrega da segunda chamada aberta de quem já esgotou o tempo poderia aparecer como `enviou` (com `enviadaEm` igual ao limite, como no `envioDaTentativa`) em vez de `aberta`. Assim a ficha bate com o acompanhamento.

## test-engineer · 5ª rodada · REPROVADO · 2026-12-04 13:29:40 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

Rodada 5. Conferi os dois bloqueantes da rodada 4 e as mudanças das rodadas 4 e 5. Nos dois, o que entrou ainda deixa um problema.

**Bloqueante 1 da rodada 4 (o limite vencido):** a cláusula do limite efetivo saiu, como decidido. Mas a janela que entrou no lugar, na Tech Spec §5 passo 3, descreve um comportamento que o código não tem (bloqueante A abaixo).

**Bloqueante 2 da rodada 4 (os tetos):** a §4 agora diz quais itens ficam. O texto da Tech Spec está certo; os cenários dos tetos ainda não derrubam as mutações pedidas (bloqueante B).

Cenários exigidos:
- Entrega na aplicação aberta só por `enviada_em`, com a janela até o envio ser gravado.
- Teto da ficha: ficam as 200 atividades mais recentes, as 60 habilidades por código e as contestações abertas; os motivos são calculados antes do corte.
- Teto de `/evolucao`: o corte vem depois de somar e de contar quem está abaixo da metade.
- O triângulo e a contagem abaixo da metade sobre todos os pontos.
- Os estados de Hoje: carregando, vazio e erro.

Cobertos:
- O triângulo, `alunosAbaixoDaMetade` sobre todos os pontos (as 3 linhas novas de RF4 separam bem as duas leituras) e "3 que cumprem a regra".
- `enviou` na aplicação aberta já enviada, com a mutação "`aberta` para quem já enviou".
- O papel com `enviadaEm: null`.
- Os estados de Hoje (carregando, `lotesAprovados: 0`, barra sem ponto que conte com 3 abaixo da metade) e o precedente `atividade.int.test.ts:531`.
- O teto de `/atencao`.

Bloqueantes:

**A. Tech Spec §5 passo 3, e `cenarios.md` §1, linha 25 (RF1, a segunda chamada aberta): a janela declarada não é a do código, e metade do cenário não se monta.**
- O `enviada_em` de uma tentativa vencida só é gravado quando a aplicação inteira é encerrada. Quem grava é `registrarVencidas`, chamado só em `encerrarProva` e em `encerrarPeloLimite` (`packages/core/src/atividade/encerramento.ts:76` e `:102`).
- A rotina encerra a aplicação só depois do fim efetivo dela: o `fecha_em` mais as extensões da turma, ou o último limite das tentativas (`fimEfetivo`). Até lá ela responde `nao_vencida`.
- Aplicação sem `fecha_em` a rotina não encerra nunca (`encerramento.ts:96`; `provas-vencidas.repository.ts:82`).
- Na prática: o aluno da segunda chamada aberta cujo limite próprio venceu vê "enviada" na tela dele (`envioDaTentativa`, `minha-atividade.service.ts:63`). A professora vê "Não enviou" na original até a janela da segunda chamada fechar, ou até ela encerrar à mão. O mesmo vale para a ficha, que mostra `aberta`. São dias, não "cerca de 1 min".
- Quando o envio é gravado, a aplicação já está encerrada, e quem conta a entrega é a outra cláusula ("tentativa em aplicação encerrada"). Por isso a segunda metade da linha 25, "com o `enviada_em` gravado pela rotina, tira", pede um estado que o sistema não produz com a aplicação aberta. O teste teria de gravá-lo por SQL.

Correção exigida:
- (a) A §5 passo 3 declara a janela real: o limite vencido conta quando a aplicação encerra, pelo fim efetivo e pela rotina, ou pela professora; sem `fecha_em`, só pela professora. O texto de "cerca de 1 min" sai. O `conformidade-reviewer` recebe esse texto, porque a janela vale também para a ficha.
- (b) A linha 25 passa a ter: "limite vencido com a janela da segunda chamada ainda aberta: segue `nao_enviou`, e a ficha diz `aberta`"; e "encerrada a segunda chamada, pela rotina ou pela professora: sai". A frase "com o `enviada_em` gravado pela rotina" sai.
- (c) Se a janela real não for aceitável, a decisão volta para o Joaquim, e com ela o limite efetivo.

**B. `cenarios.md` §1, linha 41 (RF2, tetos da ficha) e linha 43 (RF3, tetos de `/evolucao`): a semente não chega às cláusulas.**
- (a) Linha 41: a mesma atividade não pode ser, para o aluno da ficha, ao mesmo tempo uma das 2 do `abaixo_da_metade` (tem correção, logo tentativa) e a do `nao_enviou` (sem entrega). Com 201 atividades, a semente descrita não existe, e um dos dois motivos fica sem prova.
- (b) Linha 41: nada diz que alguma habilidade passa de 200 atividades. Sem isso, "ficam as 200 mais recentes em `porHabilidade[].atividades`" não é exercitado, porque o corte da §4 é por habilidade.
- (c) Linhas 41 e 43: a mutação "cortar as mais antigas" é a própria regra da §4 ("as 200 atividades mais recentes"). O portão a aplicaria e o teste ficaria verde. A mutação é "ficar com as mais antigas".
- (d) Linha 41: "as 60 primeiras por código" não tem mutação na ficha. A da `/evolucao` ("habilidades por id") não cobre a outra rota.
- (e) Linha 43: o ponto mais antigo não tem tamanho dito. Com menos de 3 corrigidos ele já fica fora da soma, e "cortar antes de somar" não mexe em `acertos`, `total` nem `alunosCorrigidos`. Isso só não passa se a mutação também cortar antes de `abaixoDaMetade`.

Correção exigida:
- Ficha: 202 atividades (ou mais) e uma habilidade com 201 (ou mais). A entrega mais antiga é o `nao_enviou`. A atividade mais antiga da habilidade entra no `abaixo_da_metade`, com o motivo igual ao de `/atencao` (`atividades` contando a cortada).
- Nas linhas 41 e 43, a mutação vira "ficar com as mais antigas". A linha 41 ganha "habilidades por id".
- Linha 43: "o ponto mais antigo com 3 ou mais corrigidos".

Recomendações:
- Linha 43: dizer `truncada` também no corte das 61 habilidades.
- Linhas 41 e 43: os códigos semeados em ordem diferente da ordem de inserção, para "por código" não passar por acaso.
- Tech Spec §4: dizer quais contestações fechadas ficam entre as 700 (as mais recentes?), e pôr a mutação correspondente na linha 41.
- §7b: "contando como entrega quem começou a prova" vale só para a aplicação encerrada. Com a janela corrigida (A), a etapa 6 da AIA diz isso.

Arquivos:
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- packages/core/src/atividade/encerramento.ts
- packages/core/src/atividade/provas-vencidas.repository.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts

## conformidade-reviewer · 5ª rodada · APROVADO · 2026-12-04 13:31:44 · `tasks/prd-atencao-na-turma/revisao-spec.md`

**VEREDITO: APROVADO**

O bloqueante da rodada 5 está resolvido, e a mudança não abre outro problema da minha lista.

**O bloqueante (Tech Spec §5.3, com §4 Entrega e §5.1, fato (c)).** O critério de entrega agora é o mesmo das telas.
- **Mesma função.** "Entrega" é o que `envioDaTentativa` dá por enviada: com `enviada_em` (inclui o papel), em aplicação encerrada, ou com o limite efetivo de `limiteDaTentativa` vencido. A função passa a `packages/core` e serve ao aluno e à ficha.
- **O aluno.** Conferi em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:59-65` e `:159-176`: a vencida no limite efetivo vira "enviada" para ele.
- **O acompanhamento.** `apps/api/src/atividade/atividade-aplicada/extensao.service.ts:9-18` trata o mesmo caso como `tempo_esgotado`, que conta como enviada.
- **"Precisam de atenção".** Com o critério da §5.3, deixa de dizer "Não enviou" enquanto o aluno vê "enviada". A janela falsa de "cerca de 1 min" sumiu.
- **Leitura do limite.** O fato (c) lê extensões, indisponibilidades e pulso, como o limite efetivo pede.
- **`enviadaEm` na ficha.** Vem da mesma função: nula no encerramento e no papel, o limite na vencida.
- **Cenários.** `cenarios.md` §1, RF1, linhas 25-28, traz os quatro casos que eu exigi, cada um com a mutação: limite base vencido, extensão do aluno, extensão da turma e indisponibilidade.

**O que a mudança poderia abrir, conferido.**
- Nenhuma escrita em `Nota`, nenhuma IA, nenhum agente.
- O "Não enviou" é um fato mostrado ao professor, sem consequência automática para o aluno (item 2).
- Ler o limite da prova não é medir tempo ocioso nem navegação. A saída da aba segue fora (item 7).
- O pulso só empurra o limite para a frente, então não vira sinal sobre o aluno.
- Extensões e indisponibilidades não saem no DTO da ficha (§4).
- O piso de 3 e a ausência de comparação com colegas não mudaram.

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum (três leituras, sem escrita, fila nem migration; §3, §5.7) — todos com autor humano? sim (não há escrita)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (sem saída de IA; os motivos vêm só de lote `aprovada`, §5)
Supervisão do tutor: ok (nenhum fato lê `sinal_tutor`, `mensagem_tutor` nem a saída da aba, §5.1; caso em cenarios.md RF1)
Autonomia declarada e visível: sim (sem agente; "Precisa de atenção" sem chave em FUNCOES, decisão 1, §7b)
Bloqueantes: nenhum
Recomendações:
- techspec.md §7b, "Suspensão": hoje diz que conta como entrega "na encerrada, quem começou a prova". Falta o outro caso da §5.3: na segunda chamada aberta, a tentativa com o limite efetivo vencido também conta. A etapa 6 da AIA deve descrever os dois casos.
- techspec.md §7b: "sem Tutor, tempo, saída da aba" ficaria melhor como "sem tempo de uso nem tempo ocioso". O fato (c) agora lê o limite da prova, e "tempo" solto parece contradizer isso.
- cenarios.md RF1, linha 25: a mutação "`enviadaEm` = `limite_base_em`" não é derrubada como está, porque sem extensão o limite efetivo é igual ao base. Pôr uma extensão que já venceu (efetivo depois do base, os dois no passado) e conferir que `enviadaEm` é o efetivo. Para o `test-engineer`.
- cenarios.md RF1: falta o caso do pulso parado (queda ainda aberta que empurra o limite), com a mutação "não ler o pulso". A §5.1 cita o pulso e nenhum cenário o prova.
```

Arquivos lidos:
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- tasks/prd-atencao-na-turma/revisao-spec.md
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- apps/api/src/atividade/atividade-aplicada/extensao.service.ts

## test-engineer · 6ª rodada · REPROVADO · 2026-12-04 13:32:41 · `tasks/prd-atencao-na-turma/revisao-spec.md`

**VEREDITO: REPROVADO**

**Cenários exigidos**

- **(A) da rodada 5:** a entrega pelo limite efetivo. São quatro casos na segunda chamada aberta: o limite base vencido, a extensão do aluno, a extensão da turma e a indisponibilidade. Cada um precisa de uma mutação que o derrube, e cada coisa que o fato (c) lê precisa de cenário: extensões, indisponibilidades e pulso.
- **(B) da rodada 5:** os tetos da ficha e de `/evolucao` com uma semente que chega às cláusulas, isto é, "ficar com as mais antigas" e "cortar antes de somar ou dos motivos", além das habilidades ordenadas por código.

**Cobertos**

- **(B) está resolvido.** A semente da RF2 (202 atividades, uma habilidade com 201) e a da RF3 (a mais antiga com 3 ou mais corrigidos e entrando na soma) derrubam as três mutações. As 61 habilidades semeadas fora da ordem do código derrubam "por id". As 701 contestações derrubam "decididas mais antigas".
- **(A) está resolvido em parte.** A Tech Spec §5 passo 3 volta a `limiteDaTentativa`. O §5 passo 1 lê extensões, indisponibilidades e pulso no fato (c). O §4 diz `enviadaEm` = o limite na vencida, o que bate com o código atual de `envioDaTentativa` (`minha-atividade.service.ts:59-65`). As linhas da extensão do aluno, da extensão da turma e da indisponibilidade têm cada uma a sua mutação. O §3 (a corrida) segue válido: o fato (c) continua travando em `tentativa_atividade`.

**Bloqueantes**

1. **`cenarios.md` §1, RF1, linha do "limite base vencido": a mutação "`enviadaEm` = `limite_base_em`" não morre.**
   - O cenário não tem extensão nem queda. Então o limite efetivo é igual ao `limite_base_em`, e a ficha devolveria o mesmo valor com ou sem o erro.
   - Nenhuma das outras três linhas tem tentativa vencida com o limite estendido.
   - **Correção:** semear o base vencido há 20 min com uma extensão de 10 min do aluno, de modo que o limite efetivo continue no passado. Exigir `enviadaEm` = base + 10 min e nada de `nao_enviou`.

2. **`cenarios.md` §1, RF1, as quatro linhas novas: falta dizer que o pulso fica fresco, e o pulso não tem cenário.**
   - Na API de teste o pulso não bate. A própria `extensao.int.test.ts:107-110` explica isso e chama `pulsoFresco()` antes de cada leitura.
   - Com a linha de `pulso_da_api` com mais de 30 s, a lacuna aberta empurra o limite para depois de agora (é o ponto fixo de `limiteDaTentativa`). O que acontece com cada linha:
     - **Base vencido:** fica vermelho pelo motivo errado, ou depende da ordem dos testes.
     - **Extensão do aluno, extensão da turma e indisponibilidade:** passam pelo motivo errado. O `nao_enviou` continua por causa da lacuna, e as mutações "sem extensões", "só a extensão do aluno" e "não ler as indisponibilidades" sobrevivem.
   - A Tech Spec §5 passo 1 diz que o fato (c) lê o pulso, e nenhuma linha derruba a mutação "pulso nulo".
   - **Correção:**
     - Pôr `extensao.int.test.ts:107` (`pulsoFresco` antes de cada leitura) nos precedentes do topo de `cenarios.md`.
     - Acrescentar a linha: "base vencido com o pulso parado há mais de 30 s: segue `nao_enviou`, ficha não `enviou`", com a mutação "passar `pulso: null`".

3. **Tech Spec §4 ("Entrega") contra `cenarios.md` RF1, linha da extensão do aluno: o estado `aberta` da entrega não tem regra.**
   - O cenário exige "segue `nao_enviou`, ficha `aberta`". Esse caso é a original encerrada com a segunda chamada aberta.
   - O §4 só lista os três estados e não diz quando a atividade é `aberta`. Três leituras são possíveis:
     - alguma aplicação dela está aberta;
     - só a aplicação aberta fora das segundas chamadas;
     - para o aluno não convocado à segunda chamada, sim ou não.
   - O efeito é que a mesma ficha diz "Não enviou" no motivo e `aberta` na entrega da mesma atividade, sem regra que explique.
   - As linhas do base vencido, da extensão da turma, da indisponibilidade e da borda 1 não dizem a entrega, e nenhuma linha tem mutação para ela.
   - **Correção:** escrever no §4 quando a entrega é `aberta`, inclusive para o aluno não convocado. Dar a essa asserção uma mutação, por exemplo "`nao_enviou` na entrega com a segunda chamada aberta", e aplicá-la à linha da borda 1.

**Recomendações**

- **Teto da ficha:** a expressão "uma das 2 do `abaixo_da_metade` dele" confunde. Para a habilidade ter 201 atividades na ficha, o aluno precisa de correção aprovada em todas elas. Melhor escrever isso, e dizer que o `atividades` do motivo é 201.
- **`indisponibilidade` e `pulso_da_api` são globais**, sem `escola_id`. O caso da indisponibilidade pode empurrar o limite de tentativas de outros arquivos de teste. Melhor semeá-los numa transação desfeita, como faz `extensao.int.test.ts:506`, ou apagá-los ao fim.
- **Mudança de `envioDaTentativa` para `packages/core`:** acrescentar uma guarda ou um teste de que `minha-atividade.service.ts` importa a função do core e não guarda cópia. "Uma função só para o aluno e a ficha" é a regra, e hoje nada a prova.
- **Tech Spec §7b:** onde diz "contando como entrega, na encerrada, quem começou a prova", vale completar com "e, na aberta, quem teve o limite efetivo vencido". Com a correção suspensa, isso também vale.

Arquivos:
- tasks/prd-atencao-na-turma/techspec.md
- tasks/prd-atencao-na-turma/cenarios.md
- apps/api/src/atividade/extensao.int.test.ts
- packages/shared/src/atividade/limite-da-tentativa.ts

## test-engineer · 7ª rodada · REPROVADO · 2026-12-04 13:35:23 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

Cenários exigidos: os três bloqueantes da rodada 6. Também conferi se as linhas novas do RF1 (25 a 33 do `cenarios.md`), a §4 "Entrega", a §5 passo 3 e a §7b abriram algum problema novo.

Cobertos:
- **(1) Corrigido.** Na linha 25, o limite base venceu há 20 min e há uma extensão do aluno de 10 min, então a ficha espera `enviadaEm` = base + 10 min. A mutação "`enviadaEm` = `limite_base_em`" devolveria base + 0 e o teste cai. "Tirar o caso do limite vencido" também morre, porque o aluno passa a `nao_enviou`.
- **(2) Corrigido em parte.** `pulsoFresco` entrou nos precedentes, com "antes de cada leitura com limite", e a linha do pulso parado existe (linha 29). Os números da linha 29, porém, não chegam à cláusula. Está no bloqueante.
- **(3) Corrigido.** A §4 "Entrega" agora diz `aberta` só sem entrega e com a atividade ainda não devida (§5.3), e `nao_enviou` com a segunda chamada aberta, também para quem não foi convocado. A mutação "`aberta` na entrega com a segunda chamada aberta" está nas linhas 26 e 32, e a linha 44 do RF2 pede `aberta` e tem a mutação "`aberta` para quem já enviou".
- **Coerência.** A §5 passo 3 (entrega pela `envioDaTentativa`, com `limiteDaTentativa`) e o fato (c) da §5 passo 1 (lê extensões, indisponibilidades e pulso) batem com a §4. A §7b também: "quem começou a prova encerrada e, na aberta, a de limite efetivo vencido". Não achei contradição com o código: `limiteDaTentativa` fica em `packages/shared`, e `envioDaTentativa` está hoje em `minha-atividade.service.ts:59`.
- A guarda de import do `envioDaTentativa` (linha 33) entrou. A extensão da turma (linha 27) mata "ler só a extensão do aluno": com base vencida há 5 min e sem a extensão da turma, o aluno passaria a ter entrega.

Bloqueantes:
- **`cenarios.md` RF1, linha 29 (pulso parado), e o "Idem" das linhas 28 e 29.** A linha fica vermelha pelo motivo errado ou a mutação sobrevive.
  - **O que está errado nos números.** Pelo `limiteDaTentativa` (`packages/shared/src/atividade/limite-da-tentativa.ts:59-79`), a lacuna aberta vai de `ultimoEm` até `agora`, e só a parte dentro de `[iniciadaEm, limite]` soma. Pelo ponto fixo, o limite passa a `base + (agora − ultimoEm)` só quando o pulso parou antes do limite base. Ou seja, o limite volta ao futuro só se o pulso estiver parado há mais tempo do que o limite está vencido.
  - **"Parado há mais de 30 s" não basta.** Com 31 s e a base vencida há 5 ou 20 min, a lacuna começa depois do limite e não soma nada. O código certo daria `enviou`, e o teste que espera `nao_enviou` fica vermelho sem mutação nenhuma.
  - **O "Idem" herda a extensão.** Se a linha 29 (ou a 28, da indisponibilidade) herdar a extensão de 10 min das linhas 25 e 26, o limite já está no futuro sem o pulso. Aí "passar `pulso: null`" e "não ler as indisponibilidades" ficam verdes. É o mesmo defeito que o bloqueante 1 da rodada 6.
  - **Correção exigida.** Escrever os números nas duas linhas, sem extensão e com a tentativa iniciada antes da queda:
    - Linha 29: base vencida há 5 min e `ultimo_em` há 10 min, com a lacuna começando antes do limite base. Resultado esperado: `nao_enviou` e a ficha sem `enviou`.
    - Linha 28: base vencida há 5 min e uma indisponibilidade fechada de 10 min dentro da tentativa, começando antes do limite base. Resultado esperado: `nao_enviou`.
    - Com isso, `pulso: null` e "não ler as indisponibilidades" devolvem o limite à base vencida, o aluno ganha entrega e as duas mutações morrem.

Recomendações:
- `cenarios.md` linha 26: a linha tem seis células numa tabela de quatro. A camada e a mutação aparecem duplicadas no fim. O GFM descarta as células a mais, então nada se perde, mas a duplicata deve sair.
- A linha 29 pode ganhar o par oposto: pulso parado há 2 min com a base vencida há 5 min continua `enviou`, porque a lacuna depois do limite não conta. Isso documenta a borda para quem lê a ficha.
- O precedente de `pulsoFresco` cita `extensao.int.test.ts:107`, mas a definição está na `:110`.
- Na linha 29, preparar a tentativa (`responderProva` com `enviar = false`) antes de envelhecer o `ultimo_em`, e devolver o pulso no fim do teste. O pulso é global, como a própria linha 28 já diz da indisponibilidade.

Arquivos: `tasks/prd-atencao-na-turma/cenarios.md`, `tasks/prd-atencao-na-turma/techspec.md`, `packages/shared/src/atividade/limite-da-tentativa.ts`.

## test-engineer · 8ª rodada · REPROVADO · 2026-12-04 13:37:44 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos (RF1, a entrega na segunda chamada aberta):**
- O limite vencido com a extensão do aluno.
- A extensão do aluno e a da turma ainda dentro do prazo.
- A indisponibilidade fechada.
- O pulso parado antes do limite, e o par oposto, parado depois do limite.
- A guarda de import do `envioDaTentativa`.

Conferi as contas com `limiteDaTentativa` (`packages/shared/src/atividade/limite-da-tentativa.ts:65`: ponto fixo, a queda só conta no pedaço que cai entre o começo da tentativa e o limite) e com `envioDaTentativa` (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:59`).

**Cobertos:**
- **Bloqueante da rodada 7, a indisponibilidade:** resolvido. `cenarios.md:28` agora diz "sem extensão", base vencido há 5 min, 10 min de queda dentro da tentativa e começando antes do limite. A queda empurra o limite para 5 min no futuro, então o aluno segue `nao_enviou`. Sem a leitura das indisponibilidades, o limite fica 5 min atrás e vira entrega. A mutação "não ler as indisponibilidades" morre.
- **Bloqueante da rodada 7, o pulso parado:** resolvido nos números. `cenarios.md:29` diz "sem extensão", `ultimo_em` há 10 min e base vencido há 5 min. A lacuna empurra o limite para depois de agora (`nao_enviou`); com `pulso: null` vira entrega. A mutação morre, desde que a tentativa tenha começado antes do limite base (ver a recomendação 1).
- **O pulso parado entre as leituras:** o pulso não bate na API de teste (`extensao.int.test.ts:106-110`), então nada sobrescreve o `ultimo_em` envelhecido no meio do teste.
- **As linhas 25 a 27:** continuam corretas. A extensão da turma soma (`alunoId === null` no filtro), e a mutação "ler só a extensão do aluno" morre.

**Bloqueantes:**
1. **`cenarios.md:30`, o par oposto do pulso: a mutação declarada não morre com esse cenário.**
   - Com pulso parado há 2 min e base vencido há 5, a mutação "somar a lacuna inteira, sem o recorte da tentativa" dá limite = base + 2 min, ainda 3 min atrás. O aluno segue `enviou`, igual ao código certo.
   - Isso vale para qualquer número: uma lacuna que começa depois do limite nunca o leva além de agora, porque base + (agora − início da lacuna) < agora. O portão de mutações vai encontrar essa linha verde.
   - O "Idem" da linha também não fixa a extensão. Se herdar a extensão do aluno de 10 min da `:25`/`:26`, o limite fica 5 min no futuro e a expectativa `enviou` está errada. É o mesmo defeito do bloqueante da rodada 7.
   - **Correção exigida:**
     - Escrever "sem extensão" na linha.
     - Trocar a mutação por uma que esse cenário derruba: "com o pulso velho, a prova segue no tempo" (o limite estendido até agora, ou não dar por vencida enquanto o pulso estiver parado). Com essa mutação, o aluno passa a `nao_enviou` e a mutação morre.
     - Ou tirar a mutação da linha e deixar o recorte, que já é coberto pelos testes de `limite-da-tentativa`, como precedente. Essa tarefa não altera `limiteDaTentativa`.

**Recomendações:**
1. **`cenarios.md:29`, o começo da tentativa:** dizer que `iniciada_em` vai para antes do `ultimo_em` (por exemplo, há 20 min, pelo banco), como a `:28` já faz com "dentro da tentativa". Se `responderProva` deixar o `iniciada_em` em agora e só o base for para 5 min atrás, a lacuna não cai dentro da tentativa e o código certo dá `enviou`. O teste fica vermelho no código certo, não verde na mutação. Eu deveria ter apontado isso na rodada 7.
2. **`cenarios.md:28`, o pulso:** repetir na própria linha "pulso fresco antes da leitura", em vez de depender do "Idem" da `:25`. Sem isso, a lacuna aberta soma junto com a indisponibilidade e esconde a mutação.

Arquivos citados:
- tasks/prd-atencao-na-turma/cenarios.md
- packages/shared/src/atividade/limite-da-tentativa.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts

## test-engineer · 9ª rodada · APROVADO · 2026-12-04 13:39:12 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: APROVADO

Cenários exigidos: o par oposto do pulso (linha "pulso parado há 2 min") marcado "sem extensão", com uma mutação que o cenário derruba. Também as duas recomendações da rodada 8: `iniciada_em` há 20 min nas linhas da indisponibilidade e do pulso, e "pulso fresco" escrito na linha da indisponibilidade.

Cobertos:
- **O bloqueante foi corrigido.** A linha está em `tasks/prd-atencao-na-turma/cenarios.md:30`. Tem "**sem extensão**", `iniciada_em` há 20 min, pulso parado há 2 min, limite base vencido há 5 min, e espera `enviou`. Conferi contra o código:
  - O limiar do pulso é de 30 s (`packages/core/src/atividade/quedas-da-api.repository.ts:42`), então um pulso de 2 min está velho.
  - A lacuna aberta vai do último pulso até agora, ou seja, de 2 min atrás até agora (`packages/shared/src/atividade/limite-da-tentativa.ts:59-62`). Ela não cruza o trecho da tentativa até o limite (de 20 min atrás a 5 min atrás). O limite fica no base, já vencido, e `envioDaTentativa` dá `enviou` com envio `limite` (`minha-atividade.service.ts:63`).
  - A mutação "com o pulso velho, dar a prova como no tempo" troca o resultado para `nao_enviou`. O cenário a derruba.
  - A mutação antiga, que somava a lacuna depois do limite, nunca leva o limite além de agora. Por isso não era observável, e foi certo trocá-la.
- **Recomendação 1 aplicada.** `iniciada_em` há 20 min está nas linhas 28, 29 e 30.
- **Recomendação 2 aplicada.** A linha 28 diz "sem extensão e com o pulso fresco". Pela regra, uma indisponibilidade fechada de 10 min, dentro da tentativa, termina antes de agora e portanto começa antes do limite base. Ela se sobrepõe inteira e leva o limite a 5 min no futuro, então o aluno segue `nao_enviou`. A mutação "não ler as indisponibilidades" deixa o limite no base e dá `enviou`, então é derrubada.
- **A linha 29 segue certa.** Pulso parado há 10 min e lacuna dentro da tentativa e antes do limite: o limite vai a 5 min no futuro e o aluno segue `nao_enviou`. A mutação `pulso: null` dá `enviou` e é derrubada.
- **Nenhum problema novo da minha lista.**
  - A API de teste não pulsa sozinha: o tique só liga no `main.ts` (`extensao.int.test.ts:107`).
  - Os arquivos de integração rodam um de cada vez (`fileParallelism: false` em `vitest.config.ts:28`). Mexer no pulso global num teste não corre com outro arquivo.
  - Nenhum teste dorme nem mede relógio de parede; as datas vêm do banco.

Bloqueantes: nenhum.

Recomendações:
- `cenarios.md:30`: dizer o que se verifica nas duas pontas. Na lista, sem `nao_enviou`; na ficha, `enviou` com `enviadaEm` igual ao limite base. Hoje a linha diz só "`enviou`". Com isso, uma mutação que pusesse a hora de agora em `enviadaEm` quando o pulso está velho também seria derrubada.
- `cenarios.md:30`: acrescentar "o pulso volta ao fim do teste", como na linha 29. Sem isso, a linha única do pulso fica parada há 2 min para o teste seguinte. O próximo `pulsoFresco` cobre hoje, mas a linha 28 promete que os dados globais são "semeados e apagados no próprio teste".

## test-engineer · 10ª rodada · REPROVADO · 2026-12-04 13:53:24 · `tasks/prd-atencao-na-turma/revisao-spec.md`

VEREDITO: REPROVADO

**Cenários exigidos:** todas as linhas de `cenarios.md` §1 (RF1 a RF6 e `no-store`), §2 (sete casos de alcance), §3 (a corrida) e §4/§4b (estados, textos, 360 e 1366, e2e).

**Cobertos:**
- **§1:** quase todas as linhas têm dono. A 1.0 fica com as linhas de unidade da regra, do piso e da matriz. A 2.0 fica com `envioDaTentativa` e a guarda. A 3.0 fica com RF1 na lista. A 4.0 fica com as linhas da segunda chamada aberta (L25 a L30, na lista). A 5.0 fica com RF2, os tetos da ficha e a corrida. A 6.0 fica com RF3 e RF4. A 7.0 fica com os sinais de Hoje (L66). A 10.0 fica com "Hoje não pede `/desempenho`". A 11.0 fica com RF6.
- **§3:** a corrida está na 5.0. São duas transações de verdade, com `lock table` e `esperarNaTrava`.
- **§4 e §4b:** todas as linhas caíram na 8.0, na 9.0 ou na 10.0.
- **Precedentes:** quase todos existem e fazem o que a linha diz. Conferi `pulsoFresco` (`extensao.int.test.ts:110`), as funções da fixture e `responderProva(…, enviar = true)`, `atividade.int.test.ts:531` (a suspensão), `atividade-isolamento.int.test.ts:161`, `segunda-chamada.int.test.ts:415` e `:425`, e `folhas.int.test.ts:250`. Também `minha-atividade.repository.ts:324/339`, `extensao.service.ts:9-18`, `limite-da-tentativa.ts:65`, `esperarNaTrava(pool, padrao)`, `consultasDosItens` com o `EXPLAIN` e `fileParallelism: false`. Na web e no e2e, conferi `executor-so-na-bancada.test.ts` com as fixtures, a tabela de `situacao-da-contestacao.test.ts`, `matriz.ts:185`, `sinais.ts:44-72`, `TurmaHoje.tsx:121/187/309` e os casos de `TurmaHoje.test.tsx` (89, 146, 177, 187, 229). Mais `AlunosDaTurma.test.tsx:53/136/245`, `atividades.ts:99-107`, `Sheet` (`aoFechar`, `focoDeReserva`), as linhas citadas dos e2e (156, 187, 218, 225, 72-75, `professor-tutor.spec.ts:91`), `docs/fluxos.md:150-151` e `roteiro-da-demonstracao.md:248`. `PALAVRAS_DE_RANKING` existe, mas é uma constante local do spec (linha 33).
- **Fronteira 3.0/4.0:** limpa na lista. A L31 (no tempo) é da 3.0, e da L25 à L30 é da 4.0.

**Bloqueantes:**

**1.0**
- `1_task.md:66-67`: a L38 pede o schema estrito de `/atencao` sem posição, média nem cor. Não há linha para isso; só existem as de `/evolucao` e da ficha. Correção: acrescentar a linha "schema de `/atencao` com `posicao`, `media` ou `cor` → recusa".

**3.0**
- `3_task.md:71`: "§2 fora do alcance" junta casos que contam um a um (a lição da X3). Correção: uma linha para cada caso:
  - turma da escola B pelo token da A;
  - professora com vínculo encerrado na turma e aberto em outra;
  - vínculo `pendente` e `contestado`;
  - escola sem ano em curso (`segunda-chamada.int.test.ts:415`);
  - `:id` malformado.
- `3_task.md:69`: na linha de RF5 falta o controle positivo da L67, "a das duas vê". Sem ele, a professora de Física pode não ver nada só porque a montagem falhou, e o teste passa vazio. Correção: pôr na coluna "O que distingue" que a professora de Matemática e Física vê os quatro fatos.
- `3_task.md:63`: no caso "voltou", a coluna "O que distingue" está vazia. Correção: uma atividade aplicada entre o primeiro vínculo e a volta, que não pode virar devida.
- `3_task.md:65`: falta o dado que derruba a mutação de "transferido; desativado". Correção: o transferido tem motivo na turma antiga (abaixo da metade ou `nao_enviou`).

**4.0**
- `4_task.md:56-58`: nas linhas da indisponibilidade e do pulso falta "limite base vencido há 5 min". Sem o limite base vencido, "segue `nao_enviou`" passa igual com a mutação (`pulso: null`, não ler as indisponibilidades). Correção: escrever nas três linhas "base vencido há 5 min". Na linha do pulso, escrever também que a lacuna começa dentro da tentativa e antes do limite (L28 a L30).

**5.0**
- As partes de ficha da L29 ("ficha sem `enviou`") e da L30 (`enviou`) ficaram sem dono. A 4.0 (`4_task.md:47`) passa a ficha para a 5.0, que só pegou o caso da extensão (`5_task.md:54`). Correção: duas linhas na 5.0, a da ficha com a lacuna do pulso e a do pulso parado há 2 min.
- A L40 diz "fora da lista **e da ficha**", e a ficha não tem esse caso. Correção: uma linha com o aluno acima da metade, com sinal `travou` e saídas da aba, e sem motivo na ficha.
- `5_task.md:66`: faltam na ficha os casos de §2:
  - turma da escola B;
  - vínculo da professora encerrado, `pendente` ou `contestado`;
  - escola sem ano em curso;
  - coordenação, aluno e rede na rota da ficha.
- `5_task.md:56`: a L44 pede a mutação "ler contestação de outra turma", e a coluna "O que distingue" está vazia. Correção: uma contestação do mesmo aluno em outra turma, ou em atividade de outra professora, que não aparece.
- `5_task.md:62`: na linha das 701 contestações falta dizer que as abertas são as **mais antigas**. Sem isso, ordenar só por data já as traz, e a mutação "sem as abertas primeiro" passa.
- `5_task.md:64`: na linha de RF5 falta o mesmo controle positivo ("a das duas vê").

**6.0**
- `6_task.md:63`: "§2, todos os casos" junta tudo. Correção: as mesmas cinco linhas nomeadas da 3.0, mais coordenação, aluno e rede.
- `6_task.md:48`: a linha mata "ordem por id", mas não diz como. O id v7 segue a ordem de criação (regra 40). Correção: semear as atividades fora da ordem de data, criando primeiro a mais nova.
- `6_task.md:49`: falta "com acerto aprovado na turma antiga", que a L55 exige. Sem esse acerto, a mutação passa.
- `6_task.md:62`: na linha de RF5 falta "a das duas vê".

**8.0**
- `8_task.md:65`: o recomeço só tem a resposta atrasada. O modelo (`task-template.md:65`) pede os quatro casos, ou o motivo de cada um que não se aplica. Correção: incluir a segunda pessoa na mesma aba, porque a chave fica sob `DESEMPENHO_QUERY_KEY` e não leva o usuário. Incluir também a mesma entrada de novo e a falha com a lista recarregada. Caso contrário, escrever o motivo de cada um.

**9.0**
- Não há linha de vocabulário proibido com a ficha aberta (`VOCABULARIO_DE_NOTA`, `PALAVRAS_DE_RANKING`), e o item (5) da conferência a pede.
- O recomeço tem só a resposta atrasada e a troca de escola. Faltam a segunda pessoa na mesma aba (o cache da ficha sob `DESEMPENHO_QUERY_KEY`) e a ficha aberta quando a aprovação do lote invalida a chave ou a releitura falha. Se algum não se aplicar, escrever o motivo.

**10.0**
- Não há linha de recomeço. Com `staleTime` de 60 s e a chave por turma, a segunda pessoa na mesma aba e a resposta atrasada de `/evolucao` da turma anterior são casos reais. Correção: a linha com os casos, ou o motivo de cada um.

**Recomendações:**
- `3_task.md:82`: "volume como `arquivo-do-titular.int.test.ts`" não faz o que diz; aquele teste não mede volume nem plano. O precedente certo é `semana-itens.int.test.ts:418-474` (volume em transação desfeita e `explain (format json)`).
- `3_task.md:57`: na L31, fixar o limite base ainda adiante. Se o teste da 3.0 deixar o limite vencido (com `null` nada muda), a 4.0 o deixa vermelho.
- 5.0: na linha "encerrada com o aluno no tempo", pôr também a correção suspensa (sem lote, correção nenhuma), como a L24 pede para a ficha.
- 5.0: na linha de "saiuDaTurma", o transferido deve ter dado na turma, para matar "ficha inteira do encerrado".
- A L43 (o repository não importa `sinal_tutor`, `mensagem_tutor` nem `saida_da_aba`) não tem linha. Pôr como leitura na 3.0.
- 10.0: o e2e do piso precisa de um ponto com 2 corrigidos na semente, e a semente de §4b não o tem. Dizer qual é.

**Teto de 800 palavras** (hoje 1.0 tem 788, 3.0 797, 5.0 796, 6.0 794, 9.0 786, 8.0 767):
- **1.0:** encurtar a 1.1, porque os detalhes dos schemas já estão na tabela.
- **3.0:** tirar da 3.1 as colunas do fato (b) (já estão na techspec §5.1) e, de "Como testar", a lista de funções da fixture (já está no cabeçalho de `cenarios.md`).
- **4.0:** há espaço.
- **5.0:** juntar as linhas 49 e 50 e cortar "Contexto" (§5 passos e as regras).
- **6.0:** a 6.2 repete o que a tabela diz; deixar só a regra.
- **8.0:** cortar a explicação da chave em "Contexto", que repete a 8.1 e a tabela.
- **9.0:** a enumeração da 9.2 repete a tabela; trocar por "as quatro seções e os textos de §4".
- **10.0:** há espaço para a linha de recomeço.

Arquivos: `tasks/prd-atencao-na-turma/{1..11}_task.md` e `tasks/prd-atencao-na-turma/cenarios.md`.
