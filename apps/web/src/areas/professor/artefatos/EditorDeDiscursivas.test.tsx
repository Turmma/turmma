// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { createQueryClient } from '../../../api/query-client'
import { fakeNetwork, setupScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import Artefato from './Artefato'
import Criados from './Criados'
import { TEXTO_DA_ATIVIDADE_MUDOU } from './EditorDeDiscursivas'
import {
  conferirDiscursivas,
  discursivaVazia,
  TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA,
  TEXTO_DO_CONTRATO_RECUSADO,
  TEXTO_DO_CRITERIO_A_MAIS,
  TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA,
  TEXTO_DO_EDITOR_FECHADO,
  TEXTO_DO_NIVEL_A_MAIS,
  TEXTO_DO_TOTAL_VAZIO,
  TEXTO_DO_ULTIMO_CRITERIO,
  TEXTO_DO_ULTIMO_NIVEL,
  type DiscursivaRascunho,
} from './editor-de-discursivas'
import { TEXTO_DA_HABILIDADE_DEPOIS, TEXTO_DO_TITULO_VAZIO } from './EscreverAMao'

/**
 * O editor das discursivas e a criação à mão (discursiva-e-redacao, 11.0; RF1, RF2, RF3a, RF4; `cenarios.md` §6, "Editor"). A rede é falsa e responde **por caminho**; a tela do artefato, o editor, o seletor da BNCC, o cliente de
 * consultas e o endereço são os de verdade. O que só o navegador mostra (a largura, a página que não rola, o foco de ponta a ponta) é do e2e (`professor-discursiva-editor.spec.ts`).
 */
setupScreen()
// A rubrica de 5 critérios × 6 níveis faz mais de cem interações num formulário grande: com a máquina carregada passa dos 5 s do padrão.
vi.setConfig({ testTimeout: 60_000 })

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const ARTEFATO = id(1)
const TURMA = id(100)
const DISCIPLINA = id(200)
const MATERIAL = id(300)

const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })

const CANDIDATAS = [
  { codigo: 'EM13CNT101', descricao: 'Analisar e representar as transformações e conservações em sistemas.' },
  { codigo: 'EM13CNT102', descricao: 'Realizar previsões em situações cotidianas que envolvam transformações.' },
]

const nivel = (nome: string, descricao: string) => ({ nome, descricao })
const RUBRICA_SIMPLES = { criterios: [{ nome: 'Argumento', niveis: [nivel('0', 'Não argumenta.'), nivel('1', 'Argumenta com clareza.')] }] }

function discursiva(campos: Record<string, unknown> = {}) {
  return { formato: 'discursiva', enunciado: 'Explique por que a massa se conserva numa reação.', habilidade: null, limiteDeCaracteres: 600, rubrica: RUBRICA_SIMPLES, ...campos }
}

const REDACAO = { formato: 'redacao', enunciado: 'O uso de telas na escola', genero: 'dissertativo-argumentativo', habilidade: null, limiteDeCaracteres: 3000, rubrica: RUBRICA_SIMPLES }

function questao(n: number) {
  return { enunciado: `Qual a massa ${String(n)}?`, alternativas: ['1', '2', '3', '4'], gabarito: 1, habilidade: null, citacao: { materialId: MATERIAL, pagina: n, trecho: 'Trecho.' }, explicacao: 'Porque sim.' }
}

interface CamposDoArtefato {
  readonly objetivas?: number
  readonly discursivas?: readonly unknown[]
  readonly escritoAMao?: boolean
  readonly [campo: string]: unknown
}

function artefato({ objetivas = 0, discursivas = [], escritoAMao, ...resto }: CamposDoArtefato = {}) {
  return {
    id: ARTEFATO,
    tipo: 'atividade_objetiva',
    titulo: 'Atividade 1',
    turmaId: TURMA,
    disciplinaId: DISCIPLINA,
    origemId: null,
    adaptacao: null,
    entrega: null,
    criadoEm: '2026-10-05T13:00:00.000Z',
    ...(escritoAMao === undefined ? {} : { escritoAMao }),
    conteudo: { tipo: 'atividade_objetiva', titulo: 'Atividade 1', questoes: Array.from({ length: objetivas }, (_vazio, n) => questao(n + 1)), ...(discursivas.length === 0 ? {} : { discursivas }) },
    versoesAdaptadas: [],
    aplicacoes: [],
    fontes: [{ materialId: MATERIAL, titulo: 'Química 2', edicao: null, substituido: false }],
    secoesDasQuestoes: Array.from({ length: objetivas }, () => null),
    classificacaoSuspensa: false,
    ...resto,
  }
}

interface Mundo {
  /** O que `GET /v1/artefatos/:id` devolve. */
  artefato: ReturnType<typeof artefato>
  /** O que o `PUT` das discursivas responde. */
  gravacao?: () => FakeResponse | Promise<FakeResponse>
}

function instalar(rede: FakeNetwork, mundo: Mundo): void {
  rede.responderPor(`/v1/artefatos/${ARTEFATO}/discursivas`, () => (mundo.gravacao === undefined ? erro(500, 'ERRO_INTERNO') : mundo.gravacao()))
  rede.responderPor(`/v1/habilidades-bncc?artefatoId=${ARTEFATO}`, ok({ itens: CANDIDATAS, semComponente: false }))
  rede.responderPor(`/v1/artefatos/${ARTEFATO}`, () => ok(mundo.artefato))
  rede.responderPor('/v1/meus-vinculos', ok({ itens: [{ id: id(450), turma: { id: TURMA, nome: '7ºA' }, disciplina: { id: DISCIPLINA, nome: 'Língua Portuguesa' }, estado: 'confirmado' }] }))
  rede.responderPor('/v1/entregas', ok({ itens: [] }))
  rede.responderPor('/v1/atividades-aplicadas', ok({ itens: [] }))
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta === '(min-width: 768px)', media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }))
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

function montarOArtefato() {
  const localizacao = memoryLocation({ path: `/artefatos/${ARTEFATO}`, record: true })
  const cliente = createQueryClient()
  render(
    <QueryClientProvider client={cliente}>
      <Router hook={localizacao.hook} searchHook={localizacao.searchHook}>
        <Artefato artefatoId={ARTEFATO} />
      </Router>
    </QueryClientProvider>,
  )
  return { cliente, localizacao }
}

/** O corpo de cada pedido com o método dado: a rede falsa guarda só o caminho. */
const corposEnviados = (metodo: string): unknown[] =>
  (fetch as unknown as Mock<(caminho: string, opcoes?: RequestInit) => Promise<Response>>).mock.calls
    .filter(([, opcoes]) => opcoes?.method === metodo)
    .map(([, opcoes]) => JSON.parse(String(opcoes?.body)) as unknown)

const escrever = (rotulo: string | RegExp, valor: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } })
const clicar = (nome: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: nome }))
const botaoDeEditar = () => screen.findByRole('button', { name: /^Editar (as discursivas|a redação)$/ })

describe('a rubrica no editor', () => {
  it('a rubrica de 5 critérios com 6 níveis, de "0" a "200", salva e a leitura a mostra', async () => {
    const rede = fakeNetwork()
    const niveis = ['0', '40', '80', '120', '160', '200']
    const guardada = discursiva({ rubrica: { criterios: [1, 2, 3, 4, 5].map((n) => ({ nome: `Competência ${String(n)}`, niveis: niveis.map((nome) => nivel(nome, `Nível ${nome} da competência ${String(n)}.`)) })) } })
    const mundo: Mundo = { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) }
    mundo.gravacao = () => {
      mundo.artefato = artefato({ escritoAMao: true, discursivas: [guardada] })
      return ok(mundo.artefato)
    }
    instalar(rede, mundo)
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    // Cinco critérios (o primeiro já existe) e seis níveis em cada um (os dois primeiros já existem).
    for (let n = 1; n < 5; n += 1) clicar('Acrescentar critério')
    for (let criterio = 1; criterio <= 5; criterio += 1) {
      for (let n = 2; n < 6; n += 1) clicar(`Acrescentar nível ao critério ${String(criterio)}`)
      escrever(`Nome do critério ${String(criterio)}`, `Competência ${String(criterio)}`)
      niveis.forEach((nome, posicao) => {
        escrever(`Nome do nível ${String(posicao + 1)} do critério ${String(criterio)}`, nome)
        escrever(`Descrição do nível ${String(posicao + 1)} do critério ${String(criterio)}`, `Nível ${nome} da competência ${String(criterio)}.`)
      })
    }
    clicar('Salvar')
    await waitFor(() => expect(corposEnviados('PUT')).toHaveLength(1))
    const enviado = corposEnviados('PUT')[0] as { discursivas: { rubrica: { criterios: { nome: string; niveis: { nome: string }[] }[] } }[] }
    expect(enviado.discursivas).toHaveLength(1)
    const criterios = enviado.discursivas[0]?.rubrica.criterios ?? []
    expect(criterios).toHaveLength(5)
    expect(criterios.map((criterio) => criterio.niveis.map((item) => item.nome))).toEqual([niveis, niveis, niveis, niveis, niveis])
    // A leitura volta com o que foi gravado: o editor fecha e a rubrica aparece, do 0 ao 200.
    expect(await screen.findByText('5. Competência 5')).toBeTruthy()
    expect(screen.queryByRole('form')).toBeNull()
    expect(screen.getAllByText('200', { exact: false }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Editar as discursivas' })).toBeTruthy()
  })

  it('nível sem nome é erro do campo, ligado a ele, e nenhum pedido sai', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    escrever('Nome do nível 1 do critério 1', '')
    clicar('Salvar')
    const campo = screen.getByLabelText('Nome do nível 1 do critério 1')
    await waitFor(() => expect(campo.getAttribute('aria-invalid')).toBe('true'))
    const descritoPor = (campo.getAttribute('aria-describedby') ?? '').split(' ').map((idDescrito) => document.getElementById(idDescrito)?.textContent ?? '')
    expect(descritoPor.some((texto) => texto.includes('Dê um nome ao nível.'))).toBe(true)
    // O outro nível, escrito, não tem erro.
    expect(screen.getByLabelText('Nome do nível 2 do critério 1').getAttribute('aria-invalid')).toBeNull()
    expect(corposEnviados('PUT')).toHaveLength(0)
  })

  it('o 6º nível e o 6º critério entram; o 7º nível e o 7º critério dizem o limite, e nenhum campo a mais aparece', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    for (let n = 2; n < 6; n += 1) clicar('Acrescentar nível ao critério 1')
    expect(screen.getAllByLabelText(/^Nome do nível \d do critério 1$/)).toHaveLength(6)
    expect(screen.queryByText(TEXTO_DO_NIVEL_A_MAIS)).toBeNull()
    clicar('Acrescentar nível ao critério 1')
    expect(screen.getAllByLabelText(/^Nome do nível \d do critério 1$/)).toHaveLength(6)
    expect(screen.getByText(TEXTO_DO_NIVEL_A_MAIS)).toBeTruthy()
    for (let n = 1; n < 6; n += 1) clicar('Acrescentar critério')
    expect(screen.getAllByLabelText(/^Nome do critério \d$/)).toHaveLength(6)
    expect(screen.queryByText(TEXTO_DO_CRITERIO_A_MAIS)).toBeNull()
    clicar('Acrescentar critério')
    expect(screen.getAllByLabelText(/^Nome do critério \d$/)).toHaveLength(6)
    expect(screen.getByText(TEXTO_DO_CRITERIO_A_MAIS)).toBeTruthy()
    expect(corposEnviados('PUT')).toHaveLength(0)
  })

  it('o único critério e os dois níveis do mínimo não saem, e a tela diz o mínimo', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    clicar('Remover o nível 1 do critério 1')
    expect(screen.getAllByLabelText(/^Nome do nível \d do critério 1$/)).toHaveLength(2)
    expect(screen.getByText(TEXTO_DO_ULTIMO_NIVEL)).toBeTruthy()
    clicar('Remover o critério 1')
    expect(screen.getAllByLabelText(/^Nome do critério \d$/)).toHaveLength(1)
    expect(screen.getByText(TEXTO_DO_ULTIMO_CRITERIO)).toBeTruthy()
    // Com três níveis, o remover funciona.
    clicar('Acrescentar nível ao critério 1')
    clicar('Remover o nível 3 do critério 1')
    expect(screen.getAllByLabelText(/^Nome do nível \d do critério 1$/)).toHaveLength(2)
  })
})

describe('os tetos do enunciado e do limite', () => {
  it('o contador do enunciado diz o teto da discursiva (1.200) e o do tema da redação (600), e o campo não passa dele', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    const campo = screen.getByLabelText(/^Enunciado/) as HTMLTextAreaElement
    expect(document.body.textContent).toContain('de 1200')
    fireEvent.change(campo, { target: { value: 'a'.repeat(1300) } })
    expect(campo.value).toHaveLength(1200)
  })

  it('na redação o contador é o do tema (600), o gênero é obrigatório e o texto motivador aceita 3.000', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [REDACAO] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    const tema = screen.getByLabelText(/^Tema da redação/) as HTMLTextAreaElement
    fireEvent.change(tema, { target: { value: 't'.repeat(700) } })
    expect(tema.value).toHaveLength(600)
    const motivador = screen.getByLabelText(/^Texto motivador/) as HTMLTextAreaElement
    fireEvent.change(motivador, { target: { value: 'm'.repeat(3100) } })
    expect(motivador.value).toHaveLength(3000)
    escrever(/^Gênero/, '')
    clicar('Salvar')
    expect(await screen.findByText('Diga o gênero do texto que o aluno vai escrever.')).toBeTruthy()
    expect(corposEnviados('PUT')).toHaveLength(0)
  })

  it('o limite da discursiva vai de 100 a 1.500: 1.500 e 100 passam, 1.501 e 99 recusam no campo; o da redação, de 500 a 5.000', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }), gravacao: () => ok(artefato({ escritoAMao: true, discursivas: [discursiva()] })) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    const recusa = 'O limite vai de 100 a 1.500 caracteres, em número inteiro.'
    for (const invalido of ['1501', '99', '']) {
      escrever(/^Limite de caracteres/, invalido)
      clicar('Salvar')
      await waitFor(() => expect(screen.getByLabelText(/^Limite de caracteres/).getAttribute('aria-invalid')).toBe('true'))
      expect(corposEnviados('PUT')).toHaveLength(0)
      if (invalido !== '') expect(screen.getByText(recusa)).toBeTruthy()
    }
    escrever(/^Limite de caracteres/, '1500')
    clicar('Salvar')
    await waitFor(() => expect(corposEnviados('PUT')).toHaveLength(1))
    expect((corposEnviados('PUT')[0] as { discursivas: { limiteDeCaracteres: number }[] }).discursivas[0]?.limiteDeCaracteres).toBe(1500)
    // Salvo, o editor volta à leitura: abre de novo para o limite mínimo.
    await usuario.click(await botaoDeEditar())
    escrever(/^Limite de caracteres/, '100')
    clicar('Salvar')
    await waitFor(() => expect(corposEnviados('PUT')).toHaveLength(2))
    expect((corposEnviados('PUT')[1] as { discursivas: { limiteDeCaracteres: number }[] }).discursivas[0]?.limiteDeCaracteres).toBe(100)
  })

  it('a conferência do limite da redação: 500 e 5.000 passam, 499 e 5.001 recusam', () => {
    const redacao = (limite: string): DiscursivaRascunho => ({ ...discursivaVazia('redacao'), enunciado: 'Um tema', genero: 'carta', limite, criterios: [{ chave: 'k', nome: 'C', niveis: [{ chave: 'a', nome: '0', descricao: 'd' }, { chave: 'b', nome: '1', descricao: 'd' }] }] })
    expect(conferirDiscursivas([redacao('500')], 0).pedido).toBeDefined()
    expect(conferirDiscursivas([redacao('5000')], 0).pedido).toBeDefined()
    expect(conferirDiscursivas([redacao('499')], 0).erros.itens[0]?.limite).toBe('O limite vai de 500 a 5.000 caracteres, em número inteiro.')
    expect(conferirDiscursivas([redacao('5001')], 0).pedido).toBeUndefined()
  })
})

describe('a conferência do conjunto', () => {
  const completa = (): DiscursivaRascunho => ({ ...discursivaVazia('discursiva'), enunciado: 'Enunciado', limite: '300', criterios: [{ chave: 'k', nome: 'C', niveis: [{ chave: 'a', nome: '0', descricao: 'd' }, { chave: 'b', nome: '1', descricao: 'd' }] }] })

  it('sem nenhuma questão no total, a atividade não vale; com 20 objetivas, nenhuma discursiva cabe; com 19, uma', () => {
    expect(conferirDiscursivas([], 0).erros.geral).toBe(TEXTO_DO_TOTAL_VAZIO)
    expect(conferirDiscursivas([], 3).pedido).toEqual([])
    expect(conferirDiscursivas([completa()], 20).pedido).toBeUndefined()
    expect(conferirDiscursivas([completa()], 20).erros.geral).toContain('no máximo 20')
    expect(conferirDiscursivas([completa()], 19).pedido).toHaveLength(1)
  })

  it('um código de habilidade que o contrato não conhece é recusado com uma frase só, sem pedido', () => {
    const comCodigoDeFora: DiscursivaRascunho = { ...completa(), habilidade: { codigo: 'XX999', descricao: 'Não existe.' } }
    const lido = conferirDiscursivas([comCodigoDeFora], 0)
    expect(lido.pedido).toBeUndefined()
    expect(lido.erros.geral).toBe(TEXTO_DO_CONTRATO_RECUSADO)
  })

  it('o pedido leva o gênero e o texto motivador só na redação, e a habilidade pelo código', () => {
    const comTudo: DiscursivaRascunho = { ...completa(), genero: 'não vai', textoMotivador: 'não vai', habilidade: { codigo: 'EM13CNT101', descricao: 'x' } }
    const [item] = conferirDiscursivas([comTudo], 0).pedido ?? []
    expect(item).toBeDefined()
    expect(item).not.toHaveProperty('genero')
    expect(item).not.toHaveProperty('textoMotivador')
    expect(item?.habilidade).toBe('EM13CNT101')
  })
})

describe('depois de aplicar ou adaptar', () => {
  it('o artefato aplicado é só leitura, com a frase do porquê; o que ainda não foi aplicado tem o botão que edita', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()], aplicacoes: [{ id: id(10), turmaId: TURMA, estado: 'aberta', aplicadaEm: '2026-11-23T13:00:00.000Z' }] }) })
    montarOArtefato()
    expect(await screen.findByText(TEXTO_DO_EDITOR_FECHADO)).toBeTruthy()
    expect(screen.getByText(/Explique por que a massa se conserva/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Editar (as discursivas|a redação)$/ })).toBeNull()
  })

  it('o artefato que já tem versão adaptada também é só leitura', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()], versoesAdaptadas: [{ id: id(2), tipo: 'atividade_objetiva', titulo: 'x', turmaId: TURMA, disciplinaId: DISCIPLINA, origemId: ARTEFATO, adaptacao: { tipos: ['fonte_ampliada'] }, entrega: null, criadoEm: '2026-10-06T13:00:00.000Z' }] }) })
    montarOArtefato()
    expect(await screen.findByText(TEXTO_DO_EDITOR_FECHADO)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Editar as discursivas$/ })).toBeNull()
  })

  it('a versão adaptada diz que repete a origem, e não oferece editar', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()], origemId: id(9), adaptacao: { tipos: ['fonte_ampliada'] } }) })
    montarOArtefato()
    expect(await screen.findByText(TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Editar as discursivas$/ })).toBeNull()
  })

  it('o CONFLITO ao salvar (aplicado por outra aba): o editor fecha, a atividade é relida, e a frase diz que nada foi salvo e por quê', async () => {
    const rede = fakeNetwork()
    const mundo: Mundo = { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }), gravacao: () => erro(409, 'CONFLITO') }
    instalar(rede, mundo)
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    escrever(/^Enunciado/, 'Um enunciado novo que ninguém vai gravar.')
    // Outra aba aplicou a atividade: a leitura seguinte já a traz aplicada.
    mundo.artefato = artefato({ escritoAMao: true, discursivas: [discursiva()], aplicacoes: [{ id: id(10), turmaId: TURMA, estado: 'aberta', aplicadaEm: '2026-11-23T13:00:00.000Z' }] })
    clicar('Salvar')
    expect(await screen.findByText(TEXTO_DA_ATIVIDADE_MUDOU)).toBeTruthy()
    expect(await screen.findByText(TEXTO_DO_EDITOR_FECHADO)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Editar as discursivas$/ })).toBeNull()
    // O que estava escrito no editor não volta: a leitura é a gravada.
    expect(screen.queryByText('Um enunciado novo que ninguém vai gravar.')).toBeNull()
    expect(screen.getByText(/Explique por que a massa se conserva/)).toBeTruthy()
  })

  it('o editor aberto fecha quando a releitura traz a atividade já aplicada: o que estava escrito não fica na tela', async () => {
    const rede = fakeNetwork()
    const mundo: Mundo = { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) }
    instalar(rede, mundo)
    const { cliente } = montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    escrever(/^Enunciado/, 'Um enunciado novo que ninguém vai gravar.')
    mundo.artefato = artefato({ escritoAMao: true, discursivas: [discursiva()], aplicacoes: [{ id: id(10), turmaId: TURMA, estado: 'aberta', aplicadaEm: '2026-11-23T13:00:00.000Z' }] })
    await cliente.invalidateQueries()
    expect(await screen.findByText(TEXTO_DO_EDITOR_FECHADO)).toBeTruthy()
    expect(screen.queryByLabelText(/^Enunciado/)).toBeNull()
    expect(screen.queryByText('Um enunciado novo que ninguém vai gravar.')).toBeNull()
  })

  it('a falha de salvar diz o que fazer, mantém o que foi escrito e deixa tentar de novo', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    escrever(/^Enunciado/, 'Enunciado que fica na tela.')
    clicar('Salvar')
    expect(await screen.findByText('Não foi possível salvar as discursivas. Tente de novo em instantes.')).toBeTruthy()
    expect((screen.getByLabelText(/^Enunciado/) as HTMLTextAreaElement).value).toBe('Enunciado que fica na tela.')
    expect(screen.getByRole('button', { name: 'Salvar' }).hasAttribute('disabled')).toBe(false)
  })
})

describe('a assinatura da IA', () => {
  it('o artefato à mão não leva a assinatura nem o selo da IA, e diz que foi escrito pela professora', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [REDACAO] }) })
    montarOArtefato()
    expect(await screen.findByText('Escrita por você.')).toBeTruthy()
    expect(document.querySelectorAll('[data-selo-ia]')).toHaveLength(0)
    expect(screen.queryByText(/Assistente · conversa e ferramentas/)).toBeNull()
    expect(screen.getByText(/escrito em/)).toBeTruthy()
    // Sem Assistente na escrita, a orientação não o cita.
    expect(screen.getByText('Revise a rubrica antes de aplicar. A correção é sempre sua.')).toBeTruthy()
    expect(screen.queryByText(/o Assistente não corrige/)).toBeNull()
  })

  it('a discursiva escrita à mão na atividade gerada não diz "Rubrica sem página do material": quem não citou foi a professora, e não a IA', async () => {
    const rede = fakeNetwork()
    const mundo: Mundo = { artefato: artefato({ objetivas: 2 }) }
    mundo.gravacao = () => {
      mundo.artefato = artefato({ objetivas: 2, discursivas: [discursiva()] })
      return ok(mundo.artefato)
    }
    instalar(rede, mundo)
    montarOArtefato()
    const acrescentar = await screen.findByRole('button', { name: 'Acrescentar discursiva' })
    expect(screen.getByText('Escreva uma questão aberta, com a rubrica. A correção é sempre sua.')).toBeTruthy()
    await userEvent.setup().click(acrescentar)
    escrever(/^Enunciado/, 'Explique por que a massa se conserva numa reação.')
    escrever(/^Limite de caracteres/, '600')
    escrever('Nome do critério 1', 'Argumento')
    escrever('Nome do nível 1 do critério 1', '0')
    escrever('Descrição do nível 1 do critério 1', 'Não argumenta.')
    escrever('Nome do nível 2 do critério 1', '1')
    escrever('Descrição do nível 2 do critério 1', 'Argumenta com clareza.')
    clicar('Salvar')
    expect(await botaoDeEditar()).toBeTruthy()
    expect(corposEnviados('PUT')).toHaveLength(1)
    expect(screen.getByText(/Explique por que a massa se conserva/)).toBeTruthy()
    expect(screen.queryByText('Rubrica sem página do material')).toBeNull()
  })

  it('a atividade gerada que ganhou discursiva tem a assinatura, e o gabarito das objetivas segue', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ objetivas: 2, discursivas: [discursiva()] }) })
    montarOArtefato()
    expect(await screen.findByText(/Explique por que a massa se conserva/)).toBeTruthy()
    expect(document.querySelectorAll('[data-selo-ia]')).toHaveLength(1)
    expect(screen.queryByText('Escrita por você.')).toBeNull()
    expect(screen.getByText('Revise a rubrica antes de aplicar. A correção é sua: o Assistente não corrige nem sugere nível.')).toBeTruthy()
    // As discursivas são numeradas depois das objetivas, e a redação sem objetiva não tem o interruptor de gabarito.
    expect(document.querySelector('[data-discursiva="3"]')).not.toBeNull()
  })

  it('a versão adaptada de um artefato à mão não diz "Escrita por você.": quem a gerou foi a adaptação', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()], origemId: id(9), adaptacao: { tipos: ['fonte_ampliada'] } }) })
    montarOArtefato()
    expect(await screen.findByText(TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA)).toBeTruthy()
    expect(screen.queryByText('Escrita por você.')).toBeNull()
  })

  it('a redação à mão, sem objetiva, não tem o interruptor "Gabarito"', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [REDACAO] }) })
    montarOArtefato()
    await screen.findByText('Escrita por você.')
    expect(screen.queryByRole('switch', { name: 'Gabarito' })).toBeNull()
  })
})

describe('acrescentar discursiva a uma atividade gerada', () => {
  it('a atividade com 2 objetivas ganha a discursiva 3: o PUT leva a lista com a habilidade escolhida pelo código, e a numeração continua', async () => {
    const rede = fakeNetwork()
    const gravada = discursiva({ habilidade: { codigo: 'EM13CNT102', descricao: CANDIDATAS[1]?.descricao ?? '' }, limiteDeCaracteres: 400 })
    const mundo: Mundo = { artefato: artefato({ objetivas: 2 }) }
    mundo.gravacao = () => {
      mundo.artefato = artefato({ objetivas: 2, discursivas: [gravada] })
      return ok(mundo.artefato)
    }
    instalar(rede, mundo)
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Acrescentar discursiva' }))
    expect(screen.getByText('Discursiva 3')).toBeTruthy()
    escrever(/^Enunciado/, 'Explique por que a massa se conserva numa reação.')
    escrever(/^Limite de caracteres/, '400')
    escrever('Nome do critério 1', 'Argumento')
    escrever('Nome do nível 1 do critério 1', '0')
    escrever('Descrição do nível 1 do critério 1', 'Não argumenta.')
    escrever('Nome do nível 2 do critério 1', '1')
    escrever('Descrição do nível 2 do critério 1', 'Argumenta com clareza.')
    await usuario.click(screen.getByRole('button', { name: 'Trocar a habilidade da discursiva 3' }))
    const lista = await screen.findByRole('group', { name: 'Habilidades para a discursiva 3' })
    await usuario.click(within(lista).getByRole('checkbox', { name: /EM13CNT102/ }))
    expect(screen.getByText('Habilidade EM13CNT102:', { exact: false })).toBeTruthy()
    clicar('Salvar')
    await waitFor(() => expect(corposEnviados('PUT')).toHaveLength(1))
    expect(corposEnviados('PUT')[0]).toEqual({ discursivas: [{ formato: 'discursiva', enunciado: 'Explique por que a massa se conserva numa reação.', limiteDeCaracteres: 400, habilidade: 'EM13CNT102', rubrica: RUBRICA_SIMPLES }] })
    expect(await screen.findByText('Editar as discursivas', { selector: 'button' })).toBeTruthy()
  })

  it('a redação não ganha outra questão no editor', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [REDACAO] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    expect(screen.queryByRole('button', { name: 'Acrescentar discursiva' })).toBeNull()
  })

  it('com 19 objetivas e uma discursiva, a atividade já tem as 20 questões e o botão de acrescentar fica desligado com a frase', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ objetivas: 19, discursivas: [discursiva()] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    expect(screen.getByRole('button', { name: 'Acrescentar discursiva' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByText('A atividade já tem as 20 questões que cabem.')).toBeTruthy()
    // Com objetivas ao lado, a única discursiva pode sair (a atividade segue com as objetivas), e o nome diz o número dela.
    expect(screen.getByRole('button', { name: 'Remover discursiva 20' })).toBeTruthy()
  })

  it('a atividade à mão só com discursivas não deixa tirar a última', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ escritoAMao: true, discursivas: [discursiva()] }) })
    montarOArtefato()
    const usuario = userEvent.setup()
    await usuario.click(await botaoDeEditar())
    expect(screen.queryByRole('button', { name: 'Remover discursiva 1' })).toBeNull()
  })
})

describe('a versão adaptada com discursiva (adaptações de linguagem)', () => {
  const adaptada = (tipos: readonly string[]) => artefato({ escritoAMao: true, discursivas: [discursiva()], origemId: id(9), adaptacao: { tipos }, entrega: { id: id(77), estado: 'pendente', decididaEm: null } })

  it('com Linguagem direta, a tela diz, antes de aprovar, que a adaptação não alcança a discursiva', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: adaptada(['linguagem_direta']) })
    montarOArtefato()
    expect(await screen.findByText(TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA)).toBeTruthy()
  })

  it.each(['enunciado_simplificado', 'leitura_de_apoio'])('com %s, a tela diz o mesmo', async (tipo) => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: adaptada([tipo]) })
    montarOArtefato()
    expect(await screen.findByText(TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA)).toBeTruthy()
  })

  it('só com Fonte ampliada e Tempo adicional, a frase não aparece', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: adaptada(['fonte_ampliada', 'tempo_adicional']) })
    montarOArtefato()
    await screen.findByText(TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA)
    expect(screen.queryByText(TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA)).toBeNull()
  })

  it('a versão adaptada de uma atividade sem discursiva não diz a frase, mesmo com Linguagem direta', async () => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ objetivas: 2, origemId: id(9), adaptacao: { tipos: ['linguagem_direta'] }, entrega: { id: id(77), estado: 'pendente', decididaEm: null } }) })
    montarOArtefato()
    await screen.findByText('Qual a massa 1?', { exact: false })
    expect(screen.queryByText(TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA)).toBeNull()
  })
})

describe('Escrever à mão, em Criados', () => {
  const VINCULO = { id: id(450), turma: { id: TURMA, nome: '7ºA' }, disciplina: { id: DISCIPLINA, nome: 'Língua Portuguesa' }, estado: 'confirmado' }

  function montarCriados() {
    const localizacao = memoryLocation({ path: '/criados', record: true })
    render(
      <QueryClientProvider client={createQueryClient()}>
        <Router hook={localizacao.hook} searchHook={localizacao.searchHook}>
          <Criados />
        </Router>
      </QueryClientProvider>,
    )
    return localizacao
  }

  /** O rodapé tem sempre um `alert` para a falha de criar, vazio até ela vir: só contam os que dizem alguma coisa. */
  const alertasComTexto = (dialogo: HTMLElement) => within(dialogo).queryAllByRole('alert').filter((alerta) => (alerta.textContent ?? '') !== '')

  function instalarCriados(rede: FakeNetwork, criacao: () => FakeResponse | Promise<FakeResponse>): void {
    rede.responderPor('/v1/artefatos/a-mao', criacao)
    rede.responderPor(/^\/v1\/artefatos(\?|$)/, ok({ itens: [] }))
    rede.responderPor('/v1/meus-vinculos', ok({ itens: [VINCULO] }))
  }

  async function abrir(usuario: ReturnType<typeof userEvent.setup>) {
    await usuario.click(await screen.findByRole('button', { name: 'Escrever à mão' }))
    return screen.getByRole('dialog', { name: 'Escrever à mão' })
  }

  function preencherARedacao() {
    escrever(/^Título/, 'Redação do bimestre')
    escrever(/^Tema da redação/, 'O uso de telas na escola')
    escrever(/^Gênero/, 'dissertativo-argumentativo')
    escrever(/^Limite de caracteres/, '3000')
    escrever('Nome do critério 1', 'Argumento')
    escrever('Nome do nível 1 do critério 1', '0')
    escrever('Descrição do nível 1 do critério 1', 'Não argumenta.')
    escrever('Nome do nível 2 do critério 1', '1')
    escrever('Descrição do nível 2 do critério 1', 'Argumenta com clareza.')
  }

  it('a redação escrita vai com a turma, a disciplina, o título e a rubrica, a chave de envio é um UUID, e a tela abre o documento criado', async () => {
    const rede = fakeNetwork()
    instalarCriados(rede, () => ok(artefato({ escritoAMao: true, discursivas: [REDACAO] })))
    const localizacao = montarCriados()
    const usuario = userEvent.setup()
    await abrir(usuario)
    // A habilidade se escolhe depois, no documento criado, e o diálogo diz isso.
    expect(screen.getByRole('dialog', { name: 'Escrever à mão' }).textContent).toContain(TEXTO_DA_HABILIDADE_DEPOIS)
    // Nenhum campo vem preenchido: nada foi escrito por ninguém além da professora.
    expect((screen.getByLabelText(/^Tema da redação/) as HTMLTextAreaElement).value).toBe('')
    expect((screen.getByLabelText(/^Título/) as HTMLInputElement).value).toBe('')
    preencherARedacao()
    clicar('Criar')
    await waitFor(() => expect(corposEnviados('POST')).toHaveLength(1))
    const enviado = corposEnviados('POST')[0] as Record<string, unknown>
    expect(enviado).toMatchObject({ turmaId: TURMA, disciplinaId: DISCIPLINA, titulo: 'Redação do bimestre', discursivas: [{ formato: 'redacao', enunciado: 'O uso de telas na escola', genero: 'dissertativo-argumentativo', limiteDeCaracteres: 3000, habilidade: null }] })
    expect(String(enviado.chaveEnvio)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    await waitFor(() => expect(localizacao.history?.at(-1)).toBe(`/artefatos/${ARTEFATO}`))
  })

  it('sem título nem campos, o erro vem em cada campo e nenhum pedido sai', async () => {
    const rede = fakeNetwork()
    instalarCriados(rede, () => ok(artefato({ escritoAMao: true, discursivas: [REDACAO] })))
    montarCriados()
    const usuario = userEvent.setup()
    await abrir(usuario)
    clicar('Criar')
    expect(await screen.findByText(TEXTO_DO_TITULO_VAZIO)).toBeTruthy()
    expect(screen.getByText('Escreva o tema da redação.')).toBeTruthy()
    expect(screen.getByText('Diga o gênero do texto que o aluno vai escrever.')).toBeTruthy()
    expect(screen.getByText('Diga o limite de caracteres da resposta.')).toBeTruthy()
    expect(screen.getByText('Dê um nome ao critério.')).toBeTruthy()
    expect(corposEnviados('POST')).toHaveLength(0)
  })

  it('a falha de criar diz o que fazer; reenviar o mesmo corpo repete a chave de envio, e mudar o título sorteia outra', async () => {
    const rede = fakeNetwork()
    instalarCriados(rede, () => erro(500, 'ERRO_INTERNO'))
    montarCriados()
    const usuario = userEvent.setup()
    await abrir(usuario)
    preencherARedacao()
    clicar('Criar')
    expect(await screen.findByText('Não foi possível criar a atividade. Tente de novo em instantes.')).toBeTruthy()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Criar' }).hasAttribute('disabled')).toBe(false))
    clicar('Criar')
    await waitFor(() => expect(corposEnviados('POST')).toHaveLength(2))
    escrever(/^Título/, 'Outro título')
    clicar('Criar')
    await waitFor(() => expect(corposEnviados('POST')).toHaveLength(3))
    const chaves = corposEnviados('POST').map((corpo) => (corpo as { chaveEnvio: string }).chaveEnvio)
    expect(chaves[1]).toBe(chaves[0])
    expect(chaves[2]).not.toBe(chaves[0])
  })

  it('mudar o tema de uma discursiva também sorteia outra chave: a atividade antiga não volta no lugar da nova', async () => {
    const rede = fakeNetwork()
    instalarCriados(rede, () => erro(500, 'ERRO_INTERNO'))
    montarCriados()
    const usuario = userEvent.setup()
    await abrir(usuario)
    preencherARedacao()
    clicar('Criar')
    await waitFor(() => expect(corposEnviados('POST')).toHaveLength(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Criar' }).hasAttribute('disabled')).toBe(false))
    escrever(/^Tema da redação/, 'Outro tema')
    clicar('Criar')
    await waitFor(() => expect(corposEnviados('POST')).toHaveLength(2))
    const chaves = corposEnviados('POST').map((corpo) => (corpo as { chaveEnvio: string }).chaveEnvio)
    expect(chaves[1]).not.toBe(chaves[0])
  })

  it('dois envios seguidos do formulário, antes de a resposta chegar, mandam um só pedido', async () => {
    const rede = fakeNetwork()
    const segura = rede.segurar()
    rede.responderPor('/v1/meus-vinculos', ok({ itens: [VINCULO] }))
    rede.responderPor(/^\/v1\/artefatos(\?|$)/, ok({ itens: [] }))
    montarCriados()
    const usuario = userEvent.setup()
    const dialogo = await abrir(usuario)
    preencherARedacao()
    const formulario = dialogo.querySelector('form') as HTMLFormElement
    fireEvent.submit(formulario)
    fireEvent.submit(formulario)
    await waitFor(() => expect(corposEnviados('POST')).toHaveLength(1))
    segura.liberar({ status: 200, corpo: artefato({ escritoAMao: true, discursivas: [REDACAO] }) })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Escrever à mão' })).toBeNull())
    expect(corposEnviados('POST')).toHaveLength(1)
  })

  it('"Questões discursivas" começa com uma e deixa acrescentar até a de número 20; trocar de redação para discursivas zera o que foi escrito', async () => {
    const rede = fakeNetwork()
    instalarCriados(rede, () => ok(artefato({ escritoAMao: true, discursivas: [discursiva()] })))
    montarCriados()
    const usuario = userEvent.setup()
    await abrir(usuario)
    escrever(/^Tema da redação/, 'Um tema')
    await usuario.click(screen.getByRole('radio', { name: 'Questões discursivas' }))
    expect(screen.getByText('Discursiva 1')).toBeTruthy()
    expect((screen.getByLabelText(/^Enunciado/) as HTMLTextAreaElement).value).toBe('')
    clicar('Acrescentar discursiva')
    expect(screen.getByText('Discursiva 2')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remover discursiva 2' })).toBeTruthy()
  })

  it('sem vínculo confirmado, a tela diz e não deixa criar', async () => {
    const rede = fakeNetwork()
    rede.responderPor(/^\/v1\/artefatos(\?|$)/, ok({ itens: [] }))
    rede.responderPor('/v1/meus-vinculos', ok({ itens: [] }))
    montarCriados()
    const usuario = userEvent.setup()
    await abrir(usuario)
    expect(await screen.findByText(/ainda não tem turma confirmada/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Criar' }).hasAttribute('disabled')).toBe(true)
  })

  it('com a leitura dos vínculos no ar, o diálogo diz que carrega, sem o vazio nem o erro, e não deixa criar', async () => {
    const rede = fakeNetwork()
    rede.responderPor(/^\/v1\/artefatos(\?|$)/, ok({ itens: [] }))
    rede.responderPor('/v1/meus-vinculos', () => new Promise<FakeResponse>(() => undefined))
    montarCriados()
    const usuario = userEvent.setup()
    const dialogo = await abrir(usuario)
    expect(within(dialogo).getByText('Carregando as suas turmas…')).toBeTruthy()
    expect(within(dialogo).queryByText(/ainda não tem turma confirmada/)).toBeNull()
    expect(alertasComTexto(dialogo)).toHaveLength(0)
    expect(within(dialogo).getByRole('button', { name: 'Criar' }).hasAttribute('disabled')).toBe(true)
  })

  it('com a leitura dos vínculos em erro, o diálogo diz o que fazer e oferece "Tentar de novo", sem dizer que não há turma', async () => {
    const rede = fakeNetwork()
    let falhando = true
    rede.responderPor(/^\/v1\/artefatos(\?|$)/, ok({ itens: [] }))
    rede.responderPor('/v1/meus-vinculos', () => (falhando ? erro(500, 'ERRO_INTERNO') : ok({ itens: [VINCULO] })))
    montarCriados()
    const usuario = userEvent.setup()
    const dialogo = await abrir(usuario)
    const tentar = await within(dialogo).findByRole('button', { name: 'Tentar de novo' })
    expect(alertasComTexto(dialogo)).toHaveLength(1)
    expect(within(dialogo).queryByText(/ainda não tem turma confirmada/)).toBeNull()
    expect(within(dialogo).getByRole('button', { name: 'Criar' }).hasAttribute('disabled')).toBe(true)
    falhando = false
    await usuario.click(tentar)
    expect(await within(dialogo).findByRole('combobox', { name: /Turma e disciplina/ })).toBeTruthy()
    expect(within(dialogo).queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    expect(within(dialogo).getByRole('button', { name: 'Criar' }).hasAttribute('disabled')).toBe(false)
  })
})

describe('a página citada pela geração (assistente-e-papel-na-discursiva; Tech Spec §3)', () => {
  const CITACAO = { materialId: MATERIAL, pagina: 87, trecho: 'O reagente limitante é o que se esgota primeiro.' }

  async function editarESalvar(gravada: Record<string, unknown>): Promise<Record<string, unknown>> {
    const rede = fakeNetwork()
    const mundo: Mundo = { artefato: artefato({ discursivas: [gravada] }) }
    mundo.gravacao = () => ok(mundo.artefato)
    instalar(rede, mundo)
    montarOArtefato()
    await userEvent.setup().click(await botaoDeEditar())
    escrever(/^Enunciado/, 'Explique, com um exemplo, o reagente limitante.')
    clicar('Salvar')
    await waitFor(() => expect(corposEnviados('PUT')).toHaveLength(1))
    return (corposEnviados('PUT')[0] as { discursivas: Record<string, unknown>[] }).discursivas[0] as Record<string, unknown>
  }

  it('o PUT leva a citacao que a geração gravou, igual, mesmo com o enunciado editado', async () => {
    const enviada = await editarESalvar(discursiva({ citacao: CITACAO }))
    expect(enviada['enunciado']).toBe('Explique, com um exemplo, o reagente limitante.')
    expect(enviada['citacao']).toEqual(CITACAO)
  })

  it('a discursiva sem citacao vai sem o campo: o editor não inventa página', async () => {
    const enviada = await editarESalvar(discursiva())
    expect(Object.keys(enviada)).not.toContain('citacao')
  })
})

describe('a leitura do enunciado', () => {
  const lida = async (gravada: Record<string, unknown>): Promise<string> => {
    const rede = fakeNetwork()
    instalar(rede, { artefato: artefato({ discursivas: [gravada] }) })
    montarOArtefato()
    await botaoDeEditar()
    return (document.querySelector('[data-discursiva="1"] p') as HTMLElement).textContent
  }

  it('na redação o enunciado é o "Tema:"; na discursiva, não', async () => {
    expect(await lida(discursiva({ formato: 'redacao', genero: 'crônica', limiteDeCaracteres: 3000 }))).toMatch(/^1\. Tema: /)
    cleanup()
    expect(await lida(discursiva())).not.toContain('Tema:')
  })
})
