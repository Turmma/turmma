# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-16 12:23:38 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | B1. Governança, estado com suspensão só da Turmma (§9, cenários §4). |
| 2026-12-16 12:23:45 | `llm-integrator` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | A conferência não cobre toda chamada que sai, e `passos` contado por `gasto.tentativas` subconta. Seções §5.1 e §5.3, contra… |
| 2026-12-16 12:24:38 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | A promessa "a escola vê Turmma, nunca o apelido" não tem leitor nem teste. |
| 2026-12-16 12:24:50 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §6, segundo item, e `cenarios.md` §1 (RF3, linha 25) e §2 (linha 52). O teste de isolamento do gasto anterior não tem como ser montado como está… |
| 2026-12-16 12:24:56 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Classificação parada no limite (PRD §7, linha 1; Tech Spec §5, passo 4). Nenhum cenário confere que a seção fica sem classificação e que `falhas_seguidas` sobe… |
| 2026-12-16 12:26:36 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | Seção 5, passo 2 da suspensão ("Todo leitor de hoje passa a ver as duas sem mudar de chamada"): a afirmação é falsa. Dois leitores leem `suspensao_de_funcao`… |
| 2026-12-16 12:26:42 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | techspec §5 "Limite", passos 1 e 3, e o RF4: a conferência não pega toda chamada que sai. |
| 2026-12-16 12:31:53 | `frontend-reviewer` | 2ª | APROVADO | `revisao-spec` | §9 e cenarios §5: nomear os estados carregando, vazio e erro da aba Funções, da lista de escolas (busca sem resultado: convidar a limpar o filtro) e do detalhe… |
| 2026-12-16 12:32:15 | `llm-integrator` | 2ª | APROVADO | `revisao-spec` | TechSpec §5, Suspensão, 1 e 2: "retomar em todas" não diz se audita uma linha por escola, como o suspender. A tarefa deve fixar a simetria, e o RF13 deve… |
| 2026-12-16 12:32:51 | `tenancy-guardian` | 2ª | APROVADO | `revisao-spec` | A cerca está contraditória (cenarios.md:77, techspec §3 l. 31-33). O texto diz que só o `SuspensaoRepository` lê `suspensao_pela_turmma`. Mas o… |
| 2026-12-16 12:32:51 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | Tech Spec §5, Suspensão, 5: fazer o listDaEscola devolver já pela autorParaAEscola (ou trocar RegistroAuditado.autorOperador por autor), em vez de depender só… |
| 2026-12-16 12:33:45 | `conformidade-reviewer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §9 ("Textos desmentidos" e "Professor") e cenários §2 (RF12 e RF14, tela): a fala ao professor continua dizendo que a coordenação suspendeu quando… |
| 2026-12-16 12:33:48 | `infra-guardian` | 2ª | REPROVADO | `revisao-spec` | `tasks/prd-agentes/techspec.md:72` (§5 Limite, passo 3): o corte vira chamada fantasma. |
| 2026-12-16 12:34:17 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §5, Limite, 3, e cenarios §1, RF2: a contagem de passos por `gasto.chamadas.length` não tem cenário que a prove. É cláusula nova, exigida pelo… |
| 2026-12-16 12:36:32 | `conformidade-reviewer` | 3ª | REPROVADO | `revisao-spec` | techspec.md §9 ("Textos desmentidos") e cenarios.md §2 (RF11, textos): a lista para em quatro arquivos e deixa de fora: |
| 2026-12-16 12:37:29 | `infra-guardian` | 3ª | APROVADO | `revisao-spec` | §5 Limite 3, vaga a devolver no degrau do 429. O texto deveria dizer qual vaga volta: a do menor. A do principal fica com a estimativa, porque o 429 dele saiu.… |
| 2026-12-16 12:38:50 | `test-engineer` | 3ª | REPROVADO | `revisao-spec` | O gasto anterior lido do banco não tem cenário que o prove. `techspec.md:68-70` manda somar `tentativas` (a linha sem chamada vale 0) e `custo_micros`. |
| 2026-12-16 12:40:35 | `test-engineer` | 4ª | APROVADO | `revisao-spec` | cenarios.md:68. O gatilho lança para toda a entidade `suspensao_pela_turmma`, então quebra já no primeiro insert de auditoria. Com isso sobrevive um commit… |
| 2026-12-16 12:40:38 | `conformidade-reviewer` | 4ª | APROVADO | `revisao-spec` | Docblocks fora da guarda. Três textos falam da suspensão como se fosse sempre da coordenação e ficam fora tanto da guarda quanto da lista da §9: |
