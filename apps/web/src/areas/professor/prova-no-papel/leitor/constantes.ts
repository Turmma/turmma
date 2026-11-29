/**
 * As constantes do leitor da folha (prova-no-papel, 14.0; Tech Spec §5, passo 4). São as que a 19.0 calibra com as 24 folhas
 * reais; nenhuma é sorteada nem aprendida: o leitor é determinístico e não usa IA (D83).
 */

/** O maior lado do bitmap que o Web Worker lê, em pixels: a folha inteira cabe e o QR de 25 mm fica com perto de 100 px. */
export const LADO_MAIOR_DO_BITMAP_PX = 1280

/** Até esta fração escura do círculo interno, a bolinha está vazia. */
export const BOLINHA_VAZIA_ATE = 0.15

/** A partir desta fração escura, a bolinha está preenchida. Entre as duas é dúvida, e dúvida vai à conferência (RF8). */
export const BOLINHA_PREENCHIDA_DESDE = 0.65

/**
 * O piso da calibração: a 19.0 pode mexer em `BOLINHA_PREENCHIDA_DESDE`, nunca abaixo daqui. Abaixo de 0,60 uma meia-lua (que o
 * gerador desenha até 0,55) passaria por letra sem conferência, e a letra errada entraria sem o professor ver.
 */
export const PISO_DA_PREENCHIDA = 0.6

/** O raio do círculo que se mede, em razão do raio da bolinha: deixa de fora o traço do contorno impresso. */
export const RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO = 0.6

/** O 90º percentil do cinza (o papel) abaixo disto é foto escura demais para o limiar local achar as marcas: "Mais luz". */
export const LUZ_MINIMA_DA_FOLHA = 90

/** O que fazer quando a folha não lê (RF9). O texto da tela é `TEXTO_DO_AVISO`. */
export type AvisoDeLeitura = 'folha_inteira' | 'mais_luz'

export const TEXTO_DO_AVISO: Record<AvisoDeLeitura, string> = {
  folha_inteira: 'A folha inteira na foto',
  mais_luz: 'Mais luz',
}
