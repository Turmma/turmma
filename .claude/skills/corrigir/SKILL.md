---
name: corrigir
description: Corrige um defeito fora de uma tarefa (teste intermitente, bug achado na esteira, ressalva da validação), com teste que reproduz, revisores e commit marcado
argument-hint: <o defeito, em texto livre>
user-invocable: false
---

Você corrige **um** defeito que não pertence a nenhuma tarefa pendente: um teste intermitente,
um bug que a esteira pegou, uma ressalva da validação, um problema achado em uso.

Quem roda isto é o Implementador, a pedido do Orquestrador (`/seguir`, D78): na branch da spec em
curso, quando o defeito é dela, ou num andar próprio, `correcao/<AAAA-MM-DD>-<slug>`, quando é avulso.

Este comando existe porque correção era o caminho sem portão. No F0 e no F1, commits como
"Corrige a API que perdia o banco quando o DNS de outro serviço ficava lento" entraram no `main`
sem nenhum revisor, enquanto qualquer tarefa passava por quatro. Agora o hook bloqueia commit que
leva código de `apps/`, `packages/`, `infra/` ou `e2e/` sem `(tarefa N.0)` nem
`(correção <slug>)`, e este é o caminho da segunda marca: curto, mas com prova e revisão.

<critical>Primeiro o teste que reproduz, vermelho. Depois a correção. Correção sem teste que
falhava antes é palpite.</critical>
<critical>Uma correção por execução. Se o defeito revela um problema de desenho (a Tech Spec
estava errada, falta uma tarefa), PARE e envie `/seguir DIVERGÊNCIA de Implementador`, com
`Motivo: desenho`: a tarefa nova é do Arquiteto. Não corrija aqui.</critical>

Defeito: `$ARGUMENTS`

## 1. Registrar

Crie `tasks/correcoes/<AAAA-MM-DD>-<slug-curto>.md`:

```
# Correção — <o defeito, em uma frase>

**Origem:** <esteira run <id> | validacao.md de <func> | uso | teste intermitente>
**Subagentes obrigatórios:** <os guardiões que o PEDIDO do Orquestrador ditou, entre crases>
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
<o que acontece, com a saída ou o link>

## Fora desta correção
<só na correção no meio de uma tarefa: a lista "Arquivos da tarefa em curso" que veio no PEDIDO, copiada.
Esses arquivos ficam na árvore, não entram na revisão nem no commit desta correção. Senão, "nada">

## Causa
<preenchida no passo 2>

## Teste que reproduz
<arquivo e nome do teste; preenchido no passo 3>

## Correção
<o que mudou e por quê; preenchida no passo 4>

## Mutações
<os blocos `mutacao` da cláusula nova; preenchida no passo 4>

## Recomendações sem aplicar
<as linhas da Mesa com destino; preenchida antes de cada rodada>
```

A seção "Revisões", que o hook cria na primeira rodada, é a última do documento: nada se escreve depois dela. O hook
acrescenta cada rodada no fim do arquivo, e a seção escrita depois vira parte da tabela. Na F11, a
`retomada-da-turmma-sem-aviso` reprovou na r2 por isso, e uma edição a mais teria apagado dois blocos de mutação.

## 2. Achar a causa

Leia o código envolvido e as regras aplicáveis. Não pare no sintoma: teste intermitente tem uma
causa (relógio, ordem, recurso compartilhado, espera fixa), e "aumentar o timeout" só é correção
se a causa for de fato o tempo. Escreva a causa no documento.

Com a causa escrita, procure o mesmo padrão no repositório: o ajudante, a tabela global e o jeito de fabricar o dado.
Rode isolados, na condição que derrubou o primeiro, os arquivos que o têm. Os que caem entram nesta correção, e o
documento lista os que você conferiu. Em 12/12, na F6c, a queda da API registrada no banco de teste virou quatro correções
em fila, das 11:4x às 14:33, cada uma com seis revisores, e cada relatório apontava a seguinte.

A causa que fica de fora (no `TODO.md`, porque é decisão de outro) não deixa teste exposto. Todo caso que o
"Mesmo padrão" listou e que ela alcança ganha nesta correção a espera ou o ajudante, e não só o que caiu. Na F6f, a
`meus-dados-celular-fica-no-eu` deixou de fora o salto de "Como estou indo", listou o `minha-turma.spec.ts` sem lhe dar a
espera, e ele derrubou a esteira dois dias depois. A `sair-de-eu-cai-em-bem-vindo` deixou o `aluno-introducao.spec.ts:237`
do mesmo jeito.

A função que já teve uma correção nesta spec pelo mesmo tipo de defeito (`git log --oneline -- <arquivo>`) não ganha a
segunda sem o Arquiteto: envie `/seguir DIVERGÊNCIA de Implementador`, com `Motivo: desenho`, dizendo a correção anterior e
a forma nova. Na F7, a troca de nome da eliminação teve três seguidas; cada uma deixou outra forma aberta, e a segunda
trouxe uma regressão.

## 3. Reproduzir

Escreva ou ajuste o teste que falha **por causa** do defeito e rode só ele: tem de ficar vermelho.
Se não dá para reproduzir de forma determinística (intermitência de ambiente), escreva no
documento por quê e qual evidência substitui o vermelho (por exemplo, 20 execuções seguidas).

## 4. Corrigir e passar o portão

Corrija o mínimo. Rode o teste isolado até ficar verde (os comandos estão no passo 4 de
`.claude/skills/executar-task/SKILL.md`). Depois o portão da tarefa, uma vez, que grava o carimbo:

```bash
node tools/processo/portao-local.ts --tarefa tasks/correcoes/<AAAA-MM-DD>-<slug>.md
```

Cláusula que a correção acrescenta ganha o seu bloco `mutacao` no documento, numa seção "Mutações"
(`executar-task`, passo 2): o portão a prova, e `node tools/processo/mutacoes.ts --faltando <documento>`, antes dos
revisores, lista a que ficou sem bloco. Valem as duas regras de lá: o vermelho de cada bloco é o da cláusula (toda asserção negativa leva no
bloco a linha `falha: <trecho da linha do expect>`, que o portão confere contra a linha em que o caso caiu; no `expect` quebrado em várias linhas, é a do matcher), e o começo de "Mutações" leva a linha `--faltando: <n> linhas (<n> blocos, <n> motivos)`, também para
código de `tools/`. Renomear peça que o documento da correção não nomeia (fora do mapa, da adenda aprovada ou da "Origem") é
`DIVERGÊNCIA` de desenho, como no aviso do começo, e não colisão resolvida aqui. Correção de **teste intermitente** leva também a prova
da estabilidade: o teste rodado sozinho dez vezes seguidas, e o número no documento. Correção que
nasce da esteira se confere na esteira do push dela, que o Orquestrador lê, não você.

## 5. Revisores

Mesma mecânica do passo 5 de `.claude/skills/executar-task/SKILL.md`: você pede a rodada à Mesa de
revisão, com o documento da correção, e ela chama o `test-engineer` e os guardiões marcados, juntos. `revisor-geral` é obrigatório quando a correção altera mais de 5 arquivos fora de
`tasks/`, ou toca `.github/`, `tools/ci/` ou `tools/processo/`. Escreva-o, entre crases, na linha
"Subagentes obrigatórios" do documento, no passo 1 ou assim que passar do limite: é dessa linha que o
hook tira quem cobra. Na A1, duas correções
passaram do limite sem ele (`decididos-continuam-marcados`, com 7 arquivos, e `e2e-em-fatias`, com
11, a N5 da validação).

As conferências de lá que valem "antes de cada rodada" valem aqui também. A do termo antigo procura também na
`techspec.md` e no `cenarios.md` das specs anteriores (`grep -rn <termo> tasks/prd-*/`). Na F11, a
`fala-das-discursivas-corrigidas` reprovou na r1 porque a Tech Spec da F6c ainda mandava a frase antiga. Na F6f, a
`infra-compose-build-eof` e a `meus-dados` reprovaram do mesmo jeito.

Antes de pedir cada rodada, rode
`node tools/processo/portao-local.ts conferir tasks/correcoes/<AAAA-MM-DD>-<slug>.md`. Se der
inválido, rode o portão com as suítes que a mensagem pede: a Mesa não chama revisor com o carimbo
inválido. Na A1, três rodadas do `revisor-geral` reprovaram só ou também pelo carimbo, que é uma
conferência de um comando.

Depois do `conferir`, rode `node tools/processo/portao-local.ts revisores tasks/correcoes/<AAAA-MM-DD>-<slug>.md`. Quem a
linha "Revisores obrigatórios" traz e a "Subagentes obrigatórios" não, acrescente com Edit: é o caminho que pede, não
escolha sua. O bloco "Atenção" tem de sair vazio. Na F5a, onze rodadas foram devolvidas por um dos dois.

## 6. Commit e push

Na branch do andar (D78). A esteira roda em todo push de `spec/**` e de `correcao/**` (D79), e quem lê o
veredito é o Orquestrador, não você: a correção que nasce de esteira vermelha é a que a fecha. A falha
pode ser de qualquer tarefa anterior: escreva na "Causa" de qual foi.

- stage só os arquivos da correção, o documento e, se o hook os escreveu,
  `tasks/correcoes/achados/<slug>.md` e `tasks/correcoes/achados/indice.md`. O índice é da pasta:
  linha de outro documento que tenha entrado enquanto esta correção corria vai junto, e é assim
  mesmo — ele só é acrescentado, e tirar a linha à mão perderia o registro dela;
- antes do commit, `git diff --cached --name-only` confere com a lista dos arquivos da correção (um
  `git add` que falha num caminho errado não prepara nada daquele comando); depois do commit e antes
  do push, `git show --stat HEAD` e `git status --short`: se algo ficou de fora e o commit ainda não
  foi enviado, `git reset --soft HEAD~1`, prepare de novo e refaça. Na 15.0 da A1, um commit saiu
  parcial e só foi refeito porque alguém olhou;
- veio um `achados-revisoes.md` de volta num merge? `node tools/processo/separar-achados.ts` antes
  do commit, e então prepare a deleção dele e a pasta `achados/` inteira, que é mais do que os
  arquivos desta correção;
- a mensagem é `Corrige <o quê> (correção <AAAA-MM-DD>-<slug>)`, com a linha `Revisões:` no corpo, e vai
  **num arquivo**, por `git commit -F <arquivo>`: o hook procura `Revisões:` no começo de uma linha, e vários
  `-m` a deixam no meio do comando. O arquivo existe antes do comando do commit (`protocolo.md`, item 4);
- `git push -u origin HEAD`, para a branch do andar. Nunca para a `develop`: o pouso é do Joaquim.

## 7. Relatório

Envie ao Orquestrador que veio no `PEDIDO`, começando por `/seguir RELATÓRIO de <seu nome>`
(`.claude/skills/seguir/protocolo.md`, item 2), e encerre o turno:

```
/seguir RELATÓRIO de Implementador
Correção: tasks/correcoes/<AAAA-MM-DD>-<slug>.md
STATUS: SUCESSO | FALHA
Causa: <uma linha>
Teste que reproduz: <arquivo › nome> (vermelho antes, verde depois)
Portão local: carimbo válido (<suítes>)
Revisões: <linha do commit>
Commit e push: <hash> em <branch>
Para o Joaquim: <cada linha nova do TODO.md com dono Joaquim, ou documento que contradiz decisão dele | nenhuma>
```
