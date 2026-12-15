# Achados das revisões — `tasks/correcoes/2026-12-15-sair-de-eu-cai-em-bem-vindo.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 19:31:33 · `tasks/correcoes/2026-12-15-sair-de-eu-cai-em-bem-vindo.md`

**VEREDITO: APROVADO**

A tarefa só muda testes e2e. O ajudante `sairPelaLinhaDeEu` saiu de `tamanho-da-letra.spec.ts` para `e2e/support/casca.ts`, e há um caso novo em `e2e/minha-turma.spec.ts`. Esse caso prende `GET /v1/tutor/memoria` com `route.fallback()`. Ele não lê o corpo, não grava e não loga nada. Nenhum arquivo de `apps/`, `packages/`, migration, DTO, rota ou log foi tocado.

Fotos (`.processo/vitrine/aluno--aluno-eu--{computador,celular}.png` e `vazia--aluno--aluno-eu--{computador,celular}.png`):
- Só aparecem dados do próprio aluno logado, na tela dele: nome e identificador sintéticos ("Aluno Sintético Caio", "9b610981"), turma, escola sintética, e em "Como estou indo" as listas corrigidas com as habilidades da BNCC para rever.
- Não aparece dado de outro aluno, contato, conversa do tutor nem nota de colega.
- O diff não muda a tela. As fotos só confirmam que a tela que o teste percorre continua a mesma.

Campos pessoais tocados: nenhum.
Fora da tabela de dados do `docs/lgpd.md`: nada.
Autorização por objeto: ok. Não há rota nem repository novo. O teste usa o aluno da própria sessão.
Logs: limpos. Nenhum log no código alterado, e a interceptação não registra o corpo da resposta.
Auditoria: não se aplica. O diff não tem leitura de coordenação ou rede, exportação, nota, permissão nem aprovação de saída de IA.
Envio externo: nenhum. Nada sai para provedor de IA, e o `/v1/tutor/memoria` só é segurado e depois liberado para o backend local do teste.
Seed/fixture: sintético. O `criarAlunoComMatricula` (`e2e/support/seed.ts:180-191`) gera escola, nome (`Aluno sintético <uuid>`), matrícula e senha sintéticos. As fotos mostram "Colégio sintético da vitrine cheia/vazia" e "Aluno Sintético …".

Pergunta de fechamento: a tarefa não muda o que o sistema guarda nem para onde envia, então continua valendo o que já existe (`arquivo-do-titular`, `ExecucaoAgente`).

Bloqueantes: nenhum.

Recomendações:
- A causa de produto continua aberta: as linhas da conta descem quando "Como estou indo" carrega, e numa rede lenta o toque cai no vizinho. Já está no `TODO.md` com dono. Não é questão de LGPD, mas um toque errado leva o aluno a "Rever a introdução", e não a "Privacidade". Vale garantir que o conserto da tela não desça "Privacidade" para outro lugar, porque esse é o caminho do titular aos próprios direitos.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 19:31:38 · `tasks/correcoes/2026-12-15-sair-de-eu-cai-em-bem-vindo.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- A causa do erro continua na tela, e esta correção só ajusta o teste. Quando a resposta de `/v1/tutor/memoria` chega, "Como estou indo" cresce e empurra para baixo as linhas da conta em `/aluno/eu`. Às 10h, com sessenta turmas atrás do mesmo IP, a rede da escola fica mais lenta, a resposta chega mais tarde e a janela em que isso acontece aumenta. Um aluno de verdade que toca em "Sair" pode acabar em "Rever a introdução". O item já está no `TODO.md` com dono (Joaquim). Proponho que tenha prioridade na fatia do piloto, porque é um defeito de uso sob carga e não só uma instabilidade da esteira.
- A mesma corrida pode acontecer em `e2e/aluno-introducao.spec.ts:237`, onde o teste toca em "Rever a introdução" sem esperar "Como estou indo" carregar. A tarefa já registra isso, e vale levar para o mesmo item do `TODO.md`.
- No caso novo, a rota interceptada segue para a API real pelo `fallback()`. Na leitura do diff não há chamada a provedor pago. Vale confirmar uma vez que `GET /v1/tutor/memoria` só lê do banco e nunca aciona o gateway de IA.

A mudança só mexe em teste e2e:
- `e2e/support/casca.ts`
- `e2e/minha-turma.spec.ts`
- `e2e/tamanho-da-letra.spec.ts`

Não há alteração em `apps/`, `packages/core/`, `infra/`, migration, fila, gateway de IA nem rate limit.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-15 19:31:42 · `tasks/correcoes/2026-12-15-sair-de-eu-cai-em-bem-vindo.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas: `/aluno/eu` no computador e no celular, escola cheia e vazia). A tarefa só mexe em arquivos de `e2e/` e nenhuma tela mudou. Fiz a leitura das fotos para conferir o que a correção protege.
Estados: ok. Eu mostra "Carregando…", o vazio ("Nada corrigido ainda", que diz o próximo passo), o erro (alerta, coberto pelo segundo caso do bloco) e o estado com dado. Nada disso mudou.
Acessibilidade: sem mudança. Os botões continuam localizados por papel e nome ("Sair", "Carregando").
Chromebook fraco: sem impacto no produto. A causa de fundo é real para quem usa rede lenta: as linhas da conta descem quando "Como estou indo" chega. Isso já está no `TODO.md`, com dono, e a correção diz que não resolve esse ponto. A rede lenta e o computador fraco são o caso em que o toque pode cair no vizinho. Fica como recomendação.
Celular: as fotos a 360 px não têm rolagem horizontal, e as linhas de Eu têm 66 px de altura (acima de 44 px). O caso novo roda nos dois projetos, `celular` e `chromebook`, e o teste mede a altura do "Sair" contra o limite de 44 px. Na foto vazia do celular o "Sair" aparece parcialmente atrás da barra inferior. É efeito da captura de página inteira, porque a barra fixa fica na posição da janela e a página tem 872 px com rolagem. Não conta como defeito.
Ação oficial protegida: sim. Sair não é ação oficial, e nada de nota, publicação ou exportação foi tocado.

Conferi no código:
- `sairPelaLinhaDeEu` (`e2e/support/casca.ts:98-110`) espera o último "Carregando…" sair do `main`, toca no "Sair" da linha e exige a URL `/entrar`. Usa o `activate` local, que é declarado como função (hoisting) e fica na linha 198.
- Os dois casos de `minha-turma.spec.ts` que tocavam no "Sair" sem esperar agora passam pelo ajudante.
- `tamanho-da-letra.spec.ts` perdeu o ajudante duplicado e usa o compartilhado, e o caso da turma presa continua lá.
- O caso novo (`minha-turma.spec.ts:260-280`) prende `GET /v1/tutor/memoria`, confirma o "Carregando…" dentro da região "Como estou indo" e pede a saída. Prova por evento, com `waitForURL` de 800 ms que precisa falhar, que a página segue em `/aluno/eu`. Depois solta a leitura e exige que a saída valha.
- A mutação (tirar a espera do ajudante) está descrita no cabeçalho do caso e derruba o teste novo.
- O ESLint nos três arquivos não apontou nada.

Bloqueantes: nenhum.

Recomendações:
- Resolver a causa na tela: reservar a altura de "Como estou indo" enquanto carrega, ou colocar as linhas da conta antes dele. Está no `TODO.md`, com Joaquim como dono, porque contraria a ordem de `docs/interface.md`. Até lá, uma pessoa numa rede lenta ainda pode tocar no vizinho de cima.
- `e2e/aluno-introducao.spec.ts:237` ("Rever a introdução") tem o mesmo padrão sem esperar "Como estou indo". A correção já registrou isso no `TODO.md`.
- Em `e2e/minha-turma.spec.ts:253-255` o teste mede a altura do "Sair" antes de a tela assentar. Isso é inofensivo, porque as linhas têm altura fixa. Se a medição for movida para depois da espera, o caso fica coerente com o resto.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 19:31:47 · `tasks/correcoes/2026-12-15-sair-de-eu-cai-em-bem-vindo.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum é tocado nesta correção. O diff muda só `e2e/minha-turma.spec.ts`, `e2e/support/casca.ts` e `e2e/tamanho-da-letra.spec.ts`. O caso novo cria um aluno sintético, põe na turma e segura a leitura `GET /v1/tutor/memoria` com `rota.fallback()`. Nada grava em `Nota`. Todos com autor humano? sim, porque não há caminho novo.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok, nenhum fluxo de saída de IA foi alterado.
Supervisão do tutor: ok, nada mudou no tutor. O teste só atrasa a leitura da memória e não altera o que ela devolve.
Autonomia declarada e visível: sim, nada mudou nessa parte.
Bloqueantes: nenhum.

**Fotos da tela** (`.processo/vitrine/aluno--aluno-eu--{computador,celular}.png` e `vazia--aluno--aluno-eu--{computador,celular}.png`). Olhei pela regra 70:
- "Como estou indo" mostra só objetiva ("1 de 4 certas", "3 de 4 certas") e as habilidades para rever. Não há nota, conceito nem sugestão de nota em discursiva ou redação (D55).
- Na escola vazia, a frase "Depois que quem dá a aula aprovar a primeira correção, ela aparece aqui" deixa claro ao aluno que existe aprovação humana (D7, D56).
- O aluno é convidado a contestar ("Achou uma questão corrigida errado? Conteste no resultado da atividade"), como pede o item 4d.
- Não há inferência emocional nem nada sobre comportamento.
- "Sair" aparece no topo, ou na lateral no computador, e também na linha da conta. Sair não é mais difícil que entrar (4b).

Recomendações:
- A tarefa aceita, por escrito, que a tela ainda empurra as linhas da conta para baixo enquanto "Como estou indo" carrega. Numa rede lenta e no celular, o toque real de um aluno em "Sair" pode cair em "Rever a introdução". Isso é o que aconteceu na esteira 49651385356. Pela regra 70, item 4b, sair não pode ser mais difícil que entrar, e um "Sair" que às vezes leva a outra tela pesa contra isso. O item já está em `TODO.md:5851`, com dono (Joaquim). Recomendo que a validação o trate como pendência da regra 70, item 4b, e não só como defeito de layout. Uma saída que não pede mudar a ordem da tela é reservar a altura do bloco enquanto ele carrega. Fica para a tarefa própria.
- O caso novo em `e2e/minha-turma.spec.ts:259` prova o ajudante de teste, não uma regra do produto. O comentário do teste diz isso. Não deve ser citado como prova de nenhuma checagem de conformidade.

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 19:32:42 · `tasks/correcoes/2026-12-15-sair-de-eu-cai-em-bem-vindo.md`

VEREDITO: APROVADO

**Cenários exigidos** (é uma correção de teste e2e; não muda regra de negócio, dado de escola nem permissão):
- **Caminho feliz:** o "Sair" da linha de Eu leva a `/entrar` no celular e no chromebook.
- **Borda 1:** "Como estou indo" ainda carregando quando o toque é calculado. Foi a causa da esteira 49651385356.
- **Borda 2:** a leitura da turma falha e "Como estou indo" ainda está carregando.
- **Borda 3:** a turma presa. É o caso que já existia em `tamanho-da-letra.spec.ts`.
- **Prova da cláusula:** com a espera retirada do ajudante, o caso novo tem de cair pelo motivo certo.
- **Permissão, isolamento e concorrência:** não se aplicam. Não há rota, repository nem operação que possa rodar duas vezes.

**Cobertos:**
- **Caminho feliz:** `e2e/minha-turma.spec.ts` › "a casca tem o "Sair" à vista em Início, Tarefas e Eu, …; a linha de Eu sai pela mesma saída". Agora passa por `sairPelaLinhaDeEu` e confere a ida a `/entrar`.
- **Borda 1:** `e2e/minha-turma.spec.ts` › "o "Sair" da linha de Eu espera "Como estou indo" chegar: com a leitura presa o toque não sai, e solta a saída vale". O nome é o mesmo da tabela do documento.
  - Prende `**/v1/tutor/memoria` antes de abrir Eu. Só `ComoEstouIndo.tsx` consome essa leitura, então não há cache vindo de Início.
  - Confere que o "Carregando" visível é o da região "Como estou indo", ou seja, que a leitura está mesmo presa.
  - Com a leitura presa, a página não vai a `/entrar` em 800 ms e segue em `/aluno/eu`. Solta a leitura, a saída vale.
  - As asserções são sobre o resultado (a URL), e não só sobre o código ter rodado.
- **Borda 2:** "o "Sair" de Eu continua à mão quando a leitura da turma falha". Também passa pelo ajudante.
- **Borda 3:** `e2e/tamanho-da-letra.spec.ts` › "o "Sair" da linha espera a turma assentar…". Usa agora o ajudante compartilhado, com a mesma espera.
- **Mutação:** o bloco do documento corresponde à linha de espera em `e2e/support/casca.ts` no `git diff`. O vermelho esperado é `rejects.toThrow()`, o motivo certo: sem a espera o toque sai com a leitura presa e a página vai a `/entrar`.
  - A única cláusula nova é o ajudante, movido de `tamanho-da-letra.spec.ts`, e ela tem bloco.
- **Sem `.skip`**, sem teste comentado, sem mock que esconda a regra e sem IA envolvida.
- **Typecheck:** `npx tsc --noEmit -p e2e/tsconfig.json` passa. O `activate` local de `tamanho-da-letra.spec.ts` continua em uso, e não sobrou referência a `sairPelaLinha`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **"Conta da escola" desce as linhas sem passar por "Carregando".** O ajudante (`e2e/support/casca.ts`, `sairPelaLinhaDeEu`) espera só o último "Carregando…" sair do `main`.
   - Só que `apps/web/src/areas/aluno/ContaDaEscola.tsx:54-57` não mostra nada enquanto não sabe a escola e os provedores, e não mostra "Carregando" nesse meio-tempo. Quando aparece, também desce as linhas da conta.
   - O `TODO.md:5851` já cita esse caso. O compose tem `oidc-falso`, então no e2e esse bloco pode aparecer.
   - Hoje o cache do `/v1/escolas/*/acesso`, que vem da entrada, provavelmente evita o salto. O comentário do ajudante, porém, promete "tela assentada", e isso não está garantido.
   - Sugestão: esperar também a resposta de `/acesso`, ou o atributo no DOM que o `TODO.md` propõe para quando Eu termina de carregar.
2. **O risco de `e2e/aluno-introducao.spec.ts:237` não está escrito no `TODO.md`.** O documento diz que ele "fica no `TODO.md` com o resto", mas o diff não muda o `TODO.md`, e a entrada da linha 5851 não cita esse teste. Acrescente uma linha nela, para quem mexer em Eu achar os três tocadores.
3. **A janela de 800 ms só pega a mutação se a ida a `/entrar` terminar dentro dela.** No sentido verde o teste é determinístico. No sentido de pegar a mutação, uma máquina lenta pode deixá-la passar.
   - O irmão de `tamanho-da-letra.spec.ts` tem o mesmo desenho.
   - Mais firme seria contar, com `page.on('request')`, se alguma chamada de saída foi feita enquanto a leitura estava presa, em vez de depender da URL mudar a tempo.

Arquivos:
- e2e/support/casca.ts
- e2e/minha-turma.spec.ts
- e2e/tamanho-da-letra.spec.ts
- apps/web/src/areas/aluno/ContaDaEscola.tsx
- TODO.md
