# Achados das revisões — `tasks/prd-atencao-na-turma/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-04 13:58:39 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: REPROVADO

Cenários exigidos: todas as linhas de `cenarios.md` §1 (RF1 a RF6 e `no-store`), §2 (os sete casos de alcance, nas três rotas), §3 (a corrida) e §4/§4b (estados, textos, 360 e 1366, e2e). Nas telas, os casos de recomeço, ou o motivo de cada um que não se aplica.

Cobertos (cada bloqueante da rodada de 13:53, pela numeração nova):
- **1.0:** resolvido. A linha do schema de `/atencao` com `posicao`, `media` ou `cor` está em `1_task.md:67`.
- **3.0:** os quatro estão resolvidos.
  - O §2 tem agora uma linha por caso (`3_task.md:68-74`).
  - A linha do RF5 tem o controle positivo, "a das duas vê os quatro" (`:66`).
  - O caso "voltou" diz o que o distingue: a atividade aplicada entre o primeiro vínculo e a volta não é devida (`:60`).
  - O transferido tem motivo na turma antiga (`:62`).
- **4.0:** resolvido. As linhas da indisponibilidade e do pulso dizem "base vencido há 5 min" e `iniciada_em` há 20 min, e a lacuna começa dentro da tentativa e antes do limite (`4_task.md:59-61`).
- **5.0:** resolvido.
  - A ficha tem as duas linhas do pulso (L29/L30) em `5_task.md:52-53`.
  - O aluno acima da metade, com sinal e saídas da aba, está sem motivo na ficha (`:54`).
  - O §2 tem uma linha por caso (`:60-64`).
  - O RF5 tem o positivo (`:58`).
- **6.0:** resolvido.
  - A contestação de outra turma diz o que a distingue (`6_task.md:48`).
  - A contestação em atividade de outra professora tem o controle positivo (`:49`).
  - Nas 701 contestações, as abertas são as mais antigas (`:53`).
- **7.0:** resolvido.
  - O §2 tem uma linha por caso (`7_task.md:61-65`).
  - As atividades são criadas fora da ordem de data, a mais nova primeiro (`:46`).
  - O transferido tem acerto aprovado na turma antiga (`:47`).
  - O RF5 tem o positivo (`:60`).
- **9.0, 10.0 e 11.0:** resolvido. Os quatro casos de recomeço estão lá, e o motivo escrito de "a mesma entrada de novo" está em `9_task.md:62-65`, `10_task.md:59-62` e `11_task.md:62-65`. O vocabulário proibido com a ficha aberta está em `10_task.md:63`.
- **Recomendações da rodada anterior:** todas foram aplicadas.
  - O precedente `semana-itens.int.test.ts:418-474` está em `4_task.md:72`.
  - Na L31, o limite base fica adiante (`3_task.md:53`).
  - A L43 entrou como leitura (`3_task.md:75`).
  - Na ficha, a correção suspensa (`5_task.md:48`) e o transferido com dado na turma (`:55`) estão lá.
  - A semente do piso, com 2 e com 3 ou mais corrigidos, está em `11_task.md:61`.
- **Dono de cada linha:** depois da divisão em 5.0 e 6.0, conferi uma a uma as linhas de `cenarios.md` §1, de L19 a L69. Todas têm dono.
  - L24 a L33 (as partes de ficha) estão na 5.0.
  - L44 e L48 a L50 estão na 6.0.
  - O quarto fato do RF5, a contestação, está na 6.0 (`6_task.md:49`).
  - L66 está na 8.0 e L58 na 11.0.
  - §3 está na 5.0 (`:59`).
  - §4 e §4b estão na 9.0, na 10.0 e na 11.0.
- **Palavras (`wc -w`):** todas as tarefas estão dentro do teto de 800. A maior é a 3.0, com 800 exatas. As outras: 10.0 com 799, 7.0 com 796, 11.0 com 792, 1.0 com 782, 4.0 com 777, 9.0 com 767, 5.0 com 738, 12.0 com 714, 8.0 com 681, 6.0 com 645 e 2.0 com 628.

Bloqueantes:
- **`5_task.md:60-64` (5.0).** Este bloqueante é novo e eu o deixei passar na rodada anterior. A §5.5 (`techspec.md:77-80`) decide a ficha pelo vínculo do aluno nesta turma, inclusive o `encerrado`. Já o fato (d) (`techspec.md:60-61`) só lê o `confirmado`. Então a 5.0 cria uma leitura nova, ou amplia o (d). A tabela da 5.0 lista `atencao-isolamento.int.test.ts` como alterado, mas não tem linha de §2 "repository com escola ou ano trocados" para essa leitura, e `cenarios.md:78` exige isso de cada método novo, o alcance incluído.
  - Os testes pela rota não derrubam a mutação. A turma já passou pelo alcance da professora. Um `alunoId` de outra escola não tem vínculo nessa turma, com ou sem o `eq` da escola. Tirar o escopo dessa consulta não muda nenhum teste da 5.0.
  - Correção: acrescentar a linha "§2: a leitura do vínculo do aluno (§5.5) com os ids da escola B no contexto da A, e com o ano trocado → nada", com o precedente `segunda-chamada.int.test.ts:425`. Há espaço: a 5.0 tem 738 palavras.

Recomendações:
- **`4_task.md:58`:** escrever "base vencido há 5 min" também na linha "a extensão de **outro** aluno de 10". Com o base vencido há 20 min, a mutação "ler a extensão de todos" passa igual, porque o efetivo também já venceu.
- **`3_task.md`:** a tarefa está com exatamente 800 palavras. Qualquer acréscimo numa rodada nova obriga a cortar antes. Dá para encurtar a 3.2, que repete a §5 da techspec.
- **`5_task.md:55`:** a linha junta quatro casos com ponto e vírgula ("transferido; desativado; `encerrado` e `pendente`"). Na seção "Mutações", cobrar um teste nomeado para cada um. A lição da X3 vale aqui.

Arquivos:
- `tasks/prd-atencao-na-turma/5_task.md`
- `tasks/prd-atencao-na-turma/4_task.md`
- `tasks/prd-atencao-na-turma/3_task.md`
- `tasks/prd-atencao-na-turma/cenarios.md`
- `tasks/prd-atencao-na-turma/techspec.md`

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 13:59:19 · `tasks/prd-atencao-na-turma/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- O bloqueante da segunda rodada: falta, na §2, a linha para a leitura do vínculo do aluno da §5.5, com os ids da escola B no contexto da A e com o ano trocado.
- A recomendação para a 4.0: a linha da extensão de outro aluno precisa dizer quanto tempo faz que o limite base venceu.
- A recomendação para a 5.0: transferido, desativado e `encerrado`/`pendente` em linhas separadas.

**Cobertos**
- **Bloqueante da 5.0, resolvido.** A linha 67 de `tasks/prd-atencao-na-turma/5_task.md` pede a leitura do vínculo do aluno da §5.5 com os ids da escola B no contexto da A e com o ano trocado, esperando "nada". O modelo que ela cita, `apps/api/src/atividade/segunda-chamada.int.test.ts:425`, existe e é o certo. Ele faz a leitura no repository por `runInContext` com três contextos trocados: a escola, o ano de ninguém, e a escola da B com a professora da A. Também lê no contexto da dona e espera achar o registro.
- **Recomendação da 4.0, aplicada.** A linha 58 de `tasks/prd-atencao-na-turma/4_task.md` agora diz "base vencido há 5 min, a extensão de **outro** aluno de 10". A extensão de 10 minutos ainda estaria valendo, então o caso realmente separa "ler a extensão de todos" de "ler só a deste aluno".
- **Recomendação da 5.0, aplicada.** Transferido, desativado e vínculo `encerrado` com outro `pendente` estão agora nas linhas 55, 56 e 57 da 5.0, uma para cada.
- **Tamanho.** Sem a seção "## Revisões", a 5.0 tem 786 palavras (contei as linhas 1 a 91 com `wc -w`), dentro das 800.

**Bloqueantes:** nenhum.

**Recomendações**
- Na linha 67 de `tasks/prd-atencao-na-turma/5_task.md`, dizer também que, no contexto da dona, a mesma leitura acha o vínculo. O modelo citado já faz isso, mas sem essa leitura de controle um repository que nunca devolve nada passaria no "nada". As linhas de transferido e desativado cobrem isso só indiretamente, pelo service.
