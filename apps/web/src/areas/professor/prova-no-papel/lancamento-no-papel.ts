import { ErrorCode, type AtividadeAplicada, type MarcaGravada } from '@educa/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type RefObject } from 'react'
import { ApiError } from '../../../api/client'
import { desfazerRespostas, folhasQueryOptions, lancarRespostas } from './api'
import { atividadesAplicadasQueryOptions } from '../atividades/api/atividades'

/** O aluno do painel como estava quando ele abriu: a releitura da lista não o troca por outro. */
export interface AlunoDoLancamento {
  readonly alunoId: string
  readonly nomeNaTela: string
}

export type Lancamento = ReturnType<typeof useLancamentoNoPapel>

/** O `409 LEITURA_DIFERENTE` do lançamento à mão: o aluno já tem respostas com outras marcas, e trocar é decisão de quem lança. */
function isOutrasMarcas(erro: unknown): boolean {
  return erro instanceof ApiError && erro.codigo === ErrorCode.LEITURA_DIFERENTE
}

/** O que o painel já gravou para cada aluno, na memória dele: a folha de lançar à mão reabre com isso marcado (a API não tem leitura das marcas), e o desfazer o esquece. */
function useGravadas() {
  const [gravadas, definirGravadas] = useState<ReadonlyMap<string, readonly MarcaGravada[]>>(() => new Map())
  return {
    gravadas,
    lembrar: (alunoId: string, marcas: readonly MarcaGravada[]) => definirGravadas((antes) => new Map(antes).set(alunoId, marcas)),
    esquecer: (alunoId: string) =>
      definirGravadas((antes) => {
        const depois = new Map(antes)
        depois.delete(alunoId)
        return depois
      }),
  }
}

interface Ganchos {
  /** A resposta que ainda é da tela (o número do pedido é o atual): fecha a folha. */
  readonly aoConcluir: () => void
  /** O `409` que ainda é da tela: abre a pergunta de trocar, com as marcas que a pessoa mandou. */
  readonly aoPerguntar: (marcas: readonly MarcaGravada[]) => void
}

interface Pedidos {
  /** O número que a tela tem agora: sobe a cada abertura e a cada fechamento, e a resposta que chega com um número antigo não mexe na tela. */
  readonly isAtual: (numero: number) => boolean
  /** O pedido terminou: a trava dele sai, e só a dele (o de outra abertura, ainda no ar, continua travado). */
  readonly soltar: (numero: number) => void
}

/** O `PUT`: lembra o que gravou (o servidor gravou, mesmo para a folha que já fechou), relê a lista e só então, se o pedido ainda é o atual, conclui. O `409` do pedido sem `substituir` vira a pergunta. */
function useLancar(aplicadaId: string, { isAtual, soltar }: Pedidos, lembrar: (alunoId: string, marcas: readonly MarcaGravada[]) => void, { aoConcluir, aoPerguntar }: Ganchos) {
  const cliente = useQueryClient()
  const chaveDasFolhas = folhasQueryOptions(aplicadaId).queryKey
  return useMutation({
    mutationFn: ({ alunoId, marcas, substituir }: { readonly pedido: number; readonly alunoId: string; readonly marcas: readonly MarcaGravada[]; readonly substituir: boolean }) =>
      lancarRespostas(aplicadaId, alunoId, marcas, substituir),
    onSuccess: async (_vazio, { pedido: deste, alunoId, marcas }) => {
      lembrar(alunoId, marcas)
      await cliente.invalidateQueries({ queryKey: chaveDasFolhas })
      if (isAtual(deste)) aoConcluir()
    },
    onError: (erro, { pedido: deste, marcas }) => {
      if (!isAtual(deste) || !isOutrasMarcas(erro)) return
      // A situação que a pergunta diz ("lida", "lançada à mão") vem da lista: relida agora, ela já traz a de quem gravou por cima.
      void cliente.invalidateQueries({ queryKey: chaveDasFolhas })
      aoPerguntar(marcas)
    },
    onSettled: (_vazio, _erro, { pedido: deste }) => {
      soltar(deste)
    },
  })
}

/** O `DELETE`: esquece o que lembrava do aluno, relê a lista e, se o pedido ainda é o atual, fecha a confirmação. A atividade também é relida: a contagem de quem tem respostas (ou presença) é dela. */
function useDesfazer({ id: aplicadaId, turmaId }: AtividadeAplicada, { isAtual, soltar }: Pedidos, esquecer: (alunoId: string) => void, aoConcluir: () => void) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ alunoId }: { readonly pedido: number; readonly alunoId: string }) => desfazerRespostas(aplicadaId, alunoId),
    onSuccess: async (_vazio, { pedido: deste, alunoId }) => {
      esquecer(alunoId)
      void cliente.invalidateQueries({ queryKey: atividadesAplicadasQueryOptions(turmaId).queryKey })
      await cliente.invalidateQueries({ queryKey: folhasQueryOptions(aplicadaId).queryKey })
      if (isAtual(deste)) aoConcluir()
    },
    onSettled: (_vazio, _erro, { pedido: deste }) => {
      soltar(deste)
    },
  })
}

/** O foco de quem abriu saiu da página (o "Desfazer leitura" some com a leitura desfeita): vai ao cartão do aluno, que aceita foco por código; sem cartão, à reserva do painel. */
function focarNoCartao(linhas: RefObject<Map<string, HTMLLIElement>>, alunoId: string, reserva: () => void): () => void {
  return () => {
    // O mapa guarda a linha que já saiu da página (o `ref` não a tira): só a que continua nela aceita o foco.
    const linha = linhas.current.get(alunoId)
    if (linha?.isConnected === true) linha.focus()
    else reserva()
  }
}

/**
 * O que o painel faz com as respostas de um aluno (prova-no-papel, 13.0; RF12): lançar à mão, na folha de baixo, e desfazer a leitura, com a confirmação antes.
 *
 * - **Cada abertura é um pedido novo.** `pedido` sobe a cada abertura e a cada fechamento, e a resposta que chega com um número antigo **não mexe na tela**: a folha fechada não reabre com o salvar atrasado, e o aluno
 *   de antes não deixa marca nem erro no de agora. O que o servidor gravou continua gravado, e por isso a lista é relida mesmo assim.
 * - **O `409` vira a pergunta, e só ele.** O corpo do `409` não é lido: o texto diz "lida" ou "lançada à mão" pela situação do aluno na lista (relida na hora). Confirmar manda as mesmas marcas com `substituir`; qualquer outra
 *   falha é "Não foi possível salvar…", no lugar em que a pessoa está (a folha, ou a pergunta).
 * - **Um pedido por vez, por abertura**: o clique duplo em "Salvar" ou em "Desfazer leitura" manda um pedido só (a trava vale antes de o botão desligar).
 * - **O que a folha mostra ao reabrir** é o que este painel já gravou para o aluno (`gravadas`): não existe leitura das marcas no servidor, e o `409` não as traz à tela. Sai da memória com o painel, e o desfazer o
 *   esquece. O servidor é quem confere: marcas diferentes das gravadas por outro caminho voltam como a pergunta de trocar.
 */
export function useLancamentoNoPapel(aplicada: AtividadeAplicada, linhas: RefObject<Map<string, HTMLLIElement>>) {
  const [lancando, definirLancando] = useState<AlunoDoLancamento | undefined>(undefined)
  const [trocando, definirTrocando] = useState<readonly MarcaGravada[] | undefined>(undefined)
  const [desfazendo, definirDesfazendo] = useState<AlunoDoLancamento | undefined>(undefined)
  const { gravadas, lembrar, esquecer } = useGravadas()
  const pedido = useRef(0)
  const trava = useRef(new Set<number>())
  const pedidos: Pedidos = {
    isAtual: (numero) => pedido.current === numero,
    soltar: (numero) => trava.current.delete(numero),
  }
  const lancar = useLancar(aplicada.id, pedidos, lembrar, {
    aoConcluir: () => definirLancando(undefined),
    aoPerguntar: definirTrocando,
  })
  const desfazer = useDesfazer(aplicada, pedidos, esquecer, () => definirDesfazendo(undefined))
  // O pedido do último `PUT` que falhou: dele se lê se foi o "Salvar" da folha ou o "Trocar" da pergunta.
  const pedidoQueFalhou = lancar.isError ? lancar.variables : undefined

  /** Quem abre ou fecha qualquer folha ou confirmação encerra o pedido anterior: a resposta dele já não é da tela. */
  function recomecar(): void {
    pedido.current += 1
    lancar.reset()
    desfazer.reset()
    definirTrocando(undefined)
  }

  function openLancamento(aluno: AlunoDoLancamento): void {
    recomecar()
    definirLancando(aluno)
  }

  function closeLancamento(): void {
    recomecar()
    definirLancando(undefined)
  }

  function openDesfazer(aluno: AlunoDoLancamento): void {
    recomecar()
    definirDesfazendo(aluno)
  }

  function closeDesfazer(): void {
    recomecar()
    definirDesfazendo(undefined)
  }

  /** "Salvar" da folha e "Trocar" da pergunta: o mesmo pedido, o segundo com `substituir`. */
  function save(aluno: AlunoDoLancamento, marcas: readonly MarcaGravada[], substituir: boolean): void {
    if (trava.current.has(pedido.current)) return
    trava.current.add(pedido.current)
    lancar.mutate({ pedido: pedido.current, alunoId: aluno.alunoId, marcas, substituir })
  }

  function confirmarDesfazer(aluno: AlunoDoLancamento): void {
    if (trava.current.has(pedido.current)) return
    trava.current.add(pedido.current)
    desfazer.mutate({ pedido: pedido.current, alunoId: aluno.alunoId })
  }

  return {
    lancando,
    trocando,
    desfazendo,
    gravadas,
    lancar,
    desfazer,
    openLancamento,
    closeLancamento,
    /** "Cancelar" na pergunta de trocar: a folha continua aberta, com o que foi marcado, e o pedido que gerou a pergunta já não é de ninguém. */
    closeTroca: recomecar,
    openDesfazer,
    closeDesfazer,
    save,
    confirmarDesfazer,
    focarNoCartao: (alunoId: string, reserva: () => void) => focarNoCartao(linhas, alunoId, reserva),
    /** A falha que a folha mostra: a do "Salvar" que não é a pergunta (o `409` do primeiro pedido é a pergunta, e não falha). */
    falhaDaFolha: pedidoQueFalhou?.substituir === false && !isOutrasMarcas(lancar.error),
    /** A falha da pergunta: o "Trocar" que não gravou, qualquer que seja o erro (o `409` de quem já manda `substituir` também é falha). */
    falhaDaTroca: pedidoQueFalhou?.substituir === true,
  }
}
