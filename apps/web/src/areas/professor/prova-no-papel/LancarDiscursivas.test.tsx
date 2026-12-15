// @vitest-environment jsdom
import { MENSAGENS_DE_ERRO, type DiscursivasDoAlunoNoPapelResponse, type FolhasResponse } from '@educa/shared'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { AVISO_DE_SALVAMENTO_INCERTO } from '../../../api/client'
import { ATIVIDADES_QUERY_KEY, CORRECAO_QUERY_KEY, DESEMPENHO_QUERY_KEY, ENTREGAS_QUERY_KEY } from '../../../api/chaves-do-professor'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import LancarDiscursivas from './LancarDiscursivas'

/**
 * "Lançar as discursivas" da prova no papel (assistente-e-papel-na-discursiva; RF5; `cenarios.md` §6): quem a tela abre, o que ela manda, o que faz quando salvar falha ou a resposta chega tarde, e o "Rever correção". A rede é falsa; a
 * tela, o cliente de consultas e o `wouter` são os da aba. A medida da tela e os alvos de 44 px são do e2e (`e2e/professor-lancar-discursivas.spec.ts`).
 */
const trocasDeSessao = vi.hoisted(() => new Set<() => void>())
vi.mock('../../../api/sessao', async (importar) => ({
  ...(await importar<Record<string, unknown>>()),
  aoTrocarDeSessao: (ouvinte: () => void) => {
    trocasDeSessao.add(ouvinte)
    return () => trocasDeSessao.delete(ouvinte)
  },
}))
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const ATIVIDADE = id(1)
const BASE = `/v1/atividades-aplicadas/${ATIVIDADE}/papel`
const FOLHAS = `${BASE}/folhas`
const idDoAluno = (n: number) => id(100 + n)
const DO_ALUNO = (n: number) => `${BASE}/alunos/${idDoAluno(n)}/discursivas`
const DO_NUMERO = (n: number, numero: number) => `${DO_ALUNO(n)}/${String(numero)}`
const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })

type Aluno = FolhasResponse['alunos'][number]
type Discursiva = DiscursivasDoAlunoNoPapelResponse['discursivas'][number]
type Correcao = NonNullable<Discursiva['correcao']>

const aluno = (n: number, nome: string, lancadas: number | undefined, total = 1): Aluno => ({
  alunoId: idDoAluno(n),
  nome,
  situacao: lancadas === undefined ? 'falta' : 'manual',
  codigo: `ABCDEFGHJK${String(10 + n)}`,
  ...(lancadas === undefined ? {} : { discursivas: { lancadas, total } }),
})

function folhas(alunos: readonly Aluno[]): FakeResponse {
  const quantos = (situacao: Aluno['situacao']) => alunos.filter((item) => item.situacao === situacao).length
  return ok({ questoes: 0, alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } })
}

const nivel = (nome: string) => ({ nome, descricao: `Descrição do nível ${nome}.` })
const RUBRICA = { criterios: [{ nome: 'Argumentação', niveis: [nivel('0'), nivel('1'), nivel('2')] }, { nome: 'Coesão', niveis: [nivel('0'), nivel('1')] }] }
const questao = (formato: 'discursiva' | 'redacao' = 'discursiva') => ({ formato, enunciado: 'Enunciado sintético.', ...(formato === 'redacao' ? { genero: 'Artigo de opinião' } : {}), limiteDeCaracteres: 800, rubrica: RUBRICA })
const lancada = (extra: Partial<Correcao> = {}): Correcao => ({ niveis: [2, 1], devolutiva: 'Bom trabalho.', versao: 1, aprovada: false, ...extra })
const discursiva = (numero: number, correcao?: Correcao): Discursiva => ({ numero, questao: questao(), ...(correcao === undefined ? {} : { correcao }) })
const leitura = (n: number, nome: string, discursivas: readonly Discursiva[]) => ok({ aluno: { id: idDoAluno(n), nome }, discursivas })

/** Três do lote, em ordem de nome, e um que faltou. A Ana já tem a dela lançada: a tela abre na Bia. */
const TURMA: readonly Aluno[] = [aluno(3, 'Caio Rocha', 0), aluno(1, 'Ana Souza', 1), aluno(2, 'Bia Lima', 0), aluno(4, 'Duda Reis', undefined)]

/** Uma resposta que fica no ar até o caso liberá-la. */
function segurada(): { readonly resposta: Promise<FakeResponse>; readonly liberar: (resposta: FakeResponse) => void } {
  let liberar: (resposta: FakeResponse) => void = () => undefined
  const resposta = new Promise<FakeResponse>((resolver) => (liberar = resolver))
  return { resposta, liberar: (r) => liberar(r) }
}

interface Cena {
  readonly alunos?: readonly Aluno[]
  readonly ana?: readonly Discursiva[]
  readonly bia?: readonly Discursiva[]
  readonly caio?: readonly Discursiva[]
}

/** A rede da cena: a lista, a leitura de cada um e um `PUT` que grava o que recebeu e devolve a versão 1. O `responderPor` de antes vence o de depois: o caso que precisa de outra resposta passa `antes`. */
function instalar({ alunos = TURMA, ana = [discursiva(1, lancada())], bia = [discursiva(1)], caio = [discursiva(1)] }: Cena = {}, antes: (rede: FakeNetwork) => void = () => undefined): FakeNetwork {
  const rede = fakeNetwork()
  antes(rede)
  rede.responderPor(FOLHAS, folhas(alunos))
  rede.responderPor(DO_ALUNO(1), leitura(1, 'Ana Souza', ana))
  rede.responderPor(DO_ALUNO(2), leitura(2, 'Bia Lima', bia))
  rede.responderPor(DO_ALUNO(3), leitura(3, 'Caio Rocha', caio))
  rede.responderPor(/\/discursivas\/\d+$/, ok(lancada()))
  return rede
}

function montar({ estrito = false }: { readonly estrito?: boolean } = {}) {
  const localizacao = memoryLocation({ path: `/lancar-discursivas/${ATIVIDADE}`, record: true })
  const rota = (
    <Router hook={localizacao.hook}>
      <LancarDiscursivas atividadeAplicadaId={ATIVIDADE} />
    </Router>
  )
  const tela = renderScreen(estrito ? <StrictMode>{rota}</StrictMode> : rota)
  return { localizacao, ...tela }
}

const chamadas = () => (fetch as ReturnType<typeof vi.fn>).mock.calls as [string, RequestInit | undefined][]
const leiturasDe = (caminho: string) => chamadas().filter(([pedido, opcoes]) => pedido === caminho && (opcoes?.method ?? 'GET') === 'GET').length
const puts = () => chamadas().filter(([, opcoes]) => opcoes?.method === 'PUT')
const enviados = () => puts().map(([caminho, opcoes]) => ({ caminho, corpo: JSON.parse(String(opcoes?.body)) as unknown }))
const aberto = (nome: string) => screen.findByRole('heading', { level: 2, name: nome })
const questaoNa = (numero: number) => screen.findByRole('region', { name: `Questão ${String(numero)}` })
const barra = () => screen.getByRole('group', { name: 'Lançamento do aluno' })
const principal = () => within(barra()).getAllByRole('button').at(-1) as HTMLButtonElement
const botao = (nome: string) => within(barra()).getByRole('button', { name: nome }) as HTMLButtonElement
const radio = (secao: HTMLElement, criterio: string, nome: string) => within(within(secao).getByRole('group', { name: criterio })).getByRole('radio', { name: new RegExp(`^${nome}: `) }) as HTMLInputElement
const devolutivaDe = (secao: HTMLElement) => within(secao).getByLabelText('Devolutiva para o aluno') as HTMLTextAreaElement
const emBrancoDe = (secao: HTMLElement) => within(secao).getByRole('checkbox', { name: 'Em branco (o aluno não respondeu)' }) as HTMLInputElement

async function marcarTudo(usuario: ReturnType<typeof userEvent.setup>, secao: HTMLElement, argumentacao = '2', coesao = '1'): Promise<void> {
  await usuario.click(radio(secao, 'Argumentação', argumentacao))
  await usuario.click(radio(secao, 'Coesão', coesao))
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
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

describe('Lançar as discursivas: os estados', () => {
  it('carregando os alunos; depois, o primeiro que falta, em ordem de nome, com a posição dele e um `fieldset` por critério, nada marcado e sem falar em nota', async () => {
    const lista = segurada()
    instalar({}, (rede) => rede.responderPor(FOLHAS, () => lista.resposta))
    const { container } = montar()
    expect(screen.getByRole('heading', { level: 1, name: 'Lançar as discursivas' })).toBeTruthy()
    expect(await screen.findByText('Carregando os alunos…')).toBeTruthy()
    await act(async () => lista.liberar(folhas(TURMA)))
    expect(await aberto('Bia Lima')).toBeTruthy()
    // Na primeira abertura o foco não é puxado para o nome.
    expect(document.activeElement?.tagName).not.toBe('H2')
    // Quem faltou não está no lote: são três, e não quatro.
    expect(screen.getByText('Aluno 2 de 3')).toBeTruthy()
    const secao = await questaoNa(1)
    expect(principal().textContent).toBe('Salvar e ir para o próximo aluno')
    expect(within(secao).getAllByRole('group').filter((grupo) => grupo.tagName === 'FIELDSET')).toHaveLength(2)
    expect(within(secao).queryAllByRole('radio', { checked: true })).toHaveLength(0)
    expect(emBrancoDe(secao).checked).toBe(false)
    expect(devolutivaDe(secao).value).toBe('')
    expect(container.textContent).not.toMatch(/\bnotas?\b|\bconceito|pontuaç/i)
    expect(document.title).toBe('Lançar as discursivas · Turmma')
  })

  it('a redação é "Redação", e não "Questão N"', async () => {
    instalar({ bia: [{ numero: 1, questao: questao('redacao') }] })
    montar()
    expect(await screen.findByRole('region', { name: 'Redação' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Questão 1' })).toBeNull()
  })

  it('a lista que falha mostra o erro e "Tentar de novo", que lê de novo; e não diz que não há ninguém', async () => {
    const usuario = userEvent.setup()
    let falha = true
    instalar({}, (rede) => rede.responderPor(FOLHAS, () => (falha ? erro(429, 'LIMITE_EXCEDIDO') : folhas(TURMA))))
    montar()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByText('Nenhum aluno para lançar')).toBeNull()
    falha = false
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await aberto('Bia Lima')).toBeTruthy()
  })

  it('o `404` é o lançamento que não está disponível, sem "Tentar de novo"', async () => {
    instalar({}, (rede) => rede.responderPor(FOLHAS, erro(404, 'NAO_ENCONTRADO')))
    montar()
    expect(await screen.findByText('Este lançamento não está disponível')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    expect(screen.queryByText('Nenhum aluno para lançar')).toBeNull()
  })

  it('o lote vazio diz o próximo passo e leva de volta à correção', async () => {
    instalar({ alunos: [aluno(4, 'Duda Reis', undefined)] })
    montar()
    expect(await screen.findByText('Nenhum aluno para lançar')).toBeTruthy()
    expect(screen.getByText(/encerre a prova na “Prova no papel”/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voltar para a correção' }).getAttribute('href')).toBe(`/aprovar/${ATIVIDADE}`)
    expect(screen.queryByRole('group', { name: 'Lançamento do aluno' })).toBeNull()
  })

  it('a leitura do aluno carregando e falhando: o botão principal desligado, e dá para ir ao próximo aluno sem levar o erro', async () => {
    const usuario = userEvent.setup()
    const lida = segurada()
    instalar({}, (rede) => rede.responderPor(DO_ALUNO(2), () => lida.resposta))
    montar()
    await aberto('Bia Lima')
    expect(await screen.findByText('Carregando as discursivas…')).toBeTruthy()
    expect(principal().disabled).toBe(true)
    expect(principal().textContent).toBe('Salvar e ir para o próximo aluno')
    await act(async () => lida.liberar(erro(429, 'LIMITE_EXCEDIDO')))
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(principal().disabled).toBe(true)
    await usuario.click(botao('Deixar para depois'))
    expect(await aberto('Caio Rocha')).toBeTruthy()
    expect(await questaoNa(1)).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('com tudo lançado, abre no primeiro da lista', async () => {
    instalar({ alunos: [aluno(2, 'Bia Lima', 1), aluno(1, 'Ana Souza', 1)], bia: [discursiva(1, lancada())] })
    montar()
    expect(await aberto('Ana Souza')).toBeTruthy()
    await questaoNa(1)
    expect(screen.getByText('Todos os alunos têm as discursivas lançadas.')).toBeTruthy()
    expect(botao('Ir para o próximo aluno')).toBeTruthy()
  })

  it('homônimos: os dois distinguidos, e o "Salvar" de cada um vai ao id dele', async () => {
    const usuario = userEvent.setup()
    instalar({ alunos: [aluno(1, 'Ana Souza', 0), aluno(2, 'Ana Souza', 0)], ana: [discursiva(1)] })
    montar()
    await aberto('Ana Souza (1 de 2)')
    await marcarTudo(usuario, await questaoNa(1))
    await usuario.click(principal())
    await aberto('Ana Souza (2 de 2)')
    await marcarTudo(usuario, await questaoNa(1), '0', '0')
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(2))
    expect(enviados().map(({ caminho }) => caminho)).toEqual([DO_NUMERO(1, 1), DO_NUMERO(2, 1)])
  })
})

describe('Lançar as discursivas: marcar e salvar', () => {
  it('o botão fica desligado enquanto falta um critério, dizendo o que falta; completo, manda os níveis e a devolutiva, vai ao próximo aluno e o foco vai ao nome dele', async () => {
    const usuario = userEvent.setup()
    instalar()
    montar()
    const secao = await questaoNa(1)
    await usuario.click(radio(secao, 'Argumentação', '2'))
    expect(principal().disabled).toBe(true)
    expect(screen.getByText('Marque um nível em cada critério, ou “Em branco”, para salvar.')).toBeTruthy()
    // Fora do último aluno, dá para deixar este para depois.
    expect(botao('Deixar para depois').disabled).toBe(false)
    // Sem nível em todos os critérios não há o aviso da devolutiva: ele é de quem já pode salvar.
    expect(within(secao).queryByText(/Sem devolutiva/)).toBeNull()
    await usuario.click(radio(secao, 'Coesão', '1'))
    expect(principal().textContent).toBe('Salvar e ir para o próximo aluno')
    expect(principal().disabled).toBe(false)
    expect(within(secao).getByText(/Sem devolutiva: o aluno verá só os níveis/)).toBeTruthy()
    await usuario.type(devolutivaDe(secao), 'Argumentou bem.')
    expect(within(secao).queryByText(/Sem devolutiva/)).toBeNull()
    // Na primeira abertura o foco não é puxado.
    expect(document.activeElement?.tagName).not.toBe('H2')
    await usuario.click(principal())
    const caio = await aberto('Caio Rocha')
    expect(enviados()).toEqual([{ caminho: DO_NUMERO(2, 1), corpo: { niveis: [2, 1], devolutiva: 'Argumentou bem.' } }])
    await waitFor(() => expect(document.activeElement).toBe(caio))
  })

  it('devolutiva só de espaços vai nula, e o rascunho fica com o aluno ao ir e voltar', async () => {
    const usuario = userEvent.setup()
    instalar()
    montar()
    await aberto('Bia Lima')
    await marcarTudo(usuario, await questaoNa(1), '1', '0')
    await usuario.type(devolutivaDe(await questaoNa(1)), '   ')
    await usuario.click(botao('Deixar para depois'))
    await aberto('Caio Rocha')
    // O que foi marcado na Bia não aparece no Caio.
    const doCaio = await questaoNa(1)
    expect(within(doCaio).queryAllByRole('radio', { checked: true })).toHaveLength(0)
    expect(devolutivaDe(doCaio).value).toBe('')
    await usuario.click(botao('Anterior'))
    await aberto('Bia Lima')
    const daBia = await questaoNa(1)
    expect(radio(daBia, 'Argumentação', '1').checked).toBe(true)
    expect(devolutivaDe(daBia).value).toBe('   ')
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(1))
    expect(enviados()[0]?.corpo).toEqual({ niveis: [1, 0], devolutiva: null })
    // Gravado, o rascunho sai: voltar ao aluno mostra o que o servidor tem (aqui, nada), e não o que foi digitado.
    await aberto('Caio Rocha')
    await usuario.click(botao('Anterior'))
    await aberto('Bia Lima')
    expect(devolutivaDe(await questaoNa(1)).value).toBe('')
  })

  it('trocar a devolutiva lançada por espaços manda `devolutiva: null`', async () => {
    const usuario = userEvent.setup()
    instalar({ bia: [discursiva(1, lancada())] })
    montar()
    const secao = await questaoNa(1)
    expect(devolutivaDe(secao).value).toBe('Bom trabalho.')
    await usuario.clear(devolutivaDe(secao))
    await usuario.type(devolutivaDe(secao), '   ')
    expect(principal().textContent).toBe('Salvar e ir para o próximo aluno')
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(1))
    expect(enviados()[0]?.corpo).toEqual({ niveis: [2, 1], devolutiva: null })
  })

  it('"Em branco": a rubrica desliga e desmarca na tela, o pedido leva `niveis` nulo, sem aviso de devolutiva', async () => {
    const usuario = userEvent.setup()
    instalar()
    montar()
    const secao = await questaoNa(1)
    await usuario.click(radio(secao, 'Argumentação', '2'))
    await usuario.click(emBrancoDe(secao))
    expect(within(secao).queryAllByRole('radio', { checked: true })).toHaveLength(0)
    expect(within(secao).getByRole('group', { name: 'Argumentação' }).hasAttribute('disabled')).toBe(true)
    expect(within(secao).queryByText(/Sem devolutiva/)).toBeNull()
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(1))
    expect(enviados()[0]?.corpo).toEqual({ niveis: null, devolutiva: null })
  })

  it('a em branco já lançada abre marcada, e nada a salvar até mudar', async () => {
    const usuario = userEvent.setup()
    instalar({ bia: [discursiva(1, lancada({ niveis: null, devolutiva: null }))] })
    montar()
    const secao = await questaoNa(1)
    expect(emBrancoDe(secao).checked).toBe(true)
    expect(principal().textContent).toBe('Ir para o próximo aluno')
    await usuario.click(principal())
    await aberto('Caio Rocha')
    expect(puts()).toHaveLength(0)
    await questaoNa(1)
    expect(leiturasDe(FOLHAS)).toBe(1)
  })

  it('mudar só um nível do que já foi lançado também salva', async () => {
    const usuario = userEvent.setup()
    instalar({ bia: [discursiva(1, lancada())] })
    montar()
    await usuario.click(radio(await questaoNa(1), 'Argumentação', '0'))
    expect(principal().textContent).toBe('Salvar e ir para o próximo aluno')
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(1))
    expect(enviados()[0]?.corpo).toEqual({ niveis: [0, 1], devolutiva: 'Bom trabalho.' })
  })

  it('o enunciado vem recolhido; na redação, o tema leva o gênero e o texto motivador; o nível marcado tem a marca no rótulo', async () => {
    const usuario = userEvent.setup()
    instalar({ bia: [{ numero: 1, questao: { ...questao('redacao'), textoMotivador: 'Um texto para começar.' } }, discursiva(2)] })
    montar()
    const redacao = await screen.findByRole('region', { name: 'Redação' })
    expect(within(redacao).getByText('Tema e texto motivador')).toBeTruthy()
    expect(within(redacao).getByText('Artigo de opinião', { exact: false })).toBeTruthy()
    expect(within(redacao).getByText('Um texto para começar.')).toBeTruthy()
    const outra = await questaoNa(2)
    expect(within(outra).getByText('Enunciado', { selector: 'summary' })).toBeTruthy()
    expect(within(outra).queryByText('Gênero:')).toBeNull()
    expect(outra.querySelectorAll('details p')).toHaveLength(1)
    const marcado = radio(outra, 'Argumentação', '2')
    await usuario.click(marcado)
    const rotulo = marcado.closest('label') as HTMLLabelElement
    const outro = radio(outra, 'Argumentação', '0').closest('label') as HTMLLabelElement
    expect(rotulo.className).toContain('bg-azul-claro')
    expect(outro.className).not.toContain('bg-azul-claro')
    expect(rotulo.querySelector('span[aria-hidden="true"]')?.className).toContain('bg-azul ')
    expect(outro.querySelector('span[aria-hidden="true"]')?.className).toContain('bg-campo')
    expect(rotulo.querySelector('svg')).not.toBeNull()
    expect(outro.querySelector('svg')).toBeNull()
  })

  it('o foco não é puxado na primeira abertura nem com o efeito rodando duas vezes (modo estrito)', async () => {
    instalar()
    montar({ estrito: true })
    await questaoNa(1)
    expect(document.activeElement?.tagName).not.toBe('H2')
  })

  it('voltar a um aluno lê de novo, sem mostrar o que estava na memória', async () => {
    const usuario = userEvent.setup()
    let leituras = 0
    const segunda = segurada()
    instalar({}, (rede) => rede.responderPor(DO_ALUNO(2), () => (++leituras === 1 ? leitura(2, 'Bia Lima', [discursiva(1, lancada())]) : segunda.resposta)))
    montar()
    await questaoNa(1)
    await usuario.click(botao('Deixar para depois'))
    await aberto('Caio Rocha')
    await questaoNa(1)
    await usuario.click(botao('Anterior'))
    await aberto('Bia Lima')
    expect(await screen.findByText('Carregando as discursivas…')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Questão 1' })).toBeNull()
  })

  it('o já lançado vem marcado; sem mudar nada, "Ir para o próximo aluno" não manda pedido; mudar só a devolutiva manda', async () => {
    const usuario = userEvent.setup()
    instalar({ bia: [discursiva(1, lancada())] })
    montar()
    const secao = await questaoNa(1)
    expect(radio(secao, 'Argumentação', '2').checked).toBe(true)
    expect(devolutivaDe(secao).value).toBe('Bom trabalho.')
    expect(principal().textContent).toBe('Ir para o próximo aluno')
    await usuario.type(devolutivaDe(secao), ' Mais.')
    expect(principal().textContent).toBe('Salvar e ir para o próximo aluno')
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(1))
    expect(enviados()[0]?.corpo).toEqual({ niveis: [2, 1], devolutiva: 'Bom trabalho. Mais.' })
  })

  it('a devolutiva para no teto do formato, contado por caracteres, e o contador o diz', async () => {
    instalar()
    montar()
    const campo = devolutivaDe(await questaoNa(1))
    const usuario = userEvent.setup()
    await usuario.click(campo)
    await usuario.paste('😀'.repeat(1501))
    expect(Array.from(campo.value)).toHaveLength(1500)
    expect(screen.getByText('1.500 de 1.500 caracteres')).toBeTruthy()
  })

  it('no último aluno: "Salvar e voltar à correção", sem "Deixar para depois", dizendo o próximo passo; salvo, a tela volta à correção', async () => {
    const usuario = userEvent.setup()
    instalar({ alunos: [aluno(1, 'Ana Souza', 1), aluno(3, 'Caio Rocha', 0)] })
    const { localizacao } = montar()
    await aberto('Caio Rocha')
    expect(within(barra()).queryByRole('button', { name: 'Deixar para depois' })).toBeNull()
    expect(screen.getByText('Falta 1 aluno. Este é o último da lista: depois dele, volte à correção para aprovar.')).toBeTruthy()
    expect(botao('Anterior').disabled).toBe(false)
    const secao = await questaoNa(1)
    // Sem nada marcado, o botão desligado fala em salvar: nada foi salvo ainda.
    expect(principal().textContent).toBe('Salvar e voltar à correção')
    expect(principal().disabled).toBe(true)
    await marcarTudo(usuario, secao)
    expect(principal().textContent).toBe('Salvar e voltar à correção')
    await usuario.click(principal())
    await waitFor(() => expect(localizacao.history.at(-1)).toBe(`/aprovar/${ATIVIDADE}`))
    expect(puts()).toHaveLength(1)
  })

  it('no primeiro aluno, "Anterior" fica desligado; a conta dos que faltam é por aluno', async () => {
    instalar({ alunos: [aluno(1, 'Ana Souza', 0), aluno(2, 'Bia Lima', 0)], ana: [discursiva(1)] })
    montar()
    await aberto('Ana Souza')
    expect(botao('Anterior').disabled).toBe(true)
    const secao = await questaoNa(1)
    expect(screen.getByText('Marque um nível em cada critério, ou “Em branco”, para salvar.')).toBeTruthy()
    await userEvent.setup().click(emBrancoDe(secao))
    expect(screen.getByText('Faltam 2 alunos.')).toBeTruthy()
  })

  it('duas discursivas: sai um pedido por vez, na ordem, só com o que mudou; enquanto grava, a tela fica parada e o segundo clique não manda outro', async () => {
    const usuario = userEvent.setup()
    const primeira = segurada()
    instalar({ bia: [discursiva(1), discursiva(2), discursiva(3, lancada())] }, (rede) => rede.responderPor(DO_NUMERO(2, 1), () => primeira.resposta))
    montar()
    await marcarTudo(usuario, await questaoNa(1))
    expect(principal().disabled).toBe(true)
    await marcarTudo(usuario, await questaoNa(2), '0', '0')
    // Os dois cliques antes de a tela redesenhar o botão desligado.
    const salvarJa = principal()
    act(() => {
      fireEvent.click(salvarJa)
      fireEvent.click(salvarJa)
    })
    await waitFor(() => expect(principal().textContent).toBe('Salvando…'))
    expect(principal().disabled).toBe(true)
    expect(botao('Anterior').disabled).toBe(true)
    expect(botao('Deixar para depois').disabled).toBe(true)
    expect(devolutivaDe(await questaoNa(1)).disabled).toBe(true)
    expect(emBrancoDe(await questaoNa(1)).disabled).toBe(true)
    expect(within(await questaoNa(2)).getByRole('group', { name: 'Coesão' }).hasAttribute('disabled')).toBe(true)
    expect(puts()).toHaveLength(1)
    await act(async () => primeira.liberar(ok(lancada())))
    await aberto('Caio Rocha')
    expect(enviados().map(({ caminho }) => caminho)).toEqual([DO_NUMERO(2, 1), DO_NUMERO(2, 2)])
  })

  it('a segunda falha: o erro fica nela, a tela não anda, e salvar de novo manda só a que faltou', async () => {
    const usuario = userEvent.setup()
    let falha = true
    let gravouAPrimeira = false
    instalar({ caio: [discursiva(1), discursiva(2)] }, (rede) => {
      rede.responderPor(DO_NUMERO(2, 1), () => {
        gravouAPrimeira = true
        return ok(lancada())
      })
      rede.responderPor(DO_NUMERO(2, 2), () => (falha ? erro(400, 'NIVEL_INVALIDO') : ok(lancada())))
      // Como a API: o que já foi gravado volta gravado quando a tela relê o aluno.
      rede.responderPor(DO_ALUNO(2), () => leitura(2, 'Bia Lima', [discursiva(1, gravouAPrimeira ? lancada() : undefined), discursiva(2)]))
    })
    montar()
    await marcarTudo(usuario, await questaoNa(1))
    await marcarTudo(usuario, await questaoNa(2), '0', '0')
    await usuario.click(principal())
    const alerta = await within(await questaoNa(2)).findByRole('alert')
    expect(alerta.textContent).toBe(MENSAGENS_DE_ERRO.NIVEL_INVALIDO)
    // A que gravou continua marcada, e o erro que não é o de aprovação não relê o aluno.
    expect(radio(await questaoNa(1), 'Argumentação', '2').checked).toBe(true)
    expect(leiturasDe(DO_ALUNO(2))).toBe(1)
    expect(within(await questaoNa(1)).queryByRole('alert')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Bia Lima' })).toBeTruthy()
    expect(radio(await questaoNa(2), 'Argumentação', '0').checked).toBe(true)
    // O erro é do aluno em que aconteceu: no seguinte ele não aparece, e ao voltar continua.
    await usuario.click(botao('Deixar para depois'))
    await aberto('Caio Rocha')
    await questaoNa(1)
    expect(screen.queryByRole('alert')).toBeNull()
    await usuario.click(botao('Anterior'))
    expect(await within(await questaoNa(2)).findByRole('alert')).toBeTruthy()
    falha = false
    await usuario.click(principal())
    await aberto('Caio Rocha')
    expect(enviados().map(({ caminho }) => caminho)).toEqual([DO_NUMERO(2, 1), DO_NUMERO(2, 2), DO_NUMERO(2, 2)])
  })

  it('salvar sem saber se gravou: diz a dúvida, mantém o marcado e deixa salvar de novo', async () => {
    const usuario = userEvent.setup()
    instalar({}, (rede) => rede.responderPor(DO_NUMERO(2, 1), erro(503, 'INDISPONIVEL_TENTE_DE_NOVO')))
    montar()
    await marcarTudo(usuario, await questaoNa(1))
    await usuario.click(principal())
    expect((await screen.findByRole('alert')).textContent).toBeTruthy()
    expect(radio(await questaoNa(1), 'Argumentação', '2').checked).toBe(true)
    expect(principal().disabled).toBe(false)
  })

  it('`CONFLITO`: a frase da aprovação no meio, a leitura é refeita e a discursiva aparece aprovada; reaberta, a frase sai, o que ela tinha marcado continua e é o que se salva', async () => {
    const usuario = userEvent.setup()
    let aprovada = false
    let pedidos = 0
    instalar({}, (rede) => {
      rede.responderPor(DO_NUMERO(2, 1), () => {
        pedidos += 1
        // O primeiro salvar encontra a aprovação; depois vêm a reabertura e o salvar de novo.
        if (pedidos > 1) {
          aprovada = false
          return ok(lancada({ niveis: [0, 0], devolutiva: 'Aprovada antes.', versao: 2 }))
        }
        aprovada = true
        return erro(409, 'CONFLITO')
      })
      rede.responderPor(DO_ALUNO(2), () => leitura(2, 'Bia Lima', [discursiva(1, aprovada ? lancada({ niveis: [0, 0], devolutiva: 'Aprovada antes.', aprovada: true }) : undefined)]))
    })
    montar()
    await marcarTudo(usuario, await questaoNa(1))
    await usuario.click(principal())
    const secao = await questaoNa(1)
    expect((await within(secao).findByRole('alert')).textContent).toBe('A correção foi aprovada enquanto você lançava. Reabra para corrigir.')
    await within(secao).findByRole('button', { name: /^Rever correção/ })
    // A aprovada mostra o que está gravado, e não o rascunho.
    expect(radio(secao, 'Argumentação', '0').checked).toBe(true)
    expect(devolutivaDe(secao).value).toBe('Aprovada antes.')
    // O rascunho [2, 1] segue guardado, mas a aprovada não é salva por este botão: ele só segue, e nada novo é pedido.
    expect(principal().textContent).toBe('Ir para o próximo aluno')
    expect(principal().disabled).toBe(false)
    expect(puts()).toHaveLength(1)
    await usuario.click(within(secao).getByRole('button', { name: /^Rever correção/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reabrir a correção' }))
    await waitFor(() => expect(radio(secao, 'Argumentação', '2').checked).toBe(true))
    expect(within(secao).queryByRole('alert')).toBeNull()
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(3))
    expect(enviados()[2]?.corpo).toEqual({ niveis: [2, 1], devolutiva: null })
  })

  it('a leitura do aluno anterior que chega atrasada não preenche o seguinte', async () => {
    const usuario = userEvent.setup()
    const daBia = segurada()
    instalar({}, (rede) => rede.responderPor(DO_ALUNO(2), () => daBia.resposta))
    montar()
    await aberto('Bia Lima')
    await usuario.click(botao('Deixar para depois'))
    await aberto('Caio Rocha')
    await questaoNa(1)
    await act(async () => daBia.liberar(leitura(2, 'Bia Lima', [discursiva(1, lancada({ devolutiva: 'Da Bia.' }))])))
    const secao = await questaoNa(1)
    expect(within(secao).queryAllByRole('radio', { checked: true })).toHaveLength(0)
    expect(devolutivaDe(secao).value).toBe('')
  })

  it('salvo o aluno, o seguinte carrega do começo: não mostra o que acabou de ser gravado no anterior', async () => {
    const usuario = userEvent.setup()
    const doCaio = segurada()
    instalar({}, (rede) => rede.responderPor(DO_ALUNO(3), () => doCaio.resposta))
    montar()
    const secao = await questaoNa(1)
    await usuario.click(radio(secao, 'Argumentação', '2'))
    await usuario.click(radio(secao, 'Coesão', '1'))
    await usuario.click(principal())
    await aberto('Caio Rocha')
    expect(await screen.findByText('Carregando as discursivas…')).toBeTruthy()
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0)
    await act(async () => doCaio.liberar(leitura(3, 'Caio Rocha', [discursiva(1), discursiva(2)])))
    expect(within(await questaoNa(1)).queryAllByRole('radio', { checked: true })).toHaveLength(0)
  })

  it('a resposta que grava depois de a escola mudar não leva a tela adiante, o pedido seguinte não sai, e o rascunho é esvaziado', async () => {
    const usuario = userEvent.setup()
    const primeira = segurada()
    instalar({ bia: [discursiva(1), discursiva(2)] }, (rede) => rede.responderPor(DO_NUMERO(2, 1), () => primeira.resposta))
    const { localizacao } = montar()
    await marcarTudo(usuario, await questaoNa(1))
    await marcarTudo(usuario, await questaoNa(2))
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(1))
    act(() => trocasDeSessao.forEach((ouvinte) => ouvinte()))
    await act(async () => primeira.liberar(ok(lancada())))
    await waitFor(() => expect(principal().textContent).not.toBe('Salvando…'))
    expect(puts()).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: 'Bia Lima' })).toBeTruthy()
    expect(within(await questaoNa(2)).queryAllByRole('radio', { checked: true })).toHaveLength(0)
    expect(localizacao.history).toEqual([`/lancar-discursivas/${ATIVIDADE}`])
  })

  it('a resposta que chega depois de a professora sair da tela não a leva a lugar nenhum', async () => {
    const usuario = userEvent.setup()
    const primeira = segurada()
    instalar({ alunos: [aluno(3, 'Caio Rocha', 0)] }, (rede) => rede.responderPor(DO_NUMERO(3, 1), () => primeira.resposta))
    const { localizacao, unmount } = montar()
    await marcarTudo(usuario, await questaoNa(1))
    await usuario.click(principal())
    await waitFor(() => expect(puts()).toHaveLength(1))
    unmount()
    await act(async () => primeira.liberar(ok(lancada())))
    expect(localizacao.history).toEqual([`/lancar-discursivas/${ATIVIDADE}`])
  })

  it('salvo, a lista é relida e a tela não troca o aluno aberto', async () => {
    const usuario = userEvent.setup()
    let lancadas = 0
    instalar({}, (rede) => rede.responderPor(FOLHAS, () => folhas([aluno(1, 'Ana Souza', 1), aluno(2, 'Bia Lima', lancadas), aluno(3, 'Caio Rocha', 0)])))
    montar()
    await marcarTudo(usuario, await questaoNa(1))
    lancadas = 1
    await usuario.click(principal())
    await aberto('Caio Rocha')
    await marcarTudo(usuario, await questaoNa(1))
    // Eram dois (Bia e Caio): com a lista relida, falta um, e o aluno aberto continua o mesmo.
    await waitFor(() => expect(screen.getByText(/^Falta 1 aluno\./)).toBeTruthy())
    expect(screen.getByRole('heading', { level: 2, name: 'Caio Rocha' })).toBeTruthy()
  })
})

describe('Lançar as discursivas: rever a correção aprovada', () => {
  const APROVADA = lancada({ aprovada: true })

  it('a aprovada só se lê: rubrica, "Em branco" e devolutiva travados, sem aviso, e nada a salvar', async () => {
    instalar({ bia: [discursiva(1, lancada({ aprovada: true, devolutiva: null }))] })
    montar()
    const secao = await questaoNa(1)
    expect(within(secao).getByRole('group', { name: 'Argumentação' }).hasAttribute('disabled')).toBe(true)
    expect(emBrancoDe(secao).disabled).toBe(true)
    expect(devolutivaDe(secao).readOnly).toBe(true)
    expect(within(secao).getByText('Correção aprovada: o aluno a lê. Para mudar, use “Rever correção”.')).toBeTruthy()
    expect(within(secao).queryByText(/Sem devolutiva/)).toBeNull()
    expect(principal().textContent).toBe('Ir para o próximo aluno')
    expect(principal().disabled).toBe(false)
    expect(within(secao).getByRole('button', { name: 'Rever correção de Bia Lima, questão 1' })).toBeTruthy()
  })

  it('a que não está aprovada não tem "Rever correção"', async () => {
    instalar({ bia: [discursiva(1, lancada())] })
    montar()
    const secao = await questaoNa(1)
    expect(within(secao).queryByRole('button', { name: /^Rever correção/ })).toBeNull()
  })

  it('a confirmação diz o aluno e a questão antes de qualquer pedido; confirmado (mesmo com dois cliques), sai um `PUT` com `reabrir` e a discursiva volta a ser editável', async () => {
    const usuario = userEvent.setup()
    const reaberta = segurada()
    instalar({ bia: [discursiva(1, APROVADA)] }, (rede) => rede.responderPor(DO_NUMERO(2, 1), () => reaberta.resposta))
    montar()
    const secao = await questaoNa(1)
    await usuario.click(within(secao).getByRole('button', { name: 'Rever correção de Bia Lima, questão 1' }))
    const dialogo = screen.getByRole('alertdialog', { name: 'Rever correção' })
    expect(dialogo.textContent).toContain('Bia Lima')
    expect(dialogo.textContent).toContain('a versão anterior não se apaga')
    expect(dialogo.textContent).toContain('nesta tela')
    expect(puts()).toHaveLength(0)
    const confirmar = within(dialogo).getByRole('button', { name: 'Reabrir a correção' })
    act(() => {
      fireEvent.click(confirmar)
      fireEvent.click(confirmar)
    })
    await waitFor(() => expect(puts()).toHaveLength(1))
    await act(async () => undefined)
    expect(puts()).toHaveLength(1)
    expect(enviados()[0]).toEqual({ caminho: DO_NUMERO(2, 1), corpo: { niveis: [2, 1], devolutiva: 'Bom trabalho.', reabrir: true } })
    await act(async () => reaberta.liberar(ok(lancada({ versao: 2 }))))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(within(secao).getByRole('group', { name: 'Argumentação' }).hasAttribute('disabled')).toBe(false)
    expect(devolutivaDe(secao).readOnly).toBe(false)
    expect(within(secao).getByText('Correção reaberta. O aluno segue lendo a versão anterior até você aprovar de novo.')).toBeTruthy()
    expect(within(secao).queryByRole('button', { name: /^Rever correção/ })).toBeNull()
    // O botão que abriu a confirmação saiu da tela: o foco vai ao nome do aluno.
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Bia Lima' })))
  })

  it('reaberta, o Aprovar, as entregas, a Semana e a conta do desempenho releem', async () => {
    const usuario = userEvent.setup()
    const invalidar = vi.spyOn(QueryClient.prototype, 'invalidateQueries')
    instalar({ bia: [discursiva(1, APROVADA)] }, (rede) => rede.responderPor(DO_NUMERO(2, 1), ok(lancada({ versao: 2 }))))
    montar()
    await usuario.click(within(await questaoNa(1)).getByRole('button', { name: /^Rever correção/ }))
    invalidar.mockClear()
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reabrir a correção' }))
    await waitFor(() => expect(puts()).toHaveLength(1))
    const chaves = () => invalidar.mock.calls.map(([filtro]) => JSON.stringify(filtro?.queryKey))
    for (const chave of [CORRECAO_QUERY_KEY, ENTREGAS_QUERY_KEY, ATIVIDADES_QUERY_KEY, DESEMPENHO_QUERY_KEY]) await waitFor(() => expect(chaves()).toContain(JSON.stringify(chave)))
    invalidar.mockRestore()
  })

  it('reabrir uma não reabre a outra, e o aviso de reaberta não passa ao aluno seguinte', async () => {
    const usuario = userEvent.setup()
    instalar({ bia: [discursiva(1, APROVADA), discursiva(2, APROVADA)], caio: [discursiva(1), discursiva(2)] }, (rede) => rede.responderPor(DO_NUMERO(2, 1), ok(lancada({ versao: 2 }))))
    montar()
    const primeira = await questaoNa(1)
    await usuario.click(within(primeira).getByRole('button', { name: /^Rever correção/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reabrir a correção' }))
    await waitFor(() => expect(within(primeira).getByText(/^Correção reaberta/)).toBeTruthy())
    expect(within(await questaoNa(2)).getByRole('button', { name: /^Rever correção/ })).toBeTruthy()
    await usuario.click(botao('Deixar para depois'))
    await aberto('Caio Rocha')
    await questaoNa(1)
    expect(screen.queryByText(/^Correção reaberta/)).toBeNull()
  })

  it('a função suspensa recusa a reabertura dentro do diálogo, com a frase dela e sem o código', async () => {
    const usuario = userEvent.setup()
    instalar({ bia: [discursiva(1, APROVADA)] }, (rede) => rede.responderPor(DO_NUMERO(2, 1), erro(409, 'FUNCAO_SUSPENSA')))
    montar()
    const secao = await questaoNa(1)
    await usuario.click(within(secao).getByRole('button', { name: /^Rever correção/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reabrir a correção' }))
    const falha = await within(screen.getByRole('alertdialog')).findByText(MENSAGENS_DE_ERRO.FUNCAO_SUSPENSA)
    expect(falha).toBeTruthy()
    expect(screen.getByRole('alertdialog').textContent).not.toContain('FUNCAO_SUSPENSA')
    // Fechar e abrir de novo não traz a falha de antes.
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog', { name: 'Rever correção' })).toBeNull())
    await usuario.click(within(secao).getByRole('button', { name: /^Rever correção/ }))
    expect(within(screen.getByRole('alertdialog')).queryByText(MENSAGENS_DE_ERRO.FUNCAO_SUSPENSA)).toBeNull()
    // Depois da recusa dá para tentar de novo.
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reabrir a correção' }))
    await waitFor(() => expect(puts()).toHaveLength(2))
  })

  it('reabrir sem saber se gravou: diz a dúvida e relê a discursiva', async () => {
    const usuario = userEvent.setup()
    let gravou = false
    instalar({}, (rede) => {
      rede.responderPor(DO_NUMERO(2, 1), () => {
        gravou = true
        return erro(503, 'INDISPONIVEL_TENTE_DE_NOVO')
      })
      rede.responderPor(DO_ALUNO(2), () => leitura(2, 'Bia Lima', [discursiva(1, gravou ? lancada({ versao: 2 }) : APROVADA)]))
    })
    montar()
    const secao = await questaoNa(1)
    await usuario.click(within(secao).getByRole('button', { name: /^Rever correção/ }))
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reabrir a correção' }))
    expect(await within(screen.getByRole('alertdialog')).findByText(AVISO_DE_SALVAMENTO_INCERTO)).toBeTruthy()
    await waitFor(() => expect(within(secao).getByRole('group', { name: 'Argumentação', hidden: true }).hasAttribute('disabled')).toBe(false))
  })
})

describe('Lançar as discursivas: o último sem nada a salvar', () => {
  it('"Voltar à correção" leva ao Aprovar sem pedido nenhum', async () => {
    const usuario = userEvent.setup()
    instalar({ alunos: [aluno(3, 'Caio Rocha', 1)], caio: [discursiva(1, lancada())] })
    const { localizacao } = montar()
    await questaoNa(1)
    expect(principal().textContent).toBe('Voltar à correção')
    await usuario.click(principal())
    expect(localizacao.history.at(-1)).toBe(`/aprovar/${ATIVIDADE}`)
    expect(puts()).toHaveLength(0)
  })
})
