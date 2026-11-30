# Achados das revisões — `tasks/correcoes/2026-11-30-textos-do-papel.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 11:33:32 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (a tarefa não muda limite nenhum)
Fila e prioridade: ok (a tarefa não mexe em fila nem em job)
Concorrência: protegida (a tarefa não grava nada: só troca texto de tela no `apps/web`)
Índice e paginação: ok (a tarefa não cria nem muda query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (fora do caminho quente, sem métrica ou alerta a criar)
Bloqueantes: nenhum
Recomendações: nenhuma de infra. A carga não muda. `situacaoDaAplicacao` e `oQueFazer` são funções puras que leem o `modo`, um campo que a resposta já traz. Não há chamada nova à API, estado em memória, request novo nem teste que chame provedor pago.

Arquivos auditados:
- apps/web/src/areas/professor/atividades/aprovar.ts
- apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
- apps/web/src/areas/aluno/atividade.ts
- e2e/professor-painel-no-papel.spec.ts

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 11:33:36 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A mudança é só de texto de tela no frontend. `situacaoDaAplicacao` passou a ler `modo`, que já existe no contrato (`packages/shared/src/atividade/atividade-aplicada.ts`) e já era usado por `oQueFazer`. Não há campo novo, nem migration, nem mudança de DTO ou de rota.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nem query foi alterada. O cartão e o painel continuam mostrando só a contagem: "n de m alunos com respostas", sem nome de aluno e sem lista de quem faltou. As três chamadas de `situacaoDaAplicacao` (`AplicacaoDoArtefato.tsx:341`, `AtividadesDaTurma.tsx:238` e `:340`) recebem o mesmo objeto de antes.

Logs: limpos. A mudança não acrescenta nenhum log.

Auditoria: não se aplica. Não há leitura de dado de aluno por coordenação ou rede, nem exportação, alteração de nota, alteração de permissão ou aprovação de saída de IA. O texto continua deixando claro que o diagnóstico só chega ao aluno depois da aprovação da professora.

Envio externo: nenhum. O texto "A correção pelo gabarito espera você" (`AtividadesDaTurma.tsx`, em `textoDaCorrecaoEsperando`) acompanha a D83: no papel não há IA, então a tela não diz mais que o Assistente corrigiu algo que ele não corrigiu. Isso ajuda a transparência sobre o uso de IA.

Seed/fixture: sintético. O e2e usa nomes fictícios que já estavam lá ("Ana Souza", "Bia Lima", "Caio Rocha"). Os testes unitários usam só contagens.

Bloqueantes: nenhum.

Recomendações:
- O texto do aluno "Se você fez a prova, o resultado aparece aqui…" (`apps/web/src/areas/aluno/atividade.ts:117`) é o mesmo para quem fez a prova, para quem faltou e para quem tem o lote pendente. Isso é bom: a tela não revela ao aluno, nem a quem olha a tela dele, se ele faltou. Vale guardar isso num teste que confirme que a tela da folha lida e a do ausente são idênticas, para que ninguém crie depois um texto à parte para o ausente.
- Fotos da tela: não estavam disponíveis, porque a vitrine não tem atividade no papel. Por isso conferi pelo código e pelos testes, não pela tela. Quando a vitrine tiver esse caso, vale olhar o cartão e o painel para confirmar que só aparece a contagem.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-30 11:33:37 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO
Tela vista: não. A vitrine não tem atividade aplicada no papel, e as frases novas só aparecem com uma. Revisei pelo código, pelo diff e pelos testes. A revisão pede uma conferência visual na validação: cartão e painel do papel a 360 px e a 1366 px, e a tela do aluno.
Estados: ok. Nenhum estado foi tocado. A correção troca só texto, e o vazio do painel ("Imprima os cadernos e, depois da prova, leia as folhas.") continua como era.
Acessibilidade: sem mudança. Os elementos são os mesmos, e a situação continua em `<p>` e `<span>` com `break-words` (`AtividadesDaTurma.tsx:238` e `:340`). O texto novo é mais curto que o antigo, então não cria risco de corte no celular.
Chromebook fraco: não se aplica. Só mudaram strings e uma função pura.
Celular: sem mudança de layout. "Aberta · no papel · 12 de 30 alunos com respostas" é mais curta que a frase antiga e quebra linha dentro do bloco. Nenhum fluxo passou a exigir celular.
Ação oficial protegida: sim. A aprovação não foi tocada. O texto "A correção pelo gabarito espera você… aprove antes de os alunos verem o diagnóstico" reforça que a aprovação é humana (regra 70, item 3).

Conferência contra `cenarios.md` §5 (linhas 175 e 183). Os cinco textos novos batem com a redação fechada:
- `aprovar.ts:206-210`: o ramo do papel de `situacaoDaAplicacao` devolve "Aberta · no papel · n de m alunos com respostas", ou "Encerrada · …". `textoDeAlunos` cuida do singular, e o teste cobre "1 de 1 aluno". O ramo online ficou idêntico.
- `AtividadesDaTurma.tsx:70-76`: `textoDaCorrecaoEsperando` usa "A correção pelo gabarito espera você…" no papel e mantém "O Assistente corrigiu…" na online.
- `AtividadesDaTurma.tsx:67-68`: o texto da prova aberta é a frase curta de §5.
- `aluno/atividade.ts:116-117`: sem "na sala", com "Se você fez a prova, …". Os dois consumidores estão em `ProvaNoPapel.tsx:18-19`.
- Os dois lugares que exibem a situação (cartão em `:238` e painel em `:340`) passam `aplicada` inteira, então `modo` chega. A cópia em `AplicacaoDoArtefato.tsx:341` também recebe o objeto inteiro. O tipo da assinatura foi ampliado com `'modo'`.
- Os testes novos usam `toBe` literal e conferem a ausência de "enviaram" e "Assistente". Os outros e2e e testes que citam "Aberta para a turma · avaliativa · … enviaram" são de atividade online, e continuam valendo.
- O comentário de `e2e/professor-painel-no-papel.spec.ts:415` foi corrigido, e o caso do painel confere a situação nova.

Bloqueantes: nenhum.

Recomendações:
1. `apps/web/src/areas/professor/atividades/aprovar.ts:261` (`EFEITO_DE_ENCERRAR`, o texto da confirmação de encerrar) ainda diz "O Assistente corrige as objetivas". O texto do papel logo abaixo (`:264`) já está certo, então só vale conferir que a confirmação do papel usa o texto separado, não este. É a mesma classe de falha desta correção, e fica registrada para a validação.
2. `Aprovar.tsx:341` diz "O que o Assistente fez" na decisão já tomada de uma correção do papel. É o nome da tela de auditoria, então talvez seja aceitável, mas a validação deve decidir se o papel precisa de outro rótulo.
3. Quando houver uma atividade no papel na vitrine, fotografar cartão e painel a 360 px para confirmar a quebra de linha da situação.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 11:33:45 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO

Escopo: respeitado. Foram feitos os quatro itens da seção "Correção" do documento: `situacaoDaAplicacao` com o `modo`, os textos da prova aberta e da correção esperando, os dois textos do aluno, e o comentário e a conferência do e2e. Não há nada além disso.

Aderência à Tech Spec: ok. Os textos batem palavra por palavra com `cenarios.md` §5 (linhas 175 e 183) e com a triagem (d) de `techspec.md` §9 (linha 252). O comentário novo do e2e diz a verdade: `apps/api/src/atividade/correcao/correcao.service.ts:37` (`mostraASaidaDaAba`) não manda a saída da aba no lote do papel.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
- **Terceira tela sem teste.** `situacaoDaAplicacao` também aparece em `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:341`. Lá a frase do papel passa a aparecer também, o que está de acordo com "nunca enviaram", mas o documento e os testes só cobrem o cartão e o painel de `AtividadesDaTurma`. Vale registrar essa tela no `techspec.md` §9 (d) ou dar a ela um caso de teste.
- **Caso sem `modo` não testado.** O comentário em `apps/web/src/areas/professor/atividades/aprovar.test.ts:105` diz "com ou sem o `modo`", mas o caso novo só testa `modo: 'online_objetiva'`. O caso sem `modo` (o campo é opcional em `packages/shared/src/atividade/atividade-aplicada.ts:84`) fica coberto só pelos testes antigos, que não passam o `modo`. Ou o comentário diz isso, ou ganha uma asserção explícita.
- **Texto repetido.** A segunda frase de `textoDaCorrecaoEsperando` ("Revise os destaques e aprove antes de os alunos verem o diagnóstico.") está escrita duas vezes em `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:73-74`. Guardá-la numa constante evita que as duas versões se afastem numa próxima mudança de texto.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 11:34:05 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz no papel: o cartão e o painel dizem "Aberta · no papel · n de m alunos com respostas".
- Prova no papel encerrada: diz "Encerrada · no papel · …".
- Singular e plural: "1 de 1 aluno com respostas" e "0 de 30 alunos com respostas".
- Prova online e atividade sem `modo` (de antes da F6): continuam com o texto antigo, com "avaliativa" ou "prática", "enviou" e "enviaram".
- Correção esperando no papel: não diz "o Assistente corrigiu". Na online, ainda diz.
- Prova no papel aberta: o texto curto de `cenarios.md` §5.
- Os dois textos do aluno: sem "na sala", e com "Se você fez a prova, …".
- Permissão e isolamento: não se aplicam. A tarefa só troca texto no front e não cria rota, consulta nem campo.

Cobertos:
- `apps/web/src/areas/professor/atividades/aprovar.test.ts`, teste "a atividade aplicada no papel diz "no papel" e quantos alunos têm respostas…": cobre aberta, encerrada, 1 aluno, 0 de 30 e a online com `modo`. O ramo sem `modo` continua coberto pelas linhas 95 a 98, que já existiam.
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx`, teste "a prova no papel aberta não diz…", linhas 700 a 722:
  - confere os dois textos de `oQueFazer` com `toBe` e o online com `toBe`;
  - confere a situação nova no painel (`P`) e no cartão da lista (`SPAN`);
  - confere que nem "enviaram" nem "enviou" aparecem na tela.
- `apps/web/src/areas/aluno/atividade.test.ts:362`: os dois textos com `toBe` e a ausência de "na sala".
- `e2e/professor-painel-no-papel.spec.ts:78-80`: a situação nova e a ausência de "enviaram", contra a API real. O comentário da linha 418 foi corrigido.
- Mutações: os 7 blocos batem com o `git diff`, e não há cláusula nova sem bloco.
  - O ramo do papel em `situacaoDaAplicacao` tem bloco para a condição e para o ternário de aberta ou encerrada.
  - Os três ternários do ramo online, que mudaram de forma, têm bloco.
  - A chamada em `oQueFazer` e a condição de `textoDaCorrecaoEsperando` têm bloco.
  - Cada bloco cai num `toBe` literal, então o teste fica vermelho pelo motivo certo.
- Rodei `aprovar.test.ts`, `AtividadesDaTurma.test.tsx`, `atividade.test.ts` e `aluno/prova-no-papel`: 5 arquivos e 210 testes passaram. Não rodei o e2e.
- Não há `.skip`, mock que esconda a regra, nem IA envolvida. Não há operação concorrente nova.

Bloqueantes: nenhum.

Recomendações:
1. Na tela do artefato, a linha de `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:341` também chama `situacaoDaAplicacao(aplicada)`. Ela passou a mostrar o texto do papel sem que nenhum teste confira. O comportamento está certo, porque a função recebe o objeto inteiro com o `modo`. Ainda assim, convém uma asserção nessa tela, ou uma linha no documento dizendo que ela fica de fora.
2. O teste do aluno em `atividade.test.ts:362` confere as constantes, e não a tela. A frase "vale para quem fez a prova, inclusive o ausente" no nome do teste depende de `ProvaNoPapel.tsx` ser a mesma tela para os três casos, o que a 18.0 já cobre. O nome pode deixar claro que o teste é só do texto.
3. O regex do e2e em `e2e/professor-painel-no-papel.spec.ts:79`, `0 de \d+ alunos com respostas`, falharia com uma turma de um aluno só, que mostra "aluno". Hoje a turma da semente tem três alunos, então passa. Fica registrado caso a semente mude.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 11:34:13 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança é só de texto no front (`aprovar.ts`, `AtividadesDaTurma.tsx`, `aluno/atividade.ts`) e de um comentário e duas asserções no e2e. Nenhum caminho de escrita foi criado ou alterado. Todos com autor humano? Sim, sem mudança.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A prova no papel continua presa à aprovação. O professor lê "A correção pelo gabarito espera você. Revise os destaques e aprove antes de os alunos verem o diagnóstico." (`apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`, `textoDaCorrecaoEsperando`). O aluno lê "Se você fez a prova, o resultado aparece aqui depois que quem dá a aula aprovar a correção." (`apps/web/src/areas/aluno/atividade.ts:117`). Nenhum texto sugere nota, conceito ou pontuação.

Supervisão do tutor: ok. O tutor não é tocado.

Autonomia declarada e visível: sim, sem mudança.

Bloqueantes: nenhum.

Na regra 70, a correção melhora uma coisa. Na prova no papel, o painel dizia "O Assistente corrigiu" e "o Assistente corrige", mas essa correção sai pelo gabarito, sem IA (D83, PRD §6). Isso dava como trabalho da IA o que não é. Agora o ramo do papel não cita o Assistente e o ramo online continua como era. Os dois casos têm teste com o texto exato (`AtividadesDaTurma.test.tsx:704-712`).

O que conferi:
- **Textos finais:** os quatro batem palavra por palavra com `tasks/prd-prova-no-papel/cenarios.md` §5, linhas 175 e 183. São a situação no papel, a prova aberta, a correção esperando e os dois textos do aluno.
- **Comentário novo do e2e** (`e2e/professor-painel-no-papel.spec.ts:418`): está certo. Em `apps/api/src/atividade/correcao/correcao.service.ts:37`, `mostraASaidaDaAba` exclui `papel_foto`. Assim o lote do papel não manda a contagem da saída da aba nem grava `saidaDaAbaMostrada` (D70, D56).
- **"avaliativa" fora da linha do papel:** sem efeito na regra, porque a prova no papel é sempre avaliativa.
- **`situacaoDaAplicacao`:** os três lugares que a usam (`AtividadesDaTurma.tsx:238`, `:340` e `AplicacaoDoArtefato.tsx:341`) recebem o ramo do papel sem outra mudança.
- **Testes e tipos:** os três arquivos de teste da tarefa rodam verdes (5 arquivos, 210 testes) e `tsc --noEmit` do `apps/web` passa. O e2e não rodei.

Recomendações:
- A asserção do e2e em `e2e/professor-painel-no-papel.spec.ts:79` usa `/… 0 de \d+ alunos com respostas/` com "alunos" no plural fixo. Se a turma da semente passar a ter um aluno só, o texto vira "1 aluno" e o teste quebra sem que haja defeito. O unitário já cobre o singular, então isso é só robustez.
- Ainda não há foto da tela para a prova no papel, porque a vitrine não tem atividade aplicada no papel. Quando houver, vale olhar o cartão e o painel na foto para confirmar que nenhum rótulo de IA aparece na correção do papel.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-30 11:54:53 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO
Tela vista: não (a vitrine não tem atividade aplicada no papel, e as frases só aparecem com uma). Revisei pelo código e pelo diff da rodada.
Estados: ok. A tarefa só mexe em frases fixas de uma tela que já existia, e nenhum estado novo entrou.
Acessibilidade: sem mudança. Só o texto mudou, e nenhum controle, rótulo ou foco foi tocado.
Chromebook fraco: sem impacto.
Celular: sem impacto. As frases são texto corrido e não trazem layout novo.
Ação oficial protegida: sim. As duas frases da correção esperando continuam dizendo que o professor aprova antes de o aluno ver o diagnóstico (regra 70, item 3). O ramo do papel e o ramo online mantêm o texto final de antes, só que agora a segunda frase vem de uma constante.
Bloqueantes: nenhum.

As quatro correções pedidas foram feitas:
1. `/apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:73-79` usa a constante `TEXTO_DA_APROVACAO_ANTES_DO_ALUNO` na segunda frase dos dois ramos. A constante é declarada depois da função, mas só é lida quando a função roda, e isso acontece depois do carregamento do módulo. Por isso não há erro de ordem de inicialização.
2. `/apps/web/src/areas/professor/atividades/aprovar.test.ts` agora tem a asserção sem `modo`, e o comentário diz isso.
3. O nome do teste em `/apps/web/src/areas/aluno/atividade.test.ts` diz que o teste cobre só as frases fixas.
4. O regex do e2e em `e2e/professor-painel-no-papel.spec.ts` agora é `alunos? com respostas`. Isso casa com o singular "1 de 1 aluno com respostas" que `aprovar.test.ts:104` e `AtividadesDaTurma.test.tsx:716` já esperam.

Recomendações:
- Na validação, veja uma vez a linha "Aberta · no papel · N de M alunos com respostas" e a frase da correção esperando numa atividade de papel real, já que a vitrine não as mostra.
- A recomendação do `docs/interface.md` sobre incluir uma atividade no papel na vitrine continua válida, para que a próxima revisão consiga fotografar essas frases.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 11:55:16 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A rodada mexe só em texto de tela, teste e e2e. Todos com autor humano? Sim, porque nenhum caminho de escrita foi tocado.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A frase "Revise os destaques e aprove antes de os alunos verem o diagnóstico." continua nos dois casos, prova no papel e prova online, agora numa constante só, `TEXTO_DA_APROVACAO_ANTES_DO_ALUNO`, em `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:79`. O teste compara as duas frases inteiras, então se a parte da aprovação sumir de qualquer um dos casos, o teste quebra (`AtividadesDaTurma.test.tsx`).
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (não tocada). Para a regra 70, o que pesa é que o papel não diz "o Assistente corrigiu" e a correção é atribuída ao gabarito (D83). Na prova online, a autoria da IA continua escrita no texto.

Conferência das quatro recomendações aplicadas:
1. Feita. As duas aberturas continuam iguais, e a segunda frase vem da constante. A constante é declarada depois da função, mas só é lida quando a função roda, o que acontece depois de o módulo carregar. Não há erro de variável usada antes de existir.
2. Feita. `aprovar.test.ts` agora tem a asserção sem `modo`, que confere o texto antigo "Aberta para a turma · avaliativa · 12 de 30 alunos enviaram".
3. Feita. O nome do teste em `atividade.test.ts` agora diz que ele cobre só as frases fixas. Os textos do aluno (`apps/web/src/areas/aluno/atividade.ts:116-117`) não citam nota nem conceito e só prometem o resultado depois de quem dá a aula aprovar.
4. Feita. O regex do e2e (`alunos? com respostas`) aceita "aluno" no singular.

Rodei os três arquivos de teste alterados: 210 de 210 passaram. Não rodei o e2e, e não houve fotos da tela.

Bloqueantes: nenhum
Recomendações: nenhuma nova

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 11:55:18 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (a conferência diz "portão local válido para o código atual", com typecheck, lint, segredo, dependências, unidade e alvo)
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:79`: a constante `TEXTO_DA_APROVACAO_ANTES_DO_ALUNO` é declarada depois da função que a usa (linha 75). Funciona, porque a função só roda na renderização, depois que o módulo já carregou. Declará-la antes de `textoDaCorrecaoEsperando` deixa a leitura de cima para baixo e evita um erro de inicialização se alguém um dia chamar a função no carregamento do módulo.

As quatro recomendações aplicadas nesta rodada conferem com o diff:
1. A segunda frase virou a constante, e o texto final de cada ramo não mudou.
2. O teste em `aprovar.test.ts` agora tem também a asserção sem `modo`.
3. O nome do teste em `atividade.test.ts` diz que ele cobre só as frases fixas.
4. O regex do e2e aceita "aluno" e "alunos".

O item da terceira tela sem teste (`AplicacaoDoArtefato.tsx`) está no `TODO.md:1441`. Nenhuma das mudanças passa do que as recomendações pediam.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 11:55:26 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. Nesta rodada mudaram só textos fixos de tela (`textoDaCorrecaoEsperando` com a nova constante `TEXTO_DA_APROVACAO_ANTES_DO_ALUNO`), o nome de um teste, um comentário, uma asserção da online sem `modo` e um regex do e2e (`alunos?`). Nenhum DTO, rota, query, log, storage ou envio mudou.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nem leitura nova; o que a 1ª rodada aprovou continua igual.

Logs: limpos. Não há log novo.

Auditoria: presente. Nenhuma ação nova pede auditoria. O texto continua dizendo que o professor aprova antes de o aluno ver o diagnóstico, como pede a regra 70, item 3.

Envio externo: nenhum. A prova no papel continua sem IA (D83).

Seed/fixture: sintético. O e2e só trocou um regex e segue com os nomes fictícios de antes ("Ana Souza", "Bia Lima").

Bloqueantes: nenhum.

Recomendações:
- Fica só uma observação de forma, que não bloqueia. Em `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:79`, a constante é declarada depois da função que a usa (linha 73). Isso não quebra nada: a função só roda na renderização, depois que o módulo foi todo carregado. Declarar a constante antes da função facilita a leitura.
- A recomendação da 1ª rodada sobre o teste da tela do ausente foi para "Sem aplicar", com a cobertura atribuída à 18.0. Aceito.

Como pediu a rodada, não reauditei do zero o que não mudou. As fotos não vieram porque a vitrine ainda não tem atividade aplicada no papel. O Validador fotografa no fim da spec, e aí devem ser conferidos o cartão e o painel do papel e a tela do aluno.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 11:55:28 · `tasks/correcoes/2026-11-30-textos-do-papel.md`

VEREDITO: APROVADO

Cenários exigidos:
- O texto da correção esperando no papel não diz "o Assistente corrigiu", e o da prova online diz.
- A segunda frase ("aprove antes de os alunos verem o diagnóstico") é a mesma nos dois modos.
- A situação da online fica igual com o campo `modo` e sem ele (resposta de antes da F6).
- A frase do e2e aceita "aluno" no singular e no plural.
- O nome do teste do aluno diz o que o teste prova.

Cobertos (testes de unidade rodados: 210 passaram, nenhum falhou):
- Constante nova `TEXTO_DA_APROVACAO_ANTES_DO_ALUNO` (`apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:79`). O texto final continua o mesmo. Os dois `toBe` literais do teste "a prova no papel aberta não diz…" (`AtividadesDaTurma.test.tsx`) cobrem a frase: se a constante mudar, os dois falham.
  - A constante é declarada depois da função. Isso não dá erro, porque a função só roda depois que o módulo terminou de carregar.
- Bloco de mutação novo do documento (o ternário da abertura com o ramo do papel trocado pelo texto da online): o `toBe('A correção pelo gabarito espera você. …')` falha com ele, e falha pelo motivo certo, porque o cenário passa pela cláusula. O nome do teste citado no bloco bate com o teste. O outro bloco (`if (false) return textoDaCorrecaoEsperando`) não mudou e continua valendo.
- Teste sem `modo` em `apps/web/src/areas/professor/atividades/aprovar.test.ts:108`: o comentário agora tem a asserção que faltava. Ela também pegaria uma mutação da condição para `modo !== 'online_objetiva'`, que o caso com `modo` explícito não pegava.
- Nome do teste em `apps/web/src/areas/aluno/atividade.test.ts:362`: agora diz que só testa as duas frases fixas e deixa a igualdade das três telas para a 18.0. As asserções não mudaram.
- Regex `alunos?` em `e2e/professor-painel-no-papel.spec.ts:79`: aceita "1 aluno", e o `not.toContainText('enviaram')` continua logo abaixo.

As quatro recomendações aplicadas foram conferidas. Duas eram minhas (o nome do teste do aluno e o regex do e2e), e as duas foram feitas como pedi. O diff não tem `.skip`, mock nem teste comentado. A mudança não toca IA, concorrência nem dado de escola.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. As da 1ª rodada que não foram aplicadas estão na tabela "Recomendações sem aplicar" do documento, cada uma com destino ou motivo.
