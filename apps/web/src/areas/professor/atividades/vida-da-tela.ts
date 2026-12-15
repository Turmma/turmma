import { useEffect, useRef } from 'react'
import { aoTrocarDeSessao } from '../../../api/sessao'

/**
 * O que vale enquanto a tela está montada e a sessão é a mesma. `ativa` diz se a tela ainda está na página; `geracao` sobe quando a escola ou a pessoa muda (D87) e esvazia o que a tela guarda: o salvar que saiu antes não age sobre a tela de depois.
 * Quem leva a tela embora é a casca, que navega depois da troca; o cache já foi esvaziado.
 */
export function useVidaDaTela(aoTrocarDaSessao: () => void) {
  const ativa = useRef(true)
  const geracao = useRef(0)
  useEffect(() => {
    ativa.current = true
    return () => {
      ativa.current = false
    }
  }, [])
  useEffect(
    () =>
      aoTrocarDeSessao(() => {
        geracao.current += 1
        aoTrocarDaSessao()
      }),
    [aoTrocarDaSessao],
  )
  return { ativa, geracao }
}
