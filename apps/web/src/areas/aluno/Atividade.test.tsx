// @vitest-environment jsdom
import { ErrorCode, MENSAGENS_DE_ERRO, type MeuDiagnosticoResponse } from '@educa/shared'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { classesOf } from '../../__fixtures__/class-colors'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../__fixtures__/render-screen'
import { createQueryClient } from '../../api/query-client'
import { euQueryOptions } from '../../api/eu'
import { AVISO_DE_OUTRA_JANELA, FALA_DA_ENTREGA, ROTULO_DE_VOLTAR_AS_TAREFAS } from './atividade'
import { AVISO_DA_AVALIACAO } from './atividades'
import Atividade from './Atividade'
import AbrirAtividade from './AntesDeComecar'
import ProvaEmFoco from './ProvaEmFoco'
import type { PortaDaProva } from '../../api/atividades-do-aluno'

/**
 * A atividade do aluno na tela (51.0, RF21): a escolha que perdeu para uma mais nova de outra janela não é reenviada, a
 * alternativa que fica marcada é a gravada, e o aviso "Sua resposta foi alterada em outra janela" aparece em lugar fixo,
 * numa região `role="status"`. A rede é falsa; a fila de respostas, o cliente de consultas e a tela são os de verdade.
 * O tamanho e o toque nas duas larguras, e o fluxo inteiro, são do e2e (`e2e/aluno-atividade.spec.ts`).
 *
 * A fila de respostas é uma por atividade e vive no módulo, como na aba: cada caso usa uma atividade (id) própria.
 *
 * A moldura, os quatro estados e a comemoração do envio são da tarefa 6.0 da X4 (RF7, RF8, RF20), no fim do arquivo. O
 * `jsdom` não tem `ResizeObserver` (a barra presa mede a si mesma) nem o `dialog` modal (o diálogo "Enviar a atividade?"):
 * o teste os põe, e são API do navegador, e não peça nossa.
 */
setupScreen()

/** O `jsdom` não tem `matchMedia`: a janela que o caso diz que tem (o Chromebook, 1366 px, por padrão) responde às consultas `min-width`. */
function janelaDe(largura: number): void {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: Number(/min-width:\s*(\d+)px/.exec(consulta)?.[1] ?? Number.POSITIVE_INFINITY) <= largura,
    media: consulta,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
}

beforeEach(() => {
  janelaDe(1366)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  )
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

const idDaAtividade = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`

const ALTERNATIVAS = ['Quatro', 'Cinco', 'Seis', 'Sete']
const questao = (numero: number) => ({ numero, enunciado: `Enunciado sintético da questão ${String(numero)}`, alternativas: ALTERNATIVAS, ordemDasAlternativas: [0, 1, 2, 3] })

function prova(atividadeAplicadaId: string, respostas: readonly { questao: number; alternativa: number; sequencia: number }[] = [], campos: Record<string, unknown> = {}): FakeResponse {
  return {
    status: 200,
    corpo: {
      comecou: true, modo: 'online_objetiva', janela: null,
      atividadeAplicadaId,
      titulo: 'Lista sintética',
      avaliativa: false,
      estado: 'aberta',
      adaptacao: null,
      questoes: [questao(1), questao(2), questao(3)],
      respostas,
      enviadaEm: null,
      tempo: { limiteEm: null, agora: '2026-10-22T13:00:00.000Z', envio: null },
      ...campos,
    },
  }
}

/** A rede falsa da tela da atividade: o `comecar` que a tela chama antes de ler a prova responde com a prova da atividade do caminho (o que ele devolve não é lido: quem manda é o `GET`). */
function redeDaProva(): FakeNetwork {
  const rede = fakeNetwork()
  rede.responderPor(/\/atividades-aplicadas\/[^/]+\/comecar$/, (caminho) => prova(/atividades-aplicadas\/([^/]+)\/comecar$/.exec(caminho)?.[1] ?? ''))
  return rede
}

const gravada = (alternativa: number, sequencia: number): FakeResponse => ({ status: 200, corpo: { questao: 1, alternativa, sequencia, respondidaEm: '2026-10-22T13:10:00.000Z' } })

/** O que a porta de entrada leu da atividade que estes casos abrem: online, sem janela, e a prova ainda não começada (o `comecar` vem antes da leitura). */
const PORTA_ONLINE_NAO_COMECADA: PortaDaProva = { comecou: false, modo: 'online_objetiva', janela: null }

function montar(atividadeAplicadaId: string, porta: PortaDaProva = PORTA_ONLINE_NAO_COMECADA) {
  const localizacao = memoryLocation({ path: `/aluno/atividades/${atividadeAplicadaId}` })
  return renderScreen(
    <Router hook={localizacao.hook}>
      <Atividade atividadeAplicadaId={atividadeAplicadaId} porta={porta} />
    </Router>,
  )
}

/** Os corpos dos `PUT` da resposta, na ordem em que a fila os mandou. */
const envios = (rede: FakeNetwork) =>
  rede.chamadas.flatMap((chamada, indice) => {
    if (chamada.metodo !== 'PUT') return []
    const opcoes = vi.mocked(fetch).mock.calls[indice]?.[1]
    return [JSON.parse(String(opcoes?.body)) as { alternativa: number; sequencia: number }]
  })

/** A região de status da questão: a que diz "Resposta salva", e onde o aviso da outra janela tem de estar. */
const regiaoDeStatus = () => screen.getByRole('status')
const marcada = () => screen.getAllByRole('radio').findIndex((radio) => (radio as HTMLInputElement).checked)

describe('a atividade na tela: a prova começa antes de ser lida (avaliacao-e-correcao, 3.0)', () => {
  it('a tela chama `comecar` (POST) e só depois lê a prova (GET): a leitura não cria a tentativa', async () => {
    const id = idDaAtividade(90)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    montar(id)

    expect(await screen.findByRole('radio', { name: /^B\./ })).toBeTruthy()
    expect(rede.chamadas.map(({ metodo, caminho }) => `${metodo} ${caminho.replace(/^.*\/v1/, '/v1')}`)).toEqual([`POST /v1/atividades-aplicadas/${id}/comecar`, `GET /v1/atividades-aplicadas/${id}/prova`])
  })

  it('a leitura que ainda diz que a prova não começou não vira prova: a tela diz que a atividade não está disponível, sem questão', async () => {
    const id = idDaAtividade(92)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, { status: 200, corpo: { comecou: false, modo: 'online_objetiva', atividadeAplicadaId: id, titulo: 'Lista sintética', janela: null, duracaoMin: null } })
    montar(id)

    expect(await screen.findByText('Esta atividade não está disponível')).toBeTruthy()
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
  })

  it('a janela fechada (`PROVA_FORA_DA_JANELA` no `comecar`) é dita pela tela, e a prova nem é lida', async () => {
    const id = idDaAtividade(91)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/comecar`, erroDaApi(409, ErrorCode.PROVA_FORA_DA_JANELA))
    montar(id)

    expect(await screen.findByText(MENSAGENS_DE_ERRO.PROVA_FORA_DA_JANELA)).toBeTruthy()
    expect(rede.chamadas.map(({ metodo }) => metodo)).toEqual(['POST'])
  })
})

describe('a atividade na tela: a escolha mais nova vale (51.0, RF21)', () => {
  it('a aba que perde adota a alternativa gravada, não reenvia, e avisa dentro da região de status', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(1)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    // O servidor já tinha, de outra janela, a alternativa C com a sequência 8: a escolha desta janela perde.
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, gravada(2, 8))
    montar(id)

    await usuario.click(await screen.findByRole('radio', { name: /^B\./ }))
    await within(regiaoDeStatus()).findByText('Sua resposta foi alterada em outra janela')

    // A que ficou marcada é a do servidor (C), e a escolha daqui (B) foi embora; nada foi reenviado.
    expect(marcada()).toBe(2)
    expect(envios(rede)).toEqual([{ alternativa: 1, sequencia: 1 }])
    // O aviso está na região de status, junto do estado da resposta, e só uma vez.
    expect(screen.getAllByText(AVISO_DE_OUTRA_JANELA)).toHaveLength(1)
    expect(regiaoDeStatus().textContent).toContain('Resposta salva')
  })

  it('o clique seguinte da aba que perdeu sai com servidor + 1, vence, e o aviso some', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(2)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    let chamada = 0
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, () => (++chamada === 1 ? gravada(2, 8) : gravada(0, 9)))
    montar(id)

    await usuario.click(await screen.findByRole('radio', { name: /^B\./ }))
    await within(regiaoDeStatus()).findByText(AVISO_DE_OUTRA_JANELA)
    await usuario.click(screen.getByRole('radio', { name: /^A\./ }))

    await waitFor(() => expect(screen.queryByText(AVISO_DE_OUTRA_JANELA)).toBeNull())
    await waitFor(() => expect(envios(rede)).toHaveLength(2))
    expect(envios(rede)).toEqual([
      { alternativa: 1, sequencia: 1 },
      { alternativa: 0, sequencia: 9 },
    ])
    await waitFor(() => expect(marcada()).toBe(0))
    expect(regiaoDeStatus().textContent).toContain('Resposta salva')
  })

  it('a aba que venceu mostra a sua até a leitura seguinte, e então adota a do servidor com o mesmo aviso', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(3)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, gravada(1, 1))
    montar(id)

    await usuario.click(await screen.findByRole('radio', { name: /^B\./ }))
    await waitFor(() => expect(regiaoDeStatus().textContent).toContain('Resposta salva'))
    // Ganhou: mostra a sua, sem aviso nenhum.
    expect(marcada()).toBe(1)
    expect(screen.queryByText(AVISO_DE_OUTRA_JANELA)).toBeNull()

    // A prova é lida de novo (a tela é aberta outra vez, sem F5): a outra janela gravou D, com a sequência 5.
    cleanup()
    const redeDaLeitura = redeDaProva()
    redeDaLeitura.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, [{ questao: 1, alternativa: 3, sequencia: 5 }]))
    redeDaLeitura.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, gravada(2, 6))
    montar(id)

    await screen.findByRole('radio', { name: /^D\./ })
    await within(regiaoDeStatus()).findByText(AVISO_DE_OUTRA_JANELA)
    expect(marcada()).toBe(3)
    // E a escolha seguinte sai uma acima da do servidor.
    await usuario.click(screen.getByRole('radio', { name: /^C\./ }))
    await waitFor(() => expect(envios(redeDaLeitura)).toEqual([{ alternativa: 2, sequencia: 6 }]))
  })

  it('a primeira abertura da atividade, com respostas já gravadas, não avisa nada: nesta janela não havia o que alterar', async () => {
    const id = idDaAtividade(4)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, [{ questao: 1, alternativa: 2, sequencia: 4 }]))
    montar(id)

    await screen.findByRole('radio', { name: /^C\./ })
    await waitFor(() => expect(marcada()).toBe(2))
    expect(screen.queryByText(AVISO_DE_OUTRA_JANELA)).toBeNull()
    expect(envios(rede)).toEqual([])
  })
})

describe('a atividade na tela: a escolha pendente sobrevive ao F5 (53.0, RF21)', () => {
  const ALUNA = '0197a1c0-0000-7000-8000-00000000a001'
  const OUTRO_ALUNO = '0197a1c0-0000-7000-8000-00000000a002'
  const eu = (usuarioId: string) => ({ usuarioId, papel: 'aluno' as const, nome: 'Aluna Sintética', escola: { id: '0197a1c0-0000-7000-8000-00000000c001', nome: 'Escola Sintética', slug: 'escola-sintetica' }, inatividadeMin: 30, introducaoVistaEm: '2026-02-01T10:00:00.000Z', acessos: [] })
  const guardar = (atividade: string, dono: string) =>
    window.sessionStorage.setItem(`educa.escolhas-pendentes.${atividade}`, JSON.stringify({ dono, atividade, pendentes: [{ questao: 1, alternativa: 2, sequencia: 3 }] }))
  /** A tela dentro do cache da aba, com o `/v1/eu` de quem está na sessão (ou sem ele, ainda). */
  function montarComSessao(atividadeAplicadaId: string, usuarioId: string | undefined) {
    const cliente = createQueryClient()
    if (usuarioId !== undefined) cliente.setQueryData(euQueryOptions.queryKey, eu(usuarioId))
    const localizacao = memoryLocation({ path: `/aluno/atividades/${atividadeAplicadaId}` })
    render(
      <QueryClientProvider client={cliente}>
        <Router hook={localizacao.hook}>
          <Atividade atividadeAplicadaId={atividadeAplicadaId} porta={PORTA_ONLINE_NAO_COMECADA} />
        </Router>
      </QueryClientProvider>,
    )
    return cliente
  }

  it('o F5 com a escolha ainda não salva: ela volta marcada, sai com a mesma sequência, e some do espelho quando o servidor confirma', async () => {
    const id = idDaAtividade(5)
    guardar(id, ALUNA)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    // O servidor só confirma quando o teste diz: até lá a escolha está na tela, marcada, e no espelho.
    let confirmar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (confirmar = resolver))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, () => segurada)
    montarComSessao(id, ALUNA)

    await screen.findByRole('radio', { name: /^C\./ })
    await waitFor(() => expect(envios(rede)).toEqual([{ alternativa: 2, sequencia: 3 }]))
    expect(marcada()).toBe(2)
    expect(window.sessionStorage.getItem(`educa.escolhas-pendentes.${id}`)).not.toBeNull()

    confirmar(gravada(2, 3))
    await waitFor(() => expect(window.sessionStorage.getItem(`educa.escolhas-pendentes.${id}`)).toBeNull())
    await waitFor(() => expect(regiaoDeStatus().textContent).toContain('Resposta salva'))
  })

  it('o aluno da sessão só se sabe depois de a tela abrir: a escolha guardada volta e sai assim que ele chega', async () => {
    const id = idDaAtividade(6)
    guardar(id, ALUNA)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, gravada(2, 3))
    const cliente = montarComSessao(id, undefined)

    await screen.findByRole('radio', { name: /^C\./ })
    expect(envios(rede)).toEqual([])
    // A tela só assina o `/v1/eu` que a casca busca: não o busca de novo.
    expect(rede.chamadas.some(({ caminho }) => caminho.startsWith('/v1/eu'))).toBe(false)
    act(() => cliente.setQueryData(euQueryOptions.queryKey, eu(ALUNA)))
    await waitFor(() => expect(envios(rede)).toEqual([{ alternativa: 2, sequencia: 3 }]))
  })

  it('o espelho de outra pessoa no mesmo Chromebook não volta: nada é mandado, nada aparece marcado, e ele sai do armazenamento', async () => {
    const id = idDaAtividade(7)
    guardar(id, OUTRO_ALUNO)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    montarComSessao(id, ALUNA)

    await screen.findByRole('radio', { name: /^C\./ })
    await waitFor(() => expect(window.sessionStorage.getItem(`educa.escolhas-pendentes.${id}`)).toBeNull())
    expect(marcada()).toBe(-1)
    expect(envios(rede)).toEqual([])
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Tarefa 6.0 da X4: a tarefa aberta na pele nova, com a comemoração na entrega (RF7, RF8, RF20).
// ---------------------------------------------------------------------------------------------------------------------

const REQUISICAO = '0190f5a0-0000-7000-8000-000000000001'
const erroDaApi = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: REQUISICAO } } })
const NAO_ACHADA = erroDaApi(404, ErrorCode.NAO_ENCONTRADO)
const ENVIADA_EM = '2026-10-22T13:30:00.000Z'
const respostaDe = (questaoNumero: number, alternativa: number) => ({ questao: questaoNumero, alternativa, sequencia: 1 })
const DUAS_RESPONDIDAS = [respostaDe(1, 1), respostaDe(2, 0)]

function diagnosticoDe(atividadeAplicadaId: string, habilidade: MeuDiagnosticoResponse['porHabilidade'][number]['habilidade'] = { codigo: 'QUI.EM.05', descricao: 'Calcular a massa molar de uma substância' }, porHabilidade: MeuDiagnosticoResponse['porHabilidade'] = [{ habilidade, acertos: 2, total: 3 }]): FakeResponse {
  const corpo: MeuDiagnosticoResponse = {
    atividadeAplicadaId,
    titulo: 'Lista sintética',
    acertos: 2,
    total: 3,
    porHabilidade,
    questoes: [{ numero: 1, alternativa: 1, gabarito: 1, correta: true, explicacao: 'Porque sim.', citacao: { materialId: '0190f5a0-0000-7000-8000-0000000000b1', pagina: 3, trecho: 'Trecho sintético.' } }],
    aprovadoPor: { nome: 'Professora Sintética' },
    aprovadoEm: '2026-10-22T15:00:00.000Z',
  }
  return { status: 200, corpo }
}

const enviadaAgora: FakeResponse = { status: 200, corpo: { enviadaEm: ENVIADA_EM, respondidas: 2, questoes: 3 } }
const comemoracoes = () => document.querySelectorAll('[data-comemoracao]')
const pedidosDeEnvio = (rede: FakeNetwork) => rede.chamadas.filter(({ caminho, metodo }) => metodo === 'POST' && caminho.endsWith('/enviar'))

/** O aluno abre a confirmação e confirma o envio: o mesmo caminho da tela, pelos dois botões "Enviar a atividade". */
async function enviarPelaTela(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(await screen.findByRole('button', { name: 'Enviar a atividade' }))
  const dialogo = await screen.findByRole('alertdialog')
  await usuario.click(within(dialogo).getByRole('button', { name: 'Enviar a atividade' }))
  return dialogo
}

/** A tela da tarefa de uma aluna que respondeu duas de três, com a rede pronta para o envio dar certo. */
function prepararEnvio(n: number, diagnostico: FakeResponse = NAO_ACHADA) {
  const id = idDaAtividade(n)
  const rede = redeDaProva()
  rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS))
  rede.responderPor(`/v1/atividades-aplicadas/${id}/enviar`, enviadaAgora)
  rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnostico)
  return { id, rede }
}

describe('a comemoração do envio (X4, 6.0; RF8; D59)', () => {
  it('aparece uma vez, logo depois do envio confirmado: a onça comemorando, a função, o selo "IA", o fato e o caminho de volta', async () => {
    const usuario = userEvent.setup()
    const { id, rede } = prepararEnvio(10)
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    expect(comemoracoes()).toHaveLength(0)

    await enviarPelaTela(usuario)
    await screen.findByRole('heading', { name: 'Atividade enviada' })

    expect(pedidosDeEnvio(rede)).toHaveLength(1)
    expect(comemoracoes()).toHaveLength(1)
    const comemoracao = comemoracoes()[0] as HTMLElement
    expect(comemoracao.querySelector('[data-onca]')?.getAttribute('data-pose')).toBe('comemorando')
    expect(comemoracao.querySelector('figcaption')?.textContent).toMatch(/^Tutor/)
    expect(comemoracao.querySelectorAll('[data-selo-ia]')).toHaveLength(1)
    expect(comemoracao.textContent).toContain(FALA_DA_ENTREGA)
    // O caminho de volta é o mesmo do "Voltar" do alto: a lista, do mesmo tamanho de toque de qualquer botão.
    const volta = screen.getByRole('link', { name: ROTULO_DE_VOLTAR_AS_TAREFAS })
    expect(volta.getAttribute('href')).toBe('/atividades')
    // O que a tela já dizia continua: o cartão "Atividade enviada" e o aviso de que o resultado vem depois.
    expect(screen.getByRole('heading', { name: 'Atividade enviada' })).toBeTruthy()
    expect(await screen.findByText(/Quem dá a aula ainda vai revisar a correção/)).toBeTruthy()
  })

  it('nunca de nota nem de acerto: o cartão da comemoração não traz número, acerto, tempo nem "parabéns"', async () => {
    const usuario = userEvent.setup()
    const { id } = prepararEnvio(11)
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    await enviarPelaTela(usuario)
    await screen.findByRole('heading', { name: 'Atividade enviada' })

    const cartao = (comemoracoes()[0] as HTMLElement).parentElement as HTMLElement
    // A legenda da onça, a fala e o botão: é tudo o que o cartão diz, e nada disso tem dígito nem festa.
    expect(cartao.textContent).not.toMatch(/\d/)
    expect(cartao.textContent).not.toMatch(/acert|errou|nota\b|conceito|ponto|%|tempo|minuto|parab[ée]ns|incr[ií]vel|muito bem|!/i)
    expect(cartao.textContent).toContain('Atividade entregue.')
    // O número de questões respondidas está no cartão "Atividade enviada", ao lado, e não na comemoração.
    expect(cartao.querySelectorAll('audio, video, progress, [role="progressbar"]')).toHaveLength(0)
  })

  it('não volta ao reabrir: a mesma tarefa, lida de novo do servidor, só diz "Atividade enviada"; nada fica guardado', async () => {
    const usuario = userEvent.setup()
    const { id } = prepararEnvio(12)
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    await enviarPelaTela(usuario)
    await waitFor(() => expect(comemoracoes()).toHaveLength(1))
    // Nem no armazenamento da aba, nem no do navegador: a comemoração é estado da tela.
    expect(window.localStorage.length).toBe(0)
    expect(Object.keys(window.sessionStorage).filter((chave) => /comemor|entreg/i.test(chave))).toEqual([])

    // O F5, ou abrir a tarefa pela lista: outra abertura, outro cache, e o servidor já tem o envio.
    cleanup()
    const redeDaLeitura = redeDaProva()
    redeDaLeitura.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS, { enviadaEm: ENVIADA_EM }))
    redeDaLeitura.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, NAO_ACHADA)
    montar(id)
    await screen.findByRole('heading', { name: 'Atividade enviada' })
    await screen.findByText(/Quem dá a aula ainda vai revisar a correção/)
    expect(comemoracoes()).toHaveLength(0)
    expect(screen.queryByRole('link', { name: ROTULO_DE_VOLTAR_AS_TAREFAS })).toBeNull()
  })

  it('a tarefa que tem resultado abre sem comemoração', async () => {
    const id = idDaAtividade(13)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS, { enviadaEm: ENVIADA_EM }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDe(id))
    montar(id)
    await screen.findByRole('region', { name: 'Seu resultado' })
    expect(comemoracoes()).toHaveLength(0)
  })

  it('a questão cujo gabarito um professor corrigiu vem sem `explicacao`: no lugar dela a frase do gabarito corrigido, com a data, e a citação fica; a outra questão traz a explicação e não traz a frase (correcao-e-atencao, 9.0)', async () => {
    const id = idDaAtividade(16)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS, { enviadaEm: ENVIADA_EM }))
    const citacao = (pagina: number) => ({ materialId: '0190f5a0-0000-7000-8000-0000000000b1', pagina, trecho: 'Trecho sintético.' })
    const corpo: MeuDiagnosticoResponse = {
      atividadeAplicadaId: id,
      titulo: 'Lista sintética',
      acertos: 2,
      total: 2,
      porHabilidade: [],
      questoes: [
        { numero: 1, alternativa: 1, gabarito: 1, correta: true, explicacao: 'Esta explicação é da questão que ninguém corrigiu.', citacao: citacao(3) },
        // O instante é meio-dia em UTC: o dia é o mesmo no fuso do Brasil e no do teste (Tóquio).
        { numero: 2, alternativa: 0, gabarito: 0, correta: true, citacao: citacao(7), gabaritoCorrigidoEm: '2026-12-01T12:00:00.000Z' },
      ],
      aprovadoPor: { nome: 'Professora Sintética' },
      aprovadoEm: '2026-12-02T15:00:00.000Z',
    }
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, { status: 200, corpo })
    montar(id)

    const itens = await screen.findAllByRole('listitem').then((lista) => lista.filter((item) => item.hasAttribute('data-questao-corrigida')))
    expect(itens).toHaveLength(2)
    const [primeira, corrigida] = itens
    expect(primeira?.textContent).toContain('Esta explicação é da questão que ninguém corrigiu.')
    expect(primeira?.textContent).not.toContain('foi corrigido por um professor')
    // A corrigida: a frase com a data, nenhuma palavra de explicação, e a página citada (D6) continua ali. Não diz quem corrigiu.
    expect(corrigida?.textContent).toContain('O gabarito desta questão foi corrigido por um professor da escola em 01/12/2026.')
    expect(corrigida?.textContent).not.toContain('explicação')
    expect(corrigida?.textContent).toContain('p. 7')
    expect(primeira?.textContent).toContain('p. 3')
  })

  it('a questão sem habilidade (classificacao-bncc, 10.0) entra no resultado da aluna como "Sem habilidade", sem texto de habilidade inventado', async () => {
    const id = idDaAtividade(15)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS, { enviadaEm: ENVIADA_EM }))
    // Duas linhas: a com código e a sem habilidade, para a explicação ser provada como só da segunda.
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDe(id, undefined, [
      { habilidade: { codigo: 'QUI.EM.05', descricao: 'Calcular a massa molar de uma substância' }, acertos: 2, total: 3 },
      { habilidade: null, acertos: 1, total: 2 },
    ]))
    montar(id)
    const resultado = await screen.findByRole('region', { name: 'Seu resultado' })
    expect(within(resultado).getByText('Sem habilidade')).toBeTruthy()
    expect(within(resultado).getByText('Calcular a massa molar de uma substância')).toBeTruthy()
    // A explicação curta vai com o rótulo (classificacao-bncc, 12.0), e só ele a leva: a barra com habilidade não a repete.
    expect(within(resultado).getAllByText('Esta questão não tem habilidade da BNCC associada.')).toHaveLength(1)
    // E ela está na barra da linha sem habilidade, não na que tem código (a barra é o `div` que guarda o rótulo e o detalhe).
    const barraDe = (rotulo: string) => within(resultado).getByText(rotulo).closest('div')
    expect(barraDe('Sem habilidade')?.textContent).toContain('Esta questão não tem habilidade da BNCC associada.')
    expect(barraDe('Calcular a massa molar de uma substância')?.textContent).not.toContain('Esta questão não tem habilidade')
  })

  it('a lista "Questão por questão" rola por dentro e ganha foco só a partir de 1024 px; abaixo disso a página é que rola', async () => {
    const id = idDaAtividade(14)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS, { enviadaEm: ENVIADA_EM }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDe(id))
    montar(id)
    const resultado = await screen.findByRole('region', { name: 'Seu resultado' })
    const lista = within(resultado).getByRole('group', { name: 'Questões corrigidas' })
    expect(lista.getAttribute('tabindex')).toBe('0')
    for (const classe of ['relative', 'lg:overflow-y-auto']) expect(classesOf(lista).has(classe), classe).toBe(true)
    expect(lista.querySelectorAll('[data-questao-corrigida]').length).toBeGreaterThan(0)
    cleanup()

    // O celular: a lista não é uma segunda rolagem dentro da página, e não é mais uma parada do Tab.
    janelaDe(360)
    const outra = idDaAtividade(15)
    rede.responderPor(`/v1/atividades-aplicadas/${outra}/prova`, prova(outra, DUAS_RESPONDIDAS, { enviadaEm: ENVIADA_EM }))
    rede.responderPor(`/v1/atividades-aplicadas/${outra}/meu-diagnostico`, diagnosticoDe(outra))
    montar(outra)
    const noCelular = within(await screen.findByRole('region', { name: 'Seu resultado' }))
    expect(noCelular.queryByRole('group', { name: 'Questões corrigidas' })).toBeNull()
    // O `-1` do resultado de contestar (correcao-e-atencao, 12.0) recebe o foco por código e não é parada do Tab.
    expect(noCelular.getByRole('region', { name: 'Questão por questão' }).querySelector('[tabindex]:not([tabindex="-1"])')).toBeNull()
  })

  it('a tarefa que a professora encerrou abre sem comemoração', async () => {
    const id = idDaAtividade(14)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS, { estado: 'encerrada' }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, NAO_ACHADA)
    montar(id)
    await screen.findByRole('heading', { name: 'Quem dá a aula encerrou esta atividade' })
    expect(comemoracoes()).toHaveLength(0)
  })

  it('o resultado aprovado que já está à vista na hora do envio tira a comemoração: ela nunca divide a tela com acerto', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(15)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/enviar`, enviadaAgora)
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDe(id))
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    await enviarPelaTela(usuario)

    await screen.findByRole('region', { name: 'Seu resultado' })
    expect(comemoracoes()).toHaveLength(0)
  })

  it('a professora encerra com o diálogo aberto (ATIVIDADE_ENCERRADA): a tela passa a dizer isso, sem comemoração', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(16)
    const rede = redeDaProva()
    let encerrou = false
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, () => prova(id, DUAS_RESPONDIDAS, encerrou ? { estado: 'encerrada' } : {}))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/enviar`, () => {
      encerrou = true
      return erroDaApi(409, ErrorCode.ATIVIDADE_ENCERRADA)
    })
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, NAO_ACHADA)
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    await enviarPelaTela(usuario)

    await screen.findByRole('heading', { name: 'Quem dá a aula encerrou esta atividade' })
    expect(comemoracoes()).toHaveLength(0)
    expect(screen.queryByRole('heading', { name: 'Atividade enviada' })).toBeNull()
  })

  it('a professora encerra com uma escolha ainda no ar (ATIVIDADE_ENCERRADA no PUT): o cartão do fim diz que a resposta não foi salva, e uma atividade sem escolha perdida não traz o aviso', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(140)
    const rede = redeDaProva()
    let encerrou = false
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, () => prova(id, [], encerrou ? { estado: 'encerrada' } : {}))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, () => {
      encerrou = true
      return erroDaApi(409, ErrorCode.ATIVIDADE_ENCERRADA)
    })
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, NAO_ACHADA)
    montar(id)
    await usuario.click(await screen.findByRole('radio', { name: /^B\./ }))

    const cartao = await screen.findByRole('region', { name: 'Quem dá a aula encerrou esta atividade' })
    expect(within(cartao).getByRole('alert').textContent).toContain('A atividade foi encerrada antes de a resposta da questão 1 ser salva.')
    cleanup()

    const limpa = idDaAtividade(141)
    const redeLimpa = redeDaProva()
    redeLimpa.responderPor(`/v1/atividades-aplicadas/${limpa}/prova`, prova(limpa, DUAS_RESPONDIDAS, { estado: 'encerrada' }))
    redeLimpa.responderPor(`/v1/atividades-aplicadas/${limpa}/meu-diagnostico`, NAO_ACHADA)
    montar(limpa)
    const cartaoLimpo = await screen.findByRole('region', { name: 'Quem dá a aula encerrou esta atividade' })
    expect(within(cartaoLimpo).queryByRole('alert')).toBeNull()
  })

  it('a queda de rede no envio deixa o diálogo aberto e sem comemoração; ela só vem quando o envio, de fato, passa', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(17)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS))
    let tentativas = 0
    rede.responderPor(`/v1/atividades-aplicadas/${id}/enviar`, () => (++tentativas === 1 ? erroDaApi(503, ErrorCode.INDISPONIVEL_TENTE_DE_NOVO) : enviadaAgora))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, NAO_ACHADA)
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    const dialogo = await enviarPelaTela(usuario)

    await within(dialogo).findByText(MENSAGENS_DE_ERRO.INDISPONIVEL_TENTE_DE_NOVO)
    expect(comemoracoes()).toHaveLength(0)
    // As respostas continuam à vista: nada foi enviado.
    expect(screen.getAllByRole('radio')).toHaveLength(4)

    await usuario.click(within(dialogo).getByRole('button', { name: 'Enviar a atividade' }))
    await screen.findByRole('heading', { name: 'Atividade enviada' })
    expect(tentativas).toBe(2)
    expect(comemoracoes()).toHaveLength(1)
  })

  it('o envio que falha com a tarefa já enviada em outra janela não comemora: a comemoração é só do `onSuccess`', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(18)
    const rede = redeDaProva()
    // Outra janela enviou a mesma tarefa: este envio é recusado, e a leitura que a tela refaz já traz o envio.
    let enviadaEmOutraJanela = false
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, () => prova(id, DUAS_RESPONDIDAS, enviadaEmOutraJanela ? { enviadaEm: ENVIADA_EM } : {}))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/enviar`, () => {
      enviadaEmOutraJanela = true
      return erroDaApi(409, ErrorCode.ATIVIDADE_ENCERRADA)
    })
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, NAO_ACHADA)
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    await enviarPelaTela(usuario)

    // A tela passou a ser a da tarefa enviada (a leitura trouxe o envio), e a comemoração não veio: este envio não deu certo.
    await screen.findByRole('heading', { name: 'Atividade enviada' })
    expect(pedidosDeEnvio(rede)).toHaveLength(1)
    expect(comemoracoes()).toHaveLength(0)
    expect(screen.queryByRole('link', { name: ROTULO_DE_VOLTAR_AS_TAREFAS })).toBeNull()
  })

  it('o clique duplo em "Enviar a atividade" manda um envio só e comemora uma vez', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(19)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, DUAS_RESPONDIDAS))
    // O servidor só responde quando o teste libera: o segundo clique chega com o primeiro envio ainda no ar.
    let liberar: (resposta: FakeResponse) => void = () => undefined
    const segurada = new Promise<FakeResponse>((resolver) => (liberar = resolver))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/enviar`, () => segurada)
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, NAO_ACHADA)
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })
    await usuario.click(await screen.findByRole('button', { name: 'Enviar a atividade' }))
    const dialogo = await screen.findByRole('alertdialog')

    await usuario.dblClick(within(dialogo).getByRole('button', { name: 'Enviar a atividade' }))
    expect((within(dialogo).getByRole('button', { name: 'Enviando…' }) as HTMLButtonElement).disabled).toBe(true)
    liberar(enviadaAgora)

    await screen.findByRole('heading', { name: 'Atividade enviada' })
    expect(pedidosDeEnvio(rede)).toHaveLength(1)
    expect(comemoracoes()).toHaveLength(1)
  })
})

describe('a tarefa aberta: a moldura (X4, 6.1; RF7)', () => {
  it('é a `Tela` na largura de leitura, e o "Voltar" diz Tarefas', async () => {
    const id = idDaAtividade(20)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })

    expect(document.querySelector('[data-tela]')?.getAttribute('data-tela')).toBe('leitura')
    const volta = screen.getByRole('link', { name: 'Voltar para Tarefas' })
    expect(volta.getAttribute('href')).toBe('/atividades')
    expect(screen.queryByText(/Voltar para Atividades/)).toBeNull()
  })

  it('"Anterior" e "Próxima" estão na barra presa, e param nas pontas; "Enviar a atividade" não fica dentro dela', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(21)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })

    const barra = screen.getByRole('group', { name: 'Trocar de questão' })
    expect(barra.hasAttribute('data-barra-presa')).toBe(true)
    const anterior = within(barra).getByRole('button', { name: 'Anterior' })
    const proxima = within(barra).getByRole('button', { name: 'Próxima' })
    expect(within(barra).queryByRole('button', { name: 'Enviar a atividade' })).toBeNull()
    expect((anterior as HTMLButtonElement).disabled).toBe(true)
    expect((proxima as HTMLButtonElement).disabled).toBe(false)

    await usuario.click(proxima)
    await usuario.click(proxima)
    expect((proxima as HTMLButtonElement).disabled).toBe(true)
    expect((anterior as HTMLButtonElement).disabled).toBe(false)
    expect(screen.getByText('Questão 3 de 3')).toBeTruthy()
    await usuario.click(anterior)
    expect(screen.getByText('Questão 2 de 3')).toBeTruthy()
  })

  it('"Enviar a atividade", o ponto de parada e a navegação são uma linha só em janela larga; a barra presa embaixo é do celular', async () => {
    const id = idDaAtividade(23)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })

    const barra = screen.getByRole('group', { name: 'Trocar de questão' })
    const enviar = screen.getByRole('button', { name: 'Enviar a atividade' })
    const parada = screen.getByText(/Pode parar quando quiser/)
    // A mesma linha: os três blocos têm o mesmo pai, que é uma linha a partir de 768 px.
    const linha = barra.parentElement
    expect(parada.parentElement).toBe(linha)
    expect(enviar.closest('div')?.parentElement).toBe(linha)
    expect(classesOf(linha as HTMLElement).has('md:flex')).toBe(true)
    // O invólucro de "Enviar": à esquerda e sem o fio nem o respiro de cima que ele tem no celular, para a linha única alinhar.
    const envio = classesOf(enviar.closest('div') as HTMLElement)
    for (const classe of ['md:justify-start', 'md:border-t-0', 'md:pt-0']) expect(envio.has(classe), classe).toBe(true)
    // Presa no celular; solta, sem fio, a partir de 768 px: presa, cobriria "Enviar" e o ponto de parada.
    const classes = classesOf(barra)
    for (const classe of ['sticky', 'md:static', 'md:border-t-0', 'md:py-0']) expect(classes.has(classe), classe).toBe(true)
    // O ponto de parada fica no vão da linha, e não numa fileira só dele.
    expect(classesOf(parada).has('md:flex-1')).toBe(true)
  })

  it('o mapa distingue a questão aberta e a respondida da que está em branco, sem depender só da cor', async () => {
    const id = idDaAtividade(22)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, [respostaDe(2, 1)]))
    montar(id)
    await screen.findByRole('radio', { name: /^A\./ })

    const mapa = screen.getByRole('navigation', { name: 'Questões' })
    const [primeira, segunda, terceira] = within(mapa).getAllByRole('button')
    expect(primeira?.getAttribute('aria-current')).toBe('step')
    expect(segunda?.getAttribute('aria-label')).toBe('Questão 2, respondida')
    expect(terceira?.getAttribute('aria-label')).toBe('Questão 3, sem resposta')
    // A aberta não tem o mesmo desenho de uma em branco (a 3 está em branco como a 1, que está aberta), nem a respondida.
    expect(primeira?.className).not.toBe(terceira?.className)
    expect(segunda?.className).not.toBe(terceira?.className)
  })
})

describe('a tarefa aberta: os quatro estados (X4, 6.1; RF20)', () => {
  it('carregando: o texto, o "Voltar" à vista e nenhuma questão', async () => {
    const id = idDaAtividade(30)
    const rede = redeDaProva()
    const segurada = rede.segurar()
    montar(id)

    expect((await screen.findByRole('status')).textContent).toBe('Carregando a atividade…')
    expect(screen.getByRole('link', { name: 'Voltar para Tarefas' })).toBeTruthy()
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
    segurada.liberar(prova(id))
    await screen.findByRole('radio', { name: /^A\./ })
  })

  it('não disponível: a de outra turma responde como a que não existe, e aponta para Tarefas, sem "Tentar de novo"', async () => {
    const id = idDaAtividade(31)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, NAO_ACHADA)
    montar(id)

    await screen.findByText('Esta atividade não está disponível')
    expect(screen.getByText(/As tarefas da sua turma estão em Tarefas\./)).toBeTruthy()
    expect(screen.queryByText(/estão em Atividades/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Voltar para Tarefas' }).getAttribute('href')).toBe('/atividades')
  })

  it('erro: diz o que fazer, sem código, e "Tentar de novo" traz a tarefa', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(32)
    const rede = redeDaProva()
    let tentativas = 0
    // Limite excedido não é repetido sozinho (`shouldRetry`): o erro aparece na hora, sem esperar a nova tentativa de 1 s.
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, () => (++tentativas === 1 ? erroDaApi(429, ErrorCode.LIMITE_EXCEDIDO) : prova(id)))
    montar(id)

    expect((await screen.findByRole('alert')).textContent).toBe(MENSAGENS_DE_ERRO.LIMITE_EXCEDIDO)
    expect(document.body.textContent).not.toMatch(/429|LIMITE_EXCEDIDO/)
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await screen.findByRole('radio', { name: /^A\./ })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('com dado: o título da tarefa, a questão, as alternativas e o ponto de parada dito', async () => {
    const id = idDaAtividade(33)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id))
    montar(id)

    await screen.findByRole('heading', { level: 1, name: 'Lista sintética' })
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(screen.getByText('Questão 1 de 3')).toBeTruthy()
    expect(screen.getByText(/Pode parar quando quiser/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Pedir ajuda ao Tutor nesta questão' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Enviar a atividade' })).toBeTruthy()
    // A atividade comum não é prova: nenhum aviso de avaliação, e o "Pedir ajuda" está à mão.
    expect(screen.queryByText(AVISO_DA_AVALIACAO)).toBeNull()
    expect(screen.getByRole('status').getAttribute('data-resposta')).toBe('sem_resposta')
  })

  it('a atividade avaliativa (sem a prova em foco) avisa que o Tutor fica pausado e não oferece o caminho até ele', async () => {
    const id = idDaAtividade(34)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, [], { avaliativa: true }))
    montar(id)

    await screen.findByRole('heading', { level: 1, name: 'Lista sintética' })
    expect(screen.getByText(AVISO_DA_AVALIACAO)).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Pedir ajuda ao Tutor nesta questão' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Enviar a atividade' })).toBeTruthy()
  })
})

describe('o cartão do fim da atividade online (regressão da 18.0)', () => {
  it('a enviada diz quando enviou e quantas respondeu; a que a professora encerrou sem envio não diz "Enviada em"', async () => {
    const enviada = idDaAtividade(130)
    const redeEnviada = redeDaProva()
    redeEnviada.responderPor(`/v1/atividades-aplicadas/${enviada}/prova`, prova(enviada, DUAS_RESPONDIDAS, { enviadaEm: ENVIADA_EM }))
    redeEnviada.responderPor(`/v1/atividades-aplicadas/${enviada}/meu-diagnostico`, NAO_ACHADA)
    montar(enviada)
    const cartao = await screen.findByRole('region', { name: 'Atividade enviada' })
    expect(cartao.textContent).toMatch(/Enviada em \d{2}\/\d{2}/)
    expect(cartao.textContent).toContain('Você respondeu 2 de 3 questões. Não dá mais para mudar as respostas.')
    cleanup()

    const encerrada = idDaAtividade(131)
    const redeEncerrada = redeDaProva()
    redeEncerrada.responderPor(`/v1/atividades-aplicadas/${encerrada}/prova`, prova(encerrada, DUAS_RESPONDIDAS, { estado: 'encerrada' }))
    redeEncerrada.responderPor(`/v1/atividades-aplicadas/${encerrada}/meu-diagnostico`, NAO_ACHADA)
    montar(encerrada)
    const fechado = await screen.findByRole('region', { name: 'Quem dá a aula encerrou esta atividade' })
    expect(fechado.textContent).not.toContain('Enviada em')
    expect(fechado.textContent).toContain('Você respondeu 2 de 3 questões.')
  })
})

describe('a prova embaralhada na tela (avaliacao-e-correcao, 12.7; RF8)', () => {
  const REPETIDA = [0, 1, 2, 3]
  /**
   * Um aluno que recebeu a questão 3 primeiro, com as alternativas fora da ordem original: na posição 0 está o índice original 2 ("Seis"), na 1 o 0 ("Quatro"), na 2 o 3 ("Sete") e na 3 o 1 ("Cinco").
   * O gabarito da questão 3 é o índice original 0 ("Quatro"), que o aluno vê na posição 1 ("B").
   */
  const questoesDoAluno = [
    { numero: 3, enunciado: 'Enunciado da questão original 3', alternativas: ['Seis', 'Quatro', 'Sete', 'Cinco'], ordemDasAlternativas: [2, 0, 3, 1] },
    { numero: 1, enunciado: 'Enunciado da questão original 1', alternativas: ALTERNATIVAS, ordemDasAlternativas: REPETIDA },
    { numero: 2, enunciado: 'Enunciado da questão original 2', alternativas: ALTERNATIVAS, ordemDasAlternativas: REPETIDA },
  ]

  it('o aluno que marca pelo texto a alternativa certa manda o índice original no `PUT`, e a questão sai pelo número original', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(120)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, [], { questoes: questoesDoAluno }))
    // O servidor grava o que veio: o índice original 0, na questão de número 3.
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/3`, { status: 200, corpo: { questao: 3, alternativa: 0, sequencia: 1, respondidaEm: '2026-10-22T13:10:00.000Z' } })
    montar(id)

    // A primeira questão na tela é a de número 3, e as alternativas estão na ordem do aluno: "B. Quatro" é a certa.
    expect((await screen.findByRole('heading', { level: 2 })).textContent).toContain('Enunciado da questão original 3')
    expect(screen.getByText('Questão 1 de 3')).toBeTruthy()
    await usuario.click(screen.getByRole('radio', { name: /^B\. Quatro/ }))

    await waitFor(() => expect(regiaoDeStatus().textContent).toContain('Resposta salva'))
    // O que saiu foi o índice original (0), e nunca a posição da tela (1), para a questão de número 3.
    expect(rede.chamadas.filter(({ metodo }) => metodo === 'PUT').map(({ caminho }) => caminho.replace(/^.*\/v1/, '/v1'))).toEqual([`/v1/atividades-aplicadas/${id}/respostas/3`])
    expect(envios(rede)).toEqual([{ alternativa: 0, sequencia: 1 }])
    // E a que fica marcada é a mesma que o aluno tocou: a posição 1.
    expect(marcada()).toBe(1)
  })

  it('a resposta já salva volta marcada na posição certa: o índice original gravado é mostrado na posição em que o aluno o viu', async () => {
    const id = idDaAtividade(121)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, [{ questao: 3, alternativa: 0, sequencia: 1 }], { questoes: questoesDoAluno }))
    montar(id)

    await screen.findByRole('radio', { name: /^B\. Quatro/ })
    expect(marcada()).toBe(1)
    expect(rede.chamadas.some(({ metodo }) => metodo === 'PUT')).toBe(false)
  })

  it('depois do lote aprovado, "sua resposta" e "a certa" são o texto do índice original, na letra em que o aluno viu, e a lista segue a ordem da prova dele', async () => {
    const id = idDaAtividade(122)
    const rede = redeDaProva()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, [{ questao: 3, alternativa: 2, sequencia: 1 }, { questao: 1, alternativa: 2, sequencia: 1 }], { questoes: questoesDoAluno, enviadaEm: ENVIADA_EM }))
    const citacao = { materialId: '0190f5a0-0000-7000-8000-0000000000b1', pagina: 3, trecho: 'Trecho sintético.' }
    const corpo: MeuDiagnosticoResponse = {
      atividadeAplicadaId: id,
      titulo: 'Lista sintética',
      acertos: 0,
      total: 2,
      porHabilidade: [],
      // Na ordem original: a questão 1 vem antes da 3. As duas estão erradas, para a "a certa" aparecer nas duas: na 3, que foi sorteada, e na 1, que não.
      questoes: [
        { numero: 1, alternativa: 2, gabarito: 1, correta: false, explicacao: 'A certa é a segunda.', citacao },
        { numero: 3, alternativa: 2, gabarito: 0, correta: false, explicacao: 'A certa é a primeira.', citacao },
      ],
      aprovadoPor: { nome: 'Professora Sintética' },
      aprovadoEm: '2026-10-22T15:00:00.000Z',
    }
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, { status: 200, corpo })
    montar(id)

    const itens = await screen.findAllByRole('listitem').then((lista) => lista.filter((item) => item.hasAttribute('data-questao-corrigida')))
    expect(itens).toHaveLength(2)
    // O aluno viu a questão 3 primeiro: ela é a "Questão 1" dele. Marcou o índice original 2 ("A. Seis", na letra em que o viu) e a certa é o índice 0 ("B. Quatro"): o texto vem do índice original, na letra da posição.
    expect(itens[0]?.textContent).toContain('Questão 1')
    expect(itens[0]?.textContent).toContain('Você marcou: A. Seis')
    expect(itens[0]?.textContent).toContain('A resposta é: B. Quatro')
    // A questão original 1 é a "Questão 2" dele, sem embaralhar as alternativas: marcou o índice 2 ("C. Seis") e a certa é o índice 1 ("B. Cinco").
    expect(itens[1]?.textContent).toContain('Questão 2')
    expect(itens[1]?.textContent).toContain('Você marcou: C. Seis')
    expect(itens[1]?.textContent).toContain('A resposta é: B. Cinco')
  })

  it('a prova com um campo a mais que o contrato não conhece (um campo novo da API) ainda abre: a web tolera o que sobra', async () => {
    const id = idDaAtividade(123)
    const rede = redeDaProva()
    const normal = prova(id)
    const corpo = normal.corpo as { questoes: Record<string, unknown>[]; tempo: Record<string, unknown> }
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, {
      status: 200,
      corpo: { ...corpo, campoNovoDaApi: 'x', questoes: corpo.questoes.map((item) => ({ ...item, dicaNova: 1 })), tempo: { ...corpo.tempo, outroCampoNovo: true } },
    })
    montar(id)

    expect(await screen.findByRole('radio', { name: /^B\./ })).toBeTruthy()
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Tarefa 18.0 da prova no papel: a tela do aluno (RF17; `cenarios.md` §1 e §5).
// ---------------------------------------------------------------------------------------------------------------------

describe('a prova no papel na tela do aluno (prova-no-papel, 18.0; RF17)', () => {
  /** 10:00 a 11:40 do dia 24/11 em São Paulo (UTC-3): é daqui, e só daqui, que sai o "<dia>". */
  const JANELA_DO_PAPEL = { abreEm: '2026-11-24T13:00:00.000Z', fechaEm: '2026-11-24T14:40:00.000Z' }
  const TITULO_DO_PAPEL = 'Prova de estequiometria'
  const emDois = (n: number) => idDaAtividade(300 + n)

  /** `GET prova` antes da aprovação: responde como a que não começou, com o modo e a janela (a leitura da folha não aparece em lugar nenhum). */
  const papelAntesDaAprovacao = (id: string, campos: Record<string, unknown> = {}): FakeResponse => ({
    status: 200,
    corpo: { comecou: false, modo: 'papel_foto', atividadeAplicadaId: id, titulo: TITULO_DO_PAPEL, janela: JANELA_DO_PAPEL, duracaoMin: null, ...campos },
  })

  /** `GET prova` depois da aprovação do lote: como a online corrigida, na ordem do caderno do aluno, só com as linhas que têm letra, sem `enviadaEm` e com o envio `papel`. */
  const papelAprovado = (id: string, respostas: readonly { questao: number; alternativa: number; sequencia: number }[], campos: Record<string, unknown> = {}): FakeResponse =>
    prova(id, respostas, { modo: 'papel_foto', janela: JANELA_DO_PAPEL, avaliativa: true, estado: 'encerrada', titulo: TITULO_DO_PAPEL, enviadaEm: null, tempo: { limiteEm: null, agora: '2026-11-24T15:00:00.000Z', envio: 'papel' }, ...campos })

  /** O caderno da versão 2: a questão 3 primeiro, depois a 1 e a 2. A posição do aluno não é a numeração original. */
  const CADERNO = [
    { numero: 3, enunciado: 'Enunciado da questão original 3', alternativas: ALTERNATIVAS, ordemDasAlternativas: [0, 1, 2, 3] },
    { numero: 1, enunciado: 'Enunciado da questão original 1', alternativas: ALTERNATIVAS, ordemDasAlternativas: [0, 1, 2, 3] },
    { numero: 2, enunciado: 'Enunciado da questão original 2', alternativas: ALTERNATIVAS, ordemDasAlternativas: [0, 1, 2, 3] },
  ]
  const citacao = { materialId: '0190f5a0-0000-7000-8000-0000000000b1', pagina: 3, trecho: 'Trecho sintético.' }

  /** O diagnóstico de hoje no papel: a 1 anulada, a 2 em branco e a 3 com a letra B. */
  function diagnosticoDoPapel(id: string, aprovadoEm = '2026-11-24T16:00:00.000Z'): FakeResponse {
    const corpo: MeuDiagnosticoResponse = {
      atividadeAplicadaId: id,
      titulo: TITULO_DO_PAPEL,
      acertos: 0,
      total: 3,
      porHabilidade: [],
      questoes: [
        { numero: 1, alternativa: null, anulada: true, gabarito: 1, correta: false, explicacao: 'A certa é a segunda.', citacao },
        { numero: 2, alternativa: null, gabarito: 0, correta: false, explicacao: 'A certa é a primeira.', citacao },
        { numero: 3, alternativa: 1, gabarito: 2, correta: false, explicacao: 'A certa é a terceira.', citacao },
      ],
      aprovadoPor: { nome: 'Professora Sintética' },
      aprovadoEm,
    }
    return { status: 200, corpo }
  }

  /** A porta de verdade, na rota do aluno: lê a prova uma vez, sem gravar, e decide a tela. */
  function montarAPorta(id: string) {
    const localizacao = memoryLocation({ path: `/aluno/atividades/${id}`, record: true })
    renderScreen(
      <Router hook={localizacao.hook}>
        <AbrirAtividade atividadeAplicadaId={id} />
      </Router>,
    )
    return localizacao
  }
  const posts = (rede: FakeNetwork) => rede.chamadas.filter(({ metodo }) => metodo === 'POST').map(({ caminho }) => caminho.replace(/^.*\/v1/, '/v1'))
  const itensCorrigidos = async () => (await screen.findAllByRole('listitem')).filter((item) => item.hasAttribute('data-questao-corrigida'))

  it('antes da aprovação: a porta mostra "Prova no papel · 24/11", sem "Começar", sem o aviso da aba, sem questão, e nenhuma chamada de escrita sai', async () => {
    const id = emDois(1)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAntesDaAprovacao(id))
    montarAPorta(id)

    expect(await screen.findByRole('heading', { name: 'Prova no papel · 24/11' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: TITULO_DO_PAPEL, level: 1 })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
    expect(screen.queryByText(/sair desta aba/i)).toBeNull()
    expect(screen.queryByText('Antes de começar')).toBeNull()
    // Nenhuma contagem "N de M" na porta: `queryByText` só olha o texto de um elemento, e a contagem que o número parte em dois não o casaria; o texto da página inteira não escapa.
    expect(document.body.textContent).not.toMatch(/\d+ de \d+/)
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
    expect(posts(rede)).toEqual([])
  })

  it('o dia é o da janela da aplicação: nem a hora da leitura da folha, nem a versão do caderno, nem o relógio do computador chegam à tela do aluno, antes e depois da aprovação', async () => {
    // O computador está em 10/11 (antes de hoje, para a sessão de teste não vencer), a leitura da folha foi em 12/11 às 20:00 (`tempo.agora`) e o caderno é a versão 2: nada disso pode virar o "<dia>" nem aparecer.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-10T15:00:00.000Z') })
    try {
      const antes = emDois(2)
      const redeAntes = fakeNetwork()
      redeAntes.responderPor(`/v1/atividades-aplicadas/${antes}/prova`, papelAntesDaAprovacao(antes, { versao: 2, lidaEm: '2026-11-12T20:00:00.000Z' }))
      montarAPorta(antes)
      await screen.findByRole('heading', { name: 'Prova no papel · 24/11' })
      const textoAntes = document.body.textContent ?? ''
      expect(textoAntes).not.toMatch(/\bvers[ãa]o\b|\bcaderno\b|\bfolha\b|\blida\b/i)
      expect(textoAntes).not.toContain('12/11')
      expect(textoAntes).not.toContain('10/11')
      expect(textoAntes).not.toMatch(/20:00|15:00/)
      cleanup()

      const depois = emDois(3)
      const redeDepois = fakeNetwork()
      redeDepois.responderPor(`/v1/atividades-aplicadas/${depois}/prova`, papelAprovado(depois, [{ questao: 3, alternativa: 1, sequencia: 1 }], { questoes: CADERNO, versao: 2, tempo: { limiteEm: null, agora: '2026-11-12T20:00:00.000Z', envio: 'papel' } }))
      // A aprovação é em 28/11, e a janela, em 24/11: o rótulo que diz 24/11 não pode ter saído do diagnóstico.
      redeDepois.responderPor(`/v1/atividades-aplicadas/${depois}/meu-diagnostico`, diagnosticoDoPapel(depois, '2026-11-28T12:00:00.000Z'))
      montarAPorta(depois)
      await screen.findByRole('heading', { name: 'Prova no papel · 24/11' })
      await screen.findByRole('region', { name: 'Seu resultado' })
      const textoDepois = document.body.textContent ?? ''
      expect(textoDepois).toContain('28/11')
      expect(textoDepois).not.toMatch(/\bvers[ãa]o\b|\bcaderno\b|\blida\b/i)
      expect(textoDepois).not.toContain('12/11')
      expect(textoDepois).not.toContain('10/11')
      expect(textoDepois).not.toMatch(/20:00|15:00/)
    } finally {
      vi.useRealTimers()
    }
  })

  it('outra janela, outro dia: o rótulo acompanha `abreEm` (26/11, e não o 24/11 das outras fixtures), e no horário da escola (23:30 de 27/11 em São Paulo é 02:30 UTC de 28/11)', async () => {
    const janelas = [
      { id: emDois(16), abreEm: '2026-11-26T13:00:00.000Z', fechaEm: '2026-11-26T14:40:00.000Z', dia: '26/11' },
      { id: emDois(17), abreEm: '2026-11-28T02:30:00.000Z', fechaEm: '2026-11-28T04:00:00.000Z', dia: '27/11' },
    ]
    for (const { id, abreEm, fechaEm, dia } of janelas) {
      const rede = fakeNetwork()
      rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAntesDaAprovacao(id, { janela: { abreEm, fechaEm } }))
      montarAPorta(id)

      expect(await screen.findByRole('heading', { name: `Prova no papel · ${dia}` })).toBeTruthy()
      expect(screen.queryByRole('heading', { name: 'Prova no papel · 24/11' })).toBeNull()
      cleanup()
    }
  })

  it('lote aprovado: nenhum `POST comecar` sai, a prova é lida (porta e tela) e o diagnóstico aparece', async () => {
    const id = emDois(5)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAprovado(id, [{ questao: 3, alternativa: 1, sequencia: 1 }], { questoes: CADERNO }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDoPapel(id))
    montarAPorta(id)

    expect(await screen.findByRole('region', { name: 'Seu resultado' })).toBeTruthy()
    expect(posts(rede)).toEqual([])
    expect(rede.chamadas.map(({ metodo, caminho }) => `${metodo} ${caminho.replace(/^.*\/v1/, '/v1')}`)).toEqual([`GET /v1/atividades-aplicadas/${id}/prova`, `GET /v1/atividades-aplicadas/${id}/prova`, `GET /v1/atividades-aplicadas/${id}/meu-diagnostico`])
    expect(screen.queryByRole('button', { name: /enviar/i })).toBeNull()
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
  })

  it('a tela da atividade, com a porta dizendo papel, não chama `comecar` antes de ler a prova (o contrário do caso online)', async () => {
    const id = emDois(6)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAprovado(id, [], { questoes: CADERNO }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDoPapel(id))
    montar(id, { comecou: true, modo: 'papel_foto', janela: JANELA_DO_PAPEL })

    await screen.findByRole('region', { name: 'Seu resultado' })
    expect(rede.chamadas.map(({ metodo, caminho }) => `${metodo} ${caminho.replace(/^.*\/v1/, '/v1')}`)).toEqual([`GET /v1/atividades-aplicadas/${id}/prova`, `GET /v1/atividades-aplicadas/${id}/meu-diagnostico`])
  })

  it('a online que ainda não começou, sem janela, continua chamando `comecar` antes de ler, pela porta', async () => {
    const id = emDois(7)
    const rede = redeDaProva()
    let leituras = 0
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, () => {
      leituras += 1
      // A primeira leitura é a da porta (ainda não começou); a segunda é a da tela, depois do `comecar`.
      return leituras === 1 ? { status: 200, corpo: { comecou: false, modo: 'online_objetiva', atividadeAplicadaId: id, titulo: 'Lista sintética', janela: null, duracaoMin: null } } : prova(id)
    })
    montarAPorta(id)

    expect(await screen.findByRole('radio', { name: /^B\./ })).toBeTruthy()
    expect(posts(rede)).toEqual([`/v1/atividades-aplicadas/${id}/comecar`])
  })

  it('a prova online que já começou não chama `comecar` de novo: só lê a prova; e a do papel que ainda não começou também não o chama', async () => {
    const online = emDois(13)
    const redeOnline = fakeNetwork()
    redeOnline.responderPor(`/v1/atividades-aplicadas/${online}/prova`, prova(online))
    montar(online, { comecou: true, modo: 'online_objetiva', janela: null })
    expect(await screen.findByRole('radio', { name: /^B\./ })).toBeTruthy()
    expect(posts(redeOnline)).toEqual([])
    cleanup()

    const papel = emDois(14)
    const redeDoPapel = fakeNetwork()
    redeDoPapel.responderPor(`/v1/atividades-aplicadas/${papel}/prova`, papelAntesDaAprovacao(papel))
    montar(papel, { comecou: false, modo: 'papel_foto', janela: JANELA_DO_PAPEL })
    expect(await screen.findByText('Esta atividade não está disponível')).toBeTruthy()
    expect(posts(redeDoPapel)).toEqual([])
  })

  it('a prova no papel nunca vai para a tela de foco nem para as questões, mesmo que a leitura venha aberta, com limite e sem envio: só o resultado', async () => {
    const id = emDois(15)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAprovado(id, [{ questao: 3, alternativa: 1, sequencia: 1 }], { questoes: CADERNO, estado: 'aberta', tempo: { limiteEm: '2099-01-01T00:00:00.000Z', agora: '2026-11-24T15:00:00.000Z', envio: 'papel' } }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDoPapel(id))
    const localizacao = montarAPorta(id)

    expect(await screen.findByRole('region', { name: 'Seu resultado' })).toBeTruthy()
    expect(localizacao.history?.at(-1)).toBe(`/aluno/atividades/${id}`)
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /enviar/i })).toBeNull()
  })

  it('a rota de foco (`/prova`) digitada no papel volta para a porta, sem `ProvaAberta`, antes e depois da aprovação', async () => {
    const casos = [
      { id: emDois(8), lida: (id: string) => papelAntesDaAprovacao(id) },
      { id: emDois(9), lida: (id: string) => papelAprovado(id, [{ questao: 3, alternativa: 1, sequencia: 1 }], { questoes: CADERNO }) },
    ]
    for (const { id, lida } of casos) {
      const rede = fakeNetwork()
      rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, lida(id))
      const localizacao = memoryLocation({ path: `/aluno/prova/${id}`, record: true })
      renderScreen(
        <Router hook={localizacao.hook}>
          <ProvaEmFoco atividadeAplicadaId={id} />
        </Router>,
      )

      await waitFor(() => expect(localizacao.history?.at(-1)).toBe(`/atividades/${id}`))
      expect(document.querySelector('[data-prova-em-foco]')).toBeNull()
      expect(screen.queryAllByRole('radio')).toHaveLength(0)
      // Nem o tempo foi pedido: a tela de foco nunca abriu.
      expect(rede.chamadas.some(({ caminho }) => caminho.endsWith('/tempo'))).toBe(false)
      expect(posts(rede)).toEqual([])
      cleanup()
    }
  })

  it('a anulada diz "Anulada (conta como erro)" e não "Ficou em branco"; o branco do mesmo aluno continua em branco, e nenhum dos dois diz "Você marcou"', async () => {
    const id = emDois(10)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAprovado(id, [{ questao: 3, alternativa: 1, sequencia: 1 }], { questoes: CADERNO }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDoPapel(id))
    montarAPorta(id)

    const itens = await itensCorrigidos()
    expect(itens).toHaveLength(3)
    // Na ordem do caderno: a original 3, a 1 (anulada) e a 2 (em branco).
    const [letra, anulada, branco] = itens
    expect(anulada?.textContent).toContain('Anulada (conta como erro)')
    expect(anulada?.textContent).not.toContain('Ficou em branco')
    expect(anulada?.textContent).not.toContain('Você marcou')
    expect(anulada?.textContent).toContain('A resposta é: B. Cinco')
    expect(branco?.textContent).toContain('Ficou em branco')
    expect(branco?.textContent).not.toContain('Anulada')
    expect(branco?.textContent).not.toContain('Você marcou')
    expect(letra?.textContent).toContain('Você marcou: B. Cinco')
    expect(letra?.textContent).toContain('Para rever')
  })

  it('a posição é a do caderno do aluno (a original 3 é a "Questão 1"), e a numeração original não aparece', async () => {
    const id = emDois(11)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAprovado(id, [{ questao: 3, alternativa: 1, sequencia: 1 }], { questoes: CADERNO }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDoPapel(id))
    montarAPorta(id)

    const itens = await itensCorrigidos()
    // O diagnóstico traz a 1, a 2 e a 3 (a ordem original); a tela os põe na ordem do caderno: 3, 1, 2.
    expect(itens.map((item) => item.textContent?.match(/^Questão (\d)/)?.[1])).toEqual(['1', '2', '3'])
    expect(itens[0]?.textContent).toContain('A certa é a terceira.')
    expect(itens[1]?.textContent).toContain('A certa é a segunda.')
    expect(itens[2]?.textContent).toContain('A certa é a primeira.')
  })

  it('o resultado diz "Prova no papel · 24/11" e não "Você respondeu", "Enviada em" nem "Atividade enviada"', async () => {
    const id = emDois(12)
    const rede = fakeNetwork()
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, papelAprovado(id, [{ questao: 3, alternativa: 1, sequencia: 1 }], { questoes: CADERNO }))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnosticoDoPapel(id))
    montarAPorta(id)

    await screen.findByRole('region', { name: 'Seu resultado' })
    expect(screen.getByRole('heading', { name: 'Prova no papel · 24/11' })).toBeTruthy()
    expect(screen.queryByText(/Você respondeu/)).toBeNull()
    expect(screen.queryByText(/Enviada em/)).toBeNull()
    expect(screen.queryByText('Atividade enviada')).toBeNull()
    expect(screen.queryByText('Quem dá a aula encerrou esta atividade')).toBeNull()
    expect(comemoracoes()).toHaveLength(0)
  })
})
