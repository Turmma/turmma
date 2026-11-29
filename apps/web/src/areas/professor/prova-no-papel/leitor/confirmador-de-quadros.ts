import type { ResultadoDaLeitura } from './leitor'

/** O que a decisão da folha diz, sem as frações (que variam um pouco de um quadro a outro): o código e, por questão, a letra, o branco ou a conferência. */
function assinatura(leitura: ResultadoDaLeitura): string | undefined {
  if (leitura.tipo !== 'lida') return undefined
  const questoes = leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? q.leitura.letra : q.leitura.resultado === 'branco' ? '-' : '?'))
  return `${leitura.codigo}:${questoes.join('')}`
}

/**
 * A regra dos dois quadros iguais da câmera (Tech Spec §5, passo 4): um quadro sozinho nunca vira leitura, porque a câmera pega a folha em
 * movimento, meio desfocada, e uma letra lida num quadro ruim entraria sem ninguém ver. Só a leitura que dois quadros seguidos dão igual (o
 * mesmo código e a mesma decisão em todas as questões) sai. Depois de sair, a mesma folha parada diante da câmera não sai de novo: a tela
 * recebe uma leitura por folha, e a próxima só vem depois de um quadro que não leu ou de outra folha.
 */
export class ConfirmadorDeQuadros {
  private anterior: string | undefined
  private emitida: string | undefined

  /** Recebe a leitura de um quadro; devolve a leitura confirmada, ou `undefined` enquanto não há dois quadros iguais. */
  receber(leitura: ResultadoDaLeitura): ResultadoDaLeitura | undefined {
    const atual = assinatura(leitura)
    if (atual === undefined) {
      this.reiniciar()
      return undefined
    }
    if (atual === this.emitida) return undefined
    const confirmada = atual === this.anterior
    this.emitida = confirmada ? atual : undefined
    this.anterior = confirmada ? undefined : atual
    return confirmada ? leitura : undefined
  }

  reiniciar(): void {
    this.anterior = undefined
    this.emitida = undefined
  }
}
