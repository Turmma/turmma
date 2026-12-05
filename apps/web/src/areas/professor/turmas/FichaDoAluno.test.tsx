// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../../api/query-client'
import { classesOf } from '../../../__fixtures__/class-colors'
import { setupScreen, fakeNetwork, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import { formatDayAndTime } from '../../../format'
import { recarregarDepoisDoLote } from '../atividades/api/atividades'
import AlunosDaTurma from './AlunosDaTurma'

/**
 * A ficha do aluno (atencao-na-turma, 10.0; RF2), aberta pela aba Alunos de verdade: a rede é falsa e responde por caminho; a aba, o
 * painel e o cliente de consultas são os da web.
 */
setupScreen()

const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const TURMA = id(100)
const OUTRA_TURMA = id(101)
const ESCOLA = { id: id(2), nome: 'Escola sintética', slug: 'escola-sintetica' }
const ok = (corpo: unknown): FakeResponse => ({ status: 200, corpo })
const erro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } } })

const ANA = { usuarioId: id(3), nome: 'Ana Sintética' }
const BRUNO = { usuarioId: id(1), nome: 'Bruno Sintético' }

const HABILIDADE = { codigo: 'EF07MA01', descricao: 'Divisores e múltiplos' }
const MOTIVO_DE_HABILIDADE = { tipo: 'abaixo_da_metade', habilidade: HABILIDADE, acertos: 3, total: 8, atividades: 2 }
const MOTIVO_DE_ENTREGA = { tipo: 'nao_enviou', atividadeId: id(503), titulo: 'Prova de frações', encerradaEm: '2026-11-12T13:50:00.000Z' }

const HORA_DO_ENVIO = '2026-11-05T13:05:00.000Z'
const entrega = (n: number, titulo: string, campos: Record<string, unknown> = {}) => ({ atividadeId: id(n), titulo, data: '2026-11-05T12:00:00.000Z', situacao: 'enviou', enviadaEm: HORA_DO_ENVIO, correcao: 'aprovada', ...campos })
const contestacao = (questao: number, situacao: string, campos: Record<string, unknown> = {}) => ({ atividadeId: id(501), titulo: 'Lista 1', questao, alternativa: 1, situacao, criadaEm: '2026-11-13T12:00:00.000Z', decididaEm: '2026-11-16T12:00:00.000Z', ...campos })

interface Ficha {
  aluno?: { id: string; nome: string }
  saiuDaTurma?: boolean
  desde?: string | null
  porHabilidade?: readonly unknown[]
  entregas?: readonly unknown[]
  motivos?: readonly unknown[]
  contestacoes?: readonly unknown[]
  truncada?: boolean
}

const fichaDe = (aluno: { usuarioId: string; nome: string }, campos: Ficha = {}) =>
  ok({
    aluno: { id: aluno.usuarioId, nome: aluno.nome },
    saiuDaTurma: false,
    desde: '2026-03-02T12:00:00.000Z',
    porHabilidade: [
      {
        habilidade: HABILIDADE,
        acertos: 3,
        total: 8,
        atividades: [
          { id: id(501), titulo: 'Lista 1', data: '2026-11-05T12:00:00.000Z', acertos: 1, total: 4 },
          { id: id(503), titulo: 'Prova de frações', data: '2026-11-12T12:00:00.000Z', acertos: 2, total: 4 },
        ],
      },
    ],
    entregas: [entrega(501, 'Lista 1')],
    motivos: [MOTIVO_DE_HABILIDADE, MOTIVO_DE_ENTREGA],
    contestacoes: [contestacao(2, 'recusada')],
    truncada: false,
    ...campos,
  })

const saiu = (aluno: { usuarioId: string; nome: string }) => fichaDe(aluno, { saiuDaTurma: true, desde: null, porHabilidade: [], entregas: [], motivos: [], contestacoes: [] })

type Resposta = FakeResponse | (() => FakeResponse | Promise<FakeResponse>)

interface Leituras {
  atencao?: Resposta
  alunos?: Resposta
  daAna?: Resposta
  doBruno?: Resposta
}

const caminhoDaFicha = (aluno: { usuarioId: string }, turmaId = TURMA) => `/v1/turmas/${turmaId}/alunos/${aluno.usuarioId}/ficha`
const emAtencao = (...alunos: { usuarioId: string; nome: string }[]) => ok({ alunos: alunos.map((aluno) => ({ alunoId: aluno.usuarioId, nome: aluno.nome, motivos: [MOTIVO_DE_ENTREGA] })), truncada: false })

function instalarATurma(rede: FakeNetwork, turmaId: string, { atencao = emAtencao(ANA), alunos = ok({ itens: [BRUNO, ANA] }) }: Leituras = {}): void {
  rede.responderPor(`/v1/turmas/${turmaId}/atencao`, atencao)
  rede.responderPor(new RegExp(`^/v1/turmas/${turmaId}/alunos\\?`), alunos)
  rede.responderPor(`/v1/turmas/${turmaId}/desempenho`, ok({ turmaId, lotesAprovados: 0, porHabilidade: [], alunos: [] }))
  rede.responderPor(`/v1/turmas/${turmaId}/reivindicacoes`, ok({ itens: [] }))
  rede.responderPor(`/v1/turmas/${turmaId}/acesso`, ok({ expiraEm: null }))
}

function instalar(leituras: Leituras = {}): FakeNetwork {
  const rede = fakeNetwork()
  instalarATurma(rede, TURMA, leituras)
  rede.responderPor(caminhoDaFicha(ANA), leituras.daAna ?? fichaDe(ANA))
  rede.responderPor(caminhoDaFicha(BRUNO), leituras.doBruno ?? fichaDe(BRUNO))
  return rede
}

const aba = (cliente: ReturnType<typeof createQueryClient>, turmaId: string) => (
  <QueryClientProvider client={cliente}>
    <AlunosDaTurma turmaId={turmaId} turmaNome="7º A" escola={ESCOLA} aoPerderATurma={() => undefined} />
  </QueryClientProvider>
)

function montar() {
  const cliente = createQueryClient()
  const tela = render(aba(cliente, TURMA))
  return { cliente, ...tela }
}

const secaoDaAtencao = () => screen.getByRole('region', { name: 'Precisam de atenção' })
const porAluno = () => screen.getByRole('region', { name: 'Por aluno' })
const nomeNaAtencao = (nome: string) => within(secaoDaAtencao()).findByRole('button', { name: `Abrir a ficha de ${nome}` })
const nomeEmPorAluno = async (nome: string) => within(await screen.findByRole('region', { name: 'Por aluno' })).findByRole('button', { name: `Abrir a ficha de ${nome}` })
const painel = () => screen.getByRole('dialog')
const noPainel = () => within(painel())
const doPainel = (nome: string) => within(noPainel().getByRole('region', { name: nome }))
const itens = (rotulo: string) => within(noPainel().getByRole('list', { name: rotulo })).getAllByRole('listitem').map((item) => item.textContent)
const chamadasAFicha = (rede: FakeNetwork) => rede.chamadas.filter((chamada) => chamada.caminho.endsWith('/ficha')).map((chamada) => chamada.caminho)
const fechar = () => noPainel().getByRole('button', { name: 'Fechar' })
const fichasNoCache = (cliente: ReturnType<typeof createQueryClient>) => cliente.getQueryCache().findAll({ queryKey: ['desempenho', 'ficha'] })

function segurada(): { resposta: Promise<FakeResponse>; liberar: (resposta: FakeResponse) => void } {
  let liberar: (resposta: FakeResponse) => void = () => undefined
  const resposta = new Promise<FakeResponse>((resolver) => (liberar = resolver))
  return { resposta, liberar }
}

async function abrirAFichaDaAna(usuario = userEvent.setup()) {
  await usuario.click(await nomeNaAtencao(ANA.nome))
  await noPainel().findByRole('region', { name: 'Contestações' })
  return usuario
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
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

afterEach(() => window.history.replaceState(null, '', '/'))

describe('A ficha do aluno: pelos dois caminhos (atencao-na-turma, 10.0; RF2)', () => {
  it('o nome abre a ficha em "Precisam de atenção" e em "Por aluno": o mesmo painel, lido pelo id do aluno, e o endereço não muda', async () => {
    window.history.replaceState(null, '', '/professor/turmas/x?aba=alunos')
    const rede = instalar()
    const { cliente } = montar()
    const passos = window.history.length
    const usuario = userEvent.setup()

    const naAtencao = await nomeNaAtencao(ANA.nome)
    expect(naAtencao.textContent).toBe(ANA.nome)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(chamadasAFicha(rede)).toEqual([])
    await usuario.click(naAtencao)
    expect(screen.getByRole('dialog', { name: `Ficha de ${ANA.nome}` })).toBeTruthy()
    await noPainel().findByRole('region', { name: 'Por habilidade' })
    const pelaAtencao = painel().textContent
    await usuario.click(fechar())
    expect(screen.queryByRole('dialog')).toBeNull()
    // A ficha não fica guardada: fechar a tira do cache, e abrir de novo lê outra vez.
    await waitFor(() => expect(fichasNoCache(cliente)).toEqual([]))

    await usuario.click(await nomeEmPorAluno(ANA.nome))
    await noPainel().findByRole('region', { name: 'Por habilidade' })
    expect(painel().textContent).toBe(pelaAtencao)
    expect(chamadasAFicha(rede)).toEqual([caminhoDaFicha(ANA), caminhoDaFicha(ANA)])
    expect(window.location.pathname + window.location.search).toBe('/professor/turmas/x?aba=alunos')
    expect(window.history.length).toBe(passos)
    for (const guardado of [window.localStorage, window.sessionStorage]) expect(JSON.stringify(Object.entries(guardado))).not.toContain('Sintétic')
  })

  it('cada aluno tem a sua ficha: a de "Por aluno" é a do aluno da linha', async () => {
    const rede = instalar()
    montar()
    const usuario = userEvent.setup()

    await usuario.click(await nomeEmPorAluno(BRUNO.nome))

    expect(screen.getByRole('dialog', { name: `Ficha de ${BRUNO.nome}` })).toBeTruthy()
    await noPainel().findByRole('region', { name: 'Por habilidade' })
    expect(chamadasAFicha(rede)).toEqual([caminhoDaFicha(BRUNO)])
  })

  it('dois alunos com o mesmo nome: o segundo nome abre a ficha do segundo id', async () => {
    const outraAna = { usuarioId: id(4), nome: ANA.nome }
    const rede = instalar({ alunos: ok({ itens: [outraAna, ANA] }), atencao: emAtencao() })
    rede.responderPor(caminhoDaFicha(outraAna), fichaDe(outraAna, { motivos: [] }))
    montar()
    const usuario = userEvent.setup()

    const nomes = await within(await screen.findByRole('region', { name: 'Por aluno' })).findAllByRole('button', { name: `Abrir a ficha de ${ANA.nome}` })
    expect(nomes).toHaveLength(2)
    await usuario.click(nomes[1] as HTMLElement)

    await noPainel().findByRole('region', { name: 'Por habilidade' })
    expect(chamadasAFicha(rede)).toEqual([caminhoDaFicha(outraAna)])
    expect(doPainel('Por que está em atenção').getByText('Nenhum motivo de atenção agora')).toBeTruthy()
  })
})

describe('A ficha do aluno: os estados', () => {
  it('carregando: "Carregando a ficha…" dentro do painel, sem número e sem erro', async () => {
    const leitura = segurada()
    instalar({ daAna: () => leitura.resposta })
    montar()
    const usuario = userEvent.setup()
    await usuario.click(await nomeNaAtencao(ANA.nome))

    expect(noPainel().getByText('Carregando a ficha…')).toBeTruthy()
    expect(noPainel().queryByRole('region')).toBeNull()
    expect(noPainel().queryByRole('alert')).toBeNull()
    leitura.liberar(fichaDe(ANA))
    await noPainel().findByRole('region', { name: 'Por habilidade' })
    expect(noPainel().queryByText('Carregando a ficha…')).toBeNull()
  })

  it('com dado: a linha de onde vêm os números e as quatro seções, em ordem, com cada atividade da habilidade', async () => {
    instalar()
    montar()
    await abrirAFichaDaAna()

    expect(noPainel().getByText('Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo')).toBeTruthy()
    expect(noPainel().getAllByRole('heading', { level: 3 }).map((titulo) => titulo.textContent)).toEqual(['Por que está em atenção', 'Por habilidade', 'O que enviou', 'Contestações'])
    expect(doPainel('Por que está em atenção').getByText('Quem acertou menos da metade numa habilidade, em ao menos 2 atividades e 4 questões dela, ou não enviou uma atividade que já encerrou.')).toBeTruthy()
    expect(itens('Motivos de atenção')).toEqual(['Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades', 'Não enviou: Prova de frações'])
    const habilidades = doPainel('Por habilidade')
    expect(habilidades.getByText('EF07MA01: 3 de 8')).toBeTruthy()
    expect(habilidades.getByText('Divisores e múltiplos')).toBeTruthy()
    // O acerto sobre o total vai com espaço que não quebra: a 360 px "1 de 4" não se parte entre duas linhas.
    expect(itens('Atividades de EF07MA01')).toEqual(['Lista 1, 05/11: 1\u00A0de\u00A04', 'Prova de frações, 12/11: 2\u00A0de\u00A04'])
    expect(doPainel('O que enviou').getByText('Atividades desde que entrou na turma, em 02/03.')).toBeTruthy()
    expect(itens('Entregas')).toEqual([`Lista 1, 05/11Enviou em ${formatDayAndTime(HORA_DO_ENVIO)} · Correção aprovada`])
    expect(itens('Contestações do aluno')).toEqual(['Lista 1, questão 2: acha que a certa é BRecusada · contestada em 13/11, respondida em 16/11'])
    // Sem corte, não há a linha dele; e quem está na turma não lê "Saiu da turma".
    expect(noPainel().queryByText(/A ficha mostra até/)).toBeNull()
    expect(noPainel().queryByText('Saiu da turma')).toBeNull()
  })

  it('as entregas: sem hora inventada no envio sem hora (o papel), "Não enviou", a ainda aberta, e a correção que espera o professor sem sugerir resultado', async () => {
    instalar({
      daAna: fichaDe(ANA, {
        entregas: [
          entrega(601, 'No papel', { enviadaEm: null, correcao: 'esperando_voce' }),
          entrega(602, 'Sem correção', { enviadaEm: null, correcao: null }),
          entrega(603, 'Faltou', { situacao: 'nao_enviou', enviadaEm: null, correcao: null }),
          entrega(604, 'Em curso', { situacao: 'aberta', enviadaEm: null, correcao: null }),
        ],
      }),
    })
    montar()
    await abrirAFichaDaAna()

    expect(itens('Entregas')).toEqual([
      'No papel, 05/11Enviou · Sem resultado: a correção espera a sua aprovação',
      'Sem correção, 05/11Enviou',
      'Faltou, 05/11Não enviou',
      'Em curso, 05/11Ainda aberta, sem envio',
    ])
  })

  it('as contestações: cada situação escrita como fato, a aberta sem data de resposta, sem família de cor de pendência nem de erro', async () => {
    instalar({
      daAna: fichaDe(ANA, {
        contestacoes: [
          contestacao(1, 'aberta', { decididaEm: null, alternativa: 0 }),
          contestacao(2, 'aceita_valendo', { alternativa: 2 }),
          contestacao(3, 'aceita_esperando', { alternativa: 3 }),
          contestacao(4, 'aceita_corrigida_de_novo'),
          contestacao(5, 'recusada'),
          contestacao(6, 'recusada_e_corrigida'),
        ],
      }),
    })
    montar()
    await abrirAFichaDaAna()

    const datas = ' · contestada em 13/11, respondida em 16/11'
    expect(itens('Contestações do aluno')).toEqual([
      'Lista 1, questão 1: acha que a certa é AAberta, sem resposta · contestada em 13/11',
      `Lista 1, questão 2: acha que a certa é CAceita: o gabarito corrigido está valendo${datas}`,
      `Lista 1, questão 3: acha que a certa é DAceita: a nova correção ainda espera aprovação${datas}`,
      `Lista 1, questão 4: acha que a certa é BAceita, e o gabarito foi corrigido de novo depois${datas}`,
      `Lista 1, questão 5: acha que a certa é BRecusada${datas}`,
      `Lista 1, questão 6: acha que a certa é BRecusada, e depois o gabarito passou a ser a alternativa marcada${datas}`,
    ])
    const secao = noPainel().getByRole('region', { name: 'Contestações' })
    const classes = [secao, ...secao.querySelectorAll('*')].flatMap((elemento) => [...classesOf(elemento)])
    expect(classes.filter((classe) => /erro|vermelho|pendente|amarelo/.test(classe))).toEqual([])
  })

  it('a questão sem habilidade fica à parte, como "Sem habilidade", com a explicação, sem código inventado', async () => {
    instalar({ daAna: fichaDe(ANA, { porHabilidade: [{ habilidade: null, acertos: 1, total: 2, atividades: [{ id: id(501), titulo: 'Lista 1', data: '2026-11-05T12:00:00.000Z', acertos: 1, total: 2 }] }] }) })
    montar()
    await abrirAFichaDaAna()

    expect(doPainel('Por habilidade').getByText('Sem habilidade: 1 de 2')).toBeTruthy()
    expect(doPainel('Por habilidade').getByText('Esta questão não tem habilidade da BNCC associada.')).toBeTruthy()
    expect(itens('Atividades de Sem habilidade')).toEqual(['Lista 1, 05/11: 1\u00A0de\u00A02'])
  })

  it('sem correção aprovada: diz isso, sem "0 de 0", e as entregas aparecem', async () => {
    instalar({ daAna: fichaDe(ANA, { porHabilidade: [], motivos: [], entregas: [entrega(501, 'Lista 1', { correcao: null, enviadaEm: null })] }) })
    montar()
    await abrirAFichaDaAna()

    expect(doPainel('Por habilidade').getByText('Sem correção aprovada nas suas disciplinas')).toBeTruthy()
    expect(painel().textContent).not.toContain('0 de 0')
    expect(noPainel().queryByRole('list', { name: 'Acertos por habilidade' })).toBeNull()
    expect(itens('Entregas')).toEqual(['Lista 1, 05/11Enviou'])
  })

  it('sem motivo, sem entrega e sem contestação: cada seção diz o que não há, sem lista vazia', async () => {
    instalar({ daAna: fichaDe(ANA, { motivos: [], entregas: [], contestacoes: [] }) })
    montar()
    await abrirAFichaDaAna()

    expect(doPainel('Por que está em atenção').getByText('Nenhum motivo de atenção agora')).toBeTruthy()
    expect(doPainel('O que enviou').getByText('Nenhuma atividade das suas disciplinas desde então')).toBeTruthy()
    expect(doPainel('Contestações').getByText('Nenhuma contestação')).toBeTruthy()
    for (const lista of ['Motivos de atenção', 'Entregas', 'Contestações do aluno']) expect(noPainel().queryByRole('list', { name: lista })).toBeNull()
  })

  it('`truncada`: a linha do corte, com os três tetos', async () => {
    instalar({ daAna: fichaDe(ANA, { truncada: true }) })
    montar()
    await abrirAFichaDaAna()

    expect(noPainel().getByText('A ficha mostra até 60 habilidades, as 200 atividades mais recentes em cada lista e até 700 contestações. Há mais além destes.')).toBeTruthy()
  })

  it('saiu da turma: só "Saiu da turma", sem número, seção nem linha de origem', async () => {
    instalar({ daAna: saiu(ANA) })
    montar()
    const usuario = userEvent.setup()
    await usuario.click(await nomeNaAtencao(ANA.nome))

    expect(await noPainel().findByText('Saiu da turma')).toBeTruthy()
    expect(noPainel().queryByRole('region')).toBeNull()
    expect(noPainel().queryByRole('list')).toBeNull()
    expect(painel().textContent).not.toMatch(/\d/)
    expect(painel().textContent).not.toContain('Das correções aprovadas')
  })

  it('sem média, colegas nem Tutor, e sem palavra de nota ou de posição', async () => {
    instalar()
    montar()
    await abrirAFichaDaAna()

    expect(painel().textContent).not.toMatch(/m[ée]dia(?!s)|ranking|posiç|colega|tutor|\bnotas?\b|\bconceitos?\b|pontuaç/i)
    expect(painel().textContent).not.toContain(BRUNO.nome)
  })

  it('erro: dentro do painel, com "Tentar de novo", e a aba continua; tentar de novo relê com o foco no painel e mostra a ficha', async () => {
    let falhar = true
    const releitura = segurada()
    instalar({ daAna: () => (falhar ? erro(409, 'CONFLITO') : releitura.resposta) })
    montar()
    const usuario = userEvent.setup()
    await usuario.click(await nomeNaAtencao(ANA.nome))

    const botao = await noPainel().findByRole('button', { name: 'Tentar de novo' })
    expect(noPainel().getByRole('alert')).toBeTruthy()
    expect(noPainel().queryByText('Carregando a ficha…')).toBeNull()
    expect(within(porAluno()).getByRole('button', { name: `Abrir a ficha de ${BRUNO.nome}` })).toBeTruthy()
    falhar = false
    await usuario.click(botao)

    await noPainel().findByText('Carregando a ficha…')
    // O botão saiu da tela: o foco está no conteúdo do painel, e não no `body` nem no "Fechar".
    expect(document.activeElement).toBe(painel().querySelector('[data-painel-miolo] > div[tabindex="-1"]'))
    releitura.liberar(fichaDe(ANA))
    await noPainel().findByRole('region', { name: 'Por habilidade' })
    expect(noPainel().queryByRole('alert')).toBeNull()
  })

  it('com a ficha aberta, a aprovação do lote a relê, e a releitura que falha tira os números velhos e mostra o erro; tentar de novo diz que tenta, num pedido só', async () => {
    let falhar = false
    const releitura = segurada()
    let segurar = false
    const rede = instalar({ daAna: () => (segurar ? releitura.resposta : falhar ? erro(409, 'CONFLITO') : fichaDe(ANA)) })
    const { cliente } = montar()
    await abrirAFichaDaAna()
    expect(chamadasAFicha(rede)).toHaveLength(1)

    falhar = true
    await act(() => recarregarDepoisDoLote(cliente))

    await noPainel().findByRole('alert')
    expect(noPainel().queryByRole('region')).toBeNull()
    expect(painel().textContent).not.toContain('de 8')
    expect(chamadasAFicha(rede)).toHaveLength(2)

    segurar = true
    const botao = noPainel().getByRole('button', { name: 'Tentar de novo' })
    act(() => {
      botao.click()
      botao.click()
    })
    expect(await noPainel().findByText('Tentando de novo…')).toBeTruthy()
    expect(chamadasAFicha(rede)).toHaveLength(3)
    releitura.liberar(fichaDe(ANA))
    await noPainel().findByRole('region', { name: 'Por habilidade' })
    expect(noPainel().queryByRole('alert')).toBeNull()
  })
})

describe('A ficha do aluno: fechar, trocar e recomeçar', () => {
  it('ao fechar, o foco volta ao nome que a abriu, nas duas seções', async () => {
    instalar()
    montar()
    const usuario = userEvent.setup()

    const naAtencao = await nomeNaAtencao(ANA.nome)
    await usuario.click(naAtencao)
    await usuario.click(fechar())
    expect(document.activeElement).toBe(naAtencao)

    const naTabela = await nomeEmPorAluno(ANA.nome)
    await usuario.click(naTabela)
    await usuario.click(fechar())
    expect(document.activeElement).toBe(naTabela)
  })

  it('no clique que não foca o botão, o do Safari, ao fechar o foco volta ao nome mesmo assim', async () => {
    instalar()
    montar()
    const usuario = userEvent.setup()
    const nome = await nomeNaAtencao(ANA.nome)
    expect(document.activeElement).toBe(document.body)

    // `fireEvent.click` entrega o clique sem o foco que o `userEvent` poria: é o que o Safari faz.
    fireEvent.click(nome)
    await usuario.click(fechar())

    expect(document.activeElement).toBe(nome)
  })

  it('com o nome fora de "Precisam de atenção", o foco vai ao título dessa seção', async () => {
    let saiuDaLista = false
    instalar({ atencao: () => (saiuDaLista ? emAtencao() : emAtencao(ANA)) })
    const { cliente } = montar()
    const usuario = await abrirAFichaDaAna()

    saiuDaLista = true
    await act(() => recarregarDepoisDoLote(cliente))
    await screen.findByText('Ninguém precisa de atenção agora')
    await usuario.click(fechar())

    expect(document.activeElement).toBe(within(secaoDaAtencao()).getByRole('heading', { name: 'Precisam de atenção' }))
  })

  it('com a linha fora de "Por aluno", o foco vai ao título dessa seção', async () => {
    let saiuDaLista = false
    instalar({ alunos: () => ok({ itens: saiuDaLista ? [BRUNO] : [BRUNO, ANA] }) })
    const { cliente } = montar()
    const usuario = userEvent.setup()
    await usuario.click(await nomeEmPorAluno(ANA.nome))

    saiuDaLista = true
    await act(() => cliente.refetchQueries({ queryKey: ['alunos-da-turma'] }))
    await waitFor(() => expect(within(porAluno()).queryByRole('button', { name: `Abrir a ficha de ${ANA.nome}` })).toBeNull())
    await usuario.click(fechar())

    expect(document.activeElement).toBe(within(porAluno()).getByRole('heading', { name: 'Por aluno' }))
  })

  it('com a seção "Por aluno" inteira fora da tela, o foco vai ao título do acesso, e não ao `body`', async () => {
    let esvaziou = false
    instalar({ alunos: () => ok({ itens: esvaziou ? [] : [ANA] }) })
    const { cliente } = montar()
    const usuario = userEvent.setup()
    await usuario.click(await nomeEmPorAluno(ANA.nome))

    esvaziou = true
    await act(() => cliente.refetchQueries({ queryKey: ['alunos-da-turma'] }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Por aluno' })).toBeNull())
    await usuario.click(fechar())

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Acesso dos alunos' }))
  })

  it('outra turma na aba fecha a ficha, sem pedir o aluno da primeira na segunda', async () => {
    const rede = instalar()
    instalarATurma(rede, OUTRA_TURMA, { atencao: emAtencao(), alunos: ok({ itens: [] }) })
    const { cliente, rerender } = montar()
    await abrirAFichaDaAna()

    rerender(aba(cliente, OUTRA_TURMA))
    await screen.findByText('Ninguém precisa de atenção agora')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(chamadasAFicha(rede)).toEqual([caminhoDaFicha(ANA)])

    // De volta à primeira, a ficha não reabre sozinha.
    rerender(aba(cliente, TURMA))
    await nomeNaAtencao(ANA.nome)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('recomeço: fechada a ficha do primeiro ainda a caminho, abrir outro aluno não mostra o primeiro, e a leitura dele é abortada', async () => {
    const daAna = segurada()
    const doBruno = segurada()
    instalar({ daAna: () => daAna.resposta, doBruno: () => doBruno.resposta })
    const daRede = globalThis.fetch
    let sinalDaAna: AbortSignal | undefined
    vi.stubGlobal('fetch', (caminho: string, opcoes?: RequestInit) => {
      if (caminho === caminhoDaFicha(ANA)) sinalDaAna = opcoes?.signal ?? undefined
      return daRede(caminho, opcoes)
    })
    const { cliente } = montar()
    const usuario = userEvent.setup()
    await usuario.click(await nomeNaAtencao(ANA.nome))
    await waitFor(() => expect(sinalDaAna).toBeDefined())
    await usuario.click(fechar())
    expect(sinalDaAna?.aborted).toBe(true)

    await usuario.click(await nomeEmPorAluno(BRUNO.nome))
    await act(async () => daAna.liberar(fichaDe(ANA, { motivos: [MOTIVO_DE_ENTREGA] })))

    expect(noPainel().getByText('Carregando a ficha…')).toBeTruthy()
    expect(noPainel().queryByRole('region')).toBeNull()
    doBruno.liberar(fichaDe(BRUNO, { motivos: [] }))
    await noPainel().findByRole('region', { name: 'Por habilidade' })
    expect(doPainel('Por que está em atenção').getByText('Nenhum motivo de atenção agora')).toBeTruthy()
    expect(fichasNoCache(cliente).map((consulta) => consulta.queryKey)).toEqual([['desempenho', 'ficha', TURMA, BRUNO.usuarioId]])
  })
})
