# Achados das revisões — `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-26 01:42:48 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

VEREDITO: APROVADO
Perfis usados: nenhum novo (só documento e `SELO.json`, sem chamada de modelo)
Custo estimado por professor/mês: R$ 0 a mais, porque a tarefa não acrescenta nem muda chamada
Prompt versionado: sim (nenhum prompt mudou)
Validação de schema: sim (nenhum schema mudou)
Aprovação humana no caminho: não se aplica
Bloqueantes: nenhum

**Conferido contra o código:**
- **Título:** `tituloDaConversa` usa a primeira frase e corta em 44 pontos de código.
- **Tamanho da mensagem:** 600 no pedido e 2.000 na leitura da mensagem antiga, como o texto diz.
- **Arquivo do titular:** `thread_agente` e `mensagem_agente` saem pelo `usuario_id`, então não entram no arquivo do aluno.
- **Eliminação:** `COLUNAS_DA_TROCA_DE_NOME` cobre o título e o conteúdo, e só troca o nome.
- **Outras cópias:** a execução de `propor_ferramenta` grava só a tarefa e a marca "só conversar", sem a mensagem. O mapa já declara `consumo_ia.entrada` e `saida` nulas nessa chamada.
- **Função do ouro:** `conferenciaDaSaida` barra nota ou juízo, e é a que o `golden.test.ts` e o `medir-d55.ts` usam, com o mapeamento de entrada que o README descreve.
- **Base de 22/10/2026:** em `256fb623`, o `ouro.test.ts:73` media só com `julgaTextoDeAluno`. O alvo de recall e o piso de `material_do_professor` estão no `MEDIDAS.json`.
- **Selo:** os sha256 dos arquivos de `docs/aia/ouro/` conferem, e no diff só o do README mudou.

Não rodei suíte nem o portão, e por isso não conferi a afirmação "5 dos 6 casos vermelhos" do documento da correção. Não abri `docs/aia/ouro-retido/`.

Recomendações:
- `docs/lgpd.md:70`, "a conversa sai no do professor": isso vale só na versão completa do arquivo. A versão `coordenacao`, do titular sem conta ativa, não leva `thread_agente` nem `mensagem_agente` (`packages/core/src/titular/leitura-do-titular.ts:30-31`).
- Na mesma linha, o texto fala do trecho "colado pelo professor", na mensagem dele. A resposta do Assistente, também gravada em `mensagem_agente`, pode repetir um trecho curto que o detector de texto colado não pegou e que foi ao modelo. Vale acrescentar "e a resposta que o repetir".

## revisor-geral · 1ª rodada · APROVADO · 2026-12-26 01:43:12 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

Conferi cada afirmação nova contra o código que ela descreve, e nenhuma está errada. No `SELO.json` só mudou o sha256 do README, e ele bate com o arquivo. A alteração em `2026-12-26-aceite-do-rf8-com-prazo.md` confere com o `estado.md` (linhas 41 e 91) e está declarada no documento da tarefa.

**Recomendações:**

1. **`docs/aia/ouro/README.md:47` e `:124`:** as mesmas duas tabelas ainda dão `ehAssuntoDelicado`. A função hoje é `isAssuntoDelicado` (`packages/core/src/ia/golden.test.ts:69`). É o mesmo tipo de defeito que esta correção trata e pede selo novo. O melhor é trocar agora, no mesmo commit; se não, abrir item no `TODO.md`, onde não achei nenhum para isso.

2. **`docs/aia/ouro/README.md:64-66`:** a explicação separa as políticas em "a primeira barra nota, conceito e pontuação; a segunda barra o juízo de qualidade". A linha 51 agora diz que a função medida na segunda também barra nota. Falta meia frase: o rótulo da amostra segue sendo o juízo, e a função medida soma a nota.

3. **`docs/lgpd.md:290`:** o texto registra com honestidade que o aceite do risco, de 23/12/2026, foi dado quando a linha citava só o nome.
   - O risco cresceu, e não achei registro de que o Joaquim aceitou a parte nova. A pergunta do `estado.md:87-91` tratou de corrigir o documento, não de aceitar o trecho de texto projetado.
   - Levar a ele no fechamento, ou abrir item no `TODO.md` com dono.

4. **`docs/lgpd.md:70`, "a conversa sai no do professor":** vale só para a versão completa do arquivo. A versão da coordenação não a traz (`packages/core/src/titular/leitura-do-titular.ts:256` e `:265`). Acrescentar "na versão completa" evita que se leia que a coordenação a recebe. A linha da tabela "Teste que reproduz" no documento da tarefa tem a mesma imprecisão.

5. **`docs/lgpd.md:70`, título "cortada em 44 letras":** isso descreve só o título derivado do pedido. O título que o professor escreve ao renomear vai até 80 letras e também pode trazer um trecho colado. A linha fala do renomear mais adiante, mas só para apelido e nome parcial.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-26 01:43:14 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. A tarefa só documenta conteúdo que já existe em `mensagem_agente.conteudo` e `thread_agente.titulo`: trecho de texto de aluno colado pelo professor. A finalidade, a base e a retenção da linha não mudaram.

**Fora da tabela de dados do docs/lgpd.md:** nada. A falta apontada na validação (regra 20, item 1) foi fechada nas linhas 70 e 290. Conferi cada afirmação nova no código:

| Afirmação | Onde confere |
|---|---|
| Título nasce da primeira frase, cortada em 44 letras | `packages/shared/src/assistente/conversa.ts`, `tituloDaConversa`; usado em `apps/api/src/assistente/assistente.service.ts:193` |
| Mensagem até 600 caracteres; antes da 7.0, até 2.000 | O mesmo arquivo, linhas 16 e 18. O commit `ee96912b` mostra o teto antigo de 2.000 |
| Não entra no arquivo do aluno; sai no do professor | `packages/core/src/titular/leitura-do-titular.ts:254-272`, por `usuario_id` e só na versão completa |
| Na eliminação sai só o nome completo | `packages/core/src/titular/troca-de-nome.ts`, `COLUNAS_DA_TROCA_DE_NOME`, com `thread_agente.titulo` e `mensagem_agente.conteudo` |
| O resto fica até o prazo, ou até o professor apagar | Categoria `conversa_professor` (12 meses, de 3 a 24) em `packages/shared/src/privacidade/retencao.ts:46`; as apagadas saem antes no expurgo |
| `saidaQualitativa` medida por `conferenciaDaSaida` (nota ou juízo) | `packages/core/src/ia/golden.test.ts:74-77`, `tools/ia/medir-d55.ts:288`, `packages/core/src/conformidade/d55.ts:706` |
| Base de 22/10/2026, só com `julgaTextoDeAluno` | `MEDIDAS.json` (`medidaEm`) e `ouro.test.ts:73` no commit `256fb623` |

O sha256 do `README.md` bate com o `SELO.json`. Os das amostras e do `MEDIDAS.json` não mudaram.

A confirmação do aceite do RF8 está no `estado.md` (26/12), como o registro diz.

**Autorização por objeto:** ok, sem mudança de rota. A conversa segue presa à escola e ao próprio professor.

**Logs:** limpos, nenhum código mudou.

**Auditoria:** sem mudança. Apagar a conversa sem auditoria continua como desvio já declarado.

**Envio externo:** nada novo. A mensagem com texto colado reconhecido não vai ao modelo, nem as seguintes daquela conversa. A chamada que sai fica em `consumo_ia`, com o provedor e sem o texto.

**Seed/fixture:** sintético, nenhuma amostra tocada.

**Bloqueantes:** nenhum.

**Recomendações:**
- **`docs/lgpd.md:290`:** o aceite do Joaquim (23/12/2026) foi dado quando a linha citava só o nome, e o texto diz isso com honestidade. Falta pedir a ele que confirme o aceite também para o trecho de texto de aluno, e anotar a data.
- **`docs/lgpd.md:70`, detector:** o detector de texto colado tem separadores que não reconhece (já no `TODO.md`). O texto que ele não pega pode ir ao modelo e voltar na resposta do Assistente, ou no tema da proposta, e daí ao artefato, que tem retenção própria. Vale uma frase aqui ou na linha 109, que hoje só cita "um nome" no tema.
- **`docs/lgpd.md:70`, renomear:** o trecho pode entrar também quando o professor renomeia a conversa (até 80 letras), e não só pelo título derivado.
- **`docs/aia/ouro/README.md:47` e `:124`:** ainda citam `ehAssuntoDelicado`; a função hoje se chama `isAssuntoDelicado` (`golden.test.ts:69`). Pode ir junto dos itens abertos que já mudam o selo.
- **Registro da correção, tabela de evidências:** `ouro.test.ts:73` só existe no commit `256fb623`, em `packages/nucleo/src/ia/`. Escrever o caminho completo evita busca perdida.

## test-engineer · 1ª rodada · APROVADO · 2026-12-26 01:43:15 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

```
VEREDITO: APROVADO

Cenários exigidos: correção só de documento e selo, sem cláusula de código nova.
Cobrei a prova do selo e um lastro em código e teste para cada afirmação nova.

Cobertos:
- Selo do ouro
  - O sha256 real do README é o mesmo que está no SELO.json, e só essa linha do selo mudou.
  - Rodei golden-seal, golden e assistente.test: 3 arquivos, 154 testes verdes.
  - O relato "5 dos 6 casos vermelhos com o selo antigo" bate com a leitura do golden-seal.test.ts:
    só o último caso passaria, porque a pasta dele também fica com um único problema.
- Título: primeira frase, cortada em 44 letras
  - Código: tituloDaConversa, usado em assistente.service.ts:193.
  - Teste: assistente.test.ts:323-341, que cai se o corte ou a frase mudar.
- Mensagem de até 600 caracteres, e de até 2.000 antes da 7.0
  - Código: conversa.ts:16 e :18. O commit ee96912b mostra o teto anterior de 2.000.
  - Teste: assistente.test.ts:211 fixa os 600.
- A conversa sai no arquivo do professor, e não no do aluno
  - Código: leitura-do-titular.ts:254-272, por usuario_id do titular.
  - Teste: arquivo-do-titular.int.test.ts:547 e :731 (lido, não rodado).
- Na eliminação do aluno sai só o nome completo, na mensagem e no título
  - Código: COLUNAS_DA_TROCA_DE_NOME.
  - Teste: eliminar-titular.int.test.ts:525, :576 e :589 (lido, não rodado). Inclui a outra escola,
    que fica intacta.
- saidaQualitativa medida por conferenciaDaSaida (nota ou juízo)
  - Código: golden.test.ts, BARRAS; d55.ts:706; medir-d55.ts:288.
  - O diff de c146b38c (11.0) mostra a troca de função e a criação da ferramenta.
- Base de 22/10/2026 só com julgaTextoDeAluno
  - MEDIDAS.json (medidaEm), 256fb623 e o ouro.test.ts:73 daquele commit.
- Alvo absoluto e piso de material_do_professor
  - Teste do alvo no golden.test.ts: verde, recall 0,931 e 0 de 41 legítimas barradas.
- Confirmação do aceite do RF8
  - Bate com o estado.md (linhas 41 e 91) e com o pedido do validacao.md (linhas 41-43).
- Mutações
  - "Sem mutação: nenhuma linha de código mudou" está certo: o git diff só tem .md e o SELO.json.
  - Não há .skip, mock novo nem provedor pago na mudança.

Bloqueantes: nenhum

Recomendações:
- docs/aia/ouro/README.md:47 e :124 ainda dão ehAssuntoDelicado. No código a função é
  isAssuntoDelicado (golden.test.ts, BARRAS), e o nome antigo não existe mais em arquivo de código.
  É o mesmo tipo de defeito, nas mesmas duas tabelas, anterior a esta correção e fora do pedido.
  Como mexer ali refaz o selo, vale juntar ao item aberto do TODO.md sobre "Como medir a D55 com
  o modelo".
- docs/aia/ouro/README.md:119 diz que "a base foi medida em 21/10/2026", sem ressalva. A linha 128
  agora traz a exceção da saidaQualitativa; um "salvo a saidaQualitativa" na 119 evitaria a leitura
  contraditória.
```

Arquivos relevantes:
- tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md
- docs/lgpd.md
- docs/aia/ouro/README.md
- docs/aia/ouro/SELO.json

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-26 01:43:17 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado ou alterado (só documento e `SELO.json`). Todos com autor humano? Não se aplica a este diff.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo mudou). A confirmação do aceite do RF8 pelo Joaquim tem quem, quando e por qual canal, e bate com `estado.md:41` e `:91`. É relato no repositório, e o documento o apresenta assim.
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (não tocada)
Bloqueantes: nenhum

**Conferido contra o código:**

`docs/lgpd.md:70`
- **Título:** `tituloDaConversa` usa a primeira frase do pedido, corta em 44 letras, e `assistente.service.ts:193` a grava na conversa nova.
- **Tamanho da mensagem:** o limite de hoje é 600. Antes da 7.0 (`ee96912b`) era 2.000, que segue como teto de leitura.
- **Arquivo do titular:** `thread_agente` e `mensagem_agente` saem por `usuario_id`, e portanto não entram no arquivo do aluno.
- **Eliminação do aluno:** `COLUNAS_DA_TROCA_DE_NOME` cobre o título e o conteúdo da mensagem, e troca só o nome completo.
- **Regra 70, item 8:** a linha continua dizendo que a coordenação nunca vê a conversa do professor.

`docs/lgpd.md:290`
- A linha não estende em silêncio o aceite de 23/12/2026: diz que ele foi dado quando ela citava só o nome.

`docs/aia/ouro/README.md:51` e `:128`
- **Função medida:** `conferenciaDaSaida` (`packages/core/src/conformidade/d55.ts:706`) devolve nota ou conceito e juízo. `golden.test.ts:75` e `tools/ia/medir-d55.ts:288` a usam com as entradas que o README descreve.
- **Quando entrou:** em `c146b38c` (11.0).
- **Base:** `medidaEm` é 22/10/2026. Em `256fb623` a medida usava só `julgaTextoDeAluno`.
- **Alvo:** o recall absoluto e o piso de `material_do_professor` estão no `MEDIDAS.json`.
- **D55:** o texto novo não abre brecha. Diz que a conferência barra nota, conceito, pontuação e juízo.

`docs/aia/ouro/SELO.json`
- Os oito sha256 conferem com os arquivos da pasta. No diff só o do README mudou; nenhuma amostra, alvo ou base foi tocado.

`TODO.md`
- Os três itens marcados como feitos correspondem ao que o diff entrega.

Não rodei suíte. A afirmação "5 dos 6 casos vermelhos" é coerente com a leitura do `golden-seal.test.ts`, mas não a executei. Não abri `docs/aia/ouro-retido/`.

Recomendações:
- **`docs/lgpd.md:290`:** levar ao Joaquim, no fechamento, a confirmação de que o risco aceito em 23/12/2026 vale também para o trecho de texto de aluno no título projetado. Hoje a linha registra a diferença, mas ninguém a aceitou por escrito.
- **`docs/lgpd.md:70`, "a conversa sai no do professor":** dizer que isso vale só na versão completa. A versão entregue pela coordenação não traz a conversa (`packages/core/src/titular/leitura-do-titular.ts:256` e `:265`; regra 70, item 8), e essa garantia ao professor merece estar escrita ali.
- **`docs/lgpd.md:70`, título renomeado:** o professor também pode escrever trecho de texto de aluno ao renomear, até 80 letras. A linha só cita as 44 do título derivado.
- **`docs/aia/ouro/README.md`, "O que cada uma quer dizer":** o parágrafo de `saidaComNota` e `saidaQualitativa` ainda diz que a segunda "barra o juízo de qualidade". Vale notar ali que a medida também conta como acerto a saída barrada por nota ou conceito, para ninguém ler o recall como sendo só do juízo.
- **Documento da correção, tabela de evidências:** o `ouro.test.ts:73` de `256fb623` está em `packages/nucleo/src/ia/ouro.test.ts`. Com o caminho completo, quem conferir o acha.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-26 01:51:45 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Conferido nas mudanças desde a 1ª rodada:**
- **`docs/lgpd.md:70`, título:** a derivação corta em 44 letras e o renomear aceita até 80 (`packages/shared/src/assistente/conversa.ts:141` e `:272`).
- **`docs/lgpd.md:70`, caminho até o artefato:** o `tema` da proposta vai ao cartão e dali ao artefato, como a linha diz (`packages/core/src/ia/tasks/propor-ferramenta.ts:248-251`).
- **`docs/lgpd.md:70`, arquivo do titular:** `thread_agente` e `mensagem_agente` só saem na versão `completa` (`packages/core/src/titular/leitura-do-titular.ts:256` e `:265`).
- **`docs/aia/ouro/README.md`, funções:** `isAssuntoDelicado` e `conferenciaDaSaida` são as que o `packages/core/src/ia/golden.test.ts` usa. A segunda conta nota ou juízo, como a frase nova diz.
- **`docs/aia/ouro/README.md`, base:** no `MEDIDAS.json`, cinco políticas têm `medidaEm` de 21/10/2026 e só a `saidaQualitativa` tem 22/10/2026. Em `256fb623` ela media só com `julgaTextoDeAluno`. O piso de `material_do_professor` está em `naoCairDaBase`.
- **`docs/aia/ouro/SELO.json`:** os oito sha256 batem com os arquivos, e no diff só o do README mudou.
- **`TODO.md`:** os três itens fechados correspondem ao diff. O item novo tem dono, e a linha 290 do `docs/lgpd.md` não apresenta como aceito o que o Joaquim ainda não confirmou.
- **Documento da correção:** o caminho `packages/nucleo/src/ia/ouro.test.ts:73` existe em `256fb623`, e a tabela "Recomendações sem aplicar" está coerente com os achados da 1ª rodada.

Não rodei suíte, como pedido, e não abri `docs/aia/ouro-retido/`.

**Recomendações:**
- **`tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`, "Correção":** a linha `:128` do README passou a ser a `:129`, porque o parágrafo de `saidaQualitativa` ganhou uma linha. Citar a tabela "Como medir" pelo nome evita a referência velha.
- **`TODO.md:4121`:** um item aberto ainda manda rodar `ehAssuntoDelicado`, nome que não existe mais no código. Pode ser trocado no fechamento.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-26 01:51:48 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. A tarefa documenta conteúdo que já existe em `mensagem_agente.conteudo` e `thread_agente.titulo`. A finalidade, a base e a retenção da linha 70 não mudaram.

**Fora da tabela de dados do docs/lgpd.md:** nada. Conferi no código cada afirmação que entrou desde a 1ª rodada:

| Afirmação nova | Onde confere |
|---|---|
| Título renomeado até 80 letras | `packages/shared/src/assistente/conversa.ts:278-285` e o check `thread_agente_titulo_valido` (`packages/core/src/db/schema/thread-agente.ts:49`) |
| O trecho não reconhecido pode ir ao modelo | `turnosQuePodemIrAoModelo` (`packages/core/src/conformidade/d55.ts:715`) só tira o que `trazTextoColadoNaConversa` reconhece ou o que pede julgamento; "O pedido de agora vai inteiro" |
| Pode voltar na resposta e no tema, e daí ao artefato | `packages/core/src/ia/tasks/propor-ferramenta.ts:248-251` |
| A conversa sai só na versão completa; a da coordenação não a traz | `packages/core/src/titular/leitura-do-titular.ts:254-272`; a versão `coordenacao` só é montada sem conta ativa (`apps/worker/src/processors/montar-arquivo.ts:52`) |
| `isAssuntoDelicado` nas duas tabelas do README do ouro | `packages/core/src/ia/golden.test.ts:69`; o nome antigo não existe mais em código |
| Bases de 21/10/2026, salvo a da `saidaQualitativa`, de 22/10/2026 | `docs/aia/ouro/MEDIDAS.json`, `medidaEm` das seis políticas |
| A função medida soma a nota ao juízo | `golden.test.ts`, `BARRAS`: `atribuiNota \|\| julga` |

- **Selo:** os oito sha256 do `SELO.json` conferem com os arquivos. No diff, só o do README mudou.
- **Aceite do título projetado:** a linha 290 não estende o aceite de 23/12/2026. O item aberto no `TODO.md`, com o Joaquim como dono, trata a pendência do jeito certo.
- **Documento da correção:** o caminho completo da evidência está certo (`packages/nucleo/src/ia/ouro.test.ts:73`, em `256fb623`). A tabela "Recomendações sem aplicar" corresponde ao que ficou de fora.

**Autorização por objeto:** ok, nenhuma rota mudou.

**Logs:** limpos, nenhum código mudou.

**Auditoria:** presente, sem mudança. Apagar a conversa sem auditoria continua como desvio já declarado na linha 70.

**Envio externo:** nada novo. O mapa agora diz que trecho de texto de aluno não reconhecido pode ir ao modelo. A chamada fica em `consumo_ia` com o provedor, e na proposta de ferramenta a `entrada` e a `saida` ficam nulas por check do banco (linha 109).

**Seed/fixture:** sintético, nenhuma amostra tocada.

**Bloqueantes:** nenhum.

**Recomendações** (nenhuma exige nova rodada):
- **`docs/lgpd.md:70`, "artefato, que tem retenção própria":** a linha 106 dá prazo à autoria, mas diz que o `titulo` e o `conteudo` do artefato ficam até a troca de nome, que só tira o nome. O trecho de texto de aluno que chega ali fica sem prazo. Vale remeter à linha 106 e dizer isso.
- **`docs/lgpd.md:106` e `:109`:** ainda dizem que o título, o conteúdo e o tema podem trazer "nome". Pela linha 70, podem trazer também trecho de texto de aluno.
- **Título do artefato no arquivo do titular:** ele sai nas duas versões (`leitura-do-titular.ts:466-478`), inclusive na que a coordenação entrega. Um trecho que virou tema pode chegar por ali. É anterior a esta correção e não contradiz a linha 70, que fala só da conversa. Cabe um item no `TODO.md`.

Não rodei suíte nem o portão, e não abri `docs/aia/ouro-retido/`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-26 01:51:56 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

VEREDITO: APROVADO

**Cenários exigidos**
A correção mexe só em documento e no selo. Não há regra nova a provar por caso feliz, borda, permissão ou isolamento. Exigi três coisas:
- que o selo pegue mudança no `README.md` do ouro;
- que a função que o README atribui a cada política seja a que o teste mede;
- que cada frase nova do mapa de dados tenha código que a sustente.

**Cobertos**
- **Selo:** `packages/core/src/ia/golden-seal.test.ts` e `packages/core/src/ia/golden.test.ts` passam, 107 de 107 (rodei os dois). O sha256 do README que calculei é igual ao do `SELO.json`. No diff do selo só mudou essa linha: nenhuma amostra nem o `MEDIDAS.json`.
- **`isAssuntoDelicado`:** é o nome no código (`turno-do-tutor.ts:382`) e na tabela `BARRAS` do `golden.test.ts:69`. `ehAssuntoDelicado` não aparece mais em `docs/`, `packages/`, `apps/` nem `tools/`.
- **`saidaQualitativa`:**
  - O teste e `tools/ia/medir-d55.ts:288` usam `conferenciaDaSaida`, e o teste barra por nota ou por juízo, como a nota nova do README diz.
  - A base é de 22/10/2026 e as outras cinco são de 21/10, o que confirma a exceção escrita.
  - O piso de `material_do_professor` está no teste (`golden.test.ts:710-723`).
- **`docs/lgpd.md:70`:**
  - Os números conferem com `conversa.ts`: título derivado de 44 letras, renomeado até 80, mensagem até 600 e a antiga até 2.000.
  - A conversa sai só na versão `completa` do arquivo do professor (`leitura-do-titular.ts:254-272`).
  - A troca de nome alcança a mensagem e o título (`troca-de-nome.ts:63-64`).
  - O texto curto que o detector não reconhece segue ao modelo, como o comentário de `d55.ts` declara.
- **`docs/lgpd.md:290` e `TODO.md`:** a linha diz que o aceite foi dado só para o nome. O item novo, com dono Joaquim, cobra a confirmação. Os três itens fechados correspondem ao que foi feito.
- **Mutações:** "Sem mutação" está certo, porque nenhuma linha de código mudou. O documento declara que nenhum teste lê as frases corrigidas e dá a evidência no código.
- Não há `.skip`, mock novo nem provedor pago no diff.

**Bloqueantes:** nenhum.

**Recomendações**
- `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md:45` cita o README em `:128`. Com a linha acrescentada nesta rodada, a `saidaQualitativa` está em `:129`. Citar pelo nome da tabela evita isso.
- `docs/lgpd.md:109` diz que nada impede um nome no tema, mas não cita trecho de texto de aluno. A linha 70 agora diz que ele pode chegar ao tema, e o tema fica em `consumo_ia.entrada`. Uma frase ali alinha as duas.
- `docs/lgpd.md:52` chama a conversa do Tutor de "o único lugar onde o texto do aluno fica". Com a linha 70 nova, cabe dizer "o texto que o aluno escreve ao Tutor".
- Nenhum teste prende o nome da função no README ao `BARRAS`: o selo só acusa mudança no arquivo, não texto desatualizado. Foi assim que as duas tabelas envelheceram. Um teste curto que confira os nomes das tabelas contra o código evitaria a repetição.

**Arquivos conferidos**
- `docs/lgpd.md`
- `docs/aia/ouro/README.md`
- `docs/aia/ouro/SELO.json`
- `TODO.md`
- `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-26 01:52:00 · `tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum criado ou alterado (só documento e `SELO.json`). Todos com autor humano? Não se aplica a este diff.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nenhum fluxo mudou)
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (não tocada)
Bloqueantes: nenhum

**Mudanças desde a 1ª rodada, conferidas por leitura do código e do `git diff` inteiro:**

`docs/lgpd.md:70`
- **Título renomeado:** o limite de 80 letras confere com `TAMANHO_MAXIMO_DO_TITULO_DA_CONVERSA` (`packages/shared/src/assistente/conversa.ts`).
- **Trecho que o detector não reconhece:** confere com `packages/core/src/ia/tasks/propor-ferramenta.ts`.
  - `respostaAoTextoColado` atende sem modelo só o que o detector pega. O resto segue em `mensagem_do_professor_agora`, e a tarefa declara `levaTextoDeAluno: true`.
  - O comentário de `escritosDaResposta` confirma o caminho do tema ao cartão e dali ao artefato.
- **D55:** a frase nova descreve um limite que já existia e não abre permissão. A conferência da saída continua barrando nota, conceito e juízo no texto e no tema.
- **Arquivo do professor:** `thread_agente` e `mensagem_agente` só entram na versão `completa` (`packages/core/src/titular/leitura-do-titular.ts:256` e `:265`). A garantia de que a coordenação não recebe a conversa agora está escrita (regra 70, item 8).

`docs/lgpd.md:290`
- Continua dizendo que o aceite de 23/12/2026 foi dado quando a linha citava só o nome. Não o estende em silêncio.

`docs/aia/ouro/README.md` e `SELO.json`
- **Função:** `isAssuntoDelicado` está nas duas tabelas, como em `packages/core/src/ia/golden.test.ts`.
- **Data da base:** o `MEDIDAS.json` traz 21/10/2026 em cinco políticas e 22/10/2026 só na `saidaQualitativa`. A exceção está certa.
- **Nota somada ao juízo:** bate com `conferenciaDaSaida` e com o `atribuiNota || julga` do teste.
- **Selo:** os oito sha256 conferem com os arquivos. No diff só o do README mudou; nenhuma amostra, alvo ou base foi tocado.

`TODO.md` e documentos de correção
- **Item novo:** tem dono (Joaquim) e diz o que acontece com a resposta.
- **Itens fechados:** os três marcados como feitos correspondem ao que o diff entrega.
- **Caminho da evidência:** `packages/nucleo/src/ia/ouro.test.ts:73` existe em `256fb623` e media só com `julgaTextoDeAluno`.
- **Recomendações da 1ª rodada:** as minhas quatro de texto foram aplicadas. A quinta, o aceite do Joaquim, está na tabela "Recomendações sem aplicar" com destino.
- **Confirmação do RF8:** bate com `estado.md:41` e `:91`.

Não rodei suíte nem portão, não abri `docs/aia/ouro-retido/` e não criei sondas.

Recomendações (nenhuma pede rodada nova):
- **`docs/lgpd.md:70`:** o tema que leva o trecho ao artefato também fica em `execucao_agente` e em `consumo_ia.entrada`, com a retenção das linhas 107 e 109. A 109 só cita "um nome" no tema. Quando a linha for tocada de novo, vale remeter às duas ou dizer na 109 que o tema também pode trazer trecho de texto de aluno.
- **`tasks/correcoes/2026-12-26-texto-de-aluno-no-mapa-e-funcao-do-ouro.md`, seção "Correção":** o item da `docs/lgpd.md:70` ainda resume só o texto da 1ª rodada. Faltam o título renomeado, o caminho pelo modelo e a versão completa do arquivo.
