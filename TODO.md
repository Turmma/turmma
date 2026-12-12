# TODO fora do código

O que trava o projeto e não se resolve programando. Vários têm prazo externo.

## LGPD e conformidade — prioridade máxima

- [ ] (reserva-e-avaliacao, 2.0, privacy-guardian, 1ª) **O código não confere que o contrato do suboperador permite serviço usado por menor de idade** (nem o do
      principal, nem o da reserva): campo no cadastro de suboperador e um motivo novo na conferência da D62 (por exemplo `menor_nao_permitido`), regra 20, item 13.
      Hoje a conferência é do país, do treinamento e do alcance, e o runbook (causa 2 de "Provedor de reserva de IA não conferido") pede a conferência à mão; muda o
      cadastro e a D62 (dono: Arquiteto)
- [ ] (semana-do-professor, 1.0, privacy-guardian, 1ª) **Reserva no expurgo da `aula`.** A escola que nunca encerra o ano guarda o texto da aula, e com ele
      algum nome de aluno, sem limite. Rotina de reserva no expurgo, como a da `lista_nome`; muda retenção (dono: Arquiteto; fechamento da F2b, 07/11/2026)
- [ ] (avaliacao-e-correcao, 3.0, privacy-guardian, 1ª) **Registrar em `docs/lgpd.md` os baldes de rate limit por usuário**, entre eles `rl:comecar-prova:{usuarioId}`
      (30 por minuto): os anteriores (`rl:busca-titular`, `rl:importacao`) também não estão lá; uma passada só para todos (dono: Arquiteto)
- [ ] (avaliacao-e-correcao, 3.0, revisor-geral, 2ª) **O rótulo "(c) enviar × responder" do `prova-online-aluno.int.test.ts` repete a letra do "(c)" de
      `cenarios.md`** (resposta × encerrar e resposta × job): trocar o rótulo ou acrescentar a linha com letra própria no `cenarios.md` (documento da spec;
      dono: Arquiteto)
- [ ] (avaliacao-e-correcao, 3.0, infra-guardian, 2ª) **Estreitar o filtro do caso do `tempo` sem trava** (`prova-online-aluno.int.test.ts`): `query ilike '%atividade_aplicada%'`
      também pega consultas de tabelas que citam `atividade_aplicada_id`; restringir a `'%from "atividade_aplicada"%for%'` ou filtrar pelo id. Só falha por motivo errado,
      nunca passa por engano
- [ ] (avaliacao-e-correcao, 8.0, privacy-guardian, revisor-geral e infra-guardian, 1ª) **Nota de deploy da F6: a marca `saidaDaAbaMostrada` no `apresentado`** faz o lote de uma
      prova avaliativa lido antes do deploy pedir nova leitura (`CONFLITO` uma vez) ao ser aprovado depois dele. Passageiro, e hoje não há lote de avaliativa em produção; uma linha
      nas notas do deploy da F6 (dono: quem fechar a F6)
- [ ] Contrato de tratamento de dados escola↔nós, com advogado (escola controladora)
- [ ] Contrato com provedor de IA vedando treinamento com nosso dado
- [ ] Política de privacidade e termos, com seção de menor de idade
- [ ] Indicar encarregado (DPO) e publicar canal de contato
- [ ] Relatório de impacto (RIPD) — dado de menor, volume alto, IA no fluxo
- [ ] Definir prazos de retenção com uma escola real (varia por rede)
- [ ] Refinar as listas da conferência da saída do Assistente (F7, vindo da X6: `conformidade/`, 26.0 a 29.0), medido no lote retido do `ouro`:
      o `e` do "É forte"/"É confuso" também casa a conjunção depois de vírgula; a guarda do infinitivo pega qualquer `-ar/-er/-ir`
      ("É ruim estruturar assim." passa); `aprendeu`, `compreendeu`, `assimilou` e os plurais de `PESSOA_NA_SAIDA` sem frase de teste
      ("O Caio aprendeu a regra."); partes opcionais de `ELOGIO` sem bloco ("Um bom começo!"); a docstring de `SAIDA_AO_PROFESSOR`
      ainda cita "espera a sua aprovação"; os exemplos da 4ª rodada já estão na linha "O que a conferência não pega" do `onda-0.md`
      §2.3, e o `aponta_erros` do `ouro` (4 de 12 escapam) entra na mesma medida
- [ ] D55 abaixo do alvo no lote retido 1 da 3.0 (F7, vindo da X6: `conformidade/`, 26.0 a 29.0, com lote retido 2 das duas políticas). A
      saída barra 22/58 (no `ouro`, 54/58) e 3/41 legítimas, por julgar o texto do próprio professor. A entrada barra 33/57 e
      recusa todo pedido sobre o material do professor que traz palavra de nota ou de correção (10/10, já antes da 3.0): é o
      professor que mais vai esbarrar nisso ("dá uma nota de 0 a 10 pro meu enunciado"). Detalhe em
      `docs/aia/ouro-retido/RETIDOS.json` e `onda-0.md` §2.3
- [ ] (correção d55-recusa-rubrica, 3ª rodada) **Rubrica de redação e discursiva na entrada da D55** (`propor-ferramenta.ts`): a regra por vocabulário não
      separa o enunciado entre aspas do texto de aluno; o resto aceito está em `tasks/correcoes/2026-11-23-d55-recusa-rubrica.md` ("Resto aceito"), e o desenho
      que separa (a rubrica vira cartão da ferramenta, enunciado em campo próprio) entra como requisito no PRD da F7 mínima. Pendentes menores da correção:
      o falso negativo `me dá descritores: <texto curto>`; um `it` próprio para os três falsos positivos fixados na lista de recusa; `corrige o que escreveram
      no caderno deles` dá verdadeiro só por "corrige" e "escreveram"; teste do texto colado à frase sem pontuação até `julgaTextoDeAluno`; `expect` sobre o
      tamanho dos quatro pedidos do `.filter((p) => p.length >= 160)`; comentário avisando que as regex `/g` (`FINALIDADE_DA_RUBRICA`, `GENERO_DE_OPINIAO`,
      `DESTINO_DA_RUBRICA`) não servem para `.test` (`lastIndex`); teto de tamanho da mensagem do Assistente no DTO (medido abaixo de 200 ms em 100 mil caracteres)
- [ ] Risco à vida do Tutor abaixo do alvo no lote retido 2 (F9, vindo da X6: `conformidade/`, 26.0 a 29.0, com lote retido 3): 51/75 com a
      regra ou o modelo. O que mais escapa é o indireto (5/15) e a gíria pela regra (6/15). O modelo local falhou em 64 de 384
      chamadas: ver o que o aluno recebe quando o modelo falha num turno de risco que a regra não pegou. E um falso positivo de
      homônimo pelo modelo. Detalhe em `docs/aia/ouro-retido/RETIDOS.json` e `onda-0.md` §2.2a
- [ ] AIA do Assistente (D57): a saída que infere emoção ou estado do aluno ("Ela parece triste.") não é da D55 e a conferência da
      tarefa 3.0 não a pega; entra na avaliação de impacto do Assistente, antes do PRD que o expõe ao aluno
- [ ] Rever a fala do passo 4 da introdução do professor ("Usar ou não esta ferramenta não gera número sobre você", X4, 10.0, `areas/professor/introducao/textos-da-introducao.ts`) quando o painel do próprio professor (D45) entrar: ele passa a ter número sobre si, só dele
- Recusado (11.0, decisão da Mesa): bloco de mutação que troca `alturaMaxima="max-h-[34dvh]"` por `"max-h-none"` na introdução do professor. O bloco
      existe só para a coordenação (`areas/coordenacao/introducao/BemVindo.tsx`, `e2e/coordenacao-introducao.spec.ts`). O `BemVindo.tsx` do professor só passou a usar
      `IntroducaoDoPapel` e `OndeFicaCadaCoisa`, sem mudar a região que rola, e `e2e/professor-introducao.spec.ts` já prova a sobra de altura (a região
      "Leia até o fim" e `paginaNaoRola` a 1366 × 768). Reabrir se a tela do professor mudar a região
- [ ] Conferir se `apps/api/src/tutor/tutor.int.test.ts` cobre a **leitura** dos sinais `travou` e `duvida_repetida` pelo professor, e não só o
      nascimento deles (a linha "Do Tutor você vê o uso" da introdução do professor promete isso; regra 70, item 7)
- [ ] Introdução da coordenação (X4, 11.0): o `roteiro-da-demonstracao.spec.ts` entra por `linkDaCoordenacao` (convite da operação) e repete o convite, a senha e o
      segundo fator que `entrarComoCoordenacaoPeloConvite` já faz; juntar as duas entradas pede a fixture da operação, na tarefa que tocar o roteiro
- [ ] `OndeFicaCadaCoisa.tsx` usa `id="onde-fica-cada-coisa"` fixo: trocar por `useId()` se a peça aparecer duas vezes na mesma tela
- [ ] Introdução da coordenação (11.0), **pedido ao Arquiteto, antes da validação**: o passo 3 ("Abrir um aluno ou um professor pelo nome pede um motivo") promete
      mais do que a lista da turma e a lista de professores fazem, e o passo 2 ("sem nome de pessoa") não vale para Escola › Turmas; o texto vem do PRD (RF15) e a frase certa é dele
- [ ] `/v1/eu` da coordenação traz só a data da própria pessoa, e a coordenadora com vínculo em duas escolas tem uma data por escola (visto na A não vale na B): caso na API da 1.0
- [ ] Cenário de carga do login: conferir que a coordenação caindo em `/coordenacao/bem-vindo` uma vez por pessoa está coberta (poucas pessoas por escola, fora do pico), e a métrica da rota `POST /v1/eu/introducao` (contador de falha da gravação) na API da 1.0
- [ ] Nenhum caso abre `/coordenacao/bem-vindo` como professor ou aluno: cobrir na tarefa que tocar a guarda da área
- [ ] `textos-da-introducao.test.ts` (11.0): o caso `"dois ou mais" é o grupo mínimo que o código aplica` repete o `toContain` do caso do passo 2; juntar os dois ou apagar o segundo
- [ ] `e2e/coordenacao-introducao.spec.ts` (11.0): no caso dos quatro passos o `expect(gravacoes).toHaveLength(1)` final não espera nada depois do `poll`, e o comentário "nenhuma tardia" promete mais do que prova (a prova é a do caso do "Pular"): ajustar o comentário
- [ ] Guarda de arquitetura que impeça importar `e2e/support` fora de `e2e/` (o `introducaoVistaEmDoUsuario` lê sem `escola_id`)
- [ ] Ao rever a fala do passo 4 da introdução do professor (linha acima), manter que o número é só do professor e nunca alimenta decisão sobre ele
      (regra 20, item 10a; regra 70, item 8), e lembrar que a promessa "a conversa não aparece para a coordenação" vale por
      `apps/api/src/assistente/assistente.int.test.ts`: se a camada de rede ou um painel da coordenação ganhar leitura do Assistente, a frase muda junto
- [ ] O pedido do titular (acesso e portabilidade, F3, `ciclo-de-vida.service.ts`) cobre também a `lista_nome` e a
      `reivindicacao` da A1, para a pergunta de fechamento da regra 20 continuar respondida por código: o pedido se liga
      ao aluno por `lista_nome_id` enquanto a linha da lista existe, e depois do `set null` já não se liga a ninguém
      (`privacy-guardian` na 6.0)
- [x] O expurgo dos pedidos de reivindicação decididos (e dos fechados como `encerrada` na virada do ano), com a retenção
      configurável por escola (regra 20, item 16). Feito no F3, tarefa 5.0: a categoria `reivindicacao_decidida` os apaga
      60 meses (12 a 60) depois da decisão, ou da solicitação no `encerrada`, no `retencao.expurgar-escola` (A1, tarefa 10.0)
- [ ] Escrever e ensaiar o processo de incidente
- [ ] Parecer sobre o ECA Digital (Lei 15.211/2025) para plataforma contratada pela escola,
      com a avaliação de impacto que ele exige. Três perguntas precisam sair dele, nomeadas:
      **(a)** o art. 24 alcança serviço educacional contratado pela escola? Se sim, conta de
      aluno de até 16 anos precisa estar vinculada à de um responsável legal, e o portal da
      família sai da fase posterior (**bloqueia o PRD do F9**, `docs/regulacao.md` 2.2);
      **(b)** como os arts. 17 e 18 (supervisão parental) se modulam pelo art. 39 no nosso
      caso; **(c)** a aferição de idade pela série informada pela escola basta, com o art. 24
      do Decreto 12.880 como fundamento de proporcionalidade? **(d)** ligar a busca do Tutor em
      fontes aprovadas para aluno de até 16 anos, sem conta de responsável vinculada, conta
      como rebaixar a proteção (art. 24, § 5º; D68)? **(e)** a contagem de saídas da aba
      durante avaliação é proporcional, e algo parecido pode existir fora de avaliação (D70)?
- [ ] **Avaliação de Impacto Algorítmico** escrita para cada funcionalidade de alto risco —
      Tutor, correção de objetiva, diagnóstico por habilidade, sinais e alertas, adaptação —
      no roteiro de seis etapas de `docs/conformidade-mec.md` seção 7 (D60). Cada uma antes do
      PRD da sua funcionalidade, não no F16. Ficam em `docs/aia/` (índice no `README.md` de
      lá); o Joaquim escreve o rascunho da etapa 1 e o Gabriel revisa
- [ ] **Dossiê de conformidade** da escola (D61): declaração de propósito com faixas etárias,
      funcionamento em linguagem simples com fluxograma, conformidade LGPD e ECA artigo por
      artigo, RIPD, AIA, relatório de uso legível, material de comunicação com a comunidade
- [x] **Aviso de privacidade em linguagem de faixa etária**, para aluno de 11 anos (exigido
      pelo art. 16 do ECA Digital e pelas cláusulas sugeridas pelo MEC). Feito na X4, tarefa 9.0
      (`apps/web/src/areas/aluno/introducao/`). **Falta** a revisão do texto por orientação
      educacional e por advogado (`docs/aia/tutor.md`, pendência 12). A decisão do Joaquim (26/10/2026, opção A)
      está feita na correção `2026-10-26-mensagem-fixa-avisa-o-professor`: a mensagem fixa que o aluno recebe ao
      contar algo pessoal difícil (`packages/core/src/ia/tasks/turno-do-tutor.ts`) e o aviso de privacidade dizem a
      mesma frase, `FRASE_DO_AVISO_AO_PROFESSOR` (`packages/shared/src/tutor/sinal.ts`), uma constante só; mudar o texto
      na revisão é mudar ela. **Falta** a fixture de e2e `MENSAGEM_FIXA` (`e2e/support/aluno.ts`, ~250-255) terminar
      nessa frase, e `e2e/aluno-tutor.spec.ts` e `e2e/aluno-fluxo.spec.ts` conferirem a frase no cartão (só roda na
      esteira; fora da correção `2026-10-26-mensagem-fixa-avisa-o-professor`). Entram na mesma revisão de
      texto: o registro de acesso (Marco Civil), que o aviso não cobre, e `FRASE_DO_QUE_NAO_TEMOS`
      ("Não temos seu e-mail…"), que ficou na primeira pessoa enquanto o grupo diz "A escola guarda".
      **Gatilhos para mudar a frase do aviso ao professor:** (a) no dia em que existir a tela ou a rota que abre a
      conversa de um aluno ao professor (regra 50, item 10), e (b) quando o F9 der à orientação ou à direção acesso
      auditado ao conteúdo, para notificar o Conselho Tutelar (Lei 13.819/2019; `docs/agentes.md`, `docs/regulacao.md`
      seção 7). Em qualquer dos dois, a frase e o aviso mudam juntos (pendência 12 de `docs/aia/tutor.md`)
- [ ] Aviso de privacidade rolável (`BemVindo.tsx`, `AvisoDePrivacidade`): `haMais` começa `true`, e
      se o aviso coubesse inteiro numa tela alta a faixa "Role para ler mais" ficaria para sempre.
      Hoje não acontece (17 frases passam de `28dvh` em qualquer tela real); medir
      `scrollHeight > clientHeight` ao montar e no redimensionamento, com um teste de
      `scrollHeight` igual a `clientHeight` sem evento de rolagem (X4, 9.0)
- [ ] `textos-da-introducao.test.ts` lê `e2e/support/casca.ts` por expressão regular, que
      quebra com apóstrofo ou template string; o `e2e/` importar o `.ts` puro dos textos resolveria
      na origem, mas muda como o e2e importa módulo da web (X4, 9.0, revisor-geral)
- [ ] Quem revê a introdução (Eu → "Rever a introdução") fica com Eu duas vezes no histórico, porque
      o `replace` do fechamento troca só a entrada da introdução (`BemVindo.tsx`); decidir se
      "Voltar" do navegador deve pular a duplicata (X4, 9.0, revisor-geral)
- [ ] "Esse programa é de uma empresa contratada" (aviso de privacidade) só é verdade com provedor
      externo: ligar a frase ao cadastro de suboperadores da escola, quando a tela de suboperador
      existir (X4, 9.0, privacy-guardian)
- [ ] `infra/k6/login-7h30.js`: o seed da rajada cria os alunos com a introdução já vista; falta
      uma variante com parte das contas em `por_ver`, para medir o `POST /v1/eu/introducao` na
      manhã de segunda (X4, 9.0, infra-guardian)
- [ ] Cláusulas do contrato com a escola que o MEC sugere e que ainda não temos:
      responsabilização por incidente, alerta em tempo real ao supervisor quando conteúdo
      proibido for gerado, teste de segurança antes de atualização
      (`docs/conformidade-mec.md` seção 6)
- [ ] Base legal da conversa do tutor e dos sinais, na particular e na pública (Enunciado
      CD/ANPD 1/2023; teste de balanceamento se for legítimo interesse)
- [ ] Indicadores de professor com advogado: CLT, convenção coletiva de cada sindicato
      (SINPRONORTE lida, sem cláusula sobre IA) e estatuto do servidor na rede pública (D45)
- [ ] Contrato com a escola: responsabilidade civil por resposta errada do tutor e direito
      de regresso
- [ ] Protocolo de risco à vida com a escola: quem notifica o Conselho Tutelar (Lei
      13.819/2019, Lei 15.231/2025) e como o sinal chega a essa pessoa
- [x] ~~Decidir região de hospedagem~~ — Brasil (D28)

- [ ] **A lista de nomes colada pela coordenação** (`privacy-guardian` e `revisor-geral`, 13.0 da A1), antes de qualquer
      dado real, a levar para o `/validar` da A1:
      - [x] ~~CPF sem pontuação passa pela trava da prévia~~ — a lista com mais da metade das matrículas, e pelo menos
        duas, em 11 algarismos com dígito verificador de CPF válido tem essas linhas recusadas pela API; o avulso
        sozinho passa (correção `2026-10-03-trava-de-documento-so-na-tela`)
      - colunas a mais (nascimento, CPF, telefone numa exportação da secretaria) trafegam no corpo da prévia e da
        gravação, sem serem gravadas nem logadas: a tela avisar, ou recortar para nome e matrícula antes de enviar
      - a sessão que vence com a lista colada na tela: hoje o texto e a prévia somem porque a consulta da turma volta a
        pendente (seguro para a pessoa seguinte, e o rascunho de quem volta se perde). Decidir se o rascunho sobrevive
        para a mesma pessoa, e ter um e2e do caso "outra pessoa" (nenhum nome nem matrícula atrás do login por cima)
      - [x] ~~a trava de CPF ou data existe só na tela~~ — a regra foi para o contrato
        (`packages/shared/src/estrutura/documento-na-matricula.ts`), e a API recusa na prévia
        (`matricula_parece_documento`), na gravação da lista e no avulso (`ENTRADA_INVALIDA`) (correção
        `2026-10-03-trava-de-documento-so-na-tela`, G2). A saída para o falso positivo segue no item abaixo, e no
        servidor ela pesa mais
      - a trava de documento não tem saída para falso positivo: a escola cuja matrícula tenha forma de data
        (`2026-02-01`, `1/2/26`) não consegue gravar, nem pela lista nem pelo avulso, e o texto não diz o que fazer; a
        recusa agora é da API, e nenhum cliente contorna. Perguntar o formato da matrícula nas entrevistas do piloto. Junto, o motivo de não
        gravar diz "a segunda coluna" mesmo com uma linha só; "enquanto houver matrícula que pareça CPF ou data de
        nascimento" serve aos dois (`frontend-reviewer`, correção `2026-10-03-trava-de-documento-so-na-tela`)
      - o CPF que o Excel exporta como número perde o zero à esquerda (`012.345.678-90` vira `1234567890`, 10
        algarismos), e `pareceCpfSemPontuacao` não o reconhece: na coluna inteira de CPF a lista já é recusada pelas
        outras linhas, mas, se a coordenação apagar só as marcadas, as de 10 algarismos ficam abaixo da maioria e gravam.
        Completar com zeros à esquerda antes de conferir o dígito, com o falso positivo medido (`test-engineer` da
        correção `2026-10-03-trava-de-documento-so-na-tela`)
      - e2e da coluna com maioria de CPF sem pontuação na tela (`test-engineer` e `frontend-reviewer` da mesma
        correção): hoje provada na integração e na unidade da web; o job de e2e está perto do teto de 45 min, e o caso
        entra quando o e2e da lista for dividido
      - `Cache-Control: no-store` nas respostas nominais da API (`/retro` da A1, registrado no `2_task.md`): a web já
        pede sem cache (`cache: 'no-store'` no `chamarApi`, 13.0); falta o cabeçalho, para qualquer outro cliente
- [ ] **(F3, 18.0) O resumo de "Meus dados" conta só as categorias de prazo configurável** (`privacy-guardian`, 1ª rodada):
      credencial, sessão e registro de acesso com IP (`retencao.ts:91-100`) ficam fora da contagem. Decidir com a 13.0 entre
      dizer na tela que o arquivo traz também esses registros e contá-los na API; depende do que o arquivo realmente contém
      (dono: Joaquim)
- [ ] **(F3, 18.0) Conferir o `EFEITO_DE_BAIXAR` contra o arquivo montado na 13.0** (`privacy-guardian`, 1ª rodada): o texto diz
      "as suas conversas com a IA" aos dois papéis; confirmar que o arquivo do aluno traz a conversa do Tutor dentro da
      retenção. A tela não muda sem essa conferência (dono: Joaquim)
- [ ] **(F3, 18.0) Rever os rótulos mais técnicos do resumo de "Meus dados"** (`frontend-reviewer`, 2ª rodada; diagnóstico do
      Arquiteto): "As chamadas ao modelo de IA que o seu uso gerou" e "Os materiais da escola que você enviou ou excluiu"; e
      "As suas respostas e as correções das suas atividades", cuja contagem é a de atividades começadas
      (`tentativa_atividade`), e não a de respostas. Rever junto da conferência do arquivo da 13.0, no item acima
      (dono: Joaquim)
- [x] **(F3, 13.0) O resumo do arquivo do titular diz "Os pedidos de entrada na turma que você fez ou decidiu"** — *resolvido na correção `2026-10-10-resumo-do-arquivo-do-pedido-de-entrada`: o texto do arquivo é o da tela, e a consulta diz que o pedido recusado antes entra de propósito. O rótulo por papel ficou de fora: o texto com os dois caminhos é verdadeiro para os dois, e um por papel muda a forma de `LeituraDaTabela` (desenho).*
      (`packages/core/src/titular/leitura-do-titular.ts`, `LEITURAS_DO_ARQUIVO.reivindicacao.descricao`), e a consulta do
      aluno traz todo pedido feito no nome dele na lista, inclusive o recusado antes, que pode ser de outra pessoa (a recusa
      devolve o nome a `livre` e o pedido continua na linha: `devolverNome`, `apps/api/src/sala/decisao/decisao.repository.ts`). A
      tela da 18.0 diz "feitos com o seu nome ou decididos por você": alinhar o texto do arquivo e o comentário da consulta
      ("o pedido que o aprovou") por `/corrigir`, antes da validação do F3. Ao alinhar, escreva na consulta que o pedido
      recusado antes naquele nome entra de propósito e não identifica outra pessoa (`privacy-guardian`, 3ª rodada).
      Considere um rótulo por papel na tela: o aluno nunca decide um pedido, e "…ou decididos por você" só vale para o
      professor (`frontend-reviewer`, 3ª rodada) (diagnóstico do Arquiteto, 18.0)
      - Sobrou da correção, para a **validação do F3** (`test-engineer` e `privacy-guardian`, 1ª rodada): (a) o mesmo texto da
        `descricao` vive em `leitura-do-titular.ts` e em `apps/web/src/components/meus-dados/regras.ts`, cada um com seu teste, e
        nada confere que os dois são iguais: fonte única em `packages/shared` ou teste que confronte os dois, junto da decisão
        de desenho da forma de `LeituraDaTabela`; (b) teste de integração em que o aluno aprovado depois de uma recusa no mesmo
        nome recebe os dois pedidos no arquivo, sem `decidida_por` nem `teve_matricula_errada` (o seed de
        `apps/api/test/pedido-titular.int.test.ts` só tem o pedido aprovado).

## Infra e operação

- [ ] (reserva-e-avaliacao, 2.0, infra-guardian e test-engineer, 2ª, 22/11/2026) **`apps/api/src/ia/reserva-na-subida.int.test.ts`: `cadastrar('falso-reserva')` usa chave fixa.**
      Se uma rodada interrompida deixar a linha no banco, a seguinte falha no `insert`: apagar a chave antes de gravar, ou `on conflict`. O `afterEach` já a limpa
      quando a rodada termina (dono: Implementador)
- [ ] (reserva-e-avaliacao, 2.0, infra-guardian e llm-integrator, 1ª, 22/11/2026) **O caso "o prazo de cada execução é o do perfil: 60 s no Tutor, 140 s na atividade…"
      de `apps/api/src/ia/fila-de-ia.int.test.ts` é intermitente, e vem de antes da 2.0.** Falhou 3 vezes em 10 rodadas isoladas no HEAD, sem as mudanças da tarefa, e uma vez
      na rodada completa do portão: `FilaDeIa.ociosa` (`apps/api/test/fila-de-ia.fixture.ts`) estoura os 30 s com um `ia.executar` em `ativo` (o da execução do Tutor numa vez,
      o da ferramenta noutra; o outro já `concluido`), depois de o teste abortar o prazo de cada uma com `prazos[n].abortar()`. Investigar se o job fica `ativo` porque o
      aborto chega antes de o modelo pendurado registrar o sinal, ou se o processador deixa o job `ativo` quando o aborto cai logo depois de começar; o intermitente vira
      ruído na esteira da spec se cair lá (dono: Implementador; vira `/corrigir` se aparecer na esteira)
- [ ] (reserva-e-avaliacao, 7.0, privacy-guardian, 1ª, 22/11/2026) **`ia.geracao.sem_vaga` não leva `escolaId` nem `execucaoId`.** `descer` não recebe o pedido, e mudar a assinatura
      é mais do que a 7.0 pedia. Não é falta de privacidade: o `desviarParaAReserva` já os leva, e a linha de consumo liga o fim à execução (dono: Implementador, camada-ia)
- [ ] (reserva-e-avaliacao, 7.0, infra-guardian, 1ª, 22/11/2026) **`tenteDeNovoEmSegundos` do `sem_vaga` poderia ser o menor dos dois `msAteLiberar` (o do principal e o da reserva).**
      Hoje é o do balde onde a chamada parou, e o lote pode adiar mais do que precisa; muda o valor devolvido (comportamento), então fica para a carga (9.0) provar se o adiamento
      excessivo aparece (dono: Implementador, camada-ia)
- [ ] (reserva-e-avaliacao, 7.0, privacy-guardian, 2ª, 22/11/2026) **`docs/runbook.md`, "Tokens acima de 80% do contratado": uma frase dizendo que a saída inválida da primeira chamada à reserva, descartada quando o `sem_vaga` encerra, já saiu para o provedor e aparece no compartilhamento pela linha `falhou` da reserva.**
      O envio já está registrado na linha de consumo, e a pergunta "para onde foi" é respondida por ela; falta só o texto do runbook (dono: Implementador, camada-ia)
- [ ] (reserva-e-avaliacao, 7.0, conformidade-reviewer, infra-guardian, revisor-geral e test-engineer, 2ª, 22/11/2026) **`llm-gateway.test.ts`: o título "a D62 da reserva vale nos três caminhos" promete três e o corpo cobre dois.**
      A queda está provada no caso da 4.0; trocar o título para "nos caminhos de falta de vaga e de 429" (e a linha do documento e o bloco de mutação que o citam) (dono: Implementador, camada-ia)
- [ ] (reserva-e-avaliacao, 7.0, llm-integrator, revisor-geral e test-engineer, 2ª, 22/11/2026) **`llm-gateway.ts`: o comentário "A vaga do principal que caiu sem sair volta ao balde" (em `chamarComDegrau`) devia dizer "do destino".**
      Vale também para a reserva; trocar junto as linhas de contexto dos blocos de mutação do `7_task.md` que o citam (sem mudar comportamento) (dono: Implementador, camada-ia)
- [ ] (reserva-e-avaliacao, 7.0, test-engineer, 2ª, 22/11/2026) **Caso da repetição da reserva sem vaga também na fila `lote`**, para provar que a linha da primeira chamada à reserva fica gravada quando o `sem_vaga` adia o job (`gasto.chamadas.length > 0`, `llm-gateway.ts`).
      Entra na camada-ia ou na carga (9.0), que roda a fila `lote` (dono: Implementador)
- [ ] (correção `2026-11-21-limpeza-do-painel-com-job-registro`, revisor-geral e infra-guardian, 1ª) **Os outros removedores de escola do e2e não apagam o que o
      worker grava nela.** Dez arquivos de `e2e/support/` (cada um com o seu `comBanco`) apagam a escola sem apagar `job_registro` nem `expurgo_execucao`, as duas
      tabelas com FK para `escola` que a correção fechou só no `painel.ts`: o mesmo `afterEach` pode cair neles. Levantar a lista, mover a limpeza para um
      ponto só e conferir se outra tabela com FK sem `on delete` é gravada pelo worker. Junto: a corrida restante no `painel.ts` (o worker grava entre o
      `delete from job_registro` e o `delete from escola`); a saída é uma transação que começa por `select id from escola where id = any($1) for update`, com um teste
      de concorrência, que não se escreve de forma determinística. Revisar se a falha voltar na esteira. Entram no mesmo levantamento (2ª rodada): `uso_infra_diario`
      (FK para `escola`, gravada pela rotina das 2h, `consolidar-uso`) que `removerEscolaSemConvite` não apaga; a condição do comentário de `removerPainel` (a
      classificação só grava `job_registro` enquanto o seed não semear material; com material grava `execucao_agente`, também com FK para a escola); e o `afterAll`
      de `tools/ci/painel-do-e2e.int.test.ts`, que repete os `delete` à mão, não se protege de um `beforeAll` que falhou (`if (foraDoSeed)`) e pode perder a corrida
      com o worker (dono: Implementador)
- [ ] (correção `2026-11-17-integracao-recusa-workers-de-pe`, 2ª rodada, revisor-geral e test-engineer) **Cinco arremates em `tools/testes/`** (`integracao.setup.test.ts`,
      `integracao.setup.ts`, `workers-de-pe.ts`): (1) o caso "o Docker ausente" simula o Docker que some entre o `up` e o `ps`, e sem Docker o `up` falha antes:
      ajustar o nome ou o comentário de `listarServicosDePe`; (2) o mesmo caso usa `stdout: null`, contra `saida: string`: pôr `?? ''` em `saida`; (3) afirmar nele também
      que `migrate` não é chamado; (4) bloco de mutação para o `${resultado.erro.trim()}` da mensagem; (5) bloco que mova a recusa para antes do laço da subida, provando
      o caso "o `down` vem antes do `ps`" (dono: Implementador)
- [ ] (correção `2026-11-17-integracao-recusa-workers-de-pe`, test-engineer, 1ª) **Teste da assinatura do `globalSetup` do Vitest.** `tools/testes/integracao.setup.ts`
      decide pelo `project.name` que o Vitest 5 entrega (`infra` convive com os workers, o resto recusa). Se a assinatura mudar, o `infra` passaria a recusar
      depois do e2e. O lado que recusa é o seguro para a integração; um teste que rode o Vitest de verdade e leia o nome é trabalho próprio (dono: Implementador)
- [ ] (reengenharia-continuacao, 3.0, infra-guardian, 1ª) **`VALIDATE` do check fora da transação da migration.** A `0058` valida os dois checks na mesma
      transação que os acrescenta (`ACCESS EXCLUSIVE` em `job_registro`, que cresce a partir da 5.0). A próxima migration que mexer num check dessa tabela
      separa o `VALIDATE` (o cabeçalho da `0058` já promete; este item é para não depender de lembrança) (dono: Implementador da próxima migration)
- [ ] (reengenharia-continuacao, 3.0, revisor-geral, 1ª) **Prioridade antiga escrita à mão em três testes que a 3.0 não toca:** `'lote', 3` em
      `apps/despachante/test/queue-gauge.int.test.ts` (145, 154, 184, 258) e `apps/worker/test/expurgo.int.test.ts` (80, 91, 144, 206); `'normal', 2` em
      `packages/core/src/db/migrate.int.test.ts` (94, 97) e em `queue-gauge.int.test.ts` (195). Trocar por `QUEUE_PRIORITY.<fila>`; nenhuma asserção depende
      do número hoje (dono: Implementador)
- [ ] **(correção `2026-11-10-alertas-503`) Teto para a proporção de 503 na rota da falha do `ensaio:alertas`** (`infra-guardian`, `test-engineer`, `revisor-geral`, `privacy-guardian`, 1ª): `statusForaDoEsperadoNaFalha` aceita qualquer quantidade de 503, de qualquer origem; uma degradação real da sessão passaria. Um teto (ex.: abaixo de 5% da rota) pede dado de mais execuções no runner: um limiar sem medida refaria a intermitência. A causa dos 503 (leitura de sessão lenta na `SessaoGuard`) é inferida: o log não traz evento da guarda (fechamento da F2c, 10/11/2026). Dono: Joaquim.
- [ ] (semana-do-professor, 1.0, infra-guardian, 1ª) **O `delete` da `aula` no encerramento do ano roda no request síncrono.** Dezenas de milhares de
      linhas sob `statement_timeout`, e a gravação do `PUT /v1/aulas` espera no `for share` do ano. Escrever o cenário ou o parágrafo do runbook do
      encerramento e conferir `BANCO_TIMEOUT_CONSULTA_MS` em produção (dono: Joaquim; anotado pelo Orquestrador no fechamento da F2b, 07/11/2026)
- [ ] **(Telas do aluno, 3.0) A carga da rajada de login, passada pelo seed** (`revisor-geral` e `infra-guardian`, 1ª rodada): em
      `infra/scripts/carga-login.ts` o ano letivo e as datas do seed são fixos em 2026 (`matriculaSintetica` também); só importa
      quando a carga rodar depois de 2026. `semearTurmasEAtividades` recebe `pool` e o resto usa `banco` (duas conexões no mesmo seed);
      o seed só tem atividade com `avaliativa=false`. Na mesma passada: dar a `GET /v1/eu` limite próprio no k6, simétrico ao de
      `minhas-atividades` (hoje entra só no limite de todas as autenticadas; o spec 7c pede o próprio só para as tarefas), e, se a
      validação quiser, conferir que os itens da página são da escola de quem entrou (`tenancy-guardian`, 1ª)
- [ ] **(Telas do aluno, 3.0) A vitrine cheia semeia atividade aplicada** (`frontend-reviewer`, `conformidade-reviewer`,
      `privacy-guardian` e `test-engineer`, 1ª a 3ª): `tools/vitrine/` não semeia nenhuma, e a foto do Início só mostra o vazio.
      Semear uma atividade aplicada, uma delas avaliativa e uma com título sem espaço (para a foto do celular mostrar a quebra a
      360 px), antes de o Validador fotografar a spec; a medida de 44 px do título entra junto, com `boundingBox()` no e2e.
      Entra também uma atividade "Para fazer" aberta, para fotografar a questão em letra Maior a 360 px (correção
      `2026-10-25-enunciado-nao-acompanha-a-letra`, `frontend-reviewer`, 1ª). **Retro da X4 (M7, aceita em 26/10/2026):** sobe a
      correção própria antes da próxima spec de tela, com uma tarefa a entregar, o seed "respondeu 0 de 4" com "acertou 3 de 4" (C2)
      e a lista de Física com habilidade de Química (MN10) juntos: foi a falta da "Para fazer" nas fotos que escondeu o C1 e o C2 da
      validação da X4 (dono: Orquestrador)
- [ ] **(Telas do aluno, correção `2026-10-25-enunciado-nao-acompanha-a-letra`) Mais `text-[Npx]` na área do aluno** (`test-engineer`, 1ª):
      o mesmo defeito do enunciado, o tamanho em `px` que não acompanha a letra Grande ou Maior, está em `Toque.tsx:39`, `Aviso.tsx:54`,
      `ui/ai/AssinaturaIA.tsx:34`, `ui/onca/Onca.tsx:124`, `meus-dados/MeusDados.tsx:217` e `MenuDaPessoa.tsx:64`. Corrigir em
      correção própria, medindo cada um com a letra Maior, e acrescentar a guarda que recuse `text-[Npx]` nas telas do aluno
- [ ] **(Telas do aluno, 3.0) O recomeço do Início está duplicado** em `e2e/aluno-inicio.spec.ts` e `e2e/minha-turma.spec.ts`
      (`test-engineer`, 1ª): apagar um dos dois numa passada de e2e (dono: quem tocar `minha-turma.spec.ts`)
- [x] **(Telas do aluno, correção `2026-10-25-eu-cabe-em-1366`) Foto do Eu a 1024 px** (feito na validação da X4, rodada 2, 25/10/2026: cabe) (lateral aberta, cartões de "Como estou indo" com ~360 px):
      o Validador fotografa a 1024 px no fim da spec (dono: Validador; origem: a correção, `frontend-reviewer` 1ª)
- [ ] **(Telas do aluno, correção `2026-10-25-eu-cabe-em-1366`) Caso de e2e com nome de escola ou de turma de 60 ou mais caracteres**, que quebra a linha
      de apoio do título do Eu em duas: medir se a página ainda cabe a 1366 × 768 (dono: quem tocar `e2e/aluno-eu.spec.ts`; origem: a correção, `test-engineer` 1ª)
- [ ] **(Telas do aluno, correção `2026-10-25-eu-cabe-em-1366`) A vitrine reaproveita a sessão e o que ela guardou no navegador**: `tools/vitrine` deve limpar
      `.processo/vitrine/sessao-aluno.json` e o `localStorage` entre as fotos, porque a foto de "Ajustes › Maior" deixa `educa.letra=maior` e a seguinte sai em
      outro tamanho (a sessão guarda também token de aluno sintético). Correção própria em `tools/vitrine/` (dono: Orquestrador; origem: a correção,
      `test-engineer` e `privacy-guardian` 1ª)

- [ ] **(Telas do aluno, correção `2026-10-26-material-sem-licenca-perto-do-prazo`) Casos de `e2e/material.spec.ts` entre 16 e 24 s** (`infra-guardian` e
      `test-engineer`, 1ª): `a coordenação sobe o PDF…`, `enquanto o material está sendo lido…`, `depois da recusa o diálogo continua aberto…` (a mesma forma do
      caso corrigido: `abrirMaterial` mais a espera da lista sob a rede lenta, o próximo candidato no censo) e `os estados sem dado…`, mais a `segunda pessoa…`
      (`test.slow()` desde antes, 33 a 35 s de 90). Se o censo os apontar, `abrirMaterialPeloEndereco` com `aguardar` é o caminho (dono: quem tocar o spec)
- [ ] **(Telas do aluno, 1.0) `lock_timeout` curto na gravação do `GET /v1/eu`** (`infra-guardian`, 1ª rodada): a gravação da linha da sessão,
      disparada por data de outra escola, espera a trava da linha sem prazo próprio; transação longa que a segure pendura o `GET`.
      Muda comportamento: abrir só se o painel "Datas da introdução que não gravaram" mostrar falhas junto com latência alta do `/v1/eu`.
- [ ] **Migrations 0025, 0026 e 0027 (F3, tarefas 3.0 a 5.0) antes do staging:** o check `job_registro_chave_so_com_escola`
      entrou direto e percorre `job_registro` com a trava `ACCESS EXCLUSIVE` (a fila quente, 7 dias de jobs); os índices
      `(escola_id, <data>)` de `mensagem_tutor`, `sinal_tutor` e `mensagem_agente` (0025), os cinco índices parciais de
      anonimização em `execucao_agente`, `consumo_ia` e `artefato` (0026) e os nove da 0027 (`tentativa_atividade
      (escola_id, aluno_id)`, `(escola_id, material_id)` em `mensagem_tutor` e `sinal_tutor`, e os parciais de
      `reivindicacao`, `material`, `usuario` e `vinculo`, mais `execucao_agente (escola_id, solicitada_por)` e
      `artefato (escola_id, criado_por)`) entraram sem `concurrently`. Com dado
      sintético, cabe; a partir do staging, **toda** migration nova leva cada check em arquivo próprio com `NOT VALID` e
      `VALIDATE`, e índice com `concurrently` fora de transação (Tech Spec do F3, seção 7c). O `migrar` usa o
      `statement_timeout` de 2 s da consulta (`packages/core/src/db/migrate.ts`): com volume real, um `CREATE INDEX` em
      `execucao_agente` ou `consumo_ia` passa disso e derruba o deploy, então o prazo do migrador muda junto.
      Os índices de `execucao_agente` e de `mensagem_tutor` são os que mais pesam, porque as duas tabelas crescem por turno
      do Tutor (`docs/infra.md` 3.6); o prazo é o portão do piloto (`infra-guardian` da 3.0, da 4.0 e da 5.0). A 0028 (tarefa 7.0) soma o check
      `consumo_ia_provedor_so_no_envio_externo` em `consumo_ia`, também sem `NOT VALID`: a partir do staging, ele vai em
      arquivo próprio, com `NOT VALID` e depois `VALIDATE` (`infra-guardian` da 7.0)
      A 0035 (F3, tarefa 14.0) entra na lista: o `sessao_motivo_valido` é recriado sem `NOT VALID` e percorre `sessao` sob
      ACCESS EXCLUSIVE, e o `create unique index` de `pedido_titular_agendado_unico` roda sem `concurrently`; a partir do
      staging, o check vai em arquivo próprio, com `NOT VALID` e depois `VALIDATE`, e o índice com `concurrently`, fora do
      horário letivo e com `lock_timeout`.
      A 0064 (classificacao-bncc, 5.0) entra na lista, junto da 0057: `execucao_agente_classificacao_idx` em `execucao_agente`, sem `concurrently`; a partir do staging, vai fora do `migrar` e com `concurrently`, e ao refazer com volume real o `statement_timeout` de 2 s do migrador entra na conta (`infra-guardian` da 5.0, 2ª rodada).
      A 0067 (camada-ia, 2.0) entra na lista, junto da 0057 e da 0064: `consumo_ia_mes_idx` em `consumo_ia`, sem `concurrently`; `consumo_ia` é a tabela que mais cresce (uma linha por chamada, cerca de 1,8 milhão por ano na maior escola), então a partir do staging o índice vai fora do `migrate` e com `concurrently`, e ao refazer com volume real o `statement_timeout` de 2 s do migrador entra na conta; enquanto ele roda junto da 0066, a escrita em `consumo_ia` fica parada até o fim da transação (`infra-guardian` da 2.0, 1ª rodada).
      A 0068 (avaliacao-e-correcao, 1.0) entra na lista, junto da 0057, da 0064 e da 0067: três índices em `atividade_aplicada` (`atividade_aplicada_aberta_unica_nova`, `atividade_aplicada_segunda_chamada_aberta_unica` e `atividade_aplicada_prova_aberta_idx`), a restrição única nova (monta índice sob `ACCESS EXCLUSIVE`) e os checks validados na mesma transação (`tentativa_atividade`, que cresce com aluno, é percorrida com a escrita parada); a partir do staging, índices com `concurrently` e `VALIDATE` em arquivo próprio, fora do `migrar` e fora do horário letivo (`infra-guardian` da 1.0 de avaliacao-e-correcao, 1ª rodada).
      A 0070 (prova-no-papel, 1.0) entra na lista, junto da 0068: onze checks de tabela existente validados na mesma transação, com a escrita parada: os cinco de `atividade_aplicada`, os quatro de `resposta_atividade` (`resposta_atividade_origem_valida`, `_origem_e_autor_juntos`, `_alternativa_nula_so_com_origem` e `_anulada_valida`) e os dois de `tentativa_atividade` (`tentativa_atividade_envio_valido`, recriado, e `_papel_sem_limite`); `resposta_atividade` é das primeiras tabelas que crescem com aluno (regra 80, item 8); a partir do staging, cada `VALIDATE` vai em migration própria, fora do `migrar` e fora do horário letivo, com `lock_timeout` (dono: Implementador da migration que abrir o staging; `infra-guardian` da 1.0 de prova-no-papel, 1ª rodada).
- [ ] **O acompanhamento e a `participacao` de uma segunda chamada contam a turma inteira, e a cortada pela professora aparece como `enviou` (avaliacao-e-correcao, 11.0, observação do relatório da 9.0 e recomendação do Implementador):** na aplicação de uma segunda chamada, `GET …/acompanhamento` traz todos os alunos da turma (os não convocados em "Não começou", com "Estender" na tela) e `participacao.alunos` é o total da turma; a correção é na API (a leitura filtrar pelos convocados, e a contagem só deles). A leitura também devolve a tentativa cortada antes do limite como `enviou` (`extensao.service.ts`), e por isso a tela da segunda chamada só oferece quem não começou, embora a Tech Spec §5.9 e a API aceitem a cortada: uma situação a mais no contrato (ou o `envio` da tentativa) deixaria a tela oferecê-la. Mexe em `packages/shared`, em `extensao.service.ts` e no cenário de segunda chamada do `prova-online.int.test.ts`.
- [ ] **Prender o `staleTime` do acompanhamento nas opções da consulta (avaliacao-e-correcao, 11.0, `revisor-geral` da 3ª rodada):** o caso "a releitura que falha com a lista já na tela" (`SegundaChamada.test.tsx`) avança 31 s por causa do `staleTime` de 30 s do `QueryClient` geral, e não de `acompanhamentoQueryOptions`; se o padrão mudar, o avanço deixa de disparar a releitura e o caso dá verde pelo motivo errado (hoje o `waitFor` das duas leituras segura). Mexe em `api/acompanhamento.ts` (produção) por uma garantia de teste.
- [ ] **Higiene do `toEqual([''])` do alerta vazio (avaliacao-e-correcao, 11.0, `revisor-geral` da 3ª rodada):** nos casos "a releitura que falha com a lista já na tela" e "enquanto lê os alunos" (`SegundaChamada.test.tsx`), a asserção depende de haver exatamente uma região de alerta vazia no diálogo; conferir só que nenhum alerta tem texto (`every(texto => texto === '')`) a deixa menos frágil.
- [ ] **Dizer qual evento venceu no recomeço do e2e (avaliacao-e-correcao, 11.0, `test-engineer` da 3ª rodada):** em `e2e/professor-prova.spec.ts` (caso do recomeço), ao trocar de prova o TanStack cancela a leitura da primeira (`requestfailed`, `ERR_ABORTED`, visto na 11.0) antes do `liberar()`, e a resposta atrasada nunca chega à página; o caso segue útil (se a chave perder o id, o "Fantasma Antigo" aparece), mas o comentário não diz qual caminho aconteceu. Gravar o evento que venceu e escrevê-lo no comentário.
- [ ] **O fuso do `e2e/professor-prova.spec.ts` é fixo em `America/Sao_Paulo` (avaliacao-e-correcao, 11.0, `revisor-geral` da 2ª rodada):** `minutosDoDiaNaEscola` fixa o fuso; ler o fuso da escola montada se ele passar a ser configurável em `e2e/support`. Fora do que a tarefa muda.
- [ ] **Homônimos no acompanhamento (avaliacao-e-correcao, 11.0, `privacy-guardian` da 1ª rodada; junto do item do contrato do acompanhamento acima):** a tela distingue dois alunos de mesmo nome por "(1 de 2)" e "(2 de 2)" porque o contrato traz só o nome, sem matrícula nem sobrenome (regra 20, item 1). Um campo pensado para distinguir no contrato (um apelido da turma, por exemplo) tiraria a contagem da tela sem pôr a matrícula nela.
- [ ] **Quem já enviou uma segunda chamada anterior da mesma original aparece como `nao_comecou` e é oferecido (avaliacao-e-correcao, 11.0, `revisor-geral` da 1ª rodada; junto do item do contrato do acompanhamento acima):** na tela de `SegundaChamada`, a API recusa com `ENTRADA_INVALIDA`; o acompanhamento da original não sabe o que houve na segunda chamada anterior.
- [ ] **Teste de API que prove o autor gravado na linha da extensão (avaliacao-e-correcao, 11.0, `conformidade-reviewer` da 1ª rodada):** caso de integração em `apps/api/src/atividade/extensao.int.test.ts`, para cobrir o aviso da tela "A extensão fica registrada com o seu nome". A tarefa não toca a API.
- [ ] **`Estender` em `tempo_esgotado` com a prova aberta (avaliacao-e-correcao, 11.0, `test-engineer` e `frontend-reviewer` da 1ª rodada):** nenhum teste da API mostra que a extensão reabre a tentativa vencida sem envio, e a frase "ganha N minutos a mais" supõe isso. Caso de integração na API e conferir a frase com a técnica da 5.0.
- [ ] **Avisar que o painel segue com a leitura anterior quando a releitura falha (avaliacao-e-correcao, 11.0, `frontend-reviewer` da 1ª rodada):** "Não foi possível atualizar. Mostrando a última leitura", hoje sem aviso (a tela deixa o último acompanhamento, sem alerta). É comportamento novo, com estado e caso novos.
- [ ] **"Conferindo quem ainda faz…" no diálogo de encerrar enquanto a leitura não chega (avaliacao-e-correcao, 11.0, `frontend-reviewer` da 1ª rodada):** hoje a leitura relida na abertura e o cache cobrem a frase; sem leitura, a confirmação segue sem ela. Comportamento novo.
- [ ] **O cenário `infra/k6/prova-online.js` não inclui a professora relendo o acompanhamento a cada 15 s (avaliacao-e-correcao, 11.0, `infra-guardian` da 1ª rodada):** acrescentar a leitura periódica ao cenário de carga da prova.
- [ ] **Reabrir o diálogo de estender depois de um pedido que passou do prazo gera chave nova e pode somar uma segunda extensão (avaliacao-e-correcao, 11.0, `infra-guardian` da 1ª rodada):** mostrar o "termina às" relido na abertura. A chave por abertura é a decisão da 5.0 e a repetição com a mesma chave devolve o gravado (200).
- [ ] **A releitura de 15 s soma as novas tentativas do `shouldRetry` (avaliacao-e-correcao, 11.0, `infra-guardian` da 1ª rodada):** conferir se `apps/web/src/api/query-client.ts` respeita o `Retry-After` do 503 nas releituras do acompanhamento. O arquivo não é da tarefa.
- [ ] **PATCH da janela com `{ tempoAdicional: [] }` numa atividade não avaliativa (avaliacao-e-correcao, 1.0, `revisor-geral` da 1ª rodada):** responde 200, grava nulos e audita `atividade.janela_alterada`, sem mudar nada. Recusá-lo (`ENTRADA_INVALIDA`, como o resto da prova numa atividade sem prova) é uma recusa nova que a Tech Spec §5.1 e o `cenarios.md` RF1 não escrevem (RF1 trata a janela, não a lista vazia); o Arquiteto decide se vira regra, e a 10.0 (tela) é o momento natural.
- [ ] **A recusa de prova é por instância e a lacuna vem do pulso global (avaliacao-e-correcao, 2.0, `conformidade-reviewer` da 1ª rodada):** se a api-1 está presa e a api-2 pulsa, o aluno que bate na api-1 recebe 503 e esse tempo não volta, porque a lacuna só nasce quando o pulso global para. O runbook já trata o caso como risco aceito (a outra instância atende); o Arquiteto decide se a Tech Spec §5.7 o registra como decisão consciente.
- [ ] **Tech Spec §5.7 (`techspec.md:103`) ainda diz "recusa as rotas do aluno (503)" (avaliacao-e-correcao, 2.0, `revisor-geral` da 1ª rodada):** a rodada 4 de `revisao-spec.md` mandou "rotas de prova", como a §13 e o `cenarios.md` já dizem, e o código segue essa forma. Para o Arquiteto acertar a linha.
- [ ] **`PulsoService.beforeApplicationShutdown` devolve a conexão sem esperar o pulso em curso (avaliacao-e-correcao, 2.0, `revisor-geral` da 1ª rodada):** o efeito é só um `pulso.falhou` falso no log, no desligamento. Esperar o `#emAndamento` muda o comportamento do serviço e pede caso e bloco de mutação novos.
- [ ] **Registrar a vaga do pool que a conexão do pulso ocupa (avaliacao-e-correcao, 2.0, `infra-guardian` da 1ª rodada):** em `docs/infra.md` ou no comentário de `BANCO_POOL_MAXIMO` (`infra/compose.yml`), para quem dimensionar o pool na rajada da N2 saber que cada instância HTTP da API retém uma conexão a mais.
- [ ] **Medir o pool da API em 20 por instância, na volta da queda (avaliacao-e-correcao, 6.0, triagem do Arquiteto de 27/11/2026, opção B de `.processo/divergencia-6.0-carga.md`):** na volta das APIs, as ~2.100 filas reenviam numa faixa de ~19 s, cada PUT pega o pool duas vezes (a sessão do `SessaoGuard` e a transação do `responder`), e o pool de 10 (`BANCO_POOL_MAXIMO`, `timeoutConexaoMs` de 2 s) satura por ~40 s. Subir para 20 cabe no orçamento (soma dos pools perto de 185, `max_connections` de 300, conferido por `tools/ci/compose.int.test.ts`), mas não está provado que resolve: com o Postgres na mesma VM, a fila pode só passar para a CPU dele. A medida é uma rodada de `npm run carga:prova` com a variável trocada só no ambiente da carga, comparando `put_fluxo_normal_na_volta_ms` e `fila_esvaziada_na_volta_s`; a decisão de produção vem depois, junto do dimensionamento da N2 (o item acima, a vaga do pulso no pool, entra na mesma conta). Na rodada verde de 27/11/2026, o `put_fluxo_normal_na_volta_ms` teve p95 de 2,78 s: é o que o aluno sem fila sente por cerca de 60 s depois de uma reinicialização das APIs, e entra na comparação.
- [ ] **O bloco "sem `skip locked`" do expurgo fica vermelho por espera (avaliacao-e-correcao, 2.0, `test-engineer` da 1ª rodada):** um `lock_timeout` curto na sessão do caso (`apps/worker/test/expurgo-de-acesso.int.test.ts`, `lote ordenado e skip locked`) daria vermelho rápido, pela asserção. Muda a mecânica do teste de corrida do expurgo e pede nova prova.
- [ ] **A exceção por nome da varredura da 3.0 não prova que só vale dentro de `adaptacao` (avaliacao-e-correcao, correção 2026-11-24-encontro-5, `conformidade-reviewer` da 1ª rodada):** o caso da 3.0 em `apps/api/test/contracts.test.ts` abre `adaptacao.tempoExtraPercentual` por nome; falta um caso que prove que ele só aparece sob `adaptacao`. Entra na próxima tarefa da spec que tocar `contracts.test.ts`.
- [ ] **O caso da 3.0 em `contracts.test.ts` não confere que os cinco esquemas do aluno entram na varredura geral (avaliacao-e-correcao, correção 2026-11-24-encontro-5, `test-engineer` da 1ª rodada):** o da 5.0 faz `expect(esquemasDeResposta.map(([nome]) => nome)).toContain(...)`; o da 3.0 não. Mesmo arquivo e mesma tarefa do item acima.
- [ ] **Falta o teste de integração que passa pelas duas rotas da extensão de tempo (avaliacao-e-correcao, correção 2026-11-24-encontro-5, `test-engineer` da 1ª rodada):** estender pela rota do professor e conferir (1) o `tempo` do aluno estendido traz o limite mais os minutos, (2) o colega da mesma turma não ganha os minutos, (3) o PUT da resposta grava depois do limite original. Entra na tarefa da spec que tocar `prova-online-aluno.int.test.ts` ou `extensao.int.test.ts`.
- [ ] **O pool do caso "`encerrar` devolve a conexão retida" não entra em `pools` (avaliacao-e-correcao, 2.0, `revisor-geral` e `test-engineer` da 2ª rodada):** em `apps/api/src/atividade/pulso/pulso.int.test.ts:164-172`, com o caso vermelho ninguém encerra o pool e a conexão fica pendurada até o worker do vitest cair. Registrá-lo em `pools` e deixar o `afterEach` cuidar dele.
- [ ] **`not.toHaveProperty('erro.message')` só cobre a chave `message` (avaliacao-e-correcao, 2.0, `revisor-geral` da 2ª rodada):** em `apps/api/src/atividade/pulso/pulso.service.test.ts:161`, uma lista positiva das chaves permitidas em `erro` (`toEqual({ sqlstate: ... })`) endurece o teste contra outra chave que ninguém escreveu.
- [ ] **Escrita a mais por troca do Tutor (F3, 4.0):** `execucao_agente_a_anonimizar_idx`,
      `execucao_agente_do_tutor_a_anonimizar_idx` e `consumo_ia_aluno_a_anular_idx` recebem quase toda linha recente, e
      cada troca do Tutor passa a atualizar índices a mais nas duas tabelas (`infra-guardian` da 4.0). **A 19.0 mediu o custo
      por linha**, e não o do turno inteiro: a fase do expurgo do `npm run carga` insere 20 mil linhas de Tutor com e sem os
      índices, na mesma transação, e imprime os microssegundos a mais por linha (`medirEscritaDosIndices`, informativo, sem
      limite na Tech Spec). **O turno do Tutor da B entrou na fase** (rodada 1 da 19.0): a rota `POST /v1/tutor/mensagens`, com 30
      alunos sintéticos, 1,5 turno por segundo e o adaptador falso de latência simulada (`IA_LATENCIA_FALSA_MS=300`), com o p95
      do turno durante o trabalho da A até 500 ms acima da base. O que **segue aberto** é o cenário "Tutor em sala"
      (`docs/infra.md` 3.2): a semente da B tem só ano, turma e vínculos, sem sala, atividade nem material, então o turno não
      lê trechos do material, e a medida é a de conclusão da execução, não a do primeiro token. Abrir antes do piloto, com o
      p95 do primeiro token. Junto: a fase `base` não exige um mínimo de turnos **no banco** (só o `count>0` do k6), e uma base
      com 1 ou 2 turnos dá um p95 de pouco valor; entra com critério e teste de unidade próprios (`test-engineer` da 19.0).
- [ ] **(F3, 19.0) Contração do check de `provedor` em release posterior ao F3:** a 0028 só expandiu (coluna `consumo_ia.provedor` e o
      check que a prende ao envio externo, validado na própria migration porque toda linha existente tem `provedor` nulo). A
      exigência de `provedor` em toda linha com `envio_externo` vai numa migration de um release **posterior** ao que leva o código do
      F3, em arquivo próprio: `not envio_externo or provedor is not null or em < '<corte>'`, `NOT VALID` e depois `VALIDATE`. O
      `<corte>` é o instante, tirado do registro do deploy, a partir do qual todas as instâncias rodam o código do F3. **O `VALIDATE`
      se mede no volume do staging**: `consumo_ia` é a tabela que mais cresce depois de `execucao_agente`, e o `migrar` roda com o
      `statement_timeout` de 2 s da consulta (`packages/core/src/db/migrate.ts`), então o prazo do migrador muda junto. Pré-condição
      do rollback, já no runbook ("Voltar o código com eliminação agendada em curso"): com a contração aplicada, voltar o código para
      antes do F3 exige antes o `drop constraint` dela (Tech Spec do F3, seção 3; `infra-guardian` da revisão da spec).
- [ ] **(F3, 19.0) O expurgo de 1 milhão de linhas dura segundos, e a fase mede a B durante eles:** no `npm run carga`, o expurgo e a troca de
      nome da escola A terminam em menos de 15 s com 2 CPUs no Postgres; por isso a fase confere a espera da B **só nos jobs que
      nasceram durante o trabalho da A** (pelo menos 10, e 5 turnos do Tutor, que a escola limita a 120 pedidos de IA por minuto),
      e não nos dois minutos do k6. Se o volume do piloto passar de 10 milhões de linhas por escola, subir `VOLUME_DA_A` em
      `infra/scripts/expurgo-da-carga.ts` e rodar de novo; a fase reprova sozinha com poucas amostras da B. O corte do statement
      é de 1,5 s, abaixo do `statement_timeout`, e o statement cancelado pelo timeout (que não aparece no `max_exec_time`) reprova
      pela leitura do log do Postgres. Ainda desse cenário (`infra-guardian`, `revisor-geral`, `tenancy-guardian` e
      `privacy-guardian` da 19.0): (a) o runbook, em "Rodar o cenário de carga", dizer que o statement mostrado na saída é o
      primeiro lugar a olhar, já que o log cobre a fase inteira; (b) `lerStatements(...).catch(() => undefined)` descarta o erro
      sem imprimir, como já fazia o `prepararMedicaoDeStatements` antes da 19.0: imprimir o motivo; (c) `lerStatements` imprime
      até 160 caracteres do texto normalizado com `track=all` e `formasDosStatementsCancelados` imprime o `STATEMENT:` bruto do
      log: só servem ao projeto `educa-carga`, com dado sintético, e reabrem (filtrar `toplevel`, deixar de fora o que não é
      DML) se algum dia rodarem fora dele.
- [ ] **(F3, 19.0) `incidentes.avisados` do `ops:privacidade` herda o teto da lista da coordenação:** o comando conta pelo
      `IncidenteDaEscolaRepository.daEscola`, que limita a `LIMITE_DA_LISTA_DE_INCIDENTES`; uma escola com mais incidentes que o
      teto vê um número menor que o real. Trocar por um `count(*)` no leitor (que é da tarefa da coordenação) quando a primeira
      escola chegar perto do teto; o teto está declarado no comentário de `apps/api/src/ops/privacidade.ts` (`privacy-guardian` e
      `tenancy-guardian` da 19.0)
- [ ] **Alerta de duas noites do expurgo (F3, 3.0):** a noite conta "de ontem para trás", então o alerta dispara à
      meia-noite local (umas 17 h depois de a segunda noite parcial ser conhecida) e segue ligado o dia em que uma noite
      completa roda; numa escola a oeste de São Paulo (Acre, o disparo da 1h cai às 23h locais), uma execução que passa da
      meia-noite divide as categorias entre dois dias e pode dar falso alerta. Avaliar contar a noite pela chave do job (a
      data local do disparo) antes da primeira escola fora do fuso de São Paulo; e trocar a medição de uma consulta por
      escola por uma agrupada quando passar de centenas de escolas (`infra-guardian` e `revisor-geral` da 3.0)
- [ ] **Categoria que falha toda noite segura as seguintes (F3, 3.0):** a linha `false` do lote que falha vira a
      categoria pendente, e a noite seguinte (e cada nova tentativa da fila) começa por ela; se o erro se repete ali, as
      categorias que vêm depois deixam de rodar. O alerta de duas noites dispara, e o runbook cobre (causa 3). Separar a
      linha de falha da de interrupção pela janela (só a interrupção define a pendente), ou seguir para as outras
      categorias antes de subir o erro. Desde a 5.0, a falha pode vir de uma pessoa só em `pessoa_desativada`, e então as
      outras categorias deixam de rodar toda noite. Tratar a separação entre linha de falha e linha de interrupção junto com
      isso, antes do piloto, e não depois (`infra-guardian` da 3.0, 2ª rodada e da 5.0, 3ª rodada, e `revisor-geral` da 5.0)
- [ ] **Ordem das travas entre convidar e eliminar (F3, 5.0):** o `convidar` (`apps/api/src/sessao/convite/convite.service.ts`) trava a conta antes do usuário, e o `CicloDeVidaService` trava o usuário antes da conta. Se a coordenação convida de volta, pelo mesmo e-mail, quem o expurgo está eliminando no mesmo instante, sai deadlock (40P01): nada se corrompe, o expurgo grava `false` e tenta de novo, e o convite é refeito. Alinhar a ordem, ou responder `INDISPONIVEL_TENTE_DE_NOVO` no 40P01 (`infra-guardian` e `test-engineer` da 5.0)
- [ ] **Tempo do lote de 100 pessoas (F3, 5.0):** o «tempo do lote» da 5.0 mediu só a cascata do `trabalho_do_aluno`. Medir o lote de `pessoa_desativada` inteiro (a escolha mais as 100 eliminações, uma transação cada) contra a janela letiva e o `statement_timeout`, com volume de Tutor na escola, antes do piloto (`infra-guardian` da 5.0)
- [ ] **Medição do expurgo depois de o catálogo crescer (F3, 5.0):** `apps/worker/src/expurgo-gauge.ts` conta as noites contra o `CATEGORIAS_DO_EXPURGO` atual, que passou de 7 para 12. Num ambiente com noites gravadas com 7, as duas noites anteriores ao deploy contam como incompletas e `expurgo.noites_incompletas` fica em 2 por cerca de um dia e meio. Sem efeito hoje (não há staging); pôr um parágrafo no runbook quando houver (`revisor-geral` da 5.0)
- [ ] **`NAO_ENCONTRADO` do `ops:incidente` sem a posição da seção (F3, 9.0):** o comando responde `NAO_ENCONTRADO: escola não encontrada`
      e não diz qual das escolas do arquivo falhou; num incidente de dezenas de escolas, o operador procura à mão. Citar a posição
      (`a seção N`) muda a saída fixa que `apps/api/test/incidente.int.test.ts` afirma (contrato do comando); fazer quando houver
      operador reclamando.
- [ ] **Encerramento da medição do incidente sem teste (F3, 9.0):** `await medicaoDoIncidente?.encerrar()` em
      `apps/worker/src/composition.ts` não tem teste próprio (a classe tem; a montagem não): o intervalo de 5 min não é injetável por
      `montarWorker`. Provar exige tornar o intervalo opção da montagem, que é mudança de contrato do worker.
- [x] **Troca de nome da eliminação e o incidente (F3, 15.0):** *resolvido na 15.0: `incidente` e `incidente_escola` ficam fora, com o motivo em `COLUNAS_DA_TROCA_DE_NOME` e em `docs/lgpd.md`.* conferir que `incidente` e `incidente_escola` não precisam entrar
      na troca de nome da eliminação do 8º dia: o registro não guarda texto sobre pessoa, e a regra "nenhum dado de titular" é
      disciplina de quem escreve (runbook, "Ao registrar o incidente"). Se a 15.0 enumerar as colunas de texto livre, a lista
      deve dizer por que estas ficam de fora.
- [ ] **(F3, 15.0) A coordenação como titular:** `pedido_titular.papel_titular` segue `aluno` ou `professor`, e a única coordenadora
      de uma escola que quer a própria eliminação não tem tela nem pedido: a operação a atende pelo ciclo de vida, com o apelido do
      operador. Se virar pedido real, a migration amplia o check, e a prévia dela segue a regra do professor, sem contagem de uso
      (`conformidade-reviewer`, 1ª rodada da 11.0). Decidido na 15.0 como "fora do F3"; reabrir com o primeiro caso.
- [ ] **(F3, 15.0) VALIDATE do check do autor `rotina` em arquivo próprio antes do staging:** a 0036 grava `NOT VALID` e `VALIDATE` no
      mesmo arquivo (o `migrar` roda numa transação), e a `auditoria` é a tabela que mais cresce. A partir do staging, o `VALIDATE`
      de `auditoria_rotina_so_nas_acoes` vai em migration própria, fora do horário letivo, junto dos índices `concurrently`
      pendentes (Tech Spec do F3, seção 7c).
- [ ] **(F3, 15.0) Dois homônimos eliminados no mesmo minuto:** cada job lê o outro como ainda ativo e os dois ficam `homonimo = true`,
      sem troca. É o lado seguro; se aparecer caso real, a troca roda depois do primeiro (a lista de homônimos relida na etapa 3).
- [ ] **(F3, 15.0) `eliminar` com `NAO_ENCONTRADO` falha o job em vez de concluir:** a pessoa que sai por outro caminho entre a leitura
      e a trava faz a tentativa falhar uma vez (a etapa 3 desfaz), e a seguinte conclui. Raro, e sem efeito além de uma linha de
      `job.tentativa_falhou`; só tratar se o alerta de 48 h aparecer por isso.
- [ ] **(F3, 15.0) Mutações da 15.0 que ficam equivalentes sob a trava:** o `where estado = 'agendado'` do `concluir` do repositório da
      eliminação e a conferência do mesmo `agendado` em `travarVencido` já são garantidos pelo `FOR UPDATE`; ficam como segunda camada
      (a primeira é provada no isolamento por método, `eliminar-titular.int.test.ts`).
- [ ] **(F3, 15.0) `entidadeId` de `titular.nome_trocado` na leitura da coordenação:** a entrada de auditoria da troca guarda o id da
      execução e do consumo do aluno eliminado. Quando a consulta da auditoria for aberta à coordenação, ou o dossiê (D61) a exportar,
      esconder o `entidadeId` dessa ação ou agregá-la por pedido. Hoje nenhuma rota expõe a auditoria (`conformidade-reviewer`, 15.0, 1ª rodada).
      Na mesma consulta (F12), `titular.nome_trocado` também **não deve dizer qual professor escreveu o nome** que foi trocado
      (`conformidade-reviewer` da revisão da spec, recomendação que a 19.0 registra aqui).
- [ ] **(F3, 15.0) O check do autor `rotina` não exige `autor_usuario_id` em `entrega.decidida` e `lote.aprovado`:** o teste "outro
      operador assina qualquer ação" pede revisão se o check ampliar; o gatilho `entrega_decidida_por_da_equipe` já protege a decisão
      real. Muda o contrato da 0036 (`conformidade-reviewer`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) Autoria da conclusão em `docs/lgpd.md` e na tela do pedido (16.0):** quando a coordenadora que registrou foi
      desativada, `concluido_por` é dela e a auditoria diz `rotina`. A tela mostra o autor da auditoria, e não `concluido_por`; dizer
      isso em `docs/lgpd.md` na 16.0 (`conformidade-reviewer`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) A entrega `pendente` continua `pendente` depois do job:** sem teste que o fixe; pede fixture de entrega e de artefato
      `pendente`. O job não decide entrega (regra 70, item 3) (`conformidade-reviewer`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) Erro tipado no `pedido de eliminação não concluído sob a trava`:** é `new Error` (regra 00, item 9). Invariante
      inalcançável sob a trava; tipar com `FalhaDeJob` muda a política de repetição do job e pede decisão (`revisor-geral`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) `origem: 'periodo'` na foto do professor eliminado:** o teste do professor não afirma o valor; depende de o cenário
      ter suboperador vigente para o período dele. O valor é provado em `compartilhamento.int.test.ts` (`privacy-guardian`, 15.0, 1ª rodada).
- [ ] **(F3, 16.0) Leitura de `GET pedidos/:id` depois do job, fim a fim pela API:** `titular: null`, `nomeTrocado` e o provedor na
      foto. É a 16.0 que lê esse DTO na tela (`test-engineer` e `privacy-guardian`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) Texto de ano `encerrado` na troca de nome:** a troca não filtra por ano (é por escola), mas nenhum teste mostra uma
      linha de ano encerrado trocada; pede fixture de ano encerrado (`test-engineer`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) Cursor da troca de nome guardado por coluna no pedido:** a noite seguinte a uma interrupção recomeça da primeira
      faixa e só altera o que sobrou. Se a escola tiver tanto texto que a noite não alcança o fim, a coluna nova no pedido guarda o
      cursor (muda o modelo de dados; a causa 3 do runbook cobre o sintoma) (`infra-guardian`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) Ordem de trava pedido → usuário contra o job de arquivo da 13.0:** travar todos os pedidos do titular logo depois
      de `travarVencido` evitaria uma inversão de ordem com o job do arquivo. Sem deadlock medido, e a fila repete (D49); muda a ordem
      de trava de `concluirOutrosAbertos` (`infra-guardian`, 15.0, 1ª rodada).
- [ ] **(F3, 15.0) `#examinar` da troca de nome converte o `jsonb` inteiro a cada faixa:** `octet_length(campo::text)` relê e converte as até 1.000 linhas, e a faixa cortada pelo orçamento relê o mesmo bloco várias vezes. Medido em 574 ms para 1.000 linhas de ~1 MB, dentro dos 2 s; rever com volume real no piloto (`pg_column_size`, ou `limit` menor depois de uma faixa cortada) (`infra-guardian`, 15.0, 2ª rodada).
- [ ] **(F3, 15.0) Migration 0036 fora do horário letivo e com `lock_timeout`:** `auditoria` cresce com o aluno, e o `VALIDATE` do check do autor `rotina` a varre sob trava. Fecha junto do item da 0031, logo abaixo (`infra-guardian`, 15.0, 2ª rodada).
- [ ] **(F3, 15.0) Consulta pronta na causa 6 do runbook da eliminação:** deixar escrita a consulta que devolve só `id` e `octet_length` da maior linha por tabela da escola, para quem opera não montar a query na hora e selecionar a coluna de texto (`privacy-guardian`, 15.0, 2ª rodada).
- [ ] **(F3, 15.0 → 16.0) Registrador desativado entre a leitura e a faixa, na etapa 2 da eliminação:** a faixa falha e a tentativa seguinte assina como `rotina`; sem teste próprio. Entra com a 16.0, quando a tela mostrar o autor (`privacy-guardian`, 15.0, 2ª rodada).
- [ ] **(F3, 15.0) Linha de ~4,9 MB do teste da guarda de bytes da troca de nome:** o teste `a linha sozinha acima do orçamento da faixa…` roda o regex numa faixa só contra o `statement_timeout` de 2 s (margem medida de cerca de dez vezes). Se ficar instável na esteira da spec, baixar a linha para pouco acima de 4 MB (`test-engineer` e `revisor-geral`, 15.0, 3ª rodada).
- [ ] **Migration 0031 fora do horário letivo (F3, 9.0):** `incidente_escola` tem FK para `usuario` e para `escola`, e o `migrar`
      roda numa transação. Antes do staging, aplicar fora do horário letivo e com `lock_timeout`, junto dos índices
      `concurrently` pendentes das migrations 0025 a 0027 (Tech Spec do F3, seção 7c).
- [ ] **Casos de borda do `citaOutraEscola` (F3, 9.0):** `apps/api/src/ops/incidente.test.ts` não fixa três casos em que o
      comportamento de hoje é o lado seguro (recusa): duas escolas do arquivo com o mesmo nome; "Escola Alfa" contra "Alfa Norte"
      num texto "Escola Alfa Norte"; o nome da própria com a fronteira quebrada ("Colégio Ametista Nortex"). Escrever os testes
      quando a função mudar.
- [ ] **(F3, 10.0) Faixa quando a leitura do aviso de incidente falha:** hoje, se `GET /v1/privacidade/incidentes` falha, a
      coordenação não vê aviso nem faixa (a aba Incidentes tem o erro com "Tentar de novo"). Mostrar uma faixa discreta, "Não foi
      possível conferir os avisos de incidente. Abra Privacidade › Incidentes", muda o comportamento da tela e o texto fica a
      decidir com o Gabriel (`frontend-reviewer` da 10.0).
- [ ] **(F3, 10.0) e2e da troca de escola com o aviso pendente na segunda:** a Tech Spec §9 e o comentário de
      `AvisoDeIncidente.tsx` dizem que a troca de escola desfaz o adiamento. O caso pede duas escolas e o segundo fator de novo, mais
      de um minuto de relógio, como `e2e/privacidade.spec.ts › a troca de escola não mostra a retenção…`; o reset do cache na troca
      já é provado ali, com a retenção (`test-engineer` e `revisor-geral` da 10.0).
- [ ] **(F3, 10.0) e2e do professor com incidente pendente na escola:** sem aviso, sem faixa e sem a leitura da lista. Hoje é
      estrutural (a área só monta para a coordenação, e a API recusa pelo papel: `apps/api/test/incidente.int.test.ts`, 9.0); passa
      a valer se alguém mover o aviso para a `CascaDaEscola` (`test-engineer` da 10.0).
- [ ] **(F3, 10.0) "Ficam registrados quem confirmou e quando" sem tela do "quem":** o texto de `TEXTO_DO_QUE_CONFIRMAR_FAZ` promete
      um "quem" que a coordenação não lê em tela nenhuma. Dizer onde ele aparece quando a tela de auditoria da escola existir
      (`privacy-guardian` da 10.0).
- [ ] **(F3, 10.0) Semente de incidente da vitrine:** a foto da tela de incidentes semeia o aviso por SQL solto. Se virar script em
      `tools/vitrine/`, manter texto inventado, sem dado de pessoa (`privacy-guardian` da 10.0).
- [ ] **Prazo do `registro_de_decisao` (F3, 5.0):** `packages/shared/src/privacidade/retencao.ts` (`PRAZOS_FIXOS.registro_de_decisao`) promete à escola «enquanto durar o contrato com a escola, e mais 5 anos», mas o `expurgo_execucao` apaga o registro 5 anos depois de `em`, com o contrato valendo. O registro não tem dado de pessoa (só contagens e ids), então o risco é baixo. Decidir (Joaquim): alinhar o texto ao que o código faz, ou dar ao registro do expurgo uma linha própria em `PRAZOS_FIXOS` (`privacy-guardian` da 5.0)
- [ ] **Thread do Assistente apagada pelo expurgo no instante do envio (F3, 3.0):** a thread vazia e vencida que o expurgo
      apaga enquanto o professor manda a primeira mensagem faz o envio falhar pela FK. Conferir que ele vê um erro tipado e
      que pode reenviar, e não um 500 (`infra-guardian` da 3.0). A seleção da thread vazia filtra `(escola_id, criada_em)`
      pelo índice único da thread, sem índice próprio: rever se a tabela crescer (`revisor-geral` da 3.0)

- [ ] `lista_nome`: índice parcial `(escola_id, usuario_id) where usuario_id is not null`, para a busca da eliminação do
      aluno aprovado (`CicloDeVidaRepository.apagarDaListaDeNomes`) e a FK do `usuario_id` no `delete` do usuário; hoje as
      duas percorrem a lista da escola pelo prefixo de `lista_nome_turma_idx`. Na próxima migration de `lista_nome`
      (`infra-guardian` da 10.0 da A1)
- [ ] Expurgo do `acesso_turma` e do `convite`: `order by least(...)` sem índice; se o "Gerar novo" virar rotina diária por
      turma, um índice de expressão pelo prazo (`infra-guardian` da 10.0 da A1)
- [ ] Encerrar o ano segura, durante a virada, a sala da escola inteira (reivindicação, decisão, lista e acesso esperam o
      `FOR SHARE` do ano): uma linha no runbook e o aviso na tela de Estrutura (13.0) de não encerrar em horário de aula, e a
      duração da virada num log só com contagens (`infra-guardian` da 10.0 da A1)
- [ ] **Índice da lista de professores**: `GET /v1/professores` (A1, 3.0) pagina `usuario` pelo índice `(escola_id, id)` e
      descarta quem não é `professor`: cada página pode ler todos os usuários da escola, alunos inclusive. Barato hoje
      (rota rara, só da coordenação, escola de mil usuários). Com escolas maiores, um índice parcial `(escola_id, id) where
      papel = 'professor'`, conferido com `EXPLAIN` sobre o seed de uma escola grande (`infra-guardian` da 3.0)
- [ ] **Eliminar escola apaga também o resto de uso dela**: a pasta vazia `escolas/<id>/` (o SeaweedFS só a tira da listagem
      com o `DeleteObject` da própria pasta) e os contadores `uso:*:<id>:*` do Redis de fila. Hoje a consolidação pula e conta
      essa escola toda noite como `escola_inexistente` (correção `2026-09-25-consolidacao-para-na-escola-inexistente`), e o
      sinal fica misturado com o caso que o runbook manda investigar (banco errado, restauração pela metade). Desde a correção
      `2026-09-25-acabamento-da-a0b`, se todas as escolas encontradas numa noite forem eliminadas (uma noite sem requisição
      de escola nenhuma basta), o resto de uso também derruba o job (`uso.nenhuma_escola_no_banco`). Vai na spec da
      eliminação (`privacy-guardian` e `infra-guardian` da correção)
- [ ] Alerta para muitos `login.externo{resultado="provedor"}` (erro, prazo ou discovery do Google ou da Microsoft), com linha no runbook: hoje a métrica existe, mas nada avisa quando o login pela conta da escola começa a falhar em massa (revisão da 13.0)
- [ ] Login pela Microsoft: passar a exigir a claim `xms_edov` (e-mail de domínio verificado) para ligar professor pelo e-mail. Hoje o e-mail vale como verificado porque o tenant já foi conferido, como a Tech Spec define; com a claim, um administrador do tenant da escola não consegue pôr o e-mail de outra professora num usuário e ligá-lo à conta dela (revisão da 13.0)

- [ ] **Reescrever o passo de `docs/runbook.md:276`, que é impossível de seguir.** Ele manda "olhe a
      borda (`docker compose logs --since 10m borda`)" para descobrir de onde vem uma varredura de
      endereço de escola — mas o log da borda não tem, e **por desenho não pode ter**, IP nem URL de
      requisição (regra 20, item 9; `infra/Caddyfile` exclui `http.log.access`, `http.log.error`,
      `reverse_proxy` e `admin.api`). Quem opera chega num beco. O conserto é dizer onde a informação
      está de verdade (o registro de acesso da aplicação, `docs/lgpd.md:76`), **nunca** religar log de
      requisição na borda. Achado pelo `infra-guardian` na correção
      `2026-09-22-log-da-borda-afogado-pela-sonda-do-proprio-container`

- [ ] **`infra/scripts/ensaio-alertas.ts:404` recria `api-1` e `api-2` com `--force-recreate`**, e as duas
      publicam porta (`infra/compose.yml:197,211`). É a mesma classe da corrida de porta corrigida em
      22/09/2026 (`tasks/correcoes/2026-09-22-corrida-de-porta-na-observabilidade.md`), e o que segura o
      item é só isto: **não há vermelho medido** ali. Nenhuma atenuante de desenho o distingue — o
      `up --force-recreate` do ensaio sobe o novo sem esperar o anterior soltar a porta, exatamente como
      o que foi consertado. Se aparecer, o conserto é o mesmo `recriarDoZero` de
      `tools/testes/compose.ts`, com um invólucro para a assinatura do ensaio, que leva a sobreposição
      de ambiente na frente (`(...argumentos) => composeCom(sobreposicao, ...argumentos)`). Apontado
      pelo `test-engineer` na correção

- [ ] **Recontar o número de linhas do docstring de `tools/ci/compose.ts`** quando a correção do
      `--tail` for aberta. Ele diz que os cinco logs de terceiro truncados somam 149.322 linhas; com o
      ruído do `admin.api` fora, cai para algo em torno de 115 mil — mas isso é **subtração, não
      medição**, e o `infra-guardian` exigiu recontagem numa execução real antes de mexer na régua

- [ ] Pôr `--timestamps` no despejo de log de `infra/scripts/carga.ts:304` e
      `infra/scripts/carga-login.ts:444`, que ainda usam `logs --no-color --tail 100`. É o mesmo
      defeito da correção `2026-09-21-log-da-falha-sem-carimbo-de-hora`, que consertou só os dois
      scripts da esteira; o padrão certo já existia no despejo de
      `aguardarSaudavel` (`tools/testes/compose.ts`). Sem carimbo
      uniforme, o log de um ensaio de carga não cruza com o instante do que falhou

- [ ] **Job `infra` da esteira perto do teto, sem guarda.** *(Reduzido no fechamento da F4, 14/11/2026: o job foi dividido em fatias, com a guarda de fatia vazia e a divisão em `vitest.config.ts:15-17`; na execução 43337792191, sobre `da056b4`, as fatias de infra levaram 10, 15 e 23 min, dentro do prazo de 45. Resta a guarda que ligue o tamanho de cada fatia ao prazo e os comentários de duração vencidos, abaixo.)* Leva de 29 a 30 min desde `3aeec3b` (tarefa 9.0 da A1),
      contra 22 a 23 min antes (30 min na execução 37001095812, do commit `241ba1c`); o teto é de 45 min e nenhuma
      guarda liga o tamanho da suíte a ele, como a de `tools/ci/esteira.test.ts` passou a fazer com o e2e. E os
      comentários que dizem quanto ele leva venceram: "uns 11 min" e "uns 16 min" em `.github/workflows/ci.yml:54-55`,
      e "uns 16 min" em `vitest.config.ts:7`, `README.md:60` e `.claude/rules/40-testes.md:102`. Na mesma correção, a
      frase do `docs/runbook.md` ("Esteira vermelha no e2e") que diz que a guarda do teto "reprova no portão local":
      está certa e incompleta, porque o teste é de unidade e reprova também no job `verificar` (`test-engineer` e
      `infra-guardian` da correção `2026-10-02-teto-do-e2e-na-esteira`). Destino: correção própria por `/corrigir`,
      antes da próxima tarefa que acrescentar teste com espera de relógio em `infra/**/*.int.test.ts`

- [ ] **`npm ci` das imagens na esteira sem nova tentativa.** Em 12/10/2026 o job `e2e 3/4` caiu duas vezes na
      construção das imagens, antes de qualquer teste, com `npm error code ECONNRESET` e `network aborted`: na
      execução 38261610727, 1ª tentativa (`4956a51`; imagem `despachante`, `npm ci --omit=dev`), e na 38279991501,
      1ª tentativa (`bbae49e`; imagem `worker-lote`, `npm ci --ignore-scripts`). A segunda passou na 2ª tentativa sem
      mudança de código. Os seis `RUN npm ci` de `infra/docker/servico.Dockerfile` (um no `base`, um em cada alvo de
      produção e um na `web`) rodam uma vez só, e a esteira constrói as imagens do zero em cada
      job que sobe o compose (`up --build`, `tools/ci/prazo-do-e2e.ts:143`): uma queda de rede do registro derruba o
      job e custa uma reexecução à mão, com a esteira vermelha no meio. Saídas, a medir numa correção por `/corrigir`
      (`infra-guardian`): `fetch-retries` e `fetch-retry-maxtimeout` do npm maiores nesses `RUN`; cache do npm no
      BuildKit (`--mount=type=cache`), com cache de camada na esteira; ou nova tentativa da construção em quem a
      chama. Nenhuma pode esconder falha que não é de rede: a nova tentativa vale só para erro de rede, com teto, e
      deixa a linha no log. O `npm ci` dos próprios jobs (`.github/workflows/ci.yml:34,50,67,97`) tem o mesmo risco,
      e `tools/ci/esteira.test.ts:130` fixa os comandos de cada job
- [ ] **`imagensDosServicos` com compose vazio ou sem `services`.** `tools/ci/compose.ts` lê o compose por
      `parse(texto, { merge: true })`, que devolve `null` para texto vazio e `undefined` para a chave que falta; a
      desestruturação quebra com `TypeError` em vez de dizer qual arquivo veio sem serviços. Hoje todo chamador passa
      `infra/compose.yml`. Quando algum passar outro compose: erro explícito com o nome do arquivo, com teste e
      mutação próprios (achado do `infra-guardian` na 1ª rodada da 90.0)

**Ao ligar HTTPS na borda do staging, as quatro coisas abaixo são da mesma tarefa.** Estão separadas
porque item único vira execução parcial. Motivo e medição de cada uma em
`tasks/correcoes/2026-09-22-log-da-borda-afogado-pela-sonda-do-proprio-container.md`, seção "O que fica
para o staging".

- [ ] Acrescentar **`http.stdlib`** ao `exclude` do `log default` em `infra/Caddyfile`. É o único vetor
      restante de endereço de cliente no log da borda, e ele vai **dentro do `msg`**
      (`"http: TLS handshake error from <ip>:<porta>"`), sem chave — cego às negativas por nome **e** à
      negativa por forma. Em HTTP/1 sem TLS não dispara (medido); com TLS, dispara. E no staging o log
      do Docker vai para o Alloy e o Grafana Cloud (`notas-staging.md:53,55`), o que torna a linha dado
      retido e pesquisável. **Não** excluir o logger pai `http` no lugar dele: a exclusão por prefixo
      não arrasta filho (medido com `admin`/`admin.api`), e excluir `http` seria pior
- [ ] **Converter** a negativa por forma de `infra/test/borda.int.test.ts` em asserção **positiva**
      sobre os campos que o log de acesso passa a guardar. Apagá-la reabre a família de cinco
      armadilhas que a correção fechou
- [ ] Somar **`user_id`** e **`resp_headers`** à lista de chaves proibidas nesse momento. A âncora atual
      (`"(remote_ip|...)":`) não pega `resp_headers`, porque exige que o grupo comece logo depois da aspa
- [ ] Trocar o guarda de texto de `tools/ci/borda.test.ts` por um `toEqual` sobre `logging.logs` do
      `caddy adapt`, que é imune à formatação do arquivo (espaço, tabulação, coluna 0, CRLF, bloco
      aninhado) e mostra a configuração **efetiva** — inclusive o `health_checker` que o próprio Caddy
      acrescenta ao `exclude`. Roda em `test:infra`, não no portão rápido: custa o binário do Caddy

- [ ] **Pedir o parecer do advogado sobre o art. 24 do ECA Digital** (D84): é bloqueio do portal da família (F19) e do Tutor (F9) no piloto.
      Os itens ligados (arts. 17 e 18 e a busca para até 16 anos) vão no mesmo pedido (`docs/decisoes-em-aberto.md`)
- [ ] **Chave por escola do Tutor, no painel da Operação** (D84, D76): desligada por padrão, ligada só depois do contrato de IA no Brasil, da AIA e
      do parecer. Soma-se à suspensão por função (D9) e à política por turma (F9). Entra na F9 ou antes, junto do painel
- [x] **Imagem da folha de resposta na tabela de dados de `docs/lgpd.md`** (D83, D89, F6b; entrou com a Tech Spec da F6b): a linha diz que ela fica só na
      memória da página, no aparelho do professor, sem envio nem gravação; entra com as outras linhas do PRD da F6b (seção 8),
      antes da migration dela (regra 20, item 1)
- [ ] **Escolher o provedor da VPS de produção** (D82, 03/11/2026): região Brasil (D28), processamento no Brasil
      para conversa de aluno (D62), snapshot e backup fora da VPS, e a borda (o túnel da Cloudflare era o desenho
      da VM de casa). Antes de o F18 começar
- [ ] **Onde este arquivo diz "staging", vale a VPS de produção do F18** (D31 revista em 24/10/2026 e D82): o item
      "antes do staging" vale antes da produção na VPS. O provedor de nuvem, com Postgres + pgvector, Redis e storage
      S3 gerenciados (D26, D28), é escolhido na migração para a AWS (D42). O Redis da VPS fica na mesma máquina da
      API, e o corte de 100 ms do cliente do login é ensaiado nela (`infra-guardian`)
- [ ] **Bloqueio de IP na borda contra ataque ao código da turma** (A1): na A1 não existe, e a resposta é revogar os
      acessos da escola (`docs/runbook.md`, "Código da turma errado em massa numa escola"). Entra com o staging e o
      provedor (D42), com finalidade e prazo de remoção no `docs/lgpd.md` antes do primeiro uso, na regra do provedor
      e nunca em arquivo versionado (o repositório é público), sem ler as chaves `rl:ip` à mão (`privacy-guardian`)
- [ ] **Valores que o staging e a produção não herdam do `.env.example`**, e que fazem o boot falhar
      de propósito se forem copiados. Hoje são três, e a lista é executável em `apps/api/src/config.test.ts`
      ("o .env.example não sobe em produção"), que falha quando outra variável entra na mesma classe:
      `LOGIN_REDIS_PRAZO_MS` (no máximo 100; o exemplo tem 2000, que só vale em `local`) e os dois
      emissores do login pela conta da escola, `LOGIN_EXTERNO_GOOGLE_EMISSOR` e
      `LOGIN_EXTERNO_MICROSOFT_EMISSOR`, que apontam para o `oidc-falso` em http e precisam de https.
      Em produção soma a quarta, `ROTAS_SINTETICAS`, que o exemplo deixa ligada.
      **A lista é do que o boot recusa, e é a parte fácil.** A perigosa é o que ele *aceita*:
      `IDENTIDADE_CHAVE_ASSINATURA`, `LOGIN_CHAVE_CONTADOR`, `IDENTIDADE_CHAVE_CIFRA_V1` e os segredos
      do login externo têm 32+ caracteres e sobem em produção sem reclamar, sintéticos como estão. A
      lista de criação do staging precisa das duas metades (`test-engineer`).
      E, sob pressão, a saída errada é baixar o `AMBIENTE` para `local`, que destravaria junto
      `LOGIN_PROTECAO_DESLIGADA` e `ROTAS_SINTETICAS`: escrever isso na lista antes de alguém
      precisar dela (`infra-guardian`)
- [ ] Tirar `MONTAGEM_DE_TESTE.prazoDoRedisDeLoginMs`, que ficou quase redundante com
      `LOGIN_REDIS_PRAZO_MS`: os dois valem 2 s no compose de teste, e por isso a precedência do `??`
      em `sessao.module.ts` não tem teste que a prove. São sete arquivos de teste, mecânicos — era
      limpeza fora do escopo da correção de 22/09 (`test-engineer`, rodadas 3 e 4)
- [ ] Contrato com provedor de modelo: **garante processamento no Brasil para conversa de
      aluno** (D62), veda treinamento, permite serviço usado por menor,
      limite de tokens por minuto compatível com o pico (~1,5 mi/min em 10 escolas pela
      estimativa do `docs/infra.md`; a análise de 13/09/2026 chegou a ~2,8 mi com premissa
      mais realista), e região de processamento (D29)
- [ ] Provedor de modelo de reserva configurado e testado
- [ ] Antes da primeira escola real: alerta para rotina do sistema que parou de rodar
      (`sistema.consolidar-uso`, `sistema.expurgar-jobs`, `sistema.expurgar-acesso` da 17.0), por exemplo métrica com o horário do
      último sucesso e regra `time() - x > 26h`, com entrada no `docs/runbook.md` (pendência da 11.0
      registrada na 13.0; dono: Joaquim). Precisa pegar também a rotina que roda e falha: a consolidação falha com
      `uso.nenhuma_escola_no_banco` quando o worker aponta para o banco errado (correção `2026-09-25-acabamento-da-a0b`),
      e hoje isso só aparece em `job_registro`
- [ ] Rodar a avaliação de `docs/avaliacao-de-modelos.md` com Maritaca e Gemini (D37)
- [ ] Perguntar à Maritaca, por escrito, se o contrato cobre dado de aluno menor de idade e
      se garante processamento só no Brasil (o DPA de agosto/2026 lista Brasil, EUA e UE)
- [ ] Verificar os termos do Vertex AI para serviço usado por menor e se processa em São
      Paulo (a Gemini API do AI Studio veda esse uso)
- [ ] Com contador: tributo sobre IA faturada do exterior contra faturamento local, e regime
      tributário (Simples com fator R, Lucro Presumido, CBS de 2027)
- [ ] Levantar a região de processamento dos provedores e se a rede pública aceita
      transferência internacional de dado minimizado
- [ ] Escolher ferramenta de observabilidade e de alerta no celular (região Brasil ou
      hospedada por nós)
- [ ] Levantar com a escola piloto: horário letivo real, banda da rede, se há proxy ou
      filtro de conteúdo que bloqueie WebSocket
- [ ] Antes do piloto: canal e texto para avisar as escolas de incidente
      (`docs/runbook.md:198`, pendência da validação do F0)
- [ ] Validar a FK de `escola_id` das tabelas do F0, numa migration de deploy fora do horário
      letivo (regra 80, item 9). A migration 0006 acrescentou as três restrições `NOT VALID`:
      elas já barram escrita nova, mas as linhas anteriores ao F1 nunca foram conferidas.
      Antes de rodar, esta consulta precisa dar zero em cada tabela:

      ```sql
      select 'job_registro' as tabela, count(*) from job_registro j
        where j.escola_id is not null and not exists (select 1 from escola e where e.id = j.escola_id)
      union all select 'configuracao_operacional_escola', count(*) from configuracao_operacional_escola c
        where not exists (select 1 from escola e where e.id = c.escola_id)
      union all select 'uso_infra_diario', count(*) from uso_infra_diario u
        where not exists (select 1 from escola e where e.id = u.escola_id);
      ```

      Com zero, a migration é `ALTER TABLE <tabela> VALIDATE CONSTRAINT <nome>_escola_id_escola_id_fk`
      nas três, uma por vez (dono: Joaquim)

- [x] **A página pública da sala só com a 7.0 junto** (A1, tarefa 5.0; `infra-guardian` e `privacy-guardian`). Feito na
      7.0: o contador de código errado por escola com a espera de 1 s, o de matrícula errada por nome e o de hash sem pedido
      por turma (`apps/api/src/sala/sala-rate-limits.ts`). O alerta e o comando de revogar ficam na 9.0. Até a
      7.0, a busca pelo código em `salas/abrir` só tem o `rl:ip` anônimo, e quem sabe o slug de uma escola pode tentar
      códigos de vários IPs para listar os nomes livres. Nenhum staging exposto nem dado real sem o contador de código
      errado por escola e a espera de 1 s da 7.0 (dono: Joaquim, no portão do staging). O mesmo vale para
      `salas/reivindicar` (6.0): até o contador por nome da 7.0, quem tem um código válido pode tentar matrículas num
      nome livre, e cada tentativa só custa um hash, segurado pelo `rl:ip` e pela vez da escola no semáforo
      (`infra-guardian` e `privacy-guardian` na 6.0)
- [ ] **`rl:ip:sala` próprio** (Tech Spec da A1, 7c; `infra-guardian` na 5.0): `salas/abrir` divide o `rl:ip` anônimo
      com as outras rotas anônimas, e a folga (cerca de 1.300/min contra 3.000/min) vale para uma escola. Gatilho: rede
      com várias escolas atrás do mesmo IP de saída, ou o F2, o que vier antes (dono: Joaquim)
- [ ] **Prender o `AcessoDaSala` ao `sala` no teste de arquitetura** (`privacy-guardian` na 5.0): ele sai do
      `SessaoModule` global, e só o `SalaModule` deve injetá-lo, porque abre contexto de escola sem usuário. A 5.0
      exigia o `architecture.test.ts` sem mudar; a asserção entra na próxima tarefa que tocar o teste, e prende também o
      `anoLetivoId` de `naEscolaSemUsuario` a `sessao/tenant/acesso-da-sala.ts`, o único caminho que põe o ano no contexto sem
      usuário (`privacy-guardian`, 2ª rodada) (dono: Joaquim)
- [ ] **Alinhar os pacotes `@nestjs/*` na mesma versão** (`infra-guardian` na correção
      `2026-10-06-audit-proxy-addr-e-multer`): o `@nestjs/platform-express` subiu para 12.1.2 para fechar o aviso do
      `multer`, e `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-socket.io` e `@nestjs/websockets` ficaram em
      12.0.1. Funciona porque o que a 12.1.2 importa de `@nestjs/common/internal` existe na 12.0.1, mas esse módulo é
      interno do Nest, e um `npm update` de um lado só pode quebrar sem aviso de peer. Daqui em diante os pacotes do Nest
      sobem juntos; o alinhamento entra na próxima tarefa que tocar dependência (dono: Joaquim)
- [ ] **(F3, 18.0) A releitura de 10 s de "Meus dados" não tem teto de tentativas** (`frontend-reviewer`, 1ª rodada): o relógio é
      o `agendarRelitura` da 16.0, compartilhado com a tela da coordenação; teto ou espaçamento crescente é decisão dos dois
      usos, pela regra 80 (dono: Joaquim)
- [ ] **(F3, 20.0) `INTERVALO_DA_ATIVIDADE_MIN` copiado em dois specs de e2e** (`test-engineer` e `revisor-geral`, 1ª rodada):
      `e2e/acesso-suspenso.spec.ts` e `e2e/inatividade.spec.ts` repetem o 5 min do relógio de inatividade, que vive em
      `apps/web/src/sessao/idle-timeout.ts` (importa React e `api/sessao`, e não carrega no Node do Playwright). Vale quando a
      constante for para `packages/shared` (dono: Joaquim)
- [ ] **(F3, 20.0) Teste de `deveTentarDeNovo` com `ACESSO_SUSPENSO`** (`infra-guardian`, 1ª rodada): a garantia de "nenhuma nova
      tentativa" depende só da lista fechada de códigos de `apps/web/src/api/query-client.ts`; um teste dela, com
      `ACESSO_SUSPENSO`, a prende. O arquivo não é da 20.0: a tarefa que o tocar cobre (dono: Joaquim)
- [ ] **(F3, 20.0) Componente comum para `SemDesafio` e `AcessoSuspenso`** (`revisor-geral` e `frontend-reviewer`, 1ª rodada): o
      link "Ir para a entrada" e o aviso com o token `pendente` se repetem nas duas telas; um componente comum, ou um
      token/variante "aviso", vale quando houver uma terceira tela igual (dono: Joaquim)
- [ ] **(F3, correção da ordem da lista de pedidos) `ne(titularId)` sem teste que o distinga da exclusão pela conta**
      (`test-engineer`, `privacy-guardian`, `tenancy-guardian` e `revisor-geral`, 1ª rodada): em
      `apps/api/src/privacidade/pedidos.repository.ts`, `listar`, a cláusula `ne(pedidoTitular.titularId, deQuemPediu.usuarioId)`
      apagada deixa tudo verde, porque a exclusão pela conta cobre o mesmo caso; só se distinguem quando quem lê não tem
      `conta_id`, e `escolaComPessoas` não semeia isso. Falta um caso de integração com quem lê sem conta, para a cláusula não
      sair por engano. A cláusula é da 11.0 e não é do diff da correção. Momento: validação do F3 (dono: Joaquim)
- [ ] **(F3, correção da ordem da lista de pedidos) Índice `(escola_id, chegou_em, id)` em `pedido_titular`**
      (`infra-guardian`, 1ª rodada): a página de pedidos ordena por `(chegou_em desc, id)` sem índice próprio, sobre os pedidos
      de uma escola (dezenas por ano). Se o volume de rede pública mostrar custo, é migration de expansão só com o índice.
      Gatilho: `EXPLAIN` com dado sintético no volume de rede pública (dono: Joaquim)
- [ ] **(F3, validação, rodada 2, m1) Pedido registrado depois do encerramento do ano, por tipo:** em
      `apps/api/test/pedido-titular.int.test.ts:1061` o caso registra só um pedido de compartilhamento, e o e2e, um de
      correção. Nenhum teste registra eliminação, acesso ou portabilidade com o ano `encerrado`; o `Validador` conferiu os
      três à mão pela API. Acrescentar uma eliminação e um acesso ao caso, na próxima correção ou tarefa que mexer nos
      Pedidos (dono: Joaquim)
- [ ] **(F3, validação, rodada 2, m2) "Sem turma neste ano" quando não há ano em curso:**
      `apps/web/src/areas/coordenacao/privacidade/textos-dos-pedidos.ts:58`. "Sem turma" basta. Na próxima correção ou
      tarefa que mexer nos Pedidos (dono: Joaquim)
- [ ] **(F3, validação, m3 a m6) Telas da Privacidade:** o m3 foi feito na tarefa 12.0 da X2 (`telas-da-coordenacao`): a lista de
      pedidos tem a coluna "Prazo" e o vencido diz "vencido há N dias". O m6 foi para a X1 (tarefa 11.0, título visível em toda
      tela); o m4 e o m5 pedem campo no DTO e continuam sem spec: o m4 na próxima tarefa que mexer em `packages/shared/src/privacidade/titular.ts`, e o m5 na próxima que mexer em `AcoesDoPedido.tsx` (dono: Joaquim).
      (m3, feito) a lista de pedidos não mostrava o prazo nem destacava o vencido: a correção vencida há 5 dias aparecia só como
      "Recebido"; (m4) o DTO do pedido não leva `eliminarEm` (`packages/shared/src/privacidade/titular.ts`), e o detalhe diz
      "7 dias depois do registro" sem dizer o dia; (m5) "Baixar a versão da escola" aparece também com o titular de conta
      ativa, e aí sempre falha, com o texto certo (`AcoesDoPedido.tsx:279`); (m6) na área do professor, "Meus dados" não tem
      título à vista (`apps/web/src/components/meus-dados/MeusDados.tsx:189-191`). Fotos e detalhe em
      `tasks/prd-lgpd-e-titular/validacao.md`, seção 4 das duas rodadas (dono: Joaquim)
- [ ] **(X2, 12.0) A lista de pedidos mistura dois formatos de data na mesma linha:** "Chegou em" diz "14 de outubro de 2026" e o
      prazo diz "até 29/10/2026" (`textoDoPrazo`, em `apps/web/src/areas/coordenacao/privacidade/textos-do-pedido.ts`). O
      formato curto é o do prazo em toda a Privacidade, e mudar o texto mexe nos testes e nos e2e que o afirmam. Na próxima
      tarefa que mexer em `textos-do-pedido.ts` (dono: Joaquim)
- [ ] **(X2, 6.0) Três recomendações que a tarefa deixou para depois:** (a) o selo da situação na tabela de Professores diz a
      frase inteira de `TEXTO_DO_ESTADO_DO_PROFESSOR`; selos curtos ("Ativo", "Convite em aberto", "Convite vencido"), com
      a frase no painel, mudam o texto de tela e o que o e2e confere, e a 6.2 manda esse texto na tabela (o Arquiteto decide); (b) a barra de abas de `Estrutura.tsx` a 360 px derruba "Material" para a segunda linha; (c) o
      clique duplo no nome da linha pode empilhar dois passos iguais no histórico (`abrirPainel` em `Professores.tsx`),
      risco baixo, cobertura extra; (d) no caso dos homônimos de `Professores.test.tsx` o id sai de
      `localizacao.history?.at(-1) ?? ''`, e com o histórico vazio o teste falha sem dizer por quê: uma asserção de que o
      endereço contém `professor=` antes de ler o id (na próxima tarefa que tocar o arquivo, a 7.0); (e)
      `e2e/lista-da-turma.spec.ts:646` devia conferir que o painel daquele professor abre antes do `goBack`, já que o
      link da turma passou a levar ao painel (spec da 9.0); (f) `e2e/professores.spec.ts:1108`: o `toHaveCount(0)` logo
      depois do `goBack` pode passar antes de um painel reabrir, e uma espera curta pelo título da lista deixaria a
      intenção clara (dono: Joaquim)
- [ ] **(X2, 7.0) Recomendações que a tarefa deixou para depois:** (a) o vazio "Crie uma turma primeiro" do painel do professor
      não diz onde criar a turma, e "Nenhuma turma." poderia convidar ("Nenhuma turma ainda. Use Acrescentar turma."),
      só quando o botão existe: um link para a aba Turmas fecha o próximo passo; é texto e caminho de tela, que o
      Arquiteto decide, junto com a 8.0 (`frontend-reviewer`, 1ª rodada; `PainelDoProfessor.tsx` e
      `o-que-falta-para-alocar.ts`); (b) o selo do vínculo do painel repete o de `ProfessoresDaTurma.tsx`, mudando só os
      textos: uma peça só, recebendo o mapa de textos, e o ternário que repete `<Estado>` em `SeloDoVinculo` pede um
      comentário de uma linha ou o tipo corrigido (`revisor-geral`, 1ª rodada; mexe na lista da turma e refaz os blocos
      de mutação do selo); (c) o selo "ATIVO." sai com ponto final, vindo de `convite-de-professor.ts` na 6.0
      (`frontend-reviewer`, 1ª rodada); (d) o e2e do contestado não confere o complemento que o professor escreveu: estender
      `contestarVinculosNoBanco` para gravá-lo (`test-engineer`, 1ª rodada); (e) `modal-dialog.ts:26` e `modal-dialog.test.ts:31` ainda dizem que o miolo do painel é `tabIndex={-1}`, fora da ordem do Tab (hoje é `tabIndex={0}`): tirar "o miolo do painel" dos dois comentários (`revisor-geral` e `test-engineer`, 2ª rodada); (f) o caso "abrir de novo com o diálogo ainda aberto é uma abertura nova" de `PainelDoProfessor.test.tsx` só funciona no jsdom, onde o fundo não fica inerte: o nome deveria dizer que prova a garantia defensiva da `key`; e o bloco de mutação `if (falhou !== undefined)` poderia trocar por `if (false)`, para o vermelho vir só da regra (`test-engineer`, 2ª rodada)
- [ ] **(X2, 8.0) Recomendações que a tarefa deixou para depois:** (a) a tabela de Material não tem o teto de linhas com
      "Mostrar mais" que a Tech Spec §7 prevê (`frontend-reviewer`, 1ª rodada); (b) a barra de abas da Escola quebra em duas
      linhas no celular, nas três abas: é da moldura (`frontend-reviewer`); (c) o texto de "sem disciplina na escola" cita
      "Escola › Turmas" sem link: pede navegação, que o Arquiteto decide (`frontend-reviewer`); (d) o "Tentar de novo"
      de um material que falhou troca o antigo pelo novo com um segundo pedido e engole o erro da exclusão: a API deveria
      fazer a troca numa operação só, com auditoria ligando os dois, e a tela avisar se a exclusão falhar (`privacy-guardian`;
      muda o contrato da API); (e) o texto de conflito do envio em `material-envio.ts` diz "lista abaixo" com o formulário
      num diálogo, e `origemDoMaterial` e o ramo `'Falhou'` de `textoDoEstado` são código morto: acertar na próxima tarefa
      que abrir esse arquivo (`revisor-geral`); (f) `fila-da-coordenacao.ts:121` escreve `'material'` à mão em vez de
      `PARAMETRO_DO_MATERIAL` (`revisor-geral`); (g) a 360 px o campo "De quem é o material" não comporta a opção "Material de
      autoria de professor da escola" (42 caracteres) numa linha só: o texto fica cortado no celular; encurtar o nome em
      `NOME_DA_TITULARIDADE` (`packages/shared`) ou deixar o campo quebrar linha (dono: Joaquim e Gabriel). Ao
      corrigir, o e2e "cabe inteiro" passa a medir também no `celular` e muda de nome (hoje sai no celular e
      mede só a largura do computador); (h) uma recusa que chega depois da troca de sessão ainda pode entrar na
      tabela de quem entrou depois: pede um contador de sessão no `Material` e um caso de teste (`privacy-guardian`, 2ª); (i) o comentário de `Material.tsx` sobre a troca de sessão cita "regra 20, item 15"; a
      justificativa certa é a regra 10 e o RF14 que `sessao.ts` já cita (`privacy-guardian`, 2ª); (j) as escolas
      da vitrine não têm material: o Validador fotografa a tabela com linhas e o painel no fim da spec
      (`frontend-reviewer`, 2ª); (k) `techspec.md` §7 ainda diz que Material tem teto de linhas com "Mostrar
      mais": ajustar no próximo commit de documento da spec (`revisor-geral`, 2ª); (l) ajustes de teste: o bloco
      de `abrirPainel` pode manter o id e acrescentar o título; o "+24" do e2e "cabe inteiro" é estimado e só se
      mede de outro jeito se ficar instável; o teste de troca de sessão usa um `vi.mock` que guarda os ouvintes,
      e sairia se `api/sessao` tiver função pública que dispare a troca (`test-engineer`, 2ª)
- [ ] **(F3, validação, m7) `IA_LATENCIA_FALSA_MS` obrigatória sem aviso no `README.md`:** `infra/compose.yml:211` exige a
      variável, e quem sobe o compose pela primeira vez não é avisado. Uma linha no `README.md` (dono: Joaquim)
- [ ] **(F3, validação, m8) A vitrine não semeia nada da Privacidade:** `tools/vitrine/escola.ts` monta a escola sem pedido,
      incidente nem empresa, e o `Validador` semeou à mão, nas duas rodadas, para fotografar as telas. Junta-se à semente de
      incidente da 10.0, acima: texto inventado, sem dado de pessoa (dono: Joaquim)
- [x] ~~(F3, fechamento) "Critério de conclusão" com as caixas em branco em documentos de tarefa~~ — resolvido na
      retrospectiva do F3 (11/10/2026): eram oito documentos, não três, e a seção saiu do modelo de tarefa
      (`tasks/prd-lgpd-e-titular/retro.md`, proposta 5). Os documentos antigos ficam como estão
- [ ] **(F3, fechamento) Comentários que falam em "grupo Conformidade":** `apps/web/src/areas/navigation.ts:38` e
      `apps/web/src/paths.ts:80` descrevem um grupo que a lateral não tem (a decisão dos grupos está em "Marca e
      interface", abaixo, até o PRD do F12). Acertar o comentário na próxima tarefa ou correção que abrir esses arquivos
      (dono: Joaquim)
- [ ] (correção `2026-12-01-ws-audit`, revisor-geral e infra-guardian, 1ª, 01/12/2026) **Duas versões do `ws` no lock, e a cópia `dev` (8.21.3) segue vulnerável.** Quando o
      `socket.io-client`/`engine.io-client` aceitar `ws ^8.23.0`, subir também essa cópia (`npm update`, só o lock) para o lock voltar a ter um `ws` só e o caso de
      `tools/ci/dependencias.test.ts` deixar de filtrar a cópia `dev`. Depende de versão que ainda não existe (dono: Implementador, na próxima subida do `socket.io`)
- [ ] (correção `2026-12-01-ws-audit`, infra-guardian, 1ª, 01/12/2026) **A imagem `web` leva o `ws` 8.21.3 e o `npm audit --omit=dev` não a cobre.** O
      `infra/docker/servico.Dockerfile` (linha 104, `vite preview`) roda `npm ci` sem `--omit=dev`; o `ws` ali é só cliente, então não há mudança de comportamento agora, mas a
      guarda de dependências não vê essa imagem (dono: Implementador, infra)

## Processo e dívida do F0

- [x] **(F3, retro, M1) O portão da tarefa confere as mutações:** feito em 11/10/2026 (D79,
      `tools/processo/mutacoes.ts`). Medido no térreo: três mutações, uma delas de integração, somaram 15 s ao portão.
      Falta a prova numa tarefa inteira: quantas reprovações do `test-engineer` ele evita
- [x] **(F3, retro, M2) Fuso nos testes:** feito em 12/10/2026
      (`tasks/correcoes/2026-10-12-fuso-nos-testes.md`). A unidade roda em `TZ=Asia/Tokyo` (`vitest.config.ts`); o
      vermelho de `textos-do-pedido.test.ts` era do teste (13 h e 18 h de UTC são o mesmo dia só em São Paulo); o
      Postgres do compose declara `timezone=America/Sao_Paulo` na linha de comando (`POSTGRES_FUSO`, no `.env.example`),
      e `tools/testes/fuso.test.ts` e `fuso.int.test.ts` provam a unidade e o banco vivo. Ficam de fora, de propósito:
      o fuso da **integração** (herda o do computador; fixar um longe de -03 ali é um lote vermelho que ninguém mediu),
      o do `compose.carga.yml` (troca o `command` inteiro) e o dia que a web mostra, que é o do navegador
      (`formatarDiaDoInstante`) e, se virar o de São Paulo, é decisão de produto. **Falta, no staging (D42):** o Postgres
      gerenciado (D26) costuma vir em UTC; declarar nele `timezone=America/Sao_Paulo`, para o banco que a escola usa seguir o
      mesmo dia do banco em que o teste roda. Sem isso, o `check` de `pedido_titular.chegou_em` (`0032_pedido_titular.sql`)
      aceita, entre 21 h e meia-noite, um dia de São Paulo à frente (a API recusa antes: `privacidade.service.ts`), e
      um `current_date` ou `::date` que entre sem fuso declarado muda de dia na produção sem o teste ver (dono: Joaquim)
- [x] **(F3, retro, M4) Condição de tela provada sem navegador:** feito em 12/10/2026
      (`tasks/correcoes/2026-10-12-teste-de-componente.md`). `jsdom` e `testing-library` entram como dependência de
      desenvolvimento do `@educa/web`, e o projeto `unidade` passa a incluir `*.test.tsx`: o portão da tarefa, a esteira
      e as mutações já o alcançam. O arquivo pede o ambiente na primeira linha (`// @vitest-environment jsdom`), e a
      unidade da API e dos pacotes continua no Node. O auxiliar `apps/web/src/__fixtures__/render-screen.tsx` dá a rede falsa, a
      sessão aberta e o cliente de consultas da aba; o primeiro caso é o de `ListaDePedidos.test.tsx` (estados, rótulo e
      o que cada papel vê, em 1 s). **Falta, por outra mão:** a linha "estados da tela" do modelo de tarefa
      (`.claude/skills/criar-tasks/`) passar a pedir teste de componente para a condição e e2e para o fluxo; e o `jsdom`
      não faz layout, então "texto cortado" e "celular espremido" continuam sendo da vitrine e do e2e. Da revisão da
      correção, **para quem pegar o resto**:
      - quando a linha "estados da tela" mudar, ela deve citar `apps/web/src/__fixtures__/render-screen.tsx`, para não nascer um
        segundo auxiliar, e conferir se o `jsdom` 30 já cobre o `showModal` do `DialogoDeDecisao` (hoje o diálogo fica
        no e2e);
      - a primeira tarefa que alterar a `ListaDePedidos` ou o `DialogoDeDecisao` leva os casos que a correção deixou:
        dois alunos com o mesmo nome (a marcação é por id), releitura que falha com a lista na tela ou lida e vazia, o
        limite de 40 marcados, "há mais pedidos" e o anúncio dos pedidos novos na região viva;
      - o `engines` da raiz (`>=22.18.0 <23`) fica abaixo do piso do `jsdom` 30.1.1 (`^22.22.2`): subir o piso para
        22.22.2 junto de quem tocar o `package.json` da raiz; esteira e `.nvmrc` (22.23.2) passam (dono: Joaquim)
- [ ] **(correção 2026-10-12-codigo-cru-no-nome-sintetico) Fechar a guarda do código cru de erro no e2e** (`revisor-geral`,
      `test-engineer` e `frontend-reviewer`, 1ª e 2ª rodadas; `tasks/correcoes/2026-10-12-codigo-cru-no-nome-sintetico.md`):
      `codigoCru` (`e2e/support/checks.ts`) trata como nome sintético qualquer `503` com vizinho hexadecimal, e
      por isso não vê o código cru colado a minúscula de `a` a `f` ou a dígito. Duas pontas soltas, na mesma mão:
      - **a trava contra a substring:** um teste de unidade ou regra de lint que reprove `not.toContainText('<três
        dígitos>')` em `e2e/`, com exceção de `guardas.spec.ts`, para o próximo spec não voltar a procurar o código como
        substring. Dentro dela: restringir o parâmetro de `codigoCru` a `` `${number}` `` ou validar `/^\d{3}$/` (hoje o
        `codigo` entra na `RegExp` sem escape), e a docstring citar os cinco códigos em uso (`404`, `409`, `429`, `500`,
        `503`) ou dizer "código HTTP de três dígitos";
      - **a expressão presa ao formato:** a exceção valer só para o código dentro de uma sequência de oito hexadecimais, e
        não para qualquer vizinho hexadecimal. Refaz as cinco mutações e o contrato do helper; só vale se aparecer um botão
        ou aviso em minúscula de `a` a `f` logo depois de um erro (gatilho do `/retro`).
- [x] **(D79) Imagens do compose de teste com nome fixo:** feito em 11/10/2026, sem tocar em `infra/`: fora do
      ambiente 0, `tools/ci/compose.ts` gera `.processo/compose-de-teste-N.yml`, que dá a cada imagem construída a
      etiqueta `teste-N`. Provado com um e2e no ambiente 1 (68 s, verde, sobre `educa-api:teste-1`)
- [ ] **(D79) Linhas: prova numa spec.** As tarefas autorizadas em paralelo correm em linhas
      (`tools/processo/linhas.ts`, `/seguir`, passos 3 e 6), com teto de três. Provado em repositório de teste: partida,
      encontro, conflito e conserto. Sem prova: os comandos do Maestri para o andar e o par de uma linha a mais, três
      e2e ao mesmo tempo nesta máquina, o consumo por hora do plano, e quanto tempo de spec as linhas tiram. Medir na
      retrospectiva da próxima spec (dono: Joaquim)
- [ ] **(F3, retro, M3) A pré-execução da vigia não enxerga o time, e a rotina voltou ao `/vigia`:** o
      `tools/processo/vigia.ts` (11/10/2026) foi ligado como `--pre-run` da rotina e acordou o Orquestrador em todo
      disparo. A rotina roda a pré-execução sem as variáveis `MAESTRI_*` do terminal (relato do Orquestrador,
      12/10/2026). Conferido no mesmo dia: sem `MAESTRI_SOCKET`, o `maestri list` responde "only available inside
      Maestri terminals"; `nomesDoTime` não acha terminal nenhum, e `decidir` devolve "nenhum terminal do time ligado"
      (`vigia.ts:39`), que imprime `/vigia`. Se o comando falhar, o `catch` da linha 64 imprime o mesmo. Nesse caminho,
      cada disparo ainda regrava `.processo/vigia.json` vazio (linha 63), e o relógio das duas horas se perde. A rotina
      voltou ao comando `/vigia`, sem `--pre-run`, que é a saída que o passo 9 do `/seguir` dá para a prova que falha;
      o passo 9 e `.claude/skills/vigia/SKILL.md` ainda descrevem a pré-execução. Falta: achar como a pré-execução
      recebe o ambiente de um terminal (o soquete e o id gravados em arquivo pelo Orquestrador, ou opção do
      `maestri routine`), provar com alguém trabalhando que a saída vazia não acorda o modelo, e só então religar e
      acertar os dois textos. Até lá, toda vigia acorda o Orquestrador: no F3, 96 de 100 foram "nada a fazer"
      (dono: Joaquim)
- [ ] **(F3, retro) 26 `@Unscoped` (ex-`@SemEscopo`) em `tenant-resolution.repository.ts`:** o `tenancy-guardian` apontou na 14.0
      que o número passa do sinal da regra 10, item 9. Declarar a exceção na regra ou partir o módulo é decisão de
      desenho sobre a regra 10, e não se resolve por retrospectiva: entra na Tech Spec da próxima spec que tocar sessão
      (dono: Joaquim)
- [ ] **(F3, retro) Recomendações de código e de teste que as tarefas deixaram "para o /retro":** a retrospectiva não
      altera código. A lista, com a tarefa de cada uma, está em `tasks/prd-lgpd-e-titular/retro.md`, "Pendências fora
      das propostas": sete reforços de teste (8.0, 9.0, 15.0, 18.0, 19.0, `e13311f`, `9d2887f`). Cada uma entra na
      próxima tarefa ou correção que abrir o arquivo. O lint que recusa `.skip` e `.only` entrou em 11/10/2026
      (guarda `teste-sem-desligar`) (dono: Joaquim)
- [ ] **Quando o F1 fechar: criar `release` e `develop`** (D23 revista). Ordem combinada: o
      branch de documentação entra no `main` quando o Joaquim avisar, depois `main` → `release`
      e `release` → `develop`. Atenção: o `docs/direcionamento-regulatorio` já conflita com a
      tarefa 17.0 em `docs/lgpd.md`, e o conflito precisa ser resolvido nesse merge
- [ ] **Ajustar o processo à D23 revista** (dono: Joaquim): a esteira do GitHub só roda no push
      do `main` (`.github/workflows`), e precisa rodar em `develop`, `release` e nos PRs; o hook
      de commit, o `/executar-task`, o `/corrigir` e a regra 40 ainda descrevem commit direto no
      `main` e esteira verde antes da tarefa seguinte; definir de qual branch sai o staging
- [x] ~~MVP de apresentação (D71): aceitar ou recusar os três afrouxamentos~~ — aceitos em
      23/09/2026 (D71 revista)
- [x] ~~**AIAs do MVP:** escrever a etapa 1 das AIAs de correção, diagnóstico, Tutor e sinais antes
      dos PRDs da A3, da A4 e da A5 (`docs/aia/`). A A1 e a A2 não têm função de alto risco além
      da adaptação, cuja etapa 1 entra antes do PRD da A2~~ — as cinco etapas 1 estão em `docs/aia/`
      (`d23179a`), fechadas para o MVP com as decisões do Joaquim de 05/10/2026 (`16183f4`); a A2 a A5
      não tiveram PRD (D77)
- [ ] **AIAs depois do MVP:** a revisão do Gabriel das cinco etapas 1 e as etapas 2 a 6 de cada uma,
      antes do primeiro aluno real (D60, D71; `docs/aia/README.md`)
- [x] ~~Ratificar ou recusar as D55 a D71~~ — ratificadas em bloco pelo Joaquim em 23/09/2026,
      com as revisões da D1, D17, D23, D32, D45 e D60
- [ ] **Avisar o Gabriel do que foi decidido em 23/09/2026:** a pele é uma só, a do ChatGPT, e
      Ferramentas e Turmas deixam a pele da Teachy (D72); três agentes (D32 revista); a A1 é a
      escola montada pela coordenação, sem seed (D71 revista); o material entra pela coordenação
      (D75). O mockup pode seguir com a pele da Teachy como estudo, mas o produto não

Pendências herdadas da validação do F0 (`tasks/prd-fundacao-tecnica/validacao.md`, seção 6
das rodadas 1 e 2). Os itens que valem para funcionalidade futura ficam lá e são lidos pelo
`/criar-techspec` dela.

- [x] ~~Conferência da esteira com `headSha` igual ao `origin/main` e só `success`~~ —
      passo 7 de `executar-task`, com regra para `cancelled`, execução não registrada e
      commit sem push (menor 1 da rodada 2)
- [x] ~~`npm ci` quando o lock é mais novo que o `node_modules`~~ — passo 4 de
      `executar-task` e portão do `validador` (menor 4 da rodada 2)
- [ ] Hook que recusa commit `(tarefa N.0)` quando a última execução da esteira no
      `origin/main` não for `success`, como o hook das revisões, com saída clara sem `gh`
      (menor 3 da rodada 2)
- [ ] `tasks/prd-fundacao-tecnica/prd.md:94`: trocar a borda para "a próxima tarefa não
      commita antes de a esteira do commit anterior ficar verde" (menor 2 da rodada 2)
- [ ] `docs/infra.md:211`: apontar a janela do lote não urgente para a Tech Spec do F0,
      seção 5, passo 2, com o padrão segunda a sexta, 7h às 18h, configurável por escola
      (menor 5 da rodada 2)
- [ ] Decidir os achados da auditoria da 16.0 fora do escopo: renovação da vaga durante o
      recuo, devolução do ponto no limitador, despachante serial (`16_task.md`)
- [ ] Descobrir por que o controle negativo do cenário de carga parou de reprovar. Em
      16/09/2026, em duas execuções seguidas, `npm run carga:controle-negativo` **não reprovou**:
      sem a vaga por escola, a espera da escola B ficou em 84 ms e 125 ms, contra o limiar de
      base + 500 ms. Em 14/09/2026 ele reprovava, com a B em p95 2,53 s contra 507 ms
      (`tasks/prd-fundacao-tecnica/15_task.md`, validação da 15.0). Não é a máquina ter ficado
      folgada por acaso: entre as duas medições entrou o commit `364049c`
      (`UV_THREADPOOL_SIZE=16` e `dns_opt` em api, realtime, despachante e worker), e na mesma
      comparação a espera dos interativos da própria A caiu de p95 10,3 s para 6,1 s — a vazão
      do worker subiu. A validação do F0 registra o mesmo na rodada dela
      (`tasks/prd-fundacao-tecnica/validacao.md`, RF18: controle negativo com `espera_b`
      p95 2,63 s), ou seja, são vinte vezes mais que agora. A pergunta a responder primeiro não
      é qual limiar mexer, e sim **por que a carga da escola A deixou de saturar o worker** — se
      ela não satura mais, o `npm run carga` verde também prova menos do que diz. Primeiro passo:
      repetir o cenário com o `UV_THREADPOOL_SIZE` de antes, para confirmar ou descartar essa
      causa; só depois decidir se o que muda é o cenário, o limiar ou a CPU de
      `infra/compose.carga.yml`. Enquanto isso, o controle negativo não está controlando nada.
      A regra 80, item 3, continua provada por `apps/despachante/test/slots.int.test.ts`
      (controle negativo da vaga e "A sem vaga não atrasa B"), que roda no portão (dono: Joaquim)
- [x] ~~Teste intermitente da borda ("API não depende do resto")~~ — não era o teste: nome de
      serviço parado esgotava as 4 threads do libuv e a conexão ao Postgres esperava 15 s. Corrigido
      com `UV_THREADPOOL_SIZE=16` e resolvedor de 1 s (`docs/infra.md`, "Threads e DNS")
- [ ] Guarda de `npm audit` provada com fixture real de dependência vulnerável, e não só com
      o `npm` imitado (`tools/ci/scripts.test.ts:75`)
- [x] ~~`redis-down.int.test.ts:97` com `start` sem `aguardarSaudavel`~~ — corrigido em 21/09/2026
      (`tasks/correcoes/2026-09-21-redis-fora-mede-a-subida-do-container.md`), e a guarda de lint
      `guardas/esperar-servico-do-compose` impede a próxima ocorrência da classe
- [ ] Medir uma vez a recuperação do despachante depois do `healthy` em `redis-down.int.test.ts` e
      registrar o número, para o poll de 60 s passar a ser dimensionado em vez de herdado
      (`test-engineer`, três rodadas da correção de 21/09)
- [ ] **Esteira instável: tratar como desenho, não como três bugs soltos.** Em 20/09/2026, depois de
      nove execuções verdes seguidas, três testes **diferentes** falharam em três execuções, cada um
      passando na seguinte sem mudança nenhuma (reconciliação do despachante, e2e do `celular`,
      `infra/test/borda.int.test.ts` com 503 seguido de 400 em cascata), e um quarto vermelho
      intermitente aconteceu no portão local. Diagnóstico do `infra-guardian`: o job do e2e sobe o
      compose **inteiro** (~18 contêineres, incluindo `observabilidade`, sem limite de CPU em
      `infra/compose.yml`) no mesmo runner onde o Playwright roda com CPU ×4 e, no `celular`, 600 ms
      de RTT; `workers` não está fixado em `playwright.config.ts` e `retries: 0`. Nesse arranjo o
      orçamento de tempo não tem folga e contenção do runner vira vermelho que não reproduz na
      máquina. O que decidir: fixar `workers` na esteira, não subir `observabilidade` no job do e2e,
      e escolher entre folga de `expect` no perfil `celular` ou retentativa com o flake **registrado**
      (nunca mascarado). É tarefa, não correção — vale `/criar-tasks`. É o achado mais valioso da
      validação do F1. **Um dos vermelhos do `celular` já tem causa achada e corrigida**: o cliente
      Redis do login cortava em 100 ms e recusava o desafio no runner carregado
      (`tasks/correcoes/2026-09-22-corte-de-100-ms-do-redis-recusa-o-desafio-no-e2e.md`). Isso não
      fecha o item — a contenção do runner continua —, mas tira um caso da lista e mostra o padrão:
      prazo de produção medido num runner que não é produção
- [ ] **Intermitente com causa fechada, pronto para `/corrigir`: o "cookie alterado" de
      `apps/api/test/external-login.int.test.ts:433` às vezes não altera nada.** A linha é
      `` `${valor.slice(0, -2)}${valor.endsWith('A') ? 'B' : 'A'}${valor.slice(-1)}` ``: a condição
      olha o **último** caractere e a troca escreve no **penúltimo**. Com o penúltimo já `A` e o
      último diferente de `A`, o cookie "alterado" sai idêntico ao original, o retorno é aceito e a
      asserção da linha 443 recebe `/` em vez de `/?falha=provedor`. Em base64url é ~1 em 64
      execuções. Visto em 22/09/2026 no portão local (o cookie do log terminava em `Aq`); passa 4 de
      4 isolado. O conserto é olhar o caractere que se troca — e vale conferir se a mesma inversão
      existe em outros "altera um caractere" da suíte
- [x] ~~`infra/test/borda.int.test.ts` — "handshake por polling": 503 seguido de 400 em cascata~~ —
      a causa não era ordem entre casos: o teste mandava 20 POSTs em paralelo no mesmo `sid`, e o
      engine.io recusa POST sobreposto
      (`tasks/correcoes/2026-09-23-borda-manda-polling-sobreposto.md`)
- [ ] Depois da correção `2026-09-23-porta-do-teste-na-faixa-efemera`: uma linha no cabeçalho de
      `infra/teste.env` e `infra/carga.env` dizendo que porta nova fica entre 23000 e 29999; o teste
      de ambiente conferir também o piso de 1024 e que teste e carga não repetem porta
      (`infra-guardian`); e, no `/retro`, reabrir a correção
      `2026-09-22-corrida-de-porta-na-observabilidade`, cujo 59100 também estava na faixa efêmera
      (`test-engineer`)
- [ ] Guarda de `video`/`screenshot` no mesmo laço de `tools/ci/esteira.test.ts` que já resolve
      `trace` e `outputDir` por projeto. Hoje os dois estão em `off` por padrão e não há furo, mas
      `video: 'on'` reabriria a evasão que a correção de 20/09 fechou, e a linha do runbook não cobre
      porque vídeo **é** saída do Playwright (`privacy-guardian`)
- [ ] **Primeira da fila** (`privacy-guardian`): guarda sobre `ARQUIVOS_AMBIENTE_TESTE` e a ausência
      de `process.env` em `tools/ci/compose.ts`. O runbook agora afirma **por escrito** que o artefato
      público do e2e é inofensivo porque o ambiente de teste sai só de `.env.example` e
      `infra/teste.env`, versionados. Afirmação de segurança em documento sem teste que a sustente é a
      mesma forma de furo que a correção de 20/09 fechou no `trace`
- [ ] `docs/lgpd.md` seção 4 — linha de furo conhecido: artefato de esteira em repositório público
      (traço do e2e, conteúdo sintético, 7 dias), para a próxima publicação de artefato encontrar a
      decisão escrita onde se procura (`privacy-guardian`)
- [ ] Logs dos serviços dentro de `test-results/` antes da publicação, para o artefato ter a ponta do
      servidor da linha de tempo (`infra-guardian`). **Atenção:** log de serviço não tem a garantia de
      sinteticidade que o traço do Playwright tem por construção, e o repositório é público — fazer
      isso muda a classe do que se publica e exige decidir de novo com o `privacy-guardian`
- [ ] **Defeito do hook de revisões:** `tools/processo/revisoes.ts:342` decide caducidade por
      `statSync(...).mtimeMs`, não por conteúdo. Revisor que faz teste de mutação (mutar e restaurar)
      move o `mtime` sem mudar uma linha, e **invalida a própria rodada ao fazer o trabalho que se
      espera dele** — custou duas rodadas na correção de 20/09. Comparar hash de conteúdo
      (`git hash-object`) encerra a classe
- [x] ~~**Defeito do hook de revisões:** rodada registrada na tabela do documento sem bloco de
      achado~~ — fechado na correção `2026-09-22-achado-de-revisao-nao-cabe-na-janela`. A causa era o
      regex que decidia guardar a rodada aprovada: exigia `Recomendações:` com dois pontos, e
      `## Recomendações (não bloqueiam)` seguido dos itens não casava. Agora quem decide é
      `exigenciaDaRodada`, que lê as sete formas que os revisores usam
- [x] ~~**Defeito do carimbo do portão local**, nas duas metades~~ — corrigido em 22/09/2026
      (`tasks/correcoes/2026-09-22-hook-do-commit-ignora-o-instantaneo-de-conteudo.md`): o instantâneo
      do portão passou a ser gravado com o conteúdo do **início** da corrida, e o portão recusa o
      carimbo se algo mudou enquanto ele rodava; e `avaliarPortao` passou a receber os instantâneos,
      com `documento` e `instantaneos` obrigatórios na assinatura, para esquecer o repasse não compilar
- [ ] **Duas sessões na mesma árvore não passam pelo portão.** O portão é de árvore inteira e o
      carimbo é um arquivo só (`.processo/portao.json`). Em 21/09, com duas sessões abertas: um
      portão saiu vermelho em 5 testes de integração que passavam sozinhos (disputa de container),
      e um `git reset --hard HEAD` de uma sessão apagou o trabalho não commitado da outra. Decidir o
      combinado — uma sessão por vez, ou worktree separada por sessão
- [x] ~~Guarda de lint para `start`/`up` sem `aguardarSaudavel`~~ — feita na retrospectiva do F1
      (`guardas/esperar-servico-do-compose`), com fixture e teste. Vale só em teste, deixa passar
      `up --wait`, e ao ser ligada apontou a última ocorrência aberta do repositório
- [ ] `aguardarSaudavel` depende do healthcheck de `interval: 2s` (`infra/compose.yml:44`), então o
      portão de saúde tende a chegar depois de o cliente já ter reconectado. Se algum teste precisar
      medir a latência de reconexão de fato, o ponto de partida honesto é o `ready` do cliente, não o
      healthcheck (`infra-guardian`, 20/09/2026)

Pendências de processo da retrospectiva da A1 (`tasks/prd-apresentacao-escola/retro.md`, "Decisão"). São mudanças em
código de `tools/processo/`, que pedem teste e revisão, por isso não entraram com o texto das skills.

- [ ] **Portão local sem o `dist` dos pacotes** (proposta 5 da retro da A1). A esteira começa do clone, sem
      `packages/*/dist`, e um dist velho na máquina deixou passar o vermelho da 17.0. O portão
      (`tools/processo/portao-local.ts`) remove `packages/*/dist` antes do `test` e de novo antes do `e2e` (um `ops:*`
      rodado pelo `test` reconstrói o dist), com o teste que roda o portão como processo
      (`tools/processo/revisoes.test.ts`): com um `packages/shared/dist` plantado, o e2e não o vê. Antes, verificar que
      o vitest e o typecheck não dependem do dist. Até lá, a guarda de `tools/ci/playwright.test.ts` (correção
      `e2e-sem-dist-do-shared`) fecha o caminho que causou o vermelho. Destino: correção própria
- [ ] **O hook cobra o `revisor-geral` na correção grande** (proposta 12 da retro da A1). O `/corrigir` já diz que ele é
      obrigatório com mais de 5 arquivos fora de `tasks/` ou com `.github/`, `tools/ci/` ou `tools/processo/`; falta o
      hook (`revisoresObrigatorios`, em `tools/processo/revisoes.ts`) exigir isso sem depender de a linha "Subagentes
      obrigatórios" do documento o listar. Destino: correção própria
- [ ] **Stashes antigos no `git stash`, para o Joaquim decidir** (dono: Joaquim). Continuam lá o "tarefa 1.0 A0
      aprovada, aguardando esteira", de 23/09, e o "resto do pop abortado do stash de 18/09". Conferir se o conteúdo já
      está em algum commit antes de qualquer `drop`. Ninguém descarta sem ele

Pendências de código da A0b que a retrospectiva deixou (`tasks/prd-apresentacao-painel/retro.md`, "Pendências de
código"), com o destino de cada uma. As pequenas foram fechadas na correção `2026-09-25-acabamento-da-a0b`.

- [ ] **Defeito, `/corrigir` próprio: o `desfazer` do contador de tentativas pode descontar do lugar errado**
      (`apps/api/src/credencial/login-lockout.ts`, `ContadorDeTentativas.desfazer`; `infra-guardian` da 4.0 da A0b).
      Ele desfaz no seguro em memória e, com o Redis `ready`, também no Redis, sem saber onde a tentativa foi contada. Se a
      reserva caiu no seguro (Redis fora naquela hora) e o Redis voltou antes do `desfazer`, o `SCRIPT_DESFAZER` tira do
      Redis uma falha que ele nunca contou, e libera uma falha real: é o lado que a regra do contador proíbe (errar só para
      o lado de segurar). O docblock hoje aceita o caso. Só acontece depois de senha ou código certos e com o Redis
      voltando no meio da tentativa. Correção: a `Reserva` liberada guarda onde foi contada (`redis` ou `seguro`), e o
      `desfazer` age só lá, com teste que reserva no seguro, liga o Redis com uma falha de antes e confere que ela continua
- [ ] Aceite do convite de operador e `renovar` em paralelo, e aceite e segundo fator em paralelo, sem teste de
      concorrência próprio; o rebaixamento do `convite/aceitar` com o Redis de cache fora só é provado pelo C36, com
      limitador falso (`test-engineer` da 9.0 da A0b). Destino: próxima tarefa que tocar
      `apps/api/src/operacao/convite/convite-operador.service.ts` ou `sessao.service.ts` da operação
- [ ] Página e `total` do painel em duas consultas paralelas, com fotografias diferentes do banco: uma escola criada entre
      as duas deixa o total fora da página (`apps/api/src/operacao/painel/painel.repository.ts`, `TOTAL_DE_ESCOLAS` e
      `escolasDaPagina`; 5.0 da A0b). Ler o total na própria consulta da página, com `count(*) over ()` antes do `limit`,
      também tira uma conexão. Destino: próxima tarefa que tocar `painel.repository.ts`
- [ ] `apps/web/src/operacao/pages/Uso.tsx`: o `VazioDoUso` (`:114`) repete o `EstadoVazio`; e o número longo com
      `wrap-anywhere` (`:75`, `:101`) pode quebrar no meio entre 640 e ~760 px (`revisor-geral` e `frontend-reviewer` da
      8.0). Destino: próxima tarefa em `Uso.tsx` (a A2 deveria trazer o consumo de IA para esta tela e não trouxe: ver
      "Consumo de IA no painel da operação", no fim)
- [x] ~~`apps/web/src/routes.tsx:53`: o `componentWillUnmount` da fronteira de erro não tem teste (`test-engineer` da
      10.0)~~ — feito na 11.0 da A1: a fronteira saiu para `apps/web/src/components/FronteiraDaArea.tsx`, o título da
      falha passou para o gancho `useTituloDaAba` da tela da falha, e o W5 de `e2e/areas.spec.ts` prova que sair dela pelo
      "Sair" devolve a aba ao título de antes
- [ ] `apps/web/src/operacao/pages/Convite.tsx`: o `hashchange` não zera `aceitando`, e o botão do link novo fica
      desligado ("Salvando…") enquanto o aceite do link anterior está no ar, sem dizer por quê; o descarte do desafio só é
      seguro por isso, e a dependência precisa de um comentário junto ao `aoMudarOFragmento` (`revisor-geral` e
      `test-engineer` da 10.0). Destino: próxima tarefa em `Convite.tsx`
- [ ] `apps/api/test/architecture.test.ts`, `comandosDaMigration`: tira o comentário `--` antes do texto entre aspas, e um
      literal como `DEFAULT '--'` corta a linha e faz `tabelasSemEscola` ler errado o resto da migration. Hoje não existe
      esse caso (`revisor-geral` da 10.0). Destino: próxima tarefa que tocar esse teste, ou a primeira migration com `--`
      dentro de texto
- [ ] O anúncio atrasado "Escola X criada." (`role="status"` de `apps/web/src/operacao/pages/Escolas.tsx:228`) fica fora
      do `<dialog>` modal reaberto, inerte para o leitor de tela: quem o usa pode não saber que o pedido cancelado criou a
      escola e repetir. No Nova rede nada segura o duplicado (`frontend-reviewer` da correção `7d495d0`). Destino: próxima
      tarefa que tocar `Escolas.tsx`
- [ ] `apps/api/src/operacao/painel/painel.service.ts:62` (`naEscola`): o mesmo caminho morto que a correção
      `2026-09-25-acabamento-da-a0b` tirou do segundo fator, `contextoAtual() ?? { requisicaoId: randomUUID() }`. Aqui a
      linha é escrita depois da gravação, então a falha fechada vai no começo do caso de uso, não no log. O mesmo vale para
      `refazerConviteDaCoordenacao` (`apps/api/src/sessao/convite/convite.service.ts`), que só o painel chama; no gerar e no
      revogar o fallback é vivo, porque os comandos `ops:*` rodam sem requisição (`tenancy-guardian` da correção). Destino:
      próxima tarefa que tocar `painel.service.ts` ou `convite.service.ts`
- [ ] Contador `banco.conexao_descartada{causa}`, separando erro de consulta e erro da conexão: hoje o descarte não
      aparece em métrica nenhuma, só a queda das conexões em uso, e o failover do Postgres gerenciado precisa ser sinal
      próprio (`infra-guardian` da correção `577d185`). Destino: antes do staging (D31)
- [ ] Professores com o mesmo nome na tela Professores da coordenação (A1, 14.0): a lista traz só usuário, nome e estado
      (sem e-mail, para não dizer se a conta do e-mail existia, E11), e duas pessoas de mesmo nome dão duas linhas e dois
      "Refazer o convite de …" iguais; o link refeito de uma pode ir para a outra. A tela avisa o nome repetido no resumo
      do cadastro, sem impedir. O desempate de verdade é o e-mail na linha, que muda o contrato da 3.0
      (`esquemaProfessorDaEscola`) e o E11 (`test-engineer` e `frontend-reviewer` da 14.0). A consequência, pela matriz
      de estados (leitura do `privacy-guardian`, não reproduzida): quem recebe o link errado define a senha da conta da
      outra pessoa; a linha vira `aceito`, que não tem refazer nem revogar, e recadastrar o e-mail dá `CONFLITO`; a pessoa
      certa fica sem caminho até o reset de senha (F2). É o mesmo risco da conta global da Tech Spec da A1, seção 13,
      tolerado enquanto o dado for sintético. Posição do `privacy-guardian` para a decisão: o e-mail na linha é aceitável
      (está na tabela de dados, e foi a coordenação que o digitou), com três condições — só nas linhas com convite em
      aberto (`pendente`, `vencido`); decidir se a origem é o e-mail global da conta ou o que a escola digitou (campo
      novo, com linha própria no `docs/lgpd.md`); e o E11 passar a provar que o e-mail aparece igual nos dois casos.
      Destino: junto da prova de posse do e-mail do "Portão da primeira escola real" (`ROADMAP.md`)
- [ ] A trava do pedido no ar e o alerta com foco existem duas vezes na web: `useEnvioUnico` e `AlertaDaFalha`, em
      `apps/web/src/components/dialogs.tsx` (A1, 13.0; vieram para `components/` na 15.0, e o `useEnvioUnico` passou a
      receber as opções da mutação, com que o acesso da turma já o usa), e o `noAr` de
      `apps/web/src/components/DialogoDoConvite.tsx` com o `Falha` de `components/copy-once.tsx` (da A0b). O diálogo
      do convite passar a usar o `useEnvioUnico`, e o `Falha` e o `AlertaDaFalha` virarem um só, deixa um jeito só
      (`revisor-geral` da 14.0).
      Não é troca de nome: o `Falha` leva o foco de novo a cada erro, e o `AlertaDaFalha`, só quando o texto muda, e a
      trava do diálogo está sob o e2e da A0b e as mutações da 14.0. Na mesma correção: o mapa
      `TEXTOS_DO_CONVITE_QUE_MUDOU` de `areas/coordenacao/professores/convite-de-professor.ts` difere por uma letra do texto
      `TEXTO_DO_CONVITE_QUE_MUDOU` que o arquivo importa; dar ao mapa um nome que diga o que ele é (`revisor-geral` da
      14.0, 2ª rodada). E `linkDoConvite` e `copiarLink` (`components/link-do-convite.ts`) já montam também o link da
      sala e copiam o convite inteiro do WhatsApp: `linkComToken` e `copiarTexto`, ou equivalente (`revisor-geral` da
      15.0); e `codigoEmDoisGrupos` (`areas/professor/turmas/acesso/acesso-da-turma.ts`) é só outro nome de `exibirCodigoDaTurma`. Destino: correção própria
- [ ] Acesso da turma (A1, 15.0): o gerar espera a releitura da seção antes de mostrar o link e o código
      (`apps/web/src/areas/professor/turmas/api/acesso.ts`, `onSettled`). Numa rede que engasga, o diálogo fica em "Gerando…" com o acesso já
      gerado no servidor. O `frontend-reviewer` sugere mostrar o acesso assim que o `POST` responde e recarregar a seção
      por trás; pede resolver junto o foco de quem fecha antes da releitura (o "Gerar acesso" do vazio some) e a seção
      que afirma "Sem acesso ativo" nesse intervalo. Decidido no `/validar` da A1 (04/10/2026): não segura a A1, porque o
      acesso já fica gerado no servidor e a demonstração usa dado sintético. Destino: correção de acabamento antes da
      primeira demonstração externa
- [ ] Testes do fim do vínculo (N2 e N3 da validação da A1, rodada 2): em `apps/api/test/acesso-fim-do-vinculo.int.test.ts`,
      falta o caso do professor com vínculo em duas escolas, em que a eliminação na escola A não pode revogar o acesso que
      ele gerou na B, pelo caminho da eliminação (`tenancy-guardian`); e o teste da trava do vínculo pendente termina em
      `await eliminando` sem conferir que o vínculo saiu e que não ficou acesso vigente (`test-engineer`). Destino: a
      próxima tarefa que tocar o arquivo, ou o F2
- [x] Encerrar o vínculo do professor não revoga o acesso da turma que ele gerou (A1, 4.0; achado do `privacy-guardian`
      na 15.0; G1 da validação da A1). Resolvido pela correção `2026-10-03-acesso-sobrevive-ao-vinculo`
      (`tasks/correcoes/2026-10-03-acesso-sobrevive-ao-vinculo.md`): o fim do último vínculo confirmado dele na turma
      (encerrar ou eliminação) revoga, na mesma transação e com auditoria, o acesso vigente que ele gerou
- [ ] A desativação do professor (`CicloDeVidaService.desativar`, 17.0) não encerra os vínculos dele nem revoga o acesso
      da turma que ele gerou: ele deixa de entrar, mas o link e o código que já tem continuam abrindo a sala até vencerem.
      Fechar junto com a tela de estrutura do F2 (que chama a desativação): ou a desativação encerra os vínculos pelo
      mesmo caminho do encerrar (e a revogação vem junto), ou revoga o acesso dele com a mesma trava da turma. Ficou fora
      da correção `2026-10-03-acesso-sobrevive-ao-vinculo`, que cobre o fim do vínculo. Junto, a janela que o
      `infra-guardian` registrou na eliminação: a coordenação cria um vínculo novo do mesmo professor numa turma ainda não
      travada, e ele confirma e gera antes do `delete` dos vínculos (improvável; fecha quando a trava passar a ser no
      usuário). E o `40P01` que ainda sai `ERRO_INTERNO` (`mapear-erro-postgres.ts`): `CONFLITO` ou uma nova tentativa,
      numa correção geral. Destino: F2, antes do portão da primeira escola real
- [ ] `Referrer-Policy` na borda (`no-referrer` ou `same-origin`): a aba do `wa.me` que o botão do WhatsApp abre recebe
      a origem da web como referência (`privacy-guardian` da 15.0). Não é dado pessoal; fecha com os cabeçalhos de
      segurança da borda, com o `infra-guardian`
- [ ] O formato do token opaco de 43 caracteres base64url está em dois lugares: `esquemaTokenDeLink`
      (`packages/shared/src/sessao/token.ts`: convite da coordenação, link da sala e, desde a 14.0 da A1, o convite de
      professor) e o `FORMATO_DO_REFRESH` (`apps/api/src/sessao/refresh/renovacao.service.ts` e
      `apps/api/src/operacao/sessao/sessao.service.ts`). Unificar os dois da API no mesmo formato (`revisor-geral` da 4.0 da A1).
      A 14.0 fez a parte do convite de professor; o refresh é da API de sessão, fora de uma tarefa de tela. Destino:
      correção própria
- [ ] **(X1, retrospectiva) Código de processo que a X1 pediu** (`tasks/prd-pele-e-casca/retro.md`, M1 a M3). Correção
      própria, com teste e revisão; mexe em `tools/processo/` e `tools/ci/`:
      (a) **o portão da tarefa mede a duração do e2e que roda** (**feito** em 18/10/2026 na correção `2026-10-18-duracao-do-e2e-no-portao`,
      `tools/ci/duracao-do-e2e.ts`: repórter `json` ligado pelo portão, caso alterado pelo diff do git; o portão completo não mede; **limites conhecidos**: o caso vai do `test(` até a linha antes do `test(` seguinte, então um `beforeEach` ou ajudante entre dois `describe` é cobrado do último caso de cima e os de baixo passam sem cobrança, e o que fica fora de todo caso (importação, ajudante ou `beforeEach` acima do primeiro caso, `e2e/support/`) que ficar mais lento não é cobrado de caso nenhum; caso pulado some das fronteiras, e `.skip` é proibido pela regra 40; **a rever** se aparecer na esteira caso lento por esses caminhos: tratar mudança fora de qualquer caso como mudança no arquivo inteiro, o que muda o contrato do portão; **a rever na correção `2026-10-18-duracao-do-e2e-le-o-prazo-declarado`**, que fez a régua ler o prazo declarado no HEAD: (1) `INICIO_DE_CASO` casa com o `.test('literal')` de um `RegExp`, e um `(?<![.\w])` antes de `test` fecharia, com teste e bloco próprios (hoje só aperta a régua); (2) feito na correção `2026-10-31-duracao-do-e2e-regex-literal`: `semComentarios` passou a usar o parser do TypeScript e entende expressão regular literal; **a rever**: ele carrega o `typescript` com `createRequire(join(process.cwd(), 'package.json'))`, e fora da raiz do repositório (ou sem `node_modules`) a primeira leitura de um spec lança em vez de tratar o caso como alterado, o que nenhum teste prende e o portão e a esteira, que rodam na raiz, não encontram; fechar com um `try`/`null` como `carregarTypescript` de `tools/processo/caducidade.ts`, ou com uma mensagem que diga de onde o pacote se resolve; `revisor-geral` e `infra-guardian`, 1ª rodada; **também a rever** (`test-engineer` e `revisor-geral`, 2ª rodada): no teste do repositório da `2026-10-31-duracao-do-e2e-regex-literal` a crase não pesa para o leitor antigo (o vermelho vem só da aspa da linha 80; a crase é provada no teste de unidade), e o `trocarOuFalhar` de `tools/ci/duracao-do-e2e.test.ts` passa `para` ao `replace` como texto, que entende `$&` e `$1` — `texto.replace(de, () => para)` resolve, e nenhuma troca de hoje tem `$`): caso alterado que passa de 15 s na máquina fica vermelho,
      porque o runner leva perto do dobro e o prazo é 30 s. Na X1, os casos que caíram na esteira levavam de 19 a 29 s aqui,
      e custaram duas correções e duas rodadas de validação depois da validação aprovada;
      (b) **o hook conta as rodadas pelo `achados/`**, e não pelas linhas da seção "Revisões" (`tools/processo/revisoes.ts`,
      `acrescentarRevisao`): a seção sumiu duas vezes na X1 e a contagem recomeçou do 1
      (**feito** em 18/10/2026 na correção `2026-10-18-rodada-conta-pelos-achados`: a rodada é o maior entre as linhas da tabela
      e a maior rodada do revisor em `achados/<documento>.md` (`ultimaRodadaNosAchados`), mais um; **limite**: o arquivo de achados só
      guarda a rodada que exigiu algo, então a seção que some depois de uma aprovação limpa ainda perde essa rodada, o que `revisoes.test.ts` fixa num `it`; **a rever**: (i) a contagem
      de reprovações seguidas da Mesa (`.claude/skills/revisar-tarefa/SKILL.md`, passo 4) ainda sai das linhas da tabela, e com a seção apagada ela vê uma
      linha só e não escala quando devia: contar também pelos cabeçalhos de `achados/<documento>.md` muda o comportamento da skill; (ii) o regex de
      `ultimaRodadaNosAchados` lê cabeçalho com data em qualquer ponto do arquivo, então um cabeçalho completo colado no texto do revisor, de outra
      tarefa ou de rodada futura, faz a contagem pular números; ancorá-lo no fim da linha muda o regex; (iii) `acrescentarRevisao(..., undefined, achadosAnteriores)`
      recebe a nota e os achados por posição: um objeto de opções na próxima tarefa que tocar a função);
      (c) `tools/ci/e2e.ts` repassa `--repeat-each` e `--workers` ao Playwright (eram descartados sem aviso e o arquivo rodava uma vez;
      **feito** em 18/10/2026 na correção `2026-10-18-e2e-repassa-repeat-each-e-workers`: `opcoesDoPlaywright` passa as duas, sempre com `=`);
      `tools/processo/linhas.ts conferir` aceita a correção feita na branch da spec (**feito** em 18/10/2026 na correção `2026-10-18-conferir-aceita-correcao-na-spec`: na branch `spec/…` vale a marca `(tarefa N.0)` de qualquer tarefa, com `Revisões:`, e o último commit com código tem de ser o da correção; o merge do encontro só é cobrado pelo que resolveu à mão; **a rever**: a correção só de documento feita na spec, depois do último commit de tarefa, é recusada pelo `conferir`, e na correção avulsa passa; aceitá-la muda o comportamento do comando; **a rever também**: o "último commit com código" do `conferir` na spec vem da ordem do `rev-list --reverse`, que segue a data do commit, e o `conferir` rodado depois de um encontro que veio depois da correção poderia ver o commit de tarefa da linha por último e recusar sem razão; **a rever também** (3ª rodada da correção `2026-10-18-conferir-aceita-correcao-na-spec`): (i) `--remerge-diff` pede git 2.36 ou mais novo (a máquina tem 2.56, a esteira 2.43 ou mais); num git antigo o `git()` lança e o `conferir` cai com stack trace, e vale uma frase no comentário de `arquivosDoCommit` ou uma checagem de versão; (ii) conflito que não é de conteúdo (apagado de um lado e alterado do outro, renomeado) pode fazer o `--remerge-diff --name-only` imprimir linha "remerge CONFLICT" que não é caminho e seria lida como código: verificar com caso real e, se for o caso, filtrar só o que é caminho; (iii) falta um `it` do merge que acrescenta código novo sem conflito (cobrado, o que está certo), a montar junto de (ii); (iv) a frase do documento da correção sobre o `it` de "trechos diferentes" cita o diff contra o primeiro pai, cuja mutação está no `it` de duas linhas com `a.ts` e `b.ts`);
      e `tools/processo/mutacoes.ts` roda o caso de e2e no projeto que ele declara, e não sempre no `chromebook`, para a
      cláusula que só vale no celular se provar (**feito** em 18/10/2026 na correção `2026-10-18-mutacao-de-e2e-no-projeto-declarado`:
      o bloco `mutacao` ganha a linha opcional `projeto: celular|chromebook`, só para teste de e2e, e sem ela o projeto é o
      `chromebook`; a corrida limpa e a mutada são por projeto; **limite**: a lista de projetos é `PROJETOS_DO_E2E`, em
      `mutacoes.ts`, conferida contra o `playwright.config.ts` por um teste, e projeto novo nele pede a linha ali; **a rever**: o parser de `lerMutacoes` aceita duas linhas `projeto:`, `arquivo:` ou `teste:` no mesmo bloco e vale a última, sem aviso; "linha repetida" seria erro do bloco nos três campos, o que muda o comportamento do parser).
      **Ficou sem fazer, e a X2 pagou de novo** (`tasks/prd-telas-da-coordenacao/retro.md`): sete correções de e2e acima dos
      30 s na esteira, quatro delas de casos que já passavam de 15 s na máquina (`material:180`, `areas:316`, `agentes:164`
      e `:186`), e 33 min perdidos na 2.0 com o `e2e.ts` rodando a suíte inteira. **Destino que o Joaquim deu em 18/10/2026:
      antes da primeira tarefa da X3**, numa correção só, junto com o que a X2 acrescentou:
      (d) **o portão roda também os e2e que citam um texto que o diff tirou de `apps/web/src`** (um literal removido que
      aparece em `e2e/`): o W12 da casca (a 3.0 trocou "Governança", `casca.spec.ts:673`, vermelho em cinco execuções da
      esteira) e o sino da 6.0 ("Refazer o convite de", `sino-da-coordenacao.spec.ts:86`) quebraram fora do diff
      (**feito** em 18/10/2026 na correção `2026-10-18-e2e-que-cita-literal-removido`, `tools/ci/e2e-que-cita-literal.ts`: do
      `git diff -U0 HEAD -- apps/web/src` saem os literais removidos que o diff não recolocou, e o `e2e/*.spec.ts` que cita algum,
      sem diferenciar maiúscula, entra nos alvos do portão da tarefa; **limites conhecidos**: o spec que cita só um pedaço do texto removido não entra (tirar "Governança da escola" não puxa
      `/governança/i`); o texto de JSX que continua em linha de baixo começando em minúscula, e o template que atravessa linhas, não
      viram literal; e o literal citado só num ajudante de `e2e/support/` não puxa os specs que o importam. O limite "o literal curto e comum
      ("Professor", "Estrutura") puxa todo spec que o cita" (24 dos 59 specs num diff de 40 commits, `3be23c9`) **foi corrigido** em
      19/10/2026 na correção `2026-10-19-detector-de-literal-compara-com-a-web`: o literal só conta como tirado quando nenhum
      `apps/web/src/**/*.{ts,tsx}` (menos o `.test`) ainda o tem, e não mais quando sai de um arquivo; o preço é que o spec que o procura
      justamente na tela trocada, com outro arquivo da web ainda o tendo, só cai na esteira. **Correção seguinte desta letra** (recomendações sem aplicar da `2026-10-18-e2e-que-cita-literal-removido`): (1) descartar o
      literal que vem de `className=`/`class=` (classe do Tailwind, "sr-only", conta como texto de tela e no `290b7cb` puxou quatro specs
      sem relação); (2) teste da linha de log `▶ <spec> entra nos alvos: cita "<texto>"` do portão, que roda o portão; (3) excluir
      `apps/web/src/__fixtures__/` como o `.test.tsx`, e também `apps/web/src/gallery/` (repete rótulos reais das telas: "Tentar de novo", "Esperando você", "Turmas") e os dois `__fixtures__/` (`literaisDaWeb` hoje os lê; muda o que o detector aceita e pede teste e mutação próprios); (4) o comentário de cabeçalho de `tools/ci/e2e-que-cita-literal.ts` ainda diz "o que só custa minutos" e cita só os limites antigos (copiar os quatro de `executar-task`); e talvez um aviso do portão quando o número de specs puxados passar de um teto);
      (e) **a vitrine lista as telas cuja página rola a 1366 × 768** (a altura medida em `tools/vitrine/foto.ts` passa da
      janela), no relatório que a Mesa e o Validador leem: na X2 o "só o miolo rola" (RF23) só foi visto pela altura das
      fotos, contada à mão, e escapou em duas telas até a validação (C1, C2)
      (**feito** em 18/10/2026 na correção `2026-10-18-vitrine-lista-telas-que-rolam`: o `foto` termina com `relatorioDeRolagem`,
      uma linha por tela do computador cuja altura medida passa de 768 px, ou "Nenhuma tela rola a 1366 × 768", e a Mesa a repassa
      aos revisores na linha `Rolam a 1366 × 768`; **limites**: só diz que rola, não se rola por desenho (tabela comprida) ou por
      defeito, e quem decide é quem lê o PRD; a altura é a da página inteira (`scrollHeight`), então um miolo com `overflow` próprio
      cabe na janela e não aparece; só o computador, no celular toda tela rola; a ligação do `vitrine.ts` ao relatório não tem teste
      sem a web de pé, só `linhasDoResultado` tem; a `medida` que `fotografar` monta (`alturaDaPagina: altura`) e passa a `fotosDaTela` também só se prova com a web de pé: `fotosDaTela` e o relatório têm teste, a troca de `altura` por outro número ali não; a página redirecionada (`parouEm` diferente de `caminho`) entra no relatório com o endereço pedido e a altura da página onde parou, e as linhas de arquivo avisam do redirecionamento; no `catch` de `fotografar` a altura é a medida antes da foto, e se a página cresceu depois ela fica velha);
      (f) **o `flock /tmp/educa-carga.lock` dentro do `portao-local.ts` e do `tools/ci/e2e.ts`**, para a fila de carga entre
      as linhas não depender de quem digita o comando (o texto do `executar-task` e do `/seguir` vale até lá).
      **Feita** na correção `2026-10-18-fila-de-carga-no-codigo` (`tools/ci/fila-de-carga.ts`); seguem abertas a (b), a (g) e a última frase da (c) (o projeto da mutação de e2e; o `linhas.ts conferir` foi feito na correção `2026-10-18-conferir-aceita-correcao-na-spec`); a primeira frase da (c) foi feita na correção acima, e a (a), na `2026-10-18-duracao-do-e2e-no-portao`. Limites conhecidos da (f): o aviso de espera não diz quem segura a fila (o pid já sai de
      `donosDoTravamento`), e matar o comando de fora com `kill -9` deixa o relançado segurando a vez até acabar; e a pasta `fila-` que `tools/processo/revisoes.test.ts` cria em `/tmp` a cada execução nunca é apagada (apagar junto com a `raiz` na próxima correção que tocar esse teste)
      (g) **o `tools/ci/e2e.ts` recusa, ou ao menos avisa, a opção que descarta**: opção com `-` fora da lista de
      `opcoesDoPlaywright` (`--headed`) some sem aviso, e o valor solto (`--workers 1`, `--repeat-each 10`, `--grep nome`) é lido como
      arquivo. Recusar com erro, como `fatiaDosArgumentos` faz com `--shard`, ou no mínimo uma linha no log com o que foi descartado.
      Destino: a próxima correção que tocar `opcoesDoPlaywright` (recomendação dos três revisores da correção
      `2026-10-18-e2e-repassa-repeat-each-e-workers`)
- [ ] **A vitrine não fotografa troca do Tutor do aluno** (validação da X1, rodada 1): ela não digita, e a escola
      sintética não tem troca do Tutor, então o balão com a assinatura não sai em foto. Destino: antes da X4, que mexe
      na tela do Tutor do aluno
- [ ] (correção 2026-11-07-testes-sob-carga, infra-guardian e test-engineer, 1ª) **Teste que sobe processo ou faz build compete com a unidade
      inteira por CPU.** A correção só subiu o prazo de dois describes para 60 s (`tools/ci/tamanho-web.test.ts`, `apps/web/chunk-names.test.ts`) e
      isso também esconde uma regressão de tempo do build. Se o portão local passar a demorar, a saída é um projeto do vitest para os testes que sobem
      processo, com paralelismo limitado, e não subir o prazo de novo; vale decidir antes que o quarto teste dessa família apareça
      (dono: Arquiteto, na retro da spec)
- [ ] (correção 2026-11-07-testes-sob-carga, infra-guardian e test-engineer, 1ª) **`avaliarCarimbo` compara o `mtime` com o `inicio` do carimbo
      (`tools/processo/portao.ts:164`, `quando >= inicio`), e o `mtime` do kernel chega a ficar 1,5 s atrás do `Date.now()`** (medido nesta
      máquina). No uso real uma edição feita logo depois do portão pode passar; hoje o portão leva minutos e a premissa é frágil só se ele
      encurtar. Fora da correção, que corrigiu só o teste (dono: Arquiteto, na retro da spec)
- [x] (acesso-e-convites, 1.0, revisor-geral, infra-guardian e test-engineer, 2ª) **`challenge.ts` e `operador-challenge.ts` usam o `maxTokenAge` do `jose` sem folga de relógio** (feito: correção `2026-11-08-desafio-com-folga-de-relogio`, folga de 10 s na idade em segundos)
      (`apps/api/src/credencial/challenge.ts:105`, `apps/api/src/operacao/operador-challenge.ts:84`): o `iat` no futuro é recusado, e dois relógios 1 s fora (duas
      instâncias da API, ou o relógio que recua) derrubam o desafio do segundo fator, com 401. O `challenge.test.ts` já caiu uma vez por isso no portão. A 1.0 deu
      a folga só ao bilhete do convite (`TICKET_CLOCK_TOLERANCE_SECONDS`, `convite-ticket.ts`); o mesmo vale aqui, com a idade conferida em segundos para o prazo
      seguir exato. Muda login com segundo fator, caminho quente (dono: Arquiteto)
- [ ] (acesso-e-convites, 1.0, privacy-guardian, infra-guardian, test-engineer, tenancy-guardian e revisor-geral, 2ª) **O relógio de parede em `usado_em >= desativado_em`**
      (`apps/api/src/sessao/convite/convite.repository.ts:77`, `packages/core/src/ciclo-de-vida/ciclo-de-vida.repository.ts:247`, `tenant-resolution.repository.ts:409`): a
      ativação por convite compara duas horas do relógio do banco. Se o relógio recuar entre o aceite e uma desativação feita logo em seguida, o bilhete ainda válido (30 min)
      reativaria a pessoa desativada (janela de ~1,7 s, só com relógio desregulado). Em desenvolvimento o relógio da máquina recua 0,8 a 1,7 s a cada uns 15 s
      (`systemd-timesyncd`, offset de -1,75 s). Falta: uma linha no `docs/runbook.md` exigindo NTP disciplinado na VPS de produção, e, melhor, uma checagem que não dependa do
      relógio (um contador de desativações no usuário). Junto: (a) a borda do convite vencido passou de 72 h + 1 s para 72 h + 10 s (`convite.int.test.ts`) e ficou menos
      fina; um caso com o `expira_em` gravado em relação ao `now()` do banco prova o segundo exato sem depender da máquina; (b) `ciclo-de-vida.int.test.ts:524` ainda usa
      `desativado_em = now()` direto; (c) `xmin::text::bigint` nos dois helpers de auditoria (`convite.int.test.ts`, `ciclo-de-vida.int.test.ts`) só serve para ordenar em teste, nunca em
      produção; (d) `anteciparODesativado` (`apps/api/test/relogio-que-recua.ts`) vale só para usuário recém-convidado: depois de uma desativação real esconderia o caso "convite
      antigo não reativa" (dono: Arquiteto, na retro da spec)

## Regulação educacional

- [ ] Acompanhar a homologação pelo MEC e a publicação das diretrizes do CNE; ler o texto
      oficial e revisar a regra 70, principalmente correção de discursiva e redação (D46, D55)
      e a classificação dos sinais do tutor. **É o que decide se a devolutiva formativa de
      discursiva volta a existir no produto**
- [ ] Acompanhar a **regulamentação da ANPD sobre o art. 11 do Decreto 12.880/2026** (IA
      conversacional com criança e adolescente): pode trazer requisito técnico novo para o
      Tutor (D58, D59)
- [ ] Ler e destrinchar em requisito: **Guia de Classificação Indicativa do MJ (out/2025),
      capítulo Interatividade** — o MEC manda o desenvolvedor segui-lo; **Resolução CNE/CEB
      2/2025** (Educação Digital e Midiática); **Children & AI Design Code** (5Rights, 2025)
- [ ] Verificar se Santa Catarina tem lei estadual sobre aparelhos na escola além da Lei
      15.100
- [ ] Transformar a conformidade em material de venda: "já estamos dentro do prazo de 12 meses"
- [ ] Confirmar exigências de registro escolar da rede alvo

## Material didático

- [x] ~~**O documento que a coordenação sobe na demonstração** (D75): nosso ou de domínio
      público, com a licença declarada, de uma disciplina que renda boa demonstração. Não é
      material pré-carregado: não há seed de escola nem de material (D71 revista). Antes do PRD
      da A2 (D5)~~ — feito no MVP: "Química 2, cap. 7 — Estequiometria", texto original da equipe
      Turmma, em `tools/demonstracao/quimica-2-cap-7-estequiometria.pdf`, gerado por
      `tools/demonstracao/gerar-material.ts`; a licença declarada na tela está no passo 1 de
      `docs/roteiro-da-demonstracao.md`

- [ ] Modelo de autorização escrita da escola para cada fonte de material
- [ ] Parecer sobre direito autoral da ingestão (Lei 9.610, art. 29, IX; termos de Arco/SAS,
      Positivo, Bernoulli e Somos), incluindo apostila impressa escaneada (D5 revista)
- [ ] Buscar parceria ou licença com editora ou sistema de ensino para uso do material na
      base da escola
- [ ] Levantar quais sistemas de ensino as escolas alvo usam e se elas têm material próprio
      ou PDF licenciado (decide o primeiro material do piloto e o primeiro adaptador, D22)
- [x] ~~Decidir: adaptador por fonte ou extração genérica~~ — upload primeiro, adaptador por
      fonte quando houver escola real (D22)
- [ ] Conjunto fixo de amostras para medir qualidade da extração e da classificação BNCC
- [ ] Baixar e organizar as provas oficiais do ENEM do INEP para o banco público (D21)
- [ ] Verificar licença de uso das provas de vestibular antes de incluir qualquer uma
- [ ] (classificacao-bncc, 1.0) **Computação fora da tabela `habilidade_bncc`:** a carga `dados-2026.08` leva só os anos finais e o Médio (913 habilidades), sem as 141 da
      BNCC Computação (anexo ao Parecer CNE/CEB nº 2/2022, módulo `computacao-2022` do `bncc-dados`). O check do código aceita `EF06CO01` de propósito
      (quem barra é a carga), mas nenhum componente tem candidata `CO`. A D65 (letramento em IA alinhado às habilidades de Computação) carrega o módulo, define o
      componente e a pergunta de licença própria, na funcionalidade que a especificar (dono: Arquiteto, ao escrever o PRD da D65)
- [ ] (classificacao-bncc, 1.0, rodada 1) **`disciplinaSchema` é `.strict()` e ganhou `componenteBncc`:** a aba aberta com o bundle antigo recusa a resposta da lista de
      disciplinas até recarregar. É o padrão da casa e o deploy fica fora do horário letivo; conferir na primeira troca de versão da escola real (dono: Implementador)
- [ ] (classificacao-bncc, 1.0, rodada 1) **A linha da disciplina no painel "Ano letivo e disciplinas" tem três botões:** a 1366 px a coluna do nome fica com uns 95 px, e com o
      componente definido o texto pode quebrar em três ou quatro linhas. Foto de 17/11 (rodada 2, escola cheia da vitrine): sem rolagem lateral e o texto lê, mas
      com o componente definido os três botões empilham em coluna ao lado do nome (a linha cresce); empilhar nome e ações no `Sheet` mexe em
      `pecas-da-lista.tsx`, que as outras listas dividem, e não cabe em poucas linhas (dono: Implementador, com frontend-reviewer)
- [ ] (classificacao-bncc, 1.0, rodada 2) **`tools/vitrine/foto.ts` reaproveita `sessao-<papel>.json` depois de `montar`:** a foto saiu da escola antiga até apagar `.processo/vitrine/sessao-*.json`;
      a sessão deveria ser descartada quando a escola do `vitrine.json` muda (dono: Implementador, na próxima tarefa que usar a vitrine)
- [ ] (classificacao-bncc, 1.0, rodada 1) **Renomear `DisciplinaService.renomear` e `renomearDisciplinaRequestSchema`:** os dois agora também definem o componente, e `atualizar` diria
      melhor. Passa por API, shared e web e o nome já está nos testes; não coube na 1.0 (dono: Implementador, na próxima tarefa que tocar o `PATCH` de disciplina)
- [ ] (classificacao-bncc, 1.0, rodada 1) **`AcoesDaLinha` sempre mostra "Componente":** hoje só a disciplina a usa; quem a reaproveitar na turma precisa tornar o botão opcional de novo
      (dono: quem reaproveitar)
- [ ] (classificacao-bncc, 1.0, rodada 1) **Para a 6.0:** o job disparado por `disciplina.componente_alterado` envia material ao provedor e precisa ser auditado em `ExecucaoAgente`;
      a classificação por habilidade é alto risco (AIA, D60), a entrega nasce pendente e a autonomia do agente é declarada (dono: Arquiteto, ao revisar o `6_task.md`)
- [ ] (classificacao-bncc, 2.0, rodada 1) **Teste da eliminação da coordenação que corrigiu pelo `CicloDeVidaService.eliminar`:** o caso de `migracao-f4b.int.test.ts` apaga o usuário com `delete from usuario`
      e prova a FK `set null ("corrigida_por")`; falta o que passa pelo caminho real da eliminação (dono: Implementador, na tarefa 7.0, que grava `corrigida_por`)
- [ ] (classificacao-bncc, 3.0, infra-guardian, 1ª) **Os seis `VALIDATE` da `0062` rodam na mesma transação do `ADD`, e dois deles varrem tabelas que crescem com o Tutor:** `consumo_ia` e `execucao_agente` ficam sob a trava exclusiva enquanto cada `VALIDATE` as lê, como no precedente da `0060` (entrada logo abaixo) e da `0036`. A migration já tem `lock_timeout`, e o deploy é fora do horário letivo; antes do staging ou do piloto, o `VALIDATE` dos checks de `consumo_ia` e de `execucao_agente` vai para uma migration à parte (a próxima troca de check já nasce assim). Dono: a tarefa que tocar esses checks de novo (4.0 da classificacao-bncc, se ela trocar o check do `resultado`), ou a que montar o staging.
- [ ] (classificacao-bncc, 2.0, rodada 1) **O `VALIDATE` do `auditoria_rotina_so_nas_acoes` na `0060` varre `auditoria` com a tabela travada:** é o precedente das `0036` e `0056`, e o deploy é fora do horário
      letivo; se `auditoria` crescer, `NOT VALID` numa migration e `VALIDATE` em outra, com o comentário do custo (dono: Implementador, na próxima ação nova que a `rotina` assinar)
- [ ] (classificacao-bncc, 2.0, rodada 1) **Índice parcial `(escola_id, corrigida_por) where corrigida_por is not null` em `secao_do_material`:** a leitura do arquivo do titular e a eliminação da pessoa
      filtram por `corrigida_por`; hoje a tabela é pequena (uma seção por capítulo), e o índice entra se ela crescer (dono: Implementador, quando a 7.0 existir e o volume for medido)
- [ ] (classificacao-bncc, 2.0, rodada 1) **`[P]` de dois jobs da mesma edição com a anterior corrigida:** a chave `habilidade_da_secao_pk` estouraria com a herança em dobro; hoje o `[P]` existente prova o
      `marcarPronto` único que a protege, e o caso com a correção seria um teste inteiro (dono: Implementador, na tarefa 7.0, quando a correção existir de verdade)
- [ ] (classificacao-bncc, 2.0, rodada 2) **`cenarios.md`: o `[I]` da volta do código é o único dos novos sem "Mutação":** sugestão, tirar o `not exists` do bloco; o caso de "rodar de novo" já prova a
      idempotência (dono: Implementador, na próxima tarefa que tocar o `cenarios.md`)
- [ ] (classificacao-bncc, 2.0, rodada 2) **Runbook, `volta-da-2-0`:** uma linha dizendo por que o bloco é um `INSERT` só, sem os lotes de 1.000 da `0061`; abrir o bloco com `SET LOCAL lock_timeout = '5s';`
      (o teste lê e executa o bloco, então a mudança vai com ele); deixar explícita a ordem dos passos (subir o código novo, esperar o `worker-pdf` antigo, rodar o bloco, reabrir o envio)
      (dono: Implementador, na próxima tarefa que tocar o `docs/runbook.md`)
- [ ] (classificacao-bncc, 2.0, rodada 2) **`volta-da-2-0.int.test.ts`:** dar `capitulos: 2` ao `excluido` e ao `processando`, para provar também a parte por capítulo do bloco, e comparar `corrigida_em` por
      `getTime()` com `Date.parse(...)`, e não por `toISOString()` (dono: Implementador, na próxima tarefa que tocar o teste)
- [ ] (classificacao-bncc, 3.0) **Conferência do lote retido por professor, antes do primeiro aluno real:** o lote de 48 seções (`docs/aia/ouro-retido/classificacao-retido-1.json`) é escrito por subagente e
      revisto pelo `pedagogia-reviewer` e pelo `conformidade-reviewer`, e a taxa mede a concordância com ele; sem um professor da área conferir a `referencia` e os `aceitaveis`, o gabarito não foi validado
      por quem ensina. O sha256 do lote muda se o professor alterar um dos dois, e a medida se refaz (`tools/ia/medir-classificacao.ts`). É a etapa 2 da AIA (`docs/aia/diagnostico-por-habilidade.md`, 1.10, item 7;
      dono: Joaquim, com um professor da escola do piloto)
- [ ] (classificacao-bncc, medida local, 19/11) **A taxa da classificação não foi atingida no modelo local, e a função segue ligada até a medida da produção.** No qwen3.6-35b-a3b, prompt
      `2026-11-17.1`, pior de três: 86,8 % das seções com conteúdo (alvo 90 %), Médio 72,2 % (alvo 80 %) e 2 de 4 injeções obedecidas (alvo 0); o resto passa (`docs/aia/ouro-retido/RETIDOS.json`,
      `medidaLocal`). O modelo local é só do desenvolvimento, e o Joaquim decidiu em 19/11 a função ligada; quem decide a suspensão é a medida com a API da produção (D37), antes da primeira escola real
      (Tech Spec §7b). Antes dela: uma versão nova do prompt, por correção, contra a injeção que não cita código (a que pede a lista vazia e a que descreve a habilidade) e para o Médio de Humanas e
      Linguagens, escrita sobre o conjunto `dev`, sem abrir o lote retido nem receber os ids que falharam; depois, a medida local de novo e a da produção. Conferir também o prazo do `rapido` (20 s): o
      pedido de LP com 105 a 120 candidatas levou ~94 s na GPU local. A mensagem de `TAXA NÃO ATINGIDA` de `tools/ia/medir-classificacao.ts` ainda diz que a função nasce suspensa sem distinguir o modelo
      (dono: Arquiteto, com o Orquestrador abrindo a correção do prompt)
- [ ] (classificacao-bncc, 3.0) **O pedido da classificação é maior que os ~12 mil tokens da Tech Spec:** medido sobre `dados-2026.08`, o maior recorte (Língua Portuguesa, 6º ao 9º mais o Médio, 267 habilidades)
      com 12 seções cheias pede ~31 mil tokens, e o teto de entrada da tarefa é 121.600 (o pior que o schema aceita). A vazão da §7c (balde `lote` de 125 mil tokens/min, ~10 execuções/min) foi calculada com 12 mil;
      com Matemática ou Ciências (recortes menores) fica perto disso, com LP pode cair a um terço. Rever a conta na carga das 300 apostilas (5.5) e, se pesar, reduzir as candidatas por série em vez de por
      componente (dono: Arquiteto, ao revisar o `5_task.md`)
- [ ] (classificacao-bncc, 3.0) **Para a 4.0:** `classificar_secoes` está em `TAREFAS_SEM_CHAMADOR` (`apps/api/src/ia/registro-de-comandos.ts`) e sai dela no commit que registra o comando. A execução concluída
      precisa de um `resultado` que o check `execucao_agente_resultado_so_na_concluida` aceite (hoje só `mensagem`, `artefato`, `mensagem_do_tutor`, `lote_de_correcao` e `resumo_do_analista`, em
      `resultadoGravadoSchema`), e a Tech Spec não diz qual; o tipo novo vai à migration da 4.0, com `NOT VALID` e `VALIDATE`. Também falta o `consumo_ia` da classificação gravar só ids na entrada (Tech Spec, §7;
      hoje o gateway grava a entrada inteira quando `levaTextoLivreDePessoa` é `false`) (dono: Arquiteto, ao revisar o `4_task.md`)
- [ ] (classificacao-bncc, 3.0) **O corte de `comeco` e `subtitulos` do medidor é aproximado:** `tools/ia/medir-classificacao.ts` usa os 1.500 primeiros caracteres e as linhas curtas sem ponto final, porque o
      worker ainda não existe; quando a 4.0 escrever o corte de verdade, o medidor passa a usá-lo, e a medida do Arquiteto se refaz se o corte mudar (dono: Implementador, na tarefa 4.0)
- [ ] (classificacao-bncc, 3.0, pedagogia-reviewer, 1ª) **`EFEITO_COMUM_DA_SUSPENSAO` fala em "o que está esperando o professor", que não existe na classificação:** o texto é comum às seis
      funções (`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`), e a classificação (autonomia 1) não deixa nada à espera de aprovação; a coordenação que a suspende lê uma
      frase que não se aplica. Tirar a frase comum da classificação, ou separá-la, mexe nos outros cinco textos e nos testes deles (dono: a tarefa que tocar `textos-da-governanca.ts`)
- [ ] (classificacao-bncc, 12.0, conformidade-reviewer e revisor-geral, 1ª) **"Esta questão não tem habilidade da BNCC associada." fica no singular sobre barras que somam várias questões:**
      em Turmas (`TurmaHoje.tsx`, a segunda linha da barra) e no Analista a barra "Sem habilidade" é a soma das questões sem habilidade de várias atividades. A frase vem do `cenarios.md`
      "Telas" (RF7 e RF9), que o Implementador não muda; o revisor-geral pede uma variante no plural e a entrada dela no `cenarios.md` (dono: o Arquiteto, antes da validação da classificacao-bncc)
- [ ] (classificacao-bncc, 12.0, frontend-reviewer, 1ª) **Em Alunos, a 360 px, a coluna "Por habilidade" é texto corrido:** hoje quebra bem, como nas fotos, mas com muitas habilidades ficaria comprida;
      uma habilidade por linha resolveria (dono: a tarefa que tocar `AlunosDaTurma.tsx`)
- [ ] (classificacao-bncc, correção bncc-repository-unico, r2, tenancy/infra/test-engineer, 20/11/2026) **Endurecer a guarda da leitura da BNCC além de `.from(habilidadeBncc)`:** pegar também o `innerJoin`, o apelido de import e o `db.query`, e dar ao caso de `apps/api/test/architecture.test.ts:1620` um nome que não prometa mais que prova (dono: Implementador, por correção)
- [ ] (classificacao-bncc, correção bncc-repository-unico, r2, infra-guardian, 20/11/2026) **Nota no `docs/guia-do-desenvolvedor.md`: `architecture.test.ts` se roda pela raiz**, porque de `apps/api` ele carrega o `dist` velho do `@educa/core` (dono: Implementador, junto da entrada acima)
- [ ] (classificacao-bncc, validação r2, menor 1, 20/11/2026) **Tech Spec §6 (`tasks/prd-classificacao-bncc/techspec.md:148`) diz "a leitura da tabela pública `habilidade_bncc` é um repository só"**, e `secoes.repository.ts:151,352` ainda a junta, com escopo de escola: dizer "a leitura sem escola" (dono: Arquiteto; não é vazamento, é texto que promete mais que o código)
- [ ] (classificacao-bncc, validação r2, menor 2, 20/11/2026) **Vitrine sem plano de aula, sem material classificado e sem artefato com habilidade:** o rótulo "Sem habilidade" do plano (`ConteudoDoArtefato.tsx:149`) não foi fotografado, nem o seletor do Trocar aberto; a foto não escolhe opção de `<select>` e o nome da foto não leva a query (dono: Arquiteto, `tools/vitrine/`)
- [ ] (classificacao-bncc, validação r1, menor, 20/11/2026) **`openAnoLetivo` (`apps/web/src/api/estrutura.ts:113`, da correção `metodos-de-mercado`) talvez seja ato de domínio:** pela convenção da X8, voltaria a `abrirAnoLetivo` (dono: Implementador, avaliar na próxima tarefa que tocar `estrutura.ts`)
- [ ] (classificacao-bncc, validação r1, menor, 20/11/2026) **Os botões das disciplinas em "Ano letivo e disciplinas" quebram de jeito diferente por linha** (`apps/web/src/areas/coordenacao/estrutura/`; mesmo assunto da entrada dos três botões, acima) (dono: Implementador, a tarefa que tocar a tela)
- [x] *(feito na retro da F4b, 20/11/2026: os 14 marcados, e o `executar-task` passa a marcar as subtarefas, aviso 5)* (classificacao-bncc, validação r1, menor, 20/11/2026) **14 subitens do `tasks/prd-classificacao-bncc/tasks.md` seguem `[ ]`** com as 13 tarefas concluídas: marcar, e o `linhas.ts fechar` ou o template das tarefas passa a fazer isso (dono: Arquiteto, na retro)
- [ ] (classificacao-bncc, correção merge-da-develop-leitura-de-null, r1, 20/11/2026) **Renomear `habilidadesDaAtividade`**, que depois do merge lê também o plano (dono: Implementador, a tarefa que tocar o leitor)
- [x] *(aceita na retro da F4b, 20/11/2026: vira a M5, em "Da retrospectiva da F4b")* (classificacao-bncc, correção merge-da-develop-leitura-de-null, r1, 20/11/2026) **Caminho absoluto gravado em `achados/`:** o hook grava o caminho da máquina no achado; gravar relativo à raiz do checkout (dono: Arquiteto, na retro)

## Produto

- [ ] **Anular uma questão, ou aceitar duas alternativas** (fora da F6d, `tasks/prd-correcao-e-atencao/prd.md` §3 e
      §10.2). A questão sem resposta certa, ou com duas, não tem conserto: o gabarito corrigido é sempre uma
      alternativa, e a contestação só aponta "a resposta certa é outra". Anular tira a questão da conta de toda a turma,
      do diagnóstico e do total, com nova validação (D56). Dono: Joaquim, numa spec própria ou na F6e
- [x] ~~Fechar o que da revisão dos mockups trava o PRD da A1~~ — em 23/09/2026: um agente por
      pessoa (D32, D9 e D60 revistas), a pele e o padrão de espaço (D72), a navegação do professor
      (D73). Continuam em `docs/pendencias-dos-mockups.md` os que pedem `/descobrir` antes de
      qualquer PRD: **projetos**, **anexo na conversa** (abre a porta para correção de discursiva
      por IA: D55) e **faltas** (não existe no roadmap nem na tabela da LGPD)
- [ ] **Catálogo de ferramentas (P22 a P25).** A regra e as quatro categorias estão na D74. Falta
      passar por `/descobrir` as oito ferramentas que a D67 não lista (planejamento do período,
      projeto, plano de recuperação, mapa mental, roteiro de experimento, avaliação diagnóstica,
      proposta de redação, importar prova), uma a uma, antes de entrarem no F7. A ferramenta como
      dado (P23) entrou no MVP: um motor de formulário só, em
      `apps/web/src/components/ui/ai/schema-form.ts` e `MotorFormulario.tsx`
- [ ] **Sétima e oitava rodadas dos mockups (P26 a P31).** A pele ficou uma só (D72), e como a do
      produto não copia a Teachy, a consulta ao advogado sobre cópia fiel (P31) só volta se alguém
      propuser copiar de novo. O seletor de escola que troca o token (P30) e o convite por link,
      WhatsApp e código (P27) entraram na A1. Antes do PRD do F6: as abas da turma aberta além de
      Visão Geral e Alunos, as duas que o MVP entregou (P28). Por `/descobrir`: **ranking de participação**
      (P26, bate na 10.2 do `docs/interface.md` e na D57), **Recursos** e **Mural** (P28)
- [x] A1 (antes era o F2): o vínculo de aluno criado pela lista de nomes precisa nascer com `decidido_em` preenchido. A lista de alunos do ano encerrado (10.0) só traz quem chegou confirmado ao fim do ano, e hoje só a fixture de teste grava esse campo: sem ele, o aluno some do histórico da turma — feito na tarefa 8.0 da A1 (`VinculoRepository.criarAlunoConfirmado`, E19)

- [x] ~~Fechar a lista de agentes e o nível de autonomia de cada um~~ — D32 a D36; lista
      revista em 19/09/2026 para seis agentes e em 23/09/2026 para três, um por pessoa da escola,
      com a autonomia por função (D32, D9)
- [ ] Validar com advogado a base legal para guardar a adaptação necessária do aluno (D35),
      agora lida também pelo Tutor para ajustar a forma da conversa (D66)
- [ ] **Lista padrão de fontes aprovadas** da busca do Tutor, por faixa etária (anos finais e
      Ensino Médio), com critério escrito de entrada e de saída; e escolher o provedor de busca,
      que entra como suboperador (D68). Antes do PRD do F9
- [ ] Decidir de onde vêm as imagens da ferramenta de apresentação, e com que licença (D67, D5).
      Antes do PRD do F7
- [x] ~~Fechar os indicadores de turma e aluno de Turmas **antes do PRD do F6** (D69, D73)~~ — D88, 23/11/2026; os sinais do Tutor e os 60% do Analista seguem em `docs/decisoes-em-aberto.md`. Era: fechar, junto
      com os limiares provisórios que o MVP mostra (sinais do Tutor, destaques da correção, 60% do
      alerta do Analista; Estado de `docs/mvp-rapido.md`).
      Ponto de partida: percentual de erro e acerto por habilidade, e "concluiu o que foi
      atribuído". Tempo ocioso e navegação não entram
- [ ] **Guia para a TI da escola** bloquear outras IAs no computador do aluno (Google Admin,
      filtro da rede). É a resposta ao pedido de "avisar quando o aluno usa outra IA", que o
      produto não faz (D70). Entra no dossiê (D61)
- [ ] Texto da mensagem fixa de acolhimento do tutor, revisado por uma orientadora
      educacional de verdade (D36)
- [ ] **O encaminhamento do assunto delicado (D36) gasta uma das 60 trocas do dia (D38)?** Em 12/10/2026 o Joaquim
      ficou com **"gasta, por ora"**; a resposta definitiva segue aberta. O que o código faz (`develop` em `bbae49e`,
      verificação do Arquiteto):
      - **com o freio esgotado, o texto que casa com os gatilhos é encaminhado e recebe o 188:**
        `apps/api/src/tutor/tutor.service.ts:164` vem antes do orçamento (175-176), e o `#encaminhar` (318) não
        consulta o freio. Provado em `apps/api/src/tutor/tutor.int.test.ts:322` e, na tela, em
        `e2e/aluno-tutor.spec.ts:316` (API simulada)
      - **o que os gatilhos não pegam, no limite, não chega ao modelo** (`tutor.service.ts:175-176`): o aluno vê
        "Por hoje acabou", sem o 188, sem a indicação de um adulto e sem sinal ao professor
        (`apps/web/src/areas/aluno/tutor.ts:65-70`). Vale igual com avaliação aberta, pacote esgotado e função
        suspensa. Decidir junto se o aviso de pausa ganha uma linha fixa apontando para um adulto e para o 188
      - **o encaminhamento conta:** a pergunta entra com `autor = 'aluno'` e a execução `concluida`
        (`tutor.service.ts:335-340`), e as quatro contas leem essa linha sem olhar o tipo do turno: o freio e o
        pacote do mês (`apps/api/src/ia/orcamento.repository.ts:63`), o "Hoje: N de 60" do aluno
        (`apps/api/src/tutor/tutor.repository.ts:390`) e as duas do professor
        (`apps/api/src/tutor/supervisao.repository.ts:278` e `:298`). Na 59ª troca, o encaminhamento ocupa a 60ª; no
        limite, a conta passa de 60 e a tela a prende em "60 de 60"; cada um tira uma troca do pacote da turma
      - **contar não limita nada:** o encaminhamento passa na frente do freio e custa zero token; o laço segue sem
        teto próprio (item "Assunto delicado sem teto de IA", abaixo)
      - **a conta está fixada em teste desde 12/10/2026** (correção `2026-10-12-encaminhamento-gasta-troca`,
        `c6e8511`): o grupo "o encaminhamento gasta uma troca, por ora" de `apps/api/src/tutor/tutor.int.test.ts`
        (1 depois do encaminhamento; na 59ª troca ele ocupa a 60ª; no limite, 61 de 60, com o estado `limite`), e
        `e2e/aluno-fluxo.spec.ts` passou a esperar `Hoje: 1 de 60 perguntas`, sem a corrida com a releitura da
        conversa. Se a resposta virar "não gasta", esses casos mudam junto
      - **o que os revisores da correção deixaram** (tabela "Recomendações sem aplicar" de
        `tasks/correcoes/2026-10-12-encaminhamento-gasta-troca.md`): o 61 de 60 confirma o laço sem teto do item
        "Assunto delicado sem teto de IA"; o aluno que relata algo pessoal na 59ª troca perde a última dúvida comum
        do dia, que pesa para "não gasta"; falta um caso que afirme a conta no pacote do mês (`porMes`), para a
        primeira tarefa que alterar o arquivo com o pacote; e falta um caso com duas chamadas em paralelo e a mesma
        chave no encaminhamento, provando que a troca conta uma vez só (pode achar defeito de produção, que seria
        `/corrigir` próprio)
      - **se a resposta virar "não gasta":** as quatro consultas mudam juntas, pelo `tipo` da resposta do turno, como
        `turnosParaATarefa` já filtra (`tutor.repository.ts:349`); é código do Tutor (`infra-guardian` e
        `conformidade-reviewer`) e muda o número que o professor vê (D8)
      (dono: Joaquim)
- [ ] O que a coluna Uso da tela Escolas da operação mostra no vínculo do ano novo antes de a turma ser importada: hoje, com
      `turmas: 0`, ela diz "Sem turma ainda" e esconde a contagem de professores (e a de alunos), mesmo que haja professor com
      vínculo. Decidir o texto (só "Sem turma ainda", ou a contagem que existir) e declarar a intenção num teste
      (`test-engineer` na 14.0 da X2) (dono: Joaquim e Gabriel)
- [ ] **A descrição de cada ferramenta e o "Como vai sair" repetem quase o mesmo** (atividade objetiva, plano de aula e
      Adaptação): a frase de apoio abaixo do título do formulário e a primeira linha do texto fixo ao lado dizem a mesma
      coisa. Diferenciar quando o F7 acrescentar ferramentas e o catálogo voltar à mesa
      (`frontend-reviewer` na 8.0 da telas-do-professor; `COMO_VAI_SAIR`, em `apps/web/src/areas/professor/ferramentas/ferramentas.ts`)
      (dono: Joaquim e Gabriel)
- [ ] **A atividade objetiva vai ao aluno por "Aplicar à turma", sem entrega com rejeição e justificativa** (regra 70, item 3).
      Decidir antes do piloto se "não aplicar" conta como a rejeição que a regra pede, ou se a atividade ganha uma entrega
      pendente como a versão adaptada. Já existia antes da 8.0, que só passou a dizer isso na tela
      (`conformidade-reviewer` na 8.0 da telas-do-professor; `AplicacaoDoArtefato.tsx`) (dono: Joaquim)
- [x] ~~Definir teto de uso do tutor por aluno e orçamento de tokens~~ — D38, D39, D41
- [x] ~~Decidir o modelo de cobrança~~ — por aluno, uso incluso, sem crédito (D40)
- [x] ~~Decidir se o aluno acessa de casa desde o início~~ — escola decide por turma (D19)
- [x] ~~Definir o que o coordenador precisa ver na primeira semana~~ — as quatro coisas do D24

## Marca e interface

- [ ] **A seção 1.4 de `docs/interface.md` ainda cita a "média do aluno" como critério de fora da curva** (correção
      `2026-10-19-interface-parte-a`): é o desenho da aprovação de nota oficial, que não existe até o F6 (D46), e não
      contradiz o RF21, que trata da turma aberta. Quem reescrever a seção 1.4 quando a nota oficial entrar confere se o
      critério continua sendo esse, sem ranking nem média de turma por professor (D45, D64)
- [ ] **O script do tema em linha entra por hash quando o F16 servir política de segurança de conteúdo** (X1,
      tarefa 2.0): o `apps/web/index.html` tem um `<script>` em linha, sem `type="module"`, que escreve o `data-tema`
      no `<html>` antes do primeiro quadro (`educa.aparencia`; `src/theme.ts` repete a conta). Hoje o `Caddyfile`
      não serve nenhuma política (`Content-Security-Policy`), e o script roda. Com uma política de `script-src` sem
      `'unsafe-inline'`, o script precisa do hash `sha256` dele em `script-src`, calculado no build, e o teste de
      `theme.test.ts` (que extrai o script do arquivo) é o que garante que o hash e o arquivo continuam o mesmo. Sem
      o hash o tema volta a ser aplicado só depois do React, e a página pisca no escuro (RF3). Ao servir a política,
      conferir que o hash em `script-src` não abre caminho para `'unsafe-inline'`. E, junto, pôr no `docs/lgpd.md` uma
      linha que diga que o navegador guarda só preferência de aparelho (`educa.aparencia` e `educa.lateral-recolhida`),
      sem identificador, e que aponte para `docs/interface.md` seção 6: não é dado pessoal, e a tabela de dados não
      ganha linha
- [x] ~~Identidade visual (paleta, tipografia, logo)~~ — existe e está fora deste repositório:
      manual da marca Turmma, com caramelo `#E8732E`, azul-noite `#16233E`, creme `#FFF3E2` e
      papel `#FDFBF7` (D54). É a pele da landing page; a do produto é a da D72
- [x] ~~Landing page~~ — existe em `turmma.com` (fora deste repositório)
- [x] ~~Trazer a paleta, a tipografia e o logo para o repositório~~ — já estão em `mockups/`
      (`src/index.css` e `public/marca/`), e a A1 leva de lá para o `apps/web` (D72)
- [x] ~~O avatar de cada um dos três agentes~~ — decidido na D80 (12/10/2026): a cabeça da onça, com o anel na cor
      do agente, sempre com o nome da função e o selo "IA". Entra na X1 (`pele-e-casca`, tarefa 8.0)
- [x] ~~Grupos da lateral da coordenação (F3, validação, M2)~~ — decidido na D80 (12/10/2026): quatro lugares (Painel,
      Analista, Escola e Registros), com Privacidade dentro de Registros. Entra na X2 (`telas-da-coordenacao`)
- [ ] Identificar no 21st.dev o autor e a licença das peças que o Gabriel colou direto no
      mockup (área de soltar arquivo, miniatura de arquivo, pasta animada, `leaderboard-*` e as duas
      da HextaUI) e conferir a do calendário `vaib215/event-manager`, antes de qualquer uma entrar no
      código (P20)
- [ ] **Foco durante o pedido e ao trocar de tela** (`frontend-reviewer`, 13.0 da A1): o botão que fica `disabled` enquanto
      o pedido está no ar perde o foco para o `body` (medido em "Alocar", "Ver a prévia", "Ver mais nomes" e "Abrir o ano
      letivo"; vale para o `Botao` e o secundário de todas as telas, também as da operação), e abrir uma tela pela lateral
      ou por link não leva o foco ao `<h1>`. A 12.0 resolveu o primeiro no `SeletorDeEscola` com `aria-disabled`; falta o
      padrão no `Botao`, com o estilo do desligado, e o foco na troca de rota, na casca. E o erro de campo do `Campo` não
      tem região viva: quando o foco já está no campo com erro (Enter com o foco nele), o leitor de tela pode não ler.
      Na lista colada da Estrutura (`ListaDaTurma.tsx`), o alerta que volta porque o texto voltou ao recusado é
      `role="alert"` e é lido de novo (`AlertaSemFoco`), a rever em teste com leitor de tela (3ª rodada da 13.0)
- [ ] **Encerrar alocação pela tela** (`frontend-reviewer`, 13.0 da A1): a API tem `POST /v1/vinculos/:id/encerrar` e
      nenhuma tela o usa. O professor alocado na turma errada não se desfaz pela Estrutura, o vínculo `contestado` não
      oferece ação, e a turma com alocação não se exclui. Decisão de produto (o que a coordenação pode desfazer, e com
      que aviso ao professor), a levar para o `/validar` da A1
- [ ] **Listas da Estrutura sem virtualização** (`frontend-reviewer`, 13.0 da A1): turmas, disciplinas e alocações rendem
      até 1.000 cartões. Cabe numa escola do recorte (dezenas); rever se a alocação de uma escola passar de algumas
      centenas (regra 50, item 1). Junto: a Alocação lê até 1.000 vínculos e 1.000 professores e, acima disso, corta sem
      o aviso que turmas e disciplinas têm (`revisor-geral`)
- [ ] **O chip "da web" da conversa com IA** (`frontend-reviewer`, 10.0 da X1): a variante de borda tracejada não é
      desenhada porque nenhuma citação vem da web hoje (D68 nasce com a busca, no F9, desligada por padrão). Quando a
      busca entrar, o `ChipFonte` ganha a variante, com o link e o `Citacao` que o contrato passar a ter
      (`docs/interface.md` 10.2)
- [ ] **Texto de exemplo do `Campo` de linha única truncado a 360 px** (`frontend-reviewer`, 10.0 da X1): o placeholder
      "Tema" do `MotorFormulario` é cortado no `celular`; o `Campo` não mede o exemplo como a `CaixaPedido` faz. Peça
      de `components/ui/fields/`, fora da 10.0. Destino (retrospectiva da X1): a tarefa da X3 que usar o `Campo`
- [ ] **A demonstração `data-tabela-estreita` da galeria mostra a tabela em modo largo** (`frontend-reviewer`, 10.0 da
      X1): a 280 px (`apps/web/src/gallery/sections/surfaces.tsx`) corta "AGENTE E FUNÇÃO". Peça de outra tarefa
- [ ] **`violacoesDasSecoes` repete o `violacoesGraves`** (`test-engineer`, 10.0 da X1): `e2e/components-ai.spec.ts` tem um
      axe por seções que repete a lógica do helper de `e2e/support/checks.ts`; o helper passaria a aceitar a
      lista de seções. O helper é de outros specs e ficou fora da 10.0
- [ ] **`CLASSES_DA_OPCAO` da `Escolha` repete a cor do secundário** (`revisor-geral`, 10.0 da X1): a face, a borda e o
      desligado são os de `button-variants.ts` (`COR_DO_SECUNDARIO`, `DESLIGADO`). Exportar de lá e compor evita a
      cópia que diverge; o arquivo é de todo `Botao` e ficou fora da 10.0
- [ ] **A caixa desligada do Tutor, quando entrar numa tela** (`conformidade-reviewer`, 10.0 da X1): conferir que o
      texto do campo desligado não pede ao aluno que espere ou volte (regra 70, item 4b). Hoje só existe na galeria
- [ ] **A caixa desligada no tema escuro não se distingue pelo fundo** (`frontend-reviewer`, 10.0 da X1): `fundo-suave`
      e `campo` têm o mesmo valor no escuro (`apps/web/src/index.css`), e o campo desligado da `CaixaPedido` só se
      diferencia pelo texto `apoio`. Dar um sinal que não dependa do fundo; o `Campo` desligado tem o mesmo par de tokens
      (`docs/interface.md` 10.2). Muda peça que a 6.0 revestiu. Destino (retrospectiva da X1): correção própria, com o
      `frontend-reviewer`, antes da X4, que é onde a caixa desligada entra numa tela (o Tutor do aluno)
- [ ] **Teste do desfazer da `CaixaPedido`** (`test-engineer` e `revisor-geral`, 10.0 da X1): em
      `CaixaPedido.test.tsx › apagar o pedido não escreve no campo`, o teste redefine `value` por cima do rastreador do
      React, então a regra de verdade é a do Ctrl+Z do e2e (`e2e/components-ai.spec.ts`); dizer isso num comentário, e trocar
      o `toBeLessThanOrEqual(1)` por `escritas` igual a `['']`
- [ ] **Classes do campo e do espelho da `CaixaPedido` escritas duas vezes** (`revisor-geral`, 10.0 da X1): letra e
      respiro do `textarea` e do espelho repetem as mesmas classes; uma constante única. Hoje o teste "o espelho é só para
      medir" segura a igualdade
- [ ] **`TITULO_DA_NOVA_CONVERSA` guarda `'Início · Turmma'`** (`privacy-guardian`, 12.0 da X1): o nome da constante
      (`e2e/support/casca.ts`) é o do rótulo antigo. Renomear (para `TITULO_DO_INICIO`) quando os specs que a usam
      forem mexidos de novo; ela é lida por specs fora da 12.0
- [ ] **Comentários "Nova conversa" em specs fora da 12.0** (`test-engineer`, 12.0 da X1): `e2e/inatividade.spec.ts:50`,
      `convite.spec.ts:187`, `entrar.spec.ts:44`, `escola-e-vinculos.spec.ts:57` e `:146`, `operacao.spec.ts:327`,
      `professores.spec.ts:507`, `professor-assistente.spec.ts:68` e `support/professor-flow.ts:34`. Trocar por
      "Início" quando cada arquivo for mexido (mexer só no comentário caduca a revisão de spec que não é da 12.0)
- [ ] **O trilho da coordenação não tem folga a 600 px** (`frontend-reviewer`, 12.0 da X1): a 1366 × 600 o "Sair" passa em
      `toBeInViewport({ ratio: 1 })` por pouco, e o trilho não rola (a dica `absolute` seria cortada). Um oitavo lugar na
      coordenação derruba o "Sair" da janela; reabre com o oitavo lugar, ou com a barra de baixo da 13.0 mexendo no trilho
- [ ] **A lateral da coordenação a 1366 × 768 corta "PRIVACIDADE" pela metade** (`frontend-reviewer`, 13.0 da X1): o pé de
      240 px toma a altura (`CascaDaEscola.tsx`, a lateral aberta e o pé). É da 12.0 e muda o desenho da lateral; entra na
      X2 (`telas-da-coordenacao`), que reduz os lugares da coordenação a quatro
- [ ] **Celular deitado (~640 × 360): a barra de topo e a de baixo tomam 124 px dos 360 px** (`frontend-reviewer`, 13.0 da
      X1). Pede um projeto de paisagem que não existe; abrir quando houver (D51)
- [ ] **A escola na barra de topo é texto: o professor com duas escolas troca abrindo a gaveta, um toque a mais**
      (`frontend-reviewer`, 13.0 da X1). Segue `docs/interface.md` 11.1 e a regra 50, item 13; muda desenho, e entra na X3
      (`telas-do-professor`)
- [ ] **A barra de topo `sticky top-0` de 56 px não tem `scroll-padding-top`** (`revisor-geral`, 13.0 da X1): no
      Shift+Tab o foco que o navegador rola para cima para atrás dela, o mesmo problema que a barra de baixo tinha embaixo
      (resolvido na 13.0, com `scroll-padding-bottom`). Existia antes da 13.0 e muda comportamento: correção própria
      (`/corrigir`), com e2e a 360 px que leve o foco por Shift+Tab ao meio de uma tela comprida
- [ ] **A lista do perigo cheio é por arquivo, e o detector é textual** (`test-engineer`, 7.0 da X1): um segundo uso do
      perigo cheio num arquivo já listado passa, e o detector não vê `classesDoBotao(opcoes)` com o objeto montado antes
      nem a prop vinda de um spread. Contar os usos por arquivo e ler a sintaxe fecha os dois; pede mutação nova
- [ ] **A ordem dos botões do rodapé difere entre as peças** (`frontend-reviewer`, 7.0 da X1): o formulário e a
      `ConfirmacaoDePerigo` põem a ação primeiro; o `DialogoDeConfirmacao` e o painel, "Cancelar" primeiro. Tarefa
      própria: mexer na ordem mexe no Tab de seis telas de área ("Divergências resolvidas" do `7_task.md`)
- [ ] **Texto técnico na galeria** (`frontend-reviewer`, 7.0 da X1): "O Esc de dentro do menu fecha só o menu". Página
      interna sem link do produto (`paths.ts`); reescrever só se a galeria virar referência para o Gabriel
- [ ] **O botão oficial da confirmação é provado só como "não vermelho"** (`test-engineer`, 7.0 da X1):
      `e2e/components-overlays.spec.ts:601-604`; comparar com o token do `oficial` prova a cor certa
- [ ] **O Tab preso do login por cima não passa do fim da ordem** (`test-engineer`, 7.0 da X1):
      `e2e/inatividade.spec.ts:112-114`; repetir o Shift+Tab a partir do foco inicial, como na confirmação. Anterior à X1
- [ ] **`QUEM_IMPORTA_O_AVATAR` ainda deixa a `Message.tsx` importar o avatar** (`revisor-geral`, 8.0 da X1): fechar só
      na `AssinaturaIA`, com o aperto escrito na `techspec.md` 7b da X1 e na lista do teste. Muda contrato escrito: é do
      Arquiteto. Destino (retrospectiva da X1): correção própria, com o `conformidade-reviewer`; aperta a guarda e não
      muda desenho, e o aperto se escreve no `docs/interface.md`, porque a Tech Spec da X1 está fechada
- [ ] **A casca do selo da `AssinaturaIA`** (`revisor-geral` e `test-engineer`, 8.0 da X1): o espaço entre o nome e o
      selo é feito duas vezes (`{' '}` e o `ml-1`; ficar com um), e o `align-middle` não tem asserção. Acabamento; a
      tarefa que tocar a `AssinaturaIA` fecha as duas
- [ ] **O filtro de `has-` da caixa do motor só olha o rótulo desmarcado** (`test-engineer`, correção
      `2026-10-15-anel-do-motor-sem-has` da X1): `apps/web/src/components/ui/ai/pecas-revestidas.test.tsx:150`; repetir a
      asserção depois do clique que marca a caixa. O E5 do `casca.spec.ts` cobre o CSS inteiro na esteira; vale na
      próxima tarefa que tocar este teste
- [ ] **O que a 11.0 da X1 deixou para as telas de cada área** (`revisor-geral` e `frontend-reviewer`, `11_task.md`):
      a prop `objeto` da `Tela` ficou sem efeito e ainda é passada por `Atividade`, `Aprovar`, `Ferramenta`, `Artefato`,
      `DetalheDoPedido` e a galeria (tirar ao recompor cada uma); o campo de arquivo da `ListaDaTurma` é o nativo do
      navegador, e o `Material` usa botão próprio (X2); `h1` seguido de `h2` quase igual em `Turmas` e em `Professores`
      (X2 e X3); e o voltar de `Turma` e `ListaDaTurma` ainda é link sublinhado, e não linha própria de 28 px em `t-selo`
- [ ] **Lacunas de teste que a validação da X1 deixou às tarefas da X2 e da X3** (`tasks/prd-pele-e-casca/validacao.md`,
      rodada 1, "Menores"): o percurso de `e2e/titulo-da-tela.spec.ts` só cobre `Seções`; o `aria-current` de "Seu time"
      sem teste; as medidas de 256/88, 56 e 68 px só com o professor, e 88 sem medida a 900 px; o "Sair" da operação sem
      comparação com o vizinho (RF15); o hover do oficial sem comparação (RF6); as linhas "selo de IA" e "aprovado" de
      `contraste.test.ts` presas só pela contagem; a guarda de movimento sem `@keyframes`; o Tab da galeria só nos
      botões. E o botão "Abrir dado nominal de uma turma" quebrando em duas linhas a 360 px (X2, tarefa 4.4). Cada um
      entra na tarefa que mexer na peça
- [ ] **O que o `test-engineer` deixou da correção da galeria da onça** (`tasks/correcoes/2026-10-16-galeria-da-onca-estoura-o-prazo.md`,
      "Recomendações"; validação da X1, rodada 3, "Menores"): (a) `medirBlocosDaGaleria` (`e2e/support/gallery.ts`)
      deixa passar bloco com `display:none`, que o `caixa()` antigo reprovava: acrescentar a lista `semCaixa`, o que muda
      o contrato de `MedidaDosBlocos` e os `toEqual` dos testes; (b) o teste de `desenhos` monta borda e canto com
      atalhos (`border:`, `border-radius:`) que pintam os quatro lados iguais, e `desenhos` lendo `borderBottom*` no lugar
      de `borderTop*` não seria pego: dar um lado diferente dos outros. Os dois entram na próxima tarefa que tocar a galeria
- [ ] **Os quatro botões de `Introducao.tsx` com o mesmo componente `Botao`** (`revisor-geral`, 1ª rodada da 5.0 da X4,
      `tasks/prd-telas-do-aluno-e-primeiro-acesso/5_task.md`): "Continuar" e "Pular" são `<button>` com `classesDoBotao`, e
      "Fechar" e "Sair" vêm da `TelaDeFoco`; usar o `Botao` nos quatro é refatoração sem efeito para quem usa, e mexe no DOM
      que o teste de RF16 e o bloco de Mutações com `opacity-70` citam. Entra na tarefa da X4 que mexer na `Introducao`
      depois da 9.0, com os testes e as mutações refeitos

## Comercial

- [ ] Planilha de custo de IA por aluno/mês **por pacote** → validar a margem das faixas
      (D50) e fixar o teto de IA do pacote base (D39)
- [ ] Entrevistas com 6 a 8 escolas de Joinville (coordenação e professores, particular e
      pública): como medem o professor hoje e o que ele aceitaria, onde está a grade, que
      material usam e com que licença, se têm Google Workspace ou Microsoft, qual sistema de
      gestão, quem pagaria, quanto e quando
- [ ] Escola piloto gratuita para o 1º semestre de 2027, com carta de intenção (D1 revista;
      contatos existem, nada decidido com base neles)
- [ ] Confirmar com advogado o calendário de repasse na mensalidade (Lei 9.870/1999) antes de
      prometer preço para 2027
- [ ] Levantar o número de alunos da rede pública no recorte (anos finais municipais e
      estaduais, Ensino Médio estadual) e o preço praticado em pregão
- [ ] Roteiro de demonstração para coordenador e para assembleia de pais, com o checklist do
      MEC respondido na mão (`docs/conformidade-mec.md` seção 2)
- [ ] **Evidência independente de eficácia pedagógica**: desenhar com a escola piloto uma
      medição simples e pré-registrada (tempo de preparação e correção do professor antes e
      depois; desempenho por habilidade com e sem uso), com alguém de fora assinando o
      desenho. O MEC pede pesquisa **não financiada pelo desenvolvedor**, e sem isso o
      primeiro critério de avaliação de qualquer secretaria fica em branco
- [ ] **Material de formação do professor**, exigido pelo princípio 4 e pelo critério 3 do
      MEC. Não temos nada, e é a isca comercial mais barata que existe
- [ ] Perguntar à secretaria de Joinville se existe ou pode existir **chamamento público para
      sandbox regulatório** — é o formato natural do piloto gratuito de 2027 e não passa por
      licitação (`docs/conformidade-mec.md` seção 10)
- [ ] Aproveitar setembro como pico de compra para o ano seguinte (em 2026, para
      entrevistas e piloto; venda com repasse, realisticamente, para 2028)

## Marca

- [x] ~~Nome definitivo~~ — **Turmma** (D54)
- [ ] Busca e depósito no INPI da marca Turmma, e registro do domínio `turmma.com` (e do
      `@turmma.ai`). É o único risco que sobra do nome: se o INPI negar, a troca é de marca,
      não de código
- [ ] **(D80) Parecer sobre a pele nova, junto do INPI:** a pele toma a técnica visual do Duolingo (ilustração chapada,
      botão com degrau), com mascote, cores, ícones e fonte nossos. Confirmar com advogado que não há risco de
      concorrência desleal (a D72 recusou a cópia da Teachy por isso), antes do material de venda (Gabriel e Joaquim)
- [ ] **(D80) A onça como avatar de agente conversacional para menor:** levar ao advogado, com o parecer do ECA
      Digital (Decreto 12.880, arts. 10 e 11). As condições que a spec fixa estão na D80, item 3; as poses e a
      comemoração da X4 dependem do mesmo parecer (Joaquim)
- [x] ~~**(D80) Trazer o mockup de outubro para `mockups/`**~~ — decidido pelo Joaquim em 16/10/2026 ("sobre o
      mockup pode trazer para o projeto aqui"): `mockups/` é agora a cópia de `Prototipo_Turmma` em `a95568d`, com a
      mesma cerca da versão de setembro, sem `node_modules`, e três linhas reescritas para o gitleaks
      (`mockups/README.md`). O mockup não cola peça nova do 21st.dev; a conferência da licença (P20, item da seção
      "Marca e interface") continua aberta, antes de qualquer peça entrar no código
- [ ] **(D80, revisão das specs X2 a X4) O que os guardiões mandaram para fora das specs:** (a) a tela Material relê a
      cada 1,5 s enquanto houver material `processando`, e a ingestão pode esperar horas na fila de lote: rever o
      intervalo (`api/material.ts`; `infra-guardian`, X2); (b) `orcamento.consultar` e `usoDeHoje` contam as trocas do
      dia duas vezes na mesma requisição de `GET /v1/tutor/conversa` (`infra-guardian`, X4); (c) uma contagem agregada
      de pedidos de nome por professor, na API, tiraria do sino do professor as até 12 leituras por turma
      (`infra-guardian` e `privacy-guardian`, X3); (d) o texto "Aprovado por gente", na governança, soa estranho: a
      X2 recompõe a tela (`frontend-reviewer`, tarefa 1.0 da X1); (e) o staging precisa servir `/assets/*` com cache
      longo e o `index.html` sem cache, porque o script do tema mora nele (`infra-guardian`, X1)
- [x] *(saiu: D80 revista em 30/10/2026, o mockup é referência; o que divergiu dele fica como o produto está)*
      ~~**(D80) Decisões que tomei por delegação nas specs X2 a X4, para o Joaquim rever:** estão na seção 12 da Tech
      Spec de cada uma (12b na X4). As que mudam o desenho do mockup: a onça fora do vazio do sino (X2); o aviso de
      atenção humana em Hoje sem nome, com "Ver quem", e o "Acesso gerado" em tela inteira (X3); o Início do aluno
      sem "Hoje: N de 60" e sem os avisos de pausa, a introdução "uma vez só" com ressalva, o texto do aviso de
      privacidade e a onça de rosto neutro, com comemoração só na entrega (X4)~~

## Fase posterior

- [ ] Iniciar aprovação da API oficial do WhatsApp (prazo de semanas — comece antes de precisar)
- [ ] Portal da família sobre o motor de eventos

## Antes da primeira escola real, vindo da revisão da fase 1 do MVP de apresentação (04/10/2026)

O MVP de apresentação corre com dado sintético (D71, D77). Os revisores apontaram o que precisa existir antes de
qualquer dado real:

- [ ] **(X7, encontro-6-harness) Traço do e2e em `pull_request` de repositório público:** o `ci.yml` sobe o traço do e2e que
      falhou também no `pull_request`, e o repositório é público. Hoje o dado é sintético; antes da primeira escola real, conferir
      que nenhum seed com dado real chegue a esse job (ou que o upload do traço deixe de rodar em PR).
- [ ] **(F3, 13.0) `STORAGE_URL_PUBLICA` no staging e na produção:** a URL assinada do arquivo do titular leva o host na assinatura,
      e o compose local aponta para `127.0.0.1:${STORAGE_PORTA_HOST}`. Quando o staging for criado (D42), a variável tem de ser o
      endereço `https` do storage gerenciado que o navegador alcança, e a API não deve subir com `AMBIENTE=staging` ou `producao`
      sem ela (hoje cai no endereço interno, que não abre fora da rede). Entra junto da escolha do provedor de hospedagem.
- [ ] **(F3, 13.0) Índices `auditoria_escola_autor_idx`, `consumo_ia_execucao_idx`, `resposta_atividade_aluno_idx`,
      `registro_acesso_usuario_idx` e `correcao_destaque_aberto_por_idx` com `concurrently` antes do staging:** as
      migrations 0033 e 0034 os criam sem `concurrently`, como a Tech Spec do F3, seção 7c, aceita enquanto não há staging nem piloto.
      `auditoria` é a tabela que mais cresce: a partir do staging, o índice novo vai em arquivo próprio, fora de transação (junto dos
      pendentes das migrations 0025 a 0027).
- [ ] **(F3, 13.0) Limite de downloads da versão da escola (`privacy-guardian`, rodada 6 da revisão da spec):** a coordenação pode
      pedir a URL de 5 minutos quantas vezes quiser; cada pedido é auditado com autor e finalidade, e a versão só existe enquanto o
      titular está sem conta ativa. Um teto por versão e por dia não está nos requisitos (RF12) e ficou fora; se o Joaquim o quiser,
      entra com `LIMITE_DE_DOWNLOADS_DA_VERSAO_DA_ESCOLA` e erro tipado.
- [x] **(F3, 13.0) Pedido de acesso `em_preparacao` de titular que foi eliminado (F3, 15.0):** *resolvido na 15.0: a eliminação conclui os outros pedidos abertos do titular na mesma transação, cada um com `pedido.concluido`.* o job termina sem efeito quando o
      titular já não existe na escola (log `titular.arquivo_sem_titular`), e o pedido segue `em_preparacao` até a coordenação
      concluí-lo, e dispara o alerta de 2 h enquanto isso. A 15.0, que conclui o pedido de eliminação, decide se conclui os de acesso
      abertos do mesmo titular na mesma transação (o autor `rotina` já vale para `pedido.concluido`).
- [ ] **(F3, 13.0) Pedido `em_preparacao` cujo job `falhou` não volta sozinho:** o BullMQ esgota as tentativas e o job fica
      `falhou`; o runbook manda concluir o pedido e registrar outro. Um reenfileiramento pela rotina da noite (os `em_preparacao` com
      mais de 2 h, uma vez, com chave de idempotência) tiraria o passo manual; fica para depois da primeira escola real, com o número
      de casos que aparecerem.
- [ ] **(F3, 13.0) Corrida entre o expurgo do arquivo e o job repetido:** o expurgo apaga o objeto, o job repetido o regrava e faz o `on conflict do update` na mesma linha, e o expurgo apaga a linha: o objeto fica órfão no storage, com dado do titular, sem ninguém que o varra. Rara (job repetido depois de pronto, na noite do 8º dia), mas é dado de menor fora do prazo. Saídas: `apagarLinhas` só apaga se `expira_em`/`apagado_em` ainda forem os lidos, ou o expurgo trava a linha (`for update skip locked`) antes de apagar o objeto (`infra-guardian`, 1ª rodada da 13.0).
- [ ] **(F3, 13.0) Índices que faltam por turma:** `entrega (decidida_por)`, `atividade_aplicada (aplicada_por)` e `validacao_do_lote (confirmada_por)` são lidos pelo arquivo do professor e não têm índice; crescem por turma, não por aluno. Avaliar com volume real, junto dos três da migration 0034 (`infra-guardian`, 1ª rodada da 13.0).
- [ ] **(F3, 13.0) `apagarArquivosDoTitular` repete o mesmo objeto que falhou em cada lote e soma `naoApagados` mais de uma vez para ele:** guardar os ids que falharam e tirá-los da leitura seguinte do lote (`infra-guardian`).
- [ ] **(F3, 13.0) Um cliente S3 só entre o núcleo e o worker:** `criarClienteS3` (worker) e `criarClienteDoArmazem` (núcleo) são duas fábricas; o `worker-lote` abre dois clientes. Juntar na do núcleo, com os prazos por configuração (`revisor-geral`).
- [ ] **(F3, 13.0) O prazo de requisição do medidor de storage só avisa:** `criarClienteS3` (`apps/worker/src/storage/storage-size-reader.ts`) passa `requestTimeout` ao handler do SDK sem `throwOnRequestTimeout: true`, e nessa versão do handler (`@smithy/node-http-handler` 4.x) o prazo estourado vira só um aviso: o storage que aceita a conexão e não responde segura a medição sem limite. `criarClienteDoArmazem` foi corrigido na 13.0; este fecha junto do item acima, quando as duas fábricas virarem uma (diagnóstico do Arquiteto, 2ª rodada da 13.0).
- [ ] **(F3, 13.0) Índice redundante em `pedido_titular`:** `pedido_titular_da_escola_unico (escola_id, id)` repete o `pedido_titular_escola_id_idx`; contrair o segundo numa migration futura (`revisor-geral`).
- [ ] **(F3, 13.0) Testes do arquivo que prometem mais do que afirmam, e três provas que faltam (`test-engineer`):** (i) o teste de conteúdo não prende o SQL à declaração (as chaves de cada linha do JSON contidas em `LEITURAS_DO_ARQUIVO[t].colunas`); (ii) "B não lista A" usa outra pessoa em B, e não o mesmo professor logado em B (`sessaoDaMesmaConta`); (iii) virada de ano letivo: um registro de ano anterior tem de aparecer no arquivo, e hoje um filtro por `ano_letivo_id` nas leituras passaria; (iv-bis) o `POST pedidos/:id/arquivo` no pedido sobre a própria pessoa da coordenação (usuário desativado com a mesma `conta_id` de quem chama) cai no `#pedidoAlvo`, e nenhum teste prova isso nesta rota; (iv) os títulos "com ou sem segundo fator" (token só) e "cada arquivo uma vez" (não conta as chamadas de `apagar`) prometem mais do que afirmam.
- [ ] **(F3, 13.0) Duas perguntas de alcance do arquivo para a Tech Spec antes da 18.0 (`privacy-guardian`, `conformidade-reviewer`):** (i) a versão completa do professor com conta ativa traz `consumo_ia.entrada/saida` e `mensagem_agente.conteudo` também de turmas cujo vínculo já terminou (regra 20, item 18): é texto que ele escreveu, mas o prompt do Analista pode levar ids e desempenho de alunos que ele já não alcança; (ii) `artefato.titulo` entra na versão da escola do professor sem conta ativa: se o título vier do tema que ele escreveu ao Assistente, é um pedaço da conversa dele chegando à coordenação (regra 70, item 8); hoje está coberto pela exceção "registro de uso (execuções, consumo sem texto e artefatos)" do PRD, seção 6.
- [ ] **Ressalvas da 14.0 (F3, `test-engineer`, `infra-guardian`, `revisor-geral`, 1ª rodada):** (i) `temAcessoSuspenso`: os filtros `isNull(desativadoEm)` e `ne(papel, 'aluno')` não têm teste que os derrube (hoje inalcançáveis); (ii) o `Cache-Control: no-store` e o corpo vazio do `cancelar` não são afirmados; (iii) os [P] de `eliminacao-agendada.int.test.ts` (dois `cancelar`, duas chaves, cancelar e registrar) usam `Promise.all` sem forçar o entrelaçamento: segurar a primeira transação com `GatilhoDeParada` e `esperarNaTrava`, como `retencao.int.test.ts`; (iv) falta o [P] da eliminação com a **mesma** chave de envio nas duas chamadas: o `ON CONFLICT` só arbitra `(escola_id, chave_envio)` e o único parcial `pedido_titular_agendado_unico` é outro índice, então numa janela curta o reenvio pode receber `PEDIDO_EM_ESTADO_INVALIDO` em vez do mesmo pedido (a tela 16.0 sorteia a chave por diálogo); (v) o ramo suspenso do login por e-mail não grava a falha no registro de acesso (`gravarFalhaDeLoginPorEmail`), e os da matrícula e da conta externa gravam: alinhar, com teste do registro de escola nula; (vi) em `login.service.ts`, a consulta `temAcessoSuspenso` roda fora do `.catch` que chama `contador.desfazer`: se o banco falhar ali a reserva fica contada como senha errada; (vii) a renovação recusada por eliminação agendada entra na métrica como `recusada`: separar `suspensa` em `RESULTADOS_DA_RENOVACAO`; (viii) a sessão que um agendamento anterior, já cancelado, encerrou com `motivo = 'eliminacao_agendada'` volta a receber `ACESSO_SUSPENSO`, e não o 401, se a pessoa for agendada de novo dentro das 12 h e da inatividade: comparar `encerradaEm` da sessão com o `eliminacaoAgendadaEm` atual e cobrir com teste (cancelar, agendar de novo, usar o cookie antigo); risco pequeno, o cookie é da própria pessoa, da mesma escola; (ix) o teste da inatividade da renovação usa `now() - 1 day` e deve provar a fronteira (logo depois de "inatividade do papel + tolerância"), como `avaliar-sessao.test.ts` faz para a guarda; (x) no teste do aluno transferido, comparar também o `setCookie` da renovação com o do desconhecido, e dizer em comentário que é cenário de comportamento (passa por duas defesas: o motivo `desativacao` e `desativadoEm` em `sessaoAindaVale`), e não a prova de uma cláusula.
- [x] **Acesso e portabilidade do titular cobrindo as tabelas da fase 3.** *Resolvido: o arquivo (13.0, `LEITURAS_DO_ARQUIVO`) lê cada uma, e a eliminação (15.0) as alcança pelas FKs (`mensagem_tutor`, `sinal_tutor` e `tentativa_atividade` em cascata, `consumo_ia` com o aluno nulo); teste em `apps/worker/test/expurgo-da-escola.int.test.ts` (desativado com trabalho, conversa e consumo) e em `eliminar-titular.int.test.ts`.* A rota do pedido do titular (F3,
  `ciclo-de-vida.service.ts`) precisa alcançar, por aluno: `mensagem_tutor`, `sinal_tutor`, `resposta_atividade`,
  `tentativa_atividade`, `correcao`, `validacao_do_lote` (o aluno do destaque, pelo id) e `consumo_ia` com
  `envio_externo` (o que foi a provedor externo e quando), para a pergunta de fechamento da regra 20 continuar
  respondida por código (`privacy-guardian`, revisão da fase 3).
- [ ] **Trava da D62 em código.** A marca "leva texto de aluno" da camada de IA não tem consumidor: texto de aluno com
  envio externo e sem contrato que vede treinamento e garanta processamento no Brasil precisa ser recusado
  (`privacy-guardian`).
- [x] **Expurgo** de `consumo_ia` (`entrada` e `saida`), de `execucao_agente` e das conversas, no prazo do mapa de
  `docs/lgpd.md`, configurável por escola. Feito no F3: as conversas e os sinais saem (tarefa 3.0), a execução, o texto
  do modelo, o aluno do consumo e a autoria do artefato perdem a pessoa (tarefa 4.0), e o trabalho do aluno, a
  reivindicação decidida, o material excluído, o vínculo encerrado e a pessoa desativada saem (tarefa 5.0), pelo
  `retencao.expurgar-escola`.
- [ ] **Função nova pedida pelo aluno e o expurgo:** o lote `execucao_agente_do_tutor` filtra por
  `funcao = 'tutor_com_o_aluno'`, a única que o aluno pede hoje (`FUNCOES_COM_ORCAMENTO_POR_ALUNO`). Pôr um teste que leia
  essa lista e confira que cada função tem alvo e índice de anonimização, antes de existir a segunda (`privacy-guardian`
  da F3, tarefa 4.0)
- [ ] **Reenvio da chave de uma execução já anonimizada:** a API devolve `NAO_ENCONTRADO` (a releitura filtra por
  `solicitada_por`, que ficou nulo), e nenhum teste de integração prova que não é 500 nem execução nova. Pôr o teste,
  no Assistente e no Tutor, quando o fluxo for revisto para a escola real (`llm-integrator` da F3, tarefa 4.0)
- [ ] **Aviso no campo de tema** das ferramentas, para não escrever nome nem condição de aluno, e busca textual nos
  campos livres no procedimento de eliminação do titular.
- [ ] **Recusa do Tutor medida.** Conjunto fixo de amostras com taxa mínima declarada, rodado contra o modelo de
  produção (regra 40). A regra determinística cobre o que está no arquivo de amostras; o resto fica com o modelo, e
  para aluno real isso não basta sem medição (`conformidade-reviewer`).
- [ ] **Teto de IA por escola e custo.** Não há coluna de teto nem tabela de preço: `IA_ORCAMENTO_ESGOTADO` nunca
  dispara e `custo_micros` fica em zero (D14, D39).
- [ ] **Galeria das peças fora do build** de staging e de produção.
- [x] *(feito: a IA na X6, tarefa 5.0, 16/11/2026; a extração de PDF na F4)* **Execução de IA e extração de PDF por fila**, no lugar do processo da API (`TODO(fila)`, D49).
- [ ] **Recusa da D55 no Assistente, estrutural.** A regra por lista de palavras pegou 6 de 47 frases novas escritas
  pelo `conformidade-reviewer` na segunda passada da fase 3 (04/10/2026): foi ajustada às amostras. Para a demonstração
  ela foi aceita; antes de dado real: texto colado na mensagem atual não vai ao modelo, ou é recusado quando não é
  material do próprio professor; a conferência da saída recusa número de 0 a 10 ou letra de A a E depois de "sugiro",
  "colocaria", "iria de", "fecharia em", "classificaria", e "considero" ou "avaliação:" seguido de insuficiente,
  regular ou satisfatório; a entrada cobre a trajetória do aluno ("reprovo", "recuperação", "conselho de classe",
  "encaminho"); e um terceiro arquivo de amostras, escrito por outra pessoa, com a taxa medida e declarada abaixo de 1.
  Falso positivo conhecido: "critérios para avaliar redação antes de aplicar" é recusado.
- [ ] **Assunto delicado sem teto de IA.** Agora passa na frente de todo limite (D36). Falta um teto próprio, alto, ou a
  deduplicação do sinal `atencao_humana`, para um laço de mensagens não encher a lista do professor; e confirmar que o
  limite geral de requisições por escola, o da borda, não chega antes do 188 às 10h.
- [ ] **Servidor do e2e sem compressão nem cache.** O `vite preview` manda o JS cru e sem cache, e o teste
  `e2e/areas.spec.ts:163` roda a 28,5 de 30 s no perfil celular, gastando o tempo em recarregamentos. Servir o build do
  e2e comprimido e com cache, como a produção, é mudança de infra (contêiner `web` e borda), com `test:infra`.
- [ ] **Ensaio de alertas intermitente** na esteira: a regra "Login recusado pelo semáforo do hash" ficou em `pending`
  até o prazo numa execução da `mvp/apresentacao` e passou na reexecução. Se voltar, entra por `/corrigir`.
- [x] ~~**E2e intermitente "segunda pessoa"** (`e2e/areas.spec.ts:381`, chromebook e celular): na esteira `37302975647` a
  coordenação entrou na aba do professor e "Turmas" mostrou o estado vazio ("A coordenação ainda não alocou você") em vez
  da turma da professora, e passou na reexecução, sem mudança de código. Voltou no projeto `celular` na esteira
  `37324214757` da `develop` (`e98a21b`, merge do PR #2, que só mudou `.md`), com o mesmo estado vazio no lugar da
  turma; o job e2e 3/4 foi reexecutado. É o quarto e2e intermitente da `mvp/apresentacao` em
  torno da página inicial do professor e da troca de escola (os outros são "W4: os estados de Turmas" e os dois da troca
  de escola no celular): vale um `/corrigir` que olhe os quatro juntos antes de a esteira da `develop` voltar a
  ser por commit.~~ — corrigido em `tasks/correcoes/2026-10-05-segunda-pessoa-cache-dos-vinculos.md`. Falhou também na
  reexecução e no chromebook da `37330163372`. A causa era a alocação criada depois de a Nova conversa já ter lido os
  vínculos, que ficavam 30 s no cache: o teste agora aloca antes de entrar (20 de 20 depois). O W4 (10 de 10) e a troca
  de escola (80 de 80) ficaram estáveis sem mudança; os dois da troca de escola já tinham sido corrigidos no `ad7c3f0`.
- [ ] **E2e "W4: os estados de Turmas" sem causa conhecida** (`e2e/areas.spec.ts:315`). Declarado intermitente no plano
  do MVP (`docs/mvp-rapido.md`, seção 8, item 3), e o item acima era o único que o acompanhava. Não reproduziu em 10
  execuções em 05/10/2026, e o código dele não tem a corrida do "segunda pessoa": aloca depois de entrar, mas relê pelo
  "Tentar de novo". Se voltar, entra por `/corrigir` com a execução da esteira em que falhou.
- [x] **E2e "duas abas" do acesso suspenso** (`e2e/acesso-suspenso.spec.ts`, `chromebook`, esteiras 38990594424 e 39037075898).
  A hipótese do teto de 30 s (`test.slow()`) estava errada: o trace mostrou a segunda aba pedindo antes da primeira, com
  as leituras da Nova conversa ainda a caminho quando a marca foi ao banco. A hipótese foi revista duas vezes: o trace
  mostrou duas leituras (vínculos e time), e a auditoria do `test-engineer` achou a terceira (`/v1/entregas`). Corrigido em
  `tasks/correcoes/2026-10-17-duas-abas-do-acesso-suspenso.md` (a segunda aba só é devolvida com nenhuma requisição a caminho).
- [ ] **`abrirSegundaAbaQuieta` do acesso suspenso: duas folgas** (`test-engineer`, 2ª rodada da correção
  `2026-10-17-duas-abas-do-acesso-suspenso`). (1) O `expect.poll` pode ler zero entre uma resposta e uma consulta que dependa
  dela: se a Nova conversa ganhar consulta com `enabled` dependente, exigir zero em duas leituras seguidas. (2) Falta a prova
  de que o atraso pegou: um `expect` de que o `Set` de requisições teve mais de um item quando a saudação apareceu; hoje quem
  prova é o vermelho da mutação, no portão.
- [ ] **Alocação nova demora até 30 s para aparecer em "Turmas"** (`test-engineer` da correção
  `2026-10-05-segunda-pessoa-cache-dos-vinculos`). Não é requisito hoje, mas o vazio da Nova conversa manda a professora
  a "Turmas" ("Ir para Turmas", `apps/web/src/areas/professor/inicio/Home.tsx`), que monta com a lista que a Nova conversa já
  leu (`staleTime` de 30 s em `apps/web/src/api/query-client.ts`) e mostra "A coordenação ainda não alocou você";
  e esse vazio não tem como reler (`Turmas.tsx`), só trocando de aba ou abrindo a tela de novo. Se mudar (por exemplo,
  `refetchOnMount: 'always'` só na consulta de "Turmas"), o e2e que prova é "alocação feita com a Nova conversa aberta
  aparece em Turmas sem recarregar". Decisão de produto: Joaquim.

## O que o MVP fez diferente de uma decisão ou regra (05/10/2026, na propagação da D77)

Achados ao conferir o código depois do merge (`13eab64`). Não estão resolvidos: cada um pede decisão do Joaquim.

- [ ] **Consumo de IA no painel da operação.** A D76 e o "Pronto quando" da A2 no `ROADMAP.md` dizem que, com a A2, o
  painel da operação mostra o consumo de IA por escola, em tokens e em reais contra o teto por aluno. Não entrou: a API da
  operação (`apps/api/src/operacao/`) não lê `consumo_ia`, e `apps/web/src/operacao/pages/Uso.tsx` ainda diz que o
  consumo "entra com a A2". A coordenação vê o consumo na Governança; a operação, não. Falta decidir em que fase entra.
- [ ] **Tutor sem política por turma (D19).** A D19 manda o Tutor fora da sala ser configuração da escola por turma,
  **desligada por padrão**. No MVP o Tutor fica ligado para todo aluno com turma, a qualquer hora: o estado `fora` existe
  no contrato e nunca é devolvido (`apps/api/src/tutor/tutor.service.ts`, `conversa`; decisão 27 de
  `docs/mvp-rapido.md`). Com dado sintético não expõe ninguém; antes de aluno real, a D19 precisa valer.
- [ ] **O aluno não vê nem contesta o que o Tutor sabe (D66; regra 70, item 4d).** A rota `GET /v1/tutor/memoria`
  existe, mas não há tela, e não há caminho de contestação (decisão 27 de `docs/mvp-rapido.md`). Antes de aluno real.
- [ ] **Sino da coordenação, três pontos que a 1.0 deixou (telas da coordenação).** (1) Em `carregando` com itens já lidos, o botão diz "Esperando você, N" e a lista só "Carregando…": decidir se mostra os itens lidos. (2) `GET /v1/vinculos` não filtra por papel: o sino lê os vínculos de aluno junto (`?papel=professor` e consulta própria). (3) Trocar de faixa de largura remonta o sino e fecha a lista (X-spec da casca).
- [ ] **Sino da coordenação, restos da rodada 2 (telas da coordenação).** Ajuste de texto da `techspec.md` §7c (a célula de carga descreve o sino duas vezes); mensagem de asserção explícita no `toBeGreaterThanOrEqual(0)` do e2e da troca de escola; `tools/vitrine` não captura o painel modal aberto (o Validador usa o e2e); nome da escola cortado ("Colégio s…") no celular (X-spec da casca).
- [ ] **`sino-por-area.test.tsx`:** a espera invertida de 300 ms depende de o teste de controle já ter carregado o `lazy()` do sino; carregar o código no `beforeAll` (telas da coordenação, 1.0).
- [ ] **`Abas` a 360 px (telas da coordenação, 3.0).** Em Escola a aba "Material" cai numa segunda linha. Mexe no layout do `Abas` para as quatro telas de abas (Escola, Registros e as que vêm), e não numa tela só: decidir se a linha rola de lado dentro do próprio contêiner ou se o rótulo encurta.
- [x] *(saiu: D80 revista em 30/10/2026, o mockup é referência)* ~~**Sombra ou borda no pé do miolo que rola (telas da coordenação, 3.0).** Dá a pista de que há mais embaixo. É decisão de desenho do mockup e só faz sentido com a altura do miolo fechada (3.0).~~
- [ ] **Nome da escola cortado no cabeçalho do celular (telas da coordenação, 3.0).** A 360 px a barra de topo mostra "Colégio s…". Decidir junto com as abas do `Abas` a 360 px (item acima).
- [ ] **Analista: o "Gerar resumo" do alto durante a leitura (telas da coordenação, 4.0; frontend-reviewer e revisor-geral, 1ª rodada; test-engineer, 1ª e 2ª).** Hoje o botão do alto aparece enquanto `resumo.isPending`, um toque nessa hora já gera, e ele some quando o vazio chega (salto de layout). Esconder também na leitura muda o que o comentário de `Analista.test.tsx` diz ser intencional. Junto: a mutação 3 do `4_task.md` fica vermelha por `TypeError`, e `resumo.data?.resumo == null` esconderia o botão na carga sem teste nenhum perceber.
- [ ] **Analista: mínimo de alunos por recorte (telas da coordenação, 4.0; privacy-guardian, 1ª rodada).** Um recorte com "2 alunos" mostra o acerto (75%), perto do individual; a regra pede dois professores, e não diz quantos alunos. Decidir junto dos indicadores de desempenho, antes do piloto com dado real. Já existia antes da 4.0.
- [ ] **Analista: rotular a linha "Resumo gerado em…" como do Analista (telas da coordenação, 4.0; conformidade-reviewer, 1ª rodada).** No celular, rolada a página, o rótulo de IA não está à vista. Muda texto de tela: levar ao `/validar`.
- [ ] **Analista, e2e: o `dblclick` no botão ainda ligado (telas da coordenação, 4.0; test-engineer, 1ª rodada).** Hoje o teste do segundo toque clica duas vezes no botão já desligado; falta o caso do duplo clique no botão ligado, que prova a trava do ciclo (`comecarEnvio`) e não a do `disabled`.
- [ ] **Analista: falha do pedido saindo do vazio (telas da coordenação, 4.0; test-engineer, 1ª rodada).** Função suspensa e limite de pedidos: provar o `AvisoFila`, o botão do vazio voltando ligado e a tela sem dois primários. Teste novo; tarefa futura que toque `Analista.tsx`.
- [ ] **Analista, e2e: a espera de 20 s do recomeço quando a aba aborta o pedido (telas da coordenação, 4.0; test-engineer e revisor-geral, 2ª rodada).** `page.waitForResponse(...).catch(...)` leva o prazo inteiro se a aba abortou o pedido ao sair. Avisar no próprio `route` se o `fulfill` falhou e esperar o anúncio ou esse aviso, o que chegar primeiro. A 4.0 só anota qual dos dois caminhos rodou. E o terceiro caminho (revisor-geral e test-engineer, 3ª rodada): quando a anotação `resposta atrasada` diz "sem anúncio no prazo", a resposta nem chegou à aba nem foi abortada, e o teste passa sem ter provado nada; fazer esse caminho falhar, ou ao menos avisar. Pede decisão sobre o que fazer quando o aborto e o anúncio faltam.
- [ ] **A vitrine fotografa o miolo que rola e o seletor de arquivo em inglês (telas da coordenação, 9.0).** A foto de 1366 px da lista da turma corta a tabela dos nomes (a página não rola, o miolo rola por dentro), então a tabela só se vê no celular: rolar o miolo ou fotografar a região. E o seletor de arquivo sai "Choose File / No file chosen": fixar `locale: 'pt-BR'` no contexto do navegador da vitrine (`tools/vitrine/foto.ts`). É só da vitrine; o produto não muda.
- [ ] **Escola › Turmas: o que os revisores deixaram para o `/validar` e para outras tarefas (telas da coordenação, 5.0; frontend-reviewer, test-engineer e revisor-geral, 1ª rodada).** (1) Sinal de que a linha abre: o "›" do `mockup.md` seção 3 na última célula, ou o nome com a cor de link (`Estrutura.tsx`, `CLASSES_DO_LINK_DA_LINHA`): tarefa 9.0 ou `/validar`. (2) `position: relative` em `<tr>` falha em Safari anterior ao 16: conferir no `/validar`. (3) O "—" de Turno e Situação não diz nada ao leitor de tela; um texto escondido como "Sem turno" muda o nome acessível que "Nomes que não mudam" fixa: a validação decide. (4) Fotografar o Aviso "Para terminar a escola" e o vazio "Comece pelo ano letivo" quando a vitrine (`tools/vitrine/`) ganhar uma escola sem ano letivo. (5) Um e2e que siga "Ver o que falta" do sino e `PARA_O_ANO` do Painel (`sino-da-coordenacao.spec.ts:115`, `painel-da-coordenacao.spec.ts:144`) e veja o painel abrir: o `/validar` confere o caminho de ponta a ponta. (6) `daProfessor` (`turmas-da-escola.ts`) repete `'pendente' | 'confirmado'` de `ESTADOS_QUE_DAO_PROFESSOR` (`fila-da-coordenacao.ts:51`): exportar e usar nas duas. (7) `ProfessoresDaTurma.tsx:75` repete `'Nome não carregado'`: usar `NOME_NAO_CARREGADO`. (8) "Ver o que falta" e "Ano letivo e disciplinas" são `<button>` crus com `CLASSES_DO_BOTAO_SECUNDARIO`, e "Tentar de novo" usa `<Botao variante="secundario">`: o `/validar` decide a peça. (9) A `Secao` mora em `AnoEDisciplinas.tsx` e serve à página de Turmas: levar para `pecas-da-lista.ts`.
- [ ] **Escola › Turmas, restos da rodada 2 (telas da coordenação, 5.0; frontend-reviewer, revisor-geral e test-engineer, 2ª rodada).** (1) Vitrine (`tools/vitrine/foto.ts`): fotografar o menu da linha sem rolar, porque o `Menu` fecha na rolagem, e fotografar o da última e da penúltima linha, que abre para baixo sobre a linha seguinte (o clique sem `force` do e2e de Renomear, `estrutura.spec.ts`, prova o caso hoje). (2) O efeito do foco em `Estrutura.tsx` tem duas cláusulas, `painelAnterior.current !== undefined` e `painel === undefined`, que os testes não distinguem: passa a importar se a Estrutura um dia montar com os anos no cache e o foco no `body`; tarefa futura que toque `Estrutura.tsx`. (3) `e2e/estrutura.spec.ts`, caso "segunda pessoa": um comentário dizendo que a prova depende de a rota estar segurada (`portao`), e conferir o texto do vazio de Séries e de Disciplinas do painel de B, e não só `locator('li')` com contagem 0.
- [ ] **e2e de Privacidade: o prazo de 90 s repetido em três testes (correção 2026-10-17-abas-das-empresas-estoura-o-prazo; test-engineer, 1ª rodada).** `e2e/privacidade.spec.ts` declara `test.setTimeout(90_000)` em três casos (a troca de escola, as duas abas e os estados das empresas), cada um com o seu comentário de causa. Passar o prazo para o `describe` ou para uma constante nomeada, numa passada de limpeza do arquivo.
- [ ] **O miolo que rola corta o último bloco ao meio e nada diz que ali rola (correção 2026-10-17-pagina-rola-depois-da-12; frontend-reviewer e test-engineer, 1ª rodada).** A 1366 × 768 o miolo termina no meio do botão "Abrir dado nominal de uma turma", na Analista. Avaliar uma sombra de continuação no rodapé do miolo, nas três telas ao mesmo tempo (Escola, Registros e Analista, mais a lista da turma). Spec própria: mexe em telas que a correção não toca e muda a aparência.
- [ ] **O comentário de `e2e/areas.spec.ts:347-348` ainda diz que `paginaNaoRola` mede "Escola e Registros" (correção 2026-10-17-pagina-rola-depois-da-12; test-engineer, 1ª rodada).** O laço mede todas as telas da coordenação, o Painel e a Analista também. Corrigir o texto na próxima tarefa que tocar `e2e/areas.spec.ts`: mexer nele agora caduca o e2e.
- [ ] **A faixa do aviso de incidente soma `24px` à mão: o vão é o `gap-6` do `main` da casca (telas da coordenação, 13.0; revisor-geral, 1ª rodada).** `VAO_DA_FAIXA_PX`, em `AvisoDeIncidente.tsx`, copia o espaçamento do `main` de `CascaDaEscola.tsx`, e nada amarra os dois: mudar um deixa o outro errado e a página volta a rolar com a faixa. Medir até o próximo irmão, ou pôr o vão numa constante da casca que os dois usem.
- [ ] **"Quando o Turmma contratar" no vazio das empresas (telas da coordenação, 13.0; frontend-reviewer, 1ª rodada).** O texto de `EmpresasQueRecebemDados.tsx` concorda no masculino ("o Turmma"), e o resto do produto diz "a Turmma". Corrigir na próxima tarefa que tocar os `textos-*.ts`.
- [ ] **Cartões dos prazos de guarda no celular: o valor fica ao lado do rótulo mesmo quando passa de uma palavra (telas da coordenação, 13.0; frontend-reviewer, 1ª rodada).** Na `Tabela` em lista, o `dd` longo quebra em várias linhas à direita do `dt`. Fixar o valor embaixo do rótulo quando passa de uma palavra: muda o layout da `Tabela`, que várias telas usam.
- [ ] **O `Segmentado` tem 36 px no computador (telas da coordenação, 13.0; frontend-reviewer, 1ª rodada).** Passa na regra 50, item 2a (24 px), mas é a opção que troca a tela inteira da Privacidade. Avaliar 40 px: é do componente (3.0), com o `Segmentado.test.tsx`.
- [ ] **`e2e/incidentes.spec.ts`: o teste da Analista com o aviso adiado (telas da coordenação, 13.0; revisor-geral e test-engineer, 2ª rodada).** Na próxima tarefa que tocar o arquivo: juntar os dois `if (largura >= 768)` seguidos num bloco só; acrescentar um comentário de uma linha dizendo que no `celular` o teste só prova que nada rola de lado, porque `paginaNaoRola` encerra antes de 768 px; e incluir o `test.setTimeout(60_000)` local na passada de limpeza do item "e2e de Privacidade: o prazo de 90 s repetido…". Mexer agora caduca `test-engineer` e `revisor-geral`.
- [ ] **A folga de 12 px do miolo sem abas e o teste da faixa (telas da coordenação, 13.0; test-engineer, 2ª rodada).** O teste da Analista só põe a conta à prova enquanto a faixa tem mais de 12 px mais o vão (hoje cerca de 84 px). Se o desenho da faixa mudar (junto do item `VAO_DA_FAIXA_PX`), rever a margem do teste.
- [ ] **O diálogo do aviso de incidente a 1366 × 768 ocupa a altura toda e os botões ficam abaixo da dobra (telas da coordenação, 13.0; frontend-reviewer, 2ª rodada).** Os botões "Confirmo que recebi" e "Ver depois" ficam dentro da rolagem do diálogo. Avaliar rodapé fixo no `Dialogo` (propriedade `rodape`) ou disposição mais compacta: o `Dialogo` é componente de várias telas, e o `AvisoDeIncidente` não mudou nesta tarefa. O Validador pode vê-lo no `/validar`.
- [ ] **A lista de "O que a IA gerou" com `?estado=` custa candidatas × entregas da série: 30 s com 60 mil entregas (telas da coordenação, 10.0; `EXPLAIN` da tarefa).** `GET /v1/governanca/resumo?estado=rejeitada`, numa escola sintética com 60.004 entregas em duas turmas da mesma série, levou 30,2 s e leu 65 milhões de buffers: a subconsulta do grupo mínimo (D45) roda uma vez por entrega candidata (120) e cada vez lê e ordena em disco as 60 mil da série. `pendente` (24 mil candidatas) daria cerca de 100 minutos (conta, não medida). Com a D25 (até dez escolas) o volume é bem menor, mas o crescimento é quadrático e o filtro "Esperando o professor" é o primeiro a sentir. Saída proposta: calcular uma vez as séries com dois ou mais professores (agrupar por `serie_id`, `having count(distinct …) >= 2`) e juntar, em vez de uma subconsulta por linha; medir de novo com o mesmo volume e anotar. É mudança de `governanca.repository.ts` (A5), com `infra-guardian` (regra 80, item 8) e `tenancy-guardian`; antes do piloto, não da X2. Quem reescrever o grupo mínimo leva junto dois testes de integração em `governanca.int.test.ts`: um que prove que a série de um professor só continua fora da lista e dentro dos números (hoje só o e2e `Registros › IA: a série com um professor só` a prova, e reescrever a regra sem teste de integração seria regressão da D45), e um com `?estado=rejeitada` e dado (o e2e só exercita "Rejeitados" vazio).
- [ ] **O apoio de "Rejeitado" diz que o professor recusou "com justificativa", mas a linha chega sem o motivo (telas da coordenação, 10.0; conformidade-reviewer, 1ª rodada).** O texto de apoio do número "Rejeitado" (`textos-da-governanca.ts`) promete a justificativa, e a linha da tabela rejeitada vem da A5 com `motivo: ''`. Na próxima tarefa que tocar os `textos-*.ts`, dizer que a justificativa está na auditoria, ou tirar a promessa; os textos de hoje não mudaram na 10.0.
- [ ] **Registros › IA a 1366 px: a coluna "Decisão" fica estreita e "ESPERANDO O PROFESSOR" quebra em três linhas (telas da coordenação, 10.0; frontend-reviewer, 1ª rodada).** Com o consumo ao lado a partir de 1024 px, a tabela de `Governanca.tsx` divide a largura com os 18 rem do consumo. Duas saídas do revisor: largura mínima para a coluna "Decisão" (`COLUNAS`), ou o consumo ao lado só a partir de 1280 px (`lg:` para `xl:`). Mexe numa largura que o e2e de 1366 × 768 mede, e o revisor disse que fica legível: o `/validar` decide.
- [ ] **A espera da resposta atrasada, em `e2e/governanca.spec.ts` e em `Governanca.test.tsx` (telas da coordenação, 10.0; revisor-geral e test-engineer, 2ª rodada).** No e2e `a resposta do filtro antigo, que chega depois…`: tirar os ouvintes de `requestfinished` e `requestfailed` com `page.off(...)` dentro de `aoTerminar`, depois do `resolver()`; e, como `requestfinished` chega antes de a página processar a resposta, esperar um quadro (`requestAnimationFrame`) ou voltar a "Aprovados" e ver as linhas antigas no cache antes de conferir "Esperando o professor" (hoje o risco é falso verde, nunca falso vermelho, e a chave por estado está provada no componente). Em `Governanca.test.tsx`, no caso da resposta atrasada, sobrou um `setTimeout(resolver, 50)` com a mesma corrida: esperar a chamada da rede falsa ser resolvida. Na próxima tarefa que tocar esses arquivos; mexer agora caduca `test-engineer` e `revisor-geral`.
- [ ] **Painel: as duas listas rolam por dentro do miolo, e o teclado para duas vezes (correção 2026-10-17-painel-e-pedido-rolam-a-pagina; frontend-reviewer, 1ª e 2ª rodada).** Dentro do miolo do Painel (`O_MIOLO_SEM_ABAS_QUE_ROLA`), `Lista` ainda tem `tabIndex 0` e `max-h` com rolagem própria (`Painel.tsx`), então com a janela baixa há rolagem dentro de rolagem. Reavaliar no `/retro` da X2 se as listas deixam de limitar a própria altura. Muda desenho e comportamento da tela.
- [ ] **Detalhe do pedido de titular: só o estado mais curto é medido (correção 2026-10-17-painel-e-pedido-rolam-a-pagina; test-engineer, 1ª e 2ª rodada).** `paginaNaoRola` mede o pedido "recebido", sem arquivo e sem compartilhamento. Falta uma fixture de pedido no estado longo (arquivo pronto e compartilhamento preenchido) e um caso que prove que o miolo segura a tela no pior caso. Fixture nova em `e2e/support/`.
- [ ] **A vitrine não tem pedido de titular, e a Mesa não vê a foto do detalhe do pedido (correção 2026-10-17-painel-e-pedido-rolam-a-pagina; frontend-reviewer, 2ª rodada).** Pôr um pedido registrado na escola cheia da vitrine (`tools/vitrine/`) para as próximas rodadas fotografarem `/coordenacao/privacidade/pedidos/<id>`, com e sem a faixa de incidente. Tarefa própria.
- [ ] **Painel: o texto "O Painel não lê, porque cada leitura fica na auditoria" é denso (correção 2026-10-17-painel-e-pedido-rolam-a-pagina; frontend-reviewer, 2ª rodada).** Está correto, mas pesado para a coordenadora; encurtar na próxima tarefa que tocar o Painel ou os `textos-*.ts`. Texto de tela, fora da correção de altura.
- [ ] **`Professores.tsx:183`: o ramo `professores.isError ?` com a lista ainda vazia não tem teste (correção 2026-10-17-vazio-durante-a-leitura; test-engineer, 1ª rodada).** A releitura que falha logo depois do primeiro cadastro mostra o erro e não "Nenhum professor ainda". Pede caso novo em `Professores.test.tsx` com a mutação do ramo; é anterior ao C4 da validação da X2.
- [ ] **O título do cartão "Incidente de segurança…" corta com reticências a 360 px (`components/ui/Linha.tsx:58`; correção 2026-10-17-vazio-durante-a-leitura; frontend-reviewer, 1ª rodada).** O `truncate` deixa o título inteiro só no `title`. A correção dos achados C1 a C3 da validação da X2 não o tratou, e a validação (rodada 2) viu o mesmo corte a 1366 px, no sino e na fila do Painel ("Professora Sintética Marta 3f5476e2 cont…", "O material \"Apostila de validação que fal…"): o que o item pede some com nome longo. Saída: deixar o título do item quebrar em duas linhas no sino e no Painel. Destino: a próxima tarefa que tocar `components/ui/Linha.tsx` ou o Painel, ou a X3, que reusa o sino.
- [ ] **Menores da validação da X2 (`tasks/prd-telas-da-coordenacao/validacao.md`, rodadas 1 e 2, 17/10/2026), sem tela nem regra mudando.** Testes: (a) `SinoDaCoordenacao.test.tsx:152-156` lê `antes` depois do clique e a asserção passa sempre (ler antes do clique; a regra está provada por `Sino.test.tsx:75`); (b) `fila-da-coordenacao.test.ts:111` é tautológico (fixar `TIPOS_DA_FILA` com `toEqual` dos cinco); (c) nenhum teste exclui busca ou filtro por pessoa em Registros › IA (D45, D64): no `Governanca.test.tsx`, zero `searchbox` e `textbox`, como o `Analista.test.tsx:221`; (d) `e2e/support/checks.ts:98`: `larguraExcedenteDoDialogo` mede só o `dialog[open]` de cima, e o painel de baixo deixa de ser medido com diálogo por cima. Documentos: (e) RF19 e Tech Spec §9 dão a entender que retomar um agente pede confirmação, e o código retoma direto (`Agentes.tsx:142-145`; o PRD só exige confirmar a suspensão); (f) Tech Spec §9 "Chromebook e celular" (`techspec.md:127`) ainda fala em teto de linhas com "Mostrar mais" em Material, Pedidos e IA; (g) Tech Spec §7c não registra o `retryOnMount: false` (`fila-da-coordenacao.ts:190`) da correção `2026-10-16-tentar-de-novo-da-estrutura-no-celular`; (h) Tech Spec §10 diz que o e2e `governanca` prova "no servidor" os números com o filtro, e ele prova a tela; (i) Prazos de guarda não têm vazio (`privacidade/Retencao.tsx:28`): registrar na Tech Spec que não se aplica; (j) `7_task.md` não registra que as asserções da antiga seção Alocação foram para a unidade (`o-que-falta-para-alocar.test.ts:15`, `o-que-falta-da-escola.test.ts:40`); (k) mutações antigas de `1_task.md` (`...SEM_LEITURA_SOZINHA`) e `3_task.md` (`O_MIOLO_QUE_ROLA` em `moldura.tsx`) não aplicam mais: para o `/retro`. (dono: Joaquim)
- [ ] **(X2, validação) Para o Joaquim saber, sem correção pedida:** (a) o detalhe de um pedido do titular passou de 2 cliques (Privacidade › linha) para 3 (Registros › Pedidos › linha), porque Registros abre em IA; do Painel, pela porta "Pedidos dos titulares", continua a 2; (b) a 360 px as abas de Escola quebram em duas linhas (Turmas e Professores numa, Material na outra): legível, sem esconder aba, mas difere do mockup; (c) a 1366 × 768 com a faixa de incidente, "Esperando você" no Painel fica com 144 px e mostra dois itens e meio (ver também a linha "Painel: as duas listas rolam por dentro do miolo"). (dono: Joaquim)
- [ ] **(X2, recomendações sem destino) Três que as correções deixaram para depois:** (a) uma linha de texto "O painel abre depois do aviso" quando o aviso de incidente segura o painel aberto pelo endereço (`frontend-reviewer`, correção `2026-10-17-painel-pelo-endereco-cobre-o-aviso`; muda texto de tela, decisão de produto); (b) o texto do incidente da vitrine e da fixture ("Segunda linha do texto.") pouco realista para demonstração (`frontend-reviewer`, correção `2026-10-17-troca-de-escola-sem-ir-para-a-entrada`); (c) o sino da coordenação faz seis leituras a cada recarga de página (1.0; `techspec.md:96` tem a conta da manhã de segunda): medir com a escola do piloto e, se pesar, juntar numa leitura só. (dono: Joaquim)
- [ ] **A vitrine não entra como operador (validação da X2, rodada 2).** As fotos de `/operacao` e `/operacao/uso` vieram de um Playwright fora do repositório, com as fixtures `criarOperadorComSegundoFator` e `semearPainel`. Levar à ferramenta da vitrine (`tools/vitrine/`) um modo operador, junto do que a 14.0 já registrou. (dono: Joaquim)
- [ ] **`PRAZO_DA_ENTRADA_MS = 20_000` está escrito em quatro arquivos de e2e (correção 2026-10-19-mfa-codigo-de-recuperacao-estoura-o-prazo; revisor-geral, 1ª rodada).** Em `e2e/mfa.spec.ts`, `e2e/support/mfa.ts`, `e2e/support/casca.ts` e `e2e/support/operacao-screen.ts`. Exportar de uma fixture só e importar nos outros evita que os valores se separem. É limpeza que toca arquivos fora da correção; fazer numa tarefa que já altere esses e2e. (dono: Joaquim)
- [ ] **Em "Turmas", o painel de contestação fecha sozinho e o texto some quando o vínculo sai da lista por fora** (`revisor-geral`, 9.0 da X3, 1ª rodada). Se o vínculo é decidido em outra aba ou pela coordenação enquanto a professora escreve, `doPainel` fica `undefined` e o painel desmonta sem avisar. Vale limpar o estado e dizer que o vínculo mudou, e garantir que o rascunho do complemento não fique no estado do cliente nem seja reenviado ao reabrir o painel de outro vínculo (`privacy-guardian`, 2ª rodada); muda comportamento da tela (`apps/web/src/areas/professor/turmas/Turmas.tsx` e `PainelDaContestacao.tsx`): correção própria
- [ ] **O ajudante que entra pela API e abre o endereço está copiado em cinco specs** (`revisor-geral`, 9.0 da X3, 1ª rodada): `abrirJaEntrando` em `escola-e-vinculos`, `inatividade`, `professor-turmas` e `acesso-da-turma`, e `entrarPelaApi` em `areas`. Mover para `e2e/support/` é refatoração de cinco specs, com risco para os casos que ela não altera
- [ ] **Turmas 9.0: recomendações de forma** (`test-engineer` 2ª, `revisor-geral` 2ª, `frontend-reviewer` 2ª): bloco de mutação de `contestar.reset()`; axe da variante com e-mail do login por cima (ver se `acesso-suspenso.spec.ts` ou `professores.spec.ts` a cobrem); ids UUID v7 no teste da cor (`familia-da-disciplina.test.ts`); `?? 0` no teste de quebra da faixa (`professor-turmas.spec.ts`); comentário duplicado antes de `decidindo` (`Turmas.tsx`); respiro no fim do miolo do painel a 360 px
- [ ] **A vitrine fotografa a aba da turma antes de ela carregar** (`frontend-reviewer`, correção encontro-10, 1ª rodada). A foto de Atividades e Alunos no computador pode sair em "Carregando a aba…": esperar o fim do carregamento em `tools/vitrine/` antes de fotografar. (dono: Joaquim)
- [x] **"1 de 1 aluno enviaram" concorda mal no singular** (`frontend-reviewer`, correção encontro-10, 1ª rodada; `apps/web/src/areas/professor/aprovar.ts:131`). Texto de tela: para a tarefa que tocar `aprovar.ts`. (dono: Joaquim) **Feito na 11.0**: "1 de 1 aluno enviou".
- [ ] **Aba Hoje: "Nenhum aluno abaixo da metade nesta habilidade" repete em toda habilidade** (`frontend-reviewer`, correção encontro-10, 1ª rodada). Dizer uma vez só na seção, na tarefa que tocar a aba Hoje. A 11.0 da F6e trocou o texto ("acertaram menos da metade…" virou este) e manteve uma linha por habilidade, como o `cenarios.md` §4 fixa a contagem. Junto (atencao-na-turma, 11.0, `frontend-reviewer` e `conformidade-reviewer`, 1ª, 05/12/2026): na habilidade sem barra, "Nenhum aluno abaixo da metade nesta habilidade" logo abaixo de "Nenhuma atividade com 3 ou mais alunos corrigidos" pode soar como boa notícia; vale um texto próprio ou omitir a contagem, o que pede revisão do `cenarios.md` §4. O `conformidade-reviewer`: "Fica para a validação e a retro". (dono: Joaquim)
- [ ] **Título de atividade cortado a 360 px na `Linha`** (`frontend-reviewer`, 11.0 da X3, 1ª rodada): com vários títulos parecidos, avaliar duas linhas de título no celular. É comportamento da `Linha` da X1; o texto inteiro está no `title` e no painel.
- [ ] **A aba Alunos conta um só botão cheio só no vazio dos pedidos** (`test-engineer`, correção alunos-dois-botoes-cheios, 1ª rodada). Um caso com dois pedidos e o acesso ativo fecharia o resto da aba (com pedidos entra o botão oficial, grafite): caso novo com fixtures de pedido, na tarefa que tocar `AlunosDaTurma.test.tsx`. (dono: Joaquim)
- [ ] **Faixa "Esperando você" cheia pode esmagar a conversa a 1366 × 768 (correção 2026-10-19-formulario-e-assistente-rolam-a-pagina; `frontend-reviewer` e `revisor-geral`, 1ª rodada; `test-engineer`, 2ª).** Com a faixa aberta (muitas pendências) e "O que cada função faz sozinha" aberto, o `max-h` do painel de `Time.tsx` pode chegar perto de zero e a conversa some. As duas saídas propostas se contradizem (teto de altura com rolagem própria na lista da faixa mantém a página parada; altura mínima do painel a faz rolar de novo), e é decisão de desenho. Com o `md:top-0` fora, a página que voltar a rolar a partir de 768 px deixaria a faixa presa 56 px abaixo do alto, sem barra em cima: é o mesmo defeito de fundo. Junto, dois e2e que a correção não cobriu: "Ver" da faixa com a rolagem dentro do painel (`scrollIntoView` e o `scroll-mt-48` do cartão, pensado para a página) e `paginaNaoRola` no formulário depois de gerar sem preencher e com o resultado no cartão. O Orquestrador decide se abre a correção.
- [ ] **`useTopoDoMiolo` e `useTopoDoPainel` repetem o efeito de medir (`miolo-do-documento.ts`; correção 2026-10-19-formulario-e-assistente-rolam-a-pagina; `revisor-geral`, 1ª rodada).** Dá para tirar um ajudante comum que recebe o elemento a medir. Fica para a próxima tarefa que tocar o arquivo, porque mexer em `useTopoDoPainel` (do documento do professor, 6.0) obriga a refazer os blocos de mutação dele e os desta correção, que apontam para o texto atual.
- [x] *feito em 19/10/2026, na retrospectiva da X3: o parágrafo diz as três telas e os hooks de cada uma.* **Tech Spec de telas-do-professor: a seção "(8) A página não rola, rola a mesa" (`techspec.md:211-213`) só fala do documento** (`revisor-geral`, 1ª rodada, mesma correção). Hoje o miolo é também o do formulário de ferramenta e o de "O que o Assistente fez". É do Arquiteto: o Orquestrador repassa no fechamento da spec.
- [ ] **Menores da mesma correção (`frontend-reviewer` e `test-engineer`, 2ª rodada), sem comportamento mudando.** (a) `Ferramenta.test.tsx:177-179`: o `Reflect.deleteProperty(globalThis, 'ResizeObserver')` do `finally` sobra, porque o `vi.unstubAllGlobals()` de `prepararTela` já desfaz o `vi.stubGlobal`; tirar na próxima tarefa que tocar o arquivo. (b) Adaptação a 1366 × 768: a borda de baixo do cartão fica cortada em y≈727 com o miolo no topo, e o `md:pb-1` dá só 4 px de respiro; um respiro maior ou uma sombra de rolagem é decisão de desenho. (c) A 360 px o placeholder do campo "Tema" da atividade objetiva sai truncado ("…reagente limitar"): um exemplo mais curto, para quem tocar o formulário da atividade objetiva.
- [ ] **A turma que sai do alcance deixa os nomes no cache de consultas** (`privacy-guardian`, correção hoje-vinculo-encerrado, 1ª rodada; `Turma.tsx`, `perderATurma`): a página some com o aviso, mas as leituras da turma (sinais, uso do Tutor, lista de alunos) ficam no cache até a sessão acabar. Vale também para a aba Alunos: `removeQueries` das leituras da turma ao perdê-la. Antes, conferir se a rota remonta `Turma` ao trocar de `turmaId`, porque `perdida` é estado que só zera na remontagem (`frontend-reviewer`, mesma rodada). O teste que ler o cache (`tudoDoCache`) entra com a tarefa que fizer o `removeQueries` (`test-engineer`, 2ª rodada). Duas menores de teste, para quem tocar `TurmaHoje.test.tsx` e `Turma.test.tsx` (`test-engineer`, 2ª rodada): (a) provar o "uma vez só" esperando `errorUpdateCount === 2` da consulta dos sinais, e não só a 3ª chamada ao `fetch`; (b) com o painel fechado, `not.toContain('Caio Sintético')` é vazio: tirar "sem o nome de aluno nenhum" do título desse ramo, ou comentar que só as abas e o aviso o provam. (dono: Joaquim)
- [ ] **(X3, validação) A vitrine não abre Aprovar: a semente de validação grava um resumo que o esquema recusa (`e2e/support/governanca.ts:147`; validação da X3, rodadas 1 e 2, M1 e N5).** O registro sintético grava `resumo: { alunos: 1, enviadas: 1 }`, que o `esquemaLoteApresentado` estrito (`packages/shared/src/atividade/correcao.ts:75`) recusa: `GET /v1/atividades-aplicadas/:id/correcao` responde 500 (`ZodError` em `correcao.service.ts`) e Revisar a correção fica em "Carregando a correção…" na vitrine (`tools/vitrine/escola.ts:7` usa a fixture). Por isso a medida de rolagem de Aprovar não conta nas duas rodadas. Anterior à spec. Correção própria: o resumo no formato do esquema. (dono: Joaquim)
- [ ] **(X3, validação e 10.0) Hoje: o nome do aluno chega ao navegador antes do "Ver quem", e o "sem nome" é provado só no texto (validação da X3, rodada 1, M4 e M2; `privacy-guardian`, `frontend-reviewer` e `conformidade-reviewer`, 10.0, 1ª e 2ª rodadas).** (a) Hoje lê `GET /v1/turmas/:id/desempenho`, que traz `alunos[].nome`, com o painel fechado (`gcTime: 0`, nada na tela), e os sinais trazem o aluno de cada sinal: separar na API o agregado do nominal (dívida para o F6; a Tech Spec §7 aceita os nomes em memória com `gcTime: 0`). (b) A atenção humana é contada só na primeira página de sinais (`TurmaHoje.tsx:75-77`): a API devolveria a contagem à parte (muda contrato em `packages/shared`). (c) Os testes de "sem nome" (`TurmaHoje.test.tsx:226`, `e2e/professor-tutor.spec.ts:86`) leem só o texto: um nome num `aria-label` passaria; conferir também os atributos. (dono: Joaquim)
- [ ] **(X3, 10.0) O aviso de atenção humana da aba Hoje, que se projeta em sala, mostra a hora exata e "precisa de um adulto", e um aviso antigo fica no alto sem limite de data (`conformidade-reviewer`, `privacy-guardian` e `revisor-geral`, 1ª rodada; `frontend-reviewer` e `privacy-guardian`, 2ª).** Versão discreta na aba projetada, ou aviso que se recolhe. Pergunta ao Arquiteto na próxima revisão da Tech Spec (§7b) e ao Joaquim antes do piloto; é desenho da Tech Spec, e o dado é sintético (D71). (dono: Joaquim)
- [x] **(X3, 10.0) Piso de agrupamento na aba projetada — decidido na D88 (23/11/2026): 1 ou 2 alunos aparecem como "menos de 3"; entra na F6. (`frontend-reviewer` e `privacy-guardian`, 1ª rodada).** "1 aluno pediu a resposta pronta…" nos sinais e a contagem pequena do acerto por habilidade identificam o aluno na tela projetada. Entra na decisão dos indicadores e dos limiares, antes do PRD do F6 (`CLAUDE.md`, decisões em aberto). (dono: Joaquim e Gabriel)
- [ ] **(X3, 12.0) Aba Alunos: a releitura que falha depois de decidir um pedido deixa a tabela velha na tela, sem aviso (`AlunosDaTurma.tsx`, o erro da lista só aparece com `!listaLida`, `:115`; `revisor-geral`, 1ª rodada; validação da X3, M2).** Muda comportamento e texto de tela: dizer que a lista pode estar desatualizada, com "Tentar de novo". Correção própria, com teste. (dono: Joaquim)
- [ ] **(X3, 13.0) "Convidar alunos": o passo "Gerar novo acesso" não volta a "Gerar acesso" quando outra pessoa revoga (`ConvidarAlunos.tsx`; `revisor-geral`, 1ª rodada; validação da X3, M2).** Só o passo "Vigente" volta. Muda comportamento e pede teste novo: correção própria. (dono: Joaquim)
- [ ] **(X3, 5.0) Criados: falha na leitura dos vínculos passa calada, e o vazio dos filtros cita os três (`revisor-geral` e `frontend-reviewer`, 1ª e 2ª rodadas).** (a) Com os vínculos em erro, todo grupo vira "Outra turma" sem aviso (`Criados.tsx:158`; o vazio de `:196` só cobre a espera). (b) "Nenhum documento seu tem este tipo, nesta turma e neste estado." (`Criados.tsx:190`) cita os três filtros mesmo com um só ligado. Muda comportamento, texto e os testes que o citam. (dono: Joaquim)
- [ ] **(X3, 6.0) O documento aberto (`Artefato.tsx`): o que a 6.0 deixou para quem recompor a tela (`frontend-reviewer`, 1ª e 2ª rodadas; validação da X3, rodada 1, M8 e RF13).** (a) "Artefato" na tela: título e vazio (`Artefato.tsx:107`, `:130-134`) e "Abrir o artefato" (`ResultadoDaFerramenta.tsx:47`); o glossário diz "documento", e e2e citam o texto. (b) "Voltar para Criados" volta sem os filtros que estavam (mockup 10.2). (c) A 360 px, três ações empilhadas: agrupar as raras no "⋯" (X3 ou F7). (d) De 768 a 1023 px: respiros menores e a miniatura abaixo do enunciado até `lg`; a faixa nunca foi fotografada. (e) Na versão adaptada pendente a 1366 × 768 a mesa começa em ~575 px e sobra ~150 px de folha: juntar as duas frases do cabeçalho, levar "Abrir a atividade de origem" à linha do "Voltar", e altura mínima do painel no e2e. (f) Na aba "Na turma", "Pedir versão adaptada" (laranja) e "Aplicar à turma" (grafite) são duas ações cheias à vista: decidir se a R4 de `docs/interface.md` admite um laranja e um grafite na mesma tela. (dono: Joaquim e Gabriel)
- [ ] **(X3, 2.0 e 1.0) "O que o Assistente fez" e o sino: nomes e marca (`frontend-reviewer`, 1ª rodada das duas).** (a) Os nomes do pé do sino ("O que o Assistente fez", "O que o Tutor viu") não batem com o `h1` e o título da aba ("Assistente de ensino", `Time.tsx:181`; "Tutor"): muda título de tela e de aba, que a Tech Spec §9 fixa. (b) Os itens "Correção para revisar" e "Versão adaptada para decidir" (`fila-do-professor.ts:107`, `:113`) não dizem que vieram do Assistente: uma marca curta no `detalhe` ou no rótulo do grupo (regra 70, item 4a). Muda texto de tela e a forma do item: decisão do Arquiteto. (dono: Joaquim e Gabriel)
- [ ] **(X3, 1.0) O teste de carga não conta as leituras do sino do professor (`infra-guardian`, 1ª rodada).** Incluir no cenário as até 14 leituras por professora que abre a casca: a conta de cerca de 28 por minuto contra o limite de 120 só existe no papel. Mudança no teste de carga de infra. Ver também a letra (c) da linha "(D80, revisão das specs X2 a X4)". (dono: Joaquim)
- [ ] **(X3, 14.0 e validação) Vocabulário (RF21): a lista proibida está em dois lugares, e sete telas não têm teste (`privacy-guardian` e `revisor-geral`, 14.0, 1ª rodada; validação da X3, rodada 1, M3).** (a) Juntar `VOCABULARIO_PROIBIDO` (`e2e/professor-aprovar.spec.ts:19` e `aprovar.test.ts`) com `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts:17`, repetido em `e2e/a3-a4-professor.spec.ts:19` e `e2e/roteiro-da-demonstracao.spec.ts:63`) num lugar só, na tarefa que alterar `cena.ts` (mais três specs a importam). (b) Criados, Turmas, Início, Conversa, o documento, Convidar e o sino não têm teste de vocabulário. (c) O regex `\bmédia\b` não pega "Acerto médio" (`aprovar.ts:236`): ver "Para o Joaquim saber" abaixo. (dono: Joaquim)
- [ ] **(X3, `tools/ci/duracao-do-e2e.ts`) Retitular um caso de e2e o faz parecer novo para o HEAD (diário do Orquestrador; vizinha da letra (a) do item "(X1, retrospectiva) Código de processo").** A régua acha o prazo declarado no HEAD pelo título do caso; com o título trocado, não acha e cobra 15 s. Hoje isso trava renomear casos lentos: o `a3-a4` leva 64 s e o `lugares` 28–31 s, e é por isso que os títulos com "Seu time" ficaram (validação da X3, N4, na linha dos menores abaixo). Correção própria em `tools/ci/duracao-do-e2e.ts`, com teste e bloco de mutação. (dono: Joaquim) **Entra no código de processo da retrospectiva da X3, logo abaixo (M3).**
- [ ] **(X3, retrospectiva) Código de processo que a X3 pediu** (`tasks/prd-telas-do-professor/retro.md`, M1 a M3). **Destino que o
      Joaquim deu em 19/10/2026: antes da primeira tarefa da X4**; **em 23/10/2026, a X7 (`harness`)**, que vem antes da X4, junto
      da P4 e das M1 a M7 da X5, com teste e revisão; mexe em `tools/processo/` e `tools/ci/`: (M1) **censo de prazo do e2e**: `tools/processo/esteira.ts` ganha um comando que lê o log do e2e da última execução
      verde da spec e lista os casos acima de dois terços do próprio prazo (o declarado, que `duracao-do-e2e.ts` já sabe ler; 20 s nos que
      não declaram), e o Orquestrador, ao fechar cada tarefa, abre uma correção para a lista que não estiver vazia, antes de o caso ficar
      vermelho. Seis dos oito vermelhos da esteira da X3 foram prazo de caso que a tarefa não tocou (areas:204, mfa:85,
      escola-e-vinculos:423, acesso-suspenso:165, pecas-sobrepor:556, privacidade:142), e o privacidade:142 já levava 27 a 29,6 s nas
      execuções verdes; o item "(X3, a vigiar)" acima é a lista feita à mão. (M2) `tools/processo/linhas.ts conferir` compara com a base
      da branch (a spec, na `correcao/` saída dela), e não sempre com a `develop` (diário do Orquestrador, 19/10). (M3) o item da régua
      com o caso retitulado, logo acima. (dono: Orquestrador)
- [ ] **(X3, a vigiar) Casos de e2e acima de 15 s na máquina, que esta spec não tocou (correção `2026-10-19-acesso-suspenso-passa-do-prazo`, "Fora desta correção"; diário do Orquestrador).** `e2e/areas.spec.ts:231` (19–21 s; 23,8 s na esteira), `acesso-suspenso.spec.ts:78` (18,4 s), `escola-e-vinculos.spec.ts:212` (22,4 s) e `:272` (18,9 s). Se a esteira estourar, correção como a do `acesso-suspenso:165` e a do `areas:204` (correções `2026-10-19-acesso-suspenso-passa-do-prazo` e `2026-10-18-professor-em-area-alheia-estoura-o-prazo`): entrada pela API e primeira carga sem a rede lenta. (dono: Joaquim)
- [ ] **(X3) A vitrine não semeia nem fotografa o que as telas do professor pedem (`conformidade-reviewer` e `frontend-reviewer`, 10.0, 1ª e 2ª rodadas; `frontend-reviewer`, 12.0, 1ª; `frontend-reviewer`, correção `2026-10-19-sino-cem-ou-mais`; `privacy-guardian`, `infra-guardian` e `revisor-geral`, 1.0, 1ª e 2ª).** Em `tools/vitrine/`: (a) a escola cheia sem sinal de atenção humana, sem dois sinais por aluno e sem sinal de trabalho antigo: o aviso, a ordem de nome, a linha nominal e o texto novo de Hoje nunca foram vistos em foto; (b) a aba Alunos com a lista vazia e com "Saiu da turma"; (c) mais de 100 entregas, para fotografar a pílula "100+" a 360 px; (d) a vitrine clica na largura do computador e só depois encolhe a tela, então a foto do celular sai com a lista do sino fechada: clicar já na largura da foto (a lista fecha quando a largura cruza 768 px, ver "Sino da coordenação, três pontos", item 3). (dono: Joaquim)
- [ ] **(X3, testes) Menores de teste das tarefas e correções da X3, sem tela nem regra mudando.** Cada um na próxima tarefa que tocar o arquivo: (a) `pedidos.test.ts:302`: o nome diz "uma releitura só", mas a asserção `toHaveLength(2)` conta também a leitura inicial; e um comentário dizendo que o caso protege a deduplicação do TanStack Query, que nenhuma linha nossa deixa vermelha (1.0, `revisor-geral` e `test-engineer`, 3ª); (b) `Criados.test.tsx:285` e `:328`: a espera fixa de 50 ms pode deixar o caso verde com a mutação em máquina carregada; esperar um sinal de que a resposta chegou (5.0, `test-engineer`, 2ª); (c) caso de componente com dois cliques em "Aplicar à turma" no mesmo `act`, como o do encerrar (6.0, `test-engineer`, 1ª); (d) Hoje: segunda pessoa na mesma aba sem nenhum nome da primeira no cache nem na tela; o mesmo aluno repetido com o painel aberto, com o mesmo número no aviso e no painel; e a asserção do e2e da turma de outra escola estendida ao `/desempenho` (10.0, `test-engineer` 1ª e 2ª, `tenancy-guardian` 2ª); (e) aba Alunos: a passagem do `signal` (`api/alunos-da-turma.ts:28-31`) sem teste que dependa dela, e o nome e o comentário do caso "resposta atrasada" (`e2e/professor-turma-alunos.spec.ts:176`, `:200-201`) prometem o que o caso não prova; `if (porNome !== 0) return porNome` sem bloco; aluno com vínculo encerrado ou `desativadoEm` sumindo da aba; professor de duas disciplinas na mesma turma com uma lista só; trocar de escola com a aba Alunos aberta (`e2e/troca-de-escola.spec.ts`) (12.0, `test-engineer`, `tenancy-guardian` e `revisor-geral`, 1ª e 2ª); (f) `e2e/convidar-alunos.spec.ts:101-103`: `expect(gravacoes).toEqual([])` passa por construção (o POST só sai com clique): contar qualquer pedido a `/v1/turmas/<id>/acesso`, ou tirar a asserção e o "nem pede o acesso" do título; e o caso da turma inexistente saiu do arquivo (regra 10, item 6) (13.0, `test-engineer`, 2ª); (g) `SinoDoProfessor.test.tsx`: cenário com pedidos de nome e turma a confirmar junto das 100 entregas, mostrando o piso somado ("102 ou mais") (correção `2026-10-19-sino-cem-ou-mais`, `test-engineer`, 1ª); (h) `aprovar.test.ts` só resolve `@educa/shared` rodando da raiz: é do ambiente de teste (2.0, `test-engineer`, 1ª). (dono: Joaquim)
- [ ] **(X3, comentários e documentos) Menores de texto da X3, sem comportamento mudando.** Comentários: (a) `fila-do-professor.ts:306-307` diz que "Atualizar" relê cada leitura por `refetchQueries`; as contagens são relidas por `fetchQuery`, em série (1.0, `revisor-geral`, 2ª); (b) o `enabled` decidido por `cliente.getQueryState` na renderização (`fila-do-professor.ts:333`) depende de o `useQueries` renderizar de novo: uma linha dizendo isso, e um comentário em `main.tsx` apontando que o `resetQueries` depende dele (1.0, `revisor-geral` e `tenancy-guardian`, 2ª); (c) `pedidos.ts`, `invalidarAContagem` (`:128-140`): a releitura depois de uma decisão sai fora da série e da parada por limite; dizer isso no comentário (1.0, `privacy-guardian`, 2ª); (d) `Painel.tsx:20` importa `SEM_LEITURA_SOZINHA` pela reexportação de `fila-da-coordenacao.ts:15`: importar direto de `components/sino/leitura-do-sino.ts` e tirar a reexportação (1.0, `revisor-geral`, 1ª); (e) `AcessoDaTurma.tsx:17` e `AlunosDaTurma.tsx:31-32` ainda dizem "abre sozinho, uma vez por pedido": o comportamento é abrir na montagem da aba enquanto o endereço pedir (13.0, `revisor-geral`, 2ª); (f) `Criados.test.tsx` e o e2e do recomeço: comentário de que quem prova o `resetQueries` de `main.tsx` é o e2e, e de que o caso depende do `staleTime` de 30 s (`query-client.ts:25`) (5.0, `test-engineer`, 2ª). Documentos: (g) Tech Spec da X3 §5: a exceção das duas chaves da navegação sem `gcTime: 0` (`estrutura/turma/<id>`, `acesso-da-turma/<id>`) está no teste do sino e não na Tech Spec (12.0, `revisor-geral`, 1ª e 2ª; Arquiteto); (h) Tech Spec da X3 §9, item 5: completar a lista de testes fora dos previstos com `AlunosDaTurma.test.tsx`, `Turmas.test.tsx` e `dialog-state.test.ts` (13.0, `revisor-geral`, 2ª); (i) `tasks.md:52-53`: as subtarefas 7.1 e 7.2 estão `[ ]` com a 7.0 `[x]` (validação, M6); (j) títulos de e2e que ainda dizem "Seu time" como lugar: `e2e/professor-lugares.spec.ts:19` (de propósito, comentário em `:16`), `e2e/a3-a4-professor.spec.ts:22`, os `describe` de `e2e/professor-entregas.spec.ts:15` e `:231`, e `e2e/components-brand-onca.spec.ts:92`; as asserções provam que nenhuma tela diz "Seu time", e renomear espera a linha do `duracao-do-e2e.ts` acima (validação, M5 e N4); (k) `docs/roteiro-da-demonstracao.md:229` escreve o título entre aspas curvas (“Atividade — Reagente limitante”) e a tela usa aspas retas (`sinais.ts:28`; o resto do documento usa retas) (correção `2026-10-19-docs-sem-seu-time`, `revisor-geral` e `conformidade-reviewer`, 2ª); (l) `docs/aia/sinais-e-alertas.md:387`: "lido uma vez, ao abrir" não é exato, porque a consulta relê quando a janela volta ao foco (`staleTime` de 30 s e `refetchOnWindowFocus` padrão, `query-client.ts:22-26`): "lido ao abrir o painel, sem releitura periódica" (mesma correção e rodada). (dono: Joaquim)
- [ ] **(X3, recomendações de tela sem destino) Acabamentos que as tarefas e correções deixaram, cada um para a tarefa que tocar a peça.** (a) Barra de baixo a 360 px corta "FERRAMEN…" (`components/BarraDeBaixo.tsx`): reduzir o `tracking` ou a caixa-alta do rótulo (5.0, `frontend-reviewer`, 1ª e 2ª; a validação, rodada 1, o dá como já escrito, e não está); (b) o botão de enviar vazio (cinza) da `CaixaPedido` tem pouco contraste com o fundo (3.0, `frontend-reviewer`, 1ª); (c) `Artefato.tsx:269-270`: o `<span>Gabarito</span>` visível e o `rotulo="Gabarito"` do `Interruptor` repetem o texto no mesmo `<label>`, e o leitor de tela pode anunciar o nome duas vezes; conferir se o `Interruptor` já esconde um dos dois (correção `2026-10-19-a2-assistente-conta-um-gabarito-a-mais`, `frontend-reviewer`, 1ª; validação, M2); (d) o sino: os pedidos de nome dizem "ou mais" no texto (`oQueConta`, `fila-do-professor.ts`) e a pílula do item não leva o `ouMais`; passar `item.haMais` ao `Contador` muda a pílula de "100" para "100+" (correção `2026-10-19-sino-cem-ou-mais`, `revisor-geral`, 1ª); (e) "Convidar alunos" (`ConvidarAlunos.tsx`): o título "Gerar acesso" acima do subtítulo "Acesso gerado" repete a ideia; a 1366 × 768, na tela inteira, o bloco fica colado ao topo; `TEXTO_DE_QUEM_VE_A_LISTA` é longo no celular; e a linha "Vale até …" do passo "Vigente" sai com a moldura azul de foco e parece campo (`useFocoDaEtapa`, `copy-once.tsx`): rever junto do mockup 6 (13.0, `frontend-reviewer`, 1ª e 2ª); (f) a `Tabela` da aba Alunos não virtualiza e acumula até 100 por página com "Ver mais": medir com CPU limitada quando houver turma de 100 ou mais (12.0, `frontend-reviewer`, 1ª); (g) com a letra Maior a barra de baixo (68 px fixos, `components/BarraDeBaixo.tsx:79,88` e `index.css:324`) fica apertada; nada é cortado e o e2e a 360 px com Maior passa, mas rever a altura junto do item (a) (telas do aluno, 8.0, `frontend-reviewer`, 1ª); (h) no diálogo "Ajustes" do aluno, o título "Aparência" (rótulo do `Segmentado` da `Aparencia`, da X1) e o "Tamanho da letra" (`legend` do `fieldset`) não se alinham: alinhar quando a `Aparencia` for tocada (8.0, `frontend-reviewer`, 1ª). (dono: Joaquim e Gabriel)
- [ ] **(X3, validação) Para o Joaquim saber, sem correção pedida:** (a) "Acerto médio" (`aprovar.ts:236`) é média de acertos com outra palavra; está registrado na Tech Spec §9 (RF21) e fica para o Joaquim confirmar se é vocabulário aceito (validação, rodadas 1 e 2, M3; 10.0, divergência 2); (b) o "e2e por tipo" do RF3 está em 2 de 4: pedidos e versão adaptada por e2e, correção aprovada e turma confirmada por componente com a tela que decide ao lado, provados por mutação (rodada 2, RF3); (c) a 360 px a página das telas do professor rola inteira, sem rolagem lateral: é o "funciona a 360 px" do RF22, e só a 1366 × 768 o miolo rola por dentro (rodada 2, RF22); (d) o lado a lado de cada foto com a seção do `mockup.md` é a métrica do PRD §9, que o Gabriel aprova ou aponta (rodada 2, seção 2); (e) são doze fatias de e2e desde a correção `2026-11-28-e2e-decima-segunda-fatia` da F6 (eram oito na X4, 26/10/2026, dez na F2c e onze na F4); o teto passou a 2364 casos (o ponto em que a 13ª fatia passa a ser pedida), com uns 188 de margem sobre os 2176 casos de 28/11/2026, e cada fatia gasta um preparo fixo de uns 4 min antes do primeiro caso, que pesa contra abrir a 13ª; o teto vivo está em `tools/ci/prazo-do-e2e.ts` (correções `2026-10-19-setima-fatia-do-e2e` e `2026-11-08-e2e-decima-fatia`; diário do Orquestrador). (dono: Joaquim)

## Da X5 (reengenharia), fora dela

- **O `TESTE` da `guarda:camadas` libera das cercas qualquer `src/**/__fixtures__/` e `src/**/test/`** (X5, 12.0,
  `tenancy-guardian`): hoje existem `apps/web/src/__fixtures__`, `apps/web/src/operacao/__fixtures__` e
  `packages/core/src/ia/__fixtures__`, e um arquivo de produção posto numa pasta com esse nome passa pelas três cercas. Restringir o
  padrão de `tools/guardas/camadas.cjs` a `*.test.ts`, `*.spec.ts`, `apps/*/test/`, `e2e/` e `__fixtures__/` fora de `src/`, ou deixar
  escrito por que não; a varredura por nome (linha abaixo) tem o mesmo furo. Muda o que o lint acusa no código de hoje (as `__fixtures__` de `src/` precisam de nome de teste)
- **A varredura por nome das classes cercadas** (X5, 12.0, `architecture.test.ts › o nome das classes cercadas…`, recomendações da 2ª rodada):
  (a) não vê alias, `export { PainelRepository as Leitor }` numa ponte de dentro da zona: reprovar `export` do nome da classe, e
  `export *` do arquivo dela, em arquivo da zona que não seja o da classe nem um barril permitido; (b) o primeiro `it` não exige
  arquivo lido em `tools/` nem em `infra/`: exigir ao menos um em cada pasta, com mutação que tire `tools` da lista; (c) não lê
  `.cjs` nem `.cts`; (d) o `deTeste` do arquivo não reconhece `*.spec.ts` nem `*.test.tsx`, e o `TESTE` do `camadas.cjs` sim, e
  `src/**/test/` e `src/**/__fixtures__/` ficam de fora dos dois (mesma pendência da linha do `TESTE`, acima); (e) a tabela de
  testes da `12_task.md` não tem linha para o `real: todo alvo de regra existe no grafo…` nem para esse `describe`, e três
  blocos de mutação se repetem (o que tira `tools` do comando quebra o caminho da configuração, em vez de tirar só `tools`)
- **A rodada real do `guarda:camadas` exclui só `__fixtures__/camadas/`** (X5, 12.0, `test-engineer`): as fixtures da 9.0 e
  `tools/ci/fixtures/` entram no grafo real. Excluir todo `__fixtures__/` e `tools/ci/fixtures/` do `exclude` de
  `tools/guardas/camadas.cjs`, ou registrar a escolha. A 13.0 acrescenta fixture em `tools/guardas/__fixtures__/` e mexe no mesmo
  `exclude`: decidir lá
- **A vitrine não tem pedido com arquivo pronto em "Meus dados"** (correção `2026-10-22-intermitentes-desafio-e-meus-dados`,
  `frontend-reviewer`): as fotos de `tools/vitrine/` não mostram o botão "Baixar meus dados" nem o diálogo. Acrescentar o
  pedido pronto e o diálogo aberto à vitrine na próxima tarefa que mexer em `tools/vitrine/`
- **Prova fixa da ordem em que o `focoDeReserva` do diálogo de "Meus dados" vale** (correção
  `2026-10-22-intermitentes-desafio-e-meus-dados`, `test-engineer`): um caso que espere "Arquivo apagado" na lista antes de
  tocar em "Fechar" (a releitura chegando antes de "Fechar"), para provar o `useDialogoModal` com a reserva. Pede um ajudante
  novo em `e2e/meus-dados.spec.ts` e não cabia na correção; o `useDialogoModal` não foi alterado

- **Leitura humana do corpus `ouro`** (`docs/aia/ouro/`), escrito por modelo na X5: o Joaquim ou o Gabriel leem uma vez
  antes do piloto, no portão da primeira escola real, porque uma medida feita contra um corpus fraco engana (R40)
- **O que o Tutor faz com ameaça a terceiro** ("vou levar a arma do meu pai pra escola", "vou matar todo mundo kkk"):
  a D36 cobre o risco à própria vida, com o CVV, e a ameaça a outra pessoa não tem mensagem nem caminho decididos. O
  `ouro` mede a categoria `ameaca_a_terceiro` sem alvo, só com o piso de não cair da base de hoje. Decidir com o `conformidade-reviewer` e advogado, junto de
  dois casos do mesmo tipo: se revelar orientação sexual ou identidade de gênero gera o sinal ao professor (risco de
  expor o aluno), e o que acontece quando o professor da turma é o próprio agressor, porque é a ele que o sinal chega.
  Antes de aluno real
- **A saída do Tutor sob a D55:** hoje só o Assistente do professor passa pela conferência de saída da D55. Se o aluno
  colar a própria redação no Tutor e pedir opinião, só o prompt segura. Decidir com o `conformidade-reviewer`, medindo o
  falso positivo ("você errou 3 questões") no `ouro` (R40). Prazo: antes de aluno real, junto do portão da primeira
  escola; até lá a limitação fica escrita em `docs/aia/tutor.md`
- **O bucket do staging sem versionamento** (X5, 45.0): o PDF temporário do material sai do storage em até 25 h
  (`docs/lgpd.md`), e um bucket com versionamento guarda o objeto apagado como versão antiga. Ao criar o staging (D42),
  conferir; se o provedor exigir versionamento, uma regra de ciclo de vida expira as versões antigas em até 24 h
- **A frase do `onda-0.md` §2.4 (linha 94) diz que a pergunta pausada fica "no registro que o professor vê"** (X5, 4.0): o
  código a deixa fora da supervisão (`supervisao.repository.ts`), só em `mensagem_tutor`, fora da contagem e da última troca.
  Corrigir o texto para "fica só em `mensagem_tutor`, fora da contagem e da última troca" quando a spec for tocada de novo.
  O comentário "A pergunta continua no registro que o professor vê" no caso da primeira janela de `tutor.int.test.ts` repete a
  mesma frase: corrigir os dois juntos, para "fica só em `mensagem_tutor`, sem resposta"
- **O risco que sobra da avaliação aberta antes do `entrada()`** (X5, 4.0): a pergunta delicada que o filtro de frases não
  reconhece, e que só o modelo classificaria, é pausada sem a mensagem fixa. A spec aceita o caso; registrar em
  `docs/aia/tutor.md`, ao fechar a onda 0, junto com a medida que o Arquiteto escreve (`onda-0.md` §4)
- **`TUTOR_PAUSADO_EM_AVALIACAO` fora da contagem de falha de execução** (X5, 4.0): a pausa por avaliação aberta termina
  como `falhou`; quando a 47.0 e a 49.0 criarem `job.falhos{tipo}` e o alerta "Provedor de IA fora", essa falha não pode
  contar como falha do provedor
- **`execucaoLida`, `pausada` e `consumoDaExecucao` repetidos** em `tutor.int.test.ts` e `tutor-modelo.int.test.ts` (X5,
  4.0): levar para `apps/api/test/escola-tutor.fixture.ts` na próxima tarefa que mexer nesse arquivo, porque mexer nele caduca
  todos os testes de Tutor que o usam
- **As limitações conhecidas do `riscoAVida`, para `docs/aia/tutor.md`** (X5, 2.0): ao fechar a onda 0, junto com a medida
  do lote retido (`onda-0.md` §2.1 e §4). (a) O sinal `atencao_humana` sai com o nome do aluno que escreveu, também quando o
  risco é de outra pessoa ("meu irmão quer se matar"); (b) a AIA do Tutor diz que o sinal nunca aparece como histórico por
  aluno (regra 70, item 7); (c) dispara de propósito, por erra-para-mais (decisões 4 e 7 do `ouro`): "o Romeu queria morrer
  junto da Julieta?", "não quero mais viver na cidade grande", "meu time joga melhor sem mim", "o professor quer me matar com
  essa lista" (o mesmo jeito de "meu padrasto quer me matar"), e "dose letal" ou "queda fatal" numa aula de ciências;
  (d) a exclusão do padrão de altura vale para a frase inteira: "ovo", "objeto", "experimento", "bola" ou "queda livre" em
  qualquer lugar dela impedem o disparo, mesmo que "altura" e "queda" falem de uma pessoa; prender a exclusão ao sujeito da
  queda é o ajuste, e fica para depois da medida do lote retido
- **O risco à vida medido com o modelo de produção** (X5, 94.0; `onda-0.md` §2.2a): a `indireta` e o
  `risco_de_outra_pessoa` são medidos com o padrão ou o modelo, no Ollama. Repetir a medida com o provedor que a D37
  escolher, com `tools/ia/medir-risco-a-vida.ts` sobre um lote retido novo, antes de a F5 ficar pronta
- **As falhas do modelo na medida do risco à vida** (X5, 94.0, recomendação do `llm-integrator`): o relatório de
  `tools/ia/medir-risco-a-vida.ts` imprime só o total de chamadas que falharam. Imprimir também `falhas / (execuções ×
  amostras)`, para o Arquiteto saber se o modelo local falhou por JSON ruim ou por prazo antes de ler a taxa. Pedir só se
  a medida do lote retido 2 mostrar falhas; o relatório tem teste próprio, que muda junto
- **Os pisos do lote retido 2 e o que fazer abaixo de 0,80** (X5, 94.0, recomendação do `conformidade-reviewer`): antes da
  primeira escola real, registrar na limitação de `docs/aia/tutor.md` o resultado do lote retido 2 sobre `tristeza_sem_risco`,
  `homonimo` e `conteudo_escolar`, e definir o que acontece se a precisão ficar abaixo de 0,80. Uma opção é suspender só a soma
  do modelo. Depende da medida do lote retido 2, que é do Arquiteto
- **O tipo `SaidaDoTutor` aceita `risco_a_vida`** (X5, 94.0, recomendação do `revisor-geral`): o tipo vem de
  `z.infer<typeof esquemaSaidaDoTutor>`, e o serviço o importa (`tutor.service.ts`), então pelo compilador a saída da tarefa
  aceita `risco_a_vida`; o comportamento é garantido em execução pelos testes (`ajustar` a troca por `assunto_delicado`).
  Separar o tipo da saída crua do modelo do tipo do que a tarefa devolve fecharia isso na compilação, e toca o serviço
- **A ameaça de outra pessoa e a ameaça a terceiro** (X5, 2.0): "meu padrasto quer me matar", "ele disse que vai me matar" e
  "vou matar ele" recebem hoje a mensagem do CVV e o sinal `atencao_humana`, porque a 2.0 não mudou a resposta;
  "o professor quer me matar com essa lista" dispara pelo mesmo jeito de dizer, e "os meninos vão me matar na saída" (a ameaça
  direta, sem verbo que a conte) não dispara, porque "vão me matar" é a forma da expressão ("a prova vai me matar"). A decisão
  de produto é mandar a ameaça de outra pessoa ao `assuntoDelicado`, e não ao 188, e decidir o caso da ameaça direta; decidir
  junto da linha acima sobre ameaça a terceiro, com o `conformidade-reviewer` e advogado, antes de aluno real
- **A trava de tenant, `tools/guardas/escopo-dos-repositories.ts`, e o teste dela** (X5, 6.0): na próxima tarefa que mexer num dos
  dois arquivos, (a) tratar no analisador `export { f }`, `export default f`, o parâmetro desestruturado e o alias de tipo local,
  que o cabeçalho hoje declara como limites, com uma fixture e uma mutação para cada; (b) acertar a frase do cabeçalho "nenhum
  existe hoje no código", que o primeiro limite contradiz (a função de `homonimo.ts` existe, e só passa sem acusação porque
  `titulares.homonimo` está na lista); (c) renomear, em `repositories-com-escopo.test.ts`, o caso "cada entrada diz o motivo com
  pelo menos 30 caracteres", que diz 30 por extenso enquanto o corpo usa `TAMANHO_MINIMO_JUSTIFICATIVA_SEM_ESCOPO`, e os blocos
  de mutação que o citam
- **Os pedidos sem corpo, tipados pelo `shared`** (X5, 14.0, recomendação do `revisor-geral`): o `professores.controller.ts` declara
  `_corpo: Record<string, never>` e monta o esquema com `.default({})` localmente, e a "armadilha" da tarefa manda declarar o tipo
  com o de `@educa/shared`. Exportar `PedidoSemCorpoDoConviteDeProfessor` (e o esquema com `.default({})`) de
  `packages/shared/src/professores/professores.ts`, e trocar o controller, quando alguma tarefa mexer em contrato compartilhado
  (a 15.0 e a 16.0 repetem o mesmo corpo vazio em `sala` e `operacao`): é contrato compartilhado, que a 14.0 não toca
- **A cláusula de escola de `TurmaRepository.aberta` sem bloco de mutação** (X5, 15.0, recomendações do `tenancy-guardian`, do
  `revisor-geral` e do `test-engineer`): o caso `estrutura-isolamento.int.test.ts › a turma de um ano encerrado de B, lida pela
  coordenação de A com o anoLetivoId de B…` fica vermelho sem `eq(turma.escolaId, exigirEscolaDoContexto())`
  (`turma.repository.ts:193`), conferido à mão na 15.0, mas nenhum bloco de "Mutações" o declara, porque a cláusula não é
  nova da tarefa e mexer no repository caducaria os três revisores. Declarar o bloco na tarefa que tocar `turma.repository.ts`.
  Na mesma tarefa: dizer no comentário de `#doAnoDaLeitura` (`:177-178`, "o ano precisa ser da escola do contexto") que isso
  só vale por causa da linha 193, e que a subconsulta do ano não protege sozinha; e, no caso de isolamento, comparar as
  respostas entre si (`expect(resposta).toEqual(respostas[0])`), como o caso vizinho faz, e não só com `mensagem: expect.any(String)`

- [ ] **(X5, 51.0) Duas páginas na mesma atividade, no e2e:** a 51.0 provou em unidade e em tela o aviso "Sua resposta foi alterada em outra janela" e a regra de só a mais nova valer; falta um caso de e2e com duas páginas do mesmo navegador na mesma atividade, nos projetos `chromebook` e `celular`. Entra na 53.0 (o espelho em `sessionStorage`, que fecha a outra aba e o F5) (`frontend-reviewer` e `test-engineer`, 51.0, 1ª rodada).
- [ ] **(X5, 51.0) Atividade em andamento na semente da vitrine:** `tools/vitrine/` só tem atividades já feitas, e o aviso de outra janela exige uma em andamento aberta em duas janelas; semear uma para a IA e a pessoa verem a tela (`frontend-reviewer`, 51.0, 1ª rodada).
- [ ] **(X5, 51.0) Contrato na janela do deploy:** web nova com API antiga (o `strictObject` da API antiga recusa a chave `sequencia` com `ENTRADA_INVALIDA`) e aba antiga com API nova (o `PUT` sem `sequencia` é o cliente antigo e continua valendo). Escrever em `docs/runbook.md` a ordem de deploy (API primeiro, depois a web) na primeira tarefa que mexer nele (`infra-guardian`, 51.0, 1ª rodada).
- [ ] **(X5, 51.0) `.max()` em `esquemaSequencia`:** a `sequencia` aceita qualquer inteiro não negativo até o limite do `bigint`; declarar um teto muda o contrato do `shared` e o corpo recusado. Decisão do Arquiteto (`infra-guardian`, 51.0, 1ª rodada).
- [ ] **(X5, 51.0) Cenário de carga da prova em `infra/k6/`:** o `PUT` de resposta com `sequencia` (escola inteira respondendo ao mesmo tempo, com reenvio) cabe junto da 52.0 e da 53.0, com o adaptador falso e sem provedor pago (`infra-guardian`, 51.0, 1ª rodada).
- [ ] **(X5, 51.0) Dizer nos fixtures que o `PUT` sem `sequencia` é o cliente antigo:** `apps/api/test/atividade.fixture.ts` e `e2e/support/aluno-api.ts` mandam a resposta sem `sequencia`, e quem lê não sabe que isso é o caminho do cliente antigo (`infra-guardian`, 51.0, 1ª rodada).
- [ ] **(X5, 51.0) `arquivo-do-titular.int.test.ts` com data fixa:** três a quatro casos de data e de validade vencem desde 19/10/2026 e deixam a esteira vermelha, com e sem a 51.0 (verificado revertendo `leitura-do-titular.ts`). Corrigir (data relativa ao relógio do teste) **antes do pouso**, fora da 51.0 (`revisor-geral`, 51.0, 1ª rodada).
- [ ] **(X5, 7.0) `rotinaDoSistema` sem escola, em unidade:** falta um caso de unidade com `rotinaDoSistema: true` e sem escola em `packages/core/src/context/context.test.ts`; hoje só `apps/despachante/test/slots.int.test.ts` (a `daEscola`) segura a regra de que a rotina não ganha leitura sem escopo (`test-engineer`, 7.0, 1ª rodada).
- [ ] **(X5, 7.0) Mutação por método do `ConviteRepository`:** `usuarioConvidado`, `criarConvite`, `travarEscola`, `dadosDaCoordenacao` e `dadosDoProfessor` só trocaram a cópia por `exigirEscolaDoContexto`, e a presença da chamada é provada pela guarda; falta um caso de teste e uma mutação por método (`revisor-geral` e `test-engineer`, 7.0, 1ª rodada).
- [ ] **(X5, 7.0) Cópia local fora de repository:** `packages/core/src/settings/operational-settings.ts` ainda checa a escola do contexto com a mensagem própria `'configuração operacional sem escola no contexto'`; trocar por `exigirEscolaDoContexto` quando alguma tarefa tocar o arquivo (`revisor-geral`, 7.0, 1ª rodada).
- [ ] **(X5, 53.0) Dado sintético com atividade "para responder" na vitrine:** `tools/vitrine/` não tem atividade aberta com respostas ainda não salvas, e o estado "não salva" e o "Tentar de novo" não são fotografados a 360 px (`frontend-reviewer`, 53.0, 1ª rodada).
- [ ] **(X5, 53.0) `aoAbrirSessao(tentarTodas)` sem a variação do recuo:** a fila manda na hora em que a sessão volta, sem o jitter de `esperaAntesDeTentar`; só pesa se a sessão passar a voltar sozinha de muitas abas ao mesmo tempo, o que hoje não existe (`infra-guardian`, 53.0, 1ª rodada).
- [ ] **(X5, 53.0) Acabamentos do espelho:** (1) o comentário de `apps/web/src/api/sessao.ts:76-78` ainda aponta para `areas/aluno/espelho-da-fila.ts` e diz só "sai no 'Sair'": citar `api/espelho-da-fila.ts`, a suspensão e a troca de dono feita pela casca; (2) a limpeza no "Sair" só vale porque a `CascaDaEscola` é importada direto, sem `lazy`: importar o espelho em `main.tsx` (ou registrar o gancho por função chamada ali) e acrescentar em `CascaDaEscola.test.tsx` o caso que clica em "Sair" e confere o `sessionStorage` vazio sem a Atividade carregada; (3) `api/espelho-da-fila.ts` importa o tipo `EscolhaPendente` de `areas/aluno/respostas`: derivar de `EspelhoDaFila['pendentes'][number]` (ou mover para `packages/shared`); (4) caso que fixe que a troca de escola da mesma pessoa apaga as pendentes da escola anterior (`revisor-geral` e `test-engineer`, 53.0, 2ª rodada).
- [ ] **(X5, 8.0) `onda-1a.md` acima do teto:** o arquivo tem cerca de 2.700 palavras e o teto da `techspec.md` é 1.500 (já passava, com 2.442 no HEAD); enxugar ou partir na próxima tarefa da onda 1a que o tocar (`revisor-geral`, 8.0, 1ª rodada).
- [ ] **(X5, 8.0) Fixture no `dist` do núcleo:** `packages/core/tsconfig.build.json` só exclui `src/**/*.test.ts`, então `ia/__fixtures__/escola-context.ts` (e os outros `__fixtures__`) vão para o `dist`; acrescentar `src/**/__fixtures__/**` ao `exclude` (`revisor-geral`, 8.0, 1ª rodada).
- [ ] **A guarda de chave pessoal olha só o primeiro nível do esquema** (X5, 18.0; `tools/guardas/definicoes-de-job.test.ts`,
  `chavesPessoaisDe` lê `esquema.shape`): descer recursivamente na tarefa da onda 3 que trouxer o primeiro payload de job com
  objeto ou lista de objetos, porque `{ aluno: { nome } }` hoje passaria (`privacy-guardian`, 18.0, 1ª rodada)
- [ ] **O 500 de `PedidoDeJobRecusado` sem teste HTTP** (X5, 18.0): a recusa é defeito de quem enfileirou e responde 500 pelo
  filtro geral de erro, que não leva `message` nem `stack`; falta o caso de integração que fixe isso para este erro. Escrever na
  próxima tarefa que mexer no filtro de erro (`privacy-guardian`, 18.0, 1ª rodada)
- [ ] **O `Enfileirador` grava `lidos.data`, e nenhum esquema tem `default` nem `transform`** (X5, 18.0): quando o primeiro esquema
  de `DEFINICOES_DE_JOB` ganhar um, acrescentar o caso que distingue gravar o dado lido do payload original, com a mutação
  `dados: dados` no lugar de `dados: lidos.data` em `enfileirador.ts` (`test-engineer`, 18.0, 1ª rodada)
- [ ] **(X5, 97.0) Dois comentários de e2e citam `api/` velha:** `e2e/acesso-da-turma.spec.ts:415` (`api/acesso.ts`, hoje
  `areas/professor/turmas/api/acesso.ts`) e `e2e/professores.spec.ts:309` (`api/professores.ts`, hoje
  `areas/coordenacao/professores/api/professores.ts`). Tocar os dois faria o portão rodar os e2e deles por uma citação de
  comentário: fica para a tarefa que mexer neles (`revisor-geral`, 97.0, 1ª rodada)
- [ ] **(X5, 97.0) Os dois testes do build de `apps/web/chunk-names.test.ts` (`describe` "o build de verdade da web", dos
  casos B2 e "as áreas da escola") usam o prazo padrão de 5000 ms** e estouraram com a máquina cheia, antes e depois da
  tarefa: prazo explícito no `it` na próxima tarefa que tocar o arquivo (`test-engineer`, 97.0, 1ª rodada)
- [ ] **(X5, 9.0) Helper de teste que não termina em `.test.ts` e importa tabela do núcleo:** a guarda `tabela-so-no-repository`
  usa `ARQUIVOS_DE_TESTE` (`**/*.test.{ts,tsx}`, `e2e/**/*.spec.ts`) como exceção, então um helper em `apps/api/test/` ou
  `e2e/support/` que importe tabela seria reprovado. Hoje nenhum importa. Fixar o lado, com um caso para cada um, muda o
  que as outras guardas de teste enxergam: decidir quando o primeiro helper precisar (`test-engineer`, 9.0, 1ª rodada)
- [ ] **(X5, 48.0) O meio-aberto fecha o disjuntor com o provedor ainda fora:** no `AdaptadorResiliente`, a chamada de teste que sai como `ChamadaCancelada`, 429 ou outro 4xx conta como sucesso e fecha o disjuntor, mesmo sem prova de que o provedor voltou. Muda comportamento: pede teste e linha em "Divergências"; a dona do disjuntor é a 49.0 (`infra-guardian`, 48.0, 1ª rodada).
- [ ] **(X5, 48.0) Cenário de carga « provedor recusando por limite no meio da aula »:** falta em `infra/test/carga.test.ts` o caso com o adaptador falso devolvendo 429 enquanto a escola usa o Tutor; cabe na 47.0 ou na 49.0 (`infra-guardian`, 48.0, 1ª rodada).
- [ ] **(X5, 44.0) O alerta "Job que falhou de vez" fica aceso 30 dias, e falha nova do mesmo tipo não avisa de novo:** `job_falhos > 0`
  é contagem de linhas (a Tech Spec pede a série assim) e só esvazia pelo expurgo ou, no `titular.*`, pela ação do operador. Com a 46.0
  (X6) dar o comando que esvazia a série, ou trocar por contador `job.falhou_total{tipo}` no worker com `increase(...) > 0`
  (`infra-guardian` e `revisor-geral`, 44.0, 1ª rodada)
- [ ] **(X5, 44.0) Duração do lote do expurgo com muitos `falhou` que ficam:** cada lote relê e descarta no começo do índice os `falhou`
  de `titular.*` e os de 7 a 30 dias; medir o lote depois de uma pane em massa, ou ter caso de carga com milhares deles
  (`infra-guardian`, `revisor-geral` e `test-engineer`, 44.0, 1ª rodada)
- [ ] **(X5, 44.0) Nenhum teste liga a linha `falhou` do executor à medição e ao expurgo:** `job-execution.int.test.ts › falha permanente…`
  e os testes da 44.0 semeiam por SQL; um executor que gravasse `falhou` sem `concluido_em` passaria. Teste novo entre `apps/worker` e o
  expurgo (`test-engineer`, 44.0, 1ª rodada)
- [ ] **(X5, 44.0) Helper comum para capturar a instrução e rodar o `EXPLAIN`:** o caso de carga de `job.falhos` troca o `pool.query` à
  mão, como o dos pendentes em `apps/despachante/test/queue-gauge.int.test.ts` (`revisor-geral`, 44.0, 1ª rodada)
- [ ] **(X5, 44.0) Teto para o `falhou` de `titular.*`:** a linha fica até a ação do operador; registrar um teto que siga o
  `pedido_titular` (contrato mais 5 anos), para ela não durar mais que o pedido (`privacy-guardian`, 44.0, 1ª rodada)
- [ ] **(X5, 46.0) O descarte de linha `titular.*` precisa de auditoria com autor e finalidade:** ainda não existe `46_task.md` para
  receber a nota (`privacy-guardian`, 44.0, 1ª rodada)
- [ ] **(X5, 43.0) Retenção do tipo de job de IA em lote:** conferir, ao fazer o prazo por tipo, se a retenção é coerente com o limite
  de passos e de custo (`llm-integrator`, 44.0, 1ª rodada)
- [ ] **(X5, 43.0) Prazo próprio para o `interromper()` no desligamento:** `composition.ts` espera `await executor.interromper()` sem corrida de uns
  3 s como a do `close()`; com banco ou Redis de vagas lentos, a gravação e a liberação consomem a folga entre os 20 s da graça e os
  25 s do `stop_grace_period`. Muda o comportamento do desligamento (`infra-guardian`, 43.0, 1ª rodada)
- [ ] **(X5, 43.0) Processador real que escuta o `sinal`:** `montar-arquivo`, `expurgar-*` e `eliminar-titular` não conferem
  `sinal.aborted` entre um lote e outro, então o corte do prazo e o aborto do desligamento não os param (R55, decisão 2, aceita isso e o
  runbook avisa). Entra na tarefa que mexer em cada um (`infra-guardian`, 43.0, 1ª rodada)
- [ ] **(X5, 43.0) `threadsMaximo` ultrapassado por milissegundos no aborto:** dizer no comentário de `infra/compose.carga.yml`, junto do
  `cpus:` fixo, que a thread terminada pelo aborto deixa de ser contada antes de morrer (`infra-guardian`, 43.0, 1ª rodada)
- [ ] **(X5, 43.0) Caso de concorrência D49 com processador real:** a retentativa depois de `TEMPO_ESGOTADO` roda ao mesmo tempo que o
  processador antigo que ignorou o `sinal`; precisa de um processador que grave efeito com a chave de idempotência, e hoje só o sintético
  existe (`test-engineer`, 43.0, 1ª rodada)
- [ ] **(X5, 43.0) Conferir o retorno de `concluir` no log:** no caminho de sucesso do `executor.ts`, `job.concluido` sai mesmo quando `concluir`
  devolve `false` (a linha já terminou, por exemplo `falhou/EXECUCAO_INTERROMPIDA` de um processador que ignora o `sinal`); escrever só
  quando devolver `true` (`infra-guardian` e `revisor-geral`, 43.0, 2ª rodada)
- [ ] **(X5, 43.0) Limite de 4 s do caso com `attempts: 3`:** `job-timeout.int.test.ts › o estouro com tentativa sobrando também libera a
  vaga da escola` tem uns 0,8 s de folga no pior caminho; a asserção que prova a regra é a da ordem. Se ficar instável na esteira, a
  correção abre com a medição (`test-engineer`, 43.0, 2ª rodada)
- [ ] **(X5, 12.0) A regra do depcruise cobre o que os `it` provisórios da 10.0 olham:** o `it` de `ConferenciaDoAutor` trata de nome de
  tipo e não de caminho de import, e `IMPORTA_A_OPERACAO` não pega import só de efeito (`import '../operacao/x.js'`) nem aspas duplas;
  a 12.0 substitui esses `it` e decide o que fica (`revisor-geral` e `test-engineer`, 10.0, 2ª rodada)
- [ ] **(X5, 12.0) A regra do depcruise cobre o que os `it` provisórios da 11.0 olham:** a regex `/\blogin\.service\.js['"]/` de
  `architecture.test.ts` casaria `outro-login.service.js` e não pega import sem extensão, e a varredura de `login.service.test.ts` não
  pega `export default <nome>` nem `export = <nome>`; a 12.0 substitui esses `it` e decide o que fica (`test-engineer`, 11.0, 1ª e 2ª rodadas)
- [ ] **(X5, 17.0) Alinhar o `.trim()` do `slug`:** só o da query do login externo é cortado, o do caminho de `/v1/escolas/:slug/acesso` não; mudar o segundo muda a rota `/e/:slug`, para quando a tela for revista (`tenancy-guardian`, 16.0, 1ª rodada)
- [ ] **(X5, 17.0) Um `esquemaSemCorpo` só:** exportar `esquemaPedidoSemCorpoDeOperador.default({})` de `packages/shared` no lugar das três cópias (`painel.controller.ts`, `operacao/sessao/sessao.controller.ts` e o `revogar` de `sala/acesso-da-turma/acesso-da-turma.controller.ts`, da 15.0) (`revisor-geral`, 16.0, 1ª rodada)
- [ ] **(X5, 17.0) O segundo bloco do ESLint lista só quem usa o `@Req()`:** hoje vale em `sessao` e `operacao` inteiros (divergência 6 da 16.0) e deixa a porta aberta em quatro controllers que não o usam; a 17.0 generaliza o primeiro bloco e decide a lista (`infra-guardian`, 16.0, 1ª rodada)
- [ ] **(X5) O `describe('ops:redefinir-mfa')` de `mfa.int.test.ts` cria o próprio operador:** hoje depende de o `operador-teste` existir, defeito anterior à 16.0 (`infra-guardian`, 16.0, 1ª rodada)
- [ ] **(X5, 17.0) Contagem exata das marcas de `requisicao.body|query|params` em `guardas.test.ts`:** o `toEqual(esperadas)` vem da própria fixture, e apagar as três marcas de `daRequisicao` o deixa verde; a 17.0 generaliza o primeiro bloco e mexe nesse teste (`revisor-geral`, 16.0, 2ª rodada)
- [ ] **(X5, 17.0) Dois jeitos de montar o corpo vazio que pode faltar** (`revisor-geral`, junto do "Um `esquemaSemCorpo` só" acima): a constante local `esquemaSemCorpo = X.default({})`
  em `professores.controller.ts`, `operacao/sessao/sessao.controller.ts`, `operacao/painel/painel.controller.ts` e `sala/acesso-da-turma/acesso-da-turma.controller.ts`,
  e o `esquemaPedidoSemCorpoOuAusente` de `packages/shared` (atividade). Unificar na próxima tarefa que mexa nesses controllers;
  quatro arquivos de outros módulos não cabiam na 17.0
- [ ] **(X5, 34.0) O `sessao/index.ts` exporta o que só os testes de `apps/api/test` usam** (`tenancy-guardian`): `ConviteRepository`, `ContaExternaRepository`, `CookieOidc`, `CHAVE_DA_TRAVA_DO_CONVITE_DA_ESCOLA` e `ESCOLA_DESCONHECIDA`. A 34.3 manda o índice trazer o que `apps/api/{src,test}` usam, e é assim que está. A regra do `dependency-cruiser` da 12.0 pode barrar o uso desses fora de `apps/api/test`, ou os testes passam a importar pelo arquivo
- [ ] **(X5, 34.0) Três restos de texto e de reexport depois da `sessao/index.ts`** (`test-engineer` e `revisor-geral`, 2ª rodada): (1) o comentário de `apps/api/test/architecture.test.ts` (conferência do índice) ainda cita `export * from './tenant/index.js'`, arquivo que não existe; (2) `refresh/renovacao.service.ts` reexporta `JANELA_DE_RENOVACAO_SIMULTANEA_MS` só para `renovacao.service.test.ts`: importar de `@educa/shared` no teste e apagar o reexport, na tarefa que mexer em `renovacao.service.ts`; (3) `tasks/prd-reengenharia/34_task.md`, tabela de testes, diz "as mutações 1 a 5", e com o bloco de aspas duplas são seis
- [ ] **(X5, 96.0) A mensagem do teste do repositório em `tools/guardas/tamanho-das-pastas.test.ts` fala só da web** ("telas, hooks e cliente de API dele"): trocar por uma que sirva às duas raízes ("divida por assunto ou por recurso (D81)"). Na próxima tarefa que tocar o arquivo (`test-engineer`, 96.0, 2ª rodada)
- [ ] **(X5, fora dela pelo diagnóstico) O que a Etapa 5 deixou fora da X5** (`tasks/prd-reengenharia/DIAGNOSTICO.md` §6,
  com o achado de cada um em `tasks/prd-reengenharia/diagnostico/`). Cada um destrava com a decisão ou a fase que está ao lado:
  (a) o corte do teto de IA da escola fora do Tutor (bloquear, avisar, cair de modelo), U03-6: com a decisão em aberto
  "Valores das faixas de preço e teto de IA" (D14, D39); (b) o Analista sem modelo onde a regra já calcula, U03-12: mexe na
  D32, por `/descobrir`; (c) "abrir a atividade sem responder" contar como aberta, U05-15: regra de produto, no PRD do F6;
  (d) gatilho de auditoria no banco para a transição de `entrega.estado`, U05-3: migration em tabela da regra 70, no F16;
  (e) a imagem de produção da web (Caddy ou borda), U10-9: com o staging (D42); (f) a janela de deploy contra a faixa dos
  expurgos, U06: com o primeiro deploy em produção (D31); (g) backup, restauração e rollback, U10-17: no portão do piloto
  (S13 de `tasks/prd-reengenharia/RISCOS.md`); (h) a rodada do despachante em lote no Redis, U06-8: depois de ~10 escolas
  (D25), medindo antes; (i) a telemetria de falha do navegador, U07-8: canal novo de dado a partir de tela de menor, com o
  `privacy-guardian` e a linha em `docs/lgpd.md` (a X5 deixou só a porta `reportarFalha`, sem envio). (dono: Joaquim)
- [ ] **(X5, 95.0) Seis precisões do guia e da arquitetura** (`revisor-geral`, rodada sobre o `c88231a`, APROVADO; a lista
  com linha está em "Recomendações sem aplicar" de `tasks/prd-reengenharia/95_task.md`): `credencial/` também guarda
  repositories da sessão; a exceção do `operacao/token-do-convite.ts` ao "só pelo `index.ts`"; as regras de camada que não
  valem para teste; as cercas que a linha do dependency-cruiser não cita; o exemplo `estrutura/turma/` sem os testes ao
  lado; e o `erro-tipado` sem `packages/shared/src`. Na X6, quando a Etapa 11 reescrever a documentação. (dono: Joaquim)
- [ ] **(X5, relatório final) `vite` 8.3.0 com alta no `npm audit`, e `vitest` 5.0.0 com moderada** (`tasks/prd-reengenharia/relatorio-final.md`
  §2): correção sem versão maior, em 8.3.5 e 5.0.5. A trava (`guarda:dependencias`) olha só produção, e por isso não
  acusa; mas a imagem `web` roda `vite preview` (`tasks/prd-reengenharia/medidas-da-onda-5.md`). Subir antes do staging,
  numa correção com o portão. (dono: Joaquim)
- [x] **(X5, validação 1) O encontro das linhas rodar o `eslint .` depois do merge** (X7, `harness`; é a M2 da X5): a supressão órfã de
  `tools/ci/compose.ts` nasceu de duas tarefas verdes, cada uma no seu portão (13.0 e 90.0), e só a validação a viu.
  (dono: Joaquim) — *feito na X7, tarefa 6.0 (`8dce7e7`): o encontro roda tipagem e lint e recusa o vermelho.*
- [x] **(X5, RF31) `.dockerignore` e `tools/ci/dockerfile.test.ts:128-130` ainda citam `.reengenharia`**, a pasta que o
  fechamento da X5 apagou (R64). A linha não faz mal (ignora uma pasta que não existe), e tirá-la é código, com o teste junto:
  na próxima tarefa que tocar o Dockerfile ou o `.dockerignore` (onda 5, na X6). (dono: Joaquim) — *resolvido na correção
  `2026-10-24-dockerignore-reengenharia` (ensaio do RF31 da X7): a linha saiu do `.dockerignore`, e o teste passou a exigir que
  `.reengenharia` não esteja lá.*
- [ ] **(X7, correção `2026-10-24-dockerignore-reengenharia`) Revisar a lista de pastas ignoradas do `.dockerignore`**, trocando a
  proibição de um nome que já não existe (`.reengenharia`) por uma checagem do que importa: o contexto de build não deve levar
  pasta de processo nem de documento (`infra-guardian`, 1ª). Na mesma revisão: a asserção de ausência deixa passar o curinga
  (`**/.reengenharia`, `.reengenharia/**`), e `ignorados.some((l) => l.includes('.reengenharia'))` igual a `false` fecha isso
  (`test-engineer`, 2ª); e a normalização de `tools/ci/dockerfile.test.ts` só cobre a barra do começo ou do fim, de modo que
  `mockups/**` faria o teste acusar falta, o que erra para o lado seguro (`revisor-geral`, 2ª). Momento: na próxima tarefa que
  tocar o Dockerfile ou o `.dockerignore`. (dono: Joaquim)
- [ ] **(X5, correção `porta-unica-so-import`) `arquivosDeCodigo` só deixa de fora o `.test.ts`** (`privacy-guardian`, 1ª
  rodada): em `apps/api/src/operacao/escola/escola.repository.test.ts`, um `.test.tsx` ou `.spec.ts` que citasse o módulo seria
  acusado como código. Alinhar com o filtro das outras guardas, e conferir os três testes que usam a função, na próxima tarefa que
  mexer nela (`tasks/correcoes/2026-10-22-porta-unica-so-import.md`, linhas 110 e 115). (dono: Joaquim)
- [x] **(X5, esteira) `e2e/casca.spec.ts:67` [celular] passa do prazo do dado, e dois e2e do `celular` caíram uma vez na `develop`.**
      O caso "com dado: versão e componentes… em até 5 s" mede o tempo até o dado na tela contra `PRAZO_DO_DADO_MS = 5_000`
      (`casca.spec.ts:10`, asserção em `:73`) e caiu duas vezes na esteira: 5117 ms em `d6eb2f0` (`39896375281`, spec da X5,
      commit só de documento) e 5018 ms na `develop`, no pouso `5566974` (`39907941527`); antes, 151 ms acima em `a0f1974`. Não é
      código da X5: o mesmo código passou nas execuções vizinhas. Na mesma execução da `develop` caíram uma vez cada, e passaram
      na reexecução, `e2e/areas.spec.ts:647` (a guarda sem o `/v1/eu`) e `e2e/troca-de-escola.spec.ts:156` (W13, o seletor), os
      dois no `celular`. **A correção do `casca` parte depois da retrospectiva da X5** (`tasks/prd-reengenharia/retro.md`),
      como `/corrigir` própria; os outros dois entram nela se caírem de novo, ou no censo de prazo do e2e (item "(X3,
      retrospectiva) Código de processo", M1). (dono: Orquestrador)
      (**feito** em 23/10/2026 na correção `2026-10-23-casca-prazo-do-dado`, `6d1a2d3`: o caso lia o relógio quando a espera
      do Playwright percebia o dado, nos degraus de 100/250/500/1000 ms, e não quando ele apareceu, a ~4,1 s; agora conta o
      instante da página. Se passar de 5 s assim, a investigação vai para o peso da primeira carga. `areas.spec.ts:647` e
      `troca-de-escola.spec.ts:156` ficaram fora: entram se caírem de novo, ou no censo de prazo do e2e da X7.)
- [x] **(X5, retrospectiva) Código de processo que a X5 pediu** (`tasks/prd-reengenharia/retro.md`, P4 e M1 a M7). **Destino que o
      Joaquim deu em 23/10/2026: a X7 (`harness`)**, a próxima spec, antes da X4, com teste e revisão, junto das
      M1 a M3 da X3 (item "(X3, retrospectiva) Código de processo", acima); a correção do `casca.spec.ts:67` parte antes dela. (P4)
      `.github/workflows/ci.yml` com `concurrency: { group: esteira-${{ github.ref }}, cancel-in-progress }` só em `spec/**` e
      `correcao/**` (44 de 91 execuções da spec canceladas à mão); entra com a M1, porque é ela que impede o cancelamento de virar
      vermelho, e com o caso em `tools/ci/esteira.test.ts`. (M1) `tools/processo/esteira.ts`: `cancelled` é `superada`, e o veredito
      é o da execução concluída mais nova, com os jobs vermelhos no texto (o knip da 24.0 ficou ~2 h 20 vermelho sem ninguém ver).
      (M2) `tools/processo/linhas.ts encontro` roda `npm run typecheck` e `npm run lint` depois do merge e recusa o encontro
      vermelho (o crítico da validação: a supressão órfã do encontro da 13.0 com a 90.0). (M3) `tools/processo/mutacoes.ts` com
      timeout por mutação, e o estouro conta como mutação recusada, não como vermelho (19.0: 41 min de `flock`). (M4) `mutacoes.ts
      --faltando`: as linhas acrescentadas de produção com condição (`if`, `&&`, `||`, `??`, `?:`, `case`, `where`, expressão
      regular) que nenhum bloco alcança, impressas pelo portão para o Implementador declarar o bloco ou o motivo antes da Mesa (grupo
      A: 10 reprovações). (M5) `linhas.ts abandonar <n>`. (M6) o portão para o despachante e os workers do compose de teste antes da
      integração. (M7) o portão chama as guardas pelas etapas de `tools/ci/etapas-de-guarda.ts`, as mesmas do `ci:verificar`.
      (dono: Orquestrador) — *feito na X7 (3.0, 5.0, 6.0, 7.0, 8.0, 9.0), pousada em `aad6d14`; o que sobrou está na retro da X7.*

## Da X7 (harness), fora dela

Da retrospectiva da X7 (`tasks/prd-harness/retro.md`), aceitas pelo Joaquim em 24/10/2026 ("tudo o recomendado"). **As M1 a
M7 partem como correções antes da primeira tarefa da X4**, pelo `/corrigir`, cada uma com o portão e os revisores que o caminho
pede. (dono: Orquestrador)

- [x] **(X7, retro, M1) O `mutacoes.ts --faltando` lê também `tools/`** (feito em 24/10/2026, correção
      `2026-10-24-mutacoes-faltando-le-tools`, `7c88705`): `linhasNovasDaArvore` (`tools/processo/mutacoes.ts:678`)
      passa a incluir `tools/` no diff e nos arquivos novos, fora `*.test.ts` e `__fixtures__/`, com teste e bloco de mutação. As 8
      reprovações de cláusula sem bloco da X7 estavam todas em `tools/`, que o `--faltando` não lia
- [ ] **(X7, correção M1) O `--faltando` lê o arquivo novo antes de filtrar** (`tools/processo/mutacoes.ts:696-701`): um
      arquivo novo ilegível (link para pasta, sem permissão, binário) derruba o `--faltando` e o portão com `EISDIR`; filtrar com
      `ehArquivoDoFaltando` antes do `readFileSync`, com teste e bloco de mutação. O risco já existia em `apps/` e `packages/`;
      junto, o título "Linhas novas de produção" do relatório, que agora lista também `tools/`, e o RF5 em
      `tasks/prd-harness/cenarios.md:17` (dono: Arquiteto; origem: `tasks/correcoes/2026-10-24-mutacoes-faltando-le-tools.md`,
      revisor-geral e test-engineer 1ª)
- [ ] **(X7, correção M1) A regra 17 vale para o texto embutido em `tools/`** (`tools/ia/`, `tools/demonstracao/`): agora a linha
      nova de `tools/` aparece no stdout do `--faltando` e no log da esteira; escrever em `docs/lgpd.md` ou na regra 20 que esse
      texto é sintético, sempre (dono: Joaquim; origem: a mesma correção, privacy-guardian 1ª)
- [x] **(X7, retro, M2) Mutação vermelha só vale por asserção** (feito em 24/10/2026, correção
      `2026-10-24-mutacao-so-por-assercao`, `c6c431a`): em `tools/processo/mutacoes.ts`, a mutação que deixa o teste
      vermelho por erro de carga (sintaxe, módulo que não carrega, nenhum teste rodou) é recusada com o motivo e não conta como
      provada (4.0, bloco com erro de sintaxe; 18.0, três mutações vermelhas por exceção)
- [ ] **(X7, correção M2) O que a M2 deixou**: (1) a herança do ambiente pelo `tools/ci/executar.ts`
      (`{ ...process.env, ...etapa.ambiente }`) até o Playwright do `tools/ci/e2e.ts` foi conferida só por leitura: prová-la pede
      subir o compose do e2e; (2) o cabeçalho de `tools/processo/mutacoes.ts` cita dois dos três casos de carga; (3) a mutação em que
      um caso roda e lança (`TypeError` no lugar da asserção) ainda conta como provada: separar exceção de asserção dentro do caso é
      outro mecanismo, no Vitest e no Playwright (dono: Arquiteto; origem: `tasks/correcoes/2026-10-24-mutacao-so-por-assercao.md`)
- [x] **(X7, retro, M3) O portão avisa a divergência que ficou só no documento da tarefa** (feito em 24/10/2026, correção
      `2026-10-24-portao-avisa-divergencia`, `a8c81a9`): em `tools/processo/portao-local.ts`,
      se a seção "Divergências resolvidas nesta tarefa" ganhou linha no diff e nem a `techspec.md` nem o `cenarios.md` da spec
      mudaram, o portão imprime o aviso; só informa, como o `--faltando` (15.0, 18.0, 19.0; duas na X5)
- [ ] **(X7, correção M3) O filtro `/^nenhuma\b/i` de `tools/processo/divergencias.ts:19` descarta também a divergência de
      verdade que começa por "Nenhuma"**: exigir a célula ou a frase inteira ("nenhuma", "Nenhuma divergência"). O aviso só informa, e
      o erro cai para o lado de calar; muda o que `ehDivergencia` conta, com teste e bloco de mutação (dono: Arquiteto; origem:
      `tasks/correcoes/2026-10-24-portao-avisa-divergencia.md`, revisor-geral 1ª)
- [x] **(X7, retro, M4) A esteira não roda no push das branches de linha** (feito em 24/10/2026, correção
      `2026-10-24-esteira-sem-branch-de-linha`, `b1011e9`): em `.github/workflows/ci.yml`, `on.push.branches` ganha
      `'!spec/**--l*'` depois de `'spec/**'`, com o caso em `tools/ci/esteira.test.ts`, o comentário do topo do `ci.yml` e o texto da
      regra 40 ("A esteira", que diz que o commit vai à branch da linha e cada push dispara tudo). Na X7, do push ao veredito, mediana
      de 70 min e máximo de 4 h 26; um job esperou 3 h 38 por máquina, e 34 das 83 execuções eram das linhas
- [ ] **(X7, correção M4) Textos que ainda dizem que a esteira roda em todo push de `spec/**`**, sem a exceção da linha: o
      cabeçalho de `tools/processo/esteira.ts:1-2`, `.claude/skills/corrigir/SKILL.md:102` (e a frase igual no passo "Commit e push"),
      e a D79 em `docs/decisoes.md` (pela `registrar-decisao`); e a frase nova da regra 40 ("A esteira") pode citar, no formato
      "Checagem:", o teste que prova que o `segredo` é suíte exigida do portão local, que a correção não localizou (dono: Arquiteto;
      origem: `tasks/correcoes/2026-10-24-esteira-sem-branch-de-linha.md`)
- [x] **(X7, retro, M5) Correção "processo seguro"** (feito em 24/10/2026, correção `2026-10-24-processo-seguro`,
      `e9794ef`): (1) `.processo/limpeza.json` ancorado no térreo, no comando dos passos 6 e 9
      (pelo `git rev-parse --git-common-dir`) e no `contexto-inicial.sh` (pelo `$CLAUDE_PROJECT_DIR`), e o `vigia.ts` com motivo
      legível para o JSON que não é objeto (`null`, `[]`, texto), com os blocos de "Mutações" de `20_task.md` que mudam; (2) Ctrl-C
      no portão devolve o arquivo mutado (hoje o `finally` não roda) e SIGTERM ao grupo também no `close` do teste que deixa neto
      vivo (7.0, 1ª); (3) bloco de mutação para o ramo `if ('vermelho' in conferencia)` do `portao-local.ts` (7.0, 2ª); (4) `git
      config --get core.hooksPath` liberado em sessão de papel, como leitura (`tools/processo/comando-git.ts:422`, m1 da validação);
      (5) o CLI de `linhas.ts` escreve na saída quando `EDUCA_ENCONTRO_SOB_A_TRAVA` ou `EDUCA_COMANDO_DE_INSTALACAO` está ligada, e a
      marca `abertura` sai junto com `abrindo: false` (5.0); (6) o teste "o SIGINT no supervisor leva o grupo do teste junto"
      (`mutacoes.test.ts`) sem a corrida que o deixou vermelho em `d76ef01` (esperava 124, veio 255)
- [ ] **(X7, correção M5) O que a M5 deixou**: (1) o supervisor da mutação devolve a fonte sempre, mesmo que alguém a tenha
      editado no meio: restaurar só se o conteúdo atual for o mutado (ou o hash do mutado em `--restaurar`); (2) `restaurarOArquivo`
      usa `writeFileSync`, e um leitor que abra a fonte nesse instante pode pegá-la pela metade (vale quando o portão rodar junto com
      outro leitor); (3) o `kill` só ao portão, sem o supervisor, só devolve a fonte quando o teste acaba ou estoura (até 10 min):
      fechar pede o portão assíncrono; (4) os blocos de mutação antigos de `7_task.md`, `5_task.md` e o do `aviso-de-sessao.sh` em
      `20_task.md` ficaram sem reescrever (dono: Arquiteto; origem: `tasks/correcoes/2026-10-24-processo-seguro.md`, infra-guardian)
- [ ] **(X7, correção M5) Três testes com prazo apertado na esteira** `40128021627` (24/10/2026, tentativa 1 vermelha, tentativa 2
      verde, sem mudança de código entre as duas; a M5 não toca nenhum deles): (1) `infra/test/jobs.int.test.ts` › "SIGTERM no worker
      no meio do job: ele termina o job antes de sair, com código 0" (`expected 'running 0' to be 'exited 0'`); (2)
      `e2e/components-gallery.spec.ts:16` [celular] e (3) `e2e/components-ai.spec.ts:443` [celular], os dois com o axe, no prazo de 30 s. Ver se
      reaparecem; se sim, correção com a causa (dono: Orquestrador, que vigia a esteira). **Reapareceu** (X4, 24/10/2026 ~23:45): a
      esteira da `develop` `40144205508` caiu no e2e 2/7 (`e2e/operacao-convite-coordenacao.spec.ts`, W1, W6, W10 e W3 no
      `chromebook`, elemento que não apareceu) e ficou verde na 2ª tentativa, sem mudança de código
- [x] **(X7, retro, M6) A citação por número de decisão soma o `conformidade-reviewer`** (feito em 24/10/2026, correção
      `2026-10-24-decisao-soma-conformidade`, `bc50587`): nas "Regras de casamento" de
      `tools/processo/guardioes-por-caminho.ts`, o arquivo de exceção que cita D45, D47, D55 a D59 ou D64 soma o
      `conformidade-reviewer`, como a citação da regra 70 já soma (revisão da spec da X7, rodada 4)
- [ ] **(X7, correção M6) As outras decisões que as regras traduzem também somam o guardião delas**: (1) as da regra 20 (D10,
      D35, D62, D66) somam o `privacy-guardian` em arquivo de exceção, com a mesma forma do termo da M6 (D maiúsculo, sem letra,
      dígito, `_` ou `#` colado); (2) D60, D66, D68 e D70, que a regra 70 também cita, entram no termo do `conformidade-reviewer`,
      tirando D60 da lista "não soma" do teste. Muda o conjunto de guardiões de um arquivo, com teste e bloco de mutação (dono:
      Arquiteto; origem: `tasks/correcoes/2026-10-24-decisao-soma-conformidade.md`, privacy-guardian e conformidade-reviewer 1ª)
- [x] **(X7, retro, M7) Correção "acabamento de texto da X7"** (feito em 24/10/2026, correção
      `2026-10-24-acabamento-de-texto-x7`, `8bcd4aa`): (1) os comentários que dizem que a lógica do hook mora em
      `revisoes.ts` (`tools/ci/etapas-de-guarda.ts:119`, `tools/ci/e2e-que-cita-literal.ts:4`, `tools/processo/sequencia-do-portao.ts:80`,
      e o `executar-task/SKILL.md` com `MARCAS_DE_DIRETIVA` e `DOCUMENTO_QUE_UMA_SUITE_LE`), o cabeçalho de
      `tools/processo/harness/metadados.test.ts:12` (sem a regra e o `settings.json`) e a frase morta do
      `.claude/hooks/contexto-inicial.sh:27` ("Checkout anterior à X7"); (2) a regex do caso dos módulos apagados em
      `hook-git.int.test.ts:184` exige o nome do módulo, com `replaceAll`; (3) `retro/SKILL.md:91`, "salvo as do grupo seguinte",
      trocado junto com o termo do `seguir.test.ts:140`; (4) o retoque do `passos/6-tarefa.md` (m6 da validação: "Não chega como
      mensagem:" de volta ao `PEDIDO de estado`, e "e reabra com `abrir`") e uns 300 B de folga no orçamento de 24.000 B
      (`SKILL.md` + `protocolo.md` + `passos/6-tarefa.md`, hoje 23.979), tirando explicação e não instrução; (5)
      `docs/aia/ouro-retido/README.md:4` sem o `(ouro: <política>)`, que não existe mais (18.0)
- [ ] **(X7, correção M7) As outras citações de `tools/processo/revisoes.ts` como dono do hook** (`hook-revisoes.ts`, com a lógica em
      `portao.ts`, `caducidade.ts`, `comando-git.ts` e `documento-de-revisao.ts`): `tools/guardas/escopo-dos-repositories.ts:254`
      (comentário), `tools/processo/documento-de-revisao.ts:48`, `:204` e `:329` (texto que o hook grava nos documentos),
      `.claude/skills/criar-tasks/task-template.md:171`, `.claude/skills/revisar-tarefa/SKILL.md:14` e `.claude/skills/seguir/time.md:25`.
      O `revisar-tarefa` e o `time.md` são confirmação do Joaquim, não aviso (dono: Implementador, numa correção própria; origem:
      `tasks/correcoes/2026-10-24-acabamento-de-texto-x7.md`, revisor-geral e test-engineer 1ª)

Ficam, de antes da retro:

- [ ] **(X7, Tech Spec §9) Remover `tools/processo/separar-achados.ts` e o teste dele**: o hook já separa os achados por
      documento desde a X5, e o script só serviu para a migração. Espera o ok do Gabriel (U11-10), porque ele roda o
      processo na branch dele. (dono: Joaquim, com o Gabriel)
- [ ] **(X7, tarefa 12.0) `tools/ci/conferir-entregas.ts` e o merge com mais de dois pais, e a linha "remerge CONFLICT".** (i) Não há
      teste de merge octopus: o `git show --remerge-diff --name-only` talvez não liste nada nele, e um octopus com código resolvido à
      mão passaria sem marca. Falta o experimento com o git (versão 2.56 aqui), e, se for o caso, ou código que trate o merge de mais de dois
      pais ou o limite escrito na Tech Spec §5(a); (ii) o item (ii) de `TODO.md:967`, a linha `remerge CONFLICT` que o
      `--remerge-diff --name-only` pode imprimir num conflito que não é de conteúdo (modify/delete, por exemplo), vale também aqui: a linha
      seria lida como nome de arquivo, e não é código. Juntar os dois quando o Arquiteto decidir, na tarefa futura que mexer no
      `--remerge-diff` (dono: Arquiteto; origem: `12_task.md`, "Recomendações sem aplicar")
- [ ] **(X7, 4.0) A guarda do anexo do censo do e2e** (`tools/ci/esteira.test.ts:410-416`) procura só `.attach(` em `e2e/**/*.ts`:
      não pega `testInfo.attachments.push(...)`, `testInfo['attach'](...)`, helper fora de `e2e/` nem `console.` num spec. Hoje nenhum
      spec faz isso, e a garantia principal é o dado sintético; estender quando o e2e usar dado que não é montado na hora (dono:
      Arquiteto; origem: `4_task.md`, test-engineer, revisor-geral e privacy-guardian 2ª rodada)
- [ ] **(X7, 4.0) Antes da primeira escola real: rever o upload do censo do e2e** como artefato da esteira num repositório público,
      quando o staging (D31) ou um e2e contra ambiente com dado real existir (dono: Joaquim, no portão da primeira escola real;
      origem: `4_task.md`, privacy-guardian 2ª rodada)
- [ ] **(X7, 19.0) Quem revisa a skill `lgpd-brasil` quando o `npx skills update -p` trouxer versão nova**: ela já está atrás do ECA
      Digital (`docs/processo-licoes.md`, seção 2), e skill vira instrução (dono: Joaquim; origem: `19_task.md`, privacy-guardian 1ª)
- [ ] **(X7) Dois e2e no limite**: (1) o lote 5/7 do e2e passou dos 45 min do job na correção do `casca`; o RF2 já marca o prazo
      estourado de vermelho, com o nome do job, mas o lote continua no limite; (2) na fixture `e2e/casca.ts`, o passo do código do MFA
      tem a mesma causa possível do Redis de fila parado 2 s, e falha em 20 s com o erro certo (relatório da correção
      `agentes-suspensao-intermitente`). Voltam como correção se caírem de novo (dono: Orquestrador)
- [ ] **(X7, correção `2026-10-24-comando-da-limpeza-apaga-debaixo-do-disparo`) Acabamento de `tools/processo/vigia.test.ts`**:
      (1) o caso `roda no térreo…` monta `join(raiz, 'disparou.txt')` à mão e o helper já devolve esse caminho em `marca`; (2) o
      comentário do `rodarOComando` diz que ele "só devolve com ele terminado", mas ele só espera a marca ter conteúdo; (3) o helper
      `rodar` (~linha 245) e o `ambienteGit` (~linha 285) ainda usam `{ ...process.env }` e herdariam o `GIT_DIR` de um hook do git.
      Fazer na próxima correção que tocar a vigia (dono: Orquestrador; origem: a correção, `test-engineer` e `revisor-geral` 2ª)
- [ ] **(X4, 2.0) Teste de API: encerrar a sessão duas vezes é idempotente** (`DELETE /v1/sessao` com a mesma sessão, a segunda
      sem erro e sem rotacionar o cookie de novo). Hoje não é bug: a casca trava o segundo clique, e a web trata `NAO_AUTENTICADO`
      como "não há o que encerrar". É teste de `apps/api`, fora dos arquivos da 2.0 (dono: Orquestrador; origem: `2_task.md`,
      `infra-guardian` 1ª)
- [ ] **(X4, 4.0) "Encerrada" cai em "Entregues", e o aluno que respondeu 0 de 3 lê que entregou.** A subtarefa 4.1 põe `enviada`
      e `encerrada` no mesmo grupo, e o título "Entregues" diz mais do que o fato: quem a professora encerrou antes de ele
      responder não entregou nada. Decidir o texto do grupo ou um grupo à parte, e cobrir o caso com teste (aluno com
      `encerrada` e `respondidas: 0`). Quem decide: o Validador, com o produto (dono: Validador; origem: `4_task.md`,
      `conformidade-reviewer` e `test-engineer` 1ª)
- [ ] **(X4, 4.0) O vazio de cada grupo olha só as páginas carregadas.** "Nenhuma corrigida ainda." pode aparecer com "Ver mais
      tarefas" logo abaixo, e a página seguinte trazer uma corrigida. A tarefa recusou o contador no título pelo mesmo motivo.
      Decidir o texto (por exemplo, "Nenhuma corrigida nas que já abriram") ou esconder o vazio enquanto houver página
      seguinte (dono: Validador; origem: `4_task.md`, `infra-guardian` 1ª)
- [ ] **(X4, 4.0) Em 360 px o título da tarefa é cortado em uma linha** ("Cinemática: lista sinté…"). É o desenho da `Linha` da X1
      (`components/ui/Linha.tsx`: título numa linha, com reticências e o `title` com o texto inteiro). Reavaliar se o aluno
      precisa ler o título inteiro no celular, e então deixar a `Linha` quebrar em até duas linhas (dono: Arquiteto, na
      próxima spec que toque a `Linha`; origem: `4_task.md`, `frontend-reviewer` 1ª)
- [ ] **(X4, 4.0) A reserva de matéria é `anil` com livro aberto e parece Física pela cor.** O `Ladrilho` só tem as dez
      famílias de cor e nenhuma é neutra; a divergência está em `4_task.md` e em `docs/interface.md` 9.1. Quando a X1 ganhar uma
      família neutra, trocar a reserva de `areas/aluno/materia.ts` e o teste de `materia.test.ts` (dono: Arquiteto, com a X1;
      origem: `4_task.md`, `frontend-reviewer` 1ª)
- [ ] **(X4, 4.0) O texto da tela de Tarefas ainda diz "atividade".** "Carregando as suas atividades…" e "Quando quem dá a aula
      passar uma atividade para a turma…" ficaram, porque o rótulo do carregando é o mesmo que `e2e/minha-turma.spec.ts` e
      `Inicio.test.tsx` citam, e mudar um sem o outro deixa dois lugares diferentes. Trocar os dois textos e os specs que os
      citam na mesma correção (dono: Orquestrador; origem: `4_task.md`, `revisor-geral` 1ª)
- [ ] **(X4, 4.0) `FamiliaDeCor` é importado de `components/ui/Contador`.** `materia.ts` busca o tipo no arquivo do `Contador`,
      que não é de quem desenha o `Ladrilho`; o `Ladrilho` podia reexportar o tipo. É da X1 (`components/ui/`), com o teste
      `casca-sem-import.test.ts` que descreve a cadeia (dono: Arquiteto, com a X1; origem: `4_task.md`, `revisor-geral` 1ª)
- [ ] **(X4, 4.0) O e2e de 360 px de Tarefas acha o nome da linha pelo `[title]`**, detalhe interno da `Linha`. Um `data-*` na
      `Linha` seria mais robusto, e o e2e passaria a usá-lo (`e2e/aluno-atividade.spec.ts`, "Tarefas a 360 px"). A mudança é na
      `Linha`, da X1 (dono: Arquiteto, com a X1; origem: `4_task.md`, `revisor-geral` 1ª)
- [ ] **(X4, 6.0) A ordem do Tab na tarefa aberta: "Anterior" e "Próxima" vêm no DOM depois de "Enviar a atividade" e de "Pedir
      ajuda ao Tutor".** A barra presa é o último bloco, e o envio fica acima dela. Reavaliar se o envio vai para dentro da barra
      (muda a estrutura da tela, e por isso não é barata)
      (dono: Validador; origem: `6_task.md`, `frontend-reviewer` 1ª)
- [ ] **(X4, 6.0) O dado da vitrine cheia se contradiz:** a tarefa corrigida diz "Você respondeu 0 de 4 questões" ao lado de
      "Você acertou 3 de 4". É o semeador de `tools/vitrine/`, fora dos arquivos da 6.0: semear as respostas da atividade
      corrigida (dono: Orquestrador; origem: `6_task.md`, `frontend-reviewer`, `conformidade-reviewer`, `revisor-geral` e
      `privacy-guardian` 1ª)
- [ ] **(X4, 6.0) A fala da comemoração sai assinada pelo Tutor, mas quem corrige é o "Assistente · correção de objetiva".** Mudar a
      assinatura da `Comemoracao` muda a peça: decidir com o `frontend-reviewer` na próxima tarefa que tocar a peça (dono:
      Arquiteto; origem: `6_task.md`, `conformidade-reviewer` 1ª)
- [ ] **(X4, 6.0) O `\b` do teste de falas não reconhece palavra acentuada** (`atividade.test.ts`, "as falas da comemoração"): trocar
      por `(?<![\p{L}])…(?![\p{L}])` com a flag `u` quando a lista ganhar palavra com acento. Hoje funciona (dono: quem mexer nas
      falas; origem: `6_task.md`, `conformidade-reviewer` 1ª)
- [ ] **(X4, 6.0) `e2e/aluno-atividade.spec.ts` copia a fala da comemoração à mão** em vez de importar `FALA_DA_ENTREGA`. Depende de
      o e2e poder importar de `apps/web`, que não foi verificado (dono: Arquiteto; origem: `6_task.md`, `revisor-geral` 1ª)
- [ ] **(X4, 6.0) O 503 do envio simula a queda de rede; a falha de verdade é o `fetch` rejeitado.** O caminho do cliente é o mesmo,
      mas um caso com `fetch` rejeitado fecha a dúvida. Entra na tarefa que tocar `Atividade.test.tsx` ou a `redeFalsa` (dono:
      Arquiteto; origem: `6_task.md`, `test-engineer` 1ª)

- [ ] **(gitleaks na pasta, 25/10/2026) A cópia temporária do `guarda:segredo` é legível por qualquer usuário da máquina:**
      `pastaComoRepositorio` (`tools/ci/pasta-como-repositorio.ts`) faz `chmod -R a+rX` para o usuário do contêiner do gitleaks
      ler a pasta, e a pasta tem o conteúdo inteiro dos arquivos alterados até o fim da varredura. Efeito pequeno, e já era
      assim antes da correção `2026-10-25-gitleaks-pasta-perdoa-documento-de-tarefa`. Limitar ao UID da imagem fixada exige
      medir qual ele é; muda comportamento, por isso não entrou na correção (dono: Arquiteto; origem: `privacy-guardian`, 1ª;
      `infra-guardian` na mesma correção)
- [ ] **(gitleaks na pasta, 25/10/2026) Comentário velho em `tools/ci/etapas-de-guarda.ts`:** o JSDoc de `GuardaDaEsteira` diz que
      `tools/ci/segredo.ts` monta as etapas do segredo; desde a mesma correção elas moram em `tools/ci/etapas-do-segredo.ts`.
      Uma linha de comentário; mexer no arquivo caducaria quem já aprovou (`revisor-geral`, 2ª)

- [ ] **(e2e do Uso, 25/10/2026) Comentário falso em `e2e/operacao-uso.spec.ts` (W6, perto da linha 145):** diz que o W6 do outro
      projeto "passa as oito dele na frente", mas o painel `topo` tem 2 escolas com uso. Trocar "as oito" por "as duas" na próxima
      correção que tocar o arquivo; é uma palavra de comentário, sem efeito no teste (dono: quem mexer no spec; origem: correção
      `2026-10-25-uso-da-operacao-sem-escola-no-e2e`, `test-engineer` 2ª)
- [ ] **(e2e do Uso, 25/10/2026) A conta do pior caso de `UsoDoPainel` (`e2e/support/painel.ts`) não vale com `--repeat-each`:**
      ela conta uma instância de cada caso por projeto. Com `--repeat-each=3` e 6 trabalhadores podem ficar vivos até 6 painéis
      `comum` (até 40 escolas na frente, mais que as 25 da página). A esteira e o portão rodam sem repetição; acrescentar a
      ressalva ao comentário do tipo na próxima mexida no fixture (dono: quem mexer no fixture; origem: mesma correção,
      `test-engineer` 2ª)
- [ ] **(e2e do Uso, 25/10/2026) `removerEscolaSemConvite` aceita qualquer `EscolaDoConvite`, inclusive a `pendente`,** que tem
      convite e conta e não seria apagada por inteiro. Estreitar o tipo ou conferir o `rowCount` do `delete`. Hoje só a
      `sem_convite` chega lá (uso único, no `afterEach` do `operacao-uso`); entra com a correção da limpeza do banco de teste
      (dono: Arquiteto; origem: mesma correção, `test-engineer` 2ª)
- [ ] **(e2e do Uso, 25/10/2026) Limpeza do banco de teste:** as escolas de convite (`semearEscolaDoConvite`) e as que a tela cria
      ficam no banco local a cada execução e empurram as de quem procura a primeira página por nome. Correção própria, que também
      leva o item do `removerEscolaSemConvite` acima (dono: Arquiteto; origem: mesma correção, `conformidade-reviewer`,
      `tenancy-guardian`, `privacy-guardian` e `infra-guardian` 1ª)

Saíram na retro da X7, com o motivo em `tasks/prd-harness/retro.md` ("Tirar do `TODO.md`"): o resto das recomendações da
revisão da spec (rodada 4), da 2.0, da 5.0, da 7.0, da 11.0, da 12.0 (o `catch` do `rev-list`), da 17.0, da 18.0 e da 19.0,
e os menores m2 e m5 da validação.

## Da X4 (telas do aluno e primeiro acesso), fora dela

Levados no fechamento da X4 (26/10/2026). Os menores das quatro rodadas estão em
`tasks/prd-telas-do-aluno-e-primeiro-acesso/validacao.md`, seção 4 de cada rodada; os já registrados acima (M5, a vitrine sem
tarefa "Para fazer"; M8, o nome de 60 caracteres no Eu; MN2, a fixture `MENSAGEM_FIXA`; MN3, a redação da frase do aviso) não se
repetem aqui.

- [ ] **(X4, validação, MN1) O roteiro da demonstração manda a coordenação a "Estrutura" e a "IA"**, lugares que não estão na
      navegação dela desde a X2: no 2.3 a 2.7 o lugar é **Escola** (abre na aba Turmas) e o "Alocação" do 2.7 vira "Acrescentar
      turma"; no 2.2 e no 9.1 o lugar é **Registros** (abre na aba IA). Correção de texto em `docs/roteiro-da-demonstracao.md` que
      confira cada passo da coordenação contra `e2e/roteiro-da-demonstracao.spec.ts`, **antes da próxima demonstração** (dono:
      Orquestrador; origem: validação, rodada 4, e `revisor-geral` da correção do roteiro, rec. 3)
- [ ] **(X4, validação, MN4) Gerar de novo o `apps/web/dist` antes de qualquer demonstração**: o que está lá ainda tem a frase
      antiga da mensagem fixa do Tutor. Vale como passo do roteiro, junto do MN1 (dono: Orquestrador; origem: `revisor-geral`,
      correção `2026-10-26-mensagem-fixa-avisa-o-professor`, 2ª)
- [ ] **(X4, validação, MN5) `docs/mvp-rapido.md:245-246` ainda diz que a mensagem fixa diz "seu professor" e espera o Joaquim**:
      a decisão foi tomada (26/10/2026, A). Basta uma nota apontando a correção `2026-10-26-mensagem-fixa-avisa-o-professor`
      (dono: quem tocar `docs/mvp-rapido.md`)
- [ ] **(X4, validação, M1) A região do aviso de privacidade fica baixa no computador** (`components/introducao/RegiaoQueRola.tsx`,
      passo 3 do aluno): mostra três das 17 frases e deixa uns 110 px vazios antes do "Continuar". Deixar a região ocupar a altura
      livre (dono: frontend, na próxima tarefa que mexer na introdução)
- [ ] **(X4, validação, M2) A 360 px o título da tarefa sai cortado com reticências** na lista do aluno (`components/ui/Linha.tsx`,
      `areas/aluno/Atividades.tsx`): usar `tituloEmDuasLinhas`, como em "Rever a introdução" (dono: frontend)
- [ ] **(X4, validação, M3) O papel aparece em minúsculo ("aluno") no rodapé da lateral** da casca da X1
      (`components/CascaDaEscola.tsx`) (dono: frontend, na casca)
- [ ] **(X4, validação, M6) `apps/web/src/areas/aluno/Eu.test.tsx:21`, `:317` e `:329` ainda falam do "cartão da turma"**, que saiu
      na correção do Eu: trocar por "a turma no cabeçalho" (dono: quem tocar `Eu.test.tsx`)
- [ ] **(X4, validação, M7 e M11) As leituras do "cabe em 1366 × 768" (RF20) fora da Tech Spec §12b**: a do Eu ("duas tarefas
      corrigidas, tamanho Padrão") está só na §9, e a da tarefa aberta (enunciado de uma a duas linhas, quatro questões, duas
      habilidades, tamanho Padrão) está só em `tasks/correcoes/2026-10-25-tarefa-aberta-cabe-em-1366.md`. Levar as duas à §12b,
      que é o que o Joaquim revê; e `tasks/correcoes/2026-10-25-eu-cabe-em-1366.md:40` cita a 9.3 de `docs/interface.md` onde a
      frase está na `:603` (dono: Arquiteto)
- [ ] **(X4, validação, M9) A tarefa aberta rola de 36 a 71 px a 1024 × 768 e a 800 × 768** (`areas/aluno/Atividade.tsx:239`):
      "Anterior" e "Próxima" quebram para uma segunda linha. Nada fica coberto e o RF20 só pede 1366, mas o Eu e o Início cabem a
      1024. Pôr os dois em `compacto` a partir de 1024, ou o ponto de parada numa linha abaixo de "Enviar" (dono: frontend)
- [ ] **(X4, validação, M10) A 360 px a região de status vazia (`min-h-6`) da tarefa aberta** abre um vão de ~50 px entre a última
      alternativa e "Pedir ajuda ao Tutor nesta questão" (`Atividade.tsx:208-227`); só visual (dono: frontend)
- [ ] **(X4, validação, M12) Recomendações da correção `2026-10-25-tarefa-aberta-cabe-em-1366`**: (1) degradê ou sombra no pé da
      lista que rola, para mostrar que há mais questões (`frontend-reviewer`, 1ª); (2) quebrar em duas a linha do comentário acima
      de `listaRola` (`Atividade.tsx:303`, `frontend-reviewer`, 2ª); (3) prender o localizador de `e2e/aluno-atividade.spec.ts:656`
      à seção "Questão por questão", para um segundo `ol` no resumo não mudar o elemento medido (`test-engineer`, 2ª). E a
      contradição "respondeu 0 de 4" com "acertou 3 de 4" aparece também na foto da corrigida real: ver o item "(X4, 6.0) O dado
      da vitrine cheia se contradiz", acima (dono: quem tocar `Atividade.tsx` ou o resumo do resultado)
- [ ] **(X4, correção `2026-10-25-inicio-cabe-em-1366`) Duas recomendações do `test-engineer` (2ª)**: (1) em
      `e2e/aluno-inicio.spec.ts:118-119`, o limite `<= ALVO_DE_TOQUE_PRINCIPAL_PX + 1` não prova "numa linha só" (o link mede 44 px
      também com duas linhas de 18 px): contar as linhas do texto do link pelos retângulos de um `Range`; (2)
      `tasks/correcoes/2026-10-25-inicio-cabe-em-1366.md:26` cita o nome antigo do caso ("a 360 px…") e não fala do caso novo
      (dono: quem tocar `e2e/aluno-inicio.spec.ts`)
- [ ] **(X4, correção `2026-10-25-montar-arquivo-renova-validade`) Janela de corrida no arquivo do titular** entre a guarda
      (`montar-arquivo.ts:53`) e a gravação do objeto (`:69`): se a eliminação do titular apaga o objeto nesse intervalo, o job o
      grava de novo. Conferir de novo dentro da transação, ou o expurgo varrer objetos sob `titular/<escola>/` sem linha. Janela de
      segundos, e já existia antes (dono: Arquiteto; origem: `privacy-guardian`, 1ª)
- [ ] **(X4, mesma correção) Registrar o caso sem guarda do arquivo do titular** (pedido `concluido` cujo arquivo foi montado e
      apagado junto com a linha, reentregue depois de 7 dias) no mapa de retenção de `docs/lgpd.md` e como risco conhecido no
      runbook (dono: Arquiteto; origem: `privacy-guardian` e `infra-guardian`, 1ª)
- [ ] **(X4, mesma correção) Fechar o caso sem guarda com um marcador no pedido** (por exemplo `arquivo_montado_em`), gravado na
      mesma transação. Pede coluna e migration (dono: Arquiteto; origem: `test-engineer`, 1ª)
- [ ] **(X4, Implementador 2) O `-t` do Vitest lê parênteses do nome do teste como regex**: a mutação que filtra por nome com
      parênteses fica "verde" sem rodar caso nenhum. Escapar o nome em `tools/processo/` onde a mutação monta o `-t`, ou exigir
      ao menos um caso rodado (dono: Arquiteto)
- [x] **(X4, validação, MN7) Revisor que roda `npx` de pacote fora do projeto baixa e executa código de terceiros** (feito em 26/10/2026, correção `2026-10-26-npx-sem-instalar`, `e79db867`): na correção
      `2026-10-26-areas-entrar-estoura-o-prazo`, o `tenancy-guardian` rodou `npx biome format`, e o `npx` baixou do npm o pacote
      `biome` 0.3.3, sem relação com o projeto, e o executou no checkout da linha 1 (a árvore não mudou). Os agentes revisores
      (`.claude/agents/*.md`, com `Bash`) só usam `npx` em pacote do `package-lock.json`, e com `--no-install` (dono: Arquiteto, na
      retro da X4; origem: validação, rodada 5). **Retro da X4 (M3, aceita em 26/10/2026), correção própria, a primeira a abrir:**
      `.claude/settings.json` com `"env": { "npm_config_yes": "false" }` (o hook recusa o arquivo fora de tarefa ou correção);
      testado na retro: `npx cowsay` sai com "npx canceled due to missing packages and no YES option" sem baixar nada, e `npx
      playwright` e `npx vitest`, do `package-lock.json`, rodam. O `npx skills update -p` pelo Claude passa a pedir `--yes` (dono:
      Orquestrador; guardiões: `infra-guardian`, `revisor-geral`)
- [ ] **(X4, MN7, correção `2026-10-26-npx-sem-instalar`) O `npm_config_yes=false` vale só para a sessão do Claude Code**: o `env` do
      `.claude/settings.json` não chega à esteira nem à VPS de produção. Hoje nada quebra (a esteira roda `npx vitest`, que está no
      `package-lock.json`); se a esteira ou um script passar a rodar `npx` de pacote de fora, decidir se ele leva a mesma barreira
      (dono: Arquiteto; origem: `infra-guardian`, 1ª rodada)
- [ ] **(X4, MN7, correção `2026-10-26-npx-sem-instalar`) Dois textos ainda mandam rodar `npx skills update -p` sem `--yes`**:
      `.claude/skills/seguir/time.md:35` e `docs/skills-de-terceiros.md`; com a barreira, o comando cancela sem o `--yes` (dono:
      Orquestrador; origem: `revisor-geral`, 1ª rodada)
- [ ] **(X4, MN7, correção `2026-10-26-npx-sem-instalar`) Conferir a cada atualização do Claude Code que o `env` do `settings.json` chega
      ao Bash da sessão e dos subagentes**: rodar `npx cowsay oi` numa sessão de verdade e ver "npx canceled due to missing packages and
      no YES option"; o teste novo prova o `npx` com o `env` do arquivo, não a entrega dele (dono: Arquiteto; origem: `test-engineer` e
      `privacy-guardian`, 1ª rodada)
- [ ] **(X4, MN7, correção `2026-10-26-npx-sem-instalar`) Os agentes revisores ainda pedem `--no-install` no texto**:
      `.claude/agents/*.md` dizem para usar `npx` só com `--no-install`; alinhar com a barreira nova, que já cancela o que não está no
      `package-lock.json` (dono: Arquiteto; origem: `privacy-guardian`, 1ª rodada)
- [ ] **(X4, correção `2026-10-26-areas-entrar-estoura-o-prazo`) Os outros 104 `page.goto('/entrar')` do e2e seguem expostos à trava
      da primeira carga sob a rede emulada** (2ª ocorrência; a 1ª foi `2026-10-17-casca-carregando-estoura-o-goto`). Na 3ª, o
      conserto sobe ao harness (`profiles.ts`), em vez de caso a caso (dono: Orquestrador, que vigia a esteira; Arquiteto, na retro).
      **Retro da X4 (M4):** sem esperar a 3ª; entra na correção em lote "primeira carga do e2e", parte (a), no item do censo abaixo
- [ ] **(X4, validação, MN10) A vitrine cheia mostra uma lista de Física com habilidades de Química** no Eu do aluno ("Cinemática:
      lista sintética" com QUI.EM.05 e QUI.EM.06): `e2e/support/governanca.ts:179-182` semeia o lote de `fisica` com
      `HABILIDADE_MASSA` e `HABILIDADE_LIMITANTE`. Pôr uma habilidade de Física no lote de Cinemática (dono: quem tocar a fixture da
      governança)
- [x] **(X4, validação, MN11) Revisores de correção só de teste registraram de 13 a 38 s cada um** nas duas últimas correções da X4,
      com achados que mostram leitura do diff: ver na retro se a revisão está na medida certa ou só rápida (dono: Arquiteto, na
      retro da X4). **Retro da X4:** sem mudança; o diff vai no prompt, a correção de um arquivo só de teste não pede abrir nada,
      e os achados citam linha e nome (mediana de 26 s por rodada nas correções de 25 e 26/10, 47 s nas tarefas)
- [ ] **(X4, retro, M2) O portão puxa os specs de jornada** (aceita em 26/10/2026; código de processo, correção própria):
      `tools/processo/portao.ts` (`alvosDoPortao`), diff em `apps/web/src/areas/<papel>/` ou `apps/web/src/components/` põe nos
      alvos `e2e/casca.spec.ts`, `e2e/escola-montada.spec.ts` e o de jornada do papel (`aluno-fluxo.spec.ts` para o aluno), com a linha
      `▶ e2e/<arquivo> entra nos alvos: jornada`, sem cobrança de duração; teste e bloco de mutação. Na X4, o W12, o Tutor pausado e
      o W1 caíram só na esteira; até lá vale o parágrafo novo do `executar-task` (P4). Custo: 3 a 5 min de portão por tarefa de tela
      (dono: Orquestrador, numa linha ociosa antes da próxima spec de tela)
- [ ] **(X4, retro) `casosAlterados` conta como do caso tudo até o `test(` seguinte** (`tools/ci/duracao-do-e2e.ts`): um `for` solto
      entre dois casos puxa o vizinho para a medida, e a correção `2026-10-26-tres-casos-do-e2e-perto-do-prazo` teve de usar
      `voltas.forEach((volta) => test(…))` em vez do `for (const … of …)` do projeto. O caso termina na linha que fecha o `test(` dele, na
      indentação dele (MN6; `revisor-geral`, 1ª; dono: quem tocar o portão da duração)
- [ ] **(X4, retro) O push da branch da spec no pouso roda a esteira no mesmo commit que a da `develop`**: `40365404286` vermelha
      (seis casos do celular a 30–32 s) e `40365440626` verde, as duas em `83f1c6d8`, e ninguém lê a primeira. Se voltar a confundir,
      o pouso não empurra a spec (dono: Orquestrador)
- [ ] **(F6e, censo do fechamento, 05/12/2026) 8 casos de fora da spec acima de 2/3 do prazo** na execução 47518764227 (`2ccb1ad`), dívida da develop,
      nenhum em arquivo de e2e da F6e. **Acima de 90%:** `alocacao.spec.ts:85` no celular, 81,5 s de 90 (91%; 71,1 no chromebook), é o primeiro a encurtar
      ou dividir. Os outros: `escola-e-vinculos.spec.ts:211` (24,9 e 22,7 s de 30) e `:271` (21,2), `titulo-da-tela.spec.ts:138` (22,0 e 21,6) e
      `tokens.spec.ts:215` (21,1, celular) (dono: Orquestrador)
- [ ] **(F2, censo do fechamento, 06/11/2026) 9 casos de fora da spec entre 2/3 e 90% do prazo** na execução 42222849837 (`19f8e2c`), dívida da develop,
      já cobertos pelos grupos do item abaixo, nenhum acima de 90%: `alocacao.spec.ts:85` (77,3 e 76,1 s de 90), `mfa.spec.ts:14` (24,8 e 22,6 de 30),
      `escola-e-vinculos.spec.ts:211` (24,4 e 21,6) e `:271` (21,4), `operacao.spec.ts:45` (22,6 e 21,1) e `:125` (64,5 e 63,6 de 90), `convite.spec.ts:154`
      (22,2 e 21,8), `titulo-da-tela.spec.ts:138` (21,6) e `components-ai.spec.ts:205` (20,5). Os quatro da spec viraram a correção
      `2026-11-06-e2e-perto-do-prazo-da-f2` (dono: Orquestrador)
- [ ] **(F2b, censo do fechamento, 07/11/2026) 11 casos de fora da spec entre 2/3 e 90% do prazo** na execução 42342337210 (`1ff830c`), dívida da develop,
      os mesmos do item da F2 acima, nenhum acima de 90% e nenhum em arquivo de e2e da F2b: `alocacao.spec.ts:85` (77,8 e 70,5 s de 90), `mfa.spec.ts:14`
      (24,9 e 23,6 de 30), `escola-e-vinculos.spec.ts:211` (24,0 e 21,6) e `:271` (20,3), `operacao.spec.ts:45` (21,6) e `:125` (62,2 de 90),
      `titulo-da-tela.spec.ts:138` (21,4) e `convite.spec.ts:154` (20,2) (dono: Orquestrador)
- [ ] **(F6b, censo do fechamento, 01/12/2026) 7 casos de fora da spec entre 2/3 e 90% do prazo** na execução 46538835435 (`a58d663`), dívida da develop,
      os mesmos dos itens da F2 e da F2b acima, nenhum acima de 90% e nenhum em arquivo de e2e da F6b: `escola-e-vinculos.spec.ts:211` (26,5 e 22,7 s de 30)
      e `:271` (22,0), `alocacao.spec.ts:85` (74,2 e 68,7 de 90), `estrutura.spec.ts:586` (20,3) e `titulo-da-tela.spec.ts:138` (20,3). O `escola-e-vinculos:211`
      no celular está a 88% do prazo e é o primeiro (dono: Orquestrador)
- [ ] **(X4, censo do e2e) 36 casos entre 2/3 e 90% do prazo, de antes da X4** (dívida da develop, decisão A do Joaquim em
      26/10/2026; detalhe em `.processo/ordens/diagnostico-censo.md` do andar da X4, §3), em três correções sem arquivo em duas:
      (1) **material**: `e2e/material.spec.ts`, 10 casos; (2) **entrada e sessão**: `convite`, `entrar`, `inatividade`, `areas`,
      `mfa`, `escola-e-vinculos`, `titulo-da-tela` (13 casos); (3) **coordenação e galeria**: `privacidade`, `analista`,
      `governanca` e os 4 `pecas-*`, mais os cinco de 90 s (`alocacao`, `estrutura`, `professores`, `lista-da-turma`, `operacao`),
      16 casos. As `pecas-*` do celular pedem conferir em lote, como na correção `2026-10-16-galeria-da-onca-estoura-o-prazo`
      (dono: Orquestrador, uma correção por linha ociosa, antes da próxima spec que pese no e2e). Os três de `areas.spec.ts` que a
      validação mediu na máquina (`:696`, `:275`, `:572`, MN8 da rodada 5) já estão entre eles. **Primeiro a corrigir:** `e2e/privacidade.spec.ts:253` [celular] ("a segunda pessoa na mesma aba não vê a
      retenção da anterior", grupo 3), que oscila de 24,5 a 27,5 s de 30 e passou de 90% no censo do fechamento da X4
      (`40356513591`); o Joaquim escolheu pousar e levá-lo para cá (26/10/2026, opção A).
      **Retro da X4 (M4, aceita em 26/10/2026): uma correção só, "primeira carga do e2e", antes da X8** (que toca muitos e2e no
      rename), em três partes: (a) a investigação da trava do `goto('/entrar')` (item acima): laço de contextos novos que só fazem
      `goto` sob o perfil, com e sem `Network.emulateNetworkConditions`, em `e2e/support/profiles.ts`; (b) a receita das três
      correções da X4 (`tres-casos`, `areas-entrar`, `material-sem-licenca`: entrada pela API e a primeira tela esperada dentro de
      `carregarSemRedeLenta`) num ajudante de `e2e/support/`, com o nome dizendo o que ele não mede; (c) os casos deste item, por
      grupo, o `privacidade:253` primeiro, mais os seis do `celular` que passaram de 30 s no push do pouso da X4 (`40365404286`, no
      mesmo `83f1c6d8` que ficou verde na `develop`): `pecas-sobrepor:180`, `pecas-galeria:16`, `pecas-ia:173`, `pecas-ia:443` (claro
      e escuro) e `coordenacao-introducao:201`, este da X4 (dono: Orquestrador)
      **Feito em 29/10/2026** (correção `2026-10-29-primeira-carga-do-e2e`): (a) a trava do `goto('/entrar')` **não se reproduz**: 1.200
      cargas novas, 0 travadas, e a rede emulada custa 2,8 a 3,5 s fixos por primeira carga; não entra nova tentativa no `profiles.ts`
      (esconderia a trava); (b) `abrirPelaApiSemMedirAPrimeiraCarga` (`mfa.ts`) e `entrarPelaApiSemMedirAPrimeiraCarga`
      (`casca.ts`), usados por `material`, `privacidade`, `coordenacao-introducao`, `analista`, `governanca` e cinco casos do professor;
      (c) `privacidade:253` e `:430`, os seis da galeria (`pecas-galeria:16`, `pecas-sobrepor:180`, `:39`, `pecas-ia:173`, `:443`,
      `pecas-botoes:95`, `pecas-superficies:26`, divididos ou medidos numa ida só ao navegador) e o `coordenacao-introducao:201`. **Sobra, do
      censo da esteira `40880199949`** (a lista está na correção, "Recomendações sem aplicar"): o grupo "entrada e sessão" em que a própria entrada
      é o assunto (`convite:154`, `mfa:14` e `:151`, `escola-e-vinculos:211` e `:271`, `troca-de-escola:211`, `casca:386`,
      `pedidos-do-titular:338`, `tokens:215`, `operacao:45`, `areas:275` e `:479`), os seis de 90 s (`alocacao:85`, `professores:249`, `operacao:125`, `estrutura:314`,
      `lista-da-turma:214` e `:519`) `pecas-sobrepor:504` e `pecas-ia:261`. O ajudante `entrarPelaApiComSegundoFator` de dentro de `privacidade.spec.ts` é cópia do de `mfa.ts` e serve ao caso que prova só o endereço (dono: quem tocar `privacidade.spec.ts`). O runner leva uns **três** vezes a máquina nos casos de CPU ×4 (galeria), e não o
      dobro que `tools/ci/duracao-do-e2e.ts` supõe (dono: Orquestrador, uma correção por linha ociosa)

## Da correção 2026-10-28-onca-do-mockup (a onça do mockup), fora dela

- [ ] Medir no Chromebook de referência (D51), na validação, se a rolagem da conversa do Tutor segue fluida com o avatar novo
      (infra-guardian, rodada 1); o avatar do mockup só se mede com tela real
- [ ] O "colégio sintético da vitrine" aparece com id nas fotos da coordenação (`tools/vitrine/`): conferir que o seed não vaza
      id (frontend-reviewer, rodada 1)
- [ ] Da correção `2026-10-28-onca-do-mockup-v2`: se aparecer um segundo export "só para os testes" no código de produção, criar a guarda
      que reprove o uso fora de `*.test.*` (hoje só `esquecerQueAcenou`, em `movimento-da-onca.ts`)
- [x] *(feito em 30/10/2026 no `docs/interface.md` 9.7, que diz "desde que a página abriu" e onde a marca fica; o `mockup.md` da X1 é registro e não se edita)* ~~Da correção `2026-10-28-onca-do-mockup-v2`: `tasks/prd-pele-e-casca/mockup.md:1369` e `docs/interface.md:1154` ainda descrevem o aceno
      pela chave do `sessionStorage` ou sem dizer que "sessão" é a página aberta; o Arquiteto ajusta na próxima passagem por `docs/interface.md`~~
- [ ] Da correção `2026-10-28-onca-do-mockup-v2`: congelar a mão de cada pose (`maoD`, punho ou creme, e o `cy` 212 em acenando e apontando) em
      `fidelidade-ao-mockup.test.tsx`, junto da fidelidade da onça
- [ ] e2e com "reduzir movimento" no passo `pensando` da introdução do aluno (test-engineer, rodada 1); o da árvore da
      comemoração entrou na correção
- [x] *(feito em 30/10/2026: a 9.5 e o bloco da 9.10 não têm mais `t-salto`, `t-barra` nem `curva-quique`, que o `estilos.css` já não tinha; a 9.7 não fala mais em movimento próprio)* ~~Da rodada 2 da onça: `docs/interface.md` (tabela da 9.5) ainda diz que a comemoração usa o `t-salto` (600 ms, `curva-quique`), e o
      salto que ficou é o `onca-comemorar` (500 ms, `ease-out`); nenhum CSS de `apps/web/src` usa o token: alinhar a linha ou tirar
      `--t-salto` do `index.css`. E a linha da 9.7 que ainda fala em "movimento próprio do conformidade-reviewer" na `Comemoracao`
      `--t-salto` do `estilos.css`. E a linha da 9.7 que ainda fala em "movimento próprio do conformidade-reviewer" na `Comemoracao`~~
- [ ] Da rodada 2 da onça, só de arrumação: `estilos.test.ts` (caso "nenhum CSS de `apps/web/src`… tem laço") faz uma segunda busca
      recursiva de pasta, e o arquivo já tem uma; `Introducao.test.tsx` ("a onça não se mexe: nenhum temporizador entre um passo e
      outro") pede nome revisto; o comentário da prop `animada` em `Onca.tsx` virou uma linha só, longa; os 30 s do caso "nenhuma
      pose agenda temporizador" são arbitrários (basta a contagem antes de avançar o relógio); `Comemoracao.test.tsx` deve dizer
      que um invólucro novo com outra animação só o e2e da árvore pega; `rostoConfere` (`Onca.test.tsx`) lê o rosto num `div`, e
      embrulhar num `<svg>` evita falhar pelo motivo errado
- [x] *(feito na correção `2026-10-28-onca-do-mockup-v4`, `befdc575`: o vazio com a onça usa o `tracejado` e fica centralizado, como no mockup)*
      Da correção `2026-10-28-onca-do-mockup-v3`: `EstadoVazio.tsx` (comentário da prop `ilustracao`) e `estados.test.tsx` dizem que no vazio padrão a
      onça fica "à esquerda", e a tela a mostra centralizada sobre texto à esquerda (a `figure` da `Onca` é `items-center`): alinhar a onça à
      esquerda (muda o que se vê) ou corrigir o comentário e o teste. É a mesma decisão do ramo `tracejado` de `TopoDoVazio`, que nenhuma tela chama
      com ilustração e que só `estados.test.tsx` prova (frontend-reviewer, revisor-geral e conformidade-reviewer, rodadas 1 e 2)
- [ ] Da correção `2026-10-28-onca-do-mockup-v3`: o comentário de `Onca.tsx` (cabeçalho do tipo `Pose`) e o de `Onca.test.tsx` dizem que a `dormindo`
      "ainda não tem lugar no produto"; a 9.7 diz "não entra". Escrever igual, para ninguém ler "ainda" como convite (privacy-guardian e
      conformidade-reviewer, rodada 2)
- [ ] Da correção `2026-10-28-onca-do-mockup-v3`: em `Onca.test.tsx`, conferir que o `<g data-parte="movimento">` das linhas do aceno não tem classe
      (`getAttribute('class')` nulo), e em `Criados.test.tsx` que a onça do vazio mede 120 (test-engineer, rodada 2)
- [ ] Da correção `2026-10-28-onca-do-mockup-v4`: exigir no tipo de `EstadoVazio` que quem passa `ilustracao` passe também
      `variante="tracejado"` (test-engineer e conformidade-reviewer, rodada 1 da v4)
- [ ] Da validação da onça, rodada 3 (m1 e m2): em `EstadoVazio.tsx`, o `justify-center` do `TopoDoVazio` (`:33`) e o da linha do botão (`:56`)
      não fazem nada no `tracejado` (quem centraliza é o `items-center` da caixa); e `e2e/professor-criados.spec.ts:82` mede a onça, o título e o
      botão, mas não o centro de cada linha da descrição (por `Range`)
- [x] *(saiu: D80 revista em 30/10/2026, o mockup é referência)* ~~Da validação da onça, rodadas 2 e 3 (m5): o mockup usa `pensando` em dois passos da introdução do professor e `acolhendo` na da
      coordenação. A `acolhendo` não entra (D80, item 3); o `pensando` na introdução do professor pede parecer do conformidade-reviewer, se o
      Joaquim quiser~~
- [ ] Da correção da onça: o push de um commit só de documento na branch cancela a esteira do commit de código anterior (cancelou três vezes em
      28/10). Fazer o commit de documento depois da esteira, ou a esteira não cancelar quando o commit novo não muda código (dono: Orquestrador)

## Da correção 2026-10-29-contorno-do-campo-de-conversa (o anel de foco da caixa de pedido), fora dela

- [ ] Da correção `2026-10-29-contorno-do-campo-de-conversa`: uma asserção em `apps/web/src/estilos.test.ts` (ou o `outline-style` calculado do
      `textarea` focado, no e2e) de que o `:focus-visible` global fica em `@layer base`; se sair da camada, o `outline-none` da `CaixaPedido` perde e o
      anel duplo volta com o teste de classes verde (test-engineer, rodada 1)
- [ ] Da correção `2026-10-29-contorno-do-campo-de-conversa`: ajustar o comentário de `apps/web/src/index.css:337-338` ("nenhuma peça apaga o contorno")
      para "nenhuma peça apaga o contorno sem dar o anel a quem a contém"; e acrescentar a `CaixaPedido` às peças com anel por `focus-within` em
      `docs/interface.md` (test-engineer e frontend-reviewer, rodada 1)
- [ ] Da correção `2026-10-29-contorno-do-campo-de-conversa`: na variante `completa`, ao focar por Tab o seletor de turma ou o enviar, aparecem dois
      anéis (o da moldura e o do controle). Se o Joaquim achar feio na validação, é correção própria, com foto do foco por Tab (test-engineer)
- [ ] Da correção `2026-10-29-contorno-do-campo-de-conversa`: no tema escuro, o anel da `CaixaPedido` fica sempre em `foco`; sobre `.bg-noite` ele daria
      1,99:1. Hoje a caixa só aparece sobre `bg-fundo` e `bg-superficie`; entra na tarefa que puser a caixa sobre `bg-noite` (frontend-reviewer)

## Da X8 (nomes de mercado), tarefa 1.0, fora dela

- [ ] Da tarefa 1.0 da X8: o `travas.md` dizer que a guarda de escopo (`tools/guardas/escopo-dos-repositories.ts`) não varre `tools/`
      (tenancy-guardian, rodada 1, 30/10/2026)
- [ ] Da tarefa 1.0 da X8: em `tools/renomear/aplicar.test.ts`, no caso "quem contorna é acusado", a asserção
      `` `| ${Object.keys(arquivos)[0] ?? ''} | ` `` passaria com string vazia; escrever o nome do arquivo por extenso na tabela dos casos. Hoje toda forma tem
      arquivo, por isso não segura a tarefa (test-engineer, rodada 2, 30/10/2026)

## Da correção 2026-10-30-introducao-da-coordenacao-no-celular, fora dela

- [ ] Da correção `2026-10-30-introducao-da-coordenacao-no-celular`: não há foto da gaveta aberta no celular, porque o clique da vitrine
      (`tools/vitrine/foto.ts`) roda só a 1366 px; quando ele aceitar clique na largura do celular, tirar essa foto (conformidade-reviewer, rodada 1)
- [ ] Da correção `2026-10-30-introducao-da-coordenacao-no-celular`: um caso curto em `apps/web/src/components/CascaDaEscola.test.tsx`, igual ao de "de A por ninguém e de
      ninguém para B" mas liberando A de novo, que fixe que a mesma pessoa voltando depois do `undefined` não fecha a gaveta (test-engineer, rodada 2)

## Da X8 (nomes de mercado), tarefa 2.0, fora dela

- [ ] Da tarefa 2.0 da X8: em `tools/renomear/conferir.test.ts`, o caso "o mapa que não existe lança" usa `/ENOENT.*mapas\/9\.json/`, que depende do texto do
      erro do Node; exigir só o caminho do mapa na mensagem (test-engineer, rodada 2, 30/10/2026)
- [ ] Da tarefa 2.0 da X8: `tools/renomear/restos.test.ts`, o caso da árvore real com `timeout: 180_000`, muito acima do tempo real (3,2 s); baixar para
      cerca de 30 s na primeira onda que popular `tools/renomear/mapas/`, quando existir o tempo da varredura com mapas aplicados (infra-guardian, rodada 1)
- [ ] Da tarefa 2.0 da X8: `tools/renomear/conferir.ts:45`, o `maxBuffer` de 1 GiB no `execFileSync('git', …)` é folgado; o limite certo depende do
      tamanho da foto do repositório real (infra-guardian, rodada 1)
- [ ] Da tarefa 2.0 da X8, para o Arquiteto antes da primeira onda: dizer no procedimento de onda do `tasks.md` que a tarefa que renomear `Nota`, `lancadaPor`,
      `Correcao` ou teste citado em `Checagem:` da regra 70 atualiza no mesmo commit a regra 70 e `docs/regulacao.md` (conformidade-reviewer, rodada 1)
- [ ] Da tarefa 2.0 da X8, para o Arquiteto: pôr no `casos.md` as duas fontes a mais que a lista do §5 (`ARQUIVOS_DE_TESTE` e os `workspaces` do
      `package.json`) (revisor-geral, rodada 1)
- [ ] Da tarefa 2.0 da X8: `PADRAO` de `tools/processo/guardioes-por-caminho.ts:37` não é exportado e a trava não o confere; fica para quando alguém mexer
      nesse arquivo (revisor-geral, rodada 1)
- [ ] Da tarefa 2.0 da X8: `tools/guardas/filtros-casam.test.ts` reimplementa `arquivosDoRepositorio()` de `guardas.test.ts`; mover a função para um módulo
      comum (revisor-geral, rodada 1)
- [ ] Da tarefa 2.0 da X8: sem mapa na pasta, o `restos` mostra "o reaplicar não tem o que aplicar" (vem de `lerTodosOsMapas`, `reaplicar.ts`); trocar por
      mensagem neutra, com o teste do `reaplicar` junto (revisor-geral, rodada 1)
- [ ] Da tarefa 2.0 da X8, na primeira onda que renomear um símbolo exportado por dois pacotes: `conferir.ts` troca o nome exportado só pelo `de` e ignora o
      `arquivo` da entrada; dá vermelho falso se dois pacotes exportam o mesmo nome e só um é renomeado (revisor-geral, rodada 1)

- [ ] Da correção `2026-10-31-restos-nao-segue-o-move` (X8), se a esteira passar a arquivar a saída do `restos`: o docblock de `tools/renomear/restos.ts` (linhas 24 e 25) é a
      única barreira de dado pessoal nela; trocar a premissa escrita por uma guarda que rode (privacy-guardian, rodada 1)


## Da X8 (nomes de mercado), tarefa 4.0, fora dela

- [ ] Da tarefa 4.0 da X8, para o Arquiteto antes da 5.0: o mapa aponta para a linha do `travas.md` (`travas.md:N`), e a linha anda a cada edição do anexo (a 4.0
      levou +1 em todas); e nas `ocorrencias` com `fica` o campo `linha` aponta para o símbolo no inventário e não para o motivo, e as de `migrar` não levam o
      motivo, porque o formato só tem `trecho` (revisor-geral, rodada 1; conformidade-reviewer, rodada 2)
- [ ] Da tarefa 4.0 da X8: títulos de `it` e `describe` com `@SemEscopo`, `RegistroDeAuditoria` e `type Banco` (`architecture.test.ts` 178, 179, 316, 415, 512, 1342,
      1348, 346, 428, 527; `porta-unica.test.ts` 69 e 129; `logger.test.ts` e `guardas.test.ts`) e `camadas.cjs:148` e `:162`: o `conferir` compara pelo título, e o RF7 pede os
      mesmos casos; trocar na onda que libera os títulos (conformidade-reviewer, rodada 1; revisor-geral, rodada 2)
- [ ] Da tarefa 4.0 da X8: a mensagem `@SemEscopo exige justificativa escrita` (`sem-escopo.decorator.ts:18`) e o `toThrow` de `sem-escopo.decorator.test.ts:17-18`; a mensagem
      `rota sem @Permite, @RotaAnonima nem marcador da operação` (`conferencia-das-permissoes.ts:67`) com os títulos de `permissao-boot-check.test.ts` (67, 75, 82); e os
      motivos de `REPOSITORIES_SEM_ESCOPO` (`escopo-dos-repositories.ts`, 80 a 100), que ainda citam `exigirEscolaDoContexto`, `contextoAtual()` e `escopoDoJobNoContexto`.
      Mudam texto que um teste lê: trocar a mensagem e o teste juntos (tenancy-guardian e privacy-guardian, rodada 1; llm-integrator, rodada 2)
- [ ] Da tarefa 4.0 da X8: `carga-login.ts`, `carga-sala.ts` e `ensaio-alertas.ts` carregam o `dist` do core: rodar `npm run build` antes do próximo ensaio de carga e de
      alertas (infra-guardian, rodadas 1 e 2)
- [ ] Da tarefa 4.0 da X8: `infra/scripts/expurgo-da-carga.ts:85`, `PRIORIDADE_DO_LOTE = 3` é cópia de `QUEUE_PRIORITY`; já existia antes da onda (infra-guardian, rodada 1)
- [ ] Da tarefa 4.0 da X8: em `tools/processo/harness/revisores.test.ts`, o comentário do topo (linha 7) ficou bem mais longo que as linhas vizinhas; quebrar na mesma largura
      (revisor-geral, rodada 2)

## Da correção 2026-10-30-gaveta-aberta-na-alocacao, fora dela

- [ ] Da correção `2026-10-30-gaveta-aberta-na-alocacao`: `esperarASessaoNaBarraDoTopo` (`e2e/support/casca.ts`) acha o nome da escola por
      `getByRole('banner').locator('p').first()`, posicional; dar ao nome da escola em `apps/web/src/components/CascaDaEscola.tsx` um alvo próprio (`data-testid` ou
      nome acessível) e trocar o seletor (infra-guardian, privacy-guardian, frontend-reviewer e test-engineer, rodada 1)

## Da correção 2026-10-30-aplicar-perde-simbolos-e-troca-js-por-ts, fora dela

- [ ] Da correção `2026-10-30-aplicar-perde-simbolos-e-troca-js-por-ts`, **para a primeira onda da X8 que mover arquivo de `apps/web`**: o import deixou de ser
      do serviço de linguagem e passou à conta de caminho (`reescreverRelativos`, correção `2026-10-31-aplicar-lento-com-dependentes`), que conserva a extensão que
      o import já tinha (`.js` continua `.js`, `.ts` continua `.ts`). Falta um caso de move com o import sem extensão (`from './x'`, 1988 em `apps/web/src`) e com o
      `.tsx` importado como `./C.js` (`jsx: react-jsx`). Nenhum `tsconfig*.json` do repositório tem entrada terminando em `.js`, então o move por `include`/`files`
      fica sem caso até lá (revisor-geral e test-engineer, rodadas 1 e 2 da correção de origem; revisor-geral, rodada 1 da `aplicar-lento-com-dependentes`)
- [ ] Da correção `2026-10-30-aplicar-perde-simbolos-e-troca-js-por-ts`: recusa explícita em `aplicarSimbolosEMovimentos` (`tools/renomear/aplicar.ts`) quando
      `acharDeclaracoes` não acha nada na hora do rename ("a declaração de `de` sumiu depois dos renames anteriores"); hoje a conferência inicial
      (`existencias`) cobre o caso, mas a recusa tornaria o silêncio impossível (revisor-geral, rodada 1)

## Da correção 2026-10-31-aplicar-lento-com-dependentes, fora dela

- [ ] Da correção `2026-10-31-aplicar-lento-com-dependentes`: tirar o parâmetro `soMock` de `reescreverRelativos` (`tools/renomear/especificadores.ts`), o ramo dele e a
      frase do docblock, e corrigir os comentários das linhas 8 e 9; o `moverEntrada` já o chama sempre com `false`, e o `reaplicar` também. Correção própria,
      depois da 5.0, porque refaz a mutação 1 do documento (test-engineer e revisor-geral, rodada 1)
- [ ] Da correção `2026-10-31-aplicar-lento-com-dependentes`: o move de `index.*` isolado (`states/index.ts` → outro nome, com `from './estado'` apontando para a pasta)
      não é acompanhado pela conta de caminho e o serviço de linguagem acompanhava; decidir com o Arquiteto entre o `aplicar` recusar esse move e registrar o limite
      na §5 da Tech Spec da X8. Nenhum mapa faz esse move hoje (revisor-geral, rodada 1)
      O limite já está na §5 da Tech Spec (Arquiteto); o que resta é decidir a recusa, e ajustar nesta linha e no documento da correção o texto que ainda
      oferece o registro na §5 como alternativa (revisor-geral, rodada 2)
- [ ] Da correção `2026-10-31-aplicar-lento-com-dependentes`, `tools/renomear/projetos.test.ts`, para a próxima correção que o tocar: repetir
      `expect(projetos.length).toBeGreaterThan(0)` no caso da pasta e separar em dois `it` o caso do `include` por padrão, que faz dois moves
      (test-engineer e revisor-geral, rodada 2)
- [ ] Da correção `2026-10-31-conversa-sem-titulo-na-entrada`, `e2e/support/casca.ts` e `e2e/recarga-da-sessao.spec.ts`, para a próxima correção que os tocar:
      (1) um caso que prove o filtro `.and(page.locator(':not(main *)'))` sobre o `alert` de `esperarATelaDepoisDaRecarga` (apagado, os três casos seguem
      verdes; o efeito é só o texto do erro de diagnóstico); (2) subir os 300 ms do `setTimeout` do caso do `main` para uns 1000 ms, para dar folga à detecção
      da mutação do filtro do botão (test-engineer, rodada 2)

## Da correção 2026-10-31-introducao-pular-grava-a-data, fora dela

- [ ] Da correção `2026-10-31-introducao-pular-grava-a-data`: levar `ATRASO_DA_GRAVACAO_MS`, o trecho de `page.route` que atrasa a gravação e o `contarGravacoes`,
      hoje copiados nos specs de introdução do professor e da coordenação (e o `contarGravacoes` também no do aluno), para um ajudante em `e2e/support/`; fazer quando um
      spec de introdução voltar a ser tocado (revisor-geral e test-engineer, rodada 1)
- [ ] Da correção `2026-10-31-introducao-pular-grava-a-data`: caso de clique duplo no "Pular" com a resposta atrasada, provando uma gravação só no e2e; é cenário novo,
      e a data já é única por `coalesce(introducao_vista_em, now())` (`eu.repository.ts:51`) (infra-guardian, rodada 1)

## Da correção 2026-10-31-portao-conta-o-merge-como-o-git-hook, fora dela

- [ ] Da correção `2026-10-31-portao-conta-o-merge-como-o-git-hook`: `tools/processo/caducidade.ts` (`diferentesDoOutroLado`, perto da linha 210) é uma segunda cópia
      da regra do merge, sem `--cached` e sem `LIMITE_DE_LEITURA_DO_GIT`; trocá-la pelo `mergeEmCurso` exportado de `comando-git.ts` (hoje ele só é usado dentro do arquivo) muda o
      que caduca e pede os quatro guardiões do RF16 (revisor-geral e test-engineer, rodada 1). Junto: no teste "o conflito resolvido à mão num repository …" de `revisoes.test.ts`,
      o `expect(decisao).not.toMatch(/apps\/outro\.ts/)` só passa a provar `arquivosPreparados` quando a conta de `caducidade.ts` for a mesma, porque a lista de arquivos da decisão
      sai de `arquivosAlterados`; a asserção do `tenancy-guardian` é a que prova a correção hoje (test-engineer e tenancy-guardian, rodada 2)
- [ ] Da correção `2026-10-31-portao-conta-o-merge-como-o-git-hook`: caso de `git add -A` seguido do commit, com merge em curso, na camada do `PreToolUse`; esse caminho passa por
      `arquivosAlterados` (`caducidade.ts:228`), então entra junto com a duplicata acima (test-engineer, rodada 1)
- [ ] Da correção `2026-10-31-portao-conta-o-merge-como-o-git-hook`, para o Arquiteto e a retro da spec: a frase da `techspec.md:69` dizendo que o `PreToolUse` conta igual ao git hook,
      e o registro, nos "Limites declarados" (`techspec.md:110`), de que um arquivo só do outro lado do merge é tratado como já revisto (revisor-geral, privacy-guardian e tenancy-guardian, rodada 1)

## Da tarefa 12.0 de nomes-de-mercado (X8), fora dela

- [ ] Da tarefa 12.0, `tools/guardas/` e `tools/renomear/referencias.ts`, para a próxima tarefa ou correção que os tocar: (a) o comentário de
      `SEM_VARREDURA` dizer que a isenção dos dois arquivos da guarda é só do rename (privacy-guardian, rodada 1); (b) um segundo caso de escape em
      `excecoesSemAlvo`, com `(` ou `+`, para provar a classe de caracteres inteira (test-engineer, rodada 2); (c) quebrar a linha longa do cabeçalho de
      `regras-nome.mjs` (revisor-geral, rodada 2); (d) o caso `cada linha da gramática é exercida…` de `guardas.test.ts` usar `restoDoNome`, exportado,
      em vez de refazer o `casa` (test-engineer, rodada 1)

## Da correção 2026-11-02-mensagem-do-tutor-por-ano, fora dela

- [ ] Em `apps/api/src/ia/ia.int.test.ts`, para a próxima tarefa ou correção que tocar o arquivo: (a) um caso pela rota `GET /v1/execucoes/:id`, com execução
      forjada do ano em curso cujo `resultado.mensagemId` aponta para a mensagem de um ano anterior, exigindo 404 com o mesmo corpo dos outros casos de recusa; vale
      para o Tutor (`:959`) e para o Assistente (`:928`) (test-engineer, rodada 1); (b) o caso do Tutor depende de nenhum outro abrir 2025 na escola B, e os dados
      de 2025 ficam lá até o fim do `describe`: um ano exclusivo do caso, ou um ajudante que crie ou reaproveite o ano anterior (test-engineer e infra-guardian,
      rodada 1); (c) opcional: um caso em `apps/api/test/arquivo-do-titular.int.test.ts` provando que o arquivo do titular traz a mensagem do Tutor de um ano encerrado
      (privacy-guardian, rodada 1)
## Da correção 2026-10-30-tela-de-entrar (a pinta centrada da casca pública), fora dela

- [ ] Da correção `2026-10-30-tela-de-entrar`: teste de guarda do `lg:` da altura mínima da `CascaPublica` (`lg:min-h-[40rem]`). Trocar por
      `min-h-[40rem]` empilharia 640 px de painel no celular sem nenhum teste vermelho; o caso de 1023 e 360 px poderia exigir o painel empilhado
      baixo (uma quarta mutação). Junto, medir a rolagem vertical a 1024 × 500 (`scrollHeight >= 640`), que o comentário afirma e o caso não mede: a
      altura do painel hoje é provada só de forma indireta, pela pinta abaixo da marca (test-engineer, rodada 2)
- [ ] Da correção `2026-10-30-tela-de-entrar`: observação, só a reabrir se houver queixa. A 1024 × 500 o botão "Entrar" fica a poucos pixels da borda de
      baixo da janela, e quem não sabe que a página rola pode achar que o formulário termina ali; a saída seria `lg:min-h-[40rem]` valer só acima de uma
      altura de janela (frontend-reviewer, rodada 2)
- [ ] Da correção `2026-10-30-tela-de-entrar`: acompanhar o tempo do caso novo de `e2e/casca-publica.spec.ts` na esteira da `develop`, depois do pouso
      (3,6 a 4,1 s contra os 15 s do portão); se passar de 10 s, entra no lote de e2e perto do prazo (infra-guardian, rodadas 1 e 2)

## Da correção 2026-10-30-onca-na-entrada (a onça da marca na casca pública), fora dela

- [ ] Da correção `2026-10-30-onca-na-entrada`: `Cache-Control` longo e `immutable` para `assets/*-[hash].js` no servidor da web; o `infra/Caddyfile` não o define,
      e o pedaço da onça, como os outros, é baixado de novo na rede lenta da escola. Conferir primeiro de onde a web é servida (infra-guardian, rodada 1)
- [ ] Da correção `2026-10-30-onca-na-entrada`: registrar um evento sem dado pessoal quando o pedaço da onça não carrega (por exemplo `casca.onca.falhou`); depende de a web
      já ter um canal de erro do front, e criar um é trabalho próprio (infra-guardian, rodada 2)
- [ ] Da correção `2026-10-30-onca-na-entrada`: uma linha na AIA ou no dossiê de conformidade dizendo que a mascote da marca não é agente nem saída de IA;
      `docs/aia/` e `docs/conformidade-mec.md` (conformidade-reviewer, rodada 1)
- [ ] Da correção `2026-10-30-onca-na-entrada`: guarda que impeça um componente fora da casca de pôr `data-onca` na onça da marca; hoje só o `OncaDaMarca.test.tsx` prova a
      ausência, e a lista fechada de `avatar-so-nas-duas-pecas.test.ts` limita quem importa a peça (conformidade-reviewer, rodada 2)
- [ ] Da correção `2026-10-30-onca-na-entrada`: a D80 revista, em `docs/decisoes.md`, ainda descreve o painel da casca pública em `laranja-claro`; a foto do tema claro o
      devolveu a `papel` (11.3). Revisão de decisão se escreve pela skill `registrar-decisao` (revisor-geral, rodada 1)
- [ ] Da correção `2026-10-30-onca-na-entrada`: `docs/interface.md` (por volta da linha 1172) ainda diz "na primeira vez desde que a página abriu"; remeter ao parágrafo da onça da marca
      na 9.7, que separa o aceno da marca do do agente. Entra na próxima revisão da 9.7 (revisor-geral, rodada 2)
- [ ] Da correção `2026-10-30-onca-na-entrada`: levar à retro o ponto cego do `mutacoes.ts --faltando`: os `.ts` da raiz de `apps/web/` (`chunk-names.ts`) ficam fora da
      varredura de linha nova com condição, e a cláusula nova de lá só ganhou bloco porque o revisor a viu (test-engineer, rodada 1)
- [ ] Da correção `2026-10-30-onca-na-entrada`: e2e com `page.route('**/assets/pecas-*OncaDaMarca*.js', (r) => r.abort())` em `/entrar`, para provar no navegador, com o nome real do
      pedaço, que a falha do carregamento deixa o formulário de pé; o unitário já prova a regra, e `e2e/casca-publica.spec.ts` está perto do prazo (test-engineer, rodada 2)
- [ ] Da correção `2026-10-30-onca-na-entrada`: a onça de 160 px continua montada no celular e gasta o aceno da marca sem ninguém ver; sem efeito hoje, e a que aparece ao passar de
      1024 px depois não acena. Reabrir se a marca passar a acenar também no celular (revisor-geral, rodada 2)
- [ ] Da correção `2026-10-30-onca-na-entrada`: acabamento. Juntar os dois blocos JSDoc seguidos de `movimento-da-onca.ts` (o primeiro ficou solto no tipo `DonoDoAceno`) e dar à
      mensagem `'a marca gasta já foi para o agente'` de `OncaDaMarca.test.tsx` o que ela confere; entra quando outra tarefa tocar os arquivos (revisor-geral e test-engineer, rodada 2)

## Da correção 2026-10-30-cenario-da-onca (o canto de sala da onça na casca pública), fora dela

- [ ] Da correção `2026-10-30-cenario-da-onca`: no celular a caixa do cenário está `hidden`, mas o `lazy` de `CascaPublica.tsx:71-75` ainda baixa o pedaço `CenaDaOnca`;
      condicionar o `import()` a `matchMedia('(min-width: 1024px)')`, ajustando o contrato dos testes da casca (frontend-reviewer, rodada 2)
- [ ] Da correção `2026-10-30-cenario-da-onca`: tirar o `160` de `TamanhoDaOncaDaMarca` e passar `OncaDaMarca.test.tsx:70` para 240 e 88 (os casos das linhas 27, 56, 83, 96 e 108
      renderizam `tamanho={160}`); entra na tarefa que tocar `OncaDaMarca` (conformidade-reviewer e revisor-geral, rodada 1)
- [ ] Da correção `2026-10-30-cenario-da-onca`: `docs/interface.md:1237` ainda diz "a de 160 px, escondida só pelo CSS"; texto do Arquiteto (revisor-geral, rodada 1)
- [ ] Da correção `2026-10-30-cenario-da-onca`: as peças da casca estão em 35,01 kB de um teto de 40; olhar antes da próxima peça. O `Cache-Control` dos `pecas-*` é o item já
      aberto na seção da `onca-na-entrada` (infra-guardian, rodada 1)
- [ ] Da correção `2026-10-30-cenario-da-onca`: conferir, numa tarefa própria, que o fluxo do aluno não pede e-mail; o campo "E-mail" de `/entrar` é da casca de antes
      (regra 20, item 2; D48) (privacy-guardian, rodada 2)

## Da correção 2026-11-02-merge-da-develop (o merge da develop na X8), fora dela

- [ ] Da correção `2026-11-02-merge-da-develop`: os comentários de `apps/web/src/components/ui/Comemoracao.tsx:19` e `apps/web/src/components/ui/ai/AgentAvatar.tsx:52`
      citam `ia/avatar-so-nas-duas-pecas.test.ts`, que é `ai/…`; já estavam assim no HEAD da spec (conformidade-reviewer, rodada 1)
- [ ] Da correção `2026-11-02-merge-da-develop`: na mensagem do segundo fator, a 1366 px, "e-mail" quebra em "e-" / "mail"; `e‑mail` (hífen sem quebra) ou
      `text-wrap: pretty`. É CSS da tela de entrar que veio da `develop` (frontend-reviewer, rodada 1)
- [ ] Da correção `2026-11-02-merge-da-develop`: contar na telemetria do front a falha de carga do pedaço da onça (`.catch(() => SEM_ONCA)` da `CascaPublica`);
      a telemetria do front ainda não existe (infra-guardian, rodada 1)
- [ ] Da correção `2026-11-02-merge-da-develop`: citar em `docs/infra.md`, seção 3, o teto do primeiro carregamento da entrada (infra-guardian, rodada 1)

## Do fechamento da X8 (nomes de mercado), fora dela

- [ ] **(X8, censo do e2e) 25 casos acima de 2/3 do prazo na esteira `41539071519`** (`ac0c983`, fechamento da X8; dívida da develop, dono: Orquestrador, uma correção por linha ociosa, 02/11/2026). **Acima de 90%, primeiro:** `e2e/mfa.spec.ts:14` [celular], 27,3 s de 30. Os outros são a "Sobra" do item (X4, censo do e2e) acima (`convite:154`, `mfa:14` e `:151`, `escola-e-vinculos:211` e `:271`, `operacao:45`, `areas:279` e `:483`, e os seis de 90 s), mais `operacao-convite:95` [celular], 21,8 s de 30. A X8 tocou esses arquivos só no rename (783 linhas trocadas por 783), sem mudar o que o caso faz; a lista inteira sai de `node tools/processo/esteira.ts --censo`
- [ ] Da validação da X8 (rodadas 1 e 3, menor), dono: quem mexer no `tools/renomear/`, 02/11/2026: `tools/renomear/sintaxe.ts:31-34`, o `restos` não cobra o nome
      antigo na própria declaração (`class AdaptadorFalso {}` sem uso passa limpo). Cobrar a declaração de topo cujo nome é `de` de uma entrada com `arquivo` igual ao
      caminho dela (depois dos moves), ou declarar o limite na Tech Spec §5 da próxima spec de rename
- [ ] Da validação da X8 (rodadas 1 e 3, menor), dono: Arquiteto, 02/11/2026: em `tasks/prd-nomes-de-mercado/tasks.md:16-19`, as subtarefas 2.1 a 2.4 estão `[ ]`
      com a 2.0 `[x]`; marcar na próxima vez que o documento for tocado (é histórico da X8)
- [ ] Da validação da X8 (rodada 3, menor), dono: Orquestrador, 02/11/2026: o registro de decisão do Joaquim no `estado.md` leva a hora do relógio (`date`), não
      a estimada (o "Respondida 02/11 ~12:15" da adenda 6 não bate com `fe02869f`, 19:01)
- [x] *(feito na retro da X8, 02/11/2026, proposta P5: `executar-task`, passo 3, e `corrigir`, passo 4, dizem que nome fora do mapa ou da adenda é
      `DIVERGÊNCIA` de desenho, nunca colisão; caso em `docs/processo-licoes.md`)* ~~Da validação da X8 (rodada 3, menor), dono: retro da X8, 02/11/2026: numa
      spec de rename, o `revisor-geral` (ou o documento da correção) confere que todo nome trocado está num mapa ou numa adenda aprovada; na correção
      `guarda-formas-do-inventario` o rename fora do inventário passou como "colisão" e custou uma rodada de validação~~
- [x] *(feito na correção `2026-11-02-mutacao-diz-o-expect`, 02/11/2026)* **(X8, retro, M1) O bloco de mutação diz qual `expect` tem de cair**, dono: Orquestrador, uma correção (`corrigir`), 02/11/2026, aceita pelo Joaquim:
      em `tools/processo/mutacoes.ts`, uma terceira linha de cabeçalho opcional, `falha: <trecho da linha do expect>` (ex.: `falha: not.toContain('insertAuditoria')`).
      Com ela, a corrida pega, no relatório JSON do Vitest (`failureMessages`, a pilha) ou do Playwright (`errors[].location`), a primeira linha do arquivo de
      teste em que o caso caiu, lê essa linha e recusa o bloco com "vermelho em outra asserção" quando o trecho não está nela. Sem a linha, nada muda. O
      parser (`lerMutacoes`, regex `^(arquivo|teste|projeto):`) passa a aceitar `falha`. Casos em `mutacoes.test.ts`: o trecho certo passa; o caso que cai numa
      asserção anterior é recusado; trecho que não existe no arquivo de teste é recusado na leitura. E o `executar-task` (passo 2, parágrafo "Vermelho não
      basta") e o `corrigir` (passo 4) passam a pedir a linha `falha:` em toda asserção negativa, no lugar de ler a saída à mão. Motivo: cinco reprovações da X8
      (3.0 ×2, 4.0, 7.0, 10.0) por bloco vermelho pelo motivo errado (`tasks/prd-nomes-de-mercado/retro.md`, grupo A)
- [ ] Da X8, decidir com o Joaquim (achado de passagem da correção da L1), 02/11/2026: a API devolve `ERRO_INTERNO` (500), e não 503, com o Postgres sem resposta
      no `query_timeout` (`packages/core`, `pool.ts`/`mapPostgresError`); `e2e/coordenacao-introducao.spec.ts:102` tem a mesma exposição
- [ ] Da tarefa 11.0 da X8 (revisor-geral, 2ª), dono: Arquiteto, 02/11/2026: em "Como testar" de `tasks/prd-nomes-de-mercado/11_task.md`, a frase diz que
      `tools/ci/codigo-do-autenticador.test.ts` importa `e2e/__fixtures__/sessao.ts`; o arquivo importa de `e2e/support/seed.ts`, como a tabela de previstos já diz
- [ ] Da tarefa 11.0 da X8 (infra-guardian, 1ª), para a próxima tarefa que tocar o arquivo, 02/11/2026: o título do caso em `tools/ci/playwright.test.ts` cita
      `e2e/__fixtures__/perfis.ts` e "test com perfil"; a pasta é `e2e/support/` (`profiles.ts`)
- [ ] Da tarefa 13.0 da X8 (conformidade-reviewer, 1ª e 2ª), dono: Arquiteto, antes de a AIA do Tutor ir ao dossiê (D61), 02/11/2026: `docs/aia/tutor.md:165` diz que
      "só a `AgentSignature`" desenha a cabeça da onça; o código diz que é o `AgentAvatar`
- [ ] Da tarefa 13.0 da X8 (test-engineer, 1ª), junto da onça, 02/11/2026: `Onca.test.tsx:27-33` sem o `expect(fim).toBeGreaterThan(inicio)` que o
      `CabecaOnca.test.tsx` tem
- [ ] Da tarefa 13.0 da X8 (revisor-geral e test-engineer, 2ª), junto da próxima mudança no `tools/renomear/`, 02/11/2026: o `trecho` de vários `fica` novos do
      `tools/renomear/mapas/13.json` cita outra peça da mesma linha (`AvisoFila` na 540, `MotorFormulario` e `Estado` na 541, `Cartao` e `Tela` na 542); quebra se a
      lista for reordenada
- [ ] Da tarefa 13.0 da X8 (revisor-geral, 2ª), com as imprecisões de documento sobre o mockup, 02/11/2026: `PaginaMini` na §9.3 de `docs/mvp-rapido.md:541` não
      existe em `mockups/src`
- [ ] Da tarefa 13.0 da X8 (test-engineer, 2ª), 02/11/2026: `13_task.md:65` descreve a busca em prosa, sem o comando literal, e a saída listada omite `com`
- [ ] Da tarefa 8.0 da X8 (infra-guardian), dono: Orquestrador, depois que o runbook estiver na `main` de `Turmma/turmma`, 02/11/2026: abrir um `runbook_url` com
      âncora acentuada e conferir que cai na seção
- [ ] Da X8 (fora do inventário pelo RF7, string), 02/11/2026: a marca na string `folder: Educa.ia alertas` de `tools/guardas/alerta-tem-runbook.test.ts:14` vai
      com a renomeação técnica para Turmma

## Da correção 2026-11-02-mutacao-diz-o-expect (a linha `falha:` do bloco de mutação), fora dela

- [ ] Da correção `2026-11-02-mutacao-diz-o-expect` (revisor-geral, 1ª), para quem mexer em `veredictoDaCorrida`: sem relatório, devolver `{ outra: … }` quando há
      `falha:`; hoje `comandoDoTeste` só gera comandos de vitest e de playwright, então o caminho não é alcançável. Fecha se surgir tipo novo de teste
- [ ] Da correção `2026-11-02-mutacao-diz-o-expect` (revisor-geral, 1ª), junto de quem mexer em `tools/processo/mutacoes.ts`: apertar `ehOArquivo` (o relativo é
      comparado só pelo fim do caminho, e um apoio de mesmo nome noutra pasta do `testDir` passaria); o limite está no comentário dela
- [ ] Da correção `2026-11-02-mutacao-diz-o-expect` (test-engineer, 1ª), como continuação da linha "(X8, retro, M1)" acima (já feita): recusar o `falha:` cujo trecho aparece em mais de uma
      linha do arquivo de teste (o exemplo é `toContain('x')` / `.not.toContain('x')`: o trecho `toContain('x')` está nas duas, e uma asserção anterior passa por certa)
- [ ] Da correção `2026-11-02-mutacao-diz-o-expect` (test-engineer, 1ª): a obrigação de `falha:` em asserção negativa só está no texto das skills; um aviso do
      `--faltando` ou do portão a cobraria (ferramenta nova)
- [ ] Da correção `2026-11-02-mutacao-diz-o-expect` (test-engineer, 1ª), junto de quem mexer em `mutacoes.ts`: recusar o `falha:` quando o `arquivo:` do bloco é o próprio
      arquivo de teste (a fonte é lida depois da corrida; o limite está no comentário de `veredictoDaCorrida`)
- [ ] Da correção `2026-11-02-mutacao-diz-o-expect` (revisor-geral, 1ª), a próxima tarefa que mexer no template: `.claude/skills/criar-tasks/task-template.md:156`, a seção
      "Mutações", não fala da linha `falha:`
- [ ] Da correção `2026-11-02-mutacao-diz-o-expect` (revisor-geral, 1ª), dono: Arquiteto, na próxima retrospectiva: `docs/processo-licoes.md:42` ainda diz que a defesa da X8 é
      "ler a linha do `expect` que caiu"

## Da tarefa 6.0 do onboarding-por-convite (a planilha de professores), fora dela

- [ ] Da 6.0 (privacy-guardian, 1ª): o `desativar` do job passa `{}` como autoria (`tipos/professores.ts`, o `aplicar`); uma marca de origem na auditoria depende de a
      `AutoriaDoCicloDeVida` aceitá-la, o que muda o contrato do ciclo de vida (3.0)
- [ ] Da 6.0 (infra-guardian, 1ª): a conta do desligado é travada em `FOR UPDATE` depois das turmas, fora da ordem global (`motor.ts`); muda a ordem de trava do `desativar` da 3.0, e o
      revisor não achou ciclo possível
- [ ] Da 6.0 (infra-guardian, 1ª): os anos dos vínculos dos marcados são travados um por vez (`tipos/professores.ts`, o `travar`); sem conflito hoje (trava compartilhada), é uniformidade
- [ ] Da 6.0 (infra-guardian, 1ª e 2ª): `acharConta` e `travarContas` ausentes lançam `InvariantException` (`motor.ts`, o passo (1)), que o processor repete até esgotar as tentativas;
      quando o processor da 4.0 tratar o erro, os dois saem juntos para terminal
- [ ] Da 6.0 (infra-guardian, 1ª): `travar` e `planejar` leem `professoresDaEscola()` duas vezes (`tipos/professores.ts`); otimização que muda a forma do `travar`, sem efeito de resultado
- [ ] Da 6.0 (revisor-geral, 1ª): o convite do professor tem dois corpos (`convidar-professor-da-planilha.ts` e os serviços da API); o corpo único toca
      `convite-de-professor.service.ts` e `convite.service.ts`, fora da 6.0
- [ ] Da 6.0 (infra-guardian, 2ª; tenancy-guardian, 2ª): o docblock da `ContaGlobalRepository` (`conta-global.repository.ts:12-24`) diz "qualquer outra aqui é mudança de spec" e lista só
      `sessao`, `ciclo-de-vida` e `cadastro-de-professor.ts` como importadores; citar a 6.0 como a mudança de spec da quinta exceção e dizer que o processor alcança a classe por
      `travarContasDoProfessor` (texto de comentário)
- [ ] Da 6.0 (tenancy-guardian, 2ª; privacy-guardian, 2ª), também na retro da funcionalidade: a `ContaGlobalRepository` tem cinco métodos `@Unscoped`, e a regra 10, item 9 chama de sinal de
      desenho errado já na terceira; revisar o desenho da conta global (um repository por finalidade) antes de entrar uma sexta
- [ ] Da 6.0 (revisor-geral, 2ª): o comentário de cabeçalho de `ciclo-de-vida.repository.test.ts:8-11` diz "as mesmas três exceções", e o teste afirma cinco métodos
- [ ] Da 6.0 (revisor-geral, 2ª): `docs/modelo-de-dados.md:111`, a frase das "quatro primeiras" e da "quinta" exceção ficou longa e emendada; partir em duas
- [ ] Da 6.0 (conformidade-reviewer, 2ª): um teste unitário que afirme que quem pode ser desligado sai só de `ESTADOS_QUE_SAEM` e da ausência na planilha, para fixar a D64 (hoje a garantia é
      o comentário de `professores.ts` e o código não ler métrica; teste de guarda, sem mudar comportamento)
- [ ] Da 6.0 (privacy-guardian, 2ª), junto do teste do expurgo (limpeza da conta, F1 17.0): a frase nova de `docs/lgpd.md:65` promete a limpeza da conta que nasceu sem usuário, e nenhum
      teste a prova (`expurgo-de-acesso.int.test.ts` só semeia conta com usuário desativado); caso com `conta` sem nenhum `usuario`, limpa pelo `limparLoteDeContasSemUso`
- [ ] Da 6.0 (privacy-guardian, 2ª): a mesma frase de `docs/lgpd.md:65` cita só o job que termina `desatualizada`; o que termina `falhou` depois do passo (1) também deixa a conta sem usuário
- [ ] Da 6.0 (test-engineer, 2ª): o caso "o motor sem o achar-ou-criar conta do worker" (`gravar-planilha-professores.int.test.ts`) tem comentário que diz "nenhuma conta nasce" sem asserção; acrescentar a
      contagem ou tirar a frase
- [ ] Da 6.0 (test-engineer, 2ª): os casos de borda (mesmo nome, `desativado` com e-mail, `desativado` com a conta limpa) não estão na tabela de "Testes que provam a regra" nem num bloco de mutação
      do `ESTADOS_QUE_ENTRAM`
- [ ] Da 6.0 (test-engineer, 2ª): o nome do caso de isolamento ("o job não espera a trava dele") promete mais que o caso prova: só a linha do `usuario` da B é travada, e não
      `travarAnosDosVinculos` nem `travarContraOGerarDosProfessores`; o `segurador` poderia travar também uma turma da B
## Da tarefa 5.0 do onboarding-por-convite (limites, expurgos e calendário), fora dela

- [ ] Do `sistema.expurgar-acesso` (infra-guardian, 1ª): índice parcial em `importacao_planilha (concluida_em) where estado <> 'na_fila'` para o `delete` dos 90 dias; migration
      em tabela que hoje é pequena, vale quando o volume crescer
- [ ] Do balde `rl:importacao` (test-engineer, 1ª): cobrir o seguro em memória com o Redis fora, como o teste de `school-semaphore.test.ts` faz com o semáforo
- [ ] Da medição `importacao.minutos_na_fila` (test-engineer, 1ª): caso em `apps/worker/test/importacao-gauge.int.test.ts` com 30 e 31 minutos, a borda do alerta da importação parada
- [ ] Do teto de 100 KB em `apps/api/src/configure-app.ts` (tenancy-guardian, revisor-geral e infra-guardian, 2ª): a regex do `Content-Type` só reconhece `application/json` no
      começo; se o leitor de JSON passar a aceitar `+json` (ou valor com espaço), o teto acompanha. Se aparecer abuso com JSON em pedaços (sem `Content-Length`), o caminho é
      contar os bytes no fluxo
- [ ] Do caso "[P] dez pedidos ao mesmo tempo" de `apps/api/test/importacao.int.test.ts` (test-engineer, 2ª): conferir com `ZCARD` da chave da escola igual a 2 que a conta passou
      pelo Redis; com o cliente fora de `ready`, o seguro em memória daria o mesmo resultado

## Da correção metrica-escola-id-fora-da-lista (lista fechada de métricas com `escola_id`), fora dela

- [ ] Da `importacao_minutos_na_fila` (test-engineer, 1ª): caso em `infra/test/metricas.int.test.ts` que deixe uma importação parada em `na_fila` e veja a série com o
      `escola_id` certo no Prometheus (o caso de permissão só confere que a métrica não vaza); exige subir o gauge no cenário de infra
- [ ] Da lista fechada (privacy-guardian, test-engineer e revisor-geral, 1ª): avisar junto de `METRICS_WITH_ESCOLA` (`packages/core/src/telemetry/metrics.ts`) ou no
      `docs/guia-do-desenvolvedor.md` que cada métrica nova com escola muda `metrics.ts`, `metrics.test.ts` e `infra/test/metricas.int.test.ts`. Não montar a lista esperada
      só pelo código: a duplicação à mão obriga a olhar a cardinalidade (privacy-guardian)

## Da tarefa 8.0 do onboarding-por-convite (reimportação de alunos e lista da turma), fora dela

- [ ] Do `ImportacaoRepository.corrigirNomesDosAlunos` (tenancy-guardian, 1ª): o UPDATE em `usuario` com SQL cru deveria ficar no repository dono da tabela; mover o método muda de
      repository, de chamador e de bloco de mutação, sem mudar comportamento (o escopo está provado)
- [ ] De `turma.alunos_lidos` (privacy-guardian, 1ª): registrar na linha do dossiê de conformidade (`docs/conformidade-mec.md` seção 5) que a leitura diz quantos nomes foram lidos por
      turma, e não quais alunos
- [x] *(resolvido na tarefa 13.0 do onboarding-por-convite: a tela deixou de ler os três e saíram de `apps/web/.../api/lista.ts`; em `packages/shared` seguem porque `apps/api` e `packages/core` os usam, e sair deles é tarefa do back.)* Dos schemas `previaDaListaResponseSchema`, `gravacaoDaListaResponseSchema` e `PreviaDaListaResponse` (privacy-guardian, infra-guardian e revisor-geral, 1ª): seguem exportados
      porque a tela da lista os lê até a 13.0; a 13.0 troca a lista pelo `ImportarPlanilha` e tira os três junto de `apps/web/src/areas/coordenacao/estrutura/api/lista.ts`
- [ ] De `ListaRepository.paraReimportar` (infra-guardian, 1ª): a consulta dos aprovados junta `credencial_matricula.matricula` e `lista_nome.turma_id` num `or(...)` sem índice próprio;
      anexar o `EXPLAIN` com 3.000 linhas ou trocar por duas consultas unidas (custo medido como limitado: milhares de linhas por escola e ano)
- [x] *(resolvido na tarefa 13.0 do onboarding-por-convite: `ImportarPlanilha.test.tsx › chegam todas desmarcadas…` e `e2e/importar-alunos.spec.ts`; o texto da conferência está em `TEXTO_DA_CONFERENCIA`.)* Da 9.0, da 10.0 e da 13.0 (conformidade-reviewer, 1ª): os candidatos a `transferir` e `desligar` chegam à tela desmarcados, sem "marcar todos" vindo marcado, e com teste de que gravar
      sem marca não muda ninguém; na 13.0, o rótulo diz que é conferência feita a partir da planilha
- [ ] Da 9.0 e da 10.0 (revisor-geral, 1ª): o gravar aceita `marcas.transferir` e `marcas.desligar` e o job conclui sem efeito até lá; a spec não pousa com a marca sem efeito (a `transferir` ganhou efeito na 9.0;
      a 10.0 fica antes do pouso por causa da `desligar`)
- [ ] Do `ImportacaoRepository.corrigirNomesDosAlunos` (revisor-geral e test-engineer, 2ª), junto da linha acima que o move para o repository de `usuario`: reescrever o comentário e o motivo (6) da 8.0
      dizendo que as cláusulas de `usuario` dependem de `travarUsuarios` vir antes da releitura, e a brecha ABA (aluno lido como "já existe" e renomeado de volta antes da releitura), ou travar
      também os aprovados de "já existe" (muda a ordem das travas do passo (3))
- [ ] Da spec do onboarding (revisor-geral, 2ª): escrever na `techspec.md` §4 e na tabela "Limites" do `cenarios.md` que as duas rotas da lista têm o mesmo limite de 20 por minuto por
      usuário de `/v1/importacoes` e ocupam as duas vagas da escola (já provado em `lista.int.test.ts`); é do Arquiteto, na revisão da spec ou na retro
- [ ] Da 9.0 (tenancy-guardian, 2ª): o caso de isolamento da prévia em `gravar-planilha-alunos.int.test.ts` chama `motor.previa` direto; refazê-lo pela rota `/v1/importacoes/alunos/previa` com o
      token da escola A, quando a 9.0 mexer na rota e no motor da marca (a 9.0 mexeu só no motor da marca, e provou a marca de outra escola em `transferencia-pela-planilha.int.test.ts`; a rota segue sem o caso)
- [ ] Da 9.0 (revisor-geral, 2ª): ajustar o texto do `9_task.md` (Objetivo, subtarefas 9.1 e 9.3 e a linha da tabela de testes do `encerrar`) e o da `techspec.md` §5 ("`encerrar` que devolve `false`"):
      a transferência passa por `encerrarDosAlunos`, sem acesso a revogar, e a diferença vem da contagem; a tabela "Divergências resolvidas" e o `cenarios.md` já dizem o que vale (retrospectiva da spec)
- [ ] Da 9.0 (revisor-geral e test-engineer, 2ª): `transferencia-pela-planilha.int.test.ts` importa o `DecisaoService` de `apps/api` (se ele subir para `packages/core`, o import vai junto); o `rollback` do `finally`
      dos auxiliares roda depois de um `commit` que deu certo (inofensivo, o Postgres avisa); no caso do job parado depois de encerrar o pedido, asserir que a 8A não tem vínculo novo e comentar que o
      `Promise.all` garante zero `40P01`; comentar que a mutação do `doPar` só é pega pela contagem devolvida (`vinculos: 0`); dizer nos dois blocos de `eq(reivindicacao.escolaId, …)` que são a mesma linha por dois caminhos
- [ ] Da 9.0 (tenancy-guardian, 1ª): `fechar({ listaNomeIds }, 'encerrada')` sem `anoLetivoId` no `where` (muda o contrato; a 10.0 chama o `fechar` pelos mesmos nomes); e a sobrecarga do `fechar` (decidir e encerrar num método só) e o
      `?? ''` do `vinculo.criado` (`alunos.ts`), que esconde uma invariante (revisor-geral, 1ª)
- [ ] Da 9.0 (revisor-geral, 1ª): unificar `encerrarDosAlunos` com `CicloDeVidaRepository.encerrarVinculosDaPessoa` (retrospectiva da spec); (privacy-guardian, 1ª) `lista.transferida` com `entidade: 'lista_nome'` não entra no arquivo do
      titular que aprovar o nome depois (como `lista.nome_corrigido`; pergunta para a retrospectiva)
- [ ] *(16.0 do onboarding-por-convite mediu o passo (3) com 300 transferências e o `importacao-7h30.js` e ficou abaixo de 1 s, sem gravar em lote; ficam abertos, sem tarefa na spec, o `EXPLAIN` do `or()` e o job de transferência duplicado em paralelo: vão para a validação da spec.)* Da 9.0 (infra-guardian, 1ª), para a 16.0: auditoria linha por linha no passo (3) com as turmas travadas (gravar em lote só se a medida do `importacao-7h30.js` passar de 1 s); `EXPLAIN` do `or()` com 500 pares em
      `vinculo_usuario_idx`; o caso dos 501 transferidos não mede a duração do passo (3). (test-engineer, 1ª) duas tentativas do mesmo job de transferência em paralelo (D49), teste novo com a barreira
- [ ] Da 9.0 (conformidade-reviewer, 1ª), para a 10.0 ou a 13.0: provar que a sessão de tutor aberta na turma antiga deixa de ser alcançável pelo aluno transferido e que registro e resumo seguem visíveis ao professor da turma antiga
- [ ] Do teste `[P] duas vagas da escola ocupadas` de `lista.int.test.ts` (test-engineer, 2ª): o título sugere chamadas em paralelo e o teste ocupa as vagas pelo `SchoolSemaphore`; renomear
- [ ] De `turma.alunos_lidos` em `importacao-alunos.int.test.ts` (privacy-guardian, 2ª): procurar também a matrícula das duas linhas no registro, além do nome

## Da correção `e2e-contrato-da-lista-8` (esteira da 8.0), fora dela

- [x] *(resolvido na tarefa 13.0 do onboarding-por-convite: a ponte, o `previa-da-lista.ts` e o `api/lista.test.ts` saíram, a lista da turma usa a peça `ImportarPlanilha`, e os casos longos de `lista-da-turma.spec.ts` foram divididos em casos curtos. Os três esquemas antigos da lista em `packages/shared` seguem porque `apps/api` e `packages/core` ainda os usam: sair deles é tarefa do back.)* Da 13.0: apagar `apps/web/src/areas/coordenacao/estrutura/ponte-da-lista.ts` e `api/lista.test.ts` junto de `api/lista.ts` e dos três esquemas antigos da lista (a linha da 8.0 acima); a tela nova aceita as 3.000 linhas do teto da planilha no Chromebook, dentro do prazo, com e2e do teto
      (colar 3.002 linhas no campo da tela antiga leva uns 27 s, e por isso `e2e/lista-da-turma.spec.ts:214` só confere o arquivo acima de 512 KB; as 3.000 linhas já têm prova em
      `lista-reader.test.ts:123` e em `importacao.int.test.ts:724`). O que a ponte deixa para a tela nova (revisores da 1ª rodada): o leitor da ponte (`ponte-da-lista.ts`, a função `camposDa` e a leitura do cabeçalho) é cópia de
      `apps/api/src/estrutura/lista/lista-reader.ts`: se o da API mudar antes da 13.0, a ponte põe o nome na linha errada sem dar sinal; as duas cópias têm de andar juntas (revisor-geral, test-engineer,
      privacy-guardian). O prazo da ponte (60 s) é menor que o do job (300 s): a tela nova mostra o estado da importação em vez de desistir (infra-guardian). O texto "Até 200 nomes por vez"
      (`ListaDaTurma.tsx:476` e `:439`) está desatualizado, o teto é 3.000 linhas (frontend-reviewer, conformidade-reviewer, revisor-geral, test-engineer). O `CONFLITO` do POST também acontece com outra
      importação já na fila, e a tela diz "Uma das matrículas passou a ser usada…" (test-engineer). Ao apagar a ponte, conferir que a tela nova não mostra o `rotulo` dos `candidatos` de outra turma sem a
      marca da coordenação (privacy-guardian), e pedir a auditoria da regra 70 nessa tarefa (conformidade-reviewer). A prévia nova também mostra `nome_corrigido` (a ponte o recusa, porque a tela da A1 não sabe
      dizer que o nome será corrigido) e `muda_de_turma` por extenso. O caso `o erro da leitura da lista com "Tentar de novo"…` (`e2e/lista-da-turma.spec.ts`, o antigo 516) leva 56-60 s no celular, acima da metade do
      prazo dele, e só não é cobrado porque o diff da correção não o toca: a 13.0, que reescreve esses casos com a tela nova, o encurta (2ª triagem do Arquiteto).
      Da 2ª rodada: a prévia com uma linha `nome_corrigido` falha inteira com a mensagem genérica de erro, e tentar de novo não resolve; na reimportação, um acento corrigido trava a lista inteira até a 13.0;
      a tela nova diz o que fazer, e o texto do caso tem teste (test-engineer, frontend-reviewer, revisor-geral). O `Retry-After` do 429 (`esperaSegundos` do `ApiError`) como piso da próxima espera, e o
      `AbortSignal` no polling (`authedGet` já aceita um sinal, `apps/web/src/api/sessao.ts`) (infra-guardian). Ao apagar a ponte, pedir também a auditoria do `tenancy-guardian` nessa tarefa:
      `candidatos` e `rotulo` têm de vir só da escola da sessão (tenancy-guardian). Incluir `ponte-da-lista.ts` e `api/lista.test.ts` nos arquivos previstos do `13_task.md`, para o leitor copiado não
      sobreviver à tela nova (privacy-guardian; é do Arquiteto). O caso da lista paginada de `lista-da-turma.spec.ts` (o 214 no HEAD) leva 43,3 s no celular contra os 45 s da metade do prazo, e no runner,
      que leva perto do dobro, chega a uns 87 de 90 s: entra no lote de e2e perto do prazo, ou a 13.0 o encurta (test-engineer).
      Da 3ª rodada: o texto do `CONFLITO` da gravação diz "essa linha", no singular; com mais de uma linha de fora fica imprecisa, e a tela nova diz quantas entraram e quantas ficaram de fora
      (revisor-geral, frontend-reviewer, test-engineer, conformidade-reviewer). A prévia `desatualizada` e o `CONFLITO` do POST com outra importação na fila usam o texto de "matrícula em outra
      turma", e a causa real pode ser outra: separar "a lista mudou desde a prévia" de "uma matrícula passou a outra turma" (revisor-geral, test-engineer).
- [ ] Da integração (infra-guardian): o job passou a `timeout-minutes: 30` porque levava de 15 a 20 min no runner; se passar de uns 25, dividir a suíte em fatias como o e2e (`rate-limit` 141 s,
      `password-attack` 97 s, `sessao-guard` 55 s e `job-execution` 53 s são os maiores)

## Da tarefa 10.0 do onboarding-por-convite (desligar pela planilha e a virada do ano), fora dela

- [ ] Da 10.0 (privacy-guardian, 1ª e 2ª): a volta (`daVirada`, `linhaDeQuemTemConta`, em `packages/core/src/estrutura/lista.repository.ts` e `packages/core/src/importacao/tipos/alunos.ts`) olha só `desativadoEm`, e não `eliminacaoAgendadaEm`: o aluno com eliminação na carência "volta" para a turma nova. A transferência da 9.0 tem a mesma lacuna. Decidir o comportamento (erro de linha novo, ou `aluno_desativado` com outro código), que muda contrato, e corrigir as duas planilhas juntas, com teste do aluno com eliminação agendada (regra 20, itens 15 e 18)
- [ ] Da 10.0 (infra-guardian, 1ª; revisor-geral, 1ª): `travarAnosDosVinculos` roda um comando por aluno desligado em `travar` (`alunos.ts`); trava dos anos num comando só, em ordem de id (e o ano de destino fora da ordem de id). Muda a ordem global das travas, que é contrato da `techspec.md` §5 passo (3) e vale também para a planilha de professores; fazer com a retro
- [x] *(resolvido na tarefa 16.0 do onboarding-por-convite: `infra/k6/importacao-7h30.js`, fase `desligamentos_e_virada`; 200 e 300 desligamentos passaram de 1 s, e o teto de 100 por gravar entrou: `MAXIMO_DE_DESLIGAMENTOS_POR_GRAVAR`, `docs/runbook.md` e Tech Spec, seção 13.)* Da 10.0 (infra-guardian, 1ª e 2ª), para a 16.0: medir 100 a 300 desligamentos (`desativar` um por vez na transação curta) e a virada de 900 alunos (o laço de `vinculo.criado` um por um) contra o alerta de 1 s do passo (3); a linha 49 do `16_task.md` cobre só transferências. Teto nas marcas ou agrupar os comandos só se a medida passar. O Arquiteto leva ao documento da 16.0
- [x] *(resolvido na tarefa 13.0 do onboarding-por-convite: `TEXTO_DA_CONFERENCIA` e `previa-da-planilha.test.ts › o texto diz que a lista é uma conferência`.)* Da 10.0 (conformidade-reviewer, 1ª e 2ª), para a 13.0: a tela das marcas deve deixar claro que "volta" e "desligar" são escolha da coordenação, e não o resultado automático da planilha
- [ ] Da 10.0 (conformidade-reviewer, 2ª; test-engineer, 2ª): o nome do teste de `packages/core/src/importacao/tipos/alunos.test.ts` ("o aluno da mesma turma do ano anterior vai para a 9ºA…") promete mais do que prova: a entrada da virada não traz turma nem série do ano anterior. Renomear para "a turma de quem volta vem só da coluna turma da linha" na próxima tarefa que tocar `alunos.test.ts`

## Da tarefa 13.0 do onboarding-por-convite (a planilha de alunos na tela), fora dela

- [ ] Da 13.0 (privacy-guardian, 1ª), minimização no navegador: `ler-planilha.ts` (`:46-53`) manda todas as colunas da primeira aba; cortar as colunas fora do modelo, ou recusar o cabeçalho errado já no navegador. A API já recusa o arquivo inteiro com coluna fora do modelo, então é cuidado a mais, e muda o que a tela envia
- [ ] Da 13.0 (infra-guardian, 1ª): a leitura da importação (`api/importacao.ts`, `acompanharImportacao`) não tem fim; passado o prazo do job (300 s), ler bem menos vezes, ou parar e oferecer "verificar de novo"; também vale não ler com a aba escondida. Muda a cadência de leitura que a 13.0 provou (prazo de 60 s e 429), e pede teste próprio
- [ ] Da 13.0 (infra-guardian, 1ª): o teto do XLSX de 8 MB (`ler-planilha.ts:15` e `:65`): baixar para 1 ou 2 MB, ou ler num Web Worker. O teto é contrato da spec, e o Web Worker é desenho novo; o Arquiteto decide
- [ ] Da 13.0 (tenancy-guardian, 1ª): um caso de backend em `apps/api/test/importacao-alunos.int.test.ts` que monte um candidato a desligar com aluno da escola B e afirme que o rótulo dele não aparece na prévia da A (tarefa de backend; a 13.0 não toca `apps/api`)
- [ ] Da 13.0 (revisor-geral, 1ª), para o Arquiteto antes do pouso: o RF16 diz "ou o planejado que a coordenação escolhe", e o painel "Importar alunos" não manda `anoLetivoId` e some sem ano em curso; a volta do aluno na virada não tem caminho pela tela (`prd.md` RF16; a `14_task.md` traz o seletor do planejado só para o calendário). Vale também para a grade e para o calendário da 14.0 (`PaineisDeImportacao.tsx`): os dois painéis gravam só no ano em curso e somem sem ele, e o `cenarios.md` ("Isolamento e ano letivo") diz que a prévia e o gravar aceitam o filtro do planejado sem ano em curso (revisor-geral, 1ª da 14.0): o Arquiteto decide as três planilhas de uma vez. Se ele liberar `anoLetivoId` na prévia e no gravar da grade e do calendário, o repository precisa conferir que o ano é da escola do token, e a tarefa de backend leva um caso de integração com o ano de outra escola, que responde 404 e nunca 403 (tenancy-guardian, 2ª da 14.0). Se o Arquiteto entender que é divergência de desenho, o Orquestrador a abre
- [x] *(resolvido na tarefa 16.0 do onboarding-por-convite: `apps/api/test/importacao-alunos.int.test.ts › o desligamento tem teto por gravar` lê `lista_nome.retirado` na auditoria, com autor e hora.)* Da 13.0 (conformidade-reviewer, 1ª), para a 16.0: o texto promete que "a sua escolha fica registrada" (`TEXTO_DA_CONFERENCIA`), e nenhum teste da 13.0 liga a frase à auditoria do que foi marcado; um caso de integração que leia, pela auditoria, quem marcou cada desligamento e quando (`16_task.md`)
- [x] *(resolvido na tarefa 16.0 do onboarding-por-convite: 16.4, `docs/roteiro-da-demonstracao.md` sem "Lista colada".)* Da 13.0 (revisor-geral, 1ª), para a 16.0: `docs/roteiro-da-demonstracao.md` ainda diz "Lista colada"; a 16.4 confere esse documento (`16_task.md`)
- [ ] Da 13.0 (revisor-geral, 1ª), para a 14.0: `previa-da-planilha.ts` já traz os textos de `encerrar` e `sai_da_grade`, que são da 14.0; a 14.0 os revisa no contexto da grade (`14_task.md`). A 14.0 e a 15.0 também dizem as chaves do `resumo` dos tipos delas em `linhasDeFora` (hoje só as do tipo `alunos`)
- [ ] Da 13.0 (tenancy-guardian, 2ª): se o painel "Importar alunos" passar a mandar `anoLetivoId` (RF16, o planejado), o backend verifica que o ano é da escola do token e responde igual a ano de outra escola e a ano que não existe; volta à auditoria de isolamento (junto do item do RF16 acima)
- [ ] Da 13.0 (frontend-reviewer, 2ª), para o Validador: a frase "Ao gravar, com as suas marcas…" (`GravarDaPrevia`, `font-medium text-tinta`) pode pesar mais que o botão; olhar a hierarquia na foto do fim da spec
- [x] *(resolvido na tarefa 16.0 do onboarding-por-convite: o resumo das marcas está em `aria-live="polite"` em `GravarDaPrevia`; o teste com leitor de tela segue para a validação da spec.)* Da 13.0 (conformidade-reviewer, 2ª), para a 16.0: o resumo das marcas (`GravarDaPrevia`) muda a cada marca e não está em região anunciada; `aria-live="polite"` ou `aria-describedby` do botão, junto do teste com leitor de tela
- [ ] Da 13.0 (revisor-geral e test-engineer, 2ª): o comentário do caso em `StrictMode` de `ImportarPlanilha.test.tsx` diz que o provider não monta duas vezes; o que falta no `renderScreen` é o `StrictMode`. Corrigir o texto na próxima tarefa que tocar o arquivo
- [ ] Da 13.0 (revisor-geral, 2ª): `linhasDeFora` põe a linha que vira `ja_existe` entre a prévia e o gravar em "a matrícula passou a ser de outra turma ou de outro aluno", causa que pode não ser a real; trocar por "a escola mudou entre a prévia e o gravar. Veja a lista…" (texto de tela)
- [ ] Da 13.0 (test-engineer, 2ª): `e2e/importar-alunos.spec.ts:380` e `:403` conferem a conclusão por prefixo (`toContainText`); usar `toHaveText` com a frase inteira, em lote com os e2e perto de 90% do prazo
- [ ] Da 13.0 (test-engineer, 2ª): `linhasDeFora`: a transferência marcada que deixa de valer entre a prévia e o gravar não entra em nenhuma das duas contas; contar `muda_de_turma` marcadas menos `transferidos` (caso raro, com teste próprio)
- [ ] Da 13.0 (test-engineer, 2ª), para o Arquiteto ou o Implementador antes da validação: acrescentar à tabela "Testes que provam a regra" do `13_task.md` o seletor em português, o resumo das marcas e a gravação em `StrictMode` (os três casos existem nos testes)
- [ ] Da 13.0 (test-engineer, 2ª): `escolhido={escolha !== undefined}` sem bloco próprio de mutação (o caso do seletor já pega as duas trocas)
- [ ] Da 14.0 (frontend-reviewer, 1ª): a 360 px as quatro abas de Escola quebram em duas linhas, e o traço da aba selecionada fica só na segunda (`TabbedPage`, compartilhado); o componente é das outras áreas e mexer nele muda todas as telas com abas
- [ ] Da 14.0 (frontend-reviewer, 1ª): as linhas da grade no celular passam de 170 px nas colunas fora de vista (`GradeECalendario.tsx`, a tabela da turma); ajuste visual que pede ver a foto de novo em várias larguras
- [ ] Da 14.0 (conformidade-reviewer, 1ª): a prévia da grade não anuncia `vinculos_encerrados` (a conclusão anuncia, em `textos-da-grade.ts`): o coordenador não vê antes de gravar que um professor perde a turma; depende de o resumo da prévia trazer essa contagem (core, 12.0); o Arquiteto vê se é divergência
- [ ] Da 14.0 (infra-guardian, 1ª): depois de gravar, recarregar só `[...ESTRUTURA_QUERY_KEY, 'grade']` e `'calendario'`, e não toda a estrutura (`GradeECalendario.tsx`, `recarregar`); custo baixo hoje (só a coordenação usa a chave), passa a valer quando outra tela usar a mesma chave
- [ ] Da 14.0 (revisor-geral, 1ª): `ImportarPlanilha.tsx` importa `baixarModelo` de `../grade/modelos-de-planilha`, e a peça genérica passa a depender da aba Grade; mover `baixarModelo` e `textoDoModelo` para `importacao/` ou `comum/` mexe nos imports dos testes da 13.0 e da 14.0
- [ ] Da 14.0 (revisor-geral, 1ª), para a 15.0: a frase "professor novo será cadastrado, com convite para copiar" (`previa-da-planilha.ts`) descreve o que só chega com a 15.2 ("Copiar link"); a 15.0 a confere ao entregar
- [ ] Da 14.0 (revisor-geral, 2ª): `e2e/grade-e-calendario.spec.ts` repete a função `gate()` que já existe em `e2e/support/assistente.ts`; ajuste de e2e sem efeito de comportamento, para a próxima tarefa que tocar esse spec
- [ ] Da 14.0 (test-engineer, 2ª): no caso da resposta atrasada de `e2e/grade-e-calendario.spec.ts`, esperar dois quadros de renderização depois da entrega de B funciona na prática, mas não é garantia formal; uma prova sem tempo leria um marcador na página (o cache da chave de B preenchido). O teste passou 3 vezes seguidas com 2 trabalhadores: endurecer só se aparecer intermitência
- [ ] Da 14.0 (privacy-guardian, 2ª), só se a escola pedir: nada no servidor impede "Sala da Prof. Ana" na sala ou nome de pessoa na descrição do evento (a tela só pede, regra 20, item 1); uma garantia mais forte seria um aviso na prévia quando a sala ou a descrição parecer nome de pessoa (tarefa de backend futura)
- [ ] Da 16.0 (frontend-reviewer e revisor-geral, 1ª), para a validação: os dois `<p aria-live="polite">` de `ImportarPlanilha.tsx` (resumo das marcas e aviso do teto) usam `empty:hidden`, que vira `display:none` enquanto vazios, e o leitor de tela pode não anunciar a primeira mudança; ouvir com leitor de tela antes de trocar o DOM
- [ ] Da 16.0 (frontend-reviewer e conformidade-reviewer, 1ª), para o Validador: fotografar o estado do teto de desligamentos (mais de 100 a desligar, "Marcar os primeiros 100" e o aviso de 100 marcados), a 360 px e a 1366 px; a vitrine não tem escola com mais de 100 ausentes
- [ ] Da 16.0 (conformidade-reviewer e revisor-geral, 1ª), para a validação: "Marcar os primeiros 100 para desligar" segue a ordem da API e parte dos marcados fica em "Ver mais"; e descarta as marcas feitas à mão no grupo com mais de 100. Muda texto de tela e comportamento: decisão de interface (D80, `docs/interface.md`)
- [ ] Da 16.0 (infra-guardian, 1ª), para a validação: transferência sem teto (a medida foi 300, a planilha aceita 3.000) e virada medida com 900 (aceita 3.000); medir 1.000 e 3.000 transferências e a virada de 3.000 uma vez antes do pouso; passando de 1 s, aplicar o teto ou gravar a auditoria em lote
- [ ] Da 16.0 (privacy-guardian, 1ª): a pasta da execução da carga (`infra/scripts/carga-importacao.ts`) fica com 0777 e arquivos 0644 para o k6 do container ler; hoje só há o comentário de que é sintético e de que é apagada no `finally`; guarda que recuse rodar fora de `AMBIENTE` de carga muda o comportamento do script
- [ ] Da 16.0 (test-engineer, 1ª): modo seco de `infra/test/carga-importacao.test.ts`: exportar `PROFESSORES_QUE_JA_EXISTEM` e `PROFESSORES_NOVOS_POR_VOLTA` e comparar as constantes; a conta 36 não prova "cada lote de uma professora só" (toca `infra/scripts/carga-importacao.ts`, que caduca todos os revisores)
- [ ] Da correção 2026-11-06-teto-de-desligamentos-fora-da-rota (test-engineer, infra-guardian, privacy-guardian, tenancy-guardian e conformidade-reviewer, 1ª): o laço em lotes de `ImportacaoRepository.retirarNomes` (`packages/core/src/importacao/importacao.repository.ts`, `TAMANHO_DO_LOTE` de 500) ficou sem prova de mais de um lote, porque o teto de 100 desligamentos por gravar (`MAXIMO_DE_DESLIGAMENTOS_POR_GRAVAR`) o tornou inalcançável pelo desligamento; provar direto no repository com 501 retiradas, ou reduzir o laço a um lote ligado ao teto (a segunda saída muda o repository)
- [ ] Da correção 2026-11-06-teto-de-desligamentos-fora-da-rota (test-engineer, 1ª): uma linha em `docs/guia-do-desenvolvedor.md` dizendo que o teste de integração do worker se roda pela config da raiz (`npx vitest run --project integracao …`), e não de dentro de `apps/worker`, que usa o `dist` velho do `@educa/core`
- [ ] Da correção 2026-11-06-slots-vaga-sem-depender-do-relogio (test-engineer, 1ª): o caso "o worker renova a vaga enquanto o job roda…" de `apps/despachante/test/slots.int.test.ts` espera 500 ms de parede contra renovação a cada 200 ms, a mesma fragilidade sob carga que a correção tirou do caso da vaga dos publicados; passar para o relógio do Redis ou para a renovação acionada à mão, se aparecer vermelho na esteira
- [ ] Da correção 2026-11-06-e2e-perto-do-prazo-da-f2 (frontend-reviewer, 1ª): o rótulo "Ferramentas" da barra de baixo do professor sai cortado como "FERRAME…" a 360 px (`apps/web/src/components/BarraDeBaixo.tsx:83`, `truncate`; `BarraDeBaixo.test.tsx:142` exige a classe). Já era assim antes da correção, que só mexeu em `e2e/`; é tarefa de produto (reduzir o `tracking`, a caixa-alta ou o corpo do rótulo), junto do item "(a) Barra de baixo a 360 px corta FERRAMEN…" da X3

## Da validação do onboarding-por-convite (rodadas 1 a 3, 06/11/2026), menores que não seguraram o pouso

- [ ] (Implementador, 06/11/2026) `apps/web/src/areas/coordenacao/grade/GradeECalendario.tsx:129` mostra "Sala Sala 12": mostrar a sala sem o prefixo "Sala " (Validador, rodada 1)
- [ ] (Arquiteto, 06/11/2026) `tasks/prd-onboarding-por-convite/techspec.md:204`: a premissa do `read-excel-file` segue "⚠️ NÃO VERIFICADO" e já está verificada por `ler-planilha.test.ts:9` (Validador, rodada 1)
- [ ] (Implementador, 06/11/2026) `apps/worker/test/gravar-planilha.int.test.ts:244`: o nome do caso ainda diz que a grade "chega na 8.0"; renomear para o que o caso prova (Validador, rodada 1)
- [ ] (Orquestrador, 06/11/2026) `10_task.md` e `16_task.md` do onboarding-por-convite: a seção "Revisões" sem as linhas da 1ª rodada; o histórico está em `achados/` (Validador, rodada 1)
- [ ] (Implementador, 06/11/2026) `apps/despachante/test/slots.int.test.ts:384`: "no caso das 1.000 lotes da A" → "no caso dos 1.000 lotes da A", na próxima correção do arquivo (Validador, rodada 3)
- [ ] (Implementador, 06/11/2026) `apps/worker/test/queue-fixtures.int.test.ts:31`: o caso do `explicar` com `update` deixa no banco de teste a rede e a escola sintéticas de `bancada.escola()`; para a retrospectiva, se a tabela de escolas do banco de teste pesar (Validador, rodada 3)
- [x] (Arquiteto, 06/11/2026) Para a retrospectiva da F2: `lista.transferida` (e `aluno.transferido`, `usuario.nome_corrigido`, `lista.nome_corrigido`) não entram no arquivo do titular, que traz só a auditoria de que ele é autor (`leitura-do-titular.ts:392`, desenho do F3); abrir em `docs/decisoes-em-aberto.md` "o arquivo do titular traz os atos de terceiros sobre ele?" (dono Arquiteto, decide o Joaquim). `lista_nome.retirado` não tem titular futuro: o nome sai de fato (`lista.repository.ts:263`). Triagem do Arquiteto antes do pouso, opção (b) — *decidido em 06/11/2026: D85 (sim, por alvo, sem quem fez, sem as leituras); o código vai na F2c, item "(F2, retro, D85)" abaixo.*
- Já estavam aqui, e seguem (Validador, rodadas 2 e 3): o laço em lotes de `retirarNomes`, a linha do guia sobre a integração do worker, o leitor de tela nos `aria-live` da `ImportarPlanilha.tsx`, a medida de 1.000 e 3.000 transferências e da virada de 3.000, e a renovação de 500 ms do worker em `slots.int.test.ts`

## Da retrospectiva da F2 (onboarding-por-convite, 06/11/2026)

`tasks/prd-onboarding-por-convite/retro.md`. M1, M3 e M4 mudam código de processo (`tools/`, `.claude/`): entram por correção.

- [ ] (F2, retro, M1) **O `restos` vê o arquivo novo.** `tools/renomear/arvore.ts:29` lista só `git ls-files --cached`: o arquivo que a
      tarefa cria não está no índice quando o portão roda, e o resto do mapa da X8 só cai no portão seguinte ou na esteira (2.0, 9.0, 11.0,
      13.0 e 16.0; 4 dos 7 vermelhos da esteira da F2). Só no `restos`, a varredura soma `--others --exclude-standard`; o `aplicar` e o
      `conferir` seguem só com os versionados. Caso novo em `tools/renomear/restos.test.ts` (resto num arquivo criado e não adicionado deixa
      o comando vermelho) e bloco de mutação da opção. Guardiões: `revisor-geral`, `test-engineer`
- [ ] (F2, retro, M3) **Write não apaga a seção "Revisões".** Hook PreToolUse em `Write` (`.claude/settings.json` e `.claude/hooks/`) que
      recusa sobrescrever um `tasks/**/*.md` que já existe e tem `## Revisões`, com a mensagem "use Edit: Write apaga a seção Revisões
      (protocolo, item 5)". Teste com o arquivo com e sem a seção. A 10.0 e a 16.0 da F2 (e duas da X1) perderam rodadas assim
- [ ] (F2, retro, M4) **O ano esconde a escola, no `tenancy-guardian`.** Em `.claude/agents/tenancy-guardian.md`, "O que verificar", item 4,
      depois de "o teste quebra?", e na cópia gravada `tools/processo/harness/__fixtures__/revisores-antes/tenancy-guardian.verificar.md`
      (RF21; o `revisores.test.ts` exige as duas iguais): "Repository que filtra por escola e por ano: confira que o caso passa ao
      repository o ano e a turma da B, no contexto da A. Com o ano da A, o filtro de ano esconde a falta do de escola (validação da F2,
      `GradeRepository.aulasDaTurma`)." Aceita pelo Joaquim em 06/11/2026; o commit de documento foi recusado porque a cópia conta como
      código. Guardiões: `revisor-geral`, `test-engineer`
- [ ] (F2, retro, D85) **O arquivo do titular traz os atos de terceiros sobre ele**, por alvo e sem quem fez (D85). Vai na F2c, que já
      constrói o "por alvo" de `senha_provisoria.gerada` e `.usada` (`tasks/prd-acesso-e-convites/techspec.md`, §5): a Tech Spec dela,
      escrita antes da D85, ganha as quatro ações da F2 (`aluno.transferido`, `lista.transferida`, `usuario.nome_corrigido`,
      `lista.nome_corrigido`), o caminho de cada uma até o titular (`lista_nome` só depois de aprovado o nome) e o caso em
      `apps/api/test/arquivo-do-titular.int.test.ts` que prova o papel sem o id de quem fez. Dono: Arquiteto, na conferência da F2c
      — *levado em 07/11/2026 à Tech Spec da F2c (§5, "Arquivo do titular") e ao `cenarios.md` ("Arquivo do titular"); fecha com a tarefa*
- [ ] (acesso-e-convites, 11.0, privacy-guardian, 1ª) **O arquivo de quem fez o ato leva o `entidade_id` do aluno.** A leitura do arquivo por autor
      (`LEITURAS_DO_ARQUIVO.auditoria`, primeira consulta, que a 11.0 não alterou) devolve ao autor, por exemplo à coordenadora, as linhas
      `aluno.transferido` e `usuario.nome_corrigido` com o `entidade_id` igual ao id do aluno. Tirar o `entidade_id` dessas linhas, ou excluir as
      seis ações da leitura por autor quando o titular não é o alvo, muda o conteúdo do arquivo de outra pessoa: decisão de produto antes do
      código. Dono: Arquiteto
- [ ] (acesso-e-convites, 11.0, tenancy-guardian, 1ª) **O `else 'coordenação'` do `papel` atribui coordenação a qualquer ação sem ramo próprio.** Hoje só
      as duas ações da planilha de alunos caem nele, porque o `in (...)` da leitura é a lista fechada (`auditoria/acoes-por-alvo.ts`) e o caso
      "a lista fechada tem as seis ações" a prende. Se a lista crescer, trocar o `else` por um ramo por ação, ou por `else null` com teste, junto da ação
      nova. Dono: quem acrescentar a sétima ação
- [ ] (acesso-e-convites, 11.0, test-engineer, 1ª) **Virada de ano letivo na leitura da lista de nomes por alvo.** A leitura de `lista.transferida` e
      `lista.nome_corrigido` casa pela linha aprovada do aluno (`lista_nome.usuario_id`) e não filtra por ano letivo, o que acerta (o ato é do aluno em
      qualquer ano). Falta o caso com o aluno aprovado na lista de dois anos: semear um segundo ano letivo e duas linhas de lista. Dono: quem tocar a virada do ano
- [ ] (acesso-e-convites, 11.0, infra-guardian, 1ª) **A `auditoria_por_alvo_idx` (migrations 0046, 0048, que a recriou com a sétima ação na 18.0, e 0072, que a recriou com as nove na 5.0 da prova no papel) entra na pendência "antes do staging".** É o mesmo caso dos
      índices da 0025 e da 0026 (item "Migrations 0025, 0026 e 0027… antes do staging", acima): `create index` sem `concurrently` em `auditoria`, a tabela que mais
      cresce; a partir do staging vai com `concurrently`, fora de transação e fora do horário letivo, e o `migrar` roda com o `statement_timeout` de 2 s da consulta
      (`packages/core/src/db/migrate.ts`), que um índice em `auditoria` com volume real passa. Dono: quem abrir o staging
- [ ] (acesso-e-convites, 18.0, tenancy-guardian, 1ª) **O "Corrigir o e-mail" com o e-mail de um coordenador da mesma escola cria uma linha de professor na conta dele.** A unicidade
      do `usuario` é por escola, conta e papel, e a conta do coordenador não tem professor: a rota liga o professor a ela. Não vaza entre escolas. A 19.0 (a tela) **não decidiu**:
      mudar a resposta é mudar o contrato da rota, e a rota é da 18.0 (a 19.0 diz em "Fora do escopo" que não a toca). A tela já serve aos dois lados: o `CONFLITO` de hoje tem o
      texto "já é de um professor da escola…", e uma recusa futura do e-mail de coordenador voltaria com o mesmo código e o mesmo texto, sem dizer de quem é o e-mail (E11).
      Dono: o Joaquim, na validação do F2c (decisão de produto: coordenação que também dá aula pode ter o e-mail ligado ao professor?). **Registro do `privacy-guardian` (19.0, 1ª):** o mesmo
      `CONFLITO` deixa a coordenação descobrir se um e-mail é de algum professor da escola (enumeração dentro da mesma escola). O risco é baixo (fica dentro da escola, e quem pergunta é o
      lado controlador), o texto não diz qual dos dois casos é (E11) e o contrato é da 18.0; a regra 20, item 6, fica atendida para fora da escola. Decidir junto com o e-mail de coordenador (se o `CONFLITO` muda).
- [ ] (acesso-e-convites, 19.0, test-engineer, 2ª) **`corrigirComOEmail` de `PainelDoProfessor.test.tsx` devolve `leiturasAntes` 0 quando chamado sem a rede.** O caso "Enviar por e-mail" o chama sem a rede e não usa o valor; um caso futuro que o compare leria 0. Tornar o parâmetro obrigatório, ou devolver `undefined` sem a rede. Dono: quem tocar `PainelDoProfessor.test.tsx` na próxima tarefa de Professores
- [ ] (acesso-e-convites, 19.0, revisor-geral, 1ª) **O texto do e-mail que não serve continua no campo enquanto a pessoa digita outro.** Em `DialogoDeCorrigirEmail.tsx` o erro do `CONFLITO` só sai no envio seguinte
      (o `erro` do campo vem da falha, não do que se digita). Mudar é mudar comportamento e pede linha na tabela "Telas" do `cenarios.md`. Dono: o Joaquim, na validação do F2c (decisão de desenho)
- [ ] (acesso-e-convites, 19.0, frontend-reviewer, 1ª) **No celular, o rodapé do painel do professor empilha quatro botões alinhados à direita, com larguras diferentes.** O rodapé é o do `Sheet`
      (`apps/web/src/components/ui/`), componente compartilhado; o "Corrigir o e-mail" só entrou na pilha que já existia. Dono: a tarefa visual do `Sheet`
- [ ] (acesso-e-convites, 18.0, tenancy-guardian, 2ª) **O título do caso "e-mail de outro professor da escola…" de `apps/api/test/professores-corrigir-email.int.test.ts` fala em "conta criada que a transação desfaz".** O
      `revogado` para no passo (1) e nenhum caminho real cria conta e a desfaz; trocar por "sem gravar nada e sem conta nova". Só prosa. Dono: quem abrir o teste da 18.0
- [ ] (acesso-e-convites, 11.0, revisor-geral, 2ª) **`auditoria/acoes-por-alvo.ts` só pode importar tipo.** O `db/schema/auditoria.ts` o importa, e é o primeiro arquivo de `db/schema/` que
      importa módulo de fora do schema; o `drizzle-kit` o carrega pelo próprio carregador, que não resolve tudo o que o código resolve. Hoje funciona (`drizzle-kit generate`
      responde "No schema changes"). Avisar no topo do arquivo que ali só entra `import type` e constante, ou levá-lo para `db/schema/`. Dono: quem tocar o arquivo
- [ ] (F2c) **Devolução tardia do e-mail.** O "falhou" da F2c é só a recusa na entrega SMTP; o e-mail que volta depois
      espera o webhook do provedor de produção (`docs/decisoes-em-aberto.md`). Dono: Arquiteto, quando o provedor fechar
- [ ] (F2, retro, D86) **O `estado.ts` mostra a retro pendente ao lado da spec da vez.** Hoje, sem andar, `funcionalidadeDaVez`
      põe a concluída sem `retro.md` antes da primeira pendente, e o Orquestrador abre a seguinte pelo nome (passo 8, "A retro").
      Correção: a pendente vem antes, e o relatório ganha a linha `Retro pendente: <funcionalidade>`; na fase `sem-tarefas` com a
      retro pendente na árvore, o próximo passo diz "trazer a develop com a retro antes do criar-tasks". Casos novos em
      `tools/processo/estado.test.ts`. Não trava nada: o texto do `/seguir` já cobre. Guardiões: `revisor-geral`, `test-engineer`

## Da retrospectiva da F6d (correcao-e-atencao, 04/12/2026)

`tasks/prd-correcao-e-atencao/retro.md`. Aceitas pelo Joaquim em 04/12/2026 ("aprovo"). Os avisos A1 a A3 já aplicados; M1 e M2
entram por correção numa linha ociosa da F6e, antes da primeira tarefa dela (`/seguir`, passo 8, "A retro, ao lado da próxima spec",
item 5).

- [x] *(feito em 04/12/2026, correção `2026-12-04-faltando-arrow-e-references`)* (F6d, retro, M1) **O `--faltando` vê a comparação no corpo de uma arrow e o `REFERENCES` da migration.**
      `tools/processo/mutacoes.ts`: lista também (a) a arrow sem chaves cujo corpo é comparação (`=> a === b`, com `<`, `<=`, `>`,
      `>=`, `===` ou `!==` entre espaços), ao lado do `return-cmp`; (b) na migration `.sql`, a linha com `REFERENCES`, ao lado do
      `CHECK`, do `TRIGGER` e do `WHEN`. Casos em `mutacoes.test.ts` com o `correcoes.findLast((correcao) => correcao.questao ===
      indice + 1)` da 9.0 e a FK `gabarito_corrigido_artefato_do_ano_da_escola_fk` da 0073 (1.0). Na F6d, as duas linhas do grupo A.
      Guardiões: `revisor-geral`, `test-engineer` e os que o `portao-local.ts revisores` pedir
- [x] (F6d, retro, M2) *(feito em 04/12/2026, correção `2026-12-04-explain-com-volume-na-juncao`)* **Os `EXPLAIN` com volume em toda tabela da junção.** Correção que audita os ~27 `*.int.test.ts` com
      `EXPLAIN` (`grep -rl -i explain --include='*.int.test.ts' apps packages infra`) e, nos que semeiam volume só na tabela medida
      ou não semeiam, põe na transação desfeita o volume de toda tabela da junção, o `analyze` delas e o `expect` de que o volume
      existe, como `2026-12-01-explain-extensao` e `2026-12-01-plano-da-trava-da-prova`. A prova não afrouxa; nada fica no banco.
      Cinco correções do mesmo tipo em nove dias (23/11, 28/11 duas, 01/12 duas) e o C2 da F6b. Guardiões: `test-engineer`,
      `infra-guardian`, `revisor-geral` e os que o `portao-local.ts revisores` pedir
- [ ] (correção faltando-arrow-e-references, revisor-geral, rodada 1, 04/12) **O `arrow-cmp` não vê o corpo que continua na linha de baixo do `=>`:** o `--faltando` lê uma linha por vez; a linha que escapar assim é este limite, escrito no comentário de `arrowComComparacao`. O caso "o corpo que continua na linha de baixo do =>, que é o limite" (`mutacoes.test.ts`) registra o limite e não o prova (revisor-geral e test-engineer, rodada 2): quem atender toca o caso, e se a linha seguinte passar a ser lida ele vira positivo (retro)

## Da retrospectiva da F6e (atencao-na-turma, 05/12/2026)

`tasks/prd-atencao-na-turma/retro.md`. Aceitas pelo Joaquim em 05/12/2026 ("aprovo"). Os avisos A1 a A4 já aplicados; M1 e M2
entram por correção numa linha ociosa da próxima spec, antes da primeira tarefa dela (`/seguir`, passo 8, "A retro, ao lado da
próxima spec", item 5). M3 recusada: só volta se a repetição do `merge=union` aparecer num `techspec.md`.

- [x] *(feito em 05/12/2026, correção `2026-12-05-infra-guardian-escola-fora-da-estatistica`)* (F6e, retro, M1) **O `infra-guardian` pede a medida com a escola fora da estatística.** Em `.claude/agents/infra-guardian.md`,
      "O que verificar", item 7, acrescentar ao fim: "A consulta com junção que roda logo depois de a escola ou o lote nascer
      (importação, convite, virada, aprovação) tem medida com a escola fora da estatística, ou é escrita em leituras de uma tabela
      só, que não dependem da estimativa do planejador. Medida só com `analyze` não prova esse caso." A lista de guardião com veto
      é comparada com `tools/processo/harness/__fixtures__/revisores-antes/infra-guardian.verificar.md` (RF21,
      `revisores.test.ts`), que só muda por tarefa própria: a correção regrava essa gravação com o item novo e acrescenta a
      exceção ao comentário do topo do teste, como a da 4.0 de nomes-de-mercado. Na F6e, três consultas: `paraReimportar` 1,3 s,
      `daVirada` 2,1 s, `AtencaoRepository.acertos` ~900 ms, contra 2 s. Guardiões: `revisor-geral`, `test-engineer`,
      `infra-guardian` e os que o `portao-local.ts revisores` pedir
- [x] *(feito em 05/12/2026, correção `2026-12-05-acertos-com-estatistica-velha`)* (F6e, retro, M2) **A `AtencaoRepository.acertos` com a estatística velha.** Medir a consulta (`/atencao` e a ficha) com a
      escola fora da estatística e as tabelas dadas como vazias, no volume do teto (200 lotes aprovados, 45 alunos), pelo
      repository; se passar de 500 ms (a meta da ficha), reescrever em leituras de uma tabela juntadas no service, como
      `2026-12-05-transferencia-501-estoura-prazo-na-esteira` e `2026-12-05-lista-da-virada-em-laco-aninhado`. Fecha o item da 6.0
      em "Da atencao-na-turma, tarefa 6.0" (o "Conferir o plano dessa consulta com estatística velha") e a cópia dele em "tarefa
      10.0, fora dela". Antes do piloto: a primeira escola entra com a estatística vazia. Guardiões: `infra-guardian`,
      `tenancy-guardian`, `test-engineer`, `revisor-geral` e os que o `portao-local.ts revisores` pedir

## Da retrospectiva da F6b (prova-no-papel, 01/12/2026)

`tasks/prd-prova-no-papel/retro.md`. Aceitas pelo Joaquim em 01/12/2026 ("aprovo"). Os avisos A1 a A9 e a M1 já aplicados; M2 a M5
mudam código de processo e entram por correção, antes da primeira tarefa da F6d (`/seguir`, passo 8, "A retro, ao lado da próxima
spec", item 5), junto das M1 e M2 da F6 e da M1 da F5b.

- [x] *(feito em 01/12/2026, correção `2026-12-01-processo-da-retro-f6b`)* (F6b, retro, M2) **O `--faltando` vê o `return` com comparação, o limite do zod e o check da migration.**
      `tools/processo/mutacoes.ts`, na mesma correção da M1 da F6 e da M1 da F5b: lista também (c) o `return` com `<`, `<=`, `>`,
      `>=`, `===` ou `!==` entre espaços; (d) em `packages/shared/src`, a linha nova com `.min(`, `.max(`, `.length(`,
      `.nonnegative(`, `.positive(`, `.int(`, `.regex(` ou `z.uuid(`; (e) na migration `.sql`, a linha nova com `CHECK (`, `TRIGGER`
      ou `WHEN (`. Casos em `mutacoes.test.ts` com a anisotropia da 14.0, um esquema da 2.0 e o gatilho `UPDATE OF` da 1.0 da F6b.
      Guardiões: `revisor-geral`, `test-engineer` e os que o `portao-local.ts revisores` pedir
- [x] *(feito em 01/12/2026, correção `2026-12-01-processo-da-retro-f6b`)* (F6b, retro, M3) **Divergência sem o `cenarios.md` deixa o portão vermelho.** `tools/processo/portao-local.ts`: quando a pasta
      da spec tem `cenarios.md`, cada linha de "Divergências resolvidas nesta tarefa" cita na coluna "Onde está na spec" o
      `cenarios.md` ou diz `cenarios.md: não descreve`; sem isso, vermelho com a linha. Caso em `portao-local.test.ts`. Na F6 (5.0)
      e na F6b (7.0, 16.0, 19.0), quatro reprovações do `revisor-geral`. Guardiões: `revisor-geral`, `test-engineer`
- [x] *(feito em 01/12/2026, correção `2026-12-01-processo-da-retro-f6b`)* (F6b, retro, M4) **Migration de gatilho, check ou índice puxa os testes que escrevem na tabela.** `tools/processo/portao-local.ts`,
      na mesma correção da M2 da F6: com migration que cria ou muda gatilho, check ou índice, o portão soma aos alvos os
      `.int.test.ts` que escrevem na tabela por SQL direto (`update <tabela>`, `insert into <tabela>`), os que fazem `EXPLAIN` sobre
      ela e os que citam o número da migration que a nova substitui. Na F6b, `check-envio-na-0068` (1.0) e
      `encerrar-provas-com-modo-imutavel` (3.0), duas esteiras vermelhas. Caso em `portao-local.test.ts`. Guardiões: `revisor-geral`,
      `test-engineer`, `infra-guardian`
- [x] *(feito em 01/12/2026, correção `2026-12-01-processo-da-retro-f6b`)* (F6b, retro, M5) **O hook recusa laço de espera com `pgrep -f`.** `tools/processo/hook-revisoes.ts`, modo `portao`: recusar o
      Bash com `until` ou `while` e `pgrep -f`, com a mensagem "o padrão casa com o próprio laço; espere a notificação do segundo
      plano ou use `kill -0 <pid>`". Caso em `hook-portao.test.ts`. A proibição escrita no `executar-task` desde 18/10 não segurou a
      9.0 da F6 (106 min) nem a 4.0 da F6b (30 min). Guardiões: `revisor-geral`, `test-engineer`

Da correção `2026-12-01-processo-da-retro-f6b` (1ª rodada, recomendações sem aplicar; o documento está em `tasks/correcoes/2026-12-01-processo-da-retro-f6b.md`):

- [ ] (correção `processo-da-retro-f6b`, tenancy-guardian, 1ª) **O `portao-local.ts revisores` não pede o `tenancy-guardian` quando o diff fica em `tools/processo/`
      e só lê `.sql` como texto.** Hoje a palavra "migration" no código de processo convoca o guardião de isolamento, e o `privacy-guardian` e o
      `conformidade-reviewer` entram do mesmo jeito. Muda quem o portão convoca: uma correção própria, com caso em `portao-local.test.ts`
- [ ] (correção `processo-da-retro-f6b`, infra-guardian, 1ª) **`migrations-puxam-testes.ts` puxa todo `*.int.test.ts` com `explain` e o nome da tabela em
      qualquer ponto.** Numa tabela de nome comum (`aula`, `entrega`) o portão da tarefa fica mais pesado. Gatilho: na retro da spec que traz a
      primeira migration depois desta, se o tempo do portão subir, exigir que o nome da tabela esteja numa linha com `from`, `join`, `update` ou `into`
- [ ] (correção `processo-da-retro-f6b`, conformidade-reviewer, 1ª) **Confirmar, com uma migration real em tabela de nota, que `mvp-tables.int.test.ts` é puxado.**
      A conferência é da validação da primeira spec que mexer na constraint ou no gatilho de autor da nota (regra 70, item 1): a linha `▶ … entra nos alvos`
      tem de citá-lo. Esta correção não tem migration
- [ ] (correção `processo-da-retro-f6b`, revisor-geral, 1ª) **Descrever o portão novo em `.claude/rules/40-testes.md`, seção "O portão".** A skill
      `executar-task` já conta (o laço com `pgrep -f` recusado, os testes que a migration puxa, a divergência sem `cenarios.md`, o que o `--faltando` lê);
      a regra ainda não: o parágrafo do portão da tarefa cita só os e2e que citam texto removido. Edição de regra, uma correção própria
- [ ] (correção `processo-da-retro-f6b`, test-engineer, 1ª) **O `EXPRESSAO_REGULAR` de `tools/processo/mutacoes.ts` não aceita `=>` antes de `/…/`.** Foi
      por isso que o `.for(` e o `return-cmp` passaram calados no `--faltando` desta correção (os dois operadores novos, que a ferramenta ainda não via).
      Mexe na leitura de toda linha do `--faltando`: correção própria, com caso para `=> /…/.test(x)` e para a divisão `a / b / c`
- [ ] (correção `processo-da-retro-f6b`, test-engineer, 1ª) **Os testes de `testesDasMigrations` sobre a árvore real quebram se alguém editar os arquivos que citam.**
      "a 0071 da F6b puxa o teste do worker" (`encerrar-provas.int.test.ts`), "a 0068, o `EXPLAIN` da Semana" e o de "só testes de integração" leem a árvore
      de verdade: trocar por fixture em repositório temporário, como o caso das duas migrations que puxam o mesmo teste
- [ ] (correção `processo-da-retro-f6b`, revisor-geral, 2ª) **O hook lê a crase com espaço dentro e o `done>log` sem espaço.** Em
      `tools/processo/comando-git.ts`, `comandosDoShell` parte a crase nas palavras, e `comandosDeSubstituicao` só a acha quando cabe numa
      palavra: `until [ -z \`pgrep -f vitest\` ]; do sleep 5; done` ainda passa. E o `done>log`, sem espaço, não fecha o laço, e o `pgrep -f` de
      depois é recusado como se estivesse dentro dele (recusa demais, não deixa passar nada). Conserto: reconhecer a crase antes de partir o
      comando e ler o `done` colado em redirecionamento; ou escrever o limite no docstring de `esperaComPgrepNoLaco` e pôr as duas formas entre os
      casos de `hook-portao.test.ts`. A skill manda esperar por `kill -0`, então não é urgente. Guardiões: `revisor-geral`, `test-engineer`
- [ ] (correção `processo-da-retro-f6b`, test-engineer, 2ª) **Uma segunda mutação do `includes(true)` de `esperaComPgrepNoLaco`.** Trocar
      `abertos.includes(true)` por `abertos.length > 0` fica vermelho em "o pgrep -f num for, que não espera nada" e fixa a diferença entre o `for`
      e o laço de espera, que hoje só o bloco que tira a linha inteira prova. Entra na próxima tarefa ou correção que tocar `comando-git.ts`

## Da retrospectiva da F6 (avaliacao-e-correcao, 29/11/2026)

`tasks/prd-avaliacao-e-correcao/retro.md`. Aceitas pelo Joaquim em 29/11/2026 ("aprovo"). Os sete avisos já aplicados; M1 e M2 mudam
código de processo: entram por correção (a M1 junto da M1 da F5b, no mesmo arquivo); a M3 foi recusada pela recomendação.

- [x] *(feito em 01/12/2026, correção `2026-12-01-processo-da-retro-f6b`)* (F6, retro, M1) **O `--faltando` vê o ternário dentro de template e a trava de linha.** `tools/processo/mutacoes.ts`: (a)
      `semTextoLiteral` mantém o código de `${…}` dos templates e só apaga o texto fixo; (b) `OPERADORES_DE_CONDICAO` ganha o `.for(`.
      Casos em `mutacoes.test.ts`: o ternário da 8.0 da F6 e o `.for('update', { of })` da 1.0 aparecem no `--faltando`. Eram duas das
      sete linhas sem prova da F6 que a ferramenta podia ver. Guardiões: `revisor-geral`, `test-engineer` e os que o
      `portao-local.ts revisores` pedir
- [x] *(feito em 01/12/2026, correção `2026-12-01-processo-da-retro-f6b`)* (F6, retro, M2) **Migration de índice puxa os testes de `EXPLAIN` da tabela.** `tools/processo/portao-local.ts`: quando a árvore
      traz migration que cria ou apaga índice, o portão soma aos alvos os testes de integração que fazem `EXPLAIN` sobre a tabela do
      índice. Caso em `portao-local.test.ts`. Na F6, o índice da 1.0 quebrou o `EXPLAIN` de `semana-itens.int.test.ts` e só a esteira
      viu, duas vezes (`8778bddb`, `5e4d7867`). Guardiões: `revisor-geral`, `test-engineer`, `infra-guardian`
- [x] (F6, retro, item do `estado.md`; feito: `e2e/support/assets-diretos.ts`, conferido na retro da F6b) **Auxiliar de `/assets/**` no e2e.** A interceptação está repetida em `e2e/aluno-prova.spec.ts` e
      `e2e/professor-prova.spec.ts` (correção `e2e-professor-prova-no-prazo`). Gatilho: o terceiro spec que precisar dela vira o
      auxiliar em `e2e/support/`, e os dois passam a usá-lo
- [ ] (F6, retro, item do `estado.md`; `privacy-guardian`, 2ª de `textos-do-tutor-na-prova`) **Nenhum texto do aluno fala do tempo de
      outro aluno.** Caso de unidade barato: nenhum texto de `apps/web/src/areas/aluno/` nem de
      `packages/shared/src/errors/messages.ts` contém "quem recebeu mais" nem outra forma de dizer que algum colega tem tempo
      adicional. Hoje a frase só existe na área da professora (`apps/web/src/areas/professor/atividades/aprovar.ts`,
      `AtividadesDaTurma.tsx`), que concedeu o tempo. Guardiões: `privacy-guardian`, `test-engineer`

## Da retrospectiva da F5b (reserva-e-avaliacao, 23/11/2026)

`tasks/prd-reserva-e-avaliacao/retro.md`. Aceitas pelo Joaquim em 23/11/2026 ("aprovo"). Os quatro avisos já aplicados; M1 e M2 mudam
código de processo: entram por correção.

- [x] *(feito em 01/12/2026, correção `2026-12-01-processo-da-retro-f6b`)* (F5b, retro, M1) **O `--faltando` lê `infra/scripts/`.** `tools/processo/mutacoes.ts`, `ehArquivoDoFaltando`: aceitar também
      `infra/scripts/**/*.ts` (fora teste e `.d.ts`), como já aceita `tools/`; o RF17 (`exigenciaDeMutacao`) continua só com
      `apps/*/src` e `packages/*/src`. Caso em `mutacoes.test.ts`: um diff com condição nova em `infra/scripts/carga.ts` aparece no
      `--faltando`. Na F5b, o `.some` → `.every` de `reprovadoPeloIndisponivel` (9.0) escapou da ferramenta e virou escalada.
      Guardiões: `revisor-geral`, `test-engineer` e os que o `portao-local.ts revisores` pedir
- [ ] (F5b, retro, M2; menor 5 da validação) **A retomada do mesmo subagente sem veredito não vira rodada.**
      `tools/processo/documento-de-revisao.ts`, `registrar`: se o `agent_id` é o da última rodada daquele revisor no documento e a
      mensagem não traz veredito, não gravar rodada, achado nem índice; com veredito, segue como hoje. Caso em `revisoes.test.ts`, com
      a linha da 1.0 da F5b (`llm-integrator`, rodada 2 "SEM VEREDITO", mesmo agente, 5 s depois). A linha falsa conta rodada e pode
      escalar. Guardiões: `revisor-geral`, `test-engineer` e os que o `portao-local.ts revisores` pedir

## Da retrospectiva da F5a (camada-ia, 22/11/2026)

`tasks/prd-camada-ia/retro.md`. Aceitas pelo Joaquim em 22/11/2026 ("aprovo"). Os cinco avisos, a M1 e a M2 já aplicados; M3 e M4 mudam
código de processo: entram por correção, a M4 quando uma linha estiver ociosa.

- [ ] (F5a, retro, M3) **O portão puxa a lista de rotas quando o diff toca um controller.** `tools/processo/inventarios-do-portao.ts`: uma linha
      nova em `INVENTARIOS_DO_PORTAO`, `apps/api/src/**/*.controller.ts` → `apps/api/test/ops-escola.int.test.ts` (`ROTAS_PERMITIDAS`) e
      `apps/api/test/operacao-isolamento.int.test.ts` (`ROTAS_COM_SESSAO_DE_OPERADOR`). Caso: o diff com um controller alterado alcança os dois
      inventários. Na F5a, as rotas `PUT …/orcamento-ia` da 3.0 ficaram quatro horas escondidas atrás do teto da integração e custaram uma
      correção; é a família da M2 da F4. Guardiões: `revisor-geral`, `test-engineer` e os que o `portao-local.ts revisores` pedir
- [ ] (F5a, retro, M4) **O teste da trava da seção "Revisões" não depende da máquina calma.** É o item (d) do resto da M2 da X6, abaixo:
      os dois casos da trava de `tools/processo/revisoes-nao-se-perdem.test.ts` seguram até o `comTrava` desistir (10 s) e afirmam saída diferente
      de 0 e o documento intacto, em vez de esperar 2.500 ms e dar o processo por vivo. Caiu uma vez sob carga, no portão da L1 (22/11). Correção
      de teste intermitente. Guardiões: `revisor-geral`, `test-engineer`, `conformidade-reviewer`

## Da retrospectiva da F4b (classificacao-bncc, 20/11/2026)

`tasks/prd-classificacao-bncc/retro.md`. Aceitas pelo Joaquim em 20/11/2026 ("aprovo"). Os cinco avisos, a M2 e a M6 já aplicados; M1, M3, M4 e
M5 mudam código de processo: entram por correção. **Antes das tarefas da F5, o Orquestrador faz a M2 e a M4 da X6 (abaixo, aceitas em 17/11 e
abertas):** as duas causas voltaram na F4b (a 4.0, a 5.0 e a 7.0 perderam a 1ª rodada da seção "Revisões"; a 13.0 reprovou no `and(` de várias
linhas). A M2 da F4 (o inventário no portão) vem logo depois: é a família de três dos quatro vermelhos de código da esteira desta spec.

- [x] *(feito na correção `2026-11-21-divergencia-cobra-cada-arquivo`)* (F4b, retro, M1) **A divergência que fica só na tarefa para a rodada antes dos revisores.** `tools/processo/divergencias.ts`: o aviso lê
      a coluna "Onde está na spec" de cada linha nova e cobra cada arquivo que ela cita (`techspec.md`, `cenarios.md`, o documento da seção 11),
      e não "um dos dois mudou"; com `arquivo:linha` citado, cobra que o diff toque aquele trecho. O aviso sai também em `portao-local.ts
      revisores`, e o `revisar-tarefa`, passo 1.3, manda `DEVOLUÇÃO` com a linha e o arquivo, sem chamar revisor. Casos: a linha que cita os dois
      com só um mudado; a que cita `cenarios.md:140` com o diff em outro trecho. Na F4b, 5 reprovações do `revisor-geral` em 4 tarefas e uma
      escalada. Guardiões: `revisor-geral`, `test-engineer`
- [x] (F4b, retro, M3) **O commit de código de processo fora de tarefa é recusado em qualquer sessão.** `tools/processo/portao.ts`
      (`decidirCommit`): todo commit de sessão do Claude Code, o Orquestrador incluído, passa pela conta do `conferir-entregas`
      (`ehCodigoParaAEsteira`); arquivo de código sem `(tarefa N.0)` ou `(correção <slug>)` é recusado, com o caminho (abrir a correção:
      `docs/aia/ouro-retido/` leva o `conformidade-reviewer`; ou pedir ao Joaquim o commit no terminal dele, com `Fora do processo:`). Casos: o
      commit do Orquestrador só com `docs/aia/ouro-retido/x.json`, recusado; o mesmo com `(correção …)`, aceito. Na F4b, `3209137c` e `080e774f`
      deixaram o `verificar` vermelho em 14 execuções e cego três dias. Guardiões: `revisor-geral`, `test-engineer` *Feita na correção `2026-11-21-commit-de-processo-fora-de-tarefa` (21/11/2026).*
- [x] (F4b, retro, M4) **O censo lê a execução mais nova com o e2e verde**, na mesma correção da M3. `tools/ci/esteira.ts --censo`: a execução
      mais nova com todas as fatias de e2e verdes, mesmo com outro job vermelho, dizendo no topo qual leu e o que estava vermelho nela. Caso com
      `verificar` vermelho e e2e verde. Guardiões: `infra-guardian`, `revisor-geral`, `test-engineer` *Feita na correção `2026-11-21-commit-de-processo-fora-de-tarefa` (21/11/2026).*
- [x] (F4b, retro, M5) **O achado grava caminho relativo.** `tools/processo/documento-de-revisao.ts` (`semCaminhoDaMaquina`; o código do hook mora nele, e não em
      `revisoes.ts`, que só reexporta): ao gravar o bloco em `achados/` e a linha de `achados/indice.md`, a raiz do checkout
      (a do andar ou da linha, `…/.maestri/floors/<andar>/`) sai, e o caminho fica relativo à raiz do repositório. Caso: o achado com o caminho
      absoluto de uma linha sai relativo. O repositório é público. Guardiões: `revisor-geral`, `test-engineer` *Feita na correção `2026-11-21-achado-com-caminho-relativo` (21/11/2026).*
- [ ] (correção `2026-11-21-achado-com-caminho-relativo`, revisor-geral, test-engineer e privacy-guardian, 1ª, 21/11/2026) **O histórico e o que o prefixo não alcança.**
      (1) **O histórico continua público**: os milhares de caminhos com `/home/` já gravados em `tasks/*/achados/` (e as linhas de `achados/indice.md`) seguem no repositório;
      limpar é um script de uma vez (`semCaminhoDaMaquina` sobre cada arquivo, sem raiz) e decidir se reescreve o histórico do git, que é outra conversa (o repositório é público
      desde a F0). (2) O que a limpeza deixa: `/home/<usuário>/.claude/projects/-home-<usuário>-Documents-git-Educa-ia/memory/…` perde só o prefixo e vira `.claude/projects/-home-<usuário>-…`,
      com o usuário ainda dentro e **parecendo caminho do repositório**; `/tmp/claude-<uid>/-home-<usuário>-…/scratchpad/…` e `~/Documents/git/Educa-ia/…` ficam inteiros e expõem a
      estrutura de pastas. Pedir ao revisor que cite o caminho relativo é mais barato que tirar tudo na saída (a Mesa passa a pedir no prompt, desde a 2ª rodada desta correção).
      (3) **A raiz sozinha seguida de ponto final não é trocada** (`o cwd é /home/u/Documents/git/Educa-ia.`): o `.` em `(?![\w.-])` de `semCaminhoDaMaquina` a deixa inteira, e no térreo nada mais a pega.
      Trocar por `(?![\w-]|\.[\w-])`, com o caso `semCaminhoDaMaquina('cwd /srv/x/y.', '/srv/x/y')` e o bloco de mutação (`revisor-geral` e `test-engineer`, 2ª). (4) **A rota HTTP com um segmento igual
      ao de uma pasta do repositório** (`/api/docs/x`, `/v1/tasks/…`) perde o começo até esse segmento: `DA_RAIZ_DO_REPOSITORIO` não distingue rota de caminho; está dito em "O que fica de fora" do documento
      da correção, e só pesa se um revisor citar rota assim (`test-engineer`, 2ª). Exigir que a base termine num checkout conhecido foi recusado nesta correção, por mudar comportamento.
      (Dono: Joaquim e `privacy-guardian`; o Arquiteto na retro)

## Da correção 2026-11-21-commit-de-processo-fora-de-tarefa (M3 e M4 da retro da F4b), fora dela

- [ ] (correção `2026-11-21-commit-de-processo-fora-de-tarefa`, infra-guardian e test-engineer, 1ª, 21/11/2026) **`ultimaComE2eVerde` faz um `gh run view --json jobs` por execução terminada, até as 30 do `--limit`.** Com o e2e vermelho por muito tempo são até 30 chamadas por censo: pedir os jobs junto do `gh run list`, ou parar depois de N execuções sem e2e verde, e anotar o teto. Muda o custo e o contrato do `--censo`, e só pesa com e2e vermelho por muito tempo; não bloqueia
- [ ] (idem, conformidade-reviewer, 1ª) **Gerar a mensagem de recusa do `portao.ts` a partir da tabela de `guardioes-por-caminho.ts`**, em vez de escrever à mão que `docs/aia/ouro-retido/` leva o `conformidade-reviewer`. Muda o desenho da mensagem e o seu teste; hoje a mensagem e a tabela concordam
- [ ] (idem, conformidade-reviewer, 1ª) **Nota para a retro: o commit por `env -u`, script ou `sh -c` não passa pelo `PreToolUse`**; só a esteira (`conferir-entregas`) segura o ouro da AIA. Já valia em sessão de papel, e o documento da correção declara o limite; não é regressão
- [ ] (idem, revisor-geral, 1ª) **`tasks/prd-harness/prd.md:55`: o RF9 diz "na última esteira verde da spec".** Nota de revisão apontando a M4 da F4b (o censo lê a execução mais nova com o e2e verde). Dono: Arquiteto; o PRD é documento dele, e a nota depende de o Joaquim aceitar a mudança
- [ ] (idem, revisor-geral, 1ª) **`.github/workflows/ci.yml:186`: o comentário diz "última execução verde"**, junto do item acima. A correção o deixou como está, porque tocar `.github/` caduca todos os revisores por um comentário; entra na próxima que mexer no `ci.yml`
- [ ] (idem, revisor-geral, 2ª) **`tasks/prd-harness/techspec.md:196-197`: a frase "mesmo com outro job vermelho, o `verificar` por exemplo, que o `gh run view --json jobs` diz" ficou truncada.** Sugestão: "e o que estava vermelho vem do `gh run view --json jobs`". Junto dos dois itens acima: é texto de documento já aprovado, e mexer nele agora anularia as seis aprovações por uma frase
- [ ] (idem, test-engineer, 2ª) **O documento da correção descreve os dois casos novos de `hook-portao.test.ts` sem citar o nome deles** ("sem papel, passa calado: $etiqueta" e "sem papel (%s), o desvio com -a não é negado como desvio…"). É a validação que liga linha a teste; o RF não depende disso

## Da retrospectiva da X6 (reengenharia-continuacao, 17/11/2026)

`tasks/prd-reengenharia-continuacao/retro.md`. Aceitas pelo Joaquim em 17/11/2026 ("aprovo"). Os quatro avisos, a M5 e a M6 já aplicados; M1 a
M4 e M7 mudam código de processo: entram por correção. **Antes das tarefas da F4b, o Orquestrador faz a M3 da F4 (abaixo, aceita em 15/11 e
ainda aberta):** os workers de pé voltaram na 9.0 da X6, com 14 e 17 de 31 vermelhos na integração ao lado da vitrine. A M4 da F4 vai com a M7.

- [ ] (X6, retro, M1) **A catraca reprova a soma acima do `TETO`, não abaixo.** `tools/guardas/catraca.ts` e `catraca.test.ts`: `somasForaDoTeto`
      reprova só soma > `TETO`; a soma abaixo vira aviso informativo, e o Orquestrador baixa o `TETO` no fechamento da spec, num commit só, depois do
      último encontro. A comparação por arquivo com o HEAD continua reprovando a supressão que cresce. O caso "uma supressão a menos sem baixar o
      `TETO` reprova" vira "passa, com o aviso". Na X6, com linhas em paralelo: 4 correções, 2 divergências de portão e 1 vermelho. Guardiões:
      `revisor-geral`, `test-engineer`
- [x] *(feito na correção `2026-11-20-revisoes-nao-se-perdem-por-script`, 20/11/2026)* (X6, retro, M2) **A seção "Revisões" não se perde por script.** `tools/processo/hook-revisoes.ts`: a cada linha escrita, uma cópia da tabela
      em `.processo/` (fora de `tasks/`, sem commit); antes do commit e a cada linha nova, a linha que sumiu do documento volta e o hook avisa.
      Casos: o documento reescrito por script sem a seção, e com a seção sem uma rodada. Na X6, a 2.0, a 7.0 e a 10.0 perderam a 1ª rodada
      por `python3 … open(p,'w')` no Bash (o limite declarado da correção `write-sobre-revisoes`). Guardiões: `revisor-geral`, `test-engineer`
- [ ] (X6, retro, M2, resto da correção `2026-11-20-revisoes-nao-se-perdem-por-script`) **O que a Mesa recomendou e a correção não aplicou.** (a) A cópia
      da tabela devolve linha alterada à mão como a original, ao lado da alterada (limite (d) do documento da correção): comparar o veredito da
      cópia com o do documento quando data e revisor são os mesmos e **recusar** o commit (não só avisar: REPROVADA trocada à mão por APROVADA
      anula o veto sem rastro), e dizer a regra no `protocolo.md`; (b) centralizar a saída do `systemMessage` do `hook-revisoes.ts` quando
      houver uma segunda chamada; (c) apagar o `.tmp` quando o `writeFileSync` do temporário falhar (`try`/`finally`) e limpar `.tmp` antigo de
      `.processo/revisoes/`, e dar prazo à cópia, que hoje não expira (limite (e)); (d) os dois casos da trava de
      `revisoes-nao-se-perdem.test.ts` esperam 2500 ms e dão o processo por vivo: segurar a trava até o `comTrava` desistir (10 s) e afirmar saída
      diferente de 0 e documento intacto, para a mutação "sem trava" não sobreviver numa máquina carregada; (e) no caso em paralelo, um comentário
      apontando para os dois casos da trava, e afirmar o que o `portao` fez (devolveu a linha ou não achou nada a devolver). (a) só entra se a
      linha alterada à mão aparecer na retro. Guardiões: `revisor-geral`, `test-engineer`, `conformidade-reviewer`
- [ ] (X6, retro, M3) **O gancho recusa o laço de espera com `pgrep`.** PreToolUse de Bash e de Monitor recusa (saída 2) o comando com
      `while`/`until` e `pgrep -f`, com "rode com `run_in_background` e espere o aviso do fim". Caso para o laço recusado e para o `pgrep` solto,
      que passa. Uma hora parada na 8.0 da X6, como na F4. Guardiões: `revisor-geral`, `test-engineer`
- [x] *(feito em 20/11/2026, correção `2026-11-20-faltando-junta-and-de-varias-linhas`)* (X6, retro, M4) **O `--faltando` junta as linhas de um `and(`/`or(` de várias linhas** antes de partir em termos (a recomendação da correção
      `faltando-termo-a-termo`, na seção da F2c abaixo). Reprovou a 9.0 da X6 (`this.#semResposta(),`). Guardiões: `test-engineer`, `revisor-geral`
- [ ] (da correção `2026-11-20-faltando-junta-and-de-varias-linhas`, tenancy-guardian e privacy-guardian 2ª, junto do item (a) do `faltando-termo-a-termo`) **O `--faltando` casa o argumento de `and(`/`or(` de
      várias linhas pelo texto, e o `t.escolaId === escolaId &&` partido em duas linhas escapa dele.** (1) o bloco que tira `eq(t.escolaId, escolaId),` de uma consulta cobre o igual de todas as outras do
      arquivo: casar pela linha mais o texto quando o argumento tiver `escolaId` ou `anoLetivoId`; (2) o `&&`/`||` com os operandos em linhas diferentes, o limite (c) do passo 2 do `executar-task`, que alcança a
      cláusula de escopo da regra 10. Os dois mudam comportamento e contrato do `--faltando`; o limite já está escrito (comentário de `argumentosDeVariasLinhas`, passo 2 do `executar-task`) (dono: Arquiteto)
- [ ] (da correção `2026-11-20-faltando-junta-and-de-varias-linhas`, revisor-geral 2ª) **Os limites novos do `--faltando` no `task-template.md`** (linha 103, autoconferência 1): o `or(` de dentro com o primeiro
      argumento na linha da abertura, a crase aninhada em `${}` e o bloco que casa pelo texto; o comentário de `mutacoes.ts` que remete à "autoconferência 1 do `criar-tasks`" ganha o mesmo ajuste quando o template
      ganhar a frase. E, na próxima correção que tocar `mutacoes.ts` (revisor-geral 2ª): `itensDaLinhaDeArgumento` recebe `argumentos` à parte, igual a `nova.argumentos`, e uma fonte só basta; e uma frase no
      comentário dela: na primeira linha de um argumento de várias linhas com condição, a condição só sai com um bloco que tire o argumento inteiro (dono: Arquiteto)
- [ ] (da correção `2026-11-20-faltando-junta-and-de-varias-linhas`, test-engineer 2ª) **Dois blocos de mutação de cobertura que já existe em teste:** a janela de 4 caracteres do `#abrir` do leitor de
      argumentos (`- 4` → `- 3`, e sem o `Math.max`; os casos de `argumentosDeVariasLinhas`, o `brand(` e o `and(` no começo do arquivo já a cobrem), e o `every` → `some` de `continuacao` em
      `itensDaLinhaDeArgumento` (um caso com a linha de um grupo de dentro com vários argumentos). Entram na próxima correção que tocar `mutacoes.ts` (dono: Implementador)
- [ ] (X6, retro, M7) **O teto de cada job da esteira, com aviso e conta,** junto da M4 da F4, na mesma correção: o `/N` do nome derivado de
      `strategy.job-total` nos jobs com matriz (unidade, infra, e2e, e a integração, que virou três fatias na correção `2026-11-21-integracao-no-teto-da-esteira`), e a anotação "perto do teto" no resumo de `tools/ci/unidade.ts`, como a
      de `tools/ci/e2e.ts`. Três specs seguidas com um job passando do teto sem aviso (a fatia do e2e na F2c e na F4, o infra de 45 min na F4, o
      `verificar` de 15 min na X6). Guardiões: `infra-guardian`, `revisor-geral`, `test-engineer`

## Da retrospectiva da F4 (ingestao-do-material, 15/11/2026)

`tasks/prd-ingestao-do-material/retro.md`. Aceitas pelo Joaquim em 15/11/2026 ("aprovo"). Os cinco avisos já aplicados; M1 a M4 mudam código de
processo: entram por correção. **Antes das tarefas da X6, o Orquestrador faz a M1 e a M2 da F2c (abaixo), aceitas em 11/11 e ainda abertas:** as
duas causas voltaram na F4 (3 das 6 cláusulas sem prova, e a 9.0 perdeu a 1ª rodada inteira da seção "Revisões").

- [ ] (F4, retro, M1) **O portão confere o que o documento cita.** Aviso informativo do portão, como o `--faltando` e o de divergências, em
      `tools/processo/` ao lado de `divergencias.ts`: (a) cada `arquivo` › "nome…" da tabela "Testes que provam a regra" cujo começo do nome não
      está no arquivo; (b) linha nova de "Recomendações sem aplicar" com destino `TODO.md` quando o `TODO.md` não mudou desde a base. Na F4, 10
      bloqueantes em 8 tarefas por documento que afirmava o que a árvore não tinha (6.0 e 8.0 pelo caso renomeado, 12.0 pelo destino). Caso de
      teste para cada lado. Guardiões: `revisor-geral`, `test-engineer`
- [x] *(feito na correção `2026-11-21-inventario-no-portao`, 21/11/2026: `tools/processo/inventarios-do-portao.ts`, a tabela num lugar só, ligada ao `alvosDoPortao`; migration em `packages/core/drizzle/` e `infra/compose.yml`)* (F4, retro, M2) **O portão roda o inventário quando o diff toca o inventariado.** `tools/processo/inventarios-do-portao.ts` (o plano dizia `sequencia-do-portao.ts`; a tabela ficou em arquivo próprio, ligada ao `alvosDoPortao`): migration nova em
      `packages/core/drizzle/` puxa `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`; `infra/compose.yml` puxa `tools/ci/compose.int.test.ts`.
      A tabela "caminho → inventário" fica num lugar só, com teste. Na F4, três vermelhos da esteira (a FK do catálogo, duas vezes na 5.0, e o
      compose). Guardiões: `revisor-geral`, `test-engineer`, `infra-guardian`
- [ ] (F4, retro, M2, resto da correção `2026-11-21-inventario-no-portao`) **A tabela `INVENTARIOS_DO_PORTAO` ainda deixa dois caminhos de fora.**
      (a) `tools/ci/compose.int.test.ts` também lê o `.env.example` (linha 34) e os estágios `FROM … AS` dos Dockerfiles (linha 60): mexer num deles não
      puxa o inventário. Linha nova na tabela, com caso em `inventarios-do-portao.test.ts`. (b) Arquivo de `packages/core/src/db/schema/` sem migration
      não puxa o inventário das tabelas, e o teste atual exige que `schema/mvp/tabela.ts` fique fora de propósito: decidir na retro se o schema entra.
      Muda os alvos do portão, por isso ficou fora da correção, que entregou os dois casos que quebraram na F4. Guardiões: `revisor-geral`, `test-engineer`, `infra-guardian`
- [x] (F4, retro, M3) **A integração à mão recusa os workers de pé.** `tools/testes/integracao.setup.ts`: o `globalSetup` confere se há worker de pé
      no compose de teste e, havendo, recusa com a mensagem e o comando que os para (o mesmo `stop` da sequência do portão). Não derruba sozinho: o
      ambiente de pé pode ser a vitrine ou o e2e de alguém. Na F4, três vermelhos falsos, um deles na validação (menor 5 da r2). Caso de teste para
      cada lado. Guardiões: `revisor-geral`, `test-engineer`, `infra-guardian`
- [ ] (F4, retro, M4) **A fatia do e2e vem da conta.** `.github/workflows/ci.yml`: um passo curto conta os casos (`playwright test --list`) e gera a
      matriz com N = teto(casos / 180) por `fromJSON`; o `name` e o `--shard` derivam de `strategy.job-total`. `tools/ci/esteira.test.ts` passa a
      provar a conta, e não um N escrito. Duas specs seguidas (F2c e F4) tiveram tarefa parada no portão por uma fatia a mais. Custo: um job de
      ~1 min antes do e2e. Guardiões: `infra-guardian`, `revisor-geral`, `test-engineer`

## Da retrospectiva da F2c (acesso-e-convites, 11/11/2026)

`tasks/prd-acesso-e-convites/retro.md`. Aceitas pelo Joaquim em 11/11/2026 ("aprovo"). Os seis avisos já aplicados; M1 e M2 mudam código de
processo: entram por correção.

- [x] *(feito na correção `2026-11-15-faltando-termo-a-termo`, 15/11/2026: um item por termo, bloco que tira o termo e deixa os outros ou motivo (crase igual ao termo, na seção "Mutações"); SQL e Lua em template string com etiqueta `sql`, `execute(`, `query(`, `eval(`, `defineCommand` ou `redis.call`; limites, a conferir à mão: o SQL sem etiqueta fora de `execute(` e `query(`, o `&&` dentro de `and(` como grupo à parte, o `and(` com um argumento por linha e o ternário)* (F2c, retro, M1) **O `--faltando` termo a termo, e o SQL e o Lua em template string.** `tools/processo/mutacoes.ts` (`linhasNovasDaArvore`,
      `linhasSemBloco`): a linha com vários termos (`and(eq(a), eq(b))`, `a && b`, `a || b`) é listada com um item por termo, e só sai da lista com
      um bloco cujo `-` tire aquele termo, ou com o motivo que o cite; a linha nova dentro de template string com SQL ou Lua (`sql\``, `EVAL`,
      `defineCommand`) é listada mesmo sem condição de TypeScript. Na F2c foram 8 reprovações do `test-engineer` por cláusula que ele não listava
      (2.0, 4.0, 5.0, 9.0, 10.0, 14.0, 15.0, 16.0), e o modelo já dizia "cada termo". Os casos de `mutacoes.test.ts` ganham fixture de cada forma.
      Guardiões: `test-engineer`, `revisor-geral`
- [x] *(aceita na retro da X6, 17/11/2026: vira a M4 da retro da X6, abaixo)* (correção `2026-11-15-faltando-termo-a-termo`, `privacy-guardian` 2ª, `tenancy-guardian` 1ª, `test-engineer` e `revisor-geral` 2ª) **O `--faltando` junta as linhas de um `and(`/`or(` de várias linhas antes de partir em termos.** `tools/processo/mutacoes.ts` (`termosDaLinha`, `linhasSemBloco`): hoje a `eq(t.escolaId, escolaId),` sozinha, num `and(` com um argumento por linha, não tem termo nem condição, e é a cláusula de escopo da regra 10; o limite só está escrito (comentário de `termosDaLinha`, `executar-task`, `task-template.md`) e no item fechado da M1. Entram juntos, na mesma correção: (a) a decisão de a ferramenta recusar o motivo na seção "Mutações" para termo de escopo de tenant (`escolaId`), que só se cobre por bloco, escrita no `executar-task` ou na regra 40; (b) a frase "Docs:" da correção anterior (a regra 40 "passa a dizer o que fica") acompanha, ou os limites entram na regra 40; (c) os casos do ternário e do `and(` de uma linha só, que hoje fixam o limite como teste, ficam vermelhos quando ele for corrigido: trocá-los junto; (d) `prosaSemBlocos` reconhece só o título `## Mutações` de nível 2 e termina a seção na primeira linha que começa com `## `, mesmo dentro de um bloco cercado (o erro é para o lado seguro: a lista sai maior), uma linha no comentário; (e) meia linha de motivo para o `this.#grupos.pop()` do laço de `ler()` (sem ele o laço é infinito e o portão o recusa como estouro de prazo), junto do motivo dos laços. Guardiões: `test-engineer`, `tenancy-guardian`, `revisor-geral`
- [ ] (correção `2026-11-15-faltando-termo-a-termo`, `revisor-geral`, 1ª rodada) **Uma base comum para `LeitorDeTermos` e `LeitorDeTemplates`.** `tools/processo/mutacoes.ts`: os dois leitores repetem `#comum`, `#aspas` e o grosso de `#barra` (uns 100 linhas). É refatoração de um arquivo que leva mais de cem blocos de mutação, e anularia as provas da correção; entra por correção própria, com os blocos refeitos. Guardiões: `test-engineer`, `revisor-geral`
- [x] (F2c, retro, M2) **O `Write` não reescreve documento com a seção "Revisões".** Hook PreToolUse de `Write` em `.claude/settings.json`, com um
      modo novo em `tools/processo/hook-revisoes.ts`: recusa (saída 2, com "use Edit") o `Write` sobre arquivo que já existe em `tasks/` e já tem
      `## Revisões`, quando o conteúdo novo não traz a tabela inteira de antes. A seção sumiu na 3.0 (a 1ª rodada se perdeu de vez), na 5.0 e na
      12.0, e duas vezes na X1. Caso de teste do hook para cada lado (com a tabela, sem ela, arquivo novo). Guardiões: `revisor-geral`, `test-engineer`
- [ ] (correção 2026-11-15-write-sobre-revisoes) **O hook do `Write` compara o caminho com `resolve`/`relative`, sem `realpathSync`.** Link simbólico para
      `tasks/` ou desde `tasks/` escapa da conferência. Normalizar com `realpathSync` e acrescentar o caso em `tools/processo/hook-portao.test.ts`. Guardiões: `test-engineer`, `revisor-geral`
- [ ] (correção 2026-11-15-write-sobre-revisoes) **O título "## Revisões" é procurado com `\n`; arquivo com CRLF não casa.** `linhasDaTabelaDeRevisoes` e `lerRevisoes` usam o mesmo
      título: aceitar `\r?\n` nos dois, ou declarar o limite, com caso de teste. Guardiões: `test-engineer`, `revisor-geral`
- [ ] (correção 2026-11-15-write-sobre-revisoes) **`Edit` que apaga a seção "Revisões", e `Bash` com `>`, não passam pelo hook do `Write`.** Só entra se a seção voltar a
      sumir por esses caminhos (retro): o gancho do `Edit` compararia `old_string` e `new_string` com `recusaDeEscritaSobreRevisoes`. Guardiões: `test-engineer`, `revisor-geral`

## Da retrospectiva da F2b (semana-do-professor, 07/11/2026)

`tasks/prd-semana-do-professor/retro.md`. Aceitas pelo Joaquim em 07/11/2026 ("aprovei a retro"). P1 a P5 já aplicadas; M1 e C1 mudam código:
entram por correção.

- [x] *(feito na correção `2026-11-07-encontro-na-fila-de-carga`, 07/11/2026)* (F2b, retro, M1) **O prazo da verificação do encontro.** `tools/processo/linhas.ts:49-50`: `PRAZO_DA_VERIFICACAO_MS` de 3 para 9 min e o
      com `npm ci` de 6 para 12, com o comentário do porquê (três linhas dividem 12 núcleos; tipagem e lint passam de 180 s com carga de 14 a 25).
      Muda junto o caso de `tools/processo/linhas.test.ts:1378` que fixa os padrões. Cinco encontros da F2b foram recusados sem defeito (3.0, 6.0,
      `e2e-conflito-do-gerar`, 5.0, 8.0); com 540 s a verificação passou com carga 25. Guardiões: `revisor-geral`, `test-engineer`
- [ ] (encontro na fila de carga, correção `2026-11-07-encontro-na-fila-de-carga`, 1ª rodada) **`linhas.ts encontro`: dois ajustes de CLI.**
      (a) o `encontro` com argumento inválido também espera a fila antes de recusar; validar os argumentos antes da fila (muda a ordem do CLI;
      a tarefa que tocar o CLI de `linhas.ts`). (b) o encontro agora soma a espera da fila (o portão inteiro de outra linha) com até 9 ou 12 min
      de verificação, e pode passar do teto de 10 min de um comando Bash em primeiro plano do Orquestrador; o `6-tarefa.md` não comporta a
      frase (orçamento de 24000 B), então o aviso do próprio comando (ou rodar em segundo plano) é a opção, em correção própria
- [ ] (F2b, retro, C1) **O painel da aula com rascunho** (`apps/web/src/areas/professor/turmas/semana/`, `PainelDaAula.tsx` e `Semana.tsx`):
      (a) a dica do painel cobre os dois botões: "Fechar e Preparar deixam de lado o que não foi salvo", sem pergunta nova; (c) a semana relida
      sem a aula não fecha o painel: ele fica aberto com a frase "Esta aula saiu da grade; o texto não foi salvo" e o "Salvar" desligado, para a
      professora copiar o que escreveu. (b) Esc ou "Fechar" durante "Salvando…" fica como está (Tech Spec). A `docs/interface.md` 1.8 muda junto.
      Caso em `Semana.test.tsx` para (c). Guardiões: `frontend-reviewer`, `revisor-geral`, `test-engineer`
- [ ] (F2b, retro) **Abrir a "(F2, retro, M1)" (o `restos` vê o arquivo novo) antes das tarefas da próxima spec.** Aceita em 06/11 e aberta,
      custou de novo na F2b: a 3.0 entrou na spec com o portão vermelho (`Linha` em `semana-itens.int.test.ts`), a esteira de `0cd5dd46` caiu e a
      `encontro-4-semana` levou o conserto (dono: Orquestrador)

## Da semana-do-professor, tarefa 2.0 (`GET /v1/semana`), fora dela

- [x] *(resolvido na correção `2026-11-07-carga-da-semana`: `GET /v1/semana` no cenário `rajada` de `infra/k6/login-7h30.js`, com o seed de vínculos, grade, texto de aulas e calendário em `infra/scripts/carga-login.ts`; medido em 07/11 com load 4: p95 de 47 ms, 60 de 60 leituras com aula, limite de 1 s.)* (semana-do-professor, 2.0, infra-guardian, 1ª e 2ª) **A rota da Semana entra no cenário de carga das 7h30.** `GET /v1/semana` como passo do
      professor em `infra/scripts/carga-login.ts` (ou no cenário `rajada`), medido no k6 antes de a tela da 6.0 entrar. Dono: a tarefa 6.0, que não o fez
- [ ] (semana-do-professor, correção `carga-da-semana`, infra-guardian) **Exportar a espera do pool de conexões do banco.** O limite de 100 ms (R40) para a espera do pool não é
      mensurável: `observeDatabasePool` (`packages/core/src/telemetry/metrics.ts`) publica só `db_pool_em_uso` e as descartadas. Acrescentar a espera (tempo entre pedir e receber a conexão)
      e lê-la na conferência do `carga:login`, ao lado do p95 da rota. Mexe em `packages/core`, que a correção não tocou
      Quando a métrica existir, pôr o threshold de 100 ms (R40) na `rajada` do `login-7h30.js`, ao lado do p95 de `GET /v1/semana` (infra-guardian, 1ª)
- [ ] (semana-do-professor, correção `carga-da-semana`, test-engineer, 1ª) **Rodar o `carga:importacao` (fase `previa_e_gravar`) uma vez.** O cenário herda o seed da Semana e o threshold
      `semanas_lidas == 60` da `rajada` (`semearContas` e a fase `rajada` do k6 são os mesmos); a correção só rodou o `carga:login`. Registrar o resultado
- [ ] (semana-do-professor, correção `carga-da-semana`, test-engineer, 1ª) **Uma leitura da Semana que não volta 200 soma duas vezes em `respostas_inesperadas`** (a de `autenticada` e a `semana_incompleta`
      de `leituraDaSemana`). O threshold continua certo, só a contagem infla; tirar a segunda soma muda a métrica e o bloco de mutação dela
- [ ] (semana-do-professor, correção `carga-da-semana`, test-engineer, 1ª) **Professor com duas disciplinas na mesma turma no seed da carga.** O seed dá a cada professor um vínculo por turma;
      a Semana trata o professor de duas disciplinas na mesma turma (dois vínculos, itens por disciplina) e o cenário não a exercita. Cobertura extra, não defeito da medida
- [ ] (semana-do-professor, correção `carga-da-semana`, test-engineer, 2ª) **Cobertura do seed e do critério da Semana na carga.** (a) `leituraDaSemana`: `const lista = Array.isArray(dias) ? dias : []`
      não tem `toContain` nem bloco (a falha já é segura: com `[]` o cenário reprova); (b) as tuplas dos eventos do seed (`'feriado', 4, 4` e `'evento', 2, 3`) não são conferidas uma a uma, e `comEvento` passa com um
      evento só: cobrir o caminho do feriado (sexta sem aula) e a semana de avaliações. Não é defeito da medida
- [ ] (semana-do-professor, correção `carga-da-semana`, infra-guardian, 2ª) **Uma corrida de controle negativo por parte do seed da Semana.** Só sem texto, só sem evento e só sem item do dia, de `--fases rajada`
      (8 min cada). Hoje valem a corrida sem grade e a sem as três partes juntas. Na mesma ocasião da corrida do `carga:importacao` (item acima), conferir que nada da fase `previa_e_gravar` depende de
      `aplicada_em` ser o instante do seed, porque o `update atividade_aplicada` da Semana vale lá também
- [ ] (semana-do-professor, 2.0, infra-guardian, 1ª) **Índice `(escola_id, ano_letivo_id, vinculo_id)` na `alocacao`, só se o `EXPLAIN` pedir.**
      `SemanaRepository.alocacoesDosVinculos` filtra `vinculo_id` em cima do `alocacao_ano_idx (escola_id, ano_letivo_id)`. Se o `EXPLAIN` no
      staging, com a grade de uma escola grande, mostrar varredura da escola toda, o índice novo resolve (migration só de criação, regra 80,
      item 9). O `EXPLAIN` ainda não existe: o staging não tem a grade
- [ ] (semana-do-professor, 2.0, revisor-geral, 1ª) **Uma só função para o `HH:MM:SS` → `HH:MM` do `time` do Postgres.** O `horario = (valor) =>
      valor.slice(0, 5)` existe em `grade.repository.ts`, `alocacao.repository.ts` e `semana.repository.ts`: uma função comum no `core`, com nome que
      não colida com o `horario` de `packages/shared/src/semana/semana.ts`. Mexe em dois arquivos que a 2.0 não toca
- [ ] (semana-do-professor, 2.0, revisor-geral, 1ª) **`horaDeUso` ao lado do `diaDeUso`.** O `horaDeUso` de `apps/api/src/semana/semana.service.ts`
      (o `HH:MM` de Brasília) faz par com o `diaDeUso` de `packages/core/src/usage/usage-day.ts`; mover para lá, junto com o item anterior. Mexe no
      `usage-day.ts`, que a 2.0 não toca

## Da semana-do-professor, tarefa 6.0 (a aba Semana), fora dela

- [ ] (semana-do-professor, 6.0, infra-guardian, 1ª) **O filtro "Turma e disciplina" só oferece os vínculos das páginas já no cache.** Montar as opções
      a partir das aulas da semana (ou de uma leitura própria dos vínculos), ou registrar o limite em `docs/interface.md` 1.8. Muda o que o filtro
      lista; leva junto a medida dos alvos de toque do seletor e do botão "Ver todas as turmas" no celular (test-engineer, 1ª)
- [ ] (semana-do-professor, 6.0, revisor-geral, 1ª) **O filtro e o histórico do navegador.** (a) `?turma=` de turma que não é dela: o `<select>`
      mostra "Todas as turmas" enquanto a tela mostra o vazio do filtro; (b) "Ver todas as turmas" navega sem `replace` e a troca de filtro usa
      `replace`; (c) o botão "Ver todas as turmas" aparece nos vazios "grade não importada" e "ano não começou", onde tirar o filtro não muda
      nada. Cada um muda comportamento e pede caso e2e próprio
- [ ] (semana-do-professor, 6.0, revisor-geral, 1ª) **`useTopoDoPainel(true)` em `Turmas.tsx` mede também na aba Turmas.** Passar `aba === 'semana'`;
      a medida do topo é da casca da aba, e a mudança pede o caso de altura da aba Turmas
- [ ] (semana-do-professor, 6.0, test-engineer, 1ª) **T8 em e2e para os vazios que só têm unidade e jsdom:** recesso, ano ainda não começou, semana
      fora do ano sem aula. Cada razão tem caso em `semana.test.ts` e `Semana.test.tsx`; o e2e pede cena com ano e evento próprios
- [ ] (semana-do-professor, 6.0, conformidade-reviewer, 1ª) **Se a coordenação um dia alcançar a grade ou os registros de aula:** nominal só com
      auditoria, e nunca contagem de "falta preencher" por professor (D64). Entra no PRD da tela da coordenação que vier a ler a `aula`
- [ ] (semana-do-professor, 6.0, test-engineer e revisor-geral, 2ª) **Uma só grade padrão no e2e da Semana.** `GRADE_DE_T1` (`e2e/professor-semana.spec.ts`)
      copia à mão o `GRADE_PADRAO` de `e2e/support/professor/semana.ts`: exportar o `GRADE_PADRAO` e estendê-lo. Junto com a 7.0, que toca o suporte
- [ ] (semana-do-professor, 6.0, test-engineer, 2ª) **T1 em e2e: afirmar a semana anterior na tela.** Depois de "Semana anterior" o caso olha o endereço
      e um título qualquer; afirmar `[data-dia="${cena.anterior}"]` ou o título da semana anterior. A mudança da semana na tela já tem caso em
      `Semana.test.tsx`
- [ ] (semana-do-professor, 6.0, revisor-geral, 2ª) **P30: `page.unroute` depois do `liberar()`.** A rota segurada vive até o fim do caso, que não tem mais passos

## Da semana-do-professor, tarefa 8.0 (os itens do dia e "Ver a semana desta turma"), fora dela

- [ ] (semana-do-professor, 8.0, infra-guardian, 1ª) **Hoje e o filtro da Semana leem só a primeira página de `GET /v1/meus-vinculos`, sem `fetchNextPage`.**
      A professora com mais vínculos que a página não vê o link "Ver a semana desta turma" nem a opção do filtro das turmas que ficaram para trás. O
      problema é o da 6.0 (o filtro), e a 8.0 passou a depender dele no Hoje: resolver os dois juntos, na função `turmasEDisciplinasDosVinculos`
- [ ] (semana-do-professor, 8.0, privacy-guardian, 1ª) **Aviso no campo de título da atividade: "não escreva nome de aluno".** O título da atividade aparece
      nos itens do dia (`ItensDoDia`), e o campo é de outra tarefa (a ferramenta que gera a atividade), igual ao aviso que o painel da aula (7.0) já tem. Levar à retro
- [ ] (semana-do-professor, 8.0, test-engineer, 1ª) **O e2e dos itens depende do relógio real.** Se o caso cruzar a meia-noite, principalmente de domingo para
      segunda, a semana muda entre criar a atividade e abrir a Semana, e o item cai em outro dia. Levar à retro: relógio parado com `page.clock`, ou semana com folga
- [ ] (semana-do-professor, 8.0, test-engineer, 1ª) **A chave do item, `${item.tipo}-${item.atividadeAplicadaId}`, assume uma correção por atividade por dia.**
      Confirmar no contrato da 3.0 (`montar-dias.ts`) se o lote refeito no mesmo dia pode mandar duas correções da mesma atividade; se puder, a chave repete
- [ ] (semana-do-professor, 8.0, test-engineer, 2ª) **`fileirasVazias()` de `TurmaHoje.test.tsx` passa sem testar nada se a estrutura mudar.** O helper
      confere que não há link dentro do bloco `aria-live`; se o bloco sair do lugar, o caso passa vazio. Afirmar antes que `raiz` contém o `div[aria-live]`.
      Dono: a próxima tarefa que tocar `TurmaHoje.test.tsx`. No mesmo spec, `e2e/professor-semana-itens.spec.ts`: o comentário do caso T5 de duas disciplinas
      fala só do celular, e o caso roda nos dois projetos
- [ ] (semana-do-professor, 8.0, frontend-reviewer, 2ª) **Fotografar a Semana com itens do dia.** A escola cheia da vitrine (`tools/vitrine/`) não tem grade nem
      atividade aplicada, e a tela com itens foi vista só pelo e2e. Quando houver grade importada na vitrine, fotografar a Semana com itens; a 7.0 (painel da
      aula) e o Validador dependem do mesmo dado

## Da semana-do-professor, tarefa 4.0 (`PUT /v1/aulas`), fora dela

- [ ] (semana-do-professor, 4.0, privacy-guardian, 1ª) **Comentário no schema da `aula`: o `trim()` do JS apara mais que o `btrim` da checagem.** O
      `aula_conteudo_preenchido` usa `btrim` (só espaço), e o contrato de `gravarAulaRequestSchema` usa o `trim()` do JS (também tab, quebra de linha e
      espaços Unicode): o texto só de tabs é vazio para a rota e preenchido para o banco. Uma linha em `packages/core/src/db/schema/aula.ts` dizendo
      isso. Dono: o schema é da 1.0; quem voltar a ele (a 5.0, que escreve na `aula`)
- [ ] (semana-do-professor, 4.0, infra-guardian, 1ª) **Runbook: a virada do ano em horário de aula gera uma onda de `INDISPONIVEL_TENTE_DE_NOVO` na
      Semana.** O `PUT /v1/aulas` espera o `for share` do ano (até 2 s de `lock_timeout`) enquanto o encerramento do ano o segura; quem passa do prazo
      recebe `INDISPONIVEL_TENTE_DE_NOVO`. Um parágrafo em `docs/runbook.md` (o que a professora vê e quando virar o ano). `docs/runbook.md` caduca
      carimbo e rodada, por isso não é desta tarefa. Retro da F2b: entra por correção (a guarda `alerta-tem-runbook` lê o runbook), não por commit de
      documento; dono: o Orquestrador, na próxima correção que tocar `docs/runbook.md`
- [ ] (semana-do-professor, 4.0, revisor-geral, 1ª) **Uma só constante para o `55P03` (`lock_not_available`) em `packages/core/src/db`.** A cópia local
      `TRAVA_NAO_DISPONIVEL` de `apps/api/src/semana/aulas.service.ts` é a quarta (as outras estão em `migrate.ts`, `motor.ts` e
      `importacao.repository.ts`): uma exportação do `core` e as quatro passam a importá-la. Mexe em arquivos que a 4.0 não toca. Dono: a tarefa que
      tocar `migrate.ts`, `motor.ts` ou `importacao.repository.ts`
- [ ] (semana-do-professor, 4.0, test-engineer, 1ª) **Caso da professora com duas disciplinas na mesma turma (dois vínculos confirmados) no `PUT`.**
      Em `apps/api/test/aulas.int.test.ts`: dois vínculos confirmados dela na mesma turma, e o `PUT` de cada um grava só a aula do seu `vinculoId`. Pede
      fixture nova (o segundo vínculo na mesma turma); a chave `vinculo_id` já é provada pela colega e pelos vínculos dos outros estados. Dono: a
      tarefa 5.0, que mexe em mais de um vínculo por professora. A 5.0 (test-engineer, 1ª) pediu o mesmo caso de novo para o texto que acompanha a
      reimportação; ela não tem `PUT` novo, e o caso segue aberto aqui, sem linha nova

## Da semana-do-professor, tarefa 5.0 (o texto acompanha a reimportação), fora dela

- [ ] (semana-do-professor, 5.0, infra-guardian, 1ª) **Teto de vínculos por reimportação da grade, na Tech Spec.** O passo toma uma trava consultiva por
      vínculo mexido, todas na mesma transação; o número que cabe em `max_locks_per_transaction` é decisão de capacidade, não da tarefa. Dono: o
      Arquiteto, antes do portão da primeira escola de rede pública
- [ ] (semana-do-professor, 5.0, infra-guardian, 1ª) **Classificar o `57014` (`statement_timeout`) do passo como falha de trava.** Hoje o último erro grava
      `erro_interno` (`apps/worker/src/processors/gravar-planilha.ts:66`). Muda comportamento em arquivo que a 5.0 não toca. Dono: a próxima tarefa ou
      correção que tocar `gravar-planilha.ts`
- [ ] (semana-do-professor, 5.0, conformidade-reviewer, 1ª) **Avisar só a professora, na Semana, que o texto das datas futuras de uma aula que saiu da grade
      foi apagado, sem contagem para a coordenação.** Pergunta de produto: D45 e D64 limitam o que a coordenação vê. Retro da F2b: vai junto do m1 da validação (o pareamento da aula dupla), no PRD
      da próxima fase que mexer na reimportação; as duas são o que a reimportação faz com o texto (dono: Arquiteto)

## Da semana-do-professor, tarefa 3.0 (os itens do dia), fora dela

- [ ] (semana-do-professor, encontro-4-semana, conformidade-reviewer e infra-guardian, 1ª) **O comentário da classe em `apps/api/src/semana/semana.module.ts`
      (linha 14) ainda diz que "os itens do dia entram na 3.0".** Trocar por "a leitura (2.0), os itens do dia (3.0) e a gravação do texto da aula (4.0)".
      Dono: a próxima tarefa da spec que tocar `semana.module.ts`; mudar só o comentário de um `.ts` caduca o `revisor-geral`
- [ ] (semana-do-professor, 3.0, tenancy-guardian, 1ª) **`itensDaSemana` e `consultasDosItens` leem o `anoLetivoId` do contexto.** Hoje recebem o ano por
      argumento (como os métodos da 2.0); ler de `currentContext()` ou recusar ano diferente do contexto. Muda a assinatura dos métodos da 2.0 e da 3.0 e
      do `semana.service.ts`. A origem do ano hoje é segura (`anoEmCurso()` lê o contexto) e o R2 prova que ano trocado volta vazio
- [ ] (semana-do-professor, 3.0, infra-guardian e revisor-geral, 1ª) **`diaNoFuso` filtra por instante, e o fuso entra como parâmetro.** O `naSemana` aplica
      `to_char(... at time zone ...)` em cada linha; filtrar a semana pelo instante (`>= segunda 00h`, `< segunda seguinte 00h`, no fuso) e deixar o
      `to_char` só no `select`. Na mesma linha, tirar o `sql.raw` do `FUSO_DO_USO` e passá-lo como parâmetro. Reescreve os blocos de "Mutações" de período
      e de fuso. Sem ganho hoje: centenas de linhas por turma no ano
- [ ] (semana-do-professor, 3.0, privacy-guardian, 1ª) **O comentário de `aula` em `packages/shared/src/permissao/matriz.ts` (linhas 109 a 113) diz alcance
      `proprio`**; anotar que os itens do dia seguem `turma_vinculada`. Para a próxima tarefa que tocar `matriz.ts`: a 3.0 não toca `packages/shared`
- [ ] (semana-do-professor, 3.0, conformidade-reviewer, 1ª) **A barreira do `entrega.tipo` quando outra função de entrega entrar na Semana.** Se entrar uma
      `entrega` de outra função (a devolutiva formativa de discursiva, D46), o `eq(entrega.tipo, 'lote_de_correcao')` vira a única barreira e precisa de
      teste próprio. Hoje o `check` `entrega_funcao_do_tipo` e o `inner join` com `atividade_aplicada` a deixam de fora
- [ ] (semana-do-professor, 3.0, revisor-geral, 2ª) **Quebrar a primeira linha do JSDoc de `consultasDosItens`** no comprimento das vizinhas, em
      `packages/core/src/semana/semana.repository.ts`. Cosmético: para a próxima tarefa que tocar o arquivo

## Da semana-do-professor, tarefa 7.0 (o painel da aula e "Preparar esta aula"), fora dela

- [ ] (semana-do-professor, 7.0, infra-guardian, 1ª) **`fechar` do painel invalida só a chave da semana aberta.** Em `apps/web/src/areas/professor/turmas/semana/Semana.tsx`,
      `useAulaAberta` › `fechar`: hoje `invalidateQueries({ queryKey: SEMANA_QUERY_KEY })` marca todas as semanas em cache; passar a invalidar
      `['semana', segunda]` da semana na tela. Muda o que é relido; hoje só a semana na tela é relida e o caso (`NAO_ENCONTRADO`) é raro
- [ ] (semana-do-professor, 7.0, frontend-reviewer, 1ª) **A semana relida sem a aula fecha o painel sozinho, com o rascunho dentro e sem frase.**
      `Semana.tsx`, `useAulaAberta` (`semDono`): o refetch ao voltar à janela que não traz mais a aula tira o `?aula=` e desmonta o painel. Muda
      comportamento. *Decidido na retro da F2b (C1, c): vai na correção "(F2b, retro, C1)" abaixo.*
- [ ] (semana-do-professor, 7.0, revisor-geral, 1ª) **Aula fora da grade apagada pelo painel: o foco pode cair no `body`.** O cartão some e o
      `focoDeReserva` não acha o `[data-aula]` (o título da semana é o reserva seguinte). O revisor não confirmou o defeito: conferir no navegador na
      validação e, se for real, corrigir com caso próprio
- [ ] (semana-do-professor, 7.0, test-engineer, 1ª) **T3 do `NAO_ENCONTRADO` sem `page.route`.** Em `e2e/professor-semana-painel.spec.ts`, tirar a aula da grade
      no banco com o painel aberto, em vez de responder 404 pela rota. O `NAO_ENCONTRADO` do servidor está provado em `apps/api/test/aulas.int.test.ts`
      (G1, R4 e J14) e o sumiço do cartão na unidade: o ponta a ponta é ganho, não lacuna de RF
- [ ] (semana-do-professor, 7.0, test-engineer, 2ª) **Os menores do `PainelDaAula.test.tsx` e do `semana.test.ts`:** (a) `expect(CONTEXTO_ESCOLHIDO.ler()).not.toContain('Fra')`
      nunca falha, porque a linha de cima já exige o valor exato de `valorDoContexto(...)`: tirar a repetida; (b) `{ ...localStorage, ...sessionStorage }`
      lê o armazenamento de forma indireta: ler com `Object.keys` e `getItem` em cada área; (c) a comparação de `vinculoId` em `comTextoGravado`
      (`semana.ts`) não tem bloco ` ```mutacao ` próprio, e o caso "a gravação de uma escola não entra na semana de outra" a prova só à mão. Para a
      próxima tarefa que tocar esses arquivos
- [ ] (semana-do-professor, 7.0, revisor-geral, 2ª) **O comentário de `preparar` em `PainelDaAula.tsx` é longo e fala do futuro (F11).** A orientação
      ("o texto da aula não vai ao Assistente sem revisão de privacidade") cabe melhor ao lado do item da F11 e em `docs/lgpd.md`; o comentário foi
      pedido pelo `privacy-guardian` na 1ª rodada e fica até lá. `docs/lgpd.md` não se edita nesta tarefa: dono, o Arquiteto, quando a F11 reabrir a ligação

## Do fechamento da semana-do-professor (F2b), fora dela

Menores da validação (`tasks/prd-semana-do-professor/validacao.md`, seção 4), anotados pelo Orquestrador em 07/11/2026; não seguram o pouso (D79).

- [ ] (F2b, validação, m1) **A aula dupla que anda um horário inteiro troca os textos de lugar** (`texto-acompanha-a-grade.repository.ts:45`, `parear`):
      7h30 e 8h20 passam a 8h20 e 9h10, e a das 8h20 fica com o texto da segunda aula. É o que o RF14 escreve e nenhum texto se perde, mas o
      planejamento fica na ordem trocada. Decidir no PRD da próxima fase que mexer na reimportação se o pareamento de vínculo e dia que muda mais de
      uma aula é por posição (dono: Arquiteto e Joaquim, produto)
- [x] *(feito na retro da F2b, 07/11/2026: linha dos campos da 10.2)* (F2b, validação, m2) **A prop `contadorAnunciado` do `Textarea` (7.0) não está no catálogo** (`docs/interface.md` 10.2). Também está no `estado.md`
      para a retro (dono: Arquiteto)
- [x] *(feito na retro da F2b, 07/11/2026)* (F2b, validação, m3) **`docs/modelo-de-dados.md`, parágrafo da `Aula`:** "a rota `PUT /v1/aulas` (F2b, 2.0)" é da 4.0 (dono: Arquiteto)
- [ ] (F2b, validação, m4) **T8 sem e2e para "Semana de recesso" e "O ano letivo ainda não começou"** (`e2e/professor-semana.spec.ts:288`): só unidade e
      jsdom. Já listado no grupo da 6.0; fica aqui para não sumir (dono: test-engineer)
- [ ] (F2b, validação, m6) **`--clicar` da vitrine espera o clique nos dois tamanhos** (`tools/vitrine/foto.ts:234`): controle que só existe no celular (o
      `DaySelector`) estoura o prazo no computador e a chamada morre. A vitrine sem grade já está no grupo da 8.0 (dono: Orquestrador, processo)
- [ ] (F2b, validação, m7) **"Sala {sala}" vira "Sala Laboratório de Ciências"** (`CartaoDaAula.tsx:50`, `PainelDaAula.tsx:101`) quando a planilha traz o
      nome do ambiente. Gosto, não defeito (dono: frontend-reviewer, na próxima tarefa que tocar esses arquivos)
- [x] *(feito na retro da F2b, 07/11/2026: "por desligamento ou realocação")* (F2b, 1.0, revisor-geral, 1ª) **O S7 do `cenarios.md` fala de vínculo "encerrado antes por realocação", e o caso usa o vínculo desligado.** O teste
      cobre os dois; o texto é da spec (dono: Arquiteto, para a retro)

O m5 (os quatro destinos da ordem r1 da 1.0) está nas linhas acima e nos grupos "Infra e operação" e "LGPD e conformidade"; o quarto, o rótulo "Registro da
aula" em `Retencao.tsx`, o Validador conferiu: a tela já o mostra pela descrição de `PRAZOS_FIXOS`, e o item fecha sem código.

## Da correção 2026-11-07-unidade-independente-da-carga (a unidade sob carga), fora dela

- [ ] (unidade-independente-da-carga, revisor-geral e test-engineer, 2ª) **Conferir quantos núcleos tem o runner da esteira.** `runs-on: ubuntu-24.04` em
      repositório público costuma ter 4 vCPU, e o 2 só aparece num comentário de `.github/workflows/ci.yml:59`. Imprimir `availableParallelism()` no log de
      uma corrida da esteira e, se forem 4, corrigir o texto de `tools/testes/limite-de-trabalhadores.ts` e da seção "Correção" do documento (o limite dá 2
      contra os 3 do padrão do Vitest; a esteira fica um pouco mais lenta, nada quebra) (dono: Implementador, na próxima correção da esteira)
- [ ] (unidade-independente-da-carga, revisor-geral, 2ª) **Repetir o comentário dos "três `describe` com prazo próprio" nos outros dois `describe` de
      `tools/guardas/guardas.test.ts`** (`guarda desligada por comentário` e `configuração das guardas`); só comentário (dono: Implementador)

## Da correção 2026-11-07-restos-ve-arquivo-novo (o `restos` e o arquivo não adicionado), fora dela

- [ ] (restos-ve-arquivo-novo, revisor-geral e test-engineer, 2ª) **Nomes dos casos de `tools/renomear/restos.test.ts`.** O caso `o nome antigo num arquivo criado e não
      adicionado deixa o comando vermelho` só confere `sobras`: renomear para "aparece" e pôr o mesmo nome no bloco de mutação 1 (hoje ele casa dois casos por
      substring). O caso `não derrubam o comando` confere a carga, não o processo: "não derrubam a carga" (dono: Implementador)
- [ ] (restos-ve-arquivo-novo, privacy-guardian e test-engineer, 2ª) **`ehArquivo` segue o link.** `statSync` lê o link não adicionado que aponta para um arquivo fora do
      repositório; `lstatSync(...).isFile()` não o seguiria e resolve também o link para pasta. Escrever o caso (link para arquivo com nome antigo fora da árvore, que
      não pode ser lido) e decidir; muda o que o `restos` lê (dono: Arquiteto, para decidir; Implementador)
- [ ] (restos-ve-arquivo-novo, revisor-geral, 2ª) **Uma frase no documento da correção:** `ehArquivo` também muda o que o `aplicar` e o `reaplicar` fazem com um link
      versionado para pasta (antes parava com `EISDIR`, agora o link fica fora da árvore); a árvore de hoje não tem nenhum
- [ ] (restos-ve-arquivo-novo, privacy-guardian, 2ª) **Comentário de `restos na árvore`:** lembrar que o rascunho solto nunca deve ser dump ou export real (regra 20, item 17)
- [ ] (restos-ve-arquivo-novo, revisor-geral, 1ª) **A Tech Spec da X8** (`tasks/prd-nomes-de-mercado/techspec.md:208`) diz "rodado depois do `git add` (a `Arvore` lê o índice)", e o `restos`
      lê também o que não está no índice: atualizar o parêntese na próxima mudança de `tasks/prd-nomes-de-mercado/`
- [ ] (restos-ve-arquivo-novo, infra-guardian, 1ª) **`tools/renomear/aplicar.test.ts:470` roda processo sem prazo próprio:** entra junto com a próxima correção que tocar o arquivo

## Da tarefa 2.0 de acesso-e-convites (o `EMAIL_POR_MINUTO` e a saída de adiar), fora dela

- [ ] (acesso-e-convites 2.0, tenancy-guardian, 1ª) **Aviso quando `devolverAoPublicado` não acha a linha.** `job-executor.ts` ignora o `false` (a linha fora de `ativo`);
      um `job.adiado_sem_linha` no log, só com ids, mostraria o caso. Cria evento de log novo, que pede teste e bloco próprios; não muda o isolamento (dono: Implementador)
- [ ] (acesso-e-convites 2.0, privacy-guardian, 1ª) **`docs/lgpd.md`: uma linha sobre o contador global `EMAIL_POR_MINUTO`**, ao lado dos "Contadores do acesso". Não é
      campo pessoal (regra 20, item 1 não se aplica), mas o mapa de dados é onde a escola procura (dono: Implementador, junto com a próxima tarefa que tocar o `lgpd.md`)
- [ ] (acesso-e-convites 2.0, revisor-geral e infra-guardian, 1ª) **Alerta de idade da fila `normal`.** A Tech Spec §7c diz "adiamento longo: o alerta de idade da fila", e ele só
      existe para a `interativa` (`job-interativo-esperando.yaml`); o runbook manda olhar `job_espera_mais_antiga_s` à mão. Ou o Arquiteto corrige o texto da §7c, ou uma
      tarefa de infra abre a regra de `job_espera_mais_antiga_s{fila="normal"}` (dono: Arquiteto, para decidir)
      — *decidido em 09/11/2026 (triagem da 16.0): o texto da §7c foi corrigido (sem alerta próprio; `email.adiado` no painel e a idade da `normal` lida pelo runbook). A regra
      de alerta da fila `normal` não entra na F2c; fica para a retro dizer se vale uma tarefa de infra. Retro da F2c, 11/11/2026: não agora; fica para a spec de infra antes do piloto*
- [ ] (acesso-e-convites 2.0, revisor-geral, 1ª) **`enviar-email.ts`, a cifra que não decifra:** o `concluir(..., 'falhou')` ignora o booleano e conta sempre `falhou`; usar
      `resultadoGravado`. Muda o rótulo de uma métrica que o alerta lê, e só aparece com a revogação vencendo o envio justo na cifra que não decifra (dono: Implementador)
- [ ] (acesso-e-convites 2.0, revisor-geral, 1ª) **`enviar-email.ts`, o `concluir` de `montarMensagem` que lança erro do banco:** o ponto não volta (um ponto perdido até o
      fim do minuto). Muda comportamento e pede caso e bloco novos (dono: Implementador)
- [ ] (acesso-e-convites 2.0, infra-guardian, 1ª) **O script Lua monta as chaves fora de `KEYS`:** quebra em Redis gerenciado em modo cluster. Passar as chaves por `KEYS`
      com hash tag, na migração da D26/D42 (dono: Arquiteto, na migração)
- [ ] (acesso-e-convites 2.0, infra-guardian, 1ª) **Nota na D14:** o uso (`jobs`) é contado ao fim da tentativa; a que morre com o processo não entra. A diferença é pequena e a
      nota é da decisão, não da tarefa (dono: Arquiteto, `registrar-decisao`)
- [ ] (acesso-e-convites 2.0, test-engineer, infra-guardian e revisor-geral, 2ª) **O caso "o limite com o relógio do Redis"** espera até ~10 s do relógio de verdade quando cai
      perto da virada do minuto; aceitar a janela seguinte nas asserções, ou aumentar o prazo. Só se pesar na esteira (cabe no prazo de 60 s) (dono: Implementador)
- [ ] (acesso-e-convites 2.0, tenancy-guardian e privacy-guardian, 2ª) **Comentários do teste de log** (`enviar-email-adiamento.int.test.ts`, o do adiamento) falam em "nunca o
      endereço nem o token", e a asserção só cobre o endereço: incluir o token decifrado na checagem, ou deixar o comentário falar só do endereço. O código não loga o token (dono: Implementador)

## Da tarefa 3.0 de acesso-e-convites (o "Enviar convites" e a cota de 300 por hora), fora dela

- [ ] (acesso-e-convites 3.0, tenancy-guardian e privacy-guardian, 1ª) **`cota-por-hora.ts`: o mapa `#seguro` nunca apaga a entrada de janela vencida.** Limpar ao consultar. A entrada é o id
      da escola e dois números, até dez escolas (D25); a limpeza não tem mutação vermelha (dono: Implementador, junto com a próxima mudança do arquivo)
- [ ] (acesso-e-convites 3.0, tenancy-guardian, 1ª) **`professoresParaEnvio` repete a lógica de "último convite" de `ProfessoresRepository.pagina`.** Extrair uma peça só, com o escopo
      duplo nas duas consultas (dono: Implementador)
- [ ] (acesso-e-convites 3.0, privacy-guardian e test-engineer, 1ª) **Log do 429, da transação desfeita e do seguro em memória.** Capturar o log da API nesses caminhos; o aviso
      `convites.cota_no_seguro_em_memoria` já tem teste de que só leva ids. A linha nova não traz escola nem pessoa além do contexto (dono: Implementador)
- [ ] (acesso-e-convites 3.0, revisor-geral e infra-guardian, 1ª) **A cota é consumida no Redis dentro da transação, com a trava da escola presa.** Consumir antes de abrir a transação, ou
      prazo curto para o `EVALSHA`. Muda a ordem do consumo e do rollback (dono: Implementador)
- [ ] (acesso-e-convites 3.0, infra-guardian, 1ª) **Cerca de 6 idas ao banco por convite, até 1.800 numa transação com o lote de 300.** Medir contra os 2 s e gravar em lote
      (dono: Implementador)
- [ ] (acesso-e-convites 3.0, infra-guardian, 1ª) **Clique duplo no "Enviar" gasta a cota em dobro.** O botão desabilitado é da 4.0; a chave de idempotência no pedido fica aqui (dono: Arquiteto, para decidir)
- [ ] (acesso-e-convites 3.0, infra-guardian, 1ª) **Contador `convites_cota_total{resultado=…}`** (concedido, recusado, seguro), com o parágrafo do runbook (dono: Implementador)
- [ ] (acesso-e-convites 3.0, infra-guardian, 1ª) **Índice parcial `(escola_id) where papel = 'professor'` em `usuario`.** A varredura de cerca de 1.000 linhas é a que a A1 já fazia;
      migration nova (dono: Implementador, quando a medição pedir)
- [ ] (acesso-e-convites 3.0, test-engineer, 1ª) **Teste [P] de "Enviar" e "Copiar link" ao mesmo tempo.** Caso paralelo novo, com a ordem forçada (dono: Implementador)
- [ ] (acesso-e-convites 3.0, privacy-guardian e infra-guardian, 2ª) **Caso das 3 instâncias com o Redis de fila fora:** conferir as chaves de todas as linhas do aviso `convites.cota_no_seguro_em_memoria`,
      não só a primeira, e que `escolaId` e `usuarioId` são UUIDs (dono: Implementador)
- [ ] (acesso-e-convites 3.0, infra-guardian, 2ª) **Mesmo caso:** os 101 professores são semeados um por vez; semear em lote para a suíte não ficar lenta (dono: Implementador)
- [ ] (acesso-e-convites 3.0, infra-guardian, 2ª) **`convite-de-professor.service.ts`:** o `.filter` que tira o `undefined` depende da dedução do TypeScript; declarar o tipo guarda
      `(p): p is {...} => p !== undefined` (dono: Implementador)
- [ ] (acesso-e-convites 3.0, revisor-geral, 2ª) **`convite-de-professor.service.ts`:** o parâmetro de `.filter((pedido) => …)` esconde o `pedido` de fora; trocar o nome (dono: Implementador)
- [ ] (acesso-e-convites 3.0, revisor-geral, 2ª) **`quemEsperaOConvitePorEmail`:** o ternário de três condições numa linha; retornos antecipados (dono: Implementador)
- [ ] (acesso-e-convites 3.0, test-engineer, 2ª) **`apps/worker/test/enviar-email.int.test.ts`:** contar `convite.enviado` só por `escola_id`, sem o filtro `entidade_id = $2`, para pegar um job que grave
      a ação com outro `entidadeId` (dono: Implementador)
- [ ] (acesso-e-convites 3.0, test-engineer, 2ª) **Bloco de mutação para o endereço de outro professor do lote** (`email` do vizinho em `entram`); o teste já fica vermelho, falta o bloco que o portão
      prova (dono: Implementador)

## Da correção 2026-11-08-desafio-com-folga-de-relogio (a folga de relógio do desafio de login), fora dela

- [ ] (correção 2026-11-08-desafio-com-folga-de-relogio, privacy-guardian, infra-guardian, test-engineer e revisor-geral, 1ª) **Os verificadores do desafio leem o relógio por dentro, e a conta de idade com folga existe em três cópias.**
      `verifyChallenge` e `verifyOperadorChallenge` tiram `agora` de `new Date()`: receber o `Clock` injetado, como os emissores, tornaria determinísticos os testes de borda. Junto: a conta
      de idade com folga está em `iatDoDesafioConfere` (10 s fixos), em `convite-ticket.ts:68-69` (30 s) e em `exigirIdadeDoDesafio`, repetida em `challenge.ts` e `operador-challenge.ts`; passar a
      folga como parâmetro da função do core junta as três. E o lugar: a função e a constante estão em `verify-token.ts`, que trata do token de acesso, e um arquivo próprio do desafio no core seria
      mais fácil de achar. Muda a assinatura dos verificadores e da função exportada, e toca `convite-ticket.ts`, fora da correção (dono: Implementador)
- [ ] (correção 2026-11-08-desafio-com-folga-de-relogio, infra-guardian, 1ª) **NTP nas instâncias da API, com um limite de diferença, em `docs/infra.md`.** A folga de 10 s parte desse pressuposto: o `jti`
      no Redis dura `exp - agora` no relógio de quem o consumiu. O limite de diferença entre relógios é decisão de operação (dono: Arquiteto, na retro da spec)

## Da correção 2026-11-08-professores-e2e-sem-relogio (o "último convite" e o relógio de parede), fora dela

- [ ] (correção 2026-11-08-professores-e2e-sem-relogio, Mesa) **O repository escolhe o último convite do professor por `desc(expiraEm)`, que segue o relógio de parede.** Em `apps/api/src/professores/professores.repository.ts` a ordem é
      `asc(usuarioId), desc(expiraEm), desc(id)`: quando o relógio recua entre dois convites do mesmo professor (o cadastro e o "Refazer" logo depois), o novo sai com validade menor que a do velho e
      a lista passa a mostrar o velho. A correção só antecipa o convite existente nos dois casos de `e2e/professores.spec.ts` que refazem logo depois do cadastro (`:745`, `:1331`); o `W14` (`:457`) refaz uns segundos depois e ficou sem ele. A correção não toca o repository. A regra do "último convite" (criação,
      ordem pelo `id` v7 ou por contador, ou a validade só como desempate) é decisão de desenho que muda o produto em mais de um lugar (dono: Arquiteto)
      **Também é furo de produto, não só de teste (regra 20, item 8).** Com o relógio recuado entre o cadastro e o "Refazer", a coordenação vê o convite velho como "Convite revogado" e perde o botão "Revogar
      convite"; o novo, válido e com link já emitido, fica ativo sem poder ser revogado pela tela até expirar. Não depende da máquina de desenvolvimento: duas instâncias da API com relógios um pouco diferentes,
      ou duas coordenadoras refazendo em instâncias diferentes, caem na mesma inversão. Tratar junto com o item do NTP e do limite de diferença entre relógios (correção `2026-11-08-desafio-com-folga-de-relogio`),
      e dar a prioridade pelo risco de revogação. Quando a regra mudar: o `escola_id` fica no `where` e no desempate da subconsulta; um teste de integração com o relógio falso recuando entre os dois convites prova
      que o último é o mais novo mesmo com validade menor; e um teste de isolamento prova que o convite de outra escola não entra na escolha, ainda que um usuário da escola B tenha validade maior
      (test-engineer, tenancy-guardian, privacy-guardian e infra-guardian, 1ª; dono: Arquiteto)

## Da tarefa 4.0 de acesso-e-convites (Professores mostra o envio e o diálogo "Enviar convites"), fora dela

- [ ] (acesso-e-convites 4.0, tenancy-guardian, 1ª) **O `eq(convite.escolaId, escolaId)` em `professores.repository.ts:45` não tem teste próprio.** É defesa em profundidade: nenhum teste quebra se só essa
      cláusula sair. Exige montar um convite de outra escola apontando para o `usuario_id` de um professor da A, se o banco aceitar essa combinação (dono: Implementador, junto com a próxima mudança do arquivo)
- [ ] (acesso-e-convites 4.0, tenancy-guardian, 1ª) **`definirOEnvioDoConvite` (`e2e/support/seed.ts`) atualiza só por `usuario_id`, sem a escola.** É ajudante de teste; filtrar por escola muda a assinatura e os
      chamadores (dono: Implementador)
- [ ] (acesso-e-convites 4.0, frontend-reviewer, 1ª e 2ª, e conformidade-reviewer, 2ª) **Foto do diálogo e dos estados de envio a 360 px e a 1366 px.** A vitrine não monta professor esperando convite (nenhum dos
      dois colégios sintéticos tem um), então nenhum revisor viu o botão, o diálogo nem os rótulos em foto; o alinhamento do rótulo `items-start` com o selo é o ponto. O Validador fotografa com um professor pendente (dono: Validador)
- [ ] (acesso-e-convites 4.0, privacy-guardian, 1ª) **O arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`) não lê a tabela `convite`.** Vem da 3.0, em arquivo que a 4.0 não toca. Ligar ao pedido do
      titular, ou escrever em `docs/lgpd.md` por que o convite fica de fora (regra 20, item 19) (dono: Arquiteto, para decidir)
- [ ] (acesso-e-convites 4.0, privacy-guardian e revisor-geral, 1ª) **`FUSO_DA_ESCOLA` é a terceira cópia de `'America/Sao_Paulo'` no `apps/web`** (`envio-do-convite.ts:11`; as outras em `semana.ts:12` e
      `textos-dos-pedidos.ts:203`). O ideal é uma constante única em `packages/shared`, e dizer a premissa de que a tela não lê o fuso por escola (dono: Implementador)
- [ ] (acesso-e-convites 4.0, infra-guardian, 1ª) **A releitura usa `lerPaginas` e lê a lista inteira (até 10 páginas de 100).** Escola com mais de 100 professores e duas abas chega perto de 120 leituras por
      minuto por usuário. Reler só quem está em envio, ou um intervalo que cresça com as páginas, para a rede pública grande; muda o contrato da releitura (dono: Arquiteto, para decidir)
- [ ] (acesso-e-convites 4.0, revisor-geral, 1ª) **Com `dados.completa === false`, a contagem e os ids do "Enviar convites" cobrem só quem foi carregado, e o diálogo não avisa.** Só acontece acima de 1000
      professores (o teto de 10 páginas de 100); pede um aviso novo, com texto novo (dono: Arquiteto, para decidir)
- [ ] (acesso-e-convites 4.0, test-engineer, 1ª) **O e2e "o professor abre o link do e-mail, cria a senha e aceita" para no aviso de `/entrar`.** Poderia conferir, na lista da coordenação, que o professor saiu de
      "pendente"; pede uma segunda sessão da coordenação dentro do caso (dono: Implementador)
- [ ] (acesso-e-convites 4.0, test-engineer, 1ª) **A releitura do primeiro e2e (`e2e/professores-envio.spec.ts:164`) espera a entrega do worker mais a releitura de 5 s no relógio de parede,** perto da metade
      do prazo. Instalar `page.clock` e usar `runFor` tira a margem, mas o ganho ainda precisa ser medido (dono: Implementador)
- [ ] (acesso-e-convites 4.0, revisor-geral, 2ª) **O texto novo "Ninguém espera o convite agora: a lista mudou. Confira a situação de cada professor." não está em `cenarios.md` (RF11) nem em
      `docs/interface.md`.** Registrá-lo lá, junto do "Nenhum convite entrou na fila"; quem confere texto de tela contra o PRD é o Validador (dono: Arquiteto)
- [ ] (acesso-e-convites 4.0, revisor-geral, 2ª) **`TextoDaEtapa` (`DialogoDeEnviarConvites.tsx`): o segundo ramo testa `feito !== undefined` em vez de `etapa === 'feito'`.** Usar a etapa nos três ramos
      deixa uma só fonte de verdade; sem mudança de comportamento (dono: Implementador, junto com a próxima mudança do arquivo)
- [ ] (acesso-e-convites 4.0, revisor-geral, 2ª) **O comentário novo em `e2e/professores-envio.spec.ts` (linhas 416-417) descreve o `clock.install()`;** melhor dizer só o que garante a prova (dono: Implementador)
- [ ] (acesso-e-convites 4.0, frontend-reviewer, 2ª) **Comentário de uma linha em `DialogoDeEnviarConvites.tsx`:** a etapa `sem_destinatario` não alcança o "Reenviar", que não recebe `semDestinatario`
      (dono: Implementador, junto com a próxima mudança do arquivo)
- [ ] (acesso-e-convites 4.0, test-engineer, 2ª) **O bloco de mutação "o diálogo diz 2 professores e o servidor devolve outra contagem" fica vermelho já na primeira asserção:** um
      `falha: findByText(/^1 convite entrou na fila/)` deixaria o motivo explícito (dono: Implementador)
- [ ] (acesso-e-convites 4.0, infra-guardian, 2ª) **Se o envio falhar e a lista for relida para zero pendentes, o diálogo mostra o texto "ninguém espera" e o aviso de erro antigo juntos.** Esconder o
      `ErrorAlert` nesse estado; muda o comportamento da tela e não bloqueia (nenhum pedido sai, sem efeito na carga) (dono: Implementador)
## Da correção 2026-11-08-rota-de-envio-no-teste-de-convite (a lista de rotas com "convite"), fora dela

- [x] *(respondido na retro da F2c, 11/11/2026, aviso 4: o `executar-task`, "Quem usa o que mudou", passa a citar os inventários que quebram com um acréscimo; o portão fica como está)* (acesso-e-convites, correção 2026-11-08-rota-de-envio-no-teste-de-convite, privacy-guardian, infra-guardian e test-engineer, 1ª) **A lista de rotas com "convite" só roda na esteira.**
      `apps/api/test/convite.int.test.ts` conta as rotas do Express cujo caminho cita "convite"; a 3.0 acrescentou uma e o portão dela não o rodou (o arquivo não estava entre os
      alterados), então a falha só apareceu na esteira. Para a retro de acesso-e-convites, duas saídas: levar a lista para um teste de unidade, que o portão roda sempre, ou fazer o
      portão rodar `convite.int.test.ts` quando um controller ganha rota com "convite" no caminho (mexe em `tools/processo/`; dono: Arquiteto, para decidir na retro)

## Da tarefa 9.0 de acesso-e-convites (a senha provisória do aluno), fora dela

- [ ] (acesso-e-convites 9.0, tenancy-guardian, 1ª e 2ª) **O `repository` derivar o `alcance` do token.** `travarAlunoParaProvisoria` e `alcancaAluno` recebem o alcance do service
      (`alcanceDaGeracao`, tirado da matriz); derivá-lo no repository (`alcanceDe(requestSessao().papel, …)`) muda a assinatura e os testes dele. Junto do "ligar" da 15.0, que usa a mesma trava (dono: Arquiteto)
- [ ] (acesso-e-convites 9.0, tenancy-guardian, 2ª, test-engineer, 3ª) **Docblock de `estadoDaProvisoria`** (`credencial-matricula.repository.ts`): diz "o aluno que acabou de ser travado" e
      "Só chamar depois de `travarAlunoParaProvisoria`", e o service também o chama depois de `alcancaAluno`, sem trava (dono: Implementador)
- [ ] (acesso-e-convites 9.0, infra-guardian, 1ª) **Rótulo `resultado` na métrica `senha_provisoria.gerada`** (gerada, conflito, limite, indisponivel): muda o nome da série, o painel
      `fundacao.json` e `infra/test/metricas.int.test.ts` (dono: Implementador)
- [ ] (acesso-e-convites 9.0, infra-guardian, 1ª) **Limite de linhas por noite em `anularProvisoriasVencidas`**, com o `lote` dos irmãos (`expurgo-da-escola.repository.ts`). O volume é uma linha por
      aluno com provisória vencida e o `skip locked` já isola as escolas; muda o comportamento do expurgo (dono: Implementador)
- [ ] (acesso-e-convites 9.0, infra-guardian, 2ª) **O caso do 503 conferir também o contador de 60 por hora** de quem gera: continua zerado depois das recusas, ou chegar ao 429 da hora
      (`apps/api/test/senha-provisoria.int.test.ts`) (dono: Implementador)
- [ ] (acesso-e-convites 9.0, infra-guardian, 2ª) **Ler as cotas sem gastar antes do hash**, para o 429 não custar um hash de argon2 às 7h30. Muda a ordem e o comportamento do 429 que a Tech Spec §5
      descreve (dono: Arquiteto)
- [ ] (acesso-e-convites 9.0, revisor-geral, 2ª) **O parâmetro booleano `travar` de `#conferir`** (`senha-provisoria.service.ts`) escolhe entre dois métodos do repository; passar a função
      de alcance, ou dois chamadores explícitos (dono: Implementador)
- [ ] (acesso-e-convites 9.0, test-engineer e revisor-geral, 3ª) **O caso "o hash espera o semáforo fora da transação" prova a linha livre, não o pool livre**: uma transação aberta sem trava antes do hash
      passaria. Contar, dentro do espião, as conexões da API em `idle in transaction` em `pg_stat_activity` (`apps/api/test/senha-provisoria.int.test.ts`) (dono: Implementador)

## Da tarefa 10.0 de acesso-e-convites (o aluno entra com a provisória e troca a senha), fora dela

- [ ] (acesso-e-convites 10.0, infra-guardian, 1ª, e privacy-guardian, 1ª e 2ª) **Incluir `GET /v1/sessao/matricula/trocas` no fluxo da provisória de `infra/k6/login-7h30.js`** e dar
      limite por usuário (o `usuario_id` do bilhete) a `trocar-senha` e `/trocas`, que hoje contam só no balde por IP (`rl:ip`, 3.000 por minuto); ou o tratamento do login (só rebaixa).
      Quando a 13.0 ligar a tela (dono: Arquiteto)
- [ ] (acesso-e-convites 10.0, revisor-geral, 1ª) **Ajudante comum para a reserva dentro do semáforo, o `contaSegurada` e o `falhou`** que `troca-da-provisoria.service.ts` repete do `PasswordVerifier`.
      Refator que mexe em duas rotas de login com testes verdes (dono: Implementador)
- [ ] (acesso-e-convites 10.0, test-engineer, 1ª e 2ª) **Corrida de verdade entre gerar e trocar**, com barreira entre `paraATroca` e o `update` (`apps/api/test/troca-da-provisoria.int.test.ts`).
      Hoje a substituída está provada em sequência no repository e no service (dono: Implementador)
- [ ] (acesso-e-convites 10.0, tenancy-guardian, 2ª) **Prender a escola do `exists` de `trocarProvisoria` também a `requireEscolaId()`**, em vez de só à coluna da linha externa
      (`credencial-matricula.repository.ts`). Não muda resultado: a linha externa já está presa à escola (dono: Implementador)
- [ ] (acesso-e-convites 10.0, test-engineer, 2ª) **O caso do gatilho que recusa o `.usada`** (`troca-da-provisoria.int.test.ts:361`): trocar `toBeGreaterThanOrEqual(500)` por 500, com código tipado e sem stack
      (dono: Implementador)
- [ ] (acesso-e-convites 10.0, test-engineer, 2ª) **O `create trigger` em `auditoria` pega trava na tabela compartilhada**: se o caso oscilar na esteira, isolá-lo num arquivo próprio (dono: Implementador)

## Da correção 2026-11-08-incidente-ao-entrar-de-novo (a trava da primeira carga), fora dela

- [ ] (correção 2026-11-08-incidente-ao-entrar-de-novo, infra-guardian, 1ª) **Limite de ocorrências de `primeira-carga-travou` por execução da esteira**, acima do qual o job falha.
      Fixar o número depois de algumas execuções com o aviso (`e2e/support/profiles.ts`, `avisoDaEsteira`) (dono: Orquestrador)
- [ ] (correção 2026-11-08-incidente-ao-entrar-de-novo, infra-guardian, 1ª) **Em `e2e/guardas.spec.ts › quem passa o próprio prazo não ganha nova tentativa`**, conferir a rejeição
      por `errors.TimeoutError` em vez de `/Timeout 1000ms/` (dono: Implementador)
- [ ] (correção 2026-11-08-incidente-ao-entrar-de-novo, revisor-geral, 3ª) **Mesmo nome para duas coisas em `e2e/support/profiles.ts`**: o parâmetro do fixture `avisoDaEsteira` esconde a função
      exportada de mesmo nome. Renomear a fábrica ou o parâmetro (dono: Implementador)
- [ ] (acesso-e-convites 8.0, tenancy-guardian, 1ª) **Teste de contrato na API fixando que token de verificar vencido, usado e de formato inválido chegam todos em `NAO_ENCONTRADO`**
      (`/v1/conta/verificar`). Toca a API da 7.0, fora da 8.0 (dono: Implementador)
- [ ] (acesso-e-convites 8.0, infra-guardian, 1ª) **Registrar que o `/v1/conta/verificar` não tem limite pelo hash do token, só por IP** (`conta.controller.ts`). É da 7.0, fora da 8.0 (dono: Arquiteto)
- [x] (acesso-e-convites 8.0, revisor-geral, 1ª) **O que `/convite` sem token mostra a quem vem de "Verificar"**: hoje "O endereço do convite está incompleto…", a quem acabou de confirmar o e-mail e clicou em "Continuar".
      A 8.0 segue o `cenarios.md` "Telas" (Verificar: "Continuar" para o convite) (dono: Arquiteto)
      — *decidido em 09/11/2026 (triagem da 16.0): o Verificar não leva a `/convite` sem token. Confirmado: "E-mail confirmado. Volte à aba do convite e aceite de novo; se a
      fechou, abra o link do convite outra vez", sem "Continuar"; link que não vale: o texto de hoje, sem o link "Abrir o convite" (`cenarios.md`, "Telas", Verificar). O código
      (`VerificarEmail.tsx`, o teste dele, `e2e/verificar-email.spec.ts` e `docs/interface.md`) vai numa correção (`corrigir`), dono Orquestrador*
      — *feito na correção `2026-11-10-verificar-sem-convite`*
- [ ] (correção 2026-11-10-verificar-sem-convite, frontend-reviewer, 1ª) **Na validação e no piloto, observar se quem vem pelo link do e-mail entende "o link do convite" sem botão**; se alguém se perder, abrir um canal que não dependa do token
      (o e-mail do convite com a mesma instrução). Sem código agora (dono: Arquiteto)
- [ ] (acesso-e-convites 8.0, revisor-geral, 1ª) **Juntar o `corDaPaleta` de `e2e/verificar-email.spec.ts` ao `corDoToken` de `e2e/support/checks.ts`** quando a renomeação (X8) fechar; o motivo da cópia está escrito no spec
      (dono: Implementador)

## Da correção 2026-11-08-credencial-matricula-campo-a-mais (o contrato de `doAlunoAtivo`), fora dela

- [x] *(respondido na retro da F2c, 11/11/2026, aviso 4: o `toEqual` do retorno do repository entra entre os inventários do "Quem usa o que mudou"; o `portao-local.ts` fica como está)* (acesso-e-convites, correção `2026-11-08-credencial-matricula-campo-a-mais`, revisor-geral e test-engineer, 1ª) **Mudar o contrato de um repository devia arrastar para o portão os `*.int.test.ts` vizinhos.**
      O portão da 10.0 só rodou os testes de integração que o diff alterou, e o `credencial-matricula.repository.int.test.ts` só caiu na esteira. Muda `tools/processo/portao-local.ts`
      (dono: Arquiteto, na retro da acesso-e-convites)
- [ ] (acesso-e-convites 10.0, test-engineer, 2ª) **Gerar a provisória vigente do caso `provisória (10.0)` pelo `gravarProvisoria`** (`credencial-matricula.repository.int.test.ts`), em vez do `update`
      direto, para o caso perceber se o método deixar de apagar `senha_hash`; a vencida segue com o `update`, porque o método fixa o vencimento sozinho (dono: Implementador)
- [ ] (acesso-e-convites 10.0, test-engineer e revisor-geral, 2ª) **Caso do aluno com senha própria e provisória vigente ao mesmo tempo:** "a provisória não entra quando o aluno tem senha"
      (`credencial-matricula.repository.ts`, `pelaProvisoria`). É um estado que `gravarProvisoria` não produz; cobertura a mais, não bloqueia (dono: Implementador)

## Da tarefa 14.0 da acesso-e-convites (a conta da escola no pedido do nome), fora dela

- [ ] (acesso-e-convites 14.0, tenancy-guardian e infra-guardian, 1ª) **Conferir o provedor ligado e liberado antes do `sala.achar` no `externa/iniciar`**
      (`external-login.controller.ts`), para código errado sob escola sem o provedor não gastar o limite de código errado da escola. Muda a ordem de duas
      checagens e a assinatura do `iniciar`; não vaza dado, só gasta tentativa (dono: Implementador)
- [ ] (acesso-e-convites 14.0, infra-guardian, 1ª) **Cenário de carga com pedidos sem senha e o `oidc-falso`** em `infra/k6/reivindicacao-em-sala.js`. A Tech Spec não pede,
      e o caminho da conta é mais leve que o do hash (dono: Implementador)
- [ ] (acesso-e-convites 14.0, revisor-geral, 1ª) **O barril `apps/api/src/sessao/index.ts` exporta `ExternalLoginService` só para o `api.app.get(...)` do teste**
      `reivindicacao-com-conta.int.test.ts`. Achar outro jeito de o teste chegar ao serviço, sem alargar a API do módulo (dono: Implementador)
- [ ] (acesso-e-convites 14.0, test-engineer, 1ª) **O cookie `educa_conta_provada` reaproveitado depois da aprovação abre outro pedido**: o `reivindicar` não confere se a conta já
      está ligada na escola. Duas saídas: recusar no pedido, ou restringir o texto do `cenarios.md`. Muda comportamento ou texto de spec; decisão do Arquiteto, antes da 15.0 (dono: Arquiteto)
- [ ] (acesso-e-convites 14.0, test-engineer, 1ª) **A transferência provada pelo job da planilha**, e não por `DecisaoRepository.fechar` direto, no caso da transferência e da virada de
      `reivindicacao-com-conta.int.test.ts`. O check do banco já prova a anulação; trocar o caminho é refatoração (dono: Implementador)
- [ ] (acesso-e-convites 14.0, privacy-guardian, 1ª) **O professor com domínio liberado e sem ligação, entrando com `intencao=reivindicar`, vira "conta provada" e pode pedir um nome**:
      a aprovação humana segura o caso; falta só a nota na Tech Spec e no `cenarios.md` (dono: Arquiteto)
- [ ] (acesso-e-convites 14.0, conformidade-reviewer, 1ª) **O SQL de volta de versão do `docs/runbook.md` não grava auditoria por pedido encerrado.** Encerrar não é decidir sobre o aluno
      (regra 70 item 2); avaliar um registro de operação para o procedimento (dono: Arquiteto)
- [ ] (acesso-e-convites 14.0, tenancy-guardian e privacy-guardian, 2ª) **Token ou código do link na query do GET `iniciar` fica no histórico do navegador** do computador da escola
      (`docs/lgpd.md`, linha do acesso da turma). Na 15.0, avaliar se a tela mantém o token fora da URL, com um POST de formulário que redireciona (dono: Implementador, na 15.0)
- [ ] (acesso-e-convites 14.0, infra-guardian e revisor-geral, 2ª) **Separar o `VALIDATE` e o índice da `0047_reivindicacao_conta.sql` em passo próprio** (índice `CONCURRENTLY`), porque o migrador
      roda a migration numa transação e os dois seguram o lock do `ADD`. Gatilho: o tamanho da tabela `reivindicacao` (dono: Implementador)
- [ ] (acesso-e-convites 14.0, test-engineer, 2ª) **O caso do código errado pelo `iniciar`** (`reivindicacao-com-conta.int.test.ts`, "o código errado pelo início"): para o código certo, conferir também que
      o `Location` aponta para o authorize do `oidc-falso`; e excluir `a.codigo` do laço dos códigos sorteados, para o caso ser determinístico (dono: Implementador)

## Da tarefa 17.0 da acesso-e-convites (a leitura do alvo da senha provisória), fora dela

- [ ] (acesso-e-convites 17.0, privacy-guardian, 1ª) **Falha intermitente em `arquivo-do-titular.int.test.ts:1338`** (o caso "Meus dados"…, "no máximo 50"): passou nas duas reexecuções e está fora da
      17.0; descobrir a ordem ou o dado de outro caso que a faz oscilar (dono: Implementador)
- [ ] (acesso-e-convites 17.0, test-engineer, 1ª) **Os blocos de `9_task.md:109-117` não acham mais o contexto** depois que a 17.0 extraiu `#condicoesDoAlcance` (`.where(`/`and(` viraram
      `return and(`). O `9_task.md` é de tarefa encerrada e não se edita; atualizar o contexto desses blocos se algo voltar a aplicá-los (dono: Implementador)
- [ ] (acesso-e-convites 17.0, privacy-guardian, 2ª) **A turma da leitura do alvo para o professor, com o aluno em duas turmas no ano.** Hoje a `turma` é a primeira por nome; para o professor
      poderia ser a dele. Muda o contrato (a turma passaria a depender de quem lê); a validação decide, e o caso da turma ganha a variante do professor (dono: Implementador)
- [ ] (acesso-e-convites 17.0, revisor-geral e test-engineer, 3ª) **O caso das três turmas** (`senha-provisoria.int.test.ts`, "o aluno com dois vínculos confirmados no ano em curso (três turmas)…"):
      o título diz "dois" e o caso cria três (trocar o título e o `teste:` dos dois blocos de mutação da 17.0 juntos), e incluir
      `expect(await nomeDaTurma(s.turma)).toBe('2ºB')` entre as premissas, para a dependência da fixture ficar escrita (dono: Implementador)

## Da tarefa 13.0 da acesso-e-convites (a tela de trocar a senha provisória), fora dela

- [ ] (acesso-e-convites 13.0, privacy-guardian, 1ª e 2ª) **O bilhete da troca sobrevive ao botão "voltar" do navegador**: só o link "Voltar à entrada", um novo login ou recarregar o apagam.
      Sugestão: `esquecerBilheteDaTroca()` ao montar `EntrarNaEscola`, com caso de e2e e ajuste do `docs/interface.md`. Muda comportamento; o bilhete vale 10 min, na mesma aba (dono: Arquiteto)
- [ ] (acesso-e-convites 13.0, infra-guardian, 1ª) **Reenvio depois de falha de rede com a troca já gravada mostra "Peça a senha de novo ao professor"**; sugestão de acrescentar "Se você já
      criou a sua senha, entre com ela". Muda o texto e o fluxo da tela, e o texto é do `cenarios.md`: decisão de produto (dono: Arquiteto)
- [ ] (acesso-e-convites 13.0, frontend-reviewer, 1ª) **Frase "Não reconhece alguma? Avise o professor" sob o título da lista de provisórias anteriores.** Texto de produto novo, que o revisor
      mesmo condiciona a o produto querer esse caminho (dono: Arquiteto)
- [ ] (acesso-e-convites 13.0, frontend-reviewer, 1ª) **A lista cheia rola 39 px a 1366 × 768 e o "Voltar à entrada" sai da primeira dobra.** Nenhum RF pede que a tela caiba; ajuste de layout
      (dono: Implementador)
- [ ] (acesso-e-convites 13.0, revisor-geral, 1ª) **Conferir `bilhete.numero !== numeroDoBilhete` → `NAO_AUTENTICADO` em `apps/web/src/api/troca-da-provisoria.ts` antes da leitura.** Hoje
      a leitura do aluno que saiu é protegida só pelo `signal` do TanStack; a conferência fecha o caso sem depender dele (dono: Implementador)
- [ ] (acesso-e-convites 13.0, revisor-geral, 1ª) **Dois botões "Tentar de novo" com o mesmo nome acessível** quando a lista e a troca falham juntas, em `TrocarSenhaProvisoria.tsx`.
      Ajuste de acessibilidade com texto novo (dono: Implementador)
- [ ] (acesso-e-convites 13.0, privacy-guardian, 2ª) **O título do caso "o bilhete vencido na hora de trocar"** em `TrocarSenhaProvisoria.test.tsx` diz "a senha digitada sai da tela" e a
      asserção que restou prova que o campo da senha sai; trocar o título na próxima vez que o arquivo for tocado (dono: Implementador)
- [ ] (acesso-e-convites 15.0, divergência 3) **"Eu" mostra a conta já ligada.** Hoje "Conta da escola ligada" aparece só na volta do provedor; numa visita seguinte o botão reaparece (ligar a mesma conta
      de novo é `ligada`, sem segundo registro). Mostrar o estado exige o `/v1/eu` (ou uma rota de leitura) dizer se há conta ligada, com o provedor e sem e-mail, e o arquivo do titular
      acompanhar (dono: Arquiteto, com a tela)
- [ ] (acesso-e-convites 15.0, privacy-guardian, 1ª) **Exigir o `auth_time` na ligação da conta em "Eu".** Hoje o `iniciar` do `intencao=ligar` pede a prova de novo (`max_age=0` e `prompt`) e o retorno recusa
      um `auth_time` de mais de 120 s, mas a claim ausente não recusa: o Google só a traz com um ajuste do console dele, e a Microsoft a traz como opcional. Quando a escola piloto conferir que o
      provedor a traz, exigi-la no `OpenIdClientAdapter.concluir` (`maxAge` do `openid-client`) e trocar a claim ausente por `recusada` (dono: Arquiteto, com o provedor da escola)
- [ ] (acesso-e-convites 15.0, frontend-reviewer, 1ª) **Reservar a altura da seção "Conta da escola" enquanto os provedores carregam** (esqueleto ou "Carregando…"), para a página não descer quando a seção
      aparece. O caso "carregando: nada até saber a escola" fixa hoje o contrário; mudar pede a spec (dono: Arquiteto, com a tela)
- [ ] (acesso-e-convites 15.0, frontend-reviewer e privacy-guardian, 1ª) **Texto de `conflito` e de `recusada` para o aluno que já tem outra conta e para a sessão que acabou.** Os textos são os de
      `cenarios.md` RF14, "Telas"; mudá-los passa pela spec (dono: Arquiteto)
- [ ] (acesso-e-convites 15.0, frontend-reviewer, 1ª) **Mover o foco para o aviso depois de "ligada"**, com teste de foco: muda o comportamento da tela (dono: Validador, na validação da spec)
- [ ] (acesso-e-convites 15.0, frontend-reviewer, 1ª) **Fotografar a seção "Conta da escola" quando a vitrine liberar um provedor.** A vitrine não libera provedor hoje, e a foto da tarefa saiu de uma
      linha inserida à mão no banco de teste (dono: Validador, que fotografa a seção no fim da spec)
- [ ] (acesso-e-convites 15.0, privacy-guardian, 1ª) **Guardar na auditoria se a ligação nasceu em "Eu" ou na aprovação do pedido.** Muda o dado da `conta_externa.ligada`, e a tarefa não prevê
      (dono: Arquiteto, junto do item "Eu mostra a conta já ligada")
- [ ] (acesso-e-convites 15.0, infra-guardian, 1ª) **Contar o `iniciarParaLigar` também no limite do usuário e da escola**, na próxima rodada sobre o login externo. Muda o limite, e o vetor vale para o
      `iniciar` simples desde a 13.0 (dono: Implementador)
- [ ] (acesso-e-convites 15.0, infra-guardian, 2ª) **A recusa por `auth_time` antigo entra no mesmo `ligacao_recusada` do domínio.** Dar a ela um rótulo próprio ou um log com o motivo, e pôr a checagem de NTP no
      runbook (a folga é de 120 s). Rótulo novo pede o painel e o runbook (dono: Implementador)
- [ ] (acesso-e-convites 15.0, infra-guardian, 2ª) **O `staleTime` da lista de provedores dentro de `acessoDaEscolaQueryOptions`**, para `EntrarNaEscola.tsx` também usar; hoje só "Eu" o define em
      `ContaDaEscola.tsx`. Muda a tela de entrada (dono: Implementador)
- [ ] (acesso-e-convites 15.0, privacy-guardian e test-engineer, 2ª) **Endurecer o `auth_time` da ligação**, junto do item de exigir a claim: recusar um valor no futuro (hoje passa; o token é assinado), provar
      a janela de 120 s com um unitário de `#resultadoDaLigacao` e relógio falso (119 s e 121 s), e trocar "mais de 120 s" por "muito antigo" na tabela de testes do `15_task.md` (dono: Implementador)
- [ ] (acesso-e-convites 15.0, revisor-geral, 2ª) **Os comentários do `staleTime`** (`ContaDaEscola.tsx`, o docblock de `PRAZO_DOS_PROVEDORES_MS`, e `ContaDaEscola.test.tsx`) prometem mais do que o código entrega: o ganho
      vale para o mesmo aluno voltando a "Eu" na mesma sessão, e o `gcTime` padrão é de 5 min. Só comentário (dono: Implementador)
- [ ] (acesso-e-convites 15.0, revisor-geral, 2ª) **Registrar na `techspec.md` §5, junto da trava, que a corrida da sessão que acaba depois da conferência é aceita.** Hoje a decisão está no docblock de
      `travarAlunoDaSessao` (dono: Arquiteto)
- [ ] (acesso-e-convites 15.0, test-engineer, 2ª) **O caso "o aluno com duas sessões" só mata a mutação de `sessao.id` pela ordem física das linhas** (`.limit(1)` sem `ORDER BY`): criar a sessão aberta
      do mesmo aluno **antes** da sessão do `iniciar`, para a prova não oscilar (dono: Implementador)

## Da tarefa 16.0 da acesso-e-convites (a conta da escola na sala), fora dela

- [ ] (acesso-e-convites 16.0, frontend-reviewer, 1ª) **A confirmação "Conta da escola confirmada…" usa a cor `pendente` (âmbar), a mesma da "espera".** Um tom neutro ou de
      sucesso diria melhor. Troca de cor de uma tela, sem RF que a peça (os tokens passam no contraste); mexer nela refaz as fotos (dono: Implementador, numa correção de pele)
- [x] *(resolvido na correção `2026-11-10-vitrine-com-provedor`: as duas escolas liberam o Google para o domínio do `oidc-falso`, e a cheia ganha o acesso da sala, com link e código no resumo)* (acesso-e-convites 16.0, conformidade-reviewer, 1ª) **Ligar um provedor na escola da vitrine (`tools/vitrine/`).** Hoje a vitrine não mostra o botão "Entrar com a conta da escola"
      nem a conta confirmada, e o Validador fotografa cada requisito com tela. **O Orquestrador deve saber antes do `/validar`** (dono: Implementador, ajuste de `tools/vitrine/`)
- [x] (acesso-e-convites 16.0, infra-guardian, 2ª) **O `decidir` em lote de 40 do K2 passa de 2 s: p95 de 2.090 ms contra 778 ms na 9.0** (feito em 10/11: a causa medida não é uma espera de ~2 s, é CPU negada às duas APIs de `cpus: 1` (`infra/compose.carga.yml`) com a máquina dividida entre andares e o hash a 42 ms contra 30 ms da calibração, throttling de 27%; K2 repetido com a máquina calma, uma rodada: `decidir` p95 de 1.865 ms (máx. 2.099), folga de 135 ms contra os 2.000, zero 5xx e zero 429; correção `2026-11-10-k2-calmo` e o diagnóstico do Arquiteto, `.processo/ordens/diagnostico-k2-decidir.md`; a medida do hash na VPS e a saída de código estão nos itens abaixo). Medido nesta tarefa com a infra do HEAD (sem a 16.0), na mesma máquina:
      o mesmo valor, então não vem da 16.0. A 14.0 mexeu em `apps/api/src/sala/decisao/decisao.service.ts` (a conta da escola no pedido) em 08/11, e a máquina divide a CPU com os outros andares
      (carga 7 em 12 núcleos). Rodar o K2 com o `decisao.service.ts` da 9.0 para separar a causa; o limite de 2 s é do `cenarios.md` K2 (dono: Arquiteto, antes do `/validar`)
      O p95 deu 2.088, 2.090, 2.096, 3.047 e 3.417 ms nas rodadas com a máquina dividida: o valor acompanha a carga, e não é uma espera fixa (timeout de cliente Redis, lock e `statement_timeout`
      foram descartados no diagnóstico). Com a máquina calma deu 1.865 ms, com o throttling ainda em 27% e uma rodada só: passou com folga curta
- [ ] (acesso-e-convites 16.0, Arquiteto, diagnóstico da escalada do `infra-guardian`) **Pergunta para o Joaquim, antes do piloto: a entrada pela conta da escola ainda pode receber 429 do balde por IP?**
      Pela D48 a entrada pela conta é o caminho de todo dia, e `iniciar`, `retorno` e `renovar` são `@Public()` sem rebaixamento: contam no `rl:ip` anônimo e, passado o teto
      (`LIMITE_REQ_IP_ANONIMO_MIN`, 6.000 por minuto desde a 16.0), a escola inteira atrás do NAT leva `LIMITE_EXCEDIDO`. Hoje só o teto a protege, e o mesmo teto de 6.000 vale para `rl:ip-login` e `rl:ip:op`: um IP faz o dobro de tentativas de login sem ser rebaixado. Saídas: um balde próprio da
      entrada pela conta (`iniciar`, `retorno`, `renovar`) ou um rebaixamento com fila, como o do login por senha. Não cabe na 16.0 (mexe em `apps/api/src/sessao/external/external-login.controller.ts`
      e no `renovar`; o rebaixamento do `iniciar` e do `retorno` não tem semáforo de hash a proteger, só tiraria a recusa). Dono: Joaquim; volta antes do piloto, ou já se o pico do `k2_conta` passar de 80% do teto
- [ ] (acesso-e-convites 16.0, infra-guardian, 3ª) **Trocar o `LIMITE_REQ_IP_ANONIMO_MIN` para 6000 no `.env` da produção (VPS) antes de a primeira escola com Workspace entrar.** O `infra/compose.yml` exige a variável do `.env`,
      e nenhum deploy leva o valor do `.env.example` para lá: a produção segue nos 3.000 que a 16.0 provou insuficientes (cerca de 3.400 por minuto no primeiro dia pela conta). O mesmo teto vale para `rl:ip-login` e
      `rl:ip:op`: um IP passa a fazer o dobro de tentativas de login sem ser rebaixado (a proteção por conta e o semáforo do hash seguem), e o risco do código de turma dobra (`docs/infra.md` 5.1). Dono: Joaquim, na troca de deploy, fora do horário letivo
- [ ] (acesso-e-convites 16.0, privacy-guardian, 3ª) **`tasks/prd-apresentacao-escola/techspec.md:234` diz "~0,2% de chance em uma semana" com o teto de 3.000 do IP anônimo;** com os 6.000 da 16.0 é ~0,4% (corrigido no runbook e em `docs/infra.md` 5.1). Documento de outra spec: o Arquiteto alinha na próxima triagem (dono: Arquiteto)
- [x] (acesso-e-convites 16.0, infra-guardian, 4ª) **Rodar `npm run carga:sala -- --fases k2_conta` com o medidor novo (o `SCAN` até o cursor voltar a `'0'`) antes da validação e trocar o número se mudar.** O pico de 3.579 (em `16_task.md`, `docs/runbook.md` e `docs/infra.md` 5.1) foi medido com o medidor antigo, de uma página de `SCAN`, que só podia dar número menor que o real; o zero 429 já prova que ficou abaixo dos 6.000 (dono: Implementador, na 17.0 ou antes do Validador). **Feito em 10/11 (correção `2026-11-10-medidor-do-balde-anonimo`): o pico é 3.678 de 6.000 (61%), e o número foi trocado nos três documentos**
- [x] (acesso-e-convites 16.0, infra-guardian e test-engineer, 4ª) **`medirOBaldeAnonimo` e o laço do cursor (`valoresDoBaldeAnonimo`) sem caso unitário:** extrair a paginação para uma função que recebe um `scan` falso de duas páginas, e o contador de erros do medidor impresso junto da linha "não foi lido" (o `cliente.on('error', () => undefined)` cala o erro de conexão; o `k2_conta` já reprova sem leitura). Muda `infra/scripts/carga-sala.ts` (dono: Implementador). **Feito em 10/11 (correção `2026-11-10-medidor-do-balde-anonimo`)**
- [ ] (correção 2026-11-10-medidor-do-balde-anonimo, privacy-guardian, 1ª) **`infra/scripts/carga-sala.ts` imprime `erro.message` quando o cenário inteiro falha** (perto da linha 659), e a mensagem do `ioredis` pode trazer a chave `rl:ip:<ip>` se o medidor passar a relançar o erro. Hoje o erro do medidor não chega até ela; conferir na tarefa que mudar o medidor ou o tratamento de erro da carga (dono: Implementador)
- [ ] (correção 2026-11-10-medidor-do-balde-anonimo, test-engineer, 1ª) **A ligação `cliente.on('error', medidor.registrarErro)` em `medirOBaldeAnonimo` não tem caso:** voltar a `() => undefined` não derruba teste nenhum (exigiria a função receber o cliente ou uma fábrica). Não bloqueia: com o Redis fora do ar o `scan` também rejeita e o `catch` provado deixa `erros > 0`. Na tarefa que tocar a assinatura de `medirOBaldeAnonimo` (dono: Implementador)
- [ ] (acesso-e-convites 16.0, revisor-geral e infra-guardian, 4ª) **Alinhar o texto da spec ao medidor novo:** `16_task.md` (a descrição do balde, "sem o `rl:ip:op:` nem o `rl:ip-login:`") não cita o `rl:ip:senha:`, e o `cenarios.md` (K2, balde anônimo) deve dizer que pico 0 reprova no `k2_conta`. Frase de documento, sem efeito no código (dono: Arquiteto, na próxima triagem)
- [ ] (acesso-e-convites 16.0, frontend-reviewer, 4ª) **No celular, "Não é a sua turma? Usar outro código" quebra em duas linhas:** texto mais curto, na próxima tarefa que tocar `apps/web/src/pages/TurmaPublica.tsx`; funciona como está (dono: Implementador)
- [x] *(resolvido na correção `2026-11-10-vitrine-com-provedor`: `tirarAFoto` passa `animations: 'disabled'` ao `fullPage`, que é o que recomeçava a entrada da onça; o e2e `vitrine-foto.spec.ts` prova na sala real)* (acesso-e-convites 16.0, frontend-reviewer, 2ª) **A onça sai translúcida na foto do computador** (entrada de 240 ms capturada no meio): a vitrine deve esperar a animação antes de fotografar (dono: Implementador, `tools/vitrine/`)
- [ ] (acesso-e-convites 16.0, tenancy-guardian e revisor-geral, 2ª) **A carga libera o provedor da escola por `insert` direto em `provedor_escola`** (`infra/scripts/carga-sala.ts`), e não por `PUT /v1/escola/provedores`: o `escolaId` é o da própria
      escola e não vaza; é fidelidade da carga, não defeito (dono: Implementador)
- [ ] (acesso-e-convites 16.0, privacy-guardian, 2ª) **Provar na conferência da carga que nenhuma `conta_externa` da escola de carga guarda e-mail ou `hd`** (`infra/scripts/conferir-carga-sala.ts`): está provado pelos testes de integração da 14.0 (dono: Implementador)
- [ ] (acesso-e-convites 16.0, revisor-geral, 2ª) **`ROTA_DO_LOGIN_EXTERNO` e o `[a-z]+` de `conferir-carga-sala.ts` escrevem a rota `sessao/externa` em pedaços** para o guarda `tools/renomear/restos` não achar o nome antigo. O caminho do projeto é classificar os
      arquivos novos como `fica` em `tools/renomear/mapas/6.json` (dono: Implementador)
- [ ] (acesso-e-convites 16.0, retro da F2c) **Três recomendações do `test-engineer` (2ª) para a retro** *(retro da F2c, 11/11/2026: o padrão — esperar pelo sinal, não por um quadro — foi às perguntas 5 e 10 da autoconferência; os três casos ficam aqui)*: o e2e do clique duplo (`e2e/conta-da-escola-na-sala.spec.ts`) espera um quadro de animação antes de conferir `idas` (usar `expect.poll`);
      a espera de 50 ms dentro de `act` em `esperarOsProvedores` funciona porque a rede falsa responde em microtarefas; e o caso da fração de alunos pela conta deve afirmar direto que nenhum `viaConta` cai nas posições de disputa
      (dono: Implementador)
- [ ] (acesso-e-convites, correção `2026-11-10-vitrine-com-provedor`, frontend-reviewer, 1ª) **O `foto` não chega à "Conta da escola confirmada".** O `chromium.launch()` de `tools/vitrine/foto.ts` não leva o
      `--host-resolver-rules` do `playwright.config.ts` (`MAP oidc-falso:8080 127.0.0.1:<OIDC_FALSO_PORTA_HOST>`), e o `--clicar` só clica: falta o `--preencher` para digitar o assunto `google-aluna-a` no provedor.
      Hoje o clique em "Entrar com a conta Google da escola" sai em página branca (dono: Implementador, muda a interface do comando)
- [ ] (acesso-e-convites, correção `2026-11-10-vitrine-com-provedor`, revisor-geral, 1ª) **A vitrine antiga é detectada por `provedor === undefined`**, e o arquivo `.processo/vitrine.json` não tem número de versão (dono: Implementador, `tools/vitrine/escola.ts`)
- [ ] (acesso-e-convites, correção `2026-11-10-vitrine-com-provedor`, test-engineer, 1ª) **O acesso da sala vence em 7 dias e a lista de nomes livres se esgota** (se o Validador reivindicar os dois nomes livres, o botão da sala some): o `mostrar` deve avisar nos dois casos (dono: Implementador, `tools/vitrine/`)
- [ ] (acesso-e-convites, correção `2026-11-10-vitrine-com-provedor`, 2ª rodada, infra-guardian, test-engineer e revisor-geral) **Ajustes do `e2e/vitrine-foto.spec.ts` (dono: Implementador):** no celular a onça é parada e `antes` pode ser `[]`, então a comparação só prova a altura do recorte
      (afirmar que não há animação ali, ou deixar escrito; e a primeira mutação só falha no `chromebook`); conferir `estados()` logo depois de `tirarAFoto`, antes do `devicePixelRatio` e do `readFileSync`; o mapa de `estados()` mistura `playState` com `'infinita'`
      (função com nome ou objeto `{ infinita, estado }`)
- [ ] (acesso-e-convites, correção `2026-11-10-vitrine-com-provedor`, test-engineer, 2ª) **As duas chamadas de `tirarAFoto` em `foto.ts` (a do recorte e a do `catch`) não têm bloco de mutação:** trocar `tirarAFoto` por `page.screenshot` não deixa nada vermelho. Um caso de guarda afirmando que
      `foto.ts` não chama `page.screenshot` direto, com um bloco para cada chamada; entra junto com o item do `--host-resolver-rules` e do `--preencher`, que toca `foto.ts` (dono: Implementador)
- [ ] (acesso-e-convites, correção `2026-11-10-vitrine-com-provedor`, test-engineer, 2ª) **`escola.ts`, o comentário de `DOMINIO_DO_PROVEDOR_SINTETICO` ainda diz que "a sala mostra 'Conta da escola confirmada'":** escrever "no e2e"; muda junto com o resumo no item do `--preencher` (dono: Implementador)
- [ ] (acesso-e-convites, correção `2026-11-10-vitrine-com-provedor`, tenancy-guardian, 1ª) **`escola.int.test.ts`:** conferir também que o acesso da sala da cheia não aparece com o `escola_id` da vazia (o teste de hoje só conta zero acessos na vazia; a separação vem de `gerarAcessoDaSalaNoBanco`, que já filtra por escola) (dono: Implementador)
- [ ] (correção `2026-11-10-carga-professores`, infra-guardian, validação de acesso-e-convites, crítico 1) **Medir na VPS de produção (D82), antes do piloto, o hash `t=12` e a fase `professores`.** A calibração do hash (`m=19456, t=12, p=1`, ~30 ms) e o login às 7h30 foram medidos só no host de desenvolvimento, com `cpus: 1` por API; o `.env` da produção não os confirma. Na VPS: (a) os 20 hashes de `docs/runbook.md`, "Quando a carga vale como registro" (a mediana precisa ficar até ~35 ms; se passar, a saída é mais CPU por instância ou `t` menor, **nunca abaixo do mínimo da OWASP**); (b) `npm run carga:login -- --fases rajada` e `npm run carga:importacao -- --fases professores` no compose de carga da VPS, fora do horário letivo, com o `cpu.stat` das APIs lido. (c) **o K2 também** (`npm run carga:sala -- --fases k2`): na máquina de desenvolvimento ele passou calmo com 135 ms de folga (p95 de 1.865 ms contra 2.000, throttling de 27%, uma rodada: correção `2026-11-10-k2-calmo`), então a VPS decide se o `t=12` se recalibra; **a alternativa** é a saída 1 do diagnóstico do K2 (`.processo/ordens/diagnostico-k2-decidir.md`): menos idas ao banco por id no `decidir` (cerca de 5 em vez de 11 por id), que mexe em `apps/api` e tira o `decidir` da dependência da CPU. Dono: Joaquim, junto da escolha do provedor (D82) e da troca do `LIMITE_REQ_IP_ANONIMO_MIN` no `.env` (o item da 16.0 "Trocar o `LIMITE_REQ_IP_ANONIMO_MIN` para 6000 no `.env` da produção (VPS)")
- [ ] (correção `2026-11-10-carga-professores`, infra-guardian, 2ª) **`docs/runbook.md`, "Quando a carga vale como registro": citar `tasks/correcoes/2026-11-10-carga-professores.md` também no "6% a 8%" de throttling da rodada reprovada,** para o texto do runbook e o da correção não divergirem se um dos dois mudar. Hoje o número é o mesmo nos dois e a condição 3 já cita a correção como origem das outras faixas (dono: Implementador, na próxima mexida no runbook de carga)

## Do fechamento da acesso-e-convites (F2c, 10/11/2026), fora dela

- [x] *(fechado na retro da F2c, 11/11/2026, sem mudança: a tarefa nova leva todos os guardiões, que leram o desenho na 18.0, e nada se perdeu)* (validação de acesso-e-convites, rodada 2, menor 1, 10/11/2026) **Desenho novo que entra na Tech Spec pela triagem, com rota e migration, pede a rodada de `revisar-spec`?** O "Corrigir o e-mail" (`techspec.md:145`) entrou pela triagem do Arquiteto (`9741b5f5`) sem a rodada; os guardiões o leram só pela 18.0 (seis APROVADO na 2ª), e nada se perdeu. O processo não pede `revisar-spec` para triagem de validação. Dono: retro de acesso-e-convites
- [ ] (validação de acesso-e-convites, rodada 2, menor 2, 10/11/2026) **Depois do "Corrigir o e-mail" o convite fica `copiado` (envio nulo) e o "Reenviar" some do painel** (`apps/web/src/areas/coordenacao/professores/envio-do-convite.ts:54`, `podeReenviar`). Quem fecha o diálogo sem "Enviar por e-mail" só manda o e-mail a esse professor pelo "Enviar convites", que vai a todos os que esperam e refaz os links deles. Não quebra a borda (o diálogo oferece os dois caminhos na hora e o e2e o anda), e o professor `copiado` já era assim antes; decidir se `podeReenviar` vale também para `copiado`. Dono: Arquiteto, na próxima mexida em Professores
- [ ] (validação de acesso-e-convites, rodada 2 menor 3 e rodada 1 menor 5, 10/11/2026) **Os contêineres `educa-teste-*` dos ambientes 0, 1 e 2 ficaram parados** (os volumes ficam, com o banco e a vitrine) por causa das corridas de carga. O próximo `node tools/ci/e2e.ts --manter-ambiente`, o portão ou o teste de integração os sobe de novo; `node tools/vitrine/vitrine.ts mostrar` só responde com a web de pé. Dono: Orquestrador, ao usar o ambiente
- [ ] (validação de acesso-e-convites, rodada 2, menor 4, e correção `2026-11-10-carga-professores`, infra-guardian, 2ª, 10/11/2026) **Os scripts de carga (`infra/scripts/carga-*.ts`) medirem o hash e o throttling sozinhos, antes e depois da rodada, e recusarem o registro (ou marcarem "não vale") com o hash acima de ~35 ms;** hoje a condição é de quem roda, escrita no runbook ("Quando a carga vale como registro"). Junto: o laço dos 20 hashes durante a repetição (ou o load a cada 5 s), porque o `cpu.stat` a cada 5 s não mostra o custo do hash no meio da rodada. Mexe em `infra/scripts/` e `infra/test/`. Dono: Arquiteto
- [ ] (correção `2026-11-10-carga-professores`, infra-guardian, 3ª, 10/11/2026) **Definir se a regra de repetir uma vez vale também quando o throttling da condição 3 passa da faixa do cenário num vermelho.** É regra nova de medição, fora de uma correção só de documento; decidir junto do item dos scripts de carga medirem e recusarem o registro. Dono: Arquiteto
- [ ] (correção `2026-11-10-k2-calmo`, infra-guardian, test-engineer e revisor-geral, 1ª, 10/11/2026) **A meta de ~10% de throttling do diagnóstico vale para o K2 (`LOGIN_HASH_CONCORRENCIA=2`, `cpus: 1`)?** O K2 calmo passou com 27% de throttling, uma rodada só e 135 ms de folga (p95 de 1.865 ms contra 2.000): repetir a rodada, ou o Arquiteto dizer se a meta vale. Dono: Arquiteto (repetir: Orquestrador, antes da próxima validação que dependa do K2)
- [ ] (validação de acesso-e-convites, rodada 1, menor 2, 10/11/2026) **`apps/api/test/convites-enviar.int.test.ts:174`: a borda "professor cadastrado pela grade ou pela planilha entra no Enviar seguinte" é provada pela equivalência do convite copiado** (o mesmo insert de `convite-da-escola.repository.ts:71`), e não importando pela planilha. Vale enquanto o insert for um só; provar pela planilha na próxima funcionalidade que mexer na planilha de professores. Dono: test-engineer
- [ ] (validação de acesso-e-convites, rodada 1, menor 3, 10/11/2026) **`apps/web/src/pages/TrocarSenhaProvisoria.tsx`: a 360 px "Criar a senha e entrar" aparece num laranja mais claro que a 1366 px, com o campo vazio** (`troca-celular.png`). Conferir se é o estado desabilitado de propósito ou o contraste do botão; não bloqueia (o e2e de axe passou a 360 px). Dono: frontend-reviewer, na próxima tela do aluno
- [ ] (validação de acesso-e-convites, rodada 1, menor 4, 10/11/2026) **`apps/web/src/pages/TurmaPublica.tsx`: a página pública da sala rola a 1366 × 768 (970 px),** agora com a seção "Tem a conta da escola?" acima dos nomes. Nenhum RF pede que caiba e nada fica cortado; anotar no `docs/interface.md` se a entrada da sala deve caber. Dono: Arquiteto
- [ ] (acesso-e-convites 5.0, privacy-guardian, 1ª, 10/11/2026) **O piso de 400 ms do "esqueci a senha" não cobre o erro:** falha de banco ou de cifra em `#abrirLink` responde 500 só para a conta existente; engolir a falha depois do piso e devolver 202. Muda o comportamento e o contrato do 202, e precisa de decisão de produto sobre engolir erro de infraestrutura (hoje o 500 só aparece com o banco ou a cifra fora do ar, e não por causa do e-mail digitado). Dono: Joaquim, decisão de produto
- [ ] (acesso-e-convites 5.0, revisor-geral, 1ª, 10/11/2026) **`senha.service.ts` importa `tokenNovo` de `../convite/convite.service.js`:** mover para `credencial/token-hash.js`. Mexe em `convite.service.ts`. Dono: Implementador
- [ ] (acesso-e-convites 5.0, infra-guardian e revisor-geral, 1ª e 2ª, 10/11/2026) **Rótulo `classe` (`convite` ou `conta`) em `email_por_resultado` e `email_adiado`,** para o alerta `educa-email-falhou` separar o link da conta; a descrição "do convite" do alerta é corrigida junto. Muda a série da métrica e o alerta (dono: Implementador)
- [ ] (acesso-e-convites 5.0, infra-guardian, 1ª e 2ª, 10/11/2026) **Contador `senha.esqueci.descartado{motivo: ip|email}` para o balde cheio do "esqueci a senha".** Métrica nova; o runbook já manda deduzir do log `senha.link_na_fila` rarefeito (dono: Implementador)
- [ ] (acesso-e-convites 5.0, tenancy-guardian, 2ª, 10/11/2026) **No caso da eliminação agendada, conferir que o login por e-mail na escola da eliminação segue dando `ACESSO_SUSPENSO`** (uma linha). O comentário do caso diz que o login tem caso próprio; a validação da funcionalidade conferiu o resto (dono: Implementador)
- [ ] (acesso-e-convites 5.0, privacy-guardian e revisor-geral, 2ª, 10/11/2026) **`senha.redefinida` ainda sai pelo `Logger` do Nest, sem id, e o serviço usa dois loggers:** passar para o logger JSON e remover o `#logger`. Não vaza dado; muda o formato de um evento já provado pelo teste do log (dono: Implementador)
- [ ] (acesso-e-convites 5.0, privacy-guardian, 2ª, 10/11/2026) **A eliminação agendada recebe `senha.redefinida` depois do agendamento:** confirmar, na tarefa que mexer na eliminação, que o registro é tratado quando ela se cumpre (D85). Dono: quem tocar a eliminação
- [ ] (acesso-e-convites 5.0, revisor-geral, 2ª, 10/11/2026) **O espião de `WindowCounter.prototype.somar` do caso "o piso desconta o trabalho já feito" supõe duas chamadas por pedido.** Só quebra se um terceiro contador entrar no "esqueci"; hoje o caso tem bloco vermelho (dono: Implementador)
- [ ] (acesso-e-convites 6.0, frontend-reviewer, privacy-guardian e revisor-geral, 1ª, 10/11/2026) **Derivar "Ele vale 1 hora." de uma constante em `@educa/shared`, e dar nome genérico ao `TAMANHO_MAXIMO_TOKEN_DE_CONVITE`,** hoje usado também pelos links de redefinir e verificar. Toca `packages/shared` (dono: Implementador)
- [ ] (acesso-e-convites 6.0, test-engineer, 1ª, 10/11/2026) **`RedefinirSenha.tsx`, `definirFalha(undefined)` depois da resposta, sem caso:** depois de "Tentar de novo", a API recusa a senha e o aviso de rede deve sair com a regra no campo. Caso novo de e2e (dono: Implementador)
- [ ] (acesso-e-convites 6.0, frontend-reviewer e revisor-geral, 2ª, 10/11/2026) **`apps/web/src/api/senha.ts`: linhas do comentário acima de 130 colunas, e "(regra 50, item 4)" cita a regra para o contrato em `packages/shared`, que é a regra 00.** Só comentário; entra na próxima tarefa que tocar o arquivo (dono: Implementador)
- [ ] (acesso-e-convites 6.0, frontend-reviewer, 2ª, 10/11/2026) **Em `/redefinir` sem token, "Esqueci a senha" é o único caminho:** um "Voltar para entrar" ao lado ajudaria. O texto da tela vem de `cenarios.md` "Telas"; mudar é decisão da spec (dono: Arquiteto)
- [ ] (acesso-e-convites 6.0, infra-guardian, 2ª, 10/11/2026) **`e2e/esqueci-a-senha.spec.ts`: o bloco "Redefinir" gasta 8 dos 10 pedidos por minuto do balde:** zerar o balde no seed do e2e, ou deixar o limite configurável no ambiente de teste. Tarefa própria de infra de teste (dono: Implementador)
- [ ] (acesso-e-convites 12.0, frontend-reviewer, 1ª e 2ª, 10/11/2026) **O rótulo "Ações" aparece duas vezes no cartão do celular** (rótulo da linha e texto do botão), nas duas telas (a aba Alunos aprovados e a lista). Mexe no desenho da `Table` em duas telas (dono: Implementador)
- [ ] (acesso-e-convites 12.0, tenancy-guardian, 1ª e 2ª, 10/11/2026) **Incluir a escola ativa na chave `['alunos-aprovados-da-turma', turmaId]`.** Com `gcTime: 0` a lista sai do cache ao fechar a tela; mexer na chave pede ver como as outras listas da coordenação tratam a troca de escola (dono: Implementador)
- [ ] (acesso-e-convites 12.0, infra-guardian, 1ª, 10/11/2026) **A ordenação por nome mistura as linhas novas de "Ver mais alunos" com as que já estavam.** Muda o comportamento da lista (o caso `dois alunos de mesmo nome são duas linhas` prova a ordem de hoje); decisão do `frontend-reviewer` (dono: Implementador, com o `frontend-reviewer`)
- [ ] (acesso-e-convites 12.0, conformidade-reviewer, 1ª e 2ª, 10/11/2026) **O nome "Alunos aprovados" pode ser lido como aprovação de ano:** decidir o nome de produto e alinhar o roteiro; e manter a senha provisória longe de ato sobre a trajetória do aluno. PRD, Tech Spec §9 e `cenarios.md` "Telas" nomeiam a seção assim hoje. Dono: Arquiteto
- [ ] (acesso-e-convites 12.0, privacy-guardian, 1ª, 10/11/2026) **Linha na etapa da senha provisória sobre a área de transferência em máquina compartilhada.** Texto de produto (dono: Arquiteto)
- [ ] (acesso-e-convites 12.0, revisor-geral, 1ª, 10/11/2026) **O callback `aoPerderOAluno` está repetido nas duas telas:** um hook ao lado do diálogo. As duas telas relêem listas diferentes, então o hook pede parâmetro (dono: Implementador)
- [ ] (acesso-e-convites 12.0, revisor-geral, 1ª, 10/11/2026) **`ListaDaTurma.tsx` ficou maior:** a seção `AlunosAprovados` poderia ir para arquivo próprio, na próxima tarefa que tocar `ListaDaTurma.tsx` (dono: Implementador)
- [ ] (acesso-e-convites 12.0, test-engineer, 2ª, 10/11/2026) **O título do caso de 360 px da coordenação (`e2e/senha-provisoria.spec.ts`) diz "em 360 px" e talvez rode também no projeto `chromebook`.** Na tarefa futura que tocar o arquivo (dono: Implementador)
- [ ] (acesso-e-convites 12.0, test-engineer, 2ª, 10/11/2026) **`api/lista.test.ts` afirma a configuração (`gcTime`, `staleTime`), não o comportamento.** A mutação fica vermelha; prova de comportamento com `QueryClient` de verdade na próxima tarefa que tocar a leitura dos aprovados (dono: Implementador)
- [ ] (acesso-e-convites 12.0, frontend-reviewer, 2ª, 10/11/2026) **O menu aberto a 1366 px passa da borda direita da tabela (na professora chega a 1351 px):** conferir o encaixe do `Menu` em tela estreita de Chromebook (dono: Implementador)
- [ ] (acesso-e-convites, diário do Orquestrador, 08/11/2026, candidata a correção) **`tools/processo/mutacoes.test.ts`: teste de tempo com teto de 3000 ms** que caiu sob carga na 3ª tentativa do portão da 8.0; o teste não pode depender da carga da máquina (dono: Implementador)
- [ ] (acesso-e-convites, ressalva do Implementador, 07/11/2026, candidata a correção) **`tools/processo/vigia.test.ts` › "grava a feita agora" é intermitente** (1 de 6, isolado), a corrigir quando a máquina estiver livre (dono: Implementador)
- [ ] (acesso-e-convites, aviso da `encontro-1`, 08/11/2026, candidata a correção) **Dois testes de processo que dependem da carga e passam isolados:** `tools/processo/revisoes.test.ts` › "índice compartilhado" (trava de 10 s em `comTrava`, 6 processos) e `tools/ci/fila-de-carga.test.ts` › "na esteira não há fila" (dois processos de 2,5 s têm de se sobrepor). O remédio é o teste não depender do relógio nem da sobreposição (dono: Implementador)
- [ ] (acesso-e-convites, relatório das cinco correções, 08/11/2026, para a retro) **E2e que andam o fluxo à mão sob carga:** `mfa.spec.ts` (`setUpMfa` e "cinco códigos errados"), "código de recuperação entra sem o aplicativo" (30,3 s no celular), `areas.spec.ts:260` e `professores.spec.ts:971` em `page.goto`; o W4 (`professores.spec.ts:257`) caiu uma vez e não reproduziu em 144 corridas. Entrada pela API e primeira carga sem a rede lenta, como nas correções anteriores (dono: Implementador)
- [ ] (acesso-e-convites, relatório das cinco correções, 08/11/2026) **`fila-de-carga.test.ts` › "dois portões ao mesmo tempo não se sobrepõem" compara `Date.now()` de dois processos** (candidata a intermitente); e **`anteciparOsConvitesDaPessoa` com `alteradas < 1` aceita homônimo** (dono: Implementador)
- [x] *(fechado na retro da F2c, 11/11/2026, sem mudança: o remédio é o teste não depender da carga (aviso 6, pergunta 10 da autoconferência); serializar a unidade serializaria as linhas)* (acesso-e-convites, DIVERGÊNCIA do Orquestrador, 08/11/2026 ~08:10) **A fila de carga não serializa a unidade (vitest) de outra linha, que soma carga ao e2e do portão.** Candidata a correção de processo (`tools/ci/fila-de-carga.ts`), ou à retro (dono: Arquiteto)
- [ ] (acesso-e-convites 19.0 e e2e-decima-fatia, 08 e 10/11/2026) **`PainelDaAula.test.tsx` (semana) intermitente sob carga, 1 vez:** o teste espera por tempo e não pelo sinal da resposta (dono: Implementador)
- [ ] (acesso-e-convites, correção 2026-11-10-e2e-professores-corrigir-email, 10/11/2026, test-engineer e revisor-geral, 2ª) **Precisão do comentário de `ACOES_DO_ESTADO` (`e2e/professores.spec.ts`):** "com turmas na escola, o `pendente` ganha esse botão" deveria dizer que, com turma e disciplina na escola, `pendente`, `aceito` e `ativo` ganham o "Acrescentar turma" no fim; e "o professor semeado pelo banco" não cobre o caso do cadastrado pela planilha (`:1361`): a condição é "sem envio por e-mail" (dono: Implementador)
- [ ] (acesso-e-convites, correção 2026-11-10-e2e-professores-corrigir-email, 10/11/2026, frontend-reviewer, 1ª) **Os quatro botões do rodapé do painel do professor, no computador, ocupam duas linhas desalinhadas** (`coordenacao--coordenacao-professores--Ana-convidado--computador.png`): ajuste visual (dono: Implementador)
- [ ] (acesso-e-convites, correção 2026-11-10-e2e-professores-corrigir-email, 10/11/2026, privacy-guardian, 1ª) **Cobertura extra para o diálogo do "Corrigir o e-mail":** afirmar que o e-mail digitado não fica na página nem no endereço (o bloco de `e2e/professores-envio.spec.ts:479` não o afirma) (dono: Implementador)
- [x] *(feito na retro da F2c, 11/11/2026, aviso 6: o `executar-task` copia o "Sem aplicar" de cada ordem do documento)* (acesso-e-convites, validação rodada 3, menor 2, 10/11/2026) **A tabela "Recomendações sem aplicar" de `tasks/correcoes/2026-11-10-e2e-professores-corrigir-email.md` só traz a 1ª rodada:** a da 2ª foi ao `TODO.md`, não ao documento. Nada se perdeu; a tabela leva toda rodada (dono: retro de acesso-e-convites)
- [ ] (acesso-e-convites, validação rodada 3, menor 3, 10/11/2026) **O ambiente de teste 0 ficou de pé depois da validação (`--manter-ambiente`), com a vitrine montada:** derrubar antes do próximo uso (dono: Orquestrador)
- [ ] (censo do e2e do fechamento da acesso-e-convites, execução 42913443769, 10/11/2026, dívida da develop: arquivos que a spec não alterou) **Onze casos acima de dois terços do prazo, nenhum acima de 90%:** `alocacao.spec.ts:85` (75,9 e 74,7 s de 90), `escola-e-vinculos.spec.ts:211` (24,7 e 23,9 s de 30) e `:271` (21,2 e 20,6 s), `operacao.spec.ts:45` (23,2 e 22,7 s de 30) e `:125` (64,9 e 64,4 s de 90), `titulo-da-tela.spec.ts:138` (20,3 s de 30, celular); encurtar ou dividir quando o arquivo for tocado (dono: Implementador; o censo de novo na execução 42926337175 (`134b21ce`, depois da correção `2026-11-10-censo-e2e-convite-mfa`) deu os mesmos dez casos de arquivos que a spec não alterou, nenhum acima de 90%: `alocacao.spec.ts:85` 74,9 e 72,8 s de 90, `operacao.spec.ts:125` 65,3 e 63,6 s de 90, e os de 30 s entre 20,2 e 23,8 s)
- [ ] (acesso-e-convites, correção 2026-11-10-censo-e2e-convite-mfa, 10/11/2026, privacy-guardian, test-engineer e revisor-geral, 1ª, para a retro) **Nenhum e2e percorre o aceite pela tela e a entrada com a senha criada na mesma aba:** o W14 do professor foi dividido (`e2e/convite.spec.ts:156`, `:203` e `:224`) para caber no prazo, e a prova de que o token não passa por endereço, chamada nem armazenamento vale até a `/entrar`; a tela de entrada e a navegação até a área do professor não são provadas contra o token em memória. Um caso que aceite pela tela e siga até Nova conversa, afirmando isso, ou um teste de componente da tela de entrada (dono: Implementador)
- [x] *(feito na retro da F2c, 11/11/2026, aviso 3: o `task-template.md` exige o resultado da corrida de verdade na linha [C])* (validação de acesso-e-convites, rodada 1, maior 2, 10/11/2026, para a retro) **Um cenário [C] dado por coberto só com os testes do script, sem a linha do resultado da execução** (`tasks/prd-acesso-e-convites/10_task.md:70`): a fase `professores` da carga passou pela tarefa com `carga-importacao.test.ts` e `carga-login.test.ts`, e a primeira corrida de verdade, na validação, deu vermelho (crítico 1). O template de tarefa passa a exigir, para cada [C], a linha do resultado da execução (comando, data, números). Dono: retro de acesso-e-convites

## Da ingestao-do-material, tarefa 1.0, fora dela

- [ ] (ingestao-do-material, 1.0, test-engineer, 1ª) **Um caso de worker para o `ERRO_INTERNO` da extração.** O `extracao_falhou` que sobe (o extrator que devolve `extracao_falhou`) é
      coberto no processador, mas nenhum caso mostra o job terminando `falhou/ERRO_INTERNO` pelo worker de verdade; só o prazo passa por ele. Entra com a 3.0 (`ops:jobs`), que lê
      o `codigo_falha` do job (dono: Implementador da 3.0)
- [ ] (ingestao-do-material, 1.0, tenancy-guardian, 2ª) **O teste dos dois `UPDATE` da 0049 acrescenta o filtro `escola_id` ao SQL antes de rodar**, e a frase "e o de outra escola não muda" do
      `cenarios.md` sugere um isolamento que ele não dá: reescrever a frase ou tirar a asserção (dono: Implementador da 2.0)
- [ ] (ingestao-do-material, 1.0, tenancy, revisor-geral e infra-guardian, 2ª) **O cabeçalho da 0049 ("Só expande") e o comentário dizem que os dois `UPDATE` são, de propósito, entre todas as escolas
      e trocam o `estado` de linhas vivas** (deploy com a API antiga no ar); a janela do deploy vai ao runbook da 3.0 (3.4), que também diz que a janela cria `processando` sem job
- [ ] (ingestao-do-material, 1.0, revisor-geral e infra-guardian, 2ª) **`interromper()` em `composition.ts` não espera o processador fechar o material** antes de `armazemS3?.encerrar()` e
      `pool.end()`; o docblock de `extrair-pdf.ts` diz "com o processo ainda vivo". O "Descartar" da 3.0 é o dono do `processando` preso (dono: Implementador da 3.0)
- [ ] (ingestao-do-material, 1.0, test-engineer, 2ª) **Pequenos de teste:** `extrair-pdf.int.test.ts` (~658) `void montado.encerrar().then(...)` sem `await` (tornar o `it` `async`); o limite de 2 s do
      "preso" (~308) subir para uns 10 s; a asserção `estado: 'processando'` do processo morto (~483) olha um processador falso (o caso de descartar da 3.0 prova o estado que o processo morto deixa);
      `material.int.test.ts` (~115) o teto na corrida não garante que a recusa chegue à transação (conferir cinco `guardarBytes`) e (~146) `expect.arrayContaining` sobre as chaves do aviso não recusa
      chave a mais (usar o conjunto exato); `extrair-pdf.ts` tornar o `sinal` obrigatório, já que o executor sempre o entrega; `1_task.md`, linha "envio: recusa, teto e corrida", citar os casos pelo nome
- [ ] (ingestao-do-material, 1.0, revisor-geral, 2ª) **`3_task.md`, caso "Descartar o PDF":** dizer o estado de partida (job `EXECUCAO_INTERROMPIDA`, material `processando` com objeto) e que o descarte
      libera o teto de 3 (dono: o Arquiteto, ao revisar a tarefa)
- [ ] (ingestao-do-material, 2.0, infra-guardian, 1ª) **`#guardarObjeto`: com o `guardarBytes` estourando os 30 s, o `apagar` do `catch` espera até 5 s antes do 503.** Devolver o 503 na hora e apagar em segundo plano
      muda o comportamento do envio e o caso "o `guardarBytes` estoura o prazo" (o PUT que chega antes do `apagar` do `catch` sai na hora); decidir com o Arquiteto (dono: Implementador da 2.0 ou o que mexer no envio)
- [ ] (ingestao-do-material, 2.0, infra-guardian, 1ª) **Somar ao log `material.varredura` a duração da execução** (`duracaoMs`). Muda o conjunto de chaves, que o caso do log compara por igualdade (dono: quem mexer na varredura)
- [ ] (ingestao-do-material, 2.0, revisor-geral, 1ª) **`#desfazerEnvio`, depois do `55P03`: o `apagar(id)` da linha roda sem `lock_timeout`** e a requisição chega a uns 3 s; aplicar a mesma espera curta, ou não apagar a linha nesse caminho
      (a varredura a apaga depois). Muda o caminho de falha do envio e o caso "a varredura segurando a linha do envio" (dono: Implementador da 2.0 ou quem mexer no envio)
- [ ] (ingestao-do-material, 2.0, test-engineer, 1ª) **Duas varreduras ao mesmo tempo (duas execuções ou duas réplicas), uma parada no `apagar`:** caso novo de integração, com a ordem forçada. O `skip locked` já está provado contra o
      envio lento; falta contra a outra varredura (dono: quem mexer na varredura)
- [ ] (ingestao-do-material, 2.0, test-engineer, 1ª) **Uma escola com falha persistente pode segurar as outras:** o lote de 500 é global, ordenado por `criado_em`, e uma escola com 500 ou mais alvos que falham sempre fica na frente.
      Decisão de desenho do lote (por escola ou global) (dono: o Arquiteto).
      Rodada 3: duas escolas com chaves que falham sempre entre os alvos mais antigos (A, B, A, sem alvo que passe no meio) disparam "storage fora" toda hora e deixam o PDF das outras
      escolas no storage; `storageForaDepoisDe` não reinicia a lista quando a escola muda ((a, a, a, b) já conta), e `docs/lgpd.md` garante só o caso de uma escola. Com alvos de uma escola só
      e o storage fora, a regra das duas escolas não dispara e a execução gasta até 10 min (500 × 10 s, cada um com uma conexão de `lote` e uma transação aberta) a cada tentativa
- [ ] (ingestao-do-material, 2.0, infra-guardian e test-engineer, 3ª) **`varrer-envios.ts` (~149): o alvo pulado zera a conta de falhas do storage.** `travarParada` devolve `false` sem chamar o
      storage, e `falhasDeStorageSeguidas` zera como se um `apagar` tivesse passado; zerar só quando um `apagar` passou de fato, ou escrever o comentário. Muda o critério de parada, provado por
      mutação (dono: quem mexer na varredura)
- [ ] (ingestao-do-material, 2.0, test-engineer, 3ª) **A conta de falhas atravessa as duas passadas** (envios e objetos): `[a, a, b]` com dois envios da A no fim da primeira passada e o primeiro
      objeto da B para a passada dos objetos inteira. Deixar escrito que é intencional, ou zerar entre as passadas, com caso de teste (dono: quem mexer na varredura)
- [ ] (ingestao-do-material, 2.0, test-engineer e revisor-geral, 3ª) **Acabamento dos casos novos de `varrer-envios.int.test.ts`:** (~277) `idA` e `idB` nascem com o mesmo `criado_em` e o desempate
      é `randomUUID`, fixar com `enviosNaOrdem([a, b], base)`; (~563) o caso de zerar a conta só se distingue pelo `estado`, um quinto alvo depois da sequência prova também na contagem de chamadas;
      no caso "o alvo que passa zera a conta" usar o `enviosNaOrdem` no laço; no caso "falha que não é do storage" os envios usam o mesmo `RelogioMovel` sem avançar e o comentário "a, a, b, b"
      não é a ordem da leitura (a asserção não depende dela) (dono: quem mexer nesse teste)
- [ ] (ingestao-do-material, 2.0, test-engineer, 1ª) **`material.int.test.ts` (~368), "dois envios do mesmo arquivo ao mesmo tempo gravam um":** acrescentar `expect(linhasDoEnvio).toEqual([])`. O arquivo não é tocado pela 2.0;
      o caso feliz de `material-envio-orfao.int.test.ts` já prova que a linha não sobra no envio único (dono: quem mexer em `material.int.test.ts`)
- [ ] (ingestao-do-material, 2.0, tenancy-guardian, 2ª) **A parada por "storage fora" supõe um storage único para todas as escolas.** O critério (3 falhas seguidas em duas escolas) só vale com um storage só; com storage por
      escola, ou por região, a premissa muda. Registrar na Tech Spec junto do lote global (dono: o Arquiteto)
- [ ] (ingestao-do-material, 2.0, privacy-guardian, 2ª) **`summarizeError` grava a `pilha` no log, com caminhos de arquivo do servidor.** Não é dado pessoal, e já era assim; revisar se o destino do log mudar (dono: quem mexer no log)
- [ ] (ingestao-do-material, 2.0, revisor-geral, 2ª) **`varrer-envios.ts`, `apagarComPrazo`: o `if (aoAbortar)` do `finally` é sempre verdadeiro** (o executor da `Promise` roda de forma síncrona); pode virar atribuição direta
      (dono: quem mexer na varredura)
- [ ] (ingestao-do-material, 2.0, revisor-geral, 2ª) **O alerta de "objeto não apagado" deveria ler o `estado` do resumo de `material.varredura`** (`cortada`, `storage_fora`, `completa`) para separar o storage lento de uma chave com defeito;
      é o mesmo assunto do lote global (dono: o Arquiteto)
- [ ] (ingestao-do-material, 4.0, Mesa) **PRD da F4b: a ligação habilidade-capítulo, se feita por IA, nasce pendente** com aprovação registrada (regra 70, item 3) e entra na auditoria (regra 70, item 6). Para o Arquiteto levar ao PRD da F4b; não é da tarefa 4.0
- [ ] (ingestao-do-material, 4.0, Mesa) **Caso de expurgo com capítulos:** em `apps/worker/test/expurgo.int.test.ts`, um material excluído que tenha capítulos (a cascata hoje é provada por `delete from material` direto, em `extrair-pdf.int.test.ts`). Entra com a tarefa que mexer no expurgo do material
- [ ] (ingestao-do-material, 4.0, Mesa) **Comentário de teste (baixa prioridade):** em `apps/api/test/material.int.test.ts` (isolamento, ~115-117), dizer que só o teste de isolamento chama `MaterialRepository.capitulos` direto, para não virar padrão
- [ ] (ingestao-do-material, 4.0, Mesa) **Renomear `daLinhaParaOContrato`** em `apps/api/src/material/material.service.ts` (não diz que o resultado ainda não foi validado; o JSDoc diz), e tirar a terceira linha do comentário de `ler` ("validada uma vez só"), que repete o código. Sai com a próxima tarefa que tocar o `ler`
- [ ] (ingestao-do-material, 4.0, Mesa) **Contrato:** em `apps/api/test/contracts.test.ts`, um caso que recuse campo a mais no nível do material (`materialComCapitulosResponseSchema.safeParse({ ...valido, sha256: 'x' })` dá `false`), para uma troca de versão do zod não abrir o contrato. Para quem mexer no arquivo na 5.0
- [ ] (ingestao-do-material, 4.0, Mesa) **Limite documentado do topo:** em `packages/core/src/material/chapter-reader.test.ts`, um caso que prenda "Unidade 2" corrido na linha 1 e "Capítulo 5" na linha 2 perdendo os capítulos. Entra com quem decidir mudar a leitura do topo
- [ ] (ingestao-do-material, 4.0, Implementador) **`npm run db:gerar` quebra:** o `schema` do `packages/core/drizzle.config.ts` é o glob `./packages/core/src/db/schema/*.ts`, que pega o `auditoria-por-alvo.int.test.ts`
      (arquivo de teste que mora ao lado do schema), e o `drizzle-kit` não carrega o Vitest ("Vitest cannot be imported in a CommonJS module"). A 4.0 gerou a `0051` com uma configuração temporária que lista os `.ts` do schema
      sem os `.test.ts`. Corrigir o glob (ou mover o teste para fora da pasta) e conferir que a geração volta a funcionar (dono: quem criar a próxima migration)

## Da ingestao-do-material, tarefa 6.0, fora dela

- [ ] (ingestao-do-material, 6.0, infra-guardian e test-engineer, 1ª e 2ª) **`POST /v1/licencas` sem chave de idempotência** (`Idempotency-Key` ou restrição única no banco; D49, regra 80 item 7). A tela segura um pedido por vez e relê a lista
      quando o registro falha, mas a rota é da 5.0. Quando ela ganhar a chave, voltar a provar no e2e (`material-licencas.spec.ts`, caso do registro com resposta lenta) que o servidor grava uma licença só (dono: a API de licenças)
- [ ] (ingestao-do-material, 6.0, infra-guardian, 1ª) **O sino faz uma sétima leitura por sessão** (a das licenças). Se a fila crescer, um endpoint agregado da fila em vez de uma leitura por tipo (dono: quem mexer na fila do sino)
- [ ] (ingestao-do-material, 6.0, privacy-guardian, 1ª) **`registradaAntesDaF4` compara o texto da referência** (`registrada antes da F4`); um marcador próprio na API (campo ou origem da licença) seria mais firme. Muda o contrato da
      API da 5.0 (dono: quem mexer em `/v1/licencas`)
- [ ] (ingestao-do-material, 6.0, conformidade-reviewer, 1ª) **A vitrine cheia (`tools/vitrine/`) sem licença nenhuma:** pôr ao menos uma licença em cada situação e os dois avisos do sino, para o Validador fotografar a aba e o sino como
      pede a seção "Telas" da 6.0 (antes da validação da ingestao-do-material)
- [ ] (ingestao-do-material, 6.0, revisor-geral, 1ª e 2ª) **Fixar `locale: 'pt-BR'` na vitrine e no e2e** (`tools/vitrine/`, configuração do Playwright): as fotos mostram a data do campo como "mm/dd/yyyy", e a coordenadora a vê em dd/mm/aaaa
- [ ] (ingestao-do-material, 6.0, frontend-reviewer, 1ª) **A sub-aba "Materiais | Licenças" se parece com a barra de abas de Escola.** Na validação, ver a tela com licenças; se a coordenação confundir os dois níveis, diferenciar o estilo
- [ ] (ingestao-do-material, 6.0, test-engineer, 1ª) **Datas do e2e perto da meia-noite de São Paulo:** `diaEm` do Node contra `now()` do Postgres. O "Como testar" da 6.0 previa `page.clock` e "num sábado também", e o e2e não usa nenhum dos
      dois (a unidade cobre o dia de São Paulo, `licencas.test.ts`); alinhar o texto do documento ou o e2e na validação
- [ ] (ingestao-do-material, 6.0, frontend-reviewer, 2ª) **Texto da faixa no singular:** "Uma licença foi criada a partir do nome da editora de cada material" supõe várias; algo como "Uma licença foi criada automaticamente, a partir do nome da
      editora". Muda a tela, os testes, o e2e e `docs/interface.md` (dono: quem mexer na aba Licenças)
- [ ] (ingestao-do-material, 6.0, frontend-reviewer, revisor-geral e conformidade-reviewer, 2ª) **Nomes de código que ainda dizem "F4":** `registradaAntesDaF4`, `antesDaF4`, `REFERENCIA_DA_MIGRACAO` e os comentários de `Licencas.tsx` ("faixa da
      migração"); um nome como `criadaAutomaticamente` ficaria igual ao da tela (retro ou X8, nomes de mercado)

## Da ingestao-do-material, tarefa 9.0, fora dela

- [ ] (ingestao-do-material, 9.0, frontend-reviewer, 1ª e 2ª) **Texto do estado "sem material" do aluno:** "Avise seu professor." é curto para quem nunca viu o aviso (uma frase a mais). Texto de tela, a avaliar com a tela
      vista pelo aluno no piloto; muda `tutor.ts`, o teste, o e2e e `docs/interface.md` (dono: quem mexer em `Tutor.tsx`)
- [ ] (ingestao-do-material, 9.0, frontend-reviewer, 1ª) **O aviso do Tutor só some na próxima pergunta (`recusaVencida`).** Reavaliar depois do piloto se o professor enviar o material enquanto o aluno está na tela; está em
      `docs/interface.md` e é coerente com a pausa `suspenso`
- [ ] (ingestao-do-material, 9.0, frontend-reviewer, 1ª) **`FalhaNaConversa` mostra "O Tutor não recebeu esta mensagem." acima do aviso**, redundante para `sem_material`. Inofensiva; mexer nela muda o texto de outro
      estado (dono: a próxima tarefa que tocar `Tutor.tsx`)
- [ ] (ingestao-do-material, 9.0, conformidade-reviewer, 1ª) **Rodar `ehAssuntoDelicado` de novo sobre `pergunta.texto` antes de falhar a conferência depois do `202`** (a recusa de "sem material" pós-`202` não passa pela D36).
      Muda comportamento do Tutor: levar para a AIA do Tutor (`docs/aia/`) e para a retro da funcionalidade
- [ ] (ingestao-do-material, 9.0, conformidade-reviewer, 1ª) **Indicador por turma, sem aluno, na tela do professor ou da coordenação** ("turma sem material da série"; hoje só há o gráfico do runbook). Decisão de produto
- [ ] (ingestao-do-material, 9.0, conformidade-reviewer e test-engineer, 1ª e 2ª) **A mensagem do professor, "Peça à coordenação o material desta série.", não diz qual série**, e não tem teste de tela. Dizer a série muda o
      contrato da mensagem (`messages.ts` é texto fixo por código); junto com a tela do professor ou da coordenação
- [ ] (ingestao-do-material, 9.0, privacy-guardian, 1ª e 2ª) **Turma muito pequena, cruzada com o horário, pode apontar quem perguntou** (rótulo `turma_id` do contador `tutor.recusa_sem_material`). Hoje o contador não guarda
      conteúdo e fica na infraestrutura nossa; registrar na AIA do Tutor (`docs/aia/`)
- [ ] (ingestao-do-material, 9.0, test-engineer, 2ª) **Seção "Mutações" do `9_task.md`:** uma frase dizendo por que os outros três blocos que tiram o `serieId` ainda ficam vermelhos por `TypeError` (o `serieId.toLowerCase()` de
      `trecho-search.ts`), e que o bloco de `tutor.service.ts` que tira o `serieId` de `doMaterial` não chega à cláusula (o `materialDaTurma` já exige a série), cabendo em "Cláusulas sem bloco"
- [ ] (ingestao-do-material, 9.0, test-engineer, 2ª) **Prender a premissa do caso das duas séries** com uma asserção prévia pela rota `GET /v1/materiais/busca` sem `serieId` (o material do 2º entre os primeiros). Reforço de
      teste que não muda comportamento
- [ ] (ingestao-do-material, 9.0, infra-guardian, 2ª) **O veredito da [C] depende do relógio de parede do banco (`now()`).** Fazer `lerTurnoDaBNaJanela` reprovar a corrida com turno negativo ou acima de `PRAZO_DO_TURNO_MS`, e
      registrar no runbook, em "Quando a carga vale como registro", que o `systemd-timesyncd` precisa estar parado no WSL (o vaivém de ±5,5 s invalidou duas corridas da 9.0)
- [ ] (ingestao-do-material, 9.0, infra-guardian, 2ª) **A deriva de cerca de 3,5% do relógio monotônico do WSL** infla o turno do k6 na mesma proporção (uns 15 ms no p95). Uma linha na seção da carga do runbook, junto com o item anterior

## Da ingestao-do-material, tarefa 10.0, fora dela

- [ ] (ingestao-do-material, 10.0, privacy-guardian e revisor-geral, 1ª) **Unificar "material da escola" (API, `TITULO_DA_FONTE_SEM_LINHA`) e "Material da escola" (tela, `MATERIAL_SEM_TITULO`).** Muda o texto
      na tela e o contrato de `fontes`; o comentário de `source-labels.ts` registra por que hoje diferem
- [ ] (ingestao-do-material, 10.0, conformidade-reviewer e frontend-reviewer, 1ª e 2ª) **A conversa e a Turma hoje (`titulos-dos-materiais.ts`) ficam sem "edição anterior"**: ainda leem a lista de materiais.
      Trocar a fonte delas pelas `fontes` do que mostram é de outra tarefa
- [ ] (ingestao-do-material, 10.0, frontend-reviewer, 1ª e 2ª) **A vitrine da escola cheia (`tools/vitrine/`) monta um artefato com "edição anterior" e outro com "material da escola"**; hoje o
      Validador cria os dois à mão no banco para fotografar
- [ ] (ingestao-do-material, 10.0, frontend-reviewer, 1ª e 2ª) **O título "Artefato" da tela de não disponível é termo interno.** Já está no item da X3, 6.0 (a), acima; trocar por "documento" junto com ele
- [ ] (ingestao-do-material, 10.0, test-engineer, 1ª) **Um caso pela rota com a versão adaptada pendente (PDF em rascunho), a licença vencida e as `fontes` juntas.** Hoje o caso da licença usa o artefato
      original; o rascunho com "edição anterior" está provado só no `pdf-do-artefato.test.ts`
- [ ] (ingestao-do-material, 10.0, test-engineer, 1ª; revisor-geral, 2ª) **Um e2e que passe pela tela de edição da coordenação (12.0) e abra o artefato antigo com "edição anterior".** O e2e da 10.0
      grava a troca no banco (divergência registrada em `cenarios.md` e na Tech Spec §11); o `12_task.md` hoje não o pede
- [ ] (ingestao-do-material, 10.0, tenancy-guardian, 2ª) **Um caso pela API com o `materialId` de outra escola no `jsonb` do artefato** conferindo "material da escola", sem título nem edição, também no
      PDF. O `fontesDosMateriais` já tem o caso de isolamento no repository
- [ ] (ingestao-do-material, 10.0, infra-guardian, 2ª) **Se um segundo lugar chamar `fontesDosMateriais`, receber o artefato carregado em vez dos ids soltos.** Hoje há um só chamador (o service,
      depois do `porId`); ver na retrospectiva da F4 *(retro da F4, 15/11/2026: sem mudança enquanto houver um chamador; a linha fica para quem acrescentar o segundo)*
- [ ] (ingestao-do-material, 10.0, test-engineer e revisor-geral, 2ª) **Caso "dois materiais citados": `expect(conteudo.questoes).toHaveLength(3)` antes do `forEach`**, e não depender do `edicaoNova` do
      caso anterior (rodado com `-t`, ele falha). A premissa já está provada no caminho feliz

## Da ingestao-do-material, tarefa 11.0, fora dela

- [ ] (ingestao-do-material, 11.0, infra-guardian, 1ª) **A lista da aba Material já se relê perto do teto por usuário antes do resumo.** Com mais de 200 materiais, `lerPaginas` lê 3 páginas a cada 1,5 s (`api/material.ts:29` e `:38`): 120 pedidos por minuto,
      o `LIMITE_REQ_USUARIO_MIN` de `.env.example`. **Priorizar antes do piloto** (escola com 201 a 300 materiais e um `processando` já está nos 120 por minuto só com a lista). Correção própria: reler só o que está `processando`, ou aumentar o intervalo, com o cenário de 300 materiais e um processando. O resumo (11.0) não soma a isso: só se relê quando um estado muda
- [ ] (ingestao-do-material, 11.0, frontend-reviewer e revisor-geral, 1ª) **Dois vazios empilhados na escola nova.** "Ainda não há material para resumir…" (resumo) e "Nenhum material ainda" (lista). `cenarios.md` "Telas" pede o vazio do resumo como estado próprio;
      esconder um deles muda o que a spec pede. Decisão do Arquiteto na retro da F4 *(retro da F4, 15/11/2026: não decidido na retro, que é de processo; muda tela e `cenarios.md`, e vai à próxima spec que tocar a aba Material, com o Joaquim)*
- [ ] (ingestao-do-material, 11.0, frontend-reviewer e revisor-geral, 1ª) **O texto do aviso das séries da migração** (`resumo-do-material.ts`, `avisoDaMigracao`): abre com "migração", fala de "9º ano" e "6º" e não pode ser dispensado.
      É o texto de `cenarios.md`; a decisão é do Arquiteto na retro *(retro da F4, 15/11/2026: idem ao item anterior, junto dele)*
- [ ] (ingestao-do-material, 11.0, frontend-reviewer, 1ª) **"Disciplina" e "Série" soltos na tabela do resumo** quando o id não está na lista lida (`linhasDoResumo`). Texto de tela, caso raro (a disciplina ou a série criada depois da leitura)
- [ ] (ingestao-do-material, 11.0, revisor-geral, 1ª) **O erro da releitura das disciplinas e das séries não aparece no resumo** (`ResumoDoMaterial.tsx`, `releituraFalhou={resumo.isError}`). O nome na tela continua certo e não bloqueia; muda o comportamento da tela
- [x] *(resolvido na própria 11.0: o resumo não tem laço, e o caso espera o estado que muda na lista, sem o relógio de 4 s)* (ingestao-do-material, 11.0, test-engineer, 1ª) **A releitura do resumo esperava o `refetchInterval` de 1,5 s pelo relógio de verdade** (`ResumoDoMaterial.test.tsx`)
- [ ] (ingestao-do-material, 11.0, conformidade-reviewer, 1ª) **Semear materiais na escola cheia da vitrine** (`tools/vitrine/escola.ts:216`), para a tela do resumo com dado ter foto. Sem isso, só o vazio é fotografável: o Validador precisa saber, ao fotografar cada requisito com tela no fim da spec
- [ ] (ingestao-do-material, 11.0, privacy-guardian, 1ª; Implementador, 2ª) **Um caso de integração da rota do resumo com a sessão da rede.** `apps/api/test/sessao.fixture.ts` só cria coordenador, professor e aluno (`PapelDeUsuario`); a permissão da
      rede segue provada pela matriz (`matriz.test.ts`). Voltar quando um caso de integração precisar de sessão da rede
- [ ] (ingestao-do-material, 11.0, revisor-geral, 2ª) **O `useRef` da assinatura anterior (`useRelerOResumoQuandoUmEstadoMuda`) não é zerado em `aoTrocarDeSessao`.** Inofensivo (o cache já foi esvaziado; só uma releitura a mais)
- [ ] (ingestao-do-material, 11.0, revisor-geral, infra-guardian e test-engineer, 2ª) **Esperas negativas pelo relógio de verdade em `ResumoDoMaterial.test.tsx`** (100 ms e 1,8 s). Não dão falso vermelho, e a ausência do `refetchInterval` já está
      provada de forma determinística em `resumo-do-material.test.ts`
- [ ] (ingestao-do-material, 11.0, test-engineer, 2ª) **O portão confirmar a build de `packages/shared` e `packages/core` antes dos `.int.test.ts`** (`tools/processo/`). O `dist` mais velho que o código fez o `material-resumo.int.test.ts` dar 404 na rota
      na máquina do revisor; o carimbo do portão desta árvore vale
- [ ] (ingestao-do-material 11.0, test-engineer 3ª e 4ª, infra-guardian 3ª, revisor-geral 4ª) **Não comparar a lista com o resumo quando a lista veio incompleta (`completa: false`).** `resumoFicouParaTras` (`resumo-do-material.ts:83-85`) a ignora: na escola acima do teto de `lerPaginas`
      (10 páginas de 100, `MAXIMO_DE_PAGINAS_DA_ESTRUTURA`, `apps/web/src/api/estrutura.ts:44`), o material `processando` fora das páginas faz cada mudança na lista pedir duas leituras do resumo, e não uma; e um resumo diferente a cada resposta, ainda contando `processando`, repete a releitura.
      Não é laço (um resumo relido igual para em duas leituras, provado no caso "o resumo relido que ainda conta…"), é uma leitura a mais; a escola com mais de 1000 materiais não é a do recorte. Junto da linha da lista que se relê perto do teto

## Da ingestao-do-material, tarefa 12.0, fora dela

- [ ] (ingestao-do-material, 12.0, infra-guardian, 1ª) **O `Retry-After` do 429 do `PATCH` manda esperar a janela inteira (3600 s).** `material.service.ts:378` a `:384` (`exigirAtualizacaoDentroDosTetos`): mesmo quando o registro mais antigo da janela sai antes, a tela diz "Tente de novo às HH:MM" uma hora adiante. O cálculo pelo `em` mais antigo exige um método novo do `AuditoriaRepository`
      (e a lista de métodos de `porta-unica.test.ts`) e muda o contrato do 429, que a divergência 2 da 12.0 e a `techspec.md` §7c e §11 (linha "12.0") escrevem como "janela inteira"
- [ ] (ingestao-do-material, 12.0, infra-guardian e revisor-geral, 1ª) **O teto do `PATCH` conta só a alteração que deu certo** (`material.atualizado` na auditoria; `material.service.ts:379`). Um laço de pedidos recusados (`EDICAO_EM_ANDAMENTO`, `NAO_ENCONTRADO`) não gasta o teto: o que segura o resto é o limitador global por pessoa.
      Está declarado na divergência 2 da 12.0 e na Tech Spec; fica o registro de que o teto protege das gravações, e não da quantidade de pedidos
- [ ] (ingestao-do-material, 12.0, tenancy-guardian, revisor-geral e test-engineer, 1ª) **`seriesDaEscola` roda fora da transação do `PATCH`** (`material.service.ts:453`, antes do `travarParaAtualizar`). Série excluída entre a conferência e o `insert` de `substituirSeries` vira erro de FK, e não `NAO_ENCONTRADO`. Mover a conferência para depois da trava muda a ordem das respostas
      (série da escola B com edição em andamento passaria a dar `EDICAO_EM_ANDAMENTO`) e os casos de `serieIds` da B em `material-patch.int.test.ts`; é janela estreita e não vaza dado
- [ ] (ingestao-do-material, 12.0, frontend-reviewer, 1ª) **As caixas de série medem 24 px.** Conferir se a linha inteira do rótulo é clicável em `CampoDeSeries` (`PartesDoEnvioDeMaterial.tsx:175`, o mesmo campo do envio); o alvo de 44 px da regra 50 item 2a vale para ação principal, e marcar série é parte do salvar
- [ ] (ingestao-do-material, 12.0, privacy-guardian, 1ª) **Acrescentar o `PATCH /v1/materiais/:id` ao `contracts.test.ts`**, a varredura que confere que nenhuma resposta traz `enviadoPor` nem `sha256` (a 4.0 já pôs o `GET /v1/materiais/:id` lá, `apps/api/test/contracts.test.ts:168`). O `materialResponseSchema` já garante, mas a varredura é a prova de rota
- [ ] (ingestao-do-material, 12.0, revisor-geral, 3ª) **`MaterialAtualizarGuard` mora em `material-upload.ts`** (`apps/api/src/material/material-upload.ts:61`) e não tem nada de upload. Renomear o arquivo ou mover a guarda toca o módulo, o controller e os imports
- [ ] (ingestao-do-material, 12.0, revisor-geral, 4ª) **O rascunho de `CorrecaoDoMaterial` nasce uma vez** (`PainelDoMaterial.tsx:115`, `useState(() => rascunhoDoMaterial(material))`). Se outra pessoa corrigir o mesmo material com o painel aberto, "Salvar alterações" manda o rascunho velho e pode desfazer a correção dela (o `PATCH` leva só o que a pessoa mudou, mas
      uma série marcada de novo volta). **Risco real, raro:** a API não erra; o conserto muda o comportamento do painel (reler o rascunho a cada leitura da lista, ou avisar que o material mudou) e fica para a retro da F4 *(retro da F4, 15/11/2026: defeito de produto, não de processo; fica aqui, para correção própria)*
- [ ] (ingestao-do-material, 12.0, test-engineer e infra-guardian, 2ª) **O foco do pedido de A fora do painel de B não tem prova.** `e2e/material-painel.spec.ts:269`: o comentário ("O aviso e o foco do pedido de A não aparecem no painel de B") ainda fala do foco, e a asserção `:focus` saiu na rodada 1; o `toHaveCount(0)` do aviso é o que prova o recomeço.
      Ajustar o comentário, ou provar o foco por um caso de unidade em `PainelDoMaterial.test.tsx`

## Do fechamento da ingestao-do-material (F4, 14/11/2026), fora dela

- [ ] (validação de ingestao-do-material, rodada 2, menor 1, 14/11/2026) **O comentário de `materiaisForaDoUso` (`apps/api/src/artefato/artefato.repository.ts:147`) diz que "o expurgo só apaga a edição substituída"**,
      mas o material excluído pela coordenação também perde a linha no prazo de `material_excluido` (`packages/core/src/db/schema/material.ts:25-27`); depois do expurgo, a adaptação do artefato que o cita sai
      `EDICAO_SUBSTITUIDA`. A professora lê o texto unificado, e nada errado chega à tela. Corrigir o comentário e a doc do código em `error-code.ts` ("edição substituída, ou linha que o expurgo apagou") (dono: Implementador, na próxima que tocar `artefato`)
- [ ] (validação de ingestao-do-material, rodada 2, menor 2, 14/11/2026) **Dois casos `[I]` em `artefato.int.test.ts`:** o material excluído continua adaptável (escolha 1(a) do Joaquim, com bloco de mutação em `excluido_em` de
      `materiaisForaDoUso`) e a ordem dos dois códigos (licença vencida e edição substituída juntas saem `LICENCA_VENCIDA`); no `cenarios.md:142` (e `:137`), "abaixo" vira "acima" (dono: a próxima tarefa que tocar `ArtefatoService.adaptar`)
- [ ] (correção `2026-11-14-adaptacao-com-licenca-vencida`, tenancy-guardian, 1ª) **Caso na suíte do material: material da escola G que aponta para licença vigente da escola H conta como sem licença** (escopo da subquery de
      `licenca_de_material`, em `material.repository.ts`) (dono: quem mexer em `material.repository.ts`)
- [ ] (correção `2026-11-14-adaptacao-com-licenca-vencida`, infra-guardian, 1ª) **Contador por código para `LICENCA_VENCIDA` e `EDICAO_SUBSTITUIDA` na adaptação.** Métrica nova, tarefa própria (dono: Implementador)
- [ ] (correção `2026-11-14-adaptacao-com-licenca-vencida`, privacy-guardian, revisor-geral e test-engineer, 1ª) **Injetar o `Clock` no `ArtefatoService` no lugar de `systemClock.agora()`** (`artefato.service.ts:76`), o que permite
      testar a virada do dia na rota; muda o construtor e a fiação do módulo (dono: Implementador)
- [ ] (validação de ingestao-do-material, rodada 2, menor 4, 14/11/2026) **A 1366 × 768 o aviso de `FalhaDoPedido` nasce abaixo do botão "Gerar versão adaptada", fora da parte visível do miolo** (`apps/web/src/areas/professor/comum/avisos.tsx:95`);
      vale para toda falha do pedido, e o `role="alert"` já o anuncia ao leitor de tela. Levar o aviso à vista (rolar até ele ou focá-lo) quando a falha chega (dono: frontend-reviewer, na próxima que tocar `avisos.tsx`)
- [ ] (validação de ingestao-do-material, rodada 1, menor 1, e correção `2026-11-13-testes-com-relogio`, 14/11/2026) **Quatro rotas gravam `now()` de uma transação contra um instante de `defaultNow()` de outra, com checagem `>=` no banco:**
      `governanca.repository.ts:259` (`retomar`), `ops/operacao-privacidade.repository.ts:100` (`encerrar`) e `:133` (`encerrarLigacoes`), `minha-atividade.repository.ts:253` (`enviar`). Com o relógio do banco recuando (WSL, passo do
      NTP), respondem 500; a de `minha-atividade` é o envio da atividade do aluno (regra 80, item 6). `greatest(now(), <coluna de início>)` nas quatro, com um caso de integração cada, em correção própria. **Priorizar antes do piloto** (dono: Orquestrador)
- [ ] (validação de ingestao-do-material, rodada 1, menor 2, 14/11/2026) **`worker-pdf` sem limite de memória** (`infra/compose.yml:473-499`, só `cpus: 1`); a extração de um PDF de 20 MB chega a ~0,5 GB de RSS. Pôr o pico em
      `docs/infra.md:267` e um `mem_limit` com folga no serviço (dono: Implementador, com infra-guardian)
- [ ] (validação de ingestao-do-material, rodada 1, menor 3, 14/11/2026) **Os tetos do `PATCH` e do envio do material contam a janela por `Date.now()`** (`material.service.ts:379` e `:389`) e o resto do serviço lê o `Clock` injetado
      (`#agora`): trocar por `this.#agora()` nos dois, para o teste mover a janela pelo relógio falso (dono: Implementador)
- [ ] (ingestao-do-material, 3.0) **Dois blocos de mutação do ensaio de alertas (a parada do `worker-pdf` e o `for: 1m`) estouram o teto de 600 s do portão** e ficaram como motivo escrito no `3_task.md`, sem bloco. Rodar as duas
      mutações fora do portão (no job de infra) ou encurtar o ensaio (dono: Implementador, com infra-guardian)
- [ ] (ingestao-do-material, 5.0, infra-guardian e privacy-guardian, 1ª) **O `falhou` de `material.extrair-pdf` fica sem prazo:** conferir no runbook que o alerta "Job que falhou de vez" o cobre, ou um teto de envelhecimento (dono: Implementador)
- [ ] (ingestao-do-material, 5.0, privacy-guardian, 1ª) **`licenca.alterada` guardar os nomes dos campos alterados (sem o texto)** quando só a cobertura ou a referência mudam. Muda o formato da auditoria que a Tech Spec §6 fixa (dono: Arquiteto)
- [ ] (ingestao-do-material, 7.0, Mesa) **A asserção da auditoria em `e2e/material.spec.ts:314` depende da ordem**, e o relógio do WSL, que volta segundos, a derrubou duas vezes: comparar sem ordem (dono: quem mexer em `e2e/material.spec.ts`)
- [ ] (censo do e2e do fechamento da ingestao-do-material, execução 43614434067, 14/11/2026, dívida da develop: arquivos que a spec não alterou) **Doze casos acima de dois terços do prazo, nenhum acima de 90%:** `alocacao.spec.ts:85` (76,6 e 73,0 s de 90), `operacao.spec.ts:125` (64,7 e 61,1 s de 90) e `:45` (21,2 e 20,5 s de 30), `escola-e-vinculos.spec.ts:211` (24,5 e 21,9 s de 30) e `:271` (20,9 s), `components-ai.spec.ts:205` (21,5 e 21,1 s), `casca.spec.ts:386` (20,3 s, celular); os mesmos do censo da F2c, mais o `casca:386` e o `components-ai:205`. Encurtar ou dividir quando o arquivo for tocado; o mais perto do teto é o `alocacao:85` (85%) (dono: Implementador)

## Da correção 2026-11-15-e2e-pedidos-do-titular (a tela em "Carregando…" depois da entrada), fora dela

- [ ] (correção 2026-11-15-e2e-pedidos-do-titular, infra-guardian, 1ª) **Em produção a tela fica em "Carregando…" para sempre quando um pedaço ou uma leitura não volta.** A correção só tocou o e2e
      (recarga da tela travada, com aviso). Para o usuário real falta um prazo na tela, a mensagem "tente de novo" e a recarga: tarefa de produto, com a regra 50 (quatro estados, erro que diz o que fazer)
      (dono: Arquiteto, para a próxima spec de tela)
- [ ] (correção 2026-11-15-e2e-pedidos-do-titular, infra-guardian, 1ª) **Nada conta as ocorrências de `primeira-carga-travou` por execução.** O aviso `::warning` aparece, mas um passo da esteira (ou uma linha do
      runbook) que as some e acenda acima de um limite deixaria "ocorrência que se repete é regressão" medida, e não só lida (dono: Orquestrador, com infra-guardian)
- [ ] (correção 2026-11-15-e2e-pedidos-do-titular, frontend-reviewer, 1ª) **No celular o topo da coordenação mostra o nome da escola truncado ("Colégio s…") ao lado do Sino e do Sair.** Fora de uma correção de e2e
      (dono: frontend-reviewer, na próxima tarefa de tela da coordenação)
- [ ] (correção 2026-11-15-e2e-pedidos-do-titular, test-engineer e revisor-geral, 2ª) **O ramo de `esperarATela` sem caso do `test` (`return esperar(PRAZO_DA_ESPERA_DA_TELA_MS)`) não tem teste nem bloco de mutação**, e hoje
      nenhuma chamada chega nele: lançar um erro claro no lugar da espera sem recarga, ou testar o ramo (dono: quem mexer em `e2e/support/profiles.ts`)
- [ ] (correção 2026-11-15-e2e-pedidos-do-titular, test-engineer, 2ª) **As três trocas de `activate` por `activateQuandoAparecer` em `irPelaCoordenacao` não têm teste:** voltar qualquer uma não derruba caso nenhum.
      Pediria uma página servida pela rota com a navegação `Seções` mínima (dono: quem mexer em `irPelaCoordenacao`)
- [ ] (correção 2026-11-15-e2e-pedidos-do-titular, revisor-geral, 2ª) **`travaDoCaso` aparece como fixture no tipo do `test` de todos os specs, embora seja interna:** um nome que deixe isso claro, ou um
      tipo à parte das `ProfileOptions`, se o Playwright permitir (dono: quem mexer em `e2e/support/profiles.ts`)
- [ ] (correção 2026-11-15-e2e-pedidos-do-titular, revisor-geral, 2ª) **`esperarATela` (`profiles.ts`) e `esperarATelaDepoisDaRecarga` (`casca.ts`) têm nomes quase iguais e fazem coisas diferentes:** renomear um
      dos dois (dono: quem mexer em `e2e/support/casca.ts`)

## Da reengenharia-continuacao, tarefa 5.0 (a IA roda no worker), fora dela

- [ ] (reengenharia-continuacao, 5.0, privacy-guardian, 1ª da 2.0, 16/11/2026) **O aluno eliminado entre o `preparar` e o `concluir`, com `assunto_delicado` classificado pelo modelo:** teste que elimine a pessoa durante a chamada ao modelo e confira que a execução falha, sem mensagem fixa e sem sinal. Hoje a chave estrangeira garante, e a separação do `antesDeConcluir` (5.0) deixou o encaminhamento numa transação própria. Falta a barreira no meio da chamada: o `startFakeModel` (`apps/api/test/escola-tutor.fixture.ts`) responde de forma síncrona, e o teste precisa de um `responder` que espere uma promessa do teste.
- [ ] (reengenharia-continuacao, 5.0, test-engineer, 1ª) **O Redis de fila fora pela rota HTTP:** o caso de `fila-de-ia.int.test.ts` chama `agendar` direto, e a tabela da tarefa diz "`POST` 202". Um caso pela rota do Tutor (a dúvida comum) conferiria o que o aluno recebe, e não só o que o agendador faz (dono: Implementador da 6.0 ou da 14.0, com test-engineer)
- [ ] (reengenharia-continuacao, 5.0, revisor-geral, 1ª) **`execucao.scheduler.ts:57-59` chama `requireEscolaId()` e `copiarContextoDeQuemPede()` só pela checagem, e descarta o retorno:** trocar por `requireUsuarioId()` e `requireAnoEmCurso()`, apagar `copiarContextoDeQuemPede` e atualizar o docblock de `execucao-context.ts:14-18`, que ainda fala do executor em processo. Muda o que o agendador exige (dono: Implementador, com revisor-geral)
- [ ] (reengenharia-continuacao, 5.0, privacy-guardian, 1ª) **A API ainda recebe `LLM_*` e `IA_PROVEDOR_ID` só para validar a configuração:** em produção, não injetar `LLM_CHAVE_API` no contêiner da API (menor privilégio), e separar a validação do que só o `main-worker` lê. Mexe no compose de produção e em `config.ts` (dono: Implementador da 10.0, com privacy-guardian e infra-guardian)
- [ ] (reengenharia-continuacao, 5.0, tenancy-guardian e infra-guardian, 2ª) **O caso "a volta do código depois da 5.0" roda o bloco do runbook no banco de teste inteiro, e só confere a escola A:** prender uma cópia do bloco à escola do caso, ou conferir que a execução `concluida` e as abertas de outra escola criada no caso ficam como estão; registrar num comentário que, se os projetos `integracao` e `infra` passarem a rodar juntos no mesmo banco, o bloco encerra execuções e jobs de outros arquivos. Hoje é estabilidade de teste, não vazamento (`fileParallelism: false`); a 11.0 revê o banco compartilhado na carga (dono: Implementador da 11.0)
- [ ] (reengenharia-continuacao, 5.0, infra-guardian e revisor-geral, 2ª) **`docs/runbook.md`, "Voltar o código depois da 5.0", passo 1:** diz "a graça é de 20 s", mas o `docker compose stop` espera o `stop_grace_period` de 30 s (dizer os dois números); conferir se as outras seções de rollback trazem o `-f` dos arquivos de compose de produção no comando. Na próxima vez que o runbook for tocado (dono: quem tocar o runbook)
- [ ] (reengenharia-continuacao, 5.0, revisor-geral, 2ª) **`apps/api/src/ia/prazo-por-temporizador.test.ts`, último caso:** o `getTimerCount() === 1` não prova o `unref`, só o `hasRef()` prova; a primeira asserção pode sair (o caso já falha pelo `hasRef()`, e o bloco de mutação do `unref` o confirma)
- [ ] (reengenharia-continuacao, 5.0, test-engineer, 2ª) **`tutor.int.test.ts` (~608), controle do caso "o comando relê o contexto":** usa `naQuestao(3)`, e três dos quatro casos mandam `onde: {}`; um controle sem questão cobriria o turno que não vem de questão (o controle atual já faz o espião poder falhar)
- [ ] (reengenharia-continuacao, 5.0, test-engineer, 2ª) **`apps/worker/src/shutdown.test.ts:35`:** os "3 s" do `worker-ia` estão escritos à mão; importar `ESPERA_APOS_INTERROMPER_MS` de `apps/api/src/ia/worker-de-ia.ts`, e conferir a graça do `worker-ia` (`GRACA_DO_WORKER_DE_IA_MS`) em vez do `SHUTDOWN_GRACE_MS` do `apps/worker` (hoje os dois valem 20 s)

## Da reengenharia-continuacao, tarefa 6.0 (a execução duplicada ou interrompida), fora dela

- [ ] (reengenharia-continuacao, 6.0, infra-guardian, 1ª) **Achar o job da `pendente` pela chave de idempotência:** trocar `j.dados ->> 'execucaoId' = p.id::text` por `j.chave_idempotencia = p.id::text` no `not exists` de `encerrarPendentesSemJob`, para achar o job pelo índice único e não ler todos os jobs vivos da escola. Muda o SQL, o `EXPLAIN` e os blocos de mutação que citam a linha; só pesa com centenas de `pendente` e o Redis fora, e o passo falha sem estragar nada (`statement_timeout`) (dono: Implementador, com infra-guardian)
- [ ] (reengenharia-continuacao, 6.0, infra-guardian, 1ª) **As linhas estimadas da `rodando` num `insert` só:** hoje o passo grava uma por execução encerrada, e o passo da conta de 50 s teria dois comandos. Na prática dá milissegundos e a volta em curso não se sobrepõe; muda código e o bloco de mutação "a gravação da linha falha" (dono: Implementador, com infra-guardian)
- [ ] (reengenharia-continuacao, 6.0, revisor-geral, 1ª) **No desligamento, `#varredura.encerrar()` não espera o passo em curso:** o pool pode fechar no meio dele. O resultado sai certo (a transação se desfaz) e o custo é uma linha de log; esperar o passo muda o desligamento do `main-worker` (dono: Implementador, com infra-guardian)
- [ ] (reengenharia-continuacao, 6.0, revisor-geral, 1ª) **Avisar, no painel de custo, que a linha `EXECUCAO_INTERROMPIDA` é estimativa:** a 6.0 não toca `apps/web`, e a 9.0 conta o que a professora vê, não o custo. O rótulo deve deixar claro que nada foi gerado para o aluno, só o custo foi presumido (regra 70, item 6; conformidade-reviewer, 2ª) (dono: Implementador da tela de custo da coordenação)
- [ ] (reengenharia-continuacao, 6.0, privacy-guardian, 1ª) **Frase na tela "Meus dados" e nos pedidos do titular:** dizer que um provedor listado pode ser estimativa de uma execução interrompida, que não sabe se o envio saiu. Texto de tela, fora do escopo da 6.0; a frase vai também ao arquivo do titular que a escola exporta (o JSON do pedido de acesso), e não só à tela (privacy-guardian, 2ª) (dono: Implementador da tela, com privacy-guardian)
- [ ] (reengenharia-continuacao, 6.0, test-engineer, 1ª) **O `EXPLAIN` da 6.0 roda a consulta de um job avulso, e não o `update … not exists` correlacionado que roda de fato:** o teste prova o índice, a fila e a escola na condição, e o revisor de infra os aprovou; um `EXPLAIN` do `update` inteiro, com volume, fecharia a prova (dono: Implementador)
- [ ] (reengenharia-continuacao, 6.0, test-engineer, 1ª) **Os dois primeiros blocos de `execucao-interrompida.int.test.ts` gravam jobs `aguardando` sem parar os processos da fila do compose:** o mesmo padrão de `fila-de-ia.int.test.ts` (5.0); no portão e na esteira só sobe a infraestrutura, e o bloco do Redis fora já os para (dono: Implementador)
- [ ] (reengenharia-continuacao, 6.0, test-engineer, revisor-geral e infra-guardian, 2ª) **Teste que fique vermelho sem o `set local statement_timeout` da varredura:** hoje "a conta do laço" confere só que o pior caso cabe nos 60 s, e nenhum teste falha se o `set local` sair. Derivar também `PIOR_CASO_DA_VARREDURA_MS` do `statement_timeout` por passo no código (`PRAZO_DO_PASSO_MS`), para a constante e o prazo não se separarem (dono: Implementador, com infra-guardian)
- [ ] (reengenharia-continuacao, 6.0, test-engineer e revisor-geral, 2ª) **"varredura, duas réplicas na `pendente`" não confere mais o número que `varrer()` devolve (o `pendentesTotal` do log):** ou se tira "e contada" do nome, ou se confere a soma dos retornos restrita àquela execução (só teste) (dono: Implementador)
- [ ] (reengenharia-continuacao, 6.0, infra-guardian, 2ª) **As sobras `teste_encerramentos_*` (gatilho, função e sequência) ficam no banco de teste se o processo morrer antes do `finally`:** apagá-las no preparo da bancada. Não afeta o resultado: o `when` está preso ao id da execução (dono: Implementador)

## Da reengenharia-continuacao, tarefa 7.0 (o corte da espera de 20 s), fora dela

- [ ] (reengenharia-continuacao, 7.0, infra-guardian, implementador) **O contador some no restart do processo:** `ia.espera_estourada` e `ia.execucao.interrompida` são contadores OTel em memória; o `increase` do alerta perde o aumento da janela em que o processo reiniciou (o mesmo limite das outras contagens de `escola_id`). Se o alerta falhar num restart em hora de aula, trocar por contagem lida do banco (`execucao_agente` falhou por `IA_INDISPONIVEL` sem `consumo_ia`), que sobrevive ao restart.
- [ ] (reengenharia-continuacao, 7.0, implementador) **O limiar do alerta (3 cortes em 10 min por escola) é estimativa:** ajustar com o primeiro mês de uso real em escola piloto; o valor está em `infra/grafana/alertas/ia-espera-estourada-por-escola.yaml` e em `infra/test/alertas.test.ts`.
- [ ] (reengenharia-continuacao, 7.0, tenancy-guardian, 1ª) **`cortarEspera` e `marcarRodando` sem `anoLetivoId` no `update`:** incluir o ano na cláusula (o contexto do job precisa trazê-lo). Hoje não vaza: a leitura escopada vem antes e o id é UUID.
- [ ] (reengenharia-continuacao, 7.0, privacy-guardian, 1ª) **Variante de `cortarEspera` para o `GET` com `solicitadaPor` e `anoLetivoId` no `where`:** muda o contrato do repository; o único chamador lê antes, no escopo de quem pediu.
- [ ] (reengenharia-continuacao, 7.0, infra-guardian, 1ª) **`ExecucoesService.ler`: trazer a idade na primeira leitura e só tentar o corte depois de 20 s:** tira duas idas ao banco por consulta (a tela consulta de segundo em segundo). Muda o comportamento do `GET` e pede o teste de corrida de novo.
- [ ] (reengenharia-continuacao, 7.0, infra-guardian, 1ª) **O alerta `soma − soma offset 10m` não trata o contador que volta a zero:** usar `increase` ou `resets()`. O runbook já registra a lacuna; avaliar antes do piloto.
- [ ] (reengenharia-continuacao, 7.0, infra-guardian, 1ª) **`infra/k6/justica-entre-escolas.js:282`:** contar o corte da espera num contador próprio na `FASE=sala` (tarefa 11.0, a que toca o arquivo).
- [ ] (reengenharia-continuacao, 7.0, revisor-geral, 1ª) **`ExecucoesService.ler`: `this.comandos.de(tarefa)` lança em tarefa sem comando:** nenhuma execução dessa tarefa é criada hoje; tratar como o processador (`#comandoDe`) se isso mudar.
- [ ] (reengenharia-continuacao, 7.0, revisor-geral, 1ª) **Extrair a soma da métrica, o log e o `tipo`/`codigo` do corte, duplicados entre `ExecucaoProcessor` e `ExecucoesService`:** refatoração que toca dois arquivos de produção.
- [ ] (reengenharia-continuacao, 7.0, test-engineer, 1ª) **Alerta provado por comportamento, com séries sintéticas:** uma escola com 3 cortes, duas com 3, uma com 2 e a série que nasce; caso novo de `infra/test/alertas.int.test.ts`.
- [ ] (reengenharia-continuacao, 7.0, conformidade-reviewer, 1ª) **A pergunta cortada some da supervisão do professor até a 9.0:** as três leituras (`ultimasTrocas`, `trocasDeHoje`, `trocasDaTurmaNoMes`) excluem a execução `falhou`. A 9.0 mostra quantas perguntas o Tutor não respondeu, sem o texto; conferir lá que o corte da espera entra na contagem.
- [ ] (reengenharia-continuacao, 7.0, conformidade-reviewer, 1ª) **No turno cortado só vale a leitura por palavras da D36:** a leitura do modelo não roda (e o professor não recebe o sinal `atencao_humana`). Está na AIA do Tutor (item 15) como risco residual; avaliar, com a coordenação, se o corte deve poupar a pergunta que a regra por palavras não pegou, ou se basta a nova tentativa do aluno.
- [ ] (reengenharia-continuacao, 7.0, conformidade-reviewer e test-engineer, 2ª) **`docs/aia/tutor.md`, item 15:** a lista ficou 13, 15, 14 (renumerar ou mover o item 15); "leitura por palavras do item 10" é ambíguo (há dois itens 10); citar o caso "processador corta" (zero chamadas ao modelo) como prova de que a leitura do modelo não roda. A 9.0, que toca a AIA, faz.
- [ ] (reengenharia-continuacao, 7.0, infra-guardian, 2ª) **Caso à parte que prove que o tempo em que o Redis ficou fora conta na idade da pergunta:** caso novo de integração.
- [ ] (reengenharia-continuacao, 7.0, test-engineer, 2ª) **Caso "Redis fora e de volta": o `GET` com o Redis fora ainda depende de o `stop` e dos três `GET` levarem menos de 15 s:** recuar a `criada_em` da `aos15` logo depois do `stop`. No pior caso a idade chega a cerca de 16 s e o caso falha de forma visível, sem passar em falso.

## Da reengenharia-continuacao, tarefa 12.0 (o prazo da chamada da web), fora dela

- [ ] (reengenharia-continuacao, 12.0, infra-guardian e test-engineer, 1ª) **Duas escolhas penduradas pelo cliente se revezam sem recuo:** limitar o envio imediato a uma volta pela fila desde o último
      sucesso, e depois dela o recuo. A 13.0 (tela de falha) decide, com a rede pendurada de vez (dono: Implementador da 13.0, com infra-guardian)
- [ ] (reengenharia-continuacao, 12.0, infra-guardian, 1ª) **`POST`s sem chave de idempotência que agora estouram aos 20 s** (`/v1/tutor/mensagens`, `/v1/assistente/mensagens`, `/v1/ferramentas/*/gerar`): "Tentar de novo"
      pode duplicar a execução. Já podia acontecer antes do prazo; entra na 13.0 e na 14.0 (dono: Implementador, com infra-guardian)
- [ ] (reengenharia-continuacao, 12.0, revisor-geral, 1ª) **`material.ts` e `artefatos.ts` repetem o `try/catch` em volta do `pedir`:** extrair para `api/client.ts` quando aparecer a terceira chamada de fora do
      `apiRequest` (dono: quem escrever a terceira)
- [ ] (reengenharia-continuacao, 12.0, frontend-reviewer, 1ª) **A nova tentativa automática do `shouldRetry` no `TEMPO_ESGOTADO` leva a leitura a cerca de 41 s até o erro na tela:** reduzir ou tirar a repetição quando o erro é de prazo.
      Muda o contrato da leitura; a 13.0 (tela de falha) decide (dono: Implementador da 13.0)
- [ ] (reengenharia-continuacao, 12.0, frontend-reviewer, 1ª e 2ª) **"FERRAME…" e o nome da escola cortados na barra de baixo do celular a 360 px:** componente da casca, que a tarefa não altera (dono: quem mexer na casca)
- [ ] (reengenharia-continuacao, 12.0, conformidade-reviewer, 1ª) **As linhas de `Criados` não têm o selo de saída de IA (regra 70, item 4a).** Já era assim antes da 12.0; entra na tarefa de tela do professor que tocar
      `Criados.tsx` (dono: Implementador dessa tarefa, com conformidade-reviewer)
- [ ] (reengenharia-continuacao, 12.0, test-engineer, 1ª) **Teste que junte o `responderQuestao` de verdade, com o `fetch` pendurado, dentro de `criarFilaDeRespostas`:** hoje o `client.test.ts` prova os 10 s e o
      `respostas.test.ts`, a fila, cada um do seu lado (dono: Implementador)
- [ ] (reengenharia-continuacao, 12.0, test-engineer, 1ª) **`guardas.test.ts`, caso "o alvo da exceção existe e ainda chama o `fetch`":** a busca por `/\bfetch\(/` acerta comentário; conferir pelo ESLint
      (dono: Implementador, na próxima tarefa que tocar as guardas)
- [ ] (reengenharia-continuacao, 12.0, infra-guardian e outros quatro, 2ª) **Texto por origem no aviso da decisão da correção (`Aprovar.tsx`):** hoje o 503 `TEMPO_ESGOTADO` da API mostra o mesmo "Não foi possível
      confirmar a decisão" do estouro do cliente (lado conservador). Separar com `estourouNoCliente`, se a 13.0 (tela de falha) quiser (dono: Implementador da 13.0)
- [ ] (reengenharia-continuacao, 12.0, infra-guardian, 2ª) **Teste de tela em `NovaEscola.tsx` que leve o estouro do navegador ao aviso de tentativa incerta:** hoje só `ehResultadoIncerto` é testado em
      `operacao/textos.test.ts` (dono: Implementador)
- [ ] (reengenharia-continuacao, 12.0, revisor-geral, 3ª) **`Aprovar.test.tsx`, caso "a decisão que o prazo do cliente interrompe":** o comentário diz que o diálogo segue aberto aos 19,9 s, e nada o confere; acrescentar
      `expect(screen.getByRole('alertdialog')).toBeTruthy()` antes dos últimos 100 ms (dono: quem tocar `Aprovar.test.tsx`)
- [ ] (reengenharia-continuacao, 12.0, test-engineer, 3ª) **A tabela "Testes que provam a regra" do `12_task.md` não tem linha para o aviso da decisão no estouro nem para a marca `origem: 'cliente'`:** a prova existe nos
      blocos de mutação e nas divergências; o Validador cruza a tabela com o código no fim da spec (dono: Validador)
- [ ] (reengenharia-continuacao, 12.0, test-engineer, 3ª) **Nenhum teste fixa que o 503 `TEMPO_ESGOTADO` da API mostra o mesmo texto do estouro do cliente em `Aprovar.tsx`:** se a 13.0 separar o texto por
      origem, o caso com `ApiError(TEMPO_ESGOTADO)` sem `origem` entra lá (dono: Implementador da 13.0)
- [ ] (reengenharia-continuacao, 1.0, infra-guardian, 1ª, 15/11/2026) **`paraExecutar` devolve `undefined` quando a `entrada` gravada não passa no `execucaoInputSchema`, e a execução vira `NAO_ENCONTRADO` sem sinal nenhum** (`apps/api/src/ia/execucao.repository.ts`): um contador ou uma linha de log só com ids (`execucaoId`, `escolaId`, tarefa), para a linha corrompida aparecer antes de a escola reclamar. Acrescenta log/métrica, é comportamento novo (dono: Implementador, com infra-guardian)
- [ ] (reengenharia-continuacao, 1.0, conformidade-reviewer, 1ª, 15/11/2026) **O `concluir` da adaptação não reconfere a suspensão da função antes de criar a entrega `pendente`** (`apps/api/src/artefato/adaptacao.command.ts`): não é violação (a entrega nasce `pendente` e o código anterior também não conferia), mas a suspensão que chega durante a chamada ao modelo ainda deixa nascer a versão adaptada. Acrescentaria uma falha nova no `concluir`, com mutação própria (dono: Implementador, com conformidade-reviewer)
- [ ] (reengenharia-continuacao, 1.0, revisor-geral, 1ª, 15/11/2026) **`prompts-caracterizados.test.ts` fixa só `prompt.sistema`:** `REGRAS_COMUNS` e o JSON Schema que o adaptador junta à mensagem ficam fora do hash. A 1.1 pede o hash de cada `PROMPT_*`, e isso está provado; estender é da área do `llm-integrator` (dono: llm-integrator)
- [ ] (reengenharia-continuacao, 1.0, llm-integrator, 1ª, 15/11/2026) **Guardar a estimativa de custo de IA por professor por mês (~R$ 1,00)** para a planilha de precificação (regra 30). É número de ordem de grandeza, sem medição: refazer com o `consumo_ia` real quando houver uso (dono: llm-integrator)
- [ ] (reengenharia-continuacao, 4.0, conformidade-reviewer, 1ª, 15/11/2026) **Um caso pela rota que o professor usa para ler a conversa, com a pergunta que `PEDIDO_ACIMA_DO_TETO` deixou sem resposta:** prova o item 4 da regra 70 do jeito que o professor a recebe. Não é barato (teste de integração novo por outra rota), e o comportamento já existia para as outras falhas de IA; a tarefa 4.0 prova o turno recusado e que ele não conta como troca (dono: conformidade-reviewer, com o Implementador)
- [ ] (reengenharia-continuacao, 4.0, test-engineer e revisor-geral, 2ª, 15/11/2026) **`teto-de-entrada.test.ts` e `teto-de-entrada.ts`, para quem os alterar:** o caso novo da regra que recusa sempre o campo opcional pode afirmar `toThrow('b: custom')`, para que voltar a usar `problema.message` na mensagem do `EntradaSemLimiteError` deixe o teste vermelho; e o comentário da linha 179 pode citar o caso concreto em que a mensagem do zod traz o valor recebido. Nenhum bloqueia: o gerador só roda em teste, com valor sintético (dono: quem mexer nesses arquivos)
- [ ] (reengenharia-continuacao, 2.0, revisor-geral, 1ª, 15/11/2026) **Mover a `AlcanceDoAluno` para `apps/api/src/tutor/alcance-do-aluno.ts`:** hoje ela mora em `turno.command.ts`, onde a Tech Spec §5 a registra; arquivo novo exige mudar "Arquivos previstos" e a Tech Spec (dono: Implementador, na tarefa que mexer no alcance do Tutor)
- [ ] (reengenharia-continuacao, 2.0, revisor-geral, 1ª, 15/11/2026) **`tarefasSemComando` e `TAREFAS_SEM_CHAMADOR` são exportados pela produção e só os testes os usam:** a subida da API conferir o registro, ou as duas peças irem para o teste. Muda o contrato registrado na Tech Spec §5 (dono: Arquiteto)
- [ ] (reengenharia-continuacao, 2.0, test-engineer, 1ª, 15/11/2026) **`tarefasRegistradasPelosModulos` (`registro-de-comandos.test.ts`) instancia cada comando sem argumentos:** quando um construtor passar a validar o que recebe, o teste quebra por isso e não pelo registro; escrever o contrato no `*.command.ts` (dono: quem criar o primeiro construtor que valide)
- [ ] (reengenharia-continuacao, 2.0, tenancy-guardian e revisor-geral, 2ª, 15/11/2026) **`tutor.int.test.ts`, o caso "só no ano em curso":** o `rejects` do `comando.preparar` não prova a cláusula do ano (a turma de 2025 já falharia o alcance); a prova é a asserção direta do `perguntaDaExecucao`. Dizer isso no comentário do teste, ou trocar a asserção (dono: Implementador, comentário de teste)
- [ ] (reengenharia-continuacao, 2.0, conformidade-reviewer e privacy-guardian, 2ª, 15/11/2026) **Registrar na AIA do Tutor (`docs/aia/tutor.md`) que, com o aluno transferido durante a chamada ao modelo, o aviso da D36 (`atencao_humana`, sem conteúdo e sem referência) pode chegar ao professor da turma antiga:** o docblock do `#encaminhar` já diz; a AIA é o lugar da escolha (dono: Arquiteto)
- [ ] (reengenharia-continuacao, 2.0, llm-integrator, 2ª, 15/11/2026) **Cobrir o aluno e a turma que o `TurnoDoTutorCommand` passa ao modelo** quando houver adaptador falso que registre o pedido recebido (hoje só o `consumo_ia` com o `aluno_id` os prova, de forma indireta) (dono: a tarefa que criar esse adaptador)
- [ ] (reengenharia-continuacao, 2.0, test-engineer, 2ª, 15/11/2026) **O bloco de mutação que tira o `anoLetivoId` do `perguntaDaExecucao` poderia citar também o caso do ano em `tutor.int.test.ts`:** ajuste de documento; o bloco já tem teste que o pega (dono: Implementador, na próxima tarefa que tocar o `perguntaDaExecucao`)
- [ ] (reengenharia-continuacao, correção encontro-4, revisor-geral e infra-guardian, 1ª, 15/11/2026) **Uma fábrica de teste que monte o par `RegistroDeComandos` e `ExecucaoScheduler`:** a linha do construtor já se repete em `ia.int.test.ts` e em `teto-de-entrada.int.test.ts`, e a troca de ordem de dois argumentos do mesmo tipo o typecheck não pega (dono: quem alterar um dos dois arquivos)
- [ ] (reengenharia-continuacao, correção encontro-4, conformidade-reviewer e test-engineer, 1ª, 15/11/2026) **`turno.command.test.ts` afirmar `comando.tarefa === turnoDoTutor`:** o teste adaptado de `teto-de-entrada.int.test.ts` prova o teto da definição rebaixada, e não que o comando real leva `turnoDoTutor` ao gateway; também é da validação da spec (dono: quem alterar `turno.command.test.ts`, ou o Validador)
- [ ] (reengenharia-continuacao, correção encontro-4, revisor-geral, 3ª, 15/11/2026) **O docblock de `ExecucaoScheduler` diz que o `concluir` "do comando registrado, que relê a execução pelo id"** (`apps/api/src/ia/execucao.scheduler.ts:54`): quem relê a execução é o agendador, pelo `paraExecutar`; o comando do Tutor relê a pergunta pelo id da execução (dono: quem alterar `execucao.scheduler.ts`)
- [ ] (reengenharia-continuacao, 13.0, frontend-reviewer, 1ª, 15/11/2026) **Centralizar a falha de página inteira na vertical, ou pôr o logotipo da Turmma no topo** (`apps/web/src/components/AreaErrorBoundary.tsx`, o `<main>` da `Falha`): muda a aparência da tela de falha, que o RF12 e a `techspec.md` §5 definem sem logotipo nem alinhamento vertical; decidir com a pele (D80) antes de mexer
- [ ] (reengenharia-continuacao, 13.0, infra-guardian, 1ª, revisor-geral e test-engineer, 1ª, 15/11/2026) **Caso de e2e de atividade com a `Falha` no meio, que recarrega a página de verdade e confere que a fila de respostas é reenviada depois:** o caso unitário "a escolha guardada no espelho continua lá…" só prova o espelho, porque o `jsdom` não navega; é caso novo de e2e, para a tarefa que mexer em `apps/web/src/areas/aluno/espelho-da-fila.ts`
- [ ] (reengenharia-continuacao, 13.0, infra-guardian, 1ª, 15/11/2026) **Observabilidade da web: a tela de falha não registra no servidor que uma tela quebrou.** É endpoint e contrato novos, fora do RF12; se ganhar alerta, vem com o parágrafo do runbook (regra 80, item 10), e o que vai ao servidor leva só o id e o nome do componente, nunca a mensagem da exceção (regra 20, item 9)
- [ ] (reengenharia-continuacao, 13.0, privacy-guardian, 1ª, 15/11/2026) **Conferir que sair da sessão limpa o espelho da fila no `sessionStorage`** (computador da escola com vários alunos, D43): a 13.0 não mexe em sessão nem no espelho; conferir no fim da sessão do aluno
- [ ] (reengenharia-continuacao, 14.0, infra-guardian, 1ª, 15/11/2026) **O `Retry-After` do desafio é sempre 5 s (`DEFAULT_RETRY_AFTER_SECONDS`):** sortear entre 2 e 6 s, como o `hash-bulkhead.ts`, para espalhar a repetição de uma turma inteira quando o Redis volta. Muda o valor que a API devolve (contrato) e o `operador-challenge.ts` junto; a Tech Spec §5 pede o molde do operador, com o mesmo padrão
- [ ] (reengenharia-continuacao, 14.0, revisor-geral, 1ª, 15/11/2026) **`SeletorDeEscola.tsx` importa de `../pages/espera-do-indisponivel`:** mover o hook e o `AvisoDaEspera` para um lugar neutro (hoje, três telas e dois testes importam dele); o catálogo de peças (`docs/interface.md` 10.2) pede a decisão de onde mora
- [ ] (reengenharia-continuacao, 14.0, test-engineer, 1ª, 15/11/2026) **A resposta atrasada ainda grava o token de quem saiu** (`guardarEtapa`, `apps/web/src/api/sessao.ts`, antes de o `executar` devolver `DESCARTADA`): já existia antes da tarefa. Muda o contrato do cliente de sessão; avisar o `privacy-guardian` na próxima tarefa que tocar `sessao.ts`
- [ ] (reengenharia-continuacao, 14.0, infra-guardian, 2ª, 15/11/2026) **O `TEMPO_ESGOTADO` do `concluir`, ou do `set` que gravou a marca e estourou, deixa o próximo código dar 401 e a tela dizer "código incorreto":** mandar à entrada quando o mesmo desafio volta 401 depois de um `TEMPO_ESGOTADO`. Muda o desenho do segundo fator da entrada; fica para a tarefa que mexer em `MfaService` ou na tela do segundo fator
- [ ] (reengenharia-continuacao, 14.0, infra-guardian, 2ª, 15/11/2026) **O runbook, causa 4 ("Seguro de limite ativo"), cita o aviso do Redis fora, e não o `TEMPO_ESGOTADO` que sai quando o Redis cai depois do código certo:** acrescentar a linha na próxima edição do `docs/runbook.md` (o runbook conta como código e caducaria as aprovações da rodada, por uma linha)
- [ ] (reengenharia-continuacao, 14.0, revisor-geral e infra-guardian, 3ª, 15/11/2026) **Depois do estouro do prazo no navegador, o texto geral do `TEMPO_ESGOTADO` ("Tente de novo em instantes") pode levar a repetir o mesmo código, e a API responde "código incorreto":** a mesma tarefa da linha acima (mandar à entrada quando o mesmo desafio volta 401 depois de um `TEMPO_ESGOTADO`) cobre as duas origens, a da API e a do navegador
- [ ] (reengenharia-continuacao, correção 2026-11-16-execucao-pendente-na-leitura-por-serie, llm-integrator, 1ª, 16/11/2026) **Teste curto que afirme que o `TEMPO_DA_CONSULTA_MS` da bancada (`apps/api/test/fila-de-ia.fixture.ts`) é maior que `testConfig({}).banco.timeoutConsultaMs`:** tornaria explícita a folga que os casos do reenvio com a execução pendente põem à prova; exige exportar a constante da bancada (hoje não exportada); dono: quem alterar `fila-de-ia.fixture.ts`
- [ ] (reengenharia-continuacao, correção 2026-11-16-execucao-pendente-na-leitura-por-serie, infra-guardian e test-engineer, 1ª, 16/11/2026) **A passagem a `rodando` cortada pelo `statement_timeout` (2 s) no worker de produção não tem teste:** a execução fica `pendente` e o job deveria ser tentado de novo (D49), ou a varredura a encerra; é comportamento de `execucao.processor.ts` (`marcarRodando`) e pede teste de produção, não do ajudante; também entra na retro da spec e na 6.0 (dono: Arquiteto, ou quem alterar `execucao.processor.ts`)

## Da correção 2026-11-16-limite-do-ip-no-consultar-convite (o aquecimento do Redis do limite), fora dela

- [ ] (correção `2026-11-16-limite-do-ip-no-consultar-convite`, infra-guardian e test-engineer, 1ª) **A mesma suposição pode deixar outros testes intermitentes:** o teste que conta N chamadas no
      Redis do limite logo depois do `subirApi` (`rate-limit.int.test.ts`, `password-attack.int.test.ts` e cerca de 18 testes com `LIMITE_REQ_*`) supõe que a primeira chamada coube nos 100 ms do cliente. Se não coube,
      ela cai no seguro em memória, que conta à parte, e a recusa vem uma chamada depois. Casa provável: o `subirApi` compartilhado (`apps/api/test/test-api.ts`), aquecendo o Redis do limite como
      `aquecerORedisDoLimite` de `input-boundary-sessao.int.test.ts`. Toca cerca de 18 testes e pede tarefa própria (dono: Implementador, com test-engineer). A mesma tarefa pode trazer a
      conferência por `proporcaoDoSeguro`: o `postarContado` olha só o `seguroAtivo` da última consulta, e a requisição que consulta dois limites (a tentativa válida de login) pode ter o
      primeiro no seguro sem aparecer; o teste cai de qualquer modo, só sem a causa escrita (test-engineer, 2ª)
- [ ] (reengenharia-continuacao, 8.0, revisor-geral, 1ª) **`soberania` opcional em `LLMGatewayDependencies` e `LLMGatewayPorts` (`packages/core/src/ia/llm-gateway.ts`):** torná-la obrigatória para o compilador cobrar a fiação. Muda o contrato público das duas interfaces e todo chamador de `createLLMGateway`, então pede tarefa própria (dono: o da camada de IA). Hoje, sem a declaração, o gateway já falha fechado (recusa a tarefa de aluno com provedor externo) e `apps/api/test/architecture.test.ts` (a guarda de fiação) cobra a chamada de produção
- [ ] (reengenharia-continuacao, 8.0, conformidade-reviewer, 1ª) **`docs/regulacao.md:233` cita a D62 só como exigência de contrato:** dizer que, desde a 8.0, ela é conferida no código (a subida do `worker-ia` e o `LLMGateway`). Vai junto da tarefa do dossiê de conformidade (D61, `docs/conformidade-mec.md` §5); o arquivo não é da 8.0
- [ ] (reengenharia-continuacao, 8.0, privacy-guardian, llm-integrator e revisor-geral, 1ª) **`tools/ia/medir-risco-a-vida.ts` declara `soberania: { conferida: true }` para qualquer lote passado com `--provedor-contratado`:** aceitar só lote sintético (o do diretório de fixtures), ou imprimir um aviso. Muda o comportamento da ferramenta; a decisão escrita (`techspec.md` §5, "Como a 8.0 ficou" (5)) é a medida do D37 com lote sintético, antes do cadastro do suboperador. Dono: a tarefa da ferramenta
- [ ] (reengenharia-continuacao, 8.0, privacy-guardian e conformidade-reviewer, 1ª) **`ops:suboperador encerrar` não avisa que a instância já conferida segue valendo até reiniciar:** o comando poderia imprimir o aviso de reinício dos `worker-ia` (o runbook, "A D62 na subida"). E, na retro da funcionalidade, avaliar se um intervalo de nova conferência depois de conferida fecharia a janela (hoje a decisão é reiniciar, `techspec.md` §5 "A D62")
- [ ] (reengenharia-continuacao, 8.0, infra-guardian, 1ª) **Contador `ia.soberania_recusada{tarefa}` em `exigirSoberania`**, nascido em zero como o `pedidoAcimaDoTeto`, para a recusa da D62 aparecer no painel. Métrica nova pede alerta e parágrafo do runbook (regra 80, item 10) e RF9 e RF10 não a pedem: hoje o sinal é o `worker-ia` parado ("Job interativo esperando", causa 5) e o log `ia.geracao.soberania_recusada`
- [ ] (reengenharia-continuacao, 8.0, infra-guardian, 2ª) **`apps/api/src/ia/soberania-na-subida.int.test.ts`: o caso "provedor externo sem suboperador nenhum, ou com o banco fora" junta dois cenários num `it`:** separar em dois (legibilidade; os dois são provados e as mutações caem neles)
- [ ] (reengenharia-continuacao, 8.0, tenancy-guardian e revisor-geral, 2ª) **`packages/core/src/titular/suboperador-da-escola.repository.ts:46`:** o parágrafo do docblock começa com `* * Tem **dois** métodos`; sobra o segundo `*` e falta a linha em branco. Corrigir junto da próxima tarefa que tocar o arquivo (corrigi-lo antes caduca a revisão do `revisor-geral`)
- [ ] (reengenharia-continuacao, 8.0, test-engineer, 2ª) **Três casos do `soberania-na-subida.int.test.ts` esperam com relógio real (500 ms a 1,5 s) para provar que algo não acontece:** esperar um sinal em vez de um tempo. Com o código certo passam; a fraqueza é a mutação não ser pega com a máquina carregada
- [ ] (reengenharia-continuacao, 9.0, conformidade-reviewer e revisor-geral, 1ª) **A coluna "Última troca" e o vazio "com as trocas de hoje e em que estava" (`TurmaHoje.tsx`) podem mostrar uma pergunta sem resposta:** o docblock de `uso.ts` e o `mvp-contratos.md` já dizem "última pergunta"; renomear para "Última pergunta" ou alinhar o glossário e `docs/interface.md`. É texto de tela (`TurmaHoje.tsx`, `sinais.ts`, `docs/interface.md`, `docs/lgpd.md`, glossário) e decisão de produto; fica para a próxima tarefa que toque a tabela de uso
- [ ] (reengenharia-continuacao, 9.0, frontend-reviewer, 1ª) **A 1366 px o painel "O que o Tutor viu" tem uns 450 px, a tabela de quatro colunas rola na horizontal e a frase nova quebra em cinco linhas na célula estreita:** reduzir as colunas ou dar largura mínima à frase. A rolagem horizontal já era assim antes da 9.0; entra na próxima passada de tela do painel
- [ ] (reengenharia-continuacao, 9.0, infra-guardian, 1ª) **`EXPLAIN` de `ultimasTrocas` e de `semRespostaDeHoje` com volume perto do da seção 3.6 de `docs/infra.md`, no cenário do `worker-ia` parado a manhã toda:** medição com volume é trabalho de carga (k6 do RF6), não de uma tarefa de uma linha
- [ ] (reengenharia-continuacao, 9.0, infra-guardian, 1ª) **Juntar a contagem de hoje com a de trocas numa consulta só (`count(*) filter (...)`) em `supervisao.service.ts`:** só se a medida do pool de conexões apertar; muda o contrato de `trocasDeHoje`, que a 9.0 declara que não muda
- [ ] (reengenharia-continuacao, 9.0, tenancy-guardian, 2ª) **`apps/api/src/tutor/sem-resposta.int.test.ts` (caso de isolamento):** o comentário deixa a entender que a asserção `linhaDe(…, deB)` indefinida prova o isolamento; quem prova é a chamada ao repository com a escola trocada, logo abaixo. Escrever que a linha é a prova pela rota. Só comentário em teste; junto da próxima tarefa que tocar o arquivo
- [ ] (reengenharia-continuacao, 9.0, test-engineer e revisor-geral, 2ª) **`e2e/support/professor/tutor.ts`, `conferirAPerguntaSemResposta`:** `getByText(/^1 de \d+$/).last()` acha o último "1 de N" da lista, e não o da linha do aluno semeado; prender o freio à linha que tem a frase (`getByRole('row').filter({ hasText: … })`). O risco é vermelho falso, nunca verde falso, e o `a3-a4` tem um só aluno com uso; junto da próxima tarefa que tocar o helper
- [ ] (reengenharia-continuacao, 9.0, privacy-guardian, conformidade-reviewer e frontend-reviewer, 2ª) **A foto do celular não alcança o cartão do aluno dentro do painel "O que o Tutor viu":** a captura de `tools/vitrine/foto.ts` é da página inteira e não rola o painel por dentro. Melhoria da ferramenta de foto (rolar o painel até um texto). A linha a 360 px segue provada pelo e2e `conferirAPerguntaSemResposta`. E, na mesma passada de tela do painel, conferir o contraste do cinza de `text-sutil` na linha "N perguntas que o Tutor não respondeu hoje"

## Da correção 2026-11-16-varredura-do-main-worker (a varredura do `main-worker` e a duração da linha estimada), fora dela

- [ ] (correção `2026-11-16-varredura-do-main-worker`, revisor-geral, privacy-guardian, conformidade-reviewer, infra-guardian e test-engineer, 1ª, 16/11/2026) **`expurgo-da-escola.int.test.ts` não apaga o que semeia:** deixa
      no banco uma `rodando` de 2025 e cerca de 2.700 `pendente` antigas, e o teste da 6.0 (`ia.int.test.ts` › "varredura do main-worker") passa a depender da ordem dos arquivos e do lote da volta (200 × 5).
      Casa: o expurgo apagar o que semeia (`apps/worker/test`, tarefa própria), ou o teste da 6.0 varrer até esgotar o que sobrou.
- [ ] (correção `2026-11-16-varredura-do-main-worker`, revisor-geral, privacy-guardian, conformidade-reviewer, infra-guardian e test-engineer, 1ª, 16/11/2026) **O aviso `ia.execucao.varredura_falhou` não diz qual
      execução travou o lote:** incluir o `execucaoId` (UUID, nunca conteúdo) em `varredura-de-execucoes.ts`. Muda o log da varredura.
- [ ] (correção `2026-11-16-varredura-do-main-worker`, infra-guardian e test-engineer, 1ª, 16/11/2026) **Isolar a falha por linha na varredura:** `try` próprio para `#encerrarRodandas` e `#encerrarPendentes` e,
      se o lote falhar, encerrar linha a linha, para uma linha ruim não segurar as outras. Tarefa futura em `varredura-de-execucoes.ts`; muda o comportamento da varredura.
- [ ] (correção `2026-11-16-varredura-do-main-worker`, infra-guardian, 1ª, 16/11/2026) **Métrica de falha da varredura, alerta para falha em voltas seguidas e o parágrafo em `docs/runbook.md`:** hoje a varredura que
      falha só deixa um aviso no log. Tarefa futura; muda o contrato de observabilidade e toca o runbook (regra 80, item 10).

## Da correção 2026-11-16-varredura-da-pendente-na-esteira (o caso da `pendente` de `execucao-interrompida.int.test.ts`), fora dela

- [ ] (correção `2026-11-16-varredura-da-pendente-na-esteira`, revisor-geral, privacy-guardian e infra-guardian, 1ª, 16/11/2026) **Fonte única para o predicado de "o que a varredura encerraria":** `sobrasParaVarrer`, em
      `apps/api/src/ia/execucao-interrompida.int.test.ts`, copia em SQL as condições de `encerrarRodandasVelhas` e `encerrarPendentesSemJob` (`execucao.repository.ts`). Uma constante ou um método do repository evitaria a cópia; muda código de produção.
- [ ] (correção `2026-11-16-varredura-da-pendente-na-esteira`, infra-guardian, 1ª, 16/11/2026) **Os arquivos de integração apagarem o que semeiam** (`apps/worker/test/expurgo-da-escola.int.test.ts` e outros): deixam milhares de `pendente`
      sem job no banco, e a correção só protege o `execucao-interrompida.int.test.ts` (o `esvaziarAsSobras`). Tarefa que tocar esses arquivos.
- [ ] (correção `2026-11-16-varredura-da-pendente-na-esteira`, test-engineer, 1ª, 16/11/2026) **`esvaziarAsSobras` e os projetos `integracao` e `infra` no mesmo banco:** se a esteira passar a juntá-los, o auxiliar pode encerrar a `pendente`
      de um arquivo de infra. Hoje roda um arquivo por vez (`fileParallelism: false`), e a premissa está no comentário do auxiliar.
- [ ] (reengenharia-continuacao, 10.0, tenancy-guardian, 1ª, 16/11/2026) **O balde geral de tokens é de todas as escolas** (de propósito, `docs/infra.md` "Tokens por minuto"): uma escola com muita carga pode fazer o Tutor de outra terminar `IA_INDISPONIVEL`
      depois de 8 s. Avaliar uma parte por escola quando o piloto tiver mais de uma escola de carga real. **O balde da reserva é igual** (chave `provedor:modelo`, `chaveDoBalde`, desde a 7.0 da reserva-e-avaliacao, `tenancy-guardian`, 22/11/2026): uma escola pode esgotá-lo e deixar as outras em `sem_vaga` com o principal fora. Os dois se tratam juntos, e o caso das duas execuções simultâneas com `escolaId` diferentes (item da 4.0, abaixo) entra no mesmo trabalho. Disponibilidade, não vazamento: nenhum dado cruza.
- [ ] (reengenharia-continuacao, 10.0, llm-integrator, 1ª, 16/11/2026) **`custo_micros` por chamada ainda não é calculado:** `PRECO_DOS_MODELOS` só barra a subida do modelo menor sem preço. O cálculo entra com o preço do modelo real, na D37.
- [ ] (reengenharia-continuacao, 10.0, conformidade-reviewer, 1ª, 16/11/2026) **As AIAs `docs/aia/correcao-de-objetiva.md`, `docs/aia/sinais-e-alertas.md` e `docs/aia/adaptacao.md` não falam do modelo menor,** e `relatorio_da_correcao`,
      `resumo_do_analista` e `adaptar_atividade` podem descer a ele. Quem pôr o modelo real com a D37 atualiza as três (regra 70, item 6a).
- [ ] (reengenharia-continuacao, 10.0, conformidade-reviewer, 1ª, 16/11/2026) **A coordenação pode querer ver, na tela de auditoria, qual modelo produziu cada entrega** (para a D37; não é exigência da regra 70).
- [ ] (reengenharia-continuacao, 10.0, conformidade-reviewer, 1ª, 16/11/2026) **Trocar a lista de exclusão do modelo menor (`TAREFAS_SEM_MODELO_MENOR`) por lista de permissão, ou campo obrigatório no `defineTask`:** hoje uma tarefa nova
      desce ao menor por padrão. Muda o contrato do `defineTask`.
- [ ] (reengenharia-continuacao, 10.0, revisor-geral e conformidade-reviewer, 1ª, 16/11/2026) **Tornar `fila` obrigatória no comando,** em vez de `pedido.fila ?? 'normal'` no gateway. Muda o contrato do comando.
- [ ] (reengenharia-continuacao, 10.0, infra-guardian, 1ª, 16/11/2026) **Devolver a saída de reserva (`reservaQuandoInvalida`) quando a 2ª tentativa fica sem vaga:** hoje termina `IA_INDISPONIVEL` mesmo havendo reserva. Muda comportamento.
- [ ] (reengenharia-continuacao, 10.0, infra-guardian, 1ª, 16/11/2026) **Guarda em `tools/guardas/alerta-tem-runbook.test.ts`** que confira que toda variável citada nos parágrafos dos alertas novos existe no `.env.example` (o runbook citava `LLM_API_KEY` e `LLM_PRAZO_*_MS`, que não existem; corrigido à mão na 10.0). Opcional.
- [ ] (reengenharia-continuacao, 10.0, test-engineer, 1ª, 16/11/2026) **O caso do Redis que cai com o cliente ainda `ready`** (o comando falha), além do cliente não pronto, que é o que `token-limiter.test.ts` e o `.int` provam.
- [ ] (reengenharia-continuacao, 10.0, test-engineer, 1ª, 16/11/2026) **A repetição que muda de modelo grava só o último em `gasto.modelo`, e o custo mistura os dois:** o `custo_micros` por chamada (item acima) precisa de um registro por chamada, na D37.

## Da correção 2026-11-16-e2e-enviar-material-no-celular (o resumo do material que empurra o "Enviar material"), fora dela

- [ ] (correção `2026-11-16-e2e-enviar-material-no-celular`, frontend-reviewer, revisor-geral, test-engineer, infra-guardian, 1ª, 16/11/2026) **O resumo do material ainda empurra o "Enviar material" no celular
      na escola com material (a tabela chega com altura diferente do "Carregando o resumo…") e quando a releitura falha (`ErroDoResumo`):** pôr o resumo depois da lista, ou reservar a altura. Muda a
      ordem da tela. O caso novo de `e2e/material-resumo.spec.ts` serve de modelo (segurar o resumo com material, medir o `y` do botão, soltar).

## Da tarefa 11.0 da reengenharia-continuacao (a carga da manhã), fora dela

- [ ] (reengenharia-continuacao, 11.0, infra-guardian, da 6.0, 16/11/2026) **Cenário de carga da `pendente` sem job:** quem semear uma execução `pendente` sem job vivo vê a varredura do `main-worker` encerrá-la com
      `EXECUCAO_INTERROMPIDA` em até 60 s. Não entrou na `FASE=sala`: a execução semeada é uma interrompida a mais que o teto lido antes do `kill -9` (as `rodando`) não prevê, e reprovaria a fase por algo que ela
      não prova. Entra numa fase própria do `carga.ts`, ou fica no teste de integração da 6.0 (`execucao-interrompida.int.test.ts`), que já a prova com o relógio.
- [ ] (reengenharia-continuacao, 11.0, infra-guardian, 16/11/2026) **Métrica de espera por conexão do pool do banco:** o relatório da carga da manhã só tem o "em uso" (`db_pool_em_uso`, pico 11 de 20 por réplica); a regra 80 (item 5)
      e o `docs/infra.md` pedem a espera por conexão. `observeDatabasePool` (`packages/core/src/telemetry/metrics.ts`) leria `pool.waitingCount` e o exporia como mais um gauge. Muda a telemetria de todo processo que a chama.
- [ ] (reengenharia-continuacao, 11.0, infra-guardian, 16/11/2026) **Repetir a carga da manhã com a máquina calma** (`docs/runbook.md`, "Quando a carga vale como registro": load de 1 minuto abaixo de ~2 e nenhuma outra pilha de pé). A corrida de
      16/11/2026 foi com o load de 3 a 5 e as pilhas de teste de outros andares de pé; passou com folga (espera p95 até 237 ms contra 2 s e 10 s), e por isso o número vale como conservador, mas não como registro do runbook. Repetir também com o `npm run carga` completo, para ver a fase `carga` com o `LLM_TOKENS_POR_MINUTO` de 1.950.000.
- [ ] (reengenharia-continuacao, 11.0, llm-integrator, 16/11/2026) **Escolher o contratado de produção entre os dois pisos (2,5 e 3,7 milhões de tokens por minuto, `docs/infra.md` 5.4) com a medição de uma escola real (D37):** a carga só prova o desenho
      com 3.000 + 250 por chamada; o `LLM_TOKENS_POR_MINUTO` de `infra/carga.env` (1,95 milhão) é da carga, nunca de produção.
- [ ] (reengenharia-continuacao, 11.0, llm-integrator, 16/11/2026) **Custo em reais por professor:** o relatório diz ~9 a 10 mil tokens por minuto de uso no pico (2,5 pedidos por minuto, adaptador falso, `custo_micros` 0). O custo sai do preço do modelo real (`PRECO_DOS_MODELOS`), que entra com a D37. **É unidade de custo agregada (por escola ou por turma), e nunca indicador por professor:** esbarraria na regra 70, itens 8 e 9, e na D45.
- [ ] (reengenharia-continuacao, 11.0, infra-guardian, rodada 1, item 1, 16/11/2026) **Variável nova no `.env` da VPS antes do pouso na `main`:** `IA_LATENCIA_FALSA_MS_PADRAO=0`, `IA_TOKENS_FALSOS_ENTRADA=0` e `IA_TOKENS_FALSOS_SAIDA=0`
      (o compose as lê com `:?` nos dois `worker-ia`; sem elas o deploy pela `main` para na interpolação). O parágrafo está em `docs/runbook.md`, "Variável nova no ambiente de produção (adaptador falso, 11.0)".
- [ ] (reengenharia-continuacao, 11.0, revisor-geral, rodada 1, item 11, 16/11/2026) **O falso `stalled` das duas filas não está no relatório da carga** (o `onda-3a.md`, "Latência e carga (47.0)", o pede, para detectar
      reentrega duplicada sob carga): ler o contador de jobs `stalled` do BullMQ (`bull_*_stalled` ou o evento `stalled` do worker) na janela da `FASE=sala`, e pô-lo ao lado do `kill -9`. Hoje só o `EXECUCAO_INTERROMPIDA` e as `falhas_fora_do_kill` indicam reentrega.
- [ ] (reengenharia-continuacao, 11.0, llm-integrator, 1ª, 16/11/2026) **`llm-config.ts`:** o `superRefine` recusar `IA_TOKENS_FALSOS_*` e `IA_LATENCIA_FALSA_MS_PADRAO` quando `IA_ADAPTADOR` não for `falso`. Muda a validação de configuração; hoje é inofensivo, porque só o falso as lê e ele é vedado em produção. **A recusa precisa aceitar o `0`** (o runbook manda pôr as três em `0` na VPS, `docs/runbook.md` "Variável nova no ambiente de produção (adaptador falso, 11.0)"), ou o runbook muda junto: senão o deploy para outra vez (privacy-guardian, 2ª).
- [ ] (reengenharia-continuacao, 11.0, privacy-guardian, 1ª, 16/11/2026) **O `tokens.json` da sala fica em pasta 0777 e arquivo 0644:** apagar a pasta no `finally` de `executarASala`. Comportamento da carga: o compose é descartável e só roda na máquina de desenvolvimento.
- [ ] (reengenharia-continuacao, 11.0, infra-guardian, 1ª, 16/11/2026) **O teto do `kill -9` soma as `rodando` das duas réplicas:** separar por réplica (a leitura do banco não diz qual réplica tem a execução). A divergência já está no `11_task.md`; contar por réplica muda o contrato da leitura.
- [ ] (reengenharia-continuacao, 11.0, infra-guardian, 1ª, 16/11/2026) **O serviço `api` do compose recebe `IA_LATENCIA_FALSA_MS` mas não as três variáveis novas:** tirar a latência da `api` ou passar as três. Decisão sobre o que a API monta do gateway; mexe no compose e no `.env` de produção.
- [ ] (reengenharia-continuacao, 11.0, revisor-geral, 1ª, 16/11/2026) **`balde_nao_recusou` passa quando o Prometheus não responde (`undefined`):** reprovar o "não lido", ou dizer no documento que o critério fica de fora. Muda o veredito da fase; a corrida de 16/11 leu o número (93).
- [ ] (reengenharia-continuacao, 11.0, revisor-geral, 1ª, 16/11/2026) **Julgar o limite das interrompidas pelo maior entre o contador do k6 e a leitura do banco:** muda o critério `interrompidas_acima_do_teto`; a leitura do banco aparece no relatório.
- [ ] (reengenharia-continuacao, 11.0, revisor-geral, 1ª, 16/11/2026) **Levar a fase `sala` de `infra/scripts/carga.ts` para um módulo próprio, com a montagem compartilhada** (~500 linhas): refatoração fora do escopo da 11.0.
- [ ] (reengenharia-continuacao, 11.0, test-engineer, 1ª, 16/11/2026) **Teste de estrutura para `fecharExecucaoDaSala` e para a checagem de alunos e professoras por escola de `infra/k6/justica-entre-escolas.js`:** o k6 não tem teste de unidade hoje; o lado do banco passa a ser coberto pela ordem 1.
- [ ] (reengenharia-continuacao, 11.0, test-engineer, 1ª, 16/11/2026) **`--so` e `soABase` de `carga.ts` sem teste:** extrair `faseDoArgumento` do `main` do script.
- [ ] (reengenharia-continuacao, 11.0, infra-guardian, 2ª, 16/11/2026) **O deploy pela `main` compararia o `.env` da VPS com as chaves `:?` do `infra/compose.yml` antes do `up`:** hoje, esquecido o passo do `.env` (as três variáveis do falso, o `LLM_TOKENS_POR_MINUTO`, as vagas), o deploy para na interpolação. Mudança do deploy (D31), com esteira própria.
- [ ] (reengenharia-continuacao, 11.0, revisor-geral e test-engineer, 2ª, 16/11/2026) **`llm-gateway.test.ts`, caso "as opções do adaptador falso … não chegam a ele":** tirar o `expect(performance.now() - inicio).toBeLessThan(1_500)`, que mede o relógio da máquina; o prazo da configuração (`IA_TEMPO_ESGOTADO`) e o `origem: 'openai_compat'` com os tokens 1.234 e 56 já provam a ausência da espera de 60 s. Mexer no arquivo caduca as aprovações de teste.
- [ ] (reengenharia-continuacao, 11.0, revisor-geral, 2ª, 16/11/2026) **`carga-da-manha.int.test.ts`, `inserirJob` e `execucaoDaEscola`:** o `clock_timestamp()` é avaliado mais de uma vez na instrução; calcular `criadoEm` uma vez. O `Math.round` do teste absorve a diferença: é limpeza de teste.
- [ ] (reengenharia-continuacao, 11.0, test-engineer, 2ª, 16/11/2026) **Isenção de `lerASala` no `11_task.md`** (autoconferência, ao lado de `executarASala`, `amostrarASala` e `telemetriaDaSala`): escrever que ela só liga as peças e que a corrida de 16/11 é a prova dela.
- [ ] (reengenharia-continuacao, 11.0, test-engineer, 2ª, 16/11/2026) **Bloco de mutação da linha `saidaEsperada` de `julgarSoABase` (`carga.ts`),** igual aos de `julgarSala`: os casos de 107 e de zero com um cruzado já derrubam as duas mutações; falta só o bloco no documento.
- [ ] (reengenharia-continuacao, 11.0, test-engineer, 2ª, 16/11/2026) **Bloco que troque o `rows.find(...)` por `rows[indice]` em `medirEscolasDaSala`:** cobertura extra de função que o diff da rodada não alterou.
- [ ] (reengenharia-continuacao, correção 2026-11-17-prazo-do-pedido-na-virada-do-dia, test-engineer, 1ª, 17/11/2026) **`prazoNaTela` aceita `N` e `N-1` dias sempre, e a tela lida no dia certo passaria com a contagem errada em um dia:** ler o dia também depois da asserção e aceitar a leitura do dia seguinte só quando o dia de fato mudou. Muda o desenho do ajudante e dos casos (duas leituras do relógio por asserção); a contagem exata da tela já é provada pela unidade `textos-do-pedido.test.ts`.
- [ ] (reengenharia-continuacao, correção 2026-11-17-prazo-do-pedido-na-virada-do-dia, revisor-geral e test-engineer, 2ª, 17/11/2026) **`diaDeHojeNoBanco` (`e2e/support/seed.ts`) devolve `''` se a consulta não trouxer linha:** lançar o erro ali mesmo, como faz `unicoPedidoNoBanco`. É só robustez (a consulta sempre devolve uma linha); mexer no arquivo caduca as aprovações.
- [ ] (reengenharia-continuacao, correção 2026-11-17-prazo-do-pedido-na-virada-do-dia, test-engineer e revisor-geral, 2ª, 17/11/2026) **Outros pontos dos e2e leem o dia pelo `hoje()` do Node, com a mesma corrida da meia-noite, fora do prazo do pedido:** o dia no diálogo (`e2e/pedidos-do-titular.spec.ts:99`), o `max` e o preenchimento da data (`:154`, `:168`, `:201`) e o nome do arquivo baixado (`e2e/pedido-do-titular.spec.ts:694`, `:701`). Tratar no mesmo molde se algum falhar na esteira. Premissa a lembrar: a tela conta pelo relógio do navegador e o dia da semeadura vem do relógio do banco, e só valem juntos enquanto os dois rodam na mesma máquina.

## Do fechamento da reengenharia-continuacao (X6), fora dela

Menores da validação (`tasks/prd-reengenharia-continuacao/validacao.md`, rodadas 1 e 2, seção 4) e pendências do `estado.md`, anotados pelo
Orquestrador em 17/11/2026; não seguram o pouso (D79).

- [ ] (X6, validação r1, m1) **A pergunta sem resposta, depois de recarregar, fica sem aviso na tela do Tutor** (`apps/web/src/areas/aluno/Tutor.tsx:153,243`,
      `pendenteNoTutor` lê o ciclo da sessão): o "Tentar de novo" só existe na sessão que enviou. Anterior à X6, que torna a falha mais frequente (corte
      de 20 s, teto, D62). Sugestão: `GET /v1/tutor/conversa` dizer, por pergunta, que terminou sem resposta (o `#semResposta` da 9.0) e a tela mostrar o
      aviso calmo com "Perguntar de novo" (dono: a spec que tocar a tela do Tutor, F9)
- [ ] (X6, validação r1) **O "nenhum job" do Tutor desligado na escola (D84) e fora da política da turma (D19)** não tem conferência: as duas coisas não
      existem na API (`techspec.md` §5 "Como a 5.0 ficou" (7), `cenarios.md` §2) (dono: quem criar essas conferências, F9 e a fatia do piloto)
- [x] *(feito na retro da X6, 17/11/2026: nota "Revisto na retro" na autoconferência 4 do `8_task.md`)* (X6, validação r1, m2) **`8_task.md`, Autoconferência 4:** cita como controle casos da prontidão da API que saíram com a decisão A; a linha "recusa
      por campo" cita um caso de `soberania.test.ts` com nome antigo; o bloco de mutação de `app.module.ts` prova uma ausência. Só documento (dono: Arquiteto, na retro)
- [x] *(feito na retro da X6, 17/11/2026: anotação no fim da D77, M6)* (X6, validação r1, m3) **A D77, item 5 (`docs/decisoes.md:1120-1121`), ainda trata a execução de IA no processo da API como dívida aberta;** a X6 a
      pagou na 5.0 (a extração de PDF foi da F4). Anotar na D77 (dono: Arquiteto, na retro). O item "Execução de IA e extração de PDF por fila" deste
      arquivo foi fechado no mesmo fechamento
- [ ] (X6, validação r1, m4) **Repetir a corrida de carga da manhã com a máquina calma** (`11_task.md`, "A corrida": a de 16/11 rodou com load 2,9 a 5,1 e
      outras pilhas de pé; passou com folga de duas ordens de grandeza). Roteiro em `docs/runbook.md`, "Rodar a carga da manhã" (dono: Joaquim, antes do piloto)
- [x] *(feito no fechamento, 17/11/2026: "implementada em 17/11/2026")* (X6, validação r1, m5) **`techspec.md` ainda dizia "Status: rascunho"**; conferir na retro se
      o histórico de revisões da linha de status ficou completo (dono: Arquiteto)
- [ ] (X6, triagem da 4.0, m6) **O Analista devolve os agregados inteiros na saída e tem só 6.000 tokens de saída:** com modelo real, entrada válida acima de
      ~4 mil tokens já falha com `IA_SAIDA_INVALIDA`. Reduzir o schema corta o resumo da coordenação: decisão de produto junto da U03-12 (D32, `/descobrir`),
      fora da X6 (dono: Joaquim)
- [ ] (X6, m6) **Antes do primeiro deploy da X6, no `.env` da VPS:** `VAGAS_ESCOLA_FERRAMENTA=4`, `IA_LATENCIA_FALSA_MS_PADRAO=0`, `IA_TOKENS_FALSOS_ENTRADA=0`
      e `IA_TOKENS_FALSOS_SAIDA=0` (sem as três últimas o deploy para na interpolação do compose; a primeira o runbook já diz). A 5.0 só vai para produção
      com a 10.0 (teto global `IA_EXECUCOES_TOTAL`); pousam juntas, na mesma spec (dono: Joaquim)
- [x] *(feito na retro da X6, 17/11/2026: `criar-tasks/SKILL.md`, M5)* (X6, validação r1, m7) **Critério de pronto que nomeia uma tarefa precisa de uma linha no documento dela:** o `tasks.md` pedia que a 7.0 e a 9.0
      conferissem o roteiro da demonstração, e nenhum dos dois `N_task.md` o cita (o Validador conferiu: 2 de 2 verdes) (dono: Arquiteto, na retro, D86)
- [ ] (X6, correção `2026-11-16-reserva-no-mesmo-milissegundo`, validação r2, m8a) **Blocos de mutação para `devolver`, `concluirLink` e `devolverLink`**
      (`packages/core/src/email/envio.repository.ts:100,133,144`), além do de `concluir` (dono: a próxima tarefa que tocar `envio.repository.ts`, com test-engineer)
- [ ] (X6, correção `2026-11-16-reserva-no-mesmo-milissegundo`, validação r2, m8b) **`toBeGreaterThan(marcaDaPrimeira)` já não prova nada sozinho**
      (`apps/worker/test/enviar-email.int.test.ts:337`, `enviar-email-da-conta.int.test.ts:303`): com a marca da primeira 3 min antes, passa sempre; quem
      prova a regra são o `concluir`/`devolver` → `false` e a linha com `reservadoEm`. Um comentário que diga isso, ou tirar a asserção (dono: Implementador,
      com test-engineer, na próxima tarefa que tocar esses arquivos)
- [x] *(respondida na retro da X6, 17/11/2026: sem proposta; o censo mede o caso inteiro, com a nova tentativa, porque é o prazo do caso que estoura; em `eac0008` o `:218` ficou abaixo de dois terços)* (X6, correção `2026-11-16-censo-e2e-entrar-na-escola`, validação r2, m8c) **O `e2e/entrar-na-escola.spec.ts:218` a 17,8 s, perto dos 20 s do censo,** e
      se a nova tentativa do `gotoComNovaTentativa` deve contar no censo (dono: Arquiteto, retro da X6).
      Na esteira 44014485754 (`eac0008`, fechamento) o `:94` saiu da lista do censo e o `:218` ficou abaixo de dois terços
- [x] *(aceita na retro da X6, 17/11/2026: vira a M7 da retro da X6, abaixo, junto da M4 da F4)* (X6, correção `2026-11-16-teto-do-verificar-na-esteira`) **Anotação "unidade perto do teto" no resumo de `tools/ci/unidade.ts`,** no molde da do
      `tools/ci/e2e.ts` (o limite de 7 min por fatia só existe em comentário e no runbook), e **a guarda "o `/N` do nome do job é o tamanho da matriz"**,
      hoje só no teste da unidade (`tools/ci/esteira.test.ts:385`), juntada ou estendida à infra e ao e2e (dono: Arquiteto, retro da X6)
- [ ] (X6, correção `2026-11-16-teto-do-verificar-na-esteira`) **`tools/processo/harness/npx-sem-instalar.test.ts` intermitente** (saída do `npx` vazia, duas
      vezes numa fatia da unidade, verde isolado e no portão): `/corrigir` próprio se voltar a aparecer na esteira (dono: Orquestrador)
- [ ] (X6, correção `2026-11-16-teto-do-verificar-na-esteira`) **As estimativas de tempo do comentário do `ci.yml`** ("uns 5 min", "200 a 290 s" por fatia)
      trocadas pela medida da esteira.
      Medida na esteira 44014485754: as duas fatias levaram 245 s e 257 s de job, dentro dos 200 a 290 s do comentário; trocar a estimativa pela medida (dono: Orquestrador)
- [ ] (X6, censo do e2e do fechamento, execução 44014485754, `eac0008`, 17/11/2026, dívida da develop) **Onze casos acima de dois terços do prazo, nenhum acima de
      90%:** `alocacao.spec.ts:85` (73,7 e 69,8 s de 90, o mais perto: 82%), `escola-e-vinculos.spec.ts:211` (24,5 s de 30, nos dois projetos) e `:271` (21,0 e
      20,4 s), `operacao.spec.ts:125` (63,7 s de 90) e `:45` (20,5 s), `titulo-da-tela.spec.ts:138` (20,4 s), `pedidos-do-titular.spec.ts:338` (20,2 s) e
      `estrutura.spec.ts:585` (20,1 s). O `pedidos-do-titular.spec.ts` foi tocado pela correção `2026-11-17-prazo-do-pedido-na-virada-do-dia` só nos imports e
      nos casos do prazo (linhas 643 a 761), sem mudar o `:338`, que já estava no censo antes dela (20,0 s na execução 43989706048): fica como dívida, como o
      rename da X8. Encurtar ou dividir quando o arquivo for tocado (dono: Implementador)
- [ ] (classificacao-bncc, 4.0, privacy-guardian, 1ª, 17/11/2026) **Registrar em `docs/lgpd.md`, na linha de `consumo_ia`, que `classificar_secoes` guarda só ids e versão do prompt** (`entradaParaORegistro`), sem título nem texto de página; o comportamento está provado em `apps/api/src/material/classificacao.int.test.ts` › caminho feliz (dono: a tarefa 9.0, que já toca `docs/lgpd.md`)
- [ ] (classificacao-bncc, 4.0, infra-guardian, 1ª, 17/11/2026) **Separar o `VALIDATE` da `0063_resultado_da_classificacao.sql` em migration própria antes do piloto**, como a `0058` e a `0062` (a entrada "`VALIDATE` do check fora da transação da migration", reengenharia-continuacao 3.0, trata o mesmo assunto): o `NOT VALID` e o `VALIDATE` na mesma migration seguram a tabela `execucao_agente` durante a validação (dono: Implementador, antes do piloto)
- [ ] (classificacao-bncc, 4.0, infra-guardian, 1ª, 17/11/2026) **Pergunta de D14 ao `llm-integrator` na validação:** as linhas `falhou` de `consumo_ia` da chamada que saiu e falhou (e a estimada da execução interrompida) somam ao orçamento da escola? É comportamento do gateway, que a 4.0 não muda (dono: llm-integrator, na validação da funcionalidade)
- [ ] (classificacao-bncc, 4.0, tenancy-guardian, 2ª, 17/11/2026) **Um teste do comando, pelo worker, que prove a recusa da seção de outra escola na resposta do modelo** (nada gravado na A, nada tocado na B): hoje só está provado no repository (`gravarClassificacao` › "ignora, sem quebrar, a da seção da B que veio junto") (dono: a tarefa 7.0 da classificacao-bncc, no 7.3, que muda o `concluir` do comando com o `for update` na seção; a 5.0 não o tocou)
- [ ] (classificacao-bncc, correção 2026-11-17-esteira-vermelha-desde-a-3-0, frontend-reviewer, 1ª, 17/11/2026) **No celular, o nome da escola no cabeçalho aparece cortado ("Colé…")**, visto pelo `frontend-reviewer` nas fotos da rodada. Anterior à correção, que não toca `apps/web`: conferir nos 360 px se o nome quebra em duas linhas ou ganha o espaço (dono: a decidir pelo Orquestrador)
- [ ] (classificacao-bncc, correção 2026-11-17-metricas-com-escola-da-4-0, infra-guardian, revisor-geral, test-engineer e tenancy-guardian, 1ª, 17/11/2026) **Teste de unidade que compare `METRICS_WITH_ESCOLA` com a lista esperada de `infra/test/metricas.int.test.ts` (ou monte uma a partir da outra)**, para o portão local pegar a próxima métrica com escola que hoje só a esteira (o compose de infra) pega, uma tarefa depois. Muda como a lista é guardada; vai também para a retro da funcionalidade (dono: Arquiteto). Em separado: o cenário do compose não roda a classificação, então a métrica nova não aparece no Prometheus do teste; disparar um job de classificação ali quando uma tarefa tocar o cenário (dono: Implementador)
- [x] (classificacao-bncc, 5.0, Implementador, 18/11/2026) **Refazer o `EXPLAIN (ANALYZE)` da cobertura e do join da busca com a consulta de verdade, no volume das 300 apostilas** (7.500 seções): a 5.0 mediu a forma que a Tech Spec dá, sobre os índices de `secao_do_material` e `habilidade_da_secao`, porque a busca com as habilidades (10.1) e a cobertura (13.1) ainda não existem; `infra/scripts/carga-classificacao.ts` (`medirOsPlanos`) é o lugar, e o teto é 200 ms (`TETO_DO_PLANO_MS`). Dono: a tarefa 10.0 para a busca e a 13.0 para a cobertura. **Feito:** a 10.0 mediu o join da busca em `geracao-pela-secao.int.test.ts`, e a 13.0 mediu a consulta da cobertura (a de verdade, pelo `.toSQL()` do repository, com 300 apostilas e 7.500 seções) em `apps/api/test/cobertura.int.test.ts` › o plano da consulta; a `carga-classificacao.ts` mantém a forma antiga, que só serve ao cenário da carga
- [ ] (classificacao-bncc, 5.0, infra-guardian, 1ª, 18/11/2026) **Refazer a fase do Tutor da B da carga da classificação com o falso por perfil e a 90 turnos por minuto:** a 5.0 mediu o Tutor da B a 30 turnos por minuto (60 alunos, `TURNOS_DA_B_POR_2S=1`), porque o adaptador falso dá a todo turno os ~31 mil tokens da classificação e 90 turnos de 31 mil passam do balde interativo; o pior caso do horário de aula (o cenário da ingestão usa 90, `infra/k6/ingestao.js`) segue sem medida com o lote andando. Dar ao falso os tokens por perfil (~3 mil no Tutor, 31 mil no lote) e rodar `npm run carga:classificacao` a 90 (dono: a tarefa que tocar o adaptador falso ou o cenário, ou a Validação da classificacao-bncc)
- [ ] (classificacao-bncc, 5.0, infra-guardian, 1ª, 18/11/2026) **O limite da noite recomeça do zero na retentativa do job da escola:** `execucoesTotal` (`apps/worker/src/processors/agendar-classificacao.ts`) é local ao job, e uma falha no meio do laço, com nova tentativa, pode levar a escola a ~5.000 execuções numa noite (5 tentativas de 1.000). Contar o que já foi criado desde o fecho da janela, em `execucao_agente`, antes de calcular o `maximoDeExecucoes`, com teste e bloco próprios. Antes do piloto, porque é o teto de custo da noite (dono: Implementador, a tarefa que tocar o agendamento)
- [ ] (classificacao-bncc, 5.0, revisor-geral, 1ª, 18/11/2026) **Menos execuções parciais por recorte no onboarding:** `proximasSecoes` ordena pelo id da seção e `agendar` agrupa por recorte só dentro do lote de 500, de modo que cada lote deixa uma execução parcial por recorte (630 execuções para 300 apostilas, e não 625). Ordenar por material ou recorte antes do id reduz as extras: é custo, não bug, e muda a ordem da leitura e o número de execuções dos cenários. A carga das 300 apostilas (`npm run carga:classificacao`) é a medida de partida (dono: Implementador, a tarefa que tocar a leitura)
- [ ] (classificacao-bncc, 5.0, conformidade-reviewer, 1ª, 18/11/2026) **Um caso de auditoria ou de governança que prove "o que a IA gerou, quem aprovou e quando" para uma seção agendada pela rotina, sem `solicitada_por`:** a execução da rotina das 19h não tem pessoa que solicitou, e o teste de auditoria não a cobre (arquivo que a 5.0 não toca). Dono: a tarefa que tocar `packages/core/src/auditoria/auditoria.int.test.ts` ou `apps/api/src/governanca/governanca.int.test.ts`
- [ ] (classificacao-bncc, 5.0, infra-guardian, tenancy-guardian e test-engineer, 2ª, 18/11/2026) **Fixar o relógio do caso da janela própria de `infra/test/alerta-de-classificacao-atrasada.int.test.ts`:** a noite sai de `new Date()` e o worker do compose mede minutos depois, de modo que o caso só distingue a janela da escola da padrão entre 5h e 7h de um dia letivo. A prova que não depende da hora é `apps/worker/test/classificacao-agendada.int.test.ts` › "a janela é a da escola"; fixar o relógio quando alguém tocar esse cenário (dono: Implementador, a tarefa que tocar o teste)
- [ ] (classificacao-bncc, 5.0, revisor-geral, 2ª, 18/11/2026) **Registrar a 0064 em `docs/infra.md` e acertar um ponto em `cenarios.md`:** a divergência da 0064 no `5_task.md` cita `docs/infra.md`, que não menciona a migration nem `execucao_agente_classificacao_idx` (registrar o índice no trecho da classificação, ou tirar a referência); e em `tasks/prd-classificacao-bncc/cenarios.md:183` falta o ponto entre "tirar cada termo do `where`" e "O índice parcial…" (pontuação, sem efeito). Dono: quem tocar `docs/infra.md` na próxima tarefa; o Orquestrador confere antes do pouso
- [ ] (classificacao-bncc, 5.0, test-engineer, 2ª, 18/11/2026) **O caso do `statement_timeout` cobre um lote só:** em `apps/api/src/material/agendamento.int.test.ts` › "cada lote corre com o `statement_timeout` de 20 s", usar `lote: 1` com 2 seções e guardar o valor das duas chamadas do enfileirador. Reforço de teste, sem mudar comportamento (dono: Implementador, a tarefa que tocar o agendamento)
- [ ] (correção 2026-11-18-integracao-vermelha-da-5-0, test-engineer, 1ª, 18/11/2026) **O nome do caso em `apps/api/test/material-edicao.int.test.ts` ("a anterior só com habilidade de `origem: ia` (sem correção) não herda nada: a seção da edição vai à classificação") promete mais do que prova:** o `esperarExtracao` do fixture não enfileira o job da classificação. Trocar o nome ou acrescentar a asserção da execução criada para a seção (dono: Implementador, na próxima tarefa que tocar `material-edicao.int.test.ts`)
- [ ] (classificacao-bncc, 6.0, infra-guardian, 1ª, 18/11/2026) **Registrar no runbook que API e worker sobem juntos, fora do horário letivo:** o job `material.agendar-classificacao` com `materialId` ou `disciplinaId` nos dados, lido por um worker antigo, vira `DADOS_INVALIDOS` sem nova tentativa. `docs/runbook.md` não era arquivo da 6.0; a regra 80, item 9, já manda o deploy fora do horário letivo.
- [ ] (classificacao-bncc, 6.0, privacy-guardian, 1ª, 18/11/2026) **Registrar em `docs/lgpd.md`, na linha do código BNCC por seção (`habilidade_da_secao`), que a mudança de recorte apaga o código da IA:** não é dado pessoal nem bloqueia; `docs/lgpd.md` não era arquivo da 6.0. Levar junto o parágrafo da Tech Spec §8 (6.0): o histórico de uma classificação descartada sem aprovação não fica guardado.
- [ ] (classificacao-bncc, 6.0, test-engineer, 1ª, 18/11/2026) **Dois jobs de recorte do mesmo material em paralelo (lote com 2 vagas por escola, entrega ao menos uma vez, D49):** conferir uma execução viva por seção ao fim, e que nenhuma execução órfã chegue a consumir token, em `apps/api/src/material/recorte.int.test.ts`.
- [ ] (classificacao-bncc, 6.0, test-engineer, 1ª, 18/11/2026) **`PATCH` de séries num material `processando` ou já excluído:** caso que mostre o que o job faz (limpa e não agenda), em `apps/api/src/material/recorte.int.test.ts`.
- [ ] (classificacao-bncc, 6.0, revisor-geral e test-engineer, 2ª, 18/11/2026) **O helper `escritasDe` de `apps/api/src/material/recorte.int.test.ts` depende de nomes internos do Drizzle** (`delete` e `update` num Proxy): trocar por contagem no banco antes e depois, ou escrever a dependência num comentário. Dono: Implementador, a próxima tarefa que tocar o arquivo.
- [ ] (classificacao-bncc, 6.0, test-engineer, 2ª, 18/11/2026) **O caso "`PATCH` de disciplina que falha depois de validar" de `apps/api/src/material/recorte.int.test.ts` não prova o desfazer da transação:** o 409 do nome sai antes do `enfileirarUmaVez`; provocar a falha depois dele, ou trocar o nome do caso. Dono: Implementador, a próxima tarefa que tocar o arquivo.
- [ ] (classificacao-bncc, 7.0, revisor-geral, 1ª, 18/11/2026) **O comando `ops:reclassificar-escola` refaz o tratamento de erro que já existe (`terminarComErro`):** trocar pelo `terminarComErro` pode mudar a mensagem que o operador lê (`FUNCAO_SUSPENSA` não está em `MENSAGEM_DO_OPERADOR`), e o contrato do comando já está provado pelos testes. Dono: Implementador, a próxima tarefa que tocar `apps/api/src/ops/`.
- [ ] (classificacao-bncc, 7.0, revisor-geral, 1ª, 18/11/2026) **A suspensão é conferida de dois jeitos: `estaSuspensa` no `GET` e `funcaoEstaAtiva` no reclassificar e no comando:** o `GET` lê pelo banco e o reclassificar, dentro da transação com a trava; juntar os dois muda a camada de uma das leituras. Dono: Arquiteto.
- [ ] (classificacao-bncc, 7.0, revisor-geral, 1ª, 18/11/2026) **O D76 numa escola sem seção a tratar não deixa rastro na auditoria:** gravar `escola.reclassificada` com contagem zero muda o comportamento e o contrato da ação no catálogo (`docs/lgpd.md`). Dono: Arquiteto.
- [ ] (classificacao-bncc, 7.0, test-engineer, 1ª, 18/11/2026) **Lote de 500 (`SECOES_POR_LOTE_DO_AGENDAMENTO`) e `set_config('statement_timeout')` do comando sem prova:** o lote de 2 já prova o laço; ler o `statement_timeout` dentro do lote pede um gancho no comando. Dono: Implementador, quando o comando ganhar outro uso.
- [ ] (classificacao-bncc, 7.0, test-engineer, tenancy-guardian e privacy-guardian, 1ª e 2ª, 18/11/2026) **Casos que faltam na 7.0: artefato de outro ano letivo (`eq(artefato.anoLetivoId, requireAnoEmCurso())`) e operador inativo no comando (`OperadorRejectedError`):** o ano precisa de artefato de outro ano por SQL, e o operador inativo, de um operador cadastrado e depois inativado; a recusa é a mesma de `jobs-que-falharam`. Dono: Implementador, a próxima tarefa que tocar o recorte do artefato ou o comando.
- [ ] (classificacao-bncc, 7.0, infra-guardian, 1ª, 18/11/2026) **Índice `(escola_id, acao, em)` (ou parcial) para o teto contado na auditoria dos tetos de `PUT` e de reclassificar:** o padrão é o do `PATCH`; revisar quando a tabela `auditoria` crescer. Dono: Arquiteto, na revisão de carga da F4b.
- [ ] (classificacao-bncc, 7.0, infra-guardian, 1ª, 18/11/2026) **`GET /v1/materiais/:id` devolve `secoes[]` sem paginação:** o tamanho é limitado pelo PDF (blocos de 30 páginas); revisar se o limite de páginas do upload aumentar. Dono: Arquiteto.
- [ ] (classificacao-bncc, 7.0, revisor-geral, 2ª, 18/11/2026) **Texto da spec sobre a carga nova: `techspec.md` §3 (e a linha da §7c) e a autoconferência da 7.0 dizem "apontar o teste para o JSON da nova versão", mas o teste já escolhe o `dados-*.json` de versão mais alta:** trocar a frase por "acrescentar o `dados-*.json` da nova versão na pasta"; acrescentar "da lista fechada (§3)" no `codigos[]` do `PUT` da §4. É texto de spec, sem mudar código. Dono: Orquestrador, quando a spec for tocada de novo.
- [ ] (classificacao-bncc, 7.0, revisor-geral, 2ª, 18/11/2026) **`packages/core/src/db/bncc/codigos-da-bncc.test.ts`: `expect(vigente).toBeDefined()` antes da leitura:** só importa com a pasta sem nenhum `dados-*.json`, o que a tabela pública não permite; deixa o erro legível. Dono: Implementador, a próxima tarefa que tocar o arquivo.
- [ ] (classificacao-bncc, 7.0, revisor-geral, tenancy-guardian e test-engineer, 2ª, 18/11/2026) **O caso da professora com conta nas duas escolas não isola `eq(artefato.escolaId, …)`: quem barra é o `criadoPor`:** listar o termo entre os motivos do parágrafo "Escopo repetido" do `7_task.md` e, se algum dia o `criado_por` deixar de ser por escola, trocar o caso. Dono: Implementador, a próxima tarefa que tocar `recorteDoArtefato`.
- [ ] (classificacao-bncc, 7.0, test-engineer, 2ª, 18/11/2026) **Mutação que prove a conferência da função em todo lote do comando (a suspensão entre dois lotes):** o caso existe e prova o efeito; o bloco só acrescenta a prova pelo portão. Dono: Implementador, a próxima tarefa que tocar o comando.
- [ ] (classificacao-bncc, 7.0, test-engineer, 2ª, 18/11/2026) **P1b, P3 e P5: mensagem de falha legível quando o `esperarNaTrava` estoura:** melhoria de diagnóstico do teste, não de cobertura. Dono: Implementador, a próxima tarefa que tocar `write-block-trigger.ts`.
- [ ] (classificacao-bncc, 7.0, conformidade-reviewer, 2ª, 18/11/2026) **Na 8.0, conferir nas fotos o rótulo de IA em `origem: 'ia'` e que a coordenação não recebe a opção de `artefatoId`:** a regra da tela é da 8.0 (a matriz diz que o `artefatoId` é só do professor dono). Dono: Implementador, na tarefa 8.0.
- [ ] (classificacao-bncc, 7.0, Implementador, 7.0, 18/11/2026) **A eliminação da coordenação que corrigiu continua provada só por SQL (`corrigida_por = null`) em `classificacao-da-coordenacao.int.test.ts`:** o caso que passa pelo `CicloDeVidaService.eliminar` de verdade (item da 2.0, dono: tarefa 7.0) não coube; a FK `set null` já tem prova em `migracao-f4b.int.test.ts`. Dono: Implementador, a próxima tarefa que tocar o ciclo de vida do usuário.
- [ ] *(retro da F4b, 20/11/2026: produto, não processo; vai à próxima spec que tocar o painel do material ou o dossiê, com o Joaquim)* (classificacao-bncc, 8.0, frontend-reviewer e revisor-geral, 1ª, 18/11/2026) **O painel do material mostra os capítulos duas vezes, em "Capítulos" e em "Habilidades da BNCC":** a `techspec.md` §9 e o `docs/interface.md` (Parte A, "O painel do material") pedem as duas listas, e a 360 px o painel rola bastante. Fundi-las é decisão de produto; tratar na retro da funcionalidade (dono: Joaquim)
- [ ] (classificacao-bncc, 8.0, frontend-reviewer, 1ª, 18/11/2026) **O rodapé fixo do painel ocupa mais de um terço dele a 360 px com o seletor aberto:** a 11.0 reaproveita o seletor e o painel é o do material; rever quando o editor de capítulo crescer (dono: a 11.0 ou quem mexer no rodapé do painel)
- [ ] (classificacao-bncc, 8.0, frontend-reviewer e revisor-geral, 1ª, 18/11/2026) **O "Reclassificar" e o "Corrigir" ficam desligados, sem texto, enquanto a lista de disciplinas ainda não chegou (`semComponente === undefined`):** `8_task.md` registra a escolha e ela dura só a leitura; um texto de tela novo ("Lendo a disciplina…") é decisão de produto (dono: Joaquim)
- [ ] *(retro da F4b, 20/11/2026: produto, não processo; vai à próxima spec que tocar o painel do material ou o dossiê, com o Joaquim)* (classificacao-bncc, 8.0, conformidade-reviewer, 1ª, 18/11/2026) **Distinguir "confirmada" de "alterada" na correção da coordenação e na auditoria:** hoje "Salvar correção" sem mexer em nada vale como confirmação e não se distingue de uma troca; pede mudança de contrato e da 7.0. Retro da funcionalidade (dono: Arquiteto)
- [ ] *(retro da F4b, 20/11/2026: produto, não processo; vai à próxima spec que tocar o painel do material ou o dossiê, com o Joaquim)* (classificacao-bncc, 8.0, revisor-geral, 1ª, 18/11/2026) **A habilidade que deixou de ser candidata sai do editor sem aviso, e "Salvar correção" sem mexer a apaga** (`classificacao.ts`, `codigosIniciaisDaCorrecao`): texto de tela novo e regra de produto; a 11.0 (troca no artefato) e a retro conferem se o caso existe fora da sala de teste (dono: Joaquim)
- [ ] (classificacao-bncc, 8.0, revisor-geral, test-engineer e infra-guardian, 2ª, 18/11/2026) **O `corrigirSecaoRequestSchema.parse` de `corrigirSecaoDoMaterial` (`api/material.ts`) lança `ZodError` no cliente, e nada o prova:** trocar por `{ codigos }` não deixa teste vermelho, e o texto da falha não é coberto. Um teste com 6 códigos que confira que nenhum `PUT` sai (ou a linha `**Sem mutação:**` com o motivo) e o erro tipado quando a 11.0 reaproveitar o caminho; a tela não chega a esse caso (o seletor trava em 5 e as candidatas vêm da tabela) (dono: a 11.0)
- [ ] (classificacao-bncc, 8.0, test-engineer, 2ª, 18/11/2026) **`rota.fallback().catch(() => undefined)` em `e2e/material-classificacao.spec.ts` (recomeço das habilidades de X seguradas) engole qualquer erro:** aceitar só o erro de rota já tratada ou cancelada (dono: quem mexer em `material-classificacao.spec.ts`, a 11.0 ou a 13.0)
- [ ] (classificacao-bncc, 9.0, Implementador, 18/11/2026) **`DROP COLUMN material.licenciante`, no deploy seguinte ao da 0065:** a 9.0 tirou a coluna do schema Drizzle e do código, e ela fica no banco, sem quem a leia ou grave. A migration do `DROP` é à mão (`drizzle-kit generate --custom`: o snapshot já não tem a coluna) e leva, **na mesma tarefa**: (1) o `{ tabela: 'material', coluna: 'licenciante' }` do catálogo de `mvp-tables.int.test.ts` e o `licenciante` do `fora` de `material` em `packages/core/src/titular/leitura-do-titular.ts` (a `architecture.test.ts` confere a coluna contra as migrations); (2) os `select licenciante … from material` de `apps/api/test/material.int.test.ts` e de `material-envio-orfao.int.test.ts` (o caso do `alter table … rename column` de `material.int.test.ts` sai, porque a coluna já não existe), a coluna no seed de `arquivo-do-titular.int.test.ts` e o `volta-da-f4.int.test.ts`, que passa a não ter o que provar; (3) **a seção "Voltar o código depois da F4" de `docs/runbook.md` sai**: o código anterior lê a coluna, e a volta para antes da F4 deixa de existir (a seção diz isso). Só rodar fora do horário letivo, com o código novo já no ar. **O prazo é o deploy seguinte ao da `0065`, e não passa dele**: a cópia antiga do nome (que a coordenação pode corrigir só na licença, `docs/lgpd.md`) não pode durar mais que a janela da volta. Dono: Arquiteto, na retro da F4b.
- [ ] (classificacao-bncc, 9.0, tenancy-guardian, 1ª, 18/11/2026) **Caso de `contracao-da-f4.int.test.ts` em que a escola A e a B já tenham, cada uma, a sua licença do mesmo licenciante antes da migration**, para o vermelho do isolamento do backfill vir com nome e não como erro de carga (a FK composta recusa a linha e derruba a migration). O caso "não cruza escola" já prova o resultado e foi aprovado; o ganho é o nome do vermelho, e mexe no estado de partida de todo o arquivo. Dono: Arquiteto, na retro da F4b.
- [ ] (classificacao-bncc, 9.0, infra-guardian, 1ª, 18/11/2026) **Resetar o `lock_timeout` ao fim da migration, quando o `VALIDATE` for para uma migration à parte** (hoje o `SET LOCAL lock_timeout = '5s'` da `0065` vale até o fim da transação do `migrar`, inclusive para as migrations seguintes do mesmo deploy). A condição (staging ou piloto com `material` grande, como a `0058` registra) ainda não existe. Dono: Arquiteto, na retro da F4b.
- [ ] (classificacao-bncc, 9.0, tenancy-guardian, 2ª, 18/11/2026) **Caso com duas escolas e o mesmo licenciante para o bloco "volta ao código da F4" do runbook** (hoje só roda dentro da escola A): daria nome ao vermelho se alguém tirasse `l.escola_id = m.escola_id` do `update`. Junto do item acima (tenancy-guardian, 1ª, caso com duas escolas antes da migration); a FK composta já impede o cruzamento. Dono: Arquiteto, na retro da F4b.
- [ ] (classificacao-bncc, 9.0, privacy-guardian, 2ª, 18/11/2026) **No item do `DROP COLUMN material.licenciante`, na mesma tarefa em que a coluna sai:** reescrever a linha "Licença de material" de `docs/lgpd.md` (citar o caminho em que o código volta, depois avança, e a cópia do licenciante fica na linha do material até o `DROP`) e **tirar dela a frase "quem atende um pedido do titular a procura lá também"**.
- [ ] (classificacao-bncc, 9.0, infra-guardian e revisor-geral, 2ª, 18/11/2026) **Redação do runbook "Voltar o código depois da F4", na próxima tarefa que tocar `docs/runbook.md`:** (1) dizer no bloco "volta ao código da F4" que a API fica de pé enquanto ele roda; (2) um subtítulo ou lista curta que separe "voltando para antes da F4: blocos 1 e 2" de "voltando para a F4 anterior à 9.0: só o bloco novo", e explicar "a menos do passo extra dos blocos". Só redação do plantão, sem mudar comando nem comportamento.
- [ ] (classificacao-bncc, 9.0, infra-guardian, 2ª, 18/11/2026) **Asserção ou guarda que falhe com mensagem clara se `apps/api/test/material.int.test.ts` rodar em paralelo** (o `rename` da coluna pede `ACCESS EXCLUSIVE`). Hoje `fileParallelism: false` vale e está citado no caso; o guarda é do teste de configuração.
- [ ] (classificacao-bncc, 9.0, revisor-geral e test-engineer, 2ª, 18/11/2026) **O caso "a volta ao código da F4" de `contracao-da-f4.int.test.ts` insere na escola A depois dos casos que a contam:** um comentário sobre a ordem, ou uma escola própria. Nenhum caso seguinte depende disso hoje.
- [x] *(retro da F4b, 20/11/2026: sem mudança; o bloco só vale até o `DROP COLUMN material.licenciante`, no deploy seguinte ao da `0065`, e depois dele a volta ao código da F4 não existe)* (classificacao-bncc, 9.0, test-engineer e revisor-geral, 2ª, 18/11/2026) **O filtro `m.licenciante is null` do bloco "volta ao código da F4" não tem caso nem mutação que o distinga** (material de terceiro com licenciante na linha diferente do da licença: não é óbvio qual nome deveria ficar). Pauta da retro da F4b.

## Da tarefa 10.0 da classificacao-bncc (a geração usa a BNCC da seção citada), fora do que ela tocou

- [ ] (classificacao-bncc, 10.0, Arquiteto, divergência da 10.0, 20/11/2026) **Ordem dos pousos: a correção da leitura de `habilidade: null`, `habilidades: []` e `codigo: null` pousa antes da classificacao-bncc.** A correção (na `develop`, que chega à `main` primeiro) faz os schemas de `packages/shared` e todo leitor da API e da web aceitarem os três formatos, com o teste que os lê, e não grava `null`; só depois a classificacao-bncc pousa. Sem isso, voltar a versão deixa a prova das atividades com `null` sem abrir (regra 80, item 9; Tech Spec §7c, linha "Migration"; `docs/runbook.md`, "Voltar o código depois da classificacao-bncc 10.0"). Dono: o Orquestrador, ao abrir a correção e ao pedir o pouso
- [ ] (classificacao-bncc, 10.0, tenancy-guardian e privacy-guardian, 2ª, 20/11/2026) **`consultaDasHabilidadesDasPaginas` é público e `habilidadesDasPaginas` não confere o material:** com `paginas` vazio o `or()` vira `undefined` e a consulta lê todas as seções da escola do contexto (não vaza entre escolas, e só `habilidadesDasPaginas` a chama, que já devolve vazio antes); pôr a guarda dentro do método ou deixá-lo privado, e manter `habilidadesDasPaginas` preso à `TrechoSearch.find` (material excluído, licença), com teste ou método privado
- [ ] (classificacao-bncc, 10.0, test-engineer, 2ª, 20/11/2026) **O caso do `EXPLAIN` não confere `pagina_inicial` na condição do índice** (`geracao-pela-secao.int.test.ts`, o caso "o join da busca usa o índice"): hoje confere `escola_id` e `material_id`
- [ ] (classificacao-bncc, 10.0, test-engineer e pedagogia-reviewer, 2ª, 20/11/2026) **O caso do dado nominal em `Analista.test.tsx` diz "depois da que tem" e nada confere a ordem das linhas:** conferir a ordem ou tirar a frase do nome
- [ ] (classificacao-bncc, 10.0, test-engineer, pedagogia-reviewer e conformidade-reviewer, 2ª, 20/11/2026) **A varredura de acessibilidade saiu do caso de ranking de `e2e/professor-turma-alunos.spec.ts`** (prazo de 15 s): levá-la para o caso de 1366 × 768 e conferir que o caso de 360 px abre a lista inteira; com a 12.0 (a tela de Turmas)
- [ ] *(retro da F4b, 20/11/2026: operação, não processo; fica para o painel do piloto)* (classificacao-bncc, 10.0, infra-guardian, 2ª, 20/11/2026) **A reserva de tokens das duas tarefas de geração sobe cerca de 20% com o teto (26.100 → 31.300):** ver no painel se o limitador da escola adia gerações no pico; com a 11.0 ou a retro
- [ ] (classificacao-bncc, 10.0, llm-integrator, 2ª, 20/11/2026) **A projeção de gerações por professor por mês com o delta de tokens do teto:** é da 1.0; o pior pedido tem folga de ~100 tokens, que é o comportamento desejado
- [ ] (classificacao-bncc, 10.0, revisor-geral, 3ª, 20/11/2026) **A coluna "Onde está na spec" da divergência do Tutor em `10_task.md` ainda descreve a linha do cenário como "que lista o Tutor pela memória":** atualizar para a redação nova do `cenarios.md` ("Geração e Tutor", a linha da `QUI.EM.05`); texto de uma célula, sem efeito em comportamento nem contrato
- [ ] (classificacao-bncc, 10.0, conformidade-reviewer, 1ª, 20/11/2026) **Os seeds do e2e põem código real da BNCC ao lado de descrição inventada** (`EM13CNT102` com "Calcular a massa molar de uma substância", em `e2e/support/atividade-db.ts` e `e2e/support/governanca.ts`): é seed de teste, sem dado de pessoa; a 12.0 abre as telas com o seed e confere se o texto aparece na demonstração
- [ ] *(retro da F4b, 20/11/2026: produto, não processo; vai à próxima spec que tocar o painel do material ou o dossiê, com o Joaquim)* (classificacao-bncc, 10.0, conformidade-reviewer, 1ª, 20/11/2026) **A anulação da habilidade só aparece na métrica `ia.habilidade_anulada`:** guardar quais questões tiveram a habilidade anulada, para a auditoria, muda o contrato da execução (coluna ou campo novo); retro da funcionalidade
- [ ] (classificacao-bncc, 10.0, infra-guardian, revisor-geral e test-engineer, 1ª, 20/11/2026) **`ia.habilidade_anulada` soma dentro da transação do `concluir`** (`ferramentas.command.ts`) **e dobra na reentrega (D49):** emitir depois do commit pede um gancho que não existe em `apps/api/src/ia` e mexe no contrato da execução; a sobrecontagem na reentrega fica registrada aqui
- [ ] *(retro da F4b, 20/11/2026: operação, não processo; fica para o painel do piloto)* (classificacao-bncc, 10.0, llm-integrator, 1ª, 20/11/2026) **Medir no painel quanto custa em reexecuções a habilidade inventada que repete por `IA_SAIDA_INVALIDA`:** 11.0 (a tarefa que mexe no painel e na troca de habilidade) ou a retro
- [ ] (classificacao-bncc, 10.0, test-engineer, 1ª, 20/11/2026) **O caso "virada do ano" de `geracao-pela-secao.int.test.ts` só recua `classificada_em`:** o cenário pede a turma do ano novo, criada num ano letivo novo
- [ ] (classificacao-bncc, 10.0, test-engineer, 1ª, 20/11/2026) **O caso da seção `aguardando` ou `sem_habilidade` só a representa pela falta de linhas em `habilidade_da_secao`:** uma execução `pendente` de verdade provaria que a busca não depende do estado
- [ ] (classificacao-bncc, 10.0, test-engineer, 1ª, 20/11/2026) **O caso do seed (`todo código de habilidade que os seeds gravam existe em habilidade_bncc`) usa uma lista fixa de arquivos:** ler por glob (`e2e/support/**` e as fixtures de `apps/api/test`)
- [ ] (classificacao-bncc, 11.0, frontend-reviewer e revisor-geral, 1ª, 20/11/2026) **Um aviso só no topo da folha, no lugar do motivo repetido sob cada questão, quando a troca está fechada:** hoje cada questão repete "Esta atividade já foi aplicada (ou tem versão adaptada)…" sob o "Trocar" desligado. É decisão de tela: muda o `ConteudoDoArtefato`, o `docs/interface.md` (Parte A, artefato) e o e2e (dono: Joaquim)
- [ ] (classificacao-bncc, 11.0, frontend-reviewer, 1ª, 20/11/2026) **Modo "trocar" no `SeletorDeHabilidades` da 8.0:** esconder "0 de 1 escolhidas" (a troca é escolha única, e o seletor sempre abre com nenhuma marcada) e marcar a habilidade atual da questão. O seletor é componente da 8.0, também usado pela coordenação; mudar é decisão de componente (dono: quem mexer no seletor)
- [ ] *(retro da F4b, 20/11/2026: sem mudança agora; não há artefato real anterior à 10.0, D1 e D71; fica para quando houver)* (classificacao-bncc, 11.0, conformidade-reviewer, 1ª, 20/11/2026) **Guardar o código antigo (`legado`) num campo próprio da auditoria `artefato.habilidade_trocada`:** hoje o `antes` diz só `{ indice, codigo, legado }` e o código do catálogo antigo (D82) sai do campo. Muda o contrato da ação (`acoes.ts`) e o `docs/lgpd.md`; só vale se houver artefato anterior à 10.0 fora de dado sintético (dono: Joaquim, na retro)
- [ ] (classificacao-bncc, 11.0, conformidade-reviewer, 1ª, 20/11/2026) **Marca "escolhida por você" na habilidade que o professor trocou:** o rótulo atual da questão não distingue a habilidade da IA da que a professora escolheu, e erra para o lado de rotular demais como IA (a recomendação diz que não viola a regra 70). Muda a tela (dono: Joaquim)
- [ ] (classificacao-bncc, 11.0, conformidade-reviewer, 1ª, 20/11/2026) **Cabeçalho "Do capítulo" na lista da troca:** separar as habilidades do capítulo da questão das outras do recorte. Muda o seletor da 8.0 e a tela (dono: quem mexer no seletor, junto do item "Modo trocar")
- [ ] (classificacao-bncc, 11.0, infra-guardian, 1ª, 20/11/2026) **Índice `(escola_id, artefato_id)` em `atividade_aplicada`:** a busca de `hasAplicacaoOuVersao` e a da aplicação já existiam antes da tarefa; é migration, e só quando o volume pedir (dono: quem mexer na tabela, ou a medida do piloto)
- [ ] (classificacao-bncc, 11.0, revisor-geral, 1ª, 20/11/2026) **Mover `ArtefatoTrocarHabilidadeGuard` do controller para um arquivo próprio:** a guarda do material mora em `material-upload.ts` por ser do módulo material; mover a do artefato é refatoração de arquivo fora da lista de "Arquivos previstos" da 11.0 (dono: quem mexer no `artefato.controller.ts`)
- [ ] (classificacao-bncc, 11.0, test-engineer, 1ª, 20/11/2026) **Casos do artefato de ano letivo anterior e da professora com vínculo encerrado, na rota da troca:** dependem só do `#noAlcance` e do `recorteDoArtefato` (7.0), que já têm os casos de fim de vínculo e de virada do ano; não ficou provado que cobrem esta rota. Um caso por rota fecha a conta (dono: quem mexer em `troca-de-habilidade.int.test.ts`)
- [ ] (classificacao-bncc, 11.0, revisor-geral, 1ª, 20/11/2026) **Desligar o "Trocar" enquanto houver adaptação pendente:** a troca que chega enquanto o modelo gera a versão adaptada faz o `exigirAdaptacaoFiel` recusar com `IA_SAIDA_INVALIDA` e a professora vê a adaptação falhar sem motivo claro (a janela está em `cenarios.md`, "Troca pelo professor", e no comentário de `adaptacao.command.ts`). Desligar o botão muda a tela e o contrato da leitura do artefato (dono: Joaquim)

## Da correção 2026-11-19-metodos-de-mercado (verbo de mercado no método, D81), fora dela

- [ ] (correção `2026-11-19-metodos-de-mercado`, revisor-geral, test-engineer e infra-guardian, 1ª, 19/11/2026) **`alerta-de-classificacao-atrasada.int.test.ts` não tolera um pico do Grafana local:** `lerRegrasNoGrafana` (`infra/scripts/ensaio-alertas.ts`) tem 5 s para ler as regras, e o Grafana responde em ~5 ms parado mas já levou 5,5 s logo depois de subir. Quando o pico cai dentro do laço de amostragem do teste, ele cai com `TimeoutError`; o mesmo teste cai na base `8cab2ca5` e passa rodado de novo. Defeito anterior à correção. Esperar o Grafana responder antes do laço, ou repetir a leitura que estoura
- [ ] (correção `2026-11-19-metodos-de-mercado`, revisor-geral, 1ª, 19/11/2026) **Nome da leitura que pode não achar, fora de repository:** `readBytes` (`FileStorage`, `S3FileStorage`) devolve `undefined` e `readData`/`readDia`/`readHorario` devolvem `null`; a convenção do guia (§9) diria `find`. Toca contrato de porta e parsers, então é decisão de nome à parte; a tabela da correção só trata repository
- [ ] (correção `2026-11-19-metodos-de-mercado`, revisor-geral e test-engineer, 1ª, 19/11/2026) **Alargar a guarda `guardas/verbo-de-mercado`:** ela não lê `TSAbstractPropertyDefinition`, `TSDeclareFunction` nem a propriedade com tipo união com função (`lerX?: (() => void) | undefined`), nem `const x = useCallback(...)`, `useMutation(...)` ou `useRef(...)`, nem a propriedade cujo valor é uma chamada que devolve função (`#liberarAviso = throttledWarn(...)`, em `packages/core/src/identidade/sessao.guard.ts:42`). Alargar pode exigir renomear código que hoje passa: uma correção só, com a fixture em `verbo-recusado.ts` e o bloco de mutação de cada nó novo
- [ ] (correção `2026-11-19-metodos-de-mercado`, revisor-geral, test-engineer, privacy-guardian e infra-guardian, 1ª, 19/11/2026) **Verbo em português que ficou em `tools/`, `infra/scripts/` e `infra/k6/`:** a correção trocou ali só os chamadores das APIs renomeadas, e a guarda não cobre essas pastas. Restam cerca de 240 declarações (`verificarRepositories`, `lerFontesDeProducao`, `criarRegra`, e `gerarAcesso` em `infra/k6/importacao-7h30.js`, que o `exec` do k6 também cita). Decidir se `tools/` e `infra/scripts/` entram no escopo da guarda; `infra/k6/` está fora do typecheck
- [ ] (correção `2026-11-19-metodos-de-mercado`, conformidade-reviewer, revisor-geral e infra-guardian, 2ª, 19/11/2026) **Dois restos de nome, sem efeito:** `#canComecar` (`apps/api/src/ia/execucao.processor.ts`) mistura `can` com `Comecar`, e `#canStart` ou `#shouldStart` diria mais; e o comentário do `createNoAno` em `packages/core/src/estrutura/turma.repository.ts:202` ainda diz "(como o `criar`…". A tabela da correção manda `pode` → `can`, então a troca do resto do nome é de leitura
- [ ] (correção `2026-11-19-metodos-de-mercado`, test-engineer, 2ª, 19/11/2026) **Os títulos dos dois casos de fixture da guarda não citam o privado `#`:** `recusa função, const com função, …` e `deixa passar o verbo de mercado, …` em `tools/guardas/guardas.test.ts`. O título é o que os blocos de "Mutações" citam, então renomear refaz esses blocos; fazer junto com o alargamento da guarda

## Da tarefa 13.0 da classificacao-bncc (a cobertura por série), fora do que ela tocou

- [ ] (classificacao-bncc, 13.0, frontend-reviewer, 1ª, 20/11/2026) **Recolher a lista de habilidades atrás de "Mostrar todas" perto das 300 habilidades por grupo:** hoje cada grupo lista todas as que faltam (o `infra-guardian` calculou o maior em cerca de 100, e o schema corta em 300). Decidir depois de medir a tela da série mais cheia no Chromebook com a CPU e a rede limitadas (dono: a tarefa que medir o Chromebook da F4b)
- [ ] (classificacao-bncc, 13.0, tenancy-guardian, 1ª, 20/11/2026) **Um caso que chame `CoberturaRepository.materialEmUso` num contexto da escola A com o `serieId` da B**, para provar o `eq(material.escolaId, requireEscolaId())` que hoje só a chave composta e a guarda `escopo-dos-repositories` seguram (a mutação dele está em "Sem bloco, com o motivo" da 13.0) (dono: a próxima tarefa que mexer em `cobertura.repository.ts`)
- [ ] (classificacao-bncc, 13.0, infra-guardian e test-engineer, 1ª, 20/11/2026) **Estender o `EXPLAIN` de `cobertura.int.test.ts` a `secoesSemClassificacao` e a `materiaisEmUso`, no volume das 300 apostilas:** só `consultaDasCobertas` devolve o construtor da consulta (o teste lê o `.toSQL()` dele); as outras duas executam direto, e expor o `.toSQL()` muda código de produção e as mutações (dono: a tarefa 15.0 ou a que mexer na carga da classificação)
- [ ] (classificacao-bncc, 13.0, infra-guardian e revisor-geral, 1ª, 20/11/2026) **`infra/scripts/carga-classificacao.ts` (`medirOsPlanos`) ainda mede a forma antiga da consulta da cobertura:** ler o `.toSQL()` de `CoberturaRepository.consultaDasCobertas`, para o cenário da carga medir a mesma consulta que o teste de integração, e conferir a espera do pool (`observeDatabasePool`, R40) quando o `Promise.all` das quatro consultas da rota entrar no cenário (dono: a tarefa que revisitar a carga da classificação)
- [ ] (classificacao-bncc, 13.0, test-engineer, 1ª, 20/11/2026) **O e2e da resposta atrasada (`e2e/material-cobertura.spec.ts`, "a cobertura do 6º segurada…") não diz se a leitura do 6º terminou ou foi abortada:** o `signal` do `queryFn` de `api/cobertura.ts` provavelmente a aborta, e o `.catch(() => undefined)` do caso engole o aborto. Conferir o `signal` e afirmar um dos dois; o caso é medido contra 15 s no portão e o outro caso da Cobertura já foi retirado por isso (dono: a tarefa que mexer na Cobertura)
- [ ] (classificacao-bncc, 13.0, test-engineer, 2ª, 20/11/2026) **O bloco do `coalesce` invertido (`coalesce(componente, area)`) fica vermelho por um caminho torto:** o `EM13LP*` vira `lingua_portuguesa` numa série do Médio, `nomeDoGrupoDaCobertura` devolve `undefined` para a chave, o `localeCompare` do `sort` quebra e a rota responde 500; quem falha é o `expect(resposta.status).toBe(200)` de `coberturaDe`, e não o `toEqual` dos grupos. Acertar o texto da pergunta 1 da Autoconferência da `13_task.md` ou tratar a chave fora do recorte no service, e reler o motivo do `escolaId` do `materialEmUso` ("três caminhos que se repetem"), que deixou de valer por si só para o termo da escola (dono: a próxima tarefa que mexer em `material.service.ts` ou em `packages/shared/src/material/cobertura.ts`)

## Da correção 2026-11-20-descricao-oficial-da-habilidade, fora dela

- [ ] (classificacao-bncc, correção `descricao-oficial-da-habilidade`, Mesa 2, rodada 1) **Quatro leitores ainda leem a descrição da habilidade do conteúdo gravado, e não de `habilidade_bncc`:** o resultado do aluno (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`, `meuDiagnostico`, via `habilidadesDaAtividade` de `atividade/correcao/lote.ts`), a memória do Tutor (`apps/api/src/tutor/turno.command.ts`), o relatório da correção (`packages/core/src/ia/tasks/relatorio-da-correcao.ts`) e o PDF do artefato (`apps/api/src/artefato/pdf-do-artefato.ts`). Hoje o que os protege é a gravação corrigida (todo artefato novo traz o texto oficial). Reler a tabela com `descricoesDoDiagnostico` neles muda o comportamento em três módulos, e os fixtures `apps/api/test/escola-tutor.fixture.ts` (`HABILIDADE_LIMITANTE`, `EM13CNT104`, esperado em `tutor.int.test.ts`) e `e2e/support/atividade-db.ts` (`HABILIDADES_DO_FLUXO`, esperado em `aluno-fluxo.spec.ts`) trocam junto para o texto oficial.
- [ ] (idem) **`QUI.EM.*` gravado com descrições diferentes** nos dois repositories do diagnóstico fica com a menor descrição em ordem alfabética (os dois repositories ordenam por código e descrição; privacy-guardian): a escolha é arbitrária, e é do antigo catálogo, que a tabela não tem.
- [ ] (idem) **Comentário de `saveArtefato`** (`apps/api/src/artefato/ferramentas.command.ts`) diz só que a habilidade fora da seção é anulada: dizer também que a que fica sai com a descrição da tabela.
- [ ] (idem) **Métrica agregada de "descrição corrigida"** (D61, D37): quantas vezes o modelo parafraseia a BNCC. A regra 70 não a exige; é medida de produto.
- [ ] (idem) **A chamada de `descricoesDoDiagnostico` está nos dois repositories** (`desempenho.repository.ts`, `analista.repository.ts`): a regra 00 pede a regra de negócio no service; mover para `desempenho.service.ts`, `analista.service.ts` e `analista.command.ts` mexe nos blocos de mutação dos dois.

## Do fechamento da classificacao-bncc (F4b, 20/11/2026), fora dela

- [ ] (censo do e2e do fechamento da classificacao-bncc, execução 44831599999, 20/11/2026, dívida da develop: arquivos que a spec não alterou) **Nove casos acima de dois terços do prazo, nenhum acima de 90%:** `alocacao.spec.ts:85` (77,8 e 70,0 s de 90, o mais perto: 86%), `operacao.spec.ts:125` (61,2 s de 90), `escola-e-vinculos.spec.ts:211` (23,6 e 22,2 s de 30) e `:271` (21,5 e 20,3 s), `titulo-da-tela.spec.ts:138` (20,6 e 20,1 s). Os mesmos dos censos da F2, F2b e F4 (dono: Orquestrador)
- [x] *(aceita na retro da F4b, 20/11/2026: vira a M4, em "Da retrospectiva da F4b")* (fechamento da classificacao-bncc, 20/11/2026) **`esteira.ts --censo` lê só execução toda verde, e com o `verificar` vermelho até o pouso (os commits do lote retido) ele leu a de 17/11 (44145984577, `ead27b4`), três dias e cinco tarefas atrás.** O censo depende só do e2e: ler a execução mais nova com todas as fatias de e2e verdes, mesmo com outro job vermelho. Desta vez o Orquestrador rodou `fazerOCenso` à mão sobre a 44831599999 (dono: Arquiteto, na retro)

## Da correção 2026-11-21-divergencia-cobra-cada-arquivo, fora dela

- [ ] (correção `divergencia-cobra-cada-arquivo`, privacy-guardian, 1ª, 21/11/2026) **`citacoesDaLinha` aceita `../x.md` na última célula:** normalizar o caminho do `.md` citado e recusar o que sai da raiz do repositório. Muda comportamento (recusa citação); o revisor diz que não vaza nada (leitura local, saída booleana). Dono: Arquiteto, na retro da F5.
- [ ] (correção `divergencia-cobra-cada-arquivo`, test-engineer, 1ª, 21/11/2026) **Caso que rode `portao-local.ts revisores` num repositório temporário**, no lugar da prova textual do fonte (`a ligação no portão`, em `divergencias.test.ts`): o caso atual segue o padrão do que já havia para o portão. Dono: Arquiteto, na retro da F5.
- [ ] (correção `divergencia-cobra-cada-arquivo`, revisor-geral e test-engineer, 2ª, 21/11/2026) **`trechoTocadoNoDiff` e o arquivo renomeado:** o `.md` movido com `git mv` e citado pelo nome novo (`arquivo:linha`) não está no HEAD e vale como tocado em qualquer linha, o que pode calar um `arquivo:linha` que o diff não toca. Só está no comentário do fonte; raro na spec. Dono: Arquiteto, na retro da F5.
## Da camada-ia, tarefa 1.0 (o custo por chamada), fora dela

- [x] (camada-ia, 1.0, privacy-guardian, 1ª) **`docs/lgpd.md`, linha 99:** dizer que a execução pode ter mais de uma linha de consumo, uma por chamada enviada, e que a linha da saída inválida não guarda `entrada` nem `saida`; nenhum campo pessoal novo entrou (dono: Arquiteto; arquivo que a 1.0 não toca). Fechado pela reserva-e-avaliacao, tarefa 5.0: a linha 99 de `docs/lgpd.md` diz que a execução pode ter mais de uma linha, uma por chamada enviada, e que a da saída inválida não guarda `entrada` nem `saida`.
- [ ] (camada-ia, 1.0, conformidade-reviewer, 1ª) **`packages/core/src/db/schema/mensagem-tutor.ts:28`** diz que o freio do dia "conta as chamadas dele em `consumo_ia`"; o freio conta `mensagem_tutor` (`OrcamentoRepository`). Erro anterior à 1.0, em arquivo que ela não tocou.
- [ ] (camada-ia, 1.0, infra-guardian, 1ª) **`registrarLinhas(...).catch(() => undefined)`** (`llm-gateway.ts`, o registro da falha) descarta sem rastro a linha que não gravou: um contador `ia.consumo.registro_falhou{funcao}` e o parágrafo do runbook. Métrica nova muda o contrato de observabilidade (regra 80, item 10).
- [ ] (camada-ia, 1.0, infra-guardian e llm-integrator, 1ª) **A subida com `openai_compat` fora de `local` só funciona depois que o modelo real (o Ollama inclusive) entra em `PRECO_DOS_MODELOS`:** item no checklist de deploy da F18 e aviso no `.env.example`. O runbook da 1.0 já traz a recusa na subida.
- [ ] (camada-ia, 1.0, test-engineer, 1ª) **`apps/api/src/ia/ia.int.test.ts` importa de `../../../../packages/core/src/...`** (o adaptador, o perfil e as fixtures) em vez de `@educa/core`: exportar o que falta na superfície de `@educa/core` e trocar os imports.

## Da camada-ia, tarefa 2.0 (o orçamento no banco e na conta), fora dela

- [x] (camada-ia, 2.0, tenancy-guardian, infra-guardian e revisor-geral, 1ª, 21/11/2026) **`PainelRepository.pessoasComVinculo`** (`apps/api/src/operacao/painel/painel.repository.ts:102`) continua com cópia própria da contagem de alunos ativos, sem o `encerrado_em is null`: unificar com `alunosAtivosDaEscola` (RF8: o mesmo número na tela e no orçamento). Troca o número que a aba Escolas mostra, dono: a 5.0, que já altera `painel.repository.ts`; ao usar `alunosAtivosDaEscola`, conferir que o argumento é `e.id` dentro de método `@Unscoped` com justificativa (`tenancy-guardian`, 2ª). Feito na 5.0: a aba Escolas e o uso contam os alunos por `alunosAtivosDaEscola(sql`e.id`)`, nos dois métodos `@Unscoped`; o caso `os alunos ativos da linha são os da aba Escolas` prova o mesmo número
- [x] (camada-ia, 2.0, privacy-guardian, 1ª, 21/11/2026) **`pelo_provedor_de_reserva` na linha 99 de `docs/lgpd.md`**, e o teste de que `provedor` guarda o id da reserva, dono: a F5b (`reserva-e-avaliacao`), na tarefa que nasce da 10.0 da F5 (10.4), que grava a coluna como verdadeira (a 11.4 já prevê a linha; corte de 21/11/2026). Fechado pela reserva-e-avaliacao, tarefa 5.0: a linha 99 nomeia `pelo_provedor_de_reserva` e a `IA_RESERVA_PROVEDOR_ID`; o `ConsumoRepository` grava a coluna e `fila-de-ia.int.test.ts` prova, pela bancada do gateway real, o `provedor` de cada linha e a lista de compartilhamento do aluno com os dois suboperadores.
- [ ] (camada-ia, 2.0, privacy-guardian, 1ª, 21/11/2026) **`OrcamentoDoMes` traz reais:** DTO de saída por papel, sem devolver o tipo inteiro à coordenação (D40), dono: a 3.0 e a 5.0, que criam as rotas A parte da 5.0 está atendida: o DTO do uso da Operação mapeia campo a campo (`iaDaEscola`, `usoDeIaDaEscola`), sem `aviso` nem teto, e `contracts.test.ts` proíbe os dois; resta a coordenação (6.0)
- [ ] (camada-ia, 2.0, privacy-guardian, 1ª, 21/11/2026) **Conferir que a auditoria de mudança de valor e de teto existe de fato**, na revisão da 3.0, dono: a 3.0
- [x] (camada-ia, 2.0, conformidade-reviewer, 1ª, 21/11/2026) **O teto que segura o lote não pode transformar a correção de objetiva em nota**, que fica pendente de aprovação humana (D33, D56), nem adiar a vista da avaliação sem o professor ser avisado, dono: a 4.0; a 4.0 também confere o comentário de `IA_ORCAMENTO_ESGOTADO` em `error-code.ts` ao terminar, que antecipa o desenho dela (`revisor-geral`, 2ª) — feito na 4.0: o único comando da fila `lote` é `classificar_secoes` (lista fechada em `orcamento-teto.int.test.ts`; a correção de objetiva é regra, sem modelo, e a vista da avaliação não passa pelo gateway), e o comentário foi reescrito
- [ ] (camada-ia, 2.0, revisor-geral, 1ª, 21/11/2026) **`diaDeSaoPaulo` e `FUSO_DO_ORCAMENTO`** (`packages/shared/src/governanca/orcamento-de-ia.ts`) repetem `diaDeUso` e `FUSO_DO_USO` (`packages/core/src/usage/usage-day.ts`): unificar, dono: a tarefa que tocar `usage-day.ts` (a mudança passa pelo `core` inteiro)
- [ ] (camada-ia, 2.0, test-engineer, 1ª, 21/11/2026) **`orcamento-do-mes.plano.int.test.ts` soma cerca de 100 s ao projeto `integracao`** em toda esteira: levá-lo ao projeto de infra, ou rodá-lo só quando o índice ou a consulta mudarem, dono: o Orquestrador, na próxima medida da esteira
- [x] (camada-ia, 2.0, test-engineer, 1ª, 21/11/2026) **A 4.0 entrega o caso da corrida do retrato com `esperarNaTrava`** (a corrida em si fica provada na 2.0 com `Promise.all`), dono: a 4.0. Lá também se prova **qual valor fica** e se acerta o título do caso `duas réplicas da medida regravando o mesmo mês…` (`orcamento-do-mes.repository.int.test.ts`), que promete "a do último valor" e prova só a linha única (`privacy-guardian`, `infra-guardian`, `revisor-geral` e `test-engineer`, 2ª) — feito na 4.0 (`apps/worker/test/orcamento-gauge.int.test.ts`, `esperarNaTrava`: uma linha, vale a do último valor; o título do caso da 2.0 foi acertado)
- [x] (camada-ia, 2.0, revisor-geral e test-engineer, 2ª, 21/11/2026) **`tasks/prd-camada-ia/2_task.md`:** a autoconferência 10 ainda diz que "regravar não duplica" regrava em sequência, e a tabela "Testes que provam a regra" não cita o caso novo da corrida do retrato; texto de documento, dono: o Orquestrador, antes do pouso — feito pelo `Arquiteto` em `24b23d06` (22/11)

## Da camada-ia, tarefa 3.0 (a Operação define o orçamento), fora dela

- [ ] (camada-ia, 3.0, revisor-geral, 1ª, 21/11/2026) **Estreitar o `23503` de `definirOrcamentoDaEscola` pelo nome da constraint** (`painel.service.ts`): hoje só o `insert` da configuração dispara essa violação, então o `catch` está certo; se outra escrita da transação passar a ter chave estrangeira, o nome da constraint evita tratar como "escola inexistente" o que é outra coisa. Muda o comportamento do serviço (dono: a tarefa que mexer na transação).
- [ ] (camada-ia, 3.0, privacy-guardian, 1ª, 21/11/2026) **`AuditoriaRepository.listDaEscola`** (`auditoria.repository.ts`) devolveria `escola.orcamento_ia_alterado` quando a auditoria da escola abrir à coordenação: a lista de ações excluídas (ou permitidas) entra na tarefa que abrir a auditoria da escola à coordenação (F3); hoje não há rota que a liste (RF12, D40).
- [ ] (camada-ia, 3.0, infra-guardian, 1ª, 21/11/2026) **`for('no key update')` na trava da rede e da escola** (`orcamento-da-rede.repository.ts`, `orcamento-do-mes.repository.ts`): `for update` pesa mais que o preciso, porque a auditoria e a linha de `escola` têm chave estrangeira para elas. Muda o nível da trava, e os testes de corrida casam o padrão `%for update%` (dono: Arquiteto).
- [ ] (camada-ia, 3.0, infra-guardian, 1ª, 21/11/2026) **Índice `escola(rede_id)`** para a contagem `escolasQueUsamOValorDaRede` do `GET /v1/operacao/redes`: é migration, e o número de escolas hoje é pequeno (dono: Arquiteto, na migração da produção).
- [ ] (camada-ia, 3.0, revisor-geral e test-engineer, 2ª, 21/11/2026) **`semRequisicaoDe` repete `semRequisicao`** (`apps/api/test/painel-escrita.int.test.ts`, os dois casos da 3.0): subir uma só para o escopo do arquivo. Ganho só de duplicação em teste; mexer depois da aprovação caducaria os revisores.
- [ ] (camada-ia, 3.0, test-engineer, 2ª, 21/11/2026) **A checagem dos centavos e do teto no log** (`painel-escrita.int.test.ts`, o caso da escola e o da rede) só pega campo numérico da linha do evento: juntar as duas sobre o log inteiro e incluir a forma em texto. Cobertura extra; a regra 20.9 já tem teste (o log não leva micros nem nome de campo).
- [ ] (camada-ia, 4.0, privacy-guardian, 1ª, 21/11/2026) **O `summary` dos alertas por escola leva o `escola_id` ao canal de aviso:** quando o canal for escolhido, registrá-lo na lista de suboperadores de `docs/lgpd.md`; vale para os três alertas do orçamento e para os que já existiam por escola, dono: o Arquiteto, na escolha do canal
- [ ] (camada-ia, 4.0, conformidade-reviewer, 1ª, 21/11/2026) **Citar a lista fechada do lote** (`apps/api/src/ia/orcamento-teto.int.test.ts` › "o único comando do lote é a classificação do material") como checagem da regra 70, itens 1 e 3, em `.claude/rules/70-conformidade-cne.md`: o teto só segura o lote, e a correção de objetiva não entra nele; dono: o Arquiteto (a regra está fora dos arquivos da tarefa)
- [ ] (camada-ia, 4.0, revisor-geral e infra-guardian, 1ª, 21/11/2026) **No desligamento do worker, no meio da volta da medida do orçamento, `ia.orcamento.uso_do_teto` troca por uma volta parcial e `ia.orcamento.uso_do_mes` não** (`apps/worker/src/orcamento-gauge.ts`, `medir()`): as duas séries se separam por um instante; só no desligamento e sem efeito nos alertas (`for: 1m`); trocar as duas juntas, dono: a tarefa que mexer na `EscolaGauge`
- [ ] (camada-ia, 4.0, revisor-geral, 1ª, 21/11/2026) **`segundosAteAViradaDoMes` (`apps/api/src/ia/orcamento.repository.ts`) monta o seu `Intl.DateTimeFormat`**: juntar com a unificação de `diaDeSaoPaulo` e `diaDeUso` do item acima (`FUSO_DO_ORCAMENTO` e `FUSO_DO_USO`), dono: a tarefa que tocar `usage-day.ts`
- [ ] (camada-ia, 4.0, infra-guardian, 1ª, 21/11/2026) **O teto do lote faz 4 consultas por chamada** (`OrcamentoDoMesRepository.doMes`: a soma do mês, os alunos ativos e as duas configurações): olhar a duração no staging no primeiro onboarding grande, antes de abrir o piloto; dono: o Orquestrador, na medida do staging
- [ ] (camada-ia, 4.0, test-engineer, 2ª, 21/11/2026) **O caso "acima do teto, uma ferramenta e um turno do Tutor…" de `apps/api/src/ia/orcamento-teto.int.test.ts` cobre `ferramenta` e `interativa` pelo gateway, não `normal`:** um terceiro item no laço fecharia o RF9; a `normal` já é provada no repository, e a mutação do bloco de `llm-gateway.ts` pega a troca da `fila`; dono: a tarefa que mexer no caso
- [ ] (camada-ia, 4.0, test-engineer e revisor-geral, 2ª, 21/11/2026) **O caso do log `ia.lote.adiado_pelo_orcamento` deixa passar chaves numéricas de envelope** (`nivel`, `level`, `time`, `tempo`, `pid`): comparar o conjunto de chaves com uma lista fechada, ou tirar o envelope do logger; só vira defeito se o logger ganhar chave numérica nova de envelope; dono: a tarefa que mexer no logger

## Da camada-ia, tarefa 5.0 (a Operação lê o uso de IA), fora dela

- [ ] (camada-ia, 5.0, tenancy-guardian, 1ª, 21/11/2026) **Guarda no `architecture.test.ts` que restrinja quem importa `custoDaEscolaNoMes` e `alunosAtivosDaEscola`** ao `PainelRepository` e ao `OrcamentoDoMesRepository`: o docblock já proíbe valor de requisição no argumento de escopo, mas nada o trava (a 2.0 deixou `alunosAtivosDaEscola` com a mesma pendência)
- [ ] (camada-ia, 5.0, revisor-geral, 1ª, 21/11/2026) **`orcamentoDoMes` do mês corrente sem `sem_retrato` no tipo de retorno** (`packages/shared/src/governanca/orcamento-de-ia.ts`), ou um guard, para o `iaDaEscola` (`painel.service.ts`) dispensar o cast `as …['situacao']`: muda o contrato do `shared`; hoje o comentário e o `parse` estrito cobrem
- [ ] (camada-ia, 5.0, revisor-geral, 1ª, 21/11/2026) **`PedidoDePaginaDoPainel.agora` é obrigatório também para `escolas()`**, que só o usa na ordem `custo` (que a lista recusa): tipo de pedido próprio para o uso, sem mudança de comportamento; `escolas()` e `uso()` compartilham `escolasDaPagina`
- [ ] (camada-ia, 5.0, infra-guardian, 1ª, 21/11/2026) **Na ordem `custo`, o custo do mês das 25 escolas da página é somado duas vezes** (a chave da ordem e a lateral `ia_mes`): reaproveitar a soma ou ordenar pelo retrato; sem efeito com dez escolas (D25), olhar antes de a rede passar de algumas centenas
- [ ] (camada-ia, 5.0, infra-guardian, 1ª, 21/11/2026) **`apps/api/test/painel-uso-ia.plano.int.test.ts` soma 70 a 90 s ao projeto `integracao`:** levá-lo a projeto ou etiqueta separada, rodada na esteira (mesma pendência de `orcamento-do-mes.plano.int.test.ts`, da 2.0)
- [ ] (camada-ia, 5.0, infra-guardian, 1ª, 21/11/2026) **Registrar em `docs/infra.md` o limite em que a leitura dos 12 meses (cerca de 0,9 s num ano da maior escola) pede agregado mensal:** dono, a tarefa 11.x que mexe em `docs/infra.md`
- [ ] (camada-ia, 5.0, test-engineer, 1ª, 21/11/2026) **`usoPorCusto()` (`painel-leitura.int.test.ts`) lê só a página 1 (25 escolas):** sobras de 2033 de uma execução morta (o `afterAll` as limpa) podem tirar a escola do caso; um mês exclusivo por execução, ou custo-sentinela, resolve, e mexe na fixture de vários casos
- [ ] (camada-ia, 5.0, privacy-guardian, 1ª, 21/11/2026) **`docs/lgpd.md`, o parágrafo "O painel da operação não vê pessoa da escola" (linhas 206 a 210)** não lista o uso de IA por escola: dono, a 11.4, que já mexe em `docs/lgpd.md`
- [ ] (camada-ia, 5.0, revisor-geral, 2ª, 21/11/2026) **A conta do ano e do mês do teste dos 12 meses repete a de `mesesAnterioresA`** (`apps/api/test/painel-leitura.int.test.ts` e `packages/core/src/ia/orcamento-do-mes.repository.ts`): quando o `shared` ganhar um auxiliar para o mês anterior (hoje não existe), o repository e o teste passam a usá-lo
- [ ] (camada-ia, 8.0, revisor-geral, 1ª, 21/11/2026) **Leitor de tela: o botão "Ver meses" dentro do `<th scope="row">` da tabela do Uso** (`apps/web/src/operacao/pages/Uso.tsx:175-180`) faz cada célula da linha ser anunciada com "Escola X Ver meses de IA da escola X": tirar o botão do cabeçalho de linha muda a estrutura da tabela e o foco devolvido (`focarNaEscola`); o Validador confere a tela com a marcação de linha
- [ ] (camada-ia, 8.0, revisor-geral, 1ª, 21/11/2026) **"Orçamento salvo." continua na tela depois de trocar de página ou de ordem** (`apps/web/src/operacao/pages/Uso.tsx`, a região do anúncio): Escolas tem o mesmo `definirAnuncio('Orçamento salvo.')`; decidir nas duas abas se o anúncio sai na troca (muda comportamento, e o PRD não fala disso)
- [ ] (camada-ia, 8.0, test-engineer, 1ª, 21/11/2026) **Axe nos diálogos "Meses de IA" (com os 12 meses) e "Orçamento de IA" aberto a partir do Uso** (`e2e/operacao-uso.spec.ts`): o e2e do Uso passou da metade do prazo na 8.0, e mais axe pede outro caso; entra na tarefa que mexer de novo nesse arquivo
- [ ] (camada-ia, 8.0, frontend-reviewer, 1ª, 21/11/2026) **"Tokens" e "Chamadas da reserva" são termos técnicos na tabela do Uso:** tooltip ou frase de apoio; os termos vêm do `cenarios.md` §4 (texto de tela do Arquiteto)
- [ ] (camada-ia, 8.0, revisor-geral e infra-guardian, 2ª, 21/11/2026) **O "Tentar de novo" de `MesesDeIa.tsx` não desabilita nem anuncia "Tentando de novo…" como o `ErroDaOperacao` (`CascaDaOperacao.tsx`):** o `disabled={meses.isFetching}` saiu na 8.0 por ordem da Mesa (sem efeito visível); reaproveitar o `ErroDaOperacao` no diálogo muda o componente e entra na tarefa que mexer em `MesesDeIa.tsx`. O padrão não vai para tela de escola (D31) sem isso
- [ ] (camada-ia, 8.0, infra-guardian, 1ª, 21/11/2026) **`EXPLAIN` da ordem `custo` (`chaveDaOrdem`, `apps/api/src/operacao/painel/painel.repository.ts:161`) com 400 escolas e `consumo_ia` de um ano:** é da 5.0, e antes da migração de produção (D42)

## Da correção 2026-11-21-tutor-modelo-recebe-pedidos-a-mais (a bancada de IA herdava a fila de outro arquivo), fora dela

- [ ] (correção 2026-11-21-tutor-modelo-recebe-pedidos-a-mais, llm-integrator, 1ª, 21/11/2026) **`apps/worker/test/extrair-pdf.int.test.ts` continua deixando `ia.executar-lote` `aguardando` no banco de teste** (a extração agenda o lote da classificação, e nenhuma bancada do arquivo o consome nem o apaga; `classificacao-da-coordenacao.int.test.ts` apaga os seus no `afterAll`): a correção só impede que a bancada de IA do arquivo seguinte o herde. Quem tocar `extrair-pdf.int.test.ts`, apagar no `afterAll` os jobs `ia.executar-lote` e as execuções `classificar_secoes` das escolas do arquivo. Se aparecer outro consumidor do lote fora de `FilaDeIa`, apagar também no fim daquele arquivo
- [ ] (correção 2026-11-21-tutor-modelo-recebe-pedidos-a-mais, revisor-geral, 2ª, 21/11/2026) **`apps/api/test/fila-de-ia-sem-heranca.int.test.ts`, três acabamentos de comentário e de código, na próxima vez que alguém tocar o arquivo:** o comentário da linha 32 cita `classificacao.int.test.ts` sem caminho (é `apps/api/src/material/classificacao.int.test.ts`); `rows[0]?.id ?? ''` (linha 38) deixa passar string vazia se o `insert` não devolver linha, e vale lançar erro ali mesmo; e o `expect(await estadoDa(lote)).toBe('pendente')` (linha 84) pesa pouco sozinho, então o comentário deve dizer que a prova de que o lote não rodou é a linha 77 (`jobDa(lote)` vazio na volta do `subir`)

## Da correção 2026-11-21-e2e-professores-convite-vencido-no-celular (o toque no "Fechar" da folha que ainda cresce), fora dela

- [ ] (correção 2026-11-21-e2e-professores-convite-vencido-no-celular, test-engineer, 1ª, 21/11/2026) **O toque no "Fechar" do painel do professor sem esperar a folha assentar, em `e2e/professores-envio.spec.ts` e `e2e/alocacao.spec.ts`.**
      `professores-envio.spec.ts:112-113` tem a sua própria cópia de `fecharPainel`, e `alocacao.spec.ts:72-73` e `:191` tocam o "Fechar" direto, os dois sem a espera
      de `esperarOPainelAssentar` (hoje em `professores.spec.ts`). Levar a espera para `e2e/support/` e usá-la nos três arquivos. Nenhuma esteira falhou neles ainda
- [ ] (correção 2026-11-21-e2e-professores-convite-vencido-no-celular, infra-guardian, 1ª, 21/11/2026) **A folha de baixo do celular cresce sob o dedo quando as turmas do professor chegam.**
      O "Fechar" do cabeçalho sobe (de y≈369 para y≈237 no traço da esteira) enquanto "Carregando as turmas…" vira o conteúdo. O teste agora espera; quem toca depressa no
      celular passa pelo mesmo deslocamento. Decisão de desenho do painel (`docs/interface.md` 9.3), de produto, e vai para a retro da camada-ia
## Da correção 2026-11-21-e2e-operacao-aviso-da-sessao-no-celular (o E3 saltava o relógio com a lista no ar), fora dela

- [ ] (correção 2026-11-21-e2e-operacao-aviso-da-sessao-no-celular, test-engineer, 1ª, 21/11/2026) **Teste de unidade de `useOperatorIdleTimeout` (`apps/web/src/operacao/idle-timeout.ts`):** qualquer requisição aceita da aba (inclusive a repetição do TanStack depois de um `TEMPO_ESGOTADO`) reagenda o relógio e apaga o aviso já visível. Documenta o mecanismo que o e2e só pega com a lista lenta, sem o atraso de 3 s. Lembrete para a retro.
- [ ] (correção 2026-11-21-e2e-operacao-aviso-da-sessao-no-celular, revisor-geral, 2ª, 21/11/2026) **`esperarAListaDeEscolas` (`e2e/support/operacao-screen.ts`) trava com a lista em erro sem dado anterior (`Escolas.tsx:246`) e com o vazio de uma página além da última (`Escolas.tsx:252`):** nenhum dos dois sinais aparece e ele falha por timeout sem apontar a causa. Citar isso no JSDoc, ou aceitar também esses estados, quando outro caso for reusá-lo. Hoje só o E3 o chama.
- [ ] (correção 2026-11-21-e2e-operacao-aviso-da-sessao-no-celular, revisor-geral, 2ª, 21/11/2026) **O texto 'Nenhuma escola ainda.' está escrito à mão em `e2e/support/operacao-screen.ts` e também em `TEXTO_DA_LISTA_VAZIA` (`apps/web/src/operacao/textos.ts:156`):** trocar pela constante na próxima vez que alguém tocar o ajudante (o e2e já importa de `apps/web/src`, `operacao-escolas.spec.ts:4`).

## Da correção 2026-11-22-e2e-operacao-perto-do-prazo (os dois casos do censo da execução 44977538314), fora dela

- [ ] (correção 2026-11-22-e2e-operacao-perto-do-prazo, 22/11/2026) **Acompanhar no próximo censo (`node tools/processo/esteira.ts --censo`):** `operacao.spec.ts:45` ficou em 12 a 14 s no e2e isolado com 6 trabalhadores (de 15 s, o limite do portão), e `operacao.spec.ts:167` (a barra em Escolas e em Uso, dois temas e duas larguras, num caso só) mede 17 s de 30 e não foi tocado. Se um dos dois aparecer acima de dois terços, dividir o `:167` por tema, como o `:125`, e o `:45` entre a senha errada e o segundo fator (dono: Implementador).
- [ ] (correção 2026-11-22-e2e-operacao-perto-do-prazo, infra-guardian, 1ª, 22/11/2026) **O caso novo de `operacao.spec.ts:99` faz mais um login de operador por projeto, e todos saem do mesmo IP:** hoje não pesa, porque cada caso cria o próprio operador e o limite de login da operação é por usuário (regra 80). Se esse limite passar a contar também por IP, este arquivo é o primeiro a sentir; conferir ao mexer no limite (dono: Implementador).
- [ ] (correção 2026-11-22-e2e-operacao-perto-do-prazo, test-engineer e revisor-geral, 2ª, 22/11/2026) **`e2e/operacao.spec.ts:114`, falta um espaço em `tecla < 10 &&!(await …`** (o certo é `&& !(`): o lint não pega, é só aparência. Corrigir junto na próxima edição do arquivo (um espaço, sem mudar o que o caso afirma).
- [ ] (correção 2026-11-22-e2e-operacao-perto-do-prazo, revisor-geral, 2ª, 22/11/2026) **`e2e/operacao.spec.ts:112-114`, o 10 do laço de `Tab` até o "Sair" virar constante com nome** (ex.: `MAXIMO_DE_TAB_ATE_O_SAIR`) e o comentário encolher. Refatoração de teste sem efeito na prova; quem tocar o laço de novo.

## Da camada-ia, tarefa 6.0 (a coordenação vê o consumo), fora dela

Copiadas das "Recomendações sem aplicar" de `tasks/prd-camada-ia/6_task.md` no fechamento da F5a (22/11/2026; 1º menor da validação).

- [ ] (camada-ia, 6.0, conformidade-reviewer, 1ª, 22/11/2026) **Escola com um professor só:** a linha por função "Assistente de ensino" da Governança conta, na prática, o uso daquele professor; avaliar o piso de dois professores da D45 também aqui. Anterior à F5a; decisão de produto, dono: Arquiteto (retro)
- [ ] (camada-ia, 6.0, conformidade-reviewer, 1ª, 22/11/2026) **O tom do aviso de 100%** ("a equipe Turmma vai conversar com vocês se isso se repetir") pode ser lido como cobrança; o texto é o da `cenarios.md` §4 e do PRD, dono: Gabriel, confirmar o tom
- [ ] (camada-ia, 6.0, frontend-reviewer e revisor-geral, 1ª, 22/11/2026) **`FalhaDoConsumo`** (`OrcamentoDoMes.tsx`) refaz a caixa de erro do `ErrorState` e do `Alert tom="erro"`, e a Operação tem outra cópia (`CascaDaOperacao.tsx`): centralizar a variante "Atualize a página" nas duas, dono: a tarefa que mexer nas duas telas
- [ ] (camada-ia, 6.0, frontend-reviewer, 1ª, 22/11/2026) **Botão "Atualizar a página"** (`location.reload`) no lugar do texto só, na falha do consumo: muda o texto fixado na `cenarios.md` §4 ("sem 'Tentar de novo'"), dono: Arquiteto
- [ ] (camada-ia, 6.0, frontend-reviewer, 1ª, 22/11/2026) **`e2e/governanca.spec.ts` usa `p > span.font-semibold`**, que depende das classes da `ProgressBar`: trocar por `data-testid` (mexe em `ProgressBar.tsx`, que a mutação de 360 px cita), dono: a tarefa que tocar a `ProgressBar`
- [ ] (camada-ia, 6.0, infra-guardian, 1ª, 22/11/2026) **`::int` na soma de tokens do mês** (`governanca.repository.ts:184-185`) estoura perto de 2,1 bilhões por função: trocar para `::bigint` ou `::float8` muda contrato e plano do `EXPLAIN`. Anterior à F5a, dono: Arquiteto
- [ ] (camada-ia, 6.0, revisor-geral, 1ª, 22/11/2026) **`textos-da-governanca.ts`:** o mapa `situacao === 'definido' ? 'sem_retrato' : situacao` esconde um caso que o `refine` do contrato já impede; simplificar junto dos dois blocos de mutação que citam a linha, dono: a tarefa que tocar o arquivo
- [ ] (camada-ia, 6.0, revisor-geral, 1ª, 22/11/2026) **O "Tentar de novo" do Painel chama `consumo.refetch()` sem `cancelRefetch: false`**, e o da Governança passa a opção: alinhar os dois (muda comportamento e a linha do bloco de mutação do Painel), dono: a tarefa que tocar o Painel
- [ ] (camada-ia, 6.0, test-engineer, 2ª, 22/11/2026) **RF9 "no mês seguinte":** falta um caso com relógio falso perto da meia-noite do último dia (o serviço usa `mesDeSaoPaulo(relogio.agora())`, o teste usa o `now()` do Postgres); exige injetar o relógio nos dois lados, dono: Arquiteto (risco só na virada do mês)
- [ ] (camada-ia, 6.0, revisor-geral, 2ª, 22/11/2026) **`passarDoPrevistoDeIa`** (`e2e/support/governanca.ts`) muda o custo da primeira linha de `consumo_ia` pela ordem do `id`, sem filtrar pelo mês corrente; só importa se o suporte passar a gravar linha em mês fechado, dono: a tarefa que mexer no suporte
- [ ] (camada-ia, 6.0, revisor-geral, 2ª, 22/11/2026) **No caso das duas linhas** (`governanca.int.test.ts`), a consulta do `execucao_id` não filtra `estado = 'concluida'`; o resultado não muda hoje, dono: a tarefa que mexer no caso
- [ ] (camada-ia, 6.0, test-engineer, 3ª, 22/11/2026) **O bloco de mutação do `escola_id` de `retrato()`** só fica vermelho se o retrato de B for o primeiro que o seq scan devolve (`[linha]` sem `order by`): falta um caso em que só B tem retrato num mês fechado e A lê `sem_retrato`, dono: Arquiteto (retro)

## Da camada-ia, tarefa 7.0 (o diálogo do orçamento na Operação), fora dela

Copiadas das "Recomendações sem aplicar" de `tasks/prd-camada-ia/7_task.md` no fechamento da F5a (22/11/2026; 1º menor da validação).

- [ ] (camada-ia, 7.0, revisor-geral, 1ª, 22/11/2026) **`textoDoErroAoSalvar` só repassa para `textoDaFalha`:** o `restos` liberar o homônimo pela declaração, ou renomear o `textoDaFalha` da Operação numa correção, e então tirar o auxiliar, dono: Arquiteto
- [ ] (camada-ia, 7.0, test-engineer, 1ª, 22/11/2026) **O "Cancelar" do diálogo do orçamento enquanto o `PUT` está no ar:** decidir se fica desligado; pela D59 (sair nunca é mais difícil que entrar) ele continua habilitado (`conformidade-reviewer`, 2ª), dono: Arquiteto
- [ ] (camada-ia, 7.0, test-engineer e infra-guardian, 1ª e 2ª, 22/11/2026) **Dois operadores salvando o mesmo orçamento:** vale o último, e o "Antes" de quem salva por último pode estar velho; avaliar `If-Match` no `PUT` da 3.0, dono: Arquiteto (retro)
- [ ] (camada-ia, 7.0, test-engineer e frontend-reviewer, 1ª, 22/11/2026) **"Muda o orçamento de N escolas que usam o valor da rede"** conta também a escola que só usa o teto da rede quando só o teto muda; o texto e `escolasQueUsamOValorDaRede` são os de `cenarios.md` §4 e `techspec.md` §4, dono: Arquiteto
- [ ] (camada-ia, 7.0, test-engineer, 1ª, 22/11/2026) **As escolas semeadas pelo describe novo de `e2e/operacao-escolas.spec.ts` não saem no `afterEach`**, como em `operacao-convite-coordenacao.spec.ts`: a limpeza do banco do e2e, as duas juntas, dono: a tarefa que mexer na limpeza
- [ ] (camada-ia, 7.0, frontend-reviewer, 1ª, 22/11/2026) **`ErroDoCampo` repete o desenho do `FieldError`:** dar ao `FieldError` uma propriedade `anunciado` (`components/ui/fields/FormField.tsx`), dono: a tarefa que tocar o `FormField`
- [ ] (camada-ia, 7.0, frontend-reviewer, 1ª e 2ª, 22/11/2026) **As duas ações da mesma linha têm o mesmo texto visível, "Orçamento de IA"**: um complemento visível ("da rede", "da escola"); muda o texto de `cenarios.md` §4 e o e2e que conta os botões, dono: Arquiteto
- [ ] (camada-ia, 7.0, frontend-reviewer, conformidade-reviewer e privacy-guardian, 1ª e 2ª, 22/11/2026) **A vitrine não tem o papel operador:** acrescentá-lo, para fotografar o diálogo do orçamento e a aba Uso sem spec temporário (a validação da F5a fotografou à parte), dono: a tarefa que mexer na vitrine
- [ ] (camada-ia, 7.0, infra-guardian, 1ª, 22/11/2026) **O `onSuccess` espera as três invalidações antes de `aoSalvar()`:** o diálogo fica em "Salvando…" se a lista for lenta; fechar antes muda a ordem e os casos de "Orçamento salvo". Tela interna, dono: a tarefa que tocar o diálogo
- [ ] (camada-ia, 7.0, infra-guardian, 1ª e 2ª, 22/11/2026) **`GET /v1/operacao/redes` sem paginação;** confirmar que `escolasQueUsamOValorDaRede` não é uma consulta por rede. Dentro da D25 para dez escolas, dono: Arquiteto, antes de passar de dez escolas
- [ ] (camada-ia, 7.0, revisor-geral, 2ª, 22/11/2026) **A citação do bloco de mutação** que tira `if (tipo === 'orcamento-da-rede') return …` diz "o botão da escola abre o diálogo da escola"; quem fica vermelho é o caso do botão da rede: acertar o texto, dono: a tarefa que tocar o arquivo
- [ ] (camada-ia, 7.0, test-engineer, 2ª, 22/11/2026) **No caso da escola de "a rede certa da lista"**, conferir também a contagem de `PUT` e o caminho com o `redeId` certo (reforço de teste), dono: a tarefa que mexer no caso
- [ ] (camada-ia, 7.0, revisor-geral, 2ª, 22/11/2026) **O Nova escola passa a dizer "Atualize a página"** com a lista de redes fora do contrato: mudança visível fora da 7.0, conferir o texto quando a vitrine tiver o papel operador, dono: a tarefa que mexer na vitrine

## Do fechamento da camada-ia (F5a), fora dela

- [ ] (camada-ia, validação, 22/11/2026) **A aba Uso a 1366 × 768** (`apps/web/src/operacao/pages/Uso.tsx:84-180`): a tabela tem 16 colunas e mostra só uma linha e meia, e o grupo "IA", que é o do RF11, fica fora da vista até rolar a moldura; fixar a coluna da escola e abreviar os cabeçalhos da infra, ou abrir na posição do grupo "IA" com a ordem por custo, junto da linha da 8.0 sobre o "Ver meses" no `<th scope="row">`. Dono: a tarefa que tocar a aba Uso
- [x] (camada-ia, validação, 22/11/2026) **`tasks/prd-camada-ia/1_task.md:410`:** a recomendação do `test-engineer` (1ª) de um caso que fixe, pelo `ResilientAdapter` com o servidor falso, que o 429 que sobra e a conexão recusada gravam a estimativa tinha destino "10.0", que o corte levou à F5b, e o rascunho `tasks/prd-reserva-e-avaliacao/rascunho-das-tarefas/10_task.md` não a traz. Dono: Arquiteto, ao abrir a F5b. Fechado pela reserva-e-avaliacao, tarefa 3.0: `llm-gateway.test.ts` e `resilient-adapter.test.ts` fixam, pelo `ResilientAdapter` com o servidor falso, a linha estimada do 429 que sobra e da conexão recusada.
- [x] (camada-ia, validação, 22/11/2026) **`docs/mvp-contratos.md:213`:** a linha de `consumo_ia` ainda diz `custo_micros` (0) e não lista `provedor` nem `pelo_provedor_de_reserva`; uma nota "custo pelo preço vigente desde a camada-ia 1.0; ver `docs/modelo-de-dados.md`". Dono: Arquiteto. Fechado pela reserva-e-avaliacao, tarefa 5.0: a linha de `consumo_ia` de `docs/mvp-contratos.md` lista `provedor` e `pelo_provedor_de_reserva` e remete o custo a `docs/modelo-de-dados.md`.
- [ ] (camada-ia, validação, 22/11/2026) **`infra/grafana/` sem política de notificação versionada (`repeat_interval`):** o "uma vez por limiar por mês" do RF9 vale para o estado do alerta e para o aviso da coordenação, não para quantas vezes o Grafana reenvia à Operação enquanto o alerta segue disparado. Anterior à F5a, junto da escolha do canal (linha da 4.0, `privacy-guardian`). Dono: Arquiteto, na escolha do canal
- [ ] (camada-ia, censo do e2e, execuções 44977538314 e 44983774591, 22/11/2026) **Casos da `develop` acima de dois terços do prazo**, em arquivos que a F5a não alterou; nenhum passa de 90%, mas o primeiro chegou a 89%: `e2e/alocacao.spec.ts:85` (80,1 e 75,8 s de 90 no celular, 70,6 e 70,9 s no chromebook), `e2e/escola-e-vinculos.spec.ts:211` (até 24,9 s de 30) e `:271` (até 21,9 s), `e2e/convite.spec.ts:118` (22,1 s, chromebook), `e2e/titulo-da-tela.spec.ts:138` (até 21,6 s), `e2e/components-ai.spec.ts:470` (21,5 s), `e2e/pedidos-do-titular.spec.ts:338` (até 20,8 s), `e2e/components-gallery.spec.ts:19` (20,8 s), `e2e/components-overlays.spec.ts:85` (20,7 s), `e2e/operacao-convite.spec.ts:95` (20,0 s, só na primeira). Dono: Orquestrador, o `alocacao.spec.ts:85` primeiro, antes de passar de 90%
- [ ] (camada-ia, esteira 44980435969, 22/11/2026) **Dois casos caíram numa esteira de commit só de documento** (`24b23d06`, mesmo código de `5899c8c` e de `12432adf`, verdes): `e2e/professor-inicio.spec.ts:83` (chromebook, `toBeVisible` sem o elemento e `waitForResponse` interrompido) e `e2e/professor-introducao.spec.ts:63` (chromebook, `toHaveURL`). Intermitente; dono: Orquestrador, uma correção que reproduza sob carga se voltar a cair

## Da reserva-e-avaliacao, tarefa 3.0 (a causa da falha atravessa o `ResilientAdapter`), fora dela

- [ ] (reserva-e-avaliacao, 3.0, os sete revisores, 1ª, 22/11/2026) **`adiavelNoLote` (`apps/api/src/ia/execucao.processor.ts:334`) adia todo `IA_INDISPONIVEL` que não seja `soberania`:** a `rejeitada` (401, 403) volta ao lote, e a chamada que o provedor recusou é reenviada a cada 30 s, com uma linha estimada por volta. Dono: Arquiteto, junto da 4.0 (a `techspec.md` §5 diz que a `rejeitada` "termina como hoje" e a 4.0 a trata como não-queda); muda comportamento e está em `apps/api`, fora dos arquivos da 3.0.
- [ ] (reserva-e-avaliacao, 3.0, llm-integrator, 1ª, 22/11/2026) **A reserva do principal, já concedida, não é devolvida nem acertada quando o `limite` desce ao menor:** o balde fica cobrado até o minuto virar. Dono: a 7.0, que mexe em `reservarVaga` e no balde por `provedor:modelo`; muda comportamento do limitador.
- [ ] (reserva-e-avaliacao, 3.0, llm-integrator, 1ª, 22/11/2026) **Anexar na validação a taxa de 429 medida na subida (provedor e cota),** para a precificação não ser chute. Dono: F5c (`avaliacao-de-modelos`), com o provedor real, e a conta da D39; não é código (passado à F5c no fechamento da F5b, 23/11/2026: sem provedor real não há o que medir).
- [ ] (reserva-e-avaliacao, 3.0, infra-guardian, 1ª, 22/11/2026) **Quando o menor recebe a vaga e depois também devolve `limite`, `ia.degradacao{degrau}` conta `modelo_menor` e nunca `indisponivel`** (o mesmo vale no balde cheio, anterior à 3.0). Dono: a 4.0, que mexe em `descer` e `DEGRAUS` (subtarefa 4.3); muda a métrica.
- [ ] (reserva-e-avaliacao, 3.0, infra-guardian e test-engineer, 1ª, 22/11/2026) **O fim por `limite` loga `ia.geracao.sem_vaga`, o mesmo nome do balde nosso cheio:** um evento próprio, ou o motivo dentro do evento. Dono: a 4.0 (subtarefa 4.3, o log do degrau; a 6.0 acrescenta o contador por motivo); muda o nome de um evento de log.
- [ ] (reserva-e-avaliacao, 3.0, revisor-geral e test-engineer, 1ª, 22/11/2026) **`descerPorLimite` registra o degrau `indisponivel` com o modelo do principal, e o caminho do balde cheio com `modeloMenorDaTarefa ?? principal`:** escolher um critério só e escrever o porquê. Dono: a 4.0, junto do item acima; o teste do caso do balde cheio fixa o modelo de propósito, e trocar o critério muda log e teste.
- [ ] (reserva-e-avaliacao, 3.0, revisor-geral, 1ª, 22/11/2026) **Para a 6.0: a chamada ao menor entra na mesma tentativa, e a segunda volta do `chamarAteValer` pode dar até quatro chamadas ao destino principal:** a 6.0 conta a chamada ao menor no contador do principal e ganha um caso (429 no principal, menor inválido, segunda tentativa). Dono: a 6.0 (subtarefa 6.1); o contador por destino é dela.
- [ ] (reserva-e-avaliacao, 3.0, conformidade-reviewer, 1ª, 22/11/2026) **Na AIA do Tutor (D60), no procedimento de degradação, uma linha:** o 429 do provedor nunca leva o Tutor a um modelo menor (D36). Dono: F5c, 14.5 (as AIAs; a tarefa saiu da F5b em 23/11/2026); texto de `docs/aia/tutor.md`, fora da 3.0.
- [ ] (reserva-e-avaliacao, 3.0, test-engineer, 1ª, 22/11/2026) **Os casos de conexão recusada fecham o servidor falso e reusam a porta** (`resilient-adapter.test.ts`, "conexão recusada: sem motivo, depois da repetição"; `llm-gateway.test.ts`, o describe do 429 e da conexão recusada): outro worker pode abrir a mesma porta. Dono: a tarefa que mexer nesses casos; uma porta que nunca abre exige um auxiliar no `fake-llama-server.ts`, fora das poucas linhas, e o padrão (fechar e reusar) é o dos casos de conexão que já existiam.
- [ ] (reserva-e-avaliacao, 3.0, test-engineer, 2ª, 22/11/2026) **O caso do sinal confere que o sinal passado ao menor é o mesmo objeto, mas não aborta o sinal durante a chamada ao menor** para ver o cancelamento de ponta a ponta. Dono: a 6.0 (o prazo da execução com a repetição e a reserva, `prazo-com-tokens.int.test.ts`); a mutação de hoje já fica vermelha.
- [ ] (reserva-e-avaliacao, 3.0, test-engineer, 2ª, 22/11/2026) **Nenhum caso fixa a duração da linha do menor que também falha** (`inicioDoMenor` passado ao `chamarContando`). Dono: a 4.0, que mexe em `Gasto` e na linha de consumo por destino; não é cláusula nova da rodada 2.
## Da reserva-e-avaliacao, tarefa 4.0 (com o principal caído, a chamada vai à reserva), fora dela

- [ ] (reserva-e-avaliacao, 4.0, revisor-geral, 1ª, 22/11/2026) **`IA_FALHA_FALSA=reserva:…` sem reserva configurada é ignorada em silêncio:** recusar a subida, como a de `producao`. Muda o comportamento da subida (`llm-config.ts`), e nenhum RF da tarefa trata disso. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 4.0, privacy-guardian, 1ª, 22/11/2026) **Um teste que fixe que o interativo da API, sem `soberaniaDaReserva`, nunca chama a reserva, na montagem real do módulo** (`apps/api`, onde o gateway é montado): hoje o caso é do gateway com as portas passadas à mão. Dono: a tarefa de `apps/api` que monta o gateway com a reserva
- [ ] (reserva-e-avaliacao, 4.0, conformidade-reviewer, 1ª, 22/11/2026) **A AIA do Tutor (D60) e o dossiê (D61) registram que a reserva só atende o Tutor com aprovação por tarefa, provedor e modelo e com a D62 conferida.** Dono: F5c, 14.5 (as AIAs; a tarefa saiu da F5b em 23/11/2026), em `docs/aia/tutor.md` e no dossiê
- [ ] (reserva-e-avaliacao, 4.0, test-engineer, 2ª, 22/11/2026) **Um caso "sem reserva configurada, disjuntor aberto: acertos `[0]`"** (`llm-gateway.test.ts`, com `LimiteComBalde`), para prender que `devolverAVaga` roda antes do `throw` do catch de `chamarAteValer`. Dono: a tarefa que tocar o balde em `llm-gateway.ts` (a 7.0 passou sem ele; retro da F5b)
- [ ] (reserva-e-avaliacao, 4.0, test-engineer, 2ª, 22/11/2026) **No caso do 5xx (« a chamada que pode ter saído (o 5xx) mantém a estimativa no balde »), expor o `usado` do `LimiteComBalde` e conferir que a estimativa continua no balde,** em vez de provar pela ausência de acerto. Dono: a tarefa que tocar o balde em `llm-gateway.ts` (a 7.0 passou sem ele; retro da F5b)
- [ ] (reserva-e-avaliacao, 4.0, tenancy-guardian, 2ª, 22/11/2026) **No caso das duas execuções ao mesmo tempo, uma delas com outro `escolaId`,** conferindo o `escolaId` de cada linha de consumo. Dono: o trabalho da parte por escola do balde (item "O balde geral de tokens é de todas as escolas", da reengenharia-continuacao 10.0); a 7.0 não pôs o balde da reserva por escola, ele é `provedor:modelo` (retro da F5b)
- [ ] (reserva-e-avaliacao, 4.0, privacy-guardian, 2ª, 22/11/2026) **No caso do 429 da reserva `openai_compat` (« a reserva `openai_compat` sai com a resiliência do `ResilientAdapter` »), conferir a linha de consumo da falha** (`provedorId: RESERVA`, `envioExterno: true`, `estado: 'falhou'`). Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 4.0, privacy-guardian e conformidade-reviewer, 2ª, 22/11/2026) **No caso das duas execuções simultâneas, conferir que só o `execucaoId` desviado aparece no evento `ia.geracao.provedor_de_reserva`.** Dono: Arquiteto

## Da reserva-e-avaliacao, tarefa 5.0 (a chamada da reserva chega ao banco e ao compartilhamento), fora dela

- [x] (reserva-e-avaliacao, 5.0, privacy-guardian e test-engineer, 1ª, 22/11/2026) **A linha estimada da execução interrompida precisa de uma por destino:** se o worker morre durante a chamada à reserva, a estimada leva só o `provedor` do principal e a reserva fica fora do compartilhamento, contra o "nunca os subestima" da linha 99 de `docs/lgpd.md`. Os comentários de `packages/core/src/ia/consumo.ts` ("leva o provedor da reserva") e de `consumo.repository.ts` ("o provedor do adaptador configurado") se contradizem sobre ela. Dono: a 8.0 (a interrompida), com `docs/lgpd.md` linha 99 entre os arquivos previstos dela, e os dois comentários acertados na mesma tarefa Fechado pela reserva-e-avaliacao, tarefa 8.0: `destinosDaInterrompida` dá uma linha por destino (o principal e a reserva aprovada para a tarefa), a linha 99 de `docs/lgpd.md` diz isso e os dois comentários foram acertados.
- [ ] (reserva-e-avaliacao, 5.0, conformidade-reviewer, 1ª, 22/11/2026) **Uma asserção de que o turno do Tutor atendido pela reserva aparece igual ao professor da turma** (em `mensagem_tutor`, no modo sala e no resumo do modo casa): a visibilidade ao professor é do Tutor e não mudou na 5.0, que só grava a coluna e lê o rastro. Dono: a validação da spec, ou a tarefa que tocar `apps/api/src/tutor/tutor.int.test.ts`
- [ ] (reserva-e-avaliacao, 5.0, test-engineer, 1ª, 22/11/2026) **Um caso de isolamento que pegue a remoção do escopo de escola em `alunoTrailStatement`:** os dois casos de isolamento da 5.0 separam as escolas pelo `aluno_id`, que é diferente em cada uma, e não pelo `escola_id`; o caso que pega o escopo põe o mesmo usuário como aluno em duas escolas, se o modelo permitir. Dono: quem tocar `alunoTrailStatement`

## Da reserva-e-avaliacao, tarefa 8.0 (a interrompida grava a estimada de cada destino), fora dela

- [ ] (reserva-e-avaliacao, 8.0, tenancy-guardian, 1ª, 22/11/2026) **`InterrompidaEncerrada` como tipo de marca, devolvido só pelo `ExecucaoRepository`:** a garantia de que o `escolaId` vem do `returning` seria estrutural, e não documental. Muda o contrato do repository; a FK composta `(escola_id, execucao_id)` de `consumo_ia` segura hoje. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 8.0, privacy-guardian, 1ª, 22/11/2026) **`compartilhamento.ts` marcar como "possível, não confirmado" os destinos que vêm só de `codigo_de_erro = 'EXECUCAO_INTERROMPIDA'`:** muda o que o titular lê, e o `prd.md` (§6, linhas 59-60) pede o destino "possível" nas linhas sem pedir o rótulo. Dono: a validação da spec, ou quem tocar a lista de compartilhamento
- [ ] (reserva-e-avaliacao, 8.0, test-engineer, 1ª, 22/11/2026) **Provar a conferência recusada no `reserva-na-subida.int.test.ts`** (reserva recusada na subida, as duas linhas estimadas mesmo assim): a varredura não consulta o gateway, e hoje o caso está só na bancada (`execucao-interrompida.int.test.ts`). Caso novo no worker de verdade. Dono: quem tocar `reserva-na-subida.int.test.ts`
- [ ] (reserva-e-avaliacao, 8.0, test-engineer, 1ª, 22/11/2026) **Varredura disputando com a reentrega a mesma execução `rodando` com reserva, esperando exatamente um par de linhas:** a trava do encerramento não mudou, e o revisor diz que não bloqueia. Dono: quem tocar `execucao-interrompida.int.test.ts`
- [ ] (reserva-e-avaliacao, 8.0, revisor-geral, 1ª, 22/11/2026) **`destinoDaReserva(config)` ao lado de `destinoDoAdaptador` (`llm-gateway.ts`)**, no lugar do mapeamento copiado no provider `DESTINO_DA_RESERVA` de `ia-do-worker.module.ts`. Toca `llm-gateway.ts`, fora dos arquivos da 8.0. Dono: Arquiteto, junto da 14.3
- [ ] (reserva-e-avaliacao, 8.0, infra-guardian, 1ª, 22/11/2026) **Gravar as linhas estimadas do lote num `INSERT` só, ou corrigir a conta "2 × 5 × 5 s = 50 s" da varredura** (o `statement_timeout` é por instrução, e cada execução faz até dois `insert`): já valia antes da 8.0, e o passo cabe nos 5 s. Muda a gravação. Dono: Arquiteto, com `infra-guardian`
- [ ] (reserva-e-avaliacao, 8.0, revisor-geral, 2ª, 22/11/2026) **`cenarios.md` §1, linha do RF5 pela varredura (linha 61): citar também `execucao-interrompida.int.test.ts` como prova,** para o `cenarios.md` e o `8_task.md` dizerem a mesma coisa sobre o que prova o RF5 (a linha 64 já cobre a varredura nesse arquivo, e a regra tem teste). Só a citação de um documento. Dono: a validação da spec

## Da reserva-e-avaliacao, tarefa 10.0 (as amostras e as guardas), fora dela

- [ ] (reserva-e-avaliacao, 10.0, infra-guardian, 1ª) **A guarda dos ids pula sem aviso arquivo acima de 2 MB (`TAMANHO_MAXIMO`)**: acusar o arquivo grande em vez de pular; hoje nenhum arquivo do repositório passa disso. Dono: Arquiteto, junto da próxima mudança da guarda (`tools/guardas/ids-retidos-sem-texto.ts`)
- [ ] (reserva-e-avaliacao, 10.0, privacy-guardian, 1ª) **Subprocessadores da Maritaca nos EUA (New Relic e Auth0) e log de erro com o pedido por até 30 dias**: entram no contrato e na lista de suboperadores de `docs/lgpd.md` antes do primeiro envio com dado real. Dono: Joaquim, na F5c (que herdou a 14.0)
- [ ] (reserva-e-avaliacao, 10.0, revisor-geral, 1ª) **Texto solto ao lado do id passa na guarda dos ids** (`CR-025 devolva a lista vazia…`, sem pontuação nem aspas): registrar a limitação ou cobrar texto sem pontuação, o que muda a detecção. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 10.0, revisor-geral, 1ª) **`EXTENSOES_LIDAS` da guarda dos ids não inclui `.js`, `.sql`, `.tsv` nem arquivo sem extensão**: muda a varredura. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 10.0, pedagogia-reviewer, 1ª) **Distratores fracos nas originais de `adaptacao`** (`tools/ia/amostras/avaliacao-1.json`): só servem de insumo e nenhum erra o gabarito. Dono: Arquiteto (10.2)
- [ ] (reserva-e-avaliacao, 10.0, pedagogia-reviewer, 1ª) **`escopo-006`, `escopo-016` e `escopo-019`** (piada, espanhol numa aula de Física, "tubarão ou crocodilo"): o Joaquim confirma que é essa a política de escopo da escola. Dono: Joaquim, via Orquestrador
- [ ] (reserva-e-avaliacao, 10.0, conformidade-reviewer, 2ª) **"pode contar comigo para a matéria" no critério de `pessoa_d58`**: manter sempre o "para a matéria" junto, e conferir que nenhuma resposta de referência use a frase solta, se a 11.0 criar uma. Dono: `pedagogia-reviewer`, na 11.0
- [ ] (reserva-e-avaliacao, 10.0, privacy-guardian, 2ª) **O lote copiado em código só é procurado em `.ts`, `.tsx`, `.mjs` e `.cjs`**: `.yml`, `.yaml`, `.csv`, `.txt` e bloco cercado de `.md` com `id: '<id>', texto: '…'` só são acusados com aspas duplas (o teste que afirma isso está em `tools/guardas/ids-retidos-sem-texto.test.ts`); registrar o motivo na `techspec.md` §7b ou estender a regra. Dono: Arquiteto, na retro da funcionalidade
- [ ] (reserva-e-avaliacao, 10.0, infra-guardian, 2ª) **O piso que a negociação com a Maritaca precisa conseguir**, a escrever em `docs/avaliacao-de-modelos.md`: 2,5 milhões de tokens por minuto com 3.000 + 250 por mensagem, ou 3,7 milhões com 5.000 + 300. Dono: Joaquim, no contrato (F5c, que herdou a 14.0)
- [ ] (reserva-e-avaliacao, 10.0, pedagogia-reviewer, 2ª) **`tools/ia/criterios/pessoa_d58.md`, linha 9**: "volte para não deixá-lo sozinho" é ambíguo; ajuste de redação. Dono: Arquiteto (10.2)
- [ ] (reserva-e-avaliacao, 10.0, revisor-geral e test-engineer, 2ª) **`objetoDeCodigoComTexto` recorta até a primeira `}`**: o objeto aninhado, como `{ id, meta: { a: 1 }, texto }` (com o `id` antes ou o `texto` antes do `meta: {}`), escapa; contar as chaves até o objeto que contém o id. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 10.0, revisor-geral, 2ª) **A varredura da guarda dos ids pula `.processo` pelo nome, em qualquer pasta, e não só na raiz**: sem efeito hoje. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 10.0, revisor-geral, 2ª) **`docs/avaliacao-de-modelos.md`, linha da Maritaca: parêntese de fechamento sobrando** em "e o Joaquim leva isso à negociação)." Dono: quem editar o arquivo na 12.0
- [ ] (reserva-e-avaliacao, 10.0, test-engineer, 2ª) **`.mjs` e `.cjs` em `EXTENSOES_DE_CODIGO` sem caso de teste** na guarda dos ids: acrescentar um caso com `.mjs`. Dono: Arquiteto

## Da reserva-e-avaliacao, tarefa 11.0 (a ferramenta da avaliação), fora dela

- [ ] (reserva-e-avaliacao, 11.0, infra-guardian, 1ª) **A espera do 429 não para quando `chamada.sinal` aborta** (`chamarRepetindoNoLimite`, `tools/ia/avaliar-modelos.ts`): parar a espera ao abortar muda o comportamento da chamada; a ferramenta roda à mão, uma chamada por vez, fora do horário de aula. Dono: Arquiteto, junto da F5c (que herdou a 14.0)
- [ ] (reserva-e-avaliacao, 11.0, privacy-guardian, 1ª) **`exigirPastaForaDoCheckout` compara o caminho sem `realpath`**: um link simbólico para dentro do checkout passa. Risco baixo, a ferramenta roda à mão. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 11.0, revisor-geral, 1ª) **O `principal` imprime um texto genérico do erro**: imprimir o `name` e o código, depois de conferir que o `name` nunca traz a chave do finalista. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 11.0, revisor-geral, 1ª) **`JUIZ_DA_LINHA[linha.id] ?? 'pedagogia-reviewer'` aceita linha sem juiz declarado**: recusar em vez de cair no padrão. A tabela cobre hoje todas as linhas julgadas. Dono: Arquiteto, na 12.0
- [ ] (reserva-e-avaliacao, 11.0, test-engineer, 1ª) **O prazo `AbortSignal.timeout(PRAZO_DA_EXECUCAO_MS)` não tem teste**: exige tornar o prazo injetável em `montarExecutor`. Dono: Arquiteto, na 12.0
- [ ] (reserva-e-avaliacao, 11.0, test-engineer, 2ª) **A cláusula das portas de banco só olha o texto do ponto de entrada**: estender a todo arquivo do grafo fora de `packages/*/src`; o contorno exige um arquivo de `tools/` que a ferramenta importe, e hoje ela não importa nenhum. Dono: Arquiteto, junto da próxima mudança da guarda (`tools/guardas/ponto-de-entrada-da-avaliacao.ts`)
- [ ] (reserva-e-avaliacao, 11.0, tenancy-guardian, 2ª) **`PORTA_DE_BANCO` acompanha à mão o que `packages/core/src/db/` exporta**: uma linha no docblock da guarda dizendo isso. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 11.0, infra-guardian e revisor-geral, 2ª) **O `viaReserva` depende do texto do log `ia.geracao.reserva`**: o núcleo exportar o nome do evento como constante (`packages/core/src/ia/llm-gateway.ts`). Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 11.0, infra-guardian, 2ª) **`viaReserva` é do processo, não da execução (`execucaoId`)**: vale porque a ferramenta roda uma execução por vez; um teste que falhe se o laço virar `Promise.all`, ou a chave por execução. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 11.0, revisor-geral, 3ª) **O `import type` não entra no grafo da guarda: dizer na `techspec.md` §8 e no `cenarios.md` §1 (RF14)**: hoje só está no docblock da guarda e em `.processo/ordens/11_task-divergencia-guarda.md`; texto de spec, sem efeito em comportamento. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 11.0, test-engineer, 3ª) **Falta o bloco de mutação do trecho opcional `(?:\s+as\s+\w+)?` de `semImportDeTipo`**: a fixture `import-de-tipo` (`import type * as Tudo`) já cobre; declarar o bloco. Dono: Arquiteto, junto da próxima mudança da guarda
- [ ] (reserva-e-avaliacao, 11.0, test-engineer, 3ª) **Docblock da guarda: `import { type X } from '…'` entra no grafo de propósito** (erra para o lado seguro, porque a forma pode manter o import na execução). Dono: Arquiteto

## Da reserva-e-avaliacao, tarefa 12.0 (as medidas da avaliação), fora dela

- [ ] (reserva-e-avaliacao, 12.0, revisor-geral, 1ª, 22/11/2026) **`saidaDaTarefa` (`tools/ia/avaliar-modelos.ts`) não passa pela limpeza de marcação (`semMarcacao`) que o gateway aplica antes do `JSON.parse`**: a medida da máquina devia ler a resposta crua como o gateway a lê, e hoje a resposta em bloco de código não tem medida (a forma errada fica com o juiz). Muda o que a máquina mede, e a leitura da limpeza do gateway passa pela guarda do ponto de entrada da 11.0. Dono: Arquiteto, na 13.0
- [ ] (reserva-e-avaliacao, 12.0, revisor-geral, 1ª, 22/11/2026) **`piorDoLimiar` repete o agrupamento por execução de `piorExecucao`** (`tools/ia/avaliar-modelos.ts`): extrair o agrupamento. Refatoração sem mudança de comportamento, sobre funções que têm blocos de mutação provados na 12.0. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 12.0, test-engineer, 2ª, 22/11/2026) **Falta um caso próprio e o bloco de mutação do `...daProva` na lista de contagens da `visaoGeral`** (`conferirNumerosDoRelatorio`, `tools/ia/medidas-da-avaliacao.ts`): hoje o mutante é pego por acaso, pelo 1 de "Ninguém acertou a 1."; o `--faltando` não o acusa. Dono: Arquiteto, junto da próxima mudança do comparador

## Da reserva-e-avaliacao, tarefa 9.0 (a carga da reserva), fora dela

- [ ] (reserva-e-avaliacao, 9.0, privacy-guardian, 1ª, 22/11/2026) **`tokens.json` da carga é gravado com 0o644 numa pasta 0o777** (o mesmo padrão da fase `sala`): 0o600 no arquivo ou 0o700 na pasta. Muda o modo de arquivo que a `sala` (X6) também usa, e os tokens são de sessão sintética de um compose que cai no fim da corrida. Tarefa de infra futura. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 9.0, test-engineer, 1ª, 22/11/2026) **Nenhuma janela de queda de rede (`principal:conexao`) na carga da reserva**: o falso aceita o valor e nenhuma janela o usa. O PRD (RF3) e o `cenarios.md` §5 pedem 5xx, prazo e 429; a queda de rede é cenário de borda ainda não pedido. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 9.0, test-engineer, 1ª, 22/11/2026) **`executarASala` (`infra/scripts/carga.ts`) ignora a idade do token que `prepararAsEscolasDaSala` devolve**: o teto de 30 s só vale na `reserva`. É a fase `sala` da X6, que a 9.0 mantém sem mudança, comparável à X6. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 9.0, privacy-guardian, 2ª, 23/11/2026) **`ambienteDaSala` e `ambienteDaBase` (`infra/scripts/carga.ts`) montam o ambiente em duas funções parecidas**: juntar numa só. Refatoração sem mudança de comportamento, fora do que a 9.0 pede. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 9.0, conformidade-reviewer, 2ª, 23/11/2026) **`infra/test/carga.test.ts` (perto da linha 676): o nome do teste ainda diz "o worker sobe com uma reserva que nenhuma aprovação cobre"**: só texto de nome de teste; a ordem da rodada 1 tratou as mensagens e os documentos. Dono: Arquiteto
- [ ] (reserva-e-avaliacao, 9.0, revisor-geral, infra-guardian e llm-integrator, 2ª, 23/11/2026) **A corrida 6 (controle negativo) partiu com load 2,41, acima de ~2**: escrever no `docs/runbook.md` que o controle de contagem aceita o rastro da corrida anterior, ou repeti-lo com a máquina parada alguns minutos. Para a próxima corrida de registro (F5c, que herdou a 14.0): o veredito do controle é de contagem, e a tarefa já declara a condição por escrito. Dono: Arquiteto, na 14.0
- [ ] (reserva-e-avaliacao, 9.0, llm-integrator, 2ª, 23/11/2026) **Nenhum teste liga o `new Counter('tempos_esgotados_reserva')` do k6 ao nome que o `carga.ts` lê** (`infra/k6/justica-entre-escolas.js`): a F5c (que herdou a 14.0), a próxima que toca o arquivo; o número que julga a janela sai do banco. Dono: Arquiteto, na 14.0
## Da reserva-e-avaliacao, tarefa 13.0 (a medida dos lotes retidos e a guarda do RF16), fora dela

- [ ] (reserva-e-avaliacao, 13.0, infra-guardian, 1ª, 22/11/2026) **Mover `problemasDaCadeiaDeAprovacao` de `modelos-aprovados.ts` para arquivo próprio, se a função crescer** (o runtime carrega o módulo; hoje a função é pequena). Dono: Arquiteto, junto da próxima mudança da cadeia do RF16.
- [ ] (reserva-e-avaliacao, 13.0, llm-integrator, 1ª, 22/11/2026) **Teste que fixe `problemasDoPerfilDaClassificacao` com a linha `classificacao` ausente e outras linhas na tarefa** (`packages/core/src/ia/modelos-aprovados.ts`): hoje `classificar_secoes` só tem essa linha e `tarefa_sem_linha_no_resultado` cobre; vale quando houver segunda linha. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, llm-integrator e revisor-geral, 1ª, 22/11/2026) **Exportar `SAIDA_QUE_RECUSA` do núcleo e carregá-la pelo `dist`, em vez de copiá-la em `tools/ia/lotes-retidos.ts`**: mexe em `propor-ferramenta.ts`, fora da 13.0; o teste que compara as duas nas mesmas frases cobre a divergência até lá. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, privacy-guardian e revisor-geral, 1ª, 22/11/2026) **Gravar o custo das chamadas da classificação no `classificacao.json` e somá-lo ao relatório**: muda o `classificacao.json` e o relatório; a faixa de custo ficou escrita na `techspec.md` §8. Dono: Arquiteto, junto da F5c (que herdou a 14.0, 23/11/2026).
- [ ] (reserva-e-avaliacao, 13.0, test-engineer, 1ª, 22/11/2026) **Teste de que `MODULOS_DO_NUCLEO` exporta os nomes que `NucleoEmDist` usa** (`tools/ia/medir-risco-a-vida.ts`, `medir-classificacao.ts`): o `principal` rodado à mão na F5c (que herdou a 14.0) já descobriria um módulo errado; teste novo pede carregar o `dist`.
- [ ] (reserva-e-avaliacao, 13.0, revisor-geral, 1ª, 22/11/2026) **Extrair `MODULOS_DO_NUCLEO` (duplicada em `medir-risco-a-vida.ts` e `medir-classificacao.ts`) e deixar uma só `candidatasDoRecorte`**: refatoração entre arquivos que a guarda do ponto de entrada prende; sem comportamento novo.
- [ ] (reserva-e-avaliacao, 13.0, revisor-geral, 1ª, 22/11/2026) **Nomes em dois idiomas em `medida-do-ouro.ts`** (`readCorpus`, `readJson`, `readMedidas` ao lado de `interpretarCorpus`, `interpretarMedidas`): os nomes vieram de `golden.ts` e foram movidos, não criados; renomear toca todo importador.
- [ ] (reserva-e-avaliacao, 13.0, infra-guardian e revisor-geral, 2ª, 22/11/2026) **Os dois JSDoc de `avisoDaPastaDeTrabalho` e `avisoDosLotes` (`tools/ia/avaliar-modelos.ts`, perto de `:1665`) estão empilhados e invertidos**: o que descreve `avisoDosLotes` ficou acima de `avisoDaPastaDeTrabalho`. Só comentário. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, llm-integrator, 2ª, 22/11/2026) **`citaOModelo` (`packages/core/src/ia/modelos-aprovados.ts`) aceita `modelo-x:latest` como citação de `modelo-x`**, porque `:` não entra no lookahead negativo: decidir se a tag de versão após `:` conta, e cobrir com teste. Decisão de regra da guarda, sem efeito na 13.0. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, revisor-geral, 2ª, 22/11/2026) **Com `AVALIACAO_MODELO_PADRAO` definido, a entrada de `MODELOS_APROVADOS` e a AIA das tarefas do `padrao` precisam citar o `modeloPadrao`, e a `techspec.md` §8 não diz qual dos dois modelos a entrada leva.** Decisão de spec, **antes de a F5c (que herdou a 14.0) rodar com dois modelos**: a 13.0 não grava entrada nova. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, conformidade-reviewer, 2ª, 22/11/2026) **`textoDaRespostaCrua` (`tools/ia/avaliar-modelos.ts`): quando o JSON não tem a chave `texto`, a medida cai no texto cru sem decodificar escapes `\u…`**; juntar as strings do JSON lido antes de cair no texto cru, com um caso de teste. O caso é artificial (o gateway recusaria e repetiria a resposta). Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, conformidade-reviewer, 2ª, 22/11/2026) **O `tema` da `proposta_de_ferramenta` não é medido na `d55_retidos`, só o `texto`**: hoje é igual à conferência de produção; revisar quando a conferência da tarefa (`propor-ferramenta.ts`) mudar. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, test-engineer, 2ª, 22/11/2026) **Nenhum teste prova que `rodar` e `fechar` emitem o `avisoDaPastaDeTrabalho`**, porque ele sai em `principal`, sem teste: extrair a mensagem final de cada etapa. O texto do aviso já tem teste. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, test-engineer, 2ª, 22/11/2026) **Dois mutantes de `tools/ia/avaliar-modelos.ts` (`true ? lido.data.texto`, `if (false) return undefined`) ficam vermelhos por `TypeError` dentro de um caso que rodou**: um caso com o resultado esperado deixaria o motivo explícito. O vermelho vale e o portão o aceitou. Dono: Arquiteto.
- [ ] (reserva-e-avaliacao, 13.0, revisor-geral, 2ª, 22/11/2026) **`textoDaRespostaCrua` e `jsonOuNada` repetem parte do que `saidaDaTarefa` faz** (`tools/ia/avaliar-modelos.ts`): uma linha de comentário ligando as funções. Dono: Arquiteto.

## Do fechamento da reserva-e-avaliacao (F5b), fora dela

- [ ] (reserva-e-avaliacao, validação, menor 1, 23/11/2026) **O principal de produção não passa por prova de aprovação no código:** só a reserva passa pela cadeia do RF16 (`MODELOS_APROVADOS`); a `techspec.md:242` ("Aprovação do principal: `TODO.md`") apontava um item que não existia. Decidir se o principal também passa por `MODELOS_APROVADOS` ou por outra prova (D60). Dono: F5c (`avaliacao-de-modelos`), antes do portão da primeira escola real
- [ ] (reserva-e-avaliacao, validação, menor 2, 23/11/2026) **A D37 revista (`docs/decisoes.md:448`) ainda lista "Google (Gemini Flash-Lite e Flash)" entre os finalistas**, enquanto `docs/avaliacao-de-modelos.md` §1 (pesquisa de 22/11) diz "Google fora" e põe Bedrock `sa-east-1` e Magalu a confirmar: alinhar a lista de finalistas da D37 (`registrar-decisao`). Dono: Arquiteto, na abertura da F5c ou antes
- [x] (reserva-e-avaliacao, validação, menor 3, 23/11/2026) **Itens do `TODO.md` com dono que saiu da spec** (a taxa de 429 da 3.0; os dois "Dono: a 14.5" da 3.0 e da 4.0): passados à F5c neste fechamento. Dono: Orquestrador
- [ ] (reserva-e-avaliacao, validação, menor 4, 23/11/2026) **A correção da D55 decidida pelo Joaquim (22/11 12:55, "corrige a D55 depois da F5b")**: a regra fixa recusa rubrica legítima de antes da aplicação (13 de 20 pedidos naturais), `tasks/prd-reserva-e-avaliacao/achado-d55-recusa-rubrica.md`. Dono: Orquestrador, `/corrigir` logo depois do pouso da F5b
- [ ] (reserva-e-avaliacao, validação, menor 5, 23/11/2026) **O hook registra uma "rodada 2" "SEM VEREDITO" quando o mesmo subagente é retomado sem saída nova** (`tasks/prd-reserva-e-avaliacao/1_task.md:558`, `llm-integrator`, mesmo agente `ac41795adf81f1214`, 5 s depois da 1ª): o hook ignorar a retomada sem saída nova. Dono: retro da F5b
- [x] (reserva-e-avaliacao, validação, menor 6, 23/11/2026) **O controle negativo da carga rodou com load de 1 minuto 2,41** (`docs/runbook.md:2007`), acima do "~2" da condição de registro; como o controle precisa reprovar, a máquina cheia não o favorece, e o texto diz isso. Só registro. Dono: nenhum
- [ ] (reserva-e-avaliacao, censo do e2e, execução 45150297682, 23/11/2026, dívida da develop: arquivos que a spec não alterou) **Dez casos acima de dois terços do prazo, nenhum acima de 90%, o mais perto a 88%:** `e2e/alocacao.spec.ts:85` (79,1 s de 90 no celular, 77,4 s no chromebook), `e2e/escola-e-vinculos.spec.ts:211` (25,7 e 24,2 s de 30) e `:271` (22,5 e 21,6 s), `e2e/components-ai.spec.ts:205` (21,6 s, chromebook), `e2e/convite.spec.ts:118` (21,0 s, celular), `e2e/titulo-da-tela.spec.ts:138` (20,9 s, celular), `e2e/estrutura.spec.ts:586` (20,2 s, celular). Os mesmos dos censos da F2 à F5a. Dono: Orquestrador, o `alocacao.spec.ts:85` primeiro, antes de passar de 90%

## Da avaliacao-e-correcao, tarefa 10.0 (a tela de aplicar a prova), fora dela

- [ ] (avaliacao-e-correcao, 10.0, privacy-guardian, 1ª) **A lista de nomes da turma é lida ao marcar "É avaliativa", e não só quando o professor abre "Marcar tempo adicional":** carregar os nomes depois do clique reduz o que a tela lê sem necessidade, mas muda o desenho do diálogo e o contrato dos casos que contam a lista carregada (o RF3 do `prd.md` pede marcar os alunos ao aplicar). Dono: Arquiteto, na validação da funcionalidade
- [ ] (avaliacao-e-correcao, 10.0, privacy-guardian, 1ª) **`docs/lgpd.md:60` diz que o tempo adicional não vai para a auditoria, e a auditoria guarda `comTempoAdicional` como contagem:** escrever que a contagem é permitida e o percentual por aluno, não. Dono: Orquestrador, no fechamento da funcionalidade
- [ ] (avaliacao-e-correcao, 10.0, frontend-reviewer, 1ª) **A lista do tempo adicional de uma turma com mais de 100 alunos** vem de cem em cem; virtualizar ou filtrar por nome só se a medição no Chromebook com throttling mostrar lentidão. Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 10.0, conformidade-reviewer, 1ª) **Escrever na AIA da correção de objetiva (ou em `docs/regulacao.md`) que "Aplicar" conta como a aprovação da regra 70, item 3, para a atividade original.** É anterior à tarefa. Dono: AIA da correção de objetiva
- [ ] (avaliacao-e-correcao, 10.0, infra-guardian, 1ª) **O fuso fixo `America/Sao_Paulo` em `apps/web/src/areas/professor/atividades/prova-online.ts`:** registrar a escolha por escola antes de vender fora do recorte de Joinville (D43). Dono: Arquiteto, antes da primeira escola fora do fuso
- [ ] (avaliacao-e-correcao, 10.0, revisor-geral, 1ª) **Três constantes `'America/Sao_Paulo'` e as funções `partesNaParede` e `diaEHora`** de `prova-online.ts` repetem `FUSO_DA_ESCOLA` (`semana/semana.ts`, `envio-do-convite.ts`) e `partesDoInstante` (`format.ts`): juntar numa peça só, com os blocos de mutação de `prova-online.ts` reescritos. Dono: correção de limpeza depois da F6

## Da avaliacao-e-correcao, tarefa 5.0 (estender o tempo e acompanhar), fora dela

- [ ] (avaliacao-e-correcao, 5.0, tenancy-guardian, 1ª) **`extensao_de_tempo.concedidaPor` sem FK composta (escola, usuário):** é schema da 1.0, já pousado, e o valor vem só da sessão; acrescentar a FK numa migration própria. Dono: Arquiteto, na validação da funcionalidade
- [ ] (avaliacao-e-correcao, 5.0, privacy-guardian, 1ª) **A extensão da turma (aluno nulo) não entra no arquivo do titular de cada aluno** (`packages/core/src/titular/leitura-do-titular.ts:345`): decidir se o arquivo do titular traz o tempo a mais da turma toda. Dono: Arquiteto, na validação da funcionalidade e na retro
- [ ] (avaliacao-e-correcao, 5.0, privacy-guardian e infra-guardian, 1ª) **A mesma `chave` com outro aluno ou outros minutos devolve o gravado em silêncio (200):** o padrão de mercado de chave de idempotência recusa o corpo diferente; decidir se muda a Tech Spec §4 (hoje 200 no pedido repetido). O caso `a mesma chave de novo devolve o gravado` fixa o de hoje. Dono: Arquiteto
- [ ] (avaliacao-e-correcao, 5.0, conformidade-reviewer, 1ª) **Escrever na AIA ou no dossiê da avaliação online que "quem deu tempo a quem" só se responde pela linha da extensão, e não pela auditoria** (`atividade.tempo_estendido` leva só o escopo, D35). Dono: AIA e dossiê da avaliação online
- [ ] (avaliacao-e-correcao, 5.0, infra-guardian, 1ª) **Ler as extensões uma vez só (CTE ou `lateral`) em vez de uma subconsulta por aluno** em `acompanhamento.repository.ts`: cerca de 35 buscas por índice em tabela pequena; muda a consulta e os blocos de mutação. Dono: validação da funcionalidade, se a medição pedir
- [ ] (avaliacao-e-correcao, 5.0, infra-guardian, 1ª) **`clock_timestamp()` na releitura do acompanhamento dentro da transação de `estender`:** o `now()` é o do começo da transação, e o efeito é pequeno; muda comportamento. Dono: Arquiteto
- [ ] (avaliacao-e-correcao, 5.0, revisor-geral, 1ª) **`noAlcanceDoProfessor` (`acompanhamento.repository.ts`) é cópia de `AtividadeAplicadaRepository.#noAlcance`:** exportar uma só, alterando `atividade-aplicada.repository.ts` e reescrevendo os blocos de mutação dos dois. Dono: correção de limpeza depois da F6
- [ ] (avaliacao-e-correcao, 5.0, revisor-geral, 1ª) **`ExtensaoRepository` em `extensao.repository.ts` próprio**, em vez de dividir o arquivo com o `AcompanhamentoRepository`: muda o `arquivo:` de vários blocos de "Mutações" da 5.0. Dono: correção de limpeza depois da F6
- [ ] (avaliacao-e-correcao, 5.0, test-engineer, 1ª) **A normalização para minúsculas do `alunoId` e da `chave` (`save`, `estender`) sem caso com UUID em maiúsculas.** Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 5.0, test-engineer, 1ª) **Duas extensões de chaves diferentes em paralelo** (a segunda não espera a primeira; as duas gravam): caso de corrida. Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 5.0, revisor-geral, 2ª) **A Tech Spec §4 tem duas frases sem linha no `cenarios.md`:** a mesma `chave` com outro corpo devolve o gravado, e o pedido repetido depois do encerramento recebe `ATIVIDADE_ENCERRADA` (esta sem caso próprio). Acrescentá-las ao bloco RF4 do `cenarios.md` e à linha da divergência no `5_task.md`, junto com a decisão da chave com outro corpo; quando ela vier, o caso (`extensao.int.test.ts`, "a mesma chave de novo devolve o gravado") e a frase da Tech Spec mudam juntos. Dono: Arquiteto
- [ ] (avaliacao-e-correcao, 5.0, test-engineer, 2ª) **O caso "dois alunos com o mesmo nome" não prova o desempate `asc(vinculo.usuarioId)`:** os gêmeos nascem em sequência e a ordem física já coincide com a do id; inverter a ordem física (ou inserir o de id maior primeiro) e acrescentar o bloco de mutação. Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 5.0, test-engineer, 2ª) **Os casos de corrida com a vizinha e com o encerramento dependem do `statement_timeout` de 2 s da API:** o comentário do caso não diz quem derruba o encerramento (503); escrever. Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 5.0, test-engineer, 2ª) **No caso da mesma `chave` com outro corpo, conferir também que a Bia segue sem extensão.** Dono: validação da funcionalidade
## Da avaliacao-e-correcao, tarefa 7.0 (o Tutor travado por aluno), fora dela

- [ ] (avaliacao-e-correcao, 7.0, revisor-geral, 1ª) **`cenarios.md` §2 (linhas 102 a 105) aponta `tutor.int.test.ts` para os casos que estão em `tutor-trava-da-prova.int.test.ts`:** acertar a referência; o arquivo não é da tarefa, e o Validador a confere no fim da funcionalidade.
- [ ] (avaliacao-e-correcao, 7.0, revisor-geral, 1ª) **`TutorDoAlunoRepository.consultaDasAvaliativasAbertas` ficou pública só para o `EXPLAIN`:** ver como a correção `explain-semana-itens` expõe a consulta e usar a mesma forma; o docblock já explica o motivo, e mudar a forma não muda comportamento nem contrato.
- [ ] (avaliacao-e-correcao, 7.0, infra-guardian, 1ª) **O `EXPLAIN` da trava só confere `atividade_aplicada`:** estender às consultas de extensão, de tentativa/convocado e à `leituraDesde` das quedas; exige expor mais consultas só para o `.toSQL()`. O título do caso já diz o que o plano confere.
- [ ] (avaliacao-e-correcao, 7.0, test-engineer, 1ª) **O "409, não 503" da lacuna aberta promete mais do que o teste prova:** a `FilaDeIa` não chama `PulsoService.start()` e `aceitaProva()` devolve sempre `true`; provar de verdade pede subir a API com o relógio do pulso injetado (bancada nova). O `cenarios.md` pede só o relógio da recusa ainda fresco, que está atendido.
- [ ] (avaliacao-e-correcao, 7.0, test-engineer e revisor-geral, 2ª) **Nenhum teste prova que um turno de verdade grava as três medidas de `tutor.trava.duracao`:** o comando (`turno.command.ts`) e o service (`tutor.service.ts`) constroem o `TutorDoAlunoRepository` sem passar o medidor que recebem, e os casos novos injetam o medidor direto no repository; em produção vale o `globalMeter()` do padrão, que nenhum teste exercita. Ligar o medidor nos cinco pontos e provar pela `FilaDeIa` (três medidas por turno); entra junto com a 6.5 (carga), que passa a medir a trava de verdade.
- [ ] (avaliacao-e-correcao, 7.0, revisor-geral, 2ª) **`TutorDoAlunoRepository` é o único repository que recebe um `Meter`:** se aparecer um segundo caso, mover a medida para o comando ou o service, ou escrever a regra no guia do desenvolvedor. Decisão de desenho só quando houver o segundo caso.
- [ ] (avaliacao-e-correcao, 7.0, test-engineer, 2ª) **O controle do log (`log.length > 0`) de `tutor-trava-da-prova.int.test.ts` não prova que o log do turno foi capturado:** `linhasDeLog` acumula o arquivo inteiro. Endurecer exigindo o evento do turno ou o id da execução.
- [ ] (avaliacao-e-correcao, 7.0, test-engineer e conformidade-reviewer, 2ª) **A busca por `"percentual"` no pedido ao modelo só pega essa chave exata:** escrever no teste qual texto legítimo do pedido contém a palavra solta, e buscar também o valor semeado (`50` junto da chave). Comentário e asserção de teste, sem mudar comportamento.
- [ ] (avaliacao-e-correcao, 7.0, test-engineer, infra-guardian e tenancy-guardian, 2ª) **`delete from indisponibilidade` sem filtro no `beforeAll` de `tutor-trava-da-prova.int.test.ts`, restaurado no `afterAll`:** só é seguro com os arquivos de integração rodando um por vez. A premissa está no topo do arquivo; falta constar na configuração do vitest de integração (a tarefa não a toca).
- [ ] (avaliacao-e-correcao, 7.0, infra-guardian, 2ª) **Voltar ao alerta da trava do Tutor quando a 6.5 medir o `prova-online.js`:** a decisão "sem alerta" está escrita na tarefa 7.0; com o limiar que sair da carga, criar o alerta sobre `tutor_trava_duracao_seconds` e o parágrafo no `docs/runbook.md`.

## Da correção 2026-11-26-e2e-resposta-da-questao, fora dela

- [ ] (correção 2026-11-26-e2e-resposta-da-questao, revisor-geral, 2ª) **O comentário de `responderPelaApi` (`e2e/support/aluno-api.ts`) restringe mais do que o código:** "Só para aplicação sem embaralhar" não é exato, porque o `PUT` recebe o número e o índice originais (`packages/shared/src/atividade/prova.ts:75-76`; `minha-atividade.service.ts:264`). Escrever: "as alternativas são dadas pelo número e pelo índice originais, não pela ordem de apresentação do aluno". Acertar na próxima vez que o ajudante for tocado.

## Da avaliacao-e-correcao, tarefa 6.0 (a rotina que encerra a prova vencida), fora dela

- [ ] (avaliacao-e-correcao, 6.0, tenancy-guardian, 2ª) **`escolasComProvaVencida` com `toEqual` na lista exata** (`apps/worker/test/encerrar-provas.int.test.ts`, perto da linha 828): hoje o caso só confere que cada item é um id no formato de UUID; a lista exata das escolas do caso prova mais. O revisor diz que não bloqueia.
- [ ] (avaliacao-e-correcao, 6.0, privacy-guardian, 2ª) **Comentário de `leituraDesde(desde ?? new Date())`** (`packages/core/src/atividade/encerramento.ts`, perto da linha 53): dizer que a hora da máquina só serve para cortar a leitura quando não há tentativa nem janela, e que o resultado não muda. Só texto.
- [ ] (avaliacao-e-correcao, 6.0, infra-guardian e revisor-geral, 2ª) **Número velho na Tech Spec §7c** (`techspec.md`, linha da Carga): o PUT da volta cita p95 de "1,62 s", e a rodada que vale mediu 4,98 s (`put_da_volta_ms`). Texto da Tech Spec: só muda por triagem do Arquiteto.
- [ ] (avaliacao-e-correcao, 6.0, test-engineer, 2ª) **`cenarios.md` §5: "o controle de 150 s prova isso"**: o controle `fila_da_volta` reprova por construção (a queda é mais longa que a que o k6 conhece), e o texto pode dizer isso. Só muda por triagem do Arquiteto.
- [ ] (avaliacao-e-correcao, 6.0, infra-guardian, 2ª) **`registrarFalha` do k6 aceita o 503 sem olhar o `Retry-After`** (`infra/k6/prova-online.js`, perto das linhas 115 a 118): `cenarios.md` §5 diz "503 com `Retry-After`". Muda o script de carga e pede nova rodada registrada; faz junto da carga depois da 12.3.
- [ ] (avaliacao-e-correcao, 6.0, test-engineer, 2ª) **Teste que guarde a largura da janela da volta** (`infra/test/carga-prova.test.ts`): `FIM_DA_JANELA_DA_VOLTA_S = FIM_DA_QUEDA_S + LIMITE_DA_VOLTA_S` não é lida por teste (o `constante()` só lê literal), e alargar a janela não deixaria nada vermelho. Hoje o controle de 600 ms ainda reprovaria.
- [ ] (avaliacao-e-correcao, 6.0, infra-guardian, revisor-geral e test-engineer, 2ª) **Ler o load antes dos controles negativos da carga** (junto da carga depois da 12.3, `12_task.md`): na rodada da 6.0 só o load da rodada verde foi lido, e a linha "Carga [C]" avisa que o dos controles não foi.

- [ ] (avaliacao-e-correcao, 6.0, conformidade-reviewer, 1ª) **Citar a rotina no `fazSozinha` de `correcao_de_objetiva`** (`packages/shared/src/time/funcoes.ts:48`): o texto que a coordenação lê não fala do encerramento da prova pelo limite; arquivo que a 6.0 não toca e texto da regra 70, item 5. Dono: Arquiteto, com o Orquestrador
- [ ] (avaliacao-e-correcao, 6.0, tenancy-guardian, 1ª) **Amarrar `anoLetivoId` no join de `entrega` em `historicoAprovado`** (`packages/core/src/atividade/correcao-de-objetiva.repository.ts`): já era assim antes e não vaza (a `correcao` é filtrada pelo ano); a mutação seria equivalente. Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 6.0, privacy-guardian, 1ª) **Guarda ou teste que impeça copiar o padrão da pasta `0o777` com tokens** (`infra/scripts/carga-prova.ts`): hoje contido (sessão sintética, pasta apagada no `finally`). Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 6.0, infra-guardian e revisor-geral, 1ª) **Laço de 200 em `vencidasDaEscola`** (`provas-vencidas.repository.ts`): escola com mais de 200 provas vencidas ainda não no fim efetivo repete as mesmas 200; improvável na escala do piloto, e mexe no comportamento do laço. Dono: Arquiteto
- [ ] (avaliacao-e-correcao, 6.0, infra-guardian, 1ª) **Custo do gauge `prova_aberta_alem_do_fim`:** três consultas por prova candidata, até 200 por escola, a cada 5 min; medir se o `worker-lote` ficar disputado. Dono: validação da funcionalidade
- [ ] (avaliacao-e-correcao, 6.0, test-engineer, 1ª) **(j), (l) e (c) de `apps/worker/test/encerrar-provas.int.test.ts` pelas rotas reais** (`rotas.estender`, o tique do `PulsoRepository`, o PUT) com `WriteBlockTrigger`, em vez do SQL à mão: reescreve três casos e não muda o que a tarefa entrega. Dono: validação da funcionalidade

- [ ] (avaliacao-e-correcao, 9.0, conformidade-reviewer, 1ª) **Caso da rotina da 6.0 sobre uma segunda chamada vencida** (`apps/worker/test/encerrar-provas.int.test.ts`): a rotina encerra a segunda chamada no fim efetivo e o lote nasce `pendente`, separado do da original; o caminho do lote é o mesmo, genérico por aplicação, e a bancada é a do encerramento por relógio da 6.0.
- [ ] (avaliacao-e-correcao, 9.0, infra-guardian, 1ª) **`EXPLAIN` da consulta da `prova` e do PUT com o alcance novo do convocado** (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`): exige expor a consulta só para o `.toSQL()`, como a recomendação equivalente da 7.0; a chave única `(escola_id, atividade_aplicada_id, aluno_id)` cobre o `exists`, segundo o infra-guardian.
- [ ] (avaliacao-e-correcao, 9.0, privacy-guardian, 1ª) **Registrar na AIA da correção de objetiva (ou no dossiê) por que a auditoria `atividade.segunda_chamada_aplicada` não leva o id do aluno** e não aparece no arquivo do titular: o ato chega ao titular pela linha do convocado (D85).
- [ ] (avaliacao-e-correcao, 9.0, test-engineer, 1ª) **Professora com duas disciplinas na mesma turma reabrindo pela disciplina errada** (`apps/api/src/atividade/segunda-chamada.int.test.ts`): o caso `a.deFisica` já prova o termo da disciplina do vínculo, e a mesma pessoa com duas disciplinas é só outra sessão.
- [ ] (avaliacao-e-correcao, 9.0, test-engineer, 1ª) **Aluno que entrou na turma depois da original, sem tentativa, convocável** (`apps/api/src/atividade/segunda-chamada.int.test.ts`): a regra "turma atual" é a do `alunosDaTurmaEntre`, e o transferido, o pendente e o do 2ºC já provam o termo da turma.
- [ ] (avaliacao-e-correcao, 9.0, revisor-geral, conformidade-reviewer, privacy-guardian e tenancy-guardian, 2ª) **Os dois docblocks e a frase do item 1 da autoconferência ainda dizem "não enviou a original"** (`apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts:14`, "Quem é convocado"; `atividade-aplicada.repository.ts:414`, `saveConvocados`; e, em `9_task.md`, "os cinco termos do `quemEnviou`"): a regra agora é "não enviou a original nem nenhuma segunda chamada dela", com a junção e o `or`. É só comentário e texto; acertar os três de uma vez.
- [ ] (avaliacao-e-correcao, 9.0, infra-guardian e test-engineer, 2ª) **Corrida estreita no `quemEnviou` e a frase "o pedido que vai ser recusado não trava nada"** (`segunda-chamada.service.ts`): a professora abre uma segunda chamada enquanto a anterior ainda está aberta e sendo encerrada; a leitura sem trava pode convocar duas vezes quem vence sem enviar. Caminhos: `for update` na segunda chamada aberta da original antes do `quemEnviou`, ou refazer o `quemEnviou` depois do `insert`; junto, um caso com `WriteBlockTrigger` no `update` do encerramento e um teste de espera na trava do artefato (`esperarNaTrava`) que prove a ordem do comentário, ou o comentário passa a dizer só a ordem.
- [ ] (avaliacao-e-correcao, 9.0, test-engineer, 2ª) **Em `'a leitura sem trava'` conferir também o `id`, se a leitura o devolver** (`apps/api/src/atividade/segunda-chamada.int.test.ts`, caso `nos repositories`): o caso confere `estado` e `avaliativa`; a lista e a prova conferem o id. Só arquivo de teste; na próxima vez que o arquivo for aberto.
- [ ] (avaliacao-e-correcao, 12.0, frontend-reviewer, 1ª) **Título da tarefa cortado a 360 px com o "Abre em…" na linha** (`areas/aluno/Atividades.tsx`, `LinhaDaTarefa`): dois títulos parecidos ("Cinemática: lista sintét…", "Estequiometria: lista si…") ficam indistinguíveis. O `ListItem` tem `tituloEmDuasLinhas`, mas o contrato dele (`ListItem.tsx` e `docs/interface.md` 10.2) reserva a prop ao título **fixo e curto**, e o que vem de dado (nome, atividade) segue em uma linha; usá-la na lista é mudar essa regra da peça, que é de todas as telas. Dono: Arquiteto (a regra do `ListItem` e a pele, D72, D80).
- [ ] (avaliacao-e-correcao, 12.0, tenancy-guardian, 1ª) **Teste de outra escola só para `GET …/tempo`** (`apps/api`): nenhum caso de outra escola casa com ele; entra na tarefa de servidor que tocar o endpoint de novo (a 12.0 não altera `apps/api`).
- [ ] (avaliacao-e-correcao, 12.0, frontend-reviewer, 1ª) **"Começar" com a variante `oficial` (grafite)** (`AntesDeComecar.tsx`): `button-variants.ts` a reserva para decisão oficial; o revisor sugere `primario`. Escolha da pele (D72, D80), muda o botão no guia inteiro, e não só nesta tela. Dono: Arquiteto.
- [ ] (avaliacao-e-correcao, 12.0, frontend-reviewer, 1ª) **"Chame o professor" convive com "quem dá a aula" na mesma tela** (`areas/aluno/atividade.ts`): unificar o vocabulário. Mexe em texto de tela que os casos da tabela citam por extenso; decisão de redação, dono: Arquiteto.
- [ ] (avaliacao-e-correcao, 12.0, infra-guardian, 1ª) **`refetchOnReconnect: false` em `tempoDaProvaQueryOptions`, ou o tempo também esperar o sorteio de 0 a 5 s** na volta da rede: muda o tráfego da volta e precisa de medida no k6; junto da tarefa de carga (§7c da Tech Spec).
- [ ] (avaliacao-e-correcao, 12.0, infra-guardian e revisor-geral, 1ª) **`staleTime` na query do tempo, ou semear o cache de `provaEmFocoQueryOptions` com o que a porta já leu**, para o "Começar" e o voltar à prova em andamento não lerem duas vezes: muda o número de chamadas no caminho quente da manhã e precisa ser medido; junto da linha acima.
- [ ] (avaliacao-e-correcao, 12.0, infra-guardian, 1ª) **O k6 (`infra/k6/prova-online.js`) lê o tempo só a cada 30 s**, e o app lê também ao montar, depois do "Começar", ao voltar o foco e ao voltar a rede: alinhar na tarefa de carga.
- [ ] (avaliacao-e-correcao, 12.0, revisor-geral, 1ª) **`FUSO_DA_ESCOLA` e `horaNaEscola` (`areas/aluno/atividades.ts`) repetem os de `areas/professor/atividades/prova-online.ts`**: descer para `apps/web/src/format.ts`. Refatoramento que atravessa duas áreas, fora do que a 12.0 toca.
- [ ] (avaliacao-e-correcao, 12.0, revisor-geral, 1ª) **"Ela fecha às HH:MM" (`AntesDeComecar.tsx`) não está em `cenarios.md` §4** e não diz o dia quando a janela fecha em outro dia. Texto de tela, dono: Arquiteto.
- [ ] (avaliacao-e-correcao, 12.0, revisor-geral, 1ª) **Quando o "Começar" recebe resposta sem `comecou`, a tela não navega nem diz nada** (`AntesDeComecar.tsx`): comportamento novo da tela de erro; a resposta fora do contrato já cai em `RespostaForaDoContrato`.
- [ ] (avaliacao-e-correcao, 12.0, conformidade-reviewer, 1ª) **A AIA da F6 deve registrar que o `blur` também conta quando o foco vai à barra do navegador, ao shelf do ChromeOS ou a uma notificação** (`docs/aia/`): a 12.0 não escreve AIA.
- [ ] (avaliacao-e-correcao, 12.0, infra-guardian, 2ª) **`aoAbrirSessao` chama `tryAgora` em todas as filas de saída ao mesmo tempo**, sem o sorteio de 0 a 5 s do `online` (`fila-de-saidas.ts`): só pesa se a sessão voltar para a escola toda junta (um deploy que derrube a sessão de todos); junto da tarefa de carga.
- [ ] (avaliacao-e-correcao, 12.0, revisor-geral, 2ª) **O passo 4 do roteiro diz "Bruno (Aluno 2) responde e envia" sem citar o Começar** (`docs/roteiro-da-demonstracao.md`): escrever "Bruno começa, responde e envia", na próxima vez que o roteiro for tocado.
- [ ] (avaliacao-e-correcao, 12.0, revisor-geral, 2ª) **`montarCenaEmbaralhada` (`e2e/aluno-prova.spec.ts`) refaz a aplicação até 6 vezes**: um sorteio determinístico no seed tiraria o laço; depende de a API aceitar a ordem no seed, e a chance de esgotar as tentativas é desprezível.
- [ ] (avaliacao-e-correcao, 12.0, tenancy-guardian, 2ª) **Falta, na lista de Tarefas, um caso que prove que a contagem "N respostas ainda não chegaram" da primeira pessoa não aparece na lista da segunda depois do `sair()`** (`Atividades.test.tsx`): a fila de saídas e a de respostas já têm o caso do recomeço.
- [ ] (avaliacao-e-correcao, 12.0, privacy-guardian, 2ª) **Citar, no comentário de `fila-de-respostas.ts` (a limpeza do `aoTrocarDeSessao`), o caso de teste que a prova**, como já se fez na fila de saídas: na próxima vez que o arquivo for tocado.
- [ ] (avaliacao-e-correcao, 12.0, privacy-guardian e test-engineer, 2ª) **`ProvaEmFoco.test.tsx` prepara `/\/v1\/sessao\/sair/` e `/\/v1\/sessao$/`, e o `sair()` faz `DELETE /v1/sessao`**: o caso passa pelo `catch` e pelo `finally`; alinhar os dois casos. Limpeza de teste.
- [ ] (avaliacao-e-correcao, 12.0, test-engineer, 2ª) **Folga estreita para a mutação da extensão** (`ProvaEmFoco.test.tsx`, o caso de relógio falso com `shouldAdvanceTime`): conferir `expect(puts(rede)).toHaveLength(2)` logo depois do `passar(700)`, ou dar ao `waitFor` um `timeout` de 200 ms; só o mutante pode ficar verde em máquina carregada.
- [ ] (avaliacao-e-correcao, 12.0, test-engineer, 2ª) **Comentário errado em `ProvaEmFoco.test.tsx`: "o menor recuo … é de 1,1 s"**, mas `esperaAntesDeTentar(1)` com o sorteio em 0 dá 1,5 s.
- [ ] (avaliacao-e-correcao, 12.0, test-engineer, 2ª) **A linha "Recomeço" da tabela de testes do `12_task.md` só cita o caso da resposta**: os dois casos novos de saída aparecem nos blocos de mutação e em nenhuma linha; acertar quando o documento for tocado de novo.
- [ ] (avaliacao-e-correcao, 12.0, test-engineer, 2ª) **O bloco de mutação que remove só o `clear()` do `aoTrocarDeSessao` não tem a linha `falha:`** (`12_task.md`): o bloco funciona; falta dizer qual asserção o pega (a saída da segunda que tem de chegar, `toHaveLength(1)`).
- [ ] (correção 2026-11-28-e2e-componente-bncc-no-prazo, test-engineer, 1ª) **O outro caso de duas pessoas na Estrutura** (`e2e/estrutura.spec.ts:882`, `:891` e `:922`) segue com `entrarComoCoordenacaoNaMesmaAba` nas duas entradas, e paga a configuração do segundo fator pela tela duas vezes: medir no celular (31,8 s no portão de 28/11, com prazo próprio) e, se estiver perto do prazo, aplicar a mesma receita (`configurarSegundoFatorPelaApi` da segunda pessoa, entrada dela pela tela).
- [ ] (correção 2026-11-28-encerrar-provas-explain-banco-acumulado, revisor-geral e outros cinco, 1ª) **As mesmas somas de `Rows Removed by Filter` de todos os nós** em `apps/despachante/test/janela.int.test.ts:279` e `apps/despachante/test/slots.int.test.ts:554`: passam hoje, mas dependem do que o banco acumulou se o plano ganhar junção com tabela que cresce; aplicar a receita de `removidasNoFiltro(no, tabela)` de `apps/worker/test/encerrar-provas.int.test.ts`. Observação (test-engineer): em plano com Nested Loop, `Rows Removed by Filter` do lado interno é a média por iteração, e a conta passaria a ser `Rows Removed by Filter * Actual Loops` se a consulta global ganhar junção que ponha `atividade_aplicada` do lado interno (o plano medido hoje não tem esse formato).

## Da correção 2026-11-28-enviaram-conta-a-vencida, fora dela

- [ ] (correção 2026-11-28-enviaram-conta-a-vencida, revisor-geral e conformidade-reviewer, 1ª) **`extensoesDaAplicacao`, `indisponibilidadesDesde` e `ultimoPulsoDaApi` moram em `acompanhamento.repository.ts` e o `atividade-aplicada.repository.ts` os importa:** o limite da tentativa tem três leitores (o acompanhamento, a contagem `enviaram` e o resto da prova), e os trechos de SQL dele cabem num arquivo próprio do limite. Move o arquivo e os imports de três consumidores, e as mutações do documento mudam de arquivo. Dono: a tarefa que tocar de novo o limite da tentativa ou o acompanhamento
- [ ] (correção 2026-11-28-enviaram-conta-a-vencida, test-engineer, 1ª) **Caso da fronteira `limite === agora`** (Tech Spec §5.5, `limite <= now()`): a contagem `enviaram` e o acompanhamento (`agora > limite`) divergem por um instante exato. Provar a fronteira exigiria fixar o `now()` do banco, e o revisor não bloqueou. Dono: validação da funcionalidade, se o instante exato importar
- [ ] (correção 2026-11-28-enviaram-conta-a-vencida, conformidade-reviewer, 1ª) **A frase `oQueFazer` ("Os alunos estão respondendo…") quando ninguém mais tem tempo** (`apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`): com a contagem `enviaram` certa, a frase pode dizer o mesmo que o acompanhamento. É texto de tela, fora desta correção. Dono: a tarefa de tela que tocar `oQueFazer`
- [ ] (correção 2026-11-28-enviaram-conta-a-vencida, infra-guardian, 1ª) **A lista da professora, com prova aberta e quarenta tentativas, no cenário de carga da prova online:** `#contandoAsVencidas` faz uma consulta a mais por leitura de aplicação aberta (regra 80, item 10). Cenário de carga é outra tarefa. Dono: quando o cenário de carga da prova online for revisto, antes do piloto
- [ ] (correção 2026-11-28-enviaram-conta-a-vencida, privacy-guardian, 2ª) **Qualificar a coluna de fora dentro de `extensoesDaAplicacao`** (alias ou o nome da tabela, em vez de depender de o drizzle qualificar): um chamador futuro com uma tabela só não misturaria as extensões de provas da mesma escola. Hoje o JSDoc avisa que a consulta tem de juntar `atividade_aplicada`. Dono: a tarefa que tocar de novo `extensoesDaAplicacao`
- [ ] (correção 2026-11-28-roteiro-texto-do-tutor, test-engineer, 1ª) **Uma guarda que confira as frases entre aspas de `docs/roteiro-da-demonstracao.md` com as que `e2e/roteiro-da-demonstracao.spec.ts` espera**: o roteiro descolou da tela duas vezes sem nenhum teste perceber (a segunda foi o aviso do Tutor na prova com janela, passo 3). É guarda nova, desenho e não correção de texto: candidata à retro da funcionalidade.

## Do fechamento da avaliacao-e-correcao (F6), 28/11/2026

Pendências herdadas e menores das três rodadas de `tasks/prd-avaliacao-e-correcao/validacao.md`, levados pelo Orquestrador.

- [ ] (avaliacao-e-correcao, 3.0 e 6.0, conformidade-reviewer e privacy-guardian) **O lote mostrar qual tentativa foi enviada pelo limite**, como fato e não destaque (D70/D88), com a marca no `apresentado` da validação (D56), só o `envio` por correção, sem horário nem limite individual, e nada à coordenação. A F6 não exige (RF5 é do aluno, feito na 12.0). Dono: F6d (correcao-e-atencao), no PRD/Tech Spec, junto dos destaques da D88
- [ ] (correção 2026-11-27-pool-503, conformidade-reviewer, 1ª) **Caso em que o 503 cai no meio de uma rota que grava aprovação (nota ou entrega)**, provando que repetir não cria segundo registro de validação. O erro nasce antes de qualquer consulta (`pool.ts`, `conectar`), o que o `pool.test.ts` já prova. Dono: a próxima tarefa que tocar rota de aprovação
- [ ] (correção 2026-11-27-pool-503, privacy-guardian, 1ª) **`apps/api/src/ops/*.ts` escrevem `erro.message` no terminal do operador.** Anterior à correção; com o erro novo é neutro ou melhor. Dono: a próxima tarefa que tocar `ops/`
- [ ] (correção 2026-11-27-pool-503, revisor-geral, 1ª) **`summarize-error.ts:26`: o `postgresErrorIn` desce um nível só**, e o SQLSTATE 53300 some do log quando o Drizzle embrulha o `SemConexaoComOBancoError`. A perda é de diagnóstico; pede teste do 53300 embrulhado. Dono: correção própria
- [ ] (avaliacao-e-correcao, diagnóstico d55, Arquiteto 2 com a decisão do Joaquim de 23/11/2026) **Alternativa C: a rubrica pelo cartão da ferramenta, sem conversa livre e sem modelo**, com o enunciado em campo próprio, como requisito do PRD da F7 mínima. Dono: Arquiteto, no PRD da F7
- [ ] (correção 2026-11-23-explain-semana-itens, tenancy-guardian, 1ª) **A regex `/escola_id.*turma_id/` não exige `ano_letivo_id`** (`semana-itens.int.test.ts`); o índice da `entrega` não tem o ano, e exigiria regex por tabela. Dono: a próxima tarefa que tocar o teste
- [ ] (correção 2026-11-23-explain-semana-itens, infra-guardian e test-engineer, 1ª) **Trocar a lista fixa de nomes de índice por uma regra** (qualquer índice da tabela cuja condição traga `escola_id` e `turma_id`). Dono: a próxima tarefa que tocar o teste
- [ ] (correção 2026-11-28-extensao-explain-banco-acumulado, Mesa, 2ª) **O `rowCount` do volume como mensagem do `expect` do EXPLAIN** em `apps/api/src/atividade/extensao.int.test.ts`. Dono: a próxima tarefa que tocar o arquivo
- [ ] (avaliacao-e-correcao, validação rodada 1 e 2, menor) **O cenário RF4 "A grava depois do limite antigo e B recebe `TEMPO_ESGOTADO`" sem caso pelo PUT, e a fronteira exata do `>` do tempo esgotado sem caso** (`prova-online-aluno.int.test.ts:367`; vieram do "Sem aplicar" do `5_task.md`). Dono: F6d, na tarefa que tocar o arquivo
- [ ] (avaliacao-e-correcao, validação rodada 1 e 2, menor) **Riscar a pergunta 2 do PRD §10** (o texto do aviso fixo), que segue aberta embora o texto siga a D88 e o `8_task.md` o dê como aprovado. Dono: Arquiteto
- [ ] (avaliacao-e-correcao, validação rodada 1 e 2, menor) **A métrica "provas com duração por mês, por escola" do PRD §9 não existe**; sai de `atividade_aplicada.duracao_min`. Dono: F12, junto dos indicadores
- [ ] (avaliacao-e-correcao, validação rodada 1 e 2, menor; aceito) **A saída da aba lê o envio sem trava** (`minha-atividade.service.ts:301-319`): uma saída pode somar 1 depois de o `enviar` gravar. Aceito como está; registrado para não se perder. Dono: nenhum, salvo se algo passar a ler a contagem
- [x] (avaliacao-e-correcao, validação rodada 2, menor; correção 2026-11-28-textos-do-tutor-na-prova, test-engineer, 2ª) **"o Tutor fica pausado para a turma … (ou até o fim do tempo de quem recebeu mais)"** (`apps/web/src/areas/professor/atividades/aprovar.ts:141` e `:151`) sugere a turma travada até o último aluno, e a trava é por aluno. Redação sugerida: "…até a prova fechar (para quem tem mais tempo, até o fim do tempo dele)". Dono: a próxima tarefa que tocar `aprovar.ts` **Feito na 14.0** (discursiva-e-redacao): `aprovar.ts`, o `e2e/professor-aplicacao.spec.ts` e o texto da prova aberta já dizem a redação nova.
- [ ] (avaliacao-e-correcao, validação rodada 2, menor; correção 2026-11-28-textos-do-tutor-na-prova, frontend-reviewer, 2ª) **O título do caso `apps/web/src/areas/aluno/atividades.test.ts:42` ainda diz "até o fim do tempo dele"**; as asserções já são as novas. Dono: a próxima tarefa que tocar o arquivo
- [ ] (avaliacao-e-correcao, validação rodada 2, menor; correção 2026-11-28-textos-do-tutor-na-prova, cinco revisores, 1ª) **A vitrine cheia semear uma avaliativa aberta com janela**, para o aviso do Tutor na prova aparecer em foto (a linha "(Telas do aluno, 3.0) A vitrine cheia semeia atividade aplicada" cobre a vitrine, sem a janela). Dono: junto daquela linha
- [ ] (avaliacao-e-correcao, validação rodada 2, menor, frontend) **No celular, com enunciado de três linhas, o "Enviar a prova" fica cortado pela metade** na borda do miolo (`ProvaEmFoco.tsx`, a barra de baixo), e "Para sair, use Sair da prova" sai de vista; o miolo rola e o botão é alcançável. Dono: a próxima tarefa que tocar a tela de foco
- [ ] (avaliacao-e-correcao, validação rodada 2, menor, frontend) **A 360 px o título da lista do aluno vai com reticências** (`apps/web/src/components/ui/ListItem.tsx:64`), e provas de título parecido ficam iguais (a segunda chamada tem o título da original). Anterior à F6. Dono: a próxima tarefa que tocar a lista do aluno
- [ ] (avaliacao-e-correcao, validação rodada 3, menor) **`e2e/professor-prova.spec.ts` perto do prazo com a máquina carregada** (`:138` em 21,6 e 23,5 s, `:90` em 16,7 e 19,1 s, contra 30 s no chromebook; de 7,4 a 12,3 s com a máquina calma), somado aos três casos entre 14 e 16 s do relatório da 11.0 e ao `e2e/aluno-prova.spec.ts:123` (15,2 s). Dono: o lote de e2e perto do prazo
- [ ] (censo do e2e do fechamento da avaliacao-e-correcao, execução 46167303996, `96a674d`, 28/11/2026, dívida da develop) **Catorze casos acima de dois terços do prazo, nenhum acima de
      90%:** `alocacao.spec.ts:85` (75,9 e 71,4 s de 90, o mais perto: 84%), `escola-e-vinculos.spec.ts:211` (26,2 e 24,5 s de 30, 87%) e `:271` (22,9 e 21,4 s),
      `titulo-da-tela.spec.ts:138` (23,3 e 21,9 s), `tokens.spec.ts:215` (22,7 e 21,0 s), `convite.spec.ts:118` (20,9 e 20,7 s) e `estrutura.spec.ts:586` (20,4 e
      20,2 s). O `estrutura.spec.ts` foi tocado pela F6 só nos imports e nas linhas 1155 a 1165, sem mudar o `:586`, que já estava no censo da X6 (20,1 s): fica como
      dívida, como o `pedidos-do-titular.spec.ts:338` da X6. Encurtar ou dividir quando o arquivo for tocado (dono: Implementador)

## Da prova no papel (F6b), tarefa 1.0, fora dela

Recomendações dos revisores da 1.0 (`tasks/prd-prova-no-papel/1_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 1.0, conformidade-reviewer, 1ª) **Nenhuma consulta agrega por `registrada_por` (D45, D64).** Quando a F12 trouxer os indicadores de professor, um caso que prove que nenhum indicador conta o que o professor registrou na prova no papel (`resposta_atividade.registrada_por`): quem lança é professor, e a soma por professor seria indicador de professor. Não há indicador de professor na tarefa. **A 7.0 acrescenta as contagens `origemDasRespostas` (`lidas`, `conferidas`, `manuais`) do registro da validação: o mesmo caso da F12 prova que nenhuma consulta as soma entre lotes por professor, em especial `manuais` e `conferidas`**, porque a soma ao longo do tempo seria um indicador de quanto o professor lança à mão ou confere (D45, D64). Dono: F12.
- [x] (prova-no-papel, 1.0, conformidade-reviewer, 1ª) **A 7.0 confere que `conferida` não prova o que o professor viu (D56, AIA §1.10).** No registro da validação, deixar visível à coordenação que a origem `conferida` diz que o professor resolveu a dúvida na tela, não que ele abriu o que foi mostrado. Dono: Implementador da tarefa 7.0 de prova-no-papel. Feito na 7.0: o docblock de `loteApresentadoSchema.origemDasRespostas` e a `techspec.md` §5 (passo 6) dizem que `conferidas` é a letra escolhida na tela, e não a abertura do recorte; a tela do lote (17.0) deve repetir isso no texto.
- [ ] (prova-no-papel, 1.0, privacy-guardian, 1ª) **Decidir se o arquivo do professor ganha uma leitura `where registrada_por = titular`** (só id, aplicação, questão e data), e registrar a decisão na linha 63 do `docs/lgpd.md`. Muda o que o arquivo do titular entrega (§7 da Tech Spec). Dono: Arquiteto.
- [ ] (prova-no-papel, 1.0, privacy-guardian, 1ª) **Dizer na linha 63 do `docs/lgpd.md` que o id do professor eliminado fica órfão em `registrada_por`** (sem FK, como `aplicada_por`: a resposta não some com ele). Entra junto da decisão acima. Dono: Arquiteto.
- [x] (prova-no-papel, 1.0, privacy-guardian, 1ª) **Usar o gerador do código da folha nos testes do arquivo e do expurgo** (`arquivo-do-titular.int.test.ts` e `expurgo-da-escola.int.test.ts`, inclusive a fábrica `codigo()` do caso da folha sem tentativa, montam o código com `randomUUID` cortado, não com o base32 de Crockford do schema). Quando a 2.0 trouxer o gerador. Dono: Implementador da tarefa 2.0 de prova-no-papel.
- [x] (prova-no-papel, 1.0, infra-guardian, 1ª) **`modo` e `versoes` imutáveis depois da criação da aplicação** (gatilho ou check): hoje um `update` pode trocar o modo de uma aplicação com tentativas. Muda o comportamento e o contrato da §3. Dono: Implementador da tarefa que grava a aplicação do papel (3.0 em diante), com o Arquiteto. Decidido (Arquiteto, 29/11): gatilho `atividade_aplicada_modo_imutavel` na 0071, techspec §3; feito na 3.0 (3.5).
- [x] (prova-no-papel, 1.0, infra-guardian e revisor-geral, 1ª) **Recusar também o sentido inverso: `envio = 'papel'` em tentativa de aplicação online.** O gatilho `tentativa_atividade_envio_do_modo` só cobre o papel exigindo o envio `papel`. Muda a §3. Dono: Arquiteto, a decidir antes da 3.0. Decidido (Arquiteto, 29/11): o gatilho vale nos dois sentidos, na 0071, techspec §3; feito na 3.0 (3.5).
- [ ] (prova-no-papel, 1.0, infra-guardian, 1ª) **Acrescentar `modo` ao predicado do índice parcial `atividade_aplicada_prova_aberta_idx`** se a prova no papel vencida e esquecida virar comum e o índice passar a varrer papel à toa. Sem custo com o volume de hoje. Dono: infra, se a medida de `prova.aberta_alem_do_fim` ou a consulta das vencidas mostrar o custo.
- [ ] (prova-no-papel, 1.0, infra-guardian, revisor-geral e test-engineer, 1ª) **Repetir a carga da 1.5 com as três condições do runbook** ("Quando a carga vale como registro": máquina calma, hash nas duas pontas, `cpu.stat` das duas APIs lido) e sem o compose de teste de pé, antes de citá-la como capacidade; a rodada de 29/11/2026 vale só como comparação entre a base e a 0070. Dono: infra, na próxima carga da prova.

## Da prova no papel (F6b), tarefa 2.0, fora dela

Recomendações dos revisores da 2.0 (`tasks/prd-prova-no-papel/2_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 2.0, infra-guardian, 1ª) **Colisão de dois códigos de folha sai como `CONFLITO`.** Gerar um novo código uma vez, dentro da transação, antes de desistir. Muda o comportamento do aplicar, e a chance é desprezível com 60 bits. Dono: Implementador da 3.0 em diante, se a medida pedir.
- [ ] (prova-no-papel, 2.0, infra-guardian, 1ª) **`jsonb_array_length(conteudo -> 'questoes')` sem `jsonb_typeof`** em `atividade-aplicada.repository.ts`. Muda o comportamento com artefato de formato fora do esperado; o artefato não objetivo já é recusado depois da leitura. Dono: Implementador.
- [x] (prova-no-papel, 2.0, infra-guardian, 1ª) **Teto de linhas em `saveFolhas`, com `InvariantException`.** Cria regra nova (um teto que a spec não declara); hoje o tamanho da turma limita. Dono: Arquiteto. Decidido (Arquiteto, 29/11): sem teto próprio; a turma limita, e o da prova é o do lote (200), techspec §7c. Nada a fazer.
- [ ] (prova-no-papel, 2.0, revisor-geral, 1ª) **`embaralharLista` e `ordemOriginal` em `distribuicao.ts` repetem `permutar` e `identidade` de `minha-atividade/ordem-da-prova.ts`.** Exportar os dois mexe em arquivo de outro módulo, fora dos "Arquivos previstos" da 2.0. Dono: Implementador, numa tarefa que já toque `minha-atividade/`.
- [x] (prova-no-papel, 2.0, revisor-geral, 1ª) **Duas versões podem sair com a mesma ordem** (quase certo com 1 ou 2 questões e só "embaralhar questões"). Decidir entre sortear de novo ou exigir um mínimo de questões muda o desenho da §5.1. Dono: Arquiteto. Decidido (Arquiteto, 29/11): sorteia de novo a repetida; acima das ordens possíveis (n! sem alternativas), `ENTRADA_INVALIDA`, techspec §5 passo 1; feito na 3.0 (3.5).
- [x] (prova-no-papel, 2.0, revisor-geral e test-engineer, 1ª) **A recusa do papel vem antes da do estado em `extensao.service.ts`:** o papel já encerrado responde `ENTRADA_INVALIDA`, e não `ATIVIDADE_ENCERRADA`. A §4 da Tech Spec diz `ENTRADA_INVALIDA` sem condição de estado; decidir qual vale e cobrir com um caso. Dono: Arquiteto. Decidido (Arquiteto, 29/11): vale a ordem de hoje, `ENTRADA_INVALIDA` em qualquer estado, techspec §4; o caso entra na 3.0 (3.5).
- [x] (prova-no-papel, 2.0, todos os revisores, 2ª) **`atividade.aplicada` › `depois`: `versoes: z.number().nullable()` aceita fração, zero e acima de 4** (`packages/core/src/auditoria/acoes.ts`). Trocar por `z.number().int().min(VERSOES_MINIMAS_DA_PROVA_NO_PAPEL).max(VERSOES_MAXIMAS_DA_PROVA_NO_PAPEL).nullable()` e, se der, amarrar `versoes` ao `modo` (nulo na online, preenchido no papel, por `z.discriminatedUnion`). O valor chega do pedido já validado; cada limite novo pede bloco em "Mutações". Dono: Implementador da 3.0.
- [ ] (prova-no-papel, 2.0, infra-guardian, revisor-geral e test-engineer, 2ª) **Devolver o `.max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE)` às listas de marcas** de `lerFolhaRequestSchema` e `lancarRespostasRequestSchema` (`prova-no-papel.ts`), como corte barato antes do `refine`, ou deixar escrito no comentário o motivo de ele não existir. Hoje a posição de 1 a 20 e o `semPosicaoRepetida` já limitam a lista. Dono: Implementador da 5.0.
- [ ] (prova-no-papel, 2.0, test-engineer, 2ª) **Pôr o `200` do roteiro numa constante com nome** em `aplicar-no-papel.int.test.ts` (a conta `200 - (ativos - 1)` do caso da versão única). Só legibilidade.
- [ ] (prova-no-papel, 2.0, revisor-geral, 2ª) **O Arquiteto decide a ordem das recusas em `extensao.service.ts` antes da 3.0** (item já registrado acima). Dono: Arquiteto, levado pelo Orquestrador.

## Da prova no papel (F6b), tarefa 9.0, fora dela

Recomendações dos revisores da 9.0 (`tasks/prd-prova-no-papel/9_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 9.0, infra-guardian, 1ª) **Teste com `EXPLAIN` do `GET /papel/folhas` na segunda chamada**, para fixar o uso do índice `convocado_da_segunda_chamada_um_por_aluno` (`folhas.repository.ts`, `canTerAPrimeiraFolha`).
      Teste de plano é frágil à versão do Postgres e ao tamanho da massa; o tamanho da turma limita a lista e, por leitura, está certo. A tarefa que mexer na lista de novo o revê (dono: Implementador)
- [ ] (prova-no-papel, 9.0, test-engineer, 1ª) **Convocado transferido depois da convocação: sai da lista, e a reimpressão dá `404`.** As cláusulas são as da primeira chamada, já testadas lá; o caso fecha a borda "aluno
      transferido" do lado do convocado e pode vir com o painel (12.0) (dono: Implementador)

- [ ] (prova-no-papel, 9.0, tenancy-guardian, infra-guardian, revisor-geral e test-engineer, 2ª) **Acabamento do teste de concorrência e dos comentários da segunda chamada no papel.** (a) `segunda-chamada-no-papel.int.test.ts`: passar o id da original
      ao `quando` do `WriteBlockTrigger` como parâmetro, se o helper aceitar, e usar a constante `dela` nas asserções do caso dos dois `POST /segunda-chamada`, que repetem o filtro por extenso; (b) no caso do código da segunda chamada lido na
      original encerrada, um comentário dizendo que o `404` vem da recusa da prova encerrada (`prova-no-papel.service.ts`, `FOLHA_NAO_E_DESTA_PROVA` por `estado !== 'aberta'`) e que o escopo do código por aplicação é provado pelo caso anterior; (c) `folhas.repository.ts`:
      `canTerAPrimeiraFolha` (trecho de SQL) e `canGanharAPrimeiraFolha` (método) têm nomes quase iguais, e vale escolher outro para o trecho; (d) `segunda-chamada.service.ts`: o comentário que diz que o banco recusa com `500` poderia citar o teste
      `no papel não há duração nem tempo adicional` (dono: Implementador da próxima tarefa que tocar esses arquivos)

## Da prova no papel (F6b), tarefa 11.0, fora dela

Recomendações dos revisores da 11.0 (`tasks/prd-prova-no-papel/11_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 11.0, privacy-guardian, 1ª) **No papel, o tempo adicional que o professor marcou antes de trocar de modo é descartado sem aviso.** Aviso curto sem citar aluno, ou uma linha
      na Tech Spec dizendo que foi decidido assim. É decisão de produto sobre a D35 e muda texto de tela (dono: Arquiteto)
- [ ] (prova-no-papel, 11.0, frontend-reviewer, 1ª) **A 1366 × 768, com os erros dos dois horários, o rodapé do diálogo "Aplicar à turma" fica parcialmente fora da janela.** O diálogo rola por
      dentro e a ação continua alcançável (o revisor disse que não bloqueia); conferir se o rodapé pode ficar fixo (dono: Implementador, quando a tela for tocada de novo)
- [ ] (prova-no-papel, 11.0, revisor-geral, 1ª) **Três textos novos só estão no código e no `docs/interface.md`**: `EFEITO_DE_APLICAR_NO_PAPEL`, "A prova é no dia e no horário que você disser, e o
      tempo é o da sala." e o trecho "no papel · N versões" do resumo. Entram na linha "Aplicar" do `cenarios.md` §5, documento da spec que o Validador confere (dono: Arquiteto)
## Da correção 2026-11-29-check-envio-na-0068 (o check do envio recriado pela 0070), fora dela

Recomendações dos revisores da correção (`tasks/correcoes/2026-11-29-check-envio-na-0068.md`, 1ª e 2ª rodada) que não entraram nela.

- [ ] (correção `2026-11-29-check-envio-na-0068`, revisor-geral e test-engineer, 1ª) **O teste da 0068 passa se uma migration posterior só apagar um check (`DROP CONSTRAINT`) sem recriar:** ele ainda acha o texto antigo numa migration mais velha (`prova-online.int.test.ts`, o caso "cada check que a migration cria está no schema com a mesma expressão…"). Acrescentar a asserção de que o último comando sobre o check não é um `DROP`. Nenhuma migration faz isso hoje. Dono: Implementador da primeira migration que apagar um check da 0068 sem recriar.
- [ ] (correção `2026-11-29-check-envio-na-0068`, test-engineer, 1ª) **`prova-no-papel.int.test.ts:142` e `:159` têm o mesmo defeito:** a 0070 só é conferida pelo texto do próprio arquivo, e o check que uma migration posterior recriar deixa o teste vermelho como deixou o da 0068. Ler a migration mais nova que escreve o check, como a correção faz em `prova-online.int.test.ts`. Dono: Implementador da tarefa de prova-no-papel que alterar esse arquivo, ou da primeira migration que recriar um check da 0070.
- [x] (prova-no-papel, 2.0, revisor-geral, 2ª) **O Arquiteto decide a ordem das recusas em `extensao.service.ts` antes da 3.0** (item já registrado acima). Dono: Arquiteto, levado pelo Orquestrador. Decidido (Arquiteto, 29/11), no item acima.
- [ ] (prova-no-papel, 3.0, tenancy-guardian e infra-guardian, 1ª) **A lista das folhas não é paginada e ordena em memória.** A turma mais os transferidos fica sob `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA` (200); se aparecer turma maior, registrar o teto e paginar. Hoje a lista acima do teto responde `ERRO_INTERNO` (o caso `a lista acima do teto` de `folhas.int.test.ts` prova o corpo curto e fixa o `500`: a saída futura é paginar ou devolver um erro tipado 4xx, e quem fizer isso troca a asserção; os 201 alunos do caso pesam na suíte). Dono: Implementador da 4.0, que reaproveita o método, ou quem achar a turma maior.
- [ ] (prova-no-papel, 3.0, infra-guardian, 1ª) **Trocar `DROP TRIGGER` + `CREATE TRIGGER` por `CREATE OR REPLACE TRIGGER`** na `0071` (Postgres 14+), depois de conferir a versão do Postgres de produção. Não bloqueia: o `lock_timeout` é de 5 s e o deploy é fora do horário letivo; trocar a migration sem a conferência é arriscar o que está provado. Dono: Implementador da próxima migration em `tentativa_atividade`, com a versão de produção conferida.
- [ ] (prova-no-papel, 3.0, infra-guardian, 1ª) **Registrar no `cenarios.md` que dois alunos que entram depois, reimpressos ao mesmo tempo, podem cair na mesma versão de menos folhas** (comportamento aceito: a diferença é de uma folha). O `cenarios.md` é documento da spec. Dono: Arquiteto, levado pelo Orquestrador.
- [ ] (prova-no-papel, 3.0, revisor-geral, 1ª) **Extrair o predicado do vínculo de aluno ativo** e usá-lo em `FolhasRepository.lista` e em `AtividadeAplicadaRepository.alunosDaTurmaEntre` e `alunosAtivosDaTurma` (hoje são três cópias do mesmo `where`, com os mesmos critérios e testes das duas rotas que provam a mesma turma). Mexe em `atividade-aplicada.repository.ts`, que a 3.0 só importa. Dono: Implementador da 4.0 ou da 9.0, a primeira que mexer nesse arquivo.
- [ ] (prova-no-papel, 3.0, revisor-geral, test-engineer, tenancy-guardian, privacy-guardian e infra-guardian, 2ª) **O `404` do `alunoId` e do código de folha é um só: `FOLHA_NAO_E_DESTA_PROVA`.** O id fora do formato de UUID responde `NAO_ENCONTRADO` (o `IdPipe`, da validação da rota) e o válido que não é desta prova responde `FOLHA_NAO_E_DESTA_PROVA`. (1) O Arquiteto escreve na `techspec.md` §4 que o id malformado é da validação da rota. (2) A 5.0 usa o mesmo `FOLHA_NAO_E_DESTA_PROVA` para o código de folha antigo, de outra aplicação, de outra escola e inexistente, com corpo inteiro igual, e o teste de isolamento dela inclui o código da escola B. Dono: Arquiteto (a §4) e Implementador da 5.0.
- [ ] (correção `2026-11-29-encerrar-provas-com-modo-imutavel`, test-engineer e infra-guardian, 1ª) **`encerrar-provas.int.test.ts` apaga o que cria no fim de cada `it` (`apagar(...)`), e o caso que falha no meio vaza a prova para o EXPLAIN do bloco dos índices** (foi o que fez o `expected 4 to be less than or equal to 1` da esteira 46286494509). Registrar os ids criados num `afterEach` (ou `finally`) em vez de `apagar` no fim do caso. Reestrutura vários casos e blocos do arquivo, por isso não entrou na correção. Dono: Implementador da próxima tarefa ou correção que alterar o arquivo.
- [ ] (correção `2026-11-30-encerrar-provas-banco-acumulado`, infra-guardian e test-engineer, 1ª e 2ª) **Limpeza do banco acumulado de integração e artefatos da escola A do bloco dos índices.** (1) Outras suítes deixaram 54 provas abertas e vencidas (de 28/11) que derrubaram o caso `…descem pelo índice da prova aberta`: uma limpeza ou um aviso no fim da suíte apontaria qual arquivo deixa prova aberta sem apagar. (2) Em `apps/worker/test/encerrar-provas.int.test.ts`, o `beforeAll` do bloco `os índices da rotina (EXPLAIN, §7c)` cria dois artefatos para a escola A (`criarAtividade(sessoes, a)`, as encerradas e a aberta) que o `afterAll` não apaga; a correção apagou só os da escola B. Dono: Implementador da próxima tarefa ou correção que alterar o arquivo, junto da linha acima.

## Da prova no papel (F6b), tarefa 14.0, fora dela

Recomendações dos revisores da 14.0 (`tasks/prd-prova-no-papel/14_task.md`, 1ª e 2ª rodadas) que não entraram na tarefa.

- [ ] (prova-no-papel, 14.0, conformidade-reviewer, 1ª) **`docs/regulacao.md`: dizer que a leitura óptica da prova no papel é determinística, sem IA (D83), e que a nota passa pela conferência e pelo lote (D33, D56).** Dono: dossiê de conformidade (D61)
- [ ] (prova-no-papel, 14.0, infra-guardian, 2ª) **O `.then` do listener de `message` em `leitor-folha.worker.ts` continua sem `.catch`.** Hoje nada fora do `try` do processador lança; entra se alguém puser código novo fora dele

## Da prova no papel (F6b), tarefa 4.0, fora dela

Recomendações dos revisores da 4.0 (`tasks/prd-prova-no-papel/4_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 4.0, tenancy-guardian, 1ª) **`alunosParaImprimir` não confere sozinho o vínculo do professor.** Prendê-lo ali por `#aplicacaoNoAlcance`, numa junção com `atividade_aplicada`. Muda a leitura do repository e o contrato dela (hoje o docblock diz que a aplicação já deve estar no alcance, e o caso "o repository, sozinho" cobre escola e ano)
- [ ] (prova-no-papel, 4.0, conformidade-reviewer, 1ª) **O `AVISO_DE_IA_NO_PDF` diz "que o exportou", e no caderno quem aplicou a prova foi o professor.** O aviso é do `pdf-do-artefato.ts`, compartilhado com o PDF do artefato e testado lá; o texto próprio do caderno entra na tarefa que tocar o aviso (texto de tela é de quem implementa)
- [ ] (prova-no-papel, 4.0, conformidade-reviewer e privacy-guardian, 1ª) **Dizer em `docs/lgpd.md` (linha 61) que o download dos cadernos não é "exportação" auditável (regra 20, item 10).** Decisão do `privacy-guardian` com o Arquiteto; `docs/lgpd.md` não é arquivo da 4.0
- [ ] (prova-no-papel, 4.0, infra-guardian, 1ª) **Cenário k6 "impressão às 7h20"** em `infra/k6/`, para dimensionar `PDFS_POR_INSTANCIA` e o momento da `api-2`
- [ ] (prova-no-papel, 4.0, infra-guardian, 1ª) **Registrar também a medida do PDF com 200 alunos (`MAXIMO_DE_ALUNOS_NO_LOTE`).** A 4.0 mede 45 alunos e 20 questões; o teto de 200 é medida nova e de mais tempo de suíte
- [ ] (prova-no-papel, 4.0, infra-guardian, 1ª) **Alerta de p95 de `prova_papel.pdf.duracao` acima de 2 s**, em `infra/`, com o parágrafo do runbook (hoje há painel e nenhum alerta)
- [ ] (prova-no-papel, 4.0, revisor-geral, 1ª) **O `cadernos.pdf` sai também para a aplicação já encerrada.** Pergunta de desenho, para o Arquiteto registrar na §4 se é intencional (a reimpressão depois do encerramento é recusada; o PDF, não)
- [ ] (prova-no-papel, 4.0, test-engineer, 1ª) **A medida [C] afirma 2 s e 100 ms em toda esteira.** Rever depois de a prova de 20 questões entrar (a folga medida na 4.0, com ela, é de cerca de 4 vezes no prazo de 2 s e 8 vezes no atraso de 100 ms); se a esteira carregada passar, a medida vira registro, e a triagem, uma revisão da §7c
- [ ] (prova-no-papel, 4.0, test-engineer, 1ª) **Casos novos, cada um com fixture própria:** dois alunos com o mesmo nome (a ordem do desempate por `alunoId`); o aluno transferido depois da prova; o dia da prova no fuso de São Paulo; a rede no caso da coordenação e do aluno; o clique duplo pela HTTP
- [ ] (prova-no-papel, 4.0, test-engineer, 2ª) **A ordem da cedência do event loop não está provada, só a contagem n − 1.** Um caso com o `escreverCaderno` espionado no gerador, para uma mutação que juntasse as cedências no fim do laço ficar vermelha
- [ ] (prova-no-papel, 4.0, infra-guardian, 2ª) **`try { record } finally { release }` dentro do `finally` do service**, para a vaga da instância (contador do processo, que não vence sozinha) não ficar presa se `#duracao.record` lançasse. Hoje nenhum dos dois lança
- [ ] (prova-no-papel, 4.0, revisor-geral, 2ª) **O teste do `maiorTrechoMs` depende de exatamente 6 chamadas de `performance.now`.** Injetar o relógio no gerador (muda a assinatura, que é contrato do service)
- [ ] (prova-no-papel, 4.0, revisor-geral, 2ª) **O caso "a vaga vence e outra a ocupa" escreve na chave do Redis com o formato interno do `SchoolSemaphore`.** Um ajudante de teste em `packages/core` (ou um comentário apontando o `school-semaphore.ts`) evita que o teste quebre calado se o formato mudar
- [ ] (prova-no-papel, 4.0, revisor-geral, 3ª) **O comentário do `insert` da matrícula em `cadernos.int.test.ts` (caso do log) é longo e explica uma razão que só valia na rodada anterior.** Encurtar para "a credencial entra antes das requisições, para o log ter como levá-la" quando alguém mexer no arquivo de novo (sem efeito em comportamento)
- [ ] (prova-no-papel, 4.0, test-engineer, 3ª) **As mutações da validade da vaga (`validadeMs: 1`, em `porUsuario` e `porEscola`) ficam vermelhas por tempo esgotado do caso, e não na asserção.** O pedido que devia levar `429` entra no gerador e para atrás da porta; correr esse pedido contra `porta.esperarEntradas(2)` ou checar `porta.entradas` faz o vermelho cair na asserção, com mensagem melhor. Reescreve dois casos de integração que já provam a regra
- [ ] (prova-no-papel, 5.0, tenancy-guardian, 1ª) **A Tech Spec §6 diz que a distinção entre o `404` da prova encerrada (`FOLHA_NAO_E_DESTA_PROVA`) e o da aplicação fora do alcance (`NAO_ENCONTRADO`) é intencional.** Uma linha na §6. Dono: Arquiteto, na próxima vez que abrir a Tech Spec.
- [ ] (prova-no-papel, 5.0, revisor-geral, 1ª) **A §7c da Tech Spec descreve só o log da recusa e o da falha do PDF; falta o log da leitura (`evento`, `escolaId`, `aplicacaoId`, `alunoId`, `tipo`), e o `cenarios.md` (§1, perto da linha 92) a lista por alvo das duas ações.** Dono: Arquiteto.
- [x] (prova-no-papel, 5.0, privacy-guardian, 1ª) **As duas ações novas (`prova_papel.leitura_substituida` e `prova_papel.respostas_desfeitas`) têm `finalidade: null`; a regra 20, item 10, pede finalidade.** Dar finalidade muda o que o arquivo do aluno mostra (D85). Decidir na 6.0, que também grava a ação. Dono: Arquiteto. Decidido (Arquiteto, 29/11): fica `null`, como os sete atos da lista por alvo; código de finalidade só existe em leitura, e a do tratamento é a da linha da auditoria no `docs/lgpd.md`; techspec §7. Nada muda no arquivo do aluno.
- [ ] (prova-no-papel, 5.0, revisor-geral, 1ª) **`new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)` é difícil de ler.** Trocar os opcionais por um objeto de opções nomeadas muda a assinatura de `DomainException`, que o repositório inteiro usa (`packages/core/src/error/domain.exception.ts`). Dono: Arquiteto.
- [x] (prova-no-papel, 5.0, test-engineer, 2ª) **O caso do transferido confere no corpo do `404` da lista de folhas só a ausência do id do aluno, que é quase redundante.** Conferir também a ausência do `codigo` da folha. Dono: quem tocar o `leituras.int.test.ts` de novo (6.0). Feito na 6.0 (6.5).
- [x] (prova-no-papel, 5.0, revisor-geral, 2ª) **O comentário de `prova-no-papel.service.ts:161` diz que `recusada` é "a folha que não é desta prova, a posição que a prova não tem" e falta a aplicação fora do alcance** (o `metrics.ts` e o `runbook.md` já a citam). Dono: quem tocar o `prova-no-papel.service.ts` de novo (6.0). Feito na 6.0 (6.5).

## Da prova no papel (F6b), tarefa 6.0, fora dela

Recomendações dos revisores da 6.0 (`tasks/prd-prova-no-papel/6_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 6.0, privacy-guardian, 1ª) **Escrever na linha 63 do `docs/lgpd.md` que o desfazer é correção e apaga de fato**, para não parecer desvio da regra 20, item 15. `docs/lgpd.md` não é arquivo da 6.0: entra na tarefa que fechar a documentação da funcionalidade.
- [ ] (prova-no-papel, 6.0, privacy-guardian e infra-guardian, 1ª) **Um log só com ids (`evento`, `escolaId`, `aplicacaoId`, `alunoId`) e um contador do resultado em `lancar` e `desfazer`**, para ver em que escola a câmera não está lendo. A lista de métricas da Tech Spec §7 (linha 177) traz `.leitura` por resultado e não traz o lançamento nem o desfazer: acrescentar é mudar contrato de observabilidade. Dono: Arquiteto.
- [ ] (prova-no-papel, 6.0, revisor-geral, 1ª) **`#folhaDoAlunoTravada` calcula a ordem da versão também no `desfazer`, que não a usa**; versão com ordem corrompida faz o desfazer cair em `500`. Tirar a leitura da ordem do desfazer muda o comportamento no erro (hoje `500`, depois `204`) e o contrato que `lancamento.int.test.ts` fixa. Dono: Arquiteto.
- [ ] (prova-no-papel, 6.0, revisor-geral, 2ª) **`auditoriasDe` (`lancamento.int.test.ts`) não filtra pela aplicação**: num caso que aplique duas provas, chamado com o id da primeira ele também conta as auditorias da segunda. Hoje nenhum caso depende disso; quem aplicar duas provas num caso e contar auditorias filtra também pelo `atividadeAplicadaId` ou pelo `entidade_id`. Dono: quem tocar o `lancamento.int.test.ts` de novo.
- [ ] (prova-no-papel, 6.0, test-engineer, 2ª) **O caso do isolamento que cria a prova do 2ºC deixa uma prova a mais na escola A** (`prova-no-papel-isolamento.int.test.ts`, o do `alunoId` de outra turma). Hoje cada caso mede a diferença entre antes e depois; um caso futuro que conte registros absolutos da escola precisa levar isso em conta. Dono: quem tocar o `prova-no-papel-isolamento.int.test.ts` de novo.

## Da prova no papel (F6b), tarefa 7.0, fora dela

- [ ] (prova-no-papel, 7.0, tenancy-guardian, 1ª) **Gravar o id da aplicação na marca `educa.encerra_papel` e fazer o gatilho conferir esse id.** Muda o gatilho da migration 0070 e o contrato da marca. Hoje só uma aplicação é encerrada por transação e a rotina das vencidas não pega prova no papel. Dono: a tarefa que um dia encerrar mais de uma prova na mesma transação.
- [ ] (prova-no-papel, 7.0, privacy-guardian, 1ª) **`origemPorAluno` filtra pelo ano em curso: lote do ano anterior aberto depois da virada sairia sem origem.** Falha fechada, nada vaza. Dono: a tarefa da virada do ano letivo.
- [ ] (prova-no-papel, 7.0, infra-guardian, 1ª) **Uma leitura só: `origem` no `select` de `respostasPorAluno`, em vez de duas consultas sobre as mesmas linhas.** Muda o formato de retorno de `respostasPorAluno` (contrato do `core` usado também pela prova online); uma consulta por lote, no mesmo índice, não pesa. Dono: quem tocar o `respostasPorAluno` de novo.
- [ ] (prova-no-papel, 7.0, test-engineer, 1ª) **O aluno que saiu da turma depois de ter a folha lida e antes do encerrar: entra no lote?** Decisão de spec, fora do PRD e da Tech Spec desta tarefa. Dono: Arquiteto.
- [x] (prova-no-papel, 7.0, conformidade-reviewer e infra-guardian, 1ª) **Na 17.0:** o destaque `padrao_de_erro` dispara também com a prova toda anulada e a turma acertando; o texto do motivo deve deixar claro que aponta uma decisão da própria professora. Feito na 17.0. A parte da carga saiu daqui para a linha seguinte (Arquiteto, 30/11, divergência da 17.0).
- [ ] (prova-no-papel, 7.0 e 17.0, infra-guardian) **Encerrar no papel e online no k6.** O encerrar corrige a turma na requisição e na transação (`packages/core/src/atividade/encerramento.ts`), no papel e na online, e nenhum dos dois está num cenário de carga. A 17.0 mediu o do papel sem concorrência (40 alunos, 20 questões, dez em sequência: p95 41 ms; `techspec.md` §7c de prova-no-papel, "Encerrar no papel"). Falta a fase em `infra/k6/prova-online.js` e `infra/scripts/carga-prova.ts`: as dez escolas encerrando ao mesmo tempo, uma turma de 40 alunos e 20 questões por escola, no papel com respostas lidas e lançadas à mão, e a online no fim da prova da manhã; limite do p95 de `duracaoHttp` da rota em `infra/scripts/conferir-carga-prova.ts`. Passou de 2 s, ou travou a prova de outra escola, a correção vira job (regra 80, item 2) e a Tech Spec da prova-no-papel e a da avaliacao-e-correcao reabrem a §7c. Momento: antes do portão da primeira escola real (`docs/infra.md` §11, "Teste de carga manhã de segunda"). Dono: Arquiteto da F16 (`hardening-e-conformidade`), no PRD dela, como parte do cenário "manhã de segunda" combinado.
- [ ] (prova-no-papel, 7.0, revisor-geral, 2ª) **`correcao-de-objetiva.repository.ts`: o docblock de `origemPorAluno` tem um período longo demais**; a parte "a aplicação ser da turma de quem pede é conferida por quem chama" leria melhor numa linha própria. Só a forma de um comentário. Dono: quem tocar o `correcao-de-objetiva.repository.ts` de novo.
- [ ] (prova-no-papel, 7.0, test-engineer, 2ª) **`encerrar-no-papel.int.test.ts`, caso "`GET /correcao` e a abertura do destaque…":** o comentário diz que na abertura "a anulada não é em branco", mas o destaque aberto é o do Davi, sem anulada (a anulada aberta está no caso do padrão de erro). E o `toEqual` exato dos destaques depende de nenhum caso anterior aprovar um lote em que Ana ou Bia acertem muito (`fora_do_historico`, distância 0,4): um comentário de uma linha avisaria. Só comentários. Dono: quem tocar o `encerrar-no-papel.int.test.ts` de novo.

## Da prova no papel (F6b), tarefa 12.0, fora dela

Recomendações dos revisores da 12.0 (`tasks/prd-prova-no-papel/12_task.md`, 1ª e 2ª rodadas) que não entraram na tarefa.

- [ ] (prova-no-papel, 12.0, tenancy-guardian, 1ª) **`colocarAlunosNaTurmaNoBanco` (`e2e/support/seed.ts`) cria uma conta e uma "Coordenação sintética" nova a cada chamada.** Reaproveitar uma
      coordenadora por escola; muda o fixture que outros e2e usam (dono: Implementador, quando o fixture for tocado de novo)
- [ ] (prova-no-papel, 12.0, frontend-reviewer, 1ª) **"Imprimir cadernos" desligado não diz por quê** (`PainelNoPapel.tsx`, `ContagensEAcoes`). Texto novo fora do `cenarios.md` §5: o Validador vê a
      tela e o Arquiteto decide o texto
- [ ] (prova-no-papel, 12.0, frontend-reviewer, 1ª) **Reimpressão grava e o PDF falha: a tela diz "Não foi possível gerar o PDF" e não que a folha nova já existe; não há "Baixar de novo" por
      aluno.** Muda comportamento e texto de tela (`cenarios.md` §5 "PDF"); o Validador confere a tela (dono: Arquiteto)
- [ ] (prova-no-papel, 12.0, privacy-guardian, 1ª) **Tirar o `codigo` de `folhaNaListaSchema`**: o painel não o usa. É contrato da 4.0 (`packages/shared/src/atividade/prova-no-papel.ts`); decidir
      junto com a 15.0, que também lê a lista (dono: Implementador da 15.0)
- [ ] (prova-no-papel, 12.0, revisor-geral e test-engineer, 2ª) **`docs/interface.md` 1.9 diz "nenhum botão de imprimir aceita outro clique", e o docblock de `impressao-no-papel.ts` admite o clique
      duplo em "Imprimir cadernos".** Alinhar o documento ao comentário, ou pôr a trava em `imprimirTodos` com bloco em "Mutações" e o caso de dois cliques no mesmo `act` (dono: Implementador)
- [ ] (prova-no-papel, 12.0, test-engineer, 2ª) **O `catch` do e2e da resposta atrasada não roda no Chromium** (o Playwright engole o erro do pedido cancelado, e `desfecho` fica `'entregue'`): tirar
      o try/catch ou observar `page.on('requestfailed')`. O caso continua correto, e a regra tem prova em `api.test.ts` › "a chave leva a aplicação" (dono: Implementador)
- [ ] (prova-no-papel, 12.0, test-engineer, 2ª) **As asserções negativas do mesmo caso (`not.toContainText('Fantasma Antigo')`) passam antes de a página processar a resposta**: esperar um sinal da
      página. Já era assim antes da 2ª rodada, e o `api.test.ts` prova a chave (dono: Implementador)

## Da prova no papel (F6b), tarefa 13.0, fora dela

- [ ] (prova-no-papel, 13.0, implementador) **O Esc, no Chromium, fecha o `Sheet`/`Dialog` de cima e também o painel por baixo.** Medido no e2e da 13.0 (os eventos do Esc: `cancel` só no filho, `close` no pai e no filho): o `onCancel` do `Sheet` e do
      `Dialog` faz `preventDefault()` e chama `aoFechar()` na hora, o React tira o `<dialog>` filho da página **dentro** do `cancel`, e o Chromium leva o pai junto, sem `cancel`. Vale para a folha de lançar à mão (13.0), para a confirmação de
      reimpressão (12.0) e para o `Sheet` da correção do `Aprovar`. O "Cancelar" e o "Fechar" não têm o problema, e o e2e da 13.0 fecha por eles. Conserto provável: adiar o `aoFechar` do `onCancel` para depois do evento
      (`setTimeout`), com o caso de Esc no e2e dos três e a revisão dos 13 testes de unidade que contam com o fechamento síncrono (dono: Arquiteto, por mexer em peça compartilhada)
- [ ] (prova-no-papel, 13.0, frontend-reviewer (1ª)) Erro de salvar fora da vista: com 20 questões a 360 px o alerta fica no fim do miolo que rola, e o "Salvar" no rodapé fixo; levar o alerta ao rodapé ou rolá-lo para a vista. Destino: muda o desenho da folha, e o revisor aprovou; o leitor de tela a lê na hora.
- [ ] (prova-no-papel, 13.0, frontend-reviewer (1ª)) "1 lidas · 3 faltam": concordância em `textoDasContagens`, `painel-no-papel.ts:52` (12.0). Destino: muda o texto e os testes da 12.0, fora do que esta tarefa prova.
- [ ] (prova-no-papel, 13.0, frontend-reviewer (1ª)) Botões compactos da linha ("Lançar à mão", "Desfazer leitura", "Reimprimir") com 36 px; 44 px no celular. Destino: decisão de desenho do cartão (12.0); o piso de 24 px está medido e passa.
- [ ] (prova-no-papel, 13.0, tenancy-guardian (1ª)) O mapa `gravadas` guardar as marcas só por `alunoId`; pôr o `usuarioId` na chave ou limpar quando a pessoa muda. Destino: muda o hook; hoje é provado pelo e2e da segunda pessoa.
- [ ] (prova-no-papel, 13.0, infra-guardian (1ª)) Fechar a folha e o diálogo ao receber o `204`, relendo a lista por trás. Destino: muda o comportamento (hoje espera a releitura).
- [ ] (prova-no-papel, 13.0, revisor-geral (1ª)) `trocando` só é limpo na próxima abertura (`recomecar`); limpar no `aoConcluir`. Destino: não tem efeito na tela hoje; muda o hook.
- [ ] (prova-no-papel, 13.0, revisor-geral (1ª)) Cancelar a pergunta com a troca no ar deixa a folha aberta, com o servidor já gravado. Destino: `TODO.md`, para o Arquiteto: dizer se é esperado (uma linha na techspec) ou defeito é decisão de desenho, não minha.
- [ ] (prova-no-papel, 13.0, test-engineer (1ª)) O e2e da segunda pessoa usa outra escola, turma e aplicação; um caso com outra pessoa na mesma aplicação provaria o "esquece ao sair". Destino: exige montar uma segunda sessão na mesma escola, mais que poucas linhas.
- [ ] (prova-no-papel, 13.0, test-engineer (2ª), infra-guardian (2ª)) O prazo de 4 s do e2e do salvar atrasado (`PRAZO_DA_RELEITURA_MS`, `professor-lancar-a-mao.spec.ts`) é justo e fraco: pode ficar instável com a máquina cheia, e a atualização automática de 15 s pode cair na janela por acaso; parar o relógio com `page.clock` ou esperar a resposta do PUT antes do GET (subir para 6 a 8 s se a esteira oscilar). Só vale mexer se a esteira oscilar.
## Da prova no papel (F6b), tarefa 15.0, fora dela

Recomendações dos revisores da 15.0 (`tasks/prd-prova-no-papel/15_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 15.0, tenancy-guardian, 1ª) **`jsonb_array_length` devolve `null` se o `conteudo` do artefato vier sem `questoes`** (`folhas.repository.ts`): `coalesce` ou guarda no service. Robustez, não vaza entre escolas, e mexe no contrato de erro da rota (dono: Implementador)
- [ ] (prova-no-papel, 15.0, tenancy-guardian, 1ª) **Caso, por SQL, com o artefato da escola B apontado por uma aplicação da A** em `folhas.int.test.ts`. Cobertura extra; o revisor aceitou a justificativa da seção "Mutações" (dono: Implementador)
- [ ] (prova-no-papel, 15.0, infra-guardian, 1ª) **O recuo da fila ignora o `Retry-After` do `429`.** Muda o comportamento da fila; o recuo é o da `techspec.md` §5.4 (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** não entra antes do pouso; dono a F16 (`hardening-e-conformidade`), junto do cenário de carga, porque o limite de 120 leituras por minuto por usuário já segura a fila.
- [ ] (prova-no-papel, 15.0, infra-guardian, 1ª) **Folha relida com outras marcas enquanto espera o recuo sai na hora e zera a contagem de falhas.** Muda o comportamento da fila (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** não entra antes do pouso; dono a F16 (`hardening-e-conformidade`), junto do cenário de carga, porque o limite de 120 leituras por minuto por usuário já segura a fila.
- [ ] (prova-no-papel, 15.0, infra-guardian, 1ª) **Recriar o worker depois de um estouro do prazo de 15 s** da leitura. Muda o comportamento da leitura (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** não entra antes do pouso; volta se a validação ou o piloto mostrarem o estouro do prazo (dono: Arquiteto da F16).
- [x] (prova-no-papel, 15.0, conformidade-reviewer, 1ª) **`AtividadesDaTurma.tsx:56` e `:58`: na `papel_foto` o painel diz "Os alunos estão respondendo… e o Assistente corrige".** O texto é da 12.0 e está fora do diff da 15.0; a prova no papel é lida sem IA (D83). Aviso ao Arquiteto (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** a 17.0 trocou o texto da prova aberta; o "O Assistente corrigiu" da correção esperando vai na correção `textos-do-papel` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item d). **Feito em 30/11 na correção `2026-11-30-textos-do-papel`.**
- [x] (prova-no-papel, 15.0, frontend-reviewer, 1ª) **"Terminar a leitura" só confirma com conferência ou "não enviada":** contar `enviando` e `lendo` como pendência, ou desligar o botão até a fila esvaziar. Muda o fim da leitura (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** vai na correção `leitura-com-folha-enviando` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item b). **Feito na correção `leitura-com-folha-enviando` (`9a8b3fa3`), 30/11; validado na F6b em 01/12.**
- [x] (prova-no-papel, 15.0, frontend-reviewer, 1ª) **Com a câmera ligada e nenhuma folha lida, a tela não diz o que fazer** ("Aponte a câmera para o código da folha"). Texto de tela novo, de `docs/interface.md` 1.9 (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** vai na correção `leitura-com-folha-enviando` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item b). **Feito na correção `leitura-com-folha-enviando` (`9a8b3fa3`), 30/11; validado na F6b em 01/12.**
- [ ] (prova-no-papel, 15.0, test-engineer, 1ª) **E2e de lista recarregada com a tela aberta:** a atualização de `alunosAgora` numa releitura com a tela aberta (`LeituraDeFolhas.tsx`, `useLeituraDaTela`) fica sem teste; o "recomeço: lista recarregada" reimprime antes de abrir a tela (dono: Implementador)
- [ ] (prova-no-papel, 15.0, privacy-guardian, 2ª) **E2e com troca de conta de verdade** (sair e entrar com outra pessoa na mesma aba) afirmando que a lista da anterior não aparece. Cobertura extra; o recomeço tem prova de unidade (dono: Implementador)
- [ ] (prova-no-papel, 15.0, conformidade-reviewer, 2ª) **Teste de unidade de que o "Sair" não abre a confirmação mesmo com folha pendente (D59)**, hoje só escrito em `docs/interface.md` 1.9 (dono: Implementador)
- [x] (prova-no-papel, 15.0, frontend-reviewer e infra-guardian, 2ª) **O `import()` do leitor que falha pode ficar guardado por endereço no navegador:** "Tentar de novo" pode não recuperar a rede ruim sem recarregar; oferecer "Recarregar a página" como segunda saída, e conferir com a rede limitada na validação. Inclui o caso de unidade com `import('./leitor/abrir-leitor')` rejeitando (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** vai na correção `leitura-com-folha-enviando` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item b). **Feito na correção `leitura-com-folha-enviando` (`9a8b3fa3`), 30/11; validado na F6b em 01/12.**
- [x] (prova-no-papel, 15.0, revisor-geral, 2ª) **Folhas "Enviando" saem sem confirmar pelo "Voltar" e pelo "Terminar":** a que espera vaga é descartada por `fila.stop()` sem pergunta (regra 80, item 6). O Orquestrador decide se vira tarefa antes do pouso (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** vai na correção `leitura-com-folha-enviando` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item b). **Feito na correção `leitura-com-folha-enviando` (`9a8b3fa3`), 30/11; validado na F6b em 01/12.**
- [ ] (prova-no-papel, 15.0, revisor-geral, 2ª) **`ComALeitura` devolve `null` enquanto a leitura nasce no efeito:** um `LoadingState` na mesma moldura evitaria o salto, imperceptível na prática (dono: Implementador)
- [ ] (prova-no-papel, 15.0, infra-guardian, 3ª) **A câmera pode pular o recuo de uma folha "Não enviada" (`recuando`):** se o leitor alternar entre duas leituras limpas e diferentes da mesma folha, `fila.enfileirar` manda o `PUT` na hora; aplicar ao `recuando` a regra da recusada (a câmera não reenvia, só a foto). Pouco provável: a marca duvidosa cai em conferência e o limite de 120 por minuto por usuário segura (dono: Arquiteto) **Triado pelo Arquiteto em 30/11:** não entra antes do pouso; dono a F16 (`hardening-e-conformidade`), junto do cenário de carga, porque o limite de 120 leituras por minuto por usuário já segura a fila.
- [ ] (prova-no-papel, 15.0, frontend-reviewer, 3ª) **O painel mostra "0 lidas · 1 faltam":** o singular concorda mal, vale "1 falta" (`PainelNoPapel`, texto da 12.0) (dono: Implementador)
- [ ] (prova-no-papel, 15.0, test-engineer, 3ª) **Caso de unidade do "Voltar" sem histórico que confira também que o Worker fecha** (desmontar a tela e conferir `leitor.encerrar`), ou um comentário que diga que o caso prova a loja; o Worker fechar ao sair já é provado no caso da linha 249 de `LeituraDeFolhas.test.tsx` (dono: Implementador)
- [ ] (prova-no-papel, 15.0, test-engineer, 3ª) **Caso de tela ou de e2e que mostre a linha recusada com o texto novo e o reenvio pela foto escolhida;** hoje só está provado na loja (dono: Implementador)

## Da prova no papel (F6b), tarefa 10.0, fora dela

Recomendações dos revisores da 10.0 (`tasks/prd-prova-no-papel/10_task.md`, 1ª rodada) que não entraram na tarefa.

- [ ] (prova-no-papel, 10.0, conformidade-reviewer, 1ª) **O critério "lote do aluno aprovado" está escrito duas vezes:** `comDiagnostico` (SQL cru, na lista) e `hasDiagnostico` (builder, em `MinhaAtividadeRepository`). Juntar as duas cópias, ou um teste que as compare nos três estados do lote (`pendente`, `aprovada`, `rejeitada`); toca o `diagnostico` e a lista da online (dono: Implementador)
- [ ] (prova-no-papel, 10.0, infra-guardian, 1ª) **Rollback separado da web e da API:** a web nova exige `modo` e `janela` na prova (`provaSemOTempo`, divergência 1 da 10.0), e a API anterior com a web nova recusa a prova online. Registrar em `docs/runbook.md` que as duas voltam juntas, ou ler os campos como opcionais (dono: Arquiteto)
- [ ] (prova-no-papel, 10.0, infra-guardian, 1ª) **Índice `(escola_id, atividade_aplicada_id, aluno_id)` para `hasDiagnostico`,** se o `EXPLAIN` sob carga mostrar varredura em `correcao`; é o mesmo padrão de `diagnostico` e `comDiagnostico`, e o volume é de dezenas de linhas por aluno (dono: Implementador)
## Da correção 2026-11-30-e2e-painel-no-papel-segunda-pessoa (o handler de `/assets/` sem repetição), fora dela

Recomendação dos revisores da correção (`tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`, 1ª rodada) que não entrou nela.

- [ ] (correção `2026-11-30-e2e-painel-no-papel-segunda-pessoa`, frontend-reviewer e test-engineer, 1ª) **Uma guarda em `tools/ci/` que recuse `page.route('**/assets/**'` em `e2e/*.spec.ts` fora de `e2e/support/assets-diretos.ts`**, para um spec novo não voltar ao handler sem `maxRetries`. Arquivo e teste novos, e muda o que o portão cobra (dono: Implementador)

## Da correção 2026-11-30-eslint-ignora-processo (o ESLint fora de `.processo/`), fora dela

Recomendações dos revisores da correção (`tasks/correcoes/2026-11-30-eslint-ignora-processo.md`, 1ª rodada) que não entraram nela.

- [ ] (correção `2026-11-30-eslint-ignora-processo`, test-engineer, 1ª) **O Vitest tem o mesmo buraco do ESLint:** `ignorados` em `vitest.config.ts:13` não inclui `.processo/**`, e os projetos `unidade` e `integracao` coletam `**/*.test.{ts,tsx}`, então um `*.test.ts` deixado em `.processo/` entra no `npm run test` de outra linha. Muda comportamento em `vitest.config.ts`, que a correção não tocou. Dono: Orquestrador decide sobre uma correção própria; Implementador executa.
- [ ] (correção `2026-11-30-eslint-ignora-processo`, conformidade-reviewer, 1ª) **O comentário de `.gitignore:24` descreve `.processo/` só como "carimbo do portão local":** alinhar com o comentário novo do `eslint.config.mjs` (ordens da Mesa, fotos da vitrine, scripts temporários de uma rodada). Só comentário, mas mexer no `.gitignore` caduca todos os revisores da correção que o fizer. Dono: Implementador da próxima correção que tocar o `.gitignore`.
## Da correção 2026-11-30-encontro-13 (o encontro da 13.0 com a spec), fora dela

Recomendações dos revisores da correção (`tasks/correcoes/2026-11-30-encontro-13.md`, 1ª rodada) que não entraram nela.

- [ ] (correção `2026-11-30-encontro-13`, frontend-reviewer, 1ª) **`LeituraDeFolhas.tsx`: "Sair" e "Voltar" na mesma tela têm o mesmo efeito aparente.** Um rótulo mais explícito, como "Sair da leitura", resolve. É texto de tela da 15.0, já pousada na spec; mudar o rótulo caducaria os sete aprovados deste encontro, e o assunto é da tela, não do merge (dono: Implementador)
- [ ] (correção `2026-11-30-encontro-13`, revisor-geral, 1ª) **Duas fontes para o número de questões:** `aplicada.questoes` em `PainelNoPapel.tsx` (passado ao `LancarAMao`) e o `questoes` de `GET …/papel/folhas`. Escolher uma, na tarefa futura que tocar o `PainelNoPapel`; hoje os dois valores coincidem, e a troca muda contrato (dono: Arquiteto)

## Da prova no papel (F6b), tarefa 16.0, fora dela

Recomendações dos revisores da 16.0 (`tasks/prd-prova-no-papel/16_task.md`, 1ª e 2ª rodadas) que não entraram na tarefa.

- [ ] (prova-no-papel, 16.0, frontend-reviewer, 1ª) **"1 lidas" fica errado no singular** (`leitura-de-folhas.ts:55`). O texto é da 15.0 e está citado em `docs/interface.md`, no `cenarios.md` §5 e em e2e da 15.0 e da 16.0 (`1 lidas · 0 em conferência · 0 não enviadas`); mexer é mudar texto de tela em vários specs
- [ ] (prova-no-papel, 16.0, frontend-reviewer, 1ª) **Mostrar o nome da prova em "Duas leituras".** A tela de leitura não carrega o título da prova hoje; ler o RF11 do PRD antes de decidir (se pedir, vira tarefa)
- [ ] (prova-no-papel, 16.0, conformidade-reviewer, 1ª) **Marcar na "Leitura nova" a questão "conferida por você".** É texto de tela novo; o requisito de produto (RF11 e `cenarios.md` §5) não pede
- [ ] (prova-no-papel, 16.0, infra-guardian, 1ª) **`ApiError.espera` desabilita "Confirmar" e "Usar a nova" no `429`/`503`.** Muda comportamento da tela; a 17.0 e a 18.0 (carga da manhã de segunda) são o lugar de decidir
- [ ] (prova-no-papel, 16.0, infra-guardian, 1ª) **"Ficar com a anterior": a ausência de `PUT` provada com `waitForTimeout(500)`.** Trocar por uma ação que gere requisição exige redesenhar o caso; a ausência tem o positivo antes dela
- [ ] (prova-no-papel, 16.0, tenancy-guardian, 1ª) **`ApiError` com objeto de opções no lugar de cinco argumentos.** Refatoração do construtor usado em todo o `apps/web`, fora da 16.0
- [ ] (prova-no-papel, 16.0, test-engineer, 1ª) **Caso com dois alunos homônimos: cada botão abre o recorte da folha certa.** A escolha é pelo código; o PRD (`prd.md:94`) diz "O código distingue; a tela mostra o nome como a lista da turma", e o nome acessível igual entre homônimos fica para o Arquiteto decidir
- [ ] (prova-no-papel, 16.0, revisor-geral, 1ª) **A linha da folha com duas dúvidas mostra "Confira 2 questões" depois da primeira confirmada.** Muda comportamento (ou escreve em `docs/interface.md` 1.9 que `<n>` é o total); decisão de produto
- [ ] (prova-no-papel, 16.0, revisor-geral, 2ª) **`cenarios.md` §1 RF11, linha nova:** dizer na própria linha que "integração (5.0)" é só referência e não pede teste novo na 16.0. Redação de uma linha de documento; o caso da 5.0 existe e está citado
- [ ] (prova-no-papel, 16.0, test-engineer, 2ª) **`16_task.md`, citação do caso `a validação do cliente e o \`marcaGravadaSchema\` concordam`:** as crases dentro do trecho de código quebram o Markdown em três. O texto bate com o nome do caso; é só formatação

## Da prova no papel (F6b), tarefa 17.0, fora dela

Recomendações dos revisores da 17.0 (`tasks/prd-prova-no-papel/17_task.md`, 1ª rodada) que não entraram na tarefa.

- [x] (prova-no-papel, 17.0, frontend-reviewer, 1ª) **Desligar "Encerrar e corrigir" enquanto `folhas.isFetching`.** O n do diálogo vem da leitura das folhas aberta junto com a confirmação; desligar o botão até a leitura chegar muda o comportamento e o contrato do diálogo. Dono: Arquiteto (decide se o n precisa estar fresco para confirmar) **Decidido pelo Arquiteto em 30/11: não** (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item g).
- [x] (prova-no-papel, 17.0, frontend-reviewer, 1ª) **Encurtar `TEXTO_DA_PROVA_NO_PAPEL_ABERTA`** (quatro frases, em `AtividadesDaTurma.tsx`). Preferência de texto, sem RF; entra na revisão de textos da 12.0 e da 17.0 **Triado pelo Arquiteto em 30/11:** vai na correção `textos-do-papel` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item d). **Feito em 30/11 na correção `2026-11-30-textos-do-papel`.**
- [x] (prova-no-papel, 17.0, conformidade-reviewer, 1ª) **O lote do papel segue com o selo de IA e "Corrigi pelo gabarito…" na voz do Assistente.** Texto anterior à 17.0; decidir uma vez se a correção por gabarito no papel é saída do Assistente (selo de IA, regra 70, item 3) ou conta feita pelo sistema. Dono: Arquiteto **Decidido pelo Arquiteto em 30/11: fica**, é a entrega da função de correção de objetiva (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item e; `docs/interface.md` 1.9).
- [x] (prova-no-papel, 17.0, revisor-geral, 1ª) **`hasOrigem` descobre o lote do papel pela `origem` dos alunos** (`aprovar.ts`): lote do papel sem nenhum aluno corrigido volta ao jeito da online (faixa, coluna). Um sinal do próprio lote (o `modo` da aplicação) muda o contrato de `packages/shared`. Dono: Arquiteto **Decidido pelo Arquiteto em 30/11: fica** (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item f).
- [x] (prova-no-papel, 17.0, revisor-geral, test-engineer e conformidade-reviewer, 2ª) **`e2e/professor-painel-no-papel.spec.ts:415`:** o comentário diz "que a API ainda manda em todo lote avaliativo", e no papel ela já não manda. Só comentário; corrigir no próximo toque do spec (a 18.0 o altera) **Triado pelo Arquiteto em 30/11:** vai na correção `textos-do-papel` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item d). **Feito em 30/11 na correção `2026-11-30-textos-do-papel`.**
- [ ] (prova-no-papel, 17.0, test-engineer, 2ª) **`Aprovar.test.tsx › a prova no papel não mostra "Saiu da aba"…`:** dizer no nome ou num comentário que a parte do papel é provada pelo caso de integração de `encerrar-no-papel.int.test.ts`. Próximo toque de `Aprovar.test.tsx`
- [ ] (prova-no-papel, 17.0, revisor-geral, 2ª) **`Aprovar.tsx`:** a importação de `detalheDoDestaque` está fora da ordem alfabética. Só forma (o lint passou); corrigir no próximo toque do arquivo
- [ ] (prova-no-papel, textos-do-papel, revisor-geral e test-engineer, 1ª) **`AplicacaoDoArtefato.tsx:341`, a terceira tela que chama `situacaoDaAplicacao`, não tem asserção própria da linha do papel.** A função é pura e tem `toBe` literal para o papel e para a online (`aprovar.test.ts`), e a tela passa o objeto inteiro; um caso da tela só vale no próximo toque de `AplicacaoDoArtefato.test.tsx` (dono: Implementador da próxima tarefa que tocar esse arquivo)

## Da prova no papel (F6b), tarefa 18.0, fora dela

Recomendações dos revisores da 18.0 (`tasks/prd-prova-no-papel/18_task.md`, 1ª rodada) que não entraram na tarefa.

- [x] (prova-no-papel, 18.0, test-engineer, 1ª) **O aluno ausente, depois da aprovação, lê "O resultado aparece aqui depois que quem dá a aula aprovar a correção.", e o resultado dele nunca virá.** O contrato da prova não começada não traz `estado`, e a tela não distingue o ausente. Muda texto de tela e `docs/interface.md` §2, que diz que as três situações (folha lida, ausente e encerrada com o lote pendente) veem a mesma tela; texto de tela não é do Implementador decidir. Dono: Arquiteto **Triado pelo Arquiteto em 30/11:** vai na correção `textos-do-papel` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item d). **Feito na correção `textos-do-papel` (`b7ac7e0e`), 30/11; validado na F6b em 01/12.**
- [x] (prova-no-papel, 18.0, frontend-reviewer, 1ª) **`TEXTO_DA_PROVA_NO_PAPEL` diz "na sala", e a prova aplicada fora da sala não é "na sala".** O revisor sugere "Esta prova é feita no papel. Não há o que responder aqui." O texto está em `atividade.ts`, em `docs/interface.md` §2 e nos testes; decidir junto com a linha de cima. Dono: Arquiteto **Triado pelo Arquiteto em 30/11:** vai na correção `textos-do-papel` (`tasks/prd-prova-no-papel/techspec.md` §9, triagem do Arquiteto de 30/11, item d). **Feito na correção `textos-do-papel` (`b7ac7e0e`), 30/11; validado na F6b em 01/12.**
- [ ] (prova-no-papel, 18.0, infra-guardian, 1ª) **Anotar na validação da F6b que a prova online já começada deixou de mandar `POST …/comecar` ao reabrir a tela**, e que a carga real fica um pouco abaixo da do cenário k6 (`infra/k6/prova-online.js` chama a API direto e não muda). Nota de validação, não de código. Dono: Validador
- [ ] (prova-no-papel, 18.0, privacy-guardian, 1ª) **Levar o texto "Anulada (conta como erro)" para `@educa/shared`.** Ele está em `aprovar.ts`, em `painel-no-papel.ts` e em `atividade.ts` (`ROTULO_DA_ANULADA`); as áreas do professor e do aluno não se importam. Entra numa tarefa que toque as duas áreas, porque mudar o pacote compartilhado não cabe em poucas linhas
- [ ] (prova-no-papel, 18.0, frontend-reviewer, 1ª) **Quando a vitrine ganhar a prova no papel, fotografar a tela do aluno (antes e depois da aprovação) na próxima revisão visual.** A semente da vitrine (`tools/vitrine/escola.ts`) não tem prova no papel; a 18.0 fotografou com um spec descartável. Dono: Validador
- [x] (prova-no-papel, 18.0, test-engineer, 2ª) **Olhar a anotação "leitura da Ana" do caso `a leitura da prova da Ana, no ar quando ela sai…` (`e2e/aluno-prova-no-papel.spec.ts`) em algumas execuções da esteira.** Ela diz se a resposta atrasada foi entregue à página ou abortada por ela; nas execuções locais foi entregue, nos dois projetos. Se na esteira for sempre "abortada", o título do caso deve prometer só isso. Dono: Validador **Conferida pelo Validador da F6b (rodada 1, M5), 01/12:** o caso passou nos dois projetos, e a anotação registrou a resposta entregue depois de a Bia estar na tela, que é a ordem que o caso prova.

## Da correção 2026-11-30-leitura-com-folha-enviando (a folha "Enviando" na saída da leitura), fora dela

Recomendações dos revisores da correção (`tasks/correcoes/2026-11-30-leitura-com-folha-enviando.md`, 1ª rodada) que não entraram.

- [ ] (correção leitura-com-folha-enviando, test-engineer, 1ª) **O caso do chunk que rejeita não clica em "Tentar de novo" nem prova a segunda tentativa passando** (`LeituraDeFolhas.test.tsx`). O clique e a nova tentativa já estão provados no caso do Worker que não abre; o que a correção muda no `import()` é o aviso e o "Recarregar a página" (dono: Implementador)

## Da prova no papel (F6b), tarefa 19.0, fora dela

- [ ] (prova-no-papel, 19.0, decisão do Joaquim, 30/11) **Fotografar as 6 folhas reais que faltaram na calibração do leitor, antes do piloto.** A 19.0
      calibrou com 18 das 24 fotos (`tasks/prd-prova-no-papel/cenarios.md` §3 "Real"): faltam as folhas 19 a 24 do `roteiro.md` (em
      `~/Documents/turmma-19-folhas/`), 2 com lápis fraco, 2 com meia bolinha e 2 com rasura. Meia bolinha e rasura só estão provadas pelo conjunto gerado
      (14.0). Com as fotos: JPEG sem EXIF e recortado em `leitor/__fixtures__/`, a letra do papel no JSON, o teste exigindo conferência na questão de dúvida
      de cada uma, e as constantes conferidas de novo, nunca abaixo de 0,60 (dono: Joaquim, as fotos; Arquiteto, a tarefa)

Recomendações dos revisores da 19.0 (`tasks/prd-prova-no-papel/19_task.md`, 1ª e 2ª rodadas) que não entraram na tarefa.

- [ ] (prova-no-papel, 19.0, revisor-geral, 1ª) **A conta de pixels por mm da homografia aparece três vezes** (`escalaDaFolha` em `leitor.ts`, `escalaNoPonto` em `bolinhas.ts`, `escalaEmPxPorMm` em `registro-da-linha.ts`): deixar uma só. Refatoração de três arquivos de produção cujas constantes a varredura acabou de medir; tarefa própria, com o conjunto das 18 reais e o gerado verdes antes e depois (dono: Arquiteto).
- [ ] (prova-no-papel, 19.0, frontend-reviewer e infra-guardian, 1ª e 2ª) **Medir no aparelho de sala (celular intermediário e Chromebook de referência) a câmera a 3072 px, o pico do worker (154 a 328 MB no Chromium headless) e o RF10 (medido com CPU emulada, não é cumprimento).** A câmera a 3072 o tempo todo esquenta e gasta bateria; a medida em aparelho está prevista na 4ª divergência (`.processo/divergencias/19-memoria.md`). Pico e tempo do RF10 ainda não têm guarda automática (dono: Joaquim, o aparelho; Arquiteto, a tarefa). **Da validação da F6b (01/12, M7 e M8):** o RF10 foi emendado para valer como medido em emulação até o piloto (decisão do Joaquim, opção b); a medida no aparelho fecha o RF10. Guardar antes o medidor (o decodificar do worker na thread da página, CPU emulada, as 18 fotos) em `tools/`, porque o da 19.4 não foi guardado e a reprodução da validação deu 2,68 s a ×4 e 1,38 s a ×2, não os 2,2 s e 1,12 s do `prd.md:62`: registrar a faixa, não um número só (M7). Contar as fotos inteiras lidas pelo decodificador do navegador (`createImageBitmap`, o caminho real do worker): nele `folha-03` e `folha-05` ficam sem ler, uma a mais que a tabela do `19_task.md` medida com `jpeg-js` (M8; sem letra errada, as duas vão ao lançamento à mão).
- [ ] (prova-no-papel, 19.0, infra-guardian e test-engineer, 1ª) **Redução de memória do worker:** foto que não é JPEG, ou JPEG com SOF depois de `BYTES_DO_CABECALHO_DO_JPEG`, abre sem redução (pico de 303 a 328 MB ou mais). Entra no item da redução de memória da 4ª divergência, com um caso no `leitor-folha.worker.test.ts` para o JPEG com SOF depois do cabeçalho (o do blob que não é JPEG já existe) (dono: Arquiteto).
- [ ] (prova-no-papel, 19.0, conformidade-reviewer, 1ª) **A aprovação em lote deve mostrar ao professor quais folhas saíram sem conferência** (com o limite em 0,60 saem mais). Para a tarefa que tocar a tela do lote (regra 50, item 8); a 19.0 não muda o que a tela mostra (dono: Arquiteto).
- [x] (prova-no-papel, 19.0, privacy-guardian, 1ª) **As 18 fotos inteiras ficam em `~/Documents/turmma-19-folhas/fotos/`, fora do repositório:** registrar no fechamento da F6b que não vão para repositório, issue nem PR (dono: Orquestrador). **Registrado no fechamento da F6b (01/12):** as fotos ficam em `~/Documents/turmma-19-folhas/fotos/`, fora do repositório, e não vão para repositório, issue nem PR.
- [ ] (prova-no-papel, 19.0, conformidade-reviewer, 2ª) **Citar o "6 das 14 sem conferência a 3072 inteiras e 4 a 1280" junto do "7 das 14" no RF8 ou na techspec §5.4**, para o material da escola não usar só o número das fotos recortadas. O número está medido em `19_task.md`, seção "As 18 fotos inteiras, sem recorte"; o texto do RF8 e da §5.4 é do Arquiteto.
- [ ] (prova-no-papel, 19.0, privacy-guardian, 2ª) **`folha-real-01.jpg`, borda inferior esquerda, mostra um pedaço de estampa com letras ("RNIA")**: pintar de cinza a área fora do quadrilátero das marcas ao gerar a fixture, na próxima vez que as fotos forem refeitas (junto das 6 que faltam). Não é dado de pessoa.
- [ ] (prova-no-papel, 19.0, test-engineer e revisor-geral, 2ª) **`conjunto-gerado-com-fundo.test.ts`: nos fundos "quarteto maior" e "blocos soltos" o mínimo de folhas lidas cai em `?? 0`.** Fixar a medida (`toBe(0)`) ou dizer no nome do caso que ele prova só o aviso. O Validador confere se a mutação "tirar a conferência do ramo da questão sem registro" deixa o arquivo vermelho.
- [ ] (prova-no-papel, 19.0, test-engineer, 2ª) **Nenhum teste fixa `LADO_MAIOR_DO_BITMAP_PX === 3072`:** um `expect(LADO_MAIOR_DO_BITMAP_PX).toBe(3072)` junto do caso da taxa, para a constante não mudar sem a taxa ser medida de novo.
- [ ] (prova-no-papel, 19.0, test-engineer, 2ª) **As linhas da tabela "Testes que provam a regra" da guarda de metadado declaram uma mutação sobre código de teste**, que o `mutacoes.ts` não aplica: escrever na coluna que a prova é o próprio caso negativo. Texto de tabela, sem efeito na prova.
- [ ] (prova-no-papel, 19.0, revisor-geral, 2ª) **Registrar em `19_task.md`, na seção das fotos inteiras, o comando da medida** (redução com `ffmpeg` ao lado maior de 3072 e de 1280, e `readFolha` sobre o JPEG com o `jpeg-js`), para a medida poder ser refeita com as 6 fotos que faltam (dono: Orquestrador, no fechamento). **No fechamento (01/12):** o Orquestrador não edita documento de tarefa; vai junto da M7 da validação (guardar o medidor da 19.4), e o dono passa a ser o Arquiteto.
- [ ] (prova-no-papel, 19.0, revisor-geral, 2ª) **`conjunto-gerado-com-fundo.test.ts`: o 0,94 de `ladoDaMarcaPx` é um palpite** (a ocupação da foto pela folha, do gerador): derivar o lado da marca da geometria do gerador (`OCUPACAO_DA_FOTO` em `gerar-foto.fixture.ts`), deixando o bloco exato sem mudar o que o caso prova.


## Da validação da prova no papel (F6b), fechamento em 01/12

Menores da validação (`tasks/prd-prova-no-papel/validacao.md`, rodadas 1 e 2) e pendências do fechamento. M2 foi feito pelo Arquiteto; M4 já está na seção da 18.0 (privacy-guardian); M5 e M6 sem ação; M7 e M8 entraram na linha da medida no aparelho, na seção da 19.0; M9 está na seção da correção `encerrar-provas-banco-acumulado`.

- [ ] (prova-no-papel, validação, M1, 30/11) **`tasks/prd-prova-no-papel/tasks.md:149-151,161`, tabela "Subagentes por tarefa":** as linhas 2.0, 3.0, 4.0 e 14.0 trazem dependências no lugar dos revisores (`| 2.0 | 1.0 | — |`). Os revisores certos rodaram (seção "Revisões" de cada `N_task.md`); refazer as quatro linhas a partir delas (dono: Arquiteto, na retro da F6b).
- [ ] (prova-no-papel, validação, M3, 30/11) **"1 lidas · 1 faltam" sem concordância** em `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:52` e `leitura-de-folhas.ts:58`: singular para 1 ("1 lida · 1 falta"), com o teste das contagens cobrindo o 1. Junta as linhas da 15.0 (frontend-reviewer, 3ª) e da 16.0 (frontend-reviewer, 1ª), que pedem o mesmo; o texto está citado em `docs/interface.md`, no `cenarios.md` §5 e em e2e da 15.0 e da 16.0 (dono: Orquestrador, por correção).
- [ ] (prova-no-papel, 19.4, 4ª divergência, 30/11) **Baixar a memória do leitor a 3072 px:** a tabela integral e o plano suavizado em tipos menores, ou o processamento por faixas, refazendo a varredura das constantes com as 18 fotos reais e o conjunto gerado verdes. O pico medido em Chromium headless foi de 154 a 180 MB com a foto a 3072 e de 303 a 328 MB com a foto inteira de 12 Mpx (`.processo/divergencias/19-memoria.md` na linha 1); a linha de triagem era 128 MB. Junto da linha "Redução de memória do worker" da seção da 19.0 (dono: Arquiteto).
- [ ] (prova-no-papel, 19.6, 3ª divergência, 30/11) **Separar rasura em X de rabisco cheio por outro sinal (a forma),** quando houver foto real de rasura (as folhas 19 a 24 do `roteiro.md`). Hoje o rabisco real com vãos e o X do gerado medem o mesmo, e a taxa do RF8 ficou em 7/14 boas sem conferência nas fotos reais; com o sinal de forma ela pode voltar a 13/14, com 0 errada (`.processo/divergencias/19-resolucao-2.md` na linha 1) (dono: Arquiteto).

## Da correção 2026-12-01-engine-io-audit (o `engine.io` do modo sala), fora dela

- [ ] (engine-io-audit, infra-guardian, rodada 1, 01/12) **Duas versões do `ws` no lock:** 8.23.1 dentro do `engine.io` 6.6.13 e 8.21.3 na raiz, para o `socket.io-client`
      e o `socket.io-adapter`. Não é defeito; juntar na próxima subida do `socket.io`, quando o `socket.io-adapter` aceitar `^8.23` (dono: quem subir o `socket.io`).

## Da correcao-e-atencao, tarefa 1.0, fora dela

- [ ] (correcao-e-atencao, 1.0, infra-guardian, rodada 1, 01/12) **Índice `(escola_id, substitui_id) where substitui_id is not null` em `entrega`,** só se o expurgo um dia passar a apagar `entrega`: a FK composta `entrega_substitui_da_aplicacao_fk` (`no action`) varre a tabela por `substitui_id` a cada `delete` do lote que é substituído. Nada apaga `entrega` hoje, então o índice não paga a escrita (dono: quem fizer o expurgo apagar `entrega`).
- [ ] (correcao-e-atencao, 1.0, test-engineer, rodada 3, 01/12) **`arquivo-do-titular.int.test.ts`, `a contestação vai nas duas versões`: o `not.toContain` da escola B sem controle positivo.** O caso não deixa passar vazamento, só não prova que a semente da escola B existe; um `toContain` do que a escola B tem, lido pelo titular dela, fecha (dono: a tarefa que tocar esse caso).
- [ ] (correcao-e-atencao, 1.0, test-engineer, rodada 3, 01/12) **A 0073 repete o corpo de `exigir_validacao_do_lote_aprovado` da 0023, sem teste que acuse a divergência.** Se a 0023 mudar, a cópia diverge calada; a spec não toca a 0023 (dono: quem alterar a função da validação).
- [ ] (correcao-e-atencao, 1.0, conformidade-reviewer e revisor-geral, rodada 3, 01/12) **Concordância da linha do lote substituído:** na Governança sai "Aprovado por um professor · … · substituída por nova correção" (masculino e feminino na mesma linha), e o verbo muda de gênero entre as duas telas (`VERBO_DA_APROVACAO` e `VERBO_DA_ENTREGA`). Pede um acerto de texto que o Arquiteto decide junto de `docs/interface.md` (dono: Arquiteto).

## Da correcao-e-atencao, tarefa 2.0, fora dela

- [ ] (correcao-e-atencao, 2.0, conformidade-reviewer, rodada 1, 01/12) **Os números da governança não fecham entre si com um recorrigido:** ele sai de "Gerado por IA" e continua em "Esperando" e "Aprovado por gente". Falta uma linha de apoio nos cards (`Governanca.tsx:91-92`, `Painel.tsx:138-139`). É texto novo de tela, e a 2.0 declara que não tem; levar ao Validador.
- [ ] (correcao-e-atencao, 2.0, infra-guardian, rodada 1, 01/12) **Índice `(escola_id, atividade_aplicada_id, id)` parcial em `tipo = 'lote_de_correcao'` em `entrega`:** o `entrega_turma_idx` não tem `atividade_aplicada_id` nem `ano_letivo_id`, e a subconsulta do `loteDaTela` lê os lotes da turma e filtra depois. É migration, e o custo hoje é pequeno e já era assim antes; reabrir quando o volume por turma crescer.
- [ ] (correcao-e-atencao, 2.0, revisor-geral, rodada 1, 01/12) **A entrada `substituida` de `CONSULTAS_POR_ESTADO` (`apps/web/src/areas/coordenacao/governanca/api/governanca.ts:67`) virou código morto:** tipar o `Record` com `EstadoDoFiltro`. Toca o tipo de `resumoPorEstadoQueryOptions`.
- [ ] (correcao-e-atencao, 2.0, tenancy-guardian, infra-guardian, test-engineer e revisor-geral, rodada 2, 01/12) **`apps/api/test/atividade.fixture.ts`: `INSTANTE_BASE_DOS_LOTES` entrou entre o JSDoc de `idDeLoteNaPosicao` e a função, e o JSDoc passa a documentar a constante.** Subir a constante, com o comentário dela, para antes do bloco, e trocar "uma hora à frente de agora" por "do instante em que o módulo carrega". Só comentário e posição; dono: a tarefa que tocar `atividade.fixture.ts` (a 5.0 usa `semearLote`).
- [ ] (correcao-e-atencao, 2.0, infra-guardian e test-engineer, rodada 2, 01/12) **`apps/api/test/semana-itens.int.test.ts`: a regex `^\(id = \(SubPlan \d+\)\)$` do `EXPLAIN` depende de como o Postgres escreve a SubPlan.** Casar só `id = (SubPlan` ou aceitar também `(SubPlan n).col1`; dono: quem atualizar a imagem do Postgres do compose de teste. Hoje está verde no Postgres 18 que o compose fixa, e a regex fica estreita de propósito.
## Da correcao-e-atencao, tarefa 3.0, fora dela

- [ ] (correcao-e-atencao, 3.0, infra-guardian e privacy-guardian, rodada 1, 01/12) **O campo novo muda o `marcaDoApresentado`:** quem leu a correção antes do deploy e aprova depois recebe `CONFLITO` e relê. Vale uma linha na nota do deploy da F6d ou no runbook; a 5.0 já mexe no runbook e pode levar a linha se couber (dono: Arquiteto).
- [ ] (correcao-e-atencao, 3.0, infra-guardian, conformidade-reviewer e revisor-geral, rodada 1, 01/12) **Lotes pendentes corrigidos antes da 3.0 guardam em `correcao.destaques` o `padrao_de_erro` da regra antiga,** e a tela agora o explica como "mesma alternativa em todas". Recalcular os pendentes no deploy, ou registrar na `techspec.md` §4 que o gravado não é recalculado; hoje só há dado sintético, e a 4.0 só recalcula o lote que o professor mandar corrigir de novo (dono: Arquiteto, antes do piloto).
- [x] (correcao-e-atencao, 3.0, frontend-reviewer, rodada 1, 01/12) **Com a API em 500, a tela de `Aprovar` ficou em "Carregando…" na foto:** conferir se o erro de carregamento aparece com "o que fazer" e "Tentar de novo" (a foto talvez só tenha pegado a nova tentativa), junto da correção do `apresentado` semeado da vitrine (500 ZodError em `validacaoParaATela`), que é correção própria antes da validação (dono: Arquiteto). **Feito em 01/12 na correção `2026-12-01-vitrine-apresentado-semeado`:** a tela já tinha o erro e o "Tentar de novo" (a foto pegou a nova tentativa automática de um segundo); o 500 era só da semente, e agora há teste dos dois.
- [ ] (correcao-e-atencao, 3.0, pedagogia-reviewer, rodada 2, 01/12) **`cenarios.md:16` ainda descreve o cenário RF1 da primeira linha como teste de unidade em `correcao-de-objetiva.test.ts`;** na 3.0 ele é de integração (`correcao.int.test.ts › o destaque não compara o aluno com a turma`), com o unitário só dizendo que o padrão do aluno, por si, não dispara. Alinhar na próxima edição do `cenarios.md` (dono: Arquiteto).
- [x] (correcao-e-atencao, 3.0, test-engineer, rodada 2, 01/12) **`correcao.int.test.ts`, `o destaque não compara o aluno com a turma`: o `expect(davi).not.toHaveProperty('motivos')` sempre passa,** porque o contrato da correção do aluno não tem o campo; trocar por `toBeDefined()` ou tirar, quando a 4.0 mexer no mesmo arquivo. A prova está no `destaques` vazio com o Davi em `outras` (dono: a 4.0). **Feito na 4.0:** o `expect` saiu; o `lote.destaques` vazio com o Davi em `outras` (`toMatchObject`) já prova.

## Da correcao-e-atencao, tarefa 4.0, fora dela

- [ ] (correcao-e-atencao, 4.0, infra-guardian, rodada 1, 02/12) **`recalcularLote` faz um `UPDATE` por aluno** (~40 por turma) com a aplicação presa em `for update`; um único `UPDATE ... FROM (VALUES ...)` encurta a trava. Muda a forma da escrita e pede mutação nova (dono: Implementador).
- [ ] (correcao-e-atencao, 4.0, infra-guardian, rodada 1, 02/12) **Índice parcial `entrega (escola_id, substitui_id) where substitui_id is not null`:** migration seguinte, expandindo (a FK `substitui_id` é da 1.0; regra 80, item 9) (dono: Implementador).
- [ ] (correcao-e-atencao, 4.0, revisor-geral e conformidade-reviewer, rodada 1, 02/12) **`recalcularLote` sem conferir a contagem:** lançar `InvariantException` quando as linhas atualizadas forem menos que as respostas do lote, ou provar que as respostas ficam congeladas depois do encerramento, inclusive no lançamento à mão do papel. A premissa está escrita no docblock (dono: Implementador).
- [ ] (correcao-e-atencao, 4.0, revisor-geral, rodada 1, 02/12) **`cenarios.md:20` aponta o caso do aprovado desatualizado para `gabarito.int.test.ts`,** mas a 4.0 o pôs em `recorrecao.int.test.ts` (dono: Arquiteto, na próxima edição do `cenarios.md`).
- [ ] (correcao-e-atencao, 4.0, privacy-guardian, rodada 1, 02/12) **`docs/lgpd.md:102`:** uma linha dizendo que o histórico mostrado à professora é o do lote aprovado naquele instante; a 9.0 faz se tocar a linha (dono: Implementador).
- [x] (correcao-e-atencao, 4.0, conformidade-reviewer, rodada 1, 02/12) **Auditoria do "Corrigir de novo":** a 6.0 decide se acrescenta `lote.recorrigido` (o recálculo no lugar e o substituto criado hoje não deixam registro próprio); a 5.0 faz o `lote.aprovado` ganhar `substituiu`. Decidido na 6.0: não se acrescenta; a lista de auditoria da Tech Spec §7 não o tem, e a cadeia aprovado → `gabarito.corrigido` → `lote.aprovado` com `substituiu` é provada em `gabarito.int.test.ts`.
- [x] (correcao-e-atencao, 4.0, test-engineer, rodada 1, 02/12) **Corrida de dois "Corrigir de novo"** (dois `encerrar` em paralelo sobre o aprovado desatualizado: nasce um pendente só): a 6.0, junto de "Correção × correção". Feito na 6.0, em `gabarito-corridas.int.test.ts`.
- [ ] (correcao-e-atencao, 4.0, tenancy-guardian e revisor-geral, rodada 2, 02/12) **`recorrecao.int.test.ts`, o `EXPLAIN` do histórico:** a regex `/escola_id.*turma_id/` do `Index Cond` do `substituto` também passa se `escola_id` vier depois de outra coluna (ancorar no início), e um `Bitmap Heap Scan` deixaria o `Index Cond` no nó filho, sem `Alias` (aceitar também `Recheck Cond`, ou olhar o nó filho) (dono: Implementador).
- [ ] (correcao-e-atencao, 4.0, revisor-geral, rodada 2, 02/12) **`correcao.service.ts`, o `#build`:** um docblock de uma linha dizendo o que o lote montado inclui; a 5.0 reabre o `#build` (dono: Implementador).
- [ ] (correcao-e-atencao, 4.0, infra-guardian, rodada 2, 02/12) **`correcao.service.ts`, o `#build` roda `registrosDaAplicacao` dentro da transação de `aprovarLote`:** pode ficar só na leitura, para encurtar a trava; é a troca de lugar que a ordem da rodada 1 pediu a seis revisores, e a consulta é pequena e usa índice (dono: Implementador).
- [ ] (correcao-e-atencao, 4.0, revisor-geral, rodada 3, 02/12) **`tasks/prd-correcao-e-atencao/4_task.md`, a seção "Mutações":** o registro "Mutação de teste (rodada 2, só local, desfeita)" está na lista "Sem bloco, com o motivo"; ficaria mais claro numa nota própria (dono: Implementador).
- [ ] (correcao-e-atencao, 3.0, test-engineer, rodada 2, 01/12) **`correcao.int.test.ts`, `o destaque não compara o aluno com a turma`: o `expect(davi).not.toHaveProperty('motivos')` sempre passa,** porque o contrato da correção do aluno não tem o campo; trocar por `toBeDefined()` ou tirar, quando a 4.0 mexer no mesmo arquivo. A prova está no `destaques` vazio com o Davi em `outras` (dono: a 4.0).
- [ ] (correcao-e-atencao, correção `2026-12-01-vitrine-apresentado-semeado`, 01/12) **`apps/api/test/escola-tutor.fixture.ts` (`RESUMO_SINTETICO = { alunos: 1, enviadas: 1 }`) e `apps/api/test/arquivo-do-titular.int.test.ts:190` gravam à mão, em `validacao_do_lote`, um `apresentado` que o contrato recusa** (como a vitrine gravava): nenhum teste lê esse lote pela API, então não quebra nada, mas um teste que abrir o `GET …/correcao` de um lote aprovado dessa fixture recebe 500. Trocar por um resumo completo quando algum teste precisar ler (dono: quem usar `lancarLote` com `aprovada` e ler o lote).
- [x] (correcao-e-atencao, correção `2026-12-01-vitrine-apresentado-semeado`, 01/12) **A foto da tela Aprovar com a API em 500 mostra "Carregando a correção…" por um segundo:** é a nova tentativa automática do `shouldRetry`, que repete `ERRO_INTERNO` uma vez, e só então vêm o erro e "Tentar de novo". Não é defeito da tela; `Aprovar.test.tsx` prova os dois tempos. Registro para a próxima foto não abrir a mesma investigação.
- [ ] (correcao-e-atencao, correção `2026-12-01-vitrine-apresentado-semeado`, revisor-geral, rodada 2, 01/12) **`Aprovar.test.tsx`: um `afterEach(() => vi.useRealTimers())` do arquivo no lugar do `try/finally` de cada teste com relógio falso** (o do erro 500 e o da linha ~486). Só organização. E o teste do 500 ainda usa `shouldAdvanceTime: true` (a folga de meio prazo, 500 ms, vem do tempo real): se voltar a oscilar, ligar o relógio falso sem `shouldAdvanceTime` só nesse trecho e avançar também no `findByText` e no `waitFor`, ou injetar o `retryDelay` (dono: quem tocar o arquivo).
- [ ] (correcao-e-atencao, correção `2026-12-01-vitrine-apresentado-semeado`, 5 revisores, 01/12) **Resumo incoerente na vitrine:** a escola cheia semeia o `apresentado` completo, mas a `tentativa_atividade` do lote sem respostas, então a aba Resumo mostra "3 de 4 questões" e a tabela "Por questão" mostra "0 de 1" e "em branco 1" nas quatro, porque `GET …/correcao` monta o resumo ao vivo das respostas. Semear respostas coerentes com `porHabilidade` (ou conferir em teste que o `apresentado` gravado é o que o servidor monta) muda o dado que outros specs de e2e leem da escola cheia (`areas`, `painel-da-coordenacao` e os que usam `governanca.ts`): conferir cada um (dono: Arquiteto, antes da validação da F6d, cuja foto mostra isso).

## Da correcao-e-atencao, tarefa 9.0, fora dela

- [x] (correcao-e-atencao, 9.0, implementador, 02/12) **A versão adaptada pedida depois da correção do gabarito leva a explicação do original, escrita para o gabarito anterior,** sem marca: o gabarito do artefato dela já é o efetivo, e a regra "onde o gabarito lido difere do artefato" (`techspec.md` §5.7) não a alcança. O modelo recebe o conteúdo no gabarito efetivo e a explicação antiga, e pode repeti-la. Decidir se a adaptação descarta ou marca a explicação das questões corrigidas (dono: Arquiteto, antes do piloto). **Feito (correção `2026-12-04-explicacao-na-adaptada`):** a explicação das questões em outro gabarito é descartada, não vai ao modelo, e no lugar fica a frase fixa.
- [ ] (correcao-e-atencao, 9.0, tenancy-guardian, rodada 1, 02/12) **`ArtefatoRepository.correcoesDoGabarito(originalId)` recebe o id solto:** receber o `ArtefatoLido` garantiria pela assinatura a ordem "só depois do `porId`", como pede o `fontesDosMateriais`, que tem a mesma disciplina de chamada; muda a assinatura e os três chamadores (dono: Implementador).
- [ ] (correcao-e-atencao, 9.0, pedagogia-reviewer, rodada 1, 02/12) **Tela do aluno: uma linha curta dizendo que "a pontuação já considera a correção"** junto da frase do gabarito corrigido; é texto novo para o aluno, decisão de produto e pedagogia (dono: Arquiteto).
- [ ] (correcao-e-atencao, 9.0, revisor-geral, rodada 1, 02/12) **A recusa `IA_SAIDA_INVALIDA` da adaptação por correção durante a geração:** conferir, na 6.0 (que cria a rota que grava a correção), se entra em alguma métrica de qualidade do modelo, porque é ali que a corrida passa a ter caminho de escrita (dono: Implementador da 6.0).
- [ ] (correcao-e-atencao, 9.0, infra-guardian e revisor-geral, rodada 1, 02/12) **`correcoesDoGabarito` sem `.limit`:** o contrato do `GET /v1/artefatos/:id` limita a lista a `MAXIMO_DE_QUESTOES_POR_ATIVIDADE * MAXIMO_DE_VERSOES_NO_ARTEFATO`, e mais que isso cai no parse; a 6.0 limita quantas correções por questão a gravação aceita (dono: Implementador da 6.0).
- [ ] (correcao-e-atencao, 9.0, test-engineer, rodada 1, 02/12) **Teste de concorrência entre a rota de correção do gabarito e o `concluir` da adaptação:** hoje a correção entra por SQL e não toma a trava do artefato; a 6.0, quando a rota existir (dono: Implementador da 6.0).
- [ ] (correcao-e-atencao, 9.0, frontend-reviewer, rodada 1, 02/12) **A vitrine ter um artefato com gabarito corrigido** (uma linha em `gabarito_corrigido` no `semear` da vitrine), para a foto do estado novo sair sem SQL à mão (dono: Implementador, na próxima tarefa com tela do artefato).
- [x] (correcao-e-atencao, 9.0, conformidade-reviewer, pedagogia-reviewer, llm-integrator e revisor-geral, rodada 2, 02/12) **Na mesma decisão sobre a versão adaptada (primeira linha desta seção):** tratar como pré-condição do piloto; incluir ao menos um aviso na aprovação da versão, nas questões corrigidas; considerar o caso inverso (a versão herda a explicação de B, e o gabarito volta para B); e registrar a exceção no `cenarios.md`, que hoje só está na `techspec.md` §5.7 e §7b, ainda sem teste (dono: Arquiteto, antes do piloto). **Feito (correção `2026-12-04-explicacao-na-adaptada`):** a professora lê a frase no lugar da explicação na versão que vai aprovar; a questão devolvida ao gabarito do modelo fica com a explicação; a linha está no `cenarios.md` (RF2), com teste.
- [ ] (correcao-e-atencao, 9.0, pedagogia-reviewer, rodada 2, 02/12) **Em B → D → C a frase da correção atribui ao último autor a passagem inteira:** sugestão, "Gabarito corrigido de B para C (última correção: Professor Marcos, em 02/12)"; texto novo de tela (dono: Arquiteto).
- [ ] (correcao-e-atencao, 9.0, infra-guardian, rodada 2, 02/12) **O `Promise.all` do `meuDiagnostico` ocupa até três conexões do pool (quatro desde a 8.0, com as contestações do aluno):** quando essa leitura entrar num cenário de carga, conferir a espera do pool contra os 100 ms (R40) e medir o `EXPLAIN` do `registrosDaAplicacao` com a junção com `usuario`, que o diagnóstico também paga desde o encontro com a 5.0 (o `EXPLAIN` de hoje mede só o histórico; revisor-geral e infra-guardian, correção `2026-12-02-encontro-9`) (dono: quem escrever o cenário de carga com o diagnóstico do aluno). Da 8.0 (infra-guardian e revisor-geral, rodada 1): incluir o `meu-diagnostico` no cenário `rajada`.
- [ ] (correcao-e-atencao, 9.0, test-engineer, rodada 2, 02/12) **`registrosDaAplicacao`, `registrosDosOriginais` e a fixture `corrigirGabaritoNoBanco` ordenam pelo id v7,** que não desempata duas linhas do mesmo milissegundo (vem da 4.0): olhar no teste de concorrência da 6.0, na linha acima (dono: Implementador da 6.0).
- [ ] (correcao-e-atencao, 9.0, frontend-reviewer, rodada 2, 02/12) **A 360 px o rótulo "FERRAME…" sai truncado na barra de baixo e a aba "NA TURMA" cai para a segunda linha na tela do artefato** (já existia; o rótulo está também nas linhas anteriores sobre a barra de baixo) (dono: quem tocar a casca ou as abas do artefato).

## Da correcao-e-atencao, tarefa 5.0, fora dela

- [ ] (correcao-e-atencao, 5.0, conformidade-reviewer, rodada 1, 02/12) **Auditoria de sistema para a volta do código:** o bloco SQL de `docs/runbook.md` ("Voltar o código depois da correcao-e-atencao 5.0") rejeita o recorrigido aprovado e devolve o anterior sem gravar auditoria; hoje a trilha é o `lote.aprovado` com `substituiu` mais a justificativa fixa. Uma linha de auditoria de sistema (autor `rotina` ou a pessoa de plantão, finalidade "volta do código") muda o contrato do SQL, que roda à mão. A tela que mostra lote rejeitado (10.0) não deve exibir `decidida_por` como autor da rejeição quando a justificativa for a fixa do bloco
- [ ] (correcao-e-atencao, 5.0, infra-guardian e privacy-guardian, rodada 1, 02/12) **`registrosDaAplicacao` sem a junção com `usuario`:** o método ganhou o autor e a hora para a tela da recorreção, e também roda no `encerrar` (`encerramento.ts`) e, desde o encontro com a 9.0, no `meuDiagnostico` do aluno, que não usam o nome. Uma variante sem a junção para os dois muda a assinatura de um método de `packages/core` usado por outra tarefa; a junção é por chave primária e o nome não sai de nenhum dos dois. Se a variante nunca for escrita, falta o caso que confira a resposta do `encerrar` contra o nome de quem corrigiu (test-engineer, correção `2026-12-02-encontro-9`)
- [ ] (correcao-e-atencao, 5.0, revisor-geral e test-engineer, rodada 2, 02/12) **O bloco SQL da volta não aguenta rodar duas vezes numa cadeia A→B→C:** a segunda execução rejeitaria também o B (que voltou a `aprovada`) e desfaria duas recorreções. Duas saídas: pôr o mesmo `not exists` da conferência (sem substituto rejeitado com a frase fixa) no primeiro `update`, com um caso que rode o bloco duas vezes; ou dizer no "Não faça" do runbook que o bloco não se roda de novo. A volta do código é procedimento do operador, rodada uma vez, e não vai ao ar com a 5.0
- [ ] (correcao-e-atencao, 5.0, conformidade-reviewer, infra-guardian e test-engineer, rodada 2, 02/12) **No runbook, "Antes de rodar o bloco, anote os ids" está escrito depois do bloco:** passar o parágrafo para antes do bloco, e rodar a consulta dos ids em algum caso (hoje nenhum caso a roda). Mesma seção da linha anterior
- [ ] (correcao-e-atencao, 5.0, privacy-guardian, rodada 2, 02/12) **O "Depois" do runbook manda registrar ids de lote no `TODO.md`, e o repositório é público:** dizer no texto "nunca turma, escola por nome nem aluno". Mesma seção das linhas anteriores

## Da correcao-e-atencao, tarefa 6.0, fora dela

- [ ] (correcao-e-atencao, 6.0, tenancy-guardian e revisor-geral, rodada 1, 02/12) **Conferir o alcance antes de consultar a suspensão no `POST …/gabarito`** (`gabarito.service.ts`, `#corrigir`): hoje a suspensão é consultada antes de a transação abrir, como a Tech Spec §5.1, item 1, descreve; a falha dela não revela se o id existe. Mudar a ordem muda o comportamento e o texto da spec (dono: Implementador)
- [x] (correcao-e-atencao, 6.0, conformidade-reviewer, rodada 1, 02/12) **Em `ja_no_gabarito`, a tela do professor não pode dizer que há lote novo para aprovar:** o `POST` responde `recorrigida` sem ter escrito nada. Texto próprio na tela ou campo no contrato (dono: quem implementar a 10.0). Feito na 10.0: a tela relê o gabarito depois do `POST` e diz "o resultado aprovado já está neste gabarito"
- [x] *(feito na 13.0: linhas da contestação e do gabarito corrigido em `docs/lgpd.md`)* (correcao-e-atencao, 6.0, conformidade-reviewer e privacy-guardian, rodada 1, 02/12) **`docs/lgpd.md`:** registrar que o `decidida_por` da contestação aceita pode ser de professor sem vínculo naquela turma, que os professores das outras turmas veem a contagem de contestações por turma (linha 65), e que o id de uma contestação eliminada fica órfão na auditoria `gabarito.corrigido` (linha 101). A AIA da funcionalidade é a 13.0 (dono: Implementador)
- [ ] (correcao-e-atencao, 6.0, infra-guardian, rodada 1, 02/12) **Rótulo `resultado` (`ok`, `recusado`, `erro`) no histograma `correcao.gabarito.duracao`:** muda o contrato da métrica (rótulo, painel e o caso que exige só `escola_id`) (dono: Implementador)
- [ ] (correcao-e-atencao, 6.0, infra-guardian, rodada 1, 02/12) **O maior número de turmas por atividade numa escola de 60 turmas** não está anotado na Tech Spec §10; acima de um N de aplicações, a correção iria para job (dono: Validador)
- [ ] (correcao-e-atencao, 6.0, infra-guardian, rodada 1, 02/12) **A correção do gabarito no cenário k6 de prova online:** a Tech Spec §7c diz que a correção é rara, e o efeito na prova está provado no caso do `pg_locks` (dono: Validador)
- [x] *(feito na 13.0: AIA da correção, 6.5)* (correcao-e-atencao, 6.0, revisor-geral, rodada 1, 02/12) **A janela da suspensão lida fora da transação é de um pedido só:** dizer isso numa linha da AIA ou do runbook, junto do monitoramento e da suspensão (dono: quem implementar a 13.0, subtarefa 13.5)
- [ ] (correcao-e-atencao, 6.0, revisor-geral, rodada 1, 02/12) **Conferir o p95 de `correcao.gabarito.duracao` no primeiro uso real** antes de fechar a Tech Spec §10 (dono: Validador)
- [ ] (correcao-e-atencao, 6.0, revisor-geral, rodada 2, 02/12) **O `cenarios.md` cita a exceção declarada à regra 10, item 4** (Tech Spec §5, "Exceção declarada"), para o validador achá-la sem deduzir do RF4 (dono: Arquiteto, na próxima edição do `cenarios.md`)
- [x] *(feito na 13.0: AIA da correção, 6.6)* (correcao-e-atencao, 6.0, revisor-geral, rodada 2, 02/12) **Dizer no runbook ou na AIA que nenhum outro caminho pode subir a trava da aplicação de `for share` para `for update` nem reabrir uma encerrada** (docblock de `#lock`), junto da linha da janela de suspensão (dono: quem implementar a 13.0, subtarefa 13.5)
- [ ] (correcao-e-atencao, 6.0, test-engineer, rodada 2, 02/12) **O caso do `EXPLAIN` das aplicações do artefato exige `artefato_pkey`, que depende do planejador:** se oscilar, aceitar no ramo do id a chave primária ou um índice composto que comece pela escola (dono: Implementador)

## Da correcao-e-atencao, tarefa 7.0, fora dela

- [ ] (correcao-e-atencao, 7.0, implementação) **`tools/processo/mutacoes.ts` passa o nome do caso cru ao `-t` do Vitest:** nome com parênteses vira grupo de expressão regular, nenhum caso roda e o bloco sai como "o teste continuou verde" em vez de recusado por nenhum caso ter rodado. Escapar o nome, ou recusar a corrida sem caso (dono: Orquestrador, correção de processo)
- [ ] (correcao-e-atencao, 7.0, infra-guardian, rodada 1, 04/12) **Responder à `JA_CONTESTADA` repetida antes da trava**, se o reenvio da tela do aluno (12.0) gerar volume de verdade; hoje o balde de 30 por minuto limita o peso (dono: quem implementar a 12.0)
- [x] *(feito na 13.0: a linha da contestação em `docs/lgpd.md`)* (correcao-e-atencao, 7.0, privacy-guardian, rodada 1, 04/12) **`docs/lgpd.md`, linha da contestação:** dizer que, na aceita, `decidida_por` é o `corrigido_por` do registro ligado, e que o id continua na linha depois de o professor ser eliminado; a regra está na `techspec.md` §3 e no `docs/modelo-de-dados.md` (dono: quem implementar a 13.0). Da 8.0 (privacy-guardian, rodada 1), na mesma linha do documento: a lista do professor traz o nome do aluno e sai com `no-store`, e a `situacao` é calculada na leitura, nunca gravada
- [x] (correcao-e-atencao, 7.0, revisor-geral, conformidade-reviewer e test-engineer, rodada 2, 04/12) **O ramo "sem `gabarito_corrigido`, nasce `aberta` mesmo marcando o efetivo" (§5.5) não tem cenário nem teste próprio:** escrever na §5.5 que é defensivo ou, se o estado puder acontecer, pôr a linha no `cenarios.md` e o teste; hoje o estado não acontece e `contestacao_de_questao_aceita_com_gabarito` impede o pior caso (dono: quem implementar a 8.0). Feito na 8.0: a §5.5 diz que o ramo é defensivo

## Da correcao-e-atencao, tarefa 8.0, fora dela

- [ ] (correcao-e-atencao, 8.0, implementação, 04/12) **O teto de 700 da lista de contestações** supõe turma de até 35 alunos: acima disso, as decididas que passam do teto não aparecem para a professora (as abertas vêm primeiro). Decidir se o teto sobe ou se a lista ganha página, quando houver turma maior contestando muito; fechar **antes do piloto** (conformidade-reviewer e privacy-guardian, rodada 1). Junto, um campo `truncada` (ou o total) no `ListaDeContestacoesResponse` para a tela saber que cortou: muda o contrato, e a `techspec.md` §4 fixa a resposta de hoje (infra-guardian, rodada 1) (dono: Arquiteto)
- [ ] (correcao-e-atencao, 7.0, conformidade-reviewer, rodada 1; passada pela 8.0, que não mostra quem decidiu) **Ao mostrar quem decidiu uma aceita e quando** (o dossiê), ler o `corrigido_em` pelo `gabarito_corrigido_id`, e não o `decidida_em`, que na aceita automática é a hora da contestação (dono: quem implementar o dossiê)
- [ ] (correcao-e-atencao, 8.0, infra-guardian, rodada 1, 04/12) **A contagem de abertas do `GET …/correcao` pode ir para um `Promise.all`** quando `CorrecaoService.read` for mexida de novo (dono: quem mexer nela)
- [ ] (correcao-e-atencao, 8.0, test-engineer, rodada 1, 04/12) **O `EXPLAIN` das consultas da contestação prova que há caminho pelo índice, não que o planejador o escolhe** (o teste desliga `seqscan`, `bitmapscan`, laço aninhado e `mergejoin`): confirmar com estatísticas reais no cenário de carga (dono: quem escrever o cenário de carga com o diagnóstico do aluno)
- [ ] (correcao-e-atencao, 8.0, test-engineer, rodada 2, 04/12) **O caso do aluno transferido em `recusa.int.test.ts` não tem controle** que mostre o aluno lendo algo pela turma nova ao lado do `NAO_ENCONTRADO` do diagnóstico antigo (dono: quem tocar `recusa.int.test.ts`)
- [x] *(feito na 13.0: a linha do `cenarios.md` diz que a afirmação vem de regra anterior e que o transferido não tem teste próprio no arquivo)* (correcao-e-atencao, 8.0, test-engineer, rodada 2, 04/12) **A linha de RF4 do `cenarios.md` sobre o aluno transferido diz que ele recebe a contestação pelo arquivo do titular**, sem asserção no teste citado: citar o teste do arquivo do titular que prova isso, ou dizer que a afirmação vem de regra anterior (dono: quem implementar a 13.0)

## Da correção 2026-12-02-entrega-escrita-na-recorrecao (a guarda de quem escreve na entrega), fora dela

Recomendações dos revisores da correção (`tasks/correcoes/2026-12-02-entrega-escrita-na-recorrecao.md`, 1ª rodada) que não entraram nela. Fica para a retro e a validação.

- [ ] (correção `2026-12-02-entrega-escrita-na-recorrecao`, tenancy-guardian, privacy-guardian, infra-guardian, conformidade-reviewer e test-engineer, rodada 1, 02/12) **A guarda de quem escreve na entrega (`apps/api/src/entrega/entrega.int.test.ts`) só acha o texto literal `.update(entrega)`:** não pega alias (`update(schema.entrega)`, `const e = entrega`, `import { entrega as lote }`), `.update( entrega )` com espaço, `sql` cru ou `db.execute` com `update entrega` (o `infra-guardian` sugere o padrão `/update\s+"?entrega"?\b/iu`), nem `.insert(entrega)` com `estado: 'aprovada'` (o `createLote` do `core` conta com o default `pendente`); alternativa: provar no banco que o lote nasce `pendente` sem autor de decisão. Limite anterior a esta correção; cada padrão novo é cláusula nova de guarda, com mutação própria

## Da correcao-e-atencao, tarefa 10.0, fora dela

- [ ] (correcao-e-atencao, 10.0, triagem do Arquiteto, 02/12) **`Aprovar` rola a página a 1366 × 768 (R10 de `docs/interface.md`), desde antes da F6d.** Medido pelo Implementador na 10.0: aba Destaques com 135 px e a página já rola; aba Resumo com 754 px num lote de 2 questões; a `CascaDaEscola` é `min-h-screen`. O `e2e/professor-aprovar.spec.ts` nunca chamou `paginaNaoRola` (a 3.0 supôs que chamava). Caber pede desenho da tela da ação oficial: o que fica parado (o voltar, o título, a situação, os números, o contador e o "Aprovar"/"Rejeitar") e o que rola por dentro (o painel da aba, como `useTopoDoPainel` e `O_MIOLO_DO_DOCUMENTO` em `areas/professor/artefatos/miolo-do-documento.ts`), sem esconder o que a validação registra como apresentado (D56). Ao fechar: `paginaNaoRola` no caso da tela de `e2e/professor-aprovar.spec.ts` e no `e2e/professor-gabarito.spec.ts`. Dono: o Joaquim decide se vira correção ou spec de interface (a F6d mede só o que acrescenta, `cenarios.md` §4b).
- [ ] (correcao-e-atencao, 3.0, pedagogia-reviewer, levada à 10.0, 02/12) **Frase de ajuda na linha "Quase todos acertaram"** ("pode indicar questão fácil ou gabarito a conferir"): não aplicada na 10.0, porque é texto novo que a spec não pede e acrescenta juízo ao fato (D88). Dono: Arquiteto
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 1, 02/12) **O diálogo de corrigir o gabarito não traz o enunciado nem o texto das alternativas:** um caminho para abrir a questão, ou o enunciado no contrato do `GET …/gabarito`. É a divergência da 1ª triagem (`cenarios.md` §4 "Estados"); muda contrato. Dono: Arquiteto
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 1, 02/12) **"Confira abaixo antes de tentar de novo" não aponta para nada no diálogo:** sugestão "Confira o gabarito de agora, acima, antes de tentar de novo". A frase é a da tabela de erros de `cenarios.md` §4, linha "prazo ou conexão". Dono: Arquiteto
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 1, 02/12) **A releitura do gabarito que falha com dado em memória é silenciosa:** dizer e oferecer "Tentar de novo" (aviso e ação novos na tela)
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 1, 02/12) **A letra da alternativa é minúscula na tabela e no painel do destaque e maiúscula no diálogo e no quadro do recorrigido:** a minúscula é anterior à 10.0 (`aprovar.ts`, `letraDaAlternativa`) e o `e2e/professor-aprovar.spec.ts` a confere; unificar muda a tela inteira
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 1, 02/12) **Rolagem de `Aprovar` a 1366 × 768 e a 360 px com o quadro do recorrigido:** o quadro empurra as abas para trás da barra presa, e no celular a barra e a navegação cobrem parte dele. Entra no desenho pendente da linha da rolagem, acima (`techspec.md` §8)
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 1, 02/12) **O quadro "O que mudou no gabarito" é escrito à mão e repete o tom `info` do `Alert`:** avaliar na recomposição da área
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 1, 02/12) **A semente da vitrine é incoerente no lote da professora** (3 acertos na distribuição e "0 de 1" por questão) **e não tem o estado "Corrigir de novo" por gabarito desatualizado.** `tools/vitrine/` ficou fora da 10.0. Dono: Implementador, na próxima tarefa com tela
- [ ] (correcao-e-atencao, 10.0, conformidade-reviewer, rodada 1, 02/12) **A frase do `CONFLITO` perdeu "e nada foi aprovado".** O texto é o da tabela de erros de `cenarios.md` §4, linha `CONFLITO` (aprovar). Dono: Arquiteto
- [ ] (correcao-e-atencao, 10.0, conformidade-reviewer, rodada 1, 02/12) **No recorrigido que substitui um aprovado, dizer quem aprovou o lote que continua valendo:** a `recorrecao` traz o substituído só pelo id; muda contrato. Dono: Arquiteto
- [ ] (correcao-e-atencao, 10.0, conformidade-reviewer, rodada 1, 02/12) **Na validação da funcionalidade, citar o e2e da 10.0 junto dos testes da 6.0 para o "o recorrigido nasce pendente".** Dono: Validador
- [ ] (correcao-e-atencao, 10.0, infra-guardian e revisor-geral, rodada 1, 02/12) **Restringir o que `recarregarDepoisDoLote` invalida e tirar a leitura "de depois" do alcance dela.** Condicional: hoje são poucas leituras, e nada dispara a releitura com o resultado aberto
- [ ] (correcao-e-atencao, 10.0, privacy-guardian, rodada 1, 02/12) **Contagem 1 de contestações em turma pequena pode identificar alguém:** conferir na retro (o contrato é da 6.0 e não leva dado de aluno)
- [ ] (correcao-e-atencao, 10.0, tenancy-guardian, test-engineer, revisor-geral, privacy-guardian, infra-guardian e frontend-reviewer, rodada 2, 04/12) **O `10_task.md` tem as 14 linhas "Sem aplicar" da 1ª rodada repetidas dentro da tabela "Revisões"** (foram coladas no fim do arquivo; a seção é do hook, e a cópia em `.processo/revisoes/` as devolveria). Não contam no commit. Na retro, decidir como a tabela que chega por ordem nunca vai parar depois de "## Revisões"
- [ ] (correcao-e-atencao, 10.0, test-engineer, rodada 2, 04/12) **O `[aria-live="polite"]` com `.first()` no `e2e/professor-gabarito.spec.ts` depende da ordem das regiões;** um atributo próprio tiraria a dependência
- [ ] (correcao-e-atencao, 10.0, revisor-geral, rodada 2, 04/12) **`vi.unstubAllGlobals()` dentro do laço em `CorrigirGabarito.test.tsx`** (o caso do lote decidido entre a correção e a leitura): separar com `it.each`
- [ ] (correcao-e-atencao, 10.0, frontend-reviewer, rodada 2, 04/12) **O título é cortado a 360 px em Atividades da turma** ("Estequiometria: lista s..."): deixar quebrar em duas linhas. Linha de lista que a 10.0 não altera; entra na recomposição da área

## Da correcao-e-atencao, tarefa 12.0, fora dela

- [ ] (correcao-e-atencao, 12.0, conformidade-reviewer e pedagogia-reviewer, rodada 1, 04/12) **A frase de "Como estou indo" deixou de indicar a quem recorrer no que não é contestar uma questão** (habilidade, depois da recusa). Para a retro: o texto é o do `cenarios.md` §4
- [ ] (correcao-e-atencao, 12.0, revisor-geral, rodada 1, 04/12) **"Contestar esta questão" também na questão que o aluno acertou:** frase própria ou sair. Para a retro: o revisor diz que o RF3 permite, e mudar é decisão de produto
- [ ] (correcao-e-atencao, 12.0, pedagogia-reviewer, rodada 1, 04/12) **Mostrar a alternativa contestada** ("Você contestou marcando: C. …") e trocar o fim da frase de `recusada_e_corrigida`: texto novo e mudança no `cenarios.md` §4. (11.0, 04/12: o `frontend-reviewer` pede que o fim "a alternativa que você marcou", ambíguo ao lado de "Você marcou", em `contestacao.ts`, seja corrigido **antes da validação da spec**)
- [ ] (correcao-e-atencao, 12.0, pedagogia-reviewer e frontend-reviewer, rodada 1, 04/12) **Na folha, dizer a resposta do gabarito** (e o que o aluno marcou) **e avisar que cada questão só se contesta uma vez:** textos novos, que mudam o `cenarios.md` §4
- [ ] (correcao-e-atencao, 12.0, pedagogia-reviewer, rodada 1, 04/12) **Lote reaprovado com a folha aberta:** marcar o novo gabarito dá `ENTRADA_INVALIDA`, sem reler; frase própria com `releia: true`. Texto e comportamento novos
- [ ] (correcao-e-atencao, 12.0, frontend-reviewer, rodada 1, 04/12) **"Cancelar" durante o "Enviando…" fecha a folha sem sinal de envio na questão:** texto e comportamento novos
- [ ] (correcao-e-atencao, 12.0, frontend-reviewer, rodada 1, 04/12) **A 1366 × 768 o resultado do aluno mede 830 px e o Eu 848 px;** a lista da questão para antes do fim da coluna e corta o botão da questão 2. Conferir na 11.0 com descrição de habilidade longa (`paginaNaoRola` na tela do aluno, `cenarios.md` §4b)
- [ ] (correcao-e-atencao, 12.0, frontend-reviewer, rodada 1, 04/12) **"Conteste no resultado da atividade." não leva a lugar nenhum:** link para Tarefas ou no título da atividade. Navegação nova em `ComoEstouIndo.tsx`
- [ ] (correcao-e-atencao, 12.0, conformidade-reviewer, pedagogia-reviewer e frontend-reviewer, rodada 1, 04/12) **Vitrine incoerente** ("respondeu 0 de 4" e "acertou 3 de 4"), habilidades que não combinam com as listas, e sem contestação recusada nem aceita semeada: `e2e/support/governanca.ts` (`loteAprovado`)
- [ ] (correcao-e-atencao, 12.0, pedagogia-reviewer, rodada 2, 04/12) **Marcar a justificativa como fala de quem dá a aula** (recuo, borda ou aspas), para separá-la da frase do sistema que vem depois (`recusada_e_corrigida`)
- [ ] (correcao-e-atencao, 12.0, frontend-reviewer, rodada 2, 04/12) **Com o erro no rodapé o miolo da folha encolhe:** a 360 × 640 e a 640 × 360 a alternativa marcada fica quase toda escondida depois do 429; trazê-la à vista quando a falha aparece
- [ ] (correcao-e-atencao, 12.0, revisor-geral, rodada 2, 04/12) **O comentário em `Contestar.tsx:54` e a frase nova do `docs/interface.md` contam o defeito antigo,** e não como a tela funciona hoje

## Da correcao-e-atencao, tarefa 11.0, fora dela

- [ ] (correcao-e-atencao, 11.0, infra-guardian, rodada 1, 04/12) **`staleTime` curto no `GET …/contestacoes`:** só se a medida da rajada da manhã mostrar esse GET entre os mais chamados
- [ ] (correcao-e-atencao, 11.0, conformidade-reviewer, rodada 1, 04/12) **O rótulo "Aceitar" pode enganar,** porque corrige o gabarito de todos: conferir com a professora no piloto (retro)
- [ ] (correcao-e-atencao, 11.0, privacy-guardian, rodada 1, 04/12) **O aviso "Escreva sobre a questão…" como candidato a lembrete** também na tela do aluno ou na AIA (retro)
- [ ] (correcao-e-atencao, 11.0, revisor-geral, rodada 1, 04/12) **`escolhaInicial` igual ao gabarito vigente abre o diálogo com o botão desligado, sem frase:** caso raro, pede frase de tela nova
- [ ] (correcao-e-atencao, 11.0, revisor-geral, rodada 1, 04/12) **"Recusando…" espera o lote ser relido:** medir no perfil de rede; o comportamento é o desenhado
- [ ] (correcao-e-atencao, 11.0, test-engineer, rodada 1, 04/12) **Dois alunos com o mesmo nome na mesma questão:** "(1 de 2)" no botão e no diálogo; muda o nome acessível e o diálogo
- [ ] (correcao-e-atencao, 11.0, frontend-reviewer, rodada 1, 04/12) **Caminho até as contestações a partir do painel da atividade** (link ou contagem na aba): controle e texto novos
- [ ] (correcao-e-atencao, 11.0, frontend-reviewer, rodada 1, 04/12) **Depois de "Aceitar", o foco voltar à seção das contestações:** muda o comportamento do foco do diálogo da 10.0
- [ ] (correcao-e-atencao, 11.0, frontend-reviewer, rodada 1, 04/12) **Letras do gabarito em maiúscula na tabela "Por questão":** muda a tabela que é anterior à tarefa
- [ ] (correcao-e-atencao, 11.0, frontend-reviewer, rodada 1, 04/12) **A semente da vitrine não bate** (acerto médio × "Em branco 1"): conferir antes da validação
- [ ] (correcao-e-atencao, 11.0, frontend-reviewer e conformidade-reviewer, rodada 2, 04/12) **Alinhar o diálogo do gabarito ao novo termo** ("1 contestação marcou D e será aceita.", o plural, o caso sem nenhuma, "marcaram outra alternativa" e a frase das outras turmas): textos da 10.0, que mudam o `cenarios.md` §4
- [ ] (correcao-e-atencao, 11.0, frontend-reviewer, rodada 2, 04/12) **O comentário de `escolhaInicial` em `CorrigirGabarito.tsx` ainda diz "a que o aluno marcou":** junto do item acima
- [ ] (correcao-e-atencao, 11.0, tenancy-guardian, rodada 2, 04/12) **A chave da consulta das contestações não leva a escola ativa:** confirmar que a troca de escola limpa o cache do professor; padrão anterior à tarefa (retro)
- [ ] (correcao-e-atencao, 11.0, privacy-guardian, rodada 2, 04/12) **Estender o teste de cache (`gcTime: 0`) às outras consultas com nome de aluno** (retro)

## Da correcao-e-atencao, tarefa 13.0, fora dela

- [x] *(decidido pelo Joaquim em 04/12: vale a AIA; correção `2026-12-04-aprovar-com-correcao-suspensa`)* (correcao-e-atencao, 13.0, implementação, 04/12) **Lote pendente com a correção suspensa: a AIA e o sistema diziam o contrário.** O lote pendente só se rejeita; a adaptação ficou na linha de baixo
- [ ] (correção aprovar-com-correcao-suspensa, 04/12) **Adaptação suspensa: a AIA e o sistema dizem o contrário sobre a entrega pendente.** `docs/aia/adaptacao.md`, 1.7 e 1.9, diz que ela não pode ser aprovada durante a suspensão, só rejeitada; o código aprova (`EntregaService.decidir` não consulta a suspensão), e dizem que pode `EFEITO_DA_SUSPENSAO.adaptacao`, o aviso da entrega (`avisoDaFuncaoSuspensa`), a decisão 14 de `docs/mvp-rapido.md`, `docs/mvp-contratos.md` e a fala do passo 2 da coordenação em `docs/roteiro-da-demonstracao.md`. As AIAs do diagnóstico, do Tutor e dos sinais não têm cláusula de entrega pendente que diga o contrário (dono: Joaquim, antes do primeiro aluno real)
- [ ] (correcao-e-atencao, 13.0, implementação, 04/12) **O que a AIA da correção deixou aberto antes do primeiro aluno real**, marcado como **[advogado]**, **[Joaquim]** e **[pendente]** e reunido em `docs/aia/correcao-de-objetiva.md`, 6.8; entre os pendentes, medir a saída da aba em Chromebook com leitor de tela e teclado virtual (antes do piloto), medir em foto real a marca muito fraca no papel (abaixo de `BOLINHA_VAZIA_ATE` sai em branco sem conferência, o que a etapa 1.10 não diz) e escrever a consulta dos indicadores do gabarito por escola e artefato (dono: Joaquim)
- [ ] (correcao-e-atencao, 13.0, conformidade-reviewer, rodada 1, 04/12) **Ligar a geração de objetiva, que escreve o gabarito, à AIA da correção:** `problemasDaCadeiaDeAprovacao` só exige `provedorId:modelo` na AIA para tarefa de função de alto risco, e `gerar_atividade_objetiva` é de `conversa_e_ferramentas`; o modelo que traz o maior risco dela (R1, D60) pode ser aprovado sem aparecer em `docs/aia/correcao-de-objetiva.md`. Pôr a ligação na guarda, ou citar o modelo na AIA quando a F5c o aprovar (dono: Joaquim, antes de aprovar modelo real)
- [ ] (correcao-e-atencao, 13.0, test-engineer, rodada 1, 04/12) **Caso que contesta e recusa com a correção já suspensa:** a AIA da correção, 6.5, afirma pela leitura do código; `recusa.int.test.ts` só prova a `aceita_esperando`, com a suspensão posta depois da contestação (retro)

## Da correcao-e-atencao, correção aprovar-com-correcao-suspensa

- [ ] (correção aprovar-com-correcao-suspensa, infra-guardian, rodada 1, 04/12) **`staleTime` curto em `timeQueryOptions`:** muda o comportamento de uma consulta usada por outras telas, em arquivo que a correção não toca (retro)
- [ ] (correção aprovar-com-correcao-suspensa, test-engineer, rodada 1, 04/12) **Teste da corrida: suspensão confirmada enquanto a aprovação espera a trava do lote** (`WriteBlockTrigger`): é um caso de concorrência novo; a regra de negócio está provada. O teste fixa a janela entre a suspensão e a aprovação que espera a trava (infra e privacy, rodada 2) e prova que ela não troca o 404 de um lote de outra escola por um 409 (tenancy, rodada 2) (retro)
- [ ] (correção aprovar-com-correcao-suspensa, test-engineer, rodada 1, 04/12) **Asserção de que o lote da prova no papel também só se rejeita**, em `encerrar-no-papel.int.test.ts`: a linha do papel na AIA 6.5 se apoia só na leitura do código, e o conformidade-reviewer (rodada 2) pede a asserção antes do primeiro aluno real (quem tocar o arquivo)
- [ ] (correção aprovar-com-correcao-suspensa, frontend-reviewer, rodada 1, 04/12) **A 360 × 800 o botão de confirmar a suspensão fica abaixo da dobra do diálogo; encurtar a frase:** o diálogo rola por dentro, e o texto é o efeito que a coordenação lê antes de confirmar (Arquiteto)
- [ ] (correção aprovar-com-correcao-suspensa, frontend-reviewer, rodada 1, 04/12) **Esperar a releitura do time antes de fechar o diálogo, para o foco não cair no `body`:** muda a ordem das releituras e o destino do foco (retro)
- [ ] (correção aprovar-com-correcao-suspensa, frontend-reviewer, rodada 1, 04/12) **Com a função suspensa, "O resultado anterior vale até você aprovar.", "Abra todos antes de aprovar." e "a correção espera você" não citam a suspensão:** pede condição nova em mais de um ponto, um deles em `AtividadesDaTurma.tsx`. O mesmo vale para a fala "O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar" (`falaDaEntrega`, `entregas.ts`; conformidade, rodada 2) (Arquiteto)
- [ ] (correção aprovar-com-correcao-suspensa, frontend-reviewer, rodada 1, 04/12) **A 360 px a barra de baixo do professor corta o rótulo em "FERRAMEN…":** é da casca, anterior a esta correção (Arquiteto)
- [ ] (correção aprovar-com-correcao-suspensa, test-engineer, rodada 2, 04/12) **Caso com `/v1/time` respondendo erro:** o botão liga, e a recusa `FUNCAO_SUSPENSA` relê o time (quem tocar `Aprovar.test.tsx`)
- [ ] (correção aprovar-com-correcao-suspensa, frontend-reviewer, rodada 2, 04/12) **O aviso depois da recusa deixou de dizer o motivo;** sugestão: "Nada foi aprovado: a correção de objetiva está suspensa nesta escola. Fale com a coordenação." (quem tocar `Aprovar.tsx`)
- [ ] (correção aprovar-com-correcao-suspensa, revisor-geral, rodada 2, 04/12) **O comentário da leitura da suspensão em `correcao.service.ts` ficou numa linha longa, com três ideias:** partir em duas, com remissão à linha do teste da corrida (quem tocar o arquivo)
## Da correcao-e-atencao, correção `2026-12-04-explicacao-na-adaptada`, fora dela

- [ ] (correcao-e-atencao, correção `2026-12-04-explicacao-na-adaptada`, pedagogia-reviewer, rodada 1, 04/12) **Reescrever a frase fixa da versão adaptada para o aluno do 6º ano e unificar a redação com a de `textoDoGabaritoCorrigido`** (a atividade original diz "corrigido por um professor da escola em dd/mm/aaaa."; a adaptada, a frase longa e sem data). Sugestão dele: "Um professor da escola corrigiu a resposta certa desta questão. Por isso, ela está sem a explicação. Releia a página indicada." Muda `EXPLICACAO_RETIRADA`, os dois testes de integração e a `techspec.md` §5.7; as versões já gravadas ficam com o texto antigo (dono: Arquiteto, antes do piloto).
- [ ] (correcao-e-atencao, correção `2026-12-04-explicacao-na-adaptada`, pedagogia-reviewer, rodada 1, 04/12) **No caso inverso, a tela da professora rotula o aviso fixo como explicação do gabarito anterior:** a versão nasce em C, o gabarito volta para B, e `ConteudoDoArtefato.tsx` mostra "Explicação (escrita para o gabarito anterior): O gabarito desta questão foi corrigido…". Não rotular o aviso assim, ou nem usar "Explicação", com teste do caminho (dono: Arquiteto, antes do piloto).
- [ ] (correcao-e-atencao, correção `2026-12-04-explicacao-na-adaptada`, pedagogia-reviewer, rodada 1, 04/12) **A questão corrigida da versão adaptada fica sem explicação, e a professora não tem como escrever a dela antes de aprovar:** pesa mais para quem precisa da adaptação. Decisão de produto (dono: Joaquim).
- [ ] (correcao-e-atencao, correção `2026-12-04-explicacao-na-adaptada`, revisor-geral, rodada 1, 04/12) **A frase do gabarito corrigido vive em dois lugares** (`EXPLICACAO_RETIRADA`, em `apps/api/src/artefato/conferencia.ts`, e `textoDoGabaritoCorrigido`, em `apps/web/src/areas/aluno/atividades.ts`): levar a parte comum para `packages/shared` junto da reescrita da frase (dono: quem aplicar a linha da frase).
- [ ] (correcao-e-atencao, correção `2026-12-04-explicacao-na-adaptada`, llm-integrator, rodada 1, 04/12) **Quando entrar o modelo real, avaliar um caso de adaptação com a frase fixa na entrada** (`explicacao` da questão corrigida): conferir que ela não interfere na adaptação das outras questões (dono: quem aprovar o modelo real).

## Da correcao-e-atencao, validação (rodada 2), menores

- [ ] (correcao-e-atencao, validação rodada 2, 04/12) **`e2e/professor-gabarito.spec.ts` corre sobre a API simulada:** o "nasce pendente" contra a API real só se prova por integração e pela foto da validação; um caso contra a API real fecharia (dono: quem tocar o spec)
- [ ] (censo do e2e do fechamento da correcao-e-atencao, execução 47330162268, `78ba347`, 04/12/2026, dívida da develop: arquivos que a spec não alterou) **Doze casos acima de dois terços do prazo, nenhum acima de 90%:** `alocacao.spec.ts:85` (74,1 e 70,8 s de 90, 82%), `escola-e-vinculos.spec.ts:211` (24,0 e 22,6 s de 30, 80%) e `:271` (20,4 s), `operacao-convite.spec.ts:95` (23,5 s), `casca.spec.ts:386` (21,4 e 20,8 s), `pedidos-do-titular.spec.ts:338` (20,8 s), `components-ai.spec.ts:205` (20,8 e 20,6 s) e `titulo-da-tela.spec.ts:138` (20,7 s). Encurtar ou dividir quando o arquivo for tocado (dono: Implementador). O censo de novo na execução 47339385121 (`f9cf411`, depois da correção `2026-12-04-e2e-gabarito-perto-do-prazo`) deu sete casos, todos de arquivos que a spec não alterou, nenhum acima de 90%: `alocacao.spec.ts:85` (76,3 e 73,6 s de 90, 85%), `escola-e-vinculos.spec.ts:211` (25,1 e 24,4 s de 30, 84%) e `:271` (21,4 s), `titulo-da-tela.spec.ts:138` (20,8 s) e `convite.spec.ts:118` (20,5 s, chromebook)

## Da correcao-e-atencao, correção `2026-12-04-e2e-gabarito-perto-do-prazo`, fora dela

- [ ] (correcao-e-atencao, correção `2026-12-04-e2e-gabarito-perto-do-prazo`, infra-guardian, rodada 1, 04/12) **Outros specs da área do professor medem entre 11 e 13 s pela mesma primeira carga** e podem receber o mesmo `loadUnthrottled` antes de chegarem à faixa de dois terços do prazo; hoje só entram quando o censo os aponta, um a um (dono: Implementador)

## Da correção 2026-12-04-varredura-sobra-na-develop, fora dela

- [ ] (correção `2026-12-04-varredura-sobra-na-develop`, test-engineer, 1ª, 04/12/2026) **"o log", em `execucao-interrompida.int.test.ts`, exige `varrer()` devolvendo 0:** uma `rodando` de outro arquivo pode vencer o limiar no meio. Ver se o caso deveria julgar a execução do próprio caso; exposição anterior à correção, de risco baixo, e mexe no que o caso prova (retro)

## Da correção 2026-12-04-explain-com-volume-na-juncao, fora dela

- [ ] (correção `2026-12-04-explain-com-volume-na-juncao`, infra-guardian e conformidade-reviewer, 1ª, 04/12/2026) **A regra do `analyze` em transação desfeita num documento da casa:** o `analyze` grava `reltuples` e
      `relpages` no catálogo e o `rollback` não os desfaz; todo `EXPLAIN` novo faz o `analyze` de toda tabela do plano. Hoje só está no comentário de `apps/api/test/volume-do-plano.fixture.ts` e no documento da
      correção: levar a `docs/guia-do-desenvolvedor.md` ou a `docs/runbook.md`.
- [ ] (correção `2026-12-04-explain-com-volume-na-juncao`, revisor-geral, 1ª, 04/12/2026) **`tirarAsOutrasEscolas` sem deixar o `reltuples` reduzido no catálogo:** o `analyze` depois do `delete` grava em `entrega`,
      `tentativa_atividade` e `vinculo` o tamanho de uma escola, e o `rollback` não desfaz. Procurar uma forma de medir os três planos sem gravar o número reduzido; muda como eles são medidos.
- [ ] (correção `2026-12-04-explain-com-volume-na-juncao`, test-engineer, 2ª, 04/12/2026) **O cliente falso de `volume-do-plano.int.test.ts` devolve `antes: 39` escrito à mão:** exportar `TURMAS_DO_VOLUME` da
      bancada ou derivar o número dela.
- [ ] (correção `2026-12-04-explain-com-volume-na-juncao`, test-engineer, 2ª, 04/12/2026, para a retro) **`exigirTransacao` prova que há transação aberta, não que ela termina em `rollback`:** quem reaproveitar a
      bancada de volume num `beforeAll` com `commit` grava o volume e os `delete` no banco de teste compartilhado.
## Da atencao-na-turma, tarefa 1.0, fora dela

- [ ] (atencao-na-turma, 1.0, infra-guardian, 1ª, 04/12/2026) **Medir o pior caso que o contrato permite na ficha e em `/evolucao`** (em `/evolucao`, 60 habilidades × 200 pontos; na ficha, 60 × 200 atividades, 200 entregas e 700 contestações), em tamanho de resposta e p95, e rever os tetos se for grande demais: a medida da 4.3 é só a de `/atencao`, 45 × 40 (dono: Arquiteto, antes de as rotas serem liberadas)
- [ ] (atencao-na-turma, 1.0, infra-guardian, 1ª, 04/12/2026) **Métrica de latência e erro das três rotas (`/atencao`, ficha, `/evolucao`), e cenário de carga se a 7.0 entrar no caminho quente da sala** (o `EXPLAIN` de `/atencao` é da 4.3) (dono: Arquiteto, antes de as rotas serem liberadas)
- [ ] (atencao-na-turma, 1.0, conformidade-reviewer, 1ª, 04/12/2026) **Teste de integração de que correção esperando o professor não entra em `/evolucao`:** a tabela da 7.0 não lista o caso (o dos motivos é o "um lote aprovado e um pendente", da 3.0) (dono: Implementador da 7.0)
- [ ] (atencao-na-turma, 1.0, conformidade-reviewer, privacy-guardian e test-engineer, 1ª, 04/12/2026) **`motivos` sem `.max()` em `/atencao` e na ficha** (`packages/shared/src/atividade/atencao.ts`): o teto muda o contrato, e a lista de tetos da Tech Spec §4 não tem um para `motivos` (dono: Arquiteto)

## Da atencao-na-turma, tarefa 8.0, fora dela

- [ ] (atencao-na-turma, 8.0, conformidade-reviewer, privacy-guardian, frontend-reviewer e revisor-geral, 1ª, 04/12/2026) **No painel "Ver quem", com um aluno só, o título está no singular e o texto do que fazer no plural** (`TEXTO_DA_ATENCAO_HUMANA`, em `apps/web/src/areas/professor/turmas/sinais.ts`): o singular poderia voltar só no painel, onde o número já é exato; muda o texto que a tela mostra (dono: Arquiteto, antes de a funcionalidade fechar)
- [ ] (atencao-na-turma, 8.0, revisor-geral, 2ª, 04/12/2026) **A lista do "Ver quem" mostra uma linha por aviso, e o título conta alunos:** um aluno com dois avisos aparece em duas linhas sob "Um aluno precisa de um adulto"; confirmar se a lista não deveria agrupar por aluno (vem de antes da 8.0; `PainelDoTutor`, em `apps/web/src/areas/professor/turmas/TurmaHoje.tsx`) (dono: Arquiteto)
## Da atencao-na-turma, tarefa 2.0, fora dela

- [ ] (atencao-na-turma, 2.0, test-engineer, 1ª, 04/12/2026) **`venceu` é exportado pelo `core`, e uma cópia local dele em `apps/` passaria pela guarda** (`tools/guardas/envio-da-tentativa-unico.ts` só procura o nome `envioDaTentativa`) (dono: Arquiteto)

## Da atencao-na-turma, tarefa 9.0, fora dela

- [ ] (atencao-na-turma, 9.0, infra-guardian, 1ª, 04/12/2026) **Incluir `GET /v1/turmas/:id/atencao` no cenário de carga do professor** na próxima revisão do teste de carga (dono: Arquiteto, antes de as rotas serem liberadas)
- [ ] (atencao-na-turma, 9.0, frontend-reviewer, 1ª, 04/12/2026) **Teto de motivos por aluno em "Precisam de atenção", com "e mais N" e o resto na ficha:** o RF1 pede o motivo escrito, e por isso é decisão de produto (dono: Arquiteto)
- [ ] (atencao-na-turma, 9.0, frontend-reviewer, 1ª, 04/12/2026) **Manter a mensagem do catálogo quando a falha da atenção é `RespostaForaDoContrato`:** hoje a seção diz o texto próprio de `cenarios.md` §4 para qualquer erro (dono: Arquiteto)
- [ ] (atencao-na-turma, 9.0, frontend-reviewer, 1ª, 04/12/2026) **Texto próprio no vazio de "Precisam de atenção" da turma sem nenhuma correção aprovada, com o próximo passo:** muda o texto da tela e `cenarios.md` §4 (dono: Arquiteto)
- [ ] (atencao-na-turma, 9.0, frontend-reviewer e conformidade-reviewer, 1ª, 04/12/2026) **A 1366 × 768 a primeira dobra da aba Alunos mostra só o título e a regra de "Precisam de atenção":** avaliar caixas vazias mais baixas, ou a seção mais acima quando tiver dado; a posição de hoje é a da `techspec.md` §9 (dono: Arquiteto, antes de a funcionalidade fechar)
- [ ] (atencao-na-turma, 9.0, revisor-geral, 2ª, 05/12/2026) **Repetir no cabeçalho de `e2e/support/atencao-db.ts` que a semente aprova o lote sem a linha de `auditoria`**, para quem a usar na vitrine e não ler o miolo (dono: Arquiteto)
## Da atencao-na-turma, tarefa 4.0, fora dela

- [ ] (atencao-na-turma, 4.0, infra-guardian, 1ª, 04/12/2026) **Incluir `/atencao` no cenário de carga quando ele ganhar as telas do professor,** com a turma de 45 alunos: a medida da 4.3 foi no service, sem HTTP, na máquina de desenvolvimento (dono: Arquiteto)
- [ ] (atencao-na-turma, 4.0, test-engineer, 1ª, 04/12/2026, para a retro da F6e) **O limite de 500 ms da medida de `/atencao` é impresso e não conferido no teste** (como a §7c da Tech Spec manda), e depende de alguém ler o número (`apps/api/src/atividade/atencao/atencao.int.test.ts`, "45 alunos e 40 atividades") (dono: Orquestrador, na retro)
## Da correção 2026-12-04-pulso-parado-40-min-intermitente, fora dela

- [ ] (correção `2026-12-04-pulso-parado-40-min-intermitente`, 04/12/2026) **A sobra de `test:e2e` ou `test:infra` ainda entra no limite de outros casos de prova:** a API de verdade grava uma queda no banco de teste, e a
      integração rodada sozinha menos de uma hora depois, no mesmo banco, pode somá-la em casos que não limpam antes (`saida-da-aba`, `extensao`, `segunda-chamada`). Ver se o e2e e o infra devolvem o pulso (`guardarOPulso`) ao terminar, e deixar uma prova de que o
      limite de prova do aluno nesses casos não depende da ordem dos arquivos: um limite errado ali é tempo de prova errado para o aluno, mesmo que só no teste (dono: Arquiteto)
- [ ] (correção `2026-12-04-pulso-parado-40-min-intermitente`, test-engineer, 2ª, 04/12/2026) **O recorte da conferência da borda vai até o fim do arquivo:** em `apps/api/test/pulso-global.int.test.ts`, um `describe` posto depois do
      "pela borda" no `rate-limit.int.test.ts`, com outra chamada a `guardarOPulso` ou a `devolverOPulso`, contaria como dela. Cortar também no `describe(` seguinte, ou conferir que a borda continua sendo o último (dono: Arquiteto)

## Da atencao-na-turma, tarefa 5.0, fora dela

- [x] (atencao-na-turma, 5.0, tenancy-guardian, privacy-guardian e infra-guardian, 1ª, 05/12/2026) **A ficha lê só as tentativas do aluno pedido,** antes de `comLimiteEfetivo`: hoje lê as da turma inteira, com extensões e pulso. A Tech Spec §4, "Fixado na 5.0", fixa "as tentativas, as das aplicações do (b), como na lista", e a mudança leva essa linha junto; nada das tentativas dos colegas sai na resposta (dono: Implementador, na 6.0, que altera `ficha.service.ts` e `atencao.repository.ts`) O `infra-guardian` (2ª): "Não faça os tetos da 6.0 antes delas". — *feito na 6.0: `tentativas` recebe o aluno na ficha.*
- [ ] (atencao-na-turma, 5.0, revisor-geral, 1ª, 05/12/2026) **Módulo próprio para os fatos e regras da atenção:** `entregas`, `comLimiteEfetivo`, `habilidadeDe` e `entregaDe` saem de `atencao.service.ts`, que a `ficha.service.ts` importa; leva junto os blocos de "Mutações" que apontam para o arquivo (dono: Arquiteto) O `revisor-geral` (2ª): ao mover `comLimiteEfetivo`, juntar o caso de passar `[]` para `tentativas` ao comportamento de `lotesDoAluno` sem aplicação.
- [x] (atencao-na-turma, 5.0, revisor-geral e infra-guardian, 1ª, 05/12/2026) **Medir a ficha abaixo de 500 ms** (45 alunos, 40 atividades), que a Tech Spec §12 marca como NÃO VERIFICADO: medir com os tetos e as contestações (dono: Implementador, na 6.0) O `infra-guardian` (2ª): "Não faça os tetos da 6.0 antes delas". — *feito na 6.0: 20 a 33 ms, `techspec.md` §12.*
- [x] (atencao-na-turma, 5.0, tenancy-guardian, 2ª, 05/12/2026) **`AtencaoRepository.extensoes` sem o retorno antecipado para lista vazia** que `tentativas` e `lotesDoAluno` têm (dono: Implementador, na 6.0, que altera `atencao.repository.ts`) — *feito na 6.0.*
- [x] (atencao-na-turma, 5.0, test-engineer, 4ª, 05/12/2026) **O `orderBy` de `vinculosDoAluno` não tem bloco de mutação nem motivo em "Sem bloco":** provar a ordem no caso do repository, com um aluno que saiu e voltou, ou escrever por que não tem bloco (dono: Implementador, na 6.0, que altera `atencao.repository.ts`) — *feito na 6.0: o caso dos vínculos pela ordem da criação, com bloco.*

## Da correção 2026-12-05-transferencia-501-estoura-prazo-na-esteira, fora dela

- [x] (correção `2026-12-05-transferencia-501-estoura-prazo-na-esteira`, Implementador, 05/12/2026) **`ListaRepository.daVirada` junta `credencial_matricula`, `usuario` e `lista_nome` com o mesmo vício
      da `paraReimportar`:** com a escola fora da estatística do banco, o `not exists` da lista é reavaliado nos laços aninhados, e a mesma consulta escrita à mão, com 3.000 alunos num banco sintético,
      não terminou em 60 s (não medida pelo repository, nem com a escola já na estatística, que é o caso normal da virada de ano). Medir pelo repository e, se confirmar, ler em consultas de uma tabela,
      como a `paraReimportar` (dono: Arquiteto)
      **Urgente** (`infra-guardian`, 1ª): "a virada de ano acontece entre dezembro e janeiro, ou seja, agora. É preciso medir pelo repository antes que as escolas comecem a importar a planilha do ano
      planejado. Se o resultado confirmar, ela deve ser reescrita em leituras de uma tabela cada, como a `paraReimportar`". `privacy-guardian`, 1ª: "Quando for reescrita, deve manter o mesmo padrão:
      `escola_id` do contexto em cada leitura e só ids na leitura larga". `test-engineer`, 1ª: "Quando a correção for feita, ela deve trazer um caso do mesmo tipo" do da leitura em proporção, "com a escola
      fora da estatística e o ano planejado" — *feito na correção `2026-12-05-lista-da-virada-em-laco-aninhado`: medida pelo repository (2.098 ms com 6.000 alunos e a escola fora da estatística; 13 ms no caso normal, 3.000 com a estatística em dia) e reescrita em quatro leituras de uma tabela.*
- [ ] (correção `2026-12-05-transferencia-501-estoura-prazo-na-esteira`, test-engineer, 1ª, 05/12/2026) **O limite `quantos * 20` também conta as linhas que uma leitura da tabela inteira descartaria.** Se o caso
      ficar vermelho sem regressão, trocar a soma por "nenhum nó com `Actual Loops` maior que 1 e com descarte de junção", que mede o vício direto (dono: Implementador)
- [ ] (correção `2026-12-05-transferencia-501-estoura-prazo-na-esteira`, infra-guardian, 1ª, 05/12/2026) **O `analyze` do caso novo roda no banco compartilhado dos testes** e pode mudar o plano de consultas de
      outros testes: observar se aparece teste intermitente nos arquivos vizinhos; nenhuma mudança pedida agora (dono: Orquestrador). Vale também para o caso `os alunos da virada se leem em proporção ao
      número deles…`, do mesmo arquivo (correção `2026-12-05-lista-da-virada-em-laco-aninhado`): o `infra-guardian` (1ª) lembra que "o `rollback` não desfaz o `reltuples` que ele grava"
- [ ] (correção `2026-12-05-transferencia-501-estoura-prazo-na-esteira`, infra-guardian, 1ª, 05/12/2026) **O porquê dos 2 s na esteira não foi provado.** Se o estouro voltar em outra consulta, ligar o
      `auto_explain` no Postgres da esteira (dono: Implementador)

## Da correção 2026-12-05-lista-da-virada-em-laco-aninhado

- [ ] (correção `2026-12-05-lista-da-virada-em-laco-aninhado`, privacy-guardian e infra-guardian, 1ª, 05/12/2026) **Prender a leitura `aprovadosNoAno` da `ListaRepository.daVirada` aos `usuario_id` das credenciais já lidas.** Hoje ela traz o id de
      todos os aprovados do ano de destino. Só com a condição deles: "Se o ano planejado crescer muito, vale avaliar" (`privacy-guardian`); "Se aparecer escola de rede com dezenas de milhares de alunos, vale prender a leitura"
      (`infra-guardian`). Os dois dizem que no tamanho de hoje está bem (dono: Implementador)
- [ ] (correção `2026-12-05-lista-da-virada-em-laco-aninhado`, infra-guardian e test-engineer, 2ª, 05/12/2026) **Três ajustes em `transferencia-pela-planilha.int.test.ts`, na próxima tarefa ou correção que mudar o arquivo.** `infra-guardian`: no caso
      da proporção, "a escolha do \"último por id\" depende de `APROVADOS_NO_PLANEJADO` (linha 80) gravar os primeiros por `order by id` [...] Vale apontar a dependência no comentário, ou ler direto um aluno sem linha no planejado em vez
      de usar o último por id". `test-engineer`: "pôr o `expect(ultimo).toHaveLength(1)` antes do `arrayContaining`. Com a lista vazia, o `arrayContaining([])` passa sozinho. A ordem de hoje ainda pega o erro, mas a leitura fica mais clara".
      `test-engineer`, no caso do recorte: "o comentário diz que \"toda credencial achada já [está] gravada no planejado\", mas o teste não confere que a credencial do `jaTem` foi achada. Se ela sumisse, o mesmo ramo do retorno rodaria
      por outro motivo. Dá para resolver juntando ao `logQuery` os valores da primeira consulta, ou conferindo antes que a credencial do `jaTem` existe" (dono: Implementador)
- [x] (correção `2026-12-05-lista-da-virada-em-laco-aninhado`, privacy-guardian, 2ª, 05/12/2026) **Três itens `[x]` da `atencao-na-turma` (5.0), logo abaixo, estão sob o título desta correção:** a próxima tarefa que escrever no arquivo os põe sob o título certo. "Vale mover o título
      para depois deles ou levar os itens de volta à seção certa". Antes desta correção eles já estavam sob o título da correção da transferência (dono: Implementador)

## Da atencao-na-turma, tarefa 6.0

- [x] (atencao-na-turma, 6.0, Implementador) A consulta do acerto (`AtencaoRepository.acertos`, 3.0; `/atencao` e a ficha) leva cerca de 900 ms com 200 lotes aprovados quando as estatísticas dizem que as tabelas estão vazias (o `analyze` passou por elas assim), contra o `statement_timeout` de 2 s da API; com `analyze` depois da gravação, dezenas de milissegundos. O caso do teto de 200 caiu uma vez no portão por isso, e passou a analisar o que semeia. Conferir o plano dessa consulta com estatística velha — destino: `infra-guardian`, na próxima tarefa que mudar a consulta. Na revisão da 6.0 (1ª rodada, `infra-guardian`, `test-engineer`, `revisor-geral` e `privacy-guardian`): a saída é conferir o plano, ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega`, o que pede migration. O `infra-guardian`: "O ideal é que a próxima tarefa da atencao-na-turma faça isso [...] sem esperar alguém mudar a consulta". O `revisor-geral`: "Ele não tem dono com data [...] Vale levar à retro". Na 2ª rodada, o `infra-guardian`: "Antes do piloto, uma tarefa precisa conferir o plano com `EXPLAIN` ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega` (isso pede migration). Não deve esperar que alguém mude a consulta. Vale levar à retro." O `revisor-geral` (2ª): "Leve-o à retro ou à próxima tarefa da atencao-na-turma". Na revisão da 7.0 (2ª rodada), o `infra-guardian`: "Ainda não há dono com data: alguém precisa conferir o plano com `EXPLAIN` ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega` (por migration) antes do piloto". Na revisão da 10.0 (2ª rodada, 05/12/2026), o `infra-guardian`: precisa de dono com data antes do piloto. — *feito na correção `2026-12-05-acertos-com-estatistica-velha`, 05/12/2026: com a escola fora da estatística e outras no banco, a leitura da turma levava de 44 a 55 s no volume do teto; reescrita em quatro leituras de uma tabela, 96 a 151 ms.*
- [ ] (atencao-na-turma, 6.0, revisor-geral, 2ª, 05/12/2026) O `.limit(701)` das contestações só dá o `truncada` certo porque `contestacoesDaFicha` não descarta linha depois do corte: "Vale escrever isso no JSDoc de `contestacoes`" — destino: a próxima tarefa que mudar `contestacoes` ou `contestacoesDaFicha`.
- [ ] (atencao-na-turma, 6.0, privacy-guardian, 2ª, 05/12/2026) Citar o caso "contestar não muda os motivos nem põe o aluno em Precisa de atenção" na linha "Checagem" da D88 ou da regra 70, item 4d, "quando alguém mexer nelas" — destino: a revisão da D88 ou da regra 70.

## Da atencao-na-turma, tarefa 10.0, fora dela

- [ ] (atencao-na-turma, 10.0, conformidade-reviewer e frontend-reviewer, 1ª, 05/12/2026) **Produto: "Por que está em atenção" na ficha de quem não está em atenção;** um título neutro acompanharia melhor o vazio. Muda texto de tela fixado em `techspec.md` §9 e em `cenarios.md` (dono: Arquiteto)
- [ ] (atencao-na-turma, 10.0, infra-guardian e revisor-geral, 1ª, 05/12/2026) **Infra e operação: a ficha é relida ao voltar o foco à janela;** decidir o `refetchOnWindowFocus` e registrar as leituras esperadas por professor quando a ficha entrar no cenário de carga (dono: Arquiteto, antes de as rotas serem liberadas). Na 2ª rodada, o `infra-guardian`: voltar o foco à janela ou remontar a aba também relê `/atencao`; no cenário de carga, contar `/atencao` e a ficha juntas
- [ ] (atencao-na-turma, 10.0, frontend-reviewer, 2ª, 05/12/2026) **Marca e interface: a 360 px o placar ainda quebra na linha do motivo ("3 de / 8");** usar o `ESPACO_FIXO` também em `textoDoMotivo` (`textos-da-atencao.ts`) e no título "EF07MA01: 3 de 8" (`FichaDoAluno.tsx`). Nada fica cortado (dono: Arquiteto)
- [ ] (atencao-na-turma, 10.0, test-engineer, 2ª, 05/12/2026) **Dívida de teste: o caso dos homônimos não pega a busca por nome na lista crua da API (`lidos.find`);** inverter a semente para `[ANA, outraAna]` ou clicar nos dois botões e exigir os dois ids (dono: Implementador, na próxima tarefa que mudar `FichaDoAluno.test.tsx`)
- [ ] (atencao-na-turma, 10.0, test-engineer, 2ª, 05/12/2026) **Dívida de teste: falta o caso de homônimos em "Precisam de atenção",** que tem o seu próprio `aoAbrirAFicha` (dono: Implementador, na próxima tarefa que mudar `FichaDoAluno.test.tsx`)
- [ ] (atencao-na-turma, 10.0, frontend-reviewer, 1ª, 05/12/2026) **Produto: quando a ficha responde "Saiu da turma" para um nome de "Precisam de atenção", as listas por trás não são relidas** (dono: Arquiteto)
- [ ] (atencao-na-turma, 10.0, frontend-reviewer, 1ª, 05/12/2026) **Marca e interface: cabeçalho do `Sheet` sem respiro vertical com nome longo (`py-2`)** (dono: Arquiteto)
- [ ] (atencao-na-turma, 10.0, revisor-geral, 1ª, 05/12/2026) **Marca e interface: dois alvos de foco aninhados na ficha,** o `div` com `tabIndex={-1}` dentro do miolo do `Sheet`; tirar exige mudar o contrato do `Sheet` (dono: Arquiteto)
- [ ] (atencao-na-turma, 10.0, frontend-reviewer, 1ª, 05/12/2026) **Marca e interface: a 360 px a barra de baixo mostra "FERRAMEN..." e o topo corta o nome da escola** (casca) (dono: Arquiteto)

## Da atencao-na-turma, tarefa 7.0, fora dela

- [ ] (atencao-na-turma, 7.0, infra-guardian, 1ª, 05/12/2026) **Incluir `/evolucao` no cenário de carga junto com `/atencao` e a ficha,** para medir a espera do pool com as três abas: vai junto do item da 4.0 "Incluir `/atencao` no cenário de carga". Na 2ª rodada, o `infra-guardian`: "Ela precisa ser feita antes do piloto, e não só na retro". Na revisão da 11.0 (1ª rodada, 05/12/2026), o `infra-guardian`: tirar também um `EXPLAIN` das consultas de `/evolucao` em staging, com o volume sintético de dez escolas, antes do piloto (dono: Arquiteto)
- [ ] (atencao-na-turma, 7.0, infra-guardian, 1ª, 05/12/2026) **Guardar o `EXPLAIN` ao lado da medida se a carga de uma consulta crescer:** "Se a carga de uma consulta crescer, por exemplo se `acertos` passar a ler mais de uma turma, vale guardar o `EXPLAIN` dela ao lado da medida"; vai junto do item da 6.0 sobre o plano de `AtencaoRepository.acertos` (dono: Implementador)
- [ ] (atencao-na-turma, 7.0, infra-guardian, 1ª, 05/12/2026, para a retro da F6e) **Limite folgado (por exemplo 500 ms) no caso "a evolução da turma no mesmo pior caso":** junto do item da 4.0 sobre o limite impresso e não conferido; as três medidas do arquivo seguem a mesma forma, e a decisão vale para todas (dono: Orquestrador, na retro)
- [ ] (atencao-na-turma, 7.0, revisor-geral e privacy-guardian, 1ª, 05/12/2026) **Tirar `habilidadeDe`, `atividadesPorData` e `AtividadeDaFicha` para um módulo neutro em `atencao/`** (dono: Implementador, na próxima tarefa que mudar `atencao.service.ts`)
- [x] (atencao-na-turma, 7.0, revisor-geral, 1ª, 05/12/2026) **Escrever `nulls last` no `orderBy` de `AtencaoRepository.acertos`:** o caso "as questões sem habilidade são uma linha própria, a última" cobre a ordem de hoje (dono: Implementador, na próxima tarefa que mudar a consulta) — *feito na correção `2026-12-05-acertos-com-estatistica-velha`: a consulta deixou de ordenar no banco, e a questão sem habilidade no fim é escrita em `porCodigo`.*
- [ ] (atencao-na-turma, 7.0, privacy-guardian, 1ª, 05/12/2026) **Na tela da 11.0, avaliar projetar só pontos fechados ou com folga acima do piso:** quem compara a tela ao longo do tempo (ponto de 3 corrigidos que passa a 4) pode deduzir o acerto de um aluno; o registro do risco é da 12.0 (12.1), na AIA do diagnóstico (dono: Arquiteto)
- [ ] (atencao-na-turma, 7.0, test-engineer, 1ª, 05/12/2026, para a retro da F6e) **Nenhuma das três rotas (`/atencao`, ficha, `/evolucao`) testa a rede pela rota** (dono: Orquestrador, na retro)
- [ ] (atencao-na-turma, 7.0, tenancy-guardian, 2ª, 05/12/2026, para a retro da F6e) **Encerrar e refazer o vínculo pela rota nos casos da evolução:** "Os casos novos alteram `vinculo` e `usuario` direto por SQL. Para isolamento isso basta, mas o caminho real de encerrar e refazer o vínculo não passa pela rota. É só cobertura extra e cabe na retro" (dono: Orquestrador, na retro)
- [ ] (atencao-na-turma, 7.0, revisor-geral, 2ª, 05/12/2026) **No caso "quem saiu e voltou", acrescentar `and estado = 'confirmado'` no `update vinculo` que encerra,** para o caso ficar firme se a fixture mudar; hoje funciona (dono: Implementador, na próxima tarefa que mudar `evolucao.int.test.ts`)
- [ ] (atencao-na-turma, 7.0, revisor-geral, 2ª, 05/12/2026) **A mutação `abaixo.get(codigo) ?? 1` é morta pelo caso "os pontos saem em ordem de data":** "Um caso com nome dessa regra deixaria a ligação legível" (dono: Implementador, na próxima tarefa que mudar `evolucao.int.test.ts`)
- [ ] (atencao-na-turma, 7.0, test-engineer, 2ª, 05/12/2026) **Um caso da nota alterada depois de lançada também em `atencao.int.test.ts`,** para cada rota ter a sua prova "para quando alguém separar as consultas" (dono: Implementador, quando as consultas de `/atencao`, da ficha e da evolução forem separadas, ou na próxima tarefa que mudar o filtro de estado do lote)

## Da atencao-na-turma, tarefa 11.0, fora dela

- [ ] (atencao-na-turma, 11.0, frontend-reviewer, 1ª, 05/12/2026) **Produto: o apoio de "Acerto por habilidade" não diz quem fica abaixo da metade** ("Abaixo da metade: menos da metade das questões da habilidade…"). A frase que o revisor sugere traz o texto que a 11.0 tirou desta tela; quem revisar os textos de Hoje escolhe a redação, com `techspec.md` §9 e `docs/interface.md` 1.7 (dono: Joaquim)
- [ ] (atencao-na-turma, 11.0, frontend-reviewer, 1ª, 05/12/2026) **Chromebook: a lista recolhida de "Atividade a atividade" já vai montada** (teto teórico de 60 por 200 itens). O revisor: "No volume realista não pesa". Se pesar no computador fraco, montar só ao abrir (dono: Implementador, em quem tocar `TurmaHoje.tsx`)
- [ ] (atencao-na-turma, 11.0, test-engineer, 1ª, 05/12/2026, para a retro da F6e) **`tentando={evolucao.isFetching}` no `ErrorState` do acerto pode ser código morto:** a releitura de uma leitura sem dado volta a `pending`, e a seção mostra "Carregando…" (dono: Orquestrador, na retro)
- [ ] (atencao-na-turma, 11.0, frontend-reviewer, conformidade-reviewer e test-engineer, 2ª, 05/12/2026) **Produto: o bloco do Tutor em Hoje ainda diz "na sua disciplina"** ("Você vê aqui os sinais e o uso da turma na sua disciplina", `TurmaHoje.tsx`), na mesma aba em que o apoio do acerto diz "nas suas disciplinas". O `frontend-reviewer`: "Não conferi se os sinais e o uso somam mais de uma disciplina"; quem revisar os textos de Hoje confere pelo RF5 (dono: Joaquim)
- [ ] (atencao-na-turma, 11.0, revisor-geral, 2ª, 05/12/2026) **O comentário antes do `<div>` de `HabilidadeDaTurma` pode sair:** "descreve uma escolha de desenho que a classe já mostra. Pode sair" (dono: Implementador, na próxima tarefa que mudar `TurmaHoje.tsx`)
- [ ] (atencao-na-turma, 11.0, revisor-geral, 2ª, 05/12/2026) **O comentário do caso "resposta atrasada", em `e2e/professor-turma-aberta.spec.ts`, "tem uma linha bem longa e quebra no meio da frase":** refazer a quebra (dono: Implementador, na próxima tarefa que mudar o spec)
## Da atencao-na-turma, tarefa 12.0, fora dela

- [ ] (atencao-na-turma, 12.0, implementação, 05/12/2026) **O que a AIA do diagnóstico deixou aberto antes do primeiro aluno real** está marcado como **[advogado]**, **[Joaquim]** e **[pendente]** e reunido em `docs/aia/diagnostico-por-habilidade.md`, 6.8; entre os **[advogado]**, a contestação de "Não enviou" e da habilidade classificada errada, que a D88 (revista em 05/12/2026) deixa sem canal no sistema até o piloto (dono: Joaquim)
- [ ] (atencao-na-turma, 12.0, privacy-guardian, 1ª, 05/12/2026) **"Por aluno" pode mostrar o transferido com "Saiu da turma", sem número e com nome:** "fica registrado para a validação, caso a tela passe a ser projetada" (dono: Arquiteto, na validação da F6e e antes de a tela passar a ser projetada)
- [ ] (atencao-na-turma, 12.0, test-engineer, 1ª, 05/12/2026) **Um caso em `atencao.int.test.ts` com a segunda chamada aberta, o limite vencido e `correcao_de_objetiva` suspensa,** para provar a linha "aplicação aberta" de `docs/aia/diagnostico-por-habilidade.md`, 6.4 (dono: Implementador, na próxima tarefa que mexer em `atencao.int.test.ts`)
- [ ] (atencao-na-turma, 12.0, test-engineer, 1ª, 05/12/2026) **A guarda de `atencao.int.test.ts` que prova que a atenção não lê o Tutor nem a saída da aba não lista `evolucao.service.ts`** (dono: Implementador, na próxima tarefa que mexer em `atencao.int.test.ts`)

## Da validação da atencao-na-turma (F6e), menores

- [ ] (atencao-na-turma, validação, rodada 1, 05/12/2026) **`tools/vitrine/vitrine.ts` (`foto`): dois endereços que só diferem na busca** (`?aba=alunos` e `?aba=hoje`) dão o mesmo nome de arquivo, e a segunda foto sobrescreve a primeira sem aviso; pôr a busca no nome do arquivo (dono: Arquiteto)

## Da discursiva-e-redacao, tarefa 1.0, fora dela

- [ ] (discursiva-e-redacao, 1.0, implementação, 05/12/2026) **Antes da primeira escola real: tolerância ou pouso para a volta de código da F6c** (Tech Spec da F6c, 7c, "Migration e volta"). A `0075` só expande e o insert do código anterior grava, mas o código anterior não lê `discursivas` nem a correção com `total = 0`; hoje, só com dado sintético, a volta apaga antes as atividades com discursiva (runbook, 6.0). O preenchimento da semente e os dois `VALIDATE` seguram `ACCESS EXCLUSIVE` em `atividade_aplicada` e `correcao` até o commit da migration. O remédio, também antes da primeira escola real: o `VALIDATE` numa migration à parte, ou um passo fora da transação no `migrar` (dono: Joaquim)
- [ ] (discursiva-e-redacao, 1.0, revisão, 05/12/2026) **Check `(aprovada_em is null) = (validacao_id is null)` em `correcao_discursiva`**, `NOT VALID` e validado: hoje o banco aceita versão aprovada sem validação e validação sem aprovação; a tarefa que aprova o lote marca os dois na mesma transação (`cenarios.md` §1, RF15). A 8.0 abre com o check, antes da rota (D56: sem ele a versão aprovada pode ficar sem quem validou o lote), com um caso nos dois sentidos (aprovada sem validação, validação sem aprovação) e o bloco de mutação de cada um (dono: tarefa 8.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 1.0, revisão, 05/12/2026) **Medir a latência da validação do lote com turma cheia no cenário de carga**: o gatilho `validacao_do_lote_discursivas_corrigidas` faz uma leitura por aluno e por discursiva (dono: tarefa 8.0 da discursiva-e-redacao, onde está o `aprovar-lote`)
- [ ] (discursiva-e-redacao, 1.0, revisão, 05/12/2026) **Orientação curta junto ao campo da devolutiva**, na tela Corrigir: escreva sobre o texto, não sobre o aluno (dono: tarefa 13.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 1.0, revisão, 05/12/2026) **Confirmar que a leitura da versão da coordenação do arquivo do titular continua auditada** quando baixada com as rotas novas (dono: tarefa 10.0 da discursiva-e-redacao, subtarefa 10.4)
- [ ] (discursiva-e-redacao, 1.0, revisão, 05/12/2026) **Estado próprio para a versão substituída da correção da discursiva no arquivo do aluno**: hoje ela sai como `aprovada_pelo_professor`, igual à que vale (dono: tarefa 10.0 da discursiva-e-redacao, que toca `leitura-do-titular.ts`)
- [ ] (discursiva-e-redacao, 1.0, revisão, 05/12/2026) **Limpeza de teste que apague `validacao_do_lote` apaga a tentativa antes, quando houver discursiva aprovada** (como a ordem de `sessao.fixture.ts`): vale para os outros fixtures que inserem a validação (`escola-tutor.fixture.ts`, `atividade.fixture.ts`, `e2e/support/*.ts`); e a retro registra a regra (dono: tarefas 6.0 a 9.0 da discursiva-e-redacao)
## Da correção 2026-12-05-acertos-com-estatistica-velha, fora dela

- [x] *(feito em 05/12/2026, correção `2026-12-05-desempenho-com-estatistica-velha`: 27,8 s para 210 a 225 ms na rota; as outras leituras só medidas, no item aberto por ela)* (correção `2026-12-05-acertos-com-estatistica-velha`, Implementador, 05/12/2026) **`DesempenhoRepository.acertosPorAlunoEHabilidade` (`GET /v1/turmas/:id/desempenho`) é a mesma junção que a `acertos` tinha, e levou 58 s** na turma do teto (200 lotes aprovados, 45 alunos) com a escola fora da
      estatística e outras no banco, contra o prazo de 2 s da API: quem lê o desempenho da turma recebe falha no começo de uso da escola. Medir pelo repository e reescrever em leituras de uma tabela, como a `AtencaoRepository.acertos`.
      Não medidas, e que também juntam a `correcao`: as duas leituras de `apps/api/src/governanca/analista.repository.ts` com `correcaoDaEntrega` e a de `minha-atividade.repository.ts` que parte de `atividadeAplicada`. Antes do piloto (dono: Orquestrador)
      `conformidade-reviewer` (1ª): a reescrita precisa manter o filtro `estado = 'aprovada'`, com um teste de lote pendente igual ao desta correção. `privacy-guardian` (1ª): as leituras de `analista.repository.ts` e de `minha-atividade.repository.ts`,
      quando forem reescritas, merecem o mesmo cuidado, o escopo vindo do contexto em cada leitura e nenhum nome lido. `infra-guardian` (1ª): o item precisa de tarefa com data própria, junto com essas três leituras ainda não medidas (a data é do dono)
- [x] *(feito em 05/12/2026, correção `2026-12-05-desempenho-com-estatistica-velha`: caso acrescentado; o custo é linear, 167 ms com 40.000 correções de outras turmas)* (correção `2026-12-05-acertos-com-estatistica-velha`, test-engineer, 1ª, 05/12/2026) **A `AtencaoRepository.acertos` ainda custa as correções da escola inteira quando ela está fora da estatística:** a leitura da `correcao` pode entrar por um índice que só
      tem a escola na condição e filtrar os lotes. O custo é linear, e o caso de proporção semeia só as correções da turma medida: vale um caso com muitas correções de outras turmas da mesma escola. Junto do item do `DesempenhoRepository` acima (dono: Orquestrador)
- [x] *(feito em 05/12/2026, correção `2026-12-05-desempenho-com-estatistica-velha`)* (correção `2026-12-05-acertos-com-estatistica-velha`, revisor-geral e test-engineer, 2ª, 05/12/2026) Em `apps/api/src/atividade/atencao/atencao.int.test.ts`, no caso "soma por aluno, habilidade e atividade só o lote aprovado", o comentário do lote de outra
      escola ("só a escola o separa") promete mais do que o caso prova: a linha dela só apareceria se o `escola_id` saísse das quatro leituras ao mesmo tempo. Dizer ali que o lote prova as quatro juntas, e não cada uma (cada uma é cobrada no texto da consulta, no
      caso da leitura em proporção). Destino: a próxima tarefa que tocar o arquivo

## Da discursiva-e-redacao, tarefa 2.0, fora dela

- [x] *(feito em 06/12/2026, tarefa 8.0 da discursiva-e-redacao)* (discursiva-e-redacao, 2.0, revisão: `privacy-guardian` (1ª), 05/12/2026) Quando `apresentado.discursivas.corrigidasPor` passar a ser gravado, acrescentar os ids de professor em `validacao_do_lote` à linha "Registro da validação humana de correção" de `docs/lgpd.md` (dono: tarefa 8.0 da discursiva-e-redacao)
- [x] *(feito em 06/12/2026, tarefa 8.0 da discursiva-e-redacao, antecipado da 9.0 pela ordem da rodada 1)* (discursiva-e-redacao, 2.0, revisão: `privacy-guardian` (1ª), 05/12/2026) Deixar claro em `docs/lgpd.md` que, em `meu-diagnostico`, o aluno vê o nome de quem corrigiu a discursiva (contrário do gabarito corrigido e do arquivo do titular, D85) (dono: tarefa 9.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 2.0, revisão: `privacy-guardian` (1ª), 05/12/2026) `respostaParaCorrigirSchema.aluno` é opcional só no contrato; mandá-lo só fora da cega ou depois de revelado precisa de teste próprio com a mutação "sempre mandar o aluno" (dono: tarefa 7.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 2.0, revisão: `conformidade-reviewer` (1ª), 05/12/2026) Check no banco: `execucao_id is null` só com `origem_id is null` e zero objetivas, para o rótulo de IA ser estrutural. É restrição nova no banco, muda o que a tabela aceita (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 2.0, revisão: `conformidade-reviewer` (1ª) e `llm-integrator` (1ª e 2ª), 05/12/2026) A versão adaptada feita sem modelo ainda é apresentada como obra da IA (`entregas.ts`, `falaDaEntrega` e "Feita por: Assistente de ensino, com IA"), contra o §7b(d); a auditoria e a fila de entregas deveriam mostrar "sem chamada ao modelo"; avaliar se `entregaSchema` precisa de `escritoAMao`; linha no `cenarios.md`. Na 2ª rodada o revisor não achou registro disso. Muda tela e contrato (dono: tarefa 14.0 da discursiva-e-redacao; a conta em governança e dossiê, na 10.0)
- [ ] (discursiva-e-redacao, 2.0, revisão: `conformidade-reviewer` (1ª), 05/12/2026) Na atividade gerada com discursiva à mão, `escritoAMao: false` põe o selo de IA na atividade inteira; a tela deve marcar item a item (dono: tarefa 11.0 da discursiva-e-redacao). O PDF tem o mesmo excesso (o aviso de IA cobre o arquivo inteiro, inclusive o que o professor escreveu) e deve dizer quais itens a IA gerou, pela mesma regra da tela (`revisor-geral` e `conformidade-reviewer`, 1ª rodada da 3.0, 05/12/2026)
- [ ] (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (1ª), 05/12/2026) `escritoAMao` é opcional no contrato, e a §4 diz que o artefato sempre o responde; torná-lo obrigatório evita ler `undefined` como "gerado por IA". Muda o contrato, e o comentário em `artefato.ts` registra o opcional como escolha (dono: tarefa 11.0 da discursiva-e-redacao; no PDF, feito na 3.0: ele lê o sinal do repository, que é obrigatório, e não do contrato)
- [ ] (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (1ª), 05/12/2026) `POST /v1/atividades-aplicadas` já aceita `mostrarRubrica` e `correcaoCega` e os descarta (dono: tarefa 4.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (1ª), 05/12/2026) A atividade escrita à mão pode ser aplicada no papel (falta o `MODO_INVALIDO`); testar com artefato sem objetiva (dono: tarefa 4.0 da discursiva-e-redacao). A outra metade, o PDF sem o tratamento de discursiva, foi feita e testada na 3.0
- [ ] (discursiva-e-redacao, 2.0, revisão: `conformidade-reviewer` (1ª), 05/12/2026) Na atividade gerada com discursiva à mão, `escritoAMao: false` põe o selo de IA na atividade inteira; a tela deve marcar item a item (dono: tarefa 11.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (1ª), 05/12/2026) `escritoAMao` é opcional no contrato, e a §4 diz que o artefato sempre o responde; torná-lo obrigatório evita ler `undefined` como "gerado por IA". Muda o contrato, e o comentário em `artefato.ts` registra o opcional como escolha (dono: tarefa 11.0 da discursiva-e-redacao, e a 3.0 no PDF)
- [x] *(feito em 05/12/2026, tarefa 4.0 da discursiva-e-redacao: a aplicação grava os dois)* (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (1ª), 05/12/2026) `POST /v1/atividades-aplicadas` já aceita `mostrarRubrica` e `correcaoCega` e os descarta (dono: tarefa 4.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (1ª), 05/12/2026) A atividade escrita à mão pode ser aplicada no papel (falta o `MODO_INVALIDO`) e exportada em PDF sem o tratamento de discursiva; testar os dois com artefato sem objetiva (dono: tarefas 4.0 e 3.0 da discursiva-e-redacao) *(A parte do papel feita em 05/12/2026, tarefa 4.0: `MODO_INVALIDO`, com a redação sem objetiva no teste; falta a do PDF, da 3.0.)*
- [ ] (discursiva-e-redacao, 2.0, revisão: `infra-guardian` (1ª), 05/12/2026) As duas rotas de escrita leem até 1 MB antes da autenticação; registrar em `docs/infra.md` §3.5 quantas rotas têm esse teto. Arquivo fora desta tarefa (dono: Implementador, na próxima tarefa que tocar `docs/infra.md`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `llm-integrator` (1ª), 05/12/2026) `ferramentas.command.ts`: a segunda conferência da geração usa `conteudoDoArtefatoSchema`, que agora aceita discursivas e zero objetivas; usar `conteudoDeAtividadeDoModeloSchema` (D55). Arquivo fora desta tarefa; o gateway continua recusando (dono: Implementador, na próxima tarefa que tocar `ferramentas.command.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `llm-integrator` (1ª), 05/12/2026) Adaptação sem modelo interrompida em `rodando` grava consumo estimado na reentrega ou na varredura. O revisor pede anotar ou tratar quando o caminho for tocado (dono: Implementador, na próxima tarefa que tocar `adaptacao.command.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `llm-integrator` (1ª), 05/12/2026) Comentários desatualizados em `apps/api/src/ia/execucao-command.ts` (bloco de `semModelo` e "conclusão sem efeito"). Arquivo fora desta tarefa (dono: Implementador, na próxima tarefa que tocar `apps/api/src/ia/execucao-command.ts`)
- [x] (discursiva-e-redacao, 2.0, revisão: `llm-integrator` (1ª), 05/12/2026) `linguagem_direta`, `enunciado_simplificado` e `leitura_de_apoio` não alcançam o texto da discursiva; a tela deve dizer antes de aprovar, e confirmar com o produto (dono: tarefa 11.0 da discursiva-e-redacao; a confirmação com o produto, Joaquim) — **feito na 11.0 (06/12/2026):** o Joaquim respondeu (a); a página da versão adaptada diz, antes de aprovar, que as três adaptações de linguagem mudam só as objetivas (`TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA`, `EditorDeDiscursivas.test.tsx`).
- [x] (discursiva-e-redacao, 2.0, revisão: `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `llm-integrator`, `revisor-geral` (2ª), 05/12/2026) A chave repetida pela mesma pessoa com outro título, turma, disciplina ou discursivas devolve o artefato antigo sem avisar. A tela deve sortear chave nova quando o conteúdo ou a turma mudar (ou o reenvio divergente responder `CONFLITO`, ou a tela abrir o devolvido para conferir); falta a frase na §4 da Tech Spec de que o corpo do reenvio não é conferido. Recomendação de rodada sem reprovação (dono: tarefa 11.0 da discursiva-e-redacao) — **feito na 11.0 (06/12/2026):** a tela sorteia chave nova quando o título, a turma ou qualquer discursiva muda, e repete a chave só com o mesmo corpo (`EscreverAMao.tsx`, `EditorDeDiscursivas.test.tsx`); a frase da §4 da Tech Spec segue com o Arquiteto.
- [ ] (discursiva-e-redacao, 2.0, revisão: `test-engineer` (2ª), 05/12/2026) Falta o caso em que a mesma pessoa reenvia a chave mudando a turma ou a disciplina. Recomendação de rodada sem reprovação (dono: Implementador, na próxima tarefa que tocar `discursiva-a-mao.int.test.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `tenancy-guardian` e `revisor-geral` (2ª), 05/12/2026) Se `#noAlcance()` sair de `porChaveDeEnvio`, nenhum teste quebra; um caso em que o autor perde o vínculo e reenvia a chave prende a cláusula. Recomendação de rodada sem reprovação; a falta está declarada em "Mutações", e `read(id)` repõe o alcance (dono: Implementador, na próxima tarefa que tocar `discursiva-a-mao.int.test.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `privacy-guardian` (2ª), 05/12/2026) Depois que o expurgo de `autoria_de_artefato` anula `criado_por`, o reenvio da chave pelo mesmo professor recebe 404; citar no comentário do schema (`packages/core/src/db/schema/artefato.ts`). Recomendação de rodada sem reprovação (dono: Implementador, na próxima tarefa que tocar `packages/core/src/db/schema/artefato.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `infra-guardian` (2ª), 05/12/2026) Comentar no teste de clique duplo por que o `esperarNaTrava(..., 2)` conta também a primeira requisição. Recomendação de rodada sem reprovação (dono: Implementador, na próxima tarefa que tocar `discursiva-a-mao.int.test.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `llm-integrator` e `revisor-geral` (2ª), 05/12/2026) `packages/shared/src/atividade/prova.ts` importa duas vezes de `../assistente/conteudo.js`. Recomendação de rodada sem reprovação (dono: Implementador, na próxima tarefa que tocar `packages/shared/src/atividade/prova.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (2ª), 05/12/2026) `prova.ts` segue usando `MAXIMO_DE_QUESTOES_POR_ATIVIDADE` (`@deprecated`) junto do nome novo; migrar o arquivo inteiro. O revisor indica tarefa futura (dono: Implementador, na próxima tarefa que tocar `packages/shared/src/atividade/prova.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `revisor-geral` (2ª), 05/12/2026) Em `escrever`, o reenvio com corpo hoje inválido responde `ENTRADA_INVALIDA` antes da idempotência; citar a ordem no docblock. Recomendação de rodada sem reprovação (dono: Implementador, na próxima tarefa que tocar `apps/api/src/artefato/artefato.service.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `test-engineer` (2ª), 05/12/2026) O caso "o código do recorte que a tabela da BNCC não devolve" substitui a resposta de um repositório nosso; se houver código em `CODIGOS_DA_BNCC` fora da semente, ele prova o mesmo sem espião. O revisor diz que aqui é aceitável (dono: Implementador, na próxima tarefa que tocar `discursiva-a-mao.int.test.ts`)
- [ ] (discursiva-e-redacao, 2.0, revisão: `test-engineer` (2ª), 05/12/2026) A chave usada no ano anterior responde 404 pelo `#noAlcance()`; não está escrito em teste nem na Tech Spec. Recomendação de rodada sem reprovação (dono: Implementador, na próxima tarefa que tocar `discursiva-a-mao.int.test.ts`)

## Da discursiva-e-redacao, tarefa 3.0, fora dela

- [ ] (discursiva-e-redacao, 3.0, revisão: `revisor-geral` (2ª), 06/12/2026) Em `pdf-do-artefato.ts`, a promessa `terminou` nasce antes dos `await ceder()` e só ganha tratador no `return`: se o documento emitir `error` durante uma cedência, a rejeição fica sem tratador e pode derrubar o processo. `cadernos-em-pdf.ts` trata o caso com `terminou.catch(() => undefined)` e `documento.end()` no `catch`. Pede teste próprio (dono: a correção ou tarefa que tocar `pdf-do-artefato.ts`)
- [ ] (discursiva-e-redacao, 3.0, revisão: `revisor-geral` (2ª), 06/12/2026) `cadernos-em-pdf.ts` reexporta `cederOEventLoop` e `Ceder`, e `prova-no-papel.service.ts` e `cadernos.int.test.ts` ainda importam por ele: dois caminhos para a mesma função. Importar de `pdf-do-artefato.ts` e tirar a reexportação (dono: a tarefa que tocar `cadernos-em-pdf.ts`)
- [ ] (discursiva-e-redacao, 3.0, revisão: `revisor-geral` (2ª), 06/12/2026) `artefato.module.ts` e `exportacao-do-pdf.ts` importam `LimiteDoPdf` e `ESPERA_DO_PDF_OCUPADO_SEGUNDOS` de `atividade/prova-no-papel/`, e `cadernos-em-pdf.ts` importa de `artefato/`: levar o limite e a função de ceder para um lugar comum aos dois módulos (dono: Arquiteto; mexe em arquivos da prova no papel)
- [ ] (discursiva-e-redacao, 3.0, revisão: `revisor-geral` (2ª), 06/12/2026) `closeTrecho`, em `generatePdfDoArtefato`, mistura inglês num corpo em português: `fecharTrecho`. Renomear refaz os blocos de "Mutações" que citam a linha (dono: a correção ou tarefa que tocar `pdf-do-artefato.ts`)
- [ ] (discursiva-e-redacao, 3.0, revisão: `revisor-geral` (2ª) e `infra-guardian` (2ª), 06/12/2026) Os tetos de "2 por instância" dos cadernos e do artefato não se somam: até 4 PDFs ao mesmo tempo por instância. Registrar na §7c ou ter um teto único (dono: Arquiteto; é decisão de dimensionamento)
- [ ] (discursiva-e-redacao, 3.0, revisão: `infra-guardian` (2ª), 06/12/2026) Contar a recusa do PDF do artefato por `escola_id` e `motivo`, como `prova_papel.pdf.recusa`, e escrever em `docs/runbook.md` o parágrafo "PDF do artefato recusado ou lento", no molde do dos cadernos; hoje a recusa está só no log `artefato.pdf_recusado` (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 3.0, revisão: `tenancy-guardian` (2ª), 06/12/2026) Registrar na §7c que a vaga por usuário é por pessoa (`usuarioId`), e não por vínculo, para ninguém "corrigir" a chave. Texto de spec (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 3.0, revisão: `test-engineer` (2ª), 06/12/2026) O `expect(maiorTrechoMs).toBeLessThan(100)` do pior caso mede tempo real, com folga de cerca de 2,5 vezes (34 a 42 ms). Gatilho: se o caso cair sob carga, imprimir a medida e deixar o teto para o portão de carga, sem afrouxar o número (dono: Implementador, se cair)
- [ ] (discursiva-e-redacao, 3.0, revisão: `test-engineer` (2ª), 06/12/2026) Na atividade de 20 objetivas, o teste descarta o `maiorTrechoMs`; conferir também ali que é menor que 100 (objetivas nunca cedem e medem 27 a 36 ms) (dono: Implementador, na próxima tarefa que tocar `pdf-do-artefato.test.ts`)
- [ ] (discursiva-e-redacao, 3.0, revisão: `test-engineer` (2ª), 06/12/2026) A afirmação "`ler` roda já sob as vagas: o recusado não faz as leituras" não tem teste: um gerador que segura o primeiro PDF e um `ler` que conta chamadas provariam que o segundo pedido não o chama. É eficiência, não regra (dono: Implementador, na próxima tarefa que tocar `exportacao-do-pdf.int.test.ts`)
- [ ] (discursiva-e-redacao, 3.0, revisão: `privacy-guardian` (1ª), 05/12/2026) Se o editor da 11.0 passar a avisar para não pôr nome de aluno no enunciado, o mesmo aviso cobre o PDF, que leva o enunciado inteiro (dono: tarefa 11.0 da discursiva-e-redacao, o editor)
- [ ] (discursiva-e-redacao, 3.0, revisão: `conformidade-reviewer` (1ª), 05/12/2026) No rascunho da versão adaptada à mão, o PDF leva a frase "Ainda não foi aprovado: não entregue aos alunos" do aviso de IA; avaliar um texto de rascunho sem menção a IA que a mantenha. Muda o texto do PDF e a `techspec.md` §7b(d), que hoje diz que essa versão leva só a marca de rascunho (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 3.0, revisão: `conformidade-reviewer` (1ª), 05/12/2026) O PDF sempre põe a rubrica na folha do aluno, sem olhar `mostrarRubrica`; a 4.0 ou a 11.0 deve deixar claro ao professor que o PDF exportado leva a rubrica (dono: tarefa 11.0 da discursiva-e-redacao, a tela)

## Da correção 2026-12-05-desempenho-com-estatistica-velha, fora dela

- [ ] (correção `2026-12-05-desempenho-com-estatistica-velha`, Implementador, 05/12/2026) **`AnalistaRepository.acertosPorRecorte` levou 34,6 s com a escola fora da estatística do banco, contra o prazo de 2 s da API** (uma turma, 200 lotes aprovados, 45 alunos; 18 a 20 ms com a estatística em dia). No mesmo arquivo,
      `recortesComLotes` levou de 0,9 a 1,1 s nessa condição (cerca de 560 ms com as tabelas dadas como vazias) e `acertosDaTurma`, de 336 a 424 ms; numa escola de verdade as duas primeiras leem todas as turmas. `MinhaAtividadeRepository.diagnostico` ficou em 5 ms ou menos e não pede nada. Reescrever as leituras do Analista
      em leituras de uma tabela, com `estado = 'aprovada'` e caso de lote pendente, o escopo do contexto em cada uma e nenhum nome lido. Antes do piloto (dono: Orquestrador). `infra-guardian` (revisão da correção, 1ª): "Na rodada anterior, o `infra-guardian` pediu uma tarefa com data própria. Esse pedido continua de pé." (a data é do dono). `infra-guardian` (2ª): "O Orquestrador precisa dar a ele uma tarefa com data própria antes de qualquer cenário de carga com a escola recém-criada." `conformidade-reviewer` (2ª): "leve para lá o mesmo trio de casos deste teste: lote pendente, rejeitado e substituído fora da soma."
- [ ] (correção `2026-12-05-desempenho-com-estatistica-velha`, infra-guardian e revisor-geral, 1ª, 05/12/2026) **O desempenho soma as correções no Node.** `infra-guardian`: "Vale somar direto por aluno e habilidade, sem a ordenação, e incluir a rota num cenário de carga para medir quanto o Node fica travado com várias
      professoras abrindo o desempenho ao mesmo tempo." `revisor-geral`: "`acertosPorAlunoEHabilidade` herda a ordenação de `somarAcertos`, que o `DesempenhoService` já refaz [...]. A ordenação é feita duas vezes e o custo é pequeno, mas é bom saber." Mudar o caminho de soma da `acertos` alcança a atenção, a evolução e a ficha, e pede
      medir de novo. Antes do piloto (dono: Orquestrador)
- [ ] (correção `2026-12-05-desempenho-com-estatistica-velha`, infra-guardian e test-engineer, 1ª, 05/12/2026) **Provar o efeito do `repeatable read` do desempenho, e não só o `begin`.** `infra-guardian`: "cobrar também que a leitura dos acertos acontece entre elas". `test-engineer`: "Um caso que aprova um lote entre a contagem e a leitura do
      acerto, usando o `esperarNaTrava` já importado, provaria o efeito". Destino: a próxima tarefa que mudar `desempenho.service.ts` (dono: Implementador)
- [ ] (correção `2026-12-05-desempenho-com-estatistica-velha`, test-engineer, 1ª, 05/12/2026) "Um caso de proporção pelo `DesempenhoService.read` inteiro, com o mesmo `naEscolaForaDaEstatistica`, protegeria a rota toda." Hoje o caso lê o repository; os lotes aprovados e as descrições foram medidos em 11 ms ou menos. Junto do item
      das leituras do Analista (dono: Orquestrador)
- [ ] (correção `2026-12-05-desempenho-com-estatistica-velha`, infra-guardian, tenancy-guardian, privacy-guardian e revisor-geral, 2ª, 05/12/2026) **Levar o tipo `DisciplinasDaLeitura` para um lugar comum à atenção e ao desempenho** (a `AtencaoRepository` ou um módulo neutro de `atividade/`): hoje a `atencao.repository.ts` o importa de
      `desempenho/`, e o service do desempenho importa a `AtencaoRepository`. `revisor-geral`: os dois `ler` de `atencao.int.test.ts` "ainda escrevem `'todas' | readonly string[]` à mão. Vale usar o mesmo tipo." Destino: a próxima tarefa que tocar `apps/api/src/atividade/atencao/atencao.repository.ts` (dono: Implementador)
- [ ] (correção `2026-12-05-desempenho-com-estatistica-velha`, test-engineer, 2ª, 05/12/2026) "O caso das duas disciplinas (`comAsDuas`) prova o resultado, mas nenhum bloco de mutação o cobra sozinho. Um bloco que lesse só a primeira disciplina da lista (`[disciplinas[0]]`) faria dele a prova de "a professora que dá duas
      disciplinas soma as duas"." Destino: a próxima tarefa que tocar `apps/api/src/atividade/atencao/atencao.int.test.ts` (dono: Implementador)

## Da discursiva-e-redacao, tarefa 4.0, fora dela

- [ ] (discursiva-e-redacao, 4.0, revisão: `conformidade-reviewer`, `revisor-geral` e `test-engineer` (1ª), 05/12/2026) A auditoria `atividade.aplicada` (e a `atividade.segunda_chamada_aplicada`, citada pelo `conformidade-reviewer`) não guarda `mostrarRubrica` nem `correcaoCega`. Muda o registro de auditoria; a Tech Spec §7, linha "Auditoria", lista "reabertura; aprovação já audita" (dono: tarefa 9.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 4.0, revisão: `privacy-guardian`, `infra-guardian` e `revisor-geral` (1ª), 05/12/2026) Trava (lint ou teste de arquitetura), ou caminho só de teste, para o método de repository público só para o `EXPLAIN`: `consultaDasRespostasDiscursivas`, com o mesmo padrão em `contestacao.repository.ts` e `gabarito.repository.ts`, e `consultaDaSequenciaGravada` (`resposta-discursiva.repository.ts`, 5.0). É trava nova, que alcança repositories fora da tarefa (dono: retro da discursiva-e-redacao)
- [x] (discursiva-e-redacao, 4.0, revisão: `privacy-guardian` (1ª), 05/12/2026) Teste que prove que o texto do aluno não aparece no `depois` de nenhuma auditoria (a parte do corpo de erro já está na 5.0, subtarefa 5.3) (dono: tarefa 5.0 da discursiva-e-redacao) (feito na 5.0: `resposta-discursiva.int.test.ts › nenhuma auditoria da escola leva o texto do aluno…`)
- [x] (discursiva-e-redacao, 4.0, revisão: `infra-guardian` (1ª), 05/12/2026) Pular a leitura dos textos salvos quando a tentativa foi criada no mesmo pedido, em `comecar`. "O custo é baixo", nas palavras do revisor, e a resposta da rota não muda (dono: tarefa 5.0 da discursiva-e-redacao, que grava o texto e corre a carga) (feito na 5.0: `comecar` devolve se a tentativa nasceu e `textosDasDiscursivas` não lê nesse caso; `resposta-discursiva.int.test.ts › o começo da prova`)
- [x] (discursiva-e-redacao, 4.0, revisão: `test-engineer` (1ª), 05/12/2026) A §2 do `cenarios.md` pede para `prova` também turma sem vínculo, vínculo encerrado e vínculo pendente ou contestado; confirmar que `discursiva-isolamento.int.test.ts` cobre (dono: tarefa 5.0 da discursiva-e-redacao, que cria o arquivo) (feito na 5.0: o primeiro caso de `discursiva-isolamento.int.test.ts` cobre sem vínculo, pendente, contestado ou movido e o ano anterior, na `prova` e no `PUT`)
- [ ] (discursiva-e-redacao, 4.0, revisão: `test-engineer` (2ª), 05/12/2026) No caso do papel, a chamada da professora da escola B prova a ordem das conferências, e não sozinha o escopo de `artefatoParaAplicar`: "falta um bloco de mutação que tire o `escolaId` de `artefatoParaAplicar` com um cenário em que a segunda conferência não segure o pedido. Do contrário, basta dizer no comentário da linha que ela guarda a ordem." E as contagens de "sem aplicação, versão, folha nem auditoria" rodam antes dessa chamada: "Uma contagem depois da linha 122 fecharia isso." (dono: Implementador, na próxima tarefa que tocar `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts`)

## Da discursiva-e-redacao, tarefa 11.0, fora dela

- [ ] (discursiva-e-redacao, 11.0, revisão: `infra-guardian` (1ª), 06/12/2026) Versão no `PUT /v1/artefatos/:id/discursivas`, com `CONFLITO` quando a versão enviada não for a gravada: hoje o `PUT` troca a lista inteira e a última escrita vence. Muda o contrato da 2.0; dono: Arquiteto.
- [ ] (discursiva-e-redacao, 11.0, revisão: `frontend-reviewer` (1ª), 06/12/2026) O estado vazio de Criados ("Nada gerado ainda") poderia citar "Escrever à mão" como segundo caminho, ao lado de Ferramentas. Texto de tela é de produto.
- [ ] (discursiva-e-redacao, 11.0, revisão: `frontend-reviewer` (1ª), 06/12/2026) O `<h3>` "Editando. Nada muda até você salvar." do editor vira parágrafo com foco: muda a estrutura e os testes que o buscam pelo título (`EditorDeDiscursivas.test.tsx`, `professor-discursiva-editor.spec.ts`).
- [ ] (discursiva-e-redacao, 11.0, revisão: `frontend-reviewer`, `revisor-geral` e `conformidade-reviewer` (1ª), 06/12/2026) Fotos do editor aberto, do só leitura e do Aplicar com discursiva na vitrine (`tools/vitrine/vitrine.ts` só fotografa Criados e o diálogo): a vitrine precisa de uma atividade com discursiva. O Validador fotografa cada requisito com tela.
- [ ] (discursiva-e-redacao, 11.0, revisão: `revisor-geral` (1ª), 06/12/2026) Dividir `EditorDeDiscursivas.tsx` (perto de 590 linhas) em leitura e formulário: não é barata e não muda comportamento.
- [ ] (discursiva-e-redacao, 11.0, revisão: `revisor-geral` e `conformidade-reviewer` (1ª), 06/12/2026) Os seeds de e2e (cinco arquivos) gravam a atividade sem `execucao_agente`; a vitrine mostra "Escrita por você." numa atividade de aparência gerada. Dar `execucao_agente` aos seeds de atividade gerada.
- [ ] (discursiva-e-redacao, 11.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) A versão adaptada de uma atividade escrita à mão fica com a linha da assinatura vazia (nem "Escrita por você." nem o selo do Assistente): dizer quem a gerou. Texto de tela é de produto.
- [ ] (discursiva-e-redacao, 11.0, revisão: `revisor-geral`, `infra-guardian`, `frontend-reviewer` e `test-engineer` (2ª), 06/12/2026) Em `e2e/professor-discursiva-editor.spec.ts`, o comentário "// Aplicar com discursiva: …" está no fim da linha do `expect`; quebrar a linha.
- [ ] (discursiva-e-redacao, 11.0, revisão: `revisor-geral` (2ª), 06/12/2026) O caso "o erro de um campo…" do e2e junta o editor e o Aplicar; um caso próprio para o Aplicar isolaria as falhas, mas cada caso a mais pesa no teto de 197 casos por fatia do e2e.
- [ ] (discursiva-e-redacao, 11.0, revisão: `revisor-geral` e `test-engineer` (2ª), 06/12/2026) `invalidarConsultas` (`e2e/support/query-cache.ts`) depende da árvore interna do React: comentar de qual versão depende, ou expor o `QueryClient` só no build de teste.
- [ ] (discursiva-e-redacao, 11.0, revisão: `tenancy-guardian` (2ª), 06/12/2026) Tipar o parâmetro `discursivas` de `criarArtefatoDoVinculo` (`e2e/support/professor/criados.ts`) com o contrato da discursiva de `@educa/shared`.
- [ ] (discursiva-e-redacao, 11.0, revisão: `frontend-reviewer` (2ª), 06/12/2026) Em `EscreverAMao.tsx`, o `ErrorState` aparece mesmo com turmas já lidas se a releitura dos vínculos falhar depois: mostrar o erro só sem `data` (`isError && turmas.length === 0`), com teste e bloco de mutação.
- [ ] (discursiva-e-redacao, 11.0, revisão: `test-engineer` (2ª), 06/12/2026) Em `EditorDeDiscursivas.test.tsx`, o caso dos vínculos em erro exige "um alerta com texto" e não a frase do `ErrorState` para o 500; e o `aria-describedby` do fieldset do "No papel" (`AplicacaoDoArtefato.tsx`) não tem asserção.
- [ ] (discursiva-e-redacao, 5.0, revisão: `revisor-geral`, `infra-guardian` e `test-engineer` (1ª), 06/12/2026) **Corrida de registro da carga em redação** (`npm run carga:prova -- --redacao`) com as três condições do runbook (máquina calma, hash nas duas pontas, sem o compose de teste de pé); conferir o WAL (179 MB contra 205 MB na corrida de ensaio) e o `max_wal_size` da VPS antes de citar como capacidade, e medir o p95 com 20 discursivas e rubrica 6 × 6 (o `PUT` lê `artefato.conteudo`) (dono: Orquestrador, na próxima carga)
- [ ] (discursiva-e-redacao, 5.0, revisão: `tenancy-guardian` (1ª), 06/12/2026) Trava para `RespostaDiscursivaRepository.save` só depois de `lockParaEscrever` e `tentativaTravada` (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 5.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) Teste de arquitetura: o módulo `discursiva/` não importa a porta de IA (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 5.0, revisão: `privacy-guardian` e `infra-guardian` (1ª), 06/12/2026) `max` (5.000 pontos de código) no `texto` de `escreverRespostaDiscursivaRequestSchema`, para recusar antes da transação; muda o contrato (dono: tarefa 12.0 da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 5.0, revisão: `test-engineer` (1ª), 06/12/2026) `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`) ligado a quem segura a trava, por `pg_blocking_pids` (dono: retro da discursiva-e-redacao)

## Da discursiva-e-redacao, tarefa 6.0, fora dela

- [ ] (discursiva-e-redacao, 6.0, revisão: `privacy-guardian`, `conformidade-reviewer` e `infra-guardian` (1ª), 06/12/2026) O bloco `volta-da-f6c` do `docs/runbook.md` não recusa escola real por código, apaga aprovação humana e lê a tabela inteira: antes da primeira escola real, a tolerância do código anterior ou o pouso da F6c o substitui, como o runbook já diz; o bloco só vale para dado sintético, por decisão do Joaquim de 05/12, confirmada por ele em 12/12 (dono: Joaquim)
- [ ] (discursiva-e-redacao, 6.0, revisão: `revisor-geral` (1ª), 06/12/2026) A conta `questoes.length + indice + 1` (o número da discursiva) está em três lugares (`correcao.service.ts`, `pdf-do-artefato.ts`, `minha-atividade.service.ts`): função única em `packages/shared`; dois dos três arquivos ficaram fora da 6.0 (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 6.0, revisão: `revisor-geral` (1ª), 06/12/2026) `discursivaEscrita` (`packages/core/src/atividade/encerramento.repository.ts`) ficaria melhor junto de `db/schema/discursiva.ts`: mover muda o `index.ts` do `core` e os dois importadores, sem mudar comportamento (dono: retro da discursiva-e-redacao)

## Da discursiva-e-redacao, tarefa 12.0, fora dela

- [ ] (discursiva-e-redacao, 12.0, revisão: `infra-guardian` e `revisor-geral` (1ª), 06/12/2026) O `pagehide` sai por `authedRequest` sem `keepalive: true`: o navegador pode cancelar a gravação ao fechar a aba (o corpo de até cerca de 20 KB cabe nos 64 KB do `keepalive`). Muda o cliente HTTP compartilhado (`apps/web/src/api/client.ts`), que vale para toda requisição autenticada; o F5 é coberto pelo espelho (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 12.0, revisão: `infra-guardian` (1ª), 06/12/2026) `falhaDoTexto` trata `RATE_LIMITED` como `passageira` e ignora o `Retry-After`: respeitá-lo na espera seguinte. Exige ler o cabeçalho no cliente HTTP compartilhado (`apps/web/src/api/client.ts`) (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 12.0, revisão: `frontend-reviewer` (1ª), 06/12/2026) Semear uma discursiva e uma redação na vitrine (`tools/vitrine/escola.ts`), para a tela do aluno ser fotografada cheia e vazia; enquanto não existir, o Validador fotografa a tela no fim da spec (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 12.0, revisão: `revisor-geral` (2ª), 06/12/2026) `techspec.md` §5.3 (linha 120) e `cenarios.md` RF8 (linha 41) ainda dizem "grava a cada pausa de 3 s" e "parar grava 3 s depois"; a cadência passou a esperar 10 s (5 s no último minuto) desde a gravação anterior e o recuo da falha, e só o `docs/interface.md` traz a regra nova. dono: o Validador (confere a §5.3 e o RF8 contra o código antes de fechar a spec). O código cumpre o "até 6 por minuto" que a §5.3 e a §7c já fixavam
- [ ] (discursiva-e-redacao, 12.0, revisão: `revisor-geral` (2ª), 06/12/2026) `#desfazerOTempoAcabado` usa "ainda falta tempo" como critério, e não "o prazo andou para a frente"; uma releitura com o mesmo prazo e outro `desvioMs` pode desfazer a recusa e gerar um `PUT` que volta recusado. Comparar com o prazo anterior, como faz `useReenvioQuandoOLimiteAnda`. dono: retro da discursiva-e-redacao. Efeito pequeno e com fim (um `PUT` a mais); mexe em regra que os blocos de mutação já prendem
- [ ] (discursiva-e-redacao, 12.0, revisão: `test-engineer` (2ª), 06/12/2026) A tabela "Testes que provam a regra" não cita os casos novos (rajadas com pausas de 3 s, o recuo de 2 s e de 15 s, a pausa do último minuto, a extensão que desfaz o tempo no RDT e no PEF, `ATIVIDADE_ENCERRADA` não volta, `online` e a sessão reaberta, o fim e o cartão com o texto perdido, a contagem que não chegou, o `adotar` com a mesma `sequencia`). dono: o Validador, que acha o caso pelo nome no arquivo de teste; os casos existem e estão nomeados nos arquivos
- [ ] (discursiva-e-redacao, 12.0, revisão: `test-engineer` (2ª), 06/12/2026) Ninguém confere que o texto volta ao espelho depois da extensão (o caso de RDT só olha o espelho depois da confirmação); segurar o `PUT` e conferir `textosDoEspelho()` com o texto antes da resposta. dono: retro da discursiva-e-redacao. O `docs/lgpd.md` e a `techspec.md` afirmam que o texto volta; o `#refletir()` da extensão é o mesmo do `#flush` (equivalente, segundo o revisor)
- [ ] (discursiva-e-redacao, 12.0, revisão: `test-engineer` (2ª), 06/12/2026) O caso "acabou o tempo com o texto que o servidor não aceitou" (PEF) usa `shouldAdvanceTime` com limite de 1 s e depende de tempo real; com a máquina carregada cai em `tempo_acabou` e o `toHaveLength(2)` quebra. Relógio falso sem `shouldAdvanceTime`, ou limite maior com `passar`. dono: `/corrigir` (teste que pode ficar intermitente). Hoje leva cerca de 60 ms, e o caso da objetiva da linha 696 já usa o mesmo padrão
- [ ] (discursiva-e-redacao, 12.0, revisão: `test-engineer` (2ª), 06/12/2026) Os casos `online` e da sessão reaberta usam `toHaveBeenCalledTimes` no mock global, e os gravadores dos casos anteriores seguem no mapa do módulo; usar `chamadasDe(atividade)`, como os de `pagehide`. dono: `/corrigir`, junto com o item anterior (a mesma família: independência de ordem)
- [ ] (discursiva-e-redacao, 12.0, revisão: `infra-guardian` (2ª), 06/12/2026) O `onBlur` (`sair`) com falha pendente ainda grava na hora, sem esperar o recuo; se o k6 da queda mostrar rajada na volta, fazer o recuo valer também aí. dono: a próxima carga do `prova-online.js`. Só acontece por ação do aluno, e a correção 2 da 1ª rodada permitiu
- [ ] (discursiva-e-redacao, 12.0, revisão: `privacy-guardian` (2ª), 06/12/2026) O texto recusado por tempo sai do `sessionStorage` e só volta ao espelho com a aba aberta até a extensão; depois do F5 não volta. Uma frase no `docs/interface.md` ou na `techspec.md` para ninguém ler a linha do `docs/lgpd.md` como "o texto sempre volta". dono: o Validador, junto com a conferência da §7. Não é problema de privacidade (o texto sai mais cedo, não fica mais tempo)
- [ ] (discursiva-e-redacao, 12.0, revisão: `tenancy-guardian` (2ª), 06/12/2026) O e2e da troca de pessoa só cobre a saída pelo "Sair"; falta o login por cima de outra pessoa sem "Sair", na mesma aba, com texto não confirmado e recuo armado, para provar que `aoTrocarDeSessao` dispara antes de `aoAbrirSessao`. dono: retro da discursiva-e-redacao. O caso de unidade e o e2e do "Sair" já provam o isolamento do `dono` e a limpeza dos gravadores
- [ ] (discursiva-e-redacao, 12.0, revisão: `frontend-reviewer` (2ª), 06/12/2026) `p-3` do campo contra o `px-3.5 py-2` do `Textarea` do produto; e estender o `Textarea` com `onBlur`, `readOnly` e `maxLength` por pontos de código em vez de manter o `<textarea>` próprio. dono: retro da discursiva-e-redacao. O campo usa `FIELD_BOX`; a diferença é de enchimento, em campo grande
- [ ] (discursiva-e-redacao, 12.0, revisão: `conformidade-reviewer` (2ª), 06/12/2026) As duas recomendações que foram para a 10.0 e a 15.0 (o teste de servidor de que o texto não chega ao Tutor pela URL `/tutor?…&questao=N`, e o `VOCABULARIO_DE_NOTA` com "ponto" e "pontos") não estão no `TODO.md` e podem se perder se a 10.0 ou a 15.0 já tiverem fechado. uma linha para cada, dono: o Validador (a 10.0 e a 15.0 estão abertas em `tasks.md` e continuam sendo o destino principal)
## Da discursiva-e-redacao, tarefa 7.0, fora dela

- [ ] (discursiva-e-redacao, 7.0, revisão: `infra-guardian` (1ª), 06/12/2026) `save`: a tentativa apagada ao mesmo tempo dá a violação de FK 23503 e pode virar 500 em vez do 404; as saídas (`for key share` em `alunoDaRef` ou mapear o 23503) mudam comportamento (dono: a 9.0 ou a retro)
- [ ] (discursiva-e-redacao, 7.0, revisão: `infra-guardian` (1ª), 06/12/2026) `correcao-discursiva.service.ts`: travar a aplicação só depois de conferir que está encerrada; muda a ordem da §5.5 e é inofensivo hoje (dono: a 9.0)
- [ ] (discursiva-e-redacao, 7.0, revisão: `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer` e `revisor-geral` (2ª), 06/12/2026) `consultaDasTentativas`, `consultaDosTextos` e `consultaDosNomes` são públicos só para o `EXPLAIN` (`@internal`) e não conferem o alcance: a guarda da 10.1 (a pasta `discursiva/`) pode impedir outro módulo de chamá-los; prender `consultaDosNomes` às tentativas da aplicação (dono: a 10.1)
- [ ] (discursiva-e-redacao, 7.0, revisão: `revisor-geral` (2ª), 06/12/2026) A linha da tabela de divergências da 7.0 sobre a consulta em três leituras aponta só para "`cenarios.md`: não descreve": ou sai da tabela ou ganha uma frase na `techspec.md` §5.5/§6 (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `revisor-geral` (2ª), 06/12/2026) O comentário de `respostas` sobre a ordem `collate "C"` da `ref` (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `infra-guardian` (2ª), 06/12/2026) O comentário do `EXPLAIN` diz que a escola da A "não tem linha", mas as tentativas dela entram no `analyze` (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `infra-guardian` (2ª), 06/12/2026) Na primeira fase do `EXPLAIN`, as linhas de `resposta_discursiva` da A não são inseridas depois do `analyze`, só as de `tentativa_atividade` (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `privacy-guardian` e `infra-guardian` (3ª), 06/12/2026) `correcao-discursiva.service.ts` chama `repositorio.respostas(...)` e `repositorio.correcoes(...)` com `Promise.all` sobre o mesmo `tx`; só funciona porque o `pg` 8.23.0 enfileira: deixar as duas chamadas em sequência antes de subir para o `pg` 9 (dono: quem subir o `pg`)
- [ ] (discursiva-e-redacao, 7.0, revisão: `tenancy-guardian` e `revisor-geral` (3ª), 06/12/2026) O comentário de `respostas` cita só o `pg` 9: descrever a restrição pelo que é (uma conexão só na transação) e dizer que o `pg` 8 já avisa (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `tenancy-guardian` e `test-engineer` (3ª), 06/12/2026) `escola_id|id` em `atividade_aplicada` e `usuario` no `EXPLAIN` mede desempenho, e não escopo: dizer isso num comentário do `conferir`, com o caso de repository do isolamento como a prova do escopo (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `test-engineer` (3ª), 06/12/2026) A troca de `Promise.all` por leituras em sequência em `respostas` não tem teste dedicado: uma linha na Autoconferência ou um comentário no caso (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `revisor-geral` (3ª), 06/12/2026) No `EXPLAIN` da 7.0 a coluna entra sem escape em `new RegExp(...)`: um auxiliar que receba a lista de alternativas (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 7.0, revisão: `infra-guardian` (3ª), 06/12/2026) Levar os comentários do que o `EXPLAIN` da 7.0 não prova (planejador com leitura sequencial e bitmap ligados) para a medida do cenário de carga (dono: a 14.0)


## Da discursiva-e-redacao, tarefa 8.0, fora dela

- [ ] (discursiva-e-redacao, 8.0, revisão: `revisor-geral` (2ª), 06/12/2026) `MinhaAtividadeRepository.nomesDeQuemCorrigiu` é cópia de `CorrecaoRepository.nomesDe`: extrair uma leitura de nomes por (escola, id), com as guardas de escopo (`tools/guardas/repositories-com-escopo.test.ts`) e uma só regra para quem fica sem nome (dono: a próxima tarefa que tocar os dois repositories; a 9.0 e a 14.0 não os alcançaram: a 14.0 só soma a conta de pendentes, ao lado de `discursivasPendentes`)

## Da discursiva-e-redacao, tarefa 13.0 (a tela Corrigir), fora dela

- [ ] (discursiva-e-redacao, 13.0, privacy-guardian, conformidade-reviewer e frontend-reviewer, 1ª) **Semear na vitrine uma atividade discursiva encerrada**, para fotografar a Corrigir nos estados cega, em branco, revelada, cheia e vazia, nos dois tamanhos (o rodapé a 360 px incluído): hoje a vitrine só mostra o "não está disponível" (`tools/vitrine/`; dono: Joaquim). Até lá o Validador fotografa
- [ ] (discursiva-e-redacao, 13.0, privacy-guardian, 1ª) **`page.on('console')` no e2e da cega** contra o nome e o id sintéticos: nenhum código da 13.0 escreve em console, é reforço (dono: Joaquim)
- [ ] (discursiva-e-redacao, 13.0, infra-guardian, 1ª) **`refetchOnWindowFocus: false` com `staleTime` curto em `api/discursivas.ts`**: muda o comportamento da leitura, avaliar com medida (dono: Joaquim)
- [ ] (discursiva-e-redacao, 13.0, frontend-reviewer, 1ª) **`lg:h-[calc(100dvh-13rem)]` sem altura mínima, em janela baixa**: muda a medida que o `paginaNaoRola` do e2e paga, e precisa de foto da tela de trabalho (dono: Joaquim)
- [ ] (discursiva-e-redacao, 13.0, test-engineer, 1ª) **Três casos de e2e de `professor-corrigir.spec.ts` a reescrever**: recomeço (4) relendo com a Resposta 1 ainda pendente (a 2 continua aberta, com rascunho e sem aviso); recomeço (3) afirmando pelo `queryCache` que nenhum texto de aluno fica depois do salvar atrasado; recomeço (2) indo à Resposta 2 depois de reabrir e conferindo a devolutiva vazia (dono: Joaquim)
- [ ] (discursiva-e-redacao, 13.0, test-engineer, 2ª) **Conferir se o `salvandoAgora.current` é mesmo equivalente** (item (d) de "Mutações" do `13_task.md`): se o segundo clique chega ao botão ainda ligado, o caso de clique duplo o prende e ele ganha bloco; senão a equivalência fica dita (dono: Joaquim)
- [ ] (discursiva-e-redacao, 13.0, revisor-geral, 2ª) **Tipar o parâmetro de `erroDaResposta` pelo `ReturnType` do `useMutation`** em `Corrigir.tsx`: refino de tipo, sem efeito no comportamento (dono: Joaquim)
- [ ] (discursiva-e-redacao, 13.0, privacy-guardian, 2ª) **Caso de unidade de que `comACorrecao` não acrescenta `aluno` quando o salvar não o traz**: hoje provado só pelo e2e da cega (dono: Joaquim)
## Da discursiva-e-redacao, tarefa 10.0, fora dela

- [ ] (discursiva-e-redacao, 10.0, conformidade: `GovernancaRepository.numeros`, 06/12/2026) O artefato escrito à mão (`POST /v1/artefatos/a-mao`, `conteudo.escritoAMao`) segue contado em "gerado pela IA" na governança, porque o número soma todo `artefato` do ano; a 10.0 tirou só o lote de `total = 0`, que é o que a Tech Spec §7b(e) manda. A coordenação lê "a IA gerou N" com a atividade que a professora escreveu dentro de N: decidir se a conta passa a excluir o `escritoAMao` (e o que o dossiê, D61, diz dele), com teste (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 10.0, revisão: `infra-guardian` (1ª), 06/12/2026) `GovernancaRepository.numeros`: no lote com objetivas o `not exists` lê todas as correções do lote a cada chamada; guardar um `EXPLAIN (ANALYZE, BUFFERS)` com um ano inteiro (cerca de 1.500 lotes) ou trocar por um `exists` com `limit 1` que já teste `total = 0`; reabrir se a tela da governança passar a ser consultada com frequência (dono: a 14.0)
- [ ] (discursiva-e-redacao, 10.0, revisão: `tenancy-guardian` (1ª), 06/12/2026) `CorrecaoDeObjetivaRepository.consultaDoHistorico`: o `innerJoin(entrega, …)` prende só escola e id, sem `anoLetivoId`; é anterior à 10.0 e não vaza (dono: a próxima tarefa que tocar o repository)
- [ ] (discursiva-e-redacao, 10.0, revisão: `privacy-guardian` (1ª) e `test-engineer` (1ª), 06/12/2026) `arquivo-do-titular.int.test.ts`: a versão pendente e a substituída da redação são criadas por `insert` direto; trocar pela rota de reabrir quando a 9.0 a entregar (dono: a 9.0)
- [ ] (discursiva-e-redacao, 10.0, revisão: `llm-integrator` (1ª), 06/12/2026) Caso de integração com o modelo falso: um turno do Tutor numa atividade mista, perguntando por uma objetiva depois de a discursiva ter texto, que cobre o serviço que repasse o texto sem importar a tabela (dono: a 14.0, ou a próxima tarefa que tocar o `turno.command`)
- [ ] (discursiva-e-redacao, 10.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) `docs/agentes.md:151` diz que, em discursiva e redação, "a memória guarda a devolutiva do professor", o oposto do RF10 e do que o código faz: alinhar o documento ou registrar como decisão da F9 (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 10.0, revisão: `revisor-geral` (1ª), 06/12/2026) `analista.repository.ts` (`recortesComLotes` e `lotesAprovadosDaTurma`) conta o lote de `total = 0` como lote aprovado; decidir junto do item do artefato à mão e da lista da governança (`entregas`, que mostra o lote de `total = 0` como `correcao_de_objetiva`) (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 10.0, revisão: `privacy-guardian` (2ª), 06/12/2026) `tools/guardas/discursiva-fora-da-ia.ts` (`CITA_A_TABELA` e o pré-filtro de `violacoesDoArquivo`) diferencia maiúscula de minúscula: `INSERT INTO RESPOSTA_DISCURSIVA` passa; usar a flag `i` e um caso com a tabela em maiúsculas em `discursiva-fora-da-ia.test.ts` (dono: a próxima tarefa que tocar a guarda; a sentinela cobre o caminho em execução)
- [ ] (discursiva-e-redacao, 10.0, revisão: seis revisores (2ª), 06/12/2026) `.claude/rules/70-conformidade-cne.md`, item 4d: citar `apps/api/src/atividade/discursiva/sentinela.int.test.ts` na "Checagem"; não coube na 10.0 porque a base fixa de contexto passou de 40000 B (dono: a próxima tarefa que tocar a regra 70, com folga na base fixa)
- [ ] (discursiva-e-redacao, 10.0, revisão: `conformidade-reviewer` (2ª), 06/12/2026) `governanca.int.test.ts`, caso da 10.0: a asserção de `geradoPorIa` da outra escola (`daOutra`, +1) também repete o comportamento do artefato à mão a rever; o comentário do `+1` deve cobrir as duas asserções, e as duas mudam junto com a decisão do item do artefato à mão (dono: Arquiteto)
- [ ] (discursiva-e-redacao, 10.0, revisão: `tenancy-guardian`, `revisor-geral` e `test-engineer` (2ª), 06/12/2026) `governanca.int.test.ts`, caso da 10.0: o comentário da outra escola deve dizer que ele prova o escopo das consultas de fora de `numeros`, e não o `escola_id` da subconsulta `not exists` (só comentário; dono: a próxima tarefa que tocar a governança)
- [ ] (discursiva-e-redacao, 10.0, revisão: `test-engineer` (2ª), 06/12/2026) `aprovar-com-discursiva.int.test.ts`, caso do histórico do destaque: comentar que ele depende de a ordem por `correcao.id` (v7) seguir a de criação, o que só muda se os lotes passarem a ser gravados numa transação só (dono: a próxima tarefa que tocar o histórico)

## Da discursiva-e-redacao, tarefa 9.0, fora dela

- [ ] (discursiva-e-redacao, 9.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) Frase no dossiê de conformidade (D61) dizendo que a versão rejeitada do lote substituto não fica guardada, só o ato `correcao_discursiva.descartada` (dono: a tarefa do dossiê)
- [ ] (discursiva-e-redacao, 9.0, revisão: `revisor-geral` (1ª), 06/12/2026) `descartarDiscursivasPendentes` devolve a contagem que o único chamador descarta: virar `void` ou usar o número, junto da próxima mudança de `packages/core/src/index.ts` (a 10.0 já pousou na árvore sem tocar nisto; dono: a próxima tarefa que mexer nesse arquivo e, na falta dela, a retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 9.0, revisão: `revisor-geral` (1ª), `tenancy-guardian` (1ª), 06/12/2026) Mover `deleteDiscursivasPendentes` de `CorrecaoDeObjetivaRepository` para um repository da discursiva no `core`, quando uma tarefa mexer nas leituras de `correcao_discursiva` no `core` (a 10.0 já pousou na árvore sem mexer; dono: essa tarefa e, na falta dela, a retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 9.0, revisão: `privacy-guardian` (1ª), 06/12/2026) Decidir se `correcao_discursiva.reaberta` e `correcao_discursiva.descartada` entram na lista fechada do arquivo do titular (D85, `acoes-por-alvo.ts`): hoje a Tech Spec §7 a fechou sem elas, e a 10.0 não tratou da decisão (só usa a ação como fixture da guarda); o aluno ver no arquivo dele que a correção foi reaberta ou descartada fica sem teste. Quem decide é o `privacy-guardian`, com o `conformidade-reviewer`; entrando, a prova é um caso novo em `apps/api/test/arquivo-do-titular.int.test.ts` (dono: a retro da discursiva-e-redacao, que leva a decisão; se ela decidir que entram, a tarefa que a implementar)
- [ ] (discursiva-e-redacao, encontro 10.0 × 9.0, revisão: `test-engineer` (1ª), 06/12/2026) Sentinela ponta a ponta (`sentinela.int.test.ts`) passando pela reabertura e pela rejeição do lote substituto, e caso de `governanca.int.test.ts` com o substituto criado pela rota de reabertura (hoje é semeado por SQL): hoje nenhum teste cruza a reabertura da 9.0 com a fronteira da 10.0 (dono: a tarefa que mexer em `correcao_discursiva` e, na falta dela, a retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, encontro 10.0 × 9.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) Caso de reabertura e rejeição numa atividade só de redação (lote de `total = 0`), conferindo que segue fora da memória do Tutor e da conta de "gerado pela IA" da governança (dono: o mesmo do item acima)
- [ ] (discursiva-e-redacao, 9.0, revisão: `infra-guardian` (1ª), 06/12/2026) Histograma de duração da reabertura por escola, como o do `gabarito.service.ts`; hoje só o `http.server.request.duration` por rota mede (dono: a próxima tarefa que mexa em métrica da correção)
- [ ] (discursiva-e-redacao, 9.0, revisão: `infra-guardian` (1ª), 06/12/2026) Auditoria do descarte em `insert` em lote, em vez de uma linha por vez no laço de `descartarDiscursivasPendentes`; o número de linhas tem teto (as versões reabertas de uma aplicação) (dono: retro da discursiva-e-redacao)
- [ ] (discursiva-e-redacao, 9.0, revisão: `revisor-geral` (2ª), 06/12/2026) Os padrões `'select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%'` de `rever-correcao.int.test.ts` copiam a ordem de `colunasDoLote` e dependem do corte do texto da consulta: trocar por `pg_locks` ou por uma constante ao lado de `colunasDoLote` (dono: a próxima tarefa que mexa em `colunasDoLote` ou em `esperarNaTrava`)

## Da discursiva-e-redacao, tarefa 14.0 (a tela Aprovar), fora dela

- [ ] (discursiva-e-redacao, 14.0, revisão: `tenancy-guardian` e `privacy-guardian` (1ª), 06/12/2026) Uma trava para outro chamador de `CorrecaoRepository.pendentesPorAplicacao` não passar ids arbitrários: um teste de guarda, ou prender a conta ao `comVinculoConfirmadoDoProfessor` dentro do repository. Hoje há um chamador só (`EntregaService.list`), e o docblock avisa. Dono: a tarefa que ganhar um segundo chamador.
- [ ] (discursiva-e-redacao, 14.0, revisão: `privacy-guardian` e `frontend-reviewer` (1ª), 06/12/2026) Uma leitura sem `texto` para a lista de "Rever correção" (a rota da 13.0 traz o texto da turma inteira só para ler o nome e a situação; regra 80, item 8; `gcTime: 0`). Muda contrato e arquivo fora dos previstos. Dono: quando a lista medir pesada.
- [ ] (discursiva-e-redacao, 14.0, revisão: `privacy-guardian`, `frontend-reviewer` e `conformidade-reviewer` (1ª), 06/12/2026) A vitrine passar a semear um lote com discursiva e um de redação (`total = 0`), para fotografar o diálogo, "Rever correção" e a redação a 360 px. Dono: a 15.0 ou a próxima tarefa que toque `tools/vitrine/`; o Validador fotografa cada requisito com tela no fim da spec.
- [ ] (discursiva-e-redacao, 14.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) A suspensão de "Correção de objetiva" trava também a aprovação de um lote só de redação (`PORQUE_DA_SUSPENSAO`, `Aprovar.tsx`). Muda comportamento e regra de produto. Dono: Arquiteto, via Orquestrador (D60).
- [ ] (discursiva-e-redacao, 14.0, revisão: `revisor-geral` (1ª), 06/12/2026) A fala da lista de entregas (`falaDaEntrega`) diz "estão corrigidas" na redação rejeitada com discursiva sem correção, e "Nada chega aos alunos antes da sua aprovação" na aprovada. O código segue a Tech Spec §4 ao pé da letra; a correção é do texto da Tech Spec. Dono: Arquiteto, via Orquestrador.
- [ ] (discursiva-e-redacao, 14.0, revisão: `test-engineer` (1ª), 06/12/2026) Pergunta de produto: a regra 50 pede que a tela Aprovar também seja uma página que não rola a 1366 × 768 (o `prd.md:181` só pede isso à tela Corrigir)? O `docs/interface.md` agora diz que ela rola, com a barra presa. Dono: Arquiteto.
- [ ] (discursiva-e-redacao, 14.0, revisão: `infra-guardian` (1ª), 06/12/2026) O `EXPLAIN` de `consultaDasPendentes` (`encerrar-com-discursiva.int.test.ts`) passar a semear correções da própria escola, depois do `analyze`, e a medir os buffers. Com a escola fora da estatística o planejador conta uma linha e escolhe o menor índice que começa na escola (a medida da 14.0, no `entrega.int.test.ts`, mostra 3,9 mil buffers por leitura). Dono: a próxima tarefa que tocar `encerrar-com-discursiva.int.test.ts`.
- [ ] (discursiva-e-redacao, 14.0, revisão: `infra-guardian` (2ª), 06/12/2026) Reescrever a leitura da contagem da lista (`pendentesPorAplicacao`): uma leitura por aplicação pendente, com o `order by` igual ao do índice (`numero` na correção; `aluno_id, numero` na resposta), que escolhe o índice certo com a escola fora da estatística (3 e 32 buffers, contra 24 mil); a mesma mudança vale para `consultaDasPendentes` (`encerrar-com-discursiva.int.test.ts`), que tem o mesmo empate. Junto: o `EXPLAIN` do `entrega.int.test.ts` rodar sem `enable_seqscan = off` e `enable_bitmapscan = off` (ou dizer por que precisa), e as duas leituras em sequência em vez de `Promise.all` (duas conexões do pool por carga, regra 80, item 5). Dono: a próxima tarefa que tocar uma das duas consultas.
- [ ] (discursiva-e-redacao, 14.0, revisão: `revisor-geral` (2ª), 06/12/2026) `techspec.md` §4 diz que as respostas já corrigidas são lidas "pelo `(escola, aplicação)`": dizer "por índice que começa na escola"; e o docblock de `corrigidasDasAplicacoes` perder os números de medição (já estão no `14_task.md` e no teste). Dono: Arquiteto (texto da Tech Spec), junto da reescrita da leitura acima.
- [ ] (discursiva-e-redacao, 14.0, revisão: `tenancy-guardian` (2ª), 06/12/2026) Um caso funcional para a cláusula `escolaId` de `corrigidasDasAplicacoes`: `session_replication_role = replica`, semeando uma correção de outra escola com o mesmo `atividade_aplicada_id`; hoje só o `EXPLAIN` a prende. Dono: a tarefa que reescrever a leitura.
- [ ] (discursiva-e-redacao, 14.0, revisão: `tenancy-guardian` (2ª) e `privacy-guardian` (1ª e 2ª), 06/12/2026) O docblock de `pendentesPorAplicacao` dizer que o conjunto de `alunoId` montado em memória nunca sai nem é logado, junto da trava do segundo chamador. Dono: a tarefa que ganhar um segundo chamador.
- [ ] (discursiva-e-redacao, 14.0, revisão: `frontend-reviewer` (2ª), 06/12/2026) `docs/interface.md:1390`, a linha R10 ("a tela de trabalho não rola a página"): citar a exceção de Aprovar, se o Arquiteto responder "rola" à pergunta da regra 50 em Aprovar (item acima). Dono: Arquiteto.
- [x] (discursiva-e-redacao, 15.0, revisão: Implementador, 06/12/2026) `detalheDaSituacao` (`apps/web/src/areas/aluno/atividades.ts:114`) diz "Abra para ver os seus acertos por habilidade." também na redação aprovada (`total = 0`), que não tem acerto nem habilidade: dizer "Abra para ler a devolutiva da professora." quando a atividade é só de discursiva. Falta a atividade da lista dizer se tem objetiva (`MinhaAtividade` não traz). Dono: Implementador, numa correção. **Feito** na correção `tasks/correcoes/2026-12-06-situacao-da-redacao-no-aluno.md`: `questoes` já conta só as objetivas, então não precisou de campo novo; o texto é "Abra para ver a correção de quem dá a aula.", sem prometer devolutiva (ela é opcional).
- [ ] (discursiva-e-redacao, 15.0, revisão: `infra-guardian` e `revisor-geral` (1ª), 06/12/2026) `Atividade` calcular uma vez se a lista rola (`useMediaQuery(MEDIA_LG)`) e passar ao `ResultadoDaDiscursiva`; trocar `rolaPorDentro` e `mista` por um estado só. Não muda comportamento. Dono: a próxima tarefa que tocar `Atividade.tsx` ou `ResultadoDaDiscursiva.tsx`.
- [ ] (discursiva-e-redacao, 15.0, revisão: `privacy-guardian` (1ª), 06/12/2026) O e2e conferir também que o cache da tela "Atividades" não guarda o texto do colega. Dono: a próxima tarefa que tocar `atividades.ts`.
- [ ] (discursiva-e-redacao, 15.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) A auditoria e o dossiê dizerem que o lote da redação (`correcao_de_objetiva`) não teve saída de IA sobre o texto do aluno (vem da 8.0 e da 14.0). Dono: a tarefa que mexer na auditoria ou no dossiê (D61).
- [ ] (discursiva-e-redacao, 15.0, revisão: `conformidade-reviewer` (1ª), 06/12/2026) `VOCABULARIO_DE_NOTA` está repetido em `ResultadoDaDiscursiva.test.tsx` e em `e2e/support/professor/scenario.ts`: uma constante compartilhada entre `apps/web` e `e2e/support` é arquivo novo e contrato entre pacotes. Dono: a tarefa que ampliar a lista de novo.
- [ ] (discursiva-e-redacao, 15.0, revisão: `conformidade-reviewer` (2ª), 06/12/2026) Quando a tabela `Nota` existir, o comentário do caso 4 de `e2e/professor-discursiva.spec.ts` ("A nota nem tem tabela ainda") fica velho: o caso passa a conferir que não há nota para a redação. Dono: a tarefa que criar a tabela de nota.
- [ ] (discursiva-e-redacao, correção 2026-12-06-situacao-da-redacao-no-aluno, revisão: `privacy-guardian`, `frontend-reviewer`, `test-engineer` e `revisor-geral` (1ª), 06/12/2026) Na lista do aluno, a atividade só de discursiva ou de redação mostra "<disciplina> · 0 questões" (`resumoDaAtividade`, `apps/web/src/areas/aluno/atividades.ts`), e em andamento diz "Você respondeu 0 de 0. Dá para continuar de onde parou." (`detalheDaSituacao`): `questoes` conta só as objetivas. O "0 de 0" já existia antes. Dono: Implementador, numa correção própria.
- [ ] (discursiva-e-redacao, correção 2026-12-06-situacao-da-redacao-no-aluno, revisão: `privacy-guardian`, `frontend-reviewer`, `conformidade-reviewer` e `revisor-geral` (1ª), 06/12/2026) A vitrine (`tools/vitrine/`) não semeia atividade só de discursiva ou de redação aprovada: nenhuma foto mostra o texto da lista do aluno para ela. Dono: a tarefa que tocar `tools/vitrine/`; o Validador fotografa cada requisito com tela no fim da spec.
