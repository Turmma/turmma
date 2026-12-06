// @vitest-environment jsdom
import type { DiscursivaDoDiagnostico, MeuDiagnosticoResponse } from '@educa/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { setupScreen, fakeNetwork, renderScreen, type FakeNetwork } from '../../../__fixtures__/render-screen'
import type { PortaDaProva } from '../../../api/atividades-do-aluno'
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

