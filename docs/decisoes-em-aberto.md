# Decisões em aberto

> Movidas do `CLAUDE.md` (X7, RF20). O `tools/processo/estado.ts` conta as linhas da tabela no resumo da
> sessão. Decisão fechada sai daqui e entra em `docs/decisoes.md`, pelo `/registrar-decisao`.

Para fechar uma, peça ao Orquestrador (`/seguir`): o Arquiteto conduz a descoberta com você e
registra a decisão.

Todas têm dono e momento. Nenhuma trava o F0.

| Decisão | Dono | Quando fecha |
|---|---|---|
| O provedor de e-mail de produção do convite e do "esqueci a senha": onde processa, o contrato e a entrada como suboperador (`docs/lgpd.md`) | Joaquim | antes do portão da F2c (`acesso-e-convites`); o Mailpit cobre o desenvolvimento |
| **Projetos** do professor, **anexo de documento na conversa** e **faltas** por aluno: pedidos do Gabriel que não existem em nenhuma fase (P05, P07, P08). O anexo esbarra na D5 e abre a porta para correção de discursiva por IA (D55); faltas não tem origem de dado nem linha na tabela da LGPD | Gabriel e Joaquim | `descobrir` de cada um, antes de entrar em qualquer PRD; fora do MVP de apresentação até lá |
| **Ranking de participação** (presença e entrega, com pódio), **Recursos** (enviar artefato à turma) e **Mural** da turma: pedidos do Gabriel que não existem em fase nenhuma. O ranking bate na proibição de placar e pódio do `docs/interface.md` 10.2 (D59) e chega perto de pontuação social (D57) (P26, P28) | Gabriel e Joaquim | `descobrir` de cada um; fora do MVP de apresentação até lá |
| As **oito ferramentas que a D67 não lista** — planejamento do período, projeto, plano de recuperação, mapa mental, roteiro de experimento, avaliação diagnóstica, proposta de redação e importar prova (P22). A regra e as categorias já estão na D74. O planejamento e o projeto dependem da grade e da semana do F2; o plano de recuperação, do F6. **Fora da F7** e das F7b a F7f, pelo corte de 16/12/2026 e os de 18/12 (`ROADMAP.md`): a que for aprovada vira spec própria ou entra numa fase depois delas | Gabriel propõe; Joaquim decide e estima | por `descobrir`, uma a uma, quando o Gabriel propuser; fora do piloto (D84), que não as inclui, e sem travar nenhuma das seis specs da F7 |
| **Provedor da VPS de produção** (região Brasil, snapshot e backup fora da VPS, borda; D82, D28, D62) | Joaquim | antes do PRD do F18 |
| Provedor de modelo principal e reserva | Joaquim | avaliação de `docs/avaliacao-de-modelos.md`, na F5c, antes do portão da primeira escola real (D37 revista em 23/11/2026) |
| Registro no INPI e do domínio `turmma.com` (o nome já está fechado, D54) | Gabriel | antes do material de venda e do piloto |
| Se o art. 24 do ECA Digital exige conta de responsável vinculada para aluno de até 16 anos — e, se exigir, se o portal da família sai da fase posterior | Joaquim e Gabriel, com advogado | **antes do PRD do F9**; o vínculo já nasce no modelo de dados do F1 (`docs/regulacao.md` 2.2) |
| Como os arts. 17 e 18 do ECA Digital (supervisão parental) se modulam pelo art. 39 no nosso caso | advogado | junto com o parecer do ECA Digital |
| Evidência independente de eficácia pedagógica: desenho da medição com a escola piloto | Gabriel e Joaquim | ao fechar o piloto (`docs/conformidade-mec.md` 12) |
| Sistemas de ensino das escolas-alvo, licença do material e primeiro adaptador | quem conduzir o piloto | nas entrevistas com escolas; até lá só upload de material com licença (D5, D22) |
| **Piloto (D84):** se a F13 mínima (motor de eventos e sino) entra antes do portal da família; como a conta de responsável é criada e verificada; quantas turmas e séries o piloto cobre; e o padrão do modo do Tutor em sala na política por turma | Joaquim | os dois primeiros no PRD da F19; o último no PRD da F9; as turmas e séries antes de abrir a escola |
| Valores das faixas de preço e teto de IA do pacote base | Gabriel e Joaquim | com a planilha de custo por pacote, validados no piloto (D50, D39) |
| Indicadores de desempenho do professor (quais, limiar, texto do alerta), os limiares dos sinais do Tutor e os 60% do alerta do Analista. Os de turma e aluno e os destaques da correção fecharam na D88 (23/11/2026). Tempo ocioso não entra (D69) | Joaquim e Gabriel | os do Tutor no PRD da F9; os de professor e o do Analista antes do PRD do F12 (D45, D46) |
| Imagens da ferramenta de apresentação: de onde vêm e com que licença (D67, D5) | Gabriel e Joaquim | antes do PRD da F7b (a apresentação, cortada da F7 em 16/12/2026) |
| Lista padrão de fontes aprovadas da busca do Tutor, por faixa etária, e o provedor de busca (D68) | Gabriel (lista) e Joaquim (provedor) | o provedor antes do PRD da F7c (a busca do professor, que vem antes); a lista antes do PRD do F9 |
| Se ligar a busca para aluno de até 16 anos sem conta de responsável vinculada conta como rebaixar a proteção (ECA Digital, art. 24, § 5º; D68) | advogado | junto com o parecer do ECA Digital, antes do PRD do F9 |
| Acompanhar a saída da aba fora de avaliação, com o aluno estudando em sala. Hoje não existe: bate na regra 70, item 7 (D70) | Joaquim e Gabriel, com advogado | na AIA de sinais; sem parecer, continua não existindo |
| **Aprovação de objetiva em lote (D33, D56)** diante da Resolução CNE/CP nº 1/2026: o Anexo II pede validação "individual, prévia e documentada" e veda a "validação em bloco" no resultado de alto risco com repercussão relevante. O lote com destaques abertos atende? A correção pela conta do gabarito é "automação convencional" (Anexo I, verbete 17), e não IA? O diagnóstico sem nota (D46) fica fora? | Joaquim, com advogado | antes do piloto e do PRD da F17 |
| **Tutor fora da sala do 6º ao 9º ano (D19)** diante do art. 23 da mesma resolução, que só admite IA generativa em atividade com mediação de profissional e veda o uso direto, autônomo, individual ou não supervisionado. Registro e resumo bastam? E em sala, o que conta como mediação? | Joaquim, com advogado | antes do PRD da F9 |
