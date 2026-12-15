// @vitest-environment jsdom
import type { AtividadeAplicada, FolhasResponse } from '@educa/shared'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { createQueryClient } from '../../../api/query-client'
import { buttonVariants } from '../../../components/ui/button-variants'
import { artefatoQueryOptions } from '../artefatos/api/artefatos'
import { atividadesAplicadasQueryOptions } from '../atividades/api/atividades'
import { PainelNoPapel } from './PainelNoPapel'
import { TEXTO_DA_PRESENCA_RECUSADA, TEXTO_DO_ERRO_AO_SALVAR, TEXTO_DO_ERRO_DE_SABER_AS_DISCURSIVAS, TEXTO_DO_PDF_DO_USUARIO } from './painel-no-papel'

/**
 * O painel no papel com discursiva (assistente-e-papel-na-discursiva; RF4; `cenarios.md` §6): "Imprimir as discursivas", "Marcar presente" e "Desfazer" na prova sem objetiva, e, encerrada, quantas discursivas de cada aluno já foram
 * lançadas. A rede é falsa; a peça e o cliente de consultas são os de verdade.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const APLICADA: AtividadeAplicada = {
  id: id(1),
  artefatoId: id(2),
  turmaId: id(3),
  titulo: 'Redação sobre a água',
  avaliativa: true,
  estado: 'aberta',
  questoes: 0,
  aplicadaEm: '2026-11-24T12:00:00.000Z',
  encerradaEm: null,
  janela: { abreEm: '2026-11-24T13:00:00.000Z', fechaEm: '2026-11-24T14:40:00.000Z' },
  duracaoMin: null,
  comTempoAdicional: 0,
  participacao: { alunos: 3, iniciaram: 0, enviaram: 0 },
  entrega: null,
  modo: 'papel_foto',
  versoes: 1,
}
const ENCERRADA: AtividadeAplicada = { ...APLICADA, estado: 'encerrada', encerradaEm: '2026-11-24T14:00:00.000Z' }
const MISTA: AtividadeAplicada = { ...APLICADA, questoes: 2 }
const BASE = `/v1/atividades-aplicadas/${APLICADA.id}/papel`
const FOLHAS = `${BASE}/folhas`
const ARTEFATO = `/v1/artefatos/${APLICADA.artefatoId}`

type Aluno = FolhasResponse['alunos'][number]
const aluno = (n: number, nome: string, situacao: Aluno['situacao'], discursivas?: Aluno['discursivas']): Aluno => ({
  alunoId: id(100 + n),
  nome,
  situacao,
  ...(situacao === 'sem_folha' ? {} : { codigo: `ABCDEFGHJK${String(10 + n)}` }),
  ...(discursivas === undefined ? {} : { discursivas }),
})
const respostasDe = (n: number) => `${BASE}/alunos/${id(100 + n)}/respostas`
const reimpressaoDe = (n: number) => `${FOLHAS}/${id(100 + n)}/reimpressao`

function lista(alunos: readonly Aluno[], questoes = 0): FakeResponse {
  const quantos = (situacao: Aluno['situacao']) => alunos.filter((item) => item.situacao === situacao).length
  return { status: 200, corpo: { questoes, alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } } }
}
const TURMA: readonly Aluno[] = [aluno(1, 'Ana Souza', 'falta'), aluno(2, 'Bia Lima', 'manual'), aluno(3, 'Caio Rocha', 'sem_folha')]
const erro = (status: number, codigo: string, motivo?: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001', ...(motivo === undefined ? {} : { motivo }) } } })
const SEM_CONTEUDO: FakeResponse = { status: 204 }

const discursiva = { formato: 'discursiva', enunciado: 'Explique.', habilidade: null, limiteDeCaracteres: 600, rubrica: { criterios: [{ nome: 'Argumento', niveis: [{ nome: '0', descricao: 'Não argumenta.' }, { nome: '1', descricao: 'Argumenta.' }] }] } }
function artefato(comDiscursiva: boolean): FakeResponse {
  const questao = { enunciado: 'Qual?', alternativas: ['a', 'b', 'c', 'd'], gabarito: 0, habilidade: null, citacao: { materialId: id(9), pagina: 1, trecho: 'Trecho do material.' }, explicacao: 'Porque sim.' }
  const corpo = {
    id: APLICADA.artefatoId,
    tipo: 'atividade_objetiva',
    titulo: APLICADA.titulo,
    turmaId: APLICADA.turmaId,
    disciplinaId: id(4),
    origemId: null,
    adaptacao: null,
    entrega: null,
    criadoEm: '2026-11-20T13:00:00.000Z',
    conteudo: { tipo: 'atividade_objetiva', titulo: APLICADA.titulo, questoes: [questao], ...(comDiscursiva ? { discursivas: [discursiva] } : {}) },
    versoesAdaptadas: [],
    aplicacoes: [],
    fontes: [],
    secoesDasQuestoes: [null],
    classificacaoSuspensa: false,
  }
  return { status: 200, corpo }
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
  URL.createObjectURL = vi.fn(() => 'blob:discursivas')
  URL.revokeObjectURL = vi.fn()
})

/** Quem mais lê a lista de atividades da turma, como a tela em volta do painel: é o que mostra a releitura dela. */
function LeitorDasAtividades() {
  useQuery(atividadesAplicadasQueryOptions(APLICADA.turmaId))
  return null
}

function montar(rede: FakeNetwork, aplicada: AtividadeAplicada = APLICADA) {
  rede.responderPor('/v1/atividades-aplicadas', { status: 200, corpo: { itens: [] } })
  return renderScreen(
    <>
      <LeitorDasAtividades />
      <PainelNoPapel aplicada={aplicada} focoDeReserva={() => undefined} />
    </>,
  )
}
/** O painel com o cliente de consultas na mão, e a troca da aplicação sem desmontar: é o que a tela em volta faz quando a relê. */
function montarComCliente(rede: FakeNetwork, aplicada: AtividadeAplicada) {
  rede.responderPor('/v1/atividades-aplicadas', { status: 200, corpo: { itens: [] } })
  const cliente = createQueryClient()
  const arvore = (atual: AtividadeAplicada) => (
    <QueryClientProvider client={cliente}>
      <PainelNoPapel aplicada={atual} focoDeReserva={() => undefined} />
    </QueryClientProvider>
  )
  const tela = render(arvore(aplicada))
  return { cliente, mudar: (atual: AtividadeAplicada) => tela.rerender(arvore(atual)) }
}
/** A face do botão pela mesma tabela do `Button`: é o que diz qual é a ação principal da seção. */
const temAFace = (botao: HTMLElement, variante: 'primario' | 'secundario') => botao.className.startsWith(buttonVariants({ variante }))

const cartao = (nome: string) => screen.getByText(nome).closest('li') as HTMLElement
const chamadas = (rede: FakeNetwork, metodo: string, caminho: string) => rede.chamadas.filter((chamada) => chamada.metodo === metodo && chamada.caminho === caminho)
const releiturasDaTurma = (rede: FakeNetwork) => rede.chamadas.filter((chamada) => chamada.caminho.startsWith('/v1/atividades-aplicadas?')).length
/** Os corpos dos `PUT` que saíram, lidos do `fetch`: a rede falsa guarda só o caminho. */
function corposGravados(): unknown[] {
  const pedidos = (fetch as unknown as Mock<(caminho: string, opcoes?: RequestInit) => Promise<Response>>).mock.calls
  return pedidos.filter(([, opcoes]) => opcoes?.method === 'PUT').map(([, opcoes]) => JSON.parse(String(opcoes?.body)) as unknown)
}
/** Leva o foco ao `body`, como o navegador faz com o botão que se desliga. */
function perderOFoco(): void {
  const passageiro = document.body.appendChild(document.createElement('button'))
  act(() => passageiro.focus())
  passageiro.remove()
}
const marcar = (nome: string) => screen.getByRole('button', { name: `Marcar presente: ${nome}` })

describe('a prova no papel sem objetiva: o que o painel mostra', () => {
  it('conta presentes, diz "Presente" e "Sem presença marcada", imprime só as discursivas e não oferece caderno, leitura, letra nem reimpressão; o artefato nem é lido', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    montar(rede)
    await screen.findByText('Ana Souza')
    expect(screen.getByText('1 presente · 2 sem presença marcada')).toBeTruthy()
    expect(within(cartao('Ana Souza')).getByText('Sem presença marcada')).toBeTruthy()
    expect(within(cartao('Bia Lima')).getByText('Presente')).toBeTruthy()
    expect(within(cartao('Caio Rocha')).getByText('Sem presença marcada')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText('Lançada à mão')).toBeNull()
    expect(screen.queryByText('Falta ler')).toBeNull()
    expect(screen.queryByText('Sem folha')).toBeNull()
    expect(temAFace(screen.getByRole('button', { name: 'Imprimir as discursivas' }), 'primario')).toBe(true)
    expect(screen.queryByRole('button', { name: 'Imprimir cadernos' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Ler folhas' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Lançar à mão|Reimprimir|Imprimir caderno|Desfazer leitura/ })).toBeNull()
    expect(marcar('Ana Souza')).toBeTruthy()
    expect(marcar('Caio Rocha')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Marcar presente: Bia Lima' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Desfazer a presença de Bia Lima' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Desfazer a presença de Ana Souza' })).toBeNull()
    expect(chamadas(rede, 'GET', ARTEFATO)).toHaveLength(0)
  })

  it('com ninguém marcado, o convite é imprimir as discursivas e marcar quem esteve, e não ler folhas', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista([aluno(1, 'Ana Souza', 'falta'), aluno(2, 'Bia Lima', 'falta')]))
    montar(rede)
    expect(await screen.findByText('Imprima as discursivas e, depois da prova, marque quem esteve presente.')).toBeTruthy()
    expect(screen.queryByText(/leia as folhas/)).toBeNull()
  })

  it('"Imprimir as discursivas" baixa o PDF delas, um por vez; o `429` do próprio usuário diz para esperar', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(`${BASE}/discursivas.pdf`, () => new Promise<FakeResponse>((resolver) => (liberar = resolver)))
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Ana Souza')
    const botao = screen.getByRole('button', { name: 'Imprimir as discursivas' }) as HTMLButtonElement
    await usuario.click(botao)
    expect(await screen.findByText('Gerando o PDF…')).toBeTruthy()
    expect(botao.disabled).toBe(true)
    expect(chamadas(rede, 'GET', `${BASE}/discursivas.pdf`)).toHaveLength(1)
    expect(chamadas(rede, 'GET', `${BASE}/cadernos.pdf`)).toHaveLength(0)
    await act(async () => liberar(erro(429, 'PDF_OCUPADO', 'usuario')))
    expect((await screen.findByRole('alert')).textContent).toBe(TEXTO_DO_PDF_DO_USUARIO)
    expect(botao.disabled).toBe(false)
  })
})

describe('a prova no papel com objetiva e discursiva', () => {
  it('"Imprimir as discursivas" fica ao lado dos cadernos quando o artefato tem discursiva, e a folha, a leitura e o lançamento à mão continuam', async () => {
    const rede = fakeNetwork()
    rede.responderPor(ARTEFATO, artefato(true))
    rede.responderPor(FOLHAS, lista(TURMA, 2))
    montar(rede, MISTA)
    // Ao lado dos cadernos, ela é a segunda ação.
    expect(temAFace(await screen.findByRole('button', { name: 'Imprimir as discursivas' }), 'secundario')).toBe(true)
    expect(screen.getByRole('button', { name: 'Imprimir cadernos' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ler folhas' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Lançar à mão as respostas de Ana Souza' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Marcar presente/ })).toBeNull()
    expect(screen.getByText('0 lidas · 1 falta')).toBeTruthy()
  })

  it('os dois PDFs dividem a vaga: com um no ar, o botão do outro fica desligado e sai um pedido só', async () => {
    const rede = fakeNetwork()
    rede.responderPor(ARTEFATO, artefato(true))
    rede.responderPor(FOLHAS, lista(TURMA, 2))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurar = () => new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(`${BASE}/cadernos.pdf`, segurar)
    rede.responderPor(`${BASE}/discursivas.pdf`, segurar)
    const usuario = userEvent.setup()
    montar(rede, MISTA)
    const dasDiscursivas = (await screen.findByRole('button', { name: 'Imprimir as discursivas' })) as HTMLButtonElement
    const dosCadernos = screen.getByRole('button', { name: 'Imprimir cadernos' }) as HTMLButtonElement
    const pdfsPedidos = () => chamadas(rede, 'GET', `${BASE}/cadernos.pdf`).length + chamadas(rede, 'GET', `${BASE}/discursivas.pdf`).length

    await usuario.click(dosCadernos)
    await waitFor(() => expect(dosCadernos.disabled).toBe(true))
    expect(dasDiscursivas.disabled).toBe(true)
    await usuario.click(dasDiscursivas)
    expect(pdfsPedidos()).toBe(1)
    await act(async () => liberar({ status: 200 }))
    await waitFor(() => expect(dasDiscursivas.disabled).toBe(false))

    await usuario.click(dasDiscursivas)
    await waitFor(() => expect(dasDiscursivas.disabled).toBe(true))
    expect(dosCadernos.disabled).toBe(true)
    await usuario.click(dosCadernos)
    expect(pdfsPedidos()).toBe(2)
    await act(async () => liberar({ status: 200 }))
    await waitFor(() => expect(dosCadernos.disabled).toBe(false))
  })

  it('só de objetivas, o botão das discursivas não existe, depois de o artefato chegar', async () => {
    const rede = fakeNetwork()
    let liberar: () => void = () => undefined
    const segurada = new Promise<void>((resolver) => (liberar = resolver))
    let lido = false
    rede.responderPor(ARTEFATO, async () => {
      await segurada
      lido = true
      return artefato(false)
    })
    rede.responderPor(FOLHAS, lista(TURMA, 2))
    montar(rede, MISTA)
    await screen.findByText('Ana Souza')
    expect(screen.queryByRole('button', { name: 'Imprimir as discursivas' })).toBeNull()
    // Ainda lendo não é falha: nada de alerta.
    expect(screen.queryByRole('alert')).toBeNull()
    await act(async () => liberar())
    await waitFor(() => expect(lido).toBe(true))
    await act(async () => undefined)
    expect(screen.queryByRole('button', { name: 'Imprimir as discursivas' })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('se não dá para saber se há discursiva, a tela diz isso e "Tentar de novo" lê outra vez', async () => {
    const rede = fakeNetwork()
    let falhando = true
    rede.responderPor(ARTEFATO, () => (falhando ? erro(429, 'LIMITE_EXCEDIDO') : artefato(true)))
    rede.responderPor(FOLHAS, lista(TURMA, 2))
    const usuario = userEvent.setup()
    montar(rede, MISTA)
    expect((await screen.findByRole('alert')).textContent).toBe(TEXTO_DO_ERRO_DE_SABER_AS_DISCURSIVAS)
    falhando = false
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('button', { name: 'Imprimir as discursivas' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('o que já se sabe não se perde', () => {
  it('a releitura do artefato que falha deixa o botão das discursivas, sem alerta', async () => {
    const rede = fakeNetwork()
    let falhando = false
    rede.responderPor(ARTEFATO, () => (falhando ? erro(429, 'LIMITE_EXCEDIDO') : artefato(true)))
    rede.responderPor(FOLHAS, lista(TURMA, 2))
    const { cliente } = montarComCliente(rede, MISTA)
    await screen.findByRole('button', { name: 'Imprimir as discursivas' })
    falhando = true
    await act(() => cliente.refetchQueries({ queryKey: artefatoQueryOptions(APLICADA.artefatoId).queryKey }))
    // A tela é avisada da falha num quadro depois: sem esperar, o que se lê ainda é a tela de antes.
    await act(() => new Promise((resolver) => setTimeout(resolver, 20)))
    expect(cliente.getQueryState(artefatoQueryOptions(APLICADA.artefatoId).queryKey)?.status).toBe('error')
    expect(screen.getByRole('button', { name: 'Imprimir as discursivas' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a presença recusada com a prova que encerrou: o botão sai e o erro fica na linha', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(1), erro(404, 'NAO_ENCONTRADO'))
    const usuario = userEvent.setup()
    const { mudar } = montarComCliente(rede, APLICADA)
    await screen.findByText('Ana Souza')
    await usuario.click(marcar('Ana Souza'))
    await within(cartao('Ana Souza')).findByRole('alert')
    mudar(ENCERRADA)
    expect(within(cartao('Ana Souza')).getByRole('alert').textContent).toBe(TEXTO_DA_PRESENCA_RECUSADA)
    expect(screen.queryByRole('button', { name: /Marcar presente|Desfazer/ })).toBeNull()
  })
})

describe('"Marcar presente" e "Desfazer"', () => {
  it('a folha que a API diz lida também conta como presente, com o "Desfazer"', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista([aluno(1, 'Ana Souza', 'lida')]))
    montar(rede)
    await screen.findByText('Ana Souza')
    expect(within(cartao('Ana Souza')).getByRole('button', { name: 'Desfazer a presença de Ana Souza' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Marcar presente/ })).toBeNull()
  })

  it('o clique duplo manda um `PUT` só, sem marca nenhuma; enquanto grava, o botão da aluna fica desligado e o dos outros não; depois a linha diz "Presente", leva o foco, e a atividade é relida', async () => {
    const rede = fakeNetwork()
    let alunos: readonly Aluno[] = TURMA
    rede.responderPor(FOLHAS, () => lista(alunos))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(respostasDe(1), () => new Promise<FakeResponse>((resolver) => (liberar = resolver)))
    montar(rede)
    await screen.findByText('Ana Souza')
    await waitFor(() => expect(releiturasDaTurma(rede)).toBe(1))
    const botao = marcar('Ana Souza') as HTMLButtonElement
    botao.focus()
    act(() => {
      botao.click()
      botao.click()
    })
    await waitFor(() => expect(botao.disabled).toBe(true))
    expect(botao.textContent).toBe('Marcando…')
    // O nome que o leitor de tela diz acompanha o que a tela mostra.
    expect(screen.getByRole('button', { name: 'Marcando…: Ana Souza' })).toBe(botao)
    expect((marcar('Caio Rocha') as HTMLButtonElement).disabled).toBe(false)
    expect(chamadas(rede, 'PUT', respostasDe(1))).toHaveLength(1)
    expect(corposGravados()).toEqual([{ marcas: [], substituir: false }])
    // No navegador o botão desligado perde o foco para o `body`; o `jsdom` não faz isso sozinho, nem com `blur()`.
    perderOFoco()
    expect(document.activeElement).toBe(document.body)
    alunos = [aluno(1, 'Ana Souza', 'manual'), ...TURMA.slice(1)]
    await act(async () => liberar(SEM_CONTEUDO))
    await waitFor(() => expect(within(cartao('Ana Souza')).getByText('Presente')).toBeTruthy())
    await waitFor(() => expect(document.activeElement).toBe(cartao('Ana Souza')))
    expect(releiturasDaTurma(rede)).toBe(2)
    expect(screen.getByRole('button', { name: 'Desfazer a presença de Ana Souza' })).toBeTruthy()
    expect(chamadas(rede, 'POST', reimpressaoDe(1))).toHaveLength(0)
  })

  it('no navegador que deixa o foco no botão desligado, ele também vai à linha, e não se perde com o botão que sai', async () => {
    const rede = fakeNetwork()
    let alunos: readonly Aluno[] = TURMA
    rede.responderPor(FOLHAS, () => lista(alunos))
    rede.responderPor(respostasDe(1), () => {
      alunos = [aluno(1, 'Ana Souza', 'manual'), ...TURMA.slice(1)]
      return SEM_CONTEUDO
    })
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Ana Souza')
    await usuario.click(marcar('Ana Souza'))
    await waitFor(() => expect(within(cartao('Ana Souza')).getByText('Presente')).toBeTruthy())
    await waitFor(() => expect(document.activeElement).toBe(cartao('Ana Souza')))
  })

  it('quem marcou e já foi para outra linha não é puxado de volta', async () => {
    const rede = fakeNetwork()
    let alunos: readonly Aluno[] = TURMA
    rede.responderPor(FOLHAS, () => lista(alunos))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(respostasDe(1), () => new Promise<FakeResponse>((resolver) => (liberar = resolver)))
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Ana Souza')
    await usuario.click(marcar('Ana Souza'))
    marcar('Caio Rocha').focus()
    alunos = [aluno(1, 'Ana Souza', 'manual'), ...TURMA.slice(1)]
    await act(async () => liberar(SEM_CONTEUDO))
    await waitFor(() => expect(within(cartao('Ana Souza')).getByText('Presente')).toBeTruthy())
    expect(document.activeElement).toBe(marcar('Caio Rocha'))
  })

  it('duas alunas com o mesmo nome: o botão diz qual, e o `PUT` vai à que foi clicada', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista([aluno(1, 'Ana Souza', 'falta'), aluno(2, 'Ana Souza', 'falta')]))
    rede.responderPor(respostasDe(1), SEM_CONTEUDO)
    rede.responderPor(respostasDe(2), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar(rede)
    await usuario.click(await screen.findByRole('button', { name: 'Marcar presente: Ana Souza (2 de 2)' }))
    await waitFor(() => expect(chamadas(rede, 'PUT', respostasDe(2))).toHaveLength(1))
    expect(chamadas(rede, 'PUT', respostasDe(1))).toHaveLength(0)
    await usuario.click(screen.getByRole('button', { name: 'Marcar presente: Ana Souza (1 de 2)' }))
    await waitFor(() => expect(chamadas(rede, 'PUT', respostasDe(1))).toHaveLength(1))
    expect(chamadas(rede, 'PUT', respostasDe(2))).toHaveLength(1)
  })

  it('quem entrou depois ganha a folha antes da presença', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(reimpressaoDe(3), { status: 200, corpo: { codigo: 'ZZZZZZZZZZZZ' } })
    rede.responderPor(respostasDe(3), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Ana Souza')
    await usuario.click(marcar('Caio Rocha'))
    await waitFor(() => expect(chamadas(rede, 'PUT', respostasDe(3))).toHaveLength(1))
    const ordem = rede.chamadas.filter((chamada) => chamada.metodo !== 'GET').map((chamada) => `${chamada.metodo} ${chamada.caminho}`)
    expect(ordem).toEqual([`POST ${reimpressaoDe(3)}`, `PUT ${respostasDe(3)}`])
  })

  it('sem a folha, a presença não é gravada, e a linha diz que não salvou', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(reimpressaoDe(3), erro(429, 'LIMITE_EXCEDIDO'))
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Ana Souza')
    await usuario.click(marcar('Caio Rocha'))
    expect((await within(cartao('Caio Rocha')).findByRole('alert')).textContent).toBe(TEXTO_DO_ERRO_AO_SALVAR)
    expect(chamadas(rede, 'PUT', respostasDe(3))).toHaveLength(0)
  })

  it('o `404` diz que a prova pode ter sido encerrada, na linha dela, e a lista é relida; tentar de novo tira o erro', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    let resposta = erro(404, 'NAO_ENCONTRADO')
    rede.responderPor(respostasDe(1), () => resposta)
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Ana Souza')
    const antes = chamadas(rede, 'GET', FOLHAS).length
    await usuario.click(marcar('Ana Souza'))
    expect((await within(cartao('Ana Souza')).findByRole('alert')).textContent).toBe(TEXTO_DA_PRESENCA_RECUSADA)
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(chamadas(rede, 'GET', FOLHAS).length).toBeGreaterThan(antes)
    await waitFor(() => expect((marcar('Ana Souza') as HTMLButtonElement).disabled).toBe(false))
    resposta = SEM_CONTEUDO
    await usuario.click(marcar('Ana Souza'))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(chamadas(rede, 'PUT', respostasDe(1))).toHaveLength(2)
  })

  it('"Desfazer" confirma antes, dizendo o efeito, e só então apaga; a lista e a atividade são relidas', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista(TURMA))
    rede.responderPor(respostasDe(2), SEM_CONTEUDO)
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Bia Lima')
    await waitFor(() => expect(releiturasDaTurma(rede)).toBe(1))
    await usuario.click(screen.getByRole('button', { name: 'Desfazer a presença de Bia Lima' }))
    const dialogo = screen.getByRole('alertdialog', { name: 'Desfazer a presença' })
    expect(within(dialogo).getByText('Bia Lima deixa de contar como presente, e sem presença não há discursiva a lançar.')).toBeTruthy()
    expect(dialogo.textContent).not.toContain('folha')
    expect(chamadas(rede, 'DELETE', respostasDe(2))).toHaveLength(0)
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desfazer a presença' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(chamadas(rede, 'DELETE', respostasDe(2))).toHaveLength(1)
    await waitFor(() => expect(releiturasDaTurma(rede)).toBe(2))
  })

  it('abrir o "Desfazer" tira o erro que a linha ainda mostrava', async () => {
    const rede = fakeNetwork()
    let alunos: readonly Aluno[] = TURMA
    rede.responderPor(FOLHAS, () => lista(alunos))
    // A presença gravou em outro aparelho: este pedido falha, e a releitura já traz a aluna presente.
    rede.responderPor(respostasDe(1), () => {
      alunos = [aluno(1, 'Ana Souza', 'manual'), ...TURMA.slice(1)]
      return erro(429, 'LIMITE_EXCEDIDO')
    })
    const usuario = userEvent.setup()
    montar(rede)
    await screen.findByText('Ana Souza')
    await usuario.click(marcar('Ana Souza'))
    await within(cartao('Ana Souza')).findByRole('alert')
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer a presença de Ana Souza' }))
    await waitFor(() => expect(screen.queryByText(TEXTO_DO_ERRO_AO_SALVAR)).toBeNull())
  })
})

describe('a prova encerrada: quantas discursivas de cada aluno já foram lançadas', () => {
  it('diz "N de M lançadas" para quem é do lote, no singular quando é uma, e nada para quem faltou; sem marcar nem desfazer', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(FOLHAS, () => new Promise<FakeResponse>((resolver) => (liberar = resolver)))
    montar(rede, ENCERRADA)
    expect(await screen.findByText('Carregando as folhas da prova…')).toBeTruthy()
    expect(screen.queryByText(/^Discursivas:/)).toBeNull()
    await act(async () => liberar(lista([aluno(1, 'Ana Souza', 'manual', { lancadas: 0, total: 2 }), aluno(2, 'Bia Lima', 'manual', { lancadas: 1, total: 1 }), aluno(3, 'Caio Rocha', 'falta')])))
    await screen.findByText('Ana Souza')
    expect(within(cartao('Ana Souza')).getByText('Discursivas: 0 de 2 lançadas')).toBeTruthy()
    expect(within(cartao('Bia Lima')).getByText('Discursivas: 1 de 1 lançada')).toBeTruthy()
    expect(within(cartao('Caio Rocha')).queryByText(/^Discursivas:/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Marcar presente|Desfazer/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Imprimir as discursivas' })).toBeTruthy()
    expect(screen.queryByText(/0 de 0/)).toBeNull()
    expect(screen.getByRole('link', { name: 'Lançar as discursivas' }).getAttribute('href')).toBe(`/lancar-discursivas/${ENCERRADA.id}`)
  })

  it('sem ninguém no lote (todos faltaram), não há o que lançar: o painel não oferece "Lançar as discursivas"', async () => {
    const rede = fakeNetwork()
    rede.responderPor(FOLHAS, lista([aluno(3, 'Caio Rocha', 'falta')]))
    montar(rede, ENCERRADA)
    await screen.findByText('Caio Rocha')
    expect(screen.queryByRole('link', { name: 'Lançar as discursivas' })).toBeNull()
  })
})
