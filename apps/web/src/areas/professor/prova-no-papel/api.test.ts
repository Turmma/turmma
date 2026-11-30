import { describe, expect, it, vi } from 'vitest'

const sessao = vi.hoisted(() => ({ usuarioId: 'u1' as string | null }))
vi.mock('../../../api/sessao', () => ({
  quemEstaNaSessao: () => (sessao.usuarioId === null ? undefined : { usuarioId: sessao.usuarioId }),
  authedGet: vi.fn(),
  authedRequest: vi.fn(),
}))

const { authedRequest } = await import('../../../api/sessao')
const { folhasQueryOptions, readFolha } = await import('./api')

/**
 * A chave das folhas (prova-no-papel, 12.0): a lista é de uma aplicação e de uma pessoa, e sai da memória com o painel. Quem troca a chave por uma sem a pessoa ou sem a aplicação
 * deixa a segunda pessoa na mesma aba ler a lista da anterior, e a resposta atrasada de outra prova cair nesta.
 */
describe('folhasQueryOptions', () => {
  it('a chave leva a aplicação: duas provas, duas listas', () => {
    expect(folhasQueryOptions('a1').queryKey).not.toEqual(folhasQueryOptions('a2').queryKey)
  })

  it('a chave leva a pessoa da sessão: a segunda pessoa na mesma aba não lê a lista da anterior', () => {
    sessao.usuarioId = 'u1'
    const primeira = folhasQueryOptions('a1').queryKey
    sessao.usuarioId = 'u2'
    const segunda = folhasQueryOptions('a1').queryKey
    sessao.usuarioId = 'u1'
    expect(primeira).not.toEqual(segunda)
  })

  it('sem sessão a chave ainda existe, com a pessoa em branco, e a lista sai da memória com o painel (`gcTime: 0`)', () => {
    sessao.usuarioId = null
    const opcoes = folhasQueryOptions('a1')
    sessao.usuarioId = 'u1'
    expect(opcoes.queryKey).toContain(null)
    expect(opcoes.gcTime).toBe(0)
  })
})

/** O `PUT` da leitura (prova-no-papel, 15.0): o código vai na rota, codificado, e o corpo é o que a tela montou, sem nada a mais. */
describe('readFolha', () => {
  it('manda um PUT à rota da folha, com o código codificado e o corpo como veio', async () => {
    const corpo = { marcas: [{ posicao: 1, marca: 'A' as const, conferida: false }], substituir: false }
    await readFolha('a1', 'AB/CD?', corpo)
    expect(vi.mocked(authedRequest)).toHaveBeenCalledWith('/v1/atividades-aplicadas/a1/papel/leituras/AB%2FCD%3F', expect.anything(), { metodo: 'PUT', corpo })
  })
})
