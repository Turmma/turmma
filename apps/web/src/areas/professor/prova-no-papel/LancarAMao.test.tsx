// @vitest-environment jsdom
import type { AtividadeAplicada, FolhasResponse } from '@educa/shared'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { PainelNoPapel } from './PainelNoPapel'

/**
 * Lançar à mão e desfazer a leitura (prova-no-papel, 13.0; RF12): a folha de baixo com uma linha por posição do caderno, o `409` que vira a pergunta, o salvar que falha, o que sobra de um aluno no outro e o desfazer com a
 * confirmação antes. Montado pelo painel, que é onde os botões moram; a rede é falsa e o resto é o código de verdade.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const APLICADA: AtividadeAplicada = {
  id: id(1),
  artefatoId: id(2),
  turmaId: id(3),
  titulo: 'Prova de estequiometria',
  avaliativa: true,
  estado: 'aberta',
  questoes: 3,
  aplicadaEm: '2026-11-24T12:00:00.000Z',
  encerradaEm: null,
  janela: { abreEm: '2026-11-24T13:00:00.000Z', fechaEm: '2026-11-24T14:40:00.000Z' },
  duracaoMin: null,
  comTempoAdicional: 0,
  participacao: { alunos: 4, iniciaram: 0, enviaram: 0 },
  entrega: null,
  modo: 'papel_foto',
  versoes: 2,
}
const ENCERRADA: AtividadeAplicada = { ...APLICADA, estado: 'encerrada', encerradaEm: '2026-11-24T14:00:00.000Z' }
const BASE = `/v1/atividades-aplicadas/${APLICADA.id}/papel`
const FOLHAS = `${BASE}/folhas`

type Aluno = FolhasResponse['alunos'][number]
const aluno = (n: number, nome: string, situacao: Aluno['situacao']): Aluno => ({ alunoId: id(100 + n), nome, situacao, ...(situacao === 'sem_folha' ? {} : { codigo: `ABCDEFGHJK${String(10 + n)}` }) })
const respostasDe = (n: number) => `${BASE}/alunos/${id(100 + n)}/respostas`
const ANA = aluno(1, 'Ana Souza', 'lida')
const BIA = aluno(2, 'Bia Lima', 'falta')
const CAIO = aluno(3, 'Caio Rocha', 'manual')
const DORA = aluno(4, 'Dora Alves', 'sem_folha')
const TURMA: Aluno[] = [ANA, BIA, CAIO, DORA]
function lista(alunos: readonly Aluno[]): FakeResponse {
  const quantos = (situacao: Aluno['situacao']) => alunos.filter((item) => item.situacao === situacao).length
  return { status: 200, corpo: { questoes: APLICADA.questoes, alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } } }
}
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
const SEM_CONTEUDO: FakeResponse = { status: 204 }
const OUTRAS_MARCAS = erro(409, 'LEITURA_DIFERENTE')
const FALHA = erro(500, 'ERRO_INTERNO')
const TEXTO_DO_ERRO = 'Não foi possível salvar. Tente de novo em instantes.'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta === '(min-width: 768px)', media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function montar(aplicada: AtividadeAplicada = APLICADA, focoDeReserva: () => void = () => undefined) {
  return renderScreen(<PainelNoPapel aplicada={aplicada} focoDeReserva={focoDeReserva} />)
}
const cartao = (nome: string) => screen.getByText(nome).closest('li') as HTMLElement
const chamadas = (rede: FakeNetwork, metodo: string, caminho: string) => rede.chamadas.filter((chamada) => chamada.metodo === metodo && chamada.caminho === caminho)
const folha = () => screen.getByRole('dialog', { name: 'Lançar à mão' })
const questao = (n: number) => within(folha()).getByRole('group', { name: new RegExp(`^Questão ${String(n)}( ·.*)?$`) })
const marcar = async (usuario: ReturnType<typeof userEvent.setup>, n: number, opcao: string) => usuario.click(within(questao(n)).getByRole('radio', { name: opcao }))
const salvar = () => within(folha()).getByRole('button', { name: /^Salvar$|^Salvando…$/ })
const abrirDe = async (usuario: ReturnType<typeof userEvent.setup>, nome: string) => usuario.click(within(cartao(nome)).getByRole('button', { name: /^Lançar à mão/ }))

/** Os corpos que a peça mandou ao caminho, lidos do `fetch` que a rede falsa instalou (ela não os guarda). */
function corposDe(metodo: string, caminho: string): unknown[] {
  const fetchFalso = globalThis.fetch as unknown as { mock: { calls: [string, RequestInit | undefined][] } }
  return fetchFalso.mock.calls.filter(([alvo, opcoes]) => alvo === caminho && opcoes?.method === metodo).map(([, opcoes]) => JSON.parse(String(opcoes?.body)) as unknown)
}

/** Marca as três questões com letras diferentes e em posições que uma permutação mudaria: D, A, C. */
async function marcarTudo(usuario: ReturnType<typeof userEvent.setup>) {
  await marcar(usuario, 1, 'D')
  await marcar(usuario, 2, 'A')
  await marcar(usuario, 3, 'C')
}
const MARCAS_DE_DAC = [
  { posicao: 1, marca: 'D' },
  { posicao: 2, marca: 'A' },
  { posicao: 3, marca: 'C' },
]

describe('Lançar à mão: a folha de baixo', () => {
  it('com dado: uma linha por posição do caderno, com A, B, C, D, "Em branco" e "Anulada (conta como erro)", nenhuma marcada, e o nome do aluno clicado', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    expect(within(folha()).getByText('Bia Lima')).toBeTruthy()
    for (const n of [1, 2, 3]) {
      const radios = within(questao(n)).getAllByRole('radio')
      expect(radios.map((radio) => radio.parentElement?.textContent)).toEqual(['A', 'B', 'C', 'D', 'Em branco', 'Anulada (conta como erro)'])
      expect(radios.some((radio) => (radio as HTMLInputElement).checked)).toBe(false)
    }
    // A prova tem três questões: não há quarta linha.
    expect(within(folha()).queryByRole('group', { name: /^Questão 4/ })).toBeNull()
    expect(chamadas(rede, 'PUT', respostasDe(2))).toHaveLength(0)
    expect(folha().textContent).not.toMatch(/vers[ãa]o|nota|pontua/i)
  })

  it('o PUT leva a posição do caderno de cada linha e as letras escolhidas, sem `substituir`; o `204` fecha a folha e relê a lista', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(2), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    const leiturasAntes = chamadas(rede, 'GET', FOLHAS).length
    await usuario.click(salvar())
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
    expect(corposDe('PUT', respostasDe(2))).toEqual([{ marcas: MARCAS_DE_DAC, substituir: false }])
    expect(chamadas(rede, 'GET', FOLHAS).length).toBeGreaterThan(leiturasAntes)
  })

  it('"Em branco" e "Anulada (conta como erro)" vão como `branco` e `anulada`', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(2), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcar(usuario, 1, 'Em branco')
    await marcar(usuario, 2, 'Anulada (conta como erro)')
    await marcar(usuario, 3, 'B')
    await usuario.click(salvar())
    await waitFor(() => expect(corposDe('PUT', respostasDe(2))).toHaveLength(1))
    expect(corposDe('PUT', respostasDe(2))).toEqual([
      {
        marcas: [
          { posicao: 1, marca: 'branco' },
          { posicao: 2, marca: 'anulada' },
          { posicao: 3, marca: 'B' },
        ],
        substituir: false,
      },
    ])
  })

  it('salvar com uma questão sem marca não manda pedido: diz "Marque uma opção em cada questão.", aponta a questão e leva o foco a ela', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcar(usuario, 1, 'D')
    await marcar(usuario, 3, 'C')
    // Antes de tentar salvar, nenhuma linha diz que falta.
    expect(within(folha()).queryByText(/falta marcar/)).toBeNull()
    await usuario.click(salvar())
    expect(within(folha()).getByRole('alert').textContent).toBe('Marque uma opção em cada questão.')
    expect(within(folha()).getByRole('group', { name: 'Questão 2 · falta marcar' })).toBeTruthy()
    expect(within(folha()).getByRole('group', { name: 'Questão 1' })).toBeTruthy()
    expect(document.activeElement).toBe(within(questao(2)).getByRole('radio', { name: 'A' }))
    expect(chamadas(rede, 'PUT', respostasDe(2))).toHaveLength(0)
    await marcar(usuario, 2, 'B')
    expect(within(folha()).queryByRole('alert')).toBeNull()
    expect(within(folha()).queryByText(/falta marcar/)).toBeNull()
  })

  it('carregando: com o pedido no ar, "Salvando…", o botão e as opções desligados, e nenhum erro', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(2), () => segurada)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await waitFor(() => expect((salvar() as HTMLButtonElement).disabled).toBe(true))
    expect(salvar().textContent).toBe('Salvando…')
    expect(within(folha()).getByText('Salvando as respostas…')).toBeTruthy()
    expect(within(questao(1)).getAllByRole('radio').every((radio) => radio.matches(':disabled'))).toBe(true)
    expect(within(folha()).queryByRole('alert')).toBeNull()
    liberar(SEM_CONTEUDO)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
  })

  it('o clique duplo em "Salvar" manda um pedido só', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(2), () => segurada)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    const botao = salvar()
    await act(async () => {
      botao.click()
      botao.click()
      await Promise.resolve()
    })
    liberar(SEM_CONTEUDO)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
    expect(chamadas(rede, 'PUT', respostasDe(2))).toHaveLength(1)
  })

  it('dois alunos com o mesmo nome: a folha mostra o nome com "(2 de 2)" e o pedido leva o `alunoId` do aluno clicado', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista([aluno(1, 'Ana Souza', 'falta'), aluno(2, 'Ana Souza', 'falta')]))
    rede.responderPor(respostasDe(2), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza (1 de 2)')
    await usuario.click(screen.getByRole('button', { name: 'Lançar à mão as respostas de Ana Souza (2 de 2)' }))
    expect(within(folha()).getByText('Ana Souza (2 de 2)')).toBeTruthy()
    expect(within(folha()).queryByText('Ana Souza (1 de 2)')).toBeNull()
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
    expect(corposDe('PUT', respostasDe(2))).toEqual([{ marcas: MARCAS_DE_DAC, substituir: false }])
    expect(chamadas(rede, 'PUT', respostasDe(1))).toHaveLength(0)
  })
})

describe('Lançar à mão: por cima de respostas que já existem', () => {
  it('o `409` vira "<nome> já tem respostas (lida). Trocar pelas suas?", e só ao confirmar sai o segundo pedido, com as mesmas marcas e `substituir`', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let trocando = false
    rede.responderPor(respostasDe(1), () => (trocando ? SEM_CONTEUDO : OUTRAS_MARCAS))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Ana Souza')
    await marcarTudo(usuario)
    // Antes do `409` não há pergunta nenhuma.
    expect(screen.queryByRole('alertdialog')).toBeNull()
    await usuario.click(salvar())
    const pergunta = await screen.findByRole('alertdialog')
    expect(within(pergunta).getByText('Ana Souza já tem respostas (lida). Trocar pelas suas?')).toBeTruthy()
    expect(corposDe('PUT', respostasDe(1))).toEqual([{ marcas: MARCAS_DE_DAC, substituir: false }])
    // Com a pergunta na tela, nem a folha nem a pergunta dizem que falhou.
    expect(within(folha()).queryByText(TEXTO_DO_ERRO)).toBeNull()
    expect(within(pergunta).getByRole('alert').textContent).toBe('')
    trocando = true
    await usuario.click(within(pergunta).getByRole('button', { name: 'Trocar pelas minhas' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(corposDe('PUT', respostasDe(1))).toEqual([
      { marcas: MARCAS_DE_DAC, substituir: false },
      { marcas: MARCAS_DE_DAC, substituir: true },
    ])
  })

  it('quem foi lançado à mão diz "(lançada à mão)"; a lista relida que já não o tem lido diz a frase sem o que está entre parênteses', async () => {
    const rede = fakeNetwork()
    let situacao: Aluno['situacao'] = 'manual'
    rede.responderPor(FOLHAS, () => lista([ANA, BIA, { ...CAIO, situacao }, DORA]))
    rede.responderPor(respostasDe(3), OUTRAS_MARCAS)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Caio Rocha')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    expect(await screen.findByText('Caio Rocha já tem respostas (lançada à mão). Trocar pelas suas?')).toBeTruthy()
    situacao = 'falta'
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    await usuario.click(salvar())
    expect(await screen.findByText('Caio Rocha já tem respostas. Trocar pelas suas?')).toBeTruthy()
  })

  it('"Cancelar" na pergunta não manda o segundo pedido e deixa a folha aberta, com as marcas', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(1), OUTRAS_MARCAS)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Ana Souza')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect((within(questao(1)).getByRole('radio', { name: 'D' }) as HTMLInputElement).checked).toBe(true)
    expect(within(folha()).queryByRole('alert')).toBeNull()
    expect(chamadas(rede, 'PUT', respostasDe(1))).toHaveLength(1)
  })

  it('o erro do "Trocar pelas minhas" fica na pergunta, e a folha não repete o aviso', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(1), (caminho) => (corposDe('PUT', caminho).length === 1 ? OUTRAS_MARCAS : FALHA))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Ana Souza')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    const pergunta = await screen.findByRole('alertdialog')
    await usuario.click(within(pergunta).getByRole('button', { name: 'Trocar pelas minhas' }))
    expect((await within(pergunta).findByRole('alert')).textContent).toBe(TEXTO_DO_ERRO)
    expect(within(folha()).queryByText(TEXTO_DO_ERRO)).toBeNull()
  })

  it('um `409` também ao trocar não abre outra pergunta: a pergunta diz "Não foi possível salvar. Tente de novo em instantes."', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(1), OUTRAS_MARCAS)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Ana Souza')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    const pergunta = await screen.findByRole('alertdialog')
    await usuario.click(within(pergunta).getByRole('button', { name: 'Trocar pelas minhas' }))
    expect((await within(pergunta).findByRole('alert')).textContent).toBe(TEXTO_DO_ERRO)
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
    expect(corposDe('PUT', respostasDe(1))).toHaveLength(2)
  })

  it('com o "Trocar pelas minhas" no ar, a pergunta diz "Trocando…" e a folha por trás continua com "Salvar"', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(1), (caminho) => (corposDe('PUT', caminho).length === 1 ? OUTRAS_MARCAS : segurada))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Ana Souza')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    const pergunta = await screen.findByRole('alertdialog')
    await usuario.click(within(pergunta).getByRole('button', { name: 'Trocar pelas minhas' }))
    await waitFor(() => expect(within(pergunta).getByRole('button', { name: 'Trocando…' })).toBeTruthy())
    expect(salvar().textContent).toBe('Salvar')
    expect(within(folha()).queryByText('Salvando as respostas…')).toBeNull()
    // Com o pedido no ar, a pergunta ainda não diz que falhou.
    expect(within(pergunta).getByRole('alert').textContent).toBe('')
    liberar(SEM_CONTEUDO)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })

  it('o clique duplo em "Trocar pelas minhas" manda um pedido só, com `substituir`', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let trocando = false
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(1), () => (trocando ? segurada : OUTRAS_MARCAS))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Ana Souza')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    const pergunta = await screen.findByRole('alertdialog')
    trocando = true
    const trocar = within(pergunta).getByRole('button', { name: 'Trocar pelas minhas' })
    await act(async () => {
      trocar.click()
      trocar.click()
      await Promise.resolve()
    })
    liberar(SEM_CONTEUDO)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
    expect(corposDe('PUT', respostasDe(1))).toEqual([
      { marcas: MARCAS_DE_DAC, substituir: false },
      { marcas: MARCAS_DE_DAC, substituir: true },
    ])
  })
})

describe('Lançar à mão: o erro de salvar e o recomeço', () => {
  it('o erro de salvar diz "Não foi possível salvar. Tente de novo em instantes." na folha, que fica aberta com as marcas, e o salvar seguinte o tira', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let falhando = true
    rede.responderPor(respostasDe(2), () => (falhando ? FALHA : SEM_CONTEUDO))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    expect((await within(folha()).findByRole('alert')).textContent).toBe(TEXTO_DO_ERRO)
    // Um erro que não é o `409` não vira a pergunta de trocar.
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect((within(questao(1)).getByRole('radio', { name: 'D' }) as HTMLInputElement).checked).toBe(true)
    falhando = false
    await usuario.click(salvar())
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
  })

  it('o `404` de um aluno que saiu da turma, com a folha aberta, diz só "Não foi possível salvar…": nenhuma frase própria, nenhuma pergunta', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(2), erro(404, 'NAO_ENCONTRADO'))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    expect((await within(folha()).findByRole('alert')).textContent).toBe(TEXTO_DO_ERRO)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(folha().textContent).not.toMatch(/encontrad|saiu|existe/i)
    expect((within(questao(1)).getByRole('radio', { name: 'D' }) as HTMLInputElement).checked).toBe(true)
  })

  it('abrir para outro aluno depois de uma falha: as marcas e o erro do anterior saem', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(2), FALHA)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await within(folha()).findByRole('alert')
    await usuario.click(within(folha()).getByRole('button', { name: 'Cancelar' }))
    await abrirDe(usuario, 'Ana Souza')
    expect(within(folha()).getByText('Ana Souza')).toBeTruthy()
    expect(within(folha()).queryByRole('alert')).toBeNull()
    expect(within(folha()).getAllByRole('radio').some((radio) => (radio as HTMLInputElement).checked)).toBe(false)
  })

  it('reabrir o mesmo aluno mostra o que o painel gravou, e o desfazer o esquece', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(2), SEM_CONTEUDO)
    rede.responderPor(respostasDe(3), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
    await abrirDe(usuario, 'Bia Lima')
    expect((within(questao(1)).getByRole('radio', { name: 'D' }) as HTMLInputElement).checked).toBe(true)
    expect((within(questao(2)).getByRole('radio', { name: 'A' }) as HTMLInputElement).checked).toBe(true)
    expect((within(questao(3)).getByRole('radio', { name: 'C' }) as HTMLInputElement).checked).toBe(true)
    // O de outro aluno não leva as marcas dela.
    await usuario.click(within(folha()).getByRole('button', { name: 'Cancelar' }))
    await abrirDe(usuario, 'Ana Souza')
    expect(within(folha()).getAllByRole('radio').some((radio) => (radio as HTMLInputElement).checked)).toBe(false)
    await usuario.click(within(folha()).getByRole('button', { name: 'Cancelar' }))
    // Caio foi lançado à mão e tem "Desfazer leitura": salvo e desfeito, a folha dele abre vazia.
    await abrirDe(usuario, 'Caio Rocha')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull())
    rede.responderPor(respostasDe(3), SEM_CONTEUDO)
    await usuario.click(within(cartao('Caio Rocha')).getByRole('button', { name: /^Desfazer leitura/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    await abrirDe(usuario, 'Caio Rocha')
    expect(within(folha()).getAllByRole('radio').some((radio) => (radio as HTMLInputElement).checked)).toBe(false)
  })

  it('o salvar atrasado: com a folha fechada, a resposta que chega não a reabre, nem abre a pergunta', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(1), () => segurada)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Ana Souza')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await waitFor(() => expect((salvar() as HTMLButtonElement).disabled).toBe(true))
    await usuario.click(within(folha()).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog', { name: 'Lançar à mão' })).toBeNull()
    // Outra folha abre enquanto o pedido de Ana ainda está no ar.
    await abrirDe(usuario, 'Bia Lima')
    // A resposta atrasada é o `409`: a pergunta é da folha que já fechou, e não aparece sobre a de Bia.
    await act(async () => {
      liberar(OUTRAS_MARCAS)
      await new Promise((resolver) => setTimeout(resolver, 50))
    })
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(within(folha()).getByText('Bia Lima')).toBeTruthy()
    expect(within(folha()).queryByRole('alert')).toBeNull()
  })

  it('o salvar atrasado que dá certo, com a folha fechada, relê a lista e não reabre nada', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(2), () => segurada)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await abrirDe(usuario, 'Bia Lima')
    await marcarTudo(usuario)
    await usuario.click(salvar())
    await waitFor(() => expect((salvar() as HTMLButtonElement).disabled).toBe(true))
    await usuario.click(within(folha()).getByRole('button', { name: 'Fechar' }))
    // Outro aluno aberto enquanto o pedido do primeiro está no ar: a resposta do primeiro não fecha a folha do segundo.
    await abrirDe(usuario, 'Ana Souza')
    const leiturasAntes = chamadas(rede, 'GET', FOLHAS).length
    await act(async () => {
      liberar(SEM_CONTEUDO)
      await new Promise((resolver) => setTimeout(resolver, 50))
    })
    expect(chamadas(rede, 'GET', FOLHAS).length).toBeGreaterThan(leiturasAntes)
    expect(within(folha()).getByText('Ana Souza')).toBeTruthy()
  })
})

describe('Desfazer leitura', () => {
  it('só quem tem respostas (lida ou lançada à mão) tem "Desfazer leitura", e só quem tem folha tem "Lançar à mão"; encerrada, nenhum dos dois', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    montar()
    await screen.findByText('Ana Souza')
    const desfazer = (nome: string) => within(cartao(nome)).queryByRole('button', { name: /^Desfazer leitura/ })
    const lancar = (nome: string) => within(cartao(nome)).queryByRole('button', { name: /^Lançar à mão/ })
    expect(desfazer('Ana Souza')).toBeTruthy()
    expect(desfazer('Caio Rocha')).toBeTruthy()
    expect(desfazer('Bia Lima')).toBeNull()
    expect(desfazer('Dora Alves')).toBeNull()
    expect(lancar('Ana Souza')).toBeTruthy()
    expect(lancar('Bia Lima')).toBeTruthy()
    expect(lancar('Caio Rocha')).toBeTruthy()
    expect(lancar('Dora Alves')).toBeNull()
    expect(within(cartao('Bia Lima')).getByRole('button', { name: 'Lançar à mão as respostas de Bia Lima' })).toBeTruthy()
    expect(within(cartao('Ana Souza')).getByRole('button', { name: 'Desfazer leitura de Ana Souza' })).toBeTruthy()
  })

  it('encerrada a prova, o cartão não oferece lançar à mão nem desfazer', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    montar(ENCERRADA)
    await screen.findByText('Ana Souza')
    expect(screen.queryByRole('button', { name: /^Lançar à mão/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Desfazer leitura/ })).toBeNull()
  })

  it('confirma antes: nenhum DELETE sai até confirmar, o efeito diz "As respostas de <nome> saem. A folha pode ser lida de novo.", e ao confirmar a lista é relida', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(1), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    const dialogo = screen.getByRole('alertdialog')
    expect(within(dialogo).getByText('As respostas de Ana Souza saem. A folha pode ser lida de novo.')).toBeTruthy()
    expect(chamadas(rede, 'DELETE', respostasDe(1))).toHaveLength(0)
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(chamadas(rede, 'DELETE', respostasDe(1))).toHaveLength(0)
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    const leiturasAntes = chamadas(rede, 'GET', FOLHAS).length
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(chamadas(rede, 'DELETE', respostasDe(1))).toHaveLength(1)
    expect(chamadas(rede, 'GET', FOLHAS).length).toBeGreaterThan(leiturasAntes)
  })

  it('o clique duplo em confirmar manda um DELETE só', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(1), () => segurada)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    const confirmar = within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' })
    await act(async () => {
      confirmar.click()
      confirmar.click()
      await Promise.resolve()
    })
    await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazendo…' })).toBeTruthy())
    liberar(SEM_CONTEUDO)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(chamadas(rede, 'DELETE', respostasDe(1))).toHaveLength(1)
  })

  it('o erro de desfazer diz "Não foi possível salvar. Tente de novo em instantes." no diálogo, que fica aberto, e confirmar de novo funciona', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let falhando = true
    rede.responderPor(respostasDe(1), () => (falhando ? FALHA : SEM_CONTEUDO))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    expect((await within(screen.getByRole('alertdialog')).findByRole('alert')).textContent).toBe(TEXTO_DO_ERRO)
    falhando = false
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(chamadas(rede, 'DELETE', respostasDe(1))).toHaveLength(2)
  })

  it('reabrir a confirmação depois de um erro de desfazer: o erro saiu', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(1), FALHA)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    await within(screen.getByRole('alertdialog')).findByRole('alert')
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    expect(screen.getAllByRole('alert').map((alerta) => alerta.textContent)).toEqual([''])
  })

  it('o DELETE atrasado, com a confirmação já fechada: relê a lista e não fecha a confirmação de outro aluno aberta nesse meio tempo', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(respostasDe(1), () => segurada)
    rede.responderPor(respostasDe(3), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    await usuario.click(within(cartao('Caio Rocha')).getByRole('button', { name: /^Desfazer leitura/ }))
    const leiturasAntes = chamadas(rede, 'GET', FOLHAS).length
    await act(async () => {
      liberar(SEM_CONTEUDO)
      await new Promise((resolver) => setTimeout(resolver, 50))
    })
    expect(chamadas(rede, 'GET', FOLHAS).length).toBeGreaterThan(leiturasAntes)
    expect(within(screen.getByRole('alertdialog')).getByText('As respostas de Caio Rocha saem. A folha pode ser lida de novo.')).toBeTruthy()
  })

  it('depois de desfazer, o foco vai ao cartão do aluno, que perdeu o botão; sem cartão (o aluno saiu da turma), vai à reserva do painel', async () => {
    const rede = fakeNetwork()
    let turma: readonly Aluno[] = TURMA
    rede.responderPor(FOLHAS, () => lista(turma))
    rede.responderPor(respostasDe(1), SEM_CONTEUDO)
    rede.responderPor(respostasDe(3), SEM_CONTEUDO)
    const focoNoCartao = vi.spyOn(HTMLLIElement.prototype, 'focus')
    const reserva = vi.fn()
    const usuario = userEvent.setup()
    montar(APLICADA, reserva)
    await screen.findByText('Ana Souza')
    turma = [{ ...ANA, situacao: 'falta' }, BIA, CAIO, DORA]
    await usuario.click(within(cartao('Ana Souza')).getByRole('button', { name: /^Desfazer leitura/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    await waitFor(() => expect(focoNoCartao).toHaveBeenCalledTimes(1))
    expect(focoNoCartao.mock.contexts[0]).toBe(cartao('Ana Souza'))
    expect(reserva).not.toHaveBeenCalled()
    // Caio sai da turma enquanto a confirmação está aberta: o cartão e o botão somem, e o foco cai na reserva.
    await usuario.click(within(cartao('Caio Rocha')).getByRole('button', { name: /^Desfazer leitura/ }))
    turma = [{ ...ANA, situacao: 'falta' }, BIA, DORA]
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desfazer leitura' }))
    await waitFor(() => expect(reserva).toHaveBeenCalledTimes(1))
    expect(focoNoCartao).toHaveBeenCalledTimes(1)
  })
})
