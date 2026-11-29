# Tech Spec — Prova no papel

**PRD:** `tasks/prd-prova-no-papel/prd.md`
**Status:** rascunho

Joaquim, 29/11/2026: leitor das bolinhas próprio e pequeno, QR pelo `jsqr`; ele fotografa as folhas reais na 12.0.

## 1. Resumo da abordagem

A prova no papel é a `atividade_aplicada` avaliativa com `modo = 'papel'`. Ao aplicar, o servidor sorteia as versões
(`sortearOrdem`) e cria uma `folha_resposta` por aluno, com código opaco. O PDF sai do `pdfkit`, em memória, como o do
artefato. A leitura roda no navegador (§5, passo 3). Sobem o código e as marcas **na posição do caderno**; o servidor as
leva à numeração original pela ordem da versão e grava tentativa (`envio = 'papel'`) e respostas com a origem. O
encerramento é o da F6 (`encerrarProva`).

## 2. Módulos afetados

| Módulo | Novo ou alterado | O quê |
|---|---|---|
| `packages/core/src/db/schema` | alterado | §3; classificação e arquivo do titular |
| `packages/shared/src/atividade` | alterado | `aplicarAtividadeRequestSchema` com `modo` e `versoes`; contratos da §4; `folha.ts` novo: a geometria da folha (mm), única fonte do PDF e do leitor |
| `packages/shared/src/permissao` | alterado | ações `imprimir`, `ler_folha`, `lancar`, `desfazer` (professor `turma_vinculada`) |
| `apps/api/src/atividade/prova-no-papel` | novo | controller, service, repository; `cadernos-em-pdf.ts` (precedente `artefato/pdf-do-artefato.ts`) |
| `apps/api/src/atividade/atividade-aplicada`, `segunda-chamada`, `minha-atividade`, `correcao` | alterados | aplicar no papel; segunda chamada no papel; o aluno não começa prova no papel; origem no lote |
| `packages/core/src/atividade` | alterado | `provas-vencidas.repository.ts` só lê `modo = 'online'` |
| `packages/core/src/auditoria` | alterado | duas ações, por alvo (D85) |
| `apps/web/src/areas/professor/prova-no-papel` | novo | `leitor/` (puro, sem React), tela de leitura, painel, lançamento à mão |
| `apps/web/src/areas/professor/atividades`, `areas/aluno` | alterados | aplicar, lote, lista do aluno |

Fora: `apps/worker` (a rotina mora no `packages/core`), `apps/realtime`, `apps/despachante`, `infra/`.

## 3. Modelo de dados

```
atividade_aplicada  + modo text not null default 'online' (online | papel); versoes smallint? (1–4)
                      checks: papel ⇒ avaliativa, janela, duracao_min nulo, versoes não nulo; online ⇒ versoes nulo
versao_da_prova     id, escola*, ano_letivo*, atividade_aplicada*, numero* (1–4), ordem* jsonb (o formato de tentativa.ordem)
                      unique (escola, atividade_aplicada, numero)
folha_resposta      id, escola*, ano_letivo*, atividade_aplicada*, aluno*, versao* smallint, codigo* text,
                      criada_em*, substituida_em?
                      unique (escola, codigo); unique parcial (escola, atividade_aplicada, aluno) where substituida_em is null
                      FK composta → versao_da_prova (escola, atividade_aplicada, versao); aluno on delete cascade
tentativa_atividade   envio + 'papel'; ordem = a da versão, copiada na primeira gravação
resposta_atividade  + origem text? (nulo = o aluno online; leitura | conferida | manual), registrada_por uuid?
                      alternativa passa a aceitar nulo, só com origem (é a "anulada": conta erro, não branco)
```

- Ids uuidv7; FKs compostas com escola e ano; `registrada_por` pelo gatilho `exigir_equipe_da_escola`. `codigo`: 12
  caracteres em base32 de Crockford, de `crypto.randomBytes` (60 bits).
- Tempo adicional, extensão e saída da aba recusam a prova no papel. Classificação: `folha_resposta`
  `trabalho_do_aluno`; `versao_da_prova` sem pessoa.
- Uma migration, `0070_prova_no_papel`, escrita à mão; checks em tabela existente com `NOT VALID` e `VALIDATE`.

## 4. API

Prefixo `/v1/atividades-aplicadas/:id`. Erro de "não é desta prova" é um só: `404 FOLHA_NAO_E_DESTA_PROVA`.

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| POST | `/v1/atividades-aplicadas` | professor | + `modo`, `versoes` | como hoje |
| GET | `/papel/folhas` | professor | — | `{ alunos: [{ alunoId, nome, codigo, situacao: falta\|lida\|manual }], contagens }`, sem versão |
| GET | `/papel/cadernos.pdf?alunoId=` | professor | um aluno ou todos | PDF, `attachment`, `no-store` |
| POST | `/papel/folhas/:alunoId/reimpressao` | professor | — | `{ codigo }`; a anterior ganha `substituida_em` |
| PUT | `/papel/leituras/:codigo` | professor | `{ marcas: [{ posicao, marca: A–D\|branco\|anulada, conferida }], substituir }` | `{ alunoId }`; `409 LEITURA_DIFERENTE` com as marcas gravadas |
| PUT | `/papel/alunos/:alunoId/respostas` | professor | `{ marcas: [{ posicao, marca }] }` | `204`; troca o conjunto |
| DELETE | `/papel/alunos/:alunoId/respostas` | professor | — | `204`, também quando não havia |
| POST | `/encerrar`, `/segunda-chamada` | professor | como hoje | a segunda chamada herda `modo` e `versoes` |
| GET | `/correcao` | professor | — | + `origem` por aluno: `{ lidas, conferidas: posicoes[], manual }` |

`posicao` é a do caderno: o servidor converte pela `ordem` da versão. Gabarito, versão e ordem não saem fora do PDF.

## 5. Fluxo

1. **Aplicar**: na mesma transação, as ordens sorteadas, a distribuição (alunos ativos embaralhados, em rodízio) e as
   folhas. Quem chega depois entra pela reimpressão.
2. **Imprimir**: por aluno, em ordem alfabética, caderno (questões na ordem da versão, sem gabarito nem explicação) e
   folha (`folha.ts`: marcas de 8 mm, QR de 25 mm pelo `qrcode-generator`, até 20 linhas). Síncrono, abaixo de 2 s com
   45 alunos (medido na 3.0; §13).
3. **Ler** (navegador): a imagem a 1280 px, em cinza, com limiar local; os quatro quadrados dos cantos; a homografia; o
   QR no recorte endireitado; por bolinha, a fração escura no círculo interno: ≤ 0,15 vazia, ≥ 0,45 preenchida, entre
   elas dúvida (calibradas na 6.0, em constante). Uma preenchida e o resto vazio: a letra; tudo vazio: branco; dúvida ou
   duas preenchidas: conferência. Na câmera, dois quadros seguidos iguais. O nome vem da lista de `GET /papel/folhas`;
   código de fora dá o aviso do RF7 sem ir à API.
4. **Gravar**: `PUT /papel/leituras/:codigo` numa transação: `FOR SHARE` na aplicação (aberta, papel, do professor),
   `FOR UPDATE` na folha (ativa), conversão, tentativa e respostas. As mesmas marcas: `200` sem escrever. Outras, sem
   `substituir`: `409`.
5. **Encerrar**: `encerrarProva` corrige as tentativas que existem; aluno sem tentativa fica de fora, como online.
   `loteApresentado` leva as contagens de origem. A rotina das vencidas não vê o papel.

**Quando falha:** câmera negada, fotos; API fora, folha "não enviada" e reenvio a cada 10 s, só na memória; PDF que
falha, "não foi possível gerar, tente de novo".

## 6. Isolamento

Escola e ano do contexto, no repository; a aplicação pelo vínculo do professor (`turma_vinculada`); o código com
`escola_id` do contexto **e** `atividade_aplicada_id` da rota. Testes, cada um com a mutação que o derruba: código da escola B lido pelo professor de A (404 igual ao inexistente); código de
outra prova e de outra turma do mesmo professor (404 igual); professor sem vínculo na turma (404); aluno e coordenação
(403 pela matriz); `cadernos.pdf` e `reimpressao` de aplicação de B (404).

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos pessoais tocados | nome do aluno no PDF e na lista; respostas |
| Novos campos | `folha_resposta`, `versao_da_prova`, `resposta_atividade.origem` e `registrada_por`: linhas em `docs/lgpd.md` (feitas nesta Tech Spec), com a imagem e o PDF |
| Log | só ids e contagens |
| Auditoria | `prova_papel.respostas_desfeitas` e `prova_papel.leitura_substituida`, alvo o aluno, sem as letras; entram na lista por alvo (D85) |
| Provedor externo; retenção | nenhum; a da tentativa (imagem e PDF: nenhuma) |
| Arquivo do titular | `folha_resposta` (versão, datas; `codigo` em `fora`) e a `origem` nas duas versões; `registrada_por` fora (critério 2) |
| Autorização por objeto | vínculo na turma e disciplina, no repository |
| DTO | §4; nenhum devolve versão, ordem ou gabarito |

## 7b. Conformidade CNE

Alto risco (correção de objetiva), sem modelo: AIA §1.10. Aprovação humana: a conferência (nada duvidoso grava sem
`conferida`, e o leitor não manda "dúvida" ao servidor) e o lote (D33, D56). O aluno não começa a prova no papel online
(`comecar` recusa) e só vê o resultado aprovado.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente? | não: o professor lê depois da aula; o aluno não chama nada |
| Carga e fila | uma turma: 1 PDF e ~45 PUTs em minutos; sem fila (§13) |
| Limite por escola | o global; o PDF: um por usuário por vez (`429`), pelo contador do PDF do artefato |
| Rate limit | o global cobre 45 leituras; o reenvio tem recuo |
| Corridas | (a) **leitura × leitura**: `FOR UPDATE` na folha; a segunda vê a tentativa: iguais, `200`; diferentes, `409`. Ordem forçada com `WriteBlockTrigger` na tentativa; tirar o `FOR UPDATE` dá duas tentativas ou `23505` cru. (b) **leitura × reimpressão**: as duas travam a folha; a leitura depois da reimpressão vê `substituida_em` e dá 404; ao contrário, a reimpressão vale e a tentativa lida fica. (c) **leitura × encerrar**: `FOR SHARE` contra o `FOR UPDATE` do encerrar; a leitura depois dá 404, e a de antes entra no lote. (d) **aplicar duas vezes**: o índice das abertas de hoje. (e) **reimpressão duas vezes**: a última vale; o PDF lê a folha ativa |
| Índices | `folha_resposta (escola, codigo)`, `(escola, atividade_aplicada, aluno)` parcial |
| Migration e volta | expansão: colunas nulas ou com padrão. Voltar o código depois da 2.0: a rotina antiga encerraria a prova no papel vencida, com as folhas lidas até ali; parágrafo no runbook |
| Erro que não diz se gravou | o PUT e o DELETE são idempotentes: o prazo do navegador e a conexão caída repetem; o `409` é do servidor, antes de gravar |
| Métrica | `prova_papel.pdf.duracao`; `prova_papel.leitura`, por resultado |

## 8. Uso de IA

Nenhum.

## 9. Frontend

- **Aplicar** (`AplicacaoDoArtefato.tsx`): "No computador" | "No papel"; no papel, dia, horário, versões e embaralhar,
  sem duração nem tempo adicional.
- **Painel da prova no papel**, no painel ao lado de "Na turma" (`docs/interface.md` 1.7): contagens e lista
  (`GET /papel/folhas`), "Imprimir", "Ler folhas", "Encerrar" (com quantos ficam sem folha); por aluno, "Reimprimir",
  "Lançar à mão" (folha de baixo, uma linha por posição com A–D, branco, anulada) e "Desfazer".
- **Leitura**: endereço próprio, tela de foco (`isTelaDeFoco`), em pé no celular. Câmera (`getUserMedia`, traseira por
  padrão) ou "Escolher fotos" (`input file multiple`). Cada folha vira uma linha "Lida: nome", "Confira" (abre o recorte
  da linha com os botões) ou "Não enviada". O leitor e o `jsqr` num pedaço próprio (`leitor-folha-*.js`), por `import()`,
  só nesta tela, com teto próprio de 40 kB (§11).
- **Lote** (`Aprovar.tsx`): a origem ao lado do aluno. **Aluno**: "Prova no papel, dia tal", sem "Começar".
- No Chromebook, a câmera do computador ou as fotos (regra 50, item 2).

## 10. Testes

| Camada | O que será testado |
|---|---|
| Unidade | sorteio, conversão, faixas; o leitor sobre o conjunto gerado (`gerarFotoDeTeste`, a folha de `folha.ts` rasterizada e deformada) e as fotos reais (12.0), com a taxa do PRD |
| Integração | aplicar, PDF, leitura, manual, desfazer, encerrar, rotina, aluno |
| E2E | aplicar → imprimir → ler por fotos fixas → conferir → encerrar → aprovar (`chromebook`, `celular`) |
| Isolamento | §6 |

Os casos, as corridas e as mutações estão em `cenarios.md`.

## 11. Conformidade com as regras

| Regra | Como é atendida | Desvio e justificativa | Documento |
|---|---|---|---|
| 00, item 4 | PDF síncrono abaixo de 2 s | se passar, vira job com URL assinada (§13) | esta seção |
| 10, 20, 40 | §6, §7, §10 | — | `docs/lgpd.md` |
| 50, item 1 | leitor fora da entrada e da área | teto próprio de 40 kB para `leitor-folha-*` (o de tela é 30 kB; o `jsqr` sozinho tem 26,6 kB) | `apps/web/chunk-names.ts` |
| 70 | §7b | — | AIA §1.10 |
| D81 | `pdfkit`, `qrcode-generator` e `jsqr` | o leitor das bolinhas é próprio: o OpenCV.js tem 8 a 10 MB (decisão do Joaquim) | este topo |

## 12. Premissas não verificadas

- ⚠️ NÃO VERIFICADO: a câmera traseira por `getUserMedia` no Chrome do Android e do ChromeOS; sem ela, as fotos cobrem.
- ⚠️ NÃO VERIFICADO: o `jsqr` lê o QR de 25 mm numa foto de 1280 px; a 6.0 e a 12.0 medem.

## 13. Riscos técnicos

- **PDF lento**: acima de 2 s na 3.0, vira job com a URL assinada de 5 minutos do arquivo do titular, por triagem.
- **Faixas mal calibradas** mandam folha demais à conferência; a taxa de 90% é o alarme.
- **Impressão com escala**: a homografia pelas marcas a absorve.
