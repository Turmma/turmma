# Achados das revisões — `tasks/correcoes/2026-12-22-base-fixa-acima-do-teto.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 20:42:58 · `tasks/correcoes/2026-12-22-base-fixa-acima-do-teto.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum tocado (o diff só altera documento) — todos com autor humano? sim, nada mudou nesta tarefa
Decisão autônoma sobre aluno: ausente no diff
Aprovação registrada: ok, nenhum fluxo alterado
Supervisão do tutor: ok, nada alterado
Autonomia declarada e visível: sim, nada alterado

Os itens acima valem para o diff; não reauditei o produto inteiro.

**O que conferi**
- **Texto removido:** a única mudança em `CLAUDE.md` tira a frase "Mercado, preço e concorrência estão em `docs/negocio.md`.". Ela não trata de conformidade, e o ponteiro continua na linha 201, no "Mapa dos documentos".
- **Regras preservadas:** nada mudou em `.claude/rules/` nem em `docs/`. As seis regras inegociáveis e as linhas de D7, D8, D9, D47, D55 a D60 e D64 seguem no `CLAUDE.md`.
- **Causa confirmada:** o `8fe3c892` acrescentou `packages/core/src/conformidade/d55.test.ts` à checagem do item 2a da regra 70. O arquivo existe, e a correção manteve a citação. O espaço não saiu da proteção de discursiva e redação.
- **Tamanho e teste:** a base mede 39.900 B, como o arquivo da correção afirma. Rodei `tools/processo/harness/base-fixa.test.ts` e passaram 30 de 30, com o teste e o teto de 40.000 B inalterados.

Bloqueantes: nenhum

Recomendações:
- A folga real é de 55 B, e a citação de um único teste na checagem já consome mais ou menos isso. A próxima checagem acrescentada às regras 10, 20 ou 70 deve estourar o teto de novo. Vale levar à retro um corte maior no `CLAUDE.md`, para que a pressão de espaço nunca recaia sobre o texto da regra 70.

Arquivos relevantes:
- `CLAUDE.md`
- `tasks/correcoes/2026-12-22-base-fixa-acima-do-teto.md`
- `.claude/rules/70-conformidade-cne.md`

## test-engineer · 1ª rodada · APROVADO · 2026-12-22 20:43:10 · `tasks/correcoes/2026-12-22-base-fixa-acima-do-teto.md`

VEREDITO: APROVADO

**Cenários exigidos** (a correção só muda documento, sem dado de escola nem permissão; caso de isolamento e de permissão não se aplicam):
1. A base real do repositório fica dentro do teto de 40.000 B.
2. O caso que reproduz o defeito passa sem mudança no teste nem no teto.
3. No limite exato passa e 1 B acima reprova, para provar que o teto continua valendo.
4. Nenhum item numerado das regras 10, 20 e 70 se perdeu.
5. Os outros casos que acrescentam bytes e esperam lista vazia também cabem.

**Cobertos:** os cinco, em `tools/processo/harness/base-fixa.test.ts`.
- **Execução:** esse arquivo passou com 30 de 30, e a pasta `tools/processo/harness` inteira com 612 de 612.
- **Medida:** a base está em 39.900 B (13.244 + 4.905 + 9.157 + 12.594), como o documento diz.
- **Vermelho antes:** conferi pela conta, sem reverter a árvore. A frase removida tem 61 B, então a base era de 39.961 B. Com os 45 B da amostra dá 40.006 B, o número do sintoma.
- **Mesmo padrão:** só dois casos acrescentam bytes à base e esperam lista vazia, o de 45 B (linha 215) e o de 19 B (linha 248). A afirmação do documento está certa.
- **Teste intacto:** o `git diff` só toca o `CLAUDE.md`. Não há `.skip`, mock nem teto alterado.
- **Causa:** o `8fe3c892` acrescentou mesmo a checagem do `d55.test.ts` ao item 2a da regra 70, e ela continua lá.
- **Texto removido:** o ponteiro para `docs/negocio.md` segue no "Mapa dos documentos" (`CLAUDE.md:201`), e nenhum teste de `tools/` cita a frase.
- **Mutações:** `--faltando` não aponta nenhuma linha. A ausência de bloco é correta, porque não há código em `apps/*/src` nem em `packages/*/src`.

**Bloqueantes:** nenhum.

**Recomendações:**
- **O defeito pode voltar com pouca coisa.** O teto efetivo é 39.955 B, e não 40.000 B, porque a amostra da linha 215 soma 45 B ao repositório real. Restam 55 B, menos que uma citação de teste em "Checagem". Em tarefa própria, as amostras das linhas 215 e 248 poderiam usar um `CLAUDE.md` encurtado na cópia, como a da linha 171 já faz. Assim só o caso "o repositório de hoje passa" mediria o tamanho real.
- **O commit de documento fora de tarefa não passou por este teste antes do push.** Vale a retro avaliar rodar `base-fixa.test.ts` quando o commit toca o `CLAUDE.md` ou `.claude/rules/`.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 20:43:19 · `tasks/correcoes/2026-12-22-base-fixa-acima-do-teto.md`

VEREDITO: APROVADO

Escopo: respeitado. Só mudaram o `CLAUDE.md` e o documento da correção; o teste, o teto e as regras de `.claude/rules/` ficaram intactos.

Aderência à Tech Spec: ok. É correção avulsa, sem Tech Spec própria. O caminho é o que `.claude/skills/registrar-decisao/SKILL.md:73-75` manda: enxugar o `CLAUDE.md` onde ele repete um documento e nunca subir o limite. Medi os arquivos e os números do documento conferem:
- A base era de 39.961 B e agora é de 39.900 B.
- O caso que reprovou acrescenta 45 B, e o "item a mais" acrescenta 19 B.
- A base precisa ficar em 39.955 B ou menos.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

Recomendações:
1. **A folga de 55 B não cobre a próxima decisão.** As linhas D80 a D89 do índice do `CLAUDE.md` têm de 36 a 107 B, e só uma cabe em 55 B. A próxima decisão registrada provavelmente deixa o mesmo caso vermelho. É a segunda correção com esta causa, e o `test-engineer` já tinha recomendado uma saída duradoura na de 06/11 (`tasks/correcoes/achados/2026-11-06-base-fixa-acima-do-limite.md`). Vale cortar mais prosa agora ou abrir uma linha no `TODO.md`, com dono, para compactar o índice ou tirá-lo da base fixa.
2. **Uma pendência que espera por esta folga continua sem caber.** A `TODO.md:5763` pede citar `apps/api/src/atividade/discursiva/sentinela.int.test.ts` na "Checagem" do item 4d da regra 70. São 59 B com crases e vírgula, 4 B acima da folga. Um corte um pouco maior resolveria as duas coisas.
3. **O documento não registra a folga curta.** A seção "Recomendações sem aplicar" está vazia. Se os itens 1 e 2 não forem aplicados, anote-os ali com destino.
4. **A lista de "Mesmo padrão conferido" está incompleta.** Ela diz que os demais casos esperam uma frase por `toContain`, tiram texto ou trocam o `CLAUDE.md`. Faltam três em `tools/processo/harness/base-fixa.test.ts`: o `notas.md`, a `99-pasta.md` e a troca de `4a` por `4z`. Nenhum deles acrescenta bytes à base, então o limite de 39.955 B continua certo.
