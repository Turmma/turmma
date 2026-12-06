# Achados das revisões — `tasks/prd-discursiva-e-redacao/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 00:53:59 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta tarefa. A `resposta_discursiva` vem da 1.0 e é a que esta tarefa escreve. Ela tem `escolaId` e `anoLetivoId`, id UUID (`uuidv7()`) e FK composta para `tentativa_atividade` com escola, ano, aplicação e aluno. O índice único também inclui escola e ano.

Queries verificadas:
- `MinhaAtividadeRepository.lockParaEscrever` (nova). Usa `#daMinhaTurma()`: escola e ano do contexto, vínculo `confirmado` de aluno na turma da aplicação, mais a condição da segunda chamada. Trava com `for share`. O limite de caracteres é lido no próprio SQL, e o `case` impede que o número de uma objetiva leia uma discursiva.
- `tentativaTravada`: usa `#minha()` (escola, ano, aplicação e o aluno da sessão).
- `RespostaDiscursivaRepository.save`: escola, ano e aluno vêm de `requireEscolaId()`, `requireAnoEmCurso()` e `requestSessao()`. O alvo do `on conflict` inclui escola e ano.
- `consultaDaSequenciaGravada`: tem as cinco condições, todas tiradas do contexto.
- `MinhaAtividadeRepository.comecar`: só passou a devolver `returning`, o escopo não mudou.
- Endpoint: só recebe `:id` (pelo `IdPipe`, que devolve 404 a id malformado) e `:numero`. O corpo usa `z.strictObject({ texto, sequencia })`, então nenhum `escolaId` entra pelo corpo nem pela query. A rota é `proprio` só para o aluno; para professor, coordenação e rede é `nunca`, e eles recebem 404. Não há `@Unscoped()`.
- O driver de carga (`infra/scripts/carga-prova.ts`) só lê contagens agregadas, filtradas pelas escolas do cenário, e fica fora da API.

Teste de isolamento: presente e efetivo. Fiz a remoção mental das cláusulas em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:145-170`:
- Sem `eq(atividadeAplicada.escolaId)`: o contexto da A com o ano e o aluno da B passa a achar `daB`, e a linha 157 quebra.
- Sem `eq(anoLetivoId)`: a aplicação do ano anterior, com vínculo confirmado da Ana, passa a ser achada, e a linha 159 quebra.
- Sem as condições de `sequenciaGravada`: as linhas 157, 159 e 169 quebram.

Pelo HTTP, as linhas 77-112 comparam o corpo inteiro do erro com o do id inexistente. Cobrem escola B, outra turma, sem vínculo, vínculo pendente, contestado e movido, ano anterior e id malformado. Cada caso tem a tentativa posta por SQL, então o 404 vem do alcance e não da falta de tentativa, e o teste confere que nada foi gravado.

Bloqueantes: nenhum.

Recomendações:
1. `apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts:6-7,16`: `save` não confere a turma e confia em quem chama. A FK para a tentativa não basta como proteção: a tentativa de um aluno que mudou de turma continua lá. Hoje o único caminho é o `RespostaDiscursivaService`, que trava antes. Vale uma guarda ou um teste de arquitetura que impeça outro caller de usar `save` sem passar por `lockParaEscrever` e `tentativaTravada`.
2. `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts:7-9`: o estado `encerrada` é conferido antes de `limiteDeCaracteres === null`. Por isso o número de uma objetiva numa atividade encerrada responde `ATIVIDADE_ENCERRADA` em vez de 404. Não vaza nada entre escolas, porque o aluno já alcança a atividade, mas inverter as duas verificações deixa a resposta igual à do número inexistente em qualquer estado.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 00:53:59 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff não grava em `nota` nem em `correcao_discursiva`. O único caminho novo é o `insert … on conflict` em `resposta_discursiva`, que guarda o texto do próprio aluno, em `apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts`. O script de carga (`infra/scripts/carga-prova.ts`) só aplica a prova sintética e lê o banco. Todos com autor humano? Sim, pela ausência de escrita em Nota.

Decisão autônoma sobre aluno: ausente. As recusas da rota (`ATIVIDADE_ENCERRADA`, `TEMPO_ESGOTADO`, `TEXTO_ACIMA_DO_LIMITE`, `NAO_ENCONTRADO`) são regras de prazo e de tamanho do texto. Nenhuma toca aprovação, reprovação ou encaminhamento.

Aprovação registrada: ok. A tarefa não tem saída de IA que chegue ao aluno. O texto é do próprio aluno, e o módulo `apps/api/src/atividade` não chama `LLMProvider` nem gateway de IA.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim. Nenhum agente novo nem nível de autonomia alterado.

Conferências da regra 70 nesta tarefa:
- **D55 / item 2a (discursiva e redação):** `resposta-discursiva.service.ts` só conta caracteres com `countCaracteres` e grava. Nada lê o texto para julgar, e não há campo de nota, conceito, pontuação ou devolutiva novo. O schema de `resposta_discursiva` não mudou.
- **Item 7 (supervisão não é vigilância):** nada mede tempo ocioso, navegação ou comportamento. A `sequencia` só ordena as gravações. `respondidaEm` só registra o momento da gravação.
- **Itens 8 e 9 (professor):** nenhum indicador de professor. O alerta p95 e o runbook olham a rota (`http_route`), não pessoas.
- **Escrita por outros papéis:** professor e coordenação não escrevem pela rota (`escrever_discursiva` só para o próprio aluno, em `packages/shared/src/permissao/matriz.ts:170`). Há teste disso em `discursiva-isolamento.int.test.ts › o professor da turma e a coordenação não escrevem…`.
- **Texto do aluno fora de log e auditoria:** coberto por `resposta-discursiva.int.test.ts › o texto não vai a log nem volta no erro` (linhas 323 a 347).
- `docs/regulacao.md` não mudou nesta tarefa. Não há tela, então não houve fotos para conferir.

Bloqueantes: nenhum.

Recomendações:
- Um teste de arquitetura que prove que nada no caminho de `RespostaDiscursivaService` (e no módulo `discursiva/` como um todo) importa a porta de IA. Isso segura a garantia do D55 por teste, e não só pela revisão, antes de as tarefas de correção chegarem ao texto.
- O comentário da classe em `resposta-discursiva.service.ts` diz que "nada aqui lê o texto para julgar". Vale citar ali a regra 70, item 2a, para que quem mexer no arquivo depois veja o motivo.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 00:54:16 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: o texto do aluno e a `sequencia` em `resposta_discursiva` (aluno, escola e ano vêm da sessão e do token). A tarefa só grava nesses campos. A tabela já existia e não ganhou coluna nova.

Fora da tabela de dados do docs/lgpd.md: nenhum. A linha "Resposta de avaliação e de atividade" (`docs/lgpd.md:48`) já cobre o texto. Ela traz finalidade, base legal e retenção de 12 meses ajustável por escola, apaga junto com a tentativa e elimina de fato com o aluno. Também registra que o texto não vai a modelo, a log nem a auditoria.

Autorização por objeto: ok.
- `lockParaEscrever` (`minha-atividade.repository.ts:300`) usa `#daMinhaTurma()`, que confere escola, ano em curso e vínculo de aluno `confirmado` na turma. O `save` e a leitura da `sequencia` (`resposta-discursiva.repository.ts`) usam o aluno da sessão e nunca um argumento.
- Troquei o id na URL: a escola B, a outra turma, quem não tem vínculo, o vínculo pendente, contestado ou movido, o ano anterior, o transferido, a prova no papel, o `numero` de uma objetiva ou além da última discursiva, e o id malformado respondem todos o mesmo `NAO_ENCONTRADO`, sem gravar (`discursiva-isolamento.int.test.ts:77`, `:114`, `:134`). O único 404 diferente é o do `numero` que não é número, e mesmo esse é igual ao do inexistente.
- Professor e coordenação ficam fora pela matriz, que dá `escrever_discursiva` só ao aluno, no alcance `proprio` (`matriz.ts:454`; teste em `:124`).
- O caso no repository, com o contexto da escola A e os ids da B, cobre a remoção do `eq(escolaId)` e do `eq(anoLetivoId)` (`:145`).

DTO: explícito. A saída é só `{ sequencia }` e passa por `respostaDiscursivaSalvaResponseSchema.parse` (strict). Nenhuma entidade sai inteira.

Logs: limpos.
- O service não escreve log.
- O `ZodValidationPipe` lança só o código, sem `issues`, então o corpo inválido não volta.
- O `DomainException` leva só o código.
- Há testes com uma frase-teste aleatória enviada como texto, que conferem que ela não aparece em log, no console nem no corpo do erro. Eles cobrem a gravação aceita, a repetida e a atrasada, e as três recusas: `TEMPO_ESGOTADO`, `ATIVIDADE_ENCERRADA` e `TEXTO_ACIMA_DO_LIMITE` (`resposta-discursiva.int.test.ts:337` e `:359`). Antes de conferir a ausência, cada teste exige que o `http.erro` tenha sido registrado, então a ausência prova alguma coisa.
- `contarOsErrosDaApi` (`conferir-carga-prova.ts`) lê o log das APIs, mas imprime só a contagem por status e código.

Auditoria: presente onde a regra exige. Gravar o próprio texto não está na lista do item 10 da regra 20. Há teste de que nenhuma auditoria da escola leva o texto, nem depois do envio e do encerramento (`:347`). Isso fecha o item que a 4.0 deixou no `TODO.md`.

Envio externo: nenhum. O `PUT` não chama provedor de IA, e o cenário de carga também não. Nada vai a `ExecucaoAgente`, porque nada é enviado a modelo.

Seed/fixture: sintético. O k6 sorteia o texto com letras aleatórias. Tema, rubrica e títulos dizem "sintético", e escolas, alunos e sessões são do compose de carga. O `input-boundary` usa "Texto sintético".

Pergunta de fechamento: o código responde. `leitura-do-titular.ts:404-409` põe `resposta_discursiva` (texto, `sequencia`, `respondida_em`) no arquivo do titular, filtrado por escola e aluno. Nada desta tarefa sai do sistema.

Bloqueantes: nenhum.

Recomendações:
1. O `texto` em `escreverRespostaDiscursivaRequestSchema` (`packages/shared/src/atividade/discursiva.ts:64`) é `z.string()` sem teto. O texto grande demais só é recusado dentro da transação, já com a trava. Um `max` pelo maior limite possível (5.000 pontos de código), fora da transação, recusaria antes. Hoje o limite de corpo do `configure-app.ts:63` segura o pior caso, então não é vazamento. Fica para a `infra-guardian`.
2. `consultaDaSequenciaGravada` (`resposta-discursiva.repository.ts`) é mais um método de repository público só para o `EXPLAIN`. O padrão já está anotado no `TODO.md`, com dono na retro. Basta incluir este método na lista dele.
3. O runbook já avisa que a saída do log da carga não vai ao `TODO.md` sem conferência. Mantenha esse cuidado no registro da linha [C] da `5_task.md`, que hoje traz só números e nenhum id.

Arquivos auditados:
- `apps/api/src/atividade/discursiva/resposta-discursiva.controller.ts`
- `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts`
- `apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts`
- `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`
- `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`
- `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts`
- `infra/k6/prova-online.js`
- `infra/scripts/carga-prova.ts`
- `infra/scripts/conferir-carga-prova.ts`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-06 00:54:37 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

As subtarefas 5.1 a 5.6 estão feitas. O `escrever` repete o `responder` da objetiva na mesma ordem, e as recusas saem como a §4 pede. As três pendências do `TODO.md` que eram desta tarefa foram resolvidas, e os arquivos fora da lista prevista estão declarados como divergência. A ordem é: aplicação `for share`, papel, estado, discursiva inexistente, tentativa `for update`, envio, limite pelo relógio do banco e por fim a contagem com `countCaracteres`. O parágrafo novo da §7c e a linha "Carga" do `cenarios.md` §5 trazem o critério de WAL, autovacuum e multixact e a corrida própria com `--redacao`.

Recomendações:
1. **A corrida de registro da carga não tem dono.** A linha [C] de `tasks/prd-discursiva-e-redacao/5_task.md` diz que a corrida de 06/12 "vale como ensaio, e a corrida de registro fica para a máquina calma". Só que o `TODO.md` não ganhou item para ela, e a seção "Recomendações sem aplicar" está vazia. A corrida passou com a máquina carregada, o que é indício a favor do resultado. Mesmo assim, a Tech Spec §7c diz "Não passando, a cadência muda", e a confirmação precisa de dono, como foi feito na prova-no-papel 1.0 (`TODO.md:4873`).
2. **A divergência sobre o último minuto cita um lugar que não a traz.** A tabela de divergências, na linha do "último minuto dos 360 aos 420 s", aponta para "`cenarios.md` §5, a linha 'Carga'". A techspec diz os 360 a 420 s, mas a linha do `cenarios.md` não fala do instante. Acrescente o intervalo à linha ou corrija a referência.
3. **Parâmetro booleano opcional em `textosDasDiscursivas`.** Em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:76`, o `tentativaNova = false` com valor padrão esconde a decisão de quem chama. Daria para o `comecar` decidir antes de chamar a função, ou o parâmetro passar a ser obrigatório.
4. **Uma ordem de checagens não está escrita nem testada.** Em `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts:26-29`, quando a atividade está encerrada e o `numero` é de uma objetiva, a resposta é `ATIVIDADE_ENCERRADA` e não 404. A §4 diz só "`numero` fora das discursivas: 404". O comportamento é o mesmo da objetiva e não abre caminho a outra escola, porque o aluno já alcança a atividade. Mesmo assim, valeria uma linha no comentário do service ou um caso de teste.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 00:55:03 · `tasks/prd-discursiva-e-redacao/5_task.md`

```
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
Recomendações:
```

**Recomendações**

1. **A primeira corrida da carga reprovou e a causa não foi confirmada. Há uma explicação provável, e ela está no script da carga, não na API.**
   - Onde: `infra/scripts/carga-prova.ts:380` e `:393`.
   - O que acontece: o serviço `k6` está no profile `carga` (`infra/compose.carga.yml:99`), então o `up --wait` não baixa a imagem dele. A imagem só é baixada no `compose run`. Até lá, os tokens já foram emitidos, e a conferência da idade deles já passou.
   - Efeito 1: os tokens chegam ao k6 mais velhos do que essa conferência garante.
   - Efeito 2: o `esperar(QUEDA_INICIO_S)` do script começa a contar antes de o k6 começar. A queda cai cedo na linha do tempo do k6, e as falhas da queda real são contadas como "fora da queda". Isso bate com as 1.980 falhas e a fila de 177 s da corrida de 00:00.
   - A falha é do script de teste e só produz vermelho falso. Por isso a corrida verde continua valendo como ensaio.
   - Correção sugerida: `compose pull k6` antes de `prepararOCenario`. O grupo da objetiva tem o mesmo defeito.

2. **A corrida de registro, com a máquina calma, não tem dono no `TODO.md`.**
   - A linha [C] de `tasks/prd-discursiva-e-redacao/5_task.md:175` diz que a corrida verde vale só como ensaio.
   - Sugestão: registrar a corrida com as três condições do runbook, como foi feito na prova-no-papel 1.0.

3. **A folga do WAL é curta.** O minuto mais pesado gerou 179 MB contra o teto de 205 MB, ou seja, 87% do teto, e numa máquina carregada. Na corrida de registro, convém conferir esse número e o `max_wal_size` da VPS de produção antes de usá-lo como capacidade.

4. **A carga não mede o custo de ler o conteúdo do artefato em cada gravação.**
   - Onde: `lockParaEscrever` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:300-311`).
   - O que acontece: a cada `PUT`, o Postgres lê o `artefato.conteudo` inteiro (até três vezes na mesma consulta), mesmo devolvendo só o limite de caracteres.
   - Por que a carga não pega isso: o conteúdo da redação do cenário (`infra/scripts/carga-prova.ts:113`, com um critério e dois níveis) é pequeno demais para o Postgres guardá-lo à parte (TOAST).
   - Sugestão: medir o p95 do `PUT` com uma atividade de 20 discursivas e rubrica 6 × 6, que é o pior caso do contrato.

5. **O texto não tem teto no contrato.** O `escreverRespostaDiscursivaRequestSchema` aceita texto de qualquer tamanho, e quem barra é o corte de 100 KB por corpo, já existente. Cinco mil emojis cabem com folga, então não há falha. Um `max` no schema, com teto de 5.000 caracteres, recusaria o texto grande antes de o pedido entrar na transação e travar a aplicação e a tentativa.

**Confirmado nesta rodada**
- **Limite de requisições:** a guarda global conta por usuário e por escola. Cada aluno faz no máximo 14 requisições por minuto, contra 120.
- **Concorrência:** a gravação é idempotente pela `sequencia`, com a aplicação travada em `for share` e a tentativa em `for update`. As corridas de duas abas, do envio e do encerramento têm teste com a ordem forçada (`esperarNaTrava`).
- **Relógio:** o tempo da prova vem do banco, e a rota recusa com 503 na instância que parou de pulsar.
- **Índice:** a leitura da `sequencia` usa o índice único que começa por escola e ano, e há teste com `EXPLAIN`.
- **Métrica e alerta:** o teste confirma a métrica da rota, o alerta separa as rotas pelo rótulo `http_route` e o runbook foi atualizado.
- **Tarefa sem migration e sem chamada a provedor de IA.**

## test-engineer · 1ª rodada · APROVADO · 2026-12-06 00:57:04 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** o texto é gravado e volta em `prova` com a `sequencia`. O texto mais novo troca o anterior, há uma linha por questão, e apagar o texto também conta como gravação.
- **Bordas:**
  - texto chegado depois do limite, pelo relógio do banco, com a indisponibilidade devolvendo o tempo;
  - depois do envio, e depois do encerramento sem relógio;
  - antes da janela, e sem tentativa começada;
  - 1.501 caracteres na de 1.500, por chamada HTTP direta, e o limite é o da questão pedida;
  - emoji e acento composto contados por pontos de código, e a redação com 5.000 emojis;
  - aluno transferido no meio da prova;
  - prova no papel;
  - `numero` de uma objetiva, depois da última discursiva, ou que não é número;
  - pulso parado (503 antes de gravar);
  - virada de ano (a aplicação do ano anterior).
- **Permissão:** professor da turma e coordenação no `PUT` do aluno recebem 404 e nada é gravado.
- **Isolamento (§2):**
  - pela rota: escola B, outra turma, sem vínculo, vínculo pendente, contestado ou movido, ano anterior, escola sem ano em curso e id malformado, todos com o mesmo 404 do id inexistente, na `prova` e no `PUT`;
  - no repository: o contexto da escola A com os ids da B, e o ano em curso com a aplicação do ano anterior.
- **Concorrência:** duas abas (7 e 5, nas duas ordens), texto × envio, texto × encerramento e encerramento × texto, e os dois começos simultâneos.
- **Log e erro:** a gravação aceita, a repetida e a atrasada; as três recusas; a auditoria sem o texto.
- **Carga [C]** e o alerta por `http_route`.

**Cobertos:**
- Cada linha da tabela "Testes que provam a regra" tem o seu teste, citado pelo nome e encontrado no arquivo. Os itens juntados por ponto e vírgula foram conferidos um a um:
  - envio e encerramento sem relógio estão no mesmo caso, com as duas asserções;
  - janela e tentativa estão no laço `[cedo, semComecar]`;
  - texto × encerramento, encerramento × texto e texto × envio são três casos;
  - log aceito e auditoria são dois casos;
  - isolamento são quatro casos;
  - o repository cobre a escola B e o ano anterior.
- Toda asserção confere o resultado: o status com o código, o que ficou na `resposta_discursiva` (texto e `sequencia`), o `respondida_em` e a ausência de tentativa criada. Nenhuma é só "retornou 200".
- As corridas são paralelas de verdade, com a ordem forçada por `WriteBlockTrigger` e `esperarNaTrava`, e não duas chamadas em sequência.
- Nenhum `.skip`, `.only` ou teste comentado. Nenhum mock de coisa nossa: API real, Postgres do compose, relógio falso só no `Date`, para provar que a hora é a do banco. A tarefa não tem IA.
- Mutações contra o `git diff`: `mutacoes.ts --faltando` lista 24 linhas, e as 24 têm motivo escrito (itens 1, 2, 4, 5 e 7). Só duas são de `apps/*/src`: o `InvariantException` inalcançável e o `.where(`, cujos cinco argumentos têm cada um o seu bloco. As demais são de `infra/scripts`, fora da exigência da RF17. `contarOsErrosDaApi` tem caso próprio, que inclui as linhas que não são `http.erro`.
- Rodei agora:
  - `resposta-discursiva.int.test.ts` e `discursiva-isolamento.int.test.ts`: 27 de 27 verdes;
  - `infra/test/carga-prova.test.ts` e `alertas.test.ts`: 51 de 51 verdes;
  - `input-boundary-late-modules.int.test.ts`, filtrado pela rota nova: 8 verdes.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **A primeira corrida de carga reprovou e a causa continua aberta**, e a hipótese registrada (o token de 10 min chegando velho) pode estar incompleta. Há outra explicação compatível com os números ("falhas fora da queda", e as 1.563 leituras do tempo também falhando):
   - O driver começa a contar os `QUEDA_INICIO_S` a partir do `compose('run', … 'k6')`, em `infra/scripts/carga-prova.ts:393-398`.
   - O k6 mede a janela da queda a partir do próprio `exec.scenario.startTime`, em `infra/k6/prova-online.js:118-121`, com só 15 s de margem (`MARGEM_DA_QUEDA_S`).
   - Se baixar a imagem levar mais de 15 s, a queda real cai fora da janela do k6, e tudo conta como falha fora da queda.
   - A correção sugerida: baixar a imagem do k6 (`compose pull k6`) antes de gerar os tokens e de começar a contar o tempo da queda, ou ligar a queda ao início real do k6. O defeito já existia no grupo da objetiva e só produz vermelho falso, nunca verde falso.
2. **A linha [C] vale só como ensaio**, segundo a própria tarefa, e a corrida de registro com a máquina calma ficou sem dono: não há item no `TODO.md`. A subtarefa 5.6 está marcada como feita. Cabe abrir o item com dono, ou o `infra-guardian` declarar que o ensaio basta. Ele passou com a máquina carregada, e para p95 e texto perdido isso pesa mais, não menos.
3. Em `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:337-345`, o caso da gravação aceita não confere se alguma linha de log foi escrita durante a gravação. No caso das recusas, a linha 376 faz isso. Sem essa conferência, a ausência do texto no logger só prova alguma coisa se o logger escreve alguma linha no 200. A mutação com `console.log` é pega de qualquer forma.
4. Em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:127-130`, o caso do professor e da coordenação compara só o status e o código. Os demais casos comparam o corpo inteiro com o do id inexistente (`semRequisicao`), e este deveria fazer o mesmo, para provar o "responde igual" também para os papéis.
5. `esperarNaTrava` (`apps/api/test/write-block-trigger.ts:23-31`) acha a espera só pelo texto da consulta, sem ligá-la a quem segura a trava (`pg_blocking_pids`). Hoje isso não falha, porque cada andar tem o seu banco e a integração roda um arquivo por vez. Mas, em "encerramento × texto", o `'esperou'` é o que separa a mutação do `for share`, e uma espera de outra conexão com o mesmo começo de consulta daria verde falso.

Arquivos auditados:
- `tasks/prd-discursiva-e-redacao/5_task.md`
- `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`
- `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts`
- `infra/test/carga-prova.test.ts`
- `infra/scripts/carga-prova.ts`
- `infra/k6/prova-online.js`

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-06 02:21:06 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. `resposta_discursiva` não mudou desde a 1ª rodada: continua com `escolaId` e `anoLetivoId`, e o `save` os tira de `requireEscolaId()` e `requireAnoEmCurso()`.

Queries verificadas:
- `MinhaAtividadeRepository.lockParaEscrever` não mudou. O escopo continua em `#daMinhaTurma()` com `eq(atividadeAplicada.id, id)`.
- `RespostaDiscursivaService.escrever`: a ordem das conferências foi invertida, e isso resolve o item 1 exigido. Agora o `numero` que não é discursiva responde `NAO_ENCONTRADO` antes de o estado ser conferido, então o número de uma objetiva numa atividade encerrada recebe a mesma resposta do id inexistente. O escopo vem do token e nenhum parâmetro novo veio do cliente.
- `textosDasDiscursivas`: o parâmetro `tentativaNova` passou a ser obrigatório e as duas chamadas dizem o valor. O comportamento e o escopo são os mesmos.
- `infra/scripts/carga-prova.ts › subirOCompose`: só mudou a ordem do `up` e do `pull k6`. Não há consulta nova.
- Conferi que a árvore de trabalho dos arquivos de `discursiva/` e de `minha-atividade/` é igual à `ca41198`.

Teste de isolamento: presente e efetivo.
- O caso novo de `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` (linhas 124-132) compara o corpo inteiro da resposta, sem o `requisicaoId`, com o do id inexistente, para os números 1, 2, 3, 6 e 0 com a atividade encerrada. Se as duas conferências voltarem à ordem anterior, a resposta vira 409 e o teste quebra. A `5_task.md` registra essa mutação.
- O caso do professor e da coordenação agora compara o corpo inteiro com o do id inexistente, o que resolve o item 4.
- O controle de log na gravação aceita (`resposta-discursiva.int.test.ts`) confere que a linha `http.erro` foi capturada sem o texto. Com isso a ausência do texto prova alguma coisa, o que resolve o item 3.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:131`: o laço dos números 4 e 5 faz duas requisições `PUT` por número, uma para o status e outra para o código. Guardar a resposta numa variável deixa o caso com uma só chamada e mais claro. O resultado da asserção não muda.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-06 02:21:17 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A diferença desde a rodada 1 não toca `Nota`, `Correcao` nem nenhum caminho de gravação de nota: nada em job, seed, importação ou webhook. Todos com autor humano? sim, porque nenhum caminho foi criado ou alterado.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno, e a exceção do tutor (D47) não aparece em outro agente.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim. Nenhum agente foi criado ou alterado.
Bloqueantes: nenhum

**O que conferi nesta rodada (8 arquivos, o diff `5e47ff6a..ca411988`)**

- **Regra 70, item 2a, e D55.** `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts`:
  - A recomendação 2 da rodada 1 foi atendida: o comentário da classe agora cita a regra 70, item 2a.
  - O comentário diz que o arquivo "não chama a porta de IA". É verdade: os imports do service, do repository e do controller de `discursiva/` só trazem `@educa/core` (`DomainException`, `venceu`, `Database`, a tabela `respostaDiscursiva` e os helpers de escopo), `@educa/shared`, `drizzle-orm`, `@nestjs/common` e `minha-atividade`. Não há `LLMProvider`, gateway nem task de IA.
  - O service só conta caracteres e guarda o texto. Nenhum campo de nota, conceito, pontuação ou devolutiva foi criado.
- **As duas conferências trocadas de ordem.** Agora `limiteDeCaracteres === null` vem antes de `estado !== 'aberta'`. Isso só muda a resposta de erro (o 404 do inexistente para o número de uma objetiva, também com a atividade encerrada). Não afeta nada da regra 70, e o caso novo em `discursiva-isolamento.int.test.ts` prova a nova ordem.
- **Testes.** O caso do log da gravação aceita ganhou um controle que prova que o logger está vivo. O caso do professor e da coordenação agora compara a resposta inteira com a do id inexistente. Nenhum dos dois toca nota, IA ou supervisão.
- **`minha-atividade.service.ts`.** O parâmetro `tentativaNova` passou a ser obrigatório. Não muda comportamento e não tem relação com a regra 70.
- **`infra/scripts/carga-prova.ts`.** A função nova `subirOCompose` baixa a imagem do k6 antes de emitir os tokens. É só operação, fora da minha regra.
- **`TODO.md`, `5_task.md` e `cenarios.md`.** Registraram as recomendações sem aplicar, cada uma com dono, entre elas a minha da rodada 1 (o teste de arquitetura de que `discursiva/` não importa a porta de IA, dono: retro). A mutação de `recusarNoPapel` saiu, e o motivo está escrito. Isso é com o `test-engineer`, não com a regra 70.
- **Fotos da tela.** O prompt não trouxe fotos; a tarefa é só de API e carga.

Recomendações:
- O item 2a continua provado só pela revisão quanto a "o módulo `discursiva/` não chama IA". O teste de arquitetura já está no `TODO.md` com dono na retro, e vale não deixá-lo cair, porque o comentário do service passou a afirmar isso por escrito sem teste que o segure.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-06 02:21:18 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff desde a rodada aprovada (`.processo/ordens/5_task-r2.diff`, 8 arquivos) e o que ele afeta. Os arquivos não rastreados de `apps/api/src/atividade/discursiva/` são idênticos aos do snapshot `ca41188`, então o diff cobre o que está no disco.

Campos pessoais tocados: nenhum campo novo. Só o texto da discursiva, que já existia (`resposta_discursiva`), e o diff não mexe em schema, migration nem DTO.

Fora da tabela de dados do docs/lgpd.md: nenhum.

Autorização por objeto: ok. O diff melhora a regra 20, item 6:
- `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts:24-27`: as duas conferências trocaram de ordem. O número de uma objetiva agora responde o 404 do inexistente também na atividade encerrada, e antes isso revelava `ATIVIDADE_ENCERRADA`. A ordem anterior se mantém: inexistente, depois papel (`recusarNoPapel`, que também responde 404), e só então o estado.
- `discursiva-isolamento.int.test.ts:124-131`: um caso novo prova isso comparando o corpo inteiro do erro, sem o `requisicaoId`, com o do id inexistente.
- `discursiva-isolamento.int.test.ts:133-142`: o caso do professor e da coordenação comparava só status e código. Agora compara o corpo inteiro com o do inexistente.
- Há bloco de mutação para a inversão no `5_task.md`.

Logs: limpos.
- `resposta-discursiva.int.test.ts:340-344`: o caso ganhou um controle. Um `PUT` que gera erro precisa escrever a linha `"evento":"http.erro"` sem a sentinela. Isso prova que o logger está vivo na captura e dá valor à conferência de que o texto não aparece na gravação aceita. A sentinela é sintética (`Sentinela sintética do texto ${randomUUID()}`).
- A linha `http.erro` de `packages/core/src/error/all-exceptions.filter.ts:68` só leva status, código e o erro resumido sem pilha.

Auditoria: não se aplica a este diff. Nenhuma ação que a regra 20, item 10, obriga foi tocada.

Envio externo: nenhum. O comentário da classe (`resposta-discursiva.service.ts:8`) agora cita a regra 70, item 2a, e diz que o arquivo não chama a porta de IA. O diff não tem import novo.

Seed/fixture: sintético. Os textos dos testes são "Texto sintético…". O `carga-prova.ts` só ganhou o `compose pull k6` antes dos tokens, e a carga usa os alunos sintéticos que o próprio driver gera. A linha [C] do `5_task.md` e os itens novos do `TODO.md` trazem só contagens, tempos e tamanhos, sem id, nome ou texto.

Correções exigidas na rodada anterior: nenhuma. As recomendações de privacidade da 1ª rodada estão registradas:
- `consultaDaSequenciaGravada` entrou no item do `TODO.md` sobre métodos de repository públicos usados só no `EXPLAIN`, com dono na retro.
- O `max` no `texto` do schema virou item do `TODO.md`, com dono na tarefa 12.0.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:128`: o laço das discursivas 4 e 5 faz dois `PUT` por número, um para ler o status e outro para ler o código. O resultado está certo, porque as duas gravações são recusadas e `textosEm(id)` confirma zero, mas guardar a resposta numa variável deixa o caso mais claro.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 02:21:35 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. A inversão em `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts:26-27` alinha o código à §4 ("`numero` fora das discursivas é 404"), que agora vale também com a atividade encerrada. A linha "Carga" do `cenarios.md` §5 passou a trazer os 360 a 420 s, que a tabela de divergências cita.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

A rodada 1 não exigiu correções. Conferi os oito itens da ordem `.processo/ordens/5_task-r1.md` contra o diff, e os oito entraram:
1. **Ordem das conferências.** As duas foram invertidas, o comentário diz que a ordem não se inverte, e há caso novo com bloco de mutação. A remoção do bloco de `recusarNoPapel` tem motivo escrito em "Mutações": a aplicação no papel nunca tem discursiva, então o `numero` já responde 404 com ou sem essa linha. O motivo procede.
2. **Comentário da classe.** Agora cita a regra 70, item 2a.
3. **Log na gravação aceita.** O controle prova que o logger está vivo na captura (`http.erro` presente, sem o texto), e há bloco de mutação no `all-exceptions.filter.ts`.
4. **Professor e coordenação.** O caso compara o corpo inteiro com o do id inexistente (`semRequisicao`).
5. **`textosDasDiscursivas`.** O parâmetro passou a ser obrigatório, e o bloco de mutação foi ajustado.
6. **Imagem do k6.** `subirOCompose` roda `compose pull k6` antes de `prepararOCenario`, portanto antes de emitir os tokens. A linha [C] guarda a hipótese antiga e acrescenta a explicação dos revisores.
7. **`cenarios.md`.** A linha da carga traz o intervalo de 360 a 420 s.
8. **`TODO.md`.** Os itens novos têm dono no formato dos vizinhos, e `consultaDaSequenciaGravada` entrou no item que já existia. A tabela "Recomendações sem aplicar" foi copiada.

Recomendações:
- `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:34`: o laço faz dois `PUT` por número e lê o status de um e o código do outro. Uma chamada só, comparada com `[status, codigo]`, deixa o caso mais legível e não dobra a requisição.
- `tasks/prd-discursiva-e-redacao/5_task.md`: a linha [C] já passa de um parágrafo inteiro numa célula. Vale levar o histórico das corridas de 00:00 e 00:26 para uma nota abaixo da tabela.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 02:22:05 · `tasks/prd-discursiva-e-redacao/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos (rodada 2, só o diff desde a 1ª):**
- Item 1 da ordem: o número de uma objetiva em atividade encerrada responde o mesmo 404 de um número inexistente, e o de uma discursiva responde `ATIVIDADE_ENCERRADA`.
- Item 3: o caso do log da gravação aceita mostra que o logger estava gravando durante o teste.
- Item 4: a professora e a coordenação recebem o corpo inteiro igual ao da atividade inexistente, e não só o mesmo status e código.
- Item 5: o parâmetro `tentativaNova` passou a ser obrigatório, sem mudar o comportamento.
- Item 6: `subirOCompose` sobe o compose e baixa a imagem do k6 antes de emitir os tokens.
- A retirada do bloco de mutação de `recusarNoPapel`, com o motivo escrito.

**Cobertos:**
- **Item 1.** O caso novo está em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:124-131`. O bloco que inverte as duas conferências fica vermelho pelo motivo certo: com o estado conferido primeiro, o número 1 numa atividade encerrada responde 409, e o caso espera o 404 do inexistente. O caso também confere que nada foi gravado (`textosEm(id)` igual a 0).
- **Item 3.** `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:340-344` faz uma chamada de controle: o mesmo texto vai para uma atividade inexistente, e a linha `http.erro` precisa aparecer na saída capturada. O bloco que tira o `logger.warn` de `all-exceptions.filter.ts` derruba exatamente essa linha.
- **Item 4.** `discursiva-isolamento.int.test.ts:136-141` compara o corpo inteiro, com o `semRequisicao`, para cada papel, e confirma que nada foi gravado.
- **Item 5.** O bloco de mutação de `textosDasDiscursivas` foi atualizado para passar `false` explicitamente, o que segue matando a regra de "quem cria a tentativa não vai buscar texto salvo".
- **Item 6.** Os casos do driver ficam sem bloco de mutação, com o motivo escrito: só rodam com o compose de carga de pé.
- **Bloco de `recusarNoPapel`.** A retirada se sustenta:
  - Depois da inversão, o número de uma objetiva já responde 404 antes de qualquer conferência do estado.
  - A aplicação no papel nunca tem discursiva: a rota recusa com `MODO_INVALIDO` e o banco não deixa o modo mudar depois.
  - O caso "a prova no papel responde como a que o aluno não alcança" segue verde e prova o que a rota entrega.
- `npx vitest run --project integracao apps/api/src/atividade/discursiva/`: 3 arquivos, 42 casos verdes.
- Não há `.skip`, teste comentado, mock da regra nem chamada de IA no diff.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `tasks/prd-discursiva-e-redacao/5_task.md:108`, o texto diz "as 26 estão nos itens 1, 2, 4, 5 e 7". O `--faltando` de agora lista também `carga-prova.ts:384-385` (`subirOCompose`), que é o item 9. A frase deveria dizer "itens 1, 2, 4, 5, 7 e 9". O item 8, `recusarNoPapel`, não aparece no `--faltando` e está ali só como motivo da retirada do bloco.
2. Em `discursiva-isolamento.int.test.ts:129`, cada número de discursiva chama `rotas.escrever` duas vezes, uma para o status e outra para o código. Uma chamada só, guardada numa variável, deixa o caso mais claro e confere o status e o código da mesma resposta.
3. O nome do caso em `resposta-discursiva.int.test.ts:232` ainda diz "também depois de encerrada". Ele não prova mais o `recusarNoPapel`, e o nome poderia dizer só o que a rota entrega.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-06 02:22:21 · `tasks/prd-discursiva-e-redacao/5_task.md`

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

Rodada anterior: nenhuma correção era obrigatória. Conferi o diff entre `5e47ff6` e `ca41198`. Os arquivos de `discursiva/` no disco são idênticos aos da árvore `ca41198`. O typecheck de `apps/api` e de `infra` passa, e `infra/test/carga-prova.test.ts` também (33 de 33). Não rodei os testes de integração, para não subir o compose de teste ao lado dos outros andares que já estão de pé.

O que o diff mexe no caminho quente:
- A ordem das conferências mudou em `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts:26-27`. Agora vem primeiro `limiteDeCaracteres === null` (404) e depois o estado. Isso continua dentro da transação, com a aplicação travada em `for share` e a tentativa em `for update`. A proteção contra corrida (encerramento e duas abas) fica igual, e a ordem nova não abre caminho para gravar depois do encerramento.
- A mutação nova que inverte as duas linhas tem o teste dela em `discursiva-isolamento.int.test.ts:124-131`. O `numero` 0 cai no `ZodValidationPipe` com `NAO_ENCONTRADO` e responde igual ao inexistente, como o teste espera.
- Em `infra/scripts/carga-prova.ts:379-389`, o `subirOCompose` roda `compose pull k6` antes de qualquer token. Confirmei com `docker compose --dry-run pull k6`, nos dois arquivos do compose de carga, que o serviço do profile `carga` é baixado quando aparece pelo nome. Isso fecha a causa provável da corrida de 00:00 que reprovou. O resultado é testado pelo código de saída de cada comando.
- Em `minha-atividade.service.ts`, o parâmetro `tentativaNova` virou obrigatório e a `prova` passa `false`. O comportamento não muda, e a mutação da 5.0 foi ajustada para isso.
- O caso de log agora tem controle (a linha `http.erro` aparece na captura, sem o texto). Antes, a ausência do texto não provava nada, porque não havia prova de que o log estava sendo capturado. Agora prova.
- A corrida de registro da carga, com o WAL, o `max_wal_size` da VPS e o p95 com 20 discursivas e rubrica 6 × 6, agora tem dono no `TODO.md`.

Recomendações:
- Em `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts:34`, cada `numero` dispara dois `PUT` só para ler o status e o código. Basta guardar uma resposta e comparar `[status, corpo.erro?.codigo]`. O teste fica mais barato e prova a mesma coisa.
- A corrida de 06/12 continua valendo só como ensaio. Até a corrida de registro do `TODO.md` rodar, não citem os números da linha [C] como capacidade, e nisso entra a folga do WAL, de 179 MB contra o teto de 205 MB.
