# Tarefa 12.0 — Tela do aluno: responder a discursiva e a redação

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 5.0, 11.0
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

O aluno escreve a discursiva e a redação na atividade e na prova, com contador, rubrica recolhível e "Resposta salva" só com a
confirmação; nada confirmado nem digitado se perde na queda de rede ou no F5; sem "Pedir ajuda ao Tutor" na discursiva.

## Contexto necessário

- `techspec.md` §5.3, §7 (o espelho), §7c ("Erro que não diz se gravou"), §9 ("Aluno")
- `prd.md` RF8, RF9, RF10, §7
- `cenarios.md` §1 (RF8 e RF9 de tela e de cadência; "Colar texto"; RF10), §5 (o espelho), §6 (Aluno)
- `.claude/rules/20` (a linha "Escolha pendente da prova no navegador" do `docs/lgpd.md`), `50`, `70` (4b, 7), `80` (6)
- Código: `apps/web/src/api/espelho-da-fila.ts` (cabeçalho, `dono`, `saveEspelho`); `espelhoDaFilaSchema`
  (`packages/shared/src/atividade/prova.ts:111`); `apps/web/src/areas/aluno/fila-de-respostas.ts`; `ProvaEmFoco.tsx` (o
  `agora` do servidor); `Atividade.tsx` ("Pedir ajuda ao Tutor")

## Subtarefas

- [x] 12.1 — Campo sem `onPaste`, contador pela função da 2.0, `maxLength`, "Salvando…", "Resposta salva", o aviso de não
  salvo; rubrica recolhível (se a prova a traz); redação com tema, gênero e motivador
- [x] 12.2 — A cadência da §5.3 pelo relógio do servidor; a `sequencia` maior relê e avisa; `TEMPO_ESGOTADO` diz que vale o
  último texto salvo
- [x] 12.3 — O espelho com o texto não confirmado (§7); revê a linha do `docs/lgpd.md`, o cabeçalho e o esquema
- [x] 12.4 — Sem "Pedir ajuda ao Tutor" no item discursivo
- [x] 12.5 — `docs/interface.md`, "Discursiva e redação": a Parte A do aluno
- [x] 12.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx` | novo |
| `apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts` | novo |
| `apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts` | novo |
| `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx` | novo |
| `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `apps/web/src/areas/aluno/ProvaEmFoco.tsx` | alterado |
| `apps/web/src/areas/aluno/fila-de-respostas.ts` | alterado |
| `apps/web/src/areas/aluno/atividade.ts` | alterado (`ContagemDosTextos`, a contagem da atividade) |
| `apps/web/src/api/atividades-do-aluno.ts` | alterado (`escreverTexto`, o `PUT` do texto) |
| `packages/shared/src/index.ts` | alterado (exporta o esquema do espelho com o texto) |
| `apps/web/src/api/espelho-da-fila.ts` | alterado |
| `apps/web/src/api/espelho-da-fila.test.ts` | alterado |
| `packages/shared/src/atividade/prova.ts` | alterado |
| `e2e/aluno-discursiva.spec.ts` | novo |
| `docs/interface.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

Siglas: **RDT** = `apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts`; **RDX** = `apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx`; **ESP** = `apps/web/src/api/espelho-da-fila.test.ts`; **E2E** = `e2e/aluno-discursiva.spec.ts`; **PEF** = `apps/web/src/areas/aluno/ProvaEmFoco.test.tsx`.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 60 s digitando sem parar, relógio falso | unidade | no máximo 6 `PUT`, ao menos 3 em 30 s | | RDT › 60 s digitando sem parar: no máximo 6 gravações, e ao menos 3 nos primeiros 30 s |
| parar | unidade | grava aos 3 s | aos 2,9 s ainda não | RDT › parar de digitar grava aos 3 s, e aos 2,9 s ainda não; › o toque que chega antes dos 3 s adia a gravação |
| sair do item, enviar, `pagehide`, `visibilitychange` | unidade | gravam na hora, dentro dos 10 s | um caso por evento | RDT › grava na hora, dentro dos 10 s da gravação anterior, um caso por evento (sair do item; enviar; `pagehide`; `visibilitychange` só ao esconder); RDX › "Enviar a atividade" grava o texto na hora; PEF › "Sair da prova" grava na hora o texto |
| último minuto, relógio do cliente 2 min adiantado e 2 min atrasado | unidade | a cada 5 s, pelo servidor | | RDT › no último minuto da janela, pelo relógio do servidor, a cada 5 s (digitando sem parar; o relógio do computador 2 min adiantado e 2 min atrasado; o intervalo de 10 s sem limite e de 5 s com até 60 s) |
| texto 5 s antes do limite | unidade | grava antes do limite | | RDT › o texto digitado 5 s antes do limite grava antes do limite |
| espelho a cada segundo de pausa | unidade | antes da gravação | | RDT › recebe o texto a cada segundo de pausa, antes da gravação; › sair já deixa o texto no espelho, antes de o servidor responder |
| espelho: confirmar; outro `dono`; "Sair"; suspensão; recusa definitiva; acima de 5.000 | unidade | apaga; o esquema recusa | a sessão vencida do mesmo `dono` mantém | RDT › o texto confirmado pelo servidor sai do espelho; › a recusa definitiva apaga o texto do espelho e nada é reenviado; › o texto de outro aluno não volta…; ESP › o texto da discursiva no espelho (confirmar tira a chave; outro dono; acima de 5.000 por pontos de código; descarta o conjunto inteiro); › o "Sair" apaga o espelho de todas as atividades; › a sessão suspensa apaga; › a sessão vencida por inatividade não apaga |
| espelho nunca em `localStorage` nem na URL | unidade | | | RDT › nunca vai ao `localStorage` nem à URL; ESP › nunca vai ao `localStorage` |
| duas abas: `sequencia` maior na resposta | unidade de tela | relê e avisa, sem "Resposta salva" | | RDX › duas janelas: relê o texto, avisa na região de status e não diz "Resposta salva"; RDT › duas abas: relê, avisa e não diz "Resposta salva" |
| `TEMPO_ESGOTADO` | unidade de tela | "vale o último texto salvo" | | RDX › o tempo esgotado: diz que vale o último texto salvo; RDT › a recusa definitiva só vale com o relógio do servidor; › o `TEMPO_ESGOTADO` com tempo sobrando |
| contador e `maxLength` | unidade de tela | "faltam N caracteres"; não passa do limite | | RDX › o campo, o contador e o limite (o contador; o campo não passa do limite) |
| 1.500 emojis | unidade de tela | a mesma função de contagem do `packages/shared` que a API usa (5.0) | o 1.501º não entra | RDX › 1.500 emojis cabem na de 1.500…; RDT › a contagem é por pontos de código |
| colar | unidade de tela | sem aviso, só o `PUT` | | RDX › colar não mostra aviso nem chama nada além do `PUT` do texto |
| "Pedir ajuda ao Tutor" | unidade de tela e e2e | ausente na discursiva | presente na objetiva | RDX › a objetiva da mesma atividade oferece o caminho, e a discursiva não; E2E › sem "Pedir ajuda ao Tutor" na discursiva, o contador anda, e "Resposta salva" só aparece com a confirmação do servidor |
| queda de rede (a rota responde 503 `INDISPONIVEL_TENTE_DE_NOVO`; `client.ts` dá o mesmo código à falha de rede, e o aborto da rota fica no PEF e na fila de escolhas) | e2e | sem "Resposta salva"; a rota volta, sobe; recarregar mantém o texto | | E2E › a queda de rede não diz "Resposta salva", não perde o texto, e o "Tentar salvar agora" sobe o texto quando a rota volta; › o F5 com o texto ainda não salvo: o espelho da aba o devolve, e ele sobe quando a rota volta; › depois de salvo e recarregado, o texto vem do servidor, e nada é mandado de novo; PEF › o texto que não chega faz a faixa dizer "Sem conexão" |
| estados: carregando, erro, com dado (o vazio não se aplica: a prova sempre tem item) | e2e | | | E2E › carregando, erro com "Tentar de novo" e com dado |
| 1366 × 768: a página não rola (`paginaNaoRola`), o campo e a rubrica rolam por dentro (tela de foco, `docs/interface.md` §11.2) | e2e | redação de 5.000 com a rubrica aberta | | E2E › 1366 × 768: a página não rola, o enunciado e a rubrica rolam por dentro e o campo fica à vista… |
| 360 px sem rolar de lado; 44 px | e2e | | | E2E › o mesmo caso, no projeto `celular` (sem rolagem de lado, "Ver a rubrica" e "Esconder a rubrica" com 44 px) |
| vocabulário de nota (`VOCABULARIO_DE_NOTA`) | e2e | ausente, também na rubrica de "0" a "200" | | E2E › o mesmo caso (`not.toContainText(VOCABULARIO_DE_NOTA)` com a rubrica de 0 a 200 aberta) |
| recomeço, um caso cada: (1) outro aluno na mesma aba, sem reload; (2) a mesma prova aberta de novo pelo endereço; (3) o `PUT` atrasado da questão anterior (`page.route`); (4) a falha ao gravar com a rubrica aberta | e2e | nada do anterior; o aviso da falha sai quando grava | | E2E › o recomeço: (1) o aluno seguinte, na mesma aba…; (2) a mesma atividade aberta de novo pelo endereço…; (3) a resposta atrasada do item anterior…; (4) a falha ao gravar com a rubrica aberta… |

## Como testar

- Fila e queda: `apps/web/src/areas/aluno/respostas.test.ts › a gravação que falha NÃO tira a escolha da fila…` (36);
  `ProvaEmFoco.test.tsx › a rede cai…` (186) e `› o computador 10 min adiantado…` (110); `e2e/aluno-prova.spec.ts › a rede cai…`
  (147) e `e2e/aluno-atividade.spec.ts:244`.
- Espelho: `apps/web/src/api/espelho-da-fila.test.ts` (30, 78, 144, 166, 174).
- Peças: `e2e/support/aluno.ts` (`provaDa`, `mockAlunoApi`), `e2e/support/aluno-api.ts`.
- Comando: `npx vitest run apps/web/src/areas/aluno/ apps/web/src/api/espelho-da-fila.test.ts`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/aluno-discursiva.spec.ts`.
- **Telas** (`aluno`): `/atividades/:atividadeAplicadaId` na discursiva; `/prova/:atividadeAplicadaId` na redação, rubrica aberta
  e fechada, "Resposta salva", sem conexão. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula.** A seção "Mutações" tem um bloco por cláusula de regra do diff: os tempos do §5.3 (3 s, 1 s do espelho, 10 s, 5 s, o último minuto, e o intervalo que conta da gravação, e não do toque), o limite por pontos de
   código, o contador (o limite e o singular), "em branco", a taxonomia das falhas (`ATIVIDADE_ENCERRADA`, `TEMPO_ESGOTADO` só com o limite vencido pelo servidor, `ENTRADA_INVALIDA`/`NAO_ENCONTRADO`/`TEXTO_ACIMA_DO_LIMITE`, o resto
   passageira), as marcas do texto (salvando, não salva, outra janela, salva), a `sequencia` (a que sobe, a que o servidor confirmou, a que ele devolve maior), o um-por-vez, o espelho (dono, atividade, 5.000, as duas partes, `textos`
   ausente quando vazio, o que sai na confirmação e na recusa definitiva), `pagehide` e `visibilitychange`, a contagem da atividade, a "Próxima" da última objetiva e cada condição de JSX que mostra ou esconde um pedaço do cartão. As que
   não têm bloco estão na linha-resumo `--faltando` e no motivo dela.
2. **O texto novo já aparece na tela?** `grep -rln` em `e2e/` por "Salvando o texto", "Ver a rubrica", "Esconder a rubrica", "Sua resposta", "Sua redação", "Tentar salvar agora" e "Enunciado e rubrica": só o spec novo. "Faltam" está
   em `aluno-prova.spec.ts` (o relógio, `Faltam \d+ min`, no `[data-relogio]`), em `painel-da-coordenacao.spec.ts` e em `support/prazo-do-pedido.ts`, em outras regiões e sem `toHaveCount` nem `nth` sobre o texto. Nenhum texto saiu da
   tela: o JSX da objetiva só mudou de lugar. Rodei isolados `aluno-atividade.spec.ts` e `aluno-prova.spec.ts` (o JSX do cartão foi reindentado) e o `aluno-discursiva.spec.ts`.
3. **"O que distingue" no teste.** 2,9 s e 3 s; 60.000 e 60.001 ms; o relógio do computador 2 min adiantado e 2 min atrasado, cada um com um toque aos 61 s e outro aos 59 s do limite; a objetiva da mesma atividade com o link do
   Tutor presente e a discursiva sem ele; a sessão vencida (fica) contra o "Sair" e a suspensão (apagam); o mesmo `dono` contra outro.
4. **Alguma checagem anterior responde antes?** Os casos de tela esperam a resposta (`findByText`, o `PUT` contado na rede falsa, o `gate`) antes de qualquer ausência ("Resposta salva" não aparece só depois de a falha aparecer); o dublê
   lança o `ApiError` com o código que a API manda; o sorteio e o relógio são injetados; cada caso usa uma atividade (id) própria, porque o gravador vive por atividade no módulo.
5. **A asserção olha o resultado?** O que o aluno vê (texto, estado, mapa), o corpo do `PUT` (`texto`, `sequencia`) e o que fica no `sessionStorage`; nenhuma sobre nome de função. As negativas vêm depois do positivo que as torna
   observáveis (a falha na tela antes de "sem Resposta salva"; o `PUT` contado antes de "nada foi mandado"), e o e2e espera `waitForTimeout` só onde a ausência é de uma gravação que levaria 3 s.
6. **Guarda nova.** Nenhuma regra de lint, teste estrutural nem trava de pasta nasce nesta tarefa.
7. **Comentário que afirma o que o código não faz.** Revi o cabeçalho de `espelho-da-fila.ts`, o de `resposta-discursiva.ts`, o de `RespostaDiscursiva.tsx` e o comentário do `espelhoDaFilaSchema`; `docs/lgpd.md` (a linha do espelho) e
   `docs/interface.md` (§1.10, Parte A) dizem o que o código faz, com o caso que o prova (tabela acima). `grep "Escolha pendente da prova"` em `docs/`, `apps/`, `packages/`, `tools/` e `e2e/`: só a linha de `docs/lgpd.md`, que é a revista.
8. **Divergência.** Uma só, o `TEMPO_ESGOTADO` (abaixo): já entrou na linha do §7 da Tech Spec e na do `cenarios.md` §5, e o `prd.md` não diz o contrário (`grep TEMPO_ESGOTADO prd.md`: nenhuma ocorrência). Revisei a Tech Spec §5.3 e §7
   contra o código: os tempos (3 s, 10 s, 5 s, 1 s), o teto de 5.000 e os códigos de erro são os dela.
9. **Qual peça já existe.** `countCaracteres` (`packages/shared`), `esperaAntesDeTentar`, `esperaNaVoltaDaRede`, `agendarNoRelogio` e `milissegundosQueFaltam` (a fila de escolhas), `useMediaQuery`, `formatQuantity`, o `Button`, o
   espelho de escolhas (estendido, não copiado), `fila-de-respostas.ts` (o registro por atividade, `pagehide`, `online`) e o `AlunoApiMock` (ganhou o `PUT` do texto, em vez de uma rota à parte no spec).
10. **Operação em paralelo e ordem forçada.** O um-por-vez (um no ar, o pedido seguinte espera a resposta e sai logo depois) tem caso próprio, com a resposta segurada por uma promessa; a resposta atrasada do item anterior (e2e 3) segura o
    `PUT` do item 2 com o `gate` enquanto o aluno escreve o item 3; as duas janelas forçam a `sequencia` maior; o aluno seguinte na mesma aba segura a falha do anterior (e2e 1).
11. **Isolamento entre escolas.** Não se aplica: a tela não cria tabela, repository nem endpoint (o `PUT` é da 5.0, com o isolamento dele). O que isola aqui é o `dono` do espelho (outro aluno na mesma aba), com caso unitário e e2e.
12. **"O que verificar" dos guardiões.** `privacy-guardian`: o texto do aluno só no `sessionStorage` do próprio `dono`, por esquema estrito e teto de 5.000, nunca em `localStorage`, URL ou log, e apagado no "Sair", na suspensão, com outra
    pessoa e na recusa definitiva; a linha do `docs/lgpd.md` revista. `infra-guardian` (item 8, prova online): salvo por item, idempotente (`sequencia` e o upsert da 5.0), relógio do servidor (o último minuto), retomada depois da queda
    (o recuo, `online`, o F5). `frontend-reviewer`: os quatro estados (e2e), 360 px sem rolar de lado e alvos de 44 px, `role="status"`, nada que dependa de hover, rótulo no campo, a rubrica recolhível com `aria-expanded`, erro que diz o que
    fazer.
13. **Medida que sustenta um número.** Nenhuma medida de desempenho nasce aqui. O 5.000 do espelho é o limite de produto da redação (`MAXIMO_DO_LIMITE_DE_CARACTERES.redacao`, 5.0), e os tempos de gravação são os da Tech Spec §5.3; "no máximo 6
    `PUT` por minuto" é a conta 60 s ÷ 10 s, provada no caso de 60 s digitando sem parar.

## Fora do escopo desta tarefa

O resultado do aluno (15.0); o `PUT` (5.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `TEMPO_ESGOTADO` só é recusa definitiva (apaga o texto do espelho e nada é reenviado) com o limite vencido pelo relógio do servidor, **e a extensão do limite a desfaz** (o campo volta, o texto volta ao espelho e sobe na hora); com tempo sobrando, o texto fica no espelho e a tela repete. A spec dizia "a recusa definitiva (`ATIVIDADE_ENCERRADA`, `TEMPO_ESGOTADO`) apaga" | `TEMPO_ESGOTADO` é também o 503 genérico do prazo do banco ("A operação demorou mais que o esperado. Tente de novo em instantes.", `MENSAGENS_DE_ERRO`), e apagar o texto nesse caso o perderia com tempo sobrando (regra 80, item 6). A tela confere o código com o relógio do servidor (`falhaDoTexto`, `milissegundosQueFaltam`). Não baixa critério: acrescenta o caso que a spec não separava | `techspec.md` §7 ("O espelho do navegador passa a guardar texto", a frase da recusa definitiva); `cenarios.md` §5, linha "O espelho do texto some do `sessionStorage` ao confirmar"; `docs/lgpd.md`, linha "Escolha pendente e texto não confirmado da prova no navegador"; `docs/interface.md` §1.10, Parte A ("Tempo e encerramento") |
| A "Próxima" da última objetiva estava desligada: `Atividade.tsx` comparava a posição com `prova.questoes.length` (só as objetivas), e a discursiva depois delas só se alcançava pelo mapa | defeito de implementação achado pelo caso de `ProvaEmFoco.test.tsx` que escreve a redação; corrigido para o total de itens (`posicao === total`), com caso próprio em `RespostaDiscursiva.test.tsx` | `cenarios.md`: não descreve (a spec diz "o mapa e a navegação alcançam o item", não o botão); `docs/interface.md` §1.10, Parte A (mapa e "Próxima") |
| O `AlunoApiMock` (`e2e/support/aluno.ts`) ganhou a rota do `PUT` da discursiva, que a tabela de arquivos previstos não citava; `ProvaEmFoco.test.tsx`, `atividade.test.ts` e `docs/interface.md` também mudaram, e `techspec.md` e `cenarios.md` levam a linha do `TEMPO_ESGOTADO` | o spec novo precisaria de uma rota à parte que repetiria a regra da `sequencia` (a que sobe, a que o servidor devolve maior); os outros três são os casos de unidade que as mutações pedem e a documentação da divergência acima | `cenarios.md`: não descreve (arquivos de teste e de suporte não têm cenário) |

## Mutações

--faltando: 113 linhas (126 blocos). Os 126 blocos prendem as cláusulas de regra: cada tempo da §5.3 (3 s, 1 s do espelho, 10 s, 5 s, o último minuto, e o intervalo que conta da gravação), o limite por pontos de código, o contador
(o limite e o singular), "em branco", a taxonomia das falhas (`ATIVIDADE_ENCERRADA`, `TEMPO_ESGOTADO` só com o limite vencido pelo servidor, as três recusas por outro motivo, o resto passageira), as quatro marcas do texto, a `sequencia`
(a que sobe, a do servidor, a que ele devolve maior, o `adotar`), o um-por-vez, cada guarda do `#flush`, o recuo da falha que passa sozinha (e a pausa e o intervalo que o esperam, com o intervalo mínimo desde a gravação anterior), o desfazer do `tempo_acabou` pela extensão, `redeVoltou` e `tryAgora` (pelo `online` e pela sessão que reabre), o espelho (o `dono`, a atividade, as duas partes, `textos` ausente
quando vazio, o que sai na confirmação e na recusa definitiva, o `hidratar`), `pagehide` e `visibilitychange`, o `provaComTextoSalvo`, a contagem da atividade e a das respostas que não chegaram, o aviso do texto perdido no fim da prova e no cartão do fim, o esquema do espelho (o teto, o número, a quantidade), "Próxima" até o último item, o "Enviar" e o "Sair da prova" que gravam
na hora, o "Sem conexão" do texto, e o que o cartão mostra ou esconde (rubrica recolhida, tema, gênero, texto motivador, "Resposta salva", "Salvando…", a falha, o aviso da outra janela, "Tentar salvar agora", o rótulo, o `maxLength`).
As outras 113 linhas são, na maioria, (a) apresentação sob condição que os casos de tela percorrem sem prender uma cláusula cada: o `&&` e o `?:` de JSX de que o bloco já troca a condição inteira (a lista segue listando o elemento depois
do `&&`), o `?:` de classe e de texto, o `aria-current`, os ícones do mapa; (b) valor-padrão e proteção contra `undefined` (`?? []`, `?? 0`, `if (this.#parada) return`, `if (dono === undefined) return`, `if (atual === undefined)`), cujo
mutante quebra por `TypeError` e não prova a cláusula, e as do `espelho-da-fila.ts` (`?? []` na leitura) que um dado ausente não distingue; (c) a classe `lg:` do cartão e o `useMediaQuery` da coluna que rola, que são de
tamanho de janela e o que prova é o `paginaNaoRola` do e2e, fora do que o portão muta; (d) quatro equivalências: o `faltaMs !== undefined` do `intervaloDaGravacao` (com `undefined` a comparação já dá falso), o `!falhaDefinitivaDoTexto` e o
`item.falha !== 'recusada'` de `#aTentar`, que o `#flush` repete antes de mandar, e o `if (this.#parada)` do `redeVoltou`, que o `#armar` desfaz no `stop`; e as de `#desfazerOTempoAcabado` e da pausa: o `this.#parada` e o `faltaMs === undefined` (parado o estado é vazio, e sem limite não há `tempo_acabou` a desfazer), o `naoConfirmado(item)` do filtro (`tempo_acabou` só nasce em texto não confirmado), o `if (voltam.length === 0) return` (sem itens, o resto não muda nada) e o `ultimo !== undefined` da pausa (sem envio anterior a conta dá `NaN`, e `NaN < x` é falso). O `readOnly` do campo tem bloco: o caso da extensão no PEF lê o atributo. O `test-engineer` diz quais pedir.

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toHaveLength(0)
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › parar de digitar grava aos 3 s
-export const PAUSA_PARA_GRAVAR_MS = 3_000
+export const PAUSA_PARA_GRAVAR_MS = 2_900
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › recebe o texto a cada segundo de pausa
-export const PAUSA_PARA_O_ESPELHO_MS = 1_000
+export const PAUSA_PARA_O_ESPELHO_MS = 1_100
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › 60 s digitando sem parar
-export const INTERVALO_DIGITANDO_MS = 10_000
+export const INTERVALO_DIGITANDO_MS = 9_000
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › digitando sem parar, a gravação sai a cada 5 s
-export const INTERVALO_NO_ULTIMO_MINUTO_MS = 5_000
+export const INTERVALO_NO_ULTIMO_MINUTO_MS = 6_000
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o intervalo é de 10 s sem limite
-export const ULTIMO_MINUTO_MS = 60_000
+export const ULTIMO_MINUTO_MS = 61_000
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o intervalo é de 10 s sem limite
-  return faltaMs !== undefined && faltaMs <= ULTIMO_MINUTO_MS ? INTERVALO_NO_ULTIMO_MINUTO_MS : INTERVALO_DIGITANDO_MS
+  return faltaMs !== undefined || faltaMs <= ULTIMO_MINUTO_MS ? INTERVALO_NO_ULTIMO_MINUTO_MS : INTERVALO_DIGITANDO_MS
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › 60 s digitando sem parar
-    if (!this.#relogios.has(`espera:${String(numero)}`)) this.#armar('espera', numero, () => this.#aoVencerAEspera(numero), intervaloDaGravacao(this.#faltaMs()))
+    if (true) this.#armar('espera', numero, () => this.#aoVencerAEspera(numero), intervaloDaGravacao(this.#faltaMs()))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › 60 s digitando sem parar
-    this.#armar('espera', numero, () => this.#aoVencerAEspera(numero), intervaloDaGravacao(this.#faltaMs()))
     this.#partes.save(numero, item.texto, item.sequencia).then(
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › sair já deixa o texto no espelho
-    this.#refletir()
     this.#noAr.add(numero)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a contagem é por pontos de código
-  return Array.from(texto).slice(0, limite).join('')
+  return texto.slice(0, limite)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o contador diz quanto falta
-  if (faltam === 0) return `Você chegou ao limite de ${formatQuantity(limite, 'caractere', 'caracteres')}.`
+  if (faltam <= 1) return `Você chegou ao limite de ${formatQuantity(limite, 'caractere', 'caracteres')}.`
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o contador diz quanto falta
-  return `${faltam === 1 ? 'Falta' : 'Faltam'} ${formatQuantity(faltam, 'caractere', 'caracteres')}`
+  return `${faltam === 2 ? 'Falta' : 'Faltam'} ${formatQuantity(faltam, 'caractere', 'caracteres')}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › em branco é o texto sem nenhum caractere
-  return !/\S/.test(texto)
+  return texto.length === 0
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva apaga o texto do espelho
-  return item.falha === 'encerrada' || item.falha === 'tempo_acabou'
+  return item.falha === 'tempo_acabou'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva apaga o texto do espelho
-  return item.falha === 'encerrada' || item.falha === 'tempo_acabou'
+  return item.falha === 'encerrada'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o texto que o servidor já tinha vem na tela
-  return item.sequencia > item.confirmada
+  return item.sequencia >= item.confirmada
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › os textos salvos são os que o servidor confirmou
-  return Object.values(textos).filter((item) => !naoConfirmado(item) && (item.confirmada > 0 || !textoEmBranco(item.texto))).length
+  return Object.values(textos).filter((item) => (item.confirmada > 0 || !textoEmBranco(item.texto))).length
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a contagem da atividade soma
-  return { itens: lidas.length, respondidas: lidas.filter((discursiva) => !textoEmBranco(textoDaDiscursiva(discursiva, textos))).length, naoSalvas: textosNaoSalvos(textos) }
+  return { itens: lidas.length, respondidas: lidas.filter((discursiva) => textoEmBranco(textoDaDiscursiva(discursiva, textos))).length, naoSalvas: textosNaoSalvos(textos) }
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a contagem da atividade soma
-  return textos[discursiva.numero]?.texto ?? discursiva.texto
+  return discursiva.texto
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o aviso de texto perdido é só da recusa definitiva
-    .filter(([, item]) => naoConfirmado(item) && falhaDefinitivaDoTexto(item))
+    .filter(([, item]) => naoConfirmado(item))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o aviso de texto perdido é só da recusa definitiva
-    .filter(([, item]) => naoConfirmado(item) && falhaDefinitivaDoTexto(item))
+    .filter(([, item]) => falhaDefinitivaDoTexto(item))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o aviso de texto perdido é só da recusa definitiva
-  return `A atividade acabou antes de ${quais} ${perdidos.length === 1 ? 'ser salvo' : 'serem salvos'}. Vale o último texto salvo.`
+  return `A atividade acabou antes de ${quais} ${perdidos.length === 2 ? 'ser salvo' : 'serem salvos'}. Vale o último texto salvo.`
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o aviso de texto perdido é só da recusa definitiva
-  return Object.values(textos).some((item) => item.falha === 'passageira' || item.falha === 'tempo_pode_ter_acabado')
+  return Object.values(textos).some((item) => item.falha === 'tempo_pode_ter_acabado')
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o aviso de texto perdido é só da recusa definitiva
-  return Object.values(textos).some((item) => item.falha === 'passageira' || item.falha === 'tempo_pode_ter_acabado')
+  return Object.values(textos).some((item) => item.falha === 'passageira')
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a marca do texto
-  if (item.falha !== undefined) return 'nao_salva'
+  if (false) return 'nao_salva'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a marca do texto
-  if (naoConfirmado(item)) return 'salvando'
+  if (false) return 'salvando'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a marca do texto
-  if (item.alterada) return 'sem_resposta'
+  if (false) return 'sem_resposta'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a marca do texto
-  return item.confirmada > 0 || !textoEmBranco(item.texto) ? 'salva' : 'sem_resposta'
+  return !textoEmBranco(item.texto) ? 'salva' : 'sem_resposta'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva só vale
-  if (codigo === ErrorCode.ATIVIDADE_ENCERRADA) return 'encerrada'
+  if (false) return 'encerrada'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva só vale
-  if (codigo === ErrorCode.TEMPO_ESGOTADO && !estourouAqui) return faltaMs !== undefined && faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
+  if (codigo === ErrorCode.TEMPO_ESGOTADO) return faltaMs !== undefined && faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva só vale
-  if (codigo === ErrorCode.TEMPO_ESGOTADO && !estourouAqui) return faltaMs !== undefined && faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
+  if (codigo === ErrorCode.TEMPO_ESGOTADO && !estourouAqui) return faltaMs !== undefined && faltaMs < 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva só vale
-  if (codigo === ErrorCode.TEMPO_ESGOTADO && !estourouAqui) return faltaMs !== undefined && faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
+  if (codigo === ErrorCode.TEMPO_ESGOTADO && !estourouAqui) return faltaMs !== undefined || faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa do servidor por outro motivo
-  if (codigo === ErrorCode.NAO_ENCONTRADO || codigo === ErrorCode.ENTRADA_INVALIDA || codigo === ErrorCode.TEXTO_ACIMA_DO_LIMITE) return 'recusada'
+  if (codigo === ErrorCode.NAO_ENCONTRADO  || codigo === ErrorCode.TEXTO_ACIMA_DO_LIMITE) return 'recusada'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva só vale
-  if (codigo === ErrorCode.NAO_ENCONTRADO || codigo === ErrorCode.ENTRADA_INVALIDA || codigo === ErrorCode.TEXTO_ACIMA_DO_LIMITE) return 'recusada'
+  if ( codigo === ErrorCode.ENTRADA_INVALIDA || codigo === ErrorCode.TEXTO_ACIMA_DO_LIMITE) return 'recusada'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva só vale
-  if (codigo === ErrorCode.NAO_ENCONTRADO || codigo === ErrorCode.ENTRADA_INVALIDA || codigo === ErrorCode.TEXTO_ACIMA_DO_LIMITE) return 'recusada'
+  if (codigo === ErrorCode.NAO_ENCONTRADO || codigo === ErrorCode.ENTRADA_INVALIDA ) return 'recusada'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › digitar o mesmo texto não é alteração
-    if (this.#parada || atual === undefined || atual.texto === texto || falhaDefinitivaDoTexto(atual)) return
+    if (this.#parada || atual === undefined  || falhaDefinitivaDoTexto(atual)) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › depois da recusa definitiva o texto não muda mais
-    if (this.#parada || atual === undefined || atual.texto === texto || falhaDefinitivaDoTexto(atual)) return
+    if (this.#parada || atual === undefined || atual.texto === texto ) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa do servidor por outro motivo
-    const recomeco = atual.falha === 'recusada' ? { falha: undefined, tentativas: 0 } : {}
+    const recomeco = {}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › duas abas
-    this.#publish({ ...this.#estado, [numero]: { ...atual, ...recomeco, texto, sequencia: Math.max(atual.sequencia, atual.confirmada) + 1, alterada: false } })
+    this.#publish({ ...this.#estado, [numero]: { ...atual, ...recomeco, texto, sequencia: atual.sequencia + 1, alterada: false } })
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › duas abas
-    this.#publish({ ...this.#estado, [numero]: { ...atual, ...recomeco, texto, sequencia: Math.max(atual.sequencia, atual.confirmada) + 1, alterada: false } })
+    this.#publish({ ...this.#estado, [numero]: { ...atual, ...recomeco, texto, sequencia: Math.max(atual.sequencia, atual.confirmada) + 1, alterada: atual.alterada } })
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › salvando, o servidor ainda não confirmou
-      else if (sequencia > atual.sequencia) novo = { ...novo, [lida.numero]: estadoLido(lida, true) }
+      else if (sequencia >= atual.sequencia) novo = { ...novo, [lida.numero]: estadoLido(lida, true) }
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: sessionStorage.length).toBe(0)
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o texto de outro aluno não volta
-    esquecerEspelhosDeOutroDono(dono)
+    void dono
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toBe('Texto do servidor')
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a leitura da prova com sequência igual
-      if (atual !== undefined && guardado.sequencia <= Math.max(atual.sequencia, atual.confirmada)) continue
+      if (atual !== undefined && guardado.sequencia < Math.max(atual.sequencia, atual.confirmada)) continue
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toEqual([])
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o texto confirmado pelo servidor sai do espelho
-      .filter(([, item]) => naoConfirmado(item) && !falhaDefinitivaDoTexto(item))
+      .filter(([, item]) => !falhaDefinitivaDoTexto(item))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toEqual([])
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva apaga o texto do espelho
-      .filter(([, item]) => naoConfirmado(item) && !falhaDefinitivaDoTexto(item))
+      .filter(([, item]) => naoConfirmado(item))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o texto que o servidor confirmou é entregue
-    if (this.#parada || item === undefined || !naoConfirmado(item) || falhaDefinitivaDoTexto(item) || item.falha === 'recusada') return
+    if (this.#parada || item === undefined  || falhaDefinitivaDoTexto(item) || item.falha === 'recusada') return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › depois da recusa definitiva o texto não muda mais
-    if (this.#parada || item === undefined || !naoConfirmado(item) || falhaDefinitivaDoTexto(item) || item.falha === 'recusada') return
+    if (this.#parada || item === undefined || !naoConfirmado(item) || item.falha === 'recusada') return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o texto que o servidor recusou por outro motivo
-    if (this.#parada || item === undefined || !naoConfirmado(item) || falhaDefinitivaDoTexto(item) || item.falha === 'recusada') return
+    if (this.#parada || item === undefined || !naoConfirmado(item) || falhaDefinitivaDoTexto(item) || false) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › um por vez
-    if (this.#noAr.has(numero)) {
+    if (false) {
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › um por vez
-    if (this.#pedidos.delete(numero)) this.#flush(numero)
+    this.#pedidos.delete(numero)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a rede que volta reenvia
-    for (const numero of this.#aTentar()) this.#armar('recuo', numero, () => this.#flush(numero), esperaNaVoltaDaRede(sortear))
+    for (const numero of this.#aTentar()) void numero
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › reenvia na hora o texto da falha que passa sozinha
-    for (const numero of this.#aTentar()) this.#flush(numero)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o texto que o servidor confirmou é entregue
-    if (gravada < enviada) {
+    if (gravada <= enviada) {
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › duas abas
-    if (gravada === enviada) {
+    if (gravada >= enviada) {
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › duas abas
-    } else if (atual.sequencia > enviada) {
+    } else if (atual.sequencia >= enviada) {
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o aluno que digitou mais enquanto
-      this.#mudar(numero, { confirmada, sequencia: Math.max(atual.sequencia, gravada + 1), falha: undefined, tentativas: 0 })
+      this.#mudar(numero, { confirmada, sequencia: atual.sequencia, falha: undefined, tentativas: 0 })
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › duas abas
-      this.#partes.aoAlterada(numero)
+      void numero
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o texto que o servidor confirmou é entregue
-      this.#partes.aoSalvar({ numero, texto, sequencia: enviada })
+      void texto
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a falha que não diz se gravou
-    if (falha === 'passageira' || falha === 'tempo_pode_ter_acabado') this.#armar('recuo', numero, () => this.#flush(numero), esperaAntesDeTentar(atual.tentativas + 1))
+    if (falha === 'tempo_pode_ter_acabado') this.#armar('recuo', numero, () => this.#flush(numero), esperaAntesDeTentar(atual.tentativas + 1))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o `TEMPO_ESGOTADO` com tempo sobrando
-    if (falha === 'passageira' || falha === 'tempo_pode_ter_acabado') this.#armar('recuo', numero, () => this.#flush(numero), esperaAntesDeTentar(atual.tentativas + 1))
+    if (falha === 'passageira') this.#armar('recuo', numero, () => this.#flush(numero), esperaAntesDeTentar(atual.tentativas + 1))
```

```mutacao
arquivo: apps/web/src/api/espelho-da-fila.ts
teste: apps/web/src/api/espelho-da-fila.test.ts › o texto de outro dono não volta
-  return guardado?.dono === dono && guardado.atividade === atividade ? guardado : undefined
+  return guardado !== undefined && guardado.atividade === atividade ? guardado : undefined
```

```mutacao
arquivo: apps/web/src/api/espelho-da-fila.ts
teste: apps/web/src/api/espelho-da-fila.test.ts › a chave que diz ser de outra atividade
-  return guardado?.dono === dono && guardado.atividade === atividade ? guardado : undefined
+  return guardado?.dono === dono ? guardado : undefined
```

```mutacao
arquivo: apps/web/src/api/espelho-da-fila.ts
falha: expect(guardado(ATIVIDADE)).toBeNull()
teste: apps/web/src/api/espelho-da-fila.test.ts › o texto de outro dono não volta
-  if (guardado === undefined) remove(chaveDa(atividade))
+  if (false) remove(chaveDa(atividade))
```

```mutacao
arquivo: apps/web/src/api/espelho-da-fila.ts
teste: apps/web/src/api/espelho-da-fila.test.ts › guarda o texto junto das escolhas
-  if (pendentes.length === 0 && textos.length === 0) {
+  if (textos.length === 0) {
```

```mutacao
arquivo: apps/web/src/api/espelho-da-fila.ts
teste: apps/web/src/api/espelho-da-fila.test.ts › guarda o texto junto das escolhas
-  if (pendentes.length === 0 && textos.length === 0) {
+  if (pendentes.length === 0) {
```

```mutacao
arquivo: apps/web/src/api/espelho-da-fila.ts
teste: apps/web/src/api/espelho-da-fila.test.ts › só a escolha, sem texto
-  attempt(() => window.sessionStorage.setItem(chaveDa(atividade), JSON.stringify({ dono, atividade, pendentes, ...(textos.length > 0 ? { textos } : {}) })), undefined)
+  attempt(() => window.sessionStorage.setItem(chaveDa(atividade), JSON.stringify({ dono, atividade, pendentes, textos })), undefined)
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › pagehide
-  window.addEventListener('pagehide', flushTodosOsTextos)
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
falha: toHaveLength(0)
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › visibilitychange
-    if (document.visibilityState === 'hidden') flushTodosOsTextos()
+    flushTodosOsTextos()
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a prova no cache recebe o texto
-    discursivas: prova.discursivas.map((discursiva) => (discursiva.numero !== salvo.numero || (discursiva.sequencia ?? 0) > salvo.sequencia ? discursiva : { ...discursiva, texto: salvo.texto, sequencia: salvo.sequencia })),
+    discursivas: prova.discursivas.map((discursiva) => ( (discursiva.sequencia ?? 0) > salvo.sequencia ? discursiva : { ...discursiva, texto: salvo.texto, sequencia: salvo.sequencia })),
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a prova no cache recebe o texto
-    discursivas: prova.discursivas.map((discursiva) => (discursiva.numero !== salvo.numero || (discursiva.sequencia ?? 0) > salvo.sequencia ? discursiva : { ...discursiva, texto: salvo.texto, sequencia: salvo.sequencia })),
+    discursivas: prova.discursivas.map((discursiva) => (discursiva.numero !== salvo.numero || (discursiva.sequencia ?? 0) >= salvo.sequencia ? discursiva : { ...discursiva, texto: salvo.texto, sequencia: salvo.sequencia })),
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › as discursivas entram na contagem
-  const respondidas = prova.questoes.filter((questao) => alternativaMarcada(questao.numero, salvas, fila) !== undefined).length + textos.respondidas
+  const respondidas = prova.questoes.filter((questao) => alternativaMarcada(questao.numero, salvas, fila) !== undefined).length
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › as discursivas entram na contagem
-  const total = prova.questoes.length + textos.itens
+  const total = prova.questoes.length
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividade.ts
teste: apps/web/src/areas/aluno/atividade.test.ts › as discursivas entram na contagem
-  return { questoes: total, respondidas, emBranco: total - respondidas, naoSalvas: fila.pendentes.length + textos.naoSalvas }
+  return { questoes: total, respondidas, emBranco: total - respondidas, naoSalvas: fila.pendentes.length }
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › "Próxima" leva da última objetiva
-            <Button variante="secundario" disabled={posicao === total} onClick={() => irParaQuestao(posicao + 1)}>
+            <Button variante="secundario" disabled={posicao === prova.questoes.length} onClick={() => irParaQuestao(posicao + 1)}>
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o contador diz "Faltam N caracteres"
-  const discursiva = questao === undefined ? discursivas[posicao - prova.questoes.length - 1] : undefined
+  const discursiva = questao === undefined ? discursivas[posicao - prova.questoes.length] : undefined
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › "Enviar a atividade" grava o texto na hora
-              gravador.flushTodos()
               definirConfirmando(true)
```

```mutacao
arquivo: apps/web/src/areas/aluno/ProvaEmFoco.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › "Sair da prova" grava na hora o texto
-        gravador.flushTodos()
         aoSair()
```

```mutacao
arquivo: apps/web/src/areas/aluno/ProvaEmFoco.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › o texto que não chega faz a faixa dizer
-  return fim === undefined && (estaSemConexao(online, fila) || algumTextoSemConexao(textos))
+  return fim === undefined && estaSemConexao(online, fila)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › salvando, o servidor ainda não confirmou
-    if (discursivas !== undefined) gravador.adotar(discursivas)
+    if (false) gravador.adotar(discursivas)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
falha: queryByText('Coesão sintética')
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › a rubrica chega recolhida
-      {aberta && (
+      {true && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
falha: queryByText(/^Tema$/)
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › sem rubrica
-      {discursiva.formato === 'redacao' && <p className="text-sm font-semibold text-sutil">Tema</p>}
+      {true && <p className="text-sm font-semibold text-sutil">Tema</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
falha: queryByText(/Gênero/)
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › sem rubrica
-      {discursiva.genero !== undefined && (
+      {true && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
falha: name: 'Texto motivador' })).toBeNull()
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › sem rubrica
-      {discursiva.textoMotivador !== undefined && (
+      {true && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › salvando, o servidor ainda não confirmou
-      {marca === 'salva' && (
+      {false && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › salvando, o servidor ainda não confirmou
-      {marca === 'salvando' && <span className="text-sutil">{TEXTO_DA_MARCA_DO_TEXTO.salvando}</span>}
+      {false && <span className="text-sutil">{TEXTO_DA_MARCA_DO_TEXTO.salvando}</span>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › a falha que não diz se gravou
-      {falha !== undefined && <span className="min-w-0 break-words text-erro">{TEXTO_DA_FALHA_DO_TEXTO[falha]}</span>}
+      {false && <span className="min-w-0 break-words text-erro">{TEXTO_DA_FALHA_DO_TEXTO[falha]}</span>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › relê o texto, avisa na região de status
-      {item?.alterada === true && <span className="min-w-0 break-words text-apoio">{AVISO_DE_OUTRA_JANELA}</span>}
+      {false && <span className="min-w-0 break-words text-apoio">{AVISO_DE_OUTRA_JANELA}</span>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › a redação mostra o tema
-        {discursiva.formato === 'redacao' ? 'Sua redação' : 'Sua resposta'}
+        {'Sua resposta'}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o campo não passa do limite
-        maxLength={discursiva.limiteDeCaracteres * 2}
+        maxLength={discursiva.limiteDeCaracteres * 1}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o campo não passa do limite
-        onChange={(evento) => gravador.digitar(discursiva.numero, limitarOTexto(evento.target.value, discursiva.limiteDeCaracteres))}
+        onChange={(evento) => gravador.digitar(discursiva.numero, evento.target.value)}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › salvando, o servidor ainda não confirmou
-        onBlur={() => gravador.sair(discursiva.numero)}
+        onBlur={() => undefined}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › a falha que não diz se gravou
-      {(falha === 'passageira' || falha === 'tempo_pode_ter_acabado') && (
+      {(falha === 'tempo_pode_ter_acabado') && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o tempo esgotado
-      {(falha === 'passageira' || falha === 'tempo_pode_ter_acabado') && (
+      {(falha === 'passageira') && (
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › rajadas com pausas de 3 s durante 60 s
-    this.#ultimoEnvio.set(numero, this.#agora())
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › rajadas com pausas de 3 s durante 60 s
-    if (ultimo !== undefined && this.#agora() - ultimo < intervaloDaGravacao(this.#faltaMs())) return
+    if (ultimo !== undefined && false) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a pausa de 3 s do último minuto espera 5 s
-    if (ultimo !== undefined && this.#agora() - ultimo < intervaloDaGravacao(this.#faltaMs())) return
+    if (ultimo !== undefined && this.#agora() - ultimo <= intervaloDaGravacao(this.#faltaMs())) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a pausa de 3 s do último minuto espera 5 s
-    if (ultimo !== undefined && this.#agora() - ultimo < intervaloDaGravacao(this.#faltaMs())) return
+    if (ultimo !== undefined && this.#agora() - ultimo < INTERVALO_DIGITANDO_MS) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toHaveLength(4)
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › depois de muitas falhas, o intervalo de 10 s também espera o recuo
   #aoVencerAPausa(numero: number): void {
-    if (this.#recuoArmado(numero)) return
     const ultimo = this.#ultimoEnvio.get(numero)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toHaveLength(4)
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › depois de muitas falhas, o intervalo de 10 s também espera o recuo
   #aoVencerAEspera(numero: number): void {
-    if (this.#recuoArmado(numero)) return
     this.#flush(numero)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a rede que volta com o sorteio longe
-    if (!this.#relogios.has(`espera:${String(numero)}`)) this.#armar('espera', numero, () => this.#aoVencerAEspera(numero), intervaloDaGravacao(this.#faltaMs()))
+    if (!this.#relogios.has(`espera:${String(numero)}`)) this.#armar('espera', numero, () => this.#flush(numero), intervaloDaGravacao(this.#faltaMs()))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toHaveLength(4)
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › depois de muitas falhas, o intervalo de 10 s também espera o recuo
-    this.#armar('espera', numero, () => this.#aoVencerAEspera(numero), intervaloDaGravacao(this.#faltaMs()))
+    this.#armar('espera', numero, () => this.#flush(numero), intervaloDaGravacao(this.#faltaMs()))
     this.#partes.save(numero, item.texto, item.sequencia).then(
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o `TEMPO_ESGOTADO` com o limite vencido pelo servidor volta quando a extensão
-    if (this.#parada || faltaMs === undefined || faltaMs <= 0) return
+    if (this.#parada || faltaMs === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
falha: toHaveLength(1)
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa por `ATIVIDADE_ENCERRADA` não volta com o limite que anda
-      .filter(([, item]) => item.falha === 'tempo_acabou' && naoConfirmado(item))
+      .filter(([, item]) => naoConfirmado(item))
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o `TEMPO_ESGOTADO` com o limite vencido pelo servidor volta quando a extensão
-    for (const numero of voltam) novo = { ...novo, [numero]: { ...novo[numero], falha: undefined, tentativas: 0 } as EstadoDoTexto }
+    for (const numero of voltam) novo = { ...novo, [numero]: { ...novo[numero], tentativas: 0 } as EstadoDoTexto }
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › o `TEMPO_ESGOTADO` com o limite vencido pelo servidor volta quando a extensão
-    for (const numero of voltam) this.#flush(numero)
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a prova relida com a mesma sequência do texto que falhou
-      else if (sequencia > atual.confirmada) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia, ...(sequencia === atual.sequencia ? { falha: undefined, tentativas: 0 } : {}) } }
+      else if (sequencia > atual.confirmada) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia, ...(false ? { falha: undefined, tentativas: 0 } : {}) } }
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a leitura da prova mais velha que o texto da tela
-      else if (sequencia > atual.confirmada) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia, ...(sequencia === atual.sequencia ? { falha: undefined, tentativas: 0 } : {}) } }
+      else if (sequencia > atual.confirmada) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia, ...(true ? { falha: undefined, tentativas: 0 } : {}) } }
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a leitura da prova mais velha que o texto da tela
-      else if (sequencia > atual.confirmada) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia, ...(sequencia === atual.sequencia ? { falha: undefined, tentativas: 0 } : {}) } }
+      else if (false) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia, ...(sequencia === atual.sequencia ? { falha: undefined, tentativas: 0 } : {}) } }
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a recusa definitiva só vale
-  if (codigo === ErrorCode.TEMPO_ESGOTADO && !estourouAqui) return faltaMs !== undefined && faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
+  if (true && !estourouAqui) return faltaMs !== undefined && faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › os textos salvos são os que o servidor confirmou
-  return Object.values(textos).filter((item) => !naoConfirmado(item) && (item.confirmada > 0 || !textoEmBranco(item.texto))).length
+  return Object.values(textos).filter((item) => !naoConfirmado(item) && (false || !textoEmBranco(item.texto))).length
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a marca do texto
-  return item.confirmada > 0 || !textoEmBranco(item.texto) ? 'salva' : 'sem_resposta'
+  return item.confirmada > 0 ? 'salva' : 'sem_resposta'
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › a sessão que reabre reenvia o texto na hora
-  for (const gravador of gravadores.values()) gravador.tryAgora()
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
teste: apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts › `online` reenvia o texto antes do recuo
-  for (const gravador of gravadores.values()) gravador.redeVoltou()
```

```mutacao
arquivo: apps/web/src/areas/aluno/fila-de-respostas.ts
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › o texto que o servidor não confirmou conta entre as respostas que não chegaram
-  return (filas.get(atividadeAplicadaId)?.read().pendentes.length ?? 0) + textosNaoSalvos(gravadores.get(atividadeAplicadaId)?.read() ?? {})
+  return (filas.get(atividadeAplicadaId)?.read().pendentes.length ?? 0)
```

```mutacao
arquivo: apps/web/src/areas/aluno/ProvaEmFoco.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › acabou o tempo com o texto que o servidor não aceitou
-          <FimDaProva texto={textoDoFim} naoChegaram={pendentes} textoPerdido={avisoDeTextosPerdidos(textos)} />
+          <FimDaProva texto={textoDoFim} naoChegaram={pendentes} />
```

```mutacao
arquivo: apps/web/src/areas/aluno/ProvaEmFoco.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › acabou o tempo com o texto que o servidor não aceitou
-      {textoPerdido !== undefined && <p className="break-words text-erro">{textoPerdido}</p>}
+      {false && <p className="break-words text-erro">{textoPerdido}</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o cartão do fim diz que vale o último texto salvo
-  const perdidas = [avisoDeEscolhasPerdidas(estadoDaFila, (numero) => posicaoDaQuestao(prova, numero)), avisoDeTextosPerdidos(textos)].filter((aviso) => aviso !== undefined).join(' ') || undefined
+  const perdidas = [avisoDeEscolhasPerdidas(estadoDaFila, (numero) => posicaoDaQuestao(prova, numero))].filter((aviso) => aviso !== undefined).join(' ') || undefined
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › o texto que não chega faz a faixa dizer
falha: .closest('[role="status"]')).not.toBeNull()
-        <div role="status" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
+        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o contador diz "Faltam N caracteres", e o campo é rotulado
-        className={`w-full min-w-0 flex-1 p-3 read-only:bg-fundo-suave read-only:text-apoio ${FIELD_BOX} ${contida ? 'min-h-48 lg:min-h-32 lg:resize-none' : 'min-h-64'} ${ampliada ? 'text-xl' : 't-corpo'}`}
+        className={`w-full min-w-0 flex-1 p-3 read-only:bg-fundo-suave read-only:text-apoio ${contida ? 'min-h-48 lg:min-h-32 lg:resize-none' : 'min-h-64'} ${ampliada ? 'text-xl' : 't-corpo'}`}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › a extensão chega depois de o servidor recusar o texto por tempo
-        readOnly={item !== undefined && falhaDefinitivaDoTexto(item)}
+        readOnly={false}
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
falha: expect(readTextosDoEspelho(ALUNA, ATIVIDADE)).toHaveLength(1)
teste: apps/web/src/api/espelho-da-fila.test.ts › o esquema recusa o texto acima de 5.000 caracteres
-  texto: z.string().refine((texto) => countCaracteres(texto) <= MAXIMO_DO_TEXTO_NO_ESPELHO, 'texto acima do teto do espelho'),
+  texto: z.string().refine((texto) => texto.length <= MAXIMO_DO_TEXTO_NO_ESPELHO, 'texto acima do teto do espelho'),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
falha: toEqual([])
teste: apps/web/src/api/espelho-da-fila.test.ts › descarta o conjunto inteiro, e apaga a chave: o número fora de 1 a 20
-  numero: z.number().int().min(1).max(MAXIMO_DE_ITENS_NA_ATIVIDADE),
+  numero: z.number().int().min(1),
```

```mutacao
arquivo: packages/shared/src/atividade/prova.ts
falha: toEqual([])
teste: apps/web/src/api/espelho-da-fila.test.ts › descarta o conjunto inteiro, e apaga a chave: mais textos que questões
-  textos: z.array(textoPendenteSchema).max(MAXIMO_DE_ITENS_NA_ATIVIDADE).optional(),
+  textos: z.array(textoPendenteSchema).optional(),
```

```mutacao
arquivo: apps/web/src/areas/aluno/Atividade.tsx
teste: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx › o cartão do fim diz que vale o último texto salvo
falha: expect(within(cartaoLimpo).queryByRole('alert')).toBeNull()
-  const perdidas = [avisoDeEscolhasPerdidas(estadoDaFila, (numero) => posicaoDaQuestao(prova, numero)), avisoDeTextosPerdidos(textos)].filter((aviso) => aviso !== undefined).join(' ') || undefined
+  const perdidas = [avisoDeEscolhasPerdidas(estadoDaFila, (numero) => posicaoDaQuestao(prova, numero)), avisoDeTextosPerdidos(textos)].filter((aviso) => aviso !== undefined).join(' ')
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › a extensão chega depois de o servidor recusar o texto por tempo
-        readOnly={item !== undefined && falhaDefinitivaDoTexto(item)}
+        readOnly={item !== undefined}
```

```mutacao
arquivo: apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
teste: apps/web/src/areas/aluno/ProvaEmFoco.test.tsx › o texto que não chega faz a faixa dizer
falha: .closest('[role="status"]')).not.toBeNull()
-      {emProva ? (
+      {false ? (
```

## Recomendações sem aplicar

Da 1ª ordem (`.processo/ordens/12_task-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) e revisor-geral (1ª) | O `pagehide` sai por `authedRequest` sem `keepalive: true`; o navegador pode cancelar a gravação ao fechar a aba (o corpo de até cerca de 20 KB cabe nos 64 KB) | `TODO.md`. Muda o cliente HTTP compartilhado (`apps/web/src/api/client.ts`), que não é arquivo desta tarefa e vale para toda requisição autenticada; o F5 é coberto pelo espelho |
| infra-guardian (1ª) | `falhaDoTexto` trata `RATE_LIMITED` como `passageira` e ignora o `Retry-After`: respeitá-lo na espera seguinte | `TODO.md`. Exige ler o cabeçalho no cliente HTTP compartilhado (`client.ts`), fora desta tarefa |
| frontend-reviewer (1ª) | Semear uma discursiva e uma redação na vitrine, para a rodada seguinte ter a tela fotografada, cheia e vazia | `TODO.md`. É `tools/vitrine/escola.ts`, fora dos arquivos da tarefa. Enquanto não existir, o Validador fotografa a tela no fim da spec |
| conformidade-reviewer (1ª) | Quem valida a fatia confirma que existe teste de servidor provando que o texto do aluno não chega ao Tutor por caminho nenhum (a URL `/tutor?…&questao=N` com o número de um item discursivo) | Tarefa 10.0 (servidor do Tutor) e a validação da spec. Esta tarefa é só tela |
| conformidade-reviewer (1ª) | Ampliar `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts:17`) para pegar "ponto" e "pontos" antes da 15.0 | Tarefa 15.0 (resultado do aluno), que é a que passa a mostrar "N pontos"; hoje só aparece a rubrica escrita pela professora |

Da 2ª ordem (`.processo/ordens/12_task-r2.md`, rodada sem bloqueante):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (2ª) | `techspec.md` §5.3 (linha 120) e `cenarios.md` RF8 (linha 41) ainda dizem "grava a cada pausa de 3 s" e "parar grava 3 s depois"; a cadência passou a esperar 10 s (5 s no último minuto) desde a gravação anterior e o recuo da falha, e só o `docs/interface.md` traz a regra nova | `TODO.md`, dono: o Validador (confere a §5.3 e o RF8 contra o código antes de fechar a spec). O código cumpre o "até 6 por minuto" que a §5.3 e a §7c já fixavam |
| revisor-geral (2ª) | `#desfazerOTempoAcabado` usa "ainda falta tempo" como critério, e não "o prazo andou para a frente"; uma releitura com o mesmo prazo e outro `desvioMs` pode desfazer a recusa e gerar um `PUT` que volta recusado. Comparar com o prazo anterior, como faz `useReenvioQuandoOLimiteAnda` | `TODO.md`, dono: retro da discursiva-e-redacao. Efeito pequeno e com fim (um `PUT` a mais); mexe em regra que os blocos de mutação já prendem |
| test-engineer (2ª) | A tabela "Testes que provam a regra" não cita os casos novos (rajadas com pausas de 3 s, o recuo de 2 s e de 15 s, a pausa do último minuto, a extensão que desfaz o tempo no RDT e no PEF, `ATIVIDADE_ENCERRADA` não volta, `online` e a sessão reaberta, o fim e o cartão com o texto perdido, a contagem que não chegou, o `adotar` com a mesma `sequencia`) | `TODO.md`, dono: o Validador, que acha o caso pelo nome no arquivo de teste; os casos existem e estão nomeados nos arquivos |
| test-engineer (2ª) | Sem bloco direto a chamada `this.#desfazerOTempoAcabado()` em `usarTempo` (`resposta-discursiva.ts:255`) e o callback `() => this.#aoVencerAPausa(numero)` (`:371`) | Recusada, com o motivo do revisor: os blocos de dentro dos dois métodos já as cobrem, e tirar a chamada deixa o caso da extensão vermelho |
| test-engineer (2ª) | Ninguém confere que o texto volta ao espelho depois da extensão (o caso de RDT só olha o espelho depois da confirmação); segurar o `PUT` e conferir `textosDoEspelho()` com o texto antes da resposta | `TODO.md`, dono: retro da discursiva-e-redacao. O `docs/lgpd.md` e a `techspec.md` afirmam que o texto volta; o `#refletir()` da extensão é o mesmo do `#flush` (equivalente, segundo o revisor) |
| test-engineer (2ª) | O caso "acabou o tempo com o texto que o servidor não aceitou" (PEF) usa `shouldAdvanceTime` com limite de 1 s e depende de tempo real; com a máquina carregada cai em `tempo_acabou` e o `toHaveLength(2)` quebra. Relógio falso sem `shouldAdvanceTime`, ou limite maior com `passar` | `TODO.md`, dono: `/corrigir` (teste que pode ficar intermitente). Hoje leva cerca de 60 ms, e o caso da objetiva da linha 696 já usa o mesmo padrão |
| test-engineer (2ª) | Os casos `online` e da sessão reaberta usam `toHaveBeenCalledTimes` no mock global, e os gravadores dos casos anteriores seguem no mapa do módulo; usar `chamadasDe(atividade)`, como os de `pagehide` | `TODO.md`, dono: `/corrigir`, junto com o item anterior (a mesma família: independência de ordem) |
| infra-guardian (2ª) | O `onBlur` (`sair`) com falha pendente ainda grava na hora, sem esperar o recuo; se o k6 da queda mostrar rajada na volta, fazer o recuo valer também aí | `TODO.md`, dono: a próxima carga do `prova-online.js`. Só acontece por ação do aluno, e a correção 2 da 1ª rodada permitiu |
| privacy-guardian (2ª) | O texto recusado por tempo sai do `sessionStorage` e só volta ao espelho com a aba aberta até a extensão; depois do F5 não volta. Uma frase no `docs/interface.md` ou na `techspec.md` para ninguém ler a linha do `docs/lgpd.md` como "o texto sempre volta" | `TODO.md`, dono: o Validador, junto com a conferência da §7. Não é problema de privacidade (o texto sai mais cedo, não fica mais tempo) |
| tenancy-guardian (2ª) | O e2e da troca de pessoa só cobre a saída pelo "Sair"; falta o login por cima de outra pessoa sem "Sair", na mesma aba, com texto não confirmado e recuo armado, para provar que `aoTrocarDeSessao` dispara antes de `aoAbrirSessao` | `TODO.md`, dono: retro da discursiva-e-redacao. O caso de unidade e o e2e do "Sair" já provam o isolamento do `dono` e a limpeza dos gravadores |
| frontend-reviewer (2ª) | `p-3` do campo contra o `px-3.5 py-2` do `Textarea` do produto; e estender o `Textarea` com `onBlur`, `readOnly` e `maxLength` por pontos de código em vez de manter o `<textarea>` próprio | `TODO.md`, dono: retro da discursiva-e-redacao. O campo usa `FIELD_BOX`; a diferença é de enchimento, em campo grande |
| conformidade-reviewer (2ª) | As duas recomendações que foram para a 10.0 e a 15.0 (o teste de servidor de que o texto não chega ao Tutor pela URL `/tutor?…&questao=N`, e o `VOCABULARIO_DE_NOTA` com "ponto" e "pontos") não estão no `TODO.md` e podem se perder se a 10.0 ou a 15.0 já tiverem fechado | `TODO.md`, uma linha para cada, dono: o Validador (a 10.0 e a 15.0 estão abertas em `tasks.md` e continuam sendo o destino principal) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 08:44:52 | 2026-12-06 08:45:18 | `tenancy-guardian` | 1 | APROVADO | aec99f14f746840bf |
| 2026-12-06 08:44:37 | 2026-12-06 08:45:46 | `privacy-guardian` | 1 | APROVADO | abaf5528237a0da0f |
| 2026-12-06 08:44:55 | 2026-12-06 08:46:04 | `conformidade-reviewer` | 1 | APROVADO | a59a51dbb407d63b1 |
| 2026-12-06 08:44:44 | 2026-12-06 08:46:13 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | abf301f633c6f0072 |
| 2026-12-06 08:44:40 | 2026-12-06 08:46:28 | `infra-guardian` | 1 | REPROVADO | a5f6796c1d7b6fcbb |
| 2026-12-06 08:44:50 | 2026-12-06 08:46:56 | `revisor-geral` | 1 | REPROVADO | a5bb582305f7cab5e |
| 2026-12-06 08:44:47 | 2026-12-06 08:49:06 | `test-engineer` | 1 | REPROVADO | a883d287a134e0802 |
| 2026-12-06 09:25:48 | 2026-12-06 09:26:24 | `privacy-guardian` | 2 | APROVADO | affce2f4289f975e9 |
| 2026-12-06 09:25:59 | 2026-12-06 09:26:27 | `conformidade-reviewer` | 2 | APROVADO | a0518bf9dba1092b1 |
| 2026-12-06 09:25:54 | 2026-12-06 09:26:30 | `tenancy-guardian` | 2 | APROVADO | a5655cf59ab707fc8 |
| 2026-12-06 09:26:36 | 2026-12-06 09:27:01 | `frontend-reviewer` | 2 | APROVADO | a52faeaee45871a4f |
| 2026-12-06 09:26:08 | 2026-12-06 09:27:32 | `infra-guardian` | 2 | APROVADO | abdd721fc53c5e6b7 |
| 2026-12-06 09:26:15 | 2026-12-06 09:27:37 | `revisor-geral` | 2 | APROVADO | a210f7a29410c033c |
| 2026-12-06 09:26:27 | 2026-12-06 09:30:05 | `test-engineer` | 2 | APROVADO | a08e480653755edc6 |
