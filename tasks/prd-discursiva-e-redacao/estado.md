# Estado da execução — discursiva-e-redacao

## Agora
- **Espero:** o `RELATÓRIO` do `Implementador` (L1, tarefa 11.0, partida às 00:50, 1ª tentativa, com a resposta (a) da parada de 21:08 na observação) e o do `Implementador 2` (L2, tarefa 7.0, grande, 1ª tentativa, partida às 03:36). Parada aberta: a de 03:36 (linha `Para o Joaquim:` da 6.0), que não segura a 7.0.
- **Devo ainda:** no fechamento, levar ao Joaquim o pedido do infra-guardian: uma tarefa com data para `AnalistaRepository.acertosPorRecorte` (34,6 s com a escola fora da estatística; prazo de 2 s), antes do cenário de carga. Já está no TODO. No fechamento, levar ao `TODO.md` o que o relatório da 5.0 disse e não está escrito em lugar nenhum: texto com byte NUL (`\u0000`) no `PUT` da discursiva e da redação dá 500, porque o Postgres recusa o NUL em `text`; tratar na entrada (400 tipado ou tirar o NUL), com teste (dono: Implementador; regra 80, nenhuma resposta de prova se perde). A corrida de registro da carga em redação (a da 5.0 foi ensaio, com a máquina em uso; WAL 179 MB contra 205 MB) já está no TODO, dono Orquestrador. No fechamento, levar ao `TODO.md` (dono Arquiteto) o que o relatório da 6.0 disse: `docs/mvp-rapido.md:149` define `em_branco` como "nenhuma questão respondida", curto para a atividade com discursiva (a 6.0: em branco só com as objetivas e todas as discursivas em branco). Ler a esteira de `2d975e9`.
- **Base:** `spec/discursiva-e-redacao` em `2d975e9a` (encontro da 6.0; antes `cdb6d7ee`, encontro da 5.0; antes `3e99d2e7`, encontro da 3.0; `124fc900`, encontro da 4.0; `b9cfd5bc`, encontro da 2.0; `8a07cf7f`, encontro da M3; `99cb1832`, encontro da 1.0; `b12effec`, encontro da M2; `0669b3e3`, decisão do Joaquim: sem corte, 15 tarefas; encontro da M1 `21e229d9`; tarefas `c3317b36`; PRD `305e326a`, Tech Spec `1698bdf4`, revisão da spec `363e1251`)

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| correção M1 `2026-12-05-infra-guardian-escola-fora-da-estatistica` (L1) | `bdf2b037` | Sonnet | 2 (revisor-geral, test-engineer); 1 dos guardiões | da retro da F6e; encontro em `21e229d9` às 18:28; esteira rodando em `c3317b3` |
| correção M2 `2026-12-05-acertos-com-estatistica-velha` (L2) | `55ecb85b` | Sonnet | 2 (os seis revisores aprovaram na 2ª) | da retro da F6e; 44–55 s → 96–151 ms; encontro em `b12effec`; abriu no TODO o `DesempenhoRepository` (58 s), dono Orquestrador |
| 1.0 (L1) | `69b69f43` | Sonnet | 2 (test-engineer e revisor-geral aprovaram na 2ª; os quatro guardiões na 1ª) | encontro em `99cb1832` às 20:20; esteira verde em `b12effe`; `Para o Joaquim:` virou a parada de 20:20 |
| correção M3 `2026-12-05-desempenho-com-estatistica-velha` (L2) | `aa5d9d36` | Sonnet | 2 (os seis revisores aprovaram na 2ª) | `DesempenhoRepository.acertosPorAlunoEHabilidade`: rota 27,8 s → 210–225 ms; encontro em `8a07cf7f` às 20:35; no TODO, o `AnalistaRepository.acertosPorRecorte` (34,6 s) |
| 2.0 (L1) | `8479d9cf` | Sonnet | 2 (os sete revisores aprovaram na 2ª) | encontro em `b9cfd5bc` às 21:05; esteira verde em `8a07cf7`; `Para o Joaquim:` virou a parada de 21:08 |
| 4.0 (L2) | `fe2ed268` | Sonnet | 2 (test-engineer e revisor-geral aprovaram na 2ª; os quatro guardiões na 1ª) | encontro em `124fc900` às 23:20; esteira verde em `b9cfd5b` |
| 3.0 (L1) | `824b35cb` | Sonnet | 2 (infra-guardian reprovou na 1ª e aprovou na 2ª; os outros cinco aprovaram nas duas) | portão caiu no teste da câmera, fora da tarefa: correção `teste-camera-aba-escondida` (`aba50d77`, sete revisores na 1ª–2ª) na L1 antes da retomada; encontro em `3e99d2e7` às 00:39; esteira verde em `124fc90`; TODO ganhou 13 linhas da 3.0 |
| 5.0 (L2) | `28dca0e8` | Sonnet | 2 (os seis revisores aprovaram na 2ª) | encontro em `cdb6d7ee` às 02:04; esteira verde em `3e99d2e`; `Para o Joaquim:` sem decisão: a carga em redação (11 min, verde) foi ensaio, com a máquina em uso, e a corrida de registro já está no TODO (dono Orquestrador); o byte NUL que dá 500 vai ao TODO no fechamento ("Devo ainda") |
| 6.0 (L2) | `3d8a76fe` | Sonnet | 2 (os seis revisores aprovaram na 2ª) | encontro em `2d975e9a` às 03:34; esteira de `cdb6d7e` não lida (rodando em `2d975e9`); `Para o Joaquim:` virou a parada de 03:36; sem lote (função suspensa) `GET :id/correcao` dá 404 e as pendentes só saem pelo repository, como a Tech Spec §4 desenha |

## Esperando o Joaquim
### 06/12 03:36 — F6c, linha `Para o Joaquim:` do relatório da 6.0
Decisão: o bloco `volta-da-f6c` que a 6.0 pôs no `docs/runbook.md` fica como está, valendo só com dado sintético e substituído antes da primeira escola real (pela tolerância ou pelo pouso, a resposta (b) de 05/12 20:20), ou sai do runbook agora?
Contexto: `TODO.md:5582` (dono Joaquim): os revisores da 6.0 apontaram que o bloco não recusa escola real por código, apaga aprovação humana e lê a tabela inteira; `docs/runbook.md`, "Voltar o código depois da F6c".
Opções: (a) confirmar: o bloco fica, só para dado sintético, e a linha do TODO segue com você até o preparo do piloto | (b) tirar o bloco agora; volta de código da F6c só pelo pouso, e vira correção na linha
Recomendo: (a): é a consequência da sua resposta (b) de 05/12; nada roda com escola real antes do piloto de 2027, e o próprio runbook já diz que o bloco é provisório.
Seguiu: a 7.0 (L2, leitura e correção às cegas): não toca o runbook nem a volta de código, e nenhuma opção muda o que ela entrega. A 11.0 (L1) segue correndo.
### 05/12 21:08 — F6c, linha `Para o Joaquim:` do relatório da 2.0 — RESPONDIDA (a)
Decisão: as adaptações `linguagem_direta`, `enunciado_simplificado` e `leitura_de_apoio` ficam sem alcançar o texto da discursiva e da redação (a versão adaptada as copia como estão, e a tela avisa antes de aprovar), ou devem reescrever também o enunciado delas?
Contexto: `TODO.md`, item da 2.0 do `llm-integrator` sobre essas três adaptações (dono da confirmação: Joaquim; da tela: tarefa 11.0); Tech Spec §7b, a adaptação copia as discursivas sob a trava, sem o modelo.
Opções: (a) confirmar como está: a adaptação não alcança a discursiva, e a 11.0 diz isso na tela antes de aprovar | (b) a adaptação reescreve também o enunciado da discursiva, o que muda o desenho da 2.0 e vira tarefa nova pelo Arquiteto
Recomendo: (a): mantém a F6c sem modelo no caminho da discursiva; reescrever o enunciado escrito pelo professor pode entrar depois, com AIA da adaptação revista.
Seguiram: a 3.0 (L1, PDF) e a 4.0 (L2, aplicar e prova): nenhuma toca a adaptação; o PDF escreve as discursivas que estiverem gravadas, nas duas opções. Depende dela a 11.0 (tela), que espera a 4.0.
Resposta: (a), o Joaquim, em 06/12 às 00:50: a adaptação não alcança a discursiva nem a redação; a 11.0 diz isso na tela antes de aprovar. Nada muda no desenho.
### 05/12 20:20 — F6c, linha `Para o Joaquim:` do relatório da 1.0 — RESPONDIDA (b)
Decisão: antes da primeira escola real, a volta de código da F6c ganha tolerância (o código anterior lendo `discursivas` e a correção com `total = 0`) ou fica presa ao pouso; e os `VALIDATE` da `0075` vão para uma migration à parte ou para um passo fora da transação no `migrar`?
Contexto: `TODO.md`, "Da discursiva-e-redacao, tarefa 1.0, fora dela", primeiro item (dono Joaquim); Tech Spec 7c, "Migration e volta". Hoje, só com dado sintético, a volta apaga antes as atividades com discursiva (runbook, 6.0); o preenchimento e os `VALIDATE` seguram `ACCESS EXCLUSIVE` em `atividade_aplicada` e `correcao` até o commit da migration.
Opções: (a) decidir agora e virar tarefa da F6c | (b) deixar no TODO, com dono Joaquim, para o preparo do piloto
Recomendo: (b): nada roda com escola real antes do piloto de 2027, e o remédio é de infra do deploy, não do desenho da F6c.
Seguiu: a 2.0 (L1), contratos e rotas de escrita da discursiva; a 2.0 não toca a migration `0075`, o `migrar` nem a volta de código, e nenhuma das opções muda o que ela entrega.
Resposta: (b), o Joaquim, às 20:25: fica no `TODO.md`, com dono Joaquim, para o preparo do piloto; nada muda na F6c.
## O que falhou
## O que decidi sem perguntar
- 05/12 18:35: a 1.0 partiu antes das 18:53 do aviso, porque o Joaquim já respondeu à lista (sem corte, `0669b3e3`); a janela de objeção era para essa palavra.
- 1.0: divergência de desenho (arquivo do titular × 10.4; guarda D55 × `mostrar_rubrica`) triada pelo Arquiteto como detalhe: a 1.0 leva a leitura das duas tabelas no arquivo do titular e a 10.4 vira conferência; `mostrar_rubrica` aceita pelo nome, boolean, só em `atividade_aplicada`. Retomada sem reiniciar o Implementador (estava ocioso, com o contexto da leitura).
- 05/12 19:12: a L2 ficou ociosa com tudo preso à 1.0, e pus nela a correção do `DesempenhoRepository` (58 s contra o prazo de 2 s, "antes do piloto", dono Orquestrador), com o item do test-engineer sobre a `AtencaoRepository.acertos`; as três leituras não medidas ficam só medidas, sem reescrita.
- 05/12 23:28: DIVERGÊNCIA de portão na 3.0 (L1): `LeituraDeFolhas.test.tsx:259`, "a câmera que chega com a aba escondida é solta na hora", 1 falha em 12440 com carga 12,7 (passa isolado). Fora da tarefa: correção `teste-camera-aba-escondida` na L1, Implementador reiniciado, antes de retomar a 3.0; o teste não pode depender da carga. Guardiões: test-engineer, revisor-geral, frontend-reviewer, privacy-guardian (câmera, D89).
