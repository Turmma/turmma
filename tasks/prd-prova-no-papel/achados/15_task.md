# Achados das revisões — `tasks/prd-prova-no-papel/15_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 22:57:30 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. Entra só `questoes` em `GET …/papel/folhas`, que é o número de linhas da folha, um inteiro de 1 a `MAXIMO_DE_LINHAS_DA_FOLHA`, sem pessoa. A tela usa o nome do aluno e o código da folha, os dois já presentes na lista da 3.0/12.0, e só para o professor da turma. A imagem da folha tem a linha 60 de `docs/lgpd.md`, que já prevê o caso da galeria e o aviso fixo. O texto desse aviso está na tela e confere com o documento.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok.
- A tela abre só pelo id da aplicação. A lista vem do servidor, com o escopo do token. O código lido do QR só é aceito se tiver o formato certo e estiver nessa lista (`leitura-de-folhas.ts:127-130`). Fora dela, a folha não chega à API e aparece "Esta folha não é desta prova.".
- A geometria vem de `questoes` dado pela API, não do endereço. Isso fecha o `?questoes=` editado.
- Na foto da escola vazia (`vazia--professora--professor-ler-folhas-…--computador.png`), a professora de outra escola recebe a mesma frase genérica de erro ("Não foi possível carregar a turma. Tente de novo."). A tela não diz se o id existe. O texto sai de `LeituraDeFolhas.tsx:383` e `leitura-de-folhas.ts:20`.
- A junção nova com `artefato` (`folhas.repository.ts:96`) leva escola e ano da aplicação, depois do `#aplicacaoNoAlcance`.

**Logs:** limpos. Não há `console`, logger nem envio de erro nos arquivos novos.

**Auditoria:** presente onde a regra exige. A 15.0 não cria ação auditável nova: o `PUT …/leituras/:codigo` é da 5.0, que já audita a troca (`prova_papel.leitura_substituida`). A tela só manda `substituir: false`.

**Envio externo:** nenhum.
- Sobem só o código (na rota) e `{ marcas, substituir }` (`api.ts`, `leitura-de-folhas.ts:167`). O e2e confere as chaves do corpo de cada `PUT`.
- A imagem vai ao worker como `Blob` ou `ImageBitmap` e nunca vira URL de objeto. O bitmap é fechado em `LeituraDeFolhas.tsx:51`.
- A fila e as linhas ficam só na memória. O e2e varre `localStorage`, `sessionStorage` e IndexedDB, com a API em 503 segurando uma linha "Não enviada".
- Trocar de sessão (`aoTrocarDeSessao`) ou sair da tela encerra a leitura: a fila para, os mapas são limpos e as linhas somem. A pessoa seguinte na mesma aba não herda nada.

**Seed/fixture:** sintético. Os nomes são "Ana Souza", "Bia Lima" e "Caio Rocha", e as fotos são geradas por semente (`e2e/support/professor/folhas.ts`). O `encerrarVinculoDoAlunoNoBanco` só mexe no banco do e2e.

**Pergunta de fechamento:** o código responde. A imagem nunca sai do navegador. O que entra no sistema é a resposta com `origem` e autor (5.0), que vai ao arquivo do titular, e a troca fica na auditoria. Não há envio a terceiros.

**Fotos:**
- O painel (`professora--professor-turmas-…--computador.png`) mostra só contagens agregadas ("0 lidas · 1 faltam").
- A tela de leitura (`professora--professor-ler-folhas-…--computador.png`) mostra as contagens locais e o aviso da galeria. Não aparece nome nem imagem.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Confirmar que a limpeza do QueryClient ao sair ou trocar de sessão também tira `folhasQueryOptions` (nomes e códigos da lista) da memória. É o mesmo cuidado que a tela já toma com a fila. Uma linha de teste do recomeço que olhe o cache deixaria isso escrito.
2. A linha 60 de `docs/lgpd.md` fala em "pelo recorte na tela" para a conferência, que é da 16.0. Vale a 16.0 rever o texto quando o recorte existir, para o documento não descrever o que ainda não está no código.
3. As linhas "Lida: <nome>" ficam em `aria-live="polite"`. É o esperado para o professor da turma, mas fica registrado: em projeção de sala, a lista mostra nomes. Pode valer uma frase de orientação no `docs/interface.md` 1.9.

Arquivos auditados:
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
- apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
- apps/web/src/areas/professor/prova-no-papel/api.ts
- apps/api/src/atividade/prova-no-papel/folhas.repository.ts
- packages/shared/src/atividade/prova-no-papel.ts
- e2e/professor-leitura-de-folhas.spec.ts
- e2e/support/professor/folhas.ts

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-11-29 22:58:00 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: sim (6 fotos lidas: painel com "Ler folhas" e "Ler folhas" no computador e no celular, escola cheia e escola vazia). A escola vazia caiu no estado de erro da lista, não num vazio de verdade. "Rolam a 1366 × 768" é nenhuma. Não vi "Lida: <nome>", "Não enviada", "Confira" nem o diálogo de confirmar o fim. Esses estados eu li só pelo código e pelos testes, e as fotos não os mostram.
Estados: faltando o carregamento e o erro do leitor (bloqueante abaixo). A lista da turma tem carregando e erro (`LeituraDeFolhas.tsx:382-383`). A tela sem nenhuma folha lida mostra as contagens e o botão, o que serve como convite.
Acessibilidade: ok pelo código.
- A lista de folhas tem `aria-live="polite"` e `aria-label`.
- As contagens usam `role="status"`.
- O vídeo tem rótulo.
- O erro da lista usa `role="alert"`.
- O botão "Escolher fotos" é acionável por teclado, e o campo de arquivo escondido tem `aria-describedby` apontando para o aviso.
- O e2e checa `seriousViolations` e o foco visível.
Chromebook fraco: ok no essencial.
- A imagem nunca sobe: só código e marcas.
- A leitura roda em Web Worker, uma foto ou quadro por vez, com bitmap fechado e prazo de 15 s.
- O leitor vem por `import()` num chunk próprio, com teto de 40 kB no `.size-limit.json`.
- O e2e roda no projeto `chromebook` com CPU 4× mais lenta.
Celular: ok.
- Nas fotos de 360 px não há rolagem horizontal nem texto cortado.
- "Escolher fotos", "Terminar a leitura" e "Sair" medem 44 px (`min-h-11`) e quebram de linha sem esconder a ação.
- Nada depende de hover.
- Sem câmera, o seletor de fotos funciona também no computador, então nada exige o celular.
Ação oficial protegida: não se aplica. A tela não aprova nota, e a folha com dúvida não sobe (`marcasDaLeitura` devolve `undefined`).

Bloqueantes:
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:111-123` e `:245`. O carregamento do leitor por `import()` não tem tratamento de falha nem estado de espera.
  - **Erro.** O `.then` não tem `.catch`. Se o chunk `leitor-folha-*` não baixar (rede de escola, que é o caso de referência), ou se o `new Worker(...)` lançar, `pronto` fica `false` para sempre. O professor vê "Escolher fotos" desligado e sem explicação, e a câmera ligada sem ler nada. Ainda há uma rejeição não tratada. Isso viola a regra 50, itens 5 e 8/12: o erro precisa dizer o que fazer.
  - **Carregando.** Enquanto o chunk baixa, o botão está desligado sem texto. Numa rede lenta isso dura segundos e a tela parece quebrada.
  - **Correção exigida.**
    - `.catch` em `useLeitor`, expondo um estado `falhou`.
    - Mensagem como "Não foi possível preparar a leitura. Tente de novo." com botão "Tentar de novo" que reabre o leitor.
    - Enquanto `!pronto`, texto visível ("Preparando a leitura…") no lugar do botão mudo.
    - Teste em `LeituraDeFolhas.test.tsx` com `import()` ou `openLeitorDeFolha` rejeitando. Hoje não existe nenhum.

Recomendações:
- `LeituraDeFolhas.tsx:307-311`. "Terminar a leitura" só pede confirmação com folha em conferência ou "não enviada". Se o professor termina enquanto há folha `enviando` ou na fila, ou enquanto as fotos ainda estão sendo lidas (`lendo`), `leitura.encerrar()` descarta o resto sem aviso. O painel mostra depois "faltam", então dá para recuperar, mas conte `enviando` e `lendo` como pendência, ou desligue "Terminar a leitura" até a fila esvaziar.
- `LeituraDeFolhas.tsx:264`. "Sair" encerra a sessão sem confirmar, mesmo com folha em conferência ou "não enviada", e o "Terminar" confirma. A D59 pede que sair não seja mais difícil que entrar, então decida e documente isso no `docs/interface.md`. O mínimo é o aviso do navegador cobrir também a saída pela sessão.
- A lista de folhas não é virtualizada. Ela é limitada pela turma (cerca de 40 linhas), então não bloqueia, mas vale registrar.
- Com a câmera ligada e nenhuma folha lida, a tela não diz o que fazer (por exemplo "Aponte a câmera para o código da folha"). Hoje só aparecem as contagens zeradas.
- As fotos de carregando e erro não existem na vitrine, e a foto "vazia" mostra o erro da lista. Isso confere com o código; o estado vazio de verdade é a lista sem linhas, ao abrir.

Arquivos relevantes (absolutos):
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx`
- `.processo/vitrine/professora--professor-ler-folhas-01a22a2a-8423-7517-b49c-7c0f85e04f8d--computador.png`
- `.processo/vitrine/professora--professor-ler-folhas-01a22a2a-8423-7517-b49c-7c0f85e04f8d--celular.png`

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 22:58:01 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta tarefa. A consulta nova junta `atividade_aplicada` com `artefato`, e as duas já têm `escolaId` e `anoLetivoId`.

Queries verificadas:
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` (`aplicacao`): o escopo continua em `#aplicacaoNoAlcance`. Ele usa `requireEscolaId()` e `requireAnoEmCurso()` do contexto, `modo = 'papel_foto'` e o vínculo confirmado do professor na turma e na disciplina. A junção com `artefato` amarra escola, ano e id ao da aplicação já escopada, no mesmo padrão de `prova()`. Nenhum parâmetro do cliente decide escola ou ano.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`: só acrescenta `questoes` à resposta. O 404 do inexistente não mudou.
- `apps/web/src/areas/professor/prova-no-papel/api.ts` (`readFolha`): o `PUT …/papel/leituras/:codigo` leva só o id da aplicação, o código e as marcas, sem `escolaId`. A rota é da 5.0, e a busca no servidor (`folhaDoCodigoTravada`) usa a escola e o ano do contexto.
- A tela nova monta a geometria com `questoes` da lista que a API devolveu, e não com o endereço. Nada da prova vai a `localStorage`, `sessionStorage` ou IndexedDB.
- `e2e/support/atividade-db.ts` e `e2e/support/seed.ts`: são só ajudantes de teste, e o cliente da API usa o token da professora.

Teste de isolamento: presente e efetivo.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:190` chama `aplicacao(idA)` três vezes fora do contexto da escola A (escola B com o ano dela, ano da B com a escola A, escola B com o ano da A) e espera `undefined`. Se o termo de escola ou o de ano saísse de `#aplicacaoNoAlcance`, o teste quebraria.
- `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts:360` cobre o código de uma folha da escola B usado com o token da escola A: resposta 404 igual à do inexistente.
- O caso novo em `folhas.int.test.ts:117` prova a junção pelo `artefato.id`, por mutação. Ele não é teste de isolamento.
- A foto da escola vazia confirma que a tela não revela que o dado existe: a professora de outra escola recebe o mesmo erro genérico ("Não foi possível carregar a turma. Tente de novo."). Os ids são UUID. A tarefa não tem `@Unscoped()` nem consulta da camada rede.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:94`: se o `conteudo` de um artefato vier sem `questoes`, o `jsonb_array_length` devolve `null`. Aí o `folhasResponseSchema.parse` falha e a rota responde 500 em vez de um erro tipado. Isso não vaza nada entre escolas, mas vale um `coalesce` ou uma guarda explícita no service.
- A justificativa de deixar o par escola e ano da junção sem bloco de mutação (`15_task.md`, seção "Mutações") se sustenta porque `artefato.id` é UUID único. Ainda assim, um caso com um artefato da escola B apontado por uma aplicação da A, gravado por SQL, tornaria esses dois termos observáveis. É cobertura extra, não bloqueia.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 22:58:22 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

**Por que cada item passou:**
- **Rate limit:** o `PUT …/papel/leituras/:codigo` passa pela guarda global `RateLimitGuard`, que limita pelo usuário e pela escola do token. O IP só conta em rota pública. A fila do cliente respeita o `429`: espera e tenta de novo.
- **Concorrência:** no máximo 4 envios por vez em cada aba. A espera entre tentativas começa em 10 s, dobra até 60 s e varia ±20%, para a sala inteira não voltar junta. A mesma folha não entra duas vezes na fila, porque a chave é o código lido. O envio que estoura o prazo (20 s no cliente) é repetido com as mesmas marcas, e o servidor responde `repetida` sem gravar de novo (`prova-no-papel.service.ts:151`). O fim da leitura e a troca de pessoa descartam o que estava no ar.
- **Índice:** o join novo em `folhas.repository.ts` lê o artefato pela chave primária, uma linha por aplicação, no mesmo padrão de `atividade-aplicada.repository.ts:155`. A lista continua limitada por `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`.
- **Prova:** nada vai ao armazenamento do navegador, e a imagem nunca sobe nem vira URL de objeto. A gravação idempotente vem da 5.0. A folha recusada só reenvia com a página aberta, e o aviso ao fechar e a confirmação ao terminar cobrem a perda.
- **Testes:** rodei `fila-de-envio.test.ts`, `leitura-de-folhas.test.ts` e o teste do schema em `packages/shared`, e os 72 casos passaram. Eles cobrem o teto de 4 envios, os intervalos com semente fixa, o recuo no `503`, no `429`, na rede caída e no prazo estourado, e o fim que não deixa envio sair depois. Nenhum chama provedor pago. Não rodei o e2e.

**Recomendações (não bloqueiam):**
1. `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts:109-125`: o recuo ignora o `Retry-After` do `429`, que já chega no `ApiError` por `esperaDaResposta`. Esperar o maior dos dois tempos evita bater de novo antes de a janela do limite reabrir.
2. Mesmo arquivo, `:134-135`: uma folha relida com marcas diferentes enquanto aguarda nova tentativa sai na hora e zera a contagem de falhas, mesmo com a API em `503`. Hoje isso é limitado pela ação da pessoa e pelo rate limit, mas vale manter o tempo que faltava quando a última falha foi do tipo que passa sozinho.
3. `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:42-53` e `:150`: quando o leitor estoura o prazo de 15 s, o quadro seguinte da câmera sai 250 ms depois para o mesmo worker. Se o worker travou, os quadros se acumulam na fila dele, um a cada 15 s. Recriar o worker depois de um estouro fecha essa porta.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 22:58:26 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta tarefa. A tela grava só leituras, pelo `PUT …/papel/leituras/:codigo`, que já vem da tarefa 5.0. Esse caminho grava em `folhaResposta`, `tentativaAtividade` e `respostaAtividade`, e não em `Nota`. As marcas saem com `conferida: false` (`apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:88`), e a folha com dúvida não vira corpo do `PUT` (`leitura-de-folhas.ts:87`). A nota continua dependendo do lote aprovado pelo professor (D33 e D56). Os auxiliares de e2e (`e2e/support/seed.ts`, `e2e/support/atividade-db.ts`, `e2e/support/professor/folhas.ts`) não escrevem nota. Todos com autor humano? sim, porque nenhum escreve.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nesta tarefa não há saída de IA: a leitura da folha é visão computacional no navegador, sem IA (D83 e D89). O backend só passa a devolver `questoes` em `GET /papel/folhas`, um número inteiro tirado do artefato, que não é saída de modelo.
Supervisão do tutor: ok. A tarefa não toca o Tutor.
Autonomia declarada e visível: sim. Não entra agente novo, e a leitura não é um agente.

**O que a foto mostra**
- `.processo/vitrine/professora--professor-ler-folhas-…--computador.png` e `--celular.png`: aparecem só as contagens "0 lidas · 0 em conferência · 0 não enviadas", "Sem câmera…", os três botões e o aviso da galeria. Não há nota, letra lida, acerto nem conceito. As linhas mostram só "Lida: <nome>" ou o que fazer (`leitura-de-folhas.ts:60-75`, `LeituraDeFolhas.tsx:190-204`), e a letra lida nunca chega à tela. Isso cumpre a recomendação (2) da 14.0 do lado da tela.
- Sair não é mais difícil que entrar (D59): "Terminar a leitura" e "Sair" ficam sempre à vista, com o mesmo tamanho de "Escolher fotos" (`LeituraDeFolhas.tsx:261-266`). A confirmação só aparece quando há pendência, e "Continuar lendo" vem antes (`LeituraDeFolhas.tsx:276-291`, `:304`, `:319`). "Sair" nunca pede confirmação.
- Supervisão não vira vigilância: a câmera é a do professor, nada mede o aluno, e a imagem não vira URL de objeto nem fica guardada (`LeituraDeFolhas.tsx:30`).
- `vazia--…` (as duas): mostram só o estado de erro, sem conteúdo da outra escola.

Bloqueantes: nenhum

Recomendações:
1. `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:56` e `:58`. Aparece em `.processo/vitrine/professora--professor-turmas-01a22a29-…--computador.png`. Na aplicação `papel_foto`, o painel diz "Os alunos estão respondendo… e o Assistente corrige". A prova no papel é lida sem IA (D83) e corrigida pela leitura do professor mais o lote aprovado. Atribuir a correção ao Assistente diz à professora, e depois ao dossiê, que uma IA corrigiu o papel. É o oposto de esconder IA, mas é rótulo inexato. O texto é anterior a esta tarefa e não está no diff, por isso não bloqueia. Sugiro uma frase própria para `modo === 'papel_foto'` na 16.0, ou pela fila do Orquestrador.
2. A frase "Os alunos estão respondendo" na mesma linha também não serve ao papel. Vale corrigir junto com o item 1.
3. `docs/regulacao.md` não mudou e não precisava mudar. Fica o registro de que a próxima tarefa que mostrar as duas leituras do `409` (16.0) passa por esta auditoria: a letra lida só aparece ali, e só para o professor.

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-29 23:00:02 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em §9 "Leitura" ("sair com conferência pendente confirma"), porque o "Voltar" sai sem confirmar (bloqueante 2)
Portão local: carimbo válido

Bloqueantes:

1. **Um `ERRO_INTERNO` no envio faz a folha se perder sem aviso.** Arquivo `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:196` e `:212-216`.
   - **O que acontece:** a fila trata `ERRO_INTERNO` (e todo código fora de `CODIGOS_QUE_PASSAM_SOZINHOS`) como `recusada`. A linha mostra então "Não foi possível salvar. Tente de novo em instantes.". Só que tentar de novo não faz nada: ao reler a mesma folha com as mesmas marcas, `assinaturas.get(codigo) === assinatura` dá `return`, e nenhum `PUT` sai.
   - **Por que também some da contagem:** `contagens()` não conta `recusada` como lida, nem em conferência, nem não enviada. Por isso `pendencias` fica falso. "Terminar a leitura" sai sem perguntar e o `beforeunload` não avisa.
   - **Resultado:** a folha some em silêncio, e a tela pediu uma ação que ela mesma ignora. O teste `leitura-de-folhas.test.ts › a recusa que não passa sozinha` só confere o texto e não pega isso.
   - **Correção exigida:**
     - no desfecho `recusada`, apagar a assinatura daquela folha, para a releitura mandar o `PUT` de novo;
     - contar `recusada` como pendência (em `naoEnviadas` ou numa contagem própria), para o "Terminar" e o aviso ao fechar dispararem;
     - incluir um caso de unidade: "a folha recusada, lida de novo com as mesmas marcas, manda um novo PUT e conta como pendente".

2. **O "Voltar" sai com folha em conferência sem confirmar.** Arquivo `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:367-379`.
   - **O que acontece:** o `Link` "Voltar" chama `history.back()` direto. Não confere `pendencias` e não abre `ConfirmarOFim`. Como a navegação fica dentro da aplicação, o `beforeunload` também não dispara. A folha em conferência ou "Não enviada" se perde.
   - **Onde isso diverge:** a subtarefa 15.3, a `techspec.md` §9 e o `docs/interface.md` 1.9 dizem que sair com conferência pendente confirma. Hoje só "Terminar a leitura" cumpre isso. O teste `LeituraDeFolhas.test.tsx › "Voltar" volta pelo histórico` roda sem pendência e não pega o caso.
   - **Correção exigida, uma das duas:**
     - o "Voltar" passa pela mesma regra (com pendência, abre `ConfirmarOFim`; sem pendência, volta), com um caso de unidade e o passo no e2e `a folha com dúvida não sai`;
     - ou o Arquiteto registra na `techspec.md` §9 e no `docs/interface.md` 1.9 que só "Terminar" confirma. Decidir isso calado na tarefa não vale.

Recomendações:
- **"Sair" também encerra a sessão com pendência e sem confirmar.** O e2e do recomeço faz isso de propósito, mas a decisão não está escrita. Registre no `docs/interface.md` 1.9 que "Sair" não confirma, por causa da D59. É o mesmo ponto que o frontend-reviewer levantou.
- **A 15.0 editou o `docs/interface.md`, que pelo `tasks.md:141` ela só devia conferir.** A divergência está registrada (linha 124 da tabela). Ainda assim, faltam no `cenarios.md` §5, linha "Leitura", os textos novos:
  - "Terminar a leitura?";
  - "As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo.";
  - "Continuar lendo";
  - "Foto <n>: …";
  - "Esta folha já foi lida com outras marcas." na linha.
  Vale o Arquiteto alinhar.
- **Um comentário do teste não bate com o código.** O `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts:46` diz que "a tela de leitura não abre" na prova encerrada. Ela abre: `LeituraDeFolhas` não olha o estado da prova, e o `PUT` devolve "Esta folha não é desta prova.". Corrija o comentário ou faça a tela olhar o estado.
- **A câmera pode ficar ligada depois que a aba se esconde.** Em `useCamera` (`LeituraDeFolhas.tsx:92-95`), se a aba esconde e volta rápido, duas chamadas `open()` correm juntas com `corrente === undefined`. O primeiro fluxo é sobrescrito e as trilhas dele nunca param. Uma guarda de "abrindo" resolve.
- **O `import()` do leitor não trata falha nem espera.** Concordo com o bloqueante do frontend-reviewer sobre o `.then` sem `.catch` em `useLeitor` (`LeituraDeFolhas.tsx:111-123`). O dono do veredito sobre isso é ele.

Arquivos citados:
- apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
- tasks/prd-prova-no-papel/techspec.md
- tasks/prd-prova-no-papel/cenarios.md

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 23:00:19 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** três fotos dão "Lida: <nome>"; o PUT leva só `marcas` e `substituir`; nada da prova fica no navegador.
- **Bordas:** duas "Ana Souza"; aluno transferido depois da aplicação; folha reimpressa (o código antigo já não é desta prova); folha com dúvida; foto que não abriu; câmera negada ou ausente; a mesma folha lida de novo; resposta atrasada.
- **Carga:** API em 503 ou 429 com recuo de 10, 20, 40, 60, 60 s e variação de ±20%; nunca mais de 4 PUT no ar; leitor que não responde estoura o prazo.
- **Permissão:** a professora da escola vazia vê o erro da lista.
- **Isolamento:** o código da escola B com o token da A.
- **Recomeço:** segunda pessoa na mesma aba.

**Cobertos:**
- As 31 linhas da tabela têm teste citado pelo nome, e os três arquivos de unidade passam (83 casos).
- O limite de 4 é testado com envios de verdade pendentes ao mesmo tempo.
- O isolamento do PUT está na 5.0 (`leituras.int.test.ts:360`, `prova-no-papel-isolamento.int.test.ts:255`, `:284`). O `questoes` novo vem da aplicação já no alcance.
- O e2e roda nos projetos `chromebook` e `celular`.
- Não há `.skip` nem provedor pago: o leitor é falso na unidade e real no e2e, sobre fotos geradas.

**Bloqueantes:**

1. **O "recomeço: segunda pessoa na mesma aba" passaria mesmo sem a regra.**
   - Onde: `e2e/professor-leitura-de-folhas.spec.ts:261-275`.
   - O que está errado: depois do "Sair", a sessão fica `anonima`, e o `authedRequest` lança antes do fetch (`apps/web/src/api/sessao.ts:522`). Então nenhum PUT sai em 120 s mesmo que se tirem `aoTrocarDeSessao(() => nova.encerrar())` e o `nova.encerrar()` da limpeza (`apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:340-344`). O caso não chega à cláusula.
   - O que falta: ninguém entra como segunda pessoa, e "linhas e fila da anterior somem" não é conferido.
   - Correção exigida:
     - No e2e: depois do "Sair", entrar com uma segunda pessoa na mesma aba, com a rota em 503 ainda contando. Andar o relógio 120 s e conferir que continua 1 PUT e que nenhuma linha da anterior aparece.
     - Ou na unidade (`LeituraDeFolhas.test.tsx`): com a sessão ativa no falso, deixar uma folha "Não enviada", disparar a troca de sessão (e, num caso à parte, desmontar a tela), avançar o relógio falso e conferir zero PUT novo em `rede.chamadas`.
     - Nos dois casos, declarar os blocos de mutação dessas duas linhas.

2. **A variação de ±20% na fila não tem teste que a prove.**
   - Onde: `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts:71` (`sortear = Math.random`) e `:124` (`esperaDoRecuo(falhas, sortear)`).
   - O que está errado: todo teste da fila e da leitura injeta `sortear: () => 0.5`. Trocar o padrão por `() => 0.5`, ou chamar `esperaDoRecuo(falhas, () => 0.5)`, deixa tudo verde. O caso "duas sementes dão intervalos diferentes" (`fila-de-envio.test.ts:82`) só testa a função pura, e o `cenarios.md` exige que "sem variação" seja pego.
   - Correção exigida:
     - Um caso com `createFilaDeEnvio` e duas sementes, conferindo `agendados[0].esperaMs` diferentes.
     - Um caso sem `sortear`, com `vi.spyOn(Math, 'random')` devolvendo 0, esperando 8.000 ms.
     - Os blocos de mutação das duas linhas.

**Recomendações:**
- A linha "câmera negada" diz "permissão negada no Playwright", mas o e2e cobre a câmera ausente (`spec:114`). A negação de verdade só está na unidade (`LeituraDeFolhas.test.tsx:154`).
- O e2e mede 44 px em "Escolher fotos" e "Terminar a leitura" (`spec:141-142`), não em "Sair", embora a tabela diga "os três botões".
- `registrosDoNavegador` (`spec:98`) lê só os nomes dos bancos do IndexedDB, não o conteúdo.
- O "recomeço: lista recarregada depois de reimprimir" reimprime antes de abrir a tela, então é uma primeira carga. A atualização de `alunosAgora` numa releitura com a tela aberta (`LeituraDeFolhas.tsx:333-335`) fica sem teste.
- A justificativa sem bloco do `!parada` (`15_task.md:139`) está errada: o relógio do recuo também chama `bombear`, e `leitura-de-folhas.test.ts:394` chama a função cancelada e pegaria a remoção. Corrigir o texto ou declarar o bloco.
- `leitura-de-folhas.test.ts:170-188` monta duas leituras e a primeira quase não serve; dá para simplificar para uma só.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 00:05:30 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada, sobre o diff `ae5ed725..9d73d08`. A árvore atual é igual ao instantâneo auditado: os 8 arquivos novos (ainda não rastreados pelo git) batem byte a byte com o `9d73d08`.

Campos pessoais tocados: nenhum campo novo. A tela de leitura continua mostrando o nome do aluno da folha ("Lida: <nome>"), que vem da lista de folhas, um DTO que já existia e foi aprovado na 1ª rodada. O backend só mudou num comentário de `folhas.int.test.ts:129`.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O backend não mudou nesta rodada. A foto da escola vazia (`vazia--professora--professor-ler-folhas-…--computador.png` e `--celular.png`) mostra o teste de trocar o id: a professora de outra escola, ao abrir a prova da escola cheia, recebe só "Não foi possível carregar a turma. Tente de novo.". É o mesmo texto de qualquer falha de rede (`LeituraDeFolhas.tsx`, `ErroDaLista`). A tela não mostra nome, contagem nem sinal de que a prova existe, e o leitor não abre.

Logs: limpos. Não há `console` nem `logger` em `LeituraDeFolhas.tsx`, `leitura-de-folhas.ts` ou `fila-de-envio.ts`.

Auditoria: não exigida no diff. A gravação da leitura e a auditoria da troca são da 5.0 e não mudaram.

Envio externo: nenhum. A folha recusada e lida de novo (`leitura-de-folhas.ts:198-200`) manda outro PUT à própria API, autenticado e com as mesmas marcas. Não há IA nem terceiro.

Seed/fixture: sintético. As fotos mostram "Colégio sintético da vitrine cheia", "Professora Sintética Helena" e "lista sintética". Os testes usam "Ana Souza" e "Dora Alves", inventados.

Quatro pontos do diff reforçam a regra 20:
- **Troca de sessão.** O teste novo prova que a pessoa seguinte na mesma aba não herda as linhas e que nenhum PUT da anterior sai depois, mesmo passados 120 s (`LeituraDeFolhas.test.tsx`, "a sessão que troca apaga as linhas e a fila"). A mutação `aoTrocarDeSessao(() => undefined)` está registrada.
- **Tela que sai.** Ao sair, a lista de folhas, com nomes e códigos, deixa a memória da aplicação (`getQueryCache().getAll()` fica vazio), e nada é enviado depois ("a tela que sai com a folha…").
- **IndexedDB no e2e.** A checagem do e2e (`e2e/professor-leitura-de-folhas.spec.ts:640-665`) agora lê o conteúdo de cada banco do IndexedDB, não só o nome. Fica mais forte a prova de que nada da prova fica no aparelho (D89).
- **Câmera pedida duas vezes.** Se a aba esconde e volta enquanto a câmera ainda está sendo pedida, a tela não abre um segundo fluxo (`LeituraDeFolhas.tsx:78-80`). Isso evita trilhas de câmera que nunca param.

Bloqueantes: nenhum.

Recomendações:
1. O recomeço por troca de sessão agora só tem prova de unidade; o e2e cobre o "Sair". Se um dia houver troca de conta de verdade no e2e (sair e entrar com outra pessoa na mesma aba), vale um caso que afirme que a lista da anterior não aparece. É cobertura extra.
2. A frase nova em `docs/interface.md` 1.9 ("A lista mostra o nome dos alunos: em projeção de sala, a professora confere o que está na tela antes de projetar") pode virar também uma linha de risco em `docs/lgpd.md` ou na AIA da prova no papel, ao lado do aviso da galeria (N20). O cuidado fica com a escola, que é a controladora.
3. Fora da minha regra e já anotado no `TODO.md` pelo conformidade-reviewer: o painel na foto `professora--professor-turmas-…--computador.png` diz "e o Assistente corrige" numa prova no papel, que é lida sem IA (D83).

Arquivos citados:
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
- apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
- e2e/professor-leitura-de-folhas.spec.ts
- docs/interface.md

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-30 00:05:35 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma nova nesta rodada. O diff entre `ae5ed725` e `9d73d08` não traz migration nem mudança de schema.

Queries verificadas: nenhuma mudou. Em `apps/api` e `packages`, o diff só altera um comentário em `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts:129`. `folhas.repository.ts` e `prova-no-papel.service.ts` ficaram como na 1ª rodada aprovada. A parte web (`LeituraDeFolhas.tsx`, `leitura-de-folhas.ts`, `fila-de-envio.ts`) não manda `escolaId` em lugar nenhum: continua chamando só por `atividadeAplicadaId`, e o escopo fica no servidor, tirado do token.

Teste de isolamento: presente e efetivo. É o da 1ª rodada, sem mudança. Nesta rodada a professora da escola vazia abriu `/professor/ler-folhas/<id da escola cheia>` e as fotos (`vazia--...--computador.png` e `--celular.png`) mostram só o erro genérico "Não foi possível carregar a turma. Tente de novo.". Não aparece nome, contagem nem nada que confirme que a prova existe. Além disso, a lista de folhas (nomes e códigos) sai do cache quando a tela fecha (`LeituraDeFolhas.test.tsx › a tela que sai com a folha`), o que reduz o que sobra no navegador compartilhado.

Correções exigidas na rodada anterior: nenhuma.

Bloqueantes: nenhum.

Recomendações:
- O comentário novo em `folhas.int.test.ts:129` diz que, com a prova encerrada, a tela de leitura abre mesmo assim e a leitura enviada volta "Esta folha não é desta prova.". Isso não vaza nada entre escolas, mas é o mesmo texto da folha de outra prova, então a professora não fica sabendo que a prova está encerrada. É questão de texto de tela para o Arquiteto, não de isolamento.
- As duas recomendações da 1ª rodada continuam no `TODO.md`: o `coalesce` no `jsonb_array_length` e o caso por SQL com o artefato da escola B apontado por uma aplicação da escola A. Ficam para a retro.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 00:05:54 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. Desde a rodada 1, nada mudou em `apps/api` nem em `packages`; o único arquivo do servidor no diff é `folhas.int.test.ts`, e só num comentário. Quando a professora lê de novo uma folha recusada, a tela manda outro `PUT` para `/leituras/<codigo>`. Essa rota é a mesma da 5.0, que grava a leitura com origem e autor, e a 1ª rodada já a tinha conferido. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A leitura da folha é feita sem IA (D83), e o diff não aprova, reprova nem encaminha aluno.

Aprovação registrada: ok. O diff não traz nenhuma saída de IA nova que chegue ao aluno.

Supervisão do tutor: ok. O diff não toca o tutor. O painel da foto do computador mostra "o Tutor fica pausado para a turma durante a prova".

Autonomia declarada e visível: sim. O diff não mexe em governança nem em agente.

O resto da regra 70 nesta rodada:
- **D59 (sair nunca é mais difícil que entrar):** "Voltar" e "Terminar a leitura" passam pela mesma regra: só perguntam se há folha pendente, e a confirmação oferece "Continuar lendo". "Sair" não pergunta. Isso está escrito no `docs/interface.md` 1.9 e coberto pelos testes de unidade e pelo e2e. Nas fotos da tela de leitura, no computador e no celular, "Sair" está à vista ao lado de "Escolher fotos" e "Terminar a leitura", e o e2e mede os 44 px dele.
- **D55 (nada de nota em discursiva e redação):** as fotos não mostram nota, conceito nem sugestão de nota. A tela mostra só contagens locais ("0 lidas · 0 em conferência · 0 não enviadas") e o aviso da galeria.
- **Supervisão não é vigilância:** os estados novos ("Preparando a leitura…", leitor que não abre) não medem nada sobre aluno nem sobre professor.
- **Escola vazia:** nas duas fotos aparece só o estado de erro ("Não foi possível carregar a turma."), sem nenhum dado da outra escola.

Bloqueantes: nenhum.

Recomendações:
- O painel da prova no papel ainda diz "e o Assistente corrige" (foto `professora--professor-turmas-01a22a68-af14-7ea6-a966-4f3e146a94b5--computador.png`), vindo de `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:56` e `:58`. Para a prova no papel, que é lida sem IA (D83), o texto atribui à IA um trabalho que ela não faz. O texto vem da 12.0 e não está no diff da 15.0. A recomendação já foi registrada no `TODO.md` com aviso ao Arquiteto, que deve tratá-la antes do pouso da spec.
- Seria bom um teste de unidade do `docs/interface.md` 1.9 que prove que o "Sair" não abre a confirmação mesmo com folha pendente. Hoje a regra está só escrita, e uma mudança futura poderia fazer o "Sair" perguntar, o que contraria a D59.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-30 00:05:58 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Tela vista: sim (6 fotos: o painel "Ler folhas" e a tela de leitura, a 1366 px e a 360 px, na escola cheia; a tela de leitura também na vazia). A vazia mostra o estado de erro da lista, como o prompt avisou. Não foram fotografados "Preparando a leitura…" nem o leitor que falha. Esses dois eu conferi pelo código e pelos testes.

Estados: ok.
- Carregando a lista: `LoadingState` "Carregando a turma…".
- Erro da lista: "Não foi possível carregar a turma. Tente de novo." com "Tentar de novo" (visto na foto da vazia).
- Carregando o leitor: `AvisoDoLeitor` mostra "Preparando a leitura…" enquanto `!pronto` (`LeituraDeFolhas.tsx:333-348`).
- Erro do leitor: `useLeitor` ganhou `.catch` e o estado `falhou` (`LeituraDeFolhas.tsx:121-134`). Aparece o `role="alert"` "Não foi possível preparar a leitura. Tente de novo." com "Tentar de novo" de 44 px. `retry` zera `falhou` e incrementa `tentativa`, e o efeito reabre o leitor.
- Com dado: "Lida: <nome>", "Confira n questões", "Não enviada, tentando de novo" e "Esta folha não é desta prova.".
- Vazio: a lista parte de "0 lidas · 0 em conferência · 0 não enviadas" mais a ação "Escolher fotos". É convite, não desculpa.

A correção exigida na rodada anterior foi feita: `.catch`, mensagem com a ação, texto de espera e teste.
- O teste está em `LeituraDeFolhas.test.tsx:530-544`. Ele faz `openLeitorDeFolha` lançar, confere o alerta, o botão desligado e o "Preparando a leitura…" sumindo, e depois clica "Tentar de novo" e confere que o leitor abriu duas vezes.
- Há dois mutantes registrados em `15_task.md`, para `setFalhou` e `setTentativa`.
- O teste cobre o caminho do `new Worker` que lança. O `import()` rejeitando cai no mesmo `.catch`, mas não tem caso próprio (recomendação abaixo).

Acessibilidade:
- O erro é `role="alert"`. A espera e a câmera são `role="status"`. As linhas de folha estão em `aria-live="polite"`.
- O aviso da galeria descreve o campo por `aria-describedby`.
- Foco visível e `seriousViolations` ficam no e2e. O diálogo de fim é `alertdialog`, com "Continuar lendo" antes de "Terminar a leitura".
- Nas fotos, o texto sutil tem contraste legível e o erro usa a família `erro` da paleta.

Chromebook fraco: ok.
- O leitor é o chunk `leitor-folha-*`, carregado só com a tela, e a foto é lida no navegador sem guardar imagem (D89).
- O e2e roda no projeto `chromebook` com CPU 4× mais lenta.
- A lista de folhas é do tamanho da turma, sem virtualização. Não vi isso como bloqueante.

Celular: ok.
- Nas duas fotos a 360 px não há rolagem horizontal e não há corte.
- Os três botões e o "Voltar" têm `min-h-11`, e o e2e agora também mede o "Sair" a 44 px.
- Nada depende de hover. A câmera cai em "Sem câmera. Escolha as fotos das folhas." e a leitura não exige celular (o computador usa o seletor de arquivos).
- O painel da atividade, no celular, mostra a página sem rolagem horizontal. A parte "Prova no papel" fica abaixo da dobra do corpo rolável do painel, o que é esperado.
- A lista `Rolam a 1366 × 768` está vazia, então nenhuma tela passa da janela.

Ação oficial protegida: sim.
- A leitura não cria nota.
- "Terminar a leitura" e agora também o "Voltar" do alto, com folha em conferência ou não enviada (`recusada` entra na contagem), passam por `ConfirmDialog` com o resumo "Em conferência" e "Não enviadas".
- "Sair" não pergunta, de propósito, por D59. Isso está dito em `docs/interface.md` 1.9.

Bloqueantes: nenhum.

Recomendações:
- Num `import()` que falha, o Chrome pode guardar a falha por endereço. Então "Tentar de novo" pode não recuperar a rede ruim sem recarregar a página (`LeituraDeFolhas.tsx:121-131`). Vale testar com throttling e, se for o caso, oferecer "Recarregar a página" como segunda saída. A tela já diz o que fazer e nada fica mudo, por isso não bloqueia.
- Falta um caso de unidade com `import('./leitor/abrir-leitor')` rejeitando. Hoje só o `openLeitorDeFolha` lançando está coberto. O `.catch` é o mesmo, mas esse é o cenário real da rede de escola.
- A vitrine não alcança "Preparando a leitura…" nem o estado de falha. Na validação, vale ver os dois com a rede limitada.
- Os itens que a Mesa pôs no `TODO.md` seguem como recomendação, sem mudar o veredito. Entre eles estão a dica "Aponte a câmera…" com a câmera ligada e nenhuma folha lida, e o texto da `papel_foto` no painel, que ainda diz "o Assistente corrige" (`AtividadesDaTurma.tsx:56`, fora do diff).

Arquivos principais:
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx`

## infra-guardian · 2ª rodada · REPROVADO · 2026-11-30 00:06:35 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: fila (a fila de envio do cliente; a API não mudou nesta rodada)
Rate limit: ok (o limite global por `sub` e por `esc` já cobre o `PUT …/papel/leituras/:codigo`)
Fila e prioridade: problema
Concorrência: protegida
Índice e paginação: ok (nenhuma query nova nesta rodada)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo no servidor)

Bloqueantes:

1. `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:199`

   **O que está errado.** `const repetida = assinaturas.get(codigo) === assinatura && doEnvio !== 'recusada'` manda de novo a folha recusada a cada leitura igual, e não só quando a professora escolhe a foto outra vez.

   - Com a câmera ligada, `useQuadrosDaCamera` (`LeituraDeFolhas.tsx:165`, um quadro a cada `ESPERA_ENTRE_QUADROS_MS = 250`) chama `leitura.receber` sem parar com a mesma folha diante da lente.
   - O ciclo é este: a resposta é `recusada` (500 `ERRO_INTERNO`, `NAO_ENCONTRADO` da aplicação que saiu do alcance, 400), o próximo quadro passa pela guarda e entra outro `PUT`. Ele volta `recusada` e o quadro seguinte reenvia. São cerca de 2 envios por segundo, sem recuo e sem teto de tentativas.
   - No incidente, cada professora lendo vira uma fonte de rajada contra a API e o Postgres, porque o `SessaoGuard` consulta o banco em toda requisição. É a tempestade que o recuo da `techspec.md` §5.4 existe para evitar.
   - O único freio é o limite por usuário (`LIMITE_REQ_USUARIO_MIN=120`, ou seja 2 por segundo). A câmera esgota esse limite sozinha, e o resto da sessão da professora passa a levar `429`.
   - O teste novo (`leitura-de-folhas.test.ts:258`, "a folha recusada") chama `receber` sem `foto`, que é o caminho da câmera. Ele consagra o laço em vez de prová-lo ausente.

   **Correção exigida.**
   - A folha recusada só volta à fila por ato explícito: a leitura de uma foto escolhida (`foto !== undefined`) ou um "Tentar de novo" na linha.
   - O quadro de câmera repetido da folha recusada não envia nada. Se a câmera também precisar reenviar, que seja uma vez por reaparição, com o mesmo recuo da fila (10 s dobrando até 60 s, ±20%).
   - Teste de unidade: a folha recusada recebida N vezes pelo caminho da câmera gera um `PUT` só. Pelo caminho da foto, gera um `PUT` novo.
   - Ajustar a linha "folha recusada lida de novo" da tabela de `15_task.md` e o texto da `docs/interface.md` 1.9 ("lida de novo manda o envio outra vez") para dizer por qual caminho a folha recusada é reenviada.

Recomendações:
- `LeituraDeFolhas.tsx`, no `useLeitor`: o "Tentar de novo" repete `import('./leitor/abrir-leitor')` com a mesma URL. Navegadores que guardam o `import()` que falhou devolvem a mesma rejeição. Se o e2e mostrar isso, o reenvio precisa de outro caminho (por exemplo, recarregar a página).
- A contagem de `recusada` como "não enviada" (`leitura-de-folhas.ts:219`) está certa para o fim da leitura. Depois da correção acima, a frase do diálogo de fim deveria dizer como reenviar a folha recusada (pela foto), já que a câmera não reenvia mais.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 00:07:28 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As duas correções da 1ª rodada foram feitas.

1. **Folha recusada que se perdia sem aviso.** Corrigida em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts`.
   - Na linha 199, `repetida` deixa de valer quando o envio da folha está `recusada`. A folha lida de novo com as mesmas marcas volta para a fila. `fila-de-envio.ts:133` só barra `esperando` e `enviando`, então o `PUT` sai.
   - Na linha 219, a `recusada` entra em `naoEnviadas`. Com isso `pendencias` fica verdadeiro, e o "Terminar" e o aviso ao fechar a aba passam a disparar.
   - O caso pedido existe em `leitura-de-folhas.test.ts › a folha recusada`. Ele relê a folha, confere o segundo `PUT` e a contagem `naoEnviadas: 1`. As duas mutações estão registradas.

2. **"Voltar" que saía sem confirmar.** Corrigido em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`.
   - `useSaidaDaLeitura` virou a regra única de saída. `DaLeitura` passa `pedirParaSair` tanto ao `Voltar` quanto ao "Terminar a leitura".
   - O caso de unidade novo é `com uma folha em conferência, "Voltar" pergunta antes`. O e2e ganhou o passo em `a folha com dúvida não sai`.
   - O `docs/interface.md` 1.9 registra o comportamento.
   - Antes de a lista carregar, o "Voltar" volta direto, como esperado, e há um caso para isso.

Nas fotos, a tela de leitura no computador e a 360 px e o erro da lista na escola vazia mostram os textos do `cenarios.md` §5 e de `docs/interface.md` 1.9. Não aparece nada fora do que a tarefa pede.

Recomendações:
- **Estados e decisões que só estão no `docs/interface.md` 1.9.** "Preparando a leitura…", "Não foi possível preparar a leitura. Tente de novo." com "Tentar de novo", e o "Sair não pergunta (D59)" não estão na tabela "Divergências resolvidas nesta tarefa" de `15_task.md`. Também faltam no `cenarios.md` §5, linha "Leitura", e na `techspec.md` §9, onde "sair com conferência pendente confirma" continua ambíguo entre sair da leitura e sair da sessão.
  - O caminho escolhido está certo: a regra 70, item 4b, proíbe que sair seja mais difícil que entrar.
  - Falta registrar na tabela de divergências e levar ao Arquiteto junto com a pendência do `cenarios.md` da 1ª rodada.
- **Folhas "Enviando" ainda saem sem confirmar.** Pelo "Voltar" ou pelo "Terminar", a folha que ainda espera vaga na fila (até 4 no ar, a quinta em diante fica `esperando` e mostra "Enviando: <nome>") é descartada por `fila.stop()` sem pergunta, porque `pendencias` só conta conferência e não enviadas.
  - Já está no `TODO.md` como recomendação do frontend-reviewer, com dono Arquiteto.
  - Dou mais peso a ela: é a mesma classe de perda silenciosa da correção 1, e a regra 80, item 6, diz que resposta de prova nunca se perde.
- **Tela em branco por um instante.** Em `LeituraDeFolhas.tsx`, `ComALeitura` devolve `null` enquanto a leitura nasce no efeito. Entre a lista chegar e a leitura existir, não há `Page` nem "Voltar". É imperceptível na prática, mas um `LoadingState` dentro da mesma moldura evitaria o salto.

## test-engineer · 2ª rodada · REPROVADO · 2026-11-30 00:09:07 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Correção 1 (recomeço): a troca de sessão e a tela que sai não deixam a pessoa anterior mandar nenhum PUT, e as linhas dela somem. Cada caso com o seu bloco de mutação.
- Correção 2 (variação de ±20% na fila): duas sementes dão intervalos diferentes por `createFilaDeEnvio`. Sem semente, o sorteio é o `Math.random`. Cada caso com o seu bloco.
- O que mudou nesta rodada:
  - o leitor que não abre, com "Tentar de novo";
  - a câmera pedida duas vezes;
  - o "Voltar" com a mesma regra do "Terminar a leitura", com a lista carregando e com a leitura aberta, com e sem histórico;
  - a folha recusada que é lida de novo e conta como pendente;
  - o relógio do recuo que dispara depois de parar.

Cobertos:
- **Correção 1, feita.** `LeituraDeFolhas.test.tsx` › "a sessão que troca apaga as linhas e a fila" dispara os ouvintes reais com a sessão ainda ativa (o primeiro PUT sai, `puts(rede)` = 1). Então a mutação `aoTrocarDeSessao(() => undefined)` deixa a fila recuar e reenviar dentro dos 120 s do relógio falso, e o caso chega à cláusula. As asserções sobre a lista vazia e as contagens zeradas conferem que as linhas somem. "a tela que sai com a folha 'Não enviada'" pega o `void nova` e confere que o cache esvazia. O e2e do "Sair" agora diz só o que de fato prova.
- **Correção 2, feita.** "a fila sorteia a variação" espera `[8_400, 11_600]` e cai com `esperaDoRecuo(falhas, () => 0.5)`. "sem semente injetada" usa `vi.spyOn(Math, 'random')` com 0 e 1, espera `[8_000, 12_000]` e cai com `sortear = () => 0.5`. Os dois blocos estão declarados.
- O leitor que falha ao abrir tem cinco blocos: `setFalhou`, `setTentativa`, o texto de preparo, `if (falhou)` e `pronto`.
- A câmera pedida duas vezes tem bloco em `if (abrindo)`. O `abrindo = false` do `finally` é pego pelo caso "quando volta a câmera é pedida de novo".
- A folha recusada tem dois blocos, em `repetida` e em `naoEnviadas`.
- O `!parada` do laço agora tem bloco, e o caso que o prova é novo.
- O "Voltar" com folha pendente tem blocos em `pedirParaSair` e em `preventDefault`, e foi acrescentado ao e2e.
- `mutacoes.ts --faltando` não lista nenhuma linha sem bloco.
- `npx vitest run apps/web/src/areas/professor/prova-no-papel/` passou: 21 arquivos, 238 testes.
- Sem `.skip`, sem provedor de IA. O único mock é do `aoTrocarDeSessao`, que repassa ao real e não esconde a regra.

Bloqueantes:
1. **"Voltar" sem histórico: nenhum teste confere que ele vai às turmas, e agora é só o `navegar('/turmas')` que leva a pessoa para fora.**
   - Onde: `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:515-526` e `:563-575`. O código é `LeituraDeFolhas.tsx`, no `else navegar('/turmas')` de `terminar` (em `useSaidaDaLeitura`) e na ternária do `Voltar` do estado carregando.
   - O que está errado:
     - Nesta rodada o `onClick` passou a chamar `preventDefault()` sempre. O link não segue mais o `to="/turmas"` sozinho, e quem abriu a leitura como primeira página (aba nova, link no celular) só sai pelo `navegar`.
     - Os dois casos têm no nome "segue o link da área" e "sem histórico vai às turmas", mas com `length = 1` só conferem que o `back` não foi chamado.
     - Trocar `navegar('/turmas')` por `undefined` em qualquer das duas linhas deixa tudo verde, e o "Voltar" fica mudo.
     - O e2e não pega isso: em `e2e/professor-leitura-de-folhas.spec.ts:235` sempre há histórico.
   - Correção exigida:
     - Nos dois casos, depois do clique com `length = 1`, conferir o destino: `expect(window.location.pathname).toBe('/turmas')`, ou o caminho que o roteador do `renderScreen` resolve.
     - Num deles, com a leitura aberta, conferir que `leitor.encerrar` foi chamado.
     - Declarar os blocos de mutação das duas linhas. Para a primeira: `-if (window.history.length > 1) window.history.back()` / `+...`, com o `else navegar('/turmas')` trocado por `else undefined` (ou `void 0`). Para a segunda: a ternária com o `navegar('/turmas')` trocado por `undefined`.

Recomendações:
- O nome de `leitura-de-folhas.test.ts` › "a folha recusada" diz que "a leitura não termina sem perguntar". O caso confere só as contagens. A pergunta da tela vem dessas contagens, mas um caso de tela com a API em erro não recuperável (e não 503) fecharia a cadeia.
- A linha "recomeço: quem sai pelo 'Sair'" (e2e) poderia dizer na tabela que a cláusula é provada pelos dois casos de unidade. O e2e não chega a ela, porque a sessão anônima já barra o PUT.
- A linha "variação do recuo na fila" da tabela cita só "sem semente injetada". Vale citar também "a fila sorteia a variação", que é o caso das duas sementes.

Arquivos relevantes:
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
- apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts
- tasks/prd-prova-no-papel/15_task.md

## privacy-guardian · 3ª rodada · APROVADO · 2026-11-30 00:45:27 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Esta rodada revisou só o diff desde a 2ª (`9d73d08f..2d4baacc`). Os três arquivos de código da tela no checkout são idênticos aos de `2d4baacc`.

Campos pessoais tocados: nenhum campo novo. O diff só muda o comportamento da folha recusada no navegador e o texto da linha dela. A linha continua mostrando o nome do aluno da folha, para a professora da turma, como já estava aprovado em `docs/interface.md` 1.9.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhuma migration, campo ou DTO mudou.

Autorização por objeto: ok. Nenhuma rota nem repository mudou. Nas fotos da escola vazia (`vazia--professora--professor-ler-folhas-01a22a8d-...--computador.png` e `--celular.png`), a leitura de outra escola mostra só "Não foi possível carregar a turma. Tente de novo.". Não aparece nome, contagem nem nada que confirme que a prova existe.

Logs: limpos. O diff não acrescenta log.

Auditoria: presente. O diff não cria ação auditável nova: o envio da leitura continua no mesmo PUT, com a auditoria da 5.0.

Envio externo: nenhum. O leitor roda no navegador, sem IA (D83 e D89), e nada vai a provedor.

Seed/fixture: sintético. O diff não mexe em seed. Os testes usam "Ana Souza" de fixture, e as fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena 24d69435" e "Turma 2ºB 24d69435".

Bloqueantes: nenhum.

O que conferi no diff:
- **A câmera não reenvia a folha recusada:** `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:199` faz `if (doEnvio === 'recusada' && foto === undefined) return`. Só a foto escolhida de novo volta a enviar a folha, então a câmera parada diante dela não gera um PUT a cada quadro. Não há efeito sobre dado pessoal, e a folha recusada continua contando como não enviada. Os dois casos novos de `leitura-de-folhas.test.ts` provam isso, e os blocos de mutação estão registrados.
- **O texto novo `TEXTO_DA_FOLHA_RECUSADA`** (`leitura-de-folhas.ts:22`) não traz dado nem detalhe do erro. Ele usa o nome da linha, que já era exibido antes.
- **"Voltar" sem histórico** (`LeituraDeFolhas.test.tsx`, caso "vai às turmas e encerra a leitura") agora confere que a página vai para `/turmas` e que "Lida: Ana Souza" some. Isso também prova que a lista com nomes não fica na tela depois da saída, o que ajuda a regra 20.
- **Fotos:** no computador e no celular, a tela "Ler folhas" mostra só as contagens agregadas e o aviso da galeria (AIA, N20). O painel "Prova no papel" mostra "0 lidas · 1 faltam", também sem nome. Nenhuma foto mostra dado de aluno fora do que o DTO promete.
- **Pergunta de fechamento:** nada que o diff mudou altera a resposta. Não há armazenamento novo nem destino externo novo. A leitura enviada segue registrada com origem e autor (5.0), e o arquivo do titular a alcança como antes.

Recomendações:
- O e2e com troca de conta de verdade (2ª rodada) já está no `TODO.md`. Continua como cobertura extra.
- A frase sobre projeção de sala em `docs/interface.md` 1.9 pode virar uma linha de risco em `docs/lgpd.md` ou na AIA da prova no papel, ao lado do N20. Está com o Arquiteto, pelo Orquestrador, como registrado em "Recomendações sem aplicar".

Arquivos relevantes:
- apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
- apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
- docs/interface.md
- tasks/prd-prova-no-papel/techspec.md

## frontend-reviewer · 3ª rodada · APROVADO · 2026-11-30 00:45:40 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO
Tela vista: sim (6 fotos lidas, 1366 e 360 px: o painel "Ler folhas" na escola cheia, a tela de leitura na cheia e na vazia). Não foram fotografados o estado "Lida", a folha recusada com o texto novo, a conferência, o diálogo de fim e a falha do leitor. Para esses conferi o código e os testes citados no diff.
Estados: ok.
- Carregando: "Preparando a leitura…".
- Vazio: "Sem câmera. Escolha as fotos das folhas." convida a agir e não se desculpa, e o seletor de fotos fica à vista.
- Erro: nas fotos, "Não foi possível carregar a turma. Tente de novo.", com "Tentar de novo". Pelo código, a falha do leitor diz "Não foi possível preparar a leitura. Tente de novo."; a folha recusada diz "Não foi possível salvar. Escolha a foto desta folha de novo."
- Com dado: lista de folhas e contagens "<n> lidas · <n> em conferência · <n> não enviadas".

Acessibilidade: o foco e o rótulo estão como na rodada anterior, e o diff não os altera. O contraste das fotos é bom: texto escuro sobre branco e laranja da paleta nos botões. "Voltar" é link com sublinhado.

Chromebook fraco: sem mudança de risco. A correção desta rodada reduz a carga:
- `leitura-de-folhas.ts:198`: o quadro da câmera não reenvia mais a folha recusada. Antes, a câmera parada diante dela gerava um PUT a cada ~250 ms, sem recuo (regra 80).
- O e2e no projeto `chromebook` (CPU 4× mais lenta) segue na tabela de testes da tarefa.

Celular: ok.
- Em 360 px não há rolagem horizontal; os botões "Escolher fotos", "Terminar a leitura" e "Sair" quebram em duas linhas sem esconder nenhuma ação.
- Os botões têm cerca de 44 px de altura, e o aviso da galeria quebra sem cortar.
- O painel da prova no papel tem "Imprimir cadernos" e "Ler folhas" visíveis.
- Nada depende de hover.
- Nenhum fluxo exige o celular.

Ação oficial protegida: sim. Esta tela não aprova nota nem publica nada oficial.
- "Terminar a leitura" e o "Voltar" com folha pendente pedem confirmação antes.
- "Sair" não pergunta, de propósito (D59).
- A recusada conta como não enviada, então não passa por lida.

Bloqueantes: nenhum.
- Conferi as correções da rodada em `leitura-de-folhas.ts:198-200`. O `return` antecipado vale só para `recusada` sem foto. Com a foto escolhida de novo o PUT sai, porque a cláusula `repetida` não bloqueia a recusada.
- O texto novo `TEXTO_DA_FOLHA_RECUSADA` diz o que fazer, está em português e bate com `docs/interface.md` 1.9 e `techspec.md` §9.
- Os testes cobrem os dois lados: 5 quadros mais 1 com outras marcas não mandam PUT, e `receber(lida, 1)` manda.
- O "Voltar" sem histórico vai a `navegar('/turmas')` (`LeituraDeFolhas.tsx:404` e `:450`). O caminho é relativo à base da área, como no `Tutor.tsx:34` com `PROFESSOR_ROUTES.turmas`. O teste confere o destino e que a leitura encerra.

Recomendações (nenhuma bloqueia):
- Fotografar na validação a folha recusada com o texto novo, a conferência, o diálogo de fim e a falha do leitor, que a vitrine não alcança.
- A foto do painel da prova no papel mostra "0 lidas · 1 faltam". O singular concorda mal ("1 faltam"), em `PainelNoPapel`. Vale "1 falta".
- Os itens já anotados no `TODO.md` seguem como recomendação: "Recarregar a página" como segunda saída para o `import()` que falha, e a decisão sobre as folhas "Enviando" que saem do "Voltar" sem confirmar (regra 80, item 6).

Arquivos relevantes:
- `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts`
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`
- `docs/interface.md` (1.9)

## infra-guardian · 3ª rodada · APROVADO · 2026-11-30 00:45:49 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO
Caminho quente tocado: fila (a fila de envio do cliente, com PUT da leitura da folha)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok (nada novo no banco nesta rodada)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nada novo no caminho quente da API nesta rodada)
Bloqueantes: nenhum

A correção exigida na 2ª rodada foi feita:
- **A câmera não reenvia mais a folha recusada.** Em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:198`, `if (doEnvio === 'recusada' && foto === undefined) return` sai antes de qualquer envio, com as mesmas marcas ou com outras. O quadro da câmera chama `leitura.receber` sem `foto` (`LeituraDeFolhas.tsx:165`), então a câmera parada diante da folha recusada não manda mais nada.
- **A foto escolhida reenvia, uma vez por foto.** O caminho da foto passa sempre `indice + 1` (`LeituraDeFolhas.tsx:189`). Cada foto escolhida é um ato explícito da professora e gera um envio.
- **Os testes de unidade cobrem os dois caminhos.** Em `leitura-de-folhas.test.ts`, "a câmera não reenvia a folha recusada" manda 6 quadros, um deles com outras marcas, e confere `envios` igual a 1 e a contagem como não enviada. "A foto escolhida de novo" confere um PUT novo. Os blocos de mutação novos tiram a guarda, trocam por `foto === undefined` e trocam por `doEnvio === 'recusada'`, e o teste certo pega cada um.
- **Os textos foram ajustados.** A tabela de `15_task.md` agora tem duas linhas, uma para a câmera e outra para a foto. `docs/interface.md` 1.9 e `techspec.md` §9 dizem que a recusada "só volta pela foto". A linha da folha recusada passou a dizer "Escolha a foto desta folha de novo.".

Não consegui rodar os testes da loja e da tela: o `vitest` não resolveu `@educa/shared`, que não está compilado neste checkout. A conclusão vem da leitura do código e dos testes. O teste da fila (`fila-de-envio.test.ts`) rodou e passou.

Recomendações:
- **A câmera pode pular o recuo de uma folha "Não enviada" (estado `recuando`).** Se o leitor alternar entre duas leituras limpas e diferentes da mesma folha, `receberLida` vê assinatura nova e chama `fila.enfileirar`. O `enfileirar` chama `largarORecuo` e manda o PUT na hora (`fila-de-envio.ts:130-139`). Com a API devolvendo 429 ou `INDISPONIVEL_TENTE_DE_NOVO`, isso fura o recuo de 10 a 60 s. É pouco provável: a marca duvidosa cai em conferência, e o limite de 120 por minuto por usuário segura. Isso não mudou nesta rodada e por isso não bloqueia. Vale aplicar ao `recuando` a mesma regra que a recusada ganhou: a câmera não reenvia, só a foto. Ou então manter o recuo quando a releitura vem da câmera.
- **O recomeço pelo "Sair" ainda não tem prova de ponta a ponta.** A própria tabela de `15_task.md` admite que o e2e desse caso não alcança a regra. A prova está só nos dois casos de unidade do recomeço. O e2e com troca de conta de verdade já está no `TODO.md` e serve para fechar isso também.

## tenancy-guardian · 3ª rodada · APROVADO · 2026-11-30 00:46:11 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff `9d73d08f..2d4baacc` não mexe em migration nem em schema.

Queries verificadas: nenhuma query, repository ou endpoint mudou nesta rodada. `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` e `prova-no-papel.service.ts` estão iguais aos da 2ª rodada, que foi aprovada. O que mudou é só do navegador:
- Em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:198`, a folha recusada só volta a ser enviada quando a professora escolhe a foto de novo.
- A linha da folha recusada ganhou o texto `TEXTO_DA_FOLHA_RECUSADA`.
- O "Voltar" sem histórico leva a `/turmas`.

Nenhuma dessas mudanças manda `escolaId` ao servidor nem decide o escopo no cliente. O `PUT` continua o mesmo, com o escopo vindo do token.

Teste de isolamento: presente e efetivo. É o de `folhas.int.test.ts`, já aprovado na 2ª rodada e sem alteração nesta. A foto da escola vazia (`vazia--professora--professor-ler-folhas-...--computador.png`) mostra a professora de outra escola abrindo o id da escola cheia: a tela diz só "Não foi possível carregar a turma. Tente de novo.". Não aparece nome nem código de folha, e nada confirma que a prova existe.

Bloqueantes: nenhum.

Recomendações: nenhuma nova de isolamento. A da 2ª rodada (com a prova encerrada, a leitura volta "Esta folha não é desta prova.", o mesmo texto da folha de outra prova) é questão de texto de tela, não de isolamento, e já está com o Arquiteto em `tasks/prd-prova-no-papel/15_task.md`, seção "Recomendações sem aplicar".

## revisor-geral · 3ª rodada · APROVADO · 2026-11-30 00:46:28 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada mudou de propósito o que eu tinha exigido na 1ª: a folha recusada lida de novo não reenvia mais o `PUT` sempre. Agora só a foto escolhida de novo reenvia. O quadro da câmera não reenvia, nem com outras marcas. A mudança está certa e eu a aceito. Sem esse corte, a câmera parada diante da folha mandaria um `PUT` a cada 250 ms, sem recuo. Isso viola a regra 80 e pesa mais que o motivo da minha exigência anterior.

- **A correção do `infra-guardian`:** foi feita em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:198`. A condição `if (doEnvio === 'recusada' && foto === undefined) return` vem antes do teste de leitura repetida, então nem marcas diferentes vindas da câmera fazem a folha voltar à fila. Pela foto, a exceção `doEnvio !== 'recusada'` continua liberando o reenvio com as mesmas marcas.
- **O caminho que sobra à professora existe:** o botão "Escolher fotos" está sempre à vista, inclusive com a câmera ligada. Confere nas fotos da tela.
- **Testes:** os dois casos novos de `leitura-de-folhas.test.ts` provam os dois lados. A câmera não reenvia: cinco quadros iguais e um com outra marca, um `PUT` só. A foto reenvia: dois `PUT`. Três mutações quebram a condição de jeitos diferentes, e cada uma tem um teste que a pega.
- **"Voltar" sem histórico:** o caso foi separado e agora confere que o destino é `/turmas` e que a linha "Lida" some. O `afterEach` devolve o endereço a `/`, então um caso não contamina o seguinte.
- **Onde a decisão está escrita:** na `techspec.md` §9, "Leitura" (o Arquiteto, em 30/11), no `docs/interface.md` 1.9 e na tabela de divergências do `15_task.md`. Nenhuma decisão ficou só no documento da tarefa.
- **Texto antigo:** não sobrou `TEXTO_DO_ERRO_AO_SALVAR` na leitura. O import morto saiu, e o `PainelNoPapel` continua usando a constante.
- **Fotos da tela:** nas três fotos que abri (a da leitura no celular, a da escola cheia e a da vazia no computador), a tela nova não mudou o que aparece. A linha da folha recusada não foi fotografada, como a ordem avisa, e fica coberta pelos testes de unidade.

Recomendações:
- O `cenarios.md` §5, linha "Leitura", não tem o texto novo "Não foi possível salvar. Escolha a foto desta folha de novo." nem a regra de que a câmera não reenvia a folha recusada. Isso pode entrar junto com a pendência do `cenarios.md` que já está com o Arquiteto desde a 1ª rodada, pelo Orquestrador.
- O diálogo de fim ("…precisam ser lidas de novo.") não diz que a folha recusada só volta pela foto. A explicação fica só na linha da folha. É texto de tela, decisão do Arquiteto. O `infra-guardian` já apontou isso na 2ª rodada, e o `15_task.md` registra a recusa com o motivo.

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-11-30 00:46:36 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff mexe só no lado da tela da leitura de folhas: quando a folha recusada volta à fila, o texto da linha dela e o destino do "Voltar". O PUT da folha continua gravando a leitura com origem e autor, como fez a 5.0. Nota segue só pela aprovação do lote. Todos os caminhos têm autor humano? sim.

Decisão autônoma sobre aluno: ausente. A leitura de folha não usa IA (D83). A mudança só decide quando a tela manda o PUT de novo: a folha recusada só volta pela foto escolhida, e o quadro da câmera não a reenvia (`apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:198`). Nada aprova, reprova nem encaminha aluno.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. A folha recusada conta como "não enviada", e por isso continua pendente para o "Terminar a leitura" e o "Voltar", que perguntam antes de sair.

Supervisão do tutor: ok. O diff não toca o tutor. O painel fotografado mostra "o Tutor fica pausado para a turma durante a prova", texto que já existia e é coerente com a regra.

Autonomia declarada e visível: sim, sem mudança nesta rodada.

Fotos conferidas, as seis indicadas:
- `.processo/vitrine/professora--professor-turmas-01a22a8d-a2f2-780d-868a-f308b2929220--computador.png` e `--celular.png`: o painel mostra "Prova no papel · 0 lidas · 1 faltam", sem nota, conceito ou sugestão de nota. Na foto do celular o painel está cortado antes da seção "Prova no papel", então ali não aparece nem "Ler folhas".
- `.processo/vitrine/professora--professor-ler-folhas-01a22a8d-a701-7547-b8e3-e5b8212d489f--computador.png` e `--celular.png`: mostram as contagens, "Sem câmera…", "Escolher fotos", "Terminar a leitura" e o aviso da galeria. O "Sair" está à vista nos dois tamanhos e não tem confirmação no caminho (D59, regra 70 item 4b). Não aparece dado de IA nem nota.
- `.processo/vitrine/vazia--professora--professor-ler-folhas-01a22a8d-a701-7547-b8e3-e5b8212d489f--computador.png` e `--celular.png`: mostram o erro da lista, com "Tentar de novo" e "Voltar". Nada da escola cheia aparece.

Supervisão sem vigilância (item 7) e medida do professor (item 8, D45): o diff não cria métrica, indicador nem registro de comportamento. O texto novo, `TEXTO_DA_FOLHA_RECUSADA` ("Não foi possível salvar. Escolha a foto desta folha de novo."), é operacional e não fala do aluno nem do professor.

Bloqueantes: nenhum.

Recomendações:
- Continua aberta a recomendação da 2ª rodada: um teste de unidade provando que o "Sair" não abre a confirmação mesmo com folha pendente (D59). Já está em `TODO.md`.
- O "Voltar" sem histórico vai a `/turmas` (`apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:404` e `:450`). Vale o Validador conferir, fora desta regra, que esse endereço leva mesmo à área do professor. As outras rotas fotografadas estão em `/professor/turmas/…`.

## test-engineer · 3ª rodada · APROVADO · 2026-11-30 00:46:47 · `tasks/prd-prova-no-papel/15_task.md`

VEREDITO: APROVADO

**Cenários exigidos (o que esta rodada muda):**
1. "Voltar" sem histórico, com a leitura aberta: vai a `/turmas` e encerra a leitura.
2. "Voltar" sem histórico, com a lista ainda carregando: vai a `/turmas`.
3. A folha recusada não é reenviada pela câmera. Isso vale para os quadros seguintes com as mesmas marcas e também com marcas diferentes, e ela continua contando como não enviada.
4. A folha recusada volta à fila quando a foto é escolhida de novo, e manda um novo PUT.
5. A linha da folha recusada mostra o texto novo, "Não foi possível salvar. Escolha a foto desta folha de novo."
6. A câmera continua enviando a folha que não foi recusada.

**Cobertos:**
- **Correção exigida 1, feita.** Os testes estão em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx`.
  - O caso das linhas 526-538 ("Voltar" sem histórico vai às turmas e encerra a leitura) agora confere `window.location.pathname === '/turmas'`.
  - O caso das linhas 575-588 (lista carregando) também confere `/turmas`.
  - O `afterEach` (linha 110) volta o endereço para `/` depois de cada caso. Sem isso, o `/turmas` de um caso deixaria o seguinte verde por acaso.
  - O `renderScreen` não tem roteador: só envolve a tela num `QueryClientProvider`. Então, quando a linha "Lida: Ana Souza" some, não é porque a tela saiu. Ela some porque `leitura.encerrar()` chama `publish([])` (`leitura-de-folhas.ts:235-241`). Tirar o `leitura.encerrar()` de `terminar` deixaria esse caso vermelho.
- **Blocos de mutação das duas linhas, declarados.**
  - `else navegar('/turmas')` trocado por `else undefined`.
  - A ternária do estado carregando com `undefined` no lugar do `navegar`.
  - Os dois chegam à cláusula: o endereço fica `/` e a asserção de `/turmas` falha.
- **A folha recusada.** Os testes estão em `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts`.
  - O caso da linha 259 cobre cinco quadros com as mesmas marcas e um com outras. Confere um PUT só, o texto novo e `naoEnviadas: 1`.
  - O caso da linha 271 confere o novo PUT pela foto.
  - Os três blocos novos cobrem os termos da linha `if (doEnvio === 'recusada' && foto === undefined) return`: tirar a linha, deixar só `foto === undefined` e deixar só `doEnvio === 'recusada'`.
  - A mutação que deixa só `foto === undefined` fica vermelha porque o primeiro quadro da câmera não envia. É a prova certa de que o termo `recusada` importa, porque a câmera precisa continuar enviando a folha que não foi recusada.
  - O caso da linha 364 foi atualizado para o texto novo, e o bloco do `principal: ''` acompanhou.
- **A tabela de testes do documento** tem uma linha para cada cenário, com o nome do teste. Os nomes batem com os casos que existem.
- **Rodei os dois arquivos:** 75 de 75 verdes. Não há `.skip`, e não há mock que esconda a regra: o mock fica no Worker e na rede, e a loja e a fila são as de verdade.
- **Nenhum e2e** cita o texto antigo da folha recusada. "Tente de novo em instantes" segue só no painel, onde continua valendo.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Pedi conferir que `leitor.encerrar` foi chamado, mas o caso confere outra coisa. Ele prova que a leitura (a loja) encerra, e não que o Worker fecha. O Worker fecha quando a tela sai, e isso já é provado pelo caso da linha 249. Para que o nome "encerra a leitura" não seja lido como "fecha o Worker", vale um comentário de uma linha no caso, ou desmontar a tela depois do clique e conferir `leitor.encerrar`.
2. Falta um caso de tela, ou de e2e, que mostre a linha recusada com o texto novo e o reenvio pela foto escolhida. Hoje isso só está provado na loja. É cobertura extra, para o `TODO.md`.
