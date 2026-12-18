// @vitest-environment jsdom
import { buildTime } from '@educa/shared'
import { focusManager, QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { createQueryClient } from '../../../api/query-client'
import { formatDayAndMonth, formatDayAndTime } from '../../../format'
import { DESEMPENHO_QUERY_KEY, USO_DO_TUTOR_QUERY_KEY } from '../../../api/chaves-do-professor'
import { sinaisQueryOptions } from './api/tutor-da-turma'
import { setupScreen, fakeNetwork, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import TurmaHoje from './TurmaHoje'

/**
 * A aba Hoje da turma aberta (telas do professor, 10.0; RF6, RF15, RF16, RF21): a atenção humana sem nome, os sinais em
 * agregado, o que o Tutor faz sozinho e o acerto por habilidade, que vem de `/evolucao` (atencao-na-turma, 11.0). A rede é falsa e responde **por caminho**; a aba, o cliente de
 * consultas, o painel e a rota são os de verdade. O `jsdom` não implementa o `dialog` modal: o teste instala o `showModal`.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const TURMA = id(100)
const ATIVIDADE = id(200)
const ANA = { id: id(901), nome: 'Ana Sintética' }
const BRUNO = { id: id(902), nome: 'Bruno Sintético' }
const CAIO = { id: id(903), nome: 'Caio Sintético' }
const DELA = { id: id(904), nome: 'Dani Sintética' }
// A hora na zona de quem roda o teste, como a tela a mostra: a conta é a da tela, e o caso vale em qualquer zona.
const HORA_DO_AVISO = formatDayAndTime('2026-10-05T13:40:00.000Z')
const HORA_DO_AVISO_MAIS_NOVO = formatDayAndTime('2026-10-05T13:50:00.000Z')
const NOMES = [ANA, BRUNO, CAIO, DELA].map((aluno) => aluno.nome)

const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
// Limite excedido não é repetido sozinho: o erro chega na hora, sem esperar a nova tentativa.
const FALHA = erro(429, 'LIMITE_EXCEDIDO')

const travou = (aluno: { id: string; nome: string }, n: number) => ({ id: id(300 + n), tipo: 'travou', aluno, atividadeAplicadaId: ATIVIDADE, questao: 3, materialId: null, pagina: null, criadoEm: '2026-10-05T13:20:00.000Z' })
const pediu = (aluno: { id: string; nome: string }, n: number) => ({ id: id(300 + n), tipo: 'resposta_pronta', aluno, atividadeAplicadaId: ATIVIDADE, questao: 1, materialId: null, pagina: null, criadoEm: '2026-10-05T13:25:00.000Z' })
const atencao = (aluno: { id: string; nome: string }, n: number, criadoEm = '2026-10-05T13:40:00.000Z') => ({ id: id(300 + n), tipo: 'atencao_humana', aluno, criadoEm })
const sinais = (itens: readonly unknown[], grupos: readonly unknown[] = []) => ok({ itens, grupos })

const APLICADA = {
  id: ATIVIDADE,
  artefatoId: id(210),
  turmaId: TURMA,
  titulo: 'Atividade de estequiometria',
  avaliativa: false,
  estado: 'aberta',
  questoes: 5,
  aplicadaEm: '2026-10-05T13:00:00.000Z',
  encerradaEm: null,
  participacao: { alunos: 30, iniciaram: 20, enviaram: 3 },
  entrega: null,
}
const USO = {
  turmaId: TURMA,
  limiteDoDia: 60,
  trocasDaTurmaNoMes: 412,
  pacoteDaTurmaNoMes: 9000,
  alunos: [
    { aluno: DELA, trocasHoje: 7, semRespostaHoje: 0, ultimaTrocaEm: '2026-10-05T13:30:00.000Z', ultimaReferencia: { atividadeAplicadaId: null, questao: null, materialId: null, pagina: null } },
    { aluno: ANA, trocasHoje: 12, semRespostaHoje: 2, ultimaTrocaEm: '2026-10-05T13:42:00.000Z', ultimaReferencia: { atividadeAplicadaId: ATIVIDADE, questao: 3, materialId: null, pagina: null } },
  ],
}
// O dia na zona de quem roda o teste, como a tela o mostra.
const diaDe = (data: string) => formatDayAndMonth(`${data}T15:00:00.000Z`)
const EVOLUCAO_VAZIA = { lotesAprovados: 0, porHabilidade: [], truncada: false }
const atividadeDaEvolucao = (n: number, titulo: string, data: string, numeros?: readonly [acertos: number, total: number]) => ({
  id: id(700 + n),
  titulo,
  data,
  alunosCorrigidos: numeros === undefined ? 'menos_de_3' : 14,
  ...(numeros === undefined ? {} : { acertos: numeros[0], total: numeros[1] }),
})
const PROPORCAO = { codigo: 'QUI.EM.04', descricao: 'Usar a proporção da equação balanceada.' }
const REAGENTE = { codigo: 'QUI.EM.05', descricao: 'Identificar o reagente limitante.' }
const NA_PROPORCAO = {
  habilidade: PROPORCAO,
  alunosCorrigidos: 14,
  alunosAbaixoDaMetade: 8,
  acertos: 20,
  total: 28,
  // Em ordem de data, como a API manda: a ordem dos títulos é a contrária.
  atividades: [atividadeDaEvolucao(1, 'Zinco e ácido', '2026-10-05T15:00:00.000Z', [9, 14]), atividadeDaEvolucao(2, 'Mol e massa', '2026-11-12T15:00:00.000Z', [11, 14]), atividadeDaEvolucao(3, 'Balanceamento', '2026-11-20T15:00:00.000Z')],
}
const NO_REAGENTE = { habilidade: REAGENTE, alunosCorrigidos: 14, alunosAbaixoDaMetade: 0, acertos: 15, total: 28, atividades: [atividadeDaEvolucao(4, 'Reagente em excesso', '2026-11-13T15:00:00.000Z', [15, 28])] }
const SEM_HABILIDADE = { habilidade: null, alunosCorrigidos: 14, acertos: 3, total: 6, atividades: [atividadeDaEvolucao(5, 'Revisão geral', '2026-11-14T15:00:00.000Z', [3, 6])] }
const evolucaoCom = (...porHabilidade: readonly unknown[]) => ({ lotesAprovados: 1, porHabilidade, truncada: false })
const EVOLUCAO = evolucaoCom(NA_PROPORCAO, NO_REAGENTE)

interface Quem {
  sinais?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  uso?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  evolucao?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  vinculos?: FakeResponse
  time?: FakeResponse
}

function instalar(rede: FakeNetwork, quem: Quem = {}): void {
  rede.responderPor('/v1/sinais', quem.sinais ?? sinais([]))
  rede.responderPor('/v1/tutor/uso', quem.uso ?? ok(USO))
  rede.responderPor(`/v1/turmas/${TURMA}/evolucao`, quem.evolucao ?? ok(EVOLUCAO_VAZIA))
  rede.responderPor('/v1/atividades-aplicadas', ok({ itens: [APLICADA] }))
  rede.responderPor('/v1/time', quem.time ?? ok(buildTime(new Set())))
  rede.responderPor('/v1/materiais', ok({ itens: [] }))
  rede.responderPor('/v1/meus-vinculos', quem.vinculos ?? ok({ itens: [] }))
}

const semConsulta = (caminho: string) => caminho.split('?')[0] ?? caminho
const caminhosDe = (rede: FakeNetwork) => rede.chamadas.map((chamada) => semConsulta(chamada.caminho))
const vezesQue = (rede: FakeNetwork, caminho: string) => caminhosDe(rede).filter((chamado) => chamado === caminho).length

function montar(busca = 'aba=hoje', aoPerderATurma: () => void = () => undefined, cliente: QueryClient = createQueryClient()) {
  const localizacao = memoryLocation({ path: `/turmas/${TURMA}`, searchPath: busca, record: true })
  const tela = render(
    <QueryClientProvider client={cliente}>
      <Router hook={localizacao.hook} searchHook={localizacao.searchHook}>
        <TurmaHoje turmaId={TURMA} aoPerderATurma={aoPerderATurma} />
      </Router>
    </QueryClientProvider>,
  )
  return { cliente, localizacao, ...tela }
}

const aviso = () => document.querySelector('[data-atencao-humana]')
const painel = () => screen.getByRole('dialog', { name: 'O que o Tutor viu' })
const acerto = () => screen.getByRole('region', { name: 'Acerto por habilidade' })
const EVOLUCAO_DA_TURMA = `/v1/turmas/${TURMA}/evolucao`
const linhasDe = (nome: string) => within(screen.getByRole('list', { name: `Atividades de ${nome}`, hidden: true })).getAllByRole('listitem', { hidden: true }).map((linha) => linha.textContent)
const textoDaPagina = () => document.body.textContent ?? ''
const seNomes = (texto: string) => NOMES.filter((nome) => texto.includes(nome))
const tudoDoCache = (cliente: QueryClient) => cliente.getQueryCache().getAll()

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  // A tabela lê a largura da janela e mede o que rola; o `jsdom` não tem `matchMedia` nem `ResizeObserver`. Janela larga, como a do Chromebook.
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
  vi.useRealTimers()
  focusManager.setFocused(undefined)
})

describe('Hoje: os estados', () => {
  it('carregando: cada bloco diz que está lendo, e nenhum diz que não há nada', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => new Promise(() => undefined), evolucao: () => new Promise(() => undefined) })
    montar()
    expect(await screen.findByText('Carregando os sinais…')).toBeTruthy()
    expect(screen.getByText('Carregando o desempenho da turma…')).toBeTruthy()
    expect(screen.queryByText('Nenhum sinal desta turma ainda')).toBeNull()
    expect(screen.queryByText('Ainda não há correção aprovada nesta turma')).toBeNull()
    expect(screen.queryByText('Nenhum aluno que está na turma agora tem correção aprovada')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(aviso()).toBeNull()
  })

  it('erro das duas leituras: um erro só, com um "Tentar de novo" que lê as duas, e nunca o vazio', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let falhando = true
    instalar(rede, { sinais: () => (falhando ? FALHA : sinais([])), evolucao: () => (falhando ? FALHA : ok(EVOLUCAO_VAZIA)) })
    montar()
    await screen.findByRole('alert')
    expect(screen.getAllByRole('button', { name: 'Tentar de novo' })).toHaveLength(1)
    expect(screen.getByText(/Também não foi possível carregar o acerto por habilidade/)).toBeTruthy()
    expect(screen.queryByText('Nenhum sinal desta turma ainda')).toBeNull()
    expect(screen.queryByText('Ainda não há correção aprovada nesta turma')).toBeNull()

    falhando = false
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByText('Nenhum sinal desta turma ainda')).toBeTruthy()
    expect(await screen.findByText('Ainda não há correção aprovada nesta turma')).toBeTruthy()
    expect(vezesQue(rede, '/v1/sinais')).toBe(2)
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(2)
  })

  it('erro de uma leitura só: o bloco dela mostra o erro, e o outro segue com o dado', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([]), evolucao: FALHA })
    montar()
    await screen.findByRole('alert')
    expect(await screen.findByText('Nenhum sinal desta turma ainda')).toBeTruthy()
    expect(screen.queryByText(/Também não foi possível carregar o acerto/)).toBeNull()
    expect(within(acerto()).getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })

  it('a evolução falha e "Tentar de novo" relê: a releitura é anunciada, o erro sai e os sinais continuam na tela', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let leituras = 0
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, {
      sinais: sinais([travou(ANA, 1)], [{ tipo: 'travou', atividadeAplicadaId: ATIVIDADE, questao: 3, alunos: 8 }]),
      evolucao: () => {
        leituras += 1
        if (leituras === 1) return FALHA
        if (leituras === 2) return FALHA
        return new Promise<FakeResponse>((resolver) => (liberar = resolver))
      },
    })
    montar()
    await screen.findByRole('log')
    await usuario.click(await within(acerto()).findByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(2))
    await usuario.click(await within(acerto()).findByRole('button', { name: 'Tentar de novo' }))
    expect(await within(acerto()).findByText('Carregando o desempenho da turma…')).toBeTruthy()
    expect(screen.getByRole('log').textContent).toContain('8 alunos travaram')
    await act(async () => {
      liberar(ok(EVOLUCAO))
    })
    await waitFor(() => expect(acerto().textContent).toContain('QUI.EM.04'))
    expect(within(acerto()).queryByRole('alert')).toBeNull()
    expect(screen.getByRole('log').textContent).toContain('8 alunos travaram')
  })

  it('as duas leituras caem, e a releitura em que os sinais falham de novo com a evolução ainda no ar diz que está tentando', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, { sinais: FALHA, evolucao: () => ((leituras += 1) === 1 ? FALHA : new Promise<FakeResponse>(() => undefined)) })
    montar()
    await screen.findByText(/Também não foi possível carregar o acerto por habilidade/)
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBe(2))
    await waitFor(() => expect(screen.getByRole('region', { name: 'Sinais da turma' }).textContent).toContain('Tentando de novo…'))
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(2)
  })

  it('"Tentar de novo" dos sinais não relê a evolução que não falhou', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let falhando = true
    instalar(rede, { sinais: () => (falhando ? FALHA : sinais([])), evolucao: ok(EVOLUCAO) })
    montar()
    await waitFor(() => expect(acerto().textContent).toContain('QUI.EM.04'))
    await screen.findByRole('alert')
    falhando = false
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByText('Nenhum sinal desta turma ainda')).toBeTruthy()
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(1)
  })

  it('os sinais ainda carregando e a evolução em erro: o erro é o da seção, com o botão dela, e a frase de que os dois caíram não aparece', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => new Promise(() => undefined), evolucao: FALHA })
    montar()
    expect(await within(await screen.findByRole('region', { name: 'Acerto por habilidade' })).findByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(screen.getByText('Carregando os sinais…')).toBeTruthy()
    expect(screen.queryByText(/Também não foi possível carregar o acerto/)).toBeNull()
  })

  it('os sinais em erro e a evolução ainda carregando: a seção segue carregando, sem a frase de que os dois caíram', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: FALHA, evolucao: () => new Promise(() => undefined) })
    montar()
    await screen.findByRole('alert')
    expect(screen.getByText('Carregando o desempenho da turma…')).toBeTruthy()
    expect(screen.queryByText(/Também não foi possível carregar o acerto/)).toBeNull()
    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  it('a releitura dos sinais que falha com eles na tela, e a evolução em erro: o erro continua na seção, com o botão dela', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let leituras = 0
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => ((leituras += 1) === 1 ? sinais([atencao(CAIO, 1)]) : FALHA), evolucao: FALHA })
    const { cliente } = montar()
    await waitFor(() => expect(aviso()).not.toBeNull())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_500)
    })
    await waitFor(() => expect(cliente.getQueryState(sinaisQueryOptions(TURMA).queryKey)?.status).toBe('error'))
    expect(within(acerto()).getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(screen.queryByText(/Também não foi possível carregar o acerto/)).toBeNull()
  })

  it('a releitura da evolução que falha com ela na tela, e os sinais em erro: o acerto lido fica, sem erro na seção e sem a frase de que os dois caíram', async () => {
    const rede = fakeNetwork()
    let falhando = false
    instalar(rede, { sinais: FALHA, evolucao: () => (falhando ? FALHA : ok(EVOLUCAO)) })
    const { cliente } = montar()
    await waitFor(() => expect(acerto().textContent).toContain('QUI.EM.04'))
    await screen.findByRole('alert')
    falhando = true
    await act(async () => {
      await cliente.invalidateQueries({ queryKey: DESEMPENHO_QUERY_KEY })
      // O TanStack avisa a tela num `setTimeout`: sem esta volta, o que se afirma abaixo é a tela de antes da falha.
      await new Promise((resolver) => setTimeout(resolver, 20))
    })
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(2)
    expect(acerto().textContent).toContain('QUI.EM.04')
    expect(within(acerto()).queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/Também não foi possível carregar o acerto/)).toBeNull()
  })

  it('sem sinal: o vazio diz o que o Tutor avisa e quando (regra 50, item 6); sem correção aprovada: o vazio tracejado diz o que falta', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    expect(await screen.findByText('Nenhum sinal desta turma ainda')).toBeTruthy()
    expect(screen.getByText(/Quando um aluno travar numa questão, pedir a resposta pronta ou repetir a mesma dúvida/)).toBeTruthy()
    expect(await screen.findByText('Ainda não há correção aprovada nesta turma')).toBeTruthy()
    expect(aviso()).toBeNull()
  })

  it('sinal de trabalho só antigo (sem grupo dos últimos 7 dias): a seção diz isso e aponta o painel, sem nome nenhum, e não fica em branco', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(ANA, 1), pediu(BRUNO, 2)], []) })
    montar()
    const regiao = await screen.findByRole('region', { name: 'Sinais da turma' })
    await within(regiao).findByText(/Nenhum sinal agrupado da turma nos últimos 7 dias/)
    expect(regiao.textContent).toContain('estão em “Ver o uso do Tutor por aluno”')
    expect(screen.queryByText('Nenhum sinal desta turma ainda')).toBeNull()
    expect(within(regiao).queryByRole('log')).toBeNull()
    expect(seNomes(textoDaPagina())).toEqual([])
  })

  it('com dado: o grupo é dito sem nome, assinado pela função do Tutor, e as funções e o "quando o Tutor avisa" estão na aba', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(ANA, 1), pediu(BRUNO, 2)], [{ tipo: 'travou', atividadeAplicadaId: ATIVIDADE, questao: 3, alunos: 8 }]), evolucao: ok(EVOLUCAO) })
    montar()
    const regiao = await screen.findByRole('region', { name: 'Sinais da turma' })
    const log = await within(regiao).findByRole('log')
    await waitFor(() => expect(log.textContent).toContain('8 alunos travaram na questão 3 de "Atividade de estequiometria".'))
    expect(within(log).getByText('Tutor · sinais para o professor')).toBeTruthy()
    expect(screen.queryByText('Nenhum sinal desta turma ainda')).toBeNull()

    await usuario.click(screen.getByText('O que o Tutor faz sozinho, e o que você vê aqui'))
    expect(await screen.findByText('Travou: a quarta troca seguida na mesma questão ou página, no mesmo dia.')).toBeTruthy()
    expect(screen.getByText('Quando o Tutor avisa você')).toBeTruthy()
    expect(document.querySelector('[data-funcao="sinais_para_o_professor"]')).not.toBeNull()
    expect(seNomes(textoDaPagina())).toEqual([])
  })
})

describe('Hoje: a função do Tutor suspensa na escola (agentes, 7.0; RF11)', () => {
  it('o selo diz "Suspensa nesta escola", sem dizer quem suspendeu, só na função suspensa', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { time: ok(buildTime(new Set(['sinais_para_o_professor']))) })
    montar()
    await usuario.click(await screen.findByText('O que o Tutor faz sozinho, e o que você vê aqui'))
    const suspensa = await waitFor(() => {
      const achada = document.querySelector<HTMLElement>('[data-funcao="sinais_para_o_professor"]')
      if (achada === null) throw new Error('a função ainda não está na tela')
      return achada
    })
    expect(within(suspensa).getByText('Suspensa nesta escola')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/suspensa pela|coordenação suspendeu/i)
    const ativas = [...document.querySelectorAll<HTMLElement>('[data-funcao]')].filter((funcao) => funcao !== suspensa)
    expect(ativas.length).toBeGreaterThan(0)
    for (const funcao of ativas) expect(within(funcao).queryByText('Suspensa nesta escola')).toBeNull()
  })
})

describe('Hoje: a atenção humana vai sem nome e sem conteúdo (D34, D36; LGPD, art. 14)', () => {
  it.each([
    ['um aluno', [atencao(CAIO, 1)]],
    ['dois alunos', [atencao(CAIO, 1), atencao(DELA, 3)]],
  ])('recém-aberta, com sinal de atenção de %s: o aviso está no alto, sem painel, com a contagem, a hora e o que fazer, e nenhum nome no DOM', async (_quantos, deAtencao) => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([...deAtencao, travou(ANA, 2)]) })
    const { container } = montar()
    await waitFor(() => expect(aviso()).not.toBeNull())
    const avisoAtual = aviso() as HTMLElement
    expect(within(avisoAtual).getByRole('heading', { name: 'Menos de 3 alunos precisam de um adulto' })).toBeTruthy()
    // Com um ou com dois, o aviso não deixa saber quantos são: nada no singular.
    expect(avisoAtual.textContent).not.toMatch(/\b(o|ao|um) aluno\b/i)
    expect(avisoAtual.textContent).toContain(`Aviso mais recente: ${HORA_DO_AVISO}`)
    expect(avisoAtual.textContent).toContain('O que foi dito não aparece aqui')
    expect(within(avisoAtual).getByRole('button', { name: 'Ver quem' })).toBeTruthy()
    expect(within(avisoAtual).queryByRole('link')).toBeNull()
    // O aviso é o primeiro bloco da aba, antes dos sinais.
    expect(container.firstElementChild?.firstElementChild?.contains(avisoAtual)).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(seNomes(textoDaPagina())).toEqual([])
    expect(textoDaPagina()).not.toMatch(/Caio|Ana S/)
  })

  it('três avisos de dois alunos: o mesmo aluno conta um, e o aviso diz "Menos de 3"', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([atencao(CAIO, 1), atencao(CAIO, 2, '2026-10-05T13:50:00.000Z'), atencao(DELA, 3)]) })
    montar()
    await waitFor(() => expect(aviso()?.textContent).toContain('Menos de 3 alunos precisam de um adulto'))
    // A hora é a do aviso mais recente de todos.
    expect(aviso()?.textContent).toContain(`Aviso mais recente: ${HORA_DO_AVISO_MAIS_NOVO}`)
    expect(seNomes(textoDaPagina())).toEqual([])
  })

  it('três alunos: o aviso diz o número', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([atencao(ANA, 1), atencao(CAIO, 2), atencao(DELA, 3)]) })
    montar()
    const noAlto = await screen.findByRole('region', { name: /alunos precisam de um adulto/ })
    expect(within(noAlto).getByRole('heading', { name: '3 alunos precisam de um adulto' })).toBeTruthy()
    expect(noAlto.textContent).not.toContain('Menos de 3')
  })

  it('dois alunos com o mesmo nome contam dois: o aviso diz "Menos de 3", e o "Ver quem" diz 2 e mostra as duas linhas', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const homonimo = { id: id(905), nome: CAIO.nome }
    instalar(rede, { sinais: sinais([atencao(CAIO, 1), atencao(homonimo, 2)]) })
    montar()
    const noAlto = await screen.findByRole('region', { name: 'Menos de 3 alunos precisam de um adulto' })
    await usuario.click(within(noAlto).getByRole('button', { name: 'Ver quem' }))
    const lista = within(painel()).getByRole('region', { name: 'Alunos que precisam de um adulto' })
    expect(within(lista).getByRole('heading', { name: '2 alunos precisam de um adulto' })).toBeTruthy()
    expect(within(lista).getAllByRole('listitem').map((item) => item.textContent)).toEqual([expect.stringContaining(CAIO.nome), expect.stringContaining(CAIO.nome)])
  })

  it('RF4: com dois alunos, o aviso e a fala do grupo dizem "Menos de 3", sem nome; o "Ver quem" diz o número exato e mostra os dois nomes', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([atencao(CAIO, 1), atencao(DELA, 2)], [{ tipo: 'resposta_pronta', atividadeAplicadaId: ATIVIDADE, questao: 3, alunos: 2 }]) })
    montar()
    const noAlto = await screen.findByRole('region', { name: 'Menos de 3 alunos precisam de um adulto' })
    expect(within(noAlto).getByRole('heading', { name: 'Menos de 3 alunos precisam de um adulto' })).toBeTruthy()
    const log = await within(screen.getByRole('region', { name: 'Sinais da turma' })).findByRole('log')
    await waitFor(() => expect(log.textContent).toContain('Menos de 3 alunos pediram a resposta pronta na questão 3 de "Atividade de estequiometria".'))
    expect(textoDaPagina()).not.toContain('2 alunos')
    expect(seNomes(textoDaPagina())).toEqual([])

    await usuario.click(within(noAlto).getByRole('button', { name: 'Ver quem' }))
    const lista = within(painel()).getByRole('region', { name: 'Alunos que precisam de um adulto' })
    expect(within(lista).getByRole('heading', { name: '2 alunos precisam de um adulto' })).toBeTruthy()
    expect(within(lista).getAllByRole('listitem').map((item) => item.textContent)).toEqual([expect.stringContaining(CAIO.nome), expect.stringContaining(DELA.nome)])
  })

  it('o aviso some quando não há sinal de atenção', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(ANA, 1)]) })
    montar()
    await screen.findByRole('region', { name: 'Sinais da turma' })
    await waitFor(() => expect(screen.queryByText('Carregando os sinais…')).toBeNull())
    expect(aviso()).toBeNull()
  })

  it('o aviso que a releitura dos 15 s traz resolvido sai da tela: a professora não fica com um aviso que já passou', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let leituras = 0
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => ((leituras += 1) === 1 ? sinais([atencao(CAIO, 1)]) : sinais([])) })
    montar()
    await waitFor(() => expect(aviso()).not.toBeNull())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_500)
    })
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBe(2))
    await waitFor(() => expect(aviso()).toBeNull())
    expect(screen.getByRole('region', { name: 'Sinais da turma' })).toBeTruthy()
  })

  it('o painel lista a atenção humana em ordem de nome, e não pela recência: o aviso mais novo vem primeiro da API e não vem primeiro na tela', async () => {
    const rede = fakeNetwork()
    // A API entrega do mais novo ao mais antigo: Dani às 13h50, Ana às 13h40.
    instalar(rede, { sinais: sinais([atencao(DELA, 1, '2026-10-05T13:50:00.000Z'), atencao(ANA, 2, '2026-10-05T13:40:00.000Z')]) })
    montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    const lista = await within(aberto).findByRole('region', { name: 'Alunos que precisam de um adulto' })
    expect(within(lista).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Ana Sintética'),
      expect.stringContaining('Dani Sintética'),
    ])
  })

  it('o nome só aparece depois de "Ver quem", no painel, que começa pela atenção humana e leva ao endereço', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(ANA, 1), atencao(CAIO, 2)]) })
    const { localizacao } = montar()
    await usuario.click(await screen.findByRole('button', { name: 'Ver quem' }))
    // Abrir é um passo no histórico: o Voltar do navegador fecha o painel.
    expect(localizacao.history).toEqual([`/turmas/${TURMA}?aba=hoje`, `/turmas/${TURMA}?aba=hoje&ver=tutor`])
    const aberto = painel()
    // O painel começa pela lista de atenção humana: o nome e a hora, sem o que foi dito.
    const primeiro = aberto.querySelector('[data-painel-miolo] section')
    expect(primeiro?.textContent).toContain(`Caio Sintético · ${HORA_DO_AVISO}`)
    expect(primeiro?.textContent).toContain('O que foi dito não aparece aqui')
    expect(within(aberto).getByRole('table', { name: 'Sinais por aluno' }).textContent).toContain('Ana Sintética')
    expect(within(aberto).queryByRole('link')).toBeNull()
  })

  it('o aviso novo chega aos 15 s dentro de uma região educada, sem mover o foco, e o nome continua fora da tela', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let leituras = 0
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => ((leituras += 1) === 1 ? sinais([travou(ANA, 1)]) : sinais([travou(ANA, 1), atencao(CAIO, 2)])) })
    montar()
    await screen.findByRole('region', { name: 'Sinais da turma' })
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBe(1))
    const botao = await screen.findByRole('button', { name: 'Ver o uso do Tutor por aluno' })
    botao.focus()
    expect(aviso()).toBeNull()
    // A região existe antes do aviso: é nela que ele entra, e é ela que o leitor de tela anuncia.
    const regiao = document.querySelector('[aria-live="polite"]')
    expect(regiao).not.toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    await waitFor(() => expect(aviso()).not.toBeNull())
    expect(regiao?.contains(aviso())).toBe(true)
    expect(document.activeElement).toBe(botao)
    expect(seNomes(textoDaPagina())).toEqual([])
  })
})

describe('Hoje lê os sinais aos 15 s, só com a aba à vista', () => {
  it('relógio falso: aos 15 s sai nova leitura, e o sinal novo aparece no alto sem recarregar', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let leituras = 0
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => ((leituras += 1) === 1 ? sinais([]) : sinais([atencao(CAIO, 1)])) })
    montar()
    expect(await screen.findByText('Nenhum sinal desta turma ainda')).toBeTruthy()
    expect(vezesQue(rede, '/v1/sinais')).toBe(1)
    expect(aviso()).toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(14_000)
    })
    expect(vezesQue(rede, '/v1/sinais')).toBe(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_500)
    })
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBe(2))
    await waitFor(() => expect(aviso()).not.toBeNull())
  })

  it('com a janela escondida, nenhuma leitura aos 15 s; o controle: com ela à vista, a leitura sai', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await screen.findByText('Nenhum sinal desta turma ainda')
    const antes = vezesQue(rede, '/v1/sinais')
    focusManager.setFocused(false)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(46_000)
    })
    expect(vezesQue(rede, '/v1/sinais')).toBe(antes)

    focusManager.setFocused(true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16_000)
    })
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBeGreaterThan(antes))
  })
})

describe('Hoje e a turma que sai do alcance com a aba aberta (PRD §7, "Vínculo encerrado com a turma aberta")', () => {
  async function passarOsQuinzeSegundos(): Promise<void> {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_500)
    })
  }
  // A leitura dos sinais já chegou ao estado da consulta (a chamada ao `fetch` conta antes da resposta): só depois disso as
  // asserções "não avisou" valem, e não passam só porque a falha ainda estava a caminho.
  const falhaDosSinaisChegou = (cliente: QueryClient) => waitFor(() => expect(cliente.getQueryState(sinaisQueryOptions(TURMA).queryKey)?.status).toBe('error'))

  it('o 404 da releitura dos 15 s avisa a página que a turma saiu do alcance, uma vez só, também nas releituras seguintes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let leituras = 0
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => ((leituras += 1) === 1 ? sinais([atencao(CAIO, 1)]) : erro(404, 'NAO_ENCONTRADO')) })
    const aoPerderATurma = vi.fn()
    montar('aba=hoje', aoPerderATurma)
    await waitFor(() => expect(aviso()).not.toBeNull())
    expect(aoPerderATurma).not.toHaveBeenCalled()

    await passarOsQuinzeSegundos()
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBe(2))
    await waitFor(() => expect(aoPerderATurma).toHaveBeenCalledTimes(1))

    // Uma terceira releitura, também 404: a página já saiu, e o aviso não se repete.
    await passarOsQuinzeSegundos()
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBe(3))
    expect(aoPerderATurma).toHaveBeenCalledTimes(1)
  })

  it('a primeira leitura dos sinais já com 404 (a página abre sem o vínculo) também avisa a página', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: erro(404, 'NAO_ENCONTRADO') })
    const aoPerderATurma = vi.fn()
    montar('aba=hoje', aoPerderATurma)
    await waitFor(() => expect(aoPerderATurma).toHaveBeenCalledTimes(1))
  })

  it('o controle: a releitura que cai por limite ou servidor, com o dado na tela, não avisa nada e o aviso fica', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let leituras = 0
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => ((leituras += 1) === 1 ? sinais([atencao(CAIO, 1)]) : FALHA) })
    const aoPerderATurma = vi.fn()
    const { cliente } = montar('aba=hoje', aoPerderATurma)
    await waitFor(() => expect(aviso()).not.toBeNull())

    await passarOsQuinzeSegundos()
    await waitFor(() => expect(vezesQue(rede, '/v1/sinais')).toBe(2))
    await falhaDosSinaisChegou(cliente)
    expect(aoPerderATurma).not.toHaveBeenCalled()
    expect(aviso()).not.toBeNull()
  })

  it('o controle: a primeira leitura que cai por limite, sem dado, mostra o erro e não avisa a página', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: FALHA })
    const aoPerderATurma = vi.fn()
    const { cliente } = montar('aba=hoje', aoPerderATurma)
    expect(await screen.findByRole('alert')).toBeTruthy()
    await falhaDosSinaisChegou(cliente)
    expect(aoPerderATurma).not.toHaveBeenCalled()
  })
})

describe('Hoje: sem painel, sem rota nominal; com painel, só o que o painel pede', () => {
  it('sem `?ver=tutor` só a leitura dos sinais é do Tutor: nada do uso por aluno, nenhum nome na tela e nenhuma consulta de uso no cache', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(ANA, 1), atencao(CAIO, 2)]), evolucao: ok(EVOLUCAO) })
    const { cliente } = montar()
    await waitFor(() => expect(aviso()).not.toBeNull())
    await screen.findByText('QUI.EM.04 · Usar a proporção da equação balanceada.')
    expect(caminhosDe(rede).filter((caminho) => caminho.startsWith('/v1/tutor'))).toEqual([])
    expect(caminhosDe(rede).filter((caminho) => caminho === '/v1/materiais')).toEqual([])
    expect(tudoDoCache(cliente).some((consulta) => consulta.queryKey[0] === USO_DO_TUTOR_QUERY_KEY[0])).toBe(false)
    expect(seNomes(textoDaPagina())).toEqual([])
    // Os nomes dos sinais ficam em memória, na resposta da leitura, e não na tela.
    expect(JSON.stringify(tudoDoCache(cliente).map((consulta) => consulta.state.data))).toContain('Caio Sintético')
  })

  it('o painel pelo endereço lê o uso, mostra os nomes em ordem de nome e some com eles ao fechar: a consulta de uso sai do cache', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(BRUNO, 1), travou(ANA, 2)]) })
    const { cliente, localizacao } = montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    const uso = await within(aberto).findByRole('table', { name: 'Uso do Tutor por aluno' })
    // Em ordem de nome, e não pela ordem da API (Dani veio antes de Ana) nem pela recência.
    expect(within(uso).getAllByRole('row').map((linha) => linha.textContent)).toEqual([
      expect.stringContaining('Aluno'),
      expect.stringContaining('Ana Sintética'),
      expect.stringContaining('Dani Sintética'),
    ])
    const sinaisPorAluno = within(aberto).getByRole('table', { name: 'Sinais por aluno' })
    expect(within(sinaisPorAluno).getAllByRole('row').map((linha) => linha.textContent?.slice(0, 20))).toEqual([expect.stringContaining('Aluno'), expect.stringContaining('Ana'), expect.stringContaining('Bruno')])
    expect(aberto.textContent).toContain('12 de 60')
    expect(aberto.textContent).toContain('412 de 9000')
    expect(tudoDoCache(cliente).some((consulta) => consulta.queryKey[0] === USO_DO_TUTOR_QUERY_KEY[0])).toBe(true)
    expect(vezesQue(rede, '/v1/tutor/uso')).toBe(1)

    await usuario.click(within(aberto).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    // Fechar troca o endereço em vez de acrescentar um passo: o histórico fica do mesmo tamanho, sem o painel no último.
    expect(localizacao.history).toEqual([`/turmas/${TURMA}?aba=hoje`])
    expect(textoDaPagina()).not.toContain('Ana Sintética')
    await waitFor(() => expect(tudoDoCache(cliente).some((consulta) => consulta.queryKey[0] === USO_DO_TUTOR_QUERY_KEY[0])).toBe(false))
  })

  it('a linha do aluno diz "2 perguntas que o Tutor não respondeu hoje", neutra e à parte do "12 de 60", e a de quem tem zero não diz nada', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    const uso = await within(aberto).findByRole('table', { name: 'Uso do Tutor por aluno' })
    const linhaDaAna = within(uso).getByRole('row', { name: /Ana Sintética/ })
    const aviso = within(linhaDaAna).getByText('2 perguntas que o Tutor não respondeu hoje')
    const freio = within(linhaDaAna).getByText('12 de 60')
    // Outro elemento, e não parte do "12 de 60": o freio não conta a pergunta cortada, e a tela não as mistura.
    expect(aviso).not.toBe(freio)
    expect(freio.textContent).toBe('12 de 60')
    expect(aviso.contains(freio)).toBe(false)
    expect(freio.contains(aviso)).toBe(false)
    // Neutra: fala do Tutor, sem palavra de culpa, de alarme nem de nota.
    expect(aviso.textContent).not.toMatch(/falh|erro|problema|atenção|alerta|nota|desatent/i)
    // Quem tem zero (Dani): o "7 de 60" e nada mais; só a Ana tem o aviso na tabela.
    const linhaDaDani = within(uso).getByRole('row', { name: /Dani Sintética/ })
    const freioDaDani = within(linhaDaDani).getByText('7 de 60')
    // A célula da Dani tem só o freio: nada de elemento vazio onde a frase estaria.
    expect(freioDaDani.parentElement?.children).toHaveLength(1)
    expect(linhaDaDani.textContent).not.toMatch(/não respondeu/)
    expect(within(uso).getAllByText(/não respondeu hoje/)).toHaveLength(1)
  })

  it('uma pergunta sem resposta fica no singular, e com zero em todos a tabela não tem a frase', async () => {
    const rede = fakeNetwork()
    let semResposta = 1
    instalar(rede, { uso: () => ok({ ...USO, alunos: USO.alunos.map((aluno) => ({ ...aluno, semRespostaHoje: semResposta })) }) })
    const { cliente } = montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    const uso = await within(aberto).findByRole('table', { name: 'Uso do Tutor por aluno' })
    expect(within(uso).getAllByText('1 pergunta que o Tutor não respondeu hoje')).toHaveLength(2)
    expect(uso.textContent).not.toMatch(/1 perguntas/)
    semResposta = 0
    await act(async () => {
      await cliente.invalidateQueries({ queryKey: USO_DO_TUTOR_QUERY_KEY })
    })
    await waitFor(() => expect(within(aberto).queryAllByText(/não respondeu hoje/)).toHaveLength(0))
    // A leitura que traz o zero já chegou: a tabela segue lá, com o freio.
    expect(within(aberto).getByText('12 de 60')).toBeTruthy()
  })

  it('"Ver o uso do Tutor por aluno" abre o mesmo painel, também sem sinal de atenção', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    const { localizacao } = montar()
    await usuario.click(await screen.findByRole('button', { name: 'Ver o uso do Tutor por aluno' }))
    expect(localizacao.history).toEqual([`/turmas/${TURMA}?aba=hoje`, `/turmas/${TURMA}?aba=hoje&ver=tutor`])
    expect(await within(painel()).findByRole('table', { name: 'Uso do Tutor por aluno' })).toBeTruthy()
  })

  it('o uso que falha mostra o erro e o "Tentar de novo" dentro do painel, e o uso sem aluno diz que ninguém usou ainda', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let falhando = true
    instalar(rede, { uso: () => (falhando ? FALHA : ok({ ...USO, alunos: [] })) })
    montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    await within(aberto).findByRole('alert')
    falhando = false
    await usuario.click(within(aberto).getByRole('button', { name: 'Tentar de novo' }))
    expect(await within(aberto).findByText('Nenhum aluno desta turma usou o Tutor ainda')).toBeTruthy()
  })

  it('o painel aberto pelo endereço devolve o foco ao botão do painel ao fechar, e não ao corpo da página', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    await usuario.click(within(aberto).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ver o uso do Tutor por aluno' })))
  })

  it('o aviso "Ver quem" que sai da tela com o painel aberto, porque a releitura o resolveu, também devolve o foco ao botão do painel', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    let leituras = 0
    const rede = fakeNetwork()
    instalar(rede, { sinais: () => ((leituras += 1) === 1 ? sinais([atencao(CAIO, 1)]) : sinais([])) })
    montar()
    await usuario.click(await screen.findByRole('button', { name: 'Ver quem' }))
    const aberto = painel()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_500)
    })
    await waitFor(() => expect(aviso()).toBeNull())
    await usuario.click(within(aberto).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ver o uso do Tutor por aluno' })))
  })

  it('o foco volta ao botão que abriu o painel ("Ver quem"), quando foi ele que o abriu', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([atencao(CAIO, 1)]) })
    montar()
    const quem = await screen.findByRole('button', { name: 'Ver quem' })
    await usuario.click(quem)
    await usuario.click(within(painel()).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(document.activeElement).toBe(quem))
  })
})

describe('Hoje: nada abre a conversa de um aluno, nem mede tempo ou recência (D46, D69; regra 70, item 7)', () => {
  it('nenhuma linha, botão ou link do painel leva a conversa; sem tempo parado, "há X minutos" nem lista de quem não usou', async () => {
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(ANA, 1), pediu(BRUNO, 2), atencao(CAIO, 3)]) })
    montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    await within(aberto).findByRole('table', { name: 'Uso do Tutor por aluno' })
    expect(within(aberto).queryAllByRole('link')).toEqual([])
    expect(within(aberto).getAllByRole('button').map((botao) => botao.getAttribute('aria-label') ?? botao.textContent)).toEqual(['Fechar'])
    expect(document.querySelector('a[href*="conversa"], a[href*="aluno"]')).toBeNull()
    expect(document.body.textContent).not.toMatch(/há \d+ (min|hora|segundo)|ocios|não usou|não usaram|ranking|pódio/i)
  })

  it('a aba inteira não fala em nota, conceito, média nem pontuação, com dado em todos os blocos', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, { sinais: sinais([travou(ANA, 1), atencao(CAIO, 2)], [{ tipo: 'resposta_pronta', atividadeAplicadaId: ATIVIDADE, questao: 1, alunos: 2 }]), evolucao: ok(EVOLUCAO) })
    montar('aba=hoje&ver=tutor')
    const aberto = await screen.findByRole('dialog', { name: 'O que o Tutor viu' })
    await within(aberto).findByRole('table', { name: 'Uso do Tutor por aluno' })
    fireEvent.click(screen.getByText('O que o Tutor faz sozinho, e o que você vê aqui'))
    await usuario.click(within(aberto).getByRole('button', { name: 'Fechar' }))
    await screen.findByText('QUI.EM.04 · Usar a proporção da equação balanceada.')
    expect(document.body.textContent).not.toMatch(/\bnotas?\b|\bconceitos?\b|pontua|\bmédia\b|ranking/i)
  })
})

describe('Hoje: o acerto por habilidade é só de correção aprovada, em barra neutra e sem aluno (atencao-na-turma, 11.0; RF3, RF4)', () => {
  async function comEvolucao(evolucao: unknown): Promise<FakeNetwork> {
    const rede = fakeNetwork()
    instalar(rede, { evolucao: ok(evolucao) })
    montar()
    await screen.findByRole('region', { name: 'Acerto por habilidade' })
    await waitFor(() => expect(screen.queryByText('Carregando o desempenho da turma…')).toBeNull())
    return rede
  }

  it('Hoje não pede `/desempenho`, que traz nome: o acerto vem de `/evolucao`, lida uma vez, e nenhum aluno vai à aba', async () => {
    const rede = await comEvolucao(EVOLUCAO)
    expect(acerto().textContent).toContain('QUI.EM.04')
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(1)
    expect(vezesQue(rede, `/v1/turmas/${TURMA}/desempenho`)).toBe(0)
    expect(screen.queryByRole('table', { name: 'Acertos por aluno' })).toBeNull()
    expect(seNomes(textoDaPagina())).toEqual([])
  })

  it('com lote aprovado: uma barra por habilidade, com o número no texto, a contagem abaixo da metade e de onde ela vem', async () => {
    await comEvolucao(EVOLUCAO)
    const regiao = acerto()
    expect(regiao.textContent).toContain('QUI.EM.04 · Usar a proporção da equação balanceada.')
    expect(regiao.textContent).toContain('20 de 28')
    expect(regiao.textContent).toContain('15 de 28')
    expect(regiao.textContent).toContain('8 alunos abaixo da metade nesta habilidade')
    expect(regiao.textContent).toContain('Nenhum aluno abaixo da metade nesta habilidade')
    expect(regiao.textContent).toContain(
      'Só das correções que você já aprovou, nas suas disciplinas. Abaixo da metade: menos da metade das questões da habilidade, em ao menos 2 atividades e 4 questões dela. Atividade com menos de 3 alunos corrigidos não entra na soma.',
    )
    expect(regiao.querySelectorAll('svg rect')).toHaveLength(4)
    expect(regiao.textContent).not.toMatch(/Nenhuma atividade com|Aparecem até|0 alunos|Ainda não há correção aprovada/)
    // Neutra: nenhuma cor de alerta.
    expect(regiao.innerHTML).not.toMatch(/vermelh|erro|perigo/)
  })

  it('"Atividade a atividade" vem recolhido; aberto, mostra os pontos na ordem de data que a API manda, e o de menos de 3 corrigidos sem número', async () => {
    const usuario = userEvent.setup()
    await comEvolucao(EVOLUCAO)
    const resumo = within(acerto()).getAllByText('Atividade a atividade', { exact: false, selector: 'summary span' })[0] as HTMLElement
    expect(resumo.textContent).toBe('Atividade a atividade de QUI.EM.04')
    const recolhido = resumo.closest('details') as HTMLDetailsElement
    expect(recolhido.open).toBe(false)
    await usuario.click(resumo)
    expect(recolhido.open).toBe(true)
    expect(linhasDe('QUI.EM.04')).toEqual([`Zinco e ácido, ${diaDe('2026-10-05')}: 9\u00A0de\u00A014`, `Mol e massa, ${diaDe('2026-11-12')}: 11\u00A0de\u00A014`, `Balanceamento, ${diaDe('2026-11-20')}: Menos de 3 alunos corrigidos`])
    expect(linhasDe('QUI.EM.05')).toEqual([`Reagente em excesso, ${diaDe('2026-11-13')}: 15\u00A0de\u00A028`])
  })

  it.each([
    ['menos_de_3', 'Menos de 3 alunos abaixo da metade nesta habilidade'],
    [3, '3 alunos abaixo da metade nesta habilidade'],
  ] as const)('a contagem abaixo da metade %s é dita como "%s", sem número cru de 1 ou 2', async (contagem, frase) => {
    await comEvolucao(evolucaoCom({ ...NA_PROPORCAO, alunosAbaixoDaMetade: contagem }))
    expect(acerto().textContent).toContain(frase)
    expect(acerto().textContent).not.toMatch(/menos_de_3|\b[12] alunos? abaixo/)
    if (contagem === 3) expect(acerto().textContent).not.toContain('Menos de 3 alunos abaixo')
  })

  it('a habilidade sem atividade que entre na soma não desenha barra nem "0 de 0": diz isso e, ao lado, a contagem abaixo da metade', async () => {
    await comEvolucao(evolucaoCom({ habilidade: PROPORCAO, alunosCorrigidos: 0, alunosAbaixoDaMetade: 3, atividades: [atividadeDaEvolucao(6, 'Lista curta', '2026-11-20T15:00:00.000Z')] }))
    const regiao = acerto()
    expect(regiao.textContent).toContain('QUI.EM.04 · Usar a proporção da equação balanceada.')
    expect(regiao.textContent).toContain('Nenhuma atividade com 3 ou mais alunos corrigidos')
    expect(regiao.textContent).toContain('3 alunos abaixo da metade nesta habilidade')
    expect(regiao.querySelector('svg rect')).toBeNull()
    expect(regiao.textContent).not.toMatch(/0 de 0|undefined|NaN/)
    expect(linhasDe('QUI.EM.04')).toEqual([`Lista curta, ${diaDe('2026-11-20')}: Menos de 3 alunos corrigidos`])
  })

  it.each([
    ['sem os acertos', { total: 28 }],
    ['sem o total', { acertos: 20 }],
  ])('um número só (%s), que o contrato aceita, não vira barra nem número pela metade, na habilidade e na atividade', async (_qual, numeros) => {
    const { acertos: _a, total: _t, ...semNumeros } = NA_PROPORCAO
    await comEvolucao(evolucaoCom({ ...semNumeros, ...numeros, atividades: [{ ...atividadeDaEvolucao(7, 'Lista curta', '2026-11-20T15:00:00.000Z'), ...numeros }] }))
    expect(acerto().textContent).toContain('Nenhuma atividade com 3 ou mais alunos corrigidos')
    expect(acerto().querySelector('svg rect')).toBeNull()
    expect(linhasDe('QUI.EM.04')).toEqual([`Lista curta, ${diaDe('2026-11-20')}: Menos de 3 alunos corrigidos`])
    expect(acerto().textContent).not.toContain('undefined')
  })

  it('a habilidade que chega sem a contagem abaixo da metade não ganha a linha dela', async () => {
    const { alunosAbaixoDaMetade: _contagem, ...semContagem } = NA_PROPORCAO
    await comEvolucao(evolucaoCom(semContagem))
    expect(acerto().textContent).toContain('20 de 28')
    expect(acerto().textContent).not.toMatch(/alunos? abaixo da metade nesta|undefined/)
  })

  it('a questão sem habilidade (classificacao-bncc, 12.0) é uma barra com o rótulo "Sem habilidade", sem código, com a explicação uma vez só e sem contagem abaixo da metade', async () => {
    await comEvolucao(evolucaoCom(NA_PROPORCAO, SEM_HABILIDADE))
    const regiao = acerto()
    expect(regiao.textContent).toContain('3 de 6')
    expect(within(regiao).getByText('Sem habilidade', { exact: true })).toBeTruthy()
    expect(regiao.textContent?.match(/Esta questão não tem habilidade da BNCC associada\./gu)).toHaveLength(1)
    expect(regiao.textContent?.match(/abaixo da metade nesta habilidade/gu)).toHaveLength(1)
    expect(linhasDe('Sem habilidade')).toEqual([`Revisão geral, ${diaDe('2026-11-14')}: 3\u00A0de\u00A06`])
  })

  it('a linha sem habilidade sem atividade que entre na soma diz as duas coisas, sem barra', async () => {
    const { acertos: _a, total: _t, ...semNumeros } = SEM_HABILIDADE
    await comEvolucao(evolucaoCom(semNumeros))
    expect(acerto().textContent).toContain('Nenhuma atividade com 3 ou mais alunos corrigidos')
    expect(acerto().textContent).toContain('Esta questão não tem habilidade da BNCC associada.')
    expect(acerto().querySelector('svg rect')).toBeNull()
  })

  it('só de correção aprovada: com `lotesAprovados` zero não há barra, e o vazio diz o que falta', async () => {
    await comEvolucao(EVOLUCAO_VAZIA)
    const regiao = acerto()
    expect(regiao.textContent).toContain('Ainda não há correção aprovada nesta turma')
    expect(regiao.textContent).toContain('Correção que ainda espera você não entra na conta.')
    expect(regiao.textContent).not.toContain('Nenhum aluno que está na turma agora')
    expect(regiao.querySelector('svg rect')).toBeNull()
    expect(regiao.querySelector('details')).toBeNull()
    // Nem o cartão das habilidades, vazio.
    expect([...regiao.children].filter((filho) => filho.tagName === 'DIV' && filho.textContent === '')).toEqual([])
  })

  it('com lote aprovado só de quem já saiu da turma, a seção diz que ninguém de agora foi corrigido, e não fica em branco', async () => {
    await comEvolucao({ lotesAprovados: 2, porHabilidade: [], truncada: false })
    expect(acerto().textContent).toContain('Nenhum aluno que está na turma agora tem correção aprovada')
    expect(acerto().textContent).toContain('Ele aparece quando você aprovar uma correção com algum desses alunos.')
    expect(acerto().textContent).not.toContain('Ainda não há correção aprovada')
  })

  it('com habilidade na resposta, o aviso de que ninguém de agora foi corrigido não aparece', async () => {
    await comEvolucao(EVOLUCAO)
    expect(acerto().textContent).toContain('20 de 28')
    expect(acerto().textContent).not.toContain('Nenhum aluno que está na turma agora')
  })

  it('a resposta cortada pelo teto diz o que ficou de fora', async () => {
    await comEvolucao({ ...EVOLUCAO, truncada: true })
    expect(acerto().textContent).toContain('Aparecem até 60 habilidades e, em cada uma, as 200 atividades mais recentes. Há mais além destas.')
  })
})

describe('Hoje: quando a evolução é lida de novo (atencao-na-turma, 11.0)', () => {
  async function passar(ms: number): Promise<void> {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
    })
  }

  it('não há releitura sozinha: o tempo passar não relê, voltar à janela aos 45 s usa a leitura, e depois dos 60 s relê', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const rede = fakeNetwork()
    instalar(rede, { evolucao: ok(EVOLUCAO) })
    montar()
    await waitFor(() => expect(acerto().textContent).toContain('QUI.EM.04'))
    const voltarAJanela = async (): Promise<void> => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
      await passar(1_000)
    }
    await passar(45_000)
    await voltarAJanela()
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(1)
    // Aberta além dos 60 s, ela continua sem reler sozinha.
    await passar(120_000)
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(1)
    await voltarAJanela()
    await waitFor(() => expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(2))
  })

  it('com a aba fora da tela, a evolução e a chave com o id da turma saem da memória, e reaberta ela é lida de novo', async () => {
    const rede = fakeNetwork()
    instalar(rede, { evolucao: ok(EVOLUCAO) })
    const primeira = montar()
    await waitFor(() => expect(acerto().textContent).toContain('QUI.EM.04'))
    const daEvolucao = () => primeira.cliente.getQueryCache().findAll({ queryKey: [...DESEMPENHO_QUERY_KEY, 'evolucao'] })
    expect(daEvolucao()).toHaveLength(1)
    primeira.unmount()
    await waitFor(() => expect(daEvolucao()).toHaveLength(0))

    montar('aba=hoje', undefined, primeira.cliente)
    expect(screen.getByText('Carregando o desempenho da turma…')).toBeTruthy()
    await waitFor(() => expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(2))
  })

  it('o que a aprovação de um lote invalida relê a evolução aberta', async () => {
    const rede = fakeNetwork()
    let aprovado = false
    instalar(rede, { evolucao: () => ok(aprovado ? EVOLUCAO : EVOLUCAO_VAZIA) })
    const { cliente } = montar()
    expect(await screen.findByText('Ainda não há correção aprovada nesta turma')).toBeTruthy()
    aprovado = true
    await act(async () => {
      await cliente.invalidateQueries({ queryKey: DESEMPENHO_QUERY_KEY })
    })
    await waitFor(() => expect(acerto().textContent).toContain('QUI.EM.04'))
    expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(2)
  })

  it('outra turma no mesmo cliente não mostra a evolução da anterior: ela tem a leitura dela', async () => {
    const outra = id(101)
    const rede = fakeNetwork()
    instalar(rede, { evolucao: ok(EVOLUCAO) })
    rede.responderPor(`/v1/turmas/${outra}/evolucao`, () => new Promise<FakeResponse>(() => undefined))
    const primeira = montar()
    await waitFor(() => expect(acerto().textContent).toContain('QUI.EM.04'))
    primeira.unmount()
    // A segunda é montada já, sem espera, antes de o `gcTime: 0` limpar o cache: é o que faz a chave sem o `turmaId` aparecer. Um `waitFor` aqui deixaria o caso vazio.

    const localizacao = memoryLocation({ path: `/turmas/${outra}`, searchPath: 'aba=hoje' })
    render(
      <QueryClientProvider client={primeira.cliente}>
        <Router hook={localizacao.hook} searchHook={localizacao.searchHook}>
          <TurmaHoje turmaId={outra} aoPerderATurma={() => undefined} />
        </Router>
      </QueryClientProvider>,
    )
    expect(await screen.findByText('Carregando o desempenho da turma…')).toBeTruthy()
    expect(textoDaPagina()).not.toContain('QUI.EM.04')
    await waitFor(() => expect(vezesQue(rede, `/v1/turmas/${outra}/evolucao`)).toBe(1))
  })
})

describe('Hoje: "Ver a semana desta turma" leva à Semana filtrada (F2b, 8.0; RF4, T5)', () => {
  const DISCIPLINA_QUIMICA = { id: id(501), nome: 'Química' }
  const DISCIPLINA_FISICA = { id: id(502), nome: 'Física' }
  const vinculo = (n: number, estado: string, turma: { id: string; nome: string }, disciplina: { id: string; nome: string } | undefined) => ({
    id: id(600 + n),
    turma,
    estado,
    ...(disciplina === undefined ? {} : { disciplina }),
  })
  const DESTA = { id: TURMA, nome: '2ºB' }
  const OUTRA = { id: id(101), nome: '3ºA' }
  const links = () => screen.queryAllByRole('link', { name: /^Ver a semana desta turma/ })
  // Os blocos de Hoje que não têm nada dentro e não são a região do aviso (`aria-live`): a fileira dos links, sem link, seria um deles.
  const fileirasVazias = () => {
    const raiz = screen.getByRole('region', { name: 'Sinais da turma' }).parentElement
    return [...(raiz?.children ?? [])].filter((filho) => filho.tagName === 'DIV' && !filho.hasAttribute('aria-live') && filho.children.length === 0)
  }

  it('uma disciplina confirmada nesta turma: um link só, com o texto sem disciplina, para `?ver=semana&turma=<turmaId>.<disciplinaId>`', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: ok({ itens: [vinculo(1, 'confirmado', DESTA, DISCIPLINA_QUIMICA)] }) })
    montar()
    const link = await screen.findByRole('link', { name: 'Ver a semana desta turma' })
    expect(link.getAttribute('href')).toBe(`/turmas?ver=semana&turma=${TURMA}.${DISCIPLINA_QUIMICA.id}`)
    expect(links()).toHaveLength(1)
  })

  it('duas disciplinas confirmadas na turma: dois links, cada um com a disciplina no texto e o destino dela', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: ok({ itens: [vinculo(1, 'confirmado', DESTA, DISCIPLINA_QUIMICA), vinculo(2, 'confirmado', DESTA, DISCIPLINA_FISICA)] }) })
    montar()
    const quimica = await screen.findByRole('link', { name: 'Ver a semana desta turma · Química' })
    const fisica = screen.getByRole('link', { name: 'Ver a semana desta turma · Física' })
    expect(quimica.getAttribute('href')).toBe(`/turmas?ver=semana&turma=${TURMA}.${DISCIPLINA_QUIMICA.id}`)
    expect(fisica.getAttribute('href')).toBe(`/turmas?ver=semana&turma=${TURMA}.${DISCIPLINA_FISICA.id}`)
    expect(links()).toHaveLength(2)
  })

  it('o vínculo de outra turma, o pendente e o sem disciplina não geram link', async () => {
    const rede = fakeNetwork()
    instalar(rede, {
      vinculos: ok({
        itens: [
          vinculo(1, 'confirmado', DESTA, DISCIPLINA_QUIMICA),
          vinculo(2, 'confirmado', OUTRA, DISCIPLINA_FISICA),
          vinculo(3, 'pendente', DESTA, DISCIPLINA_FISICA),
          vinculo(4, 'confirmado', DESTA, undefined),
        ],
      }),
    })
    montar()
    await screen.findByRole('link', { name: 'Ver a semana desta turma' })
    expect(links().map((link) => link.getAttribute('href'))).toEqual([`/turmas?ver=semana&turma=${TURMA}.${DISCIPLINA_QUIMICA.id}`])
  })

  it('sem vínculo confirmado, ou com a leitura em erro, não há link, e o resto de Hoje continua', async () => {
    const semVinculo = fakeNetwork()
    instalar(semVinculo, { vinculos: ok({ itens: [vinculo(1, 'pendente', DESTA, DISCIPLINA_QUIMICA)] }) })
    const primeira = montar()
    await screen.findByRole('region', { name: 'Sinais da turma' })
    await waitFor(() => expect(semVinculo.chamadas.some((chamada) => semConsulta(chamada.caminho) === '/v1/meus-vinculos')).toBe(true))
    expect(links()).toHaveLength(0)
    // Sem link não sobra o espaço vazio da fileira.
    expect(fileirasVazias()).toHaveLength(0)
    primeira.unmount()

    const comErro = fakeNetwork()
    instalar(comErro, { vinculos: FALHA })
    montar()
    await screen.findByRole('region', { name: 'Sinais da turma' })
    await waitFor(() => expect(comErro.chamadas.some((chamada) => semConsulta(chamada.caminho) === '/v1/meus-vinculos')).toBe(true))
    expect(links()).toHaveLength(0)
    expect(fileirasVazias()).toHaveLength(0)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
