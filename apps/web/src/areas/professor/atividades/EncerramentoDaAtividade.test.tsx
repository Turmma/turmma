// @vitest-environment jsdom
import type { AtividadeAplicada } from '@educa/shared'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useQuery } from '@tanstack/react-query'
import { acompanhamentoQueryOptions } from './api/acompanhamento'
import { atividadesAplicadasQueryOptions } from './api/atividades'
import { folhasQueryOptions } from '../prova-no-papel/api'
import { setupScreen, fakeNetwork, renderScreen, type FakeResponse } from '../../../__fixtures__/render-screen'
import { EFEITO_DE_ENCERRAR, EFEITO_DE_ENCERRAR_NO_PAPEL, EFEITO_DE_ENCERRAR_NO_PAPEL_SEM_OBJETIVA, EFEITO_DE_ENCERRAR_SEM_OBJETIVA } from './aprovar'
import { EncerramentoDaAtividade } from './EncerramentoDaAtividade'

/**
 * O "Encerrar a atividade" extraído de `AplicacaoDoArtefato` (telas do professor, 6.0): quem tem o botão, o que a confirmação
 * diz antes, o pedido que sai uma vez só e a falha em português. A rede é falsa; a peça, o diálogo e o cliente de consultas são
 * os de verdade. O `jsdom` não tem o `dialog` modal: o teste o põe (é API do navegador, e não peça nossa).
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const APLICADA: AtividadeAplicada = {
  id: id(1),
  artefatoId: id(2),
  turmaId: id(3),
  titulo: 'Atividade de estequiometria',
  avaliativa: false,
  estado: 'aberta',
  questoes: 2,
  aplicadaEm: '2026-10-05T13:00:00.000Z',
  encerradaEm: null,
  participacao: { alunos: 30, iniciaram: 12, enviaram: 10 },
  entrega: null,
}
const ENCERRADA: AtividadeAplicada = { ...APLICADA, estado: 'encerrada', encerradaEm: '2026-10-05T13:50:00.000Z' }
const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const encerramentos = (rede: ReturnType<typeof fakeNetwork>) => rede.chamadas.filter((chamada) => chamada.caminho === `/v1/atividades-aplicadas/${APLICADA.id}/encerrar`)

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

function montar(aplicada: AtividadeAplicada, focoDeReserva: () => void = () => undefined) {
  return renderScreen(<EncerramentoDaAtividade aplicada={aplicada} nomeDaTurma="7ºA" focoDeReserva={focoDeReserva} />)
}

describe('EncerramentoDaAtividade', () => {
  it('só a atividade aberta tem o botão: a encerrada não se encerra de novo por aqui', () => {
    fakeNetwork()
    const { unmount } = montar(APLICADA)
    expect(screen.getByRole('button', { name: 'Encerrar a atividade' })).toBeTruthy()
    unmount()
    montar(ENCERRADA)
    expect(screen.queryByRole('button', { name: 'Encerrar a atividade' })).toBeNull()
  })

  it('a atividade sem objetiva não diz que o Assistente corrige: a correção é da professora', async () => {
    fakeNetwork()
    const usuario = userEvent.setup()
    montar({ ...APLICADA, questoes: 0 })
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    const dialogo = screen.getByRole('alertdialog', { name: 'Encerrar a atividade' })
    expect(within(dialogo).getByText(EFEITO_DE_ENCERRAR_SEM_OBJETIVA)).toBeTruthy()
    expect(dialogo.textContent).not.toContain('O Assistente corrige')
    expect(within(dialogo).queryByText(EFEITO_DE_ENCERRAR)).toBeNull()
  })

  it('a confirmação diz a atividade, a turma, quantos já enviaram e o que acontece, antes de qualquer pedido', async () => {
    const rede = fakeNetwork()
    const usuario = userEvent.setup()
    montar(APLICADA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))

    const dialogo = screen.getByRole('alertdialog', { name: 'Encerrar a atividade' })
    expect(within(dialogo).getByText('Atividade de estequiometria')).toBeTruthy()
    expect(within(dialogo).getByText('7ºA')).toBeTruthy()
    expect(within(dialogo).getByText('10 de 30 alunos')).toBeTruthy()
    expect(within(dialogo).getByText(EFEITO_DE_ENCERRAR)).toBeTruthy()
    expect(encerramentos(rede)).toHaveLength(0)

    // Cancelar fecha e nada sai.
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(encerramentos(rede)).toHaveLength(0)
  })

  it('dois cliques em confirmar no mesmo instante mandam um pedido só, e o diálogo fecha quando ele volta', async () => {
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${APLICADA.id}/encerrar`, ok({ atividade: ENCERRADA, execucaoId: null }))
    const usuario = userEvent.setup()
    montar(APLICADA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    const confirmar = within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Encerrar a atividade' })

    // Os dois cliques saem antes de a tela redesenhar: só a trava de dentro da peça os distingue, e não o botão desligado.
    act(() => {
      confirmar.click()
      confirmar.click()
    })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(encerramentos(rede)).toHaveLength(1)
    expect(encerramentos(rede)[0]?.metodo).toBe('POST')
  })

  it('a falha fica no diálogo, em português e sem o código; fechando, a mensagem fica ao lado do botão; e abrir de novo a limpa', async () => {
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${APLICADA.id}/encerrar`, { status: 429, corpo: { erro: { codigo: 'LIMITE_EXCEDIDO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
    const usuario = userEvent.setup()
    montar(APLICADA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    const dialogo = screen.getByRole('alertdialog')
    await usuario.click(within(dialogo).getAllByRole('button', { name: 'Encerrar a atividade' }).at(-1) as HTMLElement)

    await waitFor(() => expect(within(dialogo).getByRole('alert').textContent).not.toBe(''))
    expect(within(dialogo).getByRole('alert').textContent).not.toMatch(/LIMITE_EXCEDIDO|429/)
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(encerramentos(rede)).toHaveLength(1)

    // O pedido que falhou libera a trava: confirmar de novo manda outro, e não fica preso.
    await usuario.click(within(dialogo).getAllByRole('button', { name: 'Encerrar a atividade' }).at(-1) as HTMLElement)
    await waitFor(() => expect(encerramentos(rede)).toHaveLength(2))

    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('alert').textContent).not.toBe('')

    // Uma nova tentativa começa limpa: o aviso da anterior não fica em cima do diálogo novo.
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    expect(within(screen.getByRole('alertdialog')).getByRole('alert').textContent).toBe('')
  })
})

/** Quem lê a lista da turma, como o painel dela faz: é a leitura que o encerramento manda reler. */
function LeitorDaLista() {
  useQuery(atividadesAplicadasQueryOptions(APLICADA.turmaId))
  return null
}

describe('EncerramentoDaAtividade: a releitura', () => {
  it('o diálogo só fecha depois de a lista da turma ser lida de novo, para o foco ir ao bloco que fica e não ao `body`', async () => {
    const rede = fakeNetwork()
    const usuario = userEvent.setup()
    let segurar = false
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(`/v1/atividades-aplicadas`, () => {
      if (!segurar) return ok({ itens: [APLICADA] })
      return new Promise<FakeResponse>((resolver) => (liberar = resolver))
    })
    rede.responderPor(`/v1/atividades-aplicadas/${APLICADA.id}/encerrar`, ok({ atividade: ENCERRADA, execucaoId: null }))
    renderScreen(
      <>
        <LeitorDaLista />
        <EncerramentoDaAtividade aplicada={APLICADA} nomeDaTurma="7ºA" focoDeReserva={() => undefined} />
      </>,
    )
    await waitFor(() => expect(rede.chamadas.some((chamada) => chamada.caminho.startsWith('/v1/atividades-aplicadas?'))).toBe(true))
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    segurar = true
    await usuario.click(within(screen.getByRole('alertdialog')).getAllByRole('button', { name: 'Encerrar a atividade' }).at(-1) as HTMLElement)

    // O pedido voltou, e a lista está sendo lida de novo: o diálogo continua aberto até ela chegar.
    await waitFor(() => expect(encerramentos(rede)).toHaveLength(1))
    await waitFor(() => expect(rede.chamadas.filter((chamada) => chamada.caminho.startsWith('/v1/atividades-aplicadas?')).length).toBeGreaterThanOrEqual(2))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    liberar(ok({ itens: [ENCERRADA] }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })
})

const PROVA: AtividadeAplicada = { ...APLICADA, avaliativa: true, janela: { abreEm: '2026-10-05T13:00:00.000Z', fechaEm: '2026-10-05T14:40:00.000Z' }, duracaoMin: 40, comTempoAdicional: 0 }
const LEITURA = `/v1/atividades-aplicadas/${APLICADA.id}/acompanhamento`
const alunoDaProva = (n: number, situacao: 'nao_comecou' | 'fazendo' | 'enviou' | 'tempo_esgotado') => ({ alunoId: id(100 + n), nome: `Aluno ${String(n)}`, situacao, limiteEm: situacao === 'fazendo' ? '2026-10-05T13:42:00.000Z' : null })
const doAcompanhamento = (situacoes: readonly ('nao_comecou' | 'fazendo' | 'enviou' | 'tempo_esgotado')[]): FakeResponse =>
  ok({ atividadeAplicadaId: APLICADA.id, agora: '2026-10-05T13:10:00.000Z', alunos: situacoes.map((situacao, indice) => alunoDaProva(indice + 1, situacao)) })

describe('EncerramentoDaAtividade: a prova com relógio diz quantos ainda fazem (RF5)', () => {
  it('com 3 fazendo, a confirmação diz "3 alunos ainda estão fazendo. As respostas salvas deles vão para a correção.", e quem enviou ou não começou não entra na conta', async () => {
    const rede = fakeNetwork()
    rede.responderPor(LEITURA, doAcompanhamento(['fazendo', 'fazendo', 'enviou', 'fazendo', 'nao_comecou', 'tempo_esgotado']))
    const usuario = userEvent.setup()
    montar(PROVA)
    // A leitura só sai quando a confirmação abre: a lista de atividades não paga um acompanhamento por linha.
    expect(rede.chamadas.some((chamada) => chamada.caminho === LEITURA)).toBe(false)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    const dialogo = screen.getByRole('alertdialog', { name: 'Encerrar a atividade' })
    expect(await within(dialogo).findByText('3 alunos ainda estão fazendo. As respostas salvas deles vão para a correção.')).toBeTruthy()
    expect(encerramentos(rede)).toHaveLength(0)
  })

  it('com 1 fazendo, a frase vai ao singular; com ninguém fazendo, não há frase nem "0 alunos"', async () => {
    const rede = fakeNetwork()
    let situacoes: ('fazendo' | 'enviou')[] = ['fazendo', 'enviou']
    rede.responderPor(LEITURA, () => doAcompanhamento(situacoes))
    const usuario = userEvent.setup()
    montar(PROVA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    const dialogo = screen.getByRole('alertdialog', { name: 'Encerrar a atividade' })
    expect(await within(dialogo).findByText('1 aluno ainda está fazendo. As respostas salvas dele vão para a correção.')).toBeTruthy()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))

    situacoes = ['enviou', 'enviou']
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    await waitFor(() => expect(screen.getByRole('alertdialog').textContent).not.toMatch(/ainda (está|estão) fazendo/))
    expect(screen.getByRole('alertdialog').textContent).not.toMatch(/\b0 alunos ainda|zero alunos/i)
  })

  it('a leitura relida na abertura vale mais que a antiga: o aluno que terminou entre uma e outra sai da conta', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    rede.responderPor(LEITURA, () => doAcompanhamento((leituras += 1) === 1 ? ['fazendo', 'fazendo'] : ['fazendo', 'enviou']))
    const usuario = userEvent.setup()
    renderScreen(
      <>
        <LeitorDoAcompanhamento />
        <EncerramentoDaAtividade aplicada={PROVA} nomeDaTurma="7ºA" focoDeReserva={() => undefined} />
      </>,
    )
    await waitFor(() => expect(leituras).toBe(1))
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    await waitFor(() => expect(leituras).toBeGreaterThanOrEqual(2))
    expect(await within(screen.getByRole('alertdialog')).findByText('1 aluno ainda está fazendo. As respostas salvas dele vão para a correção.')).toBeTruthy()
  })

  it('sem a leitura (a rede falhou), a confirmação segue sem a frase, e encerrar continua possível', async () => {
    const rede = fakeNetwork()
    rede.responderPor(LEITURA, { status: 429, corpo: { erro: { codigo: 'LIMITE_EXCEDIDO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
    rede.responderPor(`/v1/atividades-aplicadas/${APLICADA.id}/encerrar`, ok({ atividade: { ...PROVA, estado: 'encerrada' }, execucaoId: null }))
    const usuario = userEvent.setup()
    montar(PROVA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    const dialogo = screen.getByRole('alertdialog')
    await waitFor(() => expect(rede.chamadas.some((chamada) => chamada.caminho === LEITURA)).toBe(true))
    expect(dialogo.textContent).not.toMatch(/ainda (está|estão) fazendo/)
    await usuario.click(within(dialogo).getAllByRole('button', { name: 'Encerrar a atividade' }).at(-1) as HTMLElement)
    await waitFor(() => expect(encerramentos(rede)).toHaveLength(1))
  })

  it('a atividade prática não lê o acompanhamento: o diálogo é o de sempre', async () => {
    const rede = fakeNetwork()
    const usuario = userEvent.setup()
    montar(APLICADA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    expect(rede.chamadas.some((chamada) => chamada.caminho === LEITURA)).toBe(false)
  })
})

/** Quem já lê o acompanhamento, como o painel faz: o diálogo encontra a leitura em memória e manda relê-la. */
function LeitorDoAcompanhamento() {
  useQuery(acompanhamentoQueryOptions(APLICADA.id))
  return null
}

const PAPEL: AtividadeAplicada = { ...PROVA, modo: 'papel_foto', versoes: 2, duracaoMin: undefined, participacao: { alunos: 5, iniciaram: 2, enviaram: 2 } }
const FOLHAS = `/v1/atividades-aplicadas/${APLICADA.id}/papel/folhas`
/** As folhas como a API as lista: `faltam` tem folha por ler, `semFolha` entrou depois e nunca teve folha. A turma é de 5, com 2 lidas ou lançadas. */
const dasFolhas = (contagens: { lidas?: number; manuais?: number; faltam: number; semFolha: number }): FakeResponse =>
  ok({ questoes: 3, alunos: [{ alunoId: id(201), nome: 'Aluno 1', situacao: 'falta' }], contagens: { alunos: 5, lidas: 1, manuais: 1, ...contagens } })

describe('EncerramentoDaAtividade: a prova no papel é "Encerrar e corrigir" e diz quantos ficam sem folha (prova-no-papel, 17.0; RF15)', () => {
  it('o botão e o diálogo se chamam "Encerrar e corrigir", nunca "Encerrar a atividade"; a encerrada não tem o botão', () => {
    fakeNetwork()
    const { unmount } = montar(PAPEL)
    expect(screen.getByRole('button', { name: 'Encerrar e corrigir' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Encerrar a atividade' })).toBeNull()
    unmount()
    montar({ ...PAPEL, estado: 'encerrada', encerradaEm: '2026-10-05T13:50:00.000Z' })
    expect(screen.queryByRole('button', { name: 'Encerrar e corrigir' })).toBeNull()
  })

  it('a confirmação diz a atividade, a turma, quantos têm respostas, o que acontece e "<n> alunos ficam sem folha", com o n de quem falta ler mais quem nunca teve folha, antes de qualquer pedido', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, dasFolhas({ faltam: 2, semFolha: 1 }))
    const usuario = userEvent.setup()
    montar(PAPEL)
    // As folhas só são lidas quando a confirmação abre, e a prova no papel não lê o acompanhamento da online.
    expect(rede.chamadas.some((chamada) => chamada.caminho === FOLHAS)).toBe(false)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e corrigir' }))
    const dialogo = screen.getByRole('alertdialog', { name: 'Encerrar e corrigir' })
    expect(await within(dialogo).findByText('3 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')).toBeTruthy()
    expect(within(dialogo).getByText('Atividade de estequiometria')).toBeTruthy()
    expect(within(dialogo).getByText('7ºA')).toBeTruthy()
    expect(within(dialogo).getByText('2 de 5 alunos')).toBeTruthy()
    expect(within(dialogo).getByText('Com respostas')).toBeTruthy()
    expect(within(dialogo).getByText(EFEITO_DE_ENCERRAR_NO_PAPEL)).toBeTruthy()
    expect(dialogo.textContent).not.toMatch(/ainda (está|estão) fazendo|Assistente/)
    expect(rede.chamadas.some((chamada) => chamada.caminho === LEITURA)).toBe(false)
    expect(encerramentos(rede)).toHaveLength(0)
  })

  it('só quem falta ler conta, e só quem nunca teve folha conta: cada um sozinho já diz a frase', async () => {
    const rede = fakeNetwork()
    let contagens = { faltam: 1, semFolha: 0 }
    rede.responderPor(FOLHAS, () => dasFolhas(contagens))
    const usuario = userEvent.setup()
    montar(PAPEL)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e corrigir' }))
    expect(await within(screen.getByRole('alertdialog')).findByText('1 aluno fica sem folha. Ele entra na segunda chamada, se você abrir.')).toBeTruthy()
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))

    contagens = { faltam: 0, semFolha: 4 }
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e corrigir' }))
    expect(await within(screen.getByRole('alertdialog')).findByText('4 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')).toBeTruthy()
  })

  it('com todos lidos ou lançados não há frase nem "0 alunos"', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, dasFolhas({ lidas: 3, manuais: 2, faltam: 0, semFolha: 0 }))
    const usuario = userEvent.setup()
    montar(PAPEL)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e corrigir' }))
    await waitFor(() => expect(rede.chamadas.some((chamada) => chamada.caminho === FOLHAS)).toBe(true))
    await waitFor(() => expect(screen.getByRole('alertdialog').textContent).toContain(EFEITO_DE_ENCERRAR_NO_PAPEL))
    expect(screen.getByRole('alertdialog').textContent).not.toMatch(/ficam? sem folha|\b0 alunos|zero alunos/i)
  })

  it('a lista relida quando a confirmação abre vale mais que a do painel: o n é o de agora, e a releitura com a confirmação aberta o troca', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    rede.responderPor(FOLHAS, () => dasFolhas({ faltam: (leituras += 1) === 1 ? 4 : 2, semFolha: 0 }))
    const usuario = userEvent.setup()
    renderScreen(
      <>
        <LeitorDasFolhas />
        <EncerramentoDaAtividade aplicada={PAPEL} nomeDaTurma="7ºA" focoDeReserva={() => undefined} />
      </>,
    )
    await waitFor(() => expect(leituras).toBe(1))
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e corrigir' }))
    await waitFor(() => expect(leituras).toBeGreaterThanOrEqual(2))
    const dialogo = screen.getByRole('alertdialog')
    expect(await within(dialogo).findByText('2 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')).toBeTruthy()
    expect(dialogo.textContent).not.toContain('4 alunos ficam sem folha')
  })

  it('sem a leitura das folhas (a rede falhou) a confirmação segue sem a frase, e encerrar continua possível; a leitura vem só da prova no papel aberta', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, { status: 429, corpo: { erro: { codigo: 'LIMITE_EXCEDIDO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
    rede.responderPor(`/v1/atividades-aplicadas/${APLICADA.id}/encerrar`, ok({ atividade: { ...PAPEL, estado: 'encerrada' }, execucaoId: null }))
    const usuario = userEvent.setup()
    montar(PAPEL)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e corrigir' }))
    const dialogo = screen.getByRole('alertdialog')
    await waitFor(() => expect(rede.chamadas.some((chamada) => chamada.caminho === FOLHAS)).toBe(true))
    expect(dialogo.textContent).not.toMatch(/ficam? sem folha/)
    await usuario.click(within(dialogo).getAllByRole('button', { name: 'Encerrar e corrigir' }).at(-1) as HTMLElement)
    await waitFor(() => expect(encerramentos(rede)).toHaveLength(1))
  })

  it('a prova online com relógio não lê as folhas', async () => {
    const rede = fakeNetwork()
    rede.responderPor(LEITURA, doAcompanhamento(['fazendo']))
    const usuario = userEvent.setup()
    montar(PROVA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a atividade' }))
    await waitFor(() => expect(rede.chamadas.some((chamada) => chamada.caminho === LEITURA)).toBe(true))
    expect(rede.chamadas.some((chamada) => chamada.caminho === FOLHAS)).toBe(false)
  })

  it('a prova no papel lê as folhas e não lê o acompanhamento', async () => {
    const rede = fakeNetwork()
    rede.responderPor(LEITURA, doAcompanhamento(['fazendo']))
    rede.responderPor(FOLHAS, dasFolhas({ faltam: 2, semFolha: 0 }))
    const usuario = userEvent.setup()
    montar(PAPEL)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e corrigir' }))
    expect(await within(screen.getByRole('alertdialog')).findByText('2 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')).toBeTruthy()
    expect(rede.chamadas.some((chamada) => chamada.caminho === LEITURA)).toBe(false)
  })
})

/** Quem já lê as folhas, como o painel no papel faz (a mesma chave): o diálogo encontra a lista em memória e manda relê-la. */
function LeitorDasFolhas() {
  useQuery(folhasQueryOptions(APLICADA.id))
  return null
}

describe('EncerramentoDaAtividade: a prova no papel só de discursivas não promete correção (assistente-e-papel-na-discursiva; D55)', () => {
  const SO_DISCURSIVA: AtividadeAplicada = { ...PAPEL, questoes: 0 }
  const dasPresencas = (faltam: number, semFolha: number): FakeResponse =>
    ok({ questoes: 0, alunos: [{ alunoId: id(201), nome: 'Aluno 1', situacao: 'falta' }], contagens: { alunos: 5, lidas: 0, manuais: 5 - faltam - semFolha, faltam, semFolha } })

  it('o botão é "Encerrar a prova", a confirmação conta os presentes e diz o que fecha, e quem não teve a presença marcada', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, dasPresencas(2, 1))
    const usuario = userEvent.setup()
    montar(SO_DISCURSIVA)
    expect(screen.queryByRole('button', { name: 'Encerrar e corrigir' })).toBeNull()
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a prova' }))
    const dialogo = screen.getByRole('alertdialog', { name: 'Encerrar a prova' })
    expect(await within(dialogo).findByText('3 alunos ficam sem presença marcada. Eles entram na segunda chamada, se você abrir.')).toBeTruthy()
    expect(within(dialogo).getByText('Presentes')).toBeTruthy()
    expect(within(dialogo).queryByText('Com respostas')).toBeNull()
    expect(within(dialogo).getByText(EFEITO_DE_ENCERRAR_NO_PAPEL_SEM_OBJETIVA)).toBeTruthy()
    expect(dialogo.textContent).not.toContain('gabarito')
    expect(dialogo.textContent).not.toContain('sem folha')
  })

  it('com um aluno sem presença, a frase é no singular', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, dasPresencas(1, 0))
    const usuario = userEvent.setup()
    montar(SO_DISCURSIVA)
    await usuario.click(screen.getByRole('button', { name: 'Encerrar a prova' }))
    expect(await screen.findByText('1 aluno fica sem presença marcada. Ele entra na segunda chamada, se você abrir.')).toBeTruthy()
  })
})
