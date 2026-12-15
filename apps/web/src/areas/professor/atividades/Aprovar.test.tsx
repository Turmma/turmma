// @vitest-environment jsdom
import { buildTime, type ChaveDeFuncao } from '@educa/shared'
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RETRY_DELAY_MS } from '../../../api/query-client'
import { buttonVariants } from '../../../components/ui/button-variants'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import Aprovar from './Aprovar'
import { AUTOR_QUE_SAIU } from '../artefatos/entregas'

/**
 * "Revisar a correção" na pele nova (telas do professor, 14.0; RF20, RF21): os estados, o botão oficial que só a API liga, a abertura
 * do destaque que registra uma vez, as abas e o painel no endereço. A rede é falsa e responde **por caminho**; a tela, o cliente de
 * consultas e o `wouter` são os da aba (a localização é a de memória, que guarda o histórico). O fluxo da aprovação, do registro e
 * do recomeço é do e2e (`e2e/professor-aprovar.spec.ts`).
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const ATIVIDADE = id(1)
const ENTREGA = id(2)
const ANA = id(11)
const BRUNO = id(12)
const HABILIDADE = { codigo: 'QUI.EM.04', descricao: 'Usar a proporção da equação balanceada.' }
const ABERTO_EM = '2026-10-05T13:38:00.000Z'

/** O lote como a API o devolve: dois destaques (Ana em branco, Bruno fora do histórico) e três outras correções, fora da ordem de nome. */
function lote(mudanca: Partial<{ abertos: readonly string[]; podeAprovar: boolean; estado: 'pendente' | 'aprovada'; saidas: Readonly<Record<string, number>> }> = {}) {
  const { abertos = [], podeAprovar = false, estado = 'pendente', saidas } = mudanca
  const abertoEm = (alunoId: string) => (abertos.includes(alunoId) ? ABERTO_EM : null)
  // O lote da avaliativa traz `saidasDaAba` de todo aluno (0 para quem não saiu); o da atividade sem prova não traz o campo.
  const comSaidas = <A extends { readonly alunoId: string }>(aluno: A) => (saidas === undefined ? aluno : { ...aluno, saidasDaAba: saidas[aluno.alunoId] ?? 0 })
  const doLote = {
    atividadeAplicadaId: ATIVIDADE,
    titulo: 'Atividade de estequiometria',
    entrega: { id: ENTREGA, estado },
    resumo: {
      alunosDaTurma: 30,
      corrigidos: 28,
      questoes: 2,
      mediaDeAcertos: 1.25,
      distribuicao: [{ de: 0, ate: 2, alunos: 28 }],
      porHabilidade: [{ habilidade: HABILIDADE, acertos: 20, total: 28 }],
      porQuestao: [{ numero: 1, habilidade: HABILIDADE, gabarito: 1, acertos: 20, porAlternativa: [3, 20, 2, 2], emBranco: 1 }],
    },
    destaques: [
      { alunoId: ANA, nome: 'Ana Sintética', acertos: 0, total: 2, emBranco: 2, motivos: ['em_branco'], abertoEm: abertoEm(ANA) },
      { alunoId: BRUNO, nome: 'Bruno Sintético', acertos: 0, total: 2, emBranco: 0, motivos: ['fora_do_historico'], abertoEm: abertoEm(BRUNO) },
    ],
    outras: [
      { alunoId: id(21), nome: 'Clara Sintética', acertos: 1, total: 2, emBranco: 0 },
      { alunoId: id(22), nome: 'Dora Sintética', acertos: 2, total: 2, emBranco: 0 },
      { alunoId: id(23), nome: 'Caio Sintético', acertos: 0, total: 2, emBranco: 0 },
    ],
    destaquesAbertos: abertos.length,
    podeAprovar,
    validacao: null,
  }
  return { ...doLote, destaques: doLote.destaques.map(comSaidas), outras: doLote.outras.map(comSaidas) }
}

const abertura = (alunoId: string, nome: string) => ({
  destaque: { alunoId, nome, acertos: 0, total: 2, emBranco: 2, motivos: ['em_branco'], abertoEm: ABERTO_EM },
  respostas: [
    { questao: 1, alternativa: null, gabarito: 1, correta: false },
    { questao: 2, alternativa: 2, gabarito: 2, correta: true },
  ],
  historico: [{ titulo: 'Atividade de balanceamento', acertos: 4, total: 5 }],
})

const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })
const caminhoDaAbertura = (alunoId: string) => `/v1/atividades-aplicadas/${ATIVIDADE}/correcao/destaques/${alunoId}/abrir`

type Resposta = FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
const timeCom = (...suspensas: ChaveDeFuncao[]): FakeResponse => ok(buildTime(new Set(suspensas)))

function instalar(rede: FakeNetwork, doLote: Resposta = () => ok(lote()), aberturas: Partial<Record<string, Resposta>> = {}, doTime: Resposta = () => timeCom()): void {
  rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/correcao`, doLote)
  rede.responderPor('/v1/entregas', ok({ itens: [] }))
  rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/contestacoes`, ok({ atividadeAplicadaId: ATIVIDADE, contestacoes: [] }))
  rede.responderPor('/v1/meus-vinculos', ok({ itens: [] }))
  rede.responderPor('/v1/time', doTime)
  rede.responderPor(caminhoDaAbertura(ANA), aberturas[ANA] ?? (() => ok(abertura(ANA, 'Ana Sintética'))))
  rede.responderPor(caminhoDaAbertura(BRUNO), aberturas[BRUNO] ?? (() => ok(abertura(BRUNO, 'Bruno Sintético'))))
}

const aberturasPedidas = (rede: FakeNetwork) => rede.chamadas.filter((chamada) => chamada.metodo === 'POST' && chamada.caminho.endsWith('/abrir')).map((chamada) => chamada.caminho)

function montar(busca = '', { estrito = false }: { estrito?: boolean } = {}) {
  const localizacao = memoryLocation({ path: `/aprovar/${ATIVIDADE}`, searchPath: busca, record: true })
  const tela = (
    <Router hook={localizacao.hook}>
      <Aprovar atividadeAplicadaId={ATIVIDADE} />
    </Router>
  )
  renderScreen(estrito ? <StrictMode>{tela}</StrictMode> : tela)
  return localizacao
}

const barra = () => screen.getByRole('group', { name: 'Aprovação do lote' })
const botaoDeAprovar = () => within(barra()).getByRole('button', { name: 'Aprovar 28 correções' })
const painel = () => screen.queryByRole('dialog', { name: /^Correção de / })

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  // A tabela é tabela a partir de 768 px (`useMediaQuery`): o `jsdom` não tem `matchMedia`, e a janela do teste é a larga.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
  // A barra presa mede a si mesma para reservar o lugar do foco: o `jsdom` não tem `ResizeObserver`.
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

/** A mesma expressão de `e2e/support/professor/scenario.ts` (`VOCABULARIO_DE_NOTA`), copiada: a unidade não importa do e2e. */
const VOCABULARIO_DE_NOTA = /\bnotas?\b|\bconceitos?\b|pontuaç/i

describe('Revisar a correção: as questões discursivas (discursiva-e-redacao, 13.0)', () => {
  it('cada discursiva tem a linha dela, com quantas faltam e o "Corrigir" que leva à correção dela', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok({ ...lote(), discursivasPendentes: { '5': 0, '4': 3 } }))
    montar()
    const secao = await screen.findByRole('region', { name: 'Questões discursivas' })
    const linhas = within(secao).getAllByRole('listitem')
    expect(linhas.map((linha) => linha.textContent)).toEqual(['Questão 4 · Faltam 3 respostasCorrigir', 'Questão 5 · Todas corrigidasCorrigir'])
    expect(within(linhas[0] as HTMLElement).getByRole('link', { name: 'Corrigir a questão 4' }).getAttribute('href')).toBe(`/corrigir/${ATIVIDADE}/4`)
    expect(within(linhas[1] as HTMLElement).getByRole('link', { name: 'Corrigir a questão 5' }).getAttribute('href')).toBe(`/corrigir/${ATIVIDADE}/5`)
    expect(secao.textContent).toContain('A correção delas é sua, resposta por resposta. O Assistente não corrige nem sugere nível.')
  })

  it('a atividade só de objetivas não tem a seção', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(screen.queryByRole('region', { name: 'Questões discursivas' })).toBeNull()
  })
})

describe('Revisar a correção: os estados', () => {
  it('carregando, com o título e o caminho de volta; depois, com dado', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const leitura = rede.segurar()
    montar()
    expect(screen.getByRole('heading', { level: 1, name: 'Revisar a correção' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voltar para a turma' })).toBeTruthy()
    expect(await screen.findByText('Carregando a correção…')).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Aprovação do lote' })).toBeNull()
    await act(async () => leitura.liberar(ok(lote())))
    expect(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).toBeTruthy()
    expect(screen.queryByText('Carregando a correção…')).toBeNull()
  })

  it('erro: a mensagem do catálogo e "Tentar de novo", que lê de novo e mostra a correção', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let falha = true
    // Limite excedido não é repetido sozinho (`shouldRetry`): o erro chega na hora, sem esperar a nova tentativa.
    instalar(rede, () => (falha ? erro(429, 'LIMITE_EXCEDIDO') : ok(lote())))
    montar()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Aprovação do lote' })).toBeNull()
    falha = false
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('erro 500: depois da nova tentativa automática, a mensagem e "Tentar de novo", e não fica em "Carregando…"', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const usuario = userEvent.setup({ advanceTimers: (ms) => void vi.advanceTimersByTime(ms) })
      const rede = fakeNetwork()
      let falha = true
      // `ERRO_INTERNO` é repetido uma vez, um segundo depois (`shouldRetry`): só então a tela mostra o erro.
      instalar(rede, () => (falha ? erro(500, 'ERRO_INTERNO') : ok(lote())))
      const leituras = () => rede.chamadas.filter((chamada) => chamada.metodo === 'GET' && chamada.caminho === `/v1/atividades-aplicadas/${ATIVIDADE}/correcao`).length
      montar()
      expect(await screen.findByText('Carregando a correção…')).toBeTruthy()
      await waitFor(() => expect(leituras()).toBe(1))
      // Na metade do prazo da nova tentativa a tela continua carregando, sem erro; a folga de meio prazo não depende do tempo real que o relógio falso acompanha.
      await vi.advanceTimersByTimeAsync(RETRY_DELAY_MS / 2)
      expect(leituras()).toBe(1)
      expect(screen.queryByRole('alert')).toBeNull()
      await vi.advanceTimersByTimeAsync(RETRY_DELAY_MS / 2)
      expect(await screen.findByRole('alert')).toBeTruthy()
      expect(leituras()).toBe(2)
      expect(screen.queryByText('Carregando a correção…')).toBeNull()
      falha = false
      await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      expect(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('a correção que não existe diz "não está disponível", e é a mesma frase para a de outra turma e a de outra escola', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => erro(404, 'NAO_ENCONTRADO'))
    montar()
    expect(await screen.findByText('Esta correção não está disponível')).toBeTruthy()
    const principal = document.body.textContent
    // A API responde igual ao id inexistente, ao de outra turma da escola e ao de outra escola (regra 10, item 6): a tela não distingue.
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/outra escola|sem permissão|proibid/i)).toBeNull()
    expect(principal).not.toContain('Tentar de novo')
    expect(screen.queryByRole('group', { name: 'Aprovação do lote' })).toBeNull()
  })

  it('com dado: a faixa de números, as três abas e a barra presa', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    const faixa = await screen.findByRole('group', { name: 'Números da correção' })
    expect(within(faixa).getByText('Corrigidas')).toBeTruthy()
    expect(within(faixa).getByText('28')).toBeTruthy()
    expect(within(faixa).getByText('0 de 2')).toBeTruthy()
    expect(within(faixa).getByText('1,3 de 2 questões')).toBeTruthy()
    expect(screen.getAllByRole('tab').map((aba) => aba.textContent)).toEqual(['Destaques', 'Outras', 'Resumo'])
    expect(screen.getByRole('tab', { name: 'Destaques' }).getAttribute('aria-selected')).toBe('true')
    expect(barra()).toBeTruthy()
  })
})

describe('Revisar a correção: o botão oficial', () => {
  it('desligado com destaque fechado, nas três abas, com o contador dizendo por quê; a barra não sai da tela ao trocar de aba', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    for (const aba of ['Destaques', 'Outras', 'Resumo']) {
      await usuario.click(screen.getByRole('tab', { name: aba }))
      expect(screen.getByRole('tab', { name: aba }).getAttribute('aria-selected')).toBe('true')
      const aprovar = botaoDeAprovar()
      expect((aprovar as HTMLButtonElement).disabled).toBe(true)
      expect(aprovar.getAttribute('aria-describedby')).not.toBeNull()
      expect(barra().textContent).toContain('0 de 2 destaques abertos.')
      expect(barra().textContent).toContain('Abra os 2 destaques que faltam para liberar a aprovação.')
    }
  })

  it('quem liga o botão é a API: com todos abertos e `podeAprovar` falso ele segue desligado e manda atualizar; com `podeAprovar` verdadeiro, liga', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA, BRUNO], podeAprovar: false })))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(true)
    expect(barra().textContent).toContain('A aprovação ainda não foi liberada. Atualize a tela.')
  })

  it('com `podeAprovar` verdadeiro o botão liga, e o contador diz que está tudo aberto', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA, BRUNO], podeAprovar: true })))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(false)
    expect(barra().textContent).toContain('Tudo aberto: a aprovação está liberada.')
  })

  it('o lote já decidido não tem barra, e o destaque que ficou fechado não se abre mais', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA], estado: 'aprovada' })))
    montar()
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(screen.queryByRole('group', { name: 'Aprovação do lote' })).toBeNull()
    const itens = screen.getAllByRole('listitem').filter((item) => item.hasAttribute('data-destaque'))
    expect(within(itens[0] as HTMLElement).getByRole('button')).toBeTruthy()
    expect(within(itens[1] as HTMLElement).queryByRole('button')).toBeNull()
  })

  it('um único botão oficial e nenhum primário; "Rejeitar a correção" é o `perigo` de contorno, e o oficial não é laranja', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    const botoes = screen.getAllByRole('button')
    const classes = (botao: HTMLElement) => botao.className.trim()
    expect(botoes.filter((botao) => classes(botao) === buttonVariants({ variante: 'oficial' }))).toHaveLength(1)
    expect(botoes.filter((botao) => botao.className.includes('bg-laranja'))).toHaveLength(0)
    expect(botoes.filter((botao) => classes(botao) === buttonVariants({ variante: 'primario' }))).toHaveLength(0)
    const rejeitar = within(barra()).getByRole('button', { name: 'Rejeitar a correção' })
    expect(classes(rejeitar)).toBe(buttonVariants({ variante: 'perigo' }))
    expect(classes(rejeitar)).not.toBe(buttonVariants({ variante: 'perigo', cheio: true }))
    expect(classes(botaoDeAprovar())).toBe(buttonVariants({ variante: 'oficial' }))
  })
})

describe('Revisar a correção: abrir o destaque registra uma vez', () => {
  it('dois cliques seguidos no mesmo destaque mandam uma abertura só, e o painel abre com as respostas e o endereço leva o id', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, undefined, { [ANA]: () => new Promise<FakeResponse>((resolver) => (liberar = resolver)) })
    const localizacao = montar()
    const linha = within(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).getByRole('button', { name: /Ana Sintética/ })
    // Os dois cliques no mesmo instante, antes de a tela se redesenhar com a abertura em espera.
    await act(async () => {
      fireEvent.click(linha)
      fireEvent.click(linha)
    })
    expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(ANA)])
    await act(async () => liberar(ok(abertura(ANA, 'Ana Sintética'))))
    expect(await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })).toBeTruthy()
    expect(within(screen.getByRole('dialog', { name: 'Correção de Ana Sintética' })).getByRole('table', { name: 'Respostas de Ana Sintética' })).toBeTruthy()
    expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(ANA)])
    expect(localizacao.history?.at(-1)).toBe(`/aprovar/${ATIVIDADE}?ver=${ANA}`)
  })

  it('a abertura que falha não abre o painel: o erro fica na linha, e o destaque continua fechado', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, undefined, { [BRUNO]: () => erro(503, 'INDISPONIVEL_TENTE_DE_NOVO') })
    const localizacao = montar()
    await usuario.click(within(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).getByRole('button', { name: /Bruno Sintético/ }))
    const alerta = await screen.findByRole('alert')
    expect(painel()).toBeNull()
    expect(localizacao.history).toEqual([`/aprovar/${ATIVIDADE}`])
    // O erro está na linha do Bruno, e o destaque dele continua fechado: sem hora de abertura, e a linha ainda diz que falta abrir.
    const linhaDoBruno = alerta.closest('[data-destaque]')
    expect(linhaDoBruno?.getAttribute('data-destaque')).toBe('fechado')
    expect(linhaDoBruno?.textContent).toContain('Bruno Sintético')
    expect(linhaDoBruno?.textContent).toContain('Falta abrir')
  })

  it('recarregar com `?ver=` de destaque ainda fechado não abre o painel nem registra abertura', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar(`ver=${ANA}`)
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    // Dá tempo de qualquer leitura sair: a tela já está montada, o lote já foi lido.
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, 30))
    })
    expect(painel()).toBeNull()
    expect(aberturasPedidas(rede)).toEqual([])
  })

  it('`?ver=` de um id que o lote não tem (outra turma, outra escola) não abre nada nem pergunta à API', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar(`ver=${id(99)}`)
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, 30))
    })
    expect(painel()).toBeNull()
    expect(aberturasPedidas(rede)).toEqual([])
  })

  it('recarregar com `?ver=` de destaque já aberto lê as respostas uma vez só', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA] })))
    montar(`ver=${ANA}`, { estrito: true })
    expect(await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })).toBeTruthy()
    expect(await screen.findByRole('table', { name: 'Respostas de Ana Sintética' })).toBeTruthy()
    expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(ANA)])
  })

  it('com uma abertura no ar, o endereço de outro destaque já aberto não manda uma segunda leitura por cima dela', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, () => ok(lote({ abertos: [ANA] })), { [BRUNO]: () => new Promise<FakeResponse>((resolver) => (liberar = resolver)) })
    const localizacao = montar()
    await userEvent.setup().click(within(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).getByRole('button', { name: /Bruno Sintético/ }))
    await waitFor(() => expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(BRUNO)]))
    // A professora cola o endereço do destaque da Ana, já aberto, enquanto a abertura do Bruno está na rede.
    await act(async () => localizacao.navigate(`/aprovar/${ATIVIDADE}?ver=${ANA}`))
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, 30))
    })
    expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(BRUNO)])
    // A abertura do Bruno termina e leva o painel dele: nenhuma leitura da Ana saiu por cima.
    await act(async () => liberar(ok(abertura(BRUNO, 'Bruno Sintético'))))
    expect(await screen.findByRole('dialog', { name: 'Correção de Bruno Sintético' })).toBeTruthy()
    expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(BRUNO)])
  })

  it('a leitura do painel que falha mostra o erro no painel, e "Tentar de novo" lê e mostra as respostas sem outro passo no histórico', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let falha = true
    instalar(rede, () => ok(lote({ abertos: [ANA] })), { [ANA]: () => (falha ? erro(503, 'INDISPONIVEL_TENTE_DE_NOVO') : ok(abertura(ANA, 'Ana Sintética'))) })
    const localizacao = montar(`ver=${ANA}`)
    const dialogo = await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })
    expect(await within(dialogo).findByRole('alert')).toBeTruthy()
    // O erro é do painel: a linha do destaque não repete o mesmo aviso.
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(aberturasPedidas(rede)).toHaveLength(1)
    falha = false
    await usuario.click(within(dialogo).getByRole('button', { name: 'Tentar de novo' }))
    expect(await within(dialogo).findByRole('table', { name: 'Respostas de Ana Sintética' })).toBeTruthy()
    expect(aberturasPedidas(rede)).toHaveLength(2)
    expect(localizacao.history).toEqual([`/aprovar/${ATIVIDADE}?ver=${ANA}`])
  })

  it('fechar o painel troca o endereço sem passo novo; abrir de novo o mesmo destaque não chama a API outra vez', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    const localizacao = montar()
    const lista = await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    await usuario.click(within(lista).getByRole('button', { name: /Ana Sintética/ }))
    const dialogo = await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })
    expect(localizacao.history).toEqual([`/aprovar/${ATIVIDADE}`, `/aprovar/${ATIVIDADE}?ver=${ANA}`])
    // Abertura que deu certo não deixa aviso de erro em linha nenhuma.
    expect(screen.queryByRole('alert')).toBeNull()

    await usuario.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(painel()).toBeNull())
    // O fechar troca o último passo, e não acrescenta outro.
    expect(localizacao.history).toEqual([`/aprovar/${ATIVIDADE}`, `/aprovar/${ATIVIDADE}`])

    await usuario.click(within(screen.getByRole('region', { name: 'Abra estes 2 antes de aprovar' })).getByRole('button', { name: /Ana Sintética/ }))
    expect(await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })).toBeTruthy()
    expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(ANA)])
    expect(screen.queryByRole('alert')).toBeNull()

    // Abrir um segundo destaque não esquece o primeiro: reabrir o primeiro continua sem pedir de novo.
    for (const nome of ['Bruno Sintético', 'Ana Sintética']) {
      await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar' }))
      await waitFor(() => expect(painel()).toBeNull())
      await usuario.click(within(screen.getByRole('region', { name: 'Abra estes 2 antes de aprovar' })).getByRole('button', { name: new RegExp(nome) }))
      expect(await screen.findByRole('dialog', { name: `Correção de ${nome}` })).toBeTruthy()
    }
    expect(aberturasPedidas(rede)).toEqual([caminhoDaAbertura(ANA), caminhoDaAbertura(BRUNO)])
  })

  it('enquanto a leitura do painel está no ar, o painel diz que está abrindo, sem aviso de erro', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA] })), { [ANA]: () => new Promise<FakeResponse>(() => undefined) })
    montar(`ver=${ANA}`)
    const dialogo = await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })
    await waitFor(() => expect(aberturasPedidas(rede)).toHaveLength(1))
    expect(within(dialogo).getByText('Abrindo a correção…')).toBeTruthy()
    expect(within(dialogo).queryByRole('alert')).toBeNull()
  })

  it('a abertura no ar e a que falha são ditas só na linha do destaque delas, e nunca no painel de outro', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, () => ok(lote({ abertos: [ANA] })), { [BRUNO]: () => new Promise<FakeResponse>((resolver) => (liberar = resolver)) })
    const localizacao = montar()
    await userEvent.setup().click(within(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).getByRole('button', { name: /Bruno Sintético/ }))
    expect((await screen.findByText('Abrindo…')).closest('[data-destaque]')?.textContent).toContain('Bruno Sintético')
    expect(screen.getAllByText('Abrindo…')).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()

    await act(async () => localizacao.navigate(`/aprovar/${ATIVIDADE}?ver=${ANA}`))
    const daAna = await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })
    expect(within(daAna).queryByRole('alert')).toBeNull()
    await act(async () => liberar(erro(409, 'CONFLITO')))
    const alertas = await screen.findAllByRole('alert')
    expect(alertas).toHaveLength(1)
    expect(alertas[0]?.closest('[data-destaque]')?.textContent).toContain('Bruno Sintético')
    expect(within(daAna).queryByRole('alert')).toBeNull()
    expect(within(daAna).getByText('Abrindo a correção…')).toBeTruthy()
  })
})

describe('Revisar a correção: a aba pelo endereço', () => {
  it('`?aba=resumo` abre o Resumo, e a barra continua', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=resumo')
    expect(await screen.findByRole('region', { name: 'Distribuição dos acertos' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Acerto por habilidade' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Por questão' })).toBeTruthy()
    expect(screen.getByText(/pode ter o gabarito errado/)).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Resumo' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.queryByRole('region', { name: 'Abra estes 2 antes de aprovar' })).toBeNull()
    expect(barra()).toBeTruthy()
  })

  it('a questão sem habilidade (classificacao-bncc, 10.0) aparece no Resumo como "Sem habilidade", no acerto por habilidade e na tabela por questão, sem código inventado', async () => {
    const rede = fakeNetwork()
    const doLote = lote()
    instalar(rede, () => ok({ ...doLote, resumo: { ...doLote.resumo, porHabilidade: [{ habilidade: null, acertos: 20, total: 28 }], porQuestao: [{ ...doLote.resumo.porQuestao[0], habilidade: null }] } }))
    montar('aba=resumo')
    const porHabilidade = await screen.findByRole('region', { name: 'Acerto por habilidade' })
    expect(within(porHabilidade).getByText('Sem habilidade')).toBeTruthy()
    expect(within(porHabilidade).queryByText(/QUI\.EM/)).toBeNull()
    expect(within(screen.getByRole('region', { name: 'Por questão' })).getByText('Sem habilidade')).toBeTruthy()
  })

  it('um valor que não é aba cai em Destaques', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=todas')
    expect(await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Destaques' }).getAttribute('aria-selected')).toBe('true')
  })

  it('trocar de aba usa `replace`: o histórico não ganha passo, e o `?ver=` que estivesse no endereço fica', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    const localizacao = montar(`ver=${id(99)}`)
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    await usuario.click(screen.getByRole('tab', { name: 'Outras' }))
    expect(localizacao.history).toEqual([`/aprovar/${ATIVIDADE}?ver=${id(99)}&aba=outras`])
    await usuario.click(screen.getByRole('tab', { name: 'Resumo' }))
    expect(localizacao.history).toEqual([`/aprovar/${ATIVIDADE}?ver=${id(99)}&aba=resumo`])
  })

  it('as outras correções saem em ordem de nome, e não na ordem da API nem na de acerto', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=outras')
    const tabela = await screen.findByRole('table', { name: 'As outras correções' })
    const nomes = within(tabela)
      .getAllByRole('row')
      .slice(1)
      .map((linha) => within(linha).getByRole('rowheader').textContent)
    // A API as entrega Clara (1 acerto), Dora (2) e Caio (0): só o nome produz Caio, Clara, Dora.
    expect(nomes).toEqual(['Caio Sintético', 'Clara Sintética', 'Dora Sintética'])
    expect(screen.getByRole('region', { name: 'As outras 3 correções' })).toBeTruthy()
  })
})

describe('Revisar a correção: a decisão que o prazo do cliente interrompe (RF11, 52.0; regra 70, item 1)', () => {
  afterEach(() => vi.useRealTimers())

  const AVISO_DO_PRAZO = 'Não foi possível confirmar a decisão. Confira a situação da correção na tela antes de tentar de novo.'

  // A decisão passa dos 20 s da leitura (`aprovarLote` e `decidirEntrega` não pedem `tipo`): o servidor pode ter gravado, e a tela
  // não afirma que "nada foi aprovado". Só a chamada da decisão pendura, e obedece ao sinal, como o `fetch` do navegador; o resto
  // é a rede falsa de sempre.
  it.each([
    ['a aprovação do lote', '/aprovar-lote', async (usuario: ReturnType<typeof userEvent.setup>) => {
      await usuario.click(botaoDeAprovar())
      await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Aprovar 28 correções' }))
    }],
    ['a rejeição do lote', '/decidir', async (usuario: ReturnType<typeof userEvent.setup>) => {
      await usuario.click(within(barra()).getByRole('button', { name: 'Rejeitar a correção' }))
      const dialogo = await screen.findByRole('alertdialog')
      await usuario.type(within(dialogo).getByRole('textbox', { name: /Por que você está rejeitando\?/ }), 'O gabarito da questão 2 está errado.')
      await usuario.click(within(dialogo).getByRole('button', { name: 'Rejeitar a correção' }))
    }],
  ])('%s que passa de 20 s diz que não foi possível confirmar, manda conferir a correção, e lê a correção de novo', async (_nome, caminhoDaDecisao, decidir) => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const usuario = userEvent.setup({ advanceTimers: (ms) => void vi.advanceTimersByTime(ms) })
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA, BRUNO], podeAprovar: true })))
    const daRede = vi.mocked(fetch)
    const sinais: AbortSignal[] = []
    vi.stubGlobal('fetch', (caminho: string, opcoes: RequestInit = {}) => {
      if (!caminho.endsWith(caminhoDaDecisao)) return daRede(caminho, opcoes)
      return new Promise<Response>((_resolver, rejeitar) => {
        const { signal } = opcoes
        if (signal === undefined || signal === null) return
        sinais.push(signal)
        signal.addEventListener('abort', () => rejeitar(new DOMException('abortada', 'AbortError')))
      })
    })
    const leituras = () => rede.chamadas.filter((chamada) => chamada.metodo === 'GET' && chamada.caminho.endsWith('/correcao')).length
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await decidir(usuario)
    const lidasAntes = leituras()
    await vi.advanceTimersByTimeAsync(19_900)
    // Até aos 19,9 s a tela espera: nenhum aviso, e o diálogo segue aberto.
    expect(sinais).toHaveLength(1)
    expect(screen.queryByText(AVISO_DO_PRAZO)).toBeNull()
    await vi.advanceTimersByTimeAsync(100)
    expect(await screen.findByText(AVISO_DO_PRAZO)).toBeTruthy()
    // Não afirma o resultado: a decisão pode ter sido gravada, e a tela manda conferir.
    expect(document.body.textContent).not.toContain('nada foi aprovado')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(document.body.textContent).not.toContain('TEMPO_ESGOTADO')
    await waitFor(() => expect(leituras()).toBeGreaterThan(lidasAntes))
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})

/** A frase do aviso fixo da D88 (`cenarios.md` §4), inteira: a coluna não existe sem ela. */
const AVISO_DA_SAIDA = 'Conta as vezes em que a aba da prova perdeu o foco. Leitor de tela, teclado virtual e avisos do sistema também contam. Sozinho, não indica cola.'
const SAIDAS = { [BRUNO]: 3, [id(21)]: 5, [id(23)]: 9 }

describe('Revisar a correção: a coluna "Saiu da aba" (D70, D88; RF9)', () => {
  it('na avaliativa, a tabela das outras ganha a coluna "Saiu da aba" com a contagem de cada aluno, e o aviso fixo vem acima dela, pela frase inteira', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ saidas: SAIDAS })))
    montar('aba=outras')
    const tabela = await screen.findByRole('table', { name: 'As outras correções' })
    expect(within(tabela).getByRole('columnheader', { name: 'Saiu da aba' })).toBeTruthy()
    const contagens = Object.fromEntries(
      within(tabela)
        .getAllByRole('row')
        .slice(1)
        .map((linha) => [within(linha).getByRole('rowheader').textContent, within(linha).getAllByRole('cell').at(-1)?.textContent]),
    )
    expect(contagens).toEqual({ 'Caio Sintético': '9', 'Clara Sintética': '5', 'Dora Sintética': '0' })
    const aviso = screen.getByText(AVISO_DA_SAIDA)
    // O aviso vem acima da tabela, no documento.
    expect(aviso.compareDocumentPosition(tabela) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // A coluna não muda a ordem: segue a de nome, e não a de contagem (Caio, com 9, continua primeiro só pelo nome).
    expect(Object.keys(contagens)).toEqual(['Caio Sintético', 'Clara Sintética', 'Dora Sintética'])
  })

  it('na aba Destaques, a contagem vem na linha de cada destaque, com o aviso acima da lista; a saída não vira destaque nem muda o contador', async () => {
    const rede = fakeNetwork()
    // Clara e Caio saem muitas vezes e seguem fora dos destaques: a saída não destaca ninguém.
    instalar(rede, () => ok(lote({ saidas: SAIDAS })))
    montar()
    const destaques = await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(within(destaques).getByText(AVISO_DA_SAIDA)).toBeTruthy()
    const linhas = within(destaques).getAllByRole('listitem')
    expect(linhas.map((linha) => linha.textContent)).toEqual([expect.stringContaining('Saiu da aba: 0'), expect.stringContaining('Saiu da aba: 3')])
    expect(screen.queryByText(/Clara Sintética/)).toBeNull()
    // O contador fala só dos destaques por abrir: nunca de saída da aba.
    expect(document.querySelector('[data-contador-dos-destaques]')?.textContent).not.toMatch(/saiu|saída/i)
  })

  it('com 9 saídas e nenhum destaque por abrir, o botão de aprovar liga como sempre: a saída não trava a aprovação', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA, BRUNO], podeAprovar: true, saidas: { ...SAIDAS, [ANA]: 9 } })))
    montar()
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(botaoDeAprovar().hasAttribute('disabled')).toBe(false)
  })

  it('o aviso só vem com lista abaixo dele: sem destaque, a aba Destaques mostra o vazio sem o aviso; sem outras, a aba Outras também', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const doLote = lote({ saidas: SAIDAS })
    // Só as outras correções, nenhum destaque; e depois só os destaques, nenhuma outra.
    instalar(rede, () => ok({ ...doLote, destaques: [], destaquesAbertos: 0, podeAprovar: true }))
    montar()
    const semDestaques = await screen.findByRole('region', { name: 'Nenhuma correção para abrir antes de aprovar' })
    expect(within(semDestaques).queryByText(AVISO_DA_SAIDA)).toBeNull()
    await usuario.click(screen.getByRole('tab', { name: 'Outras' }))
    expect(await screen.findByText(AVISO_DA_SAIDA)).toBeTruthy()
  })

  it('só com destaques, a aba Outras, vazia, não mostra o aviso, e a de Destaques mostra', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const doLote = lote({ saidas: SAIDAS })
    instalar(rede, () => ok({ ...doLote, outras: [] }))
    montar('aba=outras')
    expect(await screen.findByRole('region', { name: 'As outras 0 correções' })).toBeTruthy()
    expect(screen.queryByText(AVISO_DA_SAIDA)).toBeNull()
    await usuario.click(screen.getByRole('tab', { name: 'Destaques' }))
    expect(await screen.findByText(AVISO_DA_SAIDA)).toBeTruthy()
  })

  it('a atividade sem prova não tem a coluna nem o aviso, em nenhuma das duas abas', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=outras')
    const tabela = await screen.findByRole('table', { name: 'As outras correções' })
    expect(within(tabela).queryByRole('columnheader', { name: 'Saiu da aba' })).toBeNull()
    expect(screen.queryByText(AVISO_DA_SAIDA)).toBeNull()
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Destaques' }))
    const destaques = await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(within(destaques).queryByText(AVISO_DA_SAIDA)).toBeNull()
    expect(destaques.textContent).not.toContain('Saiu da aba')
  })

  it('a 360 px (a tabela vira lista), a contagem vai dentro do cartão do aluno, com o rótulo, e o aviso segue acima', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ saidas: SAIDAS })))
    montar('aba=outras')
    const lista = await screen.findByRole('list', { name: 'As outras correções' })
    const cartoes = within(lista).getAllByRole('listitem')
    const doCaio = cartoes.find((cartao) => cartao.textContent?.includes('Caio Sintético'))
    expect(doCaio).toBeTruthy()
    expect(within(doCaio as HTMLElement).getByText('Saiu da aba')).toBeTruthy()
    expect((doCaio as HTMLElement).textContent).toContain('9')
    const aviso = screen.getByText(AVISO_DA_SAIDA)
    expect(aviso.compareDocumentPosition(lista) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

/**
 * O lote da **prova no papel** (prova-no-papel, 17.0; RF16): cada aluno com a `origem` (a Ana, em destaque, lida; o Bruno, em destaque, conferido nas questões 7 e 3; a Clara lida; o Caio lançado à mão; a Dora
 * conferida na 2) e a questão 1 com 2 anuladas, a 2 sem a chave. O lote online, o de cima, não traz nenhum dos dois campos.
 */
const ORIGEM_LIDA = { leitura: true, conferidas: [], manual: false }
const ORIGENS: Readonly<Record<string, { leitura: boolean; conferidas: number[]; manual: boolean }>> = {
  [ANA]: ORIGEM_LIDA,
  [BRUNO]: { leitura: true, conferidas: [7, 3], manual: false },
  [id(21)]: ORIGEM_LIDA,
  [id(22)]: { leitura: true, conferidas: [2], manual: false },
  [id(23)]: { leitura: false, conferidas: [], manual: true },
}
function lotePapel(mudanca: Partial<{ abertos: readonly string[]; padrao: boolean }> = {}) {
  const { abertos, padrao = false } = mudanca
  const base = lote(abertos === undefined ? {} : { abertos })
  const comOrigem = <A extends { readonly alunoId: string }>(aluno: A) => ({ ...aluno, origem: ORIGENS[aluno.alunoId] })
  const questao = base.resumo.porQuestao[0]
  if (questao === undefined) throw new Error('o lote sem questão')
  return {
    ...base,
    resumo: { ...base.resumo, questoes: 2, porQuestao: [{ ...questao, anuladas: 2 }, { ...questao, numero: 2 }] },
    destaques: base.destaques.map((aluno) => comOrigem(aluno.alunoId === BRUNO && padrao ? { ...aluno, motivos: ['padrao_de_erro'] } : aluno)),
    outras: base.outras.map(comOrigem),
  }
}
const celulas = (tabela: HTMLElement) =>
  Object.fromEntries(
    within(tabela)
      .getAllByRole('row')
      .slice(1)
      .map((linha) => [within(linha).getByRole('rowheader').textContent, within(linha).getAllByRole('cell').map((celula) => celula.textContent)]),
  )

describe('Revisar a correção: como a resposta entrou e as anuladas, no lote da prova no papel (17.0; RF16)', () => {
  it('na aba Outras, a coluna "Como entrou" diz "lida", "conferida nas questões 2" e "lançada à mão", a de cada aluno, e a ordem segue a de nome', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lotePapel()))
    montar('aba=outras')
    const tabela = await screen.findByRole('table', { name: 'As outras correções' })
    expect(within(tabela).getByRole('columnheader', { name: 'Como entrou' })).toBeTruthy()
    const porAluno = celulas(tabela)
    expect(Object.keys(porAluno)).toEqual(['Caio Sintético', 'Clara Sintética', 'Dora Sintética'])
    expect(porAluno['Caio Sintético']?.at(-1)).toBe('lançada à mão')
    expect(porAluno['Clara Sintética']?.at(-1)).toBe('lida')
    expect(porAluno['Dora Sintética']?.at(-1)).toBe('conferida na questão 2')
  })

  it('o aluno do lote do papel que veio sem origem fica com a célula vazia, sem inventar uma frase', async () => {
    const rede = fakeNetwork()
    const base = lotePapel()
    instalar(rede, () => ok({ ...base, outras: base.outras.map(({ origem: _origem, ...aluno }) => (aluno.nome === 'Caio Sintético' ? aluno : { ...aluno, origem: ORIGENS[aluno.alunoId] })) }))
    montar('aba=outras')
    const porAluno = celulas(await screen.findByRole('table', { name: 'As outras correções' }))
    expect(porAluno['Caio Sintético']?.at(-1)).toBe('')
    expect(porAluno['Clara Sintética']?.at(-1)).toBe('lida')
  })

  it('na aba Destaques, a origem vem na linha de cada destaque: "conferida nas questões 3 e 7" na numeração original e em ordem', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lotePapel()))
    montar()
    const regiao = await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    const linhas = within(regiao).getAllByRole('listitem')
    expect(linhas[0]?.textContent).toContain('Ana Sintética')
    expect(linhas[0]?.textContent).toContain('lida')
    expect(linhas[0]?.textContent).not.toContain('conferida')
    expect(linhas[1]?.textContent).toContain('Bruno Sintético')
    expect(linhas[1]?.textContent).toContain('conferida nas questões 3 e 7')
  })

  it('o resumo por questão ganha a coluna "Anuladas": "2 anuladas" na questão que tem, "Nenhuma" na que não traz a chave', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lotePapel()))
    montar('aba=resumo')
    const tabela = await screen.findByRole('table', { name: 'Acertos por questão' })
    expect(within(tabela).getByRole('columnheader', { name: 'Anuladas' })).toBeTruthy()
    const linhas = within(tabela).getAllByRole('row').slice(1)
    expect(linhas.map((linha) => within(linha).getAllByRole('cell').at(-1)?.textContent)).toEqual(['2 anuladas', 'Nenhuma'])
  })

  it('a prova online não mostra origem nem anuladas: nenhuma das duas colunas, e nenhuma das frases na linha do destaque', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=outras')
    const tabela = await screen.findByRole('table', { name: 'As outras correções' })
    expect(within(tabela).queryByRole('columnheader', { name: 'Como entrou' })).toBeNull()
    expect(tabela.textContent).not.toMatch(/lida|lançada à mão|conferida/)
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Resumo' }))
    expect(within(await screen.findByRole('table', { name: 'Acertos por questão' })).queryByRole('columnheader', { name: 'Anuladas' })).toBeNull()
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Destaques' }))
    const regiao = await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(regiao.textContent).not.toMatch(/lida|lançada à mão|conferida/)
  })

  it('o destaque aberto diz como as respostas entraram, e a questão anulada é "Anulada (conta como erro)" e "Errou", nunca "Em branco" nem "Não respondeu"', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lotePapel({ abertos: [ANA] })), {
      [ANA]: () =>
        ok({
          ...abertura(ANA, 'Ana Sintética'),
          destaque: { ...abertura(ANA, 'Ana Sintética').destaque, origem: ORIGEM_LIDA },
          respostas: [
            { questao: 1, alternativa: null, gabarito: 1, correta: false, anulada: true },
            { questao: 2, alternativa: null, gabarito: 2, correta: false },
          ],
        }),
    })
    montar(`ver=${ANA}`)
    const dialogo = await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })
    const tabela = await within(dialogo).findByRole('table', { name: 'Respostas de Ana Sintética' })
    expect(celulas(tabela)).toEqual({ '1': ['Anulada (conta como erro)', 'b', 'Errou'], '2': ['Em branco', 'c', 'Não respondeu'] })
    expect(dialogo.textContent).toContain('Como entrou: lida.')
  })

  it('o padrão de erro de um lote com questão anulada diz só o que ele é, na lista e no painel: nem a pista da anulada, nem a frase da decisão, nem a turma (D88)', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lotePapel({ abertos: [BRUNO], padrao: true })), {
      [BRUNO]: () => ok({ ...abertura(BRUNO, 'Bruno Sintético'), destaque: { ...abertura(BRUNO, 'Bruno Sintético').destaque, motivos: ['padrao_de_erro'], origem: ORIGENS[BRUNO] } }),
    })
    montar(`ver=${BRUNO}`)
    const dialogo = await screen.findByRole('dialog', { name: 'Correção de Bruno Sintético' })
    await within(dialogo).findByRole('table', { name: 'Respostas de Bruno Sintético' })
    expect(dialogo.textContent).toContain('A mesma alternativa em todas as questões respondidas.')
    expect(dialogo.textContent).toContain('conferida nas questões 3 e 7')
    // A lista de trás, com o lote que tem anulada e o destaque de padrão de erro, também não leva a pista.
    expect(document.body.textContent).toContain('Padrão de erro para conferir')
    expect(document.body.textContent).not.toMatch(/anulada conta como erro|Há questão anulada|pode ser a sua decisão|turma acertou|quase toda a turma/i)
  })

  it('o resumo por questão diz "Quase todos acertaram" em texto na linha da questão que tem o fato, e nenhuma linha de aluno ganha marca por ele', async () => {
    const rede = fakeNetwork()
    const base = lote()
    const questao = base.resumo.porQuestao[0]
    if (questao === undefined) throw new Error('o lote sem questão')
    // A questão 1: 27 de 28 acertaram. A 2: 20 de 28. Clara (1 de 2) errou justamente a 1, a que quase todos acertaram.
    const comFato = { ...base, resumo: { ...base.resumo, porQuestao: [{ ...questao, acertos: 27, quaseTodosAcertaram: true }, { ...questao, numero: 2, quaseTodosAcertaram: false }] } }
    instalar(rede, () => ok(comFato))
    const usuario = userEvent.setup()
    montar('aba=resumo')
    const tabela = await screen.findByRole('table', { name: 'Acertos por questão' })
    expect(celulas(tabela)).toMatchObject({ '1': expect.arrayContaining(['27 de 28 · Quase todos acertaram']), '2': expect.arrayContaining(['20 de 28']) })
    expect(within(tabela).getAllByText(/Quase todos acertaram/)).toHaveLength(1)

    // Nenhum aluno leva a marca: nem na lista dos destaques, nem na tabela das outras, onde está Clara.
    await usuario.click(screen.getByRole('tab', { name: 'Outras' }))
    const outras = await screen.findByRole('table', { name: 'As outras correções' })
    expect(outras.textContent).toContain('Clara Sintética')
    expect(outras.textContent).not.toMatch(/Quase todos|turma|colegas/i)
    await usuario.click(screen.getByRole('tab', { name: 'Destaques' }))
    const regiao = await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(regiao.textContent).not.toMatch(/Quase todos|turma|colegas/i)
  })

  it('o lote de antes da F6d, sem `quaseTodosAcertaram`, mostra só os acertos da questão', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar('aba=resumo')
    const tabela = await screen.findByRole('table', { name: 'Acertos por questão' })
    expect(celulas(tabela)['1']).toContain('20 de 28')
    expect(tabela.textContent).not.toContain('Quase todos acertaram')
  })

  it('a prova no papel não mostra "Saiu da aba" nem o aviso dele: o lote dela não traz a contagem (D70, 17.0); a online avaliativa continua mostrando', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lotePapel()))
    montar('aba=outras')
    const tabela = await screen.findByRole('table', { name: 'As outras correções' })
    expect(within(tabela).getByRole('columnheader', { name: 'Como entrou' })).toBeTruthy()
    expect(within(tabela).queryByRole('columnheader', { name: 'Saiu da aba' })).toBeNull()
    expect(screen.queryByText(AVISO_DA_SAIDA)).toBeNull()
    expect(document.body.textContent).not.toContain('Saiu da aba')
    cleanup()
    const outra = fakeNetwork()
    instalar(outra, () => ok(lote({ saidas: SAIDAS })))
    montar('aba=outras')
    expect(within(await screen.findByRole('table', { name: 'As outras correções' })).getByRole('columnheader', { name: 'Saiu da aba' })).toBeTruthy()
  })

  it('a faixa de números do papel diz que quem ficou sem folha lida ou lançada não tem correção', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(lotePapel()))
    montar()
    const faixa = await screen.findByRole('group', { name: 'Números da correção' })
    expect(faixa.textContent).toContain('Quem ficou sem folha lida ou lançada não tem correção.')
    expect(faixa.textContent).not.toContain('Quem não abriu a atividade')
  })
})

/** O lote recorrigido (correcao-e-atencao, 10.0; PRD, RF2, §7): o que mudou no alto, o botão do gabarito por questão, o texto do conflito e o que um lote novo apaga. */
describe('Revisar a correção: o gabarito corrigido (10.0)', () => {
  const CORRIGIDO_EM = new Date().toISOString()
  const mudou = (n: number, nome: string, antes: number, agora: number) => ({ alunoId: id(n), nome, antes: { acertos: antes, total: 5 }, agora: { acertos: agora, total: 5 } })
  const MUDARAM = [mudou(32, 'Zeca Sintético', 4, 3), mudou(31, 'Ana Sintética', 3, 4)]
  const questaoRecorrigida = { numero: 2, de: 1, para: 2, corrigidoPor: { nome: 'Helena Sintética' } as { nome: string } | null, corrigidoEm: CORRIGIDO_EM }
  const comRecorrecao = (recorrecao: unknown, mudanca: Parameters<typeof lote>[0] = {}) => ({ ...lote(mudanca), recorrecao })
  const noAlto = () => screen.queryByRole('region', { name: 'O que mudou no gabarito' })

  async function recorrigido(recorrecao: unknown, mudanca: Parameters<typeof lote>[0] = {}) {
    const rede = fakeNetwork()
    instalar(rede, () => ok(comRecorrecao(recorrecao, mudanca)))
    montar()
    await screen.findByRole('group', { name: 'Números da correção' })
    return rede
  }

  it('diz no alto a questão, de qual para qual, quem corrigiu e quando; quem mudou fica recolhido, em ordem de nome, com antes e agora; e o anterior vale até aprovar', async () => {
    await recorrigido({ questoes: [questaoRecorrigida, { ...questaoRecorrigida, numero: 4, de: 0, para: 3, corrigidoPor: null }], substitui: id(40), alunosQueMudaram: MUDARAM })
    const bloco = noAlto() as HTMLElement
    const frases = [...bloco.querySelectorAll(':scope > p')].map((p) => p.textContent)
    expect(frases[0]).toMatch(/^Gabarito corrigido: questão 2, de B para C \(Helena Sintética, \d{2}\/\d{2}, \d{2}h\d{2}\)$/)
    expect(frases[1]).toMatch(/^Gabarito corrigido: questão 4, de A para D \(pessoa que não está mais na escola, \d{2}\/\d{2}, \d{2}h\d{2}\)$/)
    expect(frases[2]).toBe('O resultado anterior vale até você aprovar.')
    const recolhido = bloco.querySelector('details')
    expect(recolhido?.open).toBe(false)
    expect(recolhido?.querySelector('summary')?.textContent).toBe('2 alunos mudaram')
    expect(within(bloco).getAllByRole('listitem', { hidden: true }).map((item) => item.textContent)).toEqual(['Ana Sintéticaantes 3 de 5 · agora 4 de 5', 'Zeca Sintéticoantes 4 de 5 · agora 3 de 5'])
    // Vem antes dos números do lote: é o que a professora precisa ler primeiro.
    expect(bloco.compareDocumentPosition(screen.getByRole('group', { name: 'Números da correção' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('sem lote aprovado substituído, diz só o que mudou no gabarito: sem a lista e sem a frase do resultado anterior', async () => {
    await recorrigido({ questoes: [questaoRecorrigida] })
    const bloco = noAlto() as HTMLElement
    expect(bloco.textContent).toContain('Gabarito corrigido: questão 2, de B para C')
    expect(bloco.querySelector('details')).toBeNull()
    expect(bloco.textContent).not.toMatch(/mudaram|mudou de|resultado anterior/)
  })

  it('aprovado o recorrigido, o que mudou continua dito, e o resultado anterior não é mais o que vale', async () => {
    await recorrigido({ questoes: [questaoRecorrigida], substitui: id(40), alunosQueMudaram: [mudou(31, 'Ana Sintética', 3, 4)] }, { estado: 'aprovada' })
    const bloco = noAlto() as HTMLElement
    expect(bloco.querySelector('summary')?.textContent).toBe('1 aluno mudou')
    expect(bloco.textContent).not.toContain('O resultado anterior vale')
  })

  it('substituindo um aprovado sem ninguém mudar de acertos, diz isso em vez de uma lista vazia', async () => {
    await recorrigido({ questoes: [questaoRecorrigida], substitui: id(40), alunosQueMudaram: [] })
    const bloco = noAlto() as HTMLElement
    expect(bloco.textContent).toContain('Nenhum aluno mudou de acertos.')
    expect(bloco.querySelector('details')).toBeNull()
    expect(bloco.textContent).toContain('O resultado anterior vale até você aprovar.')
  })

  it.each([
    [60, false],
    [61, true],
  ])('com %i alunos que mudaram, o navegador pula o desenho das linhas fora da vista: %s; todas continuam no documento', async (quantos, pula) => {
    await recorrigido({ questoes: [questaoRecorrigida], substitui: id(40), alunosQueMudaram: Array.from({ length: quantos }, (_, n) => mudou(500 + n, `Aluno ${String(n).padStart(2, '0')}`, 1, 2)) })
    const linhas = within(noAlto() as HTMLElement).getAllByRole('listitem', { hidden: true })
    expect(linhas).toHaveLength(quantos)
    expect(linhas.every((linha) => linha.className.includes('content-visibility'))).toBe(pula)
    expect(linhas.some((linha) => linha.className.includes('content-visibility'))).toBe(pula)
  })

  it('dois alunos de mesmo nome na lista de quem mudou vêm os dois, cada um com o antes e o agora dele, desempatados pelo id', async () => {
    await recorrigido({ questoes: [questaoRecorrigida], substitui: id(40), alunosQueMudaram: [mudou(34, 'João Sintético', 4, 3), mudou(33, 'João Sintético', 1, 2)] })
    expect(within(noAlto() as HTMLElement).getAllByRole('listitem', { hidden: true }).map((item) => item.textContent)).toEqual(['João Sintéticoantes 1 de 5 · agora 2 de 5', 'João Sintéticoantes 4 de 5 · agora 3 de 5'])
  })

  it('o lote que não foi recorrigido não tem o bloco', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await screen.findByRole('group', { name: 'Números da correção' })
    expect(noAlto()).toBeNull()
  })

  const gabaritoDoLote = (efetivo: number) => ({
    atividadeAplicadaId: ATIVIDADE,
    questoes: [1, 2].map((numero) => ({ numero, gabaritoDoArtefato: 1, gabaritoEfetivo: efetivo, correcoes: [], abertas: [] })),
    aplicacoes: [{ atividadeAplicadaId: ATIVIDADE, turmaId: id(70), turmaNome: '7A', estadoDoLote: 'pendente' }],
    abertasDeOutrasTurmas: [],
  })

  it('cada questão do resumo oferece "Corrigir o gabarito", que abre o diálogo dela; cancelar fecha e devolve o foco ao botão; o aviso do gabarito manda corrigir, e não rejeitar', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const base = lote()
    const questao = base.resumo.porQuestao[0]
    if (questao === undefined) throw new Error('o lote sem questão')
    instalar(rede, () => ok({ ...base, resumo: { ...base.resumo, questoes: 2, porQuestao: [questao, { ...questao, numero: 2, habilidade: null }] } }))
    rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/gabarito`, ok(gabaritoDoLote(1)))
    montar('aba=resumo')
    await screen.findByRole('table', { name: 'Acertos por questão' })
    expect(screen.getByText(/pode ter o gabarito errado/).textContent).toBe('Uma questão em que quase todos erram a mesma alternativa pode ter o gabarito errado. Se for o caso, corrija o gabarito dela: a correção é refeita e espera a sua aprovação.')
    const daSegunda = screen.getByRole('button', { name: 'Corrigir o gabarito da questão 2' })
    expect(screen.getByRole('button', { name: 'Corrigir o gabarito da questão 1' }).textContent).toBe('Corrigir o gabarito')
    expect(daSegunda.className).not.toContain('bg-grafite')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(rede.chamadas.some((chamada) => chamada.caminho.endsWith('/gabarito'))).toBe(false)

    await usuario.click(daSegunda)
    const caixa = await screen.findByRole('alertdialog', { name: 'Corrigir o gabarito da questão 2' })
    expect(caixa.textContent).toContain('Questão 2 · Sem habilidade')
    await usuario.click(within(caixa).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(document.activeElement).toBe(daSegunda)
  })

  it('rejeitar diz que o gabarito errado se corrige, sem rejeitar', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await screen.findByRole('group', { name: 'Números da correção' })
    await usuario.click(within(barra()).getByRole('button', { name: 'Rejeitar a correção' }))
    expect((await screen.findByRole('alertdialog', { name: 'Rejeitar a correção' })).textContent).toContain('Se for o gabarito de uma questão, não rejeite: corrija o gabarito dela, na aba Resumo.')
  })

  it('aprovar um lote que mudou diz para conferir de novo, e relê o lote', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(lote({ abertos: [ANA, BRUNO], podeAprovar: true })))
    rede.responderPor(`/v1/entregas/${ENTREGA}/aprovar-lote`, erro(409, 'CONFLITO'))
    montar()
    await screen.findByRole('group', { name: 'Números da correção' })
    const leituras = () => rede.chamadas.filter((chamada) => chamada.caminho === `/v1/atividades-aplicadas/${ATIVIDADE}/correcao`).length
    const antes = leituras()
    await usuario.click(botaoDeAprovar())
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Aprovar 28 correções' }))
    await waitFor(() => expect(screen.getAllByRole('status').map((s) => s.textContent)).toContain('A correção mudou desde que você abriu. Confira de novo antes de aprovar.'))
    expect(leituras()).toBeGreaterThan(antes)
  })

  /** A tela com um destaque e o gabarito: `entrega` é o lote que a API devolve, e a correção troca por outro. */
  function comCorrecao(abertaDaAna?: () => Promise<FakeResponse>, recorrecao?: unknown) {
    const rede = fakeNetwork()
    let entrega = ENTREGA
    const base = () => ({ ...lote(), entrega: { id: entrega, estado: 'pendente' }, ...(recorrecao === undefined ? {} : { recorrecao }) })
    instalar(rede, () => ok(base()), abertaDaAna === undefined ? {} : { [ANA]: abertaDaAna })
    rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/gabarito`, () => {
      if (rede.chamadas.at(-1)?.metodo !== 'POST') return ok(gabaritoDoLote(1))
      entrega = id(3)
      return ok({ questao: 1, alternativa: 2, aplicacoes: [{ atividadeAplicadaId: ATIVIDADE, turmaId: id(70), resultado: 'recorrigida' }], contestacoesAceitas: 0 })
    })
    return rede
  }

  async function corrigirAQuestao1(usuario: ReturnType<typeof userEvent.setup>, rede: FakeNetwork) {
    const leituras = () => rede.chamadas.filter((chamada) => chamada.caminho === `/v1/atividades-aplicadas/${ATIVIDADE}/correcao`).length
    await usuario.click(screen.getByRole('tab', { name: 'Resumo' }))
    await usuario.click(await screen.findByRole('button', { name: 'Corrigir o gabarito da questão 1' }))
    const caixa = await screen.findByRole('alertdialog', { name: 'Corrigir o gabarito da questão 1' })
    await usuario.click(await within(caixa).findByRole('radio', { name: 'C' }))
    const antes = leituras()
    await usuario.click(within(caixa).getByRole('button', { name: 'Corrigir o gabarito' }))
    await within(caixa).findByRole('list', { name: 'Resultado por turma' })
    await waitFor(() => expect(leituras()).toBeGreaterThan(antes))
    await usuario.click(within(caixa).getByRole('button', { name: 'Fechar' }))
    await usuario.click(screen.getByRole('tab', { name: 'Destaques' }))
  }

  it('recorrigido de novo, a lista de quem mudou, que estava aberta, volta recolhida: é a de outro lote', async () => {
    const usuario = userEvent.setup()
    const rede = comCorrecao(undefined, { questoes: [questaoRecorrigida], substitui: id(40), alunosQueMudaram: MUDARAM })
    montar()
    await screen.findByRole('group', { name: 'Números da correção' })
    const lista = () => noAlto()?.querySelector('details') as HTMLDetailsElement
    await usuario.click(lista().querySelector('summary') as HTMLElement)
    expect(lista().open).toBe(true)
    await corrigirAQuestao1(usuario, rede)
    await waitFor(() => expect(lista().open).toBe(false))
  })

  it('o diálogo reaberto lê o gabarito de novo, sem mostrar o que tinha lido antes', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede)
    let leituras = 0
    rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/gabarito`, () => {
      leituras += 1
      return leituras === 1 ? ok(gabaritoDoLote(1)) : new Promise<FakeResponse>(() => undefined)
    })
    montar('aba=resumo')
    const abrirODaQuestao = async () => {
      await usuario.click(await screen.findByRole('button', { name: 'Corrigir o gabarito da questão 1' }))
      return screen.findByRole('alertdialog', { name: 'Corrigir o gabarito da questão 1' })
    }
    const primeiro = await abrirODaQuestao()
    expect(await within(primeiro).findByRole('radio', { name: 'C' })).toBeTruthy()
    await usuario.click(within(primeiro).getByRole('button', { name: 'Cancelar' }))

    const segundo = await abrirODaQuestao()
    expect(within(segundo).getByText('Carregando o gabarito…')).toBeTruthy()
    expect(within(segundo).queryByRole('radio')).toBeNull()
  })

  it('recorrigido o gabarito, o destaque aberto no lote de antes volta a fechado, e abri-lo registra de novo no lote novo (D56)', async () => {
    const usuario = userEvent.setup()
    const rede = comCorrecao()
    montar()
    await usuario.click(await screen.findByRole('button', { name: /Ana Sintética/ }))
    await usuario.click(within(await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })).getByRole('button', { name: 'Fechar' }))
    expect(aberturasPedidas(rede)).toHaveLength(1)

    await corrigirAQuestao1(usuario, rede)
    await usuario.click(await screen.findByRole('button', { name: /Ana Sintética/ }))
    await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })
    expect(aberturasPedidas(rede)).toHaveLength(2)
  })

  it('a abertura do lote de antes que responde depois da correção não conta no lote novo: o painel não abre sozinho e abrir pede de novo', async () => {
    const usuario = userEvent.setup()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    let vezes = 0
    const rede = comCorrecao(() => {
      vezes += 1
      return vezes === 1 ? new Promise<FakeResponse>((resolver) => (liberar = resolver)) : Promise.resolve(ok(abertura(ANA, 'Ana Sintética')))
    })
    const localizacao = montar()
    await usuario.click(await screen.findByRole('button', { name: /Ana Sintética/ }))
    await waitFor(() => expect(aberturasPedidas(rede)).toHaveLength(1))
    await corrigirAQuestao1(usuario, rede)
    await act(async () => liberar(ok(abertura(ANA, 'Ana Sintética'))))
    expect(painel()).toBeNull()
    await usuario.click(screen.getByRole('button', { name: /Ana Sintética/ }))
    await screen.findByRole('dialog', { name: 'Correção de Ana Sintética' })
    expect(aberturasPedidas(rede)).toHaveLength(2)
    expect(localizacao.history.at(-1)).toContain(`ver=${ANA}`)
  })
})

/** O "Aceitar" de uma contestação (correcao-e-atencao, 11.0; PRD, RF4): é o diálogo da correção do gabarito, aberto na questão dela com a alternativa do aluno. A lista e a recusa são do `ContestacoesDaQuestao.test.tsx`. */
describe('Revisar a correção: aceitar uma contestação (11.0)', () => {
  const contestada = (n: number, nome: string, questao: number, alternativa: number) => ({ id: id(600 + n), aluno: { id: id(700 + n), nome }, questao, alternativa, estado: 'aberta', justificativa: null, criadaEm: ABERTO_EM, decididaEm: null })
  const gabaritoDasDuas = {
    atividadeAplicadaId: ATIVIDADE,
    questoes: [1, 2].map((numero) => ({ numero, gabaritoDoArtefato: 1, gabaritoEfetivo: 1, correcoes: [], abertas: numero === 2 ? [{ alternativa: 2, quantidade: 1 }, { alternativa: 3, quantidade: 1 }] : [] })),
    aplicacoes: [{ atividadeAplicadaId: ATIVIDADE, turmaId: id(70), turmaNome: '7A', estadoDoLote: 'pendente' }],
    abertasDeOutrasTurmas: [],
  }

  /** A tela com duas contestações da questão 2. Corrigido o gabarito, o servidor aceita a da Ana e troca o lote, como a API faz. */
  function comContestacoes() {
    const rede = fakeNetwork()
    const base = lote()
    const questao = base.resumo.porQuestao[0]
    if (questao === undefined) throw new Error('o lote sem questão')
    let corrigido = false
    const daAna = () => (corrigido ? { ...contestada(1, 'Ana Sintética', 2, 2), estado: 'aceita', decididaEm: ABERTO_EM } : contestada(1, 'Ana Sintética', 2, 2))
    rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/contestacoes`, () => ok({ atividadeAplicadaId: ATIVIDADE, contestacoes: [contestada(2, 'Bruno Sintético', 2, 3), daAna()] }))
    rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/gabarito`, () => {
      if (rede.chamadas.at(-1)?.metodo !== 'POST') return ok(gabaritoDasDuas)
      corrigido = true
      return ok({ questao: 2, alternativa: 2, aplicacoes: [{ atividadeAplicadaId: ATIVIDADE, turmaId: id(70), resultado: 'recorrigida' }], contestacoesAceitas: 1 })
    })
    instalar(rede, () => ok({ ...base, ...(corrigido ? { entrega: { id: id(3), estado: 'pendente' } } : {}), resumo: { ...base.resumo, questoes: 2, porQuestao: [questao, { ...questao, numero: 2, habilidade: null }] } }))
    montar('aba=resumo')
    return rede
  }

  it.each([
    ['Ana Sintética', 'C'],
    ['Bruno Sintético', 'D'],
  ])('"Aceitar" a de %s abre o diálogo da questão dela com a alternativa %s escolhida, sem corrigir nada; cancelar devolve o foco ao "Aceitar"', async (nome, letra) => {
    const usuario = userEvent.setup()
    const rede = comContestacoes()
    const aceitar = await screen.findByRole('button', { name: `Aceitar a contestação de ${nome}, questão 2` })
    await usuario.click(aceitar)
    const caixa = await screen.findByRole('alertdialog', { name: 'Corrigir o gabarito da questão 2' })
    expect(((await within(caixa).findByRole('radio', { name: letra })) as HTMLInputElement).checked).toBe(true)
    expect(within(caixa).getByText('Gabarito novo').nextElementSibling?.textContent).toBe(letra)
    expect(caixa.textContent).toContain('Questão 2 · Sem habilidade')
    expect((within(caixa).getByRole('button', { name: 'Corrigir o gabarito' }) as HTMLButtonElement).disabled).toBe(false)
    expect(rede.chamadas.filter((chamada) => chamada.metodo === 'POST')).toEqual([])
    await usuario.click(within(caixa).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(document.activeElement).toBe(aceitar)
  })

  it('aceitar e confirmar relê a lista: a linha da aceita some, e a outra fica', async () => {
    const usuario = userEvent.setup()
    comContestacoes()
    await usuario.click(await screen.findByRole('button', { name: 'Aceitar a contestação de Ana Sintética, questão 2' }))
    const caixa = await screen.findByRole('alertdialog', { name: 'Corrigir o gabarito da questão 2' })
    await within(caixa).findByRole('radio', { name: 'C' })
    await usuario.click(within(caixa).getByRole('button', { name: 'Corrigir o gabarito' }))
    await within(caixa).findByRole('list', { name: 'Resultado por turma' })
    await usuario.click(within(caixa).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Aceitar a contestação de Ana Sintética, questão 2' })).toBeNull())
    expect(screen.getByRole('button', { name: 'Aceitar a contestação de Bruno Sintético, questão 2' })).toBeTruthy()
  })

  it('o diálogo aberto pelo resumo, depois de um "Aceitar" cancelado, vem sem alternativa escolhida', async () => {
    const usuario = userEvent.setup()
    comContestacoes()
    await usuario.click(await screen.findByRole('button', { name: 'Aceitar a contestação de Ana Sintética, questão 2' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    await usuario.click(screen.getByRole('button', { name: 'Corrigir o gabarito da questão 2' }))
    const caixa = await screen.findByRole('alertdialog', { name: 'Corrigir o gabarito da questão 2' })
    await within(caixa).findByRole('radio', { name: 'C' })
    expect(within(caixa).getAllByRole('radio').some((radio) => (radio as HTMLInputElement).checked)).toBe(false)
    expect(within(caixa).getByText('Gabarito novo').nextElementSibling?.textContent).toBe('a escolher')
  })

  it('as contestações moram na aba Resumo: nas outras abas a tela nem as pede', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await screen.findByRole('region', { name: 'Abra estes 2 antes de aprovar' })
    expect(screen.queryByRole('region', { name: 'Contestações abertas' })).toBeNull()
    expect(rede.chamadas.some((chamada) => chamada.caminho.endsWith('/contestacoes'))).toBe(false)
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Resumo' }))
    expect(await screen.findByRole('region', { name: 'Contestações abertas' })).toBeTruthy()
    expect(await screen.findByText('Nenhuma contestação nesta atividade.')).toBeTruthy()
  })
})

describe('Revisar a correção: a função suspensa na escola (D60; AIA da correção, 1.7)', () => {
  const AVISO = 'A coordenação suspendeu a função "Correção de objetiva" nesta escola. Esta correção fica esperando e pode ser aprovada quando a função voltar; por ora, só pode ser rejeitada. Fale com a coordenação para saber quando ela volta.'
  const PARADA = 'A aprovação está parada: a função está suspensa nesta escola.'
  const liberado = () => ok(lote({ abertos: [ANA, BRUNO], podeAprovar: true }))
  const rejeitar = () => within(barra()).getByRole('button', { name: 'Rejeitar a correção' }) as HTMLButtonElement

  it('o lote pendente diz que só se rejeita: o botão oficial fica desligado mesmo com tudo aberto, e o de rejeitar continua', async () => {
    const rede = fakeNetwork()
    instalar(rede, liberado, {}, () => timeCom('correcao_de_objetiva'))
    montar()
    expect(await screen.findByText(AVISO)).toBeTruthy()
    expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(true)
    expect(barra().textContent).toContain(PARADA)
    expect(barra().textContent).not.toContain('a aprovação está liberada')
    expect(rejeitar().disabled).toBe(false)
  })

  it('a suspensão de outra função não mexe na tela: sem aviso, e o botão liga', async () => {
    const rede = fakeNetwork()
    instalar(rede, liberado, {}, () => timeCom('adaptacao'))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await waitFor(() => expect(rede.chamadas.some((chamada) => chamada.caminho === '/v1/time')).toBe(true))
    expect(screen.queryByText(AVISO)).toBeNull()
    expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(false)
  })

  it('o lote já aprovado não ganha o aviso: ele continua valendo', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let decididaPorOutraAba = false
    instalar(rede, () => (decididaPorOutraAba ? ok(lote({ abertos: [ANA, BRUNO], estado: 'aprovada' })) : liberado()), {}, () => timeCom('correcao_de_objetiva'))
    rede.responderPor(`/v1/entregas/${ENTREGA}/decidir`, () => {
      decididaPorOutraAba = true
      return erro(409, 'ENTREGA_JA_DECIDIDA')
    })
    montar()
    // O aviso no lote ainda pendente prova que o time já foi lido: a ausência de depois não é leitura que não chegou.
    expect(await screen.findByText(AVISO)).toBeTruthy()
    await usuario.click(rejeitar())
    const dialogo = await screen.findByRole('alertdialog')
    await usuario.type(within(dialogo).getByRole('textbox'), 'Justificativa sintética da rejeição')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Rejeitar a correção' }))
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Aprovação do lote' })).toBeNull())
    expect(screen.queryByText(AVISO)).toBeNull()
  })

  it('a suspensão que chegou depois de a tela abrir: a API recusa, a tela diz que nada foi aprovado, relê o time e desliga o botão', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    let suspensa = false
    instalar(rede, liberado, {}, () => (suspensa ? timeCom('correcao_de_objetiva') : timeCom()))
    rede.responderPor(`/v1/entregas/${ENTREGA}/aprovar-lote`, () => {
      suspensa = true
      return erro(409, 'FUNCAO_SUSPENSA')
    })
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await waitFor(() => expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(false))
    await usuario.click(botaoDeAprovar())
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Aprovar 28 correções' }))
    await waitFor(() => expect(screen.getAllByRole('status').map((s) => s.textContent)).toContain('Nada foi aprovado. Fale com a coordenação.'))
    expect(await screen.findByText(AVISO)).toBeTruthy()
    expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(true)
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})

/** O lote de uma atividade com discursivas (discursiva-e-redacao, 14.0): as contas do servidor, lidas do `GET`, e quantas esperam a professora em cada questão. */
function loteComDiscursivas(pendentes: Readonly<Record<string, number>>, mudanca: Parameters<typeof lote>[0] = { abertos: [ANA, BRUNO], podeAprovar: false }, discursivas: unknown = undefined) {
  const quantas = Object.values(pendentes).reduce((soma, atual) => soma + atual, 0)
  return {
    ...lote({ ...mudanca, podeAprovar: mudanca.podeAprovar === true && quantas === 0 }),
    discursivasPendentes: pendentes,
    discursivas: discursivas ?? { corrigidas: 12, emBranco: 2, cega: true, corrigidasPor: [{ id: id(31), nome: 'Marina Sintética' }, { id: id(32), nome: null }] },
  }
}

describe('Revisar a correção: o que falta das discursivas e o diálogo de aprovar (discursiva-e-redacao, 14.0; RF15)', () => {
  it.each([
    [{ '3': 1, '4': 0 }, 'Falta 1 discursiva'],
    [{ '3': 2, '4': 1 }, 'Faltam 3 discursivas'],
  ])('com %j esperando, o botão de aprovar fica desligado e a barra diz "%s", somando as questões', async (pendentes, texto) => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas(pendentes)))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    const contador = barra().querySelector('[data-contador-dos-destaques]')
    expect(contador?.textContent).toContain(`${texto}.`)
    expect(contador?.textContent).toContain('Corrija as discursivas que faltam para liberar a aprovação.')
    expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(true)
    // O leitor de tela lê o porquê junto do botão desligado.
    expect(botaoDeAprovar().getAttribute('aria-describedby')).toBe(contador?.id)
  })

  it('sem discursiva esperando, a barra não fala em discursiva e o botão liga', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas({ '3': 0 }, { abertos: [ANA, BRUNO], podeAprovar: true })))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    expect(barra().textContent).not.toMatch(/Falta/)
    expect((botaoDeAprovar() as HTMLButtonElement).disabled).toBe(false)
  })

  it('o diálogo mostra a atividade, quantas discursivas foram corrigidas e ficaram em branco, se foi às cegas e quem corrigiu, e o que chega ao aluno', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas({ '3': 0 }, { abertos: [ANA, BRUNO], podeAprovar: true })))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await usuario.click(botaoDeAprovar())
    const dialogo = await screen.findByRole('alertdialog')
    const texto = dialogo.textContent ?? ''
    for (const parte of ['Atividade de estequiometria', 'Discursivas corrigidas', '12', 'Discursivas em branco', '2', 'Correção às cegas', 'Sim, todas sem o nome do aluno', 'Corrigidas por', 'Marina Sintética']) expect(texto).toContain(parte)
    // Quem saiu da escola não tem nome: a frase diz isso, e nunca mostra o id.
    expect(texto).not.toContain(id(32))
    expect(texto).toContain('os níveis e a devolutiva que você escreveu chegam aos alunos da turma')
  })

  it('a aprovação que falha por motivo desconhecido diz que nada foi publicado, deixa o lote pendente e não marca aprovado, nem enquanto o pedido está no ar', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas({ '3': 0 }, { abertos: [ANA, BRUNO], podeAprovar: true })))
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(`/v1/entregas/${ENTREGA}/aprovar-lote`, () => new Promise<FakeResponse>((resolver) => (liberar = resolver)))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await usuario.click(botaoDeAprovar())
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Aprovar 28 correções' }))
    // Com o pedido no ar (D56): nada foi marcado como aprovado antes da resposta. O lote segue pendente, a barra de aprovação segue na tela, e a confirmação não aparece.
    await waitFor(() => expect(rede.chamadas.some((chamada) => chamada.caminho.endsWith('/aprovar-lote'))).toBe(true))
    expect(document.querySelector('[data-situacao-do-lote="pendente"]')).not.toBeNull()
    expect(document.querySelector('[data-situacao-do-lote="aprovada"]')).toBeNull()
    expect(screen.getByRole('group', { name: 'Aprovação do lote', hidden: true })).toBeTruthy()
    expect(document.body.textContent).not.toContain('Validação registrada')
    await act(async () => liberar(erro(500, 'ERRO_INTERNO')))
    const dialogo = await screen.findByRole('alertdialog')
    await waitFor(() => expect(dialogo.textContent).toContain('Não foi possível aprovar. Nada foi publicado. Tente de novo em instantes.'))
    expect(document.body.textContent).not.toContain('Validação registrada')
    expect(document.querySelector('[data-situacao-do-lote="pendente"]')).not.toBeNull()
    expect(screen.getByRole('group', { name: 'Aprovação do lote', hidden: true })).toBeTruthy()
  })

  it('a região "Questões discursivas" diz quem corrigiu, sem o id de quem saiu da escola, e não leva assinatura nem selo de IA', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas({ '3': 1 })))
    montar()
    const regiao = await screen.findByRole('region', { name: 'Questões discursivas' })
    expect(regiao.textContent).toContain(`Corrigidas por Marina Sintética e ${AUTOR_QUE_SAIU}.`)
    expect(regiao.textContent).not.toContain(id(32))
    expect(regiao.querySelector('[data-selo-ia]')).toBeNull()
    expect(regiao.textContent).not.toContain('Assistente · correção de objetiva')
  })

  it('o servidor que recusa por discursiva pendente atualiza a tela com o aviso, sem erro cru', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas({ '3': 0 }, { abertos: [ANA, BRUNO], podeAprovar: true })))
    rede.responderPor(`/v1/entregas/${ENTREGA}/aprovar-lote`, erro(409, 'DISCURSIVAS_PENDENTES'))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await usuario.click(botaoDeAprovar())
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Aprovar 28 correções' }))
    await waitFor(() => expect(screen.getAllByRole('status').map((s) => s.textContent)).toContain('Ainda há discursiva esperando a sua correção. A tela foi atualizada: corrija o que falta e aprove de novo.'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})

describe('Revisar a correção: a atividade sem objetiva, a redação (discursiva-e-redacao, 14.0; Tech Spec §7b(d))', () => {
  const redacao = (mudanca: Parameters<typeof lote>[0] = { podeAprovar: true }) => ({
    ...loteComDiscursivas({ '1': 0 }, mudanca),
    resumo: { alunosDaTurma: 30, corrigidos: 0, questoes: 0, mediaDeAcertos: 0, distribuicao: [], porHabilidade: [], porQuestao: [] },
    destaques: [],
    outras: [],
    destaquesAbertos: 0,
  })

  it('não mostra "0 de 0", resumo de acerto, aba de resumo nem a assinatura de correção por IA; a correção é da professora', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(redacao()))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    const corpo = document.body.textContent ?? ''
    expect(corpo).not.toContain('0 de 0')
    expect(corpo).not.toContain('Acerto médio')
    expect(corpo).not.toContain('Assistente · correção de objetiva')
    expect(document.querySelector('[data-selo-ia]')).toBeNull()
    expect(screen.queryByRole('tab', { name: /Resumo/ })).toBeNull()
    expect(corpo).toContain('Você corrigiu as discursivas, resposta por resposta.')
    // O que a professora aprova são as discursivas que ela corrigiu, e nenhum cartão fala em destaque ou em "Corrigidas 0".
    expect(within(barra()).getByRole('button', { name: 'Aprovar 12 correções' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'Números da correção' }).textContent).toContain('Discursivas corrigidas')
    expect(corpo).not.toContain('Destaques abertos')
    expect(corpo).not.toContain('Nenhuma correção destacada')
    expect(screen.queryByRole('tablist')).toBeNull()
  })

  it('o diálogo diz o que chega ao aluno sem falar em diagnóstico por habilidade', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(redacao()))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await usuario.click(within(barra()).getByRole('button', { name: /^Aprovar/ }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo.textContent).toContain('Os níveis e a devolutiva que você escreveu chegam aos alunos da turma.')
    expect(dialogo.textContent).not.toContain('diagnóstico por habilidade')
    expect(dialogo.textContent).not.toContain('0 de 0')
    expect(dialogo.textContent).not.toContain('Destaques abertos')
    expect(dialogo.textContent).not.toContain('alunos responderam')
    expect(dialogo.textContent).toContain('Discursivas corrigidas')
  })

  it('o diálogo de rejeitar não fala em diagnóstico, gabarito nem aba Resumo: manda corrigir a resposta em "Questões discursivas"', async () => {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    instalar(rede, () => ok(redacao()))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await usuario.click(within(barra()).getByRole('button', { name: 'Rejeitar a correção' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo.textContent).toContain('Nenhum aluno recebe estas correções.')
    expect(dialogo.textContent).toContain('Questões discursivas')
    expect(dialogo.textContent).not.toMatch(/diagn[óo]stico|gabarito|aba Resumo/i)
  })

  it('a atividade mista segue com o resumo da objetiva e a assinatura da correção', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas({ '3': 0 }, { abertos: [ANA, BRUNO], podeAprovar: true })))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    expect(screen.getByText('Assistente · correção de objetiva')).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Resumo/ })).toBeTruthy()
    expect(document.body.textContent).toContain('Acerto médio')
  })
})

describe('Revisar a correção: "Rever correção" depois de aprovada (discursiva-e-redacao, 14.0; RF16)', () => {
  const REF_DA_ANA = 'a'.repeat(32)
  const REF_EM_BRANCO = 'b'.repeat(32)
  const CORRECAO = { niveis: [2, 1], devolutiva: 'Bom raciocínio.', corrigidaEm: ABERTO_EM, aprovada: true }
  const respostasDa3 = {
    cega: true,
    revelada: true,
    questao: { formato: 'discursiva', enunciado: 'Explique.', limiteDeCaracteres: 800, rubrica: { criterios: [{ nome: 'A', niveis: [{ nome: '0', descricao: 'x' }, { nome: '1', descricao: 'y' }, { nome: '2', descricao: 'z' }] }, { nome: 'B', niveis: [{ nome: '0', descricao: 'x' }, { nome: '1', descricao: 'y' }] }] } },
    respostas: [
      { ref: REF_DA_ANA, ordem: 1, texto: 'Texto sintético.', emBranco: false, correcao: CORRECAO, aluno: { id: ANA, nome: 'Ana Sintética' } },
      { ref: REF_EM_BRANCO, ordem: 2, texto: '', emBranco: true },
    ],
  }
  const caminhoDoPut = (ref: string) => `/v1/atividades-aplicadas/${ATIVIDADE}/discursivas/3/respostas/${ref}`

  function aprovada() {
    const usuario = userEvent.setup()
    const rede = fakeNetwork()
    const corpos: string[] = []
    instalar(rede, () => ok(loteComDiscursivas({ '3': 0 }, { abertos: [ANA, BRUNO], estado: 'aprovada' })))
    rede.responderPor(`/v1/atividades-aplicadas/${ATIVIDADE}/discursivas/3/respostas`, ok(respostasDa3))
    rede.responderPor(caminhoDoPut(REF_DA_ANA), ok({ ref: REF_DA_ANA, correcao: { ...CORRECAO, aprovada: false }, aluno: { id: ANA, nome: 'Ana Sintética' } }))
    const daRede = vi.mocked(fetch)
    vi.stubGlobal('fetch', (caminho: string, opcoes: RequestInit = {}) => {
      if (opcoes.method === 'PUT') corpos.push(String(opcoes.body))
      return daRede(caminho, opcoes)
    })
    return { usuario, rede, corpos }
  }
  const puts = (rede: FakeNetwork) => rede.chamadas.filter((chamada) => chamada.metodo === 'PUT')

  it('a confirmação diz o aluno, a questão, que ele segue lendo a versão anterior e que o lote volta a esperar; só depois dela sai o pedido com `reabrir`', async () => {
    const { usuario, rede, corpos } = aprovada()
    montar()
    await screen.findByRole('region', { name: 'Rever correção' })
    // Depois de aprovado, quem corrige é a seção "Rever correção": a de "Questões discursivas" (com os links de corrigir) é do lote pendente.
    expect(screen.queryByRole('region', { name: 'Questões discursivas' })).toBeNull()
    // A lista da questão (com o texto da turma) só é lida quando a professora a abre.
    expect(rede.chamadas.filter((chamada) => chamada.caminho.endsWith('/respostas'))).toHaveLength(0)
    await usuario.click(screen.getByRole('button', { name: /Questão 3/ }))
    await usuario.click(await screen.findByRole('button', { name: 'Rever correção de Ana Sintética, questão 3' }))
    const dialogo = await screen.findByRole('alertdialog')
    for (const parte of ['Ana Sintética', 'Questão', '3', 'Segue lendo a versão anterior até você aprovar de novo', 'Volta a esperar a sua aprovação']) expect(dialogo.textContent).toContain(parte)
    // Abrir o diálogo não grava nada: a reabertura só sai na confirmação.
    expect(puts(rede)).toHaveLength(0)
    await usuario.click(within(dialogo).getByRole('button', { name: 'Reabrir a correção' }))
    await waitFor(() => expect(puts(rede)).toHaveLength(1))
    expect(puts(rede)[0]?.caminho).toBe(caminhoDoPut(REF_DA_ANA))
    // A versão seguinte nasce igual: o pedido leva os níveis e a devolutiva como estão, com `reabrir`.
    expect(JSON.parse(corpos[0] ?? '{}')).toEqual({ niveis: [2, 1], devolutiva: 'Bom raciocínio.', reabrir: true })
    await waitFor(() => expect(screen.getAllByRole('status').map((s) => s.textContent).join(' ')).toContain('Correção reaberta.'))
  })

  it('cancelar não grava nada e o clique duplo em "Reabrir a correção" manda uma reabertura só', async () => {
    const { usuario, rede } = aprovada()
    montar()
    await screen.findByRole('region', { name: 'Rever correção' })
    await usuario.click(screen.getByRole('button', { name: /Questão 3/ }))
    await usuario.click(await screen.findByRole('button', { name: 'Rever correção de Ana Sintética, questão 3' }))
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(puts(rede)).toHaveLength(0)
    await usuario.click(screen.getByRole('button', { name: 'Rever correção de Ana Sintética, questão 3' }))
    const confirmar = within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Reabrir a correção' })
    await act(async () => {
      fireEvent.click(confirmar)
      fireEvent.click(confirmar)
    })
    await waitFor(() => expect(puts(rede)).toHaveLength(1))
  })

  it('a resposta sem nome (correção às cegas) aparece como "Resposta N", e a em branco também pode ser reaberta', async () => {
    const { usuario } = aprovada()
    montar()
    await screen.findByRole('region', { name: 'Rever correção' })
    await usuario.click(screen.getByRole('button', { name: /Questão 3/ }))
    expect(await screen.findByRole('button', { name: 'Rever correção de Resposta 2, questão 3' })).toBeTruthy()
    expect(document.body.textContent).not.toContain(REF_EM_BRANCO)
  })

  it('o lote ainda pendente não mostra "Rever correção"', async () => {
    const rede = fakeNetwork()
    instalar(rede, () => ok(loteComDiscursivas({ '3': 1 })))
    montar()
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    expect(screen.queryByRole('region', { name: 'Rever correção' })).toBeNull()
  })
})

describe('Revisar a correção: a prova no papel com discursiva (assistente-e-papel-na-discursiva, 12.0; `cenarios.md` §6)', () => {
  const LANCAMENTO = `/lancar-discursivas/${ATIVIDADE}`
  /** O lote do papel: o `modo` é o da API, e nenhum aluno traz `origem` (a prova sem objetiva não grava resposta). */
  const doPapel = (pendentes: Readonly<Record<string, number>>, mudanca?: Parameters<typeof lote>[0], discursivas: unknown = { corrigidas: 12, emBranco: 2, cega: false, corrigidasPor: [{ id: id(31), nome: 'Marina Sintética' }] }) => ({
    ...loteComDiscursivas(pendentes, mudanca, discursivas),
    modo: 'papel_foto',
  })

  async function abrir(doLote: unknown) {
    const rede = fakeNetwork()
    instalar(rede, () => ok(doLote))
    const localizacao = montar()
    await screen.findByRole('heading', { level: 1 })
    return { rede, localizacao }
  }

  it('o que falta leva ao lançamento, pela barra e pela região: nenhum link para a correção resposta por resposta', async () => {
    const usuario = userEvent.setup()
    const { localizacao } = await abrir(doPapel({ '3': 2, '4': 1 }, { abertos: [ANA, BRUNO] }))
    const regiao = await screen.findByRole('region', { name: 'Questões discursivas' })
    expect(within(regiao).getByText(/você lê a folha e lança/)).toBeTruthy()
    expect(within(regiao).queryByRole('link', { name: /^Corrigir/ })).toBeNull()
    expect(within(regiao).getByRole('link', { name: 'Lançar as discursivas' }).getAttribute('href')).toBe(LANCAMENTO)
    const faltam = within(barra()).getByRole('link', { name: 'Faltam 3 discursivas' })
    expect(faltam.getAttribute('href')).toBe(LANCAMENTO)
    expect(barra().querySelector('[data-discursivas-que-faltam]')?.textContent).toBe('Faltam 3 discursivas. ')
    await usuario.click(faltam)
    expect(localizacao.history.at(-1)).toBe(LANCAMENTO)
  })

  it('na prova sem objetiva, o topo e o porquê do botão desligado falam do lançamento pela folha, e nada fala em "resposta por resposta"', async () => {
    const doLote = doPapel({ '3': 2 }, { abertos: [] })
    await abrir({ ...doLote, resumo: { ...doLote.resumo, questoes: 0, porQuestao: [], porHabilidade: [], distribuicao: [] }, destaques: [], outras: [], destaquesAbertos: 0 })
    expect(await screen.findByText(/pela folha, aluno por aluno\. Nada chega/)).toBeTruthy()
    expect(document.body.textContent).not.toContain('resposta por resposta')
    expect(barra().textContent).toContain('Lance as discursivas que faltam para liberar a aprovação.')
    // D55: nenhuma frase da tela do papel fala em nota, conceito ou pontuação.
    expect(document.body.textContent).not.toMatch(VOCABULARIO_DE_NOTA)
  })

  it('com destaque fechado e discursiva faltando, o porquê diz as duas coisas, com "lance"', async () => {
    await abrir(doPapel({ '3': 2 }, { abertos: [] }))
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    expect(barra().textContent).toContain('Abra os 2 destaques que faltam e lance as discursivas que faltam para liberar a aprovação.')
  })

  it('a prova online segue como era: o "Faltam" é texto, e os links são os da correção', async () => {
    await abrir({ ...loteComDiscursivas({ '3': 2 }), modo: 'online_objetiva' })
    const regiao = await screen.findByRole('region', { name: 'Questões discursivas' })
    expect(within(regiao).getByText(/resposta por resposta/)).toBeTruthy()
    expect(within(regiao).getByRole('link', { name: 'Corrigir a questão 3' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Rever correção' })).toBeNull()
    expect(within(regiao).queryByRole('link', { name: 'Lançar as discursivas' })).toBeNull()
    expect(within(barra()).queryByRole('link', { name: /Falta/ })).toBeNull()
  })

  it('o diálogo mostra as corrigidas, as em branco e que não há correção cega, antes de qualquer pedido', async () => {
    const usuario = userEvent.setup()
    const { rede } = await abrir(doPapel({ '3': 0 }, { abertos: [ANA, BRUNO], podeAprovar: true }))
    await screen.findByRole('group', { name: 'Aprovação do lote' })
    await usuario.click(botaoDeAprovar())
    const texto = (await screen.findByRole('alertdialog')).textContent ?? ''
    for (const parte of ['Discursivas corrigidas12', 'Discursivas em branco2', 'Correção às cegasSem correção cega: no papel você lança pelo nome']) expect(texto).toContain(parte)
    // Nada falta nem está aprovado: a barra não tem o "Faltam", e não há "Rever correção".
    expect(barra().querySelector('[data-discursivas-que-faltam]')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Rever correção' })).toBeNull()
    expect(rede.chamadas.filter((chamada) => chamada.caminho.endsWith('/aprovar-lote'))).toHaveLength(0)
  })

  it('aprovado, não há "Rever correção" resposta por resposta: a região leva ao lançamento', async () => {
    const { rede } = await abrir(doPapel({ '3': 0 }, { abertos: [ANA, BRUNO], estado: 'aprovada' }))
    const regiao = await screen.findByRole('region', { name: 'Rever correção' })
    expect(within(regiao).getByRole('link', { name: 'Lançar as discursivas' }).getAttribute('href')).toBe(LANCAMENTO)
    expect(within(regiao).queryByRole('button', { name: /Questão 3/ })).toBeNull()
    expect(within(regiao).getByText(/no lançamento do aluno/)).toBeTruthy()
    expect(rede.chamadas.filter((chamada) => chamada.caminho.endsWith('/respostas'))).toHaveLength(0)
  })

  it('a prova online aprovada tem o "Rever correção" resposta por resposta, sem o caminho do lançamento', async () => {
    await abrir({ ...loteComDiscursivas({ '3': 0 }, { abertos: [ANA, BRUNO], estado: 'aprovada' }), modo: 'online_objetiva' })
    const regiao = await screen.findByRole('region', { name: 'Rever correção' })
    expect(within(regiao).getByRole('button', { name: /Questão 3/ })).toBeTruthy()
    expect(screen.getAllByRole('region', { name: 'Rever correção' })).toHaveLength(1)
    expect(screen.queryByRole('link', { name: 'Lançar as discursivas' })).toBeNull()
  })

  it('a prova online aprovada, sem discursiva, não tem "Rever correção" nem lançamento', async () => {
    await abrir({ ...lote({ estado: 'aprovada', abertos: [ANA, BRUNO] }), modo: 'online_objetiva' })
    await screen.findAllByText('Ana Sintética')
    expect(screen.queryByRole('region', { name: 'Rever correção' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Lançar as discursivas' })).toBeNull()
  })

  it('a prova no papel só de objetiva não ganha nada disso', async () => {
    await abrir({ ...lote({ estado: 'aprovada', abertos: [ANA, BRUNO] }), modo: 'papel_foto' })
    await screen.findAllByText('Ana Sintética')
    expect(screen.queryByRole('region', { name: 'Rever correção' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Lançar as discursivas' })).toBeNull()
  })
})
