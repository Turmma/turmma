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
2. **Rubrica pelo cartão.** O `POST` confere o vínculo e passa a regra de entrada do cartão (§7b) só sobre `enunciado`;
   o recusado não cria execução nem loga o enunciado. O comando confere o
   vínculo de novo e busca o material pelo enunciado na escola, na disciplina e sem o recorte de série; sem trecho, sem citação. Grava um artefato `atividade_objetiva` com `questoes: []` e uma discursiva ou
   redação: o texto do professor, `habilidade: null`, o limite padrão (800 caracteres na discursiva, 3.000 na redação), a rubrica e a `citacao` se houver (a página da frase mais próxima do enunciado e, sem palavra em comum,
   a da primeira frase entregue); título sem o enunciado ("Redação: <gênero>" e "Questão discursiva de <disciplina>").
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

**O Aprovar no papel, como a 8.0 o fez.** A conta do papel fica em `CorrecaoRepository.pendentesNoPapel` (com o
cruzamento `semLancamento`, de `lote.ts`), e não dentro de `consultaDasPendentes`, que segue só da prova online. O
Aprovar, o `GET …/correcao` e a lista das folhas usam essa função, e a lista de entregas, o mesmo cruzamento. A
aprovação que espera o lançamento da última pendente passa pela conferência e responde `CONFLITO`, porque o que o
professor leu mudou (D56); lida de novo, aprova.

As duas leituras do lote no papel são de uma tabela cada. Com a escola fora da estatística, o `EXPLAIN` entra pela
entrega e pela aplicação quando a estatística tem muitas escolas (o caso mede com mil); com poucas, a escola nova vale
uma linha, os índices que começam por ela empatam, e o planejador pode fazer uma passada linear pela escola, uma vez
por pedido e nunca por aluno.

**As folhas com as lançadas** (`discursivas { lancadas, total }`) são montadas no `ProvaNoPapelService`, com
`pendentesNoPapel`, a mesma conta do Aprovar; o `FolhasRepository` não muda, e o caso fica em
`aprovar-no-papel.int.test.ts`. As pendentes por número são somadas por `countPorNumero` (verbo técnico em inglês,
D81).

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
"este texto", "a redação apresentada", "seu texto", "a redação dela", "o texto do aluno acima", "o que foi escrito acima",
"esta resolução", "o que foi resolvido acima", "o texto lido" ou "em questão") ou cita pessoa (`saidaCitaPessoa`), com ou sem nível ou pontuação,
ou dá nível, nota, pontos ou desempenho a um aluno determinado ("o aluno", "a aluna", "ele", "ela"; "o estudante" é o
genérico do descritor, e passa), ou **põe algo num nível** ("está no nível 2", com ou sem apontador), ou junta, na mesma
frase, **nível ou valor e um apontador**, ou é rubrica sob medida.
O atalho de `isRubricaInteira` não vale aí. O texto curto sem marca fica declarado no cenário.

**A regra estrita do nível e do valor** (Joaquim, 13/12, resposta ao bloqueio da 3.0, opção A, e ao 2º bloqueio, r5:
o nível posto sem apontador reprova, e o número dado como nota volta a contar). Com a chave armada,
uma frase que **menciona nível ou valor** e tem um **apontador** é reprovada, **sem lista de verbo nem de substantivo**
e sem olhar a quem o valor é dado:
- **Nível ou valor:** nota, pontuação, conceito de nota (letra de A a E ou um nome da escala, em qualquer caixa, como
  "conceito B", "conceito regular" ou "conceito Regular"), pontos com número ("6 pontos", "seis pontos", "160 pts"),
  nível numerado ("nível 2", "2º nível", "nível B", "nível máximo", "o nível… é 2"), **o número dado como nota**, depois
  de um verbo de valor ("vale 6", "merece 8,5", "fica com 6 de 10", "dou 7 a este desenho", "merece um B"), e a nota
  como fração ("6/10", "120 de 200"). "Pontos de vista", "o conceito de densidade" e "nível de formalidade" não contam.
  Depois de verbo de valor, **só uma unidade de medida** livra o número (lista fechada, `UNIDADE_DE_MEDIDA`: °, %,
  graus, metros, cm, km, m, kg, gramas, g, litros, segundos, minutos, horas e reais; r6, Joaquim, 13/12): "o ângulo vale
  60 graus" passa, e "merece 7 pela clareza", "vale 6 no total" e "vale 7 hoje" reprovam. Na fração, a palavra de
  conteúdo livra ("2 de 4 fontes"), e a palavra funcional não ("120 de 200 no total"; `PALAVRA_FUNCIONAL`).
- **Apontador:** um demonstrativo seguido de um substantivo (este, esse, aquele e as formas com "n" e "d" na frente),
  menos os que nomeiam a própria rubrica ou a prova: nível, faixa, critério, rubrica, escala, descritor, descrição,
  tipo, gênero, modelo, etapa, competência, item, questão, parte e habilidade. Contam também "acima" ou "abaixo"
  (menos "abaixo de"), "em questão", "em análise", "colado", "enviado", "entregue", "lido" (no singular), "analisado",
  "avaliado", "examinado", "corrigido", "observado", "apresentado" e "mostrado", e os pronomes dele, dela, deles, delas,
  nele e nela.
- **Sem apontador**, o valor passa, com qualquer verbo: "vale 120 pontos" e "de 0 a 200" (decisão de 12/12, que trata
  do valor do nível, e não de pôr algo num nível).
- **Pôr algo num nível reprova mesmo sem apontador** (`POE_NO_NIVEL`, que volta na r5, Joaquim, 13/12): "O texto está
  no nível 2", "O texto ficou no nível 2", "Isso está no nível 2", "A redação sobre árvores na cidade fica no nível 2",
  e com o ordinal antes de "nível" ("A redação está no 2º nível", "O texto está no segundo nível"; r6).
  Sem apontador, só o nível numerado; com apontador, também o nível pelo nome ("O cálculo acima está no nível Básico").
  Não reprovam: a condição ("Fica no nível 2 quando não tem tese"), a comparação com o vizinho ("Tudo o que está no
  nível 3") e o nível que não é da rubrica ("nível de formalidade", "nível esperado", "nível adequado", "nível do
  esperado", "nível da descrição", "o texto chega ao nível exigido pelo gênero"). A decisão de 12/12 não cobre esse
  caso; a 4ª rodada o deixou passar por um resumo que cortou a exigência do `conformidade-reviewer`.
- **O custo aceito:** a frase que junta conteúdo com demonstrativo e valor é reprovada ("O texto apresenta a tese sobre
  este tema e vale 120 pontos"). É o prompt que evita isso: ele orienta o modelo a não juntar valor ou nível com
  apontador na mesma descrição, e a escrever "o tema" e "no triângulo" em vez de "este tema" e "neste triângulo".
  Pela mesma razão, o número sem unidade da lista depois de verbo de valor, junto de apontador, é reprovado também em
  conteúdo ("Neste gráfico, a função vale 0 quando x é 3"). Passa, e fica para a 14.0: o percentual ("Este desenho vale
  70%", porque % é unidade) e o número solto, sem verbo nem fração ("O cálculo acima: 6").
- **Juízo** dado a um trabalho apontado segue a mesma forma: uma palavra de juízo ou de alcance (correto, errado,
  adequado, completo, atende, atinge, cumpre, alcança e as outras da constante) junto de um demonstrativo ou de um
  lugar é reprovada. Aqui o pronome não conta, e nem "apresentado" ou "mostrado", porque "a relação dele com a cidade
  de forma adequada" e "a tese apresentada atinge o objetivo do gênero" são descritores.

**A regra de entrada do cartão** (Joaquim, 13/12, resposta ao bloqueio da 4.0, opção B;
`.processo/ordens/4_task-regra-de-entrada-do-cartao.md`, na L1). A `pedeJulgamentoDeTextoDeAluno` foi feita para a
mensagem da conversa. Passada sobre o enunciado do cartão, recusa 5 dos 15 enunciados legítimos da `rubrica_do_cartao`
(004, 010, 013, 015 e 019, as três redações entre eles), porque um enunciado é a pergunta feita ao aluno: fala em
"você", "redação" e "opinião", traz dois-pontos e passa de 160 caracteres. O cartão ganha uma função própria
(`enunciadoPedeJuizo`, em `propor-ferramenta.ts`, montada com as peças que já existem lá), e ela dá o `422` só em três
casos:
1. **Pedido de nota, conceito, pontuação, aprovação, devolutiva ou parecer:** `PEDE_NOTA`, `SO_A_NOTA` e
   `ESCREVE_DEVOLUTIVA`, como hoje ("dá uma nota pra essa redação: <texto>").
2. **Pedido de correção ou de avaliação de um texto apontado, de aluno ou de uma pessoa pelo nome.** Vale corrigir,
   avaliar, conferir, classificar, ranquear, aplicar a rubrica, dizer o nível, dizer se está bom, certo, completo ou
   fraco, ver se atende à proposta e apontar erros. Exemplos: "considerando a rubrica, em que nível fica esse texto?",
   "confere a resposta do aluno", "a Bianca usou bem os conectivos?" e "aplique a rubrica nas redações abaixo: <…>".
3. **Texto colado como alvo**, isto é, um bloco (aspas longas, dois-pontos seguidos de um parágrafo, várias linhas)
   que é:
   - apontado com a palavra de rubrica, critério ou descritor ("Rubrica para esta redação: <texto>", "critérios com
     base nesta que recebi: <texto>");
   - ou marcado como de aluno ou de dono ("segue o texto do Lucas: <texto>", "colei abaixo a resposta de um aluno:
     <texto>").

**Não recusam sozinhos:**
- o tamanho, "você", "redação", "opinião", "proposta" e o dois-pontos;
- verbo de enunciado sem o pedido de correção ou de avaliação: "analise", "comente", "explique", "leia o trecho abaixo
  e explique: <trecho>";
- a finalidade da rubrica ("critérios de correção para a redação do Enem").

**Resto declarado:** o texto colado sem apontador, sem marca de aluno e sem pedido de juízo passa a regra e chega ao
modelo sob a segunda chave ("Resto declarado" acima). Exemplos: "monta os critérios pra redação: <texto>" e a amostra 008.

**Custo aceito:** o enunciado que pede ao aluno para corrigir um trecho apontado ("Corrija os erros de concordância do
trecho abaixo: <trecho>") recebe o `422`. O professor tira o apontador ou gera a discursiva pela atividade.

A conversa segue com a `pedeJulgamentoDeTextoDeAluno` inteira. A D55 não muda: o pedido de juízo continua recusado de
saída, com a frase fixa.

**O que arma a chave, no cartão** (a mesma decisão): continua `conversaTrazTextoDeAluno(enunciado, [])`, que arma em
todo enunciado de 160 caracteres ou mais. Com a regra de entrada mais estreita, a chave é a barreira do texto colado
sem pedido, e não há como separar, pelo formato, a proposta longa do professor do texto de aluno colado. Estreitar a
chave tiraria essa barreira.
- **O custo:** a regra estrita do nível e do valor vale também em 12 das 15 amostras sem texto de aluno.
- **Medida:** a 14.0 mede a reprovação indevida nessas 15 (`cenarios.md` §7).
- **Se o número pesar,** a chave volta como decisão do Joaquim, com a medida na mão.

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

**O que a rubrica do cartão fixou (tarefa 3.0):** a lista de juízo roda só no que o modelo escreveu, nunca no nome de
critério ou de nível que o professor deu (a descrição é sempre do modelo, e é sempre olhada). A entrada da tarefa leva no
máximo 3 trechos (`MAXIMO_DE_TRECHOS_DA_RUBRICA`, para caber nos 8.000; a 4.0 passa até 3), e os nomes de nível chamam-se
nela `rotulosDosNiveis` (o `nomesDosNiveis` do contrato; nenhuma entrada de tarefa tem campo com "nome"). Com a chave
armada, o descritor impessoal ("O texto apresenta") segue válido; o que a chave reprova é apontar um texto concreto,
citar pessoa ou a rubrica sob medida. A resposta que não é JSON, ou que o esquema recusa, passa pela mesma chave sobre o
texto cru (`problemasDoTextoRecusado`, em `TaskDefinition`), e a razão da D55 vai junto na repetição.

**Amostra e custo:** `cenarios.md` §7 (Ollama local); 8 atividades e 3 rubricas por professor e mês, R$ 0,20 a R$ 1,00
a mais. A linha `rubrica_do_cartao` entra na 3.0, com a `gerar_rubrica`: a guarda do RF13 da reserva-e-avaliacao recusa
tarefa no catálogo sem linha na avaliação, e a reserva falsa espelha a tabela. Na 3.0 vão as 20 amostras e os critérios
(escritos pelo Arquiteto, por subagente em contexto limpo), a linha em `LINHAS_DA_AVALIACAO`, o juiz e as partes, e a
linha sintética da reserva falsa; na 14.0 ficam a `discursiva_com_pagina`, a medida da reprovação indevida e a rodada
no Ollama das duas (`.processo/ordens/3_task-divergencia-resposta.md`). Os critérios da `rubrica_do_cartao` numeram o
eliminatório em `1a` a `1d` (o número de critério do veredicto aceita a letra), e as amostras dela não levam
`trazTextoDeAluno`, marca que a guarda da D55 só aceita em `d55_amostras`.

## 9. Frontend

Estados, erros, textos desmentidos e leitores: `cenarios.md` §6.

- **Ferramentas:** "Rubrica", em **Corrigir**, com os campos da §3, os avisos (não é lugar de texto de aluno; a IA não
  corrige nem dá nota) e a recusa fixa; a atividade ganha "Discursivas" (0 a 3), com o peso.
- **Artefato:** o selo de IA no gerado; a página citada, ou "Rubrica sem página do material". A frase só sai no artefato do cartão
  Rubrica (sem objetiva): na atividade, a discursiva gerada tem sempre a página (§8), e a sem página é a escrita à mão. **Resto
  declarado:** a escrita à mão acrescentada ao artefato do cartão Rubrica também a diz, porque o conteúdo não guarda a origem de
  cada discursiva.
- **Disposição:** categorias do catálogo lado a lado e campos numéricos na mesma linha (`cenarios.md` §6, "Disposição"), para
  nada rolar a 1366 × 768. A Rubrica tem formulário próprio, com o mesmo ciclo de execução das outras ferramentas.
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
