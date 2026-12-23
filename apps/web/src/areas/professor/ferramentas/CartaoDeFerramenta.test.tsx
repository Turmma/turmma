// @vitest-environment jsdom
import { FERRAMENTAS, MENSAGENS_DE_ERRO, TAMANHO_MAXIMO_DO_TEMA, buildTime, type ChaveDeFuncao } from '@educa/shared'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, type Mock } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { PROFESSOR_ROUTES } from '../../../paths'
import { CartaoDeFerramenta } from './CartaoDeFerramenta'
import { TEXTO_DA_SUSPENSAO } from '../comum/avisos'
import type { IniciaisDaFerramenta } from './ferramentas'
import { geracaoDaFerramenta } from '../assistente/memoria-do-professor'

/**
 * O cartão da ferramenta (telas do professor, 4.0; RF8 e RF9): o motor de sempre, com o ícone ilustrado de 32 px antes do
 * nome quando é o cartão da conversa (`comIcone`), e nada mais mudado. Os quatro estados do cartão, o ícone nos dois
 * estados do motor (formulário e pedido recolhido) e a Adaptação sem campo de texto. A rede é falsa; o cliente de consultas,
 * a memória da aba, o roteador e a tela são os de verdade. O cartão dentro da conversa, a pergunta que o abre e o foco são
 * de `Conversa.test.tsx`; o fluxo inteiro, de `e2e/professor-conversa.spec.ts`.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const QUIMICA = { id: id(500), nome: 'Química' }
const TURMA_A = { id: id(101), nome: '1º A' }
const VALOR_DA_TURMA_A = `${TURMA_A.id}:${QUIMICA.id}`
const VINCULO: FakeResponse = { status: 200, corpo: { itens: [{ id: id(401), turma: TURMA_A, disciplina: QUIMICA, estado: 'confirmado' }] } }
const SEM_VINCULO: FakeResponse = { status: 200, corpo: { itens: [] } }
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
const timeSem = (...suspensas: ChaveDeFuncao[]): FakeResponse => ({ status: 200, corpo: buildTime(new Set(suspensas)) })

/** Uma atividade objetiva já gerada: o que a Adaptação precisa ter para abrir o formulário. */
const ATIVIDADE = {
  id: id(700),
  tipo: 'atividade_objetiva',
  titulo: 'Atividade de estequiometria',
  turmaId: TURMA_A.id,
  disciplinaId: QUIMICA.id,
  origemId: null,
  adaptacao: null,
  entrega: null,
  criadoEm: '2026-10-05T13:00:00.000Z',
}

interface Quem {
  readonly vinculos?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  readonly time?: FakeResponse
  readonly artefatos?: FakeResponse
  /** A resposta da consulta da execução; sem ela, a execução fica no ar. */
  readonly execucao?: FakeResponse
}

function instalar(rede: FakeNetwork, quem: Quem = {}): void {
  rede.responderPor('/v1/meus-vinculos', quem.vinculos ?? VINCULO)
  rede.responderPor('/v1/time', quem.time ?? timeSem())
  rede.responderPor('/v1/artefatos', quem.artefatos ?? { status: 200, corpo: { itens: [ATIVIDADE] } })
  // O pedido de geração: a execução fica no ar, sem terminar.
  rede.responderPor('/v1/ferramentas/atividade_objetiva/gerar', { status: 202, corpo: { execucaoId: id(950) } })
  rede.responderPor(/^\/v1\/execucoes\//, quem.execucao ?? (() => new Promise<FakeResponse>(() => undefined)))
}

const INICIAIS: IniciaisDaFerramenta = { turma: VALOR_DA_TURMA_A, tema: 'Estequiometria' }

function montar(ferramenta: 'atividade_objetiva' | 'plano_de_aula' | 'adaptacao', props: { comIcone?: boolean; iniciais?: IniciaisDaFerramenta } = {}) {
  const localizacao = memoryLocation({ path: PROFESSOR_ROUTES.conversa, record: true })
  renderScreen(
    <Router hook={localizacao.hook}>
      <CartaoDeFerramenta ferramenta={ferramenta} nivel={2} {...(props.iniciais === undefined ? {} : { iniciais: props.iniciais })} {...(props.comIcone === undefined ? {} : { comIcone: props.comIcone })} />
    </Router>,
  )
  return localizacao
}

beforeEach(() => {
  for (const ferramenta of FERRAMENTAS) geracaoDaFerramenta(ferramenta).guardar(undefined)
})

afterEach(() => {
  cleanup()
})

const cartao = (ferramenta: string) => document.querySelector(`[data-cartao-de-ferramenta="${ferramenta}"]`) as HTMLElement
const iconesDe = (dentro: ParentNode) => Array.from(dentro.querySelectorAll('[data-icone-de-ferramenta]'))

describe('os estados do cartão', () => {
  it('carregando: as turmas ainda não vieram, e o cartão diz que está carregando, sem formulário', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, { vinculos: () => new Promise<FakeResponse>((resolver) => (liberar = resolver)) })
    montar('atividade_objetiva', { comIcone: true, iniciais: INICIAIS })
    expect(await screen.findByText('Carregando a ferramenta…')).toBeTruthy()
    expect(document.querySelector('[data-cartao-de-ferramenta]')).toBeNull()
    expect(iconesDe(document.body)).toHaveLength(0)
    liberar(VINCULO)
    expect(await screen.findByRole('heading', { level: 2, name: 'Atividade' })).toBeTruthy()
    expect(screen.queryByText('Carregando a ferramenta…')).toBeNull()
  })

  it('erro: a mensagem do catálogo, sem o código, e "Tentar de novo" lê de novo e traz o formulário', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, { vinculos: () => (++leituras === 1 ? erro(404, 'NAO_ENCONTRADO') : VINCULO) })
    montar('atividade_objetiva', { comIcone: true, iniciais: INICIAIS })
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain(MENSAGENS_DE_ERRO.NAO_ENCONTRADO)
    expect(alerta.textContent).not.toContain('NAO_ENCONTRADO')
    expect(document.querySelector('[data-cartao-de-ferramenta]')).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Atividade' })).toBeTruthy()
    expect(leituras).toBe(2)
  })

  it('vazio: sem turma confirmada diz o que falta, sem formulário nem ícone, e "Ir para Turmas" leva a Turmas', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: SEM_VINCULO })
    const localizacao = montar('atividade_objetiva', { comIcone: true })
    expect(await screen.findByText('Falta uma turma confirmada')).toBeTruthy()
    expect(document.querySelector('[data-cartao-de-ferramenta]')).toBeNull()
    expect(iconesDe(document.body)).toHaveLength(0)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ir para Turmas' }))
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.turmas)
  })

  it('vazio: a Adaptação sem atividade gerada diz o que fazer, e o botão leva à Atividade', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefatos: { status: 200, corpo: { itens: [] } } })
    const localizacao = montar('adaptacao', { comIcone: true })
    expect(await screen.findByText('Ainda não há atividade para adaptar')).toBeTruthy()
    expect(iconesDe(document.body)).toHaveLength(0)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Gerar uma atividade' }))
    expect(localizacao.history.at(-1)).toBe('/ferramentas/atividade_objetiva')
  })

  it('função suspensa pela escola: o aviso que explica, sem formulário e sem ícone', async () => {
    const rede = fakeNetwork()
    instalar(rede, { time: timeSem('conversa_e_ferramentas') })
    montar('atividade_objetiva', { comIcone: true, iniciais: INICIAIS })
    await waitFor(() => expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')).not.toBeNull())
    expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')?.textContent).toBe(TEXTO_DA_SUSPENSAO.conversa_e_ferramentas)
    expect(document.querySelector('[data-cartao-de-ferramenta]')).toBeNull()
    expect(iconesDe(document.body)).toHaveLength(0)
  })
})

describe('o ícone e o nome no cabeçalho do cartão da conversa', () => {
  it.each([
    ['atividade_objetiva', 'Atividade'],
    ['plano_de_aula', 'Plano de aula'],
    ['adaptacao', 'Adaptação'],
  ] as const)('%s: o título é o nome da ferramenta, com o ícone ilustrado dela de 32 px dentro dele, só para os olhos', async (ferramenta, nome) => {
    const rede = fakeNetwork()
    instalar(rede)
    montar(ferramenta, { comIcone: true, ...(ferramenta === 'adaptacao' ? {} : { iniciais: INICIAIS }) })
    const titulo = await screen.findByRole('heading', { level: 2, name: nome })
    const icones = iconesDe(titulo)
    expect(icones).toHaveLength(1)
    const icone = icones[0] as SVGElement
    expect(icone.getAttribute('data-icone-de-ferramenta')).toBe(ferramenta)
    expect(icone.getAttribute('width')).toBe('32')
    expect(icone.getAttribute('height')).toBe('32')
    expect(icone.getAttribute('aria-hidden')).toBe('true')
    // O nome está escrito uma vez só: o ícone não repete o nome para o leitor de tela.
    expect(titulo.textContent).toBe(nome)
    expect(screen.getAllByText(nome, { selector: 'h2' })).toHaveLength(1)
    // O ícone está no cartão da própria ferramenta, e em nenhum outro lugar da tela.
    expect(iconesDe(cartao(ferramenta))).toHaveLength(1)
    expect(iconesDe(document.body)).toHaveLength(1)
  })

  it('o formulário de Ferramentas, que não pede o ícone, fica sem ele: o nome já é o título da página', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('atividade_objetiva', { iniciais: INICIAIS })
    const titulo = await screen.findByRole('heading', { level: 2, name: 'Atividade' })
    expect(iconesDe(titulo)).toHaveLength(0)
    expect(iconesDe(document.body)).toHaveLength(0)
  })

  it('gerando: o pedido recolhido continua com o ícone e o nome, e o resumo do que foi pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('atividade_objetiva', { comIcone: true, iniciais: INICIAIS })
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(document.querySelector('[data-motor="gerando"]')).not.toBeNull())
    const recolhido = document.querySelector('[data-motor="gerando"]') as HTMLElement
    const icones = iconesDe(recolhido)
    expect(icones).toHaveLength(1)
    expect((icones[0] as SVGElement).getAttribute('data-icone-de-ferramenta')).toBe('atividade_objetiva')
    expect(icones[0]?.getAttribute('width')).toBe('32')
    expect(within(recolhido).getByText('Atividade')).toBeTruthy()
    expect(recolhido.textContent).toContain('Estequiometria')
    // A geração saiu uma vez, para a ferramenta do cartão.
    expect(rede.chamadas.filter((chamada) => chamada.caminho === '/v1/ferramentas/atividade_objetiva/gerar')).toHaveLength(1)
  })
})

describe('a Adaptação não tem onde receber texto (D35, D67)', () => {
  it('o cartão da Adaptação abre só com a atividade e os tipos de adaptação, sem campo de texto nem tema', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('adaptacao', { comIcone: true })
    expect(await screen.findByRole('heading', { level: 2, name: 'Adaptação' })).toBeTruthy()
    expect(within(cartao('adaptacao')).queryAllByRole('textbox')).toHaveLength(0)
    expect(screen.queryByLabelText('Tema')).toBeNull()
    // O que o cartão pede é o que a Adaptação precisa: a atividade de origem e os tipos de adaptação.
    expect(within(cartao('adaptacao')).getByLabelText(/Atividade/)).toBeTruthy()
    expect(within(cartao('adaptacao')).getAllByRole('checkbox').length).toBeGreaterThan(0)
  })
})

describe('a Adaptação de uma atividade cujo material saiu de uso', () => {
  const TEXTO_DA_PROFESSORA = 'O material que esta atividade cita saiu de uso. Gere a atividade de novo para poder adaptá-la.'

  async function falhaDoPedido(): Promise<Element> {
    await waitFor(() => expect(document.querySelector('[data-falha-do-pedido]')).not.toBeNull())
    return document.querySelector('[data-falha-do-pedido]') as Element
  }

  async function pedirAdaptacao(): Promise<void> {
    const usuario = userEvent.setup()
    montar('adaptacao', { comIcone: true })
    await screen.findByRole('heading', { level: 2, name: 'Adaptação' })
    await usuario.selectOptions(within(cartao('adaptacao')).getByLabelText(/Atividade de origem/), ATIVIDADE.id)
    await usuario.click(within(cartao('adaptacao')).getByRole('checkbox', { name: 'Fonte ampliada' }))
    await usuario.click(within(cartao('adaptacao')).getByRole('button', { name: 'Gerar versão adaptada' }))
  }

  it.each(['LICENCA_VENCIDA', 'EDICAO_SUBSTITUIDA'])('%s na recusa do pedido: o texto para a professora, sem Licenças, sem Tentar de novo e sem o código', async (codigo) => {
    const rede = fakeNetwork()
    instalar(rede)
    rede.responderPor(`/v1/artefatos/${ATIVIDADE.id}/adaptar`, erro(422, codigo))
    await pedirAdaptacao()
    const alerta = await falhaDoPedido()
    expect(alerta.textContent).toBe(TEXTO_DA_PROFESSORA)
    expect(alerta.textContent).not.toMatch(/Licenças|vigência/i)
    expect(alerta.textContent).not.toContain(codigo)
    expect(screen.queryByRole('button', { name: /Tentar de novo|Pedir de novo/ })).toBeNull()
  })

  it.each(['LICENCA_VENCIDA', 'EDICAO_SUBSTITUIDA'])('%s que aparece na execução, depois do 202, quando o material saiu de uso no meio: o mesmo texto', async (codigo) => {
    const rede = fakeNetwork()
    instalar(rede, { execucao: { status: 200, corpo: { id: id(951), tarefa: 'adaptar_atividade', estado: 'falhou', resultado: null, erro: codigo } } })
    rede.responderPor(`/v1/artefatos/${ATIVIDADE.id}/adaptar`, { status: 202, corpo: { execucaoId: id(951) } })
    await pedirAdaptacao()
    const alerta = await falhaDoPedido()
    expect(alerta.textContent).toBe(TEXTO_DA_PROFESSORA)
    expect(screen.queryByRole('button', { name: /Tentar de novo|Pedir de novo/ })).toBeNull()
  })
})

describe('a Atividade pede discursivas (assistente-e-papel-na-discursiva, 9.0; RF2)', () => {
  const corposDaAtividade = (): Record<string, unknown>[] =>
    (fetch as unknown as Mock<(caminho: string, opcoes?: RequestInit) => Promise<Response>>).mock.calls
      .filter(([caminho]) => caminho === '/v1/ferramentas/atividade_objetiva/gerar')
      .map(([, opcoes]) => JSON.parse(String(opcoes?.body)) as Record<string, unknown>)

  it('"Discursivas" fica ao lado de "Questões", diz o peso, recusa o que passa do limite e, cabendo, vai no pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('atividade_objetiva', { iniciais: INICIAIS })
    const usuario = userEvent.setup()
    const discursivas = await screen.findByLabelText(/^Discursivas/)
    const questoes = screen.getByLabelText(/^Questões/)
    const linha = document.querySelector('[data-campos-na-linha]') as HTMLElement
    expect(linha.contains(questoes) && linha.contains(discursivas)).toBe(true)
    expect(linha.contains(screen.getByLabelText(/^Tema/))).toBe(false)
    expect(linha.textContent).toContain('De 0 a 3. Cada uma conta por 5 objetivas.')
    const tema = screen.getByLabelText(/^Tema/) as HTMLInputElement
    expect(tema.value).toBe('Estequiometria')
    expect(tema.placeholder).toContain('reagente limitante')
    expect(tema.getAttribute('maxlength')).toBe(String(TAMANHO_MAXIMO_DO_TEMA))
    expect(document.body.textContent).toContain('Não escreva nome nem condição de aluno.')
    expect((screen.getByLabelText(/Turma e disciplina/) as HTMLSelectElement).value).toBe(VALOR_DA_TURMA_A)

    await usuario.clear(questoes)
    await usuario.type(questoes, '6')
    await usuario.clear(discursivas)
    await usuario.type(discursivas, '3')
    await usuario.click(screen.getByRole('button', { name: 'Gerar atividade' }))
    expect(screen.getByRole('alert').textContent).toBe('Com 3 discursivas, até 5 objetivas. Diminua as questões ou as discursivas.')
    expect(corposDaAtividade()).toHaveLength(0)

    await usuario.clear(questoes)
    await usuario.type(questoes, '5')
    await usuario.click(screen.getByRole('button', { name: 'Gerar atividade' }))
    await waitFor(() => expect(corposDaAtividade()).toHaveLength(1))
    expect(corposDaAtividade()[0]).toMatchObject({ quantidade: 5, discursivas: 3 })
  })
})
