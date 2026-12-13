# Tech Spec — Assistente e papel na discursiva (F6f)

**PRD:** `tasks/prd-assistente-e-papel-na-discursiva/prd.md` · **Status:** rascunho · Testes, telas e textos: `cenarios.md`

Joaquim, 12/12: o cartão gera atividade nova; cita se achar; níveis numéricos passam; 0 a 3 discursivas, padrão 0.
13/12: a parte discursiva do papel sai num PDF à parte, uma vez por aplicação; a geração fica no teto de saída de hoje.

## 1. Resumo

Sem tabela nova. A IA escreve só no `artefato.conteudo`, antes de aplicar (D18): discursivas na atividade, e a
ferramenta nova **Rubrica**; a conversa aponta o cartão sem modelo. No papel, a discursiva sai em folha à parte e o
professor lança em `correcao_discursiva`, com a versão e o lote da F6c.

## 2. Módulos

`packages/shared`; `packages/core` (`ia/tasks`, `prompts/`, `0077`, `0078`); `apps/api` (`artefato`, `assistente`, `atividade`,
`entrega`); `tools/guardas/discursiva-fora-da-ia.ts` (`prova-no-papel/` nos permitidos); `tools/ia/amostras.ts`; `apps/web`.

## 3. Modelo de dados

- `discursivaSchema` ganha `citacao?` (o `citacaoSchema` da objetiva). O `PUT /v1/artefatos/:id/discursivas` só a
  mantém igual a uma já gravada no artefato; outra é `ENTRADA_INVALIDA`.
- O **modelo** devolve, na atividade, rubrica de até 4 × 4 com descrição de até 240; no cartão, a do pedido (até 6 × 6).
  O professor edita no da F6c.
- `propostaDeFerramentaSchema` vira união: as geradoras com `parametrosDeFerramentaSchema` (que ganha `discursivas?`
  0–3, com `quantidade + 5 × discursivas ≤ 20`, a `quantidade` ausente contando o padrão 5, §8) e `{ ferramenta: 'rubrica', parametros: { turmaId, disciplinaId } }`.
  Esquemas estritos: `escolaId` ou `anoLetivoId` no corpo é recusado.
- `parametrosDaRubricaSchema`: turma, disciplina, `formato` (`discursiva | redacao`), `enunciado` (≤1200; tema ≤600),
  `genero?` (≤80; obrigatório na redação), `criterios?` (1–6 nomes ≤80), `niveis` (2–6), `nomesDosNiveis?` (tantos
  quantos `niveis`, ≤40).
- **Migrations**, uma por tarefa (a 0077 no tronco), sob `SET LOCAL lock_timeout = '5s'`:
  - `0077`: `exigir_discursivas_do_lote_corrigidas` ganha o ramo `papel_foto`, no laço da 0075: lê por chave a aplicação (escola e ano de `NEW`;
    o modo) e o artefato (escola, ano e id; `q` objetivas e `d` discursivas); para cada
    aluno de `correcao` por `(escola, entrega)` e cada número de `q+1` a `q+d`, um `PERFORM` em `correcao_discursiva`
    pelo prefixo `(escola, aplicação, aluno, número)`, `FOR SHARE`. Nenhuma junção.
  - `0078`, com `gerar_rubrica`: `execucao_agente_tarefa_valida` e `execucao_agente_tarefa_da_funcao` aceitam o par
    (`gerar_rubrica`, `conversa_e_ferramentas`), com `TAREFAS_DE_IA` e `FUNCAO_DA_TAREFA_DE_IA`; e o check novo
    `consumo_ia_rubrica_sem_conversa` (`entrada` e `saida` nulas). Todos `NOT VALID`, sem varrer as tabelas; os
    `VALIDATE` vão ao `TODO.md`; o runbook ganha "Se a 0078 falhar no deploy" (precedente: a 0067).
- `lancarRespostasRequestSchema` aceita `marcas: []`; o service só o deixa sem objetiva (`ENTRADA_INVALIDA`).
- `correcao_cega` mantém o default `true` (o código anterior grava assim); no papel, grava `false`.

A tarefa 1.0 deixa o tronco assim: a `citacao` entra também no contrato de escrita (`discursivaEscritaSchema`, pelos
campos comuns), e o serviço a recusa em qualquer corpo (`ENTRADA_INVALIDA`) até o `PUT` conferir contra o artefato; a
lista `marcas: []` passa no contrato e o serviço a recusa em qualquer prova até o lançamento conferir se há objetiva. Os
casos do gatilho da `0077` ficam em `packages/core/src/db/schema/discursiva.int.test.ts`, que monta um banco pelas
migrations a cada corrida, e o descarte que espera usa um ajudante local (o `esperarNaTrava` é da API).

## 4. API

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| POST | `/v1/ferramentas/atividade_objetiva/gerar` (existe) | + `discursivas` | como hoje |
| POST | `/v1/ferramentas/rubrica/gerar` | `parametrosDaRubricaSchema` + `chaveEnvio` | `202` com a execução; `JULGAMENTO_DE_TEXTO_DE_ALUNO` (422, recusa fixa) sem execução |
| POST | `/v1/atividades-aplicadas` (existe) | papel com discursiva vale; `correcaoCega: true` no papel, `ENTRADA_INVALIDA` | como hoje |
| GET | `…/:id/papel/cadernos.pdf` (existe) | — | só objetivas, e a linha que aponta a folha das discursivas; sem objetiva, `404` |
| GET | `…/:id/papel/discursivas.pdf` (`imprimir`) | sem query (`404`) | uma cópia sem nome, nos limites do PDF; sem discursiva, `404` |
| PUT | `…/:id/papel/alunos/:alunoId/respostas` (existe) | `marcas: []` só sem objetiva | `204` |
| GET | `…/:id/papel/folhas` (existe) | — | + por aluno `discursivas?: { lancadas, total }`, na encerrada com discursiva |
| GET | `…/:id/papel/alunos/:alunoId/discursivas` | — | `{ aluno { id, nome }, discursivas[{ numero, questao, correcao? { niveis, devolutiva, versao, aprovada } }] }` |
| PUT | `…/:id/papel/alunos/:alunoId/discursivas/:numero` | `niveis` (nulo = em branco), `devolutiva`, `reabrir?` | a correção; `NIVEL_INVALIDO`, `CONFLITO`, `FUNCAO_SUSPENSA` |
| GET | `…/:id/meu-diagnostico` (existe, aluno) | — | no papel, `discursivas[].texto` nulo |

`questao` é o bloco do `GET …/respostas` da F6c; `correcao`, a versão mais nova (depois do `reabrir`, a pendente). O
lançamento só vale na aplicação **encerrada**, para aluno **do lote** e `numero` de discursiva; fora disso, o `404` do
inexistente. `FUNCAO_SUSPENSA` é o da F6c (`reabrir` sem lote pendente, `correcao_de_objetiva` suspensa); lançamento e
presença não olham `conversa_e_ferramentas`. Rotas novas com `no-store`.

No contrato, `correcaoCega` do `POST /v1/atividades-aplicadas` não tem padrão: o ausente chega ao serviço como ausente,
e na prova online o banco grava `true`. O `questoes` do `GET …/papel/folhas` vai de 0 (a prova sem objetiva) a 20. A
matriz não ganha célula: `discursivas.pdf` é `atividade_aplicada.imprimir`, o `GET` do lançamento é `ver_folhas`, o
`PUT` é `lancar`, e a rubrica é `ferramenta.gerar`.

## 5. Fluxo

1. **Atividade.** Citação e `anularHabilidadesForaDaSecao` conferem as duas listas.
2. **Rubrica pelo cartão.** O `POST` confere o vínculo e passa `pedeJulgamentoDeTextoDeAluno` só sobre `enunciado`;
   o recusado não cria execução nem loga o enunciado. O comando confere o
   vínculo de novo e busca o material pelo enunciado na escola (sem o recorte de série); sem trecho, sem citação. Grava um artefato `atividade_objetiva` com `questoes: []` e uma discursiva ou
   redação: o texto do professor, `habilidade: null`, o limite padrão, a rubrica e a `citacao` se houver; título sem o
   enunciado ("Redação: <gênero>").
3. **Conversa.** `semModelo`: a recusa fixa primeiro; depois `pedeRubrica` (o `PEDE_RUBRICA_NO_PEDIDO` exportado) devolve
   a proposta `rubrica` com texto fixo (com `semProposta`, só o texto que aponta o cartão); turma e disciplina, do
   Assistente. O não reconhecido vai ao modelo; rubrica em texto é reprovada (`isRubricaInteira`) e a reserva devolve a
   proposta.
4. **Papel.**
   - *Imprimir:* as versões embaralham só as objetivas (sem objetiva, `versoes = 1`); caderno e folha de resposta só
     têm objetivas. A **folha das discursivas** é uma por aplicação: "Nome" e "Turma" em branco, cada discursiva com o
     número dela, o enunciado (na redação, tema, gênero e texto motivador), a rubrica se `mostrarRubrica` e
     `ceil(limite / CARACTERES_POR_PAUTA)` pautas, com `setImmediate` antes de cada discursiva. Uma cópia no teto: ~340 ms (F6c §7c); a tarefa mede.
   - *Presença sem objetiva:* "Marcar presente" é o lançamento à mão com `marcas: []`, que cria a tentativa; o `DELETE`
     desfaz. Quem faltou fica fora do lote (PRD §7). A tentativa não tem autor (§7). Na lista das folhas, o presente sai como
     `manual` (é o lançamento à mão, sem resposta); `lida` pede resposta que veio da folha.
   - *Destaque "em branco" no papel* (divergência da 6.0, 13/12): `em_branco` é a prova inteira em branco, objetivas e
     discursivas (D33; F6c §5.4), e no papel o texto não entra, então o sistema não sabe se a discursiva foi escrita. Na
     aplicação `papel_foto` com ao menos uma discursiva, `corrigirOuSubstituir` (`encerramento.ts`) passa
     `discursivasEmBranco: false` a todo aluno: o presente da redação (`total = 0`) e o da mista que deixou só as
     objetivas em branco não são destacados. `fora_do_historico` e `padrao_de_erro` seguem pelas objetivas, como hoje.
     A regra vale no encerrar, no recálculo do pendente e no lote substituto da reabertura, então o destaque não muda
     entre eles. O papel só objetiva e a prova online não mudam. O olhar que a D33 pede está no lançamento: a aprovação
     só sai com toda discursiva de todo presente lançada, inclusive a "Em branco".
   - *Lançar:* o núcleo do `CorrecaoDiscursivaService.corrigir` (trava, upsert, `reabrir`, suspensão, lote substituto;
     F6c §5.5 e §5.7), com o aluno pelo id, `cega = false` e `niveis` nulo como em branco.
   - *Aprovar:* `consultaDasPendentes` e `pendentesPorAplicacao` ganham o ramo do
     papel: pendente é o aluno do lote sem versão no número. Duas leituras de uma tabela cada, na escola e no ano (a
     `correcao` pela entrega, as versões pela aplicação), cruzadas no service. No `apresentado`, `corrigidas` conta a
     versão mais nova com níveis, `emBranco` a com níveis nulos, e `cega` é falso.

**A folha das discursivas, como a 5.0 a fez.** `CARACTERES_POR_PAUTA` é 70, com linhas de 8 mm (o limite de 800 vira 12
linhas). A folha leva o aviso de IA quando um modelo escreveu o artefato, como o PDF dele e os cadernos; a atividade
escrita à mão sai sem o aviso. As métricas `prova_papel.pdf.duracao`, `.atraso_event_loop` e `.recusa` ganham o atributo
`documento` (`cadernos` ou `discursivas`). `distribuicao.ts` não muda: sem objetiva, `versoes: 2` já é recusada por
`camposInvalidosDaProva`, porque 0 questões têm uma ordem só.

## 6. Isolamento

No repository: vínculo confirmado (no `POST` e no comando); aplicação alcançada e aluno do lote; o material, na escola.
Nenhum `@Unscoped()`. Casos no `cenarios.md` §2; as rotas novas na `matriz.test.ts`.

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| `docs/lgpd.md` (a tarefa de cada linha: `tasks.md`) | correção: o lançamento do papel, sem texto nem cega; resposta: no papel o texto não entra; linha 64: a presença sem objetiva, sem autor; 107: os parâmetros do cartão em `execucao_agente.entrada`, texto livre que pode trazer texto de aluno, com a retenção da execução; 109: `gerar_rubrica` sem entrada nem saída, por check; 62: a folha das discursivas, PDF sem pessoa, montado em memória |
| Log, auditoria, retenção | só ids, nunca o enunciado, nem na recusa; a auditoria e a retenção da F6c |
| Provedor externo | campos do cartão e trechos, nunca `resposta_discursiva`; texto colado no enunciado é o resto da §7b; a atividade, como hoje |

## 7b. Conformidade CNE

**A pergunta 1 do PRD** (Joaquim, 12/12): em `gerar_rubrica`, `atribuiNotaOuConceito` não roda em nome nem descrição de
nível (constante nomeada): "120 pontos" e "de 0 a 200" passam. Na rubrica da atividade ela passa a rodar: lá os níveis
são do modelo; o nível numérico é pedido do professor, no cartão. O tema da atividade fica como hoje, sem a chave.

**Resto declarado:** texto de aluno colado no enunciado sem pedido chega ao modelo: a tarefa declara
`levaTextoDeAluno` e `levaTextoLivreDePessoa` (D62). Com `conversaTrazTextoDeAluno(enunciado, [])` verdadeiro, a saída é reprovada se um nome ou descrição de nível **aponta texto concreto** ("o texto acima",
"este texto", "a redação apresentada", "seu texto") ou cita pessoa (`saidaCitaPessoa`), com ou sem nível ou pontuação,
ou é rubrica sob medida. O atalho de `isRubricaInteira` não vale aí. O texto curto sem marca fica declarado no cenário.

O `fazSozinha` de `conversa_e_ferramentas` passa a "Gera rascunho de atividade (objetiva e discursiva), rubrica, plano de
aula e material a partir do material da escola, com a página citada quando há trecho dele. Não corrige nem dá nota a texto de aluno."; o `esperaAprovacao`, a
"Nada vai ao aluno: o que sai é rascunho do professor até ele aplicar.". Sem AIA nova.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente | o PDF das 7h20, uma cópia nos limites de `limite-do-pdf.ts`; a geração na fila `ferramenta` |
| Corridas | `cenarios.md` §3, com ordem forçada |
| Índices | nenhum (os da 0075 e da 0070); o `EXPLAIN` das pendentes no `cenarios.md` §5 |
| Migration e volta | o código anterior não lê a `citacao` da discursiva nem a proposta `rubrica`, conta zero pendentes no papel (a 0077 recusaria a aprovação) nem conhece a tarefa `gerar_rubrica` em `execucao_agente`. Só dado sintético: o runbook ganha "Voltar o código depois da F6f", que lista (primeiro as com correção aprovada) e apaga essas linhas, aplicações e execuções; com dado real, pelo ciclo de vida, auditado |
| Quando cai | como hoje: saídas de até 6.000, no prazo de 140 s do `padrao` |
| Erro sem resposta | lançamento e presença idempotentes; o cartão, pela `chaveEnvio` |

## 8. Uso de IA

| Caso | Perfil | Saída | Tetos |
|---|---|---|---|
| `gerar_atividade_objetiva` | `padrao` | + `discursivas` | saída 6.000, como hoje; `quantidade + 5 × discursivas ≤ 20`; truncada é `IA_SAIDA_INVALIDA` |
| `gerar_rubrica` (`conversa_e_ferramentas`) | `padrao` | `rubricaSchema` estrito | saída 4.000; entrada ~8.000 |

**O peso 5:** objetiva ~300 tokens; discursiva com rubrica 4 × 4 de 240 caracteres ~1.400; rubrica 6 × 6 ~3.400. A
reserva de `gerar_rubrica` (~12.000) fica abaixo da da atividade (~38.000): a conta da `ferramenta` no `docs/infra.md`
§5.3 e §5.4 segue pela atividade, e a tarefa da rubrica o escreve lá.

**Prompt de `gerar_rubrica`** (versionado, como a linha nova do de `propor_ferramenta`): os campos do cartão, série e
trechos; pede descritor observável e impessoal ("o texto apresenta", nunca "seu texto"), níveis progressivos e linguagem da
série. Uma chamada.

**Conferência da saída**, nas duas tarefas: a contagem pedida (na atividade, mais discursivas que as pedidas é inválida); nomes do professor na ordem; nada vazio nem
repetido; nenhuma palavra da lista fechada de juízo sobre a pessoa (esforço, capricho, dedicação, preguiça), constante
nomeada; no cartão, a chave da §7b. Na discursiva da atividade, também: página dos trechos, habilidade
recebida ou null, limite na faixa, sem cópia de trecho longo.

**O que a atividade fixou (tarefa 2.0):** a discursiva gerada é sempre `discursiva` (a redação vem sozinha), com a página
citada obrigatória. Cópia de trecho longo são 30 palavras seguidas do material no enunciado
(`PALAVRAS_SEGUIDAS_DE_UMA_COPIA`). A lista de juízo (`PALAVRAS_DE_JUIZO_SOBRE_A_PESSOA`, em `rubrica-gerada.ts`) leva as
quatro palavras e o adjetivo delas, sem "dedicado", que fala do texto. Na atividade, a conferência de nota roda no nome e
na descrição de cada nível, e não no nome do critério nem no enunciado. O teto de entrada passou de 31.300 para 32.000
(o esquema e a instrução cresceram), e a reserva da atividade é ~38.000. No `PUT`, "igual a uma já gravada no artefato"
inclui a citação de uma objetiva: é página que o próprio artefato já cita.

**Amostra e custo:** `cenarios.md` §7 (Ollama local); 8 atividades e 3 rubricas por professor e mês, R$ 0,20 a R$ 1,00
a mais.

## 9. Frontend

Estados, erros, textos desmentidos e leitores: `cenarios.md` §6.

- **Ferramentas:** "Rubrica", em **Corrigir**, com os campos da §3, os avisos (não é lugar de texto de aluno; a IA não
  corrige nem dá nota) e a recusa fixa; a atividade ganha "Discursivas" (0 a 3), com o peso.
- **Artefato:** o selo de IA no gerado; a página citada, ou "Rubrica sem página do material".
- **Aplicar:** no papel, sem "Correção cega" (com o porquê) e "Imprimir a rubrica na folha das discursivas".
- **Prova no papel:** "Imprimir as discursivas"; sem objetiva, "Marcar presente"; encerrada, a tela nova "Lançar as
  discursivas", por aluno, aberta da lista e do "Faltam N discursivas" do Aprovar.
- **Aluno:** "Sua resposta está na folha que você entregou.".

## 11. Desvios das regras

- 30.12: a rubrica sem trecho do material sai sem citação, marcada na tela (Joaquim, 12/12).
- 60.1: o `tipo` segue `atividade_objetiva` (F6c §11); muda o rótulo.

## 12. Premissas não verificadas

O peso 5 e os ~3.400 tokens são conta de caracteres: as amostras medem a saída (Ollama local); passando de 6.000, o peso sobe.

## 13. Riscos

A rubrica 6 × 6 no modelo local.
