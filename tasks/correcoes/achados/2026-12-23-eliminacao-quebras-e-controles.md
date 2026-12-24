# Achados das revisões — `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-24 00:08:32 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum na tarefa. A busca em packages/ e apps/ (fora de testes) não achou nenhuma
  escrita de Nota: só o comentário de packages/shared/src/importacao/contratos.ts:12 que a condiciona a
  lancadaPor humano. Todos com autor humano? sim (não há caminho)
Decisão autônoma sobre aluno: ausente. A troca parte de um pedido registrado por uma pessoa; com homônimo, não há troca.
Aprovação registrada: ok. A tarefa não mexe em aprovação nem no registro dela. Linha alterada de execução, consumo,
  artefato e entrega segue gravando titular.nome_trocado, na mesma transação da faixa (troca-de-nome.ts:268).
Supervisão do tutor: ok, não tocada. A conversa do Tutor sai pela eliminação do aluno, não por esta troca.
Autonomia declarada e visível: sim, não alterada pela tarefa (sem agente, nível ou tela de governança no diff).
Bloqueantes: nenhum
Recomendações:
  1. A frase da coordenação é mais forte que a garantia.
     apps/web/src/areas/coordenacao/privacidade/textos-do-pedido.ts:177 diz que o nome "foi trocado (...) nos textos
     livres", mas nomeTrocado vira true sempre que a troca termina, mesmo com zero linhas alteradas
     (packages/core/src/titular/eliminacao-do-titular.ts:82; o total de linhas é ignorado). Com o caractere invisível
     ainda em aberto no TODO.md, a escola pode repassar à família uma afirmação falsa. Já era assim antes da tarefa.
     Sugestão: dizer que o nome foi procurado e trocado onde apareceu escrito por completo, ou derivar a marca do total.
  2. O comentário de packages/core/src/titular/nome-comparavel.ts:18-20 ("o que ela casa, o homônimo vê") não vale para
     a barra e a letra escritas: a troca as lê como separador, e nomeComparavel não. Só importa se um cadastro tiver a
     barra literal no nome, o que é improvável. Basta corrigir o comentário. Visto por leitura, sem teste.
  3. Resolver antes do piloto a linha aberta do TODO.md sobre caractere invisível no meio do nome (U+00AD, U+200B a
     U+200D), comum em texto copiado de PDF.
```

**O que conferi**
- Li o diff inteiro, o job da eliminação, a checagem de homônimo e o texto que a coordenação lê.
- Rodei `eliminar-titular.int.test.ts` e `pedido-titular.int.test.ts`: 143 testes passaram.
- Rodei os testes de unidade da pasta `privacidade` da coordenação: 124 passaram.
- Não rodei as mutações listadas no arquivo da correção.
- O prompt não trouxe fotos de tela. A única mudança de tela é a contagem de letras do termo de busca.

**Efeito na regra 70:** a correção melhora a resposta sobre o que restou do aluno nos textos gerados pela IA. O homônimo passou a reconhecer as mesmas grafias de apóstrofo e hífen que a troca, então a ampliação não apaga por elas o nome de outro aluno.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-24 00:09:13 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. A mudança é só na leitura de `usuario.nome` e `lista_nome.nome` (homônimo e busca) e na troca do nome nas oito colunas de texto livre que já eram percorridas.

**Fora da tabela de dados do docs/lgpd.md:** nada. Não há migration, coleta nem finalidade nova.

**Autorização por objeto:** ok.
- A busca, o homônimo e a troca seguem com `escola_id` vindo do contexto. O diff não mexe em rota, DTO nem escopo.
- O homônimo continua respondendo só sim ou não.

**Logs:** limpos. O diff não acrescenta log, e o termo da busca segue fora de log e de auditoria.

**Auditoria:** presente. `titular.nome_trocado` continua gravado por linha alterada, na mesma transação. O diff não toca nisso.

**Envio externo:** nenhum.

**Seed/fixture:** sintético.

**Bloqueantes:** nenhum.

**O que verifiquei**
- **Testes:** os dois arquivos de integração passaram (143) e o da tela também (19), no ambiente de teste deste checkout.
- **Sonda contra o Postgres, só com constantes:** 4.000 textos aleatórios com barras, aspas, controles e acento à parte.
  - Nenhum texto sem o nome foi alterado na ida e volta.
  - O `jsonb` e o texto solto deram o mesmo resultado em todos.
  - A condição do `where` bateu sempre com a mudança de fato.
- **Os quatro sintomas e o da tela:** corrigidos.
- **Homônimo:** acompanha a troca em apóstrofo, hífen, acento e espaço. Isso importa porque, sem ele, a troca apagaria o nome de outro aluno.
- **Tela da busca:** `termoDaBusca` conta as letras como o `buscaDeTitularesSchema` da API.

**Recomendações**
1. **Caractere invisível no meio do nome** (U+00AD, U+200B a U+200D), já registrado no `TODO.md`. Confirmei na sonda que o nome fica no texto e que a condição não casa. Já era assim antes desta correção. Dê prioridade à linha, porque o efeito é o mesmo dos itens corrigidos: o pedido conclui com `nomeTrocado = true` e a coordenação repassa isso à família.
2. **Travessão (U+2014) e sinal de menos (U+2212)** no lugar do hífen ainda escondem o nome. Avalie incluí-los em `HIFENS_DO_NOME` (`packages/core/src/titular/nome-comparavel.ts:13`), que vale de uma vez para troca, homônimo e busca.
3. **`tasks/prd-lgpd-e-titular/cenarios.md`, RF15, promete mais do que o código faz.** A linha diz que o nome partido por "outro controle" sai, mas só saem os controles que são espaço. "Ana", U+0001 ou U+001C, "Souza" continua no texto. Ajuste a frase ou trate todo controle como separador.
4. **O comentário de `nomeComparavel` diz que o homônimo vê tudo o que a troca casa** (`packages/core/src/titular/nome-comparavel.ts:20-21`). Há uma exceção: a barra escrita entre as palavras ("Ana\Souza") separa na troca e não no homônimo. Só pesa se alguém for cadastrado com barra no nome, o que é improvável. Basta registrar a exceção no comentário.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-24 00:09:27 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: REPROVADO

Escopo: respeitado. O apóstrofo e o hífen vão além dos itens do `TODO.md`, mas o documento os declara como achados do mesmo tipo, e eles têm teste e linha no `cenarios.md`.

Aderência à Tech Spec: divergência em `tasks/prd-lgpd-e-titular/techspec.md`, seção 4 (linha 171) e seção 5 (linhas 558-564 e 579-580)

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Bloqueantes**

1. **A Tech Spec do F3 passou a descrever o comportamento antigo, e a correção adiou o acerto para o `TODO.md`** (`tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md:65` e `TODO.md:6514`). A divergência precisa estar na `techspec.md` e no `cenarios.md`, e aqui só o `cenarios.md` foi atualizado. O documento não diz por que a Tech Spec ficou de fora. A correção anterior sobre este mesmo código (`7b9b9aef`) editou estes mesmos trechos no próprio commit.

   O que está falso hoje na `techspec.md`:
   - **Linhas 561-563:** dizem que só seis escapes viram "um caractere de controle cada". Agora os 31 controles voltam a ser o próprio caractere, e a barra escrita vira U+FDD0, que não é controle.
   - **Linhas 558 e 560:** dizem que o acento casa "nas duas formas". Agora casa também a letra de dois acentos com um deles à parte.
   - **Linhas 563-564:** dizem o que separa as palavras do nome, sem a barra e a letra `n`, `t`, `r`, `b` ou `f` escritas no texto.
   - **Linhas 171 e 579-580:** definem o `nomeComparavel` sem a grafia única do apóstrofo e do hífen, que muda a busca e o homônimo. A linha nova do `TODO.md` só aponta a seção 5, então a linha 171, da seção 4, não está registrada em lugar nenhum.

   Correção exigida:
   - atualizar esses trechos da `techspec.md` nesta correção;
   - retirar a linha `TODO.md:6514`;
   - ajustar a linha 65 do documento da correção.

   Se a edição couber ao Arquiteto, ela entra na árvore antes do commit desta correção.

**Recomendações**

Testei os casos de borda num Postgres descartável, com cópia das funções `trocaDoNome` e `nomeComparavel`.

- **Letra de dois acentos em outra ordem** (`packages/core/src/titular/troca-de-nome.ts:153-158`): "Việt" escrito como `e` + circunflexo + ponto embaixo (U+0302 e depois U+0323) não casa. O Unicode a lê como a mesma letra, e o homônimo e a busca a acham. É raro, mas o comentário das linhas 174-176 promete "todas as formas do acento". Inclua a ordem trocada ou restrinja o comentário e registre no `TODO.md`.
- **U+0085 entre as palavras do nome** também esconde o nome. Junte à linha do `TODO.md` sobre caractere invisível.
- **A barra sozinha também separa** (`troca-de-nome.ts:192`): "Ana\Souza" é trocado. O comentário das linhas 180-181, o documento e o `cenarios.md` só falam da barra seguida da letra. Diga isso no texto e cubra com um caso.
- **"A volta é exata"** (`troca-de-nome.ts:118`) não vale para o texto que já tem U+FDD0: na linha trocada ele volta como barra. O documento segue válido. Basta ressalvar no comentário.
- **Comentários desatualizados:** `packages/core/src/titular/homonimo.ts:9` e `apps/api/src/privacidade/titulares.repository.ts:108` descrevem o `nomeComparavel` sem o apóstrofo e o hífen.
- **Legibilidade:** `troca-de-nome.ts:191` junta `reduce`, ternário, chamada de função e `replace` numa expressão só. Separe em dois passos com nome.
- **Título de teste:** em `apps/worker/test/eliminar-titular.int.test.ts:837`, os casos novos saem como "com o espaço e o apóstrofo tipográfico no outro" e "com o espaço e o hífen sem quebra no titular", mas não testam espaço. Mude o título do `it.each` ou separe os dois casos.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-24 00:09:36 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

```
VEREDITO: REPROVADO
```

São dois bloqueantes, e os dois foram confirmados com uma sonda no Postgres de teste, sobre cópias dos arquivos. Não alterei nenhum arquivo do repositório.

**Cenários exigidos**
1. O nome partido por quebra de linha, tabulação ou "outro controle" dentro do `jsonb` sai.
2. O nome logo depois de qualquer um dos 31 controles sai, e o controle volta como estava.
3. O nome do cadastro com tabulação, quebra ou controle no meio sai.
4. A barra e a letra `n`, `t`, `r`, `b` ou `f` escritas antes do nome ou entre as palavras não o escondem, no `jsonb` e no texto solto.
5. A letra de dois acentos com um deles à parte casa, e a que não é a mesma letra fica.
6. O apóstrofo e o hífen em outra grafia valem na troca, no homônimo e na busca.
7. A tela conta as três letras como a API.
8. O job de ponta a ponta conclui com `nomeTrocado = true` e sem o nome no texto.
9. Permissão, isolamento entre escolas e concorrência.

**Cobertos**
- **2, 3, 4, 6, 7 e 8:** têm teste com asserção sobre o texto resultante.
- **1:** só em parte (bloqueante 1).
- **5:** só o lado positivo (bloqueante 2).
- **9:** coberto por casos que já existiam, e o diff não mexe em escopo nem em rota:
  - isolamento em `eliminar-titular.int.test.ts:423`, `:450` e `:527`, e em `pedido-titular.int.test.ts:1071`;
  - permissão em `pedido-titular.int.test.ts:597`;
  - duas execuções em paralelo em `eliminar-titular.int.test.ts:1154`.
- **Execução:** rodei os três arquivos e todos passaram: worker 106, API 37, tela 19.
- **O resto da auditoria:** não há `.skip`, mock que esconda a regra nem provedor pago. `--faltando` devolve 0 linhas, mas não enxerga a cláusula do bloqueante 2.

**Bloqueantes**

1. **O nome partido por um controle que não é espaço continua no texto, e o documento diz que foi corrigido.**
   - **Onde:** `packages/core/src/titular/troca-de-nome.ts:192`; o teste incompleto está em `apps/worker/test/eliminar-titular.int.test.ts:316-325`.
   - **O que está prometido:** o sintoma 1 da correção diz "ou era partido por ele", sobre os controles `\u00XX`. O `cenarios.md` (RF15) diz "partido por quebra de linha, tabulação ou outro controle". "Fora desta correção" diz "Nada".
   - **O que acontece:** o separador usa `[[:space:]]`, que não inclui esses controles. Com o titular "Ana Souza", o texto `Ana<controle>Souza` não casa, no `jsonb` nem no texto solto. Testei U+0001, 0002, 0007, 0008, 000E, 001C, 001E e 001F, e também `Ana \u0002Souza`. O pedido concluiria com `nomeTrocado = true` e o nome no texto.
   - **Por que passou:** o `it.each` só usa controles que são espaço (`\n`, `\t`, `\r\n`, `\f`, `\u000b`).
   - **Correção exigida:** incluir os controles no separador, com um caso que percorra os 31 entre as palavras e o bloco de mutação da cláusula. Se a classe do homônimo mudar junto, ele também precisa de caso. A alternativa é restringir o texto do sintoma 1 e do `cenarios.md` aos controles de espaço, com o restante em "Fica de fora" e no `TODO.md`.

2. **O filtro das formas pela metade não tem teste nem mutação.**
   - **Onde:** `packages/core/src/titular/troca-de-nome.ts:157`, em `.filter((forma) => forma.normalize('NFC') === letra.normalize('NFC'))`. É a regra "Só entra a que o Unicode lê como a mesma letra".
   - **O que acontece:** o bloco dessa linha apaga a lista inteira, e não o filtro. Sem o filtro, os três casos de `eliminar-titular.int.test.ts:350-356` dão o mesmo resultado. O que muda é que "Joana Nguyễn" passa a apagar `Joana Nguy\u1ebd\u0302n`, que é outra grafia para o Unicode; hoje ela fica.
   - **Correção exigida:** um caso negativo com `Joana Nguy\u1ebd\u0302n`, que deve ficar como está, e o bloco de mutação que tira só o `.filter(...)`.

**Recomendações**
- **`\u000b` escrito como texto antes do nome:** `x \\u000bAna Souza` ainda esconde o nome, porque o `b` conta como letra. É parente do item 3 do sintoma; cobrir ou registrar no `TODO.md`.
- **Barra antes de palavra do meio que começa por `n`, `t`, `r`, `b` ou `f`:** `ana\nunes`, com a barra escrita, não casa "Ana Nunes", porque a marca alternativa só vale para a primeira letra do nome (linha 195). Registrar ou cobrir.
- **Caso ambíguo sem teste:** com o titular "Nelson Silva", o texto com a barra escrita `\nElson Silva` deve casar como "nElson", por leitura do código (não rodei). Vale um caso que fixe a escolha.
- **`casa` no `jsonb`:** `trocarNoJsonb` (linha 258) só avalia `trocado`. Devolver também `casa`, como faz `trocarNoTexto`, provaria o `where` em todos os casos da tabela.

**Arquivos**
- `packages/core/src/titular/troca-de-nome.ts`
- `apps/worker/test/eliminar-titular.int.test.ts`
- `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`
- `tasks/prd-lgpd-e-titular/cenarios.md`
- Sonda: `/tmp/claude-1000/s/091897409672/scratchpad/test-engineer-r1/sonda.ts`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-24 00:10:54 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança está no job `titular.eliminar` (fila de lote, fora da janela letiva) e na busca de titulares da coordenação.
Rate limit: ok (não alterado)
Fila e prioridade: ok (segue em lote; a janela letiva é conferida antes de cada faixa)
Concorrência: protegida (a troca é idempotente e a etapa 3 roda sob a trava do pedido; nada disso mudou)
Índice e paginação: ok. Não há query nova. `nomeComparavel` com `translate` levou de 31 a 33 ms em 5.000 nomes, contra 20 a 26 ms antes. A busca continua presa à escola e limitada a 20.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. O runbook já cobre `57014` e `22P02` na troca de nome (`docs/runbook.md`, causas 4 e 6).

**Medida própria:** Postgres descartável com a imagem do projeto, `update` de 1.000 linhas, 2,9 a 4,9 MB, máquina com carga de 7 a 12. Medianas em `jsonb`:

| Caso | Antes | Agora |
|---|---|---|
| 12 letras, 90 vezes por linha | 134 ms | 184 ms |
| 12 letras, 90 vezes, com uma tabulação vertical por linha | 112 ms | 324 ms |
| 55 letras, 30 vezes, com tabulação vertical | 132 ms | 342 ms |
| 55 letras, 68 vezes | 1.439 ms | 1.561 ms (máximo 1.624) |
| 55 letras, 68 vezes, com tabulação vertical | 1.188 ms | 1.395 ms (máximo 1.466) |
| Nome com apóstrofo e hífen, 90 vezes | 948 ms | 1.099 ms |

- Nenhum caso medido passou do `statement_timeout` de 2 s, nem em `jsonb` nem em `text`.
- Em 6.000 documentos aleatórios com escapes, barras, aspas e controles, houve 0 falhas de `::jsonb`. O resultado em `jsonb` e em `text` foi igual em todos.
- Não rodei a suíte de testes do projeto.

Bloqueantes: nenhum

Recomendações:
- **Custo do ramo raro sem registro.** `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`, tabela "Custo": falta o documento que tem um `\u00XX`, o único que roda os 26 `replace` a mais. Ele soma cerca de 200 ms fixos por faixa de 4 MB. Incluir a linha.
- **Medida na VPS.** `TODO.md`, item aberto "Medir a faixa da troca de nome na VPS": acrescentar esse caso e o do nome com apóstrofo e hífen. A folga até os 2 s encolheu, e o pior caso daqui está em 1,6 s.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-24 00:47:29 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. Não há tabela nem `insert` de nota no schema, nas migrations ou no código, e o diff não cria nenhum. Todos com autor humano? sim (não se aplica: não há caminho)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (o diff não toca aprovação nem entrega)
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (não tocada)
Bloqueantes: nenhum
Recomendações: 2, abaixo
```

**Escopo desta rodada.** Auditei o diff desde a r1 e o que ele afeta. O código atual é igual ao do diff. Não rodei testes nem mutações. A r1 não tinha bloqueante meu, então não havia correção exigida a conferir.

**O que conferi**
- **Auditoria (regra 70, item 6).** `titular.nome_trocado` continua gravado uma vez por linha alterada de execução, consumo, artefato e entrega, na mesma transação da faixa e com a autoria. O conteúdo aprovado pelo professor não muda sem registro.
- **Conversa do professor (item 8).** Ela segue trocada sem entrada por linha, como antes. Nada dela fica visível à coordenação.
- **Nome só com espaços ou controles.** Agora sai antes de procurar (`packages/core/src/titular/troca-de-nome.ts:263`), com caso de teste. Um cadastro assim não altera texto de ninguém.
- **Homônimo.** Passou a ler os 31 controles como a troca lê. Isso protege o texto de outro aluno com o mesmo nome. A exceção da barra escrita está documentada e só alcança um cadastro com barra no nome.
- **Limites conhecidos.** As grafias que ainda escondem o nome estão no `TODO.md`. A maioria está também na seção 13 da `techspec.md` ou na seção 5. A do caractere invisível está como prioridade antes do piloto.

**Recomendações**
1. **A frase da tela segue mais forte que a garantia.** O texto está em `apps/web/src/areas/coordenacao/privacidade/textos-do-pedido.ts:176`. `nomeTrocado` vira `true` sempre que a troca termina, mesmo com zero linhas alteradas (`packages/core/src/titular/eliminacao-do-titular.ts:82`). Já está no `TODO.md`, com o Joaquim como dono. Sugiro dar a ela o mesmo prazo da linha do caractere invisível, "antes do piloto", porque é a frase que a escola repassa à família.
2. **As recomendações da r1 estão na tabela errada.** Em `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md:433-437`, elas entraram na tabela "Revisões", que é do hook. A tabela "Recomendações sem aplicar" (linha 416) ficou vazia. Mover as cinco linhas deixa o registro legível.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-24 00:48:06 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

**Escopo:** respeitado

**Aderência à Tech Spec:** ok. As correções exigidas na 1ª rodada foram feitas:
- **Seção 5 da `techspec.md` (linhas 555-583):** descreve os 31 controles, a barra lida como U+FDD0 e a letra depois dela como U+FDD1 a U+FDD5. Traz também as formas do acento e a barra escrita, sozinha ou com `n`, `t`, `r`, `b` ou `f`. Confere com `troca-de-nome.ts`.
- **`nomeComparavel` (linha 171 e o parágrafo do homônimo, linhas 591-593):** já citam o apóstrofo e o hífen numa grafia só. A exceção da barra está escrita.
- **Limites conhecidos:** estão na `techspec.md` (seções 5 e 13), e cada um tem linha no `TODO.md`.
- **Linha da Tech Spec no `TODO.md`:** retirada. A frase do documento da correção foi ajustada (agora na linha 70).
- **Código novo desta rodada:** os 31 controles como separador e a barra sozinha estão no `cenarios.md` e na `techspec.md`.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Bloqueantes:** nenhum

**Recomendações:**
1. `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md:433-437`: as cinco linhas de recomendação caíram no fim do arquivo, dentro da tabela "Revisões". A tabela "Recomendações sem aplicar" (linhas 414-417) ficou vazia. Mova as cinco para lá, sem tocar nas linhas que o hook gravou.
2. `packages/core/src/titular/troca-de-nome.ts`, comentário de `padraoDoNome` (linhas 180-197): ficou longo e com quebras no meio da frase. Agora que a Tech Spec traz a regra completa, ele pode ficar com o essencial e a referência à seção 5.

Não rodei os testes nem as mutações: conferi o carimbo e li o código, os testes e os documentos.

## tenancy-guardian · 2ª rodada · REPROVADO · 2026-12-24 00:48:16 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

```
VEREDITO: REPROVADO
```

O isolamento entre escolas está intacto. O bloqueante é um bug que o diff desta rodada criou na busca de titulares, dentro da própria escola.

**Tabelas verificadas:** nenhuma nova e nenhuma migration. Conferi as que as queries afetadas alcançam: `usuario`, `credencial_matricula`, `lista_nome`, `execucao_agente`, `consumo_ia`, `artefato`, `mensagem_agente` e `entrega`.

**Queries verificadas:**
- **`TrocaDeNome`** (`#examinar` e `#trocar`): `escola_id` nas duas instruções, vindo de `requireEscolaId()`.
- **`haHomonimoDoTitular`**: `escola_id` nos dois `exists`, e a junção é por escola.
- **`TitularesRepository.find`**: `escolaId` vem do contexto, e o corpo aceita só `termo` (`strictObject`).
- Nenhum `@Unscoped()` novo.

**Teste de isolamento:** presente e efetivo. Sem a cláusula de escola, quebrariam:
- **Troca:** `eliminar-titular.int.test.ts:478`, com o mesmo texto na outra escola.
- **Homônimo:** `pedido-titular.int.test.ts:1071`.
- **Busca:** `pedido-titular.int.test.ts:1053`.

**Bloqueantes:**

1. `packages/core/src/titular/nome-comparavel.ts:8`, com efeito em `apps/api/src/privacidade/titulares.repository.ts:115` e `packages/shared/src/privacidade/titular.ts:111`. **Um termo só de controles agora lista os titulares da escola.**
   - **O que está errado:** `ESPACO_DO_NOME` passou a incluir U+0001 a U+001F, então `nomeComparavel` reduz `"\u0001\u0001\u0001"` a texto vazio. O `trim()` do schema não tira esses controles, e o termo passa com tamanho 3. `position('' in nome)` dá 1 para todo nome, e a busca devolve até 20 titulares quaisquer da escola.
   - **Por que bloqueia:** o comentário do schema proíbe esse caso ("viraria a lista da escola inteira"). O mínimo de três letras também é contornado com uma letra e dois controles na ponta.
   - **Como confirmei:** rodei a expressão no Postgres de teste, com valores literais. A classe antiga dá 0 e a nova dá 1. Não fiz a chamada pela API.
   - **Alcance:** só a própria escola, para a coordenação, que já pode buscar esses nomes, com auditoria e limite por minuto. Não há vazamento entre escolas.
   - **Correção exigida:** em `buscaDeTitularesSchema`, recusar o termo com controle ou contar as três letras depois de reduzir espaços e controles, como faz a comparação. `termoDaBusca` (`apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.ts:96`) precisa do mesmo corte.
   - **Teste exigido:** acrescentar `'\u0001\u0001\u0001'` e `'a\u0001\u0001'` à lista de termos recusados em `apps/api/test/pedido-titular.int.test.ts:431`.

**Recomendações:**
- Em `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`, as cinco linhas de recomendação da 1ª rodada estão na tabela "Revisões". O lugar delas é "Recomendações sem aplicar", que está vazia.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-24 00:48:37 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: REPROVADO

As duas correções exigidas na 1ª rodada foram feitas e estão provadas. Mas a correção do item 1 trouxe uma cláusula nova sem teste e sem mutação, o mesmo defeito do item 2 da 1ª rodada.

**Cenários exigidos:**
- os 31 controles entre as palavras do nome, no `jsonb` e no texto solto, com a mutação da cláusula
- o homônimo com um controle entre as palavras
- o caso negativo `Joana Nguy\u1ebd\u0302n`, com a mutação que tira só o `.filter(...)`
- as cláusulas novas desta rodada: controle no meio e na ponta do nome do cadastro, nome só de controles, barra sozinha e a exclusão de U+007F a U+009F

**Cobertos:** todos, menos a exclusão de U+007F a U+009F.
- **Item 1 da 1ª rodada:** "o nome partido por qualquer um dos 31 controles é trocado, no documento e no texto solto". O homônimo ganhou o caso "um controle entre as palavras no outro". Cada um tem o seu bloco em `ESPACO_DO_NOME`.
- **Item 2 da 1ª rodada:** "a letra de dois acentos que o Unicode lê como outra não casa", com o bloco que tira só o filtro.
- **Demais cláusulas novas:** todas têm caso próprio. O auxiliar `trocarNoJsonb` agora usa também o `casa`, como o `update` real.
- **Testes que rodei, todos verdes:** `eliminar-titular.int.test.ts` (113), `pedido-titular.int.test.ts` (37) e `textos-dos-pedidos.test.ts` (19). Não vi `.skip` nem mock que esconda a regra no que li.

**Bloqueantes:**

1. **A exclusão `(?![\u007f-\u009f])` não tem teste nem mutação, e protege o nome de outro aluno.**
   - **Onde:** `packages/core/src/titular/troca-de-nome.ts:163`, em `ENTRE_AS_PALAVRAS`.
   - **Por que o bloco atual não serve:** ele troca a expressão inteira por `/(?:\s|\t)+/gu`. Fica vermelho pela falta dos controles U+0001 a U+001F, e não pela exclusão. Nenhum caso dos dois arquivos de integração usa U+007F a U+009F, então tirar só a exclusão deixa tudo verde. O `--faltando` não acusa, porque a linha já tem um bloco.
   - **O que acontece sem ela:** o titular cadastrado como `Ana\u0085Souza` passaria a ser procurado como "Ana Souza". O homônimo não veria a outra aluna "Ana Souza", porque o Postgres de teste não lê U+0085 como espaço (conferi no banco). A troca apagaria o nome dela dos textos.
   - **É alcançável:** `correcaoDeNomeSchema` (`packages/shared/src/privacidade/titular.ts:181`) aceita esse caractere na tela de Corrigir nome.
   - **Correção exigida:**
     - Um caso com o titular `Ana\u0085Souza`, outra aluna ativa "Ana Souza" e um texto com "Ana Souza", que deve ficar como está. Um caso negativo só da expressão também serve: `trocarNoJsonb('Ana\u0085Souza', { texto: 'Ana Souza' })` devolve o documento igual.
     - O bloco de mutação que tira só a exclusão: `/(?:\s|\p{Cc})+/gu`.

**Recomendações:**
- **Busca com controle:** a correção diz que os 31 controles separam as palavras também na busca, mas `pedido-titular.int.test.ts` não tem esse caso. A função é a mesma do homônimo, então basta uma linha no `it.each`.
- **Limite documentado pela metade:** `TODO.md`, `techspec.md` (seção 13) e o documento da correção citam só o U+0085. O limite vale para toda a faixa de U+007F a U+009F. O `cenarios.md` (RF15) ainda diz "outro controle"; "um dos 31 controles, de U+0001 a U+001F" seria exato.
- **Tabelas trocadas no documento da correção:** as cinco recomendações da 1ª rodada estão na tabela "Revisões", que é do hook e pede para não editar à mão. A tabela "Recomendações sem aplicar" ficou vazia.
- **"Fora desta correção: Nada"** contradiz o parágrafo "Fica de fora", logo abaixo. Vale apontar para ele.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-24 00:48:47 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. O diff muda só como o nome é lido: `usuario.nome` e `lista_nome.nome` no homônimo e na busca, e a troca nas oito colunas de texto livre já percorridas.

**Fora da tabela de dados do docs/lgpd.md:** nada. Não há migration, coleta nem finalidade nova.

**Autorização por objeto:** ok. O diff não mexe em rota, DTO nem escopo. A escola continua vindo do contexto, e o homônimo responde só sim ou não.

**Logs:** limpos. Não há log novo, e o termo da busca segue fora de log e de auditoria.

**Auditoria:** presente. `titular.nome_trocado` continua gravado por linha alterada, na transação da faixa. A conversa do professor segue sem entrada por linha, como já estava na Tech Spec.

**Envio externo:** nenhum.

**Seed/fixture:** sintético.

**Bloqueantes:** nenhum.

**Recomendações da minha 1ª rodada**
1. **Caractere invisível no meio do nome:** está no `TODO.md` como prioridade antes do piloto, agora com o U+0085, e nos limites conhecidos da `techspec.md`.
2. **Travessão e sinal de menos:** têm linha própria no `TODO.md`.
3. **"Outro controle" no `cenarios.md`:** resolvido no código. Os 31 controles separam as palavras na troca, no homônimo e na busca.
4. **Comentário de `nomeComparavel`:** agora registra a exceção da barra.

**O que verifiquei nesta rodada**
- **Árvore:** `apps`, `packages`, `docs` e `tasks/prd-lgpd-e-titular` estão iguais ao fim do diff recebido.
- **Testes:** passaram os 150 dos dois arquivos de integração e os 19 da tela. Não rodei as mutações.
- **Sonda no Postgres de teste, só leitura e com constantes:**
  - Nos 31 controles e nos espaços Unicode testados, a troca no `jsonb`, a troca no texto solto, o nome do cadastro e o homônimo deram a mesma resposta. Isso importa porque a troca passou a casar mais, e sem o homônimo junto ela apagaria o nome de outro aluno.
  - Não casam "Mariana", controle, "Souza"; "Ana", controle, "Beatriz Souza"; nem "Ana, Souza".
  - Em 4.000 textos aleatórios (12.000 comparações), nenhum texto sem o nome mudou. O `jsonb` e o texto solto deram sempre o mesmo resultado, e o `where` bateu com a mudança.
- **Nome só de espaço ou controle:** não é procurado, então não casa tudo.

**Recomendações**
1. **Frase da tela mais forte que a garantia:** `apps/web/src/areas/coordenacao/privacidade/textos-do-pedido.ts`, `TEXTO_DO_NOME_TROCADO`, afirma que o nome foi trocado nos textos livres. Enquanto houver grafias que escapam, a escola pode repassar à família algo que não é exato. A linha já está no `TODO.md`. Sugiro resolvê-la antes do piloto, junto com a do caractere invisível.
2. **Linhas no lugar errado:** em `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`, as cinco recomendações sem aplicar ficaram no fim da tabela "Revisões", que é do hook. A tabela "Recomendações sem aplicar" está vazia. Mova as linhas para lá.

Sonda: `/tmp/claude-1000/s/091897409672/scratchpad/privacy-guardian-r2/sonda.ts`

## infra-guardian · 2ª rodada · APROVADO · 2026-12-24 00:49:07 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO
Caminho quente tocado: fila (job `titular.eliminar`, de lote, com a janela letiva conferida antes de cada faixa). A busca de titulares roda em request e não ficou mais cara.
Rate limit: ok (o diff não muda nenhum)
Fila e prioridade: ok
Concorrência: protegida (o diff não muda transação por faixa, cursor nem idempotência)
Índice e paginação: ok (nenhuma query nova; a faixa segue por `escola_id, id`, e a busca segue com até 20 resultados)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo a medir)
Bloqueantes: nenhum

Medi o código da 1ª rodada contra o atual em Postgres 18 descartável, já removido. Foram 1.000 linhas por caso, de 2,9 a 4,9 MB, mediana de 5 corridas, com a máquina em carga de 6 a 7.

| Caso (`jsonb`) | 1ª rodada | Agora |
|---|---|---|
| Nome com apóstrofo e hífen, 90 vezes por linha (o pior dos nove) | 1.073 ms | 1.124 ms |
| Nome acentuado com `\u000b` no documento, 40 vezes | 387 ms | 393 ms |
| Nome de cerca de 200 letras, 12 vezes | 393 ms | 394 ms |
| Só quebras de linha, sem o nome | 85 ms | 84 ms |

- **Custo da faixa:** incluir os 31 controles em `ESPACO_DO_NOME` não encareceu a troca de forma mensurável. Nenhum dos nove casos chegou ao `statement_timeout` de 2 s.
- **Custo da busca:** a comparação de nome em 5.000 linhas levou cerca de 30 ms nas duas versões.
- **Correção da troca:** em 6.000 documentos aleatórios, nenhum `::jsonb` inválido e nenhuma diferença entre o resultado em `jsonb` e em `text`.

Recomendações:
- **Medida na VPS antes do piloto:** a linha "Medir a faixa da troca de nome na VPS" do `TODO.md` continua aberta. Ela registra que nomes muito longos e repetidos passam de 2 s e falham o job em toda tentativa. Este diff não causa nem piora isso.
- **Tabela trocada na correção:** em `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`, as cinco recomendações sem aplicar foram parar na tabela "Revisões", que é do hook. A tabela "Recomendações sem aplicar" ficou vazia. Mova as linhas para lá.

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-24 01:43:08 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

A rodada 2 não deixou bloqueante meu a cobrar. Auditei só o diff desde a rodada 2 e o que ele afeta.

**Caminhos de escrita em Nota:** nenhum neste diff; `Nota` e `lancadaPor` não são tocados. Todos com autor humano? Não se aplica.

**Decisão autônoma sobre aluno:** ausente. A eliminação continua partindo de pedido registrado por pessoa. Quando há homônimo, a troca não acontece.

**Aprovação registrada:** ok
- Nenhum fluxo de aprovação de saída de IA muda.
- A troca em execução, consumo, artefato e entrega ainda grava `titular.nome_trocado` por linha, na mesma transação. A auditoria segue respondendo o que a IA gerou, quem aprovou e quando.

**Supervisão do tutor:** ok, não tocada. A conversa do Tutor fica fora da troca de nome e sai com a eliminação do aluno.

**Autonomia declarada e visível:** sim, sem mudança neste diff. Também não há indicador de professor, discursiva ou redação, nem inferência sobre comportamento.

**O que conferi nesta rodada**
- **Lista única:** `SEPARADORES_DO_NOME` é lida pela troca, pelo nome do cadastro, pelo homônimo, pela busca da API e pela tela. As três definições antigas não têm mais uso em `apps`, `packages` e `tools`.
- **Cobertura da lista:** comparei com todo espaço e todo controle de U+0001 a U+FFFF. São 84 separadores e nenhum ficou de fora.
- **Proteção do outro aluno:** a troca passou a casar mais grafias (U+007F a U+009F), e o homônimo passou a ver as mesmas. O caso `Ana\u0085Souza` com outra aluna "Ana Souza" ativa está testado e não troca.
- **Termo só de controles:** é recusado na API e na tela, então não lista mais a escola.
- **Testes que rodei:** 160 verdes em `eliminar-titular.int.test.ts` e `pedido-titular.int.test.ts`, e 20 verdes em `textos-dos-pedidos.test.ts`. Não rodei o portão nem as mutações.

**Bloqueantes:** nenhum

**Recomendações**
1. **Frase mais forte que a garantia (já no `TODO.md`, "antes do piloto").** `TEXTO_DO_NOME_TROCADO` (`apps/web/src/areas/coordenacao/privacidade/textos-do-pedido.ts:176`) afirma que o nome foi trocado, mas a marca vira `true` sempre que a troca termina, mesmo com zero linhas alteradas (`packages/core/src/titular/eliminacao-do-titular.ts`, `nomeTrocado = true`). A escola repassa essa frase à família, então mantenho a prioridade. Ela vale também para os limites de grafia ainda abertos, como o caractere invisível.
2. **Nome só de controles.** A linha nova do `TODO.md` sobre `correcaoDeNomeSchema` pode citar mais um efeito. Com esse nome, a troca não procura nada, e o pedido ainda conclui com `nomeTrocado = true`. Já era assim antes.
3. **Texto desatualizado no documento da correção.** Em `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md:75`, "`termoDaBusca` passa o termo para NFC" descreve a forma anterior; agora ela usa `comEspacosSimples`.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-24 01:43:12 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

**Escopo:** respeitado. O diff desde a 2ª rodada é o que o diagnóstico do Arquiteto mandou aplicar, mais um bloco de mutação e o caso de teste dele. Nenhuma tarefa futura foi invadida.

**Aderência à Tech Spec:** ok. As seções 4, 5 e 13 da `techspec.md` do F3 e o RF15 do `cenarios.md` descrevem a lista única de separadores e a conta das três letras depois de `comEspacosSimples`. O limite do U+0085 saiu dos três documentos porque deixou de existir.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo). `mutacoes.ts --faltando` não acusa nenhuma linha sem bloco.

**Conferência desta rodada**
- A 2ª rodada não me deixou correção exigida, e as duas recomendações minhas foram tratadas. As cinco linhas saíram da tabela "Revisões" para "Recomendações sem aplicar", e o comentário longo de `padraoDoNome` está no `TODO.md`.
- `ESPACO_DO_NOME`, `ENTRE_AS_PALAVRAS` e `palavrasDoNome` não têm mais nenhuma referência em `apps`, `packages`, `tools`, `docs`, no `TODO.md` nem na spec do F3.
- Comparei `SEPARADORES_DO_NOME` com `\s`, `\p{Cc}` e `\p{Zs}` de U+0001 a U+FFFF: não falta nem sobra caractere.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/prd-lgpd-e-titular/cenarios.md:341`: o cenário dos controles fala só do texto e do nome do cadastro. Falta dizer que o controle também não esconde o homônimo (sem troca) nem o titular na busca. Os testes já existem: U+0002 e U+0085 no `it.each` do homônimo, e "controle no cadastro" e "controle no termo" na busca. É o caso que protege o nome de outro aluno, e hoje só a Tech Spec o registra.
2. `packages/shared/src/privacidade/titular.ts:126`: o caractere nulo (U+0000) ficou fora da lista e ainda conta como letra. `buscaDeTitularesSchema` aceita `'\0\0\0'` e `'a\0\0'` (rodei o schema). O Postgres recusa esse byte (22021), então a busca deve responder 500 em vez de `ENTRADA_INVALIDA`; isso eu deduzi, não rodei a rota. Já era assim antes e não lista a escola. Cabe junto da linha do `TODO.md` sobre `correcaoDeNomeSchema`, que tem o mesmo tipo de furo.
3. `packages/core/src/titular/nome-comparavel.ts:15` e `tasks/prd-lgpd-e-titular/techspec.md:566`: as linhas editadas passaram da largura do parágrafo em volta. Basta requebrar.

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-24 01:43:15 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum novo e nenhuma migration. O diff usa o nome do titular (`usuario.nome`, `lista_nome.nome`), o termo da busca e o nome escrito nas oito colunas de texto livre da troca.

**Fora da tabela de dados do docs/lgpd.md:** nenhum.

**Autorização por objeto:** ok. O diff não muda rota nem escopo. A busca continua presa a `escolaId` do contexto (`apps/api/src/privacidade/titulares.repository.ts:120`), assim como o homônimo e a troca.
- **Termo vazio que listava a escola (bloqueante do `tenancy-guardian` na 2ª rodada):** está fechado na API, em `packages/shared/src/privacidade/titular.ts:126`, e na tela, em `textos-dos-pedidos.ts:97`.
- **Sonda própria:** testei cada caractere de U+0001 a U+FFFF, exceto os substitutos, repetido três vezes como termo. Nenhum que a comparação lê como vazio passa no schema.

**Logs:** limpos. O diff não cria log, e o erro de validação do schema não devolve o termo digitado.

**Auditoria:** presente e sem mudança. `titular.buscado` grava os ids e a finalidade, sem o termo. `titular.nome_trocado` é gravado por linha alterada, na mesma transação.

**Envio externo:** nenhum.

**Seed/fixture:** sintético.

**Eliminação do titular:** melhorou.
- A troca, o nome do cadastro, o homônimo e a busca leem a mesma lista, `SEPARADORES_DO_NOME`.
- Incluir U+007F a U+009F não expõe o nome de outro aluno, porque o homônimo passa a vê-lo e a troca não acontece. O caso "um controle do segundo bloco (U+0085)" prova isso.

**Conferido nesta rodada:**
- Os dois arquivos de integração, `eliminar-titular` e `pedido-titular`: 160 testes verdes.
- `textos-dos-pedidos.test.ts`: 20 testes verdes.
- O código da árvore é igual ao do diff auditado.
- Não rodei os blocos de mutação nem o portão.

**Correções exigidas na rodada anterior:** não havia.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Antes do piloto, já no `TODO.md`:** resolver o caractere invisível no meio do nome (U+00AD, U+200B a U+200D) e a frase `TEXTO_DO_NOME_TROCADO`. Até lá, a escola pode repassar à família uma garantia mais forte do que a troca cumpre.
- **`correcaoDeNomeSchema`, já no `TODO.md`:** fazer junto com o item acima. Um nome corrigido só com controles não é procurado na eliminação.
- **`tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`, seção "Correção":** a linha "Tela: `termoDaBusca` passa o termo para NFC" ficou desatualizada. Agora ele passa por `comEspacosSimples`.

## test-engineer · 3ª rodada · APROVADO · 2026-12-24 01:43:26 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

A correção exigida na 2ª rodada foi feita. A cláusula `(?![\u007f-\u009f])` deixou de existir, e aceito a diferença explicada no diagnóstico: `trocarNoJsonb('Ana\u0085Souza', { texto: 'Ana Souza' })` agora troca de propósito. O nome da outra aluna fica protegido pelo homônimo, com teste.

**O que rodei**
- Os dois arquivos de integração: 160 verdes.
- `textos-dos-pedidos.test.ts`: 20 verdes.
- `mutacoes.ts --faltando`: nenhuma linha sem bloco. O documento declara 59 blocos, e contei 59.
- Não reexecutei as mutações. Conferi cada bloco novo contra o diff, por leitura.

**Cenários exigidos:**
1. Titular `Ana\u0085Souza`, com outra aluna "Ana Souza" e o nome dela num texto: nada muda.
2. Cada separador da lista única vale igual na troca, no nome do cadastro e na comparação.
3. O que não é separador não casa.
4. Termo da busca só de controles, ou com menos de três letras sem eles, é recusado na API e na tela.
5. A busca acha o titular com controle no cadastro ou no termo.
6. Nome só de controles não troca nada.
7. Cada cláusula nova tem mutação que chega nela.

**Cobertos:** todos.
- **1:** "o homônimo é visto com um controle do segundo bloco (U+0085)…". O caso confere o texto intacto, `nomeTrocado: false` e `homonimo: true`, tanto com aluno ativo quanto com nome livre na lista. O bloco que volta a `[[:space:]]+` prova a comparação.
- **2:** "todo espaço e todo controle separa as palavras do nome…".
  - Os separadores estão escritos no teste, e não lidos da constante. Tirar um item da lista deixa o caso vermelho.
  - Há um documento por separador, o que também cobre o corte `'\\u00'`, que antes passava verde se virasse `'\\u000'`.
- **3:** o `it.each` com `~`, U+00A1, vírgula, ponto, U+2010 e `x`, que inclui vizinhos das faixas de controle.
- **4:** os três termos novos em "chegouEm no futuro, nome vazio…" e "o controle não conta como letra, como a API".
- **5:** "controle no cadastro" e "controle no termo", no `it.each` da busca.
- **6:** "nome em branco não troca nada", com `' \u0001 \u001f '`.
- **7:** os blocos de `SEPARADORES_DO_NOME`, `SEPARADORES_SEGUIDOS`, `comEspacosSimples`, `buscaDeTitularesSchema`, `termoDaBusca`, `separador` e `nomeComparavel`.

Não há `.skip` nem `.only` nos três arquivos, nem mock escondendo a regra: a troca e a comparação rodam no Postgres real. Esta rodada não criou operação concorrente nem chamada de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Vizinhos da faixa U+2000 a U+200A:** o `it.each` de "não é separador" (`apps/worker/test/eliminar-titular.int.test.ts:133` do diff) não tem U+200B. Alargar a faixa por engano passaria verde. Se a linha do `TODO.md` sobre caractere invisível for feita, o caso muda junto.
- **Texto do documento da correção:**
  - "Tela: `termoDaBusca` passa o termo para NFC" ficou para trás. Agora ele usa `comEspacosSimples`.
  - "37 vermelhos e 102 verdes" é a contagem da 1ª rodada. Vale dizer isso na linha.
- **`correcaoDeNomeSchema`:** quando a linha do `TODO.md` sobre o nome só de controles for resolvida, incluir o caso de API que recusa esse nome.

Arquivos centrais da auditoria:
- `packages/shared/src/privacidade/titular.ts`
- `packages/core/src/titular/troca-de-nome.ts`
- `packages/core/src/titular/nome-comparavel.ts`
- `apps/worker/test/eliminar-titular.int.test.ts`
- `apps/api/test/pedido-titular.int.test.ts`
- `apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.test.ts`
- `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

## tenancy-guardian · 3ª rodada · APROVADO · 2026-12-24 01:44:07 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova e nenhuma migration. As lidas foram `usuario`, `lista_nome`, `credencial_matricula` e as oito colunas de texto livre da troca de nome. O escopo por `escola_id` não mudou.

**Queries verificadas:**
- **Busca** (`TitularesRepository.find`): a escola vem de `requireEscolaId()`, e a correção não tocou o `where` de escola.
- **Homônimo** (`haHomonimoDoTitular`): os dois `exists` são presos à escola do contexto, e os `join` usam `escola_id`.
- **Troca de nome** (`#examinar` e `#trocar`): as duas instruções levam `escola_id` do contexto.
- **Entrada e `@Unscoped()`:** o corpo da busca é `strictObject` e só aceita `termo`, então `escolaId` do cliente não entra. A correção não acrescentou `@Unscoped()`.

**Correção exigida na 2ª rodada:** feita.
- **API:** `buscaDeTitularesSchema` (`packages/shared/src/privacidade/titular.ts`) conta as três letras depois de `comEspacosSimples`, com a mesma lista de separadores que `nomeComparavel` usa no Postgres.
- **Tela:** `termoDaBusca` usa a mesma função.
- **Teste:** `'\u0001\u0001\u0001'` e `'a\u0001\u0001'` estão na lista de recusados, com `'\u0085\u0085\u0085'` a mais.
- **Sonda no Postgres de teste:** repeti três vezes cada caractere de U+0001 a U+1FFFF, sem os substitutos. Dos 128.939 termos que o corte aceita, nenhum vira texto vazio na expressão do banco. O termo que listava a escola não passa mais.

**Teste de isolamento:** presente e efetivo.
- **Busca:** em `apps/api/test/pedido-titular.int.test.ts:1055`, a escola A busca o nome do aluno de B e recebe lista vazia. Sem o `escola_id`, o caso quebra.
- **Homônimo:** na linha 1073 do mesmo arquivo, o aluno ativo e o nome livre iguais em B não marcam o titular de A.
- **Troca:** em `apps/worker/test/eliminar-titular.int.test.ts:499` e `:576`, o mesmo texto na outra escola fica como estava.
- **Execução:** rodei os dois arquivos de integração (160 verdes) e o teste da tela (20 verdes).

**Bloqueantes:** nenhum

**Recomendações:**
- **Caractere nulo no termo da busca:** `SEPARADORES_DO_NOME` começa em U+0001, e o schema não recusa o U+0000. O Postgres não aceita esse caractere em `text`, então a busca deve responder 500 em vez de `ENTRADA_INVALIDA`. Não testei pela API. Já era assim antes e não revela dado. O `TODO.md:5845` registra o mesmo problema na discursiva e pode incluir este caso.

## infra-guardian · 3ª rodada · APROVADO · 2026-12-24 01:44:48 · `tasks/correcoes/2026-12-23-eliminacao-quebras-e-controles.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff alcança só a eliminação de titular (job de lote, fora da janela letiva) e a busca de titulares da coordenação.
Rate limit: ok. A busca segue com o limite próprio de 30 por minuto por usuário, além do geral, e nada é só por IP.
Fila e prioridade: ok. O diff não mexe em fila, janela letiva, faixa nem orçamento de bytes.
Concorrência: protegida. A troca segue idempotente, com cada faixa em uma transação, e não há "busca, verifica, grava" novo.
Índice e paginação: ok. A busca segue filtrada por `escola_id` e limitada a 20. O termo só de controles agora é recusado antes da consulta e não lista mais a escola.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. Não há caminho quente novo nem alerta novo.
Bloqueantes: nenhum

Medi a forma da 2ª rodada contra a atual num Postgres descartável (imagem `pgvector` pg18, já removido), com 1.000 linhas, cerca de 3 a 5 MB por caso e carga de 8 a 11:

| Caso | 2ª rodada (mediana) | Atual (mediana) |
|---|---|---|
| `jsonb`, 55 letras, 68 vezes | 1.204 ms | 1.261 ms (máx. 1.277) |
| `jsonb`, apóstrofo e hífen, 90 vezes | 1.179 ms | 1.051 ms |
| Busca em 5.000 nomes | 31 ms | 32 ms |

- **Custo:** os outros dez casos ficaram iguais, dentro da variação. Nenhum caso medido passou do `statement_timeout` de 2 s.
- **Textos aleatórios:** em 6.000 textos, com U+0085 e U+2003 incluídos, nenhum JSON saiu inválido e nenhum resultado diferiu entre `jsonb` e texto solto.

Recomendações:
- Medir a faixa da troca de nome na VPS antes do piloto. Já está em `TODO.md:6487`. O pior caso medido aqui usa cerca de 63% dos 2 s, e o próprio `TODO.md` registra nomes de cerca de 200 letras acima do limite.
