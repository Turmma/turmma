// @vitest-environment jsdom
import { ErrorCode, MENSAGENS_DE_ERRO, type DiscursivaDoDiagnostico, type MeuDiagnosticoResponse } from '@educa/shared'
import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork, type FakeResponse } from '../../../__fixtures__/render-screen'
import type { PortaDaProva } from '../../../api/atividades-do-aluno'
import { TEXTO_DA_ESPERA_PELA_CORRECAO } from '../atividades'
import Atividade from '../Atividade'

/**
 * O resultado da discursiva e da redação na tela do aluno (discursiva-e-redacao, 15.0; RF17; Tech Spec §7b(d)): o texto, a rubrica com o nível marcado e os outros à vista, a devolutiva assinada pela pessoa, sem total, e a parte da
 * IA (a correção de objetiva) separada da parte da professora. A rede é falsa; o cliente de consultas e a tela são os de verdade. A medida (1366 × 768 e 360 px) e o caminho de ponta a ponta são de `e2e/professor-discursiva.spec.ts`.
 */
setupScreen()

/** A largura da janela que `matchMedia` diz ter: 1366 (o Chromebook) por padrão, e 360 no caso do celular. */
let largura = 1366

beforeEach(() => {
  largura = 1366
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: Number(/min-width:\s*(\d+)px/.exec(consulta)?.[1] ?? Number.POSITIVE_INFINITY) <= largura, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  )
})

/** O vocabulário que o resultado nunca usa (D55; regra 70, item 2a): nota, conceito, pontuação, e as contas de total. */
const VOCABULARIO_DE_NOTA = /\bnotas?\b|\bconceitos?\b|pontuaç|\btotal\b|\bsoma\b|\bmédia\b|%|\bde 1\.?000\b/i

const idDaAtividade = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const CITACAO = { materialId: '0190f5a0-0000-7000-8000-0000000000b1', pagina: 3, trecho: 'Trecho sintético.' }
const ENVIADA_EM = '2026-12-07T13:30:00.000Z'

/** Uma rubrica de cinco critérios de 0 a 200, como a da redação: o nível "120" de um critério não é o "120" de outro, e nada os soma. */
const rubrica = (criterios = 5) => ({
  criterios: Array.from({ length: criterios }, (_, posicao) => ({
    nome: `Critério ${String(posicao + 1)}`,
    niveis: [0, 40, 120, 160, 200].map((valor) => ({ nome: String(valor), descricao: `Descrição do nível ${String(valor)} do critério ${String(posicao + 1)}.` })),
  })),
})

function discursiva(campos: Partial<DiscursivaDoDiagnostico> = {}): DiscursivaDoDiagnostico {
  return {
    numero: 2,
    formato: 'discursiva',
    enunciado: 'Explique o balanceamento de uma equação.',
    rubrica: rubrica(2),
    texto: 'Texto sintético do aluno sobre o balanceamento.',
    emBranco: false,
    correcao: { niveis: [1, 3], devolutiva: 'Boa explicação, falta o exemplo.', corrigidaPor: { nome: 'Camila Souza sintética' } },
    ...campos,
  }
}

const redacao = (campos: Partial<DiscursivaDoDiagnostico> = {}): DiscursivaDoDiagnostico =>
  discursiva({ numero: 1, formato: 'redacao', enunciado: 'Tema sintético da redação.', genero: 'Artigo de opinião', textoMotivador: 'Texto motivador sintético.', rubrica: rubrica(5), texto: 'Redação sintética do aluno.', correcao: { niveis: [2, 2, 3, 1, 4], devolutiva: 'Boa estrutura.', corrigidaPor: { nome: 'Camila Souza sintética' } }, ...campos })

/** O diagnóstico de uma atividade só de discursivas: o `total` é o número de objetivas, e é zero. */
function diagnosticoSoDeDiscursivas(id: string, discursivas: readonly DiscursivaDoDiagnostico[]): MeuDiagnosticoResponse {
  return { atividadeAplicadaId: id, titulo: 'Redação sintética', acertos: 0, total: 0, porHabilidade: [], questoes: [], discursivas: [...discursivas], aprovadoPor: { nome: 'Camila Souza sintética' }, aprovadoEm: '2026-12-07T15:00:00.000Z' }
}

/** O diagnóstico da mista: uma objetiva acertada e as discursivas. */
function diagnosticoMisto(id: string, discursivas: readonly DiscursivaDoDiagnostico[]): MeuDiagnosticoResponse {
  return {
    atividadeAplicadaId: id,
    titulo: 'Lista com discursiva',
    acertos: 1,
    total: 1,
    porHabilidade: [],
    questoes: [{ numero: 1, alternativa: 1, gabarito: 1, correta: true, explicacao: 'A certa é a segunda.', citacao: CITACAO }],
    discursivas: [...discursivas],
    aprovadoPor: { nome: 'Camila Souza sintética' },
    aprovadoEm: '2026-12-07T15:00:00.000Z',
  }
}

function prova(id: string, objetivas: number) {
  return {
    comecou: true,
    modo: 'online_objetiva',
    janela: null,
    atividadeAplicadaId: id,
    titulo: 'Atividade sintética',
    avaliativa: false,
    estado: 'aberta',
    adaptacao: null,
    questoes: Array.from({ length: objetivas }, (_, indice) => ({ numero: indice + 1, enunciado: `Enunciado da questão ${String(indice + 1)}`, alternativas: ['Quatro', 'Cinco', 'Seis', 'Sete'], ordemDasAlternativas: [0, 1, 2, 3] })),
    discursivas: [],
    respostas: [],
    enviadaEm: ENVIADA_EM,
    tempo: { limiteEm: null, agora: '2026-12-07T14:00:00.000Z', envio: null },
  }
}

const PORTA: PortaDaProva = { comecou: true, modo: 'online_objetiva', janela: null }

/** Abre a atividade já enviada, com o diagnóstico que o servidor mandar. */
function abrir(id: string, objetivas: number, diagnostico: MeuDiagnosticoResponse): FakeNetwork {
  const rede = fakeNetwork()
  rede.responderPor(/\/atividades-aplicadas\/[^/]+\/comecar$/, { status: 200, corpo: prova(id, objetivas) })
  rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, { status: 200, corpo: prova(id, objetivas) })
  rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, { status: 200, corpo: diagnostico })
  const localizacao = memoryLocation({ path: `/aluno/atividades/${id}` })
  renderScreen(
    <Router hook={localizacao.hook}>
      <Atividade atividadeAplicadaId={id} porta={PORTA} />
    </Router>,
  )
  return rede
}

const resultado = () => screen.findByRole('region', { name: 'Seu resultado' })
const secaoDaDiscursiva = async () => within(await resultado()).findByRole('region', { name: /Questões discursivas|Sua redação/ })

describe('o resultado da discursiva (15.0; RF17)', () => {
  it('mostra o texto, a rubrica com o nível marcado, a devolutiva e quem corrigiu; o nível de outro critério não vem marcado', async () => {
    abrir(idDaAtividade(1), 0, diagnosticoSoDeDiscursivas(idDaAtividade(1), [discursiva()]))
    const secao = await secaoDaDiscursiva()

    expect(within(secao).getByText('Texto sintético do aluno sobre o balanceamento.')).toBeTruthy()
    expect(within(secao).getByText('Boa explicação, falta o exemplo.')).toBeTruthy()
    expect(within(secao).getByText('Corrigida por Camila Souza sintética')).toBeTruthy()
    // Os níveis marcados são o 1 do critério 1 ("40") e o 3 do critério 2 ("160"); cada critério tem um só.
    const marcados = secao.querySelectorAll('[data-nivel="marcado"]')
    expect(marcados).toHaveLength(2)
    expect(marcados[0]?.textContent).toContain('40: Descrição do nível 40 do critério 1.')
    expect(marcados[1]?.textContent).toContain('160: Descrição do nível 160 do critério 2.')
    // Os outros níveis estão à vista, sem marca, na ordem em que foram escritos.
    const primeiroCriterio = within(secao).getByRole('group', { name: 'Critério 1' })
    const niveis = primeiroCriterio.querySelectorAll('li')
    expect([...niveis].map((nivel) => nivel.getAttribute('data-nivel'))).toEqual(['outro', 'marcado', 'outro', 'outro', 'outro'])
    expect([...niveis].map((nivel) => nivel.textContent?.match(/(\d+):/)?.[1])).toEqual(['0', '40', '120', '160', '200'])
    expect(within(primeiroCriterio).getAllByText('Nível marcado')).toHaveLength(1)
    // A borda reforça o selo de texto: só o nível marcado a leva (a marca não depende de cor, mas o par tem de bater).
    expect([...niveis].map((nivel) => nivel.classList.contains('border-noite'))).toEqual([false, true, false, false, false])
    // A discursiva comum não tem tema, gênero nem texto motivador: só a redação os tem.
    expect(within(secao).queryByText(/^Tema$/)).toBeNull()
    expect(within(secao).queryByText(/Gênero:/)).toBeNull()
    expect(within(secao).queryByRole('region', { name: 'Texto motivador' })).toBeNull()
    expect(secao.querySelectorAll('[data-discursiva-corrigida="corrigida"]')).toHaveLength(1)
    expect(secao.querySelectorAll('[data-discursiva-corrigida="em_branco"]')).toHaveLength(0)
  })

  it('nenhum total, soma, média, percentual nem vocabulário de nota, com a rubrica de 0 a 200 em cinco critérios', async () => {
    abrir(idDaAtividade(2), 0, diagnosticoSoDeDiscursivas(idDaAtividade(2), [redacao()]))
    const secao = await secaoDaDiscursiva()
    // A soma dos níveis marcados (120 + 120 + 160 + 40 + 200 = 640) é o que a mutação "somar os níveis" mostraria.
    expect(secao.textContent).not.toContain('640')
    expect(secao.textContent).not.toMatch(VOCABULARIO_DE_NOTA)
    expect((await resultado()).textContent).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(secao.querySelectorAll('[data-nivel="marcado"]')).toHaveLength(5)
  })

  it('a resposta em branco diz "Você não respondeu esta questão.", sem rubrica vazia, e leva a devolutiva se houver', async () => {
    abrir(idDaAtividade(3), 0, diagnosticoSoDeDiscursivas(idDaAtividade(3), [discursiva({ texto: '', emBranco: true, correcao: { niveis: null, devolutiva: 'Você não chegou a escrever; vamos conversar.', corrigidaPor: { nome: 'Camila Souza sintética' } } })]))
    const secao = await secaoDaDiscursiva()

    expect(within(secao).getByText('Você não respondeu esta questão.')).toBeTruthy()
    expect(within(secao).queryByRole('region', { name: 'Rubrica' })).toBeNull()
    expect(secao.querySelectorAll('[data-nivel]')).toHaveLength(0)
    expect(within(secao).getByText('Você não chegou a escrever; vamos conversar.')).toBeTruthy()
    expect(within(secao).getByText('Corrigida por Camila Souza sintética')).toBeTruthy()
    // O texto do aluno não aparece (não há), e o item é o "em branco".
    expect(secao.querySelectorAll('[data-discursiva-corrigida="em_branco"]')).toHaveLength(1)
    expect(secao.querySelectorAll('[data-discursiva-corrigida="corrigida"]')).toHaveLength(0)
  })

  it('a em branco que ninguém comentou não tem rubrica, devolutiva nem "Corrigida por"', async () => {
    abrir(idDaAtividade(4), 0, diagnosticoSoDeDiscursivas(idDaAtividade(4), [discursiva({ texto: '', emBranco: true, correcao: null })]))
    const secao = await secaoDaDiscursiva()

    expect(within(secao).getByText('Você não respondeu esta questão.')).toBeTruthy()
    expect(within(secao).queryByRole('region', { name: 'Rubrica' })).toBeNull()
    expect(within(secao).queryByRole('region', { name: 'Devolutiva' })).toBeNull()
    expect(secao.textContent).not.toContain('Corrigida por')
  })

  it('a correção sem devolutiva mostra os níveis e não inventa uma devolutiva', async () => {
    abrir(idDaAtividade(5), 0, diagnosticoSoDeDiscursivas(idDaAtividade(5), [discursiva({ correcao: { niveis: [0, 0], devolutiva: null, corrigidaPor: { nome: 'Camila Souza sintética' } } })]))
    const secao = await secaoDaDiscursiva()

    expect(secao.querySelectorAll('[data-nivel="marcado"]')).toHaveLength(2)
    expect(within(secao).queryByRole('region', { name: 'Devolutiva' })).toBeNull()
  })

  it('o professor que saiu da escola vem sem nome, com a frase da aprovação do lote, e nunca com um id', async () => {
    abrir(idDaAtividade(6), 0, diagnosticoSoDeDiscursivas(idDaAtividade(6), [discursiva({ correcao: { niveis: [1, 1], devolutiva: null, corrigidaPor: null } })]))
    const secao = await secaoDaDiscursiva()

    expect(within(secao).getByText('Corrigida por quem dava aula para a turma')).toBeTruthy()
    expect(secao.textContent).not.toContain('null')
    expect(secao.textContent).not.toContain('undefined')
  })

  it('na mista, o professor que saiu da escola assina a correção de objetiva com a frase do lote, e nunca com um id', async () => {
    abrir(idDaAtividade(17), 1, { ...diagnosticoMisto(idDaAtividade(17), [discursiva()]), aprovadoPor: null })
    const tela = await resultado()
    await secaoDaDiscursiva()
    const bloco = tela.querySelector('[data-correcao-de-objetiva]')
    expect(bloco?.textContent).toContain('Correção aprovada por quem dava aula para a turma')
    expect(bloco?.textContent).not.toContain('null')
  })

  it('a mista: a discursiva fica fora do bloco assinado pela IA, com a assinatura da pessoa e sem selo de IA', async () => {
    abrir(idDaAtividade(7), 1, diagnosticoMisto(idDaAtividade(7), [discursiva()]))
    const tela = await resultado()
    const secao = await secaoDaDiscursiva()
    const blocoDaIA = tela.querySelector('[data-correcao-de-objetiva]')

    // A assinatura da correção de objetiva está no bloco dela, e a discursiva não está dentro dele.
    expect(blocoDaIA).not.toBeNull()
    expect(blocoDaIA?.querySelector('[data-assinatura]')).not.toBeNull()
    expect(blocoDaIA?.contains(secao)).toBe(false)
    expect(blocoDaIA?.textContent).not.toContain('Texto sintético do aluno')
    // A parte da professora não leva assinatura de função nem selo "IA": leva o nome da pessoa.
    expect(secao.querySelector('[data-assinatura]')).toBeNull()
    expect(secao.querySelector('[data-selo-ia]')).toBeNull()
    expect(within(secao).getByText('Corrigida por Camila Souza sintética')).toBeTruthy()
    expect(tela.textContent).toContain('Você acertou 1 de 1 questão.')
  })

  it('a redação só de discursiva, com o total das objetivas em zero: sem "0 de 0", sem resumo, sem a assinatura nem o selo da correção por IA, e sem a lista questão por questão', async () => {
    abrir(idDaAtividade(8), 0, diagnosticoSoDeDiscursivas(idDaAtividade(8), [redacao()]))
    const tela = await resultado()
    await secaoDaDiscursiva()

    expect(tela.textContent).not.toContain('0 de 0')
    expect(tela.textContent).not.toContain('Você acertou')
    expect(tela.textContent).not.toContain('Acertos por habilidade')
    expect(tela.textContent).not.toContain('Questão por questão')
    expect(tela.querySelector('[data-assinatura]')).toBeNull()
    expect(tela.querySelector('[data-selo-ia]')).toBeNull()
    expect(tela.querySelector('[data-correcao-de-objetiva]')).toBeNull()
    expect(tela.textContent).not.toContain('Correção aprovada por')
    expect(within(tela).getByRole('region', { name: 'Sua redação' })).toBeTruthy()
    // O tema, o gênero e o texto motivador são os da prova.
    expect(within(tela).getByText('Tema sintético da redação.')).toBeTruthy()
    expect(within(tela).getByText('Artigo de opinião')).toBeTruthy()
    expect(within(tela).getByText('Texto motivador sintético.')).toBeTruthy()
    expect(within(tela).getByText(/^Tema$/)).toBeTruthy()
    expect(within(tela).getByRole('region', { name: 'Texto motivador' })).toBeTruthy()
  })

  it('a atividade só de objetivas não ganha seção de discursiva', async () => {
    const id = idDaAtividade(9)
    const { discursivas: _fora, ...semDiscursivas } = diagnosticoMisto(id, [])
    abrir(id, 1, semDiscursivas)
    const tela = await resultado()

    expect(tela.querySelector('[data-resultado-da-discursiva]')).toBeNull()
    expect(tela.querySelector('[data-correcao-de-objetiva]')).not.toBeNull()
  })

  it('o título da seção diz "Questões discursivas" quando há discursiva, e "Sua redação" só quando o único item é a redação', async () => {
    // Uma discursiva comum sozinha não é "Sua redação".
    abrir(idDaAtividade(13), 0, diagnosticoSoDeDiscursivas(idDaAtividade(13), [discursiva()]))
    const sozinha = await resultado()
    await within(sozinha).findByRole('region', { name: 'Questões discursivas' })
    expect(within(sozinha).queryByRole('region', { name: 'Sua redação' })).toBeNull()
    cleanup()

    // A redação com outra discursiva: a seção é de questões, e a ordem dos títulos é a das questões.
    abrir(idDaAtividade(10), 0, diagnosticoSoDeDiscursivas(idDaAtividade(10), [redacao(), discursiva()]))
    const tela = await resultado()
    await within(tela).findByRole('region', { name: 'Questões discursivas' })
    expect(within(tela).queryByRole('region', { name: 'Sua redação' })).toBeNull()
    expect(within(tela).getAllByRole('heading', { level: 4 }).map((titulo) => titulo.textContent)).toEqual(['Redação', 'Discursiva 2'])
  })

  it('a lista rola por dentro e ganha nome e foco a partir de 1024 px; abaixo disso a página é que rola, e a lista não é mais uma parada do Tab', async () => {
    abrir(idDaAtividade(11), 0, diagnosticoSoDeDiscursivas(idDaAtividade(11), [redacao()]))
    const secao = await secaoDaDiscursiva()
    const lista = within(secao).getByRole('group', { name: 'Respostas escritas e corrigidas' })
    expect(lista.getAttribute('tabindex')).toBe('0')
    for (const classe of ['relative', 'lg:overflow-y-auto']) expect(lista.classList.contains(classe), classe).toBe(true)
    expect(lista.querySelectorAll('[data-discursiva-corrigida]').length).toBeGreaterThan(0)
    cleanup()

    largura = 360
    abrir(idDaAtividade(12), 0, diagnosticoSoDeDiscursivas(idDaAtividade(12), [redacao()]))
    const noCelular = await secaoDaDiscursiva()
    expect(within(noCelular).queryByRole('group', { name: 'Respostas escritas e corrigidas' })).toBeNull()
    expect(noCelular.querySelector('[tabindex]')).toBeNull()
  })

  it('na mista as duas partes rolam juntas, numa região só, a partir de 1024 px; nenhuma das duas listas rola sozinha, e abaixo disso rola a página', async () => {
    abrir(idDaAtividade(14), 1, diagnosticoMisto(idDaAtividade(14), [discursiva()]))
    const tela = await resultado()
    await secaoDaDiscursiva()
    const todo = within(tela).getByRole('group', { name: 'Objetivas e discursivas' })
    expect(todo.getAttribute('tabindex')).toBe('0')
    for (const classe of ['relative', 'lg:overflow-y-auto']) expect(todo.classList.contains(classe), classe).toBe(true)
    // As duas partes estão dentro dessa região, e nenhuma tem rolagem própria (nem o nome, nem o foco, nem a classe de rolar).
    expect(todo.querySelector('[data-correcao-de-objetiva]')).not.toBeNull()
    expect(todo.querySelector('[data-resultado-da-discursiva]')).not.toBeNull()
    expect(within(tela).queryByRole('group', { name: 'Questões corrigidas' })).toBeNull()
    expect(within(tela).queryByRole('group', { name: 'Respostas escritas e corrigidas' })).toBeNull()
    expect(tela.querySelectorAll('.lg\\:overflow-y-auto')).toHaveLength(1)
    cleanup()

    largura = 360
    abrir(idDaAtividade(15), 1, diagnosticoMisto(idDaAtividade(15), [discursiva()]))
    const noCelular = await resultado()
    await secaoDaDiscursiva()
    expect(within(noCelular).queryByRole('group', { name: 'Objetivas e discursivas' })).toBeNull()
    expect(noCelular.querySelector('[tabindex]:not([tabindex="-1"])')).toBeNull()
  })

  it('a atividade só de objetivas fica com a rolagem de sempre, sem a região da mista', async () => {
    const id = idDaAtividade(16)
    const { discursivas: _fora, ...soObjetivas } = diagnosticoMisto(id, [])
    abrir(id, 1, soObjetivas)
    const tela = await resultado()
    expect(within(tela).getByRole('group', { name: 'Questões corrigidas' }).getAttribute('tabindex')).toBe('0')
    expect(within(tela).queryByRole('group', { name: 'Objetivas e discursivas' })).toBeNull()
  })
})

/**
 * O resultado da discursiva **na prova no papel** (assistente-e-papel-na-discursiva, 13.0; RF5; `cenarios.md` §6, "Resultado do aluno"): o texto do aluno não entra no sistema, e o `meu-diagnostico` manda `texto` nulo. A tela diz onde a resposta
 * está, mostra o nível e a devolutiva que a professora lançou e a aprovação do lote deixou valer, e nunca "0 de 0". A rede é falsa; o cliente de consultas e a tela são os de verdade.
 */
const JANELA_DO_PAPEL = { abreEm: '2026-11-24T13:00:00.000Z', fechaEm: '2026-11-24T14:40:00.000Z' }
const PORTA_DO_PAPEL: PortaDaProva = { comecou: true, modo: 'papel_foto', janela: JANELA_DO_PAPEL }
const FOLHA = 'Sua resposta está na folha que você entregou.'

/** Uma discursiva na prova que o aluno lê: o texto vazio e sem `sequencia`, porque nada foi escrito na tela. */
const discursivaDaProva = (numero: number, formato: 'discursiva' | 'redacao' = 'discursiva') => ({ numero, formato, enunciado: `Enunciado ${String(numero)}`, limiteDeCaracteres: 3000, texto: '', sequencia: null })

/** `GET prova` do papel com o lote aprovado: sem `enviadaEm`, com o envio `papel` e as discursivas da prova (que a tela do fim conta). */
function provaDoPapel(id: string, objetivas: number, discursivasDaProvaDoAluno: readonly ReturnType<typeof discursivaDaProva>[] | undefined) {
  // Sem discursiva a prova não traz o campo (o contrato o dá por ausente), e não uma lista vazia.
  const { discursivas: _vazia, ...semDiscursivas } = prova(id, objetivas)
  return { ...semDiscursivas, modo: 'papel_foto', janela: JANELA_DO_PAPEL, avaliativa: true, estado: 'encerrada', ...(discursivasDaProvaDoAluno === undefined ? {} : { discursivas: [...discursivasDaProvaDoAluno] }), enviadaEm: null, tempo: { limiteEm: null, agora: '2026-11-24T15:00:00.000Z', envio: 'papel' } }
}

/** Abre a atividade do papel, com o diagnóstico que o servidor mandar (a resposta pronta, ou uma função para mudar entre uma chamada e outra). */
function abrirNoPapel(id: string, objetivas: number, discursivasDaProvaDoAluno: readonly ReturnType<typeof discursivaDaProva>[] | undefined, diagnostico?: FakeResponse | (() => FakeResponse)): FakeNetwork {
  const rede = fakeNetwork()
  rede.responderPor(`/v1/atividades-aplicadas/${id}/prova`, { status: 200, corpo: provaDoPapel(id, objetivas, discursivasDaProvaDoAluno) })
  if (diagnostico !== undefined) rede.responderPor(`/v1/atividades-aplicadas/${id}/meu-diagnostico`, diagnostico)
  const localizacao = memoryLocation({ path: `/aluno/atividades/${id}` })
  renderScreen(
    <Router hook={localizacao.hook}>
      <Atividade atividadeAplicadaId={id} porta={PORTA_DO_PAPEL} />
    </Router>,
  )
  return rede
}

const noPapel = (id: string, discursivas: readonly DiscursivaDoDiagnostico[]): FakeResponse => ({ status: 200, corpo: diagnosticoSoDeDiscursivas(id, discursivas) })
const respostaDeErro = (status: number, codigo: string): FakeResponse => ({ status, corpo: { erro: { codigo, mensagem: 'x', requisicaoId: '0197a1c0-0000-7000-8000-00000000aaaa' } } })

describe('o resultado da discursiva no papel (13.0; RF5)', () => {
  it('com o texto nulo: "Sua resposta está na folha que você entregou." no lugar do texto, a rubrica com o nível marcado, a devolutiva e quem corrigiu; sem bloco de texto vazio', async () => {
    const id = idDaAtividade(100)
    abrirNoPapel(id, 0, [discursivaDaProva(1)], noPapel(id, [discursiva({ numero: 1, texto: null })]))
    const secao = await secaoDaDiscursiva()

    const resposta = within(secao).getByRole('region', { name: 'Sua resposta' })
    expect(within(resposta).getByRole('heading', { name: 'Sua resposta' })).toBeTruthy()
    // A frase é o único conteúdo da seção: nenhum parágrafo de texto do aluno, vazio ou não.
    expect([...resposta.querySelectorAll('p')].map((paragrafo) => paragrafo.textContent)).toEqual([FOLHA])
    expect(within(secao).queryByRole('region', { name: 'Seu texto' })).toBeNull()
    expect(secao.querySelectorAll('[data-nivel="marcado"]')).toHaveLength(2)
    expect(within(secao).getByText('Boa explicação, falta o exemplo.')).toBeTruthy()
    expect(within(secao).getByText('Corrigida por Camila Souza sintética')).toBeTruthy()
    expect(secao.querySelectorAll('[data-discursiva-corrigida="corrigida"]')).toHaveLength(1)
  })

  it('o texto vazio não é o nulo: a prova online com `texto: ""` não ganha a frase da folha, e a seção segue "Seu texto"', async () => {
    abrir(idDaAtividade(101), 0, diagnosticoSoDeDiscursivas(idDaAtividade(101), [discursiva({ texto: '' })]))
    const secao = await secaoDaDiscursiva()

    expect(within(secao).getByRole('region', { name: 'Seu texto' })).toBeTruthy()
    expect(within(secao).getByRole('heading', { name: 'Seu texto' })).toBeTruthy()
    expect(within(secao).queryByRole('region', { name: 'Sua resposta' })).toBeNull()
    expect(within(secao).queryByRole('heading', { name: 'Sua resposta' })).toBeNull()
    expect(secao.textContent).not.toContain('na folha')
  })

  it('a em branco diz "Você não respondeu esta questão." e não a frase da folha, sem rubrica, e leva a devolutiva se houver', async () => {
    const id = idDaAtividade(102)
    abrirNoPapel(id, 0, [discursivaDaProva(1)], noPapel(id, [discursiva({ numero: 1, texto: null, emBranco: true, correcao: { niveis: null, devolutiva: 'Você não chegou a escrever; vamos conversar.', corrigidaPor: { nome: 'Camila Souza sintética' } } })]))
    const secao = await secaoDaDiscursiva()

    const resposta = within(secao).getByRole('region', { name: 'Sua resposta' })
    expect([...resposta.querySelectorAll('p')].map((paragrafo) => paragrafo.textContent)).toEqual(['Você não respondeu esta questão.'])
    expect(secao.textContent).not.toContain('na folha')
    expect(within(secao).queryByRole('region', { name: 'Rubrica' })).toBeNull()
    expect(within(secao).getByText('Você não chegou a escrever; vamos conversar.')).toBeTruthy()
    expect(secao.querySelectorAll('[data-discursiva-corrigida="em_branco"]')).toHaveLength(1)
  })

  it('o nível sem devolutiva mostra só o nível: nenhuma devolutiva inventada', async () => {
    const id = idDaAtividade(103)
    abrirNoPapel(id, 0, [discursivaDaProva(1)], noPapel(id, [discursiva({ numero: 1, texto: null, correcao: { niveis: [0, 2], devolutiva: null, corrigidaPor: { nome: 'Camila Souza sintética' } } })]))
    const secao = await secaoDaDiscursiva()

    expect(secao.querySelectorAll('[data-nivel="marcado"]')).toHaveLength(2)
    expect(within(secao).queryByRole('region', { name: 'Devolutiva' })).toBeNull()
    expect(within(secao).getByText(FOLHA)).toBeTruthy()
  })

  it('a versão que a API não manda (a pendente, a reaberta e ainda não aprovada) não aparece: só a frase da folha, sem rubrica, devolutiva nem "Corrigida por"', async () => {
    const id = idDaAtividade(104)
    abrirNoPapel(id, 0, [discursivaDaProva(1)], noPapel(id, [discursiva({ numero: 1, texto: null, correcao: null })]))
    const secao = await secaoDaDiscursiva()

    expect(within(secao).getByText(FOLHA)).toBeTruthy()
    expect(secao.querySelectorAll('[data-nivel]')).toHaveLength(0)
    expect(within(secao).queryByRole('region', { name: 'Rubrica' })).toBeNull()
    expect(within(secao).queryByRole('region', { name: 'Devolutiva' })).toBeNull()
    expect(secao.textContent).not.toContain('Corrigida por')
  })

  it('só de discursivas, o diagnóstico tem total zero e a tela não diz "0 de 0", resumo, assinatura da IA nem vocabulário de nota; o título do cartão do fim conta as discursivas e não há "Você respondeu"', async () => {
    const id = idDaAtividade(105)
    abrirNoPapel(id, 0, [discursivaDaProva(1), discursivaDaProva(2)], noPapel(id, [discursiva({ numero: 1, texto: null }), discursiva({ numero: 2, texto: null, correcao: { niveis: [1, 1], devolutiva: null, corrigidaPor: { nome: 'Camila Souza sintética' } } })]))
    const tela = await resultado()
    await secaoDaDiscursiva()

    expect(await screen.findByRole('heading', { name: 'Prova no papel · 24/11 · 2 discursivas' })).toBeTruthy()
    for (const texto of [tela.textContent ?? '', document.body.textContent ?? '']) {
      expect(texto).not.toContain('0 de 0')
      expect(texto).not.toContain('Você acertou')
      expect(texto).not.toContain('Você respondeu')
      expect(texto).not.toContain('Enviada em')
      expect(texto).not.toMatch(VOCABULARIO_DE_NOTA)
    }
    expect(tela.querySelector('[data-assinatura]')).toBeNull()
    expect(tela.querySelector('[data-correcao-de-objetiva]')).toBeNull()
  })

  it('uma redação só diz "1 redação" no título do cartão; a prova só de objetivas no papel fica com o rótulo de sempre', async () => {
    const id = idDaAtividade(106)
    abrirNoPapel(id, 0, [discursivaDaProva(1, 'redacao')], noPapel(id, [redacao({ texto: null })]))
    await secaoDaDiscursiva()
    expect(screen.getByRole('heading', { name: 'Prova no papel · 24/11 · 1 redação' })).toBeTruthy()
    cleanup()

    const soObjetivas = idDaAtividade(107)
    const { discursivas: _fora, ...semDiscursivas } = diagnosticoMisto(soObjetivas, [])
    abrirNoPapel(soObjetivas, 1, undefined, { status: 200, corpo: semDiscursivas })
    await resultado()
    // O cartão do fim só diz o que é do papel: o rótulo sem sufixo e a frase de sempre, e nenhum parágrafo a mais.
    const cartao = screen.getByRole('heading', { name: 'Prova no papel · 24/11' }).closest('section')
    expect([...(cartao?.querySelectorAll('p') ?? [])].map((paragrafo) => paragrafo.textContent)).toEqual(['Você fez esta prova no papel. Não dá mais para mudar as respostas.'])
    expect(document.body.textContent).not.toMatch(/discursiva|redação/i)
  })

  it('a mista no papel: a objetiva segue com a assinatura e "Você acertou", e a discursiva diz que a resposta está na folha', async () => {
    const id = idDaAtividade(108)
    abrirNoPapel(id, 1, [discursivaDaProva(2)], { status: 200, corpo: diagnosticoMisto(id, [discursiva({ texto: null })]) })
    const tela = await resultado()
    const secao = await secaoDaDiscursiva()

    expect(tela.textContent).toContain('Você acertou 1 de 1 questão.')
    expect(within(secao).getByText(FOLHA)).toBeTruthy()
    expect(tela.querySelector('[data-correcao-de-objetiva]')?.textContent).not.toContain('na folha')
    expect(screen.getByRole('heading', { name: 'Prova no papel · 24/11 · 1 discursiva' })).toBeTruthy()
  })

  it('carregando, aguardando a aprovação e erro: cada um diz o próximo passo, sem código, e "Tentar de novo" traz o resultado', async () => {
    const usuario = userEvent.setup()
    const id = idDaAtividade(109)
    const rede = abrirNoPapel(id, 0, [discursivaDaProva(1)])
    const segurada = rede.segurar()
    expect(await screen.findByText('Procurando o resultado…')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Seu resultado' })).toBeNull()
    segurada.liberar(respostaDeErro(404, ErrorCode.NAO_ENCONTRADO))
    expect((await screen.findByText(new RegExp(TEXTO_DA_ESPERA_PELA_CORRECAO))).textContent).toContain('O resultado aparece aqui depois que ela aprovar.')
    expect(screen.queryByRole('region', { name: 'Seu resultado' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    cleanup()

    const outro = idDaAtividade(110)
    let tentativas = 0
    // Limite excedido não é repetido sozinho: o erro aparece na hora.
    abrirNoPapel(outro, 0, [discursivaDaProva(1)], () => (++tentativas === 1 ? respostaDeErro(429, ErrorCode.LIMITE_EXCEDIDO) : noPapel(outro, [discursiva({ numero: 1, texto: null })])))
    expect((await screen.findByRole('alert')).textContent).toBe(MENSAGENS_DE_ERRO.LIMITE_EXCEDIDO)
    expect(document.body.textContent).not.toMatch(/429|LIMITE_EXCEDIDO/)
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await secaoDaDiscursiva()
    expect(screen.getByText(FOLHA)).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
