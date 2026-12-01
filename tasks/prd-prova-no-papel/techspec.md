# Tech Spec — Prova no papel

**PRD:** `tasks/prd-prova-no-papel/prd.md`
**Status:** implementada em 01/12/2026 (aprovada na revisão da spec, rodada 7, `revisao-spec.md`; o RF10 emendado em 01/12, C1 da validação: medido em emulação até o piloto)

Joaquim, 29/11/2026: leitor próprio, QR pelo `jsqr`; ele fotografa as folhas reais. Testes e telas: `cenarios.md`.

## 1. Resumo da abordagem

`modo = 'papel_foto'`: versões por `sortearOrdem`, uma `folha_resposta` por aluno, PDF do `pdfkit` em memória, leitura
num Web Worker. Sobem código e marcas **na posição do caderno**; o servidor as leva à numeração original, com a origem.
Encerramento da F6.

## 2. Módulos afetados

| Módulo | O quê |
|---|---|
| `packages/core/src/db/schema`, `titular` | §3; classificação; `leitura-do-titular.ts` |
| `packages/shared/src/atividade` | `modo`, `versoes`; contratos da §4; `folha.ts` (geometria do PDF e do leitor); `anuladas` opcional no lote gravado |
| `packages/shared/src/permissao` | `imprimir`, `ler_folha`, `lancar`, `desfazer`, `ver_folhas`: professor `turma_vinculada`, o resto `nunca` |
| `apps/api/src/atividade/prova-no-papel` (novo) | rotas da §4; `cadernos-em-pdf.ts` (precedente `artefato/pdf-do-artefato.ts`, rodapé de IA incluído); `qrcode-generator` no `apps/api` |
| `apps/api/src/atividade` | aplicar; segunda chamada (`quemEnviou` já conta o `papel`, versões novas); `minha-atividade` (§7b); `correcao/lote.ts` |
| `packages/core/src/atividade`, `auditoria` | anulada é erro; as vencidas (§7c); as duas ações (§7) |
| `apps/web/src/areas/professor/prova-no-papel` (novo), `atividades`, `areas/aluno` | §9 |

Fora: `apps/worker`, `apps/realtime`, `apps/despachante`, `infra/`.

## 3. Modelo de dados

```
atividade_aplicada  + modo text not null default 'online_objetiva' (online_objetiva | papel_foto); versoes smallint? (1–4)
                      checks: papel_foto ⇒ avaliativa, janela, duracao_min nulo, versoes não nulo;
                      online_objetiva ⇒ versoes nulo; versoes > 1 ⇒ algum embaralhar
                      gatilho: aberta → encerrada em papel_foto só com `set_config('educa.encerra_papel', 'sim', true)`
                      gatilho (0071): `modo` e `versoes` não mudam depois do INSERT
versao_da_prova     id, escola*, ano_letivo*, atividade_aplicada*, numero* (1–4), ordem* jsonb (formato de tentativa.ordem)
                      unique (escola, atividade_aplicada, numero)
folha_resposta      id, escola*, ano_letivo*, atividade_aplicada*, aluno*, versao* smallint, codigo* text, criada_em*,
                      substituida_em?
                      unique (escola, codigo); unique parcial (escola, atividade_aplicada, aluno) where substituida_em is null
                      FK composta (escola, aluno) on delete cascade; FK composta → versao_da_prova
tentativa_atividade   envio + 'papel' (check do envio trocado); iniciada e enviada na leitura; ordem da versão; check envio = 'papel' ⇒ limite_base_em nulo
                      gatilho BEFORE INSERT OR UPDATE OF envio: envio = 'papel' se e só se papel_foto (fecha o `comecar`; o
                      sentido inverso, papel em online, é da 0071)
resposta_atividade  + origem text? (leitura | conferida | manual), registrada_por uuid?, anulada bool not null default false
                      alternativa perde o not null; checks: (origem is null) = (registrada_por is null); alternativa
                      nula só com origem; anulada ⇒ alternativa nula e origem conferida ou manual
                      gatilho: resposta de tentativa com envio = 'papel' exige origem
```

- Marcas com origem: letra; branco (`alternativa` nula, guarda só a origem); anulada (conta erro).
- `registrada_por`: do contexto, nunca do corpo; sem FK, como `aplicada_por`; gatilho `exigir_equipe_da_escola` quando
  não nulo.
- Só `atividade_objetiva` (gatilho de hoje). `codigo`: 12 caracteres base32 de Crockford, de `crypto.randomBytes`
  (60 bits), novo a cada folha.
- uuidv7; FKs compostas; `folha_resposta` é `trabalho_do_aluno`.
- Migration `0070_prova_no_papel`, à mão, com `lock_timeout` de 5 s; checks em tabela existente `NOT VALID` e
  `VALIDATE`, como a 0068. O encerrar do papel põe o `set_config`.

Com a 1.0, a leitura das respostas ignora a linha sem `alternativa` (o branco lido e a anulada): `respostasPorAluno` da correção de objetiva (`correcao-de-objetiva.repository.ts`) e `respostas` e `responder` de `MinhaAtividadeRepository` (`minha-atividade.repository.ts`) só estreitam o tipo, porque `alternativa` passou a aceitar nulo. A 7.0 e a 10.0 dão a essa linha o diagnóstico e o que o aluno vê.

**A 0071 (Arquiteto, 29/11, antes da 3.0; migration da 3.0, escrita à mão como a 0070).** (a) `tentativa_atividade_envio_do_modo`
nos dois sentidos: o gatilho perde o `WHEN` e a função recusa quando `(modo = 'papel_foto') <> (NEW.envio IS NOT DISTINCT FROM 'papel')` (o `envio` nulo do
`comecar` conta como não papel); aplicação não
achada na escola da tentativa passa, para a FK responder (achado da 1.0). Sem isso, uma tentativa online com `envio = 'papel'`
faria `resposta_atividade_origem_no_papel` recusar o `PUT` do aluno. (b) `atividade_aplicada_modo_imutavel`, `BEFORE UPDATE OF
modo, versoes … WHEN (OLD.modo IS DISTINCT FROM NEW.modo OR OLD.versoes IS DISTINCT FROM NEW.versoes)`: as versões e as folhas
gravadas valem pelo modo e pelas versões do aplicar. A segunda chamada é outra aplicação e não esbarra. As duas expandem: o
código anterior nunca grava `papel` nem muda o modo.

`folhaResposta` e `versaoDaProva` entram em `tools/guardas/tabelas-do-nucleo.mjs`, que a guarda `tabelas-do-nucleo.test.ts` exige para toda tabela nova.

## 4. API

Prefixo `/v1/atividades-aplicadas/:id`. Um só `404 FOLHA_NAO_E_DESTA_PROVA`, para código e `alunoId` (o `alunoId` fora do formato de UUID é `NAO_ENCONTRADO`, do `IdPipe`, como na reimpressão e no lançamento à mão e no desfazer da 6.0).

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| POST | `/v1/atividades-aplicadas` | + `modo`, `versoes` | |
| GET | `/papel/folhas` | — | `{ questoes, alunos: [{ alunoId, nome, codigo?, situacao: sem_folha\|falta\|lida\|manual }], contagens }`: quem tem folha ativa (o transferido também) e, sem folha, os alunos da §6; `questoes`, as linhas da folha (Arquiteto, 29/11) |
| GET | `/papel/cadernos.pdf?alunoId=` | um ou todos | folhas ativas, em ordem alfabética; `attachment`, `no-store`; `429 PDF_OCUPADO` com `Retry-After` e, no envelope, o `motivo` (`instancia`, `usuario` ou `escola`); aplicação sem nenhuma folha ativa: `404 NAO_ENCONTRADO` |
| POST | `/papel/folhas/:alunoId/reimpressao` | — | `{ codigo }`; aluno sem folha ganha a primeira; em paralelo, o código da folha ativa |
| PUT | `/papel/leituras/:codigo` | `{ marcas: [{ posicao, marca: A–D\|branco\|anulada, conferida }], substituir }` | `{ alunoId }`; `anulada` só com `conferida`; `409 LEITURA_DIFERENTE` com as marcas gravadas **na posição do caderno** |
| PUT | `/papel/alunos/:alunoId/respostas` | `{ marcas: [{ posicao, marca }], substituir }` | `204`; por cima de tentativa com outras marcas, só com `substituir` (senão `409`) |
| DELETE | `/papel/alunos/:alunoId/respostas` | — | `204`, mesmo sem respostas |
| PATCH | `/janela` | como hoje | só sem tentativa (o feriado) |
| POST | `/encerrar`, `/segunda-chamada` | como hoje | |
| GET | `/correcao` | — | + por aluno `origem: { leitura, conferidas: questoes[], manual }`, na numeração original (`leitura`: tem resposta lida, `manual`: tem resposta lançada à mão; `conferidas`: as questões que o professor resolveu na tela); + `anuladas` por questão, **só na questão que tem anulada** (sem anulada a chave não existe, e o lote online e o gravado antes da F6b ficam como eram); + `origemDasRespostas: { lidas, conferidas, manuais }` no registro da validação |
| POST | `/correcao/destaques/:alunoId/abrir` | — | + a `origem` do aluno; a questão anulada vem `anulada: true`, `alternativa` nula e `correta: false` (a anulada é resposta, e errada: não é o branco) |
| GET | `/prova` (aluno) | | + `modo` nos dois ramos; + `janela` no `comecou: true`; `tempo.envio` `papel` (entra em `ENVIOS_DA_TENTATIVA`) |
| GET | `/meu-diagnostico` (aluno) | | + `anulada: true` na questão, sem origem |

Nenhuma resposta ao professor traz `versao`, `ordem`, `explicacao` nem o gabarito **do aluno**; o gabarito de cada questão continua só onde a prova online já o mostra ao professor (o resumo por questão e a abertura do destaque). Ao aluno, nunca `versao` nem origem (§7b).

A saída de `POST /v1/atividades-aplicadas`, do `PATCH /janela` e da listagem traz também `modo` e `versoes` (quantas versões o caderno tem, nulo na online): é a aplicação, nunca a versão de um aluno, e é por ela que a tela sabe que a aplicação é no papel. Coordenação, rede e aluno nas rotas do papel recebem o `404` do inexistente, como em toda rota de `atividade_aplicada` (a guarda da matriz; regra 10, item 6), e não `403`. No papel, a extensão de tempo e o tempo adicional respondem `ENTRADA_INVALIDA` **em qualquer estado** (Arquiteto, 29/11): o
modo vem antes do estado, porque no papel não há relógio de aluno, aberto ou não. A extensão de uma prova no papel encerrada é
`ENTRADA_INVALIDA`, não `ATIVIDADE_ENCERRADA` (a ordem de `extensao.service.ts`). O `PATCH /janela` mantém a ordem de hoje
(estado, tentativa, campos), porque mudar o dia vale no papel. No aplicar, `versoes` acima das ordens distintas que o
embaralhar permite (§5, passo 1) é `ENTRADA_INVALIDA`. A recusa é da **conferência compartilhada** (Arquiteto, 29/11):
`camposInvalidosDaProva` recebe `questoes`, opcional, e com ele devolve `versoes`; a tela passa as questões da atividade,
e o service do aplicar a chama de novo com `alvo.questoes` (o artefato lido com escopo, nunca o corpo), sem conta própria.

## 5. Fluxo

1. **Aplicar**: numa transação, ordens, distribuição (alunos ativos embaralhados, em rodízio) e folhas. **As ordens das versões
   são distintas entre si** (Arquiteto, 29/11): a sorteada igual a uma anterior (questões e alternativas) é sorteada de novo, até
   64 vezes, depois `InvariantException`. Sem "embaralhar alternativas", o número de ordens possíveis é n! (n questões): 1 com uma
   questão, 2 com duas. O pedido com mais versões que isso é `ENTRADA_INVALIDA`, como `versoes > 1` sem embaralhar. Com as
   alternativas, há ao menos 24, e nunca recusa. A segunda chamada (9.0) usa o mesmo sorteio. A conta mora num lugar só,
   `ordensPossiveis(questoes, embaralhar)` em `packages/shared/src/atividade/atividade-aplicada.ts` (Arquiteto, 29/11; regra
   00, item 6): a tela, a conferência e `distribuicao.ts` (`ordensDasVersoes`) a importam, e nenhuma outra existe.
2. **Aluno sem folha** (entrou depois): a reimpressão cria a folha na versão com menos folhas ativas (empate: a de
   menor número), com `INSERT … ON CONFLICT (escola_id, atividade_aplicada_id, aluno_id) WHERE substituida_em IS NULL DO
   NOTHING`, relendo a ativa.
3. **Imprimir**: em ordem alfabética, caderno e folha (`folha.ts`: marcas de 8 mm, QR de 25 mm, até 20 linhas); o
   gerador recebe as questões sem `gabarito` nem `explicacao`; aluno a aluno, com `setImmediate` entre eles, medindo.
4. **Ler** (Web Worker): `createImageBitmap` a `LADO_MAIOR_DO_BITMAP_PX` (1280 px na 14.0; 3072 desde a 19.0, "A
   resolução" abaixo), cinza, limiar local, quadrados, homografia, QR no recorte; por
   bolinha, a fração escura do círculo interno: ≤ 0,15 vazia, ≥ 0,60 preenchida (calibrada pela varredura da 19.0, nunca abaixo de 0,60),
   entre elas dúvida. Uma preenchida: a letra; nenhuma: branco; dúvida ou duas: conferência. Câmera: dois quadros iguais.
   Fotos uma por vez, bitmap fechado (o do quadro da câmera, que a tela fecha quando o worker não o fez) e **sem URL de objeto**:
   a foto vai ao worker como `Blob`, e não há URL a revogar nem imagem na tela. Cada leitura tem prazo na tela (15 s), e o estouro
   vira "não abriu". Nome pela lista; código fora dela, o aviso do RF7 sem API.
   Como o leitor da 14.0 faz isto: o limiar local dá a **cobertura de tinta** de cada pixel (de 0, papel, a 1, tinta
   plena, linear), e a "fração escura" é a cobertura média no círculo de 0,6 do raio da bolinha; um limiar duro de 0 ou 1
   por pixel inflava a meia-lua em 0,12 a 0,19 (medido no conjunto gerado) e a deixaria passar por letra. O QR é lido
   no recorte endireitado em até quatro escalas (o `jsqr` é sensível à grade de módulos). **O worker não importa valor do
   `@educa/shared`** (o `zod` o levaria de 29,6 a 51 kB em brotli): a tela manda a geometria da folha
   (`geometriaDaFolha(linhas)`) na mensagem, e é ela que confere o formato do código do QR e o procura na lista. A
   questão em conferência volta com o recorte da linha (5 px por mm), que a tela da conferência (16.0) mostra; a imagem
   inteira nunca sai do worker.
   **Nas fotos reais** (19.0; Arquiteto, 30/11, triagem de `.processo/divergencias/19-leitor-nas-fotos-reais.md`): o leitor da
   14.0 leu 0 das 14 boas sem conferência e perdeu letras da folha 18 sem conferência. Três passos mudam, sem mudar o desenho
   (mesmos resultados por questão, mesmas faixas, mesmo piso, nada sai do worker; a escala do bitmap muda na triagem seguinte,
   "A resolução"):
   - **Marcas de canto.** Entre os quartetos, deixa de valer só a maior área: a marca é quadrado cheio **rodeado de papel** (o
     anel em volta, na cobertura de tinta, quase sem tinta), e o quadrilátero tem a razão das marcas da folha (182 × 269 mm
     entre os centros) dentro do que a perspectiva de até 15° (RF9) deforma; entre os que passam, o de maior área. O bloco do
     fundo (colcha, toalha) que passar nos dois não deixa ler o QR no recorte endireitado (não lida) ou não registra (a folha
     inteira à conferência, abaixo).
   - **Medida da tinta.** A fração escura continua a cobertura média no círculo de 0,6 do raio, com ≤ 0,15 vazia e ≥ 0,60
     preenchida (calibrada pela varredura da 19.0, nunca abaixo de 0,60). Antes de medir, a cobertura passa por um **fechamento** (máximo e depois
     mínimo na vizinhança, de raio em mm fixo): fecha os vãos do rabisco a caneta e não escurece a tinta clara por igual,
     que continua em conferência (PRD §7, "lápis fraco ou caneta clara"). O conjunto gerado da 14.0 segue verde **sem mudar
     como o gerador desenha as bolinhas nem o esperado das 200**: é ele que prova que a meia-lua (até 0,55) não vira letra.
     A escala em que se mede é a de "A resolução", abaixo.
   - **Registro local.** Depois da homografia, cada linha da grade é registrada de novo pelo **contorno impresso** das bolinhas
     dela, numa janela de até ±3 mm em torno de onde a homografia as põe (o passo entre linhas é de 10 mm: a linha vizinha
     nunca entra na janela). O contorno escondido por bolinha cheia usa o deslocamento das outras da linha. Linha sem nenhum
     contorno achado na janela vai inteira à conferência; folha em que menos da metade das linhas registra vai **inteira à
     conferência** (todas as questões, as registradas também), e não é mais não lida (decisão do Joaquim, 30/11, abaixo). O
     quarteto falso da folha 18 fica com o passo das marcas e com o QR, que só se lê no recorte endireitado por marcas certas. O PDF já desenha as bolinhas na própria
     `geometriaDaFolha` (`cadernos-em-pdf.ts`): o desvio de 1,4 a 2,4 mm é do papel, da impressão e da foto, não do gerador.
   **A resolução** (decisão do Joaquim, 30/11, delegada ao Orquestrador; triagem de `.processo/divergencias/19-registro-nao-chega.md`):
   com os três passos a 1280 px, as folhas 01 a 04 não registram. São fotos de 4284 × 5712 em que a folha ocupa 55 a 60% da
   largura: a 1280 px ficam com ≈ 2,3 px/mm e o contorno impresso de 0,3 mm (≈ 0,7 px) some na redução; o pico do contorno
   (0,03 a 0,06) é da ordem do ruído da janela. Centrar a bolinha na mancha de tinta chegou a 13 de 14, e **fica fora**: leva o
   círculo ao centro da meia-lua, e no conjunto gerado 23 dúvidas desenhadas saíram como letra. Valem duas coisas:
   - **(b) O leitor abre a foto a 3072 px.** `LADO_MAIOR_DO_BITMAP_PX = 3072` (decisão do Joaquim, 30/11, delegada ao Orquestrador,
     na parada da 19.6; `.processo/divergencias/19-resolucao.md`). Nenhum N leva as 18 a 13 das 14 com o conjunto gerado verde:
     a bolinha cheia a caneta, rabiscada, mede de 0,55 a 0,65, e tudo que sobe a medida dela (fechamento maior, limite menor, tinta
     plena mais clara) sobe a da rasura em X do gerador, que vira letra. A taxa do RF8 nas reais é **a medida, sem mínimo**,
     com **0 letra errada** sem conferência a todo N, recortada e inteira. Com preenchida desde 0,62 e fechamento de 0,4 mm, as
     reais davam 9 das 14 a 3072, mas 4 rasuras em X do gerado viravam letra a 3072 (o fechamento de 4 px engorda o X de 0,55 a
     0,62–0,65; `.processo/divergencias/19-resolucao-2.md`). **As constantes** (decisão do Orquestrador na delegação do Joaquim,
     30/11) saem de uma varredura a 3072, com a tinta plena fixa em **0,22** do papel: preenchida desde 0,60 a 0,66, a cada 0,01, e
     fechamento de 0 a 0,6 mm, a cada 0,05 mm. Vale a combinação que, ao mesmo tempo, dá (1) 0 letra errada sem conferência nas 18
     reais a 3072 e a 1280, (2) 0 letra no lugar de dúvida nas 80 com dúvida do gerado a N, (3) o conjunto gerado a 1280 verde, e,
     entre as que passam nas três, (4) o **maior número de boas sem conferência** nas reais a 3072; no empate, a de mais folga (o
     limite menos a maior fração medida numa dúvida das 80 a N). A tabela da varredura fica no documento da tarefa, e o número
     de boas, no RF8 e no §9 do PRD, no `cenarios.md` §3 e aqui. **Resultado (19.0, 30/11): preenchida desde 0,60 e fechamento de 0,25 mm; 7 das 14 boas sem conferência a 3072 px** (4 a 1280), com 0 letra errada a 3072 e a 1280, 0 letra no lugar de dúvida nas 80 a N e o gerado a 1280 verde. Das 91 combinações, 21 passam nas três condições de zero; o máximo de boas é 7 (0,25 e 0,30 mm com 0,60), e a de mais folga é a de 0,25 mm (o limite menos a maior fração medida numa dúvida das 80 a N: 0,024; a de 0,30 mm, 0,008).  O limite escolhido é o próprio piso de 0,60 (a meia-lua desenhada vai a 0,55). O gerador, a rasura em X (0,35 a 0,55) e o piso de 0,60 não
     mudam; outro sinal entre rasura e rabisco (a forma: o X deixa cunhas abertas até a borda) fica no `TODO.md`. **A rasura em X
     fica provada pelo caso das 80 a N**; o `gerar-foto.fixture.test.ts` › "a fração pedida…" mede a **fidelidade do gerador**,
     sem fechamento (`fracaoEscura` com `raioDoFechamento = 0`), com as tolerâncias de hoje (0,06 na meia-lua, 0,08 na rasura). A foto menor que ele **não é ampliada** (o
     `resizeWidth` de hoje amplia; a escala é `min(1, lado / maior lado)` também no `createImageBitmap`). O que é em mm (o
     fechamento, a janela do registro, o recorte de 5 px/mm, as amostragens do QR) acompanha a escala da folha pela homografia;
     o que é em px no registro (os passos da busca) cresce com o quadrado dela e pode passar a mm, se o tempo pedir. Tempo (RF10): a
     19.4 mede com a foto de 4284 × 5712 **em emulação, e não em aparelho**: Chromium headless com a CPU a ×4 (Chromebook de
     referência, até 4 s) e a ×2 (celular intermediário, aproximado, até 2 s), o worker rodado na thread da página porque o Chrome
     não limita a CPU de um worker; pior leitura 2,2 s a ×4 e 1,12 s a ×2 (`19_task.md`, "Medidas da 19.4"). Vale assim até o
     piloto (Joaquim, 01/12, C1 da validação); a medida no aparelho vai ao `TODO.md`.
     **Memória:** o pico do worker a N (o intermediário do `createImageBitmap`, o RGBA do canvas, o `getImageData` e os planos do
     leitor, hoje de 25 a 30 bytes por pixel) é medido no Node (`process.memoryUsage().arrayBuffers` em volta da leitura da foto
     de 4284 × 5712 reduzida) e no Chromebook (gerenciador de tarefas do Chrome, a linha do worker); a linha de triagem era
     **128 MB**, só de triagem, e **não para mais a tarefa** (4ª divergência da 19.0, `19-memoria.md`, 30/11: aceita a medida).
     **A medida (19.4, 30/11, Chromium headless desta máquina, sem aparelho):** pico de RSS do renderer menos a base, um renderer
     por foto, **154 a 180 MB com a foto já a 3072** e **303 a 328 MB com a de 12 Mpx** (os ~150 MB de diferença são do
     decodificador do navegador, que abre os 4284 × 5712 antes do `resizeWidth`/`resizeHeight`, fora do código do leitor); no
     Node, o `readFolha` sobre 2304 × 3072 em cinza, 69 a 95 MB, e 104 a 130 MB com a foto decodificada. O RSS é teto (conta o
     que o alocador ainda não devolveu), não a linha do worker no gerenciador de tarefas. N = 3072 e a taxa (7 das 14, 0 errada)
     ficam. Baixar a memória (tabela integral e plano suavizado em tipos menores, ou janela por faixas) muda a medida da tinta e
     refaz a varredura, e a medida no aparelho real fica para depois: as duas vão ao `TODO.md`, não a esta spec. Antes da
     medida, o que se previa: `resizeWidth` ou `resizeHeight` pela orientação (recomendação
     1 da 14.0), `Float32Array` no lugar de `Float64Array`, soltar o plano que não se usa mais. Medido no Node, a 3072 na foto
     inteira: 0,40 s de mediana e 0,53 s no máximo, e 79 MB de pico de leitura, mais 28 MB da foto decodificada. N menor que 3072
     baixa a taxa (acima) e é decisão do Joaquim, não ajuste: se a 19.4 achar 3072 acima de 4 s no Chromebook ou de 2 s no
     celular intermediário, é parada (§13); a memória, não (acima). A câmera pede ao `getUserMedia` a largura ideal de N (`width: { ideal: N }`, na
     `LeituraDeFolhas.tsx`, sem mudar o que a tela mostra), e os dois quadros iguais seguem; o quadro que vier menor é lido no
     tamanho dele, e o piso abaixo o cobre.
   - **(a) O piso.** A folha que ainda não registra vai **inteira à conferência**, e a linha sem contorno, à conferência dela
     (acima). Nenhuma letra entra sem conferência em nenhuma resolução: as 18 também são lidas a 1280 px (as fixtures de hoje,
     960 × 1280), com 0 errada sem conferência e sem exigir a taxa. O recorte da conferência continua o da linha (800 × 50);
     se numa linha sem registro ele cortar as bolinhas, é divergência da tela da 16.0, não ajuste da 19.0.
   **0 letra errada sem conferência não se negocia**, em nenhuma escala nem folha.
5. **Gravar**: toda escrita na ordem de travas da §7c. Leitura ou manual com as **mesmas marcas** por posição
   (`conferida` não conta): nada muda, nem a origem; outras, `409` sem `substituir`. Manual e desfazer exigem folha ativa **e a prova aberta**: encerrada, `NAO_ENCONTRADO`, como a reimpressão (o `alunoId` sem folha ativa é `FOLHA_NAO_E_DESTA_PROVA`). O manual por cima de tentativa com outras marcas e `substituir` audita `prova_papel.leitura_substituida`; o desfazer audita `prova_papel.respostas_desfeitas` **só quando havia tentativa** (sem respostas, `204` sem registro). O `409` do manual é o `LEITURA_DIFERENTE` da leitura, com as marcas gravadas na posição do caderno.
6. **Encerrar**: `encerrarProva`, sem quem não tem tentativa, com `FOR UPDATE` na aplicação (§7c) e o `set_config('educa.encerra_papel', 'sim', true)` na transação, antes do `UPDATE` (a rotina das provas vencidas nunca o põe); `loteApresentado` + `{ lidas, conferidas, manuais }`. As três contagens **não se sobrepõem** e somam os alunos corrigidos: o aluno com resposta lançada à mão conta em `manuais`; o lido com ao menos uma questão conferida, em `conferidas`; o lido sem nenhuma, em `lidas`. `conferidas` diz que o professor escolheu a letra na tela, **não** que abriu o recorte da foto (D56; AIA 1.10). A anulada é resposta e errada: conta em `anuladas` na questão dela, fora do `emBranco` e de `porAlternativa`, e fica fora de "mesma alternativa em todas".
7. **Segunda chamada no papel** (9.0; RF18): a original no papel encerrada dá uma segunda chamada no papel, com o `modo`, as `versoes` e o embaralhamento da original, **versões sorteadas de novo** (o mesmo sorteio do passo 1) e folha só para os convocados, na mesma transação (`prepararOPapel`, que o aplicar também usa). Convocado é quem não tem tentativa: a tentativa do papel (`envio = 'papel'`) nasce com `enviada_em`, que o check `tentativa_atividade_envio_valido` exige, então `quemEnviou` já a conta, sem cláusula própria. No papel, o pedido com `duracaoMin` ou `tempoAdicional` é `ENTRADA_INVALIDA`, como no aplicar. A primeira folha, na lista e na reimpressão, só vale para o convocado (§6).

**Quando falha:** câmera negada, fotos; API fora ou `429`, "não enviada" e reenvio com recuo (10 s dobrando até 60 s,
±20%), até 4 envios simultâneos, só na memória.

## 6. Isolamento

Escola e ano do contexto, no repository; a aplicação pelo vínculo confirmado do professor na turma **e na disciplina**
(`turma_vinculada`), no ano em curso. O código é procurado com `escola_id` do contexto, `atividade_aplicada_id` da rota
e folha ativa. **`alunoId` na rota ou na query**, na mesma transação: quem tem folha ativa nesta aplicação vale por ela
(o transferido depois da prova continua lido, lançado e desfeito); a primeira folha só para quem está em
`alunosDaTurmaEntre` e, com `segunda_chamada_de`, entre os convocados. Fora disso, o mesmo `404`. Casos: `cenarios.md` §2.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos; objeto; DTO | nome no PDF e na lista; respostas; os novos (§3) no `docs/lgpd.md`; §6; §4 |
| Log e métricas | ids e contagens; rótulo só `escola_id` |
| Auditoria | `prova_papel.respostas_desfeitas` e `prova_papel.leitura_substituida` (a leitura com `substituir` e o manual por cima de tentativa), alvo o aluno, sem letras, na lista por alvo (D85). **Como entra (triagem da 5.0, 29/11):** as duas ações de uma vez, na 5.0, pelo caminho da `senha_provisoria.gerada` (F2c): entidade `usuario`, `entidade_id` o aluno, assinadas pelo professor; em `ACOES_DO_USUARIO_POR_ALVO` (`acoes-por-alvo.ts`), de sete para nove; uma migration só (`0072`), que recria `auditoria_por_alvo_idx` com as nove como a `0048` (cria o novo, `drop` do velho, `rename`; sem `concurrently`, numa transação, deploy fora do horário letivo); na leitura por alvo de `leitura-do-titular.ts` o papel fixo "professor"; no `not in` da leitura do autor, as duas, para o id do aluno não chegar ao arquivo do professor; em `architecture.test.ts`, as duas na lista das assinadas também pelo professor e fora do arquivo dele; `docs/lgpd.md` (a lista por alvo) com as duas. A 6.0 só grava a `respostas_desfeitas` e a `leitura_substituida` do manual; não mexe no índice. **Finalidade (Arquiteto, 29/11, antes da 6.0):** `null` nas duas, como as sete que já estavam na lista por alvo (`aluno.transferido`, `usuario.nome_corrigido`, `senha_provisoria.gerada`…): no repositório, código de finalidade só existe em leitura (`turma.alunos_lidos`, `senha_provisoria.alvo_lido`), onde o ato não diz por que se leu; no ato que muda dado do aluno, a ação já diz o que se fez e para quê, e a finalidade do tratamento é a da linha da auditoria no `docs/lgpd.md` (prestação de contas à escola e ao titular). O arquivo do aluno fica como a 5.0 o deixou (D85) |
| Provedor; retenção | nenhum; a da tentativa (imagem e PDF: nenhuma conosco). Foto escolhida da galeria nasce fora do produto: a tela avisa para apagá-la (`cenarios.md` §5), e o mapa diz isso |
| Arquivo do titular | `folha_resposta` (versão, datas; sem `codigo`), `origem`, `anulada`; sem `registrada_por` |

## 7b. Conformidade CNE

Alto risco, sem modelo: AIA §1.10. Aprovação humana: a conferência (só o professor transforma dúvida em marca, com
autor) e o lote (D33, D56). **Em `papel_foto`, as rotas do aluno ficam mudas**:
`comecar` recusa; `tempo`, `respostas/:questao`, `enviar` e `saidas-da-aba` sempre, e `prova` até o lote aprovado,
respondem como a prova não começada; a lista leva `respondidas` 0, sem `iniciadaEm` nem `enviadaEm`, e a `situacao` só pelo estado da
aplicação. Aprovado o lote, `prova` responde como a online corrigida (as questões na ordem do caderno dele; em `respostas`, só
as linhas com letra; sem `versao` nem origem), e a tela mostra o diagnóstico de hoje (branco e anulada vêm do
`meu-diagnostico`), com "Anulada (conta como erro)"; no lugar de "Você respondeu" e "Enviada em", "Prova no papel · dia". A
anulada conta como respondida e errada, fora de "mesma alternativa em todas". O caderno leva o rodapé de IA do artefato.

**Como construído na 10.0 (Implementador, 30/11).** (a) `comecar`, `tempo`, `respostas/:questao` e `enviar` respondem `NAO_ENCONTRADO` no papel, antes de qualquer outra conferência (a encerrada não vira `ATIVIDADE_ENCERRADA`, a janela de amanhã não vira `PROVA_FORA_DA_JANELA`); `saidas-da-aba` já cai no `tentativa.enviadaEm !== null` (a tentativa do papel nasce enviada), e `SaidaDaAbaRepository.registrar` só grava para a aplicação `online_objetiva`. (b) `prova` no papel responde como a não começada, com `modo`, para quem não tem correção em lote **aprovado** (`MinhaAtividadeRepository.hasDiagnostico`, o critério de `comDiagnostico` da lista): a lida antes da aprovação, o ausente depois dela, e quem tem tentativa sem correção. (c) Aprovado, a ordem do caderno vem da **versão da folha ativa** do aluno (`FolhasRepository.folhaAtiva` e `ordemDaVersao`), porque a tentativa do papel não guarda `ordem`; `enviadaEm` é `null` e `tempo.envio` é `papel`, sem hora (a hora da leitura é do professor, e a lista também não a diz). (d) O contrato ganha `modo` nos dois ramos de `prova`, `janela` no `comecou: true` (`provaEmAndamentoResponseSchema`) e `anulada: true`, opcional, na questão do `meu-diagnostico`, que continua com `gabarito` e `explicacao` da questão como o diagnóstico online (só existe com o lote aprovado); não tem `versao`, origem nem a ordem do caderno. A tela do aluno (18.0) lê o `modo`.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Quente? | o PDF (7h20); a leitura, não |
| Limite | PDF, nesta ordem: 2 por instância (semáforo do processo, teto configurável), `rl:pdf:u:{usuarioId}` 1, `rl:pdf:e` 3 por escola (`SchoolSemaphore`, token, seguro em memória, 60 s); recusa devolve na hora as já tomadas, e o mesmo `finally` solta as três; `429 PDF_OCUPADO` com o motivo. Medido com dois de 45 alunos; acima de 2 s ou 100 ms de atraso, vira job (triagem; reabre a §7). **Como saiu na 4.0:** o teto da instância vem das opções de montagem da API (`pdfDoPapel.porInstancia`, que o teste injeta junto com o gerador), e nunca do ambiente: o `main.ts` não passa nada, e valem 2 por instância e 60 s de validade da vaga (uma constante; o teste vence a vaga reescrevendo a pontuação dela no Redis). O motivo viaja num campo `motivo` do envelope de erro, de conjunto fechado e preenchido só por este código; o `Retry-After` é de 5 s para `usuario`, 10 s para `instancia` e 15 s para `escola`. A vaga da instância é um contador do processo, e as de usuário e de escola, `SchoolSemaphore` no Redis de cache. **Medida em 29/11** (WSL2, gerador de verdade, 45 alunos, dois professores ao mesmo tempo, prova de 20 questões com enunciado e alternativas no tamanho do `atividade(20)` de `pdf-do-artefato.test.ts`, duas versões e embaralhamento): 548 e 562 ms por PDF na primeira rodada, 564 e 586 ms na segunda, maior atraso do event loop 16 e 13 ms: abaixo da triagem (2 s e 100 ms), e o PDF segue na requisição |
| Prova online | os gatilhos novos rodam no `comecar` e em cada resposta, lendo só pela chave primária: `infra/k6/prova-online.js` com a 0070, p95 do PUT abaixo do limite e comparado à rodada da `develop` sem a 0070, zero falhas |
| Encerrar no papel | corrige a turma na requisição e na transação, como o encerrar da online (`packages/core/src/atividade/encerramento.ts`); o teto é uma turma (`MAXIMO_DE_ALUNOS_NO_LOTE`) e as questões de uma atividade. **Medido na 17.0 (30/11)**, ambiente do e2e, turma de 40 alunos com as 20 respostas gravadas, 20 questões, dez encerrar em sequência, cronometrados no cliente: 23 a 41 ms, p95 41 ms, contra os 2 s da regra 00, item 4. **A fase no k6 não é da 17.0** (Arquiteto, 30/11, divergência da 17.0): o encerrar, da online e do papel, nunca entrou num cenário de carga, e a medida com concorrência (as dez escolas encerrando ao mesmo tempo, turmas de 40 alunos e 20 questões, respostas lidas e lançadas à mão, p95 de `duracaoHttp` da rota com limite em `conferir-carga-prova.ts`) entra no cenário "manhã de segunda" combinado da F16 (`hardening-e-conformidade`), antes do portão da primeira escola real (`docs/infra.md` §11, primeiro item). Dono e momento: `TODO.md`, a linha da 7.0 "Encerrar no papel e online no k6" |
| Ordem das travas | toda escrita: `FOR SHARE` na aplicação (aberta, papel, do professor), depois `FOR UPDATE` na folha ativa; aplicar, encerrar e `PATCH /janela`, `FOR UPDATE` na aplicação. Nunca a folha antes |
| Teto das folhas | `saveFolhas` sem teto próprio (Arquiteto, 29/11): a turma limita, e o teto da prova inteira é o do lote (`MAXIMO_DE_ALUNOS_NO_LOTE`, 200), como na online. Teto só do papel seria regra que o PRD não tem |
| Corridas; índices | PUT e DELETE idempotentes; `cenarios.md` §4; `folha_resposta (escola, codigo)` e o parcial por aluno; o limite global cobre 45 leituras |
| Rotina das vencidas | `escolasComProvaVencida`, `vencidasDaEscola` e `abertasComJanelaVencidaHa` (a do medidor) filtram `online_objetiva`; `encerrarPeloLimite`: `nao_aplicavel` |
| Tutor | `#quemTrava`; sem `limite_base_em`, solta no `fecha_em` |
| Volta do código | o código anterior: encerramento automático e `comecar`, os gatilhos barram (o job falha e repete; o alerta da vencida conta o papel); a correção contaria o branco como erro; o aluno veria a leitura. Runbook, "Voltar o código da prova no papel": não encerrar nem aprovar prova no papel |
| Métrica | `prova_papel.pdf.duracao`, `.pdf.atraso_event_loop`, `.pdf.recusa` por motivo, `.leitura` por resultado. As do PDF levam só `escola_id` (a recusa, mais o `motivo`): nunca o professor, o aluno nem a prova. As três têm painel (`infra/grafana/paineis/fundacao.json`) e nenhum alerta: a recusa é o limite funcionando, e o parágrafo do runbook diz o que cada motivo pede. O log da recusa e o da falha levam `evento`, `escolaId`, `aplicacaoId` e, na recusa, `tipo` (o motivo) |

O gatilho `resposta_atividade_origem_no_papel` lê a **tentativa** pela chave única `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)`, e não a aplicação pela chave primária: o `envio = 'papel'` está na tentativa. É uma leitura de índice por `PUT` online, só quando a resposta chega sem `origem` (o `WHEN` deixa de fora a que chega com ela), e a carga da 1.5 a mede.

## 8. Uso de IA

Nenhum.

## 9. Frontend

- **Aplicar** (`AplicacaoDoArtefato.tsx`): "No computador" | "No papel"; no papel, dia, horário, versões e embaralhar.
- **Painel no papel**, ao lado de "Na turma" (`docs/interface.md` 1.7): contagens e lista (`GET /papel/folhas`),
  imprimir, ler, encerrar; por aluno, imprimir (sem folha), reimprimir, lançar à mão (folha de baixo) e desfazer, com as
  confirmações de `cenarios.md` §5.
- **Leitura**: tela de foco (`isTelaDeFoco`), na escola ativa. Câmera (`getUserMedia` traseira, parada no
  `visibilitychange`) ou "Escolher fotos" (`multiple`, aviso fixo da galeria). Contagens locais (lidas, em conferência,
  não enviadas) e o painel atendem o RF14; **sair da leitura** ("Terminar a leitura" e o "Voltar") com folha pendente (em conferência, enviando, não enviada ou recusada) confirma, e **"Sair" da sessão nunca pergunta** (D59; `docs/interface.md` 1.9); o `409` mostra as duas leituras.
  Leitor e `jsqr` num Web Worker por `import()`, chunk `leitor-folha-*` (§11), fora do primeiro carregamento.
  **As linhas da folha vêm da API, no `GET /papel/folhas`** (Arquiteto, 29/11, na 15.0): a tela abre só com o id da aplicação
  (`/ler-folhas/:atividadeAplicadaId`), e é com `questoes` dessa resposta que ela monta `geometriaDaFolha(questoes)`. É o
  número de questões do artefato (`jsonb_array_length(conteudo -> 'questoes')`, como em `minha-atividade.repository.ts`), o
  mesmo em todas as versões, porque a versão só reordena; inteiro de 1 a `MAXIMO_DE_LINHAS_DA_FOLHA` no schema. Não vai no
  endereço: um `?questoes=` editado montaria a folha com menos linhas, e o `PUT`, que aceita menos marcas, gravaria só parte
  das respostas sem erro. Até a lista chegar não há leitor; sem ela, o "Não foi possível carregar a turma…".
  A folha que recuava ("Não enviada") e é lida de novo com uma questão em dúvida sai da fila (`descartar`): o recuo dela cai, e a
  linha fica em conferência, porque a fila só reenvia marcas que não têm dúvida (Implementador, 29/11, na 15.0).
  A folha **recusada** (o erro que o recuo não resolve: `ERRO_INTERNO`, `NAO_ENCONTRADO`, `400`) só volta à fila pela
  **foto escolhida de novo**; o quadro da câmera não a reenvia, nem com outras marcas, porque a câmera parada diante dela
  mandaria um `PUT` a cada 250 ms, sem recuo (regra 80). A linha diz "Não foi possível salvar. Escolha a foto desta folha
  de novo.", e a folha conta como não enviada. Na leitura seguinte (outra visita à tela), a câmera lê a folha como nova
  (Arquiteto, 30/11, no diagnóstico da 15.0).
- **Lote** (`Aprovar.tsx`): origem e anuladas. **Aluno**: com `modo` `papel_foto`, `ProvaNoPapel` (novo, "Prova no
  papel · dia", sem "Começar") no lugar de `AntesDeComecar`; depois, o resultado (§7b), recebendo a prova que a porta
  já leu: `provaQueryOptions` só chama `comecar` na online com `comecou: false`.
- **Acessibilidade, celular e Chromebook**: `cenarios.md` §6. Listas sem virtualizar (até 45). No Chromebook, a
  câmera do computador ou as fotos.

**O painel no papel, como construído na 12.0** (Implementador, 29/11): mora no painel ao lado da atividade (o `Sheet` de `AtividadesDaTurma.tsx`, folha de baixo a 360 px), no lugar do "Acompanhar" da prova online, e
não inline na aba: a página não rola e rola o painel ao lado, por dentro, e é isso que o e2e de 1366 × 768 mede (`soOPainelDaAbaRola` mede o `tabpanel` da aba, que fica parado com o painel aberto). A seção nova de
`docs/interface.md` é a **1.9**, porque a 1.8 é "A Semana" e o código a cita; as tarefas 13.0, 15.0, 16.0 e 17.0 conferem a 1.9. A lista (`GET /papel/folhas`) é relida a cada 15 s com a prova aberta e a janela à vista, como o
acompanhamento da online, porque a leitura das folhas acontece em outra tela ou em outro aparelho (RF14); a chave leva a aplicação e a pessoa da sessão, e `gcTime: 0` a tira da memória com o painel. O convite "Imprima os
cadernos e, depois da prova, leia as folhas." aparece com a leitura terminada, com alunos e nada lido. "Imprimir caderno" (sem folha) e "Reimprimir" só existem com a prova aberta: gravam o código novo, relêem a lista e só
então baixam o PDF do aluno (`?alunoId=`). O `PDF_OCUPADO` chega à tela com o `motivo` do envelope (`ApiError.motivo`), pelo mesmo pedido de PDF do artefato (`baixarPdf`). O link "Ler folhas" usa `caminhoDaLeituraDoProfessor` de `paths.ts` (`/ler-folhas/:atividadeAplicadaId`); a rota ainda não tem tela registrada em `routes.tsx`, e isso é da 15.0.

**Lançar à mão e desfazer, como construído na 13.0** (Implementador, 29/11): a folha de lançar à mão é o `Sheet` do painel (folha de baixo a 360 px), aberta pelo cartão do aluno que tem folha (`falta`, `lida` ou `manual`); o "Desfazer leitura" só existe para quem tem respostas (`lida` ou `manual`), e os dois só com a prova aberta. A folha tem **uma linha por posição do caderno**, de 1 a `aplicada.questoes`, com A, B, C, D, "Em branco" e "Anulada (conta como erro)", e **nenhuma começa marcada**: "Em branco" é uma escolha, e salvar com linha sem marca não manda pedido, diz "Marque uma opção em cada questão." e leva o foco à primeira que falta. A folha **não lê nada** (as questões vêm da aplicação já na tela), e por isso o "carregando" dela é o salvar ("Salvando…", botão e opções desligados). **A API não tem leitura das marcas de um aluno**, e o corpo do `409 LEITURA_DIFERENTE` não é aberto por esta tela: o `409` vira a pergunta `<nome> já tem respostas (lida). Trocar pelas suas?`, com a situação (`lida` ou `lançada à mão`) tirada da lista relida na hora (sem ela, a frase fica sem o parêntese), e "Trocar pelas minhas" manda as mesmas marcas com `substituir`. "Reabrir o mesmo aluno mostra o gravado" é o que **este painel** gravou para ele (memória do painel, esquecida no desfazer e ao sair): o servidor é quem confere, e marcas diferentes das que ele tem voltam como a pergunta. A resposta de um salvar ou de um desfazer **só mexe na tela se o pedido ainda é o da abertura atual** (a folha fechada não reabre com o salvar atrasado; o aluno de antes não deixa marca nem erro no seguinte), e a lista é relida de qualquer jeito, porque o servidor gravou. O erro de gravar é "Não foi possível salvar. Tente de novo em instantes.", na folha ou na pergunta, onde a pessoa está. O e2e de 1366 × 768 mede a página com a folha aberta (`paginaNaoRola`) e o miolo da folha rolando por dentro (`[data-painel-miolo]`, com 20 questões), pelo mesmo motivo do painel: `soOPainelDaAbaRola` mede o `tabpanel` da aba, que fica parado.

**A conferência e as duas leituras, como construídas na 16.0** (Implementador, 30/11): (a) a conferência (`Conferencia.tsx`) e as duas leituras (`DuasLeituras.tsx`) são `Sheet`s abertos pela **linha** da folha, com os botões "Conferir" (folha em
`conferir`) e "Ver as duas leituras" (folha `diferente`); a tela de leitura (`LeituraDeFolhas.tsx`) só guarda qual janela está aberta e fecha a que pediu para fechar. (b) A regra mora em `conferencia-de-folhas.ts`, fora do
`leitura-de-folhas.ts` (que passaria do teto de 80 linhas por função): `createConferencias` guarda por folha as questões em dúvida, as escolhas e o **recorte, só na memória**; o recorte de uma questão sai quando ela é
resolvida, e o resto sai quando a folha sobe, é largada (lida de novo sem dúvida), é recusada, ou a leitura termina (`encerrar`). Só a primeira questão em dúvida se confirma, e só com o recorte presente: a folha sem recorte não aceita
escolha. `createTrocas` guarda as marcas da leitura anterior (as do `409`) e a nova, e faz "Usar a nova" (`PUT` com `substituir: true`) e "Ficar com a anterior" (nenhum `PUT`; estado novo `mantida`, "Leitura anterior mantida: <nome>",
contada como lida). (c) A confirmação da última dúvida é um `PUT` **fora da fila** (a pessoa está olhando, e o erro volta a ela na própria janela), com `substituir: false`; o `409` dela abre as duas leituras, e o da folha sem dúvida, que a fila
mandou, guarda a anterior e só abre quando a pessoa pede. A resposta que chega depois de a janela fechar não abre outra sobre a conferência de uma folha diferente (cada abertura tem seu número). (d) **`apps/web/src/api/client.ts` ganhou
`ApiError.marcas`**, lidas à mão do envelope do `LEITURA_DIFERENTE` (sem o `zod`, para o primeiro carregamento não crescer): é a única forma de a tela pôr a leitura anterior ao lado da nova, e ficou fora da lista de "Arquivos previstos".

**Encerrar e corrigir e o lote do papel, como construídos na 17.0** (Implementador, 30/11): (a) o "Encerrar e corrigir" **não mora no `PainelNoPapel`**: o rodapé do painel ao lado já tem o `EncerramentoDaAtividade` (o mesmo da prova online), e o papel só
troca o texto, por `aplicada.modo === 'papel_foto'`: botão e diálogo "Encerrar e corrigir", a linha "Com respostas: <n> de <total> alunos" e o efeito que diz que a leitura fecha agora e que a correção sai pelo gabarito e fica esperando a professora
(sem "Assistente", sem nota). (b) O n da frase "<n> alunos ficam sem folha. Eles entram na segunda chamada, se você abrir." é `faltam + semFolha` das `contagens` de `GET /papel/folhas` (`textoDosSemFolha`): quem tem a folha ainda por ler e quem entrou depois e nunca
teve folha são os dois que não têm tentativa, e é isso que a segunda chamada convoca (RF18); sem ninguém nessa situação, e com a leitura que falhou, a confirmação não diz a frase (nunca "0 alunos"). A lista é relida na abertura da confirmação (`staleTime: 0`) e, com ela
aberta, pelo intervalo de 15 s do painel (a mesma chave, `folhasQueryOptions`). O acompanhamento da online não é lido no papel, e as folhas não são lidas na online. (c) O texto do cartão da atividade aberta no papel (`oQueFazer`, em `AtividadesDaTurma.tsx`) deixou
de dizer "Os alunos estão respondendo" e "encerra sozinha" (nada encerra a prova no papel sozinho): é a observação do aviso 2 da 12.0. (d) No lote, `origem` vira a frase "lida", "conferida na questão 3" ou "conferida nas questões 3 e 7" (`Intl.ListFormat`, em ordem
crescente, na numeração original) ou "lançada à mão"; vai na linha do destaque, na coluna "Como entrou" das outras e em "Como entrou: <frase>." no destaque aberto. A coluna "Anuladas" só existe quando algum `porQuestao` traz a chave. A anulada, aberta, é "Anulada (conta como erro)"
e "Errou". (e) **A prova no papel não tem "Saiu da aba", e o registro diz o mesmo**: o papel é sempre avaliativo, mas não há aba de prova (RF17). Na 17.0, a ordem da rodada 1 pôs isso **no servidor** (`mostraASaidaDaAba` em `correcao.service.ts`: `avaliativa` e modo diferente de `papel_foto`): o lote do papel
nem manda `saidasDaAba`, nem na abertura do destaque, e o registro da validação não grava `saidaDaAbaMostrada` (D56: o registro guarda o que foi mostrado), com caso de integração em `encerrar-no-papel.int.test.ts`; a tela só mostra a coluna quando o lote a traz. Arquivo fora da lista prevista: `correcao.service.ts`. (f) O padrão de erro de um lote com questão anulada ganha a frase "Questão anulada conta como erro: se este destaque vem dela, ele aponta a sua decisão de anular, e não o aluno." no destaque aberto e, na linha fechada da lista, a pista "Há questão anulada: pode ser a sua decisão" (regra 70, item 7); `NOME_DO_MOTIVO_DE_DESTAQUE` não muda. (g) Arquivos fora da lista prevista:
`EncerramentoDaAtividade.tsx` e `AtividadesDaTurma.tsx` (e os testes deles), `painel-no-papel.ts`, e `e2e/support/atividade-db.ts` (`lerFolhaDe` aceita `conferida`, e `lancarAMaoDe` é novo).

**A tela do aluno, como construída na 18.0** (Implementador, 30/11): (a) a decisão de tela mora na **porta** (`AbrirAtividade`, em `AntesDeComecar.tsx`, que a lista de arquivos da tarefa não citava): `!comecou` com `modo` `papel_foto` é `ProvaNoPapel`, antes de olhar a janela (o papel sempre tem janela e não é "Antes de começar"); `estaEmProva` só vale para `online_objetiva`, de modo que a prova de papel nunca cai na tela de foco, nem depois da aprovação, quando `GET …/prova` a devolve como a online corrigida e aberta. (b) A porta passa a `Atividade` o que leu (`PortaDaProva`: `comecou`, `modo`, `janela`), e `provaQueryOptions` só chama `comecar` quando `precisaComecar` (online e `comecou: false`); a `porta` é **obrigatória** nele (sem valor padrão, que voltaria a mandar `comecar` a quem a esquecesse), e quem só quer a chave (gravar a resposta no cache, invalidar a leitura) usa `provaQueryKey(id)`; o `comecar` do papel responde `NAO_ENCONTRADO`, e a tela nem o pergunta. A rota de foco (`provaEmFocoQueryOptions`, `atividades-do-aluno.ts`) também lança `ProvaNaoComecou` com `modo` `papel_foto`, e o endereço `/prova` digitado volta para a porta. (c) **O `<dia>` é o `abreEm` da janela da aplicação, no fuso da escola** (`diaNaEscola`, em `atividades.ts`, o mesmo cálculo da lista): `rotuloDaProvaNoPapel` só recebe a janela, e `ProvaNoPapel` só recebe título e janela, de modo que nem a hora da leitura da folha nem a versão do caderno chegam à tela (conferência do `privacy-guardian` da 10.0; casos com relógio, `tempo.agora`, `versao` e `lidaEm` diferentes). (d) No resultado, o cartão do fim de `Atividade.tsx` diz "Prova no papel · <dia>" e "Você fez esta prova no papel. Não dá mais para mudar as respostas." no lugar de "Enviada em" e "Você respondeu"; a questão anulada diz `ROTULO_DA_ANULADA` ("Anulada (conta como erro)") e o branco continua "Ficou em branco". A posição é a da prova que a API devolve (a ordem do caderno), sem mapa de versão na tela. `ProvaEmFoco.tsx` e `ComoEstouIndo.tsx` não mudaram. O rótulo da anulada repete o da professora (`aprovar.ts`, `painel-no-papel.ts`): as áreas do professor e do aluno não se importam, e a tela do aluno não tem outra fonte. O link "Voltar para Tarefas" das três telas (a atividade, o "Antes de começar" e a prova no papel) é uma peça só, `VoltarParaTarefas.tsx`, e `ProvaNoPapel.tsx` mora em `areas/aluno/prova-no-papel/` (a pasta `areas/aluno/` já está no teto de 25 arquivos de produção da trava de tamanho de pasta, D81). Arquivos fora da lista da tarefa: `AntesDeComecar.tsx`, `atividades-do-aluno.ts`, `atividades.ts`, `fila-de-respostas.ts` (a chave), `VoltarParaTarefas.tsx` (e os testes de `atividade.test.ts` e `atividades.test.ts`).

**Triagem do Arquiteto das pendências da 15.0, da 17.0 e da 18.0** (30/11, sem linha correndo). (a) **"Sair da leitura" e "sair da sessão" são dois atos**: "Terminar a leitura" e o "Voltar" do alto confirmam com folha pendente; "Sair" (o da sessão, sempre à vista) não pergunta (D59), e o aviso do navegador cobre o fechar da aba. (b) **A folha "Enviando" é pendente** (regra 80, item 6): `fila.stop()` descarta a que espera vaga e o resultado da que está no ar, e terminar sem perguntar perderia uma leitura sem aviso; a confirmação conta `enviando` com as em conferência, as não enviadas e as recusadas, com o mesmo texto ("…ainda não foram enviadas ou conferidas…"). Na mesma correção, a câmera ligada sem nenhuma linha diz "Aponte a câmera para uma folha inteira, com o código à vista.", e a falha do leitor ganha "Recarregar a página" ao lado de "Tentar de novo" (o `import()` que falhou pode ficar guardado pelo navegador), com o caso de unidade do `import()` rejeitando. Correção `leitura-com-folha-enviando`. (c) **A prova encerrada, na leitura**, continua "Esta folha não é desta prova.": é o RF7 do PRD (as cinco recusas, a encerrada entre elas, com a mesma resposta), e o painel já não leva à leitura com a prova encerrada; a tela aberta antes de encerrar recebe o RF7. Sem mudança. (d) **No papel, o cartão e o painel da atividade não dizem "enviaram" nem "o Assistente corrigiu"**: `situacaoDaAplicacao` passa a receber o `modo` e, no papel, diz "Aberta · no papel · <n> de <m> alunos com respostas" (o n é `participacao.enviaram`, que no papel conta quem tem respostas, lidas ou lançadas: a tentativa nasce enviada), como a linha "Com respostas" da confirmação de encerrar; `oQueFazer` com a correção esperando diz "A correção pelo gabarito espera você. Revise os destaques e aprove antes de os alunos verem o diagnóstico." (D83; PRD §6: sem IA na correção), e o texto da prova aberta encurta para "A prova é no papel. Depois dela, leia as folhas e encerre: a correção sai pelo gabarito e espera você aprovar." Do lado do aluno, "Esta prova é feita no papel. Não há o que responder aqui." (sem "na sala": a prova pode ser aplicada fora dela) e "Se você fez a prova, o resultado aparece aqui depois que quem dá a aula aprovar a correção." (vale para a folha lida, o ausente e a encerrada com o lote pendente, sem o contrato precisar do `estado`). Na mesma correção, o comentário de `e2e/professor-painel-no-papel.spec.ts:415`. Correção `textos-do-papel`. (e) **O lote do papel fica com o selo de IA e a voz do Assistente** ("Corrigi pelo gabarito e somei os acertos por habilidade…"): é o lote da prova online (RF15, RF16), entrega da função `correcao_de_objetiva`, que a coordenação suspende também no papel (PRD §7; AIA da correção, 1.7 e 1.10), e o gabarito e a habilidade que ele aplica vêm do modelo (D83: "a IA fica onde já estava"). O selo marca a entrega do agente (regra 70, itens 3 e 4a); "sem IA" quer dizer que nenhum modelo lê a folha nem faz a conta. Sem mudança. (f) **`hasOrigem` fica**: todo aluno do lote do papel tem linhas com origem (o branco e a anulada também gravam linha, `marcas.ts`), e o lote sem aluno não existe (encerra sem corrigir, `ninguem_respondeu`); um sinal do próprio lote mudaria o contrato de `packages/shared` por um caso que não acontece. (g) **"Encerrar e corrigir" não espera a releitura das folhas**: o n da confirmação é aviso, não o conteúdo do ato, e tem no máximo os 15 s da releitura do painel; o servidor corrige o que tem na hora.

## 10. Testes

Unidade (sorteio, conversão, faixas, leitor), integração, e2e por fotos fixas e isolamento: `cenarios.md`.

## 11. Conformidade com as regras

| Regra | Como | Desvio e justificativa |
|---|---|---|
| 00.4; 80.3 | PDF com limites, cedendo o event loop | síncrono enquanto couber (§7c) |
| 10, 20, 40, 70 | §6, §7, `cenarios.md`, §7b | — |
| 50, item 1 | leitor em worker, fora da entrada | teto próprio de 40 kB para `leitor-folha-*`: o `jsqr` 1.4.0 minificado tem 26,6 kB em brotli (medido em 29/11); a 14.0 prova o teto no build de entrada virtual (`apps/web/chunk-names.test.ts`), e a entrada do `.size-limit.json` chega com o primeiro `import()` do leitor, na tela da 15.0: antes dele o build real não emite o arquivo, e o size-limit reprovaria por "Can't find files" |
| D81 | `pdfkit`, `qrcode-generator`, `jsqr` | leitor próprio (OpenCV.js: 8 a 10 MB) |

As dependências novas (`qrcode-generator`, `jsqr`, `pdf-parse`, `jpeg-js`, de versão fixa) entram na tarefa que as importa pela primeira vez, a 4.0 (api) e a 14.0 (web), e não antes: o knip (`tools/guardas/knip.test.ts`) recusa dependência declarada sem uso, e `ignoreDependencies` só é permitido na raiz, para o que vem de fora do npm.

O `jpeg-js` também consta no `package.json` da raiz (mesma versão, sem pacote novo no lock), porque o e2e da leitura (15.0) o usa para gravar a foto de teste e o knip exige a dependência declarada onde é usada.

## 12. Premissas não verificadas

⚠️ NÃO VERIFICADO: câmera traseira no Chrome do Android e do ChromeOS (as fotos cobrem); `jsqr` no QR de 25 mm a 1280 px.

⚠️ NÃO VERIFICADO: tempo e memória do leitor acima de 1280 px **no aparelho** (a 19.4 mediu no Chromium, com CPU limitada e RSS como teto, e a medida foi aceita em 30/11; a do aparelho fica no `TODO.md`; §5.4, "A resolução"); a
webcam de verdade: as folhas 13 e 14 ("na webcam") vieram com 4284 × 5712, e o quadro de uma webcam de 720p não está na amostra
(o piso o cobre: conferência, nunca letra errada).

⚠️ NÃO VERIFICADO em foto real: meia bolinha e rasura, e o lápis fraco em mais de uma folha. A 19.0 calibra com 18 das 24 fotos
(decisão do Joaquim, 30/11; `cenarios.md` §3 "Real"): essas marcas ficam provadas pelo conjunto gerado, e a foto real delas está no
`TODO.md`, antes do piloto.

## 13. Riscos técnicos

PDF lento (job, §7c); faixas mal calibradas (a taxa de 90% no gerado; nas reais, a medida); escala na impressão (homografia, e o registro local da §5.4,
nas fotos reais); memória do worker acima de 1280 px (§5.4, "A resolução": 154 a 328 MB medidos no Chromium a 3072, aceitos em 30/11; a redução e a medida no aparelho, no `TODO.md`). **Ponto de parada da 19.0** (decidido em 30/11, nas paradas da 19.6 e da retomada: §5.4, "A resolução"): a taxa nas reais é
**a medida a 3072 px**, sem mínimo, com as constantes da varredura e 0 letra errada sem conferência. Para de novo, com a medida
no documento da tarefa, se (1) a 3072 o RF10 não couber no Chromebook de referência (4 s) ou no celular intermediário (2 s): um N menor baixa a taxa e é decisão do Joaquim (o pico de memória
não é mais parada: a 4ª divergência da 19.0, 30/11, aceitou a medida, §5.4); (2) nenhuma
combinação da varredura passar nas três condições de zero (as reais a 3072 e a 1280, as 80 a N, o gerado a 1280).
Centrar na mancha, mexer no piso de 0,60 e mudar o gerador continuam fora. Uma letra errada sem conferência, em qualquer
resolução, nunca fecha a tarefa: ou o leitor a leva à conferência, ou é a parada.
