// @vitest-environment jsdom
import { CHAVES_DE_FUNCAO, FUNCOES, MOTIVOS_DA_TURMMA, NOME_DO_MOTIVO_DA_TURMMA, type FuncaoDaEscolaNaOperacao, type FuncaoDaOperacao } from '@educa/shared'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { escolaDoPainel, fakeNetwork, janelaDe, renderOperacaoScreen, setupOperacaoScreen, type FakeNetwork, type FakeResponse } from '../__fixtures__/render-operacao-screen'
import { TEXTO_DA_ESCOLA_QUE_NAO_EXISTE } from '../textos'
import { Funcoes } from './Funcoes'

/**
 * A aba Funções da Operação (agentes, F11, 12.0; RF8 e RF10): os quatro estados, a busca da escola, as três linhas por função
 * com cada botão só no que existe, as confirmações (a abrangência com o número de escolas da API, o efeito, o motivo em português),
 * o 429, o clique duplo e o `NAO_ENCONTRADO` com o diálogo aberto. A rede é falsa e tudo o mais é o código de verdade. O espaço
 * de verdade, o foco, a rolagem, o axe e o banco são do e2e (`e2e/operacao-funcoes.spec.ts`).
 */
setupOperacaoScreen()

beforeEach(() => {
  janelaDe(1366)
  // O `jsdom` não implementa o `dialog` modal: o teste instala o `showModal` e o `close`.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})
afterEach(() => vi.restoreAllMocks())

const OPERADOR = 'operadora-exemplo'
const SUSPENSA = { suspensaEm: '2026-12-10T14:00:00.000Z', motivo: 'incidente', suspensaPor: OPERADOR } as const
const ESCOLA = escolaDoPainel(1, { nome: 'Colégio Aurora' })
const OUTRA = escolaDoPainel(2, { nome: 'Escola Bela Vista' })

const funcaoDaOperacao = (chave: (typeof CHAVES_DE_FUNCAO)[number], extra: Partial<FuncaoDaOperacao> = {}): FuncaoDaOperacao => ({ chave, nome: FUNCOES[chave].nome, emTodas: null, ...extra })
const funcaoDaEscola = (chave: (typeof CHAVES_DE_FUNCAO)[number], extra: Partial<FuncaoDaEscolaNaOperacao> = {}): FuncaoDaEscolaNaOperacao => ({
  ...funcaoDaOperacao(chave),
  naEscola: null,
  pelaCoordenacao: null,
  ...extra,
})
const listaEmTodas = (suspensas: Partial<Record<(typeof CHAVES_DE_FUNCAO)[number], Partial<FuncaoDaOperacao>>> = {}): FakeResponse => ({
  status: 200,
  corpo: { funcoes: CHAVES_DE_FUNCAO.map((chave) => funcaoDaOperacao(chave, suspensas[chave])) },
})
const listaDaEscola = (suspensas: Partial<Record<(typeof CHAVES_DE_FUNCAO)[number], Partial<FuncaoDaEscolaNaOperacao>>> = {}): FakeResponse => ({
  status: 200,
  corpo: { funcoes: CHAVES_DE_FUNCAO.map((chave) => funcaoDaEscola(chave, suspensas[chave])) },
})
const escolas = (itens = [ESCOLA, OUTRA], total = itens.length): FakeResponse => ({ status: 200, corpo: { itens, pagina: 1, total } })
const FALHA_503: FakeResponse = { status: 503, corpo: { erro: { codigo: 'INDISPONIVEL_TENTE_DE_NOVO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } }
const NAO_ENCONTRADO: FakeResponse = { status: 404, corpo: { erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000002' } } }

const pelaConversa = FUNCOES.conversa_e_ferramentas.nome
const pelaCorrecao = FUNCOES.correcao_de_objetiva.nome

interface RotasDoCaso {
  readonly todas?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  readonly escolas?: FakeResponse
  readonly daEscola?: Readonly<Record<string, FakeResponse | (() => FakeResponse | Promise<FakeResponse>)>>
}

/** Prepara as leituras por caminho (a ordem das chamadas paralelas não importa) e monta a tela. */
function montar(rotas: RotasDoCaso = {}): { rede: FakeNetwork; tela: ReturnType<typeof renderOperacaoScreen>; escritas: () => { caminho: string; metodo: string }[] } {
  const rede = fakeNetwork()
  rede.responderPor('/v1/operacao/funcoes', () => {
    const r = rotas.todas ?? listaEmTodas()
    return typeof r === 'function' ? r() : r
  })
  rede.responderPor(/^\/v1\/operacao\/escolas\?/, rotas.escolas ?? escolas())
  for (const [id, resposta] of Object.entries(rotas.daEscola ?? {})) {
    rede.responderPor(`/v1/operacao/escolas/${id}/funcoes`, typeof resposta === 'function' ? resposta : resposta)
  }
  const tela = renderOperacaoScreen(<Funcoes />)
  return { rede, tela, escritas: () => rede.chamadas.filter(({ metodo }) => metodo === 'POST') }
}

/** O corpo JSON do `POST` cujo caminho termina assim: a rede falsa guarda o caminho, e o `fetch` guarda o resto. */
function corpoDoPost(final: string): unknown {
  const chamada = vi.mocked(fetch).mock.calls.find(([caminho, opcoes]) => String(caminho).endsWith(final) && opcoes?.method === 'POST')
  return JSON.parse(String(chamada?.[1]?.body))
}

const cartao = (nome: string) => screen.getByRole('heading', { level: 3, name: nome }).closest('li') as HTMLElement

async function escolherEscola(nome: string): Promise<void> {
  await userEvent.type(await screen.findByLabelText('Buscar escola pelo nome'), nome)
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(nome) }))
}

describe('Funções: os quatro estados e a lista em todas as escolas (RF8)', () => {
  it('carrega, e mostra as sete funções com o estado em todas; só a suspensa traz "Retomar"', async () => {
    const rede = fakeNetwork()
    const solta = rede.segurar()
    rede.responderPor(/^\/v1\/operacao\/escolas\?/, escolas())
    renderOperacaoScreen(<Funcoes />)
    expect(await screen.findByText('Carregando as escolas…')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Suspender/ })).toBeNull()
    solta.liberar(listaEmTodas({ tutor_com_o_aluno: { emTodas: SUSPENSA } }))

    expect((await screen.findAllByRole('heading', { level: 3 })).map((h) => h.textContent)).toEqual(CHAVES_DE_FUNCAO.map((chave) => FUNCOES[chave].nome))
    expect(screen.getAllByRole('button', { name: /^Suspender em todas as escolas/ })).toHaveLength(6)
    expect(screen.getAllByRole('button', { name: /^Retomar em todas as escolas/ })).toHaveLength(1)
    expect(within(cartao(FUNCOES.tutor_com_o_aluno.nome)).getByRole('button', { name: /^Retomar em todas as escolas/ })).toBeTruthy()
    expect(screen.getByText('7 funções')).toBeTruthy()
    // Em todas, uma linha por função: as colunas lado a lado são só da escola escolhida.
    expect(cartao(FUNCOES.tutor_com_o_aluno.nome).querySelector('ul')?.className).not.toContain('md:grid-cols-3')
  })

  it('o título da aba do navegador é "Funções · Operação Turmma"', async () => {
    montar()
    await screen.findAllByRole('heading', { level: 3 })
    expect(document.title).toBe('Funções · Operação Turmma')
  })

  it('a suspensa mostra desde quando, por quê (em português, sem a chave) e quem; nenhuma chave de função ou de motivo aparece', async () => {
    montar({ todas: listaEmTodas({ tutor_com_o_aluno: { emTodas: SUSPENSA } }) })
    await screen.findAllByRole('heading', { level: 3 })
    const texto = document.body.textContent
    expect(texto).toContain(`Motivo: ${NOME_DO_MOTIVO_DA_TURMMA.incidente}.`)
    expect(texto).toContain(`Suspensa por ${OPERADOR}.`)
    // "incidente" e "adaptacao" são também palavras do português (e a chave da função sem acento): ficam fora desta busca, e os que têm "_" são só chave.
    for (const chave of [...CHAVES_DE_FUNCAO, ...MOTIVOS_DA_TURMMA].filter((chave) => chave.includes('_'))) expect(texto).not.toContain(chave)
  })

  it('o erro 503 fica dentro da tela, com "Tentar de novo", e o botão lê outra vez', async () => {
    let chamada = 0
    montar({ todas: () => (++chamada <= 2 ? FALHA_503 : listaEmTodas()) })
    expect((await screen.findByRole('alert', {}, { timeout: 4000 })).textContent).toBe('O Turmma está indisponível agora. Tente de novo em instantes.')
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect((await screen.findAllByRole('heading', { level: 3 })).length).toBe(7)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('sem nenhuma escola no sistema, o vazio convida, diz que a suspensão em todas vale para a que vier e leva a Escolas', async () => {
    const { tela } = montar({ escolas: escolas([], 0) })
    expect(await screen.findByText('Nenhuma escola criada ainda.')).toBeTruthy()
    expect(screen.getByText('A suspensão em todas as escolas vale também para as que forem criadas depois.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Ir para Escolas' }))
    expect(tela.navegou).toEqual(['/operacao'])
  })

  it('o erro da lista de escolas fica dentro da tela, com "Tentar de novo", e o botão lê outra vez', async () => {
    let chamada = 0
    const rede = fakeNetwork()
    rede.responderPor('/v1/operacao/funcoes', listaEmTodas())
    rede.responderPor(/^\/v1\/operacao\/escolas\?/, () => (++chamada <= 2 ? FALHA_503 : escolas()))
    renderOperacaoScreen(<Funcoes />)
    expect((await screen.findByRole('alert', {}, { timeout: 4000 })).textContent).toBe('O Turmma está indisponível agora. Tente de novo em instantes.')
    expect(screen.queryByLabelText('Buscar escola pelo nome')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByLabelText('Buscar escola pelo nome')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('enquanto o número de escolas não chegou, os botões de "em todas" ficam desligados; com ele, ligam', async () => {
    const rede = fakeNetwork()
    rede.responderPor('/v1/operacao/funcoes', listaEmTodas())
    const solta = rede.segurar()
    renderOperacaoScreen(<Funcoes />)
    const botoes = await screen.findAllByRole('button', { name: /^Suspender em todas as escolas/ })
    expect(botoes).toHaveLength(7)
    for (const botao of botoes) expect((botao as HTMLButtonElement).disabled).toBe(true)
    solta.liberar(escolas())
    await waitFor(() => {
      for (const botao of screen.getAllByRole('button', { name: /^Suspender em todas as escolas/ })) expect((botao as HTMLButtonElement).disabled).toBe(false)
    })
  })
})

describe('Funções: a busca da escola', () => {
  it('acha pelo nome, sem acento nem caixa, e mostra quantas achou', async () => {
    montar()
    const campo = await screen.findByLabelText('Buscar escola pelo nome')
    // Sem nada digitado a busca não lista escola nem conta o que leu: com as escolas todas lidas não há "Ler mais" a oferecer.
    expect(screen.queryByRole('button', { name: /Colégio Aurora/ })).toBeNull()
    expect(screen.queryByText(/^Lidas /)).toBeNull()
    await userEvent.type(campo, 'colegio aur')
    expect(await screen.findByRole('button', { name: /Colégio Aurora/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Escola Bela Vista/ })).toBeNull()
    expect(screen.getByText('1 escola achada.')).toBeTruthy()
    expect(screen.getByText('Lidas 2 escolas de 2.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ler mais escolas' })).toBeNull()
  })

  it('a que não está entre as lidas diz isso, e "Ler mais escolas" lê a página seguinte e acha', async () => {
    const rede = fakeNetwork()
    rede.responderPor('/v1/operacao/funcoes', listaEmTodas())
    rede.responderPor('/v1/operacao/escolas?pagina=1&ordem=nome', escolas([ESCOLA], 40))
    let soltarPagina2: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor('/v1/operacao/escolas?pagina=2&ordem=nome', () => new Promise<FakeResponse>((resolver) => (soltarPagina2 = resolver)))
    renderOperacaoScreen(<Funcoes />)
    const campo = await screen.findByLabelText('Buscar escola pelo nome')
    // Sem nada digitado, a leitura e o "Ler mais" já aparecem, porque há mais escolas que as lidas.
    expect(await screen.findByText('Lidas 1 escola de 40.')).toBeTruthy()
    expect(screen.queryByText('Nenhuma escola lida tem esse nome.')).toBeNull()
    await userEvent.type(campo, 'Zélia')
    expect(await screen.findByText('Nenhuma escola lida tem esse nome.')).toBeTruthy()
    expect(screen.getByText('Lidas 1 escola de 40.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Ler mais escolas' }))
    // Enquanto a página seguinte não chega, o botão diz que está lendo e não aceita outro clique.
    expect(((await screen.findByRole('button', { name: 'Lendo…' })) as HTMLButtonElement).disabled).toBe(true)
    soltarPagina2({ status: 200, corpo: { itens: [escolaDoPainel(3, { nome: 'Zélia Gattai' })], pagina: 2, total: 40 } })
    expect(await screen.findByRole('button', { name: /Zélia Gattai/ })).toBeTruthy()
    // Lidas 26 de 40 numa página de 25: a de número 2 já cobre o total, e o botão sai.
    expect(await screen.findByText('Lidas 2 escolas de 40.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ler mais escolas' })).toBeNull()
    expect(rede.chamadas.filter(({ caminho }) => caminho.startsWith('/v1/operacao/escolas?')).map(({ caminho }) => caminho)).toEqual([
      '/v1/operacao/escolas?pagina=1&ordem=nome',
      '/v1/operacao/escolas?pagina=2&ordem=nome',
    ])
  })

  it('a leitura de "Ler mais" que falha mostra o erro e deixa as escolas já lidas à mão', async () => {
    const rede = fakeNetwork()
    rede.responderPor('/v1/operacao/funcoes', listaEmTodas())
    rede.responderPor('/v1/operacao/escolas?pagina=1&ordem=nome', escolas([ESCOLA], 40))
    rede.responderPor('/v1/operacao/escolas?pagina=2&ordem=nome', FALHA_503)
    renderOperacaoScreen(<Funcoes />)
    await userEvent.type(await screen.findByLabelText('Buscar escola pelo nome'), 'Colégio')
    await userEvent.click(await screen.findByRole('button', { name: 'Ler mais escolas' }))
    expect((await screen.findByRole('alert', {}, { timeout: 4000 })).textContent).toBe('O Turmma está indisponível agora. Tente de novo em instantes.')
    expect(screen.getByRole('button', { name: /Colégio Aurora/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })

  const achadas = () => screen.queryByRole('list', { name: 'Escolas achadas' })
  const caixaDasAchadas = () => achadas()?.closest('[tabindex="-1"]')
  // Fechar é esconder a partir de 768 px (`md:hidden`). O `jsdom` não aplica o CSS: o que se confere é a classe.
  const fechada = () => caixaDasAchadas()?.classList.contains('md:hidden')
  async function buscarDuas(): Promise<HTMLElement> {
    montar()
    const campo = await screen.findByLabelText('Buscar escola pelo nome')
    await userEvent.type(campo, 'col')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'a')
    expect(within(await screen.findByRole('list', { name: 'Escolas achadas' })).getAllByRole('button')).toHaveLength(2)
    return campo
  }

  it('o Tab do campo para a primeira achada mantém a caixa, e o Enter escolhe', async () => {
    await buscarDuas()
    await userEvent.tab()
    expect(document.activeElement?.textContent).toContain('Colégio Aurora')
    expect(fechada()).toBe(false)
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Funções na escola Colégio Aurora' })))
  })

  it('o Tab que sai da caixa a fecha', async () => {
    await buscarDuas()
    await userEvent.tab()
    await userEvent.tab()
    expect(fechada()).toBe(false)
    await userEvent.tab()
    expect(fechada()).toBe(true)
    // Segue no documento e sem `hidden`: abaixo de 768 px ela está no fluxo, e sair faria o que vem depois subir debaixo do dedo.
    expect(caixaDasAchadas()?.classList.contains('hidden')).toBe(false)
  })

  it('o Escape numa achada fecha, devolve o foco ao campo e guarda o termo', async () => {
    const campo = await buscarDuas()
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')
    expect(fechada()).toBe(true)
    expect(document.activeElement).toBe(campo)
    expect((campo as HTMLInputElement).value).toBe('a')
    // Digitar de novo, com o foco já no campo, reabre.
    await userEvent.type(campo, 'u')
    expect(fechada()).toBe(false)
  })

  it('o primeiro Escape no campo fecha sem apagar o termo; fechada, ou sem termo, o Escape segue o do navegador', async () => {
    const campo = await buscarDuas()
    // `fireEvent` devolve `false` quando o `preventDefault` foi chamado: é ele que impede o `search` de apagar o termo.
    expect(fireEvent.keyDown(campo, { key: 'Escape' })).toBe(false)
    expect(fechada()).toBe(true)
    expect(fireEvent.keyDown(campo, { key: 'Escape' })).toBe(true)
    await userEvent.clear(campo)
    expect(fireEvent.keyDown(campo, { key: 'Escape' })).toBe(true)
  })

  it('fechada pelo Tab, o clique de volta no campo reabre', async () => {
    const campo = await buscarDuas()
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    expect(fechada()).toBe(true)
    await userEvent.click(campo)
    expect(fechada()).toBe(false)
  })

  it('o "Ler mais" que se desliga ao ser acionado não fecha a caixa: o foco fica nela', async () => {
    const rede = fakeNetwork()
    rede.responderPor('/v1/operacao/funcoes', listaEmTodas())
    rede.responderPor('/v1/operacao/escolas?pagina=1&ordem=nome', escolas([ESCOLA], 40))
    rede.responderPor('/v1/operacao/escolas?pagina=2&ordem=nome', () => new Promise<FakeResponse>(() => undefined))
    renderOperacaoScreen(<Funcoes />)
    await userEvent.type(await screen.findByLabelText('Buscar escola pelo nome'), 'Colégio')
    await userEvent.click(await screen.findByRole('button', { name: 'Ler mais escolas' }))
    const lendo = (await screen.findByRole('button', { name: 'Lendo…' })) as HTMLButtonElement
    // O `jsdom` não tira o foco do botão desligado; o Chromium tira, sem destino (é o e2e que prova no navegador de verdade).
    fireEvent.focusOut(lendo, { relatedTarget: null })
    expect(fechada()).toBe(false)
    expect(document.activeElement).toBe(lendo.closest('[tabindex="-1"]'))
  })
})

describe('Funções: a escola escolhida', () => {
  const DO_NORTE = escolaDoPainel(4, { nome: 'Escola Municipal Central', rede: { id: escolaDoPainel(4).rede.id, nome: 'Rede do Norte' } })
  const DO_SUL = escolaDoPainel(5, { nome: 'Escola Municipal Central', rede: { id: escolaDoPainel(5).rede.id, nome: 'Rede do Sul' } })

  it('duas escolas de mesmo nome se distinguem pela rede: na achada, sob o título e na abrangência da confirmação', async () => {
    montar({ escolas: escolas([DO_NORTE, DO_SUL]), daEscola: { [DO_SUL.id]: listaDaEscola() } })
    await userEvent.type(await screen.findByLabelText('Buscar escola pelo nome'), 'central')
    const achadas = within(await screen.findByRole('list', { name: 'Escolas achadas' })).getAllByRole('button')
    expect(achadas.map((botao) => botao.textContent)).toEqual(['Escola Municipal CentralRede: Rede do Norte', 'Escola Municipal CentralRede: Rede do Sul'])
    await userEvent.click(achadas[1] as HTMLElement)

    expect(screen.getByText('Rede: Rede do Sul')).toBeTruthy()
    expect(screen.queryByText('Rede: Rede do Norte')).toBeNull()
    await userEvent.click(await within(await waitFor(() => cartao(pelaConversa))).findByRole('button', { name: /^Suspender nesta escola/ }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo.textContent).toContain('Só na escola Escola Municipal Central, da rede Rede do Sul')
    // Numa escola só, a dica do motivo não fala de "cada escola".
    expect(dialogo.textContent).toContain('Fica na auditoria da escola, e a coordenação o lê na Governança.')
    expect(dialogo.textContent).not.toContain('de cada escola')
  })

  it('escolhida a escola, o topo encolhe: sem a dica e sem "Ler mais" à vista, que voltam com o termo digitado', async () => {
    montar({ escolas: escolas([ESCOLA], 40), daEscola: { [ESCOLA.id]: listaDaEscola() } })
    const campo = await screen.findByLabelText('Buscar escola pelo nome')
    expect(screen.getByText(/^Sem escola escolhida/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Ler mais escolas' })).toBeTruthy()
    await escolherEscola('Colégio')
    expect(screen.queryByText(/^Sem escola escolhida/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ler mais escolas' })).toBeNull()
    expect(screen.queryByText(/^Lidas /)).toBeNull()
    await userEvent.type(campo, 'x')
    expect(screen.getByRole('button', { name: 'Ler mais escolas' })).toBeTruthy()
    expect(screen.getByText('Lidas 1 escola de 40.')).toBeTruthy()
  })

  it('o foco vai ao título ao escolher, também a mesma escola de novo, e ao campo ao voltar para todas: o botão tocado sai da tela', async () => {
    montar({ daEscola: { [ESCOLA.id]: listaDaEscola() } })
    await escolherEscola('Colégio')
    const titulo = screen.getByRole('heading', { level: 2, name: 'Funções na escola Colégio Aurora' })
    expect(document.activeElement).toBe(titulo)
    await escolherEscola('Colégio')
    expect(document.activeElement).toBe(titulo)
    await userEvent.click(screen.getByRole('button', { name: 'Ver todas as escolas' }))
    expect(document.activeElement).toBe(screen.getByLabelText('Buscar escola pelo nome'))
  })

  it('a escrita feita em A com o pedido no ar não troca a linha de B', async () => {
    // A releitura de B fica no ar: uma escrita que caísse em B não seria apagada por ela antes da asserção.
    let leiturasDeB = 0
    const { rede } = montar({ daEscola: { [ESCOLA.id]: listaDaEscola(), [OUTRA.id]: () => (++leiturasDeB === 1 ? listaDaEscola() : new Promise<FakeResponse>(() => undefined)) } })
    let soltar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/adaptacao/suspender`, () => new Promise<FakeResponse>((resolver) => (soltar = resolver)))
    await escolherEscola('Colégio')
    await userEvent.click(await within(await waitFor(() => cartao(FUNCOES.adaptacao.nome))).findByRole('button', { name: /^Suspender nesta escola/ }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${FUNCOES.adaptacao.nome}` }))
    // O pedido saiu; a pessoa fecha o diálogo e passa a B antes de a resposta chegar.
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    await escolherEscola('Bela')
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Suspender nesta escola/ })).toHaveLength(7))

    soltar({ status: 200, corpo: funcaoDaEscola('adaptacao', { naEscola: SUSPENSA }) })
    await waitFor(() => expect(screen.getByRole('status', { name: '' }).textContent).toContain('está suspensa na escola Colégio Aurora, da rede Rede Sintética.'))
    expect(screen.getByRole('heading', { level: 2, name: 'Funções na escola Escola Bela Vista' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Retomar nesta escola/ })).toBeNull()
  })
})

describe('Funções: com a escola escolhida, três linhas por função e cada botão só no que existe (RF10)', () => {
  it('as três vigentes na mesma função: em todas e nesta escola retomam; a da coordenação é só texto, sem botão', async () => {
    montar({
      daEscola: {
        [ESCOLA.id]: listaDaEscola({
          conversa_e_ferramentas: {
            emTodas: SUSPENSA,
            naEscola: { ...SUSPENSA, motivo: 'a_pedido_da_escola' },
            pelaCoordenacao: { suspensaEm: '2026-12-11T10:00:00.000Z', motivo: null },
          },
        }),
      },
    })
    await escolherEscola('Colégio')
    expect(await screen.findByRole('heading', { level: 2, name: 'Funções na escola Colégio Aurora' })).toBeTruthy()
    const dela = await waitFor(() => cartao(pelaConversa))
    expect(within(dela).getAllByRole('listitem').map((item) => item.getAttribute('data-linha-da-funcao'))).toEqual([
      'conversa_e_ferramentas:em-todas',
      'conversa_e_ferramentas:na-escola',
      'conversa_e_ferramentas:coordenacao',
    ])
    expect(within(dela).getAllByRole('button').map((botao) => botao.getAttribute('data-acao-da-funcao'))).toEqual(['conversa_e_ferramentas:em-todas', 'conversa_e_ferramentas:na-escola'])
    expect(within(dela).getByRole('button', { name: /^Retomar em todas as escolas/ })).toBeTruthy()
    expect(within(dela).getByRole('button', { name: /^Retomar nesta escola/ })).toBeTruthy()
    expect(within(dela).getByText('Sem motivo registrado.')).toBeTruthy()
    expect(within(dela).getByText('Esta tela só mostra: a escola retoma a dela.')).toBeTruthy()
    // Uma função sem nada suspenso: só "Suspender", e nenhum botão na linha da coordenação.
    const livre = cartao(pelaCorrecao)
    expect(within(livre).getAllByRole('button').map((botao) => botao.textContent)).toEqual([`Suspender em todas as escolas da função ${pelaCorrecao}`, `Suspender nesta escola da função ${pelaCorrecao}`])
    // Com a escola escolhida as três linhas ficam lado a lado a partir de 768 px.
    expect(dela.querySelector('ul')?.className).toContain('md:grid-cols-3')
  })

  it('o erro da leitura da escola fica dentro da tela, com "Tentar de novo", e o botão lê outra vez', async () => {
    let chamada = 0
    montar({ daEscola: { [ESCOLA.id]: () => (++chamada <= 2 ? FALHA_503 : listaDaEscola()) } })
    await escolherEscola('Colégio')
    expect((await screen.findByRole('alert', {}, { timeout: 4000 })).textContent).toBe('O Turmma está indisponível agora. Tente de novo em instantes.')
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect((await screen.findAllByRole('heading', { level: 3 })).length).toBe(7)
  })

  it('"Ver todas as escolas" volta à lista em todas', async () => {
    montar({ daEscola: { [ESCOLA.id]: listaDaEscola() } })
    await escolherEscola('Colégio')
    await screen.findByRole('heading', { level: 2, name: 'Funções na escola Colégio Aurora' })
    await userEvent.click(screen.getByRole('button', { name: 'Ver todas as escolas' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Funções em todas as escolas' })).toBeTruthy()
    expect(screen.queryByText('Pela coordenação')).toBeNull()
    // Sem escola escolhida não há de onde voltar.
    expect(screen.queryByRole('button', { name: 'Ver todas as escolas' })).toBeNull()
  })

  it('A e depois B, com a leitura de A segurada: a de A chega depois e não aparece em B', async () => {
    let soltarA: (resposta: FakeResponse) => void = () => undefined
    const deA = new Promise<FakeResponse>((resolver) => (soltarA = resolver))
    montar({
      daEscola: {
        [ESCOLA.id]: () => deA,
        [OUTRA.id]: listaDaEscola({ adaptacao: { naEscola: SUSPENSA } }),
      },
    })
    await escolherEscola('Colégio')
    await userEvent.click(screen.getByRole('button', { name: 'Ver todas as escolas' }))
    await escolherEscola('Bela')
    await screen.findByRole('heading', { level: 2, name: 'Funções na escola Escola Bela Vista' })
    await waitFor(() => expect(within(cartao(FUNCOES.adaptacao.nome)).getByRole('button', { name: /^Retomar nesta escola/ })).toBeTruthy())

    soltarA(listaDaEscola({ tutor_com_o_aluno: { naEscola: SUSPENSA } }))
    // Ausência afirmada depois de A chegar: a suspensão de A não aparece em B.
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Retomar nesta escola/ })).toHaveLength(1))
    expect(within(cartao(FUNCOES.tutor_com_o_aluno.nome)).queryByRole('button', { name: /^Retomar nesta escola/ })).toBeNull()
  })

  it('escolher a mesma escola de novo não muda a tela nem lê as funções dela outra vez', async () => {
    const { rede } = montar({ daEscola: { [ESCOLA.id]: listaDaEscola() } })
    await escolherEscola('Colégio')
    await screen.findByRole('heading', { level: 2, name: 'Funções na escola Colégio Aurora' })
    await waitFor(() => expect(cartao(pelaConversa)).toBeTruthy())
    await escolherEscola('Colégio')
    expect(screen.getByRole('heading', { level: 2, name: 'Funções na escola Colégio Aurora' })).toBeTruthy()
    expect(rede.chamadas.filter(({ caminho }) => caminho === `/v1/operacao/escolas/${ESCOLA.id}/funcoes`)).toHaveLength(1)
  })
})

describe('Funções: as confirmações', () => {
  it('suspender em todas: diz a função, a abrangência com o número de escolas da API, o efeito e o motivo em português; confirmar espera o motivo', async () => {
    const { escritas } = montar({ escolas: escolas([ESCOLA, OUTRA], 37) })
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Suspender em todas as escolas.*${pelaConversa}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByRole('heading', { name: `Suspender a função ${pelaConversa}` })).toBeTruthy()
    expect(dialogo.textContent).toContain(`Em todas as escolas (37 escolas)`)
    expect(dialogo.textContent).toContain(FUNCOES.conversa_e_ferramentas.nome)
    expect(dialogo.textContent).toContain('Vale também para as escolas criadas depois')
    const motivo = within(dialogo).getByLabelText(/Motivo/)
    expect(within(motivo).getAllByRole('option').map((o) => o.textContent)).toEqual(['Escolha o motivo', ...MOTIVOS_DA_TURMMA.map((m) => NOME_DO_MOTIVO_DA_TURMMA[m])])
    const confirmar = within(dialogo).getByRole('button', { name: `Suspender ${pelaConversa}` }) as HTMLButtonElement
    expect(confirmar.disabled).toBe(true)
    // Suspender é a família do perigo (o botão cheio em vermelho); retomar, a da decisão oficial.
    expect(confirmar.className).toContain('bg-vermelho')
    expect(escritas()).toHaveLength(0)

    await userEvent.selectOptions(motivo, NOME_DO_MOTIVO_DA_TURMMA.erro_recorrente)
    expect(confirmar.disabled).toBe(false)
    expect(document.body.textContent).not.toContain('erro_recorrente')
  })

  it('cancelar não manda nada, e a lista segue como estava', async () => {
    const { escritas } = montar()
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Suspender em todas as escolas.*${pelaConversa}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    // Com o motivo escolhido e o confirmar ligado: sem isso, nem um "Cancelar" ligado ao confirmar mandaria pedido.
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    expect((within(dialogo).getByRole('button', { name: `Suspender ${pelaConversa}` }) as HTMLButtonElement).disabled).toBe(false)
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(escritas()).toHaveLength(0)
    expect(screen.getAllByRole('button', { name: /^Suspender em todas as escolas/ })).toHaveLength(7)
  })

  it('suspender manda o motivo (a chave, no corpo), troca a linha, anuncia e deixa "Retomar" no lugar', async () => {
    // A leitura que a tela faz depois de escrever vê o que o servidor guardou.
    let suspensa = false
    const { rede, escritas } = montar({ todas: () => listaEmTodas(suspensa ? { conversa_e_ferramentas: { emTodas: SUSPENSA } } : {}) })
    rede.responderPor(`/v1/operacao/funcoes/conversa_e_ferramentas/suspender`, () => {
      suspensa = true
      return { status: 200, corpo: funcaoDaOperacao('conversa_e_ferramentas', { emTodas: SUSPENSA }) }
    })
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Suspender em todas as escolas.*${pelaConversa}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.erro_recorrente)
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${pelaConversa}` }))

    await waitFor(() => expect(within(cartao(pelaConversa)).getByRole('button', { name: /^Retomar em todas as escolas/ })).toBeTruthy())
    expect(escritas().map(({ caminho }) => caminho)).toEqual(['/v1/operacao/funcoes/conversa_e_ferramentas/suspender'])
    expect(screen.getByRole('status').textContent).toContain(`A função "${pelaConversa}" está suspensa em todas as escolas.`)
    // O corpo leva só a chave do motivo da lista fechada: autor, escola e data não vão.
    expect(corpoDoPost('/suspender')).toEqual({ motivo: 'erro_recorrente' })
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('retomar diz o que volta a funcionar, não pede motivo, e a lista passa a mostrar "Suspender"', async () => {
    let suspensa = true
    const { rede, escritas } = montar({ todas: () => listaEmTodas(suspensa ? { conversa_e_ferramentas: { emTodas: SUSPENSA } } : {}) })
    rede.responderPor('/v1/operacao/funcoes/conversa_e_ferramentas/retomar', () => {
      suspensa = false
      return { status: 200, corpo: funcaoDaOperacao('conversa_e_ferramentas') }
    })
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Retomar em todas as escolas.*${pelaConversa}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByRole('heading', { name: `Retomar a função ${pelaConversa}` })).toBeTruthy()
    expect(dialogo.textContent).toContain('volta a funcionar nas escolas em que a suspensão em todas era a única que a segurava')
    expect(within(dialogo).queryByLabelText(/Motivo/)).toBeNull()
    expect(within(dialogo).getByRole('button', { name: `Retomar ${pelaConversa}` }).className).toContain('bg-grafite')
    await userEvent.click(within(dialogo).getByRole('button', { name: `Retomar ${pelaConversa}` }))

    await waitFor(() => expect(within(cartao(pelaConversa)).getByRole('button', { name: /^Suspender em todas as escolas/ })).toBeTruthy())
    expect(escritas().map(({ caminho }) => caminho)).toEqual(['/v1/operacao/funcoes/conversa_e_ferramentas/retomar'])
    expect(corpoDoPost('/retomar')).toEqual({})
  })

  it('na escola: o pedido vai à rota da escola, e a retomada com outra suspensão ainda em vigor não diz que voltou a funcionar', async () => {
    const { rede, escritas } = montar({
      daEscola: { [ESCOLA.id]: listaDaEscola({ adaptacao: { emTodas: SUSPENSA, naEscola: SUSPENSA } }) },
    })
    rede.responderPor(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/adaptacao/retomar`, { status: 200, corpo: funcaoDaEscola('adaptacao', { emTodas: SUSPENSA }) })
    await escolherEscola('Colégio')
    await userEvent.click(await within(await waitFor(() => cartao(FUNCOES.adaptacao.nome))).findByRole('button', { name: /^Retomar nesta escola/ }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(dialogo.textContent).toContain('Só na escola Colégio Aurora')
    await userEvent.click(within(dialogo).getByRole('button', { name: `Retomar ${FUNCOES.adaptacao.nome}` }))

    await waitFor(() => expect(escritas()).toHaveLength(1))
    expect(escritas()[0]?.caminho).toBe(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/adaptacao/retomar`)
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('outra suspensão ainda a segura'))
    expect(screen.getByRole('status').textContent).not.toContain('voltou a funcionar')
  })

  it('a resposta troca só a linha da função em todas, sem esperar a leitura que vem depois', async () => {
    let leituras = 0
    const { rede } = montar({ todas: () => (++leituras === 1 ? listaEmTodas() : new Promise<FakeResponse>(() => undefined)) })
    rede.responderPor('/v1/operacao/funcoes/conversa_e_ferramentas/suspender', { status: 200, corpo: funcaoDaOperacao('conversa_e_ferramentas', { emTodas: SUSPENSA }) })
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Suspender em todas as escolas.*${pelaConversa}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${pelaConversa}` }))

    await waitFor(() => expect(within(cartao(pelaConversa)).getByRole('button', { name: /^Retomar em todas as escolas/ })).toBeTruthy())
    // A leitura seguinte segue no ar (a segunda): a troca veio da resposta do pedido, e só mexeu na função dele.
    expect(leituras).toBe(2)
    expect(screen.getAllByRole('button', { name: /^Suspender em todas as escolas/ })).toHaveLength(6)
  })

  it('a resposta troca só a linha da função na escola, sem esperar a leitura que vem depois', async () => {
    let leituras = 0
    const { rede } = montar({ daEscola: { [ESCOLA.id]: () => (++leituras === 1 ? listaDaEscola() : new Promise<FakeResponse>(() => undefined)) } })
    rede.responderPor(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/conversa_e_ferramentas/suspender`, {
      status: 200,
      corpo: funcaoDaEscola('conversa_e_ferramentas', { naEscola: SUSPENSA }),
    })
    await escolherEscola('Colégio')
    await userEvent.click(await within(await waitFor(() => cartao(pelaConversa))).findByRole('button', { name: /^Suspender nesta escola/ }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${pelaConversa}` }))

    await waitFor(() => expect(within(cartao(pelaConversa)).getByRole('button', { name: /^Retomar nesta escola/ })).toBeTruthy())
    expect(leituras).toBe(2)
    expect(screen.getAllByRole('button', { name: /^Suspender nesta escola/ })).toHaveLength(6)
  })

  it.each([
    ['a de todas as escolas', { emTodas: SUSPENSA }],
    ['a da escola', { naEscola: SUSPENSA }],
    ['a da coordenação', { pelaCoordenacao: { suspensaEm: '2026-12-11T10:00:00.000Z', motivo: null } }],
  ] as const)('a retomada na escola com %s ainda em vigor não diz que voltou a funcionar', async (_quem, quemSegura) => {
    const { rede } = montar({ daEscola: { [ESCOLA.id]: listaDaEscola({ adaptacao: { naEscola: SUSPENSA } }) } })
    rede.responderPor(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/adaptacao/retomar`, { status: 200, corpo: funcaoDaEscola('adaptacao', quemSegura) })
    await escolherEscola('Colégio')
    await userEvent.click(await within(await waitFor(() => cartao(FUNCOES.adaptacao.nome))).findByRole('button', { name: /^Retomar nesta escola/ }))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: `Retomar ${FUNCOES.adaptacao.nome}` }))

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('outra suspensão ainda a segura'))
    expect(screen.getByRole('status').textContent).not.toContain('voltou a funcionar')
  })

  it('a retomada na escola sem outra suspensão em vigor diz que a função voltou a funcionar nela', async () => {
    const { rede } = montar({ daEscola: { [ESCOLA.id]: listaDaEscola({ adaptacao: { naEscola: SUSPENSA } }) } })
    rede.responderPor(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/adaptacao/retomar`, { status: 200, corpo: funcaoDaEscola('adaptacao') })
    await escolherEscola('Colégio')
    await userEvent.click(await within(await waitFor(() => cartao(FUNCOES.adaptacao.nome))).findByRole('button', { name: /^Retomar nesta escola/ }))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: `Retomar ${FUNCOES.adaptacao.nome}` }))

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain(`A função "${FUNCOES.adaptacao.nome}" voltou a funcionar na escola Colégio Aurora, da rede Rede Sintética.`))
  })

  it('escolher a mesma escola de novo depois de suspender não apaga o anúncio', async () => {
    const { rede } = montar({ daEscola: { [ESCOLA.id]: listaDaEscola() } })
    rede.responderPor(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/adaptacao/suspender`, { status: 200, corpo: funcaoDaEscola('adaptacao', { naEscola: SUSPENSA }) })
    await escolherEscola('Colégio')
    await userEvent.click(await within(await waitFor(() => cartao(FUNCOES.adaptacao.nome))).findByRole('button', { name: /^Suspender nesta escola/ }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${FUNCOES.adaptacao.nome}` }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain(`A função "${FUNCOES.adaptacao.nome}" está suspensa na escola Colégio Aurora, da rede Rede Sintética.`))

    await escolherEscola('Colégio')
    expect(screen.getByRole('status').textContent).toContain('está suspensa na escola Colégio Aurora, da rede Rede Sintética.')
  })

  it('o 429 diz em quantos minutos tentar de novo dentro do diálogo aberto, e o mesmo botão tenta de novo', async () => {
    const { rede, escritas } = montar()
    let chamada = 0
    rede.responderPor('/v1/operacao/funcoes/correcao_de_objetiva/suspender', () =>
      ++chamada === 1 ? { status: 429, cabecalhos: { 'Retry-After': '120' } } : { status: 200, corpo: funcaoDaOperacao('correcao_de_objetiva', { emTodas: SUSPENSA }) },
    )
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Suspender em todas as escolas.*${pelaCorrecao}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${pelaCorrecao}` }))

    expect((await within(dialogo).findByRole('alert')).textContent).toBe('Muitas ações seguidas. Tente de novo em 2 minutos.')
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${pelaCorrecao}` }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(escritas()).toHaveLength(2)
  })

  it('o clique duplo em confirmar manda um pedido só', async () => {
    const { rede, escritas } = montar()
    let soltar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor('/v1/operacao/funcoes/adaptacao/suspender', () => new Promise<FakeResponse>((resolver) => (soltar = resolver)))
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Suspender em todas as escolas.*${FUNCOES.adaptacao.nome}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    // Os dois cliques na mesma tarefa, antes de o botão desligar: quem segura o segundo é a trava do envio (`userEvent.dblClick` clicaria no botão já desligado).
    const confirmar = within(dialogo).getByRole('button', { name: `Suspender ${FUNCOES.adaptacao.nome}` })
    act(() => {
      confirmar.click()
      confirmar.click()
    })
    await waitFor(() => expect(escritas()).toHaveLength(1))
    soltar({ status: 200, corpo: funcaoDaOperacao('adaptacao', { emTodas: SUSPENSA }) })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(escritas()).toHaveLength(1)
  })

  it('a escola que já não existe: o diálogo fica com o aviso, e ao fechar o foco vai ao aviso da tela, porque o botão que o abriu saiu', async () => {
    let leituras = 0
    const { rede } = montar({ daEscola: { [ESCOLA.id]: () => (++leituras === 1 ? listaDaEscola() : NAO_ENCONTRADO) } })
    rede.responderPor(`/v1/operacao/escolas/${ESCOLA.id}/funcoes/conversa_e_ferramentas/suspender`, NAO_ENCONTRADO)
    await escolherEscola('Colégio')
    await userEvent.click(await within(await waitFor(() => cartao(pelaConversa))).findByRole('button', { name: /^Suspender nesta escola/ }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.selectOptions(within(dialogo).getByLabelText(/Motivo/), NOME_DO_MOTIVO_DA_TURMMA.incidente)
    await userEvent.click(within(dialogo).getByRole('button', { name: `Suspender ${pelaConversa}` }))

    expect((await within(dialogo).findByRole('alert')).textContent).toBe(TEXTO_DA_ESCOLA_QUE_NAO_EXISTE)
    await waitFor(() => expect(screen.queryByRole('heading', { level: 3 })).toBeNull())
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    // O foco cai na região do anúncio (`tabIndex` -1, com o `status` dentro), e não no `body`.
    expect(within(document.activeElement as HTMLElement).getByRole('status')).toBeTruthy()
    expect(document.activeElement?.getAttribute('tabindex')).toBe('-1')
  })

  it('NAO_ENCONTRADO fica no diálogo com o texto da ação, lê a lista de novo e tira o botão de confirmar; reabrir traz um diálogo limpo', async () => {
    let leituras = 0
    const { rede } = montar({ todas: () => (++leituras === 1 ? listaEmTodas({ adaptacao: { emTodas: SUSPENSA } }) : listaEmTodas()) })
    rede.responderPor('/v1/operacao/funcoes/adaptacao/retomar', NAO_ENCONTRADO)
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Retomar em todas as escolas.*${FUNCOES.adaptacao.nome}$`) }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.click(within(dialogo).getByRole('button', { name: `Retomar ${FUNCOES.adaptacao.nome}` }))

    expect((await within(dialogo).findByRole('alert')).textContent).toBe('Essa suspensão já não está em vigor. A lista foi atualizada.')
    const confirmar = within(dialogo).getByRole('button', { name: `Retomar ${FUNCOES.adaptacao.nome}` }) as HTMLButtonElement
    expect(confirmar.disabled).toBe(true)
    expect(within(dialogo).getByRole('button', { name: 'Fechar' })).toBeTruthy()
    // A lista foi lida de novo, com o diálogo aberto: a função já não está suspensa.
    await waitFor(() => expect(leituras).toBeGreaterThanOrEqual(2))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^Suspender em todas as escolas.*${FUNCOES.adaptacao.nome}$`) }))
    const reaberto = await screen.findByRole('alertdialog')
    // O lugar do aviso existe e está vazio: nada do erro da abertura anterior.
    expect(within(reaberto).getByRole('alert').textContent).toBe('')
    expect(within(reaberto).getByRole('heading', { name: `Suspender a função ${FUNCOES.adaptacao.nome}` })).toBeTruthy()
  })
})
