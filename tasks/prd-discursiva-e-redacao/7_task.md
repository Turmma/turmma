# Tarefa 7.0 — O professor lê e corrige as respostas, às cegas

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Encerrada a aplicação, o professor lê as respostas de uma questão em ordem embaralhada e estável, sem o nome na cega, e salva
um nível por critério e a devolutiva, com autor e hora.

## Contexto necessário

- `techspec.md` §4 (as duas rotas do professor, o `ref` e o 404), §5.5, §6, §7 ("DTO de saída", "Log")
- `prd.md` RF11, RF12, RF13, RF14, §7 (o aluno que escreve o nome no texto)
- `cenarios.md` §1 (RF11 "o aluno que abriu e não tocou", RF12, RF13, RF14), §2 (as duas rotas), §3 ("Duas correções da mesma
  resposta")
- `revisao-spec.md`, rodada 2 e 4: `ref` malformado dá o mesmo 404; o teto do corpo do `GET …/respostas`
- `.claude/rules/10`, `20` (itens 4, 5, 6, 9), `70` (itens 1 e 2a)
- Código: `apps/api/src/atividade/correcao/correcao.service.ts` e `correcao.repository.ts` (o alcance do professor e o
  `lockLote`); a rota da 5.0 em `apps/api/src/atividade/discursiva/`

## Subtarefas

- [ ] 7.1 — `GET …/discursivas/:numero/respostas`, só com a aplicação encerrada: quem abriu a prova (a em branco sem linha
  também), o `ref` e a ordem da §4, `aluno` só sem cega ou `revelada`
- [ ] 7.2 — `PUT …/respostas/:ref`, na ordem da §5.5: trava, `ref` recalculado, níveis (`NIVEL_INVALIDO`), os tetos da
  devolutiva, upsert com `corrigida_por` e `cega`; sem pendente depois da aprovação, `CONFLITO`
- [ ] 7.3 — Nenhuma resposta, erro ou log leva aluno, tentativa ou semente na cega; log só com ids
- [ ] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/correcao-discursiva.controller.ts` | novo |
| `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` | novo |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts` | novo |
| `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| salvar com nível e devolutiva; salvar de novo | integração | `corrigida_por` da sessão; a mesma linha, versão 1 | | |
| índice 6 num critério de 6; número de níveis errado; nível negativo | integração | `NIVEL_INVALIDO` | o 5 passa | |
| devolutiva de 1.501 na discursiva e de 3.001 na redação | integração | os dois tetos | 1.500 e 3.000 passam | |
| aplicação aberta | integração | o `GET` e o `PUT` dão o 404 do inexistente | o corpo sem a sentinela | |
| cega: o `GET` | integração | sem `aluno`, id, nome nem tentativa | a busca pelo id e pelo nome no corpo inteiro | |
| cega: o `PUT` | integração | idem | | |
| cega: `CONFLITO` e `NIVEL_INVALIDO` | integração | o erro não ecoa o aluno | | |
| aluno que escreveu o próprio nome | integração | o texto volta idêntico | fora da busca pelo nome | |
| a ordem em 30 alunos | integração | igual em duas leituras | diferente da de nome, id, criação e envio | |
| `ref` de tentativa apagada entre o `GET` e o `PUT` | integração | 404, nenhuma correção em outro aluno | | |
| a semente | integração | ausente de toda rota sobre a aplicação | | |
| `cega` gravado | integração | verdadeiro antes de revelar; falso depois | | |
| `revelada` | integração | falso com uma faltando; verdadeiro com `aluno` depois da última | por lote, não por questão | |
| `correcaoCega` falso | integração | `aluno` desde o começo, `cega = false` | | |
| versão aprovada semeada no banco, `PUT` sem `reabrir` | integração | `CONFLITO`, nada muda | a pendente da mesma aplicação se edita | |
| aluno que abriu e não tocou na 5 (sem linha) | integração | em `…/respostas` com `ref`, em branco; aceita devolutiva | o que não abriu fica fora da lista | |
| em branco (vazia e só espaços) | integração | devolutiva com `niveis` nulo passa; com níveis, `NIVEL_INVALIDO` | sem `btrim`, vermelho | |
| duas correções da mesma resposta, a primeira na trava | integração | uma pendente, a devolutiva da segunda | | |
| 45 redações de 5.000 | integração | o corpo do `GET` abaixo do teto declarado no teste | | |
| transferido | integração | o professor da turma nova não alcança a tentativa | o da turma de origem a lê | |
| log das duas rotas e dos recusados | integração | sem texto nem devolutiva | | |
| isolamento (§2), `ref` de outra aplicação, `numero` de objetiva, `ref` malformado; o aluno dono e a coordenação | integração | 404 igual | | |
| repository no contexto da escola A com os ids da B; o ano anterior | integração | nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho | |

## Como testar

- Isolamento: `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem vínculo na turma; com vínculo
  encerrado…` (106) e `apps/api/src/atividade/contestacao/recusa.int.test.ts › o professor de outra escola, o de vínculo
  encerrado…` (436); id malformado: `apps/api/test/input-boundary-late-modules.int.test.ts`.
- Transferido: `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts:406`.
- Ordem embaralhada contra a de nome: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…` (127).
- Corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`), casando pela consulta da aplicação, sem `for update` no padrão (pergunta 10, item d).
- Montagem: `apps/api/test/atividade.fixture.ts` (`alunosComSessao` com 30 nomes, `encerrarAtividade`); o texto pela rota da 5.0.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Aprovar (8.0); `reabrir` (9.0: aqui, sem pendente depois da aprovação, só o `CONFLITO`); a tela (13.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
