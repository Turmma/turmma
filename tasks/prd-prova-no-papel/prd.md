# PRD — Prova no papel

**Status:** aprovado (Joaquim, 29/11/2026)
**Funcionalidade do roadmap:** F6b
**Depende de:** F6 (`[x]`). F6d e F6c não são pré-requisito: lote, destaques e registro da validação já existem, e sem
discursiva (F6c) esta prova é só objetiva.

Decidido pelo Joaquim em 29/11/2026, nas perguntas deste PRD (D89): leitura no navegador; nenhuma imagem guardada nem
enviada; caderno e folha por aluno; entrada pela câmera ou por fotos; F6b antes da F9. AIA reaberta para o papel:
`docs/aia/correcao-de-objetiva.md`, seção 1.10.

## 1. Problema

Camila aplica a prova do 3ºA no papel: o laboratório está ocupado, ou a turma rende mais assim. Hoje ela corrige 35
provas à mão, e o resultado não chega ao diagnóstico por habilidade nem ao lote com validação (regra 60, item 4). E dois
alunos lado a lado recebem a mesma prova.

## 2. Objetivo

Prova no papel com versões, lida por foto em poucos minutos e corrigida no mesmo lote da prova online, sem a imagem do
aluno sair do aparelho do professor.

## 3. Fora de escopo

- Discursiva e redação no papel (F6c); ler texto à mão, inclusive o nome
- Guardar ou enviar a imagem; leitura no servidor; PDF do scanner
- Prova mista (parte online, parte no papel, na mesma aplicação)
- Duração, tempo adicional, extensão e saída da aba: no papel, o tempo é o da sala
- Caderno com letra ampliada para um aluno (pede o registro da adaptação, F9); a versão adaptada aplicada à turma imprime
  como qualquer prova
- Mais de 20 questões ou outro número que 4 alternativas (o contrato da atividade de hoje)
- Gabarito impresso, `Nota` e boletim (F17, D46), destaques novos da D88 (F6d)

## 4. Papéis envolvidos

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Professor | na turma e disciplina dele: aplicar no papel, imprimir, reimprimir para um aluno, ler, conferir, lançar à mão, desfazer a leitura de um aluno, encerrar, aprovar o lote, segunda chamada | ver ou escolher a versão de um aluno; mudar leitura depois de encerrar |
| Aluno | fazer a prova no caderno e na folha dele; ver o resultado depois da aprovação | ver gabarito, versão ou leitura antes da aprovação |
| Coordenação | o que já tem: agregado aprovado e suspensão da função | ler folhas, imprimir cadernos, ver a leitura de um aluno |

## 5. Requisitos funcionais

**Preparar e imprimir**

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | Ao aplicar uma atividade avaliativa objetiva, o professor escolhe "no papel", o dia e o horário e de 1 a 4 versões; com mais de uma, liga "embaralhar questões", "alternativas" ou os dois, como online. Cada aluno ativo recebe uma versão por sorteio equilibrado | 4 versões, 30 alunos: 8, 8, 7, 7 |
| RF2 | "Imprimir" gera um PDF com **caderno e folha de cada aluno**, em ordem alfabética: o caderno na versão dele, com nome, turma, prova e data, seguido da folha. Sem gabarito nem explicação; nada diz a versão | o texto do PDF não tem gabarito, explicação nem "versão" |
| RF3 | A folha, numa página: marcas nos quatro cantos; QR de 2 a 3 cm com só um **código opaco**, único por folha e sem relação com versão, aluno ou gabarito; grade com o número da questão como no caderno e as letras A a D em cima e embaixo; cabeçalho com nome, turma e prova; "preencha completamente a bolinha" | o QR traz só o código; das folhas de uma turma não se tira a versão de ninguém |
| RF4 | Até encerrar, o professor reimprime caderno e folha de um aluno (folha estragada, aluno que entrou depois). A versão se mantém; o código é novo, e o antigo deixa de valer | a folha antiga é recusada (RF7) |

**Ler**

| # | Requisito | Como se prova |
|---|---|---|
| RF5 | "Ler folhas" abre a câmera do celular ou do computador, ou recebe várias fotos de uma vez. Cada folha mostra na hora "Lida: <nome>", para conferir com o cabeçalho, ou "Confira" | e2e com fotos fixas |
| RF6 | **A imagem não sai do aparelho.** Ao servidor sobem só o código e, por questão, a letra, "em branco" ou "anulada". Nada da prova fica gravado no aparelho | nenhuma rota aceita imagem; o e2e confere o corpo enviado; nada em `localStorage` nem IndexedDB |
| RF7 | Folha de outra prova, turma ou escola, de código substituído ou de prova encerrada: "Esta folha não é desta prova." | as cinco recusas têm a mesma resposta da API |
| RF8 | **Marcação duvidosa vai à conferência na hora**: duas bolinhas, marca fraca, rasura, bolinha meio preenchida. O professor vê o recorte da linha e escolhe a letra, "em branco" ou "anulada" (conta como erro). Nada duvidoso entra sem essa escolha | no conjunto fixo de fotos, **nenhuma** letra errada entra sem conferência (inegociável, no gerado e no real); no conjunto gerado, ao menos 90% das folhas boas saem sem conferência; nas 18 fotos reais, abertas a 3072 px, a taxa é **a medida**, sem mínimo: as boas sem conferência que der a combinação de limite e fechamento escolhida na techspec §5.4 ("A resolução"): **7 das 14**, medida em Chromium headless sobre o JPEG reduzido, e **não em aparelho**: não é garantia de taxa para a escola nem promessa comercial (D61), e o aparelho de sala pode dar outra (limite de 0,60, fechamento de 0,25 mm; varredura da 19.0; decisões de 30/11: a bolinha cheia a caneta, rabiscada com vãos, mede como a rasura em X, e fechar mais os vãos faz a rasura virar letra) |
| RF9 | A leitura endireita a folha pelas marcas (até 15° de inclinação, sombra, folha amassada). A que não lê diz o que fazer ("a folha inteira na foto", "mais luz") e oferece o lançamento à mão | fotos tortas, com sombra e cortadas no conjunto fixo |
| RF10 | Uma folha é lida em até 2 s num celular intermediário e 4 s no Chromebook de referência | medida com o conjunto fixo, **em emulação até o piloto, e não em aparelho** (decisão do Joaquim, 01/12, C1 da validação): as 18 fotos de 4284 × 5712, com o código do worker rodado na thread da página do Chromium headless, que é onde o limite de CPU vale, a ×4 (o Chromebook de entrada do projeto, `e2e/support/profiles.ts`) e a ×2 (o celular intermediário, aproximado: o fator dele não está definido no projeto); pior leitura 2,2 s a ×4 e 1,12 s a ×2 (`19_task.md`, "Medidas da 19.4"). A medida no celular intermediário e no Chromebook de referência de verdade fica para o piloto, no `TODO.md` |
| RF11 | Ler de novo a mesma folha não duplica; com letras diferentes, o professor escolhe a leitura que vale | duas leituras, uma tentativa |
| RF12 | Até encerrar, o professor **lança à mão** as letras de um aluno, na numeração do caderno dele, e **desfaz** a leitura de um aluno (folhas trocadas entre colegas) | lançar à mão corrige igual a ler as mesmas letras |
| RF13 | Sem conexão, a folha fica "não enviada" e reenvia quando a conexão volta, com a página aberta; fechada a página, lê-se de novo | queda simulada sem perda e sem gravar no aparelho |
| RF14 | A prova mostra quantas folhas foram lidas, quem falta e quantas estão em conferência | a contagem bate com as leituras |

**Corrigir e aprovar**

| # | Requisito | Como se prova |
|---|---|---|
| RF15 | "Encerrar" corrige cada aluno pelo gabarito da versão dele, levado à ordem original, e gera o lote da prova online: destaques, relatório por questão, diagnóstico e registro da validação (D33, D56). A confirmação diz quantos ficam sem folha | respostas iguais em versões diferentes, mesma correção |
| RF16 | No lote, cada aluno mostra como a resposta entrou: lida, conferida (em quais questões) ou à mão. O registro da validação guarda as três contagens | o registro traz as contagens |
| RF17 | O aluno vê o resultado só depois da aprovação, como online, sem versão nem origem da resposta | antes, a API do aluno responde como inexistente |
| RF18 | Segunda chamada no papel: reabre para quem ficou sem folha, com novo dia, e imprime só os convocados; com o lote aprovado, vira complemento com aprovação própria (F6, RF10) | quem tem folha não é convocado; o lote aprovado não muda |

## 6. Regras de negócio

- **Sem IA na leitura nem na correção** (D83): algoritmo determinístico e conta do gabarito. A IA fica onde já estava, no
  gabarito e na habilidade que o professor aprovou ao aplicar
- **Gabarito e versão nunca vão ao aparelho nem ao papel**; o servidor os busca pelo código
- A leitura é entrada, como a resposta online: o servidor confere que o código é desta prova e desta turma, e corrige
- O dia e o horário da prova travam o Tutor da turma só durante a prova
- Conferir, lançar à mão e desfazer são atos do professor, com autor e hora, presos à prova
- Sem `Nota` (D46); tudo por escola e ano letivo, em vínculo confirmado

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Aluno faltou | Sem folha até a segunda chamada (RF18) |
| Aluno entrou depois da impressão | O professor imprime os dele (RF4) |
| Aluno transferido depois da prova | A folha é lida; a tentativa fica na turma de origem, como online |
| Dois alunos com o mesmo nome | O código distingue; a tela mostra o nome como a lista da turma |
| Marcou no caderno e não na folha | Sai em branco, vira o destaque "em branco", e o professor lança à mão |
| Colegas trocaram de folha | Desfaz as duas e lança à mão pelo caderno de cada um (RF12) |
| Lápis fraco ou caneta clara | Conferência, nunca letra adivinhada |
| Bolinha cheia a caneta, rabiscada com vãos | Pode ir à conferência, e o professor escolhe a letra: o rabisco que mede como uma rasura em X não vira letra sozinho (RF8, decisão de 30/11) |
| Feriado no dia | Muda o dia enquanto nenhuma folha foi lida |
| Câmera negada | Fotos escolhidas, ou à mão |
| Função de correção suspensa | Ler e lançar continuam; encerrar não corrige, como online |
| Folha esquecida depois do lote aprovado | Segunda chamada, no complemento (RF18) |

## 8. Dado pessoal envolvido

| Dado | Titular | Finalidade | Retenção | Já está em `docs/lgpd.md`? |
|---|---|---|---|---|
| Imagem da folha (nome impresso e marcações) | aluno | ler as letras | **nenhuma**: só na memória da página, no aparelho; nunca enviada nem gravada | **não**: entra, no lugar da "imagem de conferência" do `TODO.md` |
| PDF de cadernos e folhas (nome, turma, prova) | aluno | identificar caderno e folha a olho | não fica conosco além do download | **não**: entra |
| Código da folha, ligado a aluno e versão | aluno | identificar a folha sem ler o nome | a da tentativa | **não**: entra |
| Versão do aluno (ordem de questões e alternativas) | aluno | corrigir pelo gabarito certo | a da tentativa | sim ("ordem embaralhada", F6) |
| Origem de cada resposta (lida, conferida, à mão, desfeita), com quem e quando | aluno; professor como autor | mostrar como a resposta entrou e provar a validação | a da tentativa; as contagens, no registro da validação | **não**: entra |

## 8b. Risco regulatório

**Alto** (correção de objetiva), sem modelo no caminho e sem dado a provedor de IA. A validação humana tem dois pontos: a
conferência de toda marcação duvidosa, na hora, e o lote com os destaques abertos e o registro (D33, D56). O erro novo, a
letra mal lida, é tratado pela regra de nunca adivinhar (RF8) e por conjunto fixo de fotos com taxa declarada (regra 40).

## 9. Métricas

- Provas no papel por mês, por escola, nunca por professor (D64)
- Folhas sem conferência: ao menos 90% no conjunto gerado e, nas fotos reais, a taxa medida pela 19.0, escrita no RF8 (7 das 14 boas a 3072 px, sem mínimo); uma turma de 35 lida em até 5 minutos
- Letra lida errada sem conferência, achada depois (lançamento à mão, contestação da F6d): zero

## 10. Perguntas em aberto

1. O conjunto fixo de fotos: quantas folhas sintéticas impressas, preenchidas e fotografadas por pessoa, em que condições,
   e quanto se gera por computador (Tech Spec)
2. Onde o PDF é gerado (navegador ou job) e a biblioteca da leitura, pelo peso no Chromebook (Tech Spec)
3. O tamanho do código e o limiar de "marca fraca" (Tech Spec)
