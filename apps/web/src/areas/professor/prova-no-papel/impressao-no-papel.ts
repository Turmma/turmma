import type { AtividadeAplicada } from '@educa/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type RefObject } from 'react'
import { baixarAsDiscursivas, baixarOsCadernos, folhasQueryOptions, reimprimirFolha } from './api'

/** O aluno da confirmação como estava quando ela abriu: a releitura da lista não a troca de aluno. */
export interface AlunoDaReimpressao {
  readonly alunoId: string
  readonly nomeNaTela: string
}

export type Impressao = ReturnType<typeof useImpressaoNoPapel>

/** O que se baixa: os cadernos (todos, ou o de um aluno) ou a folha das discursivas. */
type PdfDoPapel = { readonly documento: 'cadernos'; readonly alunoId?: string } | { readonly documento: 'discursivas' }

/**
 * O que o painel faz com o PDF e com a folha de cada aluno (prova-no-papel, 12.0; RF2, RF4): baixar os cadernos (todos, ou os de um aluno) e refazer a folha de um aluno, que vem antes do PDF dele.
 *
 * - **Um pedido por vez**: o clique duplo em "Reimprimir" manda um pedido só (a trava vale dentro do mesmo instante, antes de o botão desligar), e enquanto um PDF baixa os botões ficam
 *   desligados (o limite do usuário é um PDF por vez). "Imprimir cadernos" não tem a trava: o clique duplo no mesmo instante, antes de o botão desligar, manda dois pedidos, e o servidor
 *   responde o segundo com o `429` do usuário, sem dano a dado.
 * - **Refazer a folha** grava, relê a lista e só então fecha a confirmação e pede o PDF do aluno: o PDF de quem ainda não tem folha daria `404`, e o botão que tinha o foco pode sair da linha
 *   (o "Imprimir caderno" vira "Reimprimir"), por isso o foco vai à linha (`focarNaLinha`).
 */
export function useImpressaoNoPapel(aplicada: AtividadeAplicada) {
  const cliente = useQueryClient()
  const [reimprimindo, definirReimprimindo] = useState<AlunoDaReimpressao | undefined>(undefined)
  const trava = useRef(false)
  const linhas: RefObject<Map<string, HTMLLIElement>> = useRef(new Map<string, HTMLLIElement>())
  // Uma mutação para os dois PDFs: o limite é de um por usuário, e enquanto um baixa nenhum botão de imprimir aceita outro.
  const pdf = useMutation({ mutationFn: (pedido: PdfDoPapel) => (pedido.documento === 'discursivas' ? baixarAsDiscursivas(aplicada.id) : baixarOsCadernos(aplicada.id, pedido.alunoId)) })
  const reimprimir = useMutation({
    mutationFn: ({ alunoId }: { readonly alunoId: string; readonly focarNaLinha: boolean }) => reimprimirFolha(aplicada.id, alunoId),
    onSuccess: async (_codigo, { alunoId, focarNaLinha }) => {
      await cliente.invalidateQueries({ queryKey: folhasQueryOptions(aplicada.id).queryKey })
      definirReimprimindo(undefined)
      if (focarNaLinha) linhas.current.get(alunoId)?.focus()
      pdf.mutate({ documento: 'cadernos', alunoId })
    },
    onSettled: () => (trava.current = false),
  })

  function refazerAFolha(alunoId: string, focarNaLinha: boolean): void {
    if (trava.current) return
    trava.current = true
    pdf.reset()
    reimprimir.mutate({ alunoId, focarNaLinha })
  }

  function imprimirTodos(): void {
    pdf.reset()
    pdf.mutate({ documento: 'cadernos' })
  }

  function imprimirAsDiscursivas(): void {
    pdf.reset()
    pdf.mutate({ documento: 'discursivas' })
  }

  function openReimpressao(aluno: AlunoDaReimpressao): void {
    reimprimir.reset()
    definirReimprimindo(aluno)
  }

  return { pdf, reimprimir, reimprimindo, definirReimprimindo, linhas, refazerAFolha, imprimirTodos, imprimirAsDiscursivas, openReimpressao, ocupado: pdf.isPending || reimprimir.isPending }
}
