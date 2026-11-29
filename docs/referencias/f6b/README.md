# Referência da folha de resposta (F6b)

`folha-de-resposta-modelo.png`: modelo de folha óptica trazido pelo Joaquim em 28/11/2026, como referência para o PRD
da F6b (`prova-no-papel`, D83). Parece o layout do MCTest (UFABC). É referência de desenho: nada dela é copiado.

O que vale do modelo: marcas pretas nos cantos para endireitar a foto, um QR que identifica a folha, a grade de bolhas
por questão com as letras em cima e embaixo, e a instrução "preencha completamente".

O que muda para cumprir a D83 (conversa de 28/11/2026, a levar ao PRD):

1. **QR pequeno.** Carrega só o código opaco, sem gabarito e sem versão; 2 a 3 cm bastam.
2. **Cabeçalho por aluno.** Nome, turma e prova impressos, para conferência a olho; a leitura depende só do QR.
3. **A versão não aparece na folha.** O número impresso, se houver, é código sem significado; a versão fica no servidor,
   ligada ao código.
4. **A grade cobre as objetivas da prova.** Acima de ~20 questões, duas colunas ou segunda página, cada uma com as
   próprias marcas. Discursiva fica fora da folha de bolhas, e a IA não a lê (D55).

Decidido na D89 (29/11/2026): a leitura roda no navegador e nenhuma imagem é guardada. Folha desse tipo lê bem no navegador (OpenCV.js e um
leitor de QR), e aí a imagem nem sobe ao servidor.
