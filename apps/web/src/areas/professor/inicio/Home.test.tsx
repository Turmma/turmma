// @vitest-environment jsdom
import { MENSAGENS_DE_ERRO, buildTime, type ChaveDeFuncao } from '@educa/shared'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { PROFESSOR_ROUTES } from '../../../paths'
import { TEXTO_DA_SUSPENSAO } from '../comum/avisos'
import { CaixaDoAssistente } from '../assistente/CaixaDoAssistente'
import Home from './Home'
import { cartaoDaConversa, cicloDaConversa, CONTEXTO_ESCOLHIDO, CONVERSA_NOVA, FOCAR_A_CAIXA, recusadoJaMexido } from '../assistente/memoria-do-professor'
import type { TurmaDaProfessora } from '../comum/turmas-da-professora'

/**
 * O Início da professora (telas do professor, 3.0; RF7, RF8 e RF22): os quatro estados, a saudação pela hora, o Assistente
 * que se apresenta com a função e o selo "IA", os atalhos de ferramenta e o que a tela não lê mais (o que espera a
 * professora está no sino). A rede é falsa; o cliente de consultas, a memória da aba, o roteador e a tela são os de verdade.
 * O tamanho nas duas larguras, o recomeço pela pessoa seguinte e os eixos do axe são do e2e (`e2e/professor-inicio.spec.ts`).
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const QUIMICA = { id: id(500), nome: 'Química' }
const FISICA = { id: id(501), nome: 'Física' }
const TURMA_A = { id: id(101), nome: '1º A' }
const TURMA_B = { id: id(102), nome: '2º B' }
const VALOR_DA_TURMA_A = `${TURMA_A.id}:${QUIMICA.id}`
const VALOR_DA_TURMA_B = `${TURMA_B.id}:${FISICA.id}`

const vinculo = (n: number, turma: { id: string; nome: string }, disciplina: { id: string; nome: string }, estado = 'confirmado') => ({ id: id(400 + n), turma, disciplina, estado })
const DUAS_TURMAS: FakeResponse = { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA), vinculo(2, TURMA_B, FISICA)] } }
const UMA_TURMA: FakeResponse = { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA)] } }
const PROFESSORA: FakeResponse = {
  status: 200,
  corpo: { usuarioId: id(900), papel: 'professor', nome: 'Camila Souza', escola: { id: id(800), nome: 'Escola Sintética', slug: 'escola-sintetica' }, inatividadeMin: 30, introducaoVistaEm: '2026-02-01T10:00:00.000Z', acessos: [] },
}
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
const NAO_ENCONTRADO = erro(404, 'NAO_ENCONTRADO')
const timeSem = (...suspensas: ChaveDeFuncao[]): FakeResponse => ({ status: 200, corpo: buildTime(new Set(suspensas)) })

/** Uma entrega pendente de adaptação: o que o sino mostra e o Início não lê. */
const ENTREGA_PENDENTE = {
  id: id(600),
  tipo: 'versao_adaptada',
  funcao: 'adaptacao',
  estado: 'pendente',
  turmaId: TURMA_A.id,
  titulo: 'Atividade de estequiometria (versão adaptada)',
  artefatoId: id(700),
  atividadeAplicadaId: null,
  criadaEm: '2026-10-05T09:00:00.000Z',
  decididaEm: null,
  decididaPor: null,
  justificativa: null,
}

interface Quem {
  readonly vinculos?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  readonly time?: FakeResponse
}

function instalar(rede: FakeNetwork, quem: Quem = {}): void {
  rede.responderPor('/v1/eu', PROFESSORA)
  rede.responderPor('/v1/meus-vinculos', quem.vinculos ?? UMA_TURMA)
  rede.responderPor('/v1/time', quem.time ?? timeSem())
  // O que espera a professora é do sino. A resposta existe para o caso provar que a Home não a mostra, mesmo se a lesse.
  rede.responderPor('/v1/entregas', { status: 200, corpo: { itens: [ENTREGA_PENDENTE] } })
  // O pedido ao Assistente: a execução fica no ar, sem terminar.
  rede.responderPor('/v1/assistente/mensagens', { status: 202, corpo: { execucaoId: id(950), conversaId: id(960) } })
  rede.responderPor(/^\/v1\/execucoes\//, () => new Promise<FakeResponse>(() => undefined))
}

function montar() {
  const localizacao = memoryLocation({ path: PROFESSOR_ROUTES.novaConversa, record: true })
  renderScreen(
    <Router hook={localizacao.hook}>
      <Home />
    </Router>,
  )
  return localizacao
}

beforeEach(() => {
  // O `jsdom` não tem `matchMedia`: a caixa de pedido lê o ponteiro (dedo ou teclado) para decidir o que o Enter faz.
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
  cartaoDaConversa(CONVERSA_NOVA).guardar(undefined)
  CONTEXTO_ESCOLHIDO.guardar(undefined)
  cicloDaConversa(CONVERSA_NOVA).guardar(undefined)
  FOCAR_A_CAIXA.guardar(undefined)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const caixa = () => screen.findByRole('textbox', { name: 'Pedido ao Assistente de ensino' })
const atalhos = () => screen.getByRole('group', { name: 'Atalhos de ferramenta' })
const botoesDosAtalhos = () => within(atalhos()).getAllByRole('button') as HTMLButtonElement[]
const atalho = (nome: string) => within(atalhos()).getByRole('button', { name: nome }) as HTMLButtonElement
const chamadasA = (rede: FakeNetwork, caminho: string) => rede.chamadas.filter((chamada) => chamada.caminho.split('?')[0] === caminho)

describe('os quatro estados do Início', () => {
  it('carregando: as turmas ainda não vieram, e a tela diz que está carregando, sem caixa nem atalho', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, { vinculos: () => new Promise<FakeResponse>((resolver) => (liberar = resolver)) })
    montar()
    expect(await screen.findByText('Carregando as suas turmas…')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Atalhos de ferramenta' })).toBeNull()
    liberar(UMA_TURMA)
    expect(await caixa()).toBeTruthy()
    expect(screen.queryByText('Carregando as suas turmas…')).toBeNull()
  })

  it('erro: a mensagem do catálogo e "Tentar de novo", que lê de novo e traz a caixa', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, { vinculos: () => (++leituras === 1 ? NAO_ENCONTRADO : UMA_TURMA) })
    montar()
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain(MENSAGENS_DE_ERRO.NAO_ENCONTRADO)
    expect(alerta.textContent).not.toContain('NAO_ENCONTRADO')
    expect(screen.queryByRole('textbox')).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await caixa()).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(leituras).toBe(2)
  })

  it('sem turma confirmada: diz o que falta, sem caixa nem atalho, e "Ir para Turmas" leva a Turmas', async () => {
    const rede = fakeNetwork()
    // Pendente e contestada não contam: a API responderia como inexistente.
    instalar(rede, { vinculos: { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'pendente'), vinculo(2, TURMA_B, FISICA, 'contestado')] } } })
    const localizacao = montar()
    expect(await screen.findByText('Falta uma turma confirmada')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Atalhos de ferramenta' })).toBeNull()
    expect(screen.queryByText(/O Assistente é uma IA e pode errar/)).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ir para Turmas' }))
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.turmas)
  })

  it('o pedido de foco é desta chegada: sem turma confirmada, não sobra para a visita seguinte', async () => {
    FOCAR_A_CAIXA.guardar(true)
    instalar(fakeNetwork(), { vinculos: { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'pendente')] } } })
    montar()
    await screen.findByText('Falta uma turma confirmada')
    cleanup()
    instalar(fakeNetwork())
    montar()
    await caixa()
    expect(document.activeElement).toBe(document.body)
  })

  it('com dado: a caixa com a turma, os atalhos e o aviso de IA, sem link nenhum para a conversa; o título da tela é só para o leitor de tela', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: DUAS_TURMAS })
    montar()
    expect(await caixa()).toBeTruthy()
    const turma = screen.getByLabelText('Turma e disciplina') as HTMLSelectElement
    expect(turma.value).toBe(VALOR_DA_TURMA_A)
    expect([...turma.options].map((opcao) => opcao.textContent)).toEqual(['1º A · Química', '2º B · Física'])
    expect(screen.getByText('O que vamos preparar hoje?')).toBeTruthy()
    const aviso = screen.getByText(/O Assistente é uma IA e pode errar/)
    expect(aviso.textContent).toBe('O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar')
    // Sem link no aviso: o trecho em negrito é texto (o mockup o liga a Configurações, que não é desta tela).
    expect(aviso.querySelector('a, button')).toBeNull()
    // Quem abre o Início não é levada à caixa: o foco só vai quando uma conversa pede.
    expect(document.activeElement).toBe(document.body)
    // Sem pedido nem cartão não há o que retomar.
    expect(screen.queryByRole('link', { name: 'Voltar ao pedido' })).toBeNull()
    const titulo = screen.getByRole('heading', { level: 1, name: 'Início' })
    expect(titulo.className).toContain('sr-only')
    // O menu "Ferramenta" saiu da caixa: os atalhos tomaram o lugar dele.
    expect(screen.queryByRole('button', { name: 'Ferramenta' })).toBeNull()
  })
})

describe('a saudação e o Assistente que se apresenta', () => {
  it.each([
    [8, 'Bom dia, Camila.'],
    [14, 'Boa tarde, Camila.'],
    [20, 'Boa noite, Camila.'],
  ])('às %ih a saudação é "%s", com o primeiro nome e o ponto', async (hora, texto) => {
    // Só o relógio é falso, e num dia anterior ao de hoje: a sessão de teste vale 10 minutos a partir do relógio real, e um
    // dia depois dela a tela a veria vencida. Os temporizadores do cliente de consultas seguem reais.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 5, hora, 0, 0))
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    expect(await screen.findByText(texto)).toBeTruthy()
  })

  it('o Assistente de ensino aparece com a onça, o nome da função e o selo "IA" num bloco só, e a saudação fica fora dele', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    const saudacao = await screen.findByText(/^(Bom dia|Boa tarde|Boa noite), Camila\.$/)
    const assinaturas = document.querySelectorAll('[data-assinatura]')
    expect(assinaturas).toHaveLength(1)
    const assinatura = assinaturas[0] as HTMLElement
    expect(within(assinatura).getByText('Assistente de ensino')).toBeTruthy()
    expect(assinatura.querySelectorAll('[data-selo-ia]')).toHaveLength(1)
    expect(assinatura.querySelector('[data-agente="assistente_de_ensino"]')).not.toBeNull()
    // A saudação é o texto de um elemento só dela: `esperarNovaConversa` (e2e) a lê por texto exato.
    expect(saudacao.closest('[data-assinatura]')).toBeNull()
    expect(assinatura.contains(saudacao)).toBe(false)
  })

  it('sem o nome ainda lido, a saudação é só o cumprimento', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    rede.responderPor('/v1/eu', NAO_ENCONTRADO)
    montar()
    expect(await screen.findByText(/^(Bom dia|Boa tarde|Boa noite)\.$/)).toBeTruthy()
  })
})

describe('os atalhos de ferramenta', () => {
  it('um por ferramenta que existe, na ordem do catálogo, cada um com o ícone ilustrado, mais o link "Ferramentas"', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await caixa()
    expect(botoesDosAtalhos().map((botao) => botao.textContent)).toEqual(['Plano de aula', 'Adaptação', 'Atividade', 'Rubrica'])
    expect(botoesDosAtalhos().map((botao) => botao.querySelector('[data-icone-de-ferramenta]')?.getAttribute('data-icone-de-ferramenta'))).toEqual(['plano_de_aula', 'adaptacao', 'atividade_objetiva', 'rubrica'])
    for (const botao of botoesDosAtalhos()) {
      expect(botao.type).toBe('button')
      expect(botao.disabled).toBe(false)
    }
    const link = within(atalhos()).getByRole('link', { name: 'Ferramentas' })
    expect(link.getAttribute('href')).toBe(PROFESSOR_ROUTES.ferramentas)
  })

  it('a atividade e o plano abrem o cartão na conversa com a turma escolhida e, como tema, o que está na caixa', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: DUAS_TURMAS })
    const localizacao = montar()
    const usuario = userEvent.setup()
    await usuario.selectOptions(await screen.findByLabelText('Turma e disciplina'), VALOR_DA_TURMA_B)
    await usuario.type(await caixa(), 'Equilíbrio químico')
    await usuario.click(atalho('Atividade'))
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toEqual({ ferramenta: 'atividade_objetiva', iniciais: { turma: VALOR_DA_TURMA_B, tema: 'Equilíbrio químico' } })
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)

    await usuario.click(atalho('Plano de aula'))
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toEqual({ ferramenta: 'plano_de_aula', iniciais: { turma: VALOR_DA_TURMA_B, tema: 'Equilíbrio químico' } })
    // Atalho é a escolha da ferramenta: nenhum pedido sai para o Assistente.
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
  })

  it('a caixa vazia abre o cartão só com a turma, sem tema', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await caixa()
    await userEvent.setup().click(atalho('Plano de aula'))
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toEqual({ ferramenta: 'plano_de_aula', iniciais: { turma: VALOR_DA_TURMA_A } })
  })

  it('a Adaptação abre sem ler a caixa: o que foi escrito não chega a ela por caminho nenhum (D35)', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const localizacao = montar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'prova adaptada para um aluno com laudo')
    await usuario.click(atalho('Adaptação'))
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toEqual({ ferramenta: 'adaptacao', iniciais: {} })
    expect(JSON.stringify(cartaoDaConversa(CONVERSA_NOVA).read())).not.toContain('laudo')
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
  })

  it('RF3: a Rubrica abre só com a turma: o que está na caixa não vira enunciado, nem vai ao Assistente', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: DUAS_TURMAS })
    const localizacao = montar()
    const usuario = userEvent.setup()
    await usuario.selectOptions(await screen.findByLabelText('Turma e disciplina'), VALOR_DA_TURMA_B)
    await usuario.type(await caixa(), 'rubrica para a redação que colei aqui')
    await usuario.click(atalho('Rubrica'))
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toEqual({ ferramenta: 'rubrica', iniciais: { turma: VALOR_DA_TURMA_B } })
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(0)
  })

  it('o pedido escrito e enviado não abre cartão: vai ao Assistente, que pergunta antes (D18)', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: DUAS_TURMAS })
    const localizacao = montar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'Faça uma atividade sobre equilíbrio químico')
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(chamadasA(rede, '/v1/assistente/mensagens')).toHaveLength(1))
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toBeUndefined()
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.conversa)
    expect(((await caixa()) as HTMLTextAreaElement).value).toBe('')
  })

  it('"Voltar ao pedido" só com um pedido ou um cartão esperando em `/conversa`, e não com o de uma conversa que já nasceu', async () => {
    const pedido = { texto: 'o que é mol?', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id }
    const casos = [
      { rotulo: 'pedido recusado antes do 202', preparar: () => cicloDaConversa(CONVERSA_NOVA).guardar({ etapa: 'falhou', pedido, chaveEnvio: 'chave-1', erro: 'IA_INDISPONIVEL' }), tem: true },
      { rotulo: 'recusa por tamanho em que ela já mexeu', preparar: () => { cicloDaConversa(CONVERSA_NOVA).guardar({ etapa: 'falhou', pedido, chaveEnvio: 'chave-3', erro: 'MENSAGEM_LONGA_DEMAIS' }); recusadoJaMexido(CONVERSA_NOVA).guardar('chave-3') }, tem: false },
      { rotulo: 'recusa por tamanho depois da de outro envio, mexida', preparar: () => { cicloDaConversa(CONVERSA_NOVA).guardar({ etapa: 'falhou', pedido, chaveEnvio: 'chave-4', erro: 'MENSAGEM_LONGA_DEMAIS' }); recusadoJaMexido(CONVERSA_NOVA).guardar('chave-3') }, tem: true },
      { rotulo: 'cartão aberto', preparar: () => cartaoDaConversa(CONVERSA_NOVA).guardar({ ferramenta: 'rubrica', iniciais: {} }), tem: true },
      { rotulo: 'pedido de uma conversa nascida', preparar: () => cicloDaConversa(id(971)).guardar({ etapa: 'falhou', pedido, chaveEnvio: 'chave-2', erro: 'IA_INDISPONIVEL' }), tem: false },
    ]
    for (const { rotulo, preparar, tem } of casos) {
      const rede = fakeNetwork()
      instalar(rede)
      preparar()
      montar()
      await caixa()
      const link = screen.queryByRole('link', { name: 'Voltar ao pedido' })
      expect(link?.getAttribute('href') ?? undefined, rotulo).toBe(tem ? PROFESSOR_ROUTES.conversa : undefined)
      cleanup()
      cicloDaConversa(CONVERSA_NOVA).guardar(undefined)
      cartaoDaConversa(CONVERSA_NOVA).guardar(undefined)
      cicloDaConversa(id(971)).guardar(undefined)
      recusadoJaMexido(CONVERSA_NOVA).guardar(undefined)
    }
  })

  it('o pedido do Início vai sem `conversaId`, mesmo com o pedido de uma conversa anterior guardado: abre uma conversa nova (RF1)', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: DUAS_TURMAS })
    const corpos: Record<string, unknown>[] = []
    const daRede = globalThis.fetch
    vi.stubGlobal('fetch', (caminho: string, opcoes?: RequestInit) => {
      if (caminho === '/v1/assistente/mensagens') corpos.push(JSON.parse(String(opcoes?.body)) as Record<string, unknown>)
      return daRede(caminho, opcoes)
    })
    cicloDaConversa(id(971)).guardar({ etapa: 'falhou', pedido: { texto: 'pedido anterior', turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, conversaId: id(971) }, chaveEnvio: 'chave-1', erro: 'IA_INDISPONIVEL' })
    montar()
    const usuario = userEvent.setup()
    await usuario.type(await caixa(), 'o que é mol?')
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(corpos).toHaveLength(1))
    expect(corpos[0]).not.toHaveProperty('conversaId')
    expect(corpos[0]?.['texto']).toBe('o que é mol?')
  })
})

describe('o que espera a professora não está no Início', () => {
  it('com entrega pendente, a tela não tem "Esperando você" nem lê a lista de entregas', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await caixa()
    expect(document.querySelector('[data-esperando-voce]')).toBeNull()
    expect(screen.queryByText(/Esperando você/)).toBeNull()
    expect(screen.queryByText(/Há mais entregas/)).toBeNull()
    expect(screen.queryByText(ENTREGA_PENDENTE.titulo)).toBeNull()
    // A entrega é do sino: a Home nem a pergunta à API.
    expect(chamadasA(rede, '/v1/entregas')).toHaveLength(0)
  })
})

describe('a função suspensa pela escola', () => {
  it('a conversa e as ferramentas suspensas: o aviso de hoje, a caixa e os quatro atalhos desligados, e o link de Ferramentas segue', async () => {
    const rede = fakeNetwork()
    instalar(rede, { time: timeSem('conversa_e_ferramentas') })
    montar()
    const campo = (await caixa()) as HTMLTextAreaElement
    await waitFor(() => expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')).not.toBeNull())
    expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')?.textContent).toBe(TEXTO_DA_SUSPENSAO.conversa_e_ferramentas)
    expect(campo.disabled).toBe(true)
    expect(botoesDosAtalhos().map((botao) => botao.disabled)).toEqual([true, true, true, true])
    expect(within(atalhos()).getByRole('link', { name: 'Ferramentas' })).toBeTruthy()
    expect(document.querySelector('[data-funcao-suspensa="adaptacao"]')).toBeNull()
  })

  it('a conversa e a Adaptação suspensas juntas: os dois avisos e os quatro atalhos desligados', async () => {
    const rede = fakeNetwork()
    instalar(rede, { time: timeSem('conversa_e_ferramentas', 'adaptacao') })
    montar()
    const campo = (await caixa()) as HTMLTextAreaElement
    await waitFor(() => expect(document.querySelector('[data-funcao-suspensa="adaptacao"]')).not.toBeNull())
    expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')?.textContent).toBe(TEXTO_DA_SUSPENSAO.conversa_e_ferramentas)
    expect(document.querySelector('[data-funcao-suspensa="adaptacao"]')?.textContent).toBe(TEXTO_DA_SUSPENSAO.adaptacao)
    expect(campo.disabled).toBe(true)
    expect(botoesDosAtalhos().map((botao) => botao.disabled)).toEqual([true, true, true, true])
  })

  it('só a Adaptação suspensa: o atalho dela desliga e o aviso explica; a caixa e os outros atalhos seguem', async () => {
    const rede = fakeNetwork()
    instalar(rede, { time: timeSem('adaptacao') })
    montar()
    const campo = (await caixa()) as HTMLTextAreaElement
    await waitFor(() => expect(document.querySelector('[data-funcao-suspensa="adaptacao"]')).not.toBeNull())
    expect(document.querySelector('[data-funcao-suspensa="adaptacao"]')?.textContent).toBe(TEXTO_DA_SUSPENSAO.adaptacao)
    expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')).toBeNull()
    expect(campo.disabled).toBe(false)
    expect(botoesDosAtalhos().map((botao) => [botao.textContent, botao.disabled])).toEqual([
      ['Plano de aula', false],
      ['Adaptação', true],
      ['Atividade', false],
      ['Rubrica', false],
    ])
    // O desligado não aciona: nada abre.
    await userEvent.setup().click(atalho('Adaptação'))
    expect(cartaoDaConversa(CONVERSA_NOVA).read()).toBeUndefined()
  })
})

describe('a mesma caixa na conversa, sem `semMenu`', () => {
  it('mantém o menu "Ferramenta" à esquerda e não desenha atalho nenhum: os atalhos são do Início', () => {
    const turma: TurmaDaProfessora = { valor: VALOR_DA_TURMA_A, turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, turmaNome: TURMA_A.nome, rotulo: '1º A · Química' }
    renderScreen(
      <Router hook={memoryLocation({ path: PROFESSOR_ROUTES.conversa }).hook}>
        <CaixaDoAssistente turmas={[turma]} turma={turma} conversa={CONVERSA_NOVA} start={() => true} respondendo={false} desligada={false} />
      </Router>,
    )
    expect(screen.getByRole('button', { name: 'Ferramenta' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Atalhos de ferramenta' })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Pedido ao Assistente de ensino' })).toBeTruthy()
  })
})
