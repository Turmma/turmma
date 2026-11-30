/**
 * As constantes do leitor da folha (prova-no-papel, 14.0; Tech Spec §5, passo 4). São as que a 19.0 calibra com as 24 folhas
 * reais; nenhuma é sorteada nem aprendida: o leitor é determinístico e não usa IA (D83).
 */

/**
 * O maior lado do bitmap que o Web Worker lê, em pixels (19.0; Tech Spec §5.4, "A resolução": decisão do Joaquim, 30/11): a foto de 12 megapixels abre a 3072 e a menor
 * que isso fica como está, sem ampliar. É a escala em que a taxa das 18 folhas reais é a declarada (7 das 14 boas sem conferência); a 1280 as quatro folhas de menos
 * pixels por mm não registram e vão à conferência, sem nenhuma letra errada.
 */
export const LADO_MAIOR_DO_BITMAP_PX = 3072

/** As marcas da folha estão a 182 × 269 mm: o menor lado do quadrilátero por o maior, 0,68, com a perspectiva de até 20% e o giro de 15° (RF9) variando para os dois lados. */
export const RAZAO_MINIMA_ENTRE_OS_LADOS = 0.5
export const RAZAO_MAXIMA_ENTRE_OS_LADOS = 0.85

/** Até esta fração escura do círculo interno, a bolinha está vazia. */
export const BOLINHA_VAZIA_ATE = 0.15

/** A partir desta fração escura, a bolinha está preenchida. Entre as duas é dúvida, e dúvida vai à conferência (RF8). */
export const BOLINHA_PREENCHIDA_DESDE = 0.6

/**
 * O piso da calibração: a 19.0 pode mexer em `BOLINHA_PREENCHIDA_DESDE`, nunca abaixo daqui. Abaixo de 0,60 uma meia-lua (que o
 * gerador desenha até 0,55) passaria por letra sem conferência, e a letra errada entraria sem o professor ver.
 */
export const PISO_DA_PREENCHIDA = 0.6

/** O raio do círculo que se mede, em razão do raio da bolinha: deixa de fora o traço do contorno impresso. */
export const RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO = 0.6

/** O quanto a bolinha pode estar longe de onde a homografia a põe, em mm, para o registro local da linha a achar: o passo entre linhas é de 10 mm, e a vizinha de baixo nunca entra na janela (Tech Spec §5.4). */
export const JANELA_DO_REGISTRO_MM = 3

/**
 * O contraste mínimo do anel do contorno impresso, em razão das faixas de dentro e de fora, para a linha ter registro: o pico real das 18 folhas reais fica de
 * 0,05 a 0,12 e o ruído da janela inteira, no p90, abaixo de 0,02 (19.0). Menos que isto, a linha vai inteira à conferência.
 */
export const CONTRASTE_MINIMO_DO_CONTORNO = 0.035

/** A distância das faixas de dentro e de fora ao anel do contorno, em mm: a bolinha tem 2,5 mm de raio, e a vizinha está a 20 mm ou mais. */
export const FAIXA_AO_LADO_DO_CONTORNO_MM = 0.7

/** O passo da procura do contorno dentro da janela do registro, em mm: um pixel a 5 px/mm. */
export const PASSO_DA_BUSCA_DO_REGISTRO_MM = 0.2

/** O quanto um contorno achado pode estar longe da reta de deslocamento da folha (o consenso) para votar nela, em mm: o papel que se curva sai dela em mais de 1 mm nas últimas linhas. */
export const TOLERANCIA_DO_AFIM_MM = 1.0

/** O quanto um contorno achado pode estar longe do que os outros contornos preveem para o lugar dele, em mm, para a linha dele contar como registrada. */
export const TOLERANCIA_DO_CAMPO_MM = 0.5

/** A razão da gaussiana que pesa o contorno vizinho na previsão do deslocamento de um ponto da folha, em mm: perto do passo entre linhas (10 mm) e abaixo do entre colunas. */
export const SIGMA_DO_CAMPO_MM = 15

/**
 * O raio do fechamento da tinta antes de medir a bolinha, em mm (Tech Spec §5.4): fecha os vãos do rabisco a caneta (a bolinha cheia real mede de 0,31 a 0,93 sem ele) e
 * não funde o traço do lápis fraco. Em pixels da foto: o raio em mm vezes a escala da folha, ao menos 1.
 */
export const RAIO_DO_FECHAMENTO_MM = 0.25

/**
 * O disco em que o fechamento acontece, em razão do raio da bolinha: fica aquém do contorno impresso (raio 1), que o fechamento fundiria com a mancha. Com o
 * registro errando uns décimos de mm, o contorno ainda não entra.
 */
export const RAIO_DO_DISCO_DO_FECHAMENTO_EM_RAZAO_DO_RAIO = 0.85

/** O 90º percentil do cinza (o papel) abaixo disto é foto escura demais para o limiar local achar as marcas: "Mais luz". */
export const LUZ_MINIMA_DA_FOLHA = 90

/** O que fazer quando a folha não lê (RF9). O texto da tela é `TEXTO_DO_AVISO`. */
export type AvisoDeLeitura = 'folha_inteira' | 'mais_luz'

export const TEXTO_DO_AVISO: Record<AvisoDeLeitura, string> = {
  folha_inteira: 'A folha inteira na foto',
  mais_luz: 'Mais luz',
}
