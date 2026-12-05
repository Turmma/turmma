# Avaliações de Impacto Algorítmico (AIA)

> Uma AIA por funcionalidade de alto risco, escrita **antes do PRD** dela (D60), no roteiro de
> seis etapas de `docs/conformidade-mec.md` seção 7. Um arquivo por avaliação, nesta pasta.
> O Joaquim escreve o rascunho da **etapa 1** (justificação e escopo, com o escopo negativo) e
> o Gabriel revisa. A AIA é revista a cada troca de modelo ou mudança relevante de prompt.

No MVP de apresentação (D71), enquanto o dado for sintético, basta a **etapa 1** antes do PRD da
fatia; as seis etapas vêm antes do primeiro aluno real. A lista é **por funcionalidade**, e
acompanha as funções dos agentes da D32 revista em 23/09/2026 (`docs/agentes.md`): a AIA cobre a
função, e o procedimento de suspensão desliga aquela função numa escola, sem desligar as outras
(D60 revista). "Seu dia e sua semana" e a conversa com ferramentas, as duas do Assistente de
ensino, não são alto risco e não têm AIA.

| Arquivo | Cobre | Antes do PRD de | Estado |
|---|---|---|---|
| `tutor.md` | Tutor com o aluno: conversa socrática, **memória de toda a trajetória do aluno no sistema**, feita do registro do trabalho, e leitura do tipo de adaptação (D66), **busca em fontes aprovadas** (D68), encaminhamento de assunto delicado (D36) | F9 | etapa 1 fechada para o MVP (05/10/2026); revisão do Gabriel e etapas 2 a 6 pendentes |
| `sinais-e-alertas.md` | O que o Tutor avisa ao professor, "Precisam de atenção" em "Turmas" (D69, D73, D88) e os alertas do Analista de desempenho escolar. Carrega a pergunta aberta: acompanhar saída da aba **fora** de avaliação (hoje não existe) | F6 (a parte de "Turmas"), F10 e F12 | etapa 1 fechada para o MVP (05/10/2026), com "Precisam de atenção" revista pela D88 (05/12/2026, F6e); revisão do Gabriel e etapas 2 a 6 pendentes (as de "Precisam de atenção" estão em `diagnostico-por-habilidade.md`) |
| `correcao-de-objetiva.md` | A função de correção de objetiva do Assistente de ensino, registro da validação (D56) e **saída da aba durante a prova** (D70), com o risco de falso positivo em quem usa leitor de tela ou teclado virtual | F6 | etapa 1 fechada para o MVP (05/10/2026); etapas 2 a 6 em rascunho (04/12/2026, F6d), com o que falta marcado na seção 6.8; revisão do Gabriel pendente |
| `diagnostico-por-habilidade.md` | Diagnóstico formativo por habilidade (D46), que alimenta a memória do Tutor e "Turmas" ("Precisam de atenção", ficha do aluno e evolução da turma, D88) | F6 | etapa 1 fechada para o MVP (05/10/2026); etapas 2 a 6 em rascunho (05/12/2026, F6e), com o que falta marcado na seção 6.8; revisão do Gabriel pendente |
| `adaptacao.md` | A função de adaptação do Assistente de ensino e a ferramenta Adaptação: recebe o tipo de adaptação, nunca a condição nem texto livre sobre o aluno (D35, D67) | F7 | etapa 1 fechada para o MVP (05/10/2026); revisão do Gabriel e etapas 2 a 6 pendentes |
| `ouro/` | O corpus `ouro`: frases fixas que medem as políticas de risco à vida, assunto delicado, pedido de resposta pronta e D55 do Tutor e do Assistente, separadas das amostras de desenvolvimento (R38 da X5). Não é AIA: mede as regras que o `tutor.md` descreve | X5, onda 0 (antes da tarefa 1.0) | escrito em 21/10/2026, sem leitura humana (`TODO.md`); só o Arquiteto altera, com `SELO.json` |

Em 05/10/2026 o Joaquim decidiu os itens que fecham a etapa 1 das cinco AIAs para o MVP de
apresentação (suspensão, chaves, fidelidade da adaptação e justificativa da rejeição), registrados
na seção 1.9 de cada uma. A revisão do Gabriel e as etapas 2 a 6 continuam pendentes (a correção de objetiva tem o rascunho delas desde 04/12/2026, e o diagnóstico por habilidade, desde 05/12/2026). Os itens de
1.8 que dependem de advogado, do Gabriel, do provedor (D37), da escola ou do texto do CNE seguem
abertos: não bloqueiam o MVP (dado sintético, D71) e bloqueiam o primeiro aluno real.

## O que toda AIA daqui precisa ter

1. **Escopo negativo**: o que aquele agente não faz. Comece pelo nível 4 de `docs/agentes.md`.
2. **O dado que entra e o que sai para terceiro**, com a linha correspondente do mapa de
   `docs/lgpd.md`. Conversa de aluno só em provedor com processamento no Brasil (D62).
3. **Equidade com a limitação declarada**: não guardamos raça, renda nem território, então a
   desagregação possível é por turma, série e escola, com escuta de professor
   (`docs/conformidade-mec.md` seção 8).
4. **Explicação em linguagem comum e caminho de contestação**, para o aluno e para o professor.
5. **Procedimento de suspensão**: como desligar o agente numa escola, quem decide e o que
   acontece com o que ele já produziu.
