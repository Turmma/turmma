# Achados das revisões — `tasks/prd-discursiva-e-redacao/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 08:45:18 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A tarefa não cria migration, tabela nem coluna. `packages/shared/src/atividade/prova.ts` só muda o esquema Zod do espelho no navegador (`textoPendenteSchema` e `textos` opcional em `espelhoDaFilaSchema`).

Queries verificadas: nenhuma no servidor. A tarefa não cria repository nem endpoint. O cliente novo `escreverTexto` (`apps/web/src/api/atividades-do-aluno.ts:264`) chama o `PUT /v1/atividades-aplicadas/:id/discursivas/:numero` da 5.0 e manda no corpo só `{ texto, sequencia }`. Não manda `escolaId` em corpo, query ou cabeçalho, então o escopo continua vindo do token, no servidor. O isolamento da escrita é o da 5.0, que esta rodada não auditou.

Teste de isolamento: entre escolas não se aplica, porque não há tabela, repository nem endpoint novo. O isolamento que existe aqui é entre alunos na mesma aba, pelo `dono` do espelho em `sessionStorage`, e ele está testado e funciona:
- `apps/web/src/api/espelho-da-fila.test.ts`: "o texto de outro dono não volta", "a chave que diz ser de outra atividade não volta", "esquecer o de outro dono apaga também o texto dele".
- `apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts:475`, com ponta a ponta em `e2e/aluno-discursiva.spec.ts:272`.
- Se tirar a comparação `guardado?.dono === dono` de `doMesmoDono`, o texto da `OUTRO_ALUNO` volta e esses casos quebram.
- O estado em memória é esvaziado no `aoTrocarDeSessao` (`gravadores.clear()`), e o e2e (1) cobre isso.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/aluno/fila-de-respostas.ts:212`: o comentário sobre a leitura por `atividadeAplicadaId` sem conferir o dono cita só as filas. Agora `respostasQueNaoChegaram` também lê de `gravadores`, que dependem da mesma limpeza no `aoTrocarDeSessao`. Vale incluir os gravadores no comentário, para quem mexer na limpeza ver os dois.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 08:45:46 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

O único dado pessoal novo desta tarefa é o texto que o aluno escreve na discursiva ou na redação. Ele só fica no `sessionStorage` do próprio aluno enquanto o servidor não confirma a gravação. Nenhum modelo de IA o lê e ele não vai para log, URL nem `localStorage`. Rodei os testes de unidade do espelho e da discursiva: 93 casos, todos verdes. Não rodei o e2e. Não houve fotos da tela, então a auditoria foi feita só pelo código.

Campos pessoais tocados:
- O texto da discursiva e da redação que o servidor ainda não confirmou, com até 5.000 caracteres por item, o número do item e a `sequencia`. Fica no espelho do navegador, com o `dono` (identificador opaco do aluno).
- O texto confirmado entra no cache da prova em memória (TanStack Query) por `provaComTextoSalvo`.
- O `PUT /v1/atividades-aplicadas/:id/discursivas/:numero` leva o texto só no corpo, e a resposta traz só a `{ sequencia }`.

Fora da tabela de dados do docs/lgpd.md: nada.
- A linha do espelho foi revista em `docs/lgpd.md:78`, com a finalidade (o texto não se perder, regra 80 item 6), a base legal e quando o texto sai: na confirmação, na recusa definitiva, no "Sair", na suspensão, quando outra pessoa entra ou quando a aba fecha. A sessão vencida não apaga, de propósito.
- O texto gravado no servidor já estava na tabela desde a tarefa 5.0 (`docs/lgpd.md:48`).
- O espelho é lido por um esquema estrito que descarta o conjunto inteiro se houver campo a mais ou texto acima do teto (`packages/shared/src/atividade/prova.ts`, `textoPendenteSchema` e `espelhoDaFilaSchema`).

Autorização por objeto: ok.
- A tela não cria endpoint. O `PUT` é da tarefa 5.0, com o isolamento dela.
- No navegador, quem separa um aluno do outro é o `dono`. O espelho de outro dono ou de outra atividade é apagado na leitura e nunca devolvido (`apps/web/src/api/espelho-da-fila.ts`, `doMesmoDono` e `doDono`). O `hidratar` chama `esquecerEspelhosDeOutroDono` antes de devolver qualquer texto (`apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:299`).
- Qualquer troca de sessão para e descarta os gravadores em memória (`apps/web/src/areas/aluno/fila-de-respostas.ts`, gancho `aoTrocarDeSessao`).
- Os testes provam isso: outro dono, outra atividade, "Sair" (também quando a API não confirma), suspensão e a sessão vencida que mantém o texto (`apps/web/src/api/espelho-da-fila.test.ts:136-280`). O e2e cobre o caso "(1) o aluno seguinte, na mesma aba".

Logs: limpos.
- Nada de `console`, `logger` ou captura de erro no diff.
- O texto nunca vai a URL: só o número do item entra no caminho.
- Há teste de que nada vai ao `localStorage` (`resposta-discursiva.test.ts:501`, `espelho-da-fila.test.ts:191`).

Auditoria: não se aplica. O aluno lê e escreve o próprio trabalho, e nenhuma ação da regra 20, item 10, acontece aqui.

Envio externo: nenhum.
- A discursiva não tem "Pedir ajuda ao Tutor". O link existe só no ramo da objetiva (`apps/web/src/areas/aluno/Atividade.tsx:275`), e o teste confirma que a objetiva tem o link e a discursiva não.
- Nenhum texto vai a modelo de IA (D55).

Seed/fixture: sintético.
- O texto do espelho nos testes é "Texto sintético não confirmado.", e a rubrica do e2e usa "Descrição sintética do nível…".
- Os alunos do e2e são criados por `criarAlunoComMatricula`, e o mock do `PUT` (`e2e/support/aluno.ts`) não guarda nada real.

Pergunta de fechamento: o código responde. O texto que vale está no servidor, em `resposta_discursiva`: entra no arquivo do titular, tem retenção `trabalho_do_aluno` e sai na eliminação (tarefa 5.0). A cópia no navegador é temporária, do próprio aluno, e está documentada. Nada desta tarefa vai para fora do sistema.

Bloqueantes: nenhum.

Recomendações:
1. Quando o servidor recusa o texto com `NAO_ENCONTRADO`, `ENTRADA_INVALIDA` ou `TEXTO_ACIMA_DO_LIMITE` (estado `recusada`), o texto continua no espelho até a próxima edição ou o fechamento da aba (`resposta-discursiva.ts`, `#refletir`, filtro `naoConfirmado(item) && !falhaDefinitivaDoTexto(item)`). Isso está dentro do prazo descrito em `docs/lgpd.md:78`. Mas `NAO_ENCONTRADO` pode significar que o aluno perdeu o acesso à atividade. Vale considerar tirar o `recusada` também do espelho, ou citar esse caso na linha do `docs/lgpd.md`.
2. O cabeçalho de `apps/web/src/api/espelho-da-fila.ts` cita "`ATIVIDADE_ENCERRADA`, o tempo que acabou" sem a condição de que o `TEMPO_ESGOTADO` só conta com o limite vencido pelo relógio do servidor, que a linha do `docs/lgpd.md` já traz. Alinhar o texto evita que alguém leia como "todo `TEMPO_ESGOTADO` apaga".

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 08:46:04 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A tela grava só o texto do aluno, pelo `PUT /v1/atividades-aplicadas/:id/discursivas/:numero` da 5.0 (`apps/web/src/api/atividades-do-aluno.ts:264`), com `{ texto, sequencia }`. Nenhum campo de nota, conceito ou nível entra nesse caminho. Todos com autor humano? sim, porque não há escrita em Nota.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhuma saída de IA chega ao aluno nesta tela. Enunciado, gênero, texto motivador e rubrica vêm do `discursivaDaProvaSchema` (`packages/shared/src/atividade/discursiva.ts:48`), que é o conteúdo que a professora aplicou na 11.0. A tela mostra a rubrica para leitura e não pontua nada. Nenhum campo chega preenchido.

Supervisão do tutor: ok. O link "Pedir ajuda ao Tutor" ficou só no ramo da objetiva, no ramo de `questao` em `apps/web/src/areas/aluno/Atividade.tsx`, e continua sem aparecer em avaliação e na prova em foco. O item discursivo (`apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx`) não tem caminho nenhum até o Tutor. Testes que provam isso:
- `RespostaDiscursiva.test.tsx:268-277`: o link aparece na objetiva da mesma atividade e não aparece na discursiva, nem a palavra "Tutor".
- `e2e/aluno-discursiva.spec.ts:94-101`: o mesmo, no navegador.

Autonomia declarada e visível: não se aplica. A tarefa não mexe em agente nem em governança.

Bloqueantes: nenhum.

O que conferi da regra 70 nesta tarefa:
- **D55 e item 2a.** Nenhum modelo lê o texto do aluno. A tela não diz nota, conceito nem pontuação, e o e2e confere isso com `not.toContainText(VOCABULARIO_DE_NOTA)` com a rubrica de "0" a "200" aberta (`e2e/aluno-discursiva.spec.ts:265`). A linha nova do `docs/lgpd.md` diz que nenhum modelo lê o texto do espelho. O `docs/interface.md` §1.10, Parte A, descreve a tela como o código faz.
- **Item 7, supervisão sem vigilância.** O campo não tem `onPaste`, e colar não é detectado, contado nem avisado. A tela não mede tempo de digitação, pausa nem navegação. Os ouvintes de `pagehide` e `visibilitychange` em `apps/web/src/areas/aluno/fila-de-respostas.ts` só mandam o texto pendente. Eles não registram nem enviam o fato de o aluno ter saído da aba, e por isso não esbarram na D70.
- **Item 4b, uso excessivo.** Nada induz uso. "Sair da prova" continua sendo um clique: ele manda o texto pendente e sai na hora, sem esperar a resposta do servidor.
- **Item 9 e D45.** A tarefa não tem métrica nem tela de professor.

Recomendações:
1. O RF10 também exige que o texto do aluno não chegue ao Tutor por caminho nenhum, com a prova de que o turno do Tutor não o recebe. Essa parte é do servidor e está na 10.0, não nesta tarefa. Quem valida a fatia deve confirmar que existe teste de servidor que a prova: tirar o link da tela não impede que alguém monte a URL `/tutor?…&questao=N` com o número de um item discursivo.
2. O `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts:17`) não pega "ponto" nem "pontos". Hoje o que aparece é a rubrica escrita pela professora, que é permitida. Vale ampliar a expressão antes da 15.0 (resultado do aluno), para que uma tela futura não mostre "N pontos" sem que o teste perceba.
3. Se o gerador de rubrica do Assistente chegar a esta tela, a rubrica lida pelo aluno passa a ser saída de IA. A aprovação registrada dela (item 3) é a aplicação feita pela professora na 11.0. Vale citar essa ligação no comentário de `discursivaDaProvaSchema` ou no `docs/interface.md` §1.10.

Não havia fotos da tela, como o prompt avisou. A revisão foi pelo código e pelos testes.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-06 08:46:13 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: não. As telas da tarefa (`/atividades/:id` na discursiva e `/prova/:id` na redação) não têm foto, porque a vitrine não semeia discursiva. Só a lista `/atividades` foi fotografada, e ela não é a tela da tarefa. Revisei pelo código e pelo spec `e2e/aluno-discursiva.spec.ts`. Não rodei o e2e. Por isso não confirmei a 1366 × 768 que a página não rola, nem a altura que sobra ao campo. A validação precisa ver a tela.

Estados: ok.
- Carregando e erro com "Tentar de novo" estão no e2e (caso "carregando, erro…"). Esse caso confere o estado de carregando por `role="status"` e o de erro por `role="alert"` e o botão.
- O estado vazio é o campo em branco com o contador "Faltam N caracteres", e isso convida a escrever.
- Com dado, o texto salvo volta do servidor.

Acessibilidade: parcial, com um bloqueante de pele e uma recomendação.
- Rótulo do campo ("Sua resposta" / "Sua redação"), `aria-describedby` no contador e no estado, `aria-expanded` na rubrica e coluna rolável com nome e foco estão corretos.
- Na prova em foco, o `<div>` de estado perde o `role="status"` (`RespostaDiscursiva.tsx:128`). A faixa do topo anuncia só "Salvando…" e "Salvo". O aviso "Sua resposta foi alterada em outra janela" e a recusa ("Chame quem dá a aula") ficam sem anúncio. O texto do campo muda sem o leitor de tela saber. Registro como recomendação, porque a tela da objetiva já tinha esse padrão.

Chromebook fraco: sem achado. Não há lista longa nem imagem.
- O contador e o limite por pontos de código custam O(n) por tecla, com no máximo 5.000 caracteres.
- A gravação segue a cadência da §5.3, no máximo 6 por minuto. O espelho usa `sessionStorage` a cada 1 s de pausa.
- Não vi evidência de throttling de rede e de CPU. O e2e roda no perfil `chromebook`, que declara CPU ×4.

Celular: pelo código, ok.
- O cartão é uma coluna abaixo de 1024 px. Os alvos têm 44 px: mapa `size-11`, "Ver a rubrica" `min-h-11`, "Tentar salvar agora" pelo `Button`.
- Nada depende de hover. O e2e cobre `horizontalOverflow` a 360 px e o alvo de 44 px da rubrica.
- Sem foto, não confirmei isso visualmente.

Ação oficial protegida: sim.
- "Enviar a atividade" grava o texto pendente na hora (`Atividade.tsx`, `flushTodos`).
- Com texto não confirmado, o envio fica impedido pelo `impedimentoDoEnvio`, e o diálogo diz "Uma resposta ainda não foi salva".
- "Sair da prova" grava e sai em um toque (D59).
- Não há "Pedir ajuda ao Tutor" na discursiva, não há `onPaste`, e nenhum campo vem preenchido. O vocabulário de nota está coberto no e2e (`VOCABULARIO_DE_NOTA`).

Bloqueantes:
1. **`apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx:153-165` — o campo foi refeito fora da pele.**
   - O `<textarea>` usa `border border-borda-campo bg-superficie text-base` e `rounded-controle`.
   - O `docs/interface.md:2246` define o `Textarea` assim: borda de 2 px em `borda-campo`, fundo `campo`, 17 px em 500, foco colado à borda e desligado em `fundo-suave`.
   - O `fields/Textarea.tsx` já exporta essa caixa em `FIELD_BOX` (`fields/field-styles.ts`). O campo da tarefa tem borda de 1 px e fundo `superficie`, que a paleta reserva a outro uso. É "componente que existe e foi refeito de outro jeito".
   - O `Textarea` pronto não serve aqui: não deixa ocupar a altura (`flex-1`), não tem `readOnly` nem `onBlur` e não aceita o contador próprio. Então a correção é aplicar `FIELD_BOX` e `t-corpo` ao `<textarea>`, mais `read-only:bg-fundo-suave read-only:text-apoio` para o estado de recusa definitiva.
   - Ou estender o `Textarea` com `onBlur`, `readOnly`, `maxLength`, `texto do contador` e `className` de altura.
   - Em qualquer dos dois caminhos, o campo precisa ficar com a borda de 2 px, o fundo `campo` e o anel de foco do resto do produto.
   - Atualizar a frase de "O campo" na Parte A do `docs/interface.md`, se a caixa mudar de descrição.

Recomendações:
- **`RespostaDiscursiva.tsx:50-59`:** o botão "Ver a rubrica" é um `<button>` à mão, com `rounded-controle border bg-superficie`. O `Button` `secundario` já existe, com `rounded-botao`, `min-h-11` e o degrau da pele, e serviria. Se o bloqueante 1 for tratado como padrão de pele, este vai junto.
- **`RespostaDiscursiva.tsx:128`:** dar `role="status"` ao estado também na prova em foco, ao menos para "outra janela" e "recusada". Ou levar esses dois avisos à faixa do topo, que já anuncia.
- **Altura do campo com falha:** a 1366 × 768, com o banner "Sem conexão", a mensagem longa de falha e o "Tentar salvar agora", o campo (`lg:min-h-0`, `lg:resize-none`, `Frame` em `lg:h-[calc(100dvh-3rem)]`) pode ficar com cerca de 120 px. O e2e só confere que o campo cabe na janela e que a página não rola, não que ele tenha altura útil. Acrescentar um piso (`lg:min-h-32`) e um caso com a falha aberta.
- **`RespostaDiscursiva.tsx:64`:** o critério da rubrica é `<h4>` sob o `<h2>` do enunciado, sem `<h3>` quando não há texto motivador. A chave `key={criterio.nome}` repete se a professora der o mesmo nome a dois critérios.
- **Foto:** semear uma discursiva e uma redação na vitrine, para a próxima rodada ter a tela fotografada, cheia e vazia, a 1366 px e a 360 px.

Arquivos relevantes:
- `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx`
- `apps/web/src/components/ui/fields/field-styles.ts`
- `docs/interface.md` (linha 2246)

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-06 08:46:28 · `tasks/prd-discursiva-e-redacao/12_task.md`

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

1. **O cliente pode gravar até 2,5 vezes mais por minuto do que o teste de carga mediu.** Arquivos: `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:362` (com o comentário da linha 14), contra `infra/k6/prova-online.js:84` e `techspec.md` §7c.
   - **O que está errado.** A gravação pela pausa de 3 s sai sempre, sem olhar quando foi a gravação anterior. Basta o aluno escrever uma frase e parar 3 s para pensar: sai um `PUT` a cada 4 s, cerca de 15 por minuto, cada um com até 5.000 caracteres. Isso não é caso raro, é o jeito comum de escrever uma redação.
   - **Por que importa às 10h.** A §7c dimensionou o pior caso em "até 6 gravações por minuto cada (cerca de 210 req/s)". O k6 só simula um `PUT` a cada 10 s (5 s no último minuto), e é com esse ritmo que o WAL, o autovacuum e o p95 foram aprovados. Com os 2.100 alunos em redação, o ritmo real fica perto de 525 req/s, fora do que foi medido. A própria spec diz "não passando, a cadência muda".
   - **O teste não cobre.** O caso "60 s digitando sem parar: no máximo 6" só digita sem parar, e assim a pausa nunca dispara. Nenhum teste limita as gravações de quem escreve em rajadas com pausas.
   - **Correção exigida (uma das duas):**
     - (a) A gravação pela pausa respeita o mesmo intervalo mínimo desde a última gravação (10 s, ou 5 s no último minuto). "Na hora" fica só para sair do item, enviar, `pagehide`, `visibilitychange` e "Sair da prova". Junto, um caso de unidade: "rajadas com pausas de 3 s durante 60 s: no máximo 6 `PUT`".
     - (b) O grupo em redação do `prova-online.js` passa a simular as pausas no pior caso do cliente, a carga roda de novo, e a §7c é atualizada com os números novos.
   - Em qualquer das duas, o comentário da linha 14 deixa de dizer "no máximo 6 por minuto" sobre um caminho que não tem esse limite.

2. **Durante uma falha da API, o aluno que continua digitando não respeita o recuo.** Arquivo: `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:258` e `:377`.
   - **O que está errado.** Depois de uma falha `passageira` ou `tempo_pode_ter_acabado`, o próximo toque arma a pausa de novo. Quando a pausa (ou a espera) chama `#flush`, ele desarma o relógio de `recuo` e manda na hora. O comentário da linha 257 diz que "a falha que passa sozinha segue com o recuo dela", e não é isso que acontece.
   - **Por que importa às 10h.** Com a API fora ou devolvendo 429/503, quem está digitando segue tentando a cada pausa ou a cada 10 s, e não a cada 2, 4, 8 e 15 s. O k6 simula a queda de 90 s com o recuo ("com o mesmo recuo"), então a volta da API foi medida com um cliente que não é o que foi entregue.
   - **Correção exigida.**
     - Com uma falha que passa sozinha pendente, a pausa e a espera não mandam antes de o recuo vencer. O texto novo só atualiza o que vai ser mandado.
     - Caso de unidade: "falha passageira, o aluno segue digitando: nenhum `PUT` antes do recuo".
     - Ou então o k6 passa a simular esse comportamento e a carga roda de novo.

Recomendações:
- A gravação no `pagehide` sai por `authedRequest` sem `keepalive`, e o navegador pode cancelá-la ao fechar a aba. No F5 o espelho cobre a perda. Com a aba fechada, o texto dos últimos segundos se perde. Usar `keepalive: true` nessa gravação, já que o corpo de até cerca de 20 KB cabe nos 64 KB permitidos.
- `falhaDoTexto` trata `RATE_LIMITED` como `passageira` e ignora o `Retry-After`. Respeitar o `Retry-After` na espera seguinte quando a API mandar.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-06 08:46:56 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A divergência do `TEMPO_ESGOTADO` está registrada na `techspec.md` §7, no `cenarios.md` §5, no `docs/lgpd.md` e no `docs/interface.md` §1.10. Ela deixou de fora um caso, descrito no bloqueante abaixo.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes:

1. **O texto recusado por tempo esgotado não volta quando o limite da prova é estendido. Ele se perde, e o campo fica travado até o F5** (regra 80, item 6).
   - **Onde:**
     - `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:166`: `falhaDoTexto` classifica o erro como `tempo_acabou`.
     - `:256`: `digitar` retorna cedo quando a falha é definitiva.
     - `:371`: `#aTentar` exclui o item.
     - `:250`: `usarTempo` só guarda o tempo.
     - `apps/web/src/areas/aluno/ProvaEmFoco.tsx:194-201`: `useReenvioQuandoOLimiteAnda` chama só `fila.tryAgora()`.
   - **O que acontece:** o `TEMPO_ESGOTADO` com `faltaMs <= 0` vira `tempo_acabou`, que é recusa definitiva. A partir daí:
     - o texto sai do espelho (`#refletir`);
     - o campo fica `readOnly`;
     - `digitar` não aceita mais nada;
     - nenhum caminho reenvia: `tryAgora`, `redeVoltou` e `adotar` não tocam o item, e `adotar` só troca o estado se o servidor tiver `sequencia` maior.
   - **Quando o limite anda, nada desfaz isso.** Isso vale para a extensão da professora (`extensao.service.ts`) e para o tempo da queda. Também vale para o 503 do banco recebido com o `lido` velho: o tempo é relido só a cada 30 s.
     - A prova volta a "Respondendo", porque `venceu` deixa de valer com o limite novo.
     - Mas a discursiva fica travada, e o último texto digitado já saiu do espelho.
     - A objetiva, no mesmo cenário, guarda a escolha e a reenvia na hora. O caso que prova isso é `ProvaEmFoco.test.tsx:695` ("a extensão chega depois de o servidor recusar por tempo…").
   - **Por que a divergência não cobre isso:** o motivo que ela mesma registra é não perder texto com tempo sobrando. Ela separou o prazo do banco, mas não o limite que anda depois da recusa.
   - **Correção exigida:**
     - Quando o `limiteEm` lido andar para a frente, o gravador desfaz `tempo_acabou` nos itens ainda não confirmados. O caminho pode ser `usarTempo` ou o `useReenvioQuandoOLimiteAnda`, que passaria a chamar também o gravador.
     - Ele religa o campo, devolve o texto ao espelho e reenvia na hora, como a fila faz.
     - Precisa de um caso de unidade no RDT e um no PEF espelhando o da linha 695: extensão depois de `TEMPO_ESGOTADO` com o limite vencido → o campo volta a aceitar texto, o texto sobe e "Resposta salva" aparece.
     - A linha do `TEMPO_ESGOTADO` na `techspec.md` §7, no `cenarios.md` §5 e no `docs/lgpd.md` passa a dizer que a extensão desfaz a recusa definitiva.

Recomendações:

- `resposta-discursiva.ts:157`: na atividade fora da prova em foco, `usarTempo` nunca é chamado, então `faltaMs` fica `undefined`. Ali o 503 do banco mostra "O tempo pode ter acabado antes de este texto ser salvo", numa atividade que nem tem limite. Vale um texto próprio para a falha sem limite.
- `fila-de-respostas.ts:348`: o envio no `pagehide` sai por `authedRequest` sem `keepalive`, e o navegador costuma abortá-lo quando a aba fecha. O espelho cobre o F5, mas não o fechamento da aba. Vale avaliar o `keepalive` (o corpo de até 20 KB cabe no limite de 64 KB).
- A tabela de arquivos previstos não cita três arquivos alterados: `apps/web/src/api/atividades-do-aluno.ts` (`escreverTexto`), `apps/web/src/areas/aluno/atividade.ts` (`ContagemDosTextos`) e `packages/shared/src/index.ts`. A linha da divergência do mock cita só `ProvaEmFoco.test.tsx`, `atividade.test.ts` e `docs/interface.md`. Acrescente os três para a retro.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-06 08:49:06 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Cadência (§5.3):**
  - pausa de 3 s, com o caso de 2,9 s
  - toque que adia a gravação
  - 10 s digitando, no máximo 6 por minuto
  - último minuto a cada 5 s pelo relógio do servidor, com o relógio do computador 2 min adiantado e 2 min atrasado
  - grava na hora ao sair do item, ao enviar, no `pagehide`, no `visibilitychange` e no "Sair da prova"
- **Espelho:**
  - 1 s de pausa
  - confirmar ou recusar de vez apaga o texto
  - outro `dono` e outra atividade
  - teto de 5.000 por pontos de código
  - "Sair" e suspensão apagam, sessão vencida mantém
  - nunca em `localStorage` nem na URL
- **Duas janelas:** a `sequencia` maior relê e avisa, sem "Resposta salva".
- **Falhas:** `TEMPO_ESGOTADO` com tempo sobrando e com o limite vencido, e a recusa por outro motivo.
- **Campo:** contador, `maxLength`, 1.500 emojis, colar sem aviso.
- **Tutor:** sem "Pedir ajuda ao Tutor" na discursiva, presente na objetiva.
- **Queda de rede e volta:** recuo, `online`, "Tentar salvar agora", F5.
- **Tela:** os quatro estados, 1366 × 768 sem rolar a página, 360 px com alvos de 44 px, sem vocabulário de nota.
- **Recomeço:** (1) a (4), com outro aluno na mesma aba.
- **Isolamento entre escolas:** não se aplica, porque a tarefa não cria endpoint. O isolamento aqui é o `dono` do espelho.

**Cobertos:**
- Cada linha da tabela "Testes que provam a regra" tem o teste citado pelo nome, em RDT, RDX, ESP, PEF e E2E.
- `npx vitest run` nos 6 arquivos: 234 testes verdes.
- Não há `.skip`, `.only`, teste comentado nem `any`.
- Nenhum teste chama provedor de IA.
- O um-por-vez tem concorrência de verdade: um pedido segurado por promessa e o segundo pedido no ar ao mesmo tempo.
- O `dono` está provado em unidade e no e2e (1).
- As mutações declaradas batem com a árvore: o `--faltando` dá as mesmas 127 linhas que o documento declara.

**Bloqueantes:**

1. **Bug, sem teste: `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:278`.**
   - O defeito: na linha `else if (sequencia > atual.confirmada) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia } }`, o `adotar` sobe a `confirmada` e mantém a `falha`.
   - Como acontece:
     - Uma falha `passageira` acontece, e o pedido tinha gravado.
     - A prova é relida (por exemplo, pelo `aoAlterada` de outro item) com a mesma `sequencia`.
     - O item fica confirmado, mas com `falha: 'passageira'`.
     - O `#flush` do recuo sai cedo (`!naoConfirmado`). O `#aTentar` o exclui. Nada limpa a falha até o aluno digitar de novo.
   - O que o aluno vê, com o texto já salvo no servidor:
     - "Não foi possível confirmar…" e o botão "Tentar salvar agora", que não faz nada;
     - "Questão N, resposta ainda não salva" no mapa;
     - na prova em foco, a faixa "Sem conexão" fixa (`algumTextoSemConexao`).
   - Correção exigida:
     - Quando `sequencia >= atual.sequencia`, limpar também `falha` e `tentativas`.
     - Acrescentar um caso em RDT: falha passageira, depois `adotar` com a mesma `sequencia`. Esperar `marcaDoTexto` igual a `'salva'`, `algumTextoSemConexao` falso e nenhum `PUT` a mais.
     - Acrescentar um bloco de mutação para a linha 278.

2. **O reenvio quando a rede volta não tem teste: `apps/web/src/areas/aluno/fila-de-respostas.ts:192` (e `:187`, com `aoAbrirSessao(tryTodas)` em `:228`).**
   - Nenhum teste dispara `online` (nem a sessão reaberta) com um texto pendente. Os `dispatchEvent(new Event('online'))` do PEF (231, 343, 966, 998) são da fila de escolhas.
   - Apagar a linha 192 ou a 187 deixa tudo verde: o recuo de 2/4/8 s reenvia sozinho e esconde a ausência.
   - A Autoconferência (item 12) diz que `online` está provado. Regra 80, item 6.
   - Correção exigida:
     - Em RDT, com `gravadorDaAtividade`, um caso como o do `pagehide`: `escreverTexto` falha uma vez com `INDISPONIVEL`.
     - Depois, `window.dispatchEvent(new Event('online'))` com relógio falso e `Math.random` fixo em 0. Esperar o reenvio antes dos 2 s do recuo, com a mesma `sequencia`.
     - O mesmo para `aoAbrirSessao`.
     - Um bloco de mutação para cada linha.

3. **"Vale o último texto salvo" no fim da prova e no cartão do fim, sem teste: `apps/web/src/areas/aluno/ProvaEmFoco.tsx:332` e `:158`, e `apps/web/src/areas/aluno/Atividade.tsx:451`.**
   - Quando o tempo vence, o `FimDaProva` toma o lugar do cartão. A única frase que diz ao aluno que o texto não confirmado se perdeu é `textoPerdido`.
   - Tirar `textoPerdido={avisoDeTextosPerdidos(textos)}`, ou o `avisoDeTextosPerdidos(textos)` do `CartaoDoFim`, deixa tudo verde. Só a função pura é testada (RDT 600–605).
   - O caso de tela "TEMPO_ESGOTADO" (RDX 230) só cobre o `tempo_pode_ter_acabado`, sem limite na prova.
   - Correção exigida:
     - Um caso em PEF: limite vencido pelo relógio do servidor e o `PUT` respondendo `TEMPO_ESGOTADO`. Esperar no `role="alert"` do fim: "A atividade acabou antes de o texto da questão 2 ser salvo. Vale o último texto salvo."
     - Um caso equivalente no `CartaoDoFim` com `ATIVIDADE_ENCERRADA`.
     - Blocos de mutação para as duas linhas.

4. **A contagem "não chegaram" da lista Tarefas não conta os textos e não tem teste: `apps/web/src/areas/aluno/fila-de-respostas.ts:215`.**
   - Apagar o `+ textosNaoSalvos(...)` passa em tudo. O PEF 169–181 só conta escolhas.
   - O `--faltando` só aponta o `?? {}` dessa linha, e o motivo (b) não cobre a soma.
   - Correção exigida:
     - No caso de PEF "Sair da prova" (ou num novo), segurar o `PUT` do texto e esperar `respostasQueNaoChegaram(id)` igual a 1. Depois de confirmar, esperar 0.
     - Um bloco de mutação para a linha.

5. **Cláusulas de regra sem bloco de mutação**, e nenhum dos motivos (a) a (d) do `--faltando` as cobre. Os testes que as prendem já existem; falta só o bloco.
   - `packages/shared/src/atividade/prova.ts:117`: o teto do espelho por pontos de código. O item 1 da Autoconferência promete o "5.000" com bloco, e ele não existe.
[… 19 linhas cortadas]

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 09:26:24 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

Esta rodada mudou só o navegador do aluno e a documentação. Não há migration, endpoint, repository, envio externo nem auditoria nova. Li o diff da 2ª rodada (`.processo/ordens/12_task-r2.diff`) e o que ele afeta. Não rodei os testes.

Campos pessoais tocados: só o texto não confirmado da discursiva e da redação, guardado no `sessionStorage` do aluno, que já estava na tabela desde a 1ª rodada. O que muda é o ciclo de vida dele. Quando o limite de tempo é estendido, a recusa por `TEMPO_ESGOTADO` é desfeita: o texto volta ao espelho e é reenviado (`apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:397`). O texto não sai da memória do gravador da aba, não passa a ser de outra pessoa e não vai para outro lugar. Isso continua barrado de dois jeitos: o gravador não faz nada depois de parado (`#parada`), e a troca de sessão esvazia as filas e os gravadores (`apps/web/src/areas/aluno/fila-de-respostas.ts`, comentário de `respostasQueNaoChegaram`).

Fora da tabela de dados do docs/lgpd.md: nada. A linha do espelho (`docs/lgpd.md`, linha 78) foi atualizada nesta mesma tarefa. Ela já descreve a extensão do limite desfazendo a recusa e o texto recusado por `NAO_ENCONTRADO`, `ENTRADA_INVALIDA` ou `TEXTO_ACIMA_DO_LIMITE` ficando até a próxima edição, com o mesmo prazo. Era a minha recomendação da 1ª rodada, e foi aplicada.

Autorização por objeto: ok. Nenhuma rota nova nem alterada. A gravação continua no `PUT /v1/atividades-aplicadas/:id/discursivas/:numero` da 5.0, que já tinha passado pela auditoria.

Logs: limpos. O diff não tem `console`, `logger` nem captura de erro. O texto também não vai para `localStorage` nem para a URL: o único `localStorage` em `apps/web/src/api/espelho-da-fila.ts:13` está no comentário, que diz que o texto não vai para lá.

Auditoria: não se aplica. Nenhuma das ações que a regra 20, item 10, manda auditar entra nesta rodada: leitura por coordenação ou rede, exportação, nota, permissão ou aprovação de saída de IA.

Envio externo: nenhum. Nenhum modelo lê o texto (D55), e ele só vai à API da própria escola.

Seed/fixture: sintético. Os testes de unidade e o e2e usam texto inventado.

Conferência das duas recomendações da 1ª rodada:
- O caso `recusada` está citado na linha do espelho em `docs/lgpd.md`: feito.
- O cabeçalho de `apps/web/src/api/espelho-da-fila.ts:12` só fala em `TEMPO_ESGOTADO` com o limite vencido pelo relógio do servidor, e cita a extensão que desfaz a recusa: feito.

O que mais mudou e foi conferido:
- **Recuo e pausa da gravação (`#aoVencerAPausa`, `#aoVencerAEspera`, `#ultimoEnvio`):** guardam só número e horário, em memória. Nenhum dado pessoal novo.
- **Leitura da prova que limpa a falha:** tira a falha só quando o servidor tem exatamente a mesma `sequencia` (`resposta-discursiva.ts:283`). Não confirma o texto de outra janela.
- **`RespostaDiscursiva.tsx`:** mudou a caixa do campo (`FIELD_BOX`), o critério da rubrica passou de `h4` para `h3`, e a chave do critério agora leva a posição. Nenhum dado de pessoa entrou na tela. A tela não mostra nota nem conceito, e a rubrica continua só para leitura.
- **Testes:** cobrem a regra nova. `resposta-discursiva.test.ts` prova que a extensão desfaz a recusa por tempo e que `ATIVIDADE_ENCERRADA` não volta com o limite que anda. O e2e e `ProvaEmFoco.test.tsx` cobrem o fim da atividade com texto não confirmado.

Bloqueantes: nenhum.

Recomendações:
- O texto recusado por tempo sai do `sessionStorage` e só volta ao espelho se a aba continuar aberta até a extensão chegar. Depois de um F5, não volta. Isso não é problema de privacidade, porque o texto sai mais cedo e não fica mais tempo. Mas vale uma frase no `docs/interface.md` ou no `techspec.md` para ninguém ler a linha do `docs/lgpd.md` como "o texto sempre volta".

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 09:26:27 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. A mudança fica toda no navegador e só trata da gravação do texto do aluno. Ela muda a frequência em que o texto é gravado (`#aoVencerAPausa` e `#aoVencerAEspera`), devolve o texto recusado por tempo quando o professor estende o prazo (`#desfazerOTempoAcabado`), corrige a leitura da prova quando o servidor já tem o mesmo texto e muda a forma como a tela anuncia o estado. O texto continua indo só pelo `PUT /v1/atividades-aplicadas/:id/discursivas/:numero` da 5.0, com `{ texto, sequencia }`. Todos com autor humano? sim, porque nada escreve em Nota.

Decisão autônoma sobre aluno: ausente. Quando o prazo é estendido, o texto volta ao campo e sobe de novo (`apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts`, `#desfazerOTempoAcabado`). Isso só acontece depois que o professor estende o limite, e o sistema não tira consequência nenhuma disso sobre o aluno. A recusa por `ATIVIDADE_ENCERRADA` continua definitiva, e há caso que prova isso.

Aprovação registrada: ok. Nenhuma saída de IA chega ao aluno nesta tela. A recomendação 3 da 1ª rodada foi aplicada em `docs/interface.md` §1.10, no item "A rubrica e a aprovação". Se o gerador de rubrica do Assistente chegar a esta tela, a aprovação registrada passa a ser a aplicação feita pela professora na 11.0.

Supervisão do tutor: ok. O diff não toca no caminho até o Tutor. `RespostaDiscursiva.tsx` continua sem "Pedir ajuda ao Tutor" e sem `onPaste`.

Autonomia declarada e visível: não se aplica. A tarefa não mexe em agente nem em governança.

Conferido da regra 70 no que o diff afeta:
- **D55 e item 2a:** a tela continua sem nota, conceito ou pontuação. As mensagens de falha novas ou alteradas falam só de salvar o texto. O e2e de 1366 × 768 continua passando o `VOCABULARIO_DE_NOTA`, agora também com a falha aberta (`e2e/aluno-discursiva.spec.ts:276`).
- **Item 7, supervisão sem vigilância:** a mudança no ritmo de gravação não mede pausa, tempo nem navegação, só decide quando o texto é mandado. `pagehide` e `visibilitychange` continuam mandando apenas o texto pendente. Não registram que o aluno saiu da aba, então não esbarram na D70. A região de status nova da prova em foco (`RespostaDiscursiva.tsx:138-147`) só anuncia ao próprio aluno a falha e o aviso de outra janela.
- **Item 4b e D59:** "Sair da prova" continua com um toque. O e2e novo prova que nada do primeiro aluno sobe na sessão do segundo (`e2e/aluno-discursiva.spec.ts`, `pedidosDoPrimeiro`).
- **Itens 8 e 9 e D45:** a tarefa não tem métrica nem tela de professor.

Fotos da tela: indisponíveis, como o prompt avisou. A revisão foi pelo diff, pelo código atual de `apps/web/src/areas/aluno/discursiva/` e pelos testes.

Bloqueantes: nenhum.

Recomendações:
1. As recomendações 1 e 2 da 1ª rodada foram encaminhadas para a 10.0 e a 15.0 (`tasks/prd-discursiva-e-redacao/12_task.md`, tabela de recomendações). O encaminhamento está certo. A 1 é o teste de servidor provando que o texto da discursiva não chega ao Tutor pela URL `/tutor?…&questao=N`. A 2 é o `VOCABULARIO_DE_NOTA` em `e2e/support/professor/scenario.ts:17`, que ainda não pega "ponto" nem "pontos". Quem valida a fatia precisa conferir as duas, porque não estão no `TODO.md` e podem se perder se a 10.0 ou a 15.0 já tiverem fechado.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 09:26:30 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. O diff da 2ª rodada não traz migration nem schema, e não mexe em `apps/api`, `packages/core` nem `packages/shared`.

Queries verificadas: nenhuma no servidor. Do lado do cliente, conferi que o escopo continua vindo da sessão:
- `apps/web/src/areas/aluno/fila-de-respostas.ts:212`: o comentário de `respostasQueNaoChegaram`, que veio da recomendação da 1ª rodada, agora descreve o que o código faz. No `aoTrocarDeSessao` (linhas 220-224) os gravadores são parados com `stop()` e o mapa é esvaziado com `gravadores.clear()`, junto com as filas.
- `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts`: `#desfazerOTempoAcabado`, chamado por `usarTempo`, reenvia o texto só pelo gravador da mesma atividade e é bloqueado por `#parada`. Um gravador parado na troca de sessão não manda nada com o token da pessoa seguinte.
- `#aoVencerAPausa`, `#aoVencerAEspera` e `#ultimoEnvio` só mudam a cadência dos envios. Nenhum id de escola é enviado pelo cliente para decidir o que se lê.
- `docs/lgpd.md:87`: a linha da retenção do espelho foi atualizada para dizer que a extensão do prazo desfaz a recusa por tempo e quanto tempo fica o texto que o servidor recusou por outro motivo. Continua só no `sessionStorage` e preso ao dono.

Teste de isolamento: presente e efetivo. Este diff só mexe no cliente, então o teste que conta é o da troca de pessoa na mesma aba. `e2e/aluno-discursiva.spec.ts:864` e `:873` agora contam os `PUT /discursivas/2` feitos antes do "Sair" e exigem que o número não mude depois que o segundo aluno entra. Se a limpeza dos gravadores no `aoTrocarDeSessao` for removida, o gravador do primeiro aluno reenvia o texto pelo recuo ou pela `aoAbrirSessao(tryTodas)` com o token do segundo, e o teste quebra. Os testes de isolamento do servidor da 1ª rodada não mudaram.

Correções exigidas na 1ª rodada: nenhuma. A recomendação aplicada está correta.

Bloqueantes: nenhum.

Recomendações:
- O e2e da troca de pessoa só cobre a saída pelo "Sair". Falta um caso de login por cima de outra pessoa sem "Sair", na mesma aba, com texto não confirmado e um recuo armado. Ele provaria que o `aoTrocarDeSessao` dispara antes do `aoAbrirSessao`, a ordem de que depende o `tryTodas`, nesse caminho também.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-06 09:27:01 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

Tela vista: não. A vitrine não tem discursiva nem redação semeadas para o aluno, então não há fotos. Revisei pelo código, pelo diff da rodada e pelo spec de e2e. A tela será fotografada na validação, como o TODO.md já registra.

Estados: ok. Carregando e erro agora têm teste no e2e (`e2e/aluno-discursiva.spec.ts`), que segura `prova` em vez de `comecar` e confere "Carregando a atividade…". Vazio e com dado já estavam cobertos na rodada anterior. A falha do texto tem mensagem que diz o que fazer ("Tentar salvar agora", "Chame quem dá a aula").

Acessibilidade:
- A caixa do campo agora é a do produto (`FIELD_BOX`), com borda de 2 px, fundo `campo` e anel de foco colado, como o resto do produto.
- O `<textarea>` continua com rótulo visível por `label`, e `aria-describedby` aponta para o contador e o estado.
- Na prova em foco, a falha e o aviso de outra janela têm `role="status"` próprio (`RespostaDiscursiva.tsx:139-146`). Antes só a faixa do topo anunciava, e ela não diz a falha.
- O botão "Ver a rubrica" virou `Button`, com 44 px. Os critérios da rubrica agora são `<h3>`.

Chromebook fraco: sem achado novo. Lista longa e imagem não se aplicam a esta tela. A cadência de gravação passou a respeitar o intervalo de 10 s entre gravações (no máximo 6 por minuto), com teste de rajada. Isso poupa a rede compartilhada da turma. A gravação ao sair da aba (`pagehide`) sem `keepalive` já está no TODO.md, com dono.

Celular:
- O e2e roda nos projetos `chromebook` e `celular`, e o Implementador reportou 20/20.
- Confere `horizontalOverflow` e `paginaNaoRola`. A 1366 × 768 a página não rola e o campo mantém pelo menos 128 px com a falha aberta.
- Os alvos de 44 px estão conferidos no e2e.
- Nada depende de hover ou atalho.

Ação oficial protegida: sim. A tela só coleta texto do aluno. Não há nota, conceito ou pontuação, e o e2e confere que o vocabulário de nota não aparece. O envio fica desligado enquanto houver texto não confirmado. A tela não tem "Pedir ajuda ao Tutor" na discursiva.

Correção exigida da 1ª rodada, conferida:
- `RespostaDiscursiva.tsx:175` aplica `FIELD_BOX`, `t-corpo` e `read-only:bg-fundo-suave read-only:text-apoio`.
- O teste `RespostaDiscursiva.test.tsx` confere `campo.className` contendo `FIELD_BOX`.
- O `docs/interface.md` foi atualizado na Parte A: "O campo é a caixa dos campos do produto (borda de 2 px, fundo `campo`) e, fechado, vira `fundo-suave`".
- O piso `lg:min-h-32` e o caso com a falha aberta foram feitos.

Bloqueantes: nenhum.

Recomendações:
- `RespostaDiscursiva.tsx:175` usa `p-3`, e o `Textarea` do produto usa `px-3.5 py-2` (`fields/Textarea.tsx:67`). A diferença é pequena e o campo é grande. Se alguém extrair o campo para o `Textarea` compartilhado, vale alinhar o enchimento.
- O campo ainda é um `<textarea>` próprio, e não o componente `Textarea`. A justificativa é razoável: `onBlur`, `readOnly` e `maxLength` por pontos de código. Estender o `Textarea` com essas props evita a divergência futura (retro).
- Semear uma discursiva e uma redação na vitrine, para fotografar cheia e vazia, já está no TODO.md, com dono.

Arquivos relevantes:
- `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx`
- `apps/web/src/components/ui/fields/field-styles.ts`
- `e2e/aluno-discursiva.spec.ts`

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 09:27:32 · `tasks/prd-discursiva-e-redacao/12_task.md`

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

As duas correções exigidas na 1ª rodada foram feitas. Os testes afetados passam: 4 arquivos e 162 casos em `apps/web` (o módulo da discursiva, `ProvaEmFoco.test.tsx` e `espelho-da-fila.test.ts`).

**Correção 1: cadência (feita pela opção a).**
- Em `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:383-388`, a pausa de 3 s agora espera o intervalo desde a gravação anterior: 10 s, ou 5 s no último minuto pelo relógio do servidor. Antes de passar o intervalo, quem grava é o temporizador armado em `#flush` (`:431`).
- Os eventos que gravam na hora sem olhar o intervalo ficaram só estes: sair do item, enviar, `pagehide`, `visibilitychange` e tentar de novo.
- O comentário das linhas 14-16 descreve o comportamento real.
- O caso de unidade "rajadas com pausas de 3 s durante 60 s" (`resposta-discursiva.test.ts`) confere as gravações em 3, 13, 23, 33, 43 e 53 s. Se a checagem do intervalo for tirada, o teste quebra.
- O cliente agora fica no que o `prova-online.js` simula (`REDACAO_INTERVALO_S = 10`, `REDACAO_INTERVALO_NO_FIM_S = 5`), e a §7c da Tech Spec continua valendo.

**Correção 2: recuo durante a falha da API (feita).**
- Em `resposta-discursiva.ts:384` e `:392`, a pausa e o intervalo não gravam enquanto houver recuo armado.
- `digitar` (`:261-263`) só troca o texto e a `sequencia`. Fora da recusa do servidor, a falha e o número de tentativas continuam como estavam.
- O recuo, quando vence, manda o texto mais novo.
- Três casos cobrem isso: o recuo de 2 s e 4 s, o de 15 s depois de muitas falhas, e a volta da rede com o sorteio no máximo (5 s). Os três quebram se o `#recuoArmado` for tirado.
- Procurei um temporizador de intervalo que ficasse preso sem gravar nada e não achei: todo recuo termina em `#flush`, que limpa os quatro temporizadores do texto.

Recomendações:
- Sair do campo (`onBlur`, que chama `sair`) com falha pendente ainda grava na hora, sem esperar o recuo. Isso está dentro do que a correção 2 permitiu e só acontece por ação do aluno. Se o k6 da queda mostrar rajada na volta, vale fazer o recuo valer também aí.
- Seguem para o `TODO.md` as duas recomendações da 1ª rodada: `keepalive: true` no `pagehide` e o `Retry-After`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 09:27:37 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. A correção que exigi está feita, e a divergência do `TEMPO_ESGOTADO` agora diz que a extensão do prazo desfaz a recusa. Está escrito no mesmo sentido nos quatro lugares: `techspec.md` §7, `cenarios.md` §5, `docs/lgpd.md` e `docs/interface.md` §1.10. Fica um ajuste de texto na §5.3, listado nas recomendações.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

**Conferência da correção exigida na 1ª rodada (texto recusado por tempo esgotado)**
- **Código.** `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts`: o `usarTempo` passou a chamar `#desfazerOTempoAcabado`. Com o prazo lido ainda à frente, ele tira o `tempo_acabou` dos textos que o servidor não confirmou. Também zera as tentativas, publica o estado, devolve o texto ao espelho (`#refletir`) e manda o texto na hora (`#flush`).
- **Ligação na tela.** Quem chama é o `useRelogioDoGravador` (`ProvaEmFoco.tsx:276-280`).
- **A leitura do prazo continua depois do fim.** Isso vale quando o único pendente é um texto recusado:
  - o `textosNaoSalvos` conta o item em `tempo_acabou`, porque ele continua sem confirmação;
  - por isso o `refetchInterval` do `useTempoDaProva` não para;
  - assim a extensão chega mesmo com a tela do fim aberta.
- **Testes de unidade no RDT.**
  - O caso da extensão prova três coisas. O mesmo prazo lido de novo não desfaz nada. O prazo que anda devolve o texto ao espelho, e ele sobe com a mesma `sequencia` e fica salvo. Depois disso o campo aceita mais texto.
  - O caso de `ATIVIDADE_ENCERRADA` prova que essa recusa não volta.
- **Teste no PEF.** "a extensão chega depois de o servidor recusar o texto por tempo" espelha o caso da linha 695. O campo sai de `readOnly`, o segundo `PUT` sai e a tela mostra "Salvo".

**Recomendações**
- `tasks/prd-discursiva-e-redacao/techspec.md:120` e `cenarios.md:41`: a cadência mudou nesta rodada para atender o `infra-guardian`, e a spec ainda não diz isso.
  - Hoje a pausa de 3 s só grava se a gravação anterior tiver 10 s ou mais.
  - Depois de uma falha passageira, nem a pausa nem o intervalo mandam antes de o recuo vencer.
  - A spec continua dizendo "grava a cada pausa de 3 s" e "parar grava 3 s depois". Só o `docs/interface.md` traz a regra nova.
  - Não reprovo porque a própria §5.3 e a §7c já fixavam "até 6 por minuto", e o código agora cumpre esse limite. Mas a frase da §5.3 e a linha RF8 do `cenarios.md` deviam dizer a regra nova antes da validação da spec.
- `resposta-discursiva.ts`, em `#desfazerOTempoAcabado`: o critério é "ainda falta tempo", e não "o prazo andou para a frente".
  - Uma releitura com o mesmo prazo e outro `desvioMs` pode deixar o tempo que falta alguns milissegundos acima de zero.
  - Nesse caso a recusa é desfeita e sai mais um `PUT`, que volta recusado.
  - O efeito é pequeno e tem fim, mas comparar com o prazo anterior, como faz o `useReenvioQuandoOLimiteAnda`, deixaria a regra igual à da fila de escolhas.
- `TODO.md`: as três recomendações adiadas têm motivo e dono registrados (o `keepalive`, o `Retry-After` e semear uma discursiva e uma redação na vitrine). Nada a exigir aqui.

Arquivos citados:
- apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
- apps/web/src/areas/aluno/ProvaEmFoco.tsx
- apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts
- apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 09:30:05 · `tasks/prd-discursiva-e-redacao/12_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da 1ª rodada. Esta rodada acrescenta os que as correções dos outros revisores trouxeram:
- quem escreve em rajadas, com pausas de 3 s, grava no máximo 6 vezes por minuto;
- a pausa e o intervalo de 10 s esperam o recuo depois de uma falha que passa sozinha;
- a pausa do último minuto espera 5 s desde a gravação anterior;
- a extensão do limite desfaz a recusa por `TEMPO_ESGOTADO`, e a recusa por `ATIVIDADE_ENCERRADA` continua de vez;
- na prova em foco, a falha e o aviso de outra janela têm `role="status"`;
- o campo usa `FIELD_BOX` e o `readOnly` volta a falso depois da extensão.

**Cobertos.** Rodei os 5 arquivos da tarefa (o vitest contou 6), e os 250 casos passaram. Não há `.skip`, `.only`, teste comentado nem chamada a provedor de IA. Conferi cada correção que pedi:
1. **`adotar` com a mesma `sequencia`:** feito em `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts:283`. O código compara com `===`, e isso equivale ao `>=` que pedi, porque o caso `>` já cai no ramo de cima. O caso de RDT confere a marca `'salva'`, `algumTextoSemConexao` falso, `textosNaoSalvos` em 0 e nenhum `PUT` a mais em 60 s. Há dois blocos de mutação (`false` e `true`), e o `true` também segura o caso "a leitura mais velha… a falha fica".
2. **`online` e sessão reaberta:** há dois casos em RDT com `gravadorDaAtividade`, relógio falso e `Math.random` em 0. O reenvio sai em 0 ms, antes do recuo de 1,5 s, com a mesma `sequencia`. Cada linha de `fila-de-respostas.ts` tem o seu bloco. O mock de `aoAbrirSessao` só guarda o ouvinte, e o `tryTodas` que roda é o de verdade, então o mock não esconde a regra.
3. **"Vale o último texto salvo":**
   - no PEF, o limite vence pelo relógio do servidor, o `PUT` responde `TEMPO_ESGOTADO` e o `role="alert"` do fim traz a frase;
   - no RDX, o `CartaoDoFim` recebe `ATIVIDADE_ENCERRADA`, e há um controle negativo: a atividade sem texto perdido não mostra o `alert`;
   - há blocos para `ProvaEmFoco.tsx` (o `textoPerdido` e o `<p>`) e para `Atividade.tsx:451`.
4. **`respostasQueNaoChegaram`:** o `PUT` fica segurado e a contagem dá 1, e depois da confirmação dá 0. Há bloco.
5. **Cláusulas sem bloco:** agora têm bloco `prova.ts` (o teto por pontos de código, contra 5.000 emojis; o `.max` do `numero`; o `.max` de `textos`), o termo `TEMPO_ESGOTADO` de `falhaDoTexto` (a linha do `INDISPONIVEL` pega a mutação) e o termo `confirmada > 0` (o caso do item 5 pega).

As cláusulas novas desta rodada também têm bloco: `#ultimoEnvio.set`, as três mutações da comparação da pausa, o `#recuoArmado` da pausa e da espera, os dois callbacks da espera, e de `#desfazerOTempoAcabado` o `<= 0`, o filtro, o `falha: undefined` e o `#flush`. Também têm bloco o `role="status"` em prova, o `FIELD_BOX` e o `readOnly`. Rodei o `--faltando`: ele lista 113 linhas, e o que sobra cabe nos motivos de (a) a (d) do documento.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **A tabela "Testes que provam a regra" de `12_task.md` não cita os casos novos.** São eles:
   - rajadas com pausas de 3 s;
   - o recuo depois de uma falha, nos casos de 2 e de 15 s;
   - a pausa do último minuto;
   - a extensão que desfaz o tempo, no RDT e no PEF;
   - `ATIVIDADE_ENCERRADA` não volta;
   - `online` e a sessão reaberta;
   - o fim e o cartão com o texto perdido;
   - a contagem das respostas que não chegaram;
   - o `adotar` com a mesma `sequencia`.

   As linhas "60 s digitando", "queda de rede" e "`TEMPO_ESGOTADO`" deveriam citá-los pelo nome, para a validação achar cada um.
2. **Duas ligações sem bloco direto.** São a chamada `this.#desfazerOTempoAcabado()` em `usarTempo` (`resposta-discursiva.ts:255`) e o callback `() => this.#aoVencerAPausa(numero)` (`:371`). Os blocos de dentro dos dois métodos já as cobrem na prática: tirar a chamada deixa o caso da extensão vermelho. Um bloco direto para cada uma prenderia a ligação.
3. **Ninguém confere que o texto volta ao espelho depois da extensão,** e o `docs/lgpd.md` e a `techspec.md` afirmam que volta. O caso de RDT só olha o espelho depois da confirmação. O `#refletir()` da `:407` é equivalente ao do `#flush` (`:427`). Vale segurar o `PUT` e conferir `textosDoEspelho()` com o texto antes da resposta.
4. **"acabou o tempo com o texto que o servidor não aceitou" (PEF) depende de tempo real.** O caso usa `shouldAdvanceTime` com o limite a 1 s, e o trecho até o `blur` precisa acontecer em menos de 1 s de relógio de verdade. Hoje leva perto de 60 ms, e o caso da objetiva na linha 696 já usa o mesmo padrão. Ainda assim, com a máquina muito carregada, o caso cai no `tempo_acabou` direto, e o `toHaveLength(2)` quebra. Relógio falso sem `shouldAdvanceTime`, ou um limite maior com `passar`, tira a dependência.
5. **Os casos `online` e da sessão reaberta usam `toHaveBeenCalledTimes` no mock global,** enquanto os gravadores dos casos anteriores continuam no mapa do módulo. Usar o `chamadasDe(atividade)`, como os casos de `pagehide` já fazem, deixa os casos independentes da ordem.

Arquivos que conferi:
- `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts`
- `apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts`
- `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx`
- `apps/web/src/areas/aluno/ProvaEmFoco.test.tsx`
- `apps/web/src/api/espelho-da-fila.test.ts`
- `tasks/prd-discursiva-e-redacao/12_task.md`
