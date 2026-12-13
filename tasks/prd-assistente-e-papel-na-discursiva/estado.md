# Estado da execução — assistente-e-papel-na-discursiva

## Agora
- **Espero:** o `RELATÓRIO` do `Implementador` (L1, tarefa 3.0, porte grande, 1ª tentativa, partida 05:20; retomada depois da triagem e das amostras do `Arquiteto 2`) e o do `Implementador 2` (L2, tarefa 7.0, 1ª tentativa, partida 05:48).
- **Devo ainda:** duas paradas abertas em "Esperando o Joaquim" (lote retido; AIA da correção na 6.0). No `PEDIDO` da 14.0, o achado do `Arquiteto 2`: a chave do texto de aluno arma em todo enunciado de 160+ caracteres (`.processo/ordens/3_task-divergencia-resposta.md`, na L1). Levar à retro os bloqueantes 1 e 2 do `pedagogia-reviewer` na 2.0 (falso positivo de conteúdo). Ler a esteira de `3a20d78` e `d8cb6ca` no próximo encontro (a de `39ed86c` foi cancelada pelo push seguinte).
- **Base:** `spec/assistente-e-papel-na-discursiva` em `d8cb6ca8` (encontro da 6.0; antes `3a20d78e`)

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `09f1ef90` | Sonnet 5.5 | 2 | `test-engineer` reprovou na 1ª, aprovou na 2ª; os demais aprovaram nas duas. Encontro passou (tipagem e lint); esteira verde em `13cf6a4` |
| 5.0 | `a99530ef` | Sonnet 5.5 | 2 | L2. Os seis revisores aprovaram nas duas rodadas. Encontro passou (tipagem e lint), spec em `39ed86cf`; esteira verde em `31d9ca0`. Relatório trouxe `Para o Joaquim:` (lote retido, ver parada) |
| 2.0 | `8f62728e` | Sonnet 5.5 | 2 | L1. `pedagogia-reviewer` pediu ajustes na 1ª e aprovou na 2ª, depois da `DIVERGÊNCIA` da `Mesa` triada pelo `Arquiteto 2` (falso positivo; Tech Spec mantida); os demais aprovaram nas duas. Encontro passou (tipagem e lint), spec em `3a20d78e`; esteira de `39ed86c` ainda rodando |
| 6.0 | `b95483e3` | Sonnet 5.5 | 2 | L2. Os seis revisores aprovaram nas duas. `DIVERGÊNCIA` de desenho triada pelo `Arquiteto` (sem `em_branco` no papel com discursiva). Encontro passou, spec em `d8cb6ca8`. `Para o Joaquim:` sobre a AIA (parada aberta) |

## Esperando o Joaquim
### 13/12 — F6f, tarefa 6.0 (L2), `Para o Joaquim:` do relatório — ABERTA
Decisão: a AIA da correção de objetiva (`docs/aia/correcao-de-objetiva.md`, R5 e "Marca muito fraca no papel") deve passar a dizer que no papel com discursiva ninguém é destacado como "em branco", inclusive a mista com a folha das objetivas toda vazia?
Contexto: regra decidida na triagem da `DIVERGÊNCIA` da 6.0 (Tech Spec §5, item 4): o texto da discursiva não entra no sistema, e ele não sabe se a prova ficou em branco. A linha está no `TODO.md` ("assistente-e-papel-na-discursiva 6.0"). A AIA só o `Arquiteto` altera, com o `conformidade-reviewer`.
Opções: (a) o `Arquiteto` atualiza a AIA agora, num commit de documento no andar, com o `conformidade-reviewer` | (b) fica no `TODO.md` e entra na validação | (c) a regra muda (destacar de outro jeito), o que reabre a 6.0.
Recomendo: (a): é uma frase na AIA, evita que a validação a devolva como ressalva maior de regra 70, como o M2 da F6d.
Seguiu: a 7.0 na L2 (o "em branco" dela é o nível nulo na correção à mão da discursiva, não o destaque) e a 3.0 na L1; nenhuma muda com a resposta.
### 13/12 — F6f, tarefa 5.0 (L2), `Para o Joaquim:` do relatório — ABERTA
Decisão: o lote retido `docs/aia/ouro-retido/julgamentoDeTextoDeAluno-retido-1.json` precisa ser trocado depois que uma linha dele (a 256) passou pelo contexto do `Implementador 2`?
Contexto: um grep recursivo em `docs/` imprimiu a linha; ele não abriu o arquivo, e a 5.0 não usa esse classificador. Pelo `docs/aia/ouro-retido/README.md`, o lote já está consumido (medida independente em `1f770ea`), e a sessão do Implementador é descartada a cada tarefa. Nenhuma tarefa da F6f usa `julgamentoDeTextoDeAluno`.
Opções: (a) manter o lote e anotar a exposição (uma amostra, por qual sessão, em 13/12) no README ou no `RETIDOS.json`, pelo `Arquiteto` com o `conformidade-reviewer` | (b) trocar o lote por um `retido-2` escrito em contexto limpo | (c) manter sem anotar.
Recomendo: (a): a medida independente já foi feita, uma frase em 90 não contamina quem escreve o padrão, e um lote novo só vale quando houver medida nova a fazer.
Seguiu: a 6.0 na L2, porque não toca esse classificador nem nenhuma seção da Tech Spec que a resposta mude.
### 12/12 21:4x — F6f, revisão da spec (rodada 1, REPROVADA), duas paradas do `infra-guardian` — RESPONDIDAS
Decisão 1: o caderno com discursivas no PDF do papel (~15 s para 45 alunos, acima dos 2 s; `revisao-spec.md`, §7c e §5.4).
Opções: (a) a parte discursiva sai uma vez por turma, em PDF à parte do caderno por aluno | (b) o PDF vira job | (c) teto de discursivas no papel.
Decisão 2: a saída de `gerar_atividade_objetiva` de 6.000 para 12.000 tokens sem a conta do prazo (140 s) e do balde da `ferramenta` (§8).
Opções: (a) limitar a soma objetivas + discursivas pelo tamanho da saída, no que cabe hoje | (b) manter 12.000 e medir, refazendo o `docs/infra.md` | (c) duas chamadas.
Resposta: o Joaquim, em 13/12, no terminal do Orquestrador (o Arquiteto tinha voltado com sessão nova e as perguntas sumiram da tela): 1 (a), a folha discursiva à parte, uma vez por turma; 2 (a), limitar pelo tamanho, e o professor gera em duas vezes se quiser mais. Também mandou o push da `develop` (`66b5985e`, feito).
## O que falhou
## O que decidi sem perguntar
- 13/12: `DIVERGÊNCIA` de desenho da 3.0 (`gerar_rubrica` sem linha de avaliação). Triagem do `Arquiteto 2`: detalhe; vale a (b), só com `rubrica_do_cartao` (a exceção nomeada foi recusada, porque afrouxa a guarda do RF13). O `Arquiteto 2` escreve as amostras e os critérios por subagente em contexto limpo; o `Implementador` faz a linha, o juiz, as partes, a sintética e os sha256. Registrado na `techspec.md` §8, no `cenarios.md` §7 e no `14_task.md`, que vão no commit da 3.0.
- 13/12: `DIVERGÊNCIA` de desenho da 6.0 (destaque `em_branco` no papel com discursiva). Triagem do `Arquiteto`: detalhe não previsto, sem RF nem caso de borda; no `papel_foto` com discursiva, `discursivasEmBranco: false` a todos, o que corrige também a mista da 5.0. Registrado na `techspec.md` §5 item 4 e no `cenarios.md` §1 RF5, que entram no commit da 6.0. Voltou ao `Implementador 2` como `PEDIDO de retomada`.
- 13/12: a `DIVERGÊNCIA` da 2.0 (L1) foi ao `Arquiteto 2`, reiniciado no checkout da L1, porque o `Arquiteto` estava ocupado com a da 6.0.
- 13/12: triagem do `Arquiteto 2` da `DIVERGÊNCIA` da 2.0: mal-entendido; a Tech Spec fica (§8 lista fechada; §7b resposta do Joaquim), o código não muda, e os bloqueantes 1 e 2 do `pedagogia-reviewer` viram observação. Voltou ao `Implementador` como `PEDIDO de retomada`.
- 13/12 01:3x: 14 tarefas, duas acima da meta, sem corte em duas specs, pela recomendação do Arquiteto (`tasks.md`): as três linhas já correm as duas metades juntas. Perguntei ao Joaquim; a resposta que chegou foi o `/vigia` da rotina, digitado com a pergunta aberta, e não dele. Segue o aviso da D79: objeção até as 02:33 vale como mudança de lista; depois, como mudança de desenho. Decidido também pelo Arquiteto: a migration do papel é a `0077` (tronco) e a de `gerar_rubrica` a `0078`; as linhas do `lgpd.md` do papel ficam na 8.0.
