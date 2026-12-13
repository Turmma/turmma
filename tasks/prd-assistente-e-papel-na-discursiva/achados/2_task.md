# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 04:47:58 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa acrescenta três coisas: o parâmetro `discursivas` (de 0 a 3), a `rubrica` escrita pelo modelo e a `citacao` da discursiva. As três ficam dentro de `artefato.conteudo`, que é conteúdo do professor (D63). Nenhuma descreve aluno.

Fora da tabela de dados do docs/lgpd.md: nada. O `conteudo` do artefato já está na tabela, em `docs/lgpd.md:106`, com finalidade e retenção, e com o aviso de que o texto livre pode trazer nome. Não há migration nem coluna nova.

Autorização por objeto: ok.
- No `PUT /v1/artefatos/:id/discursivas`, o primeiro passo continua sendo `lockParaTrocar`, que confirma o dono. Só depois disso a `citacao` é conferida (`apps/api/src/artefato/artefato.service.ts:282-288`). Por isso a citação inválida não revela se o artefato de outra pessoa existe.
- A `citacao` mandada no corpo só passa se for igual a uma que já está gravada no mesmo artefato, conferindo material, página e trecho (`apps/api/src/artefato/conferencia.ts:120`). Não dá para enxertar uma página de outro material, e o teste "outro material" prova isso.
- No `POST a-mao` a recusa continua, porque a lista de citações gravadas vai vazia (`artefato.service.ts:258`).
- Os erros respondem só `ENTRADA_INVALIDA` ou `NAO_ENCONTRADO`, sem dado no corpo.

Logs: limpos.
- Nenhum log novo foi acrescentado.
- A métrica `ia.habilidade_anulada` leva só a escola e a contagem (`apps/api/src/artefato/ferramentas.command.ts:55`).
- Há um teste que confirma que o log da geração tem o `execucaoId` e não tem o enunciado de nenhuma discursiva (`apps/api/test/geracao-pela-secao.int.test.ts`, "na discursiva vale o mesmo").
- As mensagens que a conferência devolve ao modelo dizem só o número da discursiva e a página, sem nenhum dado de pessoa.

Auditoria: presente onde a regra exige. Nenhuma ação nova obriga auditoria. A geração nasce como rascunho do professor, sem ir ao aluno. A edição pelo `PUT` não aprova saída de IA. Aplicar e adaptar seguem pelos caminhos já auditados.

Envio externo: vai o mesmo que já ia.
- **O que vai:** o tema escrito pelo professor, a série e a disciplina, os trechos do material da escola e agora a quantidade de discursivas pedidas.
- **O que não vai:** a tarefa continua com `levaTextoDeAluno: false`, `levaTextoLivreDePessoa: false` e `categoriasEnviadas: ['material_da_escola']`.
- **Para onde:** pela porta `LLMProvider`, no perfil `padrao`, com o registro na `ExecucaoAgente` feito pelo motor de sempre. Não há provedor novo.
- **Prova:** a sentinela (`apps/api/src/atividade/discursiva/sentinela.int.test.ts`) agora roda também a geração da Atividade com `discursivas: 2` na mesma turma em que o texto do aluno está gravado. O teste confirma que o pedido chegou ao modelo, com "Questões discursivas pedidas: 2.", e que a frase sentinela não está nele.

Seed/fixture: sintético. A rubrica do gerador falso (`RUBRICA_DA_DISCURSIVA_DO_FALSO`) e os textos dos testes ("Trecho que a professora digitou.", "Critério N") foram inventados para o teste. Nenhum vem de pessoa real.

Pergunta de fechamento: a resposta não mudou. A tarefa não cria dado novo de aluno nem destino novo de envio, e a `ExecucaoAgente` continua registrando cada chamada da geração.

Rodei 4 arquivos de teste de unidade (`conteudo.test.ts`, `tarefas.test.ts`, `conferencia.test.ts`, `pdf-do-artefato.test.ts`): 200 testes passaram. Os testes de integração, que dependem de banco, eu não rodei.

Bloqueantes: nenhum.

Recomendações:
- O teste do log em `apps/api/test/geracao-pela-secao.int.test.ts` procura no log só o enunciado. Valeria procurar também uma descrição de nível da rubrica, que é outro texto escrito pelo modelo e que poderia vazar para o log por outro caminho.
- No `PUT`, a `citacao` de uma discursiva pode ser igual à de uma objetiva do mesmo artefato, porque `citacoesDoConteudo` junta as duas listas. Não vaza dado, já que a citação é do próprio artefato, mas a regra "mantém a página que ela já cita" fica mais frouxa que o nome sugere. Isso cabe ao `conformidade-reviewer` ou ao `pedagogia-reviewer` decidir, se acharem que importa.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 04:48:02 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta tarefa. A discursiva e a `citacao` dela ficam dentro do `conteudo` (jsonb) de `artefato`, uma tabela que já tem `escola_id`, ano letivo e id UUID.

Queries verificadas:
- `apps/api/src/artefato/ferramentas.command.ts:53`: `exigirCitacoesEntregues(citacoesDoConteudo(...), entregues)` passa a cobrir também a citação da discursiva, porque `conferencia.ts:39-44` inclui as discursivas. Os trechos entregues vêm da busca já filtrada pela escola do contexto.
- `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts` (`problemasDasDiscursivas`): a página citada precisa estar entre os trechos recebidos, via `citacaoVeioDosTrechos`. Com isso há duas conferências em camadas diferentes.
- `apps/api/src/artefato/artefato.service.ts:148-149` (`discursivasDoRecorte`): no `PUT`, uma `citacao` só é aceita se for igual a uma já gravada no mesmo artefato. Esse artefato foi lido pelo repository com o escopo do token antes da conferência (`citacoesDoConteudo(conteudo)` na linha 285). No `POST a-mao` a lista de citações aceitas é vazia (linha 258), então toda `citacao` continua sendo recusada.
- `artefato.repository.ts:228-249` (`fontesDosMateriais`, `materiaisForaDoUso`): continuam filtradas por `requireEscolaId()`. O id de material de outra escola vindo de uma discursiva não é achado, e o PDF e as `fontes` não revelam o título.
- `conferencia.ts:16-27` (`anularHabilidadesForaDaSecao` aplicado à discursiva): usa só os trechos entregues e não faz consulta nova.
- O corpo da requisição e a query string não trazem `escolaId`. O parâmetro novo `discursivas` é só um número de 0 a 3.

Teste de isolamento: presente e efetivo.
- `apps/api/src/artefato/artefato.int.test.ts`, "a discursiva que cita página fora dos trechos…", caso `material de outra escola` (`b.materialId`): espera `IA_SAIDA_INVALIDA` e a contagem de artefatos da escola sem mudança. Se as duas conferências da citação forem retiradas, o artefato é gravado e o teste quebra.
- `apps/api/src/artefato/discursiva-a-mao.int.test.ts`, caso `outro material` (`b.materialId`) no `PUT`: espera `ENTRADA_INVALIDA` e o retrato do banco sem mudança. Se a conferência `mesmaCitacao` voltar a aceitar qualquer citação, o teste quebra.
- O id de material de outra escola, o de outra página e o de outro trecho recebem a mesma resposta (`ENTRADA_INVALIDA`), então a resposta não confirma que o material existe.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/artefato/artefato.service.ts:149`: a conferência de "citação igual a uma gravada" depende de quem chama passar `gravadas` vindas de um artefato lido com escopo. Isso está certo hoje nas duas chamadas. Vale um comentário no ponto da chamada, como o dos métodos do repository que dizem "só se chama depois do `porId`", para que uma chamada futura não passe citações vindas do cliente.
- `artefato.int.test.ts`, teste de adaptação e PDF: ele confere que a página aparece, mas não tem caso com material de outra escola. A cobertura já vem de `fontesDosMateriais`, então isso não bloqueia. Fica registrado para a retro.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 04:48:21 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA, fila (a geração da atividade na fila `ferramenta`). A tarefa não toca login, tutor, sala, prova online, migration nem deploy.
Rate limit: ok. Não há rota nova. O `PUT /v1/artefatos/:id/discursivas` já existia e só ganhou a conferência da `citacao`, que roda em memória.
Fila e prioridade: ok. A geração continua na fila `ferramenta`, com vaga por escola e prazo de 140 s do perfil `padrao`. Não roda nada novo dentro do request.
Concorrência: protegida. O `PUT` confere a `citacao` depois do `lockParaTrocar` (`for update`) e dentro da mesma transação (`apps/api/src/artefato/artefato.service.ts:279-288`). A gravação do artefato segue na transação que conclui a execução. O clique duplo já é coberto pelo teste existente em `artefato.int.test.ts`.
Índice e paginação: ok. Não há query nova. `fontesDoConteudo` continua uma leitura só, agora com os ids das discursivas incluídos, e `escreverDiscursivas` cede o loop a cada item (`ceder()`).
Degradação de IA: ok. A tarefa continua passando pelo `LLMGateway` (limitador, timeout, modelo menor, provedor de reserva). O teto de saída segue 6.000. A soma `quantidade + 5 × discursivas ≤ 20` é conferida na entrada (`packages/shared/src/assistente/conversa.ts:47`). A saída cortada, `null` ou fora do esquema vira `IA_SAIDA_INVALIDA` com as duas chamadas contadas (`packages/core/src/ia/tasks/tarefas.test.ts`). O teto de entrada passou de 31.300 para 31.900, e `teto-de-entrada.test.ts` confere que o pior pedido cabe nele.
Migration: não se aplica.
Métrica e alerta: ok. `ia.habilidade_anulada` passa a contar também as discursivas, e a saída inválida continua contada no consumo. Não há alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:269-276`: `copiaTrechoLongo` normaliza o texto de todos os trechos de novo para cada discursiva, até três vezes sobre o pior pedido de 12 trechos. Isso roda no event loop do `worker-ia`, o mesmo processo que atende os streams do Tutor. Vale normalizar os trechos uma vez em `problemasDasDiscursivas` e passar o resultado adiante. O custo de hoje é pequeno, por isso fica como recomendação.
- Teste de carga: incluir pedidos com `discursivas` na ferramenta da `FASE=sala`, para que a medida de espera e de uso do balde de tokens reflita a reserva nova de ~37.900 (antes ~37.300).
- `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`: o parágrafo "O peso 5" ainda diz que a reserva da atividade é "~37.300", e o parágrafo novo "O que a atividade fixou" diz "~37.900". Alinhar os dois e levar o número a `docs/infra.md` §5.3 e §5.4, se a conta da `ferramenta` for citada lá.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 04:48:23 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum mudou nesta tarefa. A geração grava `artefato` e `execucao_agente`, e o `PUT /v1/artefatos/:id/discursivas` grava o conteúdo do artefato. Nenhum desses caminhos escreve em `Nota`. Todos com autor humano? sim, porque esta tarefa não abre caminho novo.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A atividade gerada com discursivas é rascunho do professor (autonomia 1) e nasce sem entrega. O caso "pede 3 objetivas e 2 discursivas" em `apps/api/src/artefato/artefato.int.test.ts` prova que `entrega` é `null`. A versão adaptada continua nascendo com entrega pendente, como antes, e só copia a discursiva e a `citacao`, sem reescrevê-las. A exceção do Tutor (D47) não foi usada fora dele.

Supervisão do tutor: ok. Esta tarefa não mexe no tutor.

Autonomia declarada e visível: sim. O `fazSozinha` de `conversa_e_ferramentas` (`packages/shared/src/time/funcoes.ts:40`) continua verdadeiro: "Gera rascunho de atividade…". O texto novo, que cita a discursiva e a rubrica, é da tarefa 4.0 (subtarefa 4.3).

Como a tarefa fica em relação à D55 e à regra 70, item 2a:
- **O que a IA produz é permitido.** São o enunciado da discursiva e a rubrica, ambos antes da aplicação e sobre a atividade, não sobre o texto do aluno. O `docs/regulacao.md:79` permite isso.
- **O texto do aluno não chega ao modelo.** A tarefa mantém `levaTextoDeAluno: false`. A sentinela (`apps/api/src/atividade/discursiva/sentinela.int.test.ts`) agora roda a geração com `discursivas: 2` na mesma turma em que o texto do aluno já está no banco, e confere que o pedido ao modelo não leva esse texto.
- **Nota na rubrica gerada é recusada.** `atribuiNotaNosNiveis` (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:479`) recusa nota, conceito ou pontuação no nome e na descrição de cada nível. Os casos "Nota 10" e "120 pontos" têm teste, e a mutação de cada lado foi registrada.
- **Juízo sobre a pessoa é recusado.** A lista fechada de `packages/core/src/ia/rubrica-gerada.ts` (esforço, capricho, dedicação, preguiça e os adjetivos delas) cobre o nome do critério, o nome e a descrição do nível. É o item 7: a rubrica descreve o texto, não quem escreveu.
- **O prompt diz a regra.** A versão nova do prompt (`packages/core/src/ia/prompts/gerar-atividade-objetiva.ts`) traz "A rubrica não tem nota, pontos nem conceito… descreve o texto, nunca a pessoa".

Para conferir as mudanças, rodei 5 arquivos de teste de unidade (`conteudo.test.ts`, `tarefas.test.ts`, `conferencia.test.ts`, `pdf-do-artefato.test.ts`, `prompts-caracterizados.test.ts`): 209 testes passaram. Os testes de integração eu li, mas não rodei.

Bloqueantes: nenhum.

Recomendações:
1. **Nome do critério sem conferência de nota.** Em `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:479`, um critério chamado, por exemplo, "Argumentação (vale 2 pontos)" passa pela conferência. A decisão está registrada na Tech Spec §8 e não viola a D55, porque é peso de rubrica antes da aplicação, não nota sobre o texto de um aluno. Mas o prompt promete "sem pontos", e o código só garante isso nos níveis. Vale rodar `atribuiNotaOuConceito` também em `criterio.nome`, ou anotar o motivo de não rodar ao lado da constante.
2. **Texto da governança.** Na tarefa 4.0, o `fazSozinha` e o `esperaAprovacao` precisam dizer, em português comum, que a ferramenta agora propõe discursiva com rubrica e nunca lê a resposta do aluno. Até lá, a tela do coordenador fica genérica.
3. **Rótulo de IA na folha.** O PDF imprime a rubrica gerada na folha do aluno sem marcar a origem. Isso já valia para as objetivas e é anterior a esta tarefa. Fica para a 9.0 conferir o rótulo de saída de IA na tela, conforme o item 4a.

Arquivos centrais da auditoria:
- `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`
- `packages/core/src/ia/rubrica-gerada.ts`
- `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts`
- `apps/api/src/artefato/artefato.service.ts`
- `apps/api/src/artefato/conferencia.ts`
- `apps/api/src/atividade/discursiva/sentinela.int.test.ts`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 04:48:56 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As cinco subtarefas foram entregues: entrada e prompt `2026-12-13.1`, conferência da saída, comando, `PUT`, adaptação e PDF, e os testes da tabela. A conferência de nota, o juízo sobre a pessoa e a página da citação rodam só sobre a rubrica e o enunciado que o modelo gerou, antes de aplicar. Nada lê o texto do aluno, e a sentinela cobre a geração com discursivas. As seis divergências estão registradas em `techspec.md` §8 ("O que a atividade fixou") e em `cenarios.md` §1 RF1, e nenhuma foi decidida em silêncio. O arquivo novo `packages/core/src/ia/rubrica-gerada.ts` não estava na lista de arquivos previstos, mas está nomeado na Tech Spec. A linha nova em `3_task.md` só indica à próxima tarefa que reuse o arquivo e não implementa nada dela.

Recomendações:
1. `tasks/prd-assistente-e-papel-na-discursiva/techspec.md:147`: ainda diz que a reserva da atividade é "~37.300", e a linha 164, acrescentada nesta tarefa, diz "~37.900". Corrigir a 147 para a Tech Spec não se contradizer na mesma seção.
2. `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:91-104` e `:110-122`: `problemasDasDiscursivas` repete, linha por linha, o conjunto de `codigos` e as conferências de citação e de habilidade de `problemasDasQuestoes`. Um ajudante comum para citação e habilidade deixaria uma regra só para as duas listas.
3. `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:350`: a conversão `bruto as Record<string, unknown>` entrou porque a guarda `'adaptacao' in bruto` saiu. Dá para estreitar o tipo sem conversão.
4. `packages/core/src/ia/rubrica-gerada.ts:4-7`: o primeiro bloco `/** */` não documenta nada. Ou vira comentário do módulo, ou se junta ao de `problemasDaRubricaGerada`.
5. `apps/api/src/artefato/artefato.int.test.ts:1119`: `toHaveProperty('habilidade')` só prova que o campo existe. O cenário pede "habilidade da página citada ou null", e conferir contra as habilidades da seção da página citada fecha isso na integração. Hoje isso só está provado na unidade e em `geracao-pela-secao.int.test.ts`.
6. `apps/api/src/artefato/artefato.service.ts:285`: o `PUT` compara com `citacoesDoConteudo(conteudo)`, que inclui as citações das objetivas. Por isso o professor pode pôr numa discursiva a página de uma objetiva. Isso cabe no texto da §3 ("igual a uma já gravada no artefato"), mas deixar a intenção escrita no comentário de `discursivasDoRecorte` evita que alguém leia como furo.

## pedagogia-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-13 04:49:11 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

As conferências novas reprovam conteúdo legítimo de Ciências e de Matemática, e a reprovação derruba a atividade inteira, inclusive as objetivas.

**Amostras avaliadas:** 1 saída completa do adaptador falso (Ciências, 7º ano, máquinas simples, 3 objetivas e 2 discursivas) e 25 variações de rubrica e frases passadas pelas conferências.
- Não há Ollama nesta máquina, então nenhuma saída de modelo real foi avaliada (isso é a tarefa 14.0).
- O prompt não trouxe fotos da tela.
- Os três gabaritos da amostra estão corretos.

**Problemas por categoria**
- Conferência da saída com falso positivo: 2 (bloqueantes).
- Juízo sobre a pessoa que passa: 1.
- Pedagogia do prompt e do falso: 3.

**Exemplos concretos do que saiu errado**

Reprovados, sendo legítimos:

| Descrição de nível | Motivo dado pela conferência |
|---|---|
| "O texto explica que a alavanca reduz o esforço necessário para levantar a carga." | juízo sobre a pessoa |
| Critério "Redução do esforço" | juízo sobre a pessoa |
| "O texto cita a preguiça como animal que vive na Mata Atlântica." | juízo sobre a pessoa |
| "O texto representa a probabilidade como 3/10 e a explica." | nota |
| "O texto reconhece que há 2 em 10 chances…" | nota |
| "O texto explica que por 2 pontos passa uma única reta." | nota |
| "O texto compara 2 pontos de vista sobre o assunto." | nota |

Passam, sendo juízo sobre a pessoa:
- "O texto mostra que o aluno caprichou." (com o nível chamado "Caprichou")
- "Quem escreveu se dedicou bastante."
- "O aluno não se esforçou na resposta."

Na amostra do falso, a discursiva "o que o material diz sobre a alavanca" tem a resposta escrita na alternativa A da questão 1. O mesmo acontece com a roldana móvel na questão 2.

**Ajuste sugerido no prompt ou na recuperação de contexto**

Acrescentar em `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts`, no bloco das discursivas:
- "Cada critério avalia só o que o enunciado pede e o que o trecho sustenta." É o que permite ao professor defender o nível diante de um pai.
- "Não pergunte na discursiva o que uma objetiva da mesma atividade já responde."
- "O nome do nível é uma palavra ou expressão descritiva, nunca letra, número nem 'Insuficiente' ou 'Ótimo'."

**Bloqueantes**

1. **Conteúdo da matéria é lido como juízo sobre a pessoa** (`packages/core/src/ia/rubrica-gerada.ts:13`, `:15`, `:26`).
   - "Esforço" é o vocabulário de máquinas simples (EF07CI01), e o material da própria amostra usa a palavra. "Preguiça" é também o animal.
   - Se o modelo repetir o termo depois da correção, o resultado é `IA_SAIDA_INVALIDA` e o professor perde a atividade toda.
   - Correção exigida: não tratar "esforço" e "preguiça" como juízo quando são conteúdo. Por exemplo, aceitar a palavra quando ela aparece nos trechos entregues, ou só reprovar as formas ligadas a quem escreveu ("demonstra esforço", "o aluno…").
   - "Demonstra esforço" e "Caprichado" seguem inválidos.
   - Incluir um teste com rubrica de alavanca que passa.

2. **Número de conteúdo é lido como nota** (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:88` e `:101`, pelos padrões de `propor-ferramenta.ts:442`).
   - Fração, probabilidade, "2 pontos" em geometria e "pontos de vista" derrubam a atividade de Matemática, História ou Português.
   - Correção exigida: usar na rubrica um predicado que só reprove o número quando ele é pontuação. Fração e "N em 10" só contam junto de "nota", "pontos" ou "vale". "Pontos de vista", "cardeais", "percentuais" e os geométricos ficam de fora.
   - "120 pontos" e "Nota 10" seguem inválidos, e `propor_ferramenta` não muda.
   - Incluir testes com "3/10" e "2 pontos de vista" que passam.

**Recomendações**
- Cobrir as formas verbais na lista de juízo: "esforçou", "esforça", "caprichou", "capricha", "se dedicou" (`rubrica-gerada.ts:13`).
- Nível chamado "A", "1" ou "Insuficiente" passa a conferência, embora o prompt diga que a rubrica não tem nota nem conceito.
- "Seu texto" passa. Só o prompt o proíbe.
- No falso (`gerar-atividade-objetiva.ts:303` e `:316`):
  - Usar nas discursivas fatos diferentes dos das objetivas.
  - Citar o termo na rubrica, porque hoje ela é igual e genérica em todas ("explica a ideia do material"). Isso importa se o falso alimentar a demonstração.
- Para a 9.0: confirmar que o editor da web devolve a `citacao` ao salvar. A linha de `editor-de-discursivas.ts:259` monta o pedido e não vi a `citacao` nele; sem ela, editar apaga a página. A subtarefa 9.3 já prevê isso.

Não editei nenhum arquivo do repositório. Os scripts das amostras estão em `/tmp/claude-1000/s/181763728882/scratchpad/ped/`.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-13 04:50:06 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Perfis usados: `padrao` em `gerar_atividade_objetiva`, sem chamada nova (uma por geração, duas quando a saída é recusada). É o perfil certo para montar atividade com rubrica.

Custo estimado por professor/mês: cerca de 8 gerações de atividade em `padrao`. No pior caso, cada uma usa 31.900 tokens de entrada e 6.000 de saída, o que dá uns 255 mil de entrada e 48 mil de saída por mês, sem contar repetições. O acréscimo que a Tech Spec §8 estima é de R$ 0,20 a R$ 1,00, mas esse valor já inclui as 3 rubricas da tarefa 3.0. É estimativa da spec, não medida.

Prompt versionado: sim (`2026-12-13.1`, com o hash caracterizado atualizado).

Validação de schema: sim. O schema do modelo é mais estreito que o do contrato, há conferência da saída, e a segunda falha vira `IA_SAIDA_INVALIDA` sem gravar nada.

Aprovação humana no caminho: sim. A atividade é rascunho do professor, sem entrega, e só chega ao aluno quando ele aplica.

Bloqueantes: nenhum.

Verificação: rodei `packages/core/src/ia`, `conferencia.test.ts` e `pdf-do-artefato.test.ts` (26 arquivos, 1499 testes passando). Os testes de integração eu só li, não rodei. Também não rodei typecheck nem os blocos de mutação. Não vi SDK de provedor novo, log com conteúdo nem texto de aluno indo ao modelo. O teto de saída segue em 6.000.

Recomendações (os arquivos estão em ``):

1. **Conferência de nota com falso positivo** (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:88`). Executei `atribuiNotaOuConceito` e ela recusa descrições legítimas:
   - "O texto apresenta 2 pontos de vista diferentes."
   - "O texto usa a pontuação correta em pelo menos 2 períodos."
   - "O texto explica quando vale o conceito de função."

   A repetição costuma salvar, mas se o modelo insistir a atividade inteira se perde, com as objetivas. Vale isentar "pontos de vista" e pôr esses casos no teste. No sentido contrário, um nível chamado só "Excelente" ou "Insuficiente" passa. Cabe ao `pedagogia-reviewer` ou `conformidade-reviewer` dizer se isso é aceitável.

2. **Lista de juízo contra o conteúdo da matéria** (`packages/core/src/ia/rubrica-gerada.ts`). "Esforço físico" (Educação Física, Física) e "bicho-preguiça" (Ciências) são recusados. A lista é fechada pela spec, então fica para a retro ou para a revisão da spec.

3. **Risco para a atividade só de objetivas** (`gerar-atividade-objetiva.ts`, `prepararResposta`). O schema enviado ao modelo agora sempre traz `discursivas`, o mesmo tipo de campo opcional que o Qwen preenchia sem pedir no caso de `adaptacao`.
   - `discursivas: []` já é tratado, mas `discursivas: null` ainda reprova a saída. Trate `null` como ausente.
   - Na 14.0, meça quantas atividades sem discursiva pedida falham por causa desse campo.

4. **Folga do teto de saída.** 5 objetivas mais 3 discursivas com rubrica 4 × 4 cheia podem chegar perto de 6.000 ou passar, e a repetição tende a truncar de novo, pagando duas chamadas. A premissa está na Tech Spec §12. A 14.0 precisa medir esse pior caso, não só a média.

5. **Texto de governança.** `packages/shared/src/time/funcoes.ts:40` segue verdadeiro, porque diz "rascunho de atividade". A menção à discursiva está prevista na 4.3, então não deixe cair.

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 04:50:20 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** com `quantidade: 3, discursivas: 2`, as cinco questões são gravadas. Cada discursiva leva a página de um trecho entregue, a habilidade (ou null) e a rubrica.
- **Bordas reais:**
  - página fora dos trechos, ou material de outra escola, num lote em que as objetivas estão certas
  - habilidade de outra seção
  - rubrica 5 × 4 ou com descrição de 241 caracteres no esquema do modelo, enquanto o `PUT` do professor grava a mesma
  - limite fora da faixa, redação ou discursiva sem `citacao`
  - cópia de 30 palavras contra 29
  - nível vazio ou repetido
  - juízo sobre a pessoa ("esforço", "Caprichado", plural) contra "dedicado", "comportamento do gás" e "atenção às regras"
  - "120 pontos" na descrição e "Nota 10" no nome do nível
  - discursiva não pedida, ou a mais
  - saída cortada no teto, texto que não é JSON, discursiva sem rubrica, resposta `null`
  - teto de saída 6.000 e teto de entrada 31.900
- **Permissão e borda:** com `conversa_e_ferramentas` suspensa, o pedido com discursivas é `FUNCAO_SUSPENSA`, sem execução nem consumo.
- **Isolamento:** a citação com material da escola B é recusada na geração (`IA_SAIDA_INVALIDA`) e no `PUT` (`ENTRADA_INVALIDA`).
- **Edição:** o `PUT` mantém a `citacao` igual, mesmo trocando a ordem; outra página, outro trecho ou outro material é `ENTRADA_INVALIDA`, e nada muda.
- **Cópias:** a versão adaptada e o PDF levam a página dentro do bloco de cada discursiva.
- **Sentinela §4:** o pedido da geração com discursivas não leva o texto do aluno, que já está no banco.
- **Concorrência:** o clique duplo da geração já está coberto em `artefato.int.test.ts:823`; não há corrida nova.

**Cobertos:** todas as 12 linhas da tabela "Testes que provam a regra" têm o seu teste, achado pelo nome:
- `apps/api/src/artefato/artefato.int.test.ts`: 4 casos novos
- `apps/api/test/geracao-pela-secao.int.test.ts`: "na discursiva vale o mesmo"
- `packages/core/src/ia/tasks/conteudo.test.ts`: o `it.each` com uma linha por conferência, mais estreita, contagem, limite e formato, 29 palavras, lista vazia
- `packages/core/src/ia/tasks/tarefas.test.ts`: teto, cortada, `null`, não-JSON e sem rubrica
- `apps/api/src/artefato/discursiva-a-mao.int.test.ts`: editar e rubrica larga
- `apps/api/src/artefato/conferencia.test.ts`: discursiva, citações e `mesmaCitacao`
- `apps/api/src/artefato/pdf-do-artefato.test.ts`
- `apps/api/src/atividade/discursiva/sentinela.int.test.ts`

O cenário do teto de entrada usa o `teto-de-entrada.test.ts` que já existia. O pior pedido põe o campo opcional presente e no `max`, então mede `discursivas: 3`.

Cada teste afirma um resultado: o código de erro, as contagens do banco antes e depois, `ia.habilidade_anulada` exato (+1), a página dentro do bloco da discursiva no PDF, e a ausência do enunciado no log, com o `execucaoId` presente nele. Não afirmam só que o código rodou.

Não há `.skip` nem teste comentado. Todos os testes de IA usam o falso, o `ScriptedAdapter` ou `comProvedor`; nenhum chama provedor pago. Nenhum mock esconde a regra: o caso da página fora dos trechos troca só a saída do modelo, e a conferência e a gravação rodam de verdade.

Cada cláusula com condição no `git diff` tem o seu bloco em "Mutações", ou o motivo escrito. Rodei os testes: 6 arquivos de unidade com 237 casos verdes; 3 arquivos de integração com 62 casos verdes; em `artefato.int.test.ts`, os 4 casos de discursivas verdes.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Cláusulas de esquema sem bloco nem motivo**, em `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`:
   - o `.max(MAXIMO_DE_DISCURSIVAS_GERADAS)` da lista de saída (`conteudoDeAtividadeGeradaSchema`)
   - o `.min(2)` dos níveis e o `.min(1)` dos critérios no esquema estreito
   - o `.trim().min(1)` da descrição em `nivelGeradoSchema`

   Mutados, eles sobreviveriam: a contagem do `conferir` e o `conteudoDoArtefatoSchema.safeParse` no `saveArtefato` (`ferramentas.command.ts:50`) cobrem o mesmo caso. Falta escrever isso em "Sem bloco, com o motivo". Há uma diferença real: sem esses limites, a recusa acontece na gravação, sem a repetição com os problemas que o modelo recebe de volta.
2. "editar a discursiva gerada mantém a página" (`discursiva-a-mao.int.test.ts`) não afirma que o enunciado `'Enunciado reescrito pela professora'` foi gravado. A linha 31 do `cenarios.md` pede as duas coisas, o enunciado e a página.
3. A divergência "a conferência de nota não roda no nome do critério" (item 4 das divergências, em `2_task.md`) não tem caso que a fixe. Falta, por exemplo, um critério com "Nota" no nome que passa na conferência, para não virar regressão silenciosa quando a 3.0 mexer na rubrica.
4. Em "pede 3 objetivas e 2 discursivas", `expect(discursiva).toHaveProperty('habilidade')` é fraco. Comparar com as habilidades da seção da página citada, ou com null, como faz o `geracao-pela-secao`, prova mais.
5. O `PUT` aceita na discursiva a citação de uma objetiva do mesmo artefato, porque `citacoesDoConteudo` junta as duas listas. Está dentro da letra da §3 ("igual a uma do artefato") e não vaza nada, mas convém deixar a escolha escrita na spec.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-13 05:09:06 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. O diff da 2ª rodada mexe no texto do prompt e nas conferências da rubrica que o modelo escreve (`gerar-atividade-objetiva.ts`, `rubrica-gerada.ts`). Mexe também no teto de entrada (de 31.900 para 32.000), na regra de qual citação a discursiva escrita no `PUT` pode manter, e em testes e documentos da tarefa. Nada disso cria campo de pessoa, de aluno ou de professor.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. A mudança de comportamento está em `PUT /v1/artefatos/:id/discursivas`. Agora a discursiva pode manter também a citação de uma objetiva do mesmo artefato. As citações aceitas saem de `citacoesDoConteudo(conteudo)`, e o conteúdo vem do artefato travado por `lockParaTrocar(id)`, com o escopo de quem pede. Nunca saem do corpo do pedido (`apps/api/src/artefato/artefato.service.ts:282-288`). A conferência só alcança material e página que esse mesmo artefato já cita, sempre na mesma escola. Se o id na URL for de outro dono, a resposta continua `NAO_ENCONTRADO` antes de qualquer `ENTRADA_INVALIDA`, e "não encontrado" e "sem permissão" seguem iguais. O novo caso de integração, em `apps/api/src/artefato/discursiva-a-mao.int.test.ts:206-210`, prova o caminho aceito. O caso anterior continua recusando a citação que não está no artefato.

Logs: limpos. O teste de log da geração anulada passou a cobrir mais. Antes conferia só o enunciado; agora confere o enunciado e todas as descrições de nível da rubrica que o modelo escreveu (`apps/api/test/geracao-pela-secao.int.test.ts:88` e `:246-247`). As mensagens de problema que voltam ao modelo são texto fixo, com só posição e número de página.

Auditoria: nada mudou nesta rodada. A edição da discursiva pelo professor não é ação da lista do item 10 da regra 20.

Envio externo: nada mudou. A tarefa continua mandando só `material_da_escola`, com `levaTextoLivreDePessoa: false` e `levaTextoDeAluno: false` (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:356-360`). As três linhas novas do prompt são instruções de conteúdo e não trazem dado de pessoa. O registro em `ExecucaoAgente` e o roteamento pelo gateway seguem como na 1ª rodada.

Seed/fixture: sintético. Nenhuma fixture mudou nesta rodada.

Bloqueantes: nenhum.

Recomendações:
- O comentário novo em `artefato.service.ts:148` diz que `gravadas` "nunca" vem do cliente. Hoje só a revisão garante isso. Um teste de integração mandando no corpo uma citação que aparece só no pedido (e não no artefato) seria igual ao caso que já existe, então não precisa de teste novo. Vale guardar a premissa na retro, para quem mexer na assinatura de `discursivasDoRecorte`.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 05:09:09 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum é novo nesta rodada, e o diff não toca em `Nota` nem em correção. Todos com autor humano? sim, sem mudança desde a 1ª rodada.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A atividade gerada, com as discursivas e a rubrica, continua nascendo pendente no artefato, e o diff não mexe nesse fluxo. As mudanças no `PUT /v1/artefatos/:id/discursivas` são edição do professor, e a citação aceita vem do servidor. Em `apps/api/src/artefato/artefato.service.ts:288`, `citacoesDoConteudo(conteudo)` lê o artefato travado com `lockParaTrocar` (linha 282), e nunca o corpo do pedido.

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim, sem mudança.

Bloqueantes: nenhum.

O que conferi no diff, pela D55 e pela regra 70, item 2a:
- A IA continua produzindo só a rubrica e o enunciado da discursiva antes de a atividade ser aplicada. Nada foi gerado sobre texto de aluno: sem devolutiva, sem rascunho, sem nota.
- O prompt ficou mais restritivo (`packages/core/src/ia/prompts/gerar-atividade-objetiva.ts:21-22`). O nome do nível não pode ser letra, número, "Insuficiente" nem "Ótimo", e cada critério avalia só o que o enunciado pede. A versão e o sha estão registrados em `prompts-caracterizados.test.ts`.
- A refatoração de `problemasDaOrigem` (`gerar-atividade-objetiva.ts`) mantém para objetiva e discursiva a mesma conferência de citação e habilidade.
- A conferência de nota continua rodando no nome e na descrição de cada nível, onde a nota se escreveria. O teste novo (`conteudo.test.ts:257-261`) prova esse alcance, e a mutação dele está registrada.
- O teste de log (`apps/api/test/geracao-pela-secao.int.test.ts:246-247`) passou a cobrir também as descrições da rubrica, e não só o enunciado.

Correções exigidas da rodada anterior: nenhuma havia.

Recomendações:
1. O nome do critério escapa da conferência. "Argumentação (vale 2 pontos)" passa (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:204`), embora o prompt diga que a rubrica não tem pontos. Não viola a D55, porque é um peso de critério escrito antes da aplicação, e não uma nota sobre o texto de um aluno. Também é decisão da spec (§7b e §8). Mesmo assim, fica uma diferença entre o que o prompt pede e o que se confere, e vale levar à retro junto com a observação da pedagogia sobre falsos positivos.
2. O rótulo de IA na rubrica que chega à folha e à tela continua previsto para a tarefa 9.0. Isso precisa ser conferido quando ela vier com as fotos da tela.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-13 05:09:23 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela, migration ou coluna nova no diff desta rodada (`.processo/ordens/2_task-r2.diff`).

Queries verificadas:
- `apps/api/src/artefato/artefato.service.ts:288`: a regra mudou. Uma discursiva escrita à mão agora também pode manter a citação de uma objetiva do mesmo artefato. A lista vem de `citacoesDoConteudo(conteudo)`. Esse `conteudo` sai de `lockParaTrocar(id)`, que aplica o escopo do token (ele não mudou e já foi aprovado na 1ª rodada). A lista nunca vem do corpo da requisição. As citações das objetivas pertencem ao mesmo artefato e, portanto, à mesma escola, e `mesmaCitacao` compara `materialId`, página e trecho. Assim, o cliente não consegue apontar para material de outra escola. O comentário nas linhas 147 a 150 registra que a lista nunca vem do cliente.
- A ordem das respostas continua a mesma: `NAO_ENCONTRADO` sai antes de qualquer `ENTRADA_INVALIDA` ou `CONFLITO` (linhas 281 a 290). Assim, nenhuma resposta confirma que existe um artefato de outra pessoa ou escola.
- `apps/api/src/artefato/artefato.int.test.ts:1120`: a nova query SQL fica só no teste e filtra por `escola_id` nas duas tabelas.
- `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts` e `rubrica-gerada.ts`: só mudou a conferência da saída do modelo. Não tocam no banco e não tocam no escopo.

Endpoints: nenhum endpoint novo e nenhum lendo `escolaId` do corpo ou da query string. `@Unscoped()`: nenhum novo. Camada rede: não é tocada. Ids: nenhum id novo.

Teste de isolamento: presente e efetivo. O da 1ª rodada vale, porque o caminho escopado (`lockParaTrocar` / `recorteDoArtefato`) não mudou. Também continua o caso que recusa uma citação que o artefato não tem, com `ENTRADA_INVALIDA` e sem gravar nada (`discursiva-a-mao.int.test.ts`, por volta da linha 200).

Correções exigidas na rodada anterior: nenhuma.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/artefato/discursiva-a-mao.int.test.ts:205-209`: o caso novo só prova o caminho positivo (a citação de uma objetiva do próprio artefato passa). Vale acrescentar um caso com a citação de uma objetiva de outro artefato, de preferência de outra escola, esperando `ENTRADA_INVALIDA` sem gravar nada. Assim o caso "outra escola" fica explícito.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 05:09:37 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

O que esta rodada conferiu, só no diff desde a 1ª rodada, que não tinha correção exigida:

- **Teto de entrada de `gerar_atividade_objetiva`** (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`): subiu de 31.900 para 32.000. O `TokenLimiter` reserva a entrada real do pedido mais o máximo de saída, não o teto (`docs/infra.md` §5). O balde da `ferramenta` e a degradação (espera de 8 s, modelo menor, reserva, `IA_INDISPONIVEL`) não mudam. O `teto-de-entrada.test.ts` continua prendendo o teto ao pior pedido.
- **`copiaTrechoLongo`**: os trechos agora se normalizam uma vez por saída, e não mais a cada discursiva. É menos trabalho no event loop do `worker-ia`, e nada passou a rodar no request.
- **`PUT` do artefato** (`apps/api/src/artefato/artefato.service.ts`): `gravadas` passa a incluir a citação de uma objetiva. Continua vindo do artefato relido com o escopo de quem pede, com o artefato travado. Não abriu nenhum "busca, verifica, grava" novo.
- **`prepararResposta`**: só trocou desestruturação por `Map`. O comportamento é o mesmo e não sobra estado entre chamadas, então funciona com duas instâncias.
- **Testes**: nenhum chama provedor pago.

Recomendações:
- Incluir pedido com `discursivas` no cenário `FASE=sala` do teste de carga, para medir a fila `ferramenta` com o pedido maior. Já está no `TODO.md`. Continua sem bloquear porque é cobertura extra de carga, e a fila e o limitador seguem os mesmos.
- Quando a tarefa da rubrica escrever a conta da `ferramenta` em `docs/infra.md` §5.3 e §5.4, usar a reserva da atividade de ~38.000, que é o número que o `techspec.md` usa agora.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-13 05:09:46 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Perfis usados: `padrao` em `gerar_atividade_objetiva`, sem mudança. Não há tarefa nem chamada nova no diff.

Custo estimado por professor/mês: a Tech Spec §8 prevê 8 atividades e 3 rubricas, em `padrao`, com R$ 0,20 a R$ 1,00 a mais (as rubricas são da 3.0). É estimativa da spec, não medição. Este diff não muda o número de chamadas: as três linhas novas do prompt somam pouco à entrada, e a reserva por execução fica em cerca de 38.000 tokens (32.000 de entrada e 6.000 de saída).

Prompt versionado: sim. A versão `2026-12-13.1` é nova em relação ao `HEAD` (`2026-11-19.1`), e o hash do teste de caracterização foi atualizado junto com o texto.

Validação de schema: sim. O esquema não mudou. A conferência de citação e habilidade passou para um ajudante comum (`problemasDaOrigem`), com as mesmas regras e mensagens.

Aprovação humana no caminho: sim (a atividade continua rascunho do professor; o diff não mexe nisso).

Bloqueantes: nenhum

Recomendações:
- `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`, `problemasDasDiscursivas`: os 12 trechos agora são normalizados mesmo com a lista de discursivas vazia, que é o caso comum. Antes a normalização só rodava quando havia discursiva. O custo é pequeno, mas roda no event loop do `worker-ia`; um retorno antecipado com `discursivas.length === 0` evita o trabalho.
- O efeito das três instruções novas do prompt só se mede com modelo de verdade. Vale incluir na amostra do Ollama (14.0) a repetição entre discursiva e objetiva e o nome dos níveis, que a conferência não cobre.

Sobre o diff: nenhum SDK de provedor foi introduzido, e timeout, retry, orçamento, fila e registro de execução não mudaram. Rodei `packages/core/src/ia/tasks`, `prompts` e `teto-de-entrada.test.ts` (794 testes passaram) e o `tsc --noEmit` de `packages/core` sem erro. Não rodei os testes de integração.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-13 05:10:10 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Nenhuma das duas correções exigidas na 1ª rodada foi aplicada. Aceito rebaixá-las a recomendação:

- O código segue a spec. A §8 fecha a lista de juízo, e a §7b manda conferir nota nos níveis da atividade, conforme a resposta do Joaquim à pergunta 1.
- Afrouxar essa conferência da D55 é decisão de produto.
- Uma das saídas que sugeri (aceitar a palavra quando está nos trechos) deixaria passar "demonstra esforço" justamente na aula de alavancas.
- O falso positivo continua existindo. Custa uma repetição, e o professor só perde a atividade se o modelo errar de novo. Essa frequência não foi medida.

**Amostras avaliadas:** 1 saída do adaptador falso (Ciências, 7º ano, 3 objetivas e 2 discursivas), 13 variações de rubrica e cerca de 20 frases soltas passadas pelas conferências.
- Rodei a partir da raiz `conteudo`, `tarefas`, `prompts-caracterizados` e `teto-de-entrada`: 169 testes passaram.
- Não rodei os testes de integração nem avaliei saída de modelo real.
- O prompt não trouxe fotos da tela.

**Problemas por categoria**
- Falso positivo conhecido na conferência da rubrica: 2 (os antigos bloqueantes).
- Juízo sobre a pessoa que passa: 1.
- Ajustes de prompt pedidos na 1ª rodada: as três linhas entraram.
- Refatoração do diff (origem, busca de cópia, `prepararResposta`): não vi mudança no que o professor lê.

**Exemplos concretos do que saiu errado**

| Descrição de nível | Resultado |
|---|---|
| "O texto explica que a alavanca reduz o esforço necessário para levantar a carga." | reprovada como juízo |
| "O texto representa a probabilidade como 3/10 e a explica." | reprovada como nota |
| "O texto compara 2 pontos de vista sobre o assunto." | reprovada como nota |
| "O texto usa a pontuação correta em pelo menos 2 frases." | reprovada como nota (não estava na minha tabela anterior) |
| "O aluno demonstra desatenção e desinteresse." | passa |
| "O aluno não se esforçou na resposta." | passa |

**Ajuste sugerido no prompt ou na recuperação de contexto**

Sem afrouxar a conferência, o prompt ou a mensagem de repetição pode dizer o que escrever no lugar:
- Número que é conteúdo da matéria vai por extenso. "Dois pontos de vista", "três décimos" e "pelo menos duas frases" passam.
- Em máquinas simples, usar "força aplicada" em vez de "esforço".

Hoje a mensagem de nota diz só "a rubrica não tem nota, pontos nem conceito". Um modelo que escreveu "2 pontos de vista" pode não entender o que trocar e repetir.

**Bloqueantes:** nenhum.

**Recomendações**
- **3.0, a mais importante:** em `gerar_rubrica`, a lista de juízo não pode rodar no nome de critério ou de nível que o professor escreveu (`packages/core/src/ia/rubrica-gerada.ts`, `problemasDaRubricaGerada`). Com "Redução do esforço", toda tentativa falharia, porque o modelo é obrigado a copiar o nome. O Arquiteto já apontou isso.
- **14.0:** medir com o modelo real quantas atividades de Ciências, Matemática e Português falham por esses falsos positivos, e levar o número ao Joaquim.
- **Retro:** acrescentar "pontuação" com algarismo à lista de falsos positivos registrada em `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`.
- **Retro:** cobrir "esforçou", "caprichou" e "se dedicou", e avaliar descrições que falam de "o aluno" ou "quem escreveu".

Não editei nada no repositório. Os scripts das amostras estão em `/tmp/claude-1000/s/181763728882/scratchpad/ped/`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 05:10:28 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Nesta rodada li o diff `.processo/ordens/2_task-r2.diff` e os trechos que ele afeta. Depois do diff, mudaram só as linhas das revisões em `2_task.md` e no `achados/indice.md`. O arquivo `rubrica-gerada.ts` está igual ao do diff. A rodada anterior não exigiu correção nenhuma.

- **Citação de uma objetiva no `PUT`:** o comportamento não mudou, já valia na 1ª rodada. Agora a regra está escrita na `techspec.md` §8 e no comentário de `apps/api/src/artefato/artefato.service.ts:145-147`. O `cenarios.md:31` já cobria o caso ("diferente de todas as do artefato"), então não é divergência nova. O caso positivo está em `discursiva-a-mao.int.test.ts:205-210`.
- **Reserva da atividade:** a contradição entre "~37.300" e "~37.900", apontada pelo `revisor-geral` na 1ª rodada, foi resolvida. Os dois pontos da §8 dizem ~38.000. O teto de 32.000 está igual na tarefa, na Tech Spec e no `cenarios.md`.
- **Refatoração em `gerar-atividade-objetiva.ts`:** `problemasDaOrigem` e `codigosDosTrechos` agora atendem à objetiva e à discursiva, e `textoDoMaterial` normaliza o material uma vez por saída. O `prepararResposta` passou a usar `Map`. O comportamento não muda, e os blocos de mutação foram reescritos para as linhas novas.
- **Conferência de nota:** o alcance (nome e descrição do nível, não o nome do critério) está documentado. O teste novo em `conteudo.test.ts:257-261` prova esse alcance, e o bloco de mutação dele está em `2_task.md`.

Recomendações:
1. `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts` e `prompts-caracterizados.test.ts:16`: o texto do prompt mudou, mas a `versao` continua `2026-12-13.1`. Como essa versão nasceu nesta tarefa e ainda não foi commitada, nenhum registro de produção fica ambíguo. Mesmo assim, o comentário do teste pede que a versão e o hash mudem juntos. Vale subir para `.2` se já houver amostra local gravada com o texto anterior. Quem decide é o `llm-integrator`.
2. O prompt agora proíbe "Insuficiente" ou "Ótimo" no nome do nível (`prompts/gerar-atividade-objetiva.ts:24`). A tabela de recomendações recusadas em `2_task.md` cita "Insuficiente" ou "Excelente". Convém alinhar os exemplos para a recusa e o prompt falarem da mesma coisa.
3. Em `TODO.md`, a seção nova entra com duas linhas em branco antes do título. É só cosmético.
4. Dois pontos que outros revisores já registraram (`tenancy-guardian` e `privacy-guardian`, 2ª rodada): falta o caso negativo de uma citação de objetiva de **outro** artefato no `PUT`. A garantia de que `gravadas` nunca vem do cliente também só existe na revisão. Os dois ficam para a cobertura, não bloqueiam.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/2_task.md
- packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
- packages/core/src/ia/prompts/gerar-atividade-objetiva.ts
- apps/api/src/artefato/artefato.service.ts
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 05:11:08 · `tasks/prd-assistente-e-papel-na-discursiva/2_task.md`

VEREDITO: APROVADO

Cenários exigidos: nesta rodada nova, auditei só o diff r2 (`.processo/ordens/2_task-r2.diff`) e o que ele afeta. A 1ª rodada não exigiu correção.
- A conferência de nota roda no nível e não no nome do critério (cláusula nova, §7b).
- A refatoração `problemasDaOrigem` mantém a regra da página e da habilidade para a objetiva e para a discursiva.
- O teto de entrada passou de 31.900 para 32.000, porque o prompt cresceu.
- O `prepararResposta` reescrito com `Map` continua tirando `adaptacao` e a lista vazia de `discursivas`.
- No `PUT`, a citação de uma objetiva do próprio artefato vale numa discursiva, e a citação forjada continua recusada.
- O log não leva nenhum texto que o modelo escreveu, também as descrições da rubrica.
- A habilidade da discursiva gerada é da seção da página citada, ou nula.

Cobertos:
- **Nota no nível, não no critério:** `conteudo.test.ts` › "a conferência de nota não alcança o nome do critério". O bloco novo põe `criterio.nome` na conferência, e a primeira asserção fica vermelha pelo motivo certo. A segunda prova que o mesmo texto num nível reprova.
- **Refatoração `problemasDaOrigem` e `copiaTrechoLongo`:** os quatro blocos foram reescritos sobre as linhas novas, um a uma, e os testes citados continuam chegando à cláusula. A linha apagada em `problemasDaOrigem` derruba também o caminho da objetiva, e o teste da discursiva continua vermelho.
- **Teto 32.000:** o bloco de `teto-de-entrada.test.ts` foi atualizado para voltar a 31.300, e o teste passa.
- **`prepararResposta`:** o bloco da lista vazia está atualizado. A remoção de `adaptacao` segue provada por `conteudo.test.ts:114` (teste anterior à tarefa).
- **Prompt:** as três linhas novas ficam presas pelo hash em `prompts-caracterizados.test.ts`, atualizado.
- **Citação de objetiva no `PUT`:** `discursiva-a-mao.int.test.ts:206-210`. O teste afirma o resultado (`toEqual([daObjetiva])`), e não só o status. A recusa da citação forjada continua no laço de `:198-204`, com `retrato()` sem mudança.
- **Ordem e texto no `PUT`:** a asserção de `:189-193` agora prova a ordem e o texto, além da citação.
- **Log:** `geracao-pela-secao.int.test.ts:246-247` agora confere o enunciado e todas as descrições de nível.
- **Habilidade da seção:** `artefato.int.test.ts:1119-1124` troca o `toHaveProperty` (que passava com qualquer valor) por uma asserção contra as habilidades da seção da página, lidas do banco.

Rodei 4 arquivos de unidade do core (169 testes) e 3 de integração, `discursiva-a-mao`, `geracao-pela-secao` e `artefato` (109 testes). Todos passaram. Não há `.skip`, e os testes de IA usam o adaptador falso.

Bloqueantes: nenhum.

Recomendações:
1. O parágrafo novo da seção "Mutações" em `2_task.md` admite que estas cláusulas sobreviveriam à mutação:
   - `.max(MAXIMO_DE_DISCURSIVAS_GERADAS)` em `gerar-atividade-objetiva.ts:68`;
   - `.min(2)` e `.min(1)` em `:57-58`;
   - `.trim().min(1)` em `:56`.

   Não reprovo, por três motivos: é o mesmo código que aprovei na 1ª rodada, a regra de que nada inválido é gravado já está provada pelo `safeParse` do `saveArtefato` e pela contagem do `conferir`, e o próprio documento dá o motivo. Mas a diferença que o documento descreve é comportamento que se observa. Sem esses limites, a rubrica com descrição vazia ou com um nível só é anulada na gravação, e o modelo não recebe uma repetição. Um teste de uma linha por cláusula, com `esquemaDeSaida.safeParse` recusando cada caso, ou um teste do falso em que a primeira resposta traz um nível só e a repetição acerta, mataria as quatro mutações. Fica para a validação.
2. `artefato.int.test.ts:1124` aceita `null`. Se o falso passar a devolver sempre `habilidade: null`, a asserção passa sem provar nada. O caso da habilidade de outra seção está em `geracao-pela-secao.int.test.ts`, então isso não bloqueia, mas uma asserção de que ao menos uma discursiva traz habilidade não nula deixaria o teste mais firme.
3. Os itens que foram para o `TODO.md` (`FASE=sala` com `discursivas`, `discursivas: null`, os fatos do falso, "Seu texto") estão registrados com dono. Nada a cobrar nesta tarefa.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/2_task.md
- packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
- packages/core/src/ia/tasks/conteudo.test.ts
- apps/api/src/artefato/discursiva-a-mao.int.test.ts
- apps/api/src/artefato/artefato.int.test.ts
- apps/api/test/geracao-pela-secao.int.test.ts
