// @vitest-environment jsdom
import type { AtividadeAplicada, FolhasResponse } from '@educa/shared'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setupScreen, fakeNetwork, renderScreen, type FakeResponse } from '../../../__fixtures__/render-screen'
import { PainelNoPapel } from './PainelNoPapel'

/**
 * O painel no papel (prova-no-papel, 12.0; RF2, RF4, RF14): os estados da leitura das folhas, a situação de cada aluno em texto, os números de `contagens`, o PDF com o
 * motivo do `429`, e o imprimir e o reimprimir por aluno. A rede é falsa; a peça e o cliente de consultas são os de verdade.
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
  questoes: 2,
  aplicadaEm: '2026-11-24T12:00:00.000Z',
  encerradaEm: null,
  janela: { abreEm: '2026-11-24T13:00:00.000Z', fechaEm: '2026-11-24T14:40:00.000Z' },
  duracaoMin: null,
  comTempoAdicional: 0,
  participacao: { alunos: 5, iniciaram: 0, enviaram: 0 },
  entrega: null,
  modo: 'papel_foto',
  versoes: 2,
}
const ENCERRADA: AtividadeAplicada = { ...APLICADA, estado: 'encerrada', encerradaEm: '2026-11-24T14:00:00.000Z' }
const BASE = `/v1/atividades-aplicadas/${APLICADA.id}/papel`
const FOLHAS = `${BASE}/folhas`
const CADERNOS = `${BASE}/cadernos.pdf`

type Aluno = FolhasResponse['alunos'][number]
const codigo = (n: number) => `ABCDEFGHJK${String(10 + n)}`
const aluno = (n: number, nome: string, situacao: Aluno['situacao']): Aluno => ({ alunoId: id(100 + n), nome, situacao, ...(situacao === 'sem_folha' ? {} : { codigo: codigo(n) }) })
const reimpressaoDe = (n: number) => `${FOLHAS}/${id(100 + n)}/reimpressao`
const pdfDe = (n: number) => `${CADERNOS}?alunoId=${id(100 + n)}`

/** As contagens como a API as faz: uma por situação, e `alunos` é a lista inteira. */
function lista(alunos: readonly Aluno[]): FakeResponse {
  const quantos = (situacao: Aluno['situacao']) => alunos.filter((item) => item.situacao === situacao).length
  return { status: 200, corpo: { questoes: 5, alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } } }
}
const TURMA: Aluno[] = [aluno(1, 'Ana Souza', 'lida'), aluno(2, 'Bia Lima', 'falta'), aluno(3, 'Caio Rocha', 'manual'), aluno(4, 'Dora Alves', 'sem_folha'), aluno(5, 'Eva Dias', 'falta')]
const NINGUEM_LIDO: Aluno[] = [aluno(1, 'Ana Souza', 'falta'), aluno(2, 'Bia Lima', 'falta')]
const erro = (status: number, codigoDoErro: string, motivo?: string): FakeResponse => ({ status, corpo: { erro: { codigo: codigoDoErro, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001', ...(motivo === undefined ? {} : { motivo }) } } })
const FALHA = erro(429, 'LIMITE_EXCEDIDO')

/** A rede do painel: a prova com objetiva lê o artefato para saber se tem discursiva. Aqui ele não tem (o caso com discursiva está em `PresencaNoPapel.test.tsx`), e a leitura não gasta a resposta que o caso enfileirou. */
function redeDoPainel(): ReturnType<typeof fakeNetwork> {
  const rede = fakeNetwork()
  const questao = { enunciado: 'Qual?', alternativas: ['a', 'b', 'c', 'd'], gabarito: 0, habilidade: null, citacao: { materialId: id(9), pagina: 1, trecho: 'Trecho do material.' }, explicacao: 'Porque sim.' }
  rede.responderPor(`/v1/artefatos/${APLICADA.artefatoId}`, {
    status: 200,
    corpo: {
      id: APLICADA.artefatoId,
      tipo: 'atividade_objetiva',
      titulo: APLICADA.titulo,
      turmaId: APLICADA.turmaId,
      disciplinaId: id(4),
      origemId: null,
      adaptacao: null,
      entrega: null,
      criadoEm: '2026-11-20T13:00:00.000Z',
      conteudo: { tipo: 'atividade_objetiva', titulo: APLICADA.titulo, questoes: [questao] },
      versoesAdaptadas: [],
      aplicacoes: [],
      fontes: [],
      secoesDasQuestoes: [null],
      classificacaoSuspensa: false,
    },
  })
  return rede
}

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
  // O download do PDF: o jsdom não tem `URL.createObjectURL`.
  URL.createObjectURL = vi.fn(() => 'blob:cadernos')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function montar(aplicada: AtividadeAplicada = APLICADA) {
  return renderScreen(<PainelNoPapel aplicada={aplicada} focoDeReserva={() => undefined} />)
}
const cartao = (nome: string) => screen.getByText(nome).closest('li') as HTMLElement
const chamadas = (rede: ReturnType<typeof fakeNetwork>, metodo: string, caminho: string) => rede.chamadas.filter((chamada) => chamada.metodo === metodo && chamada.caminho === caminho)

describe('PainelNoPapel: os estados da lista', () => {
  it('carregando, o painel diz que lê, e não diz que não há nada lido, nem que a turma está vazia, nem erro', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, () => new Promise<FakeResponse>(() => undefined))
    montar()
    expect(await screen.findByText('Carregando as folhas da prova…')).toBeTruthy()
    expect(screen.queryByText(/Imprima os cadernos/)).toBeNull()
    expect(screen.queryByText('Esta turma ainda não tem alunos.')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Imprimir cadernos' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Ler folhas' })).toBeNull()
  })

  it('com falha e sem leitura, a mensagem em português e "Tentar de novo", que lê de novo; nunca o convite de imprimir nem a lista vazia', async () => {
    const rede = redeDoPainel()
    let falhando = true
    let liberar: () => void = () => undefined
    const segurada = new Promise<void>((resolver) => (liberar = resolver))
    rede.responderPor(FOLHAS, async () => {
      if (falhando) return FALHA
      await segurada
      return lista(TURMA)
    })
    const usuario = userEvent.setup()
    montar()
    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível carregar as folhas. Tente de novo.')
    expect(screen.queryByText(/Imprima os cadernos/)).toBeNull()
    expect(screen.queryByText('Esta turma ainda não tem alunos.')).toBeNull()
    expect(screen.queryByText('Carregando as folhas da prova…')).toBeNull()
    falhando = false
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    // Sem leitura nenhuma, ler de novo volta ao estado de carregando (o erro sai, e a tela diz que lê).
    expect(await screen.findByText('Carregando as folhas da prova…')).toBeTruthy()
    expect(screen.queryByText('Não foi possível carregar as folhas. Tente de novo.')).toBeNull()
    liberar()
    expect(await screen.findByText('Ana Souza')).toBeTruthy()
    expect(screen.queryByText('Não foi possível carregar as folhas. Tente de novo.')).toBeNull()
  })

  it('a releitura que falha, com a lista já na tela, deixa a última lista e não mostra o erro', async () => {
    const rede = redeDoPainel()
    let falhando = false
    rede.responderPor(FOLHAS, () => (falhando ? FALHA : lista(TURMA)))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    falhando = true
    const antes = chamadas(rede, 'GET', FOLHAS).length
    // A releitura do painel vem do "Reimprimir" confirmado de outro aluno; aqui, a ação que relê a lista sem o erro: a invalidação.
    await usuario.click(within(cartao('Bia Lima')).getByRole('button', { name: /Reimprimir/ }))
    rede.responderPor(reimpressaoDe(2), { status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } })
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reimprimir' }))
    await waitFor(() => expect(chamadas(rede, 'GET', FOLHAS).length).toBeGreaterThan(antes))
    // O diálogo só fecha depois de a releitura terminar, e ela falhou: é daí em diante que a ausência do erro vale.
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(screen.queryByText('Não foi possível carregar as folhas. Tente de novo.')).toBeNull()
    expect(screen.getByText('Ana Souza')).toBeTruthy()
  })

  it('"Imprima os cadernos e, depois da prova, leia as folhas." só com a leitura terminada e nada lido; com uma folha lida, ele sai', async () => {
    const rede = redeDoPainel()
    let alunos: readonly Aluno[] = NINGUEM_LIDO
    rede.responderPor(FOLHAS, () => lista(alunos))
    const { unmount } = montar()
    expect(await screen.findByText('Imprima os cadernos e, depois da prova, leia as folhas.')).toBeTruthy()
    unmount()
    alunos = TURMA
    montar()
    await screen.findAllByText('Ana Souza')
    expect(screen.queryByText(/Imprima os cadernos/)).toBeNull()
  })

  it('"<n> lidas · <n> faltam" são os números de `contagens`: lidas e faltam diferentes, e a lançada à mão e a sem folha não entram em nenhum', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista([...TURMA, aluno(6, 'Fábio Reis', 'lida'), aluno(7, 'Gil Mota', 'falta')]))
    montar()
    expect((await screen.findByText(/lidas ·/)).textContent).toBe('2 lidas · 3 faltam')
  })

  it('a turma sem alunos diz isso, e não oferece imprimir nem ler', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista([]))
    montar()
    expect(await screen.findByText('Esta turma ainda não tem alunos.')).toBeTruthy()
    expect(screen.queryByText(/Imprima os cadernos/)).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
    expect((screen.getByRole('button', { name: 'Imprimir cadernos' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('a situação de cada aluno é texto: "Sem folha", "Falta ler", "Lida" e "Lançada à mão"; só quem não tem folha tem "Imprimir caderno", e os outros, "Reimprimir"', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    montar()
    await screen.findByText('Ana Souza')
    expect(within(cartao('Ana Souza')).getByText('Lida')).toBeTruthy()
    expect(within(cartao('Bia Lima')).getByText('Falta ler')).toBeTruthy()
    expect(within(cartao('Caio Rocha')).getByText('Lançada à mão')).toBeTruthy()
    expect(within(cartao('Dora Alves')).getByText('Sem folha')).toBeTruthy()
    expect(within(cartao('Dora Alves')).getByRole('button', { name: 'Imprimir caderno de Dora Alves' })).toBeTruthy()
    expect(within(cartao('Dora Alves')).queryByRole('button', { name: /Reimprimir/ })).toBeNull()
    for (const nome of ['Ana Souza', 'Bia Lima', 'Caio Rocha', 'Eva Dias']) {
      expect(within(cartao(nome)).getByRole('button', { name: `Reimprimir a folha de ${nome}` })).toBeTruthy()
      expect(within(cartao(nome)).queryByRole('button', { name: /Imprimir caderno de/ })).toBeNull()
    }
  })

  it('a lista segue a ordem de nome, não a da situação, e não diz versão, código, nota nem pontuação', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista([TURMA[3] as Aluno, TURMA[0] as Aluno, TURMA[2] as Aluno, TURMA[1] as Aluno]))
    montar()
    await screen.findByText('Ana Souza')
    const secao = document.querySelector('[data-painel-no-papel]') as HTMLElement
    expect(within(secao).getAllByRole('listitem').map((item) => item.querySelector('p')?.textContent)).toEqual(['Ana Souza', 'Bia Lima', 'Caio Rocha', 'Dora Alves'])
    expect(secao.textContent).not.toMatch(/vers[ãa]o|\bnotas?\b|\bconceitos?\b|pontua|ABCDEFGHJK/i)
  })

  it('"Ler folhas" leva ao endereço da leitura da aplicação, e só na prova aberta; encerrada, ninguém reimprime nem lê', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    const { unmount } = montar()
    await screen.findByText('Ana Souza')
    expect(screen.getByRole('link', { name: 'Ler folhas' }).getAttribute('href')).toBe(`/ler-folhas/${APLICADA.id}`)
    unmount()
    montar(ENCERRADA)
    await screen.findAllByText('Ana Souza')
    expect(screen.queryByRole('link', { name: 'Ler folhas' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Reimprimir/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Imprimir caderno de/ })).toBeNull()
    // Encerrada, o PDF continua: é só leitura.
    expect(screen.getByRole('button', { name: 'Imprimir cadernos' })).toBeTruthy()
  })
})

describe('PainelNoPapel: o PDF dos cadernos', () => {
  it('"Imprimir cadernos" pede o PDF de todos, com a sessão e sem `alunoId`, e diz que gera enquanto o arquivo não vem; depois, o botão volta', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    const pdf = rede.segurar()
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(screen.getByRole('button', { name: 'Imprimir cadernos' }))
    expect(await screen.findByText('Gerando o PDF…')).toBeTruthy()
    // Com um PDF no ar, nenhum outro botão de imprimir aceita clique (um por vez; o limite do usuário é 1).
    expect((screen.getByRole('button', { name: 'Imprimir cadernos' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Reimprimir a folha de Bia Lima' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Imprimir caderno de Dora Alves' }) as HTMLButtonElement).disabled).toBe(true)
    expect(chamadas(rede, 'GET', CADERNOS)).toHaveLength(1)
    expect(rede.chamadas.find((chamada) => chamada.caminho === CADERNOS)?.autorizacao).toMatch(/^Bearer /)
    await act(async () => pdf.liberar({ status: 200 }))
    await waitFor(() => expect(screen.queryByText('Gerando o PDF…')).toBeNull())
    expect((screen.getByRole('button', { name: 'Imprimir cadernos' }) as HTMLButtonElement).disabled).toBe(false)
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('sem nenhuma folha ativa (todos sem folha), "Imprimir cadernos" fica desligado: a API não tem PDF para dar', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista([aluno(1, 'Ana Souza', 'sem_folha'), aluno(2, 'Bia Lima', 'sem_folha')]))
    montar()
    await screen.findByText('Ana Souza')
    expect((screen.getByRole('button', { name: 'Imprimir cadernos' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('o `429` do usuário diz "Seu PDF ainda está sendo gerado. Espere ele baixar."', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(CADERNOS, erro(429, 'PDF_OCUPADO', 'usuario'))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(screen.getByRole('button', { name: 'Imprimir cadernos' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Seu PDF ainda está sendo gerado. Espere ele baixar.')
    expect(screen.queryByText('Gerando o PDF…')).toBeNull()
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it.each(['escola', 'instancia'])('o `429` da %s diz "Muitos PDFs sendo gerados agora. Tente de novo em um minuto.", e não a frase do usuário', async (motivo) => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(CADERNOS, erro(429, 'PDF_OCUPADO', motivo))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(screen.getByRole('button', { name: 'Imprimir cadernos' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Muitos PDFs sendo gerados agora. Tente de novo em um minuto.')
  })

  it('o erro do PDF diz "Não foi possível gerar o PDF. Tente de novo.", e um novo pedido tira o aviso antigo', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    let falhando = true
    rede.responderPor(CADERNOS, () => (falhando ? erro(500, 'ERRO_INTERNO') : { status: 200 }))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(screen.getByRole('button', { name: 'Imprimir cadernos' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível gerar o PDF. Tente de novo.')
    falhando = false
    await usuario.click(screen.getByRole('button', { name: 'Imprimir cadernos' }))
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('PainelNoPapel: imprimir o caderno de quem entrou depois e reimprimir', () => {
  it('"Imprimir caderno" cria a folha, relê a lista e baixa o PDF só daquele aluno; o foco vai à linha, que perdeu o botão', async () => {
    const rede = redeDoPainel()
    let criada = false
    rede.responderPor(FOLHAS, () => lista(criada ? TURMA.map((item) => (item.alunoId === id(104) ? aluno(4, 'Dora Alves', 'falta') : item)) : TURMA))
    rede.responderPor(reimpressaoDe(4), () => {
      criada = true
      return { status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } }
    })
    rede.responderPor(pdfDe(4), { status: 200 })
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(screen.getByRole('button', { name: 'Imprimir caderno de Dora Alves' }))
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1))
    expect(chamadas(rede, 'POST', reimpressaoDe(4))).toHaveLength(1)
    // A ordem: a folha nasce, a lista é relida, e só então o PDF sai (o PDF de quem ainda não tem folha daria `404`).
    const ordem = rede.chamadas.map((chamada) => `${chamada.metodo} ${chamada.caminho}`)
    expect(ordem.indexOf(`POST ${reimpressaoDe(4)}`)).toBeLessThan(ordem.lastIndexOf(`GET ${FOLHAS}`))
    expect(ordem.lastIndexOf(`GET ${FOLHAS}`)).toBeLessThan(ordem.indexOf(`GET ${pdfDe(4)}`))
    expect(within(cartao('Dora Alves')).getByText('Falta ler')).toBeTruthy()
    expect(within(cartao('Dora Alves')).queryByRole('button', { name: /Imprimir caderno de/ })).toBeNull()
    expect(document.activeElement).toBe(cartao('Dora Alves'))
  })

  it('"Reimprimir" confirma antes, e o pedido só sai ao confirmar: "A folha atual de <nome> deixa de valer."', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(reimpressaoDe(2), { status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } })
    rede.responderPor(pdfDe(2), { status: 200 })
    const focoNaLinha = vi.spyOn(HTMLLIElement.prototype, 'focus')
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Bia Lima')).getByRole('button', { name: /Reimprimir/ }))
    const dialogo = screen.getByRole('alertdialog')
    expect(within(dialogo).getByText('A folha atual de Bia Lima deixa de valer.')).toBeTruthy()
    expect(chamadas(rede, 'POST', reimpressaoDe(2))).toHaveLength(0)
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(chamadas(rede, 'POST', reimpressaoDe(2))).toHaveLength(0)
    await usuario.click(within(cartao('Bia Lima')).getByRole('button', { name: /Reimprimir/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reimprimir' }))
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1))
    expect(chamadas(rede, 'POST', reimpressaoDe(2))).toHaveLength(1)
    expect(chamadas(rede, 'GET', pdfDe(2))).toHaveLength(1)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    // Quem confirma pelo diálogo não leva o foco à linha: ele volta a quem abriu (só "Imprimir caderno", que perde o botão, o leva à linha).
    expect(focoNaLinha).not.toHaveBeenCalled()
  })

  it('dois alunos com o mesmo nome: a confirmação e o pedido são do aluno clicado, com "(2 de 2)" no texto', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista([aluno(1, 'Ana Souza', 'falta'), aluno(2, 'Ana Souza', 'lida')]))
    rede.responderPor(reimpressaoDe(2), { status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } })
    rede.responderPor(pdfDe(2), { status: 200 })
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza (1 de 2)')
    await usuario.click(screen.getByRole('button', { name: 'Reimprimir a folha de Ana Souza (2 de 2)' }))
    const dialogo = screen.getByRole('alertdialog')
    expect(within(dialogo).getByText('A folha atual de Ana Souza (2 de 2) deixa de valer.')).toBeTruthy()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Reimprimir' }))
    await waitFor(() => expect(chamadas(rede, 'POST', reimpressaoDe(2))).toHaveLength(1))
    expect(chamadas(rede, 'POST', reimpressaoDe(1))).toHaveLength(0)
  })

  it('o clique duplo em confirmar manda um pedido só', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(reimpressaoDe(2), () => segurada)
    rede.responderPor(pdfDe(2), { status: 200 })
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Bia Lima')).getByRole('button', { name: /Reimprimir/ }))
    const confirmar = within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reimprimir' })
    await act(async () => {
      confirmar.click()
      // Com a gravação no ar, o painel inteiro espera: nenhum botão de imprimir aceita outro clique.
      await Promise.resolve()
      confirmar.click()
    })
    await waitFor(() => expect((screen.getByRole('button', { name: 'Imprimir cadernos' }) as HTMLButtonElement).disabled).toBe(true))
    expect((screen.getByRole('button', { name: 'Imprimir caderno de Dora Alves' }) as HTMLButtonElement).disabled).toBe(true)
    liberar({ status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } })
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1))
    expect(chamadas(rede, 'POST', reimpressaoDe(2))).toHaveLength(1)
  })

  it('o erro de reimprimir diz "Não foi possível salvar. Tente de novo em instantes." no diálogo, não baixa PDF, e ao reabrir o erro saiu', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(reimpressaoDe(2), erro(500, 'ERRO_INTERNO'))
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Bia Lima')).getByRole('button', { name: /Reimprimir/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reimprimir' }))
    expect((await within(screen.getByRole('alertdialog')).findByRole('alert')).textContent).toBe('Não foi possível salvar. Tente de novo em instantes.')
    // Com o diálogo aberto o erro é dele só: ao lado da lista não há um segundo aviso.
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(rede.chamadas.some((chamada) => chamada.caminho.startsWith(CADERNOS))).toBe(false)
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    // Fechado o diálogo, a falha fica ao lado da lista, como a de encerrar; ao reabrir, ela sai dos dois lugares.
    expect(screen.getByRole('alert').textContent).toBe('Não foi possível salvar. Tente de novo em instantes.')
    await usuario.click(within(cartao('Bia Lima')).getByRole('button', { name: /Reimprimir/ }))
    // O diálogo tem o seu `alert` sempre na página, e vazio: o que sai é o texto.
    expect(screen.getAllByRole('alert').map((alerta) => alerta.textContent)).toEqual([''])
  })

  it('o erro de "Imprimir caderno", que não abre diálogo, fica ao lado da lista e sai ao tentar de novo', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, lista(TURMA))
    let falhando = true
    rede.responderPor(reimpressaoDe(4), () => (falhando ? erro(500, 'ERRO_INTERNO') : { status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } }))
    rede.responderPor(pdfDe(4), { status: 200 })
    const usuario = userEvent.setup()
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(screen.getByRole('button', { name: 'Imprimir caderno de Dora Alves' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível salvar. Tente de novo em instantes.')
    falhando = false
    await usuario.click(screen.getByRole('button', { name: 'Imprimir caderno de Dora Alves' }))
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a lista relida com a confirmação aberta não a troca de aluno, nem o nome dele quando um homônimo entra antes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const rede = redeDoPainel()
    let ordem: readonly Aluno[] = TURMA
    rede.responderPor(FOLHAS, () => lista(ordem))
    rede.responderPor(reimpressaoDe(3), { status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } })
    rede.responderPor(pdfDe(3), { status: 200 })
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    montar()
    await screen.findByText('Ana Souza')
    await usuario.click(within(cartao('Caio Rocha')).getByRole('button', { name: /Reimprimir/ }))
    // A lista volta com outra ordem, sem a Ana (saiu da turma) e com outro "Caio Rocha" (o id dele vem depois do clicado, e é o novo que vira "(2 de 2)" na lista): a confirmação continua sendo a do Caio clicado, e o pedido, o dele.
    ordem = [aluno(9, 'Caio Rocha', 'falta'), TURMA[3] as Aluno, TURMA[2] as Aluno, TURMA[1] as Aluno]
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16_000)
    })
    expect(await screen.findByText('Caio Rocha (2 de 2)')).toBeTruthy()
    expect(screen.queryByText('Ana Souza')).toBeNull()
    expect(within(screen.getByRole('alertdialog')).getByText('A folha atual de Caio Rocha deixa de valer.')).toBeTruthy()
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reimprimir' }))
    await waitFor(() => expect(chamadas(rede, 'POST', reimpressaoDe(3))).toHaveLength(1))
    expect(chamadas(rede, 'POST', reimpressaoDe(9))).toHaveLength(0)
  })
})

describe('PainelNoPapel: a releitura de 15 s', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('com a prova aberta, a lista é relida a cada 15 s, e o que a leitura das folhas mudou aparece sem recarregar', async () => {
    const rede = redeDoPainel()
    let alunos: readonly Aluno[] = NINGUEM_LIDO
    rede.responderPor(FOLHAS, () => lista(alunos))
    montar()
    expect(await screen.findByText('0 lidas · 2 faltam')).toBeTruthy()
    expect(chamadas(rede, 'GET', FOLHAS)).toHaveLength(1)
    alunos = [aluno(1, 'Ana Souza', 'lida'), aluno(2, 'Bia Lima', 'falta')]
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16_000)
    })
    expect(await screen.findByText('1 lidas · 1 falta')).toBeTruthy()
    expect(chamadas(rede, 'GET', FOLHAS).length).toBeGreaterThanOrEqual(2)
  })

  it('com a prova encerrada, a lista não é relida sozinha', async () => {
    const rede = redeDoPainel()
    rede.responderPor(FOLHAS, () => lista(TURMA))
    montar(ENCERRADA)
    await screen.findByText('Ana Souza')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(46_000)
    })
    expect(chamadas(rede, 'GET', FOLHAS)).toHaveLength(1)
  })
})
