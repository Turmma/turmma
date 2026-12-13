# Tech Spec — Assistente e papel na discursiva (F6f)

**PRD:** `tasks/prd-assistente-e-papel-na-discursiva/prd.md` · **Status:** rascunho · Testes e telas: `cenarios.md`

Decidido pelo Joaquim (12/12/2026): o cartão gera atividade nova; cita se achar; níveis numéricos passam; 0 a 3
discursivas por geração, padrão 0.

## 1. Resumo da abordagem

Sem tabela nova. A IA escreve só no `artefato.conteudo`, antes da aplicação, pelo motor único (D18): a ferramenta de
atividade gera também discursivas do material, e a ferramenta nova **Rubrica** gera a rubrica do enunciado que o
professor escreve no cartão. Na conversa, o pedido de rubrica recebe a proposta do cartão sem modelo. No papel, a
discursiva sai no caderno e o professor lança em `correcao_discursiva`, com a versão e o lote da F6c.

## 2. Módulos afetados

| Módulo | O quê |
|---|---|
| `packages/shared` (`assistente/`, `atividade/prova-no-papel.ts`, `governanca/`, `errors/`) | §3, §4 |
| `packages/core` (`ia/tasks`: `gerar-atividade-objetiva`, `gerar-rubrica` novo, `propor-ferramenta`; `prompts/`; `0077`) | §3, §8 |
| `apps/api/src/artefato`, `assistente` | geração, citação, edição; turma e disciplina na proposta |
| `apps/api/src/atividade` (`discursiva`: o núcleo do `corrigir` extraído; `prova-no-papel`, `atividade-aplicada`, `correcao`, `minha-atividade`), `entrega` | §5.4 |
| `tools/guardas/discursiva-fora-da-ia.ts` | `prova-no-papel/` nos permitidos |
| `apps/web` | §9 |

## 3. Modelo de dados

- `discursivaSchema` ganha `citacao?` (o `citacaoSchema` da objetiva). O `PUT /v1/artefatos/:id/discursivas` só a
  mantém igual a uma já gravada no artefato; outra é `ENTRADA_INVALIDA` (citação não se inventa).
- O **modelo** devolve, na atividade, rubrica de até 4 × 4 com descrição de até 240; no cartão, a do pedido (até 6 × 6).
  O professor edita no teto da F6c.
- `propostaDeFerramentaSchema` vira união: as geradoras com `parametrosDeFerramentaSchema` (que ganha `discursivas?`
  0–3, com `quantidade + discursivas ≤ 20`) e `{ ferramenta: 'rubrica', parametros: { turmaId, disciplinaId } }`.
- `parametrosDaRubricaSchema`: turma, disciplina, `formato` (`discursiva | redacao`), `enunciado` (≤1200; tema ≤600),
  `genero?` (≤80; obrigatório na redação), `criterios?` (1–6 nomes ≤80), `niveis` (2–6), `nomesDosNiveis?` (tantos
  quantos `niveis`, ≤40).
- **`0077`**, só de função: `exigir_discursivas_do_lote_corrigidas` (0075) ganha o ramo `papel_foto`: cada aluno com
  `correcao` na entrega tem versão em cada número de `q+1` a `q+d` (os `jsonb_array_length` do artefato).
- `lancarRespostasRequestSchema` aceita `marcas: []`, que o service só deixa na prova sem objetiva (§5.4).
- `correcao_cega` mantém o default `true` (o código anterior grava assim); no papel, o service grava `false`.

## 4. API

| Método | Rota | Papel | Entrada | Saída |
|---|---|---|---|---|
| POST | `/v1/ferramentas/atividade_objetiva/gerar` (existe) | professor | + `discursivas` | como hoje |
| POST | `/v1/ferramentas/rubrica/gerar` | professor | `parametrosDaRubricaSchema` + `chaveEnvio` | `202` com a execução; `JULGAMENTO_DE_TEXTO_DE_ALUNO` (422, com a recusa fixa) sem execução |
| POST | `/v1/atividades-aplicadas` (existe) | professor | papel com discursiva deixa de ser `MODO_INVALIDO`; `correcaoCega: true` no papel é `ENTRADA_INVALIDA`, ausente vale falso | como hoje |
| PUT | `…/:id/papel/alunos/:alunoId/respostas` (existe) | professor | `marcas: []` só sem objetiva; com objetiva, `ENTRADA_INVALIDA` | `204` |
| GET | `…/:id/papel/folhas` (existe) | professor | — | + por aluno `discursivas?: { lancadas, total }`, só na encerrada com discursiva |
| GET | `…/:id/papel/alunos/:alunoId/discursivas` | professor | — | `{ aluno { id, nome }, discursivas[{ numero, questao, correcao? { niveis, devolutiva, versao, aprovada } }] }` |
| PUT | `…/:id/papel/alunos/:alunoId/discursivas/:numero` | professor | `niveis` (nulo = em branco), `devolutiva`, `reabrir?` | a correção; `NIVEL_INVALIDO`, `CONFLITO`, `FUNCAO_SUSPENSA` |
| GET | `…/:id/meu-diagnostico` (existe) | aluno | — | no papel, `discursivas[].texto` nulo |

`questao` é o bloco do `GET …/respostas` da F6c. O lançamento só responde com a aplicação **encerrada** e o aluno **do
lote** (com `correcao` na entrega vigente); fora disso, e com `numero` fora das discursivas, o `404` do inexistente.
`Cache-Control: no-store`.

## 5. Fluxo

1. **Atividade com discursivas.** A conferência de citação e `anularHabilidadesForaDaSecao` (`conferencia.ts`) leem as
   duas listas. O artefato nasce rascunho, sem entrega, como hoje.
2. **Rubrica pelo cartão.** O `POST` confere o vínculo e passa `pedeJulgamentoDeTextoDeAluno` só sobre `enunciado`
   (gênero e nomes têm só tamanho e formato: `PEDE_NOTA` pegaria "0 a 200"). Pedido recusado não cria execução. O comando
   relê os parâmetros, busca o material pelo enunciado e, sem trecho, segue sem citação (decisão do Joaquim; a
   `SEM_MATERIAL_DA_SERIE` não vale aqui). Grava um artefato `atividade_objetiva` com `questoes: []` e uma discursiva ou
   uma redação: o enunciado (ou tema e gênero) do professor, `habilidade: null`, o limite padrão do formato, a rubrica
   gerada e a `citacao` se houver. O título não leva o enunciado ("Redação: <gênero>", "Discursiva de <disciplina>").
3. **Conversa.** `semModelo`, nesta ordem: (a) a recusa fixa, como hoje; (b) `pedeRubrica(mensagem)`, predicado único
   exportado (o `PEDE_RUBRICA_NO_PEDIDO` de hoje), devolve a proposta `rubrica` com texto fixo, sem nada da mensagem; com
   `semProposta`, texto fixo que aponta o cartão. O Assistente acrescenta turma e disciplina, como nas outras propostas.
   O pedido que o predicado não reconhece vai ao modelo, sob o prompt novo ("a rubrica sai do cartão"); o `conferir`
   reprova texto com cara de rubrica (`isRubricaInteira`) e o `reservaQuandoInvalida` devolve a proposta fixa.
4. **Papel.**
   - *Aplicar e imprimir:* as versões embaralham só as objetivas (sem objetiva, `versoes = 1`). No caderno, depois das
     objetivas, cada discursiva com o enunciado (na redação, tema, gênero e texto motivador), a rubrica se
     `mostrarRubrica` e `ceil(limite / CARACTERES_POR_PAUTA)` pautas, com `setImmediate` antes de cada uma. A folha de
     resposta só tem objetivas; sem objetiva, não sai.
   - *Presença sem objetiva:* "Marcar presente" é o lançamento à mão com `marcas: []`, que cria a tentativa (aberta). O
     `DELETE` desfaz. Quem faltou não tem tentativa e fica fora do lote (PRD §7).
   - *Encerrar:* como hoje (`total = 0` sem objetiva).
   - *Lançar:* o núcleo do `CorrecaoDiscursivaService.corrigir` (trava, upsert, `reabrir` e lote substituto, F6c §5.5 e
     §5.7), com o aluno pelo id, `cega = false` e `niveis` nulo como em branco declarado.
   - *Aprovar:* `consultaDasPendentes` e `pendentesPorAplicacao` (`correcao.repository.ts:227`, `:290`) ganham o ramo do
     papel ali mesmo: pendente é o aluno do lote sem versão no número. Duas leituras de uma tabela cada (a `correcao` pela
     entrega, as versões pela aplicação), cruzadas no service. No `apresentado`, `corrigidas` conta a versão mais nova com
     níveis, `emBranco` a com níveis nulos, e `cega` é falso.

## 6. Isolamento

Escopo do contexto, no repository: turma e disciplina de vínculo confirmado (cartão); aplicação alcançada e aluno do
lote (lançamento). Nenhum `@Unscoped()`. Casos no `cenarios.md` §2, todos com o `404` do inexistente; as rotas novas na
`matriz.test.ts` (o lançamento com a ação `lancar`).

## 7. Dado pessoal

| Item | Resposta |
|---|---|
| Campos novos | nenhum; no `docs/lgpd.md` (na tarefa da 0077), a linha da correção da discursiva ganha o lançamento do papel (do caderno, sem texto nem cega), e a da resposta, que no papel o texto não entra |
| Log, auditoria, retenção | só ids, nunca o enunciado do cartão; a auditoria e a retenção da F6c |
| Provedor externo | campos do cartão e trechos; nunca resposta |
| Arquivo do titular | sem tabela nova; o caso do papel, sem `resposta_discursiva`, ganha teste |
| Autorização e DTO | §6 e §4 |

## 7b. Conformidade CNE

**A pergunta 1 do PRD** (Joaquim, 12/12): em `gerar_rubrica`, `atribuiNotaOuConceito` não roda em nome nem
descrição de nível (constante nomeada; "120 pontos" e "de 0 a 200" passam). As barreiras: a regra de entrada no enunciado
(§5.2) e a saída estrita. Na conversa, a rubrica nem chega ao modelo. **Resto
declarado:** texto de aluno colado no enunciado sem pedido nenhum chega ao modelo; com `conversaTrazTextoDeAluno(enunciado)`
verdadeiro, `julgaTextoDeAluno` e a rubrica sob medida rodam na saída e a reprovam. Por isso a tarefa declara
`levaTextoDeAluno` e `levaTextoLivreDePessoa` (D62). O cartão diz que não é lugar de texto de aluno.

No papel não há correção cega (RF5). O `fazSozinha` de `conversa_e_ferramentas` (regra 70, item 5) passa a nomear
discursiva e rubrica. Sem AIA nova: a rubrica não está na lista da D60.

## 7c. Carga e falha

| Item | Resposta |
|---|---|
| Caminho quente e limite | não; a geração na fila `ferramenta` com o `IaRequestRateLimit`; o lançamento no limite global |
| Corridas | `cenarios.md` §3: lançamento × aprovação, lançamento duplo, reabrir, presença × encerrar, clique duplo no cartão (`chaveEnvio`) |
| PDF | `limite-do-pdf.ts` e o critério da F6c §7c: a tarefa mede 45 alunos em redação de 5.000 e 20 discursivas no teto; acima de 2 s ou de 100 ms de event loop, parada do Joaquim (vira job) |
| Índices | nenhum: as leituras usam os da 0075 e da 0070; o `EXPLAIN` das pendentes do papel confere a aplicação na `Index Cond` (regra 40) |
| Migration e volta | a 0077 só troca a função. O código anterior não lê a `citacao` da discursiva nem a proposta `rubrica` em `mensagem_agente`: só dado sintético, o runbook ganha "Voltar o código depois da F6f" (apagá-las antes), como na F6c |
| Quando cai | como as ferramentas de hoje |
| Erro que não diz se gravou | lançamento e presença idempotentes, a tela repete; o cartão, com a mesma `chaveEnvio` |

## 8. Uso de IA

| Caso | Perfil | Saída | Tetos |
|---|---|---|---|
| `gerar_atividade_objetiva` | `padrao` | + `discursivas` | saída 12.000 (hoje 6.000); entrada revista; truncada é `IA_SAIDA_INVALIDA` |
| `gerar_rubrica` (`conversa_e_ferramentas`) | `padrao` | `rubricaSchema` estrito | saída 6.000; entrada ~8.000 |

**Conferência da saída** (`pedagogia-reviewer`, 12/12): critérios e níveis na contagem pedida; nomes do professor
copiados na ordem; nada vazio nem repetido; nenhuma palavra da lista fechada de juízo sobre a pessoa (esforço, capricho,
dedicação, preguiça, comportamento, atenção). Na discursiva: página dos trechos, habilidade recebida ou null, limite na
faixa, sem cópia de trecho longo. Descritor observável, níveis progressivos e linguagem da série são da amostra.

**Custo** (`llm-integrator`, 12/12; 8 atividades e 3 rubricas por mês, preços da Maritaca `-br-sp`): R$ 0,20 a R$ 1,00 a
mais por professor e mês. Prompts versionados em `packages/core/src/ia/prompts/`.

## 9. Frontend

Medidas no `docs/interface.md`, na tarefa da tela.

- **Ferramentas:** "Rubrica", na categoria **Corrigir** (como o `docs/interface.md` já a descreve), com os campos da §3,
  o aviso "Este cartão não é lugar de texto de aluno…" e a recusa fixa em `role="alert"`; a atividade ganha
  "Discursivas" (0 a 3). Função suspensa: a frase da suspensão nos dois.
- **Conversa:** a proposta `rubrica` abre o cartão vazio, com turma e disciplina.
- **Artefato:** a página citada; sem ela, "Rubrica sem página do material".
- **Aplicar:** no papel, sem "Correção cega" (com o porquê) e "Imprimir a rubrica no caderno".
- **Prova no papel:** sem objetiva, "Marcar presente"; encerrada, a tela nova "Lançar as discursivas", por aluno
  (`fieldset` por critério, "Em branco", devolutiva, "Salvar e ir para o próximo aluno"), aberta da lista e do
  "Faltam N discursivas" do Aprovar.
- **Aluno:** no papel, "Sua resposta está no caderno que você entregou.".

**De onde vem:** lista e contagem, `GET …/papel/folhas`; lançamento, `GET …/discursivas` do aluno; faltas,
`discursivasPendentes`; resultado, `meu-diagnostico`.

**Textos que a mudança desmente**, cada um na tarefa que toca o arquivo: `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO` e as
respostas do `falso` ("O que eu preparo aqui é atividade objetiva, plano de aula…"); a linha de rubrica do prompt de
`propor_ferramenta`; `NOME_DA_FERRAMENTA.atividade_objetiva` passa a "Atividade" (`Ferramentas.tsx`,
`CartaoDeFerramenta.tsx`, `ferramentas.ts`, `Artefato.tsx`, `AplicacaoDoArtefato.tsx`, `AtividadesDaTurma.tsx`,
governança, `docs/roteiro-da-demonstracao.md`); o porquê do papel desligado em `AplicacaoDoArtefato.tsx:182`; a seção
"Discursiva e redação" do `docs/interface.md`; o `fazSozinha` da governança.

**Leitores da estrutura estendida:** `ProvaNoPapel.tsx` e `Atividade.tsx` do aluno ("Prova no papel · 2 discursivas",
nunca "0 de 0"), `EncerramentoDaAtividade.tsx`, `aprovar.ts`, `AtividadesDaTurma.tsx`; a `citacao`, em
`pdf-do-artefato.ts`, `adaptacao.command.ts` e `EditorDeDiscursivas.tsx`, que a copiam.

## 10. Testes

No `cenarios.md`.

## 11. Conformidade com as regras

| Regra | Desvio e justificativa |
|---|---|
| 30.12 | a rubrica sem trecho do material sai sem citação, marcada na tela (Joaquim, 12/12) |
| 60.1 | o `tipo` segue `atividade_objetiva` (F6c §11); muda o rótulo |

## 12. Premissas não verificadas

Nenhuma.

## 13. Riscos técnicos

A rubrica 6 × 6 no modelo local (a amostra `rubrica_de_discursiva` da F5b mede); o caderno de redação de 45 alunos e
o limite do PDF (§7c).
