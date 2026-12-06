import type { Locator, Page, Request } from '@playwright/test'
import type { DiscursivaDoDiagnostico, MeuDiagnosticoResponse } from '../packages/shared/src/index.ts'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import { entrarComoAlunoPelaApi } from './support/aluno-api.ts'
import { apiError, diagnosticoDa, gate, minhaAtividade, mockAlunoApi, provaDa, type AlunoApiMock } from './support/aluno.ts'
import { servirOsAssetsDireto } from './support/assets-diretos.ts'
import { abrirNavegacao, entrarPelaApiSemMedirAPrimeiraCarga, esperarInicioDoAluno, lateral, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { horizontalOverflow, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { queryCache } from './support/query-cache.ts'
import { colocarAlunoNaTurma, confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha } from './support/seed.ts'
import { entregasNoBanco } from './support/db-assertions.ts'
import { aplicacaoDoArtefato } from './support/roteiro.ts'

/**
 * O resultado da discursiva e da redação, para o aluno (discursiva-e-redacao, 15.0; RF17; `cenarios.md` §6, "Resultado"), nos projetos `chromebook` (1366 × 768) e `celular` (360 px). A API das telas do aluno é simulada na página
 * (`support/aluno.ts`) e a sessão é de verdade; o que a API de verdade responde é de `apps/api/test/`, e o caminho inteiro, da redação à mão à devolutiva lida, é o do bloco do fim deste arquivo. **Nada aqui lê o texto do aluno com IA** (D55).
 */
const SCREEN_TIMEOUT_MS = 15_000

const principal = (page: Page): Locator => page.getByRole('main')
const resultado = (page: Page): Locator => principal(page).getByRole('region', { name: 'Seu resultado' })

async function activate(alvo: Locator, hasTouch: boolean): Promise<void> {
  await (hasTouch ? alvo.tap() : alvo.click())
}

/** Navega dentro da aplicação, sem recarregar: a sessão e a memória da aba continuam, como num clique. */
async function irPara(page: Page, caminho: string): Promise<void> {
  await page.evaluate((destino) => {
    window.history.pushState(null, '', destino)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, caminho)
}

/** A rubrica da redação: `criterios` critérios de `niveis` níveis, de 0 em diante em passos de 40, com descrição longa (a medida da tela é a do pior caso). */
function rubrica(criterios: number, niveis: number) {
  return {
    criterios: Array.from({ length: criterios }, (_, posicao) => ({
      nome: `Critério ${String(posicao + 1)}`,
      niveis: Array.from({ length: niveis }, (_, nivel) => ({ nome: String(nivel * 40), descricao: `Descrição sintética do nível ${String(nivel * 40)} do critério ${String(posicao + 1)}, escrita numa frase comprida o bastante para ocupar mais de uma linha numa coluna estreita.` })),
    })),
  }
}

const QUEM_CORRIGIU = { nome: 'Helena Sintética' }

function redacao(campos: Partial<DiscursivaDoDiagnostico> = {}): DiscursivaDoDiagnostico {
  return {
    numero: 1,
    formato: 'redacao',
    enunciado: 'Tema sintético da redação.',
    genero: 'Artigo de opinião',
    textoMotivador: 'Texto motivador sintético. '.repeat(20).trim(),
    rubrica: rubrica(5, 6),
    texto: 'Parágrafo sintético da redação do aluno. '.repeat(130).slice(0, 5000),
    emBranco: false,
    correcao: { niveis: [1, 2, 3, 4, 5], devolutiva: 'Devolutiva sintética da professora.', corrigidaPor: QUEM_CORRIGIU },
    ...campos,
  }
}

/** Uma discursiva comum (não a redação): sem tema, gênero nem texto motivador. */
function discursivaComum(numero: number, enunciado: string, campos: Partial<DiscursivaDoDiagnostico> = {}): DiscursivaDoDiagnostico {
  return { numero, formato: 'discursiva', enunciado, rubrica: rubrica(2, 3), texto: 'Texto curto.', emBranco: false, correcao: { niveis: [0, 2], devolutiva: null, corrigidaPor: QUEM_CORRIGIU }, ...campos }
}

/** O diagnóstico de uma atividade só de discursivas: `acertos` e `total` zero (o `total` é o número de objetivas). */
function diagnosticoDaRedacao(id: string, titulo: string, discursivas: readonly DiscursivaDoDiagnostico[] = [redacao()]): MeuDiagnosticoResponse {
  return { atividadeAplicadaId: id, titulo, acertos: 0, total: 0, porHabilidade: [], questoes: [], discursivas: [...discursivas], aprovadoPor: QUEM_CORRIGIU, aprovadoEm: '2026-12-07T15:00:00.000Z' }
}

/** A atividade enviada e já corrigida (sem objetiva): o aluno a abre pelo endereço e lê o resultado. */
function atividadeCorrigida(api: AlunoApiMock, titulo: string, diagnostico?: (id: string) => MeuDiagnosticoResponse, objetivas = false) {
  const atividade = minhaAtividade({ titulo, situacao: 'com_diagnostico', questoes: 1, enviadaEm: '2026-12-07T13:30:00.000Z' })
  api.atividades = [...api.atividades, atividade]
  api.provas.set(atividade.id, provaDa(atividade, { ...(objetivas ? {} : { questoes: [] }), discursivas: [], enviadaEm: atividade.enviadaEm }))
  if (diagnostico !== undefined) api.diagnosticos.set(atividade.id, diagnostico(atividade.id))
  return atividade
}

/** A sessão do aluno abre pela API, no contexto da página, e os pedaços do aplicativo vêm direto (a carga é de `casca.spec.ts`). */
async function entrarPelaApi(page: Page, aluno: Parameters<typeof entrarComoAlunoPelaApi>[1]): Promise<void> {
  await servirOsAssetsDireto(page)
  await entrarComoAlunoPelaApi(page.request, aluno)
}

/** O aluno entra com a API simulada pronta. */
async function entrarComA(page: Page, preparar: (api: AlunoApiMock) => void) {
  const api = await mockAlunoApi(page)
  preparar(api)
  const aluno = await criarAlunoComMatricula()
  await colocarAlunoNaTurma(aluno)
  await entrarPelaApi(page, aluno)
  return { api, aluno }
}

test.describe('o resultado da discursiva e da redação (15.0)', () => {
  test('carregando e erro: a tela abre sem resultado, diz o que fazer, e "Tentar de novo" traz o resultado', async ({ page, hasTouch }) => {
    test.slow()
    let atividadeId = ''
    const { api } = await entrarComA(page, (simulada) => {
      atividadeId = atividadeCorrigida(simulada, 'Redação do bimestre', (id) => diagnosticoDaRedacao(id, 'Redação do bimestre')).id
    })
    const segurada = gate()
    api.trocar('diagnostico', async (entrada) => {
      await segurada.aberta
      return api.responder('diagnostico', entrada)
    })
    await page.goto(`/aluno/atividades/${atividadeId}`)
    // Carregando: a tela já abriu, e o resultado ainda não existe nem some em silêncio.
    await expect(principal(page).getByText('Procurando o resultado…')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page)).toHaveCount(0)
    segurada.abrir()
    await expect(resultado(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })

    // Erro: a leitura falha, a tela diz o que fazer, e "Tentar de novo" traz o resultado.
    api.trocar('diagnostico', () => apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO'))
    await page.reload()
    await expect(principal(page).getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.INDISPONIVEL_TENTE_DE_NOVO, { timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page)).toHaveCount(0)
    api.trocar('diagnostico')
    await activate(principal(page).getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(resultado(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
  })

  test('o vazio (a correção ainda não foi aprovada) e, com dado, o texto, o nível marcado e a devolutiva assinada, sem o bloco da IA', async ({ page }) => {
    test.slow()
    let atividadeId = ''
    const { api } = await entrarComA(page, (simulada) => {
      atividadeId = atividadeCorrigida(simulada, 'Redação do bimestre', (id) => diagnosticoDaRedacao(id, 'Redação do bimestre')).id
    })
    // O vazio: a API responde como a atividade que não existe, e a tela não diz o que a correção achou.
    const diagnostico = api.diagnosticos.get(atividadeId)
    api.diagnosticos.delete(atividadeId)
    await page.goto(`/aluno/atividades/${atividadeId}`)
    await expect(principal(page).locator('[data-resultado="aguardando"]')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page)).toHaveCount(0)
    await expect(principal(page)).not.toContainText('Parágrafo sintético da redação')

    // Com dado: o texto dele, o nível marcado em cada critério (e só nele), a devolutiva e quem corrigiu. Sem o bloco da IA.
    if (diagnostico === undefined) throw new Error('o diagnóstico semeado sumiu')
    api.diagnosticos.set(atividadeId, diagnostico)
    await page.reload()
    await expect(resultado(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page).getByRole('region', { name: 'Sua redação' })).toBeVisible()
    await expect(resultado(page)).toContainText('Parágrafo sintético da redação do aluno.')
    await expect(resultado(page).locator('[data-nivel="marcado"]')).toHaveCount(5)
    await expect(resultado(page).locator('[data-nivel="outro"]')).toHaveCount(25)
    await expect(resultado(page)).toContainText('Devolutiva sintética da professora.')
    await expect(resultado(page)).toContainText('Corrigida por Helena Sintética')
    // A IA não corrigiu nada: nem "0 de 0", nem a assinatura, nem o selo, nem o vocabulário de nota.
    const texto = await resultado(page).innerText()
    expect(texto).not.toContain('0 de 0')
    expect(texto).not.toContain('Você acertou')
    await expect(resultado(page).locator('[data-assinatura], [data-selo-ia]')).toHaveCount(0)
    expect(texto).not.toMatch(VOCABULARIO_DE_NOTA)
  })

  test('na mista, a parte discursiva fica fora do bloco assinado pela IA, e a em branco diz que não respondeu, sem rubrica', async ({ page }) => {
    test.slow()
    let atividadeId = ''
    await entrarComA(page, (api) => {
      const atividade = atividadeCorrigida(api, 'Lista com discursiva', (id) => ({
        ...diagnosticoDa(minhaAtividade({ id })),
        titulo: 'Lista com discursiva',
        discursivas: [
          discursivaComum(4, 'Explique o balanceamento.'),
          discursivaComum(5, 'Conte um exemplo.', { texto: '', emBranco: true, correcao: { niveis: null, devolutiva: 'Fale comigo na aula.', corrigidaPor: QUEM_CORRIGIU } }),
        ],
      }), true)
      atividadeId = atividade.id
    })
    await page.goto(`/aluno/atividades/${atividadeId}`)
    await expect(resultado(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    const bloco = resultado(page).locator('[data-correcao-de-objetiva]')
    const discursivas = resultado(page).getByRole('region', { name: 'Questões discursivas' })
    await expect(bloco.locator('[data-assinatura]')).toHaveCount(1)
    await expect(bloco).toContainText('Você acertou 2 de 3 questões.')
    // A discursiva não está dentro do bloco da IA, e não leva assinatura de função nem selo.
    await expect(bloco.getByText('Texto curto.')).toHaveCount(0)
    await expect(discursivas.locator('[data-assinatura], [data-selo-ia]')).toHaveCount(0)
    await expect(discursivas).toContainText('Corrigida por Helena Sintética')
    // Em branco: a frase, sem rubrica, com a devolutiva.
    const emBranco = discursivas.locator('[data-discursiva-corrigida="em_branco"]')
    await expect(emBranco).toContainText('Você não respondeu esta questão.')
    await expect(emBranco).toContainText('Fale comigo na aula.')
    await expect(emBranco.locator('[data-nivel]')).toHaveCount(0)
    await expect(emBranco.getByRole('region', { name: 'Rubrica' })).toHaveCount(0)
    // A mista é a tela mais cheia: o resultado rola por dentro, numa região só, e a página, a 1366 × 768, não; a 360 px, sem rolar de lado.
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      const todo = resultado(page).getByRole('group', { name: 'Objetivas e discursivas' })
      expect(await todo.evaluate((elemento) => elemento.scrollHeight - elemento.clientHeight), 'a região da mista rola por dentro').toBeGreaterThan(0)
    }
  })

  test('a redação de 5.000 caracteres com a rubrica 5 × 6: a 1366 × 768 a página não rola e o resultado rola por dentro; a 360 px, sem rolar de lado; sem vocabulário de nota', async ({ page }) => {
    test.slow()
    let atividadeId = ''
    await entrarComA(page, (api) => {
      atividadeId = atividadeCorrigida(api, 'Redação do bimestre', (id) => diagnosticoDaRedacao(id, 'Redação do bimestre')).id
    })
    await page.goto(`/aluno/atividades/${atividadeId}`)
    await expect(resultado(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page).locator('[data-nivel="marcado"]')).toHaveCount(5)
    await paginaNaoRola(page)
    expect(await horizontalOverflow(page)).toBe(0)
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      // O resultado rola por dentro, com nome e foco para rolar pelo teclado, e o botão "Voltar" da página fica onde está.
      const lista = resultado(page).getByRole('group', { name: 'Respostas escritas e corrigidas' })
      expect(await lista.evaluate((elemento) => elemento.scrollHeight - elemento.clientHeight), 'a lista rola por dentro').toBeGreaterThan(0)
      await expect(lista).toHaveAttribute('tabindex', '0')
    } else {
      // Abaixo de 1024 px quem rola é a página, na vertical, e a lista não vira um segundo lugar de rolagem.
      await expect(resultado(page).getByRole('group', { name: 'Respostas escritas e corrigidas' })).toHaveCount(0)
    }
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    expect(await seriousViolations(page)).toEqual([])
  })
})

test.describe('o recomeço: nada do anterior aparece no resultado seguinte (15.0)', () => {
  test('recomeço 1: o aluno seguinte, na mesma aba e sem recarregar, não encontra o diagnóstico do anterior que ficou no cache', async ({ page, hasTouch }) => {
    test.slow()
    let atividadeId = ''
    const { api, aluno: primeiro } = await entrarComA(page, (simulada) => {
      atividadeId = atividadeCorrigida(simulada, 'Redação do bimestre', (id) => diagnosticoDaRedacao(id, 'Redação do bimestre', [redacao({ texto: 'TEXTO-SO-DO-PRIMEIRO' })])).id
    })
    const segundo = await criarAlunoComMatricula({ escola: primeiro })
    await page.goto(`/aluno/atividades/${atividadeId}`)
    await expect(resultado(page)).toContainText('TEXTO-SO-DO-PRIMEIRO', { timeout: SCREEN_TIMEOUT_MS })
    expect(JSON.stringify(await queryCache(page))).toContain('TEXTO-SO-DO-PRIMEIRO')

    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    expect(JSON.stringify(await queryCache(page))).not.toContain('TEXTO-SO-DO-PRIMEIRO')

    // O segundo entra na mesma aba, sem recarregar, e a mesma atividade ainda não tem correção aprovada para ele.
    api.diagnosticos.delete(atividadeId)
    await irPara(page, `/e/${segundo.slug}`)
    await page.getByLabel('Matrícula').fill(segundo.matricula)
    await page.getByLabel('Senha').fill(segundo.senha)
    await activate(page.getByRole('button', { name: /^Entrar$/ }), hasTouch)
    await esperarInicioDoAluno(page, segundo.nome)
    await irPara(page, `/aluno/atividades/${atividadeId}`)
    await expect(principal(page).locator('[data-resultado="aguardando"]')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText('TEXTO-SO-DO-PRIMEIRO')
    expect(JSON.stringify(await queryCache(page))).not.toContain('TEXTO-SO-DO-PRIMEIRO')
  })

  test('recomeço 2: o mesmo endereço aberto de novo traz o resultado que o servidor tem agora, e não o da leitura de antes', async ({ page }) => {
    test.slow()
    let atividadeId = ''
    const { api } = await entrarComA(page, (simulada) => {
      atividadeId = atividadeCorrigida(simulada, 'Redação do bimestre', (id) => diagnosticoDaRedacao(id, 'Redação do bimestre', [redacao({ correcao: { niveis: [0, 0, 0, 0, 0], devolutiva: 'DEVOLUTIVA-ANTIGA', corrigidaPor: QUEM_CORRIGIU } })])).id
    })
    await page.goto(`/aluno/atividades/${atividadeId}`)
    await expect(resultado(page)).toContainText('DEVOLUTIVA-ANTIGA', { timeout: SCREEN_TIMEOUT_MS })

    // A professora reviu a correção e aprovou de novo: a versão aprovada mais nova é outra.
    api.diagnosticos.set(atividadeId, diagnosticoDaRedacao(atividadeId, 'Redação do bimestre', [redacao({ correcao: { niveis: [5, 5, 5, 5, 5], devolutiva: 'DEVOLUTIVA-NOVA', corrigidaPor: QUEM_CORRIGIU } })]))
    // Sai da atividade e volta pelo menu, sem recarregar a página: é o cache da tela que não pode servir a leitura de antes como se fosse a de agora.
    await irPara(page, '/aluno/atividades')
    // A lista é uma tela que carrega por pedaços: só com o título dela na tela a atividade saiu de verdade (voltar antes disso deixa a mesma tela montada, e o caso não provaria o cache).
    await expect(principal(page).getByRole('heading', { level: 1, name: 'Tarefas' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page)).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })
    await irPara(page, `/aluno/atividades/${atividadeId}`)
    await expect(resultado(page)).toContainText('DEVOLUTIVA-NOVA', { timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page)).not.toContainText('DEVOLUTIVA-ANTIGA')
    await expect(resultado(page).locator('[data-nivel="marcado"]')).toHaveCount(5)
  })

  test('recomeço 3: a leitura atrasada da atividade anterior não mexe no resultado da que o aluno já abriu', async ({ page }) => {
    test.slow()
    let primeiraId = ''
    let segundaId = ''
    const { api } = await entrarComA(page, (simulada) => {
      primeiraId = atividadeCorrigida(simulada, 'Primeira redação', (id) => diagnosticoDaRedacao(id, 'Primeira redação', [redacao({ texto: 'TEXTO-DA-PRIMEIRA' })])).id
      segundaId = atividadeCorrigida(simulada, 'Segunda redação', (id) => diagnosticoDaRedacao(id, 'Segunda redação', [redacao({ texto: 'TEXTO-DA-SEGUNDA' })])).id
    })
    const segurada = gate()
    const daPrimeira = (pedido: Request) => pedido.url().includes(`/atividades-aplicadas/${primeiraId}/meu-diagnostico`)
    const terminou = new Promise<'respondida' | 'cancelada'>((resolver) => {
      page.on('requestfinished', (pedido) => daPrimeira(pedido) && resolver('respondida'))
      page.on('requestfailed', (pedido) => daPrimeira(pedido) && resolver('cancelada'))
    })
    api.trocar('diagnostico', async (entrada) => {
      // Só a leitura da primeira fica no ar: a da segunda responde como sempre.
      if (!entrada.url.pathname.includes(primeiraId)) return api.responder('diagnostico', entrada)
      await segurada.aberta
      return api.responder('diagnostico', entrada)
    })
    await page.goto(`/aluno/atividades/${primeiraId}`)
    await expect(principal(page).getByText('Procurando o resultado…')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await irPara(page, `/aluno/atividades/${segundaId}`)
    await expect(resultado(page)).toContainText('TEXTO-DA-SEGUNDA', { timeout: SCREEN_TIMEOUT_MS })

    // A leitura da primeira chega agora, com a segunda na tela: ela continua com o texto e o título dela.
    // Espera a leitura da primeira terminar de fato (respondida, ou cancelada se a tela a cancela ao sair) antes de negar o texto dela: sem isso a negação passaria
    // na hora, com a resposta atrasada ainda a caminho. O ouvinte nasceu antes de a tela sair da primeira, para não perder um cancelamento que já tenha acontecido.
    segurada.abrir()
    const fim = await terminou
    // Diz no relatório qual dos dois aconteceu: só a respondida prova que a resposta atrasada chegou e foi ignorada.
    test.info().annotations.push({ type: 'a leitura da primeira', description: fim })
    await page.evaluate(() => new Promise<void>((pronto) => requestAnimationFrame(() => requestAnimationFrame(() => pronto()))))
    await expect(resultado(page)).toContainText('TEXTO-DA-SEGUNDA')
    await expect(page.locator('body')).not.toContainText('TEXTO-DA-PRIMEIRA')
    await expect(page.getByRole('heading', { level: 1, name: 'Segunda redação' })).toBeVisible()
  })

  test('recomeço 4: a leitura que falha na atividade seguinte mostra o erro, e não o resultado da anterior; "Tentar de novo" traz o dela', async ({ page, hasTouch }) => {
    test.slow()
    let primeiraId = ''
    let segundaId = ''
    const { api } = await entrarComA(page, (simulada) => {
      primeiraId = atividadeCorrigida(simulada, 'Primeira redação', (id) => diagnosticoDaRedacao(id, 'Primeira redação', [redacao({ texto: 'TEXTO-DA-PRIMEIRA' })])).id
      segundaId = atividadeCorrigida(simulada, 'Segunda redação', (id) => diagnosticoDaRedacao(id, 'Segunda redação', [redacao({ texto: 'TEXTO-DA-SEGUNDA' })])).id
    })
    await page.goto(`/aluno/atividades/${primeiraId}`)
    await expect(resultado(page)).toContainText('TEXTO-DA-PRIMEIRA', { timeout: SCREEN_TIMEOUT_MS })

    api.trocar('diagnostico', (entrada) => (entrada.url.pathname.includes(segundaId) ? apiError(503, 'INDISPONIVEL_TENTE_DE_NOVO') : api.responder('diagnostico', entrada)))
    await irPara(page, `/aluno/atividades/${segundaId}`)
    await expect(principal(page).getByRole('alert')).toHaveText(MENSAGENS_DE_ERRO.INDISPONIVEL_TENTE_DE_NOVO, { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText('TEXTO-DA-PRIMEIRA')
    await expect(resultado(page)).toHaveCount(0)

    api.trocar('diagnostico')
    await activate(principal(page).getByRole('button', { name: 'Tentar de novo' }), hasTouch)
    await expect(resultado(page)).toContainText('TEXTO-DA-SEGUNDA', { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.locator('body')).not.toContainText('TEXTO-DA-PRIMEIRA')
  })
})

/**
 * O caminho de ponta a ponta, com a **API de verdade** (discursiva-e-redacao, 15.0; RF1, RF8, RF11 a RF17; `cenarios.md` §6): a professora escreve a redação à mão e a aplica; a aluna a escreve e envia (a outra escreve pela API); a professora
 * encerra, corrige às cegas e aprova; a aluna lê a devolutiva. Em série e em casos curtos (cada um cabe nos 15 s do portão): o que um caso deixa pronto, o seguinte encontra no banco, e a sessão de cada um é aberta pela API.
 * **Nada aqui lê o texto do aluno com IA** (D55): a correção é só da professora, e o banco não guarda nota nem entrega de IA para a redação.
 */
const TEXTO_DA_ANA = 'Texto sintético da redação da Ana, escrito à mão pela aluna.'
const TEXTO_DO_BRUNO = 'Texto sintético da redação do Bruno, escrito pela API.'
const DEVOLUTIVA_DA_ANA = 'Devolutiva sintética da professora para a Ana.'

interface Ponta {
  professora: Awaited<ReturnType<typeof criarEquipeComSenha>>
  turma: Awaited<ReturnType<typeof criarAlocacaoDoProfessor>>
  ana: Awaited<ReturnType<typeof criarAlunoComMatricula>>
  bruno: Awaited<ReturnType<typeof criarAlunoComMatricula>>
  artefatoId: string
  aplicadaId: string
}
let ponta: Ponta | undefined

function daPonta(): Ponta {
  if (ponta === undefined) throw new Error('o caso anterior não deixou a escola montada')
  return ponta
}

/** A professora entra pela API e abre o endereço, sem medir a primeira carga (a carga é de `casca.spec.ts`). */
async function professoraAbre(page: Page, endereco: string, aguardar: () => Promise<void>): Promise<void> {
  await servirOsAssetsDireto(page)
  await entrarPelaApiSemMedirAPrimeiraCarga(page, daPonta().professora, endereco, aguardar)
}

test.describe('a redação de ponta a ponta, com a API de verdade (15.0)', () => {
  // Só este bloco é serial: cada caso usa o que o anterior deixou no banco. O dos de cima e o do recomeço seguem independentes.
  test.describe.configure({ mode: 'serial' })
  test('1. a professora escreve a redação à mão, sem nada preenchido, e o documento abre sem selo de IA', async ({ page, hasTouch }) => {
    test.slow()
    const professora = await criarEquipeComSenha()
    const turma = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(professora.escolaId, turma.vinculoIds)
    const colega = { turmaId: turma.turmaId, turmaNome: turma.turmaNome, serieNome: '7º ano do Ensino Fundamental' }
    const ana = await criarAlunoComMatricula({ escola: professora, nome: 'Aluna Sintética Ana' })
    const bruno = await criarAlunoComMatricula({ escola: professora, nome: 'Aluno Sintético Bruno' })
    await colocarAlunoNaTurma(ana, colega)
    await colocarAlunoNaTurma(bruno, colega)
    ponta = { professora, turma, ana, bruno, artefatoId: '', aplicadaId: '' }

    await professoraAbre(page, '/professor/criados', async () => expect(page.getByRole('button', { name: 'Escrever à mão' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }))
    await activate(page.getByRole('button', { name: 'Escrever à mão' }), hasTouch)
    const dialogo = page.getByRole('dialog', { name: 'Escrever à mão' })
    await expect(dialogo).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await dialogo.getByLabel(/^Título/).fill('Redação do bimestre')
    await dialogo.getByLabel(/^Tema da redação/).fill('O uso de telas na escola')
    await dialogo.getByLabel(/^Gênero/).fill('dissertativo-argumentativo')
    await dialogo.getByLabel(/^Limite de caracteres/).fill('3000')
    await dialogo.getByLabel('Nome do critério 1').fill('Argumento')
    await dialogo.getByLabel('Nome do nível 1 do critério 1').fill('0')
    await dialogo.getByLabel('Descrição do nível 1 do critério 1').fill('Não argumenta.')
    await dialogo.getByLabel('Nome do nível 2 do critério 1').fill('1')
    await dialogo.getByLabel('Descrição do nível 2 do critério 1').fill('Argumenta com clareza.')
    await activate(dialogo.getByRole('button', { name: 'Criar' }), hasTouch)
    await expect(page).toHaveURL(/\/professor\/artefatos\/[0-9a-f-]{36}$/, { timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByRole('heading', { level: 1, name: 'Redação do bimestre' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(page.getByText('Escrita por você.')).toBeVisible()
    await expect(page.locator('[data-selo-ia]')).toHaveCount(0)
    ponta.artefatoId = /\/artefatos\/([0-9a-f-]{36})$/.exec(page.url())?.[1] ?? ''
    expect(ponta.artefatoId).not.toBe('')
  })

  test('2. a professora aplica a redação à turma, com a rubrica ao aluno e a correção cega ligadas', async ({ page, hasTouch }) => {
    test.slow()
    const { artefatoId, professora } = daPonta()
    await professoraAbre(page, `/professor/artefatos/${artefatoId}`, async () => expect(page.getByRole('tab', { name: 'Na turma' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }))
    await activate(page.getByRole('tab', { name: 'Na turma' }), hasTouch)
    await activate(page.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Aplicar à turma' })
    await expect(dialogo).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(dialogo.getByRole('switch', { name: 'Correção cega' })).toHaveAttribute('aria-checked', 'true')
    await expect(dialogo.getByRole('switch', { name: 'O aluno lê a rubrica antes de responder' })).toHaveAttribute('aria-checked', 'true')
    await activate(dialogo.getByRole('radio', { name: /^É prática/ }), hasTouch)
    await activate(dialogo.getByRole('button', { name: 'Aplicar à turma' }), hasTouch)
    await expect(page.locator('[data-atividade-aplicada="aberta"]')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    ponta = { ...daPonta(), aplicadaId: await aplicacaoDoArtefato(professora.escolaId, artefatoId) }
  })

  test('3. a Ana escreve a redação na tela e envia, e o Bruno escreve e envia pela API', async ({ page, hasTouch, request }) => {
    test.slow()
    const { ana, bruno, aplicadaId } = daPonta()
    await servirOsAssetsDireto(page)
    await entrarComoAlunoPelaApi(page.request, ana)
    await page.goto(`/aluno/atividades/${aplicadaId}`)
    const campo = principal(page).getByRole('textbox')
    await expect(campo).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await campo.fill(TEXTO_DA_ANA)
    await campo.blur()
    await expect(principal(page).getByText('Resposta salva')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await activate(principal(page).getByRole('button', { name: 'Enviar a atividade' }), hasTouch)
    const confirmar = page.getByRole('alertdialog', { name: 'Enviar a atividade?' })
    await activate(confirmar.getByRole('button', { name: 'Enviar a atividade' }), hasTouch)
    await expect(confirmar).toBeHidden({ timeout: SCREEN_TIMEOUT_MS })

    const token = await entrarComoAlunoPelaApi(request, bruno)
    const cabecalho = { Authorization: `Bearer ${token}` }
    expect((await request.post(`/v1/atividades-aplicadas/${aplicadaId}/comecar`, { headers: cabecalho, data: {} })).ok()).toBe(true)
    expect((await request.put(`/v1/atividades-aplicadas/${aplicadaId}/discursivas/1`, { headers: cabecalho, data: { texto: TEXTO_DO_BRUNO, sequencia: 1 } })).ok()).toBe(true)
    expect((await request.post(`/v1/atividades-aplicadas/${aplicadaId}/enviar`, { headers: cabecalho, data: {} })).ok()).toBe(true)
  })

  test('4. a professora encerra a atividade, e o lote nasce pendente, só com a correção de objetiva, sem outra entrega de IA para a redação', async ({ page, hasTouch }) => {
    test.slow()
    const { artefatoId, professora } = daPonta()
    await professoraAbre(page, `/professor/artefatos/${artefatoId}`, async () => expect(page.getByRole('tab', { name: 'Na turma' })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }))
    await activate(page.getByRole('tab', { name: 'Na turma' }), hasTouch)
    const aberta = page.locator('[data-atividade-aplicada="aberta"]')
    await expect(aberta).toContainText('2 de 2 alunos enviaram', { timeout: SCREEN_TIMEOUT_MS })
    await activate(aberta.getByRole('button', { name: 'Encerrar a atividade' }), hasTouch)
    const encerrar = page.getByRole('alertdialog', { name: 'Encerrar a atividade' })
    await activate(encerrar.getByRole('button', { name: 'Encerrar a atividade' }), hasTouch)
    await expect(page.locator('[data-atividade-aplicada="encerrada"]')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    // A IA não escreveu nada sobre o texto (D55): a única entrega é o lote da correção de objetiva, ainda pendente, sem decisão de ninguém. A nota nem tem tabela ainda, e o que a professora decide só nasce na aprovação (caso 6).
    expect(await entregasNoBanco(professora.escolaId)).toEqual([{ tipo: 'lote_de_correcao', funcao: 'correcao_de_objetiva', estado: 'pendente', decididaPor: null, decidida: false, justificativa: null }])
  })

  test('5. a professora corrige às cegas, uma resposta por vez: sem nome na tela até a última, e a devolutiva fica com a Ana', async ({ page, hasTouch }) => {
    test.slow()
    const { aplicadaId } = daPonta()
    const titulo = (nome: string): Locator => principal(page).getByRole('heading', { level: 2, name: nome })
    await professoraAbre(page, `/professor/corrigir/${aplicadaId}/1`, async () => expect(titulo('Resposta 1')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }))
    const salvar = page.getByRole('group', { name: 'Correção da resposta' }).getByRole('button').last()
    const corrigirUma = async (texto: string, nivel: number, devolutiva: string | undefined): Promise<void> => {
      await expect(principal(page)).toContainText(texto)
      await activate(principal(page).getByRole('group', { name: 'Argumento' }).locator('label').nth(nivel), hasTouch)
      if (devolutiva !== undefined) await principal(page).getByLabel('Devolutiva para o aluno').fill(devolutiva)
      await activate(salvar, hasTouch)
    }
    // Às cegas: nenhum nome de aluno na tela enquanto houver resposta esperando.
    await expect(principal(page)).not.toContainText(daPonta().ana.nome)
    await expect(principal(page)).not.toContainText(daPonta().bruno.nome)
    const primeira = (await principal(page).textContent())?.includes(TEXTO_DA_ANA) === true
    await corrigirUma(primeira ? TEXTO_DA_ANA : TEXTO_DO_BRUNO, primeira ? 1 : 0, primeira ? DEVOLUTIVA_DA_ANA : undefined)
    await expect(titulo('Resposta 2')).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page)).not.toContainText(daPonta().ana.nome)
    await expect(principal(page)).not.toContainText(daPonta().bruno.nome)
    await corrigirUma(primeira ? TEXTO_DO_BRUNO : TEXTO_DA_ANA, primeira ? 0 : 1, primeira ? undefined : DEVOLUTIVA_DA_ANA)
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
  })

  test('6. a professora aprova o lote, com a validação registrada por ela', async ({ page, hasTouch }) => {
    test.slow()
    const { aplicadaId, professora } = daPonta()
    await professoraAbre(page, `/professor/aprovar/${aplicadaId}`, async () => expect(page.getByRole('button', { name: /^Aprovar \d+ correç/ })).toBeVisible({ timeout: SCREEN_TIMEOUT_MS }))
    const aprovar = page.getByRole('group', { name: 'Aprovação do lote' }).getByRole('button', { name: /^Aprovar \d+ correç/ })
    await expect(aprovar).toBeEnabled({ timeout: SCREEN_TIMEOUT_MS })
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    await activate(aprovar, hasTouch)
    const confirmar = page.getByRole('alertdialog', { name: /^Aprovar \d+ correç/ })
    await activate(confirmar.getByRole('button', { name: /^Aprovar \d+ correç/ }), hasTouch)
    await expect(page.locator('[data-situacao-do-lote="aprovada"] [data-aprovacao="aprovada"]')).toContainText(`Validação registrada por ${professora.nome}`, { timeout: SCREEN_TIMEOUT_MS })
    expect(await entregasNoBanco(professora.escolaId)).toEqual([{ tipo: 'lote_de_correcao', funcao: 'correcao_de_objetiva', estado: 'aprovada', decididaPor: professora.usuarioId, decidida: true, justificativa: null }])
  })

  test('7. a Ana lê o texto dela, o nível marcado e a devolutiva da professora, sem total nem selo de IA; o texto do colega não chega a ela', async ({ page }) => {
    test.slow()
    const { ana, aplicadaId, professora } = daPonta()
    await servirOsAssetsDireto(page)
    await entrarComoAlunoPelaApi(page.request, ana)
    await page.goto(`/aluno/atividades/${aplicadaId}`)
    await expect(resultado(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(resultado(page)).toContainText(TEXTO_DA_ANA)
    await expect(resultado(page)).toContainText(DEVOLUTIVA_DA_ANA)
    await expect(resultado(page)).toContainText(`Corrigida por ${professora.nome}`)
    await expect(resultado(page).locator('[data-nivel="marcado"]')).toHaveCount(1)
    await expect(resultado(page).locator('[data-nivel="marcado"]')).toContainText('Argumenta com clareza.')
    await expect(resultado(page).locator('[data-nivel="outro"]')).toContainText('Não argumenta.')
    await expect(resultado(page).locator('[data-nivel="marcado"]')).not.toContainText('Não argumenta.')
    await expect(resultado(page).locator('[data-assinatura], [data-selo-ia]')).toHaveCount(0)
    const texto = await principal(page).innerText()
    expect(texto).not.toContain('0 de 0')
    expect(texto).not.toMatch(VOCABULARIO_DE_NOTA)
    expect(texto).not.toContain(TEXTO_DO_BRUNO)
    expect(JSON.stringify(await queryCache(page))).not.toContain(TEXTO_DO_BRUNO)
  })
})
