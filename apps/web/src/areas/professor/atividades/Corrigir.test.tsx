// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { createQueryClient } from '../../../api/query-client'
import { DISCURSIVAS_QUERY_KEY } from '../../../api/chaves-do-professor'
import Corrigir from './Corrigir'

/**
 * "Corrigir" a discursiva e a redação (discursiva-e-redacao, 13.0; RF12, RF13, RF14): a resposta em que a tela abre, a cega, a em branco, o salvar e o que a tela faz quando ele falha ou chega tarde. A rede é falsa e responde por caminho; a tela, o cliente de
 * consultas e o `wouter` são os da aba. A medida da tela de trabalho, os alvos de 44 px, o recomeço de outra pessoa e a troca de escola são do e2e (`e2e/professor-corrigir.spec.ts`).
 */
const trocasDeSessao = vi.hoisted(() => new Set<() => void>())
vi.mock('../../../api/sessao', async (importar) => ({
  ...(await importar<Record<string, unknown>>()),
  aoTrocarDeSessao: (ouvinte: () => void) => {
    trocasDeSessao.add(ouvinte)
    return () => trocasDeSessao.delete(ouvinte)
  },
}))
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const ATIVIDADE = id(1)
const AGORA = '2026-12-06T12:00:00.000Z'
const ref = (n: number) => n.toString(16).padStart(32, '0')
const nivel = (nome: string) => ({ nome, descricao: `Descrição do nível ${nome}.` })
const QUESTAO = {
  formato: 'discursiva',
  enunciado: 'Explique o balanceamento de uma equação.',
  limiteDeCaracteres: 800,
  rubrica: { criterios: [{ nome: 'Argumentação', niveis: [nivel('0'), nivel('1'), nivel('2')] }, { nome: 'Coesão', niveis: [nivel('0'), nivel('1')] }] },
}
const CORRECAO = { niveis: [2, 1], devolutiva: 'Bom trabalho.', corrigidaEm: AGORA, aprovada: false }
const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
const caminhoDaLista = `/v1/atividades-aplicadas/${ATIVIDADE}/discursivas/4/respostas`
const caminhoDoSalvar = (n: number) => `${caminhoDaLista}/${ref(n)}`

type Resposta = { ref: string; ordem: number; texto: string; emBranco: boolean; correcao?: typeof CORRECAO | { niveis: null; devolutiva: string | null; corrigidaEm: string; aprovada: boolean }; aluno?: { id: string; nome: string } }
const escrita = (n: number, extra: Partial<Resposta> = {}): Resposta => ({ ref: ref(n), ordem: n, texto: `Texto sintético da resposta ${String(n)}.`, emBranco: false, ...extra })
const brancas = (n: number): Resposta => ({ ref: ref(n), ordem: n, texto: '', emBranco: true })
const lista = (respostas: readonly Resposta[], extra: { cega?: boolean; revelada?: boolean } = {}) => ({ cega: true, revelada: false, ...extra, questao: QUESTAO, respostas })
/** Três corrigidas, a quarta e a quinta esperando, a sexta em branco. */
const seis = () => lista([escrita(1, { correcao: CORRECAO }), escrita(2, { correcao: CORRECAO }), escrita(3, { correcao: CORRECAO }), escrita(4), escrita(5), brancas(6)])

/** Um salvar que fica no ar até o caso liberá-lo: a `segurar` da rede falsa só vale sem resposta por caminho, e o `instalar` responde por caminho. */
function seguraOSalvar(): { readonly resposta: Promise<FakeResponse>; readonly liberar: (resposta: FakeResponse) => void } {
  let liberar: (resposta: FakeResponse) => void = () => undefined
  const resposta = new Promise<FakeResponse>((resolver) => (liberar = resolver))
  return { resposta, liberar: (r) => liberar(r) }
}

type Preparada = FakeResponse | (() => FakeResponse | Promise<FakeResponse>)

/** A leitura e, por padrão, um salvar que dá certo em qualquer resposta; `doSalvar` troca o da resposta 4, que é a em que a tela abre. */
function instalar(rede: FakeNetwork, doLista: Preparada = () => ok(seis()), doSalvar: Preparada = () => ok({ ref: ref(4), correcao: CORRECAO })): void {
  rede.responderPor(caminhoDaLista, doLista)
  rede.responderPor(caminhoDoSalvar(4), doSalvar)
  for (let n = 1; n <= 8; n += 1) rede.responderPor(caminhoDoSalvar(n), () => ok({ ref: ref(n), correcao: CORRECAO }))
}

function montar() {
  const localizacao = memoryLocation({ path: `/corrigir/${ATIVIDADE}/4`, record: true })
  const tela = renderScreen(
    <Router hook={localizacao.hook}>
      <Corrigir atividadeAplicadaId={ATIVIDADE} numero="4" />
    </Router>,
  )
  return { localizacao, ...tela }
}

const titulo = () => screen.findByRole('heading', { level: 2, name: /^Resposta \d+$/ })
const salvamentos = () => (fetch as ReturnType<typeof vi.fn>).mock.calls.filter(([caminho, opcoes]) => (opcoes as RequestInit | undefined)?.method === 'PUT' && String(caminho).includes('/respostas/'))
const leituras = () => (fetch as ReturnType<typeof vi.fn>).mock.calls.filter(([caminho, opcoes]) => String(caminho).endsWith('/respostas') && (opcoes as RequestInit | undefined)?.method !== 'PUT')
const corpoDoSalvamento = (indice = 0) => JSON.parse(String((salvamentos()[indice]?.[1] as RequestInit).body)) as unknown
const marcar = async (usuario: ReturnType<typeof userEvent.setup>, criterio: string, nivelNome: string) => {
  const grupo = screen.getByRole('group', { name: criterio })
  await usuario.click(within(grupo).getByRole('radio', { name: new RegExp(`^${nivelNome}: `) }))
}
const principal = () => screen.getByRole('button', { name: /^(Salvar e ir para a próxima|Salvar e voltar à correção|Ir para a próxima|Voltar à correção|Salvando…)$/ })

beforeEach(() => {
  // A tela de trabalho muda de forma com a largura; o `jsdom` não tem `matchMedia`, e a barra presa mede a si mesma.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('Corrigir: os estados', () => {
  it('carregando; depois, com dado, na primeira que espera correção', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const leitura = rede.segurar()
    montar()
    expect(screen.getByRole('heading', { level: 1, name: 'Corrigir a questão 4' })).toBeTruthy()
    expect(await screen.findByText('Carregando as respostas…')).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Correção da resposta' })).toBeNull()
    await act(async () => leitura.liberar(ok(seis())))
    expect((await titulo()).textContent).toBe('Resposta 4')
    expect(screen.queryByText('Carregando as respostas…')).toBeNull()
  })

  it('a redação mostra o tema, o gênero e o texto motivador, recolhidos; a discursiva, só o enunciado', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const redacao = { formato: 'redacao', enunciado: 'Tema sintético.', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', limiteDeCaracteres: 5000, rubrica: QUESTAO.rubrica }
    instalar(rede, () => ok({ ...lista([escrita(4)]), questao: redacao }))
    montar()
    await titulo()
    expect(screen.getByRole('heading', { level: 1, name: 'Corrigir a redação' })).toBeTruthy()
    await usuario.click(screen.getByText('Tema e texto motivador'))
    expect(screen.getByText('Tema sintético.')).toBeTruthy()
    expect(screen.getByText(/Artigo de opinião/)).toBeTruthy()
    expect(screen.getByText('Texto motivador sintético.')).toBeTruthy()
  })

  it('a discursiva não mostra gênero nem texto motivador', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await titulo()
    expect(screen.getByText('Enunciado')).toBeTruthy()
    expect(screen.queryByText(/Gênero/)).toBeNull()
    expect(screen.queryByText('Tema e texto motivador')).toBeNull()
  })

  it('vazio: "Nenhuma resposta nesta questão", só depois da leitura terminada e sem erro', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lista([])))
    montar()
    expect(screen.queryByText('Nenhuma resposta nesta questão')).toBeNull()
    expect(await screen.findByText('Nenhuma resposta nesta questão')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('link', { name: 'Voltar para a correção' })).toBeTruthy()
  })

  it('erro: a mensagem do catálogo e "Tentar de novo", que lê de novo; o vazio não aparece com o erro', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let falha = true
    instalar(rede, () => (falha ? erro(429, 'LIMITE_EXCEDIDO') : ok(seis())))
    montar()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByText('Nenhuma resposta nesta questão')).toBeNull()
    falha = false
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect((await titulo()).textContent).toBe('Resposta 4')
  })

  it('a correção que não existe (a atividade aberta, a turma de outra pessoa, a questão que não é discursiva) responde igual', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => erro(404, 'NAO_ENCONTRADO'))
    montar()
    expect(await screen.findByText('Esta correção não está disponível')).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Correção da resposta' })).toBeNull()
  })

  it('o número do endereço que não é de questão não chama a API', async () => {
    const rede = fakeNetwork()
    renderScreen(
      <Router hook={memoryLocation({ path: '/corrigir/x/0' }).hook}>
        <Corrigir atividadeAplicadaId={ATIVIDADE} numero="0" />
      </Router>,
    )
    expect(await screen.findByText('Esta correção não está disponível')).toBeTruthy()
    expect(rede.chamadas).toHaveLength(0)
  })
})

describe('Corrigir: a resposta, às cegas', () => {
  it('abre na 4ª quando 3 estão corrigidas, com "4 de 6", a rubrica em rádios e o enunciado', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    expect((await titulo()).textContent).toBe('Resposta 4')
    expect(screen.getByText('4 de 6')).toBeTruthy()
    expect(screen.getByText('Texto sintético da resposta 4.')).toBeTruthy()
    expect(screen.getByText('Explique o balanceamento de uma equação.')).toBeTruthy()
    // Um `fieldset` por critério, com um rádio por nível, nenhum marcado.
    expect(screen.getAllByRole('group', { name: /^(Argumentação|Coesão)$/ })).toHaveLength(2)
    expect(screen.getAllByRole('radio')).toHaveLength(5)
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(0)
  })

  it('cega: "Resposta 7", e nenhum nome, id de aluno nem a frase de revelar em nenhum lugar da tela; revelada, o nome vem com a resposta', async () => {
    const rede = fakeNetwork()
    const sete = escrita(7)
    instalar(rede, () => ok(lista([sete])))
    const { unmount } = montar()
    expect((await titulo()).textContent).toBe('Resposta 7')
    expect(screen.getByText(/Correção às cegas/)).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/Aluno:|Maria Sintética/)
    unmount()

    const rede2 = fakeNetwork()
    instalar(rede2, () => ok(lista([escrita(7, { aluno: { id: id(31), nome: 'Maria Sintética' } })], { revelada: true })))
    montar()
    expect((await titulo()).textContent).toBe('Resposta 7')
    expect(screen.getByText('Maria Sintética')).toBeTruthy()
    expect(screen.queryByText(/Correção às cegas/)).toBeNull()
  })

  it('em branco: "Sem resposta", nenhum rádio para marcar, e a devolutiva é aceita e vai sem níveis', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(lista([brancas(6), escrita(7)])))
    montar()
    expect((await titulo()).textContent).toBe('Resposta 7')
    await usuario.click(screen.getByRole('button', { name: 'Anterior' }))
    expect((await titulo()).textContent).toBe('Resposta 6')
    expect(screen.getByText(/^Sem resposta:/)).toBeTruthy()
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
    // Sem devolutiva e sem correção anterior, não há o que salvar: o botão só segue.
    expect(principal().textContent).toBe('Ir para a próxima')
    await usuario.type(screen.getByLabelText('Devolutiva para o aluno'), 'Você não respondeu.')
    expect(principal().textContent).toBe('Salvar e ir para a próxima')
    await usuario.click(principal())
    await waitFor(() => expect(salvamentos()).toHaveLength(1))
    expect(salvamentos()[0]?.[0]).toBe(caminhoDoSalvar(6))
    expect(corpoDoSalvamento()).toEqual({ niveis: null, devolutiva: 'Você não respondeu.' })
  })
})

describe('Corrigir: salvar', () => {
  it('a resposta escrita só salva com um nível em cada critério, e diz o que falta', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await titulo()
    const botao = principal() as HTMLButtonElement
    expect(botao.disabled).toBe(true)
    expect(screen.getByText('Marque um nível em cada critério para salvar.')).toBeTruthy()
    await marcar(usuario, 'Argumentação', '2')
    expect((principal() as HTMLButtonElement).disabled).toBe(true)
    await marcar(usuario, 'Coesão', '0')
    expect((principal() as HTMLButtonElement).disabled).toBe(false)
  })

  it('devolutiva vazia com os níveis marcados avisa, e salva sem travar, com a devolutiva nula', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '1')
    await marcar(usuario, 'Coesão', '1')
    expect(screen.getByText(/Sem devolutiva: o aluno verá só os níveis/)).toBeTruthy()
    await usuario.click(principal())
    await waitFor(() => expect(salvamentos()).toHaveLength(1))
    expect(corpoDoSalvamento()).toEqual({ niveis: [1, 1], devolutiva: null })
  })

  it('"Salvar e ir para a próxima" grava a resposta aberta, mostra a seguinte sem o que foi marcado na anterior, e leva o foco ao título dela', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '2')
    await marcar(usuario, 'Coesão', '1')
    await usuario.type(screen.getByLabelText('Devolutiva para o aluno'), 'Boa estrutura.')
    await usuario.click(principal())
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Resposta 5' })).toBeTruthy())
    expect(salvamentos()[0]?.[0]).toBe(caminhoDoSalvar(4))
    expect(corpoDoSalvamento()).toEqual({ niveis: [2, 1], devolutiva: 'Boa estrutura.' })
    // Ainda há resposta esperando: a lista não é relida (a leitura só volta quando a última que esperava é corrigida, para trazer o nome).
    expect(leituras()).toHaveLength(1)
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Resposta 5' }))
    expect(screen.getByText('Texto sintético da resposta 5.')).toBeTruthy()
    expect(screen.queryByText('Texto sintético da resposta 4.')).toBeNull()
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(0)
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('')
    // Voltar à anterior mostra o que foi salvo nela, não o que ficou na tela.
    await usuario.click(screen.getByRole('button', { name: 'Anterior' }))
    expect((await titulo()).textContent).toBe('Resposta 4')
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(2)
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('Bom trabalho.')
  })

  it('o que foi marcado numa resposta e não salvo fica com ela quando a professora vai e volta', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '1')
    await usuario.type(screen.getByLabelText('Devolutiva para o aluno'), 'Rascunho.')
    await usuario.click(screen.getByRole('button', { name: 'Deixar para depois' }))
    expect((await titulo()).textContent).toBe('Resposta 5')
    await usuario.click(screen.getByRole('button', { name: 'Anterior' }))
    expect((await titulo()).textContent).toBe('Resposta 4')
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('Rascunho.')
    expect(salvamentos()).toHaveLength(0)
  })

  it('a lista relida sem a resposta aberta leva à primeira que espera, diz isso, leva o foco ao título dela e não carrega o que estava escrito', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, () => ok(++leituras === 1 ? seis() : lista([escrita(1, { correcao: CORRECAO }), escrita(2, { correcao: CORRECAO }), escrita(3, { correcao: CORRECAO }), escrita(5), brancas(6)])))
    const cliente = createQueryClient()
    render(
      <QueryClientProvider client={cliente}>
        <Router hook={memoryLocation({ path: `/corrigir/${ATIVIDADE}/4`, record: true }).hook}>
          <Corrigir atividadeAplicadaId={ATIVIDADE} numero="4" />
        </Router>
      </QueryClientProvider>,
    )
    await titulo()
    await marcar(usuario, 'Argumentação', '1')
    await usuario.type(screen.getByLabelText('Devolutiva para o aluno'), 'Rascunho da quarta.')
    // A quarta saiu da lista (a tentativa foi apagada): a tela abre a primeira que espera, e nada do que estava escrito passa para ela.
    await act(() => cliente.invalidateQueries({ queryKey: DISCURSIVAS_QUERY_KEY }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Resposta 5' })).toBeTruthy())
    expect(screen.getByText('Esta resposta não está mais na lista. A tela abriu a primeira que espera correção.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Resposta 5' }))
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('')
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(0)
    expect(leituras).toBe(2)
  })

  it('a última resposta salva e volta à correção, no lugar de ir para uma próxima que não existe', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(lista([escrita(1)])))
    const { localizacao } = montar()
    await titulo()
    expect(screen.queryByRole('button', { name: 'Deixar para depois' })).toBeNull()
    expect((screen.getByRole('button', { name: 'Anterior' }) as HTMLButtonElement).disabled).toBe(true)
    await marcar(usuario, 'Argumentação', '0')
    await marcar(usuario, 'Coesão', '0')
    await usuario.click(screen.getByRole('button', { name: 'Salvar e voltar à correção' }))
    await waitFor(() => expect(localizacao.history?.at(-1)).toBe(`/aprovar/${ATIVIDADE}`))
  })

  it('erro ao salvar: diz que pode ter gravado, deixa o que foi escrito e a resposta aberta, e salvar de novo grava', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let falha = true
    instalar(rede, undefined, () => (falha ? erro(503, 'TEMPO_ESGOTADO') : ok({ ref: ref(4), correcao: CORRECAO })))
    montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '2')
    await marcar(usuario, 'Coesão', '1')
    await usuario.type(screen.getByLabelText('Devolutiva para o aluno'), 'Texto que não pode se perder.')
    await usuario.click(principal())
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toMatch(/pode ter sido/)
    expect(screen.getByRole('heading', { level: 2, name: 'Resposta 4' })).toBeTruthy()
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('Texto que não pode se perder.')
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(2)
    falha = false
    await usuario.click(principal())
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Resposta 5' })).toBeTruthy())
    expect(salvamentos()).toHaveLength(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('o erro do salvar é da resposta que falhou: na outra o alerta não aparece, e ao voltar a ela o alerta e o rascunho estão lá', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, undefined, () => erro(503, 'TEMPO_ESGOTADO'))
    montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '1')
    await marcar(usuario, 'Coesão', '0')
    await usuario.type(screen.getByLabelText('Devolutiva para o aluno'), 'Texto da quarta.')
    await usuario.click(principal())
    expect((await screen.findByRole('alert')).textContent).toMatch(/pode ter sido/)
    await usuario.click(screen.getByRole('button', { name: 'Deixar para depois' }))
    expect((await titulo()).textContent).toBe('Resposta 5')
    expect(screen.queryByRole('alert')).toBeNull()
    await usuario.click(screen.getByRole('button', { name: 'Anterior' }))
    expect((await titulo()).textContent).toBe('Resposta 4')
    expect((await screen.findByRole('alert')).textContent).toMatch(/pode ter sido/)
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('Texto da quarta.')
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(2)
  })

  it('dois cliques seguidos em "Salvar e ir para a próxima" mandam um pedido só', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '1')
    await marcar(usuario, 'Coesão', '1')
    const botao = principal()
    fireEvent.click(botao)
    fireEvent.click(botao)
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Resposta 5' })).toBeTruthy())
    expect(salvamentos()).toHaveLength(1)
  })

  it('a lista relida com o salvar no ar não desfaz a correção que já estava lá: o salvar entra sobre a lista de agora', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let leituras = 0
    const salva = seguraOSalvar()
    const comAQuintaCorrigida = lista([escrita(1, { correcao: CORRECAO }), escrita(2, { correcao: CORRECAO }), escrita(3, { correcao: CORRECAO }), escrita(4), escrita(5, { correcao: CORRECAO }), brancas(6)])
    instalar(rede, () => ok(++leituras === 1 ? seis() : comAQuintaCorrigida), () => salva.resposta)
    const cliente = createQueryClient()
    render(
      <QueryClientProvider client={cliente}>
        <Router hook={memoryLocation({ path: `/corrigir/${ATIVIDADE}/4`, record: true }).hook}>
          <Corrigir atividadeAplicadaId={ATIVIDADE} numero="4" />
        </Router>
      </QueryClientProvider>,
    )
    await titulo()
    await marcar(usuario, 'Argumentação', '2')
    await marcar(usuario, 'Coesão', '1')
    await usuario.click(principal())
    await waitFor(() => expect(salvamentos()).toHaveLength(1))
    // Outra janela corrigiu a quinta enquanto o pedido da quarta está no ar: a leitura nova chega antes da resposta dele.
    await act(() => cliente.invalidateQueries({ queryKey: DISCURSIVAS_QUERY_KEY }))
    await waitFor(() => expect(leituras).toBe(2))
    await act(async () => salva.liberar(ok({ ref: ref(4), correcao: CORRECAO })))
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Resposta 5' })).toBeTruthy())
    // A quinta continua corrigida: o que o salvar da quarta gravou no cache não trouxe de volta a lista da hora do clique.
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(2)
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('Bom trabalho.')
  })

  it('o salvar que volta depois de a professora sair da tela não leva a tela a lugar nenhum', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    // Uma resposta só: salvar a última leva de volta à correção, e é esse passo que o salvar atrasado não pode dar.
    const salva = seguraOSalvar()
    instalar(rede, () => ok(lista([escrita(4)])), () => salva.resposta)
    const { localizacao, unmount } = montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '2')
    await marcar(usuario, 'Coesão', '1')
    // O primeiro pedido a ficar de pé é o salvar: a leitura já respondeu.
    const chamadasAntes = rede.chamadas.length
    await usuario.click(principal())
    await waitFor(() => expect(rede.chamadas.length).toBeGreaterThan(chamadasAntes))
    const caminhoAntes = localizacao.history?.at(-1)
    unmount()
    await act(async () => salva.liberar(ok({ ref: ref(4), correcao: CORRECAO })))
    expect(localizacao.history?.at(-1)).toBe(caminhoAntes)
  })

  it('o salvar que volta depois de a escola trocar não grava o que a professora via, nem a leva à próxima', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const salva = seguraOSalvar()
    instalar(rede, undefined, () => salva.resposta)
    montar()
    await titulo()
    await marcar(usuario, 'Argumentação', '2')
    await marcar(usuario, 'Coesão', '1')
    await usuario.type(screen.getByLabelText('Devolutiva para o aluno'), 'Rascunho da escola de antes.')
    const chamadasAntes = rede.chamadas.length
    await usuario.click(principal())
    await waitFor(() => expect(rede.chamadas.length).toBeGreaterThan(chamadasAntes))
    // A sessão muda de dono com o pedido no ar (D87): o rascunho sai, e o que o servidor responder depois não mexe na tela de agora.
    act(() => trocasDeSessao.forEach((ouvinte) => ouvinte()))
    await act(async () => salva.liberar(ok({ ref: ref(4), correcao: CORRECAO })))
    expect((await titulo()).textContent).toBe('Resposta 4')
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).value).toBe('')
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(0)
  })

  it('a resposta já aprovada não se muda por aqui: rádios e devolutiva fechados, e o botão só segue', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lista([escrita(1, { correcao: { ...CORRECAO, aprovada: true } }), escrita(2)])))
    montar()
    expect((await titulo()).textContent).toBe('Resposta 2')
    const usuario = userEvent.setup()
    await usuario.click(screen.getByRole('button', { name: 'Anterior' }))
    expect((await titulo()).textContent).toBe('Resposta 1')
    expect(screen.getByText(/Esta correção já foi aprovada/)).toBeTruthy()
    expect((screen.getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement).readOnly).toBe(true)
    expect(screen.getAllByRole('radio').every((radio) => radio.matches(':disabled'))).toBe(true)
    expect(principal().textContent).toBe('Ir para a próxima')
    // O botão só segue: abre a seguinte e não grava nada.
    await usuario.click(principal())
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Resposta 2' })).toBeTruthy())
    expect(salvamentos()).toHaveLength(0)
  })
})

describe('Corrigir: nada de nota', () => {
  it('nenhum texto da tela fala em nota, conceito ou pontuação, e a IA não aparece', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await titulo()
    expect(document.body.textContent).not.toMatch(/\b(nota|notas|conceito|pontuação|pontos)\b/i)
    expect(document.querySelector('[data-selo-ia]')).toBeNull()
  })
})
