import type { AtividadeAplicada } from '@educa/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { atividadesAplicadasQueryOptions, encerrarAtividade, recarregarAtividades } from './api/atividades'
import { semCorrecao, TEXTO_SEM_CORRECAO } from './aprovar'

const TEXTO_CONTINUA_NO_GABARITO_DE_ANTES = 'A correção continua no gabarito de antes: a coordenação suspendeu a correção de objetiva nesta escola. Quando a função voltar, peça a correção de novo.'

/** O que a resposta do pedido diz: sem lote, por quê; com o lote ainda no gabarito de antes, que a função segue suspensa; senão, a correção foi feita. */
function textoDoQueAconteceu(atividade: AtividadeAplicada): string {
  if (atividade.entrega === null) return TEXTO_SEM_CORRECAO[semCorrecao(atividade) ?? 'correcao_suspensa']
  if (atividade.gabaritoDesatualizado === true) return TEXTO_CONTINUA_NO_GABARITO_DE_ANTES
  return 'Correção feita. Ela está esperando você revisar.'
}

/**
 * **Corrigir de novo** (A3; telas do professor, 6.0 e 11.0): a atividade que já está encerrada e não tem correção que valha — a
 * função estava suspensa, o lote foi rejeitado, ou (correcao-e-atencao, 10.0) o lote vigente ficou no gabarito de antes — pede a correção outra vez. Não passa por confirmação, porque nada muda para os
 * alunos: é o mesmo `POST …/encerrar`, que a API responde sem segundo lote. Quem o usa é o documento aberto (`AplicacaoDoArtefato`)
 * e o painel da atividade na turma (`AtividadesDaTurma`), com o mesmo texto do que aconteceu.
 *
 * - **O pedido sai uma vez só**: o segundo clique no mesmo instante, antes de o botão desligar, não manda outro (regra 80, item 7).
 * - **`corrigindo`** é o id da atividade com o pedido no ar, para o botão dela dizer "Corrigindo…" e os outros esperarem.
 * - **`aviso`** é o que a professora lê depois: a correção feita, esperando ela, ou por que a função continua sem corrigir.
 */
export function useCorrigirDeNovo(turmaId: string) {
  const cliente = useQueryClient()
  const decidindo = useRef(false)
  const [aviso, definirAviso] = useState('')
  const corrigir = useMutation({
    mutationFn: (id: string) => encerrarAtividade(id),
    onSuccess: async () => {
      recarregarAtividades(cliente)
      await cliente.invalidateQueries({ queryKey: atividadesAplicadasQueryOptions(turmaId).queryKey })
    },
    onSettled: () => (decidindo.current = false),
  })

  function corrigirDeNovo(aplicada: AtividadeAplicada): void {
    if (decidindo.current) return
    decidindo.current = true
    definirAviso('')
    corrigir.mutate(aplicada.id, {
      onSuccess: ({ atividade }) => definirAviso(textoDoQueAconteceu(atividade)),
    })
  }

  return {
    corrigirDeNovo,
    aviso,
    falha: corrigir.isError ? corrigir.error : undefined,
    corrigindo: corrigir.isPending ? corrigir.variables : undefined,
  }
}
