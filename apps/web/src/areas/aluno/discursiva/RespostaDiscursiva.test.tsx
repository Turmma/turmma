// @vitest-environment jsdom
import { ErrorCode } from '@educa/shared'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import type { PortaDaProva } from '../../../api/atividades-do-aluno'
import { createQueryClient } from '../../../api/query-client'
import { FIELD_BOX } from '../../../components/ui/fields/field-styles'
import { AVISO_DE_OUTRA_JANELA } from '../atividade'
import Atividade from '../Atividade'
import { filaDaAtividade, gravadorDaAtividade } from '../fila-de-respostas'
import { TEXTO_DA_FALHA_DO_TEXTO } from './resposta-discursiva'

/**
 * O texto da discursiva e da redação na tela do aluno (discursiva-e-redacao, 12.0; RF8, RF9, RF10): o contador e o limite, "Resposta salva" só com a confirmação, o aviso do que não foi salvo, a rubrica recolhível, a redação com o tema, o gênero
 * e o texto motivador, a outra janela, o tempo esgotado e a ausência de "Pedir ajuda ao Tutor". A rede é falsa; o gravador, a fila, o cliente de consultas e a tela são os de verdade. A cadência da gravação (relógio falso) é de `resposta-discursiva.test.ts`;
 * o tamanho, o toque e a queda de rede de verdade, de `e2e/aluno-discursiva.spec.ts`. Cada caso usa uma atividade (id) própria: o gravador, como a fila, é um por atividade e vive no módulo.
 */
setupScreen()
// Com a máquina carregada, digitar e esperar a tela passa dos 5 s do padrão.
vi.setConfig({ testTimeout: 60_000 })

/** As atividades que o caso abriu. A fila e o gravador de cada uma vivem no módulo e sobrevivem à desmontagem. */
const abertas = new Set<string>()

// Sem isto, o recuo de um caso que deixou texto ou resposta por salvar reenviava dentro do caso seguinte, na rede dele, quando a máquina lenta dava tempo de o relógio vencer.
afterEach(() => {
  const cliente = createQueryClient()
  for (const atividade of abertas) {
    filaDaAtividade(cliente, atividade).stop()
    gravadorDaAtividade(cliente, atividade).stop()
  }
  abertas.clear()
})

beforeEach(() => {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: Number(/min-width:\s*(\d+)px/.exec(consulta)?.[1] ?? Number.POSITIVE_INFINITY) <= 1366, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }))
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
const REQUISICAO = '0190f5a0-0000-7000-8000-000000000001'
const apiError = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: REQUISICAO } } })

const RUBRICA = {
  criterios: [
    {
      nome: 'Coesão sintética',
      niveis: [
        { nome: '0', descricao: 'Não articula as ideias.' },
        { nome: '120', descricao: 'Articula as ideias com clareza.' },
      ],
    },
  ],
}

const objetiva = { numero: 1, enunciado: 'Enunciado sintético da questão objetiva', alternativas: ['Quatro', 'Cinco', 'Seis', 'Sete'], ordemDasAlternativas: [0, 1, 2, 3] }
const discursiva = (numero: number, campos: Record<string, unknown> = {}) => ({ numero, formato: 'discursiva', enunciado: `Explique, com as suas palavras, o item ${String(numero)}.`, limiteDeCaracteres: 1_500, texto: '', sequencia: null, ...campos })

function prova(atividadeAplicadaId: string, discursivas: readonly Record<string, unknown>[], campos: Record<string, unknown> = {}): FakeResponse {
  return {
    status: 200,
    corpo: {
      comecou: true, modo: 'online_objetiva', janela: null,
      atividadeAplicadaId,
      titulo: 'Atividade sintética',
      avaliativa: false,
      estado: 'aberta',
      adaptacao: null,
      questoes: [objetiva],
      discursivas,
      respostas: [],
      enviadaEm: null,
      tempo: { limiteEm: null, agora: '2026-12-07T13:00:00.000Z', envio: null },
      ...campos,
    },
  }
}

const PORTA: PortaDaProva = { comecou: false, modo: 'online_objetiva', janela: null }

function montar(atividadeAplicadaId: string) {
  abertas.add(atividadeAplicadaId)
  const localizacao = memoryLocation({ path: `/aluno/atividades/${atividadeAplicadaId}` })
  return renderScreen(
    <Router hook={localizacao.hook}>
      <Atividade atividadeAplicadaId={atividadeAplicadaId} porta={PORTA} />
    </Router>,
  )
}

/** A rede da atividade: o `comecar` que a tela chama antes de ler a prova, e a prova com as discursivas dadas. */
function redeDa(id: string, discursivas: readonly Record<string, unknown>[], campos: Record<string, unknown> = {}): FakeNetwork {
  const rede = fakeNetwork()
  rede.responderPor(/\/atividades-aplicadas\/[^/]+\/comecar$/, prova(id, discursivas, campos))
  rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, prova(id, discursivas, campos))
  return rede
}

const gravada = (sequencia: number): FakeResponse => ({ status: 200, corpo: { sequencia } })

/** Os corpos dos `PUT` do texto, na ordem em que o gravador os mandou. */
const textosEnviados = (rede: FakeNetwork) =>
  rede.chamadas.flatMap((chamada, indice) => {
    if (chamada.metodo !== 'PUT' || !chamada.caminho.includes('/discursivas/')) return []
    const opcoes = vi.mocked(fetch).mock.calls[indice]?.[1]
    return [JSON.parse(String(opcoes?.body)) as { texto: string; sequencia: number }]
  })

/** Abre a atividade com a discursiva na vez (a objetiva é a primeira, e o mapa leva à seguinte). */
async function irParaADiscursiva(posicao: number) {
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: new RegExp(`^Questão ${String(posicao)},`) }))
  return { usuario, campo: await screen.findByRole<HTMLTextAreaElement>('textbox') }
}

const regiaoDeStatus = () => screen.getAllByRole('status').find((regiao) => regiao.hasAttribute('data-resposta')) as HTMLElement

describe('o campo, o contador e o limite (RF9)', () => {
  it('o contador diz "Faltam N caracteres", e o campo é rotulado', async () => {
    const id = idDaAtividade(201)
    redeDa(id, [discursiva(2)])
    montar(id)
    const { usuario, campo } = await irParaADiscursiva(2)

    expect(screen.getByRole('textbox', { name: 'Sua resposta' })).toBe(campo)
    // A caixa é a dos campos do produto (D72, D80): borda de 2 px, fundo `campo`, foco colado.
    expect(campo.className).toContain(FIELD_BOX)
    expect(screen.getByText('Faltam 1.500 caracteres')).toBeTruthy()
    await usuario.type(campo, 'Resposta')
    expect(screen.getByText('Faltam 1.492 caracteres')).toBeTruthy()
    expect(screen.getByText('Questão 2 de 2')).toBeTruthy()
  })

  it('o campo não passa do limite: o texto maior é cortado no limite, e o contador diz que ele chegou', async () => {
    const id = idDaAtividade(202)
    redeDa(id, [discursiva(2, { limiteDeCaracteres: 100 })])
    montar(id)
    const { campo } = await irParaADiscursiva(2)

    // O `maxLength` do navegador conta unidades UTF-16 (o emoji vale 2): o dobro do limite é o piso que não corta quem escreve só emoji; quem manda é `limitarOTexto`.
    expect(campo.maxLength).toBe(200)
    fireEvent.change(campo, { target: { value: 'a'.repeat(130) } })
    expect(campo.value).toBe('a'.repeat(100))
    expect(screen.getByText('Você chegou ao limite de 100 caracteres.')).toBeTruthy()
    fireEvent.change(campo, { target: { value: 'a'.repeat(99) } })
    expect(screen.getByText('Falta 1 caractere')).toBeTruthy()
  })

  it('1.500 emojis cabem na de 1.500 (a mesma contagem por pontos de código que a API usa), e o 1.501º não entra', async () => {
    const id = idDaAtividade(203)
    redeDa(id, [discursiva(2)])
    montar(id)
    const { campo } = await irParaADiscursiva(2)

    fireEvent.change(campo, { target: { value: '😀'.repeat(1_500) } })
    expect(Array.from(campo.value)).toHaveLength(1_500)
    expect(screen.getByText('Você chegou ao limite de 1.500 caracteres.')).toBeTruthy()
    fireEvent.change(campo, { target: { value: '😀'.repeat(1_501) } })
    expect(Array.from(campo.value)).toHaveLength(1_500)
  })
})

describe('"Resposta salva" só com a confirmação do servidor (RF8)', () => {
  it('salvando, o servidor ainda não confirmou: nada de "Resposta salva"; confirmado, ela aparece', async () => {
    const id = idDaAtividade(204)
    const rede = redeDa(id, [discursiva(2)])
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(`/v1/atividades-aplicadas/${id}/discursivas/2`, () => new Promise<FakeResponse>((resolver) => (liberar = resolver)))
    montar(id)
    const { usuario, campo } = await irParaADiscursiva(2)

    await usuario.type(campo, 'Minha resposta')
    await usuario.tab()
    await within(regiaoDeStatus()).findByText('Salvando o texto…')
    expect(screen.queryByText('Resposta salva')).toBeNull()
    expect(textosEnviados(rede)).toEqual([{ texto: 'Minha resposta', sequencia: 14 }])

    liberar(gravada(14))
    await within(regiaoDeStatus()).findByText('Resposta salva')
    expect(regiaoDeStatus().getAttribute('data-resposta')).toBe('salva')
  })

  it('a falha que não diz se gravou: o texto continua na tela, a tela diz que pode ter sido salvo, e não há "Resposta salva"', async () => {
    const id = idDaAtividade(205)
    const rede = redeDa(id, [discursiva(2)])
    rede.responderPor(`/v1/atividades-aplicadas/${id}/discursivas/2`, apiError(503, ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    montar(id)
    const { usuario, campo } = await irParaADiscursiva(2)

    await usuario.type(campo, 'Texto que não chegou')
    await usuario.tab()
    await within(regiaoDeStatus()).findByText(TEXTO_DA_FALHA_DO_TEXTO.passageira)
    expect(screen.queryByText('Resposta salva')).toBeNull()
    expect(campo.value).toBe('Texto que não chegou')
    expect(screen.getByRole('button', { name: 'Tentar salvar agora' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Questão 2, resposta ainda não salva/ })).toBeTruthy()
  })

  it('o texto que o servidor já tinha vem na tela, e já é "Resposta salva"', async () => {
    const id = idDaAtividade(206)
    redeDa(id, [discursiva(2, { texto: 'Texto de antes', sequencia: 5 })])
    montar(id)
    const { campo } = await irParaADiscursiva(2)

    expect(campo.value).toBe('Texto de antes')
    expect(regiaoDeStatus().textContent).toContain('Resposta salva')
  })
})

describe('duas janelas: a sequência maior que o servidor devolve (RF8)', () => {
  it('relê o texto, avisa na região de status e não diz "Resposta salva"', async () => {
    const id = idDaAtividade(207)
    const rede = fakeNetwork()
    rede.responderPor(/\/atividades-aplicadas\/[^/]+\/comecar$/, prova(id, [discursiva(2)]))
    let leituras = 0
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, () => prova(id, [++leituras === 1 ? discursiva(2) : discursiva(2, { texto: 'Texto da outra janela', sequencia: 99 })]))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/discursivas/2`, gravada(99))
    montar(id)
    const { usuario, campo } = await irParaADiscursiva(2)

    await usuario.type(campo, 'Texto desta janela')
    await usuario.tab()
    await within(regiaoDeStatus()).findByText(AVISO_DE_OUTRA_JANELA)
    await waitFor(() => expect(campo.value).toBe('Texto da outra janela'))
    expect(screen.queryByText('Resposta salva')).toBeNull()
    expect(regiaoDeStatus().getAttribute('data-resposta')).not.toBe('salva')
    expect(leituras).toBe(2)
  })
})

describe('o tempo esgotado (RF8)', () => {
  it('diz que vale o último texto salvo, e o texto continua na tela', async () => {
    const id = idDaAtividade(208)
    const rede = redeDa(id, [discursiva(2, { texto: 'O que já estava salvo', sequencia: 3 })])
    rede.responderPor(`/v1/atividades-aplicadas/${id}/discursivas/2`, apiError(503, ErrorCode.TEMPO_ESGOTADO))
    montar(id)
    const { usuario, campo } = await irParaADiscursiva(2)

    await usuario.type(campo, ' e mais um pouco')
    await usuario.tab()
    await within(regiaoDeStatus()).findByText(/Vale o último texto salvo/)
    expect(screen.queryByText('Resposta salva')).toBeNull()
    expect(campo.value).toBe('O que já estava salvo e mais um pouco')
    // Sem limite na prova, o relógio do servidor não diz que o tempo acabou: a tela tenta de novo, e o botão está à mão.
    expect(screen.getByRole('button', { name: 'Tentar salvar agora' })).toBeTruthy()
  })
})

describe('colar (D57: o vedado é testado, e o que não é vedado não ganha aviso)', () => {
  it('colar não mostra aviso nem chama nada além do `PUT` do texto', async () => {
    const id = idDaAtividade(209)
    const rede = redeDa(id, [discursiva(2)])
    rede.responderPor(`/v1/atividades-aplicadas/${id}/discursivas/2`, (caminho) => gravada(caminho.length > 0 ? 1 : 0))
    montar(id)
    const { usuario, campo } = await irParaADiscursiva(2)
    const antes = rede.chamadas.length

    await usuario.click(campo)
    await usuario.paste('Texto colado de outro lugar')
    expect(campo.value).toBe('Texto colado de outro lugar')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/colad|copi/i, { ignore: 'textarea' })).toBeNull()
    await usuario.tab()
    await within(regiaoDeStatus()).findByText('Resposta salva')
    expect(rede.chamadas.slice(antes).map(({ metodo, caminho }) => `${metodo} ${caminho.replace(/^.*\/v1/, '/v1')}`)).toEqual([`PUT /v1/atividades-aplicadas/${id}/discursivas/2`])
    expect(textosEnviados(rede)).toEqual([{ texto: 'Texto colado de outro lugar', sequencia: 1 }])
  })
})

describe('sem "Pedir ajuda ao Tutor" na discursiva (RF10)', () => {
  it('a objetiva da mesma atividade oferece o caminho, e a discursiva não', async () => {
    const id = idDaAtividade(210)
    redeDa(id, [discursiva(2)])
    montar(id)

    expect(await screen.findByRole('link', { name: 'Pedir ajuda ao Tutor nesta questão' })).toBeTruthy()
    await irParaADiscursiva(2)
    expect(screen.queryByRole('link', { name: /Pedir ajuda ao Tutor/ })).toBeNull()
    expect(screen.queryByText(/Tutor/)).toBeNull()
  })
})

describe('o fim da atividade com texto que o servidor não chegou a confirmar (RF8)', () => {
  it('o cartão do fim diz que vale o último texto salvo, e uma atividade sem texto perdido não traz o aviso', async () => {
    const id = idDaAtividade(216)
    const rede = fakeNetwork()
    let encerrou = false
    rede.responderPor(/\/atividades-aplicadas\/[^/]+\/comecar$/, prova(id, [discursiva(2)]))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, () => prova(id, [discursiva(2)], encerrou ? { estado: 'encerrada' } : {}))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/discursivas/2`, () => {
      encerrou = true
      return apiError(409, ErrorCode.ATIVIDADE_ENCERRADA)
    })
    // A resposta da objetiva é recusada pelo mesmo motivo: é ela que faz a tela reler a atividade, que agora diz que acabou.
    rede.responderPor(`/v1/atividades-aplicadas/${id}/respostas/1`, apiError(409, ErrorCode.ATIVIDADE_ENCERRADA))
    rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, apiError(404, ErrorCode.NAO_ENCONTRADO))
    montar(id)
    const { usuario, campo } = await irParaADiscursiva(2)

    await usuario.type(campo, 'Texto que não chegou')
    await usuario.tab()
    await within(regiaoDeStatus()).findByText(TEXTO_DA_FALHA_DO_TEXTO.encerrada)
    await usuario.click(screen.getByRole('button', { name: /^Questão 1,/ }))
    await usuario.click(await screen.findByRole('radio', { name: /^B\./ }))

    const cartao = await screen.findByRole('region', { name: 'Quem dá a aula encerrou esta atividade' })
    expect(within(cartao).getByRole('alert').textContent).toContain('A atividade acabou antes de o texto da questão 2 ser salvo. Vale o último texto salvo.')
    cleanup()

    const limpa = idDaAtividade(217)
    const redeLimpa = redeDa(limpa, [discursiva(2, { texto: 'Texto salvo', sequencia: 4 })], { estado: 'encerrada' })
    redeLimpa.responderPor(`/v1/atividades-aplicadas/${limpa}/meu-diagnostico`, apiError(404, ErrorCode.NAO_ENCONTRADO))
    montar(limpa)
    const cartaoLimpo = await screen.findByRole('region', { name: 'Quem dá a aula encerrou esta atividade' })
    expect(within(cartaoLimpo).queryByRole('alert')).toBeNull()
  })
})

describe('chegar à discursiva e sair dela (RF8)', () => {
  it('"Próxima" leva da última objetiva à discursiva, e só no último item ela fica desligada', async () => {
    const id = idDaAtividade(215)
    redeDa(id, [discursiva(2), discursiva(3)])
    montar(id)
    const usuario = userEvent.setup()
    const proxima = async () => (await screen.findByRole('button', { name: 'Próxima' })) as HTMLButtonElement

    expect((await proxima()).disabled).toBe(false)
    await usuario.click(await proxima())
    expect((await screen.findByRole<HTMLTextAreaElement>('textbox')).labels?.[0]?.textContent).toBe('Sua resposta')
    expect(screen.getByText('Questão 2 de 3')).toBeTruthy()
    expect((await proxima()).disabled).toBe(false)
    await usuario.click(await proxima())
    expect(screen.getByText('Questão 3 de 3')).toBeTruthy()
    expect((await proxima()).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Anterior' }) as HTMLButtonElement).disabled).toBe(false)
  })
})

describe('a rubrica recolhível e a redação (RF7)', () => {
  it('a rubrica chega recolhida, abre e fecha, e mostra critérios e níveis como a professora escreveu', async () => {
    const id = idDaAtividade(211)
    redeDa(id, [discursiva(2, { rubrica: RUBRICA })])
    montar(id)
    const { usuario } = await irParaADiscursiva(2)

    const botao = screen.getByRole('button', { name: 'Ver a rubrica' })
    expect(botao.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('Coesão sintética')).toBeNull()
    await usuario.click(botao)
    expect(screen.getByRole('button', { name: 'Esconder a rubrica' }).getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Coesão sintética')).toBeTruthy()
    expect(screen.getByText(/Articula as ideias com clareza\./)).toBeTruthy()
    await usuario.click(screen.getByRole('button', { name: 'Esconder a rubrica' }))
    expect(screen.queryByText('Coesão sintética')).toBeNull()
  })

  it('sem rubrica (a professora não a mostra ao aluno), não há botão', async () => {
    const id = idDaAtividade(212)
    redeDa(id, [discursiva(2)])
    montar(id)
    await irParaADiscursiva(2)
    expect(screen.queryByRole('button', { name: /rubrica/i })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Rubrica' })).toBeNull()
    // A discursiva que não é redação não tem tema, gênero nem texto motivador.
    expect(screen.queryByText(/^Tema$/)).toBeNull()
    expect(screen.queryByText(/Gênero/)).toBeNull()
    expect(screen.queryByRole('region', { name: 'Texto motivador' })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Sua resposta' })).toBeTruthy()
  })

  it('a redação mostra o tema, o gênero e o texto motivador, e o campo é "Sua redação"', async () => {
    const id = idDaAtividade(213)
    redeDa(
      id,
      [discursiva(2, { formato: 'redacao', enunciado: 'A importância da leitura na escola', genero: 'Dissertação argumentativa', textoMotivador: 'Texto motivador sintético sobre a leitura.', limiteDeCaracteres: 5_000 })],
      { questoes: [objetiva] },
    )
    montar(id)
    await irParaADiscursiva(2)

    expect(screen.getByText(/^Tema$/)).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: /A importância da leitura na escola/ })).toBeTruthy()
    expect(screen.getByText('Dissertação argumentativa')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Texto motivador' }).textContent).toContain('Texto motivador sintético sobre a leitura.')
    expect(screen.getByRole('textbox', { name: 'Sua redação' })).toBeTruthy()
    expect(screen.getByText('Faltam 5.000 caracteres')).toBeTruthy()
  })
})

describe('enviar com texto ainda não confirmado', () => {
  it('"Enviar a atividade" grava o texto na hora, sem esperar a pausa nem a saída do campo, e o envio espera a confirmação', async () => {
    const id = idDaAtividade(214)
    const rede = redeDa(id, [discursiva(2)])
    let liberar: (resposta: FakeResponse) => void = () => undefined
    rede.responderPor(`/v1/atividades-aplicadas/${id}/discursivas/2`, () => new Promise<FakeResponse>((resolver) => (liberar = resolver)))
    montar(id)
    const { campo } = await irParaADiscursiva(2)

    // Sem `userEvent`: o campo não perde o foco, e só o "Enviar" pode mandar o texto antes dos 3 s da pausa.
    fireEvent.change(campo, { target: { value: 'Texto a enviar' } })
    expect(textosEnviados(rede)).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Enviar a atividade' }))
    expect(textosEnviados(rede)).toEqual([{ texto: 'Texto a enviar', sequencia: 1 }])
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText(/ainda não foi salva/)).toBeTruthy()
    expect((within(dialogo).getByRole('button', { name: 'Enviar a atividade' }) as HTMLButtonElement).disabled).toBe(true)

    liberar(gravada(1))
    await waitFor(() => expect((within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Enviar a atividade' }) as HTMLButtonElement).disabled).toBe(false))
  })
})
