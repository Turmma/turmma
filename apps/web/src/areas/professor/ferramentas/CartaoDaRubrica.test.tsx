// @vitest-environment jsdom
import { FERRAMENTAS, buildTime, gerarRubricaRequestSchema, MENSAGENS_DE_ERRO, type ChaveDeFuncao } from '@educa/shared'
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { LIMIAR_DA_DEMORA_MS } from '../../../api/ciclo-de-execucao'
import { PROFESSOR_ROUTES } from '../../../paths'
import { geracaoDaFerramenta } from '../assistente/memoria-do-professor'
import { TEXTO_DA_SUSPENSAO } from '../comum/avisos'
import { CartaoDeFerramenta } from './CartaoDeFerramenta'
import type { IniciaisDaFerramenta } from './ferramentas'
import { AVISOS_DA_RUBRICA } from './formulario-da-rubrica'

/**
 * O cartão Rubrica (assistente-e-papel-na-discursiva, 9.0; RF2, D55, D87): os campos, os avisos fixos, o que vai à rota, a recusa do pedido de juízo, a falha e o segundo clique. A rede é falsa; o cartão, o ciclo de execução e o cliente de
 * consultas são os de verdade. O que só o navegador mostra (rolagem, alvo de toque, a segunda pessoa na aba) é do e2e.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const QUIMICA = { id: id(500), nome: 'Química' }
const PORTUGUES = { id: id(501), nome: 'Língua Portuguesa' }
const TURMA_A = { id: id(101), nome: '1º A' }
const TURMA_B = { id: id(102), nome: '2º B' }
const VALOR_DA_TURMA_A = `${TURMA_A.id}:${QUIMICA.id}`
const vinculo = (n: number, turma: typeof TURMA_A, disciplina: typeof QUIMICA, estado: string) => ({ id: id(400 + n), turma, disciplina, estado })
const UMA_TURMA: FakeResponse = { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'confirmado')] } }
const erro = (status: number, codigo: string, cabecalhos?: Readonly<Record<string, string>>): FakeResponse => ({
  status,
  corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } },
  ...(cabecalhos === undefined ? {} : { cabecalhos }),
})
const time = (...suspensas: ChaveDeFuncao[]): FakeResponse => ({ status: 200, corpo: buildTime(new Set(suspensas)) })
const ACEITA: FakeResponse = { status: 202, corpo: { execucaoId: id(950) } }
const falhou = (codigo: string): FakeResponse => ({ status: 200, corpo: { id: id(950), tarefa: 'gerar_rubrica', estado: 'falhou', resultado: null, erro: codigo } })
const nuncaResponde = () => new Promise<FakeResponse>(() => undefined)

interface Quem {
  readonly vinculos?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  readonly time?: FakeResponse
  readonly gerar?: FakeResponse | (() => FakeResponse | Promise<FakeResponse>)
  readonly execucao?: FakeResponse
}

function instalar(rede: FakeNetwork, quem: Quem = {}): void {
  rede.responderPor('/v1/meus-vinculos', quem.vinculos ?? UMA_TURMA)
  rede.responderPor('/v1/time', quem.time ?? time())
  rede.responderPor('/v1/ferramentas/rubrica/gerar', quem.gerar ?? ACEITA)
  rede.responderPor(/^\/v1\/execucoes\//, quem.execucao ?? nuncaResponde)
}

function montar(iniciais?: IniciaisDaFerramenta) {
  const localizacao = memoryLocation({ path: PROFESSOR_ROUTES.conversa, record: true })
  renderScreen(
    <Router hook={localizacao.hook}>
      <CartaoDeFerramenta ferramenta="rubrica" nivel={2} {...(iniciais === undefined ? {} : { iniciais })} />
    </Router>,
  )
  return localizacao
}

/** O corpo de cada pedido de geração: a rede falsa guarda só o caminho. */
const corposEnviados = (): Record<string, unknown>[] =>
  (fetch as unknown as Mock<(caminho: string, opcoes?: RequestInit) => Promise<Response>>).mock.calls
    .filter(([caminho]) => caminho === '/v1/ferramentas/rubrica/gerar')
    .map(([, opcoes]) => JSON.parse(String(opcoes?.body)) as Record<string, unknown>)

const escrever = (rotulo: string | RegExp, valor: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } })
const gerar = () => fireEvent.click(screen.getByRole('button', { name: 'Gerar rubrica' }))
const formulario = () => screen.findByRole('form', { name: 'Rubrica' })
const ENUNCIADO = 'Explique o que é o reagente limitante.'

beforeEach(() => {
  for (const ferramenta of FERRAMENTAS) geracaoDaFerramenta(ferramenta).guardar(undefined)
})

afterEach(() => {
  cleanup()
})

describe('os estados do cartão', () => {
  it('carregando: diz que carrega, sem formulário; com as turmas, o formulário entra', async () => {
    const rede = fakeNetwork()
    let liberar: (resposta: FakeResponse) => void = () => undefined
    instalar(rede, { vinculos: () => new Promise<FakeResponse>((resolver) => (liberar = resolver)) })
    montar()
    expect(await screen.findByText('Carregando a ferramenta…')).toBeTruthy()
    expect(screen.queryByRole('form')).toBeNull()
    liberar(UMA_TURMA)
    expect(await formulario()).toBeTruthy()
    expect(screen.queryByText('Carregando a ferramenta…')).toBeNull()
  })

  it('erro: a mensagem do catálogo sem o código, e "Tentar de novo" lê outra vez e traz o formulário', async () => {
    const rede = fakeNetwork()
    let leituras = 0
    instalar(rede, { vinculos: () => (++leituras === 1 ? erro(404, 'NAO_ENCONTRADO') : UMA_TURMA) })
    montar()
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain(MENSAGENS_DE_ERRO.NAO_ENCONTRADO)
    expect(alerta.textContent).not.toContain('NAO_ENCONTRADO')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await formulario()).toBeTruthy()
  })

  it('vazio: sem turma confirmada, diz o que falta e leva a Turmas, sem formulário', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'pendente')] } } })
    const localizacao = montar()
    expect(await screen.findByText('Falta uma turma confirmada')).toBeTruthy()
    expect(screen.queryByRole('form')).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Ir para Turmas' }))
    expect(localizacao.history.at(-1)).toBe(PROFESSOR_ROUTES.turmas)
  })

  it('suspensa pela coordenação: a frase da suspensão no lugar do formulário', async () => {
    const rede = fakeNetwork()
    instalar(rede, { time: time('conversa_e_ferramentas') })
    montar()
    await waitFor(() => expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')?.textContent).toBe(TEXTO_DA_SUSPENSAO.conversa_e_ferramentas))
    expect(screen.queryByRole('form')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Gerar rubrica' })).toBeNull()
  })

  // Quem prende a leitura à escola da sessão é a API (`/v1/meus-vinculos`); a tela filtra o estado do vínculo.
  it('D87: a seleção só tem as turmas com vínculo confirmado entre as que a API devolve', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'confirmado'), vinculo(2, TURMA_B, PORTUGUES, 'contestado'), vinculo(3, TURMA_B, QUIMICA, 'pendente')] } } })
    montar()
    await formulario()
    const turma = screen.getByLabelText(/Turma e disciplina/) as HTMLSelectElement
    expect([...turma.options].map((opcao) => opcao.textContent)).toEqual(['Escolha…', '1º A · Química'])
  })
})

describe('os campos (RF2; Tech Spec §3)', () => {
  it('os três avisos fixos, com o texto exato, antes dos campos', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    // Abrir o cartão não puxa o foco de quem está em outro lugar, nem acusa campo antes de o professor tentar.
    expect(document.activeElement).toBe(document.body)
    expect(screen.getByRole('alert').textContent).toBe('')
    expect(Array.from(document.querySelectorAll('[data-avisos-da-rubrica] li')).map((aviso) => aviso.textContent)).toEqual([
      'Aqui não é lugar de texto de aluno: escreva o que a questão pede, e não o que um aluno escreveu.',
      'A IA monta a rubrica. Ela não corrige, não avalia nem dá nota: a correção é sua.',
      'Leia a rubrica antes de aplicar.',
    ])
    expect(AVISOS_DA_RUBRICA).toHaveLength(3)
  })

  it('o formato troca o rótulo do enunciado e o teto: 1.200 na discursiva e 600 no tema da redação', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    const usuario = userEvent.setup()
    expect((screen.getByRole('radio', { name: 'Questão discursiva' }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByLabelText('Gênero (opcional)')).toBeTruthy()
    escrever(/Enunciado da questão/, 'a'.repeat(1300))
    expect((screen.getByLabelText(/Enunciado da questão/) as HTMLTextAreaElement).value).toHaveLength(1200)
    await usuario.click(screen.getByRole('radio', { name: 'Redação' }))
    // O texto digitado como enunciado passa do teto do tema: o campo continua com ele, e o envio o recusa.
    escrever(/^Tema da redação/, 'a'.repeat(700))
    expect((screen.getByLabelText(/^Tema da redação/) as HTMLTextAreaElement).value).toHaveLength(600)
    expect(screen.queryByLabelText(/Enunciado da questão/)).toBeNull()
    expect(screen.queryByLabelText('Gênero (opcional)')).toBeNull()
  })

  it('o enunciado de discursiva que passa do teto do tema, ao trocar para redação, é recusado no envio com o limite', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    escrever(/Enunciado da questão/, 'a'.repeat(700))
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Redação' }))
    escrever(/^Gênero/, 'crônica')
    gerar()
    expect(screen.getByText('Use até 600 caracteres em "Tema da redação".')).toBeTruthy()
    expect(corposEnviados()).toHaveLength(0)
  })

  it('a redação exige o gênero: sem ele o campo diz o porquê, o resumo o nomeia e nenhum pedido sai', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Redação' }))
    escrever(/^Tema da redação/, 'O uso de telas na escola')
    gerar()
    expect(screen.getByText('Diga o gênero do texto que o aluno vai escrever.')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toBe('Para gerar, confira: Gênero.')
    expect(document.activeElement).toBe(screen.getByLabelText(/^Gênero/))
    expect(corposEnviados()).toHaveLength(0)
    escrever(/^Gênero/, 'dissertativo-argumentativo')
    expect(screen.queryByText('Diga o gênero do texto que o aluno vai escrever.')).toBeNull()
    gerar()
    await waitFor(() => expect(corposEnviados()).toHaveLength(1))
    expect(corposEnviados()[0]).toMatchObject({ formato: 'redacao', enunciado: 'O uso de telas na escola', genero: 'dissertativo-argumentativo' })
  })

  it('a discursiva sem gênero, sem critérios e sem nomes de nível pede só o essencial, com 4 níveis, e o corpo passa no contrato da rota', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar({ turma: VALOR_DA_TURMA_A })
    await formulario()
    escrever(/Enunciado da questão/, `  ${ENUNCIADO}  `)
    gerar()
    await waitFor(() => expect(corposEnviados()).toHaveLength(1))
    const corpo = corposEnviados()[0] as Record<string, unknown>
    expect(Object.keys(corpo).sort()).toEqual(['chaveEnvio', 'disciplinaId', 'enunciado', 'formato', 'niveis', 'turmaId'])
    expect(corpo).toMatchObject({ turmaId: TURMA_A.id, disciplinaId: QUIMICA.id, formato: 'discursiva', enunciado: ENUNCIADO, niveis: 4 })
    expect(gerarRubricaRequestSchema.safeParse(corpo).success).toBe(true)
  })

  it('a turma do pedido que abriu o cartão já vem escolhida, mesmo havendo mais de uma', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'confirmado'), vinculo(2, TURMA_B, PORTUGUES, 'confirmado')] } } })
    montar({ turma: `${TURMA_B.id}:${PORTUGUES.id}` })
    await formulario()
    expect((screen.getByLabelText(/Turma e disciplina/) as HTMLSelectElement).value).toBe(`${TURMA_B.id}:${PORTUGUES.id}`)
  })

  it('o enunciado vazio não sai: o campo diz o que preencher e o foco vai a ele', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    escrever(/Enunciado da questão/, '   ')
    gerar()
    expect(screen.getByText('Preencha "Enunciado da questão".')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText(/Enunciado da questão/))
    expect(corposEnviados()).toHaveLength(0)
  })

  it('com mais de uma turma, nada vem escolhido: sem a turma não sai pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'confirmado'), vinculo(2, TURMA_B, PORTUGUES, 'confirmado')] } } })
    montar()
    await formulario()
    expect((screen.getByLabelText(/Turma e disciplina/) as HTMLSelectElement).value).toBe('')
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    expect(screen.getByText('Escolha uma opção em "Turma e disciplina".')).toBeTruthy()
    expect(corposEnviados()).toHaveLength(0)
  })

  it('duas disciplinas na mesma turma: o professor escolhe qual, e vão o disciplinaId e o resumo da escolhida', async () => {
    const rede = fakeNetwork()
    instalar(rede, { vinculos: { status: 200, corpo: { itens: [vinculo(1, TURMA_A, QUIMICA, 'confirmado'), vinculo(2, TURMA_A, PORTUGUES, 'confirmado')] } }, gerar: nuncaResponde })
    montar()
    await formulario()
    const turma = screen.getByLabelText(/Turma e disciplina/) as HTMLSelectElement
    expect([...turma.options].map((opcao) => opcao.textContent)).toEqual(['Escolha…', '1º A · Língua Portuguesa', '1º A · Química'])
    // A escolhida é a segunda da lista: o resumo que pegasse a primeira da turma diria a outra.
    fireEvent.change(turma, { target: { value: VALOR_DA_TURMA_A } })
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    await waitFor(() => expect(corposEnviados()).toHaveLength(1))
    expect([corposEnviados()[0]?.['turmaId'], corposEnviados()[0]?.['disciplinaId']]).toEqual([TURMA_A.id, QUIMICA.id])
    expect((document.querySelector('[data-motor="gerando"] > div') as HTMLElement).textContent).toBe('Rubrica · 1º A · Química · Questão discursiva · 4 níveis')
  })

  it('os critérios: entram até seis, o sétimo diz o limite; o vazio e o repetido recusam no campo; os nomes vão na ordem', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    const usuario = userEvent.setup()
    escrever(/Enunciado da questão/, ENUNCIADO)
    const acrescentar = screen.getByRole('button', { name: 'Acrescentar critério' })
    for (let n = 1; n <= 6; n += 1) await usuario.click(acrescentar)
    expect(screen.getByLabelText('Critério 6')).toBeTruthy()
    await usuario.click(acrescentar)
    expect(screen.queryByLabelText('Critério 7')).toBeNull()
    expect(screen.getByText('A rubrica tem no máximo 6 critérios.')).toBeTruthy()
    for (let n = 6; n >= 3; n -= 1) await usuario.click(screen.getByRole('button', { name: `Remover o critério ${String(n)}` }))
    expect(screen.queryByText('A rubrica tem no máximo 6 critérios.')).toBeNull()
    expect(document.activeElement).toBe(acrescentar)

    escrever('Critério 1', 'Argumento')
    gerar()
    expect(screen.getByText('Dê um nome ao critério, ou remova-o.')).toBeTruthy()
    escrever('Critério 2', ' argumentó ')
    expect(screen.getByText('Este critério já foi escrito. Dê outro nome, ou remova-o.')).toBeTruthy()
    expect(corposEnviados()).toHaveLength(0)
    escrever('Critério 2', 'Coesão')
    gerar()
    await waitFor(() => expect(corposEnviados()).toHaveLength(1))
    expect(corposEnviados()[0]).toMatchObject({ criterios: ['Argumento', 'Coesão'] })
  })

  it('tirar o primeiro critério não passa o texto dele ao segundo', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    const usuario = userEvent.setup()
    await usuario.click(screen.getByRole('button', { name: 'Acrescentar critério' }))
    await usuario.click(screen.getByRole('button', { name: 'Acrescentar critério' }))
    await usuario.type(screen.getByLabelText('Critério 1'), 'Primeiro')
    await usuario.type(screen.getByLabelText('Critério 2'), 'Segundo')
    await usuario.click(screen.getByRole('button', { name: 'Remover o critério 1' }))
    expect((screen.getByLabelText('Critério 1') as HTMLInputElement).value).toBe('Segundo')
    expect(screen.queryByLabelText('Critério 2')).toBeNull()
  })

  it('os níveis vão de 2 a 6, começam em 4, e os nomes acompanham a quantidade: "0" a "200" vão na ordem', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    const niveis = screen.getByLabelText('Níveis por critério') as HTMLSelectElement
    expect(niveis.value).toBe('4')
    expect([...niveis.options].map((opcao) => opcao.value)).toEqual(['2', '3', '4', '5', '6'])
    expect(screen.queryByLabelText('Nome do nível 5')).toBeNull()
    fireEvent.change(niveis, { target: { value: '6' } })
    escrever(/Enunciado da questão/, ENUNCIADO)
    const nomes = ['0', '40', '80', '120', '160', '200']
    nomes.forEach((nome, posicao) => escrever(`Nome do nível ${String(posicao + 1)}`, nome))
    gerar()
    await waitFor(() => expect(corposEnviados()).toHaveLength(1))
    expect(corposEnviados()[0]).toMatchObject({ niveis: 6, nomesDosNiveis: nomes })
  })

  it('os nomes dos níveis são todos ou nenhum, sem repetir; o nome de um nível que saiu não vai no pedido', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    const niveis = screen.getByLabelText('Níveis por critério')
    escrever(/Enunciado da questão/, ENUNCIADO)
    escrever('Nome do nível 1', 'Fraco')
    gerar()
    expect(screen.getAllByText('Escreva o nome deste nível, ou apague o nome de todos.')).toHaveLength(3)
    escrever('Nome do nível 2', 'fraco')
    expect(screen.getByText('Este nome já foi usado em outro nível.')).toBeTruthy()
    expect(corposEnviados()).toHaveLength(0)
    escrever('Nome do nível 2', 'Bom')
    escrever('Nome do nível 3', 'Ótimo')
    fireEvent.change(niveis, { target: { value: '2' } })
    gerar()
    await waitFor(() => expect(corposEnviados()).toHaveLength(1))
    expect(corposEnviados()[0]).toMatchObject({ niveis: 2, nomesDosNiveis: ['Fraco', 'Bom'] })
  })
})

describe('o envio e as falhas', () => {
  it('pronto: o resultado entra embaixo do pedido, a troca é dita a quem não vê, e "Editar os campos" volta ao formulário com o que foi escrito e o foco no título', async () => {
    const rede = fakeNetwork()
    instalar(rede, { execucao: { status: 200, corpo: { id: id(950), tarefa: 'gerar_rubrica', estado: 'concluida', resultado: { tipo: 'artefato', artefatoId: id(700), entregaId: null }, erro: null } } })
    rede.responderPor(`/v1/artefatos/${id(700)}`, nuncaResponde)
    montar()
    await formulario()
    const anuncio = () => document.querySelector('[data-anuncio-do-resultado]')?.textContent
    expect(anuncio()).toBe('')
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    expect(await screen.findByText('Carregando o que foi gerado…')).toBeTruthy()
    expect(anuncio()).toBe('Rubrica: geração concluída. O resultado está logo abaixo do pedido.')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Editar os campos' }))
    await formulario()
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Rubrica' }))
    expect((screen.getByLabelText(/Enunciado da questão/) as HTMLTextAreaElement).value).toBe(ENUNCIADO)
    expect(screen.queryByText('Carregando o que foi gerado…')).toBeNull()
    expect(anuncio()).toBe('')
  })

  it('a geração que demora avisa, sem largar o pedido; antes do prazo não há aviso', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const rede = fakeNetwork()
      instalar(rede)
      montar()
      await formulario()
      escrever(/Enunciado da questão/, ENUNCIADO)
      gerar()
      expect(await screen.findByText('Gerando… Isso leva alguns instantes.')).toBeTruthy()
      expect(document.querySelector('[data-aviso-fila="demora"]')).toBeNull()
      await act(() => vi.advanceTimersByTimeAsync(LIMIAR_DA_DEMORA_MS))
      expect(document.querySelector('[data-aviso-fila="demora"]')).not.toBeNull()
      expect(document.querySelector('[data-motor="gerando"]')).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('"Cancelar" existe só quando o cartão pode ser fechado, e o fecha', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    const aoCancelar = vi.fn()
    renderScreen(<CartaoDeFerramenta ferramenta="rubrica" nivel={2} aoCancelar={aoCancelar} />)
    await formulario()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(aoCancelar).toHaveBeenCalledTimes(1)
    cleanup()
    montar()
    await formulario()
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull()
  })

  // O segundo envio cai num `<form>` que já saiu do DOM, porque o cartão vira "gerando" na hora: o caso prova que um POST só sai, e não uma segunda submissão com o formulário na tela. A idempotência por `chaveEnvio` em paralelo é da API
  // (`ferramentas-rubrica.int.test.ts`).
  it('clique duplo em "Gerar": um POST só, com uma chaveEnvio', async () => {
    const rede = fakeNetwork()
    instalar(rede, { gerar: nuncaResponde })
    montar()
    await formulario()
    escrever(/Enunciado da questão/, ENUNCIADO)
    const form = screen.getByRole('form', { name: 'Rubrica' })
    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(await screen.findByText('Gerando… Isso leva alguns instantes.')).toBeTruthy()
    await waitFor(() => expect(corposEnviados()).toHaveLength(1))
    expect(corposEnviados()[0]?.['chaveEnvio']).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('gerando: o pedido recolhido diz a turma, o formato e os níveis, sem o enunciado, e o foco vai a ele', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    expect(await screen.findByText('Gerando… Isso leva alguns instantes.')).toBeTruthy()
    const recolhido = document.querySelector('[data-motor="gerando"] > div') as HTMLElement
    expect(recolhido.textContent).toContain('Rubrica · 1º A · Química · Questão discursiva · 4 níveis')
    expect(recolhido.textContent).not.toContain(ENUNCIADO)
    expect(document.activeElement).toBe(recolhido)
    expect(screen.queryByRole('button', { name: 'Editar os campos' })).toBeNull()
  })

  it('o cartão que volta a abrir com a geração no ar mostra o pedido recolhido com a turma, o formato e os níveis do pedido que saiu', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    montar()
    await formulario()
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    await screen.findByText('Gerando… Isso leva alguns instantes.')
    cleanup()
    montar()
    await screen.findByText('Gerando… Isso leva alguns instantes.')
    expect((document.querySelector('[data-motor="gerando"] > div') as HTMLElement).textContent).toBe('Rubrica · 1º A · Química · Questão discursiva · 4 níveis')
  })

  it('na conversa o cartão leva o ícone da ferramenta ao lado do nome; sem pedir o ícone, não', async () => {
    const rede = fakeNetwork()
    instalar(rede)
    renderScreen(<CartaoDeFerramenta ferramenta="rubrica" nivel={2} comIcone />)
    await formulario()
    expect(screen.getByRole('heading', { level: 2, name: 'Rubrica' }).querySelector('svg')).not.toBeNull()
    cleanup()
    montar()
    await formulario()
    expect(screen.getByRole('heading', { level: 2, name: 'Rubrica' }).querySelector('svg')).toBeNull()
  })

  it('o pedido de juízo no enunciado: a recusa fixa em role="alert", com o foco nela, o que foi escrito mantido, e sem o código', async () => {
    const rede = fakeNetwork()
    let recusar = true
    instalar(rede, { gerar: () => (recusar ? erro(422, 'JULGAMENTO_DE_TEXTO_DE_ALUNO') : ACEITA) })
    montar()
    await formulario()
    escrever(/Enunciado da questão/, 'Dê a nota desta redação do aluno')
    gerar()
    const alerta = await waitFor(() => {
      const achado = document.querySelector('[data-falha-do-pedido]')
      if (achado === null) throw new Error('sem a recusa')
      return achado as HTMLElement
    })
    expect(alerta.getAttribute('role')).toBe('alert')
    expect(alerta.textContent).toBe(MENSAGENS_DE_ERRO.JULGAMENTO_DE_TEXTO_DE_ALUNO)
    expect(document.body.textContent).not.toContain('JULGAMENTO_DE_TEXTO_DE_ALUNO')
    expect(document.activeElement?.contains(alerta)).toBe(true)
    expect((screen.getByLabelText(/Enunciado da questão/) as HTMLTextAreaElement).value).toBe('Dê a nota desta redação do aluno')

    // Corrigido e pedido de novo, a recusa sai.
    recusar = false
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    expect(await screen.findByText('Gerando… Isso leva alguns instantes.')).toBeTruthy()
    expect(document.querySelector('[data-falha-do-pedido]')).toBeNull()
  })

  it('a recusa sai também quando o novo pedido não passa na conferência dos campos', async () => {
    const rede = fakeNetwork()
    instalar(rede, { gerar: erro(422, 'JULGAMENTO_DE_TEXTO_DE_ALUNO') })
    montar()
    await formulario()
    escrever(/Enunciado da questão/, 'Dê a nota desta redação do aluno')
    gerar()
    await waitFor(() => expect(document.querySelector('[data-falha-do-pedido]')).not.toBeNull())
    escrever(/Enunciado da questão/, '')
    gerar()
    expect(screen.getByText('Preencha "Enunciado da questão".')).toBeTruthy()
    expect(document.querySelector('[data-falha-do-pedido]')).toBeNull()
  })

  it('a execução que falha na saída do modelo: o aviso de fila com "Tentar de novo", sem o código', async () => {
    const rede = fakeNetwork()
    instalar(rede, { execucao: falhou('IA_SAIDA_INVALIDA') })
    montar()
    await formulario()
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    // A falha de saída vira o aviso de fila, que não recebe a mensagem do erro: as duas frases são dele.
    const aviso = document.querySelector('[data-aviso-fila="falha"]') as HTMLElement
    expect(within(aviso).getByText('Não foi possível responder agora.')).toBeTruthy()
    expect(aviso.textContent).toContain('Tente de novo em instantes.')
    expect(document.body.textContent).not.toContain('IA_SAIDA_INVALIDA')
    expect((screen.getByLabelText(/Enunciado da questão/) as HTMLTextAreaElement).value).toBe(ENUNCIADO)
  })

  it('a função suspensa no meio do caminho: a frase da suspensão, sem o código', async () => {
    const rede = fakeNetwork()
    instalar(rede, { gerar: erro(409, 'FUNCAO_SUSPENSA') })
    montar()
    await formulario()
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    await waitFor(() => expect(document.querySelector('[data-funcao-suspensa="conversa_e_ferramentas"]')).not.toBeNull())
    expect(document.body.textContent).not.toContain('FUNCAO_SUSPENSA')
  })

  it('o limite de pedidos (429 com Retry-After): a frase de espera com "Pedir de novo", sem código nem número cru', async () => {
    const rede = fakeNetwork()
    instalar(rede, { gerar: erro(429, 'LIMITE_EXCEDIDO', { 'Retry-After': '37' }) })
    montar()
    await formulario()
    escrever(/Enunciado da questão/, ENUNCIADO)
    gerar()
    expect(await screen.findByRole('button', { name: 'Pedir de novo' })).toBeTruthy()
    expect(document.body.textContent).toContain('Espere cerca de um minuto')
    expect(document.body.textContent).not.toMatch(/LIMITE_EXCEDIDO|429/)
    expect(within(screen.getByRole('form', { name: 'Rubrica' })).getByLabelText(/Enunciado da questão/)).toBeTruthy()
  })
})
