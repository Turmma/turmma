import {
  ESCOLAS_POR_PAGINA,
  MAXIMA_PAGINA_DO_PAINEL,
  escolasDoPainelResponseSchema,
  funcaoDaEscolaNaOperacaoResponseSchema,
  funcaoDaOperacaoResponseSchema,
  funcoesDaEscolaNaOperacaoResponseSchema,
  funcoesDaOperacaoResponseSchema,
  type ChaveDeFuncao,
  type EscolasDoPainelResponse,
  type FuncaoDaEscolaNaOperacao,
  type FuncaoDaOperacao,
  type MotivoDaTurmma,
} from '@educa/shared'
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { lidoPeloContrato } from '../../api/contrato/resposta-fora-do-contrato'
import { CAMINHO_DAS_ESCOLAS } from './painel'
import { operadorAuthedRequest } from './sessao'

/**
 * As funções de IA na Operação (agentes, F11, 12.0; Tech Spec, seções 4 e 9): o estado de cada função em todas as escolas
 * e numa escola, e as quatro escritas (suspender e retomar, em todas e na escola). Tudo pela sessão do operador, com os
 * contratos de `packages/shared` (regra 00, item 6). As chaves começam por `operacao`, no cache próprio da área, que se
 * esvazia inteiro quando a sessão acaba ou muda de dono: o operador seguinte nunca lê a escola do anterior.
 */

export const CAMINHO_DAS_FUNCOES = '/v1/operacao/funcoes'

/** `GET /v1/operacao/escolas/:id/funcoes` e os dois `POST` da escola. */
export const caminhoDasFuncoesDaEscola = (escolaId: string): string => `${CAMINHO_DAS_ESCOLAS}/${encodeURIComponent(escolaId)}/funcoes`

/** O prefixo de toda consulta das funções: o que uma suspensão ou uma retomada deixa de valer inteiro. */
export const FUNCOES_QUERY_KEY = ['operacao', 'funcoes'] as const

/** `GET /v1/operacao/funcoes`: as sete funções com o estado em todas as escolas. */
export const funcoesDaOperacaoQueryOptions = queryOptions({
  queryKey: [...FUNCOES_QUERY_KEY, 'todas'],
  queryFn: ({ signal }) => operadorAuthedRequest(CAMINHO_DAS_FUNCOES, lidoPeloContrato(funcoesDaOperacaoResponseSchema), { sinal: signal }),
})

/**
 * `GET /v1/operacao/escolas/:id/funcoes`. **O id da escola está na chave**: a leitura da escola A que chega quando a tela já
 * está na B vai para a chave de A e nunca aparece em B.
 */
export function funcoesDaEscolaQueryOptions(escolaId: string) {
  return queryOptions({
    queryKey: [...FUNCOES_QUERY_KEY, 'escola', escolaId],
    queryFn: ({ signal }) => operadorAuthedRequest(caminhoDasFuncoesDaEscola(escolaId), lidoPeloContrato(funcoesDaEscolaNaOperacaoResponseSchema), { sinal: signal }),
  })
}

/** A página seguinte da lista de escolas: só há uma se a atual não chegou ao total e a API ainda aceita a página (`MAXIMA_PAGINA_DO_PAINEL`). */
export function proximaPaginaDasEscolas(ultima: EscolasDoPainelResponse): number | undefined {
  return ultima.pagina * ESCOLAS_POR_PAGINA < ultima.total && ultima.pagina < MAXIMA_PAGINA_DO_PAINEL ? ultima.pagina + 1 : undefined
}

/**
 * As escolas que a busca por nome percorre: a lista de `GET /v1/operacao/escolas`, por nome, **uma página de 25 por vez**. A API
 * não filtra por nome (o contrato da lista é estrito: página e ordem), então a tela lê as páginas que a pessoa pede ("Ler mais") e
 * filtra no navegador as que já leu. O `total` da primeira página é o número de escolas da confirmação de "em todas".
 */
export const escolasDaBuscaQueryOptions = infiniteQueryOptions({
  queryKey: ['operacao', 'escolas', 'busca-das-funcoes'],
  queryFn: ({ signal, pageParam }) =>
    operadorAuthedRequest(`${CAMINHO_DAS_ESCOLAS}?pagina=${String(pageParam)}&ordem=nome`, lidoPeloContrato(escolasDoPainelResponseSchema), { sinal: signal }),
  initialPageParam: 1,
  getNextPageParam: proximaPaginaDasEscolas,
})

/** Onde a suspensão ou a retomada vale: em todas as escolas, ou só na escola do id. */
export type AlvoDaFuncao = { readonly tipo: 'todas' } | { readonly tipo: 'escola'; readonly id: string }

/** A função que a escrita devolveu, com a abrangência em que valeu: a tela troca só a linha dela no cache daquela lista. */
export type FuncaoAlterada =
  | { readonly tipo: 'todas'; readonly funcao: FuncaoDaOperacao }
  | { readonly tipo: 'escola'; readonly escolaId: string; readonly funcao: FuncaoDaEscolaNaOperacao }

const caminhoDaFuncao = (alvo: AlvoDaFuncao, chave: ChaveDeFuncao, acao: 'suspender' | 'retomar'): string =>
  `${alvo.tipo === 'todas' ? CAMINHO_DAS_FUNCOES : caminhoDasFuncoesDaEscola(alvo.id)}/${encodeURIComponent(chave)}/${acao}`

async function escrever(alvo: AlvoDaFuncao, chave: ChaveDeFuncao, acao: 'suspender' | 'retomar', corpo: object): Promise<FuncaoAlterada> {
  const caminho = caminhoDaFuncao(alvo, chave, acao)
  if (alvo.tipo === 'todas') return { tipo: 'todas', funcao: await operadorAuthedRequest(caminho, lidoPeloContrato(funcaoDaOperacaoResponseSchema), { metodo: 'POST', corpo }) }
  return { tipo: 'escola', escolaId: alvo.id, funcao: await operadorAuthedRequest(caminho, lidoPeloContrato(funcaoDaEscolaNaOperacaoResponseSchema), { metodo: 'POST', corpo }) }
}

/** `POST …/funcoes/:chave/suspender`: o motivo é da lista fechada. Suspender o que já está suspenso devolve a função como está. */
export function suspenderFuncaoNaOperacao(alvo: AlvoDaFuncao, chave: ChaveDeFuncao, motivo: MotivoDaTurmma): Promise<FuncaoAlterada> {
  return escrever(alvo, chave, 'suspender', { motivo })
}

/** `POST …/funcoes/:chave/retomar`: só a suspensão da Turmma daquela abrangência; a da coordenação não é alcançada (`NAO_ENCONTRADO`). */
export function retomarFuncaoNaOperacao(alvo: AlvoDaFuncao, chave: ChaveDeFuncao): Promise<FuncaoAlterada> {
  return escrever(alvo, chave, 'retomar', {})
}

/**
 * Troca a função na lista em cache, sem mexer nas outras: a resposta de suspender ou retomar aparece na tela antes de a leitura
 * que a invalida voltar. Lista que não está em cache (a pessoa ficou tempo demais na outra abrangência) não é inventada: a leitura a traz.
 */
export function trocarFuncaoNaLista<F extends { readonly chave: ChaveDeFuncao }>(atual: { readonly funcoes: readonly F[] } | undefined, nova: F): { funcoes: F[] } | undefined {
  return atual === undefined ? undefined : { funcoes: atual.funcoes.map((funcao) => (funcao.chave === nova.chave ? nova : funcao)) }
}
