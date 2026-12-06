# Achados das revisões — `tasks/prd-discursiva-e-redacao/15_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 17:30:10 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa mexe só na tela do aluno, que lê o `GET meu-diagnostico` já existente da 8.0. Não há endpoint, query, job, migration nem chamada de modelo nova.
Rate limit: ok. Não entra rota nova, e a leitura passa pelo limite que a rota já tinha.
Fila e prioridade: ok. Não entra job novo.
Concorrência: protegida. A tela só lê. A leitura atrasada da atividade anterior tem caso próprio no e2e: `e2e/professor-discursiva.spec.ts`, no bloco do recomeço, caso (3), que segura essa leitura com `gate()`.
Índice e paginação: ok. Não há query nova. "Como estou indo" continua lendo `/v1/tutor/memoria` sem mudar, e o lote de `total = 0` sai na API e no contrato, não na tela.
Degradação de IA: não se aplica. A parte discursiva não chama modelo (D55). O e2e de ponta a ponta usa só `/comecar`, `/discursivas/1` e `/enviar`, e nenhum teste chama provedor pago.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo de servidor no caminho quente nem alerta novo.
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/aluno/Atividade.tsx` e `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx` decidem cada um se a lista rola a partir de 1024 px, com `useMediaQuery(MEDIA_LG)` nos dois. Fica mais simples a `Atividade` calcular isso uma vez e passar o resultado para o `ResultadoDaDiscursiva`, para que as duas decisões não se separem numa mudança futura.
- Quando a vitrine passar a semear um aluno com lote discursivo aprovado (o item da 14.0 que está no `TODO.md`), vale incluir essa tela no cenário de carga do aluno na segunda de manhã. A leitura seria a mesma, só com resposta maior: até 5.000 caracteres por redação e a rubrica 5 × 6.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 17:30:13 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO

A tarefa 15.0 só mexe na tela, no e2e e na documentação. Não muda migration, repository, endpoint, log nem envio externo. A tela mostra o que o contrato `meu-diagnostico` já entrega, e esse contrato é da 8.0, que não mudou e não reauditei.

Campos pessoais tocados: nenhum campo novo. A tela passa a mostrar, para o próprio aluno, dados que o contrato `DiscursivaDoDiagnostico` já trazia: o texto dele, os níveis marcados, a devolutiva e o nome de quem corrigiu.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok.
- O contrato é estrito. Em `packages/shared/src/atividade/discursiva.ts:153`, `corrigidaPor` é um objeto que só aceita `{ nome }`. Não traz o id de quem corrigiu nem nada além do nome.
- A API monta a resposta a partir da sessão do próprio aluno (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:399-421`).
- O caso 7 do e2e prova que o texto do colega não chega à Ana (`e2e/professor-discursiva.spec.ts:499-500`). Ele confere a tela e também o cache do TanStack Query.
- Quem saiu da escola aparece como "Corrigida por quem dava aula para a turma", nunca com um id (`apps/web/src/areas/aluno/atividade.ts:629-634`). Há caso de teste para isso.

Logs: limpos. Não entrou `console.*`, `localStorage` nem `sessionStorage` nos arquivos alterados. Os textos aparecem como texto comum no React, sem HTML montado à mão.

Auditoria: nada a exigir aqui. O aluno lê o próprio dado. Não há leitura por coordenação ou rede, exportação, alteração de nota ou de permissão. A aprovação do lote é da 14.0, e o caso 6 do e2e confere que ela ficou registrada (`decididaPor`).

Envio externo: nenhum. O caso 4 do e2e confirma no banco que nenhuma entrega de IA nasceu para a redação (`e2e/professor-discursiva.spec.ts:442`).

Seed/fixture: sintético. Os nomes são "Aluna Sintética Ana", "Aluno Sintético Bruno", "Helena Sintética" e "Camila Souza sintética", e os textos são marcados como sintéticos. Não há matrícula, CPF, e-mail nem foto de aluno.

Correção cega: o caso 5 do e2e confirma que o nome do aluno não aparece para a professora enquanto há resposta esperando correção (`e2e/professor-discursiva.spec.ts:458-464`). O aluno ver o nome da professora que corrigiu é esperado: está no RF17.

Pergunta de fechamento: a tarefa não cria dado guardado nem destino novo. O que o sistema guarda da discursiva veio da 8.0 e da 13.0. Nada nesta tarefa piora a resposta à secretaria.

Bloqueantes: nenhum.

Recomendações:
- Numa tarefa que mexa na lista, o e2e poderia conferir também que o cache da tela "Atividades" não guarda o texto do colega, como o caso 7 já faz com o cache da atividade.
- O item que a tarefa pôs no `TODO.md` (o `detalheDaSituacao` diz "acertos por habilidade" também na redação) é sobre o texto da tela, não sobre privacidade. Fica para a correção que o próprio item prevê.

Arquivos lidos:
- apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
- apps/web/src/areas/aluno/Atividade.tsx
- apps/web/src/areas/aluno/atividade.ts
- apps/web/src/areas/aluno/Eu.test.tsx
- e2e/professor-discursiva.spec.ts
- packages/shared/src/atividade/discursiva.ts

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-06 17:30:25 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO
Tela vista: não. A vitrine não semeia o lote discursivo aprovado, então não recebi fotos. Revisei pelo código, pelo `docs/interface.md` e pelo e2e `e2e/professor-discursiva.spec.ts`, que mede a 1366 × 768 e a 360 px. Não rodei o e2e. Rodei `ResultadoDaDiscursiva.test.tsx` e `Eu.test.tsx`: 34 testes passam. A tela será vista na validação.
Estados:
- **Carregando:** o texto "Procurando o resultado…" aparece, e o e2e prende o caso.
- **Erro:** a mensagem diz o que fazer e "Tentar de novo" traz o resultado.
- **Vazio:** o e2e prende o caso (`data-resultado="aguardando"`), e a tela não diz o que a correção achou. É o estado de antes da aprovação do lote, não o de escola nova.
- **Com dado:** a seção "Sua redação" ou "Questões discursivas", mais o estado de resposta em branco, estão em `ResultadoDaDiscursiva.tsx` e testados.

Acessibilidade:
- A lista que rola por dentro e o resultado da mista são `role="group"`, com nome e `tabIndex=0`, só a partir de 1024 px. Abaixo disso a página rola e nada vira parada de Tab.
- O nível marcado é dito em texto (selo "Nível marcado") e em borda. Cor sozinha não carrega o sentido.
- Cada critério é um grupo nomeado, e os títulos descem em ordem (h3, h4, h5).
- Os tokens (`border-noite`, `bg-realce-suave`, `text-apoio`, `text-sutil`) existem em `apps/web/src/index.css`. `noite` inverte no tema escuro, como nos usos que já existiam.
- O e2e roda `seriousViolations` no caso da redação de 5.000 caracteres.

Chromebook fraco:
- O resultado cabe a 1366 × 768. A lista da redação rola por dentro (`clamp(14rem, calc(100dvh - 28rem), 44rem)`) e `paginaNaoRola` prende a página.
- O desenho da mista foi trocado depois de o e2e mostrar a página 340 px maior. Hoje ela é uma região só, `RESULTADO_QUE_ROLA` (`Atividade.tsx:85`).
- O pior caso medido é a redação de 5.000 caracteres com rubrica 5 × 6.
- Não há imagem nem upload nesta tela, e a lista é curta, então virtualizar não se aplica.

Celular:
- Em 360 px a tela é uma coluna, com `min-w-0` e `break-words` por toda parte.
- O e2e confere `horizontalOverflow` igual a zero e que a lista não vira um segundo lugar de rolagem.
- Não há hover nem atalho, e a tela não tem ação nova. O botão "Contestar" da objetiva não mudou.
- O e2e roda nos dois projetos (`chromebook` e `celular`), e nenhum fluxo exige o celular.

Ação oficial protegida: sim. A tela só lê o resultado depois da aprovação do lote. O e2e prende o vazio antes dela. Não há ação oficial nova.

Conformidade vista de passagem (regras 70 e 20):
- A parte discursiva fica fora do `AgentSignature` e sem selo de IA. Traz "Corrigida por <nome>", e quem saiu da escola vira "quem dava aula para a turma", nunca um id.
- Na redação (`total = 0`) não há "0 de 0", resumo nem assinatura da IA.
- Não há total, soma nem percentual. O e2e recusa o vocabulário de nota, agora incluindo "N pontos".
- Nenhum texto de colega chega ao aluno, na tela nem no cache de consultas. Os casos de recomeço (1) e (7) provam isso.
- Todo o texto visível está em português do Brasil, sem termo técnico.

Bloqueantes: nenhum.

Recomendações:
1. `apps/web/src/areas/aluno/atividades.ts:114` (`detalheDaSituacao`) diz "Abra para ver os seus acertos por habilidade." também para a redação aprovada, que não tem acerto nem habilidade. A frase é falsa para o aluno. O implementador já registrou o item no `TODO.md`. O ideal é corrigir logo, dizendo "Abra para ler a devolutiva da professora" quando a atividade é só de discursiva. Para isso, `MinhaAtividade` precisa trazer se há objetiva.
2. A vitrine deve semear o lote com discursiva aprovada (redação, mista e em branco). Assim a próxima rodada tem foto da cheia e da vazia, e a medida a 1366 × 768 deixa de depender só do e2e.
3. No tema escuro, a borda do nível marcado continua só um reforço visual. O selo de texto é a marca que vale, e isso está certo.

Arquivos principais:
- `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx`
- `apps/web/src/areas/aluno/Atividade.tsx`
- `e2e/professor-discursiva.spec.ts`

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 17:30:34 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO

A tarefa 15.0 respeita a regra 70. O aluno só vê o resultado depois que a professora aprova o lote. Nada que a IA produziu aparece na parte da discursiva ou da redação, e a tela não mostra nota, total nem soma. Não rodei os testes; a auditoria foi pela leitura do código, dos testes e do e2e.

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff só muda a web, o e2e e documentos, sem nenhum repository, job, seed ou importação. No e2e de ponta a ponta, a correção é gravada pelo `PUT` da professora, na tela Corrigir, e o lote é aprovado por ela (`e2e/professor-discursiva.spec.ts:445-481`). Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok
- `meu-diagnostico` só responde quando o lote está `aprovada` (`packages/shared/src/atividade/prova.ts`, docblock do `meuDiagnosticoResponseSchema`).
- O e2e confere a validação no banco: `decididaPor` é a professora, a justificativa é nula e o estado é `aprovada` (`e2e/professor-discursiva.spec.ts:480`).
- Nenhuma saída de IA ganhou a exceção do tutor.

Supervisão do tutor: ok. A tarefa não toca no tutor. "Como estou indo" só lê a memória, que já não traz o lote de `total = 0`; `apps/web/src/areas/aluno/Eu.test.tsx:242-265` prova isso.

Autonomia declarada e visível: sim. Nada mudou nesta tarefa.

O que conferi item por item:
- **D55 e item 2a (o item 8 do seu roteiro).** A seção da discursiva (`apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx:67-118`) mostra só o que a pessoa fez: o texto do aluno, os níveis que a professora marcou, a devolutiva dela e "Corrigida por <nome>".
  - Não leva `AgentSignature` nem selo de IA, e na mista fica fora do bloco `[data-correcao-de-objetiva]` (`Atividade.tsx:565-566`).
  - Nada é somado: o teste confere que 640, a soma dos níveis, não aparece, e aplica `VOCABULARIO_DE_NOTA` com total, soma, média, % e "de 1000" (`ResultadoDaDiscursiva.test.tsx:151-159`).
  - Com `total = 0`, a tela não mostra "0 de 0", o resumo de acerto, a assinatura nem o selo de IA (`atividade.ts:624-626`, `Atividade.tsx:558`, e o teste em `ResultadoDaDiscursiva.test.tsx:229-249`). Dizer que a IA corrigiu ali seria falso.
  - O e2e confirma que o encerramento não gera nenhuma entrega de IA além do lote (`e2e/professor-discursiva.spec.ts:441-442`).
- **Item 4a.** Na tela, o que a pessoa fez é assinado com o nome dela, e o que a IA fez mantém a assinatura da função. As duas partes não se misturam.
- **Item 7.** Não há nenhuma medição nova, nenhum sinal de comportamento e nenhuma inferência.
- **Regra 20, item 4.** O caso 7 do e2e prova que o texto do Bruno não chega à tela nem ao cache da Ana (`e2e/professor-discursiva.spec.ts:496-497`).
- **Correção cega.** No caso 5 do e2e, nenhum nome de aluno aparece até a última resposta corrigida.
- **Quem saiu da escola.** A tela mostra a frase fixa "quem dava aula para a turma", nunca o id da pessoa (`atividade.ts:629-634`).
- **`VOCABULARIO_DE_NOTA`.** Passou a recusar "N pontos" (`e2e/support/professor/scenario.ts:17`), o que cumpre a recomendação deixada na 12.0.

Fotos da tela: indisponíveis, como o prompt avisa. Revisei pelo código e pelo e2e.

Bloqueantes: nenhum

Recomendações:
1. **Texto da lista para a redação aprovada.** Em `apps/web/src/areas/aluno/atividades.ts:114`, `detalheDaSituacao` diz "Abra para ver os seus acertos por habilidade." também quando a atividade é só redação (`total = 0`). Esse resultado não tem acerto nem habilidade, e a frase vem do vocabulário da correção de objetiva. O `TODO.md` já registra o item, com o Implementador como dono. Vale fazer antes do piloto, para a frase nunca dar a entender que a redação foi corrigida automaticamente.
2. **Rótulo do lote na auditoria e no dossiê.** Na redação, o lote aprovado fica registrado como `lote_de_correcao` com `funcao: 'correcao_de_objetiva'` (`e2e/professor-discursiva.spec.ts:480`), embora a IA não tenha corrigido nada nele. A governança já não o conta, pela Tech Spec §7b(d), linha 210. Falta a consulta "o que a IA gerou, quem aprovou e quando" (item 6) e o dossiê (D61) dizerem que esse lote não teve saída de IA, para que a auditoria não pareça mostrar uma correção da IA sobre a redação. Isso vem das tarefas 8.0 e 14.0, não desta; cabe registrar no `TODO.md` para a tarefa que mexer na auditoria ou no dossiê.
3. **Lista de palavras repetida no teste.** `ResultadoDaDiscursiva.test.tsx:34` redefine `VOCABULARIO_DE_NOTA` em vez de partir da lista de `e2e/support/professor/scenario.ts`. Com isso, as duas listas podem divergir. Uma constante compartilhada, ou a do teste montada a partir da outra, evita que um termo novo entre em uma só.

Arquivos auditados:
- apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
- apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx
- apps/web/src/areas/aluno/Atividade.tsx
- apps/web/src/areas/aluno/atividade.ts
- apps/web/src/areas/aluno/Eu.test.tsx
- e2e/professor-discursiva.spec.ts
- e2e/support/professor/scenario.ts
- docs/interface.md
- packages/shared/src/atividade/discursiva.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-06 17:31:11 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As cinco subtarefas foram feitas e nada passa para tarefa futura. As três mudanças de arquivo previsto estão registradas na `techspec.md` §9 (linha 252) e no `cenarios.md` §6 (linha 180), não só no `15_task.md`:
- O resultado mora em `discursiva/ResultadoDaDiscursiva.tsx`.
- `Atividade.test.tsx`, `ComoEstouIndo.tsx` e `como-estou-indo.test.ts` não mudam de código.
- Na mista, o resultado rola numa região só.

O que o §7b(d) pede está no código. Sem objetiva, o bloco com `AgentSignature`, o "0 de 0" e "Correção aprovada por" não aparecem (`Atividade.tsx:447-455`). A parte discursiva fica fora desse bloco e leva só "Corrigida por <nome>". A frase de quem saiu da escola agora é uma constante só, `QUEM_DAVA_AULA` (`atividade.ts:243`), usada nos dois lugares.

Recomendações:
1. **Modo serial no arquivo inteiro.** Em `e2e/professor-discursiva.spec.ts:355`, o `test.describe.configure({ mode: 'serial' })` está fora de qualquer `describe`. No Playwright, isso põe o arquivo todo em série: uma falha no bloco "o resultado…" pula o recomeço e a ponta a ponta, e tudo roda num worker só. Passar a chamada para dentro do `describe` "a redação de ponta a ponta".
2. **Texto da lista desmentido na redação.** `apps/web/src/areas/aluno/atividades.ts:114` diz "Abra para ver os seus acertos por habilidade." também na redação aprovada, que não tem acerto nem habilidade. A tarefa já registrou isso no `TODO.md`, e a correção depende do contrato de `MinhaAtividade`. Convém que essa correção venha antes do fim da spec, porque é texto que o aluno lê e que contradiz o §7b(d).
3. **Mudança fora dos arquivos previstos.** A alteração em `e2e/support/professor/scenario.ts` (`VOCABULARIO_DE_NOTA` passa a recusar "N pontos") está justificada só na autoconferência, item 12. Ela vale para cerca de 20 specs de e2e. Procurei nos textos de `apps/web/src` e `packages/shared/src` e não há "N pontos" fora de comentários, então hoje não quebra nada. Mesmo assim, convém citar a mudança na tabela de arquivos ou de divergências.
4. **Duas props que se sobrepõem.** `CorrecaoDeObjetiva` (`apps/web/src/areas/aluno/Atividade.tsx:379`) recebe `rolaPorDentro` e `mista`, mas `rolaPorDentro` já é `listaRola && !mista`. Um estado só (por exemplo, `rolagem: 'propria' | 'da-mista' | 'pagina'`) deixaria mais claro qual contêiner rola.
5. **Caso 5 da ponta a ponta.** Ele confere que nenhum nome aparece durante a correção às cegas, mas não confere que o nome aparece depois da última corrigida. A tabela de testes cita isso em "o que distingue". É área do `test-engineer`; fica só a nota.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-06 17:31:36 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** o aluno lê o próprio texto, a rubrica com o nível marcado, a devolutiva e "Corrigida por <nome>", sem total.
- **Borda:**
  - questão em branco, com devolutiva e sem ela
  - correção sem devolutiva
  - professor que saiu da escola (no item e na assinatura do lote da mista)
  - dois critérios com o mesmo nome de nível
  - rubrica 0 a 200 em cinco critérios, sem soma
  - redação com `total = 0`, que não mostra "0 de 0" nem a assinatura da IA
  - mista com a discursiva fora do bloco da IA
  - atividade só de objetivas, que não ganha a seção
  - nota revista e aprovada de novo
  - redação de 5.000 caracteres com rubrica 5 × 6, a 1366 × 768 e a 360 px
- **Permissão:** antes da aprovação o aluno não vê a correção (o vazio). A Ana não recebe o texto do Bruno, nem na tela nem no cache.
- **Isolamento:** a tela não tem repository. O isolamento entre escolas e entre alunos é da 8.0, e o "Como estou indo" depende do filtro da API.
- **Fora de ordem:** a leitura atrasada da atividade anterior.

**Cobertos:**
- As linhas 1 a 7, 9 e 10 da tabela, e os casos (1), (2) e (4) do recomeço, têm teste com o nome citado e asserção sobre o resultado.
- As ausências vêm depois de algo que aparece na mesma tela.
- Os 39 blocos de mutação batem com as condições novas do `git diff`. Não achei cláusula nova sem bloco.
- O filtro do lote de `total = 0` está na API (`apps/api/src/tutor/tutor.repository.ts:535`) e tem teste em `apps/api/src/tutor/tutor.int.test.ts:735`.
- Não há `.skip`, teste comentado nem provedor de IA chamado. A rede falsa só substitui o que está fora da tela.
- Os dois arquivos de unidade passam: 34 de 34.

**Bloqueantes:**
1. `e2e/professor-discursiva.spec.ts:294-297`, caso "(3) a leitura atrasada da atividade anterior…":
   - **O que está errado:** depois de `segurada.abrir()` o teste espera só dois `requestAnimationFrame` e já afirma `not.toContainText('TEXTO-DA-PRIMEIRA')`. Nada garante que a resposta atrasada da primeira atividade já chegou à página: o `route.fulfill` do mock acontece depois, sem aviso ao teste. A negação passa na hora e o teste fica verde mesmo se a resposta atrasada sobrescrever a tela um instante depois. A corrida que o caso promete forçar não é provada.
   - **Precedente da casa:** `e2e/aluno-atividade.spec.ts:531-533` e `:555` esperam a entrega (`await entregaDoPrimeiro`) antes das duas voltas de quadro.
   - **Correção exigida:** antes de abrir o gate, registrar `const chegou = page.waitForResponse((r) => r.url().includes(`/atividades-aplicadas/${primeiraId}/meu-diagnostico`))`, ou um sinal equivalente resolvido depois do `fulfill`. Depois do `abrir()`, fazer `await chegou`, e só então as duas voltas de quadro e as asserções. Se a consulta for cancelada ao sair da tela, esperar `requestfinished` ou `requestfailed` da mesma URL e dizer no caso qual dos dois aconteceu.

**Recomendações (não bloqueiam):**
- `e2e/professor-discursiva.spec.ts:355`: `test.describe.configure({ mode: 'serial' })` está no topo do arquivo, então vale para o arquivo inteiro. Os dois primeiros `describe` ficam em série sem motivo: uma falha em um pula os outros. Vale mover para dentro do `describe` de ponta a ponta.
- `e2e/professor-discursiva.spec.ts:430-443`, caso 4: o título promete "sem nota", mas não há asserção sobre nota. Além disso, o filtro tira justamente `correcao_de_objetiva`, que é a função do lote que existe. Ou o título se ajusta, ou entra a conferência de que não há nota para a redação.
- `e2e/professor-discursiva.spec.ts:494`: `toContainText('1')` distingue hoje, mas é frágil. Melhor conferir "Argumenta com clareza." no nível marcado e "Não argumenta." num nível `outro`.
- Recomeço (2), `e2e/professor-discursiva.spec.ts:267`: `page.goto` recarrega a página e zera o cache em memória, então o caso não pegaria um `staleTime` alto. Ele atende ao "mesmo link colado de novo" do modelo. Um segundo passo com `irPara` (sair da atividade e voltar sem recarregar) provaria também o cache.
- `apps/web/src/areas/aluno/Eu.test.tsx`, os dois casos novos: não falhariam com nenhuma mudança desta tarefa, porque a regra está na API. Ficam como registro do contrato, e o docblock de `como-estou-indo.ts` já aponta para a API.
- `e2e/support/professor/scenario.ts:17`: o `VOCABULARIO_DE_NOTA` ampliado vale para todos os e2e que o importam. Vale conferir na esteira que nenhum texto existente com "N pontos" fica vermelho por isso.

Arquivos auditados:
- tasks/prd-discursiva-e-redacao/15_task.md
- apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx
- apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx
- apps/web/src/areas/aluno/Atividade.tsx
- apps/web/src/areas/aluno/atividade.ts
- apps/web/src/areas/aluno/Eu.test.tsx
- e2e/professor-discursiva.spec.ts

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 18:22:51 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO

Esta é a segunda rodada. Auditei o diff desde a primeira, em `.processo/ordens/15_task-r2.diff`. Ele toca o e2e `e2e/professor-discursiva.spec.ts` e cinco documentos: `TODO.md`, `15_task.md`, `achados/`, `cenarios.md` e `techspec.md`. Nenhum arquivo de `apps/web`, `apps/api` ou `packages/` aparece no diff, então a auditoria da primeira rodada sobre o código de produção continua valendo. A primeira rodada não deixou correção exigida para mim, só recomendações. A que eu dei, conferir o cache da tela "Atividades", foi para o `TODO.md` com dono, como eu tinha proposto.

Campos pessoais tocados: nenhum. O diff não tem migration, contrato, DTO nem repository.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok. O diff não abre rota nova nem muda leitura. O caso 7, em que o texto do Bruno não chega à tela nem ao cache da Ana, continua igual.
Logs: limpos. O diff não usa `console.*`, `localStorage` nem `sessionStorage`. A anotação nova do caso "recomeço 3" (`professor-discursiva.spec.ts`, `test.info().annotations.push`) grava só `'respondida'` ou `'cancelada'`, sem texto de aluno nem identificador.
Auditoria: nada a exigir. O aluno só lê o próprio resultado, e a aprovação do lote continua conferida no caso 6 (`decididaPor`).
Envio externo: nenhum. O caso 4 ficou mais forte. Antes ele tirava `correcao_de_objetiva` da conta e conferia que não sobrava nada. Agora exige que a escola tenha exatamente uma entrega: `{ tipo: 'lote_de_correcao', funcao: 'correcao_de_objetiva', estado: 'pendente', decididaPor: null, ... }`. Isso prova que, para a redação, não nasceu outra entrega de IA além do lote, e que o lote ainda não tinha decisão de ninguém. A consulta por trás (`e2e/support/db-assertions.ts:18-31`) filtra por `escola_id` e lê só `tipo`, `funcao`, `estado`, `decidida_por`, se já foi decidida (`decidida_em`) e `justificativa`, sem conteúdo de aluno.
Seed/fixture: sintético. Os marcadores novos (`TEXTO-DA-PRIMEIRA`, `DEVOLUTIVA-NOVA`, "Argumenta com clareza.", "Não argumenta.") são textos de teste, sem matrícula, CPF, e-mail nem foto.
Bloqueantes: nenhum.
Recomendações:
- Continua aberta a recomendação da primeira rodada sobre o cache da tela "Atividades", agora no `TODO.md` com dono.
- Pergunta de fechamento: a tarefa não cria dado guardado nem destino novo, então a resposta à secretaria sobre o que o sistema guarda de um aluno e para onde isso foi enviado fica como estava depois das tarefas 8.0 e 13.0.

Fotos da tela: indisponíveis, porque a vitrine não semeia aluno com lote discursivo aprovado. Como esta rodada não muda tela, a falta da foto não pesa no veredito.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 18:22:57 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma nova nem alterada desde a 1ª rodada. O diff `.processo/ordens/15_task-r2.diff` não toca `apps/api` nem `packages/`, e `git status` também não mostra mudança nesses dois caminhos.
Queries verificadas: nenhuma query nova nem repository novo. O e2e (`e2e/professor-discursiva.spec.ts:458`) só ficou mais estrito na asserção do caso 4. Ele usa o helper de teste `entregasNoBanco(professora.escolaId)`, que já existia em `e2e/support/db-assertions.ts`, já é usado em `a3-a4-professor.spec.ts` e `roteiro-da-demonstracao.spec.ts`, e não é caminho de produção. Os demais trechos alterados são nomes de caso, a espera por `requestfinished`/`requestfailed` no recomeço 3, a navegação pelo menu no recomeço 2 e `describe.configure({ mode: 'serial' })` restrito ao bloco de ponta a ponta. Nada disso afeta escopo de tenant.
Teste de isolamento: não se aplica a esta tarefa, porque ela não cria repository nem endpoint. O isolamento entre escolas e entre alunos em `meu-diagnostico` continua sendo da 8.0, conferido na rodada anterior.
Bloqueantes: nenhum
Recomendações: nenhuma nova. Na 1ª rodada não deixei correção exigida para conferir agora.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 18:22:57 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff desde a rodada 1 (`.processo/ordens/15_task-r2.diff`) só muda `e2e/professor-discursiva.spec.ts` e documentos (`TODO.md`, `15_task.md`, `cenarios.md`, `techspec.md`, `achados/`). O código de produção em `apps/web` não mudou. No e2e de ponta a ponta, quem grava a correção é a professora, pelo `PUT` da tela Corrigir, e quem aprova o lote também é ela. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok
- O caso 4 (`e2e/professor-discursiva.spec.ts:458`) ficou mais rigoroso. Antes ele tirava `correcao_de_objetiva` do que conferia. Agora `toEqual` exige que exista uma única entrega na escola, o lote `lote_de_correcao` / `correcao_de_objetiva` ainda `pendente`, com `decididaPor: null`, `decidida: false` e `justificativa: null`. Isso prova duas coisas: o encerramento não cria nenhuma outra saída de IA sobre a redação (D55), e nada nasce já decidido.
- O caso 6 (`:496`) continua conferindo `aprovada` com `decididaPor` igual à professora (D56).
- `entregasNoBanco` (`e2e/support/db-assertions.ts:18-31`) lê `entrega` só da escola, com todos os campos que a regra pede.
- Nenhum agente ganhou a exceção do tutor.

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim. O diff não toca nisso.

Conferi também:
- **D55 / item 2a.** O caso 5 (`:507-509`) troca `toContainText('1')` por "Argumenta com clareza." no nível marcado e "Não argumenta." no nível `outro`. Esse é o texto da rubrica que a professora escreveu, não um número de nota. Continua valendo a negação de `[data-assinatura], [data-selo-ia]` e de "0 de 0".
- **Minhas recomendações da 1ª rodada.** A 1 (`detalheDaSituacao`) já estava no `TODO.md`. A 2 (rótulo do lote na auditoria e no dossiê) e a 3 (`VOCABULARIO_DE_NOTA` repetido) entraram agora no `TODO.md:11-12`, cada uma com dono, e estão na tabela "Recomendações sem aplicar" do `15_task.md`.
- **As outras mudanças do e2e não tocam a regra 70.** São elas: o modo serial passou para dentro do `describe` de ponta a ponta; o recomeço 2 agora volta pelo menu, sem recarregar a página; o recomeço 3 espera a leitura atrasada terminar (`requestfinished` ou `requestfailed`) antes de negar o texto, o que corrige o bloqueante do `test-engineer`.

Fotos da tela: indisponíveis, como o prompt avisa. A revisão foi feita pelo diff e pelo e2e.

Bloqueantes: nenhum

Recomendações:
1. O comentário do caso 4 (`e2e/professor-discursiva.spec.ts:457`) diz "A nota nem tem tabela ainda". Quando a tabela `Nota` existir, o caso deve passar a conferir que nenhuma linha nasceu para a redação, para não ficar desatualizado.
2. Continuam abertas as recomendações da 1ª rodada que já estão no `TODO.md`: o texto de `detalheDaSituacao` (`apps/web/src/areas/aluno/atividades.ts:114`) na redação aprovada, e o rótulo do lote `correcao_de_objetiva` na auditoria e no dossiê (D61).

Arquivos auditados:
- .processo/ordens/15_task-r2.diff
- e2e/professor-discursiva.spec.ts
- e2e/support/db-assertions.ts

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 18:23:00 · `tasks/prd-discursiva-e-redacao/15_task.md`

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
- `e2e/professor-discursiva.spec.ts:287-308` (recomeço 3): o teste passa tanto quando a leitura atrasada é `respondida` quanto quando é `cancelada`. Só `respondida` prova que a resposta tardia chegou e foi descartada, e hoje esse dado aparece apenas como anotação no relatório. Vale decidir qual dos dois desfechos é o esperado e verificar só ele.

Esta rodada auditou só o que mudou desde a rodada 1 (`.processo/ordens/15_task-r2.diff`). O diff confirma a nota da Mesa: nada mudou em `apps/api/` nem em `packages/`. Mudaram o e2e e textos de tarefa e documentação.

O que conferi no e2e:
- **Caso 4:** a nova checagem compara com as colunas que `entregasNoBanco` de fato devolve (`e2e/support/db-assertions.ts:23`). Agora o teste exige que o lote nasça pendente e sem decisão de ninguém. É mais rígido que a versão aprovada na rodada 1.
- **Modo serial:** passou a valer só no bloco de ponta a ponta com a API de verdade. Os blocos de cima usam a API simulada e não dependem uns dos outros, então podem rodar em paralelo sem trocar estado entre si.
- **Provedor pago:** nenhum caso novo chama provedor de IA.

Nada disso muda o que acontece às 10h de segunda: o diff não toca login, tutor, sala, prova, fila nem migration.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-06 18:23:00 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO

Tela vista: não. A vitrine não semeia aluno com lote discursivo aprovado, então não há fotos. Revisei pelo código e pelo e2e, que mede a 1366 × 768 e a 360 px. Não rodei os e2e.

**Rodada nova (diff desde a rodada 1, `.processo/ordens/15_task-r2.diff`):** o código de produção em `apps/web` não mudou, o que confere com o `git diff HEAD`. Mudaram só o e2e e os textos. Auditei esse diff e o que ele afeta.

- **`e2e/professor-discursiva.spec.ts`, recomeço 2.** O caso agora sai da atividade para "Tarefas" e volta pelo menu, sem recarregar. Antes ele recarregava a página, e a recarga zera o cache, então o caso não provava nada. Agora prova o que diz.
- **Recomeço 3.** O caso espera a leitura da primeira atividade terminar antes de negar o texto dela. O ouvinte nasce antes da primeira navegação, e a resposta fica presa até o `segurada.abrir()`. Por isso o `terminou` não resolve cedo por engano. A anotação diz se a leitura foi respondida ou cancelada.
- **Caso 4 de ponta a ponta.** O caso confere que a única entrega do lote é a correção de objetiva, pendente e sem decisão de ninguém. Isso protege a regra 70, itens 2a e 3: a IA não produz nada sobre o texto.
- **Caso 5.** O caso confere que o nível marcado é o que a professora marcou, pelo texto, e não pelo número. Isso protege o RF17: nada é convertido ou somado.
- **`mode: 'serial'`.** O modo serial agora vale só no bloco de ponta a ponta, que depende do banco deixado pelo caso anterior. Os blocos independentes deixam de ser serializados sem necessidade.
- **`VOCABULARIO_DE_NOTA`** em `e2e/support/professor/scenario.ts` agora pega "N pontos". Isso fecha uma lacuna de vocabulário de nota.

**Estados:** ok. Os quatro estados são cobertos pelo e2e e pelo código de `ResultadoDaDiscursiva.tsx` e `Atividade.tsx`:
- Carregando: "Procurando o resultado…".
- Vazio: a correção ainda não aprovada fica como `data-resultado="aguardando"`, sem texto do que a correção achou.
- Erro: o alerta traz a mensagem de `INDISPONIVEL_TENTE_DE_NOVO` e o botão "Tentar de novo".
- Com dado: a redação e a mista.

**Acessibilidade:** ok.
- A região que rola ganha `role=group`, nome e `tabIndex=0` só a partir de 1024 px, e só uma região por vez.
- O nível marcado leva o selo "Nível marcado" e a borda escura, não só cor.
- O e2e roda `seriousViolations`.

**Chromebook fraco:** a 1366 × 768 a página não rola (`paginaNaoRola`). A lista das discursivas rola por dentro, e na mista o resultado inteiro rola numa região só. O e2e mede a redação de 5.000 caracteres com a rubrica 5 × 6. Não há lista virtualizada, mas o tamanho é limitado pela atividade, sem lista longa de verdade. O teste com throttling de rede e de CPU não foi visto aqui.

**Celular:** a 360 px é uma coluna, sem rolagem de lado (`horizontalOverflow` = 0), e a página rola na vertical. A tela é de leitura, sem alvo de toque nem hover, e o e2e roda no projeto `celular`.

**Ação oficial protegida:** sim. A tela é só leitura, e só aparece depois de a professora aprovar o lote. A assinatura é "Corrigida por <nome>", sem selo nem assinatura de função de IA. Não há "0 de 0" nem vocabulário de nota.

**Bloqueantes:** nenhum.

**Recomendações (não bloqueiam):**
- `apps/web/src/areas/aluno/atividades.ts:114` ainda diz "Abra para ver os seus acertos por habilidade." na redação aprovada, que não tem acerto. Já está no `TODO.md`.
- Calcular uma vez se a lista rola e trocar `rolaPorDentro` e `mista` por um estado só em `Atividade.tsx` e `ResultadoDaDiscursiva.tsx`. Já está no `TODO.md`.
- Na vitrine, semear um aluno com lote discursivo aprovado, para a próxima revisão ter foto.

Arquivos relevantes:
- `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx`
- `apps/web/src/areas/aluno/Atividade.tsx`
- `e2e/professor-discursiva.spec.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 18:23:11 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

Nesta rodada conferi só o diff da 1ª rodada para cá (`.processo/ordens/15_task-r2.diff`) e o que ele afeta. O código de produção em `apps/web` não mudou, então não reaudito o que aprovei na 1ª rodada.

O que mudou:

- **Correção do `test-engineer` no recomeço 3** (`e2e/professor-discursiva.spec.ts:286-312`). Os ouvintes de `requestfinished` e `requestfailed` são registrados antes de a tela sair da primeira atividade. Depois de `segurada.abrir()` o teste espera a leitura terminar (`await terminou`) e só então nega o texto. Isso segue a correção que ele pediu, inclusive no caso de a leitura ser cancelada. Quem dá o veredito sobre isso é ele.
- **Minha recomendação 1 da 1ª rodada foi aplicada.** O `test.describe.configure({ mode: 'serial' })` agora fica dentro do `describe` de ponta a ponta (`:370-372`).
- **Minha recomendação 3 foi aplicada.** A mudança em `e2e/support/professor/scenario.ts` está na tabela de arquivos previstos e na de divergências do `15_task.md`. Também está na `techspec.md` §9 (linha 252) e no `cenarios.md` §6 (linha 180). Ou seja, não ficou só na tarefa.
- **As recomendações do `test-engineer` também entraram:**
  - O recomeço 2 sai da atividade pelo menu e volta sem recarregar, e por isso agora prova o cache (`:268-272`).
  - O caso 4 confere a entrega exata, com o título ajustado ao que confere (`:443`).
  - O nível marcado e o nível "outro" são conferidos pelo texto (`:495-497`).
- **Mutações.** Os dois blocos novos de e2e (`atividades-do-aluno.ts`: `staleTime` e a `queryKey`) citam os títulos novos ("recomeço 2", "recomeço 3"). Os títulos foram renomeados para bater com esses blocos.
- **Recomendações não aplicadas.** Todas estão no `TODO.md` com dono e motivo, e na tabela "Recomendações sem aplicar".

Recomendações:
1. **O que o recomeço 3 prova de fato** (`e2e/professor-discursiva.spec.ts:288-309`). A query passa o `signal` ao `authedGet`. O TanStack Query cancela a leitura que ninguém mais observa, então o resultado mais provável é `cancelada`. Nesse caso o ramo `respondida`, que provaria que a resposta atrasada chegou e foi ignorada, nunca roda. Hoje isso só aparece numa anotação do relatório. O bloco de mutação que tira o `signal` cobre o outro lado. Fica a nota para o `test-engineer` decidir se basta.
2. **A seção "Revisões" sumiu do `15_task.md`.** O `14_task.md` ainda tem a dele (linha 598). Ela foi perdida na reescrita e o hook a cria de novo, mas convém confirmar que ela volta antes do commit, para o histórico da 1ª rodada não ficar só em `achados/15_task.md`.
3. **Continua aberto o texto da lista para a redação** (`apps/web/src/areas/aluno/atividades.ts:114`, "acertos por habilidade" na redação aprovada). Ele está no `TODO.md`. Quatro revisores pediram que entre antes do fim da spec, e o momento é decisão do Orquestrador.

Arquivos auditados:
- tasks/prd-discursiva-e-redacao/15_task.md
- e2e/professor-discursiva.spec.ts
- tasks/prd-discursiva-e-redacao/techspec.md
- tasks/prd-discursiva-e-redacao/cenarios.md
- TODO.md
- .processo/ordens/15_task-r2.diff

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 18:23:58 · `tasks/prd-discursiva-e-redacao/15_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da 1ª rodada, que esta não reabre:
- **Caminho feliz:** o aluno lê o próprio texto, a rubrica com o nível marcado, a devolutiva e "Corrigida por <nome>", sem total.
- **Bordas:**
  - resposta em branco, com devolutiva e sem
  - correção sem devolutiva
  - professor que saiu da escola, no item e na assinatura da mista
  - dois critérios com o mesmo nome de nível
  - rubrica de 0 a 200 em cinco critérios, sem soma
  - redação com `total = 0`, sem "0 de 0" nem assinatura da IA
  - mista, com a discursiva fora do bloco da IA
  - atividade só de objetivas, que não ganha a seção
  - correção revista e aprovada de novo
  - redação de 5.000 caracteres com rubrica 5 × 6, a 1366 × 768 e a 360 px
- **Permissão:** antes da aprovação a correção não aparece. A Ana não recebe o texto do Bruno, nem na tela nem no cache.
- **Isolamento:** é da 8.0. Aqui fica o texto do colega, na tela e no cache.
- **Fora de ordem:** a leitura atrasada da atividade anterior.

**Cobertos:**

- **A correção exigida foi feita**, em `e2e/professor-discursiva.spec.ts:286-313`, no caso "recomeço 3":
  - Os ouvintes de `requestfinished` e `requestfailed` da URL da primeira atividade nascem antes do `page.goto`. Assim não se perde um cancelamento que acontece quando a tela sai da primeira.
  - Depois do `abrir()` o teste espera `await terminou` e anota qual dos dois aconteceu. Só então vêm as duas voltas de quadro e as asserções.
  - É o mesmo padrão já usado na casa em `professor-prova.spec.ts:229` e `governanca.spec.ts:221-229`.
  - O código de produção (`apps/web/src/api/atividades-do-aluno.ts:237-238`) usa a chave com o id e passa o `signal` adiante. Por isso o esperado é "cancelada", e a anotação deixa isso visível no relatório.
- **Recomeço 2** agora sai para a lista e volta sem recarregar a página. Ele confere que a tela desmontou de fato: o título "Tarefas" aparece e o resultado some. O bloco novo com `staleTime: Number.POSITIVE_INFINITY` aponta para linhas que existem hoje no arquivo, e esse caso passa a prová-lo.
- **Caso 4:** a igualdade exata sobre `entregasNoBanco` prova que existe uma entrega só, pendente e sem decisão, e o título já não promete "sem nota".
- **Caso 7:** o nível marcado é "Argumenta com clareza.", o outro nível é "Não argumenta.", e o marcado não contém "Não argumenta.". Cada seletor alcança um elemento só, então não cai no modo estrito.
- **`mode: 'serial'`:** agora vale só para o bloco da ponta a ponta.
- **Mutações:** o código de produção é o mesmo da 1ª rodada, e os 39 blocos continuam batendo com ele. Os 2 blocos novos de e2e citam os títulos novos ("recomeço 2:", "recomeço 3:"), que não têm parênteses e por isso não confundem o filtro do portão.
- **Unidade:** `ResultadoDaDiscursiva.test.tsx` e `Eu.test.tsx` passam, 34 de 34. Não há `.skip`, `.only` nem `fixme`, e nenhum teste chama provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/prd-discursiva-e-redacao/15_task.md:67`: a coluna "Caso" ainda cita "(1), (2), (3) e (4)", mas os títulos agora começam com "recomeço 1:" a "recomeço 4:". Vale citar pelos nomes novos.
2. O bloco que tira o id da chave de `meu-diagnostico` provavelmente fica vermelho na linha 301, antes de o gate abrir: com a chave compartilhada, a segunda atividade fica presa na leitura da primeira, que continua segurada. Isso ainda é a regra (a segunda não mostra o resultado dela), mas o que o bloco prova não é a espera depois do gate.
   - Vale dizer isso no texto da seção "Mutações".
   - Vale também atualizar os itens 5 e 10 da autoconferência, que ainda falam em "soltar a leitura com a segunda na tela". Com o cancelamento, o caminho real é "cancelada".
3. Recomeço 2: com `staleTime: 0` e o dado ainda no cache, a tela pode mostrar a DEVOLUTIVA-ANTIGA por um instante antes da nova. É a mesma aluna e uma versão já aprovada, então não é vazamento. Se o produto quiser que a correção revista nunca mostre a anterior nem por um instante, falta uma asserção logo na volta (antes de a nova chegar) e a regra correspondente no código.
4. As recomendações da 1ª rodada que seguem valendo estão registradas no `TODO.md` e na seção "Recomendações sem aplicar" (`Eu.test.tsx` como registro do contrato, e o `VOCABULARIO_DE_NOTA` a conferir na esteira).

Arquivos auditados:
- e2e/professor-discursiva.spec.ts
- tasks/prd-discursiva-e-redacao/15_task.md
- .processo/ordens/15_task-r2.diff
- e2e/support/aluno.ts
- apps/web/src/api/atividades-do-aluno.ts
