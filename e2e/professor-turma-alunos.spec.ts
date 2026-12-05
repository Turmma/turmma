import { randomUUID } from 'node:crypto'
import type { Locator, Page, Request, Route } from '@playwright/test'
import type { DesempenhoDaTurmaResponse } from '../packages/shared/src/atividade/desempenho.ts'
import { desempenhoSintetico, mockAssistenteApi, type AssistenteApiMock } from './support/assistente.ts'
import { semearAtencaoNaTurma, type TurmaComAtencao } from './support/atencao-db.ts'
import { SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { queryCache } from './support/query-cache.ts'
import { activate, principal } from './support/professor-flow.ts'
import { expect, test } from './support/profiles.ts'
import { irPara, soOPainelDaAbaRola, VOCABULARIO_DE_NOTA } from './support/professor/scenario.ts'
import {
  confirmarVinculosNoBanco,
  criarAlocacaoDoProfessor,
  criarEquipeComSenha,
  criarProfessoraNaEscola,
  matricularAlunosNaTurmaNoBanco,
  type AlocacaoDeTeste,
  type AlunoNaTurmaDeTeste,
  type EquipeDeTeste,
} from './support/seed.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX, horizontalOverflow, seriousViolations } from './support/checks.ts'

/**
 * A aba Alunos da turma aberta (telas do professor, 12.0; RF18, RF21), pela tela, nos projetos `chromebook` e `celular`: a lista
 * de nomes em ordem de nome, com os acertos das correções aprovadas, quem saiu da turma, o que fica na memória da aba, o
 * isolamento e os 360 px. A sessão, a turma e os alunos são os de verdade (a lista vem de `GET /v1/turmas/:id/alunos`); o
 * desempenho aprovado é o da API simulada do Assistente. Os pedidos de nome da aba estão em `pedidos.spec.ts`, e o recomeço da
 * segunda pessoa na mesma aba, no caso de recomeço de `professor-sino.spec.ts`, o de "Precisam de atenção" (atencao-na-turma,
 * 9.0) junto. A atenção e a ficha do aluno (atencao-na-turma, 10.0) são lidas sempre da API de verdade, sobre a semente de `support/atencao-db.ts`. Cada caso entra pela API e paga
 * uma carga de página só: o portão reprova caso alterado acima de 15 s. Nomes e e-mails inventados pelo teste.
 */

const TURMA_INDISPONIVEL = 'Esta turma não está disponível para você agora'
/** A mesma palavra das telas do professor: nada de média, ranking nem posição (D46, D69). */
const PALAVRAS_DE_RANKING = /ranking|pódio|posição|º lugar|m[ée]dia/i

/** A professora entra pela API (o cookie fica na aba) e abre o endereço: uma carga só, sem passar pela tela de entrada. */
async function abrirJaEntrando(page: Page, professora: EquipeDeTeste, endereco: string): Promise<void> {
  const resposta = await page.request.post('/v1/sessao/email', { data: { email: professora.email, senha: professora.senha } })
  expect(resposta.ok(), 'a entrada pela API').toBe(true)
  await page.goto(endereco)
}

interface Cenario {
  readonly api: AssistenteApiMock
  readonly professora: EquipeDeTeste
  readonly turma: AlocacaoDeTeste
  readonly alunos: readonly AlunoNaTurmaDeTeste[]
  readonly marca: string
}

/** A professora com a turma confirmada e alunos nela, em ordem de id (a da API), que não é a de nome. */
async function prepararCenario(page: Page, nomes?: readonly string[]): Promise<Cenario> {
  const marca = randomUUID().slice(0, 8)
  const api = await mockAssistenteApi(page)
  const professora = await criarEquipeComSenha()
  const turma = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'])
  await confirmarVinculosNoBanco(professora.escolaId, turma.vinculoIds)
  const alunos = await matricularAlunosNaTurmaNoBanco(
    professora.escolaId,
    turma.turmaId,
    nomes ?? [`Zélia Sintética ${marca}`, `Álvaro Sintético ${marca}`, `Bruna Sintética ${marca}`, `Ana Sintética ${marca}`, `João Sintético ${marca}`, `João Sintético ${marca}`],
  )
  return { api, professora, turma, alunos, marca }
}

const enderecoDaAba = (turma: AlocacaoDeTeste): string => `/professor/turmas/${turma.turmaId}?aba=alunos`
const regiaoDosAlunos = (page: Page): Locator => principal(page).getByRole('region', { name: 'Por aluno' })

/**
 * Os nomes da lista, na ordem da tela: no computador, o cabeçalho de cada linha da tabela; no celular, o título de cada item da lista
 * (o texto "Aluno: " é só para o leitor de tela).
 */
async function nomesNaTela(page: Page): Promise<string[]> {
  const nomes = await regiaoDosAlunos(page).locator('tbody th[scope="row"], [data-tabela="lista"] > li > div:first-child').allInnerTexts()
  return nomes.map((nome) => nome.replace(/^Aluno:\s*/, '').trim())
}

/** A linha (computador) ou o item (celular) de um aluno, pelo nome. */
const linhaDe = (page: Page, nome: string): Locator => regiaoDosAlunos(page).locator('tbody tr, [data-tabela="lista"] > li').filter({ hasText: nome }).first()

/** O que a aba mostra do desempenho aprovado: o de cada aluno que o teste diz, e quem não consta. */
function desempenhoDe(turmaId: string, alunos: ReadonlyArray<{ alunoId: string; nome: string; acertos: number; total: number }>): DesempenhoDaTurmaResponse {
  const base = desempenhoSintetico(turmaId)
  const habilidade = base.porHabilidade[0]?.habilidade
  if (habilidade === undefined) throw new Error('o desempenho sintético não tem habilidade')
  return {
    ...base,
    alunos: alunos.map((aluno) => ({ ...aluno, porHabilidade: aluno.total === 0 ? [] : [{ habilidade, acertos: aluno.acertos, total: aluno.total }] })),
  }
}

/** Os pedidos da aba à lista de nomes (`turmas`) e à de quem precisa de atenção (`daAtencao`), pela turma pedida, vistos por quem os faz. */
function vigiarALista(page: Page): { readonly turmas: string[]; readonly daAtencao: string[] } {
  const turmas: string[] = []
  const daAtencao: string[] = []
  page.on('request', (pedido: Request) => {
    const achado = /^\/v1\/turmas\/([^/]+)\/(alunos|atencao)$/.exec(new URL(pedido.url()).pathname)
    if (achado?.[1] !== undefined) (achado[2] === 'alunos' ? turmas : daAtencao).push(achado[1])
  })
  return { turmas, daAtencao }
}

/**
 * O fim do pedido a `caminho`: o que a web abortou falha, o que foi solto termina. Peça **antes** de o pedido sair do ar. Sem esperar por ele, a leitura do cache logo depois de soltar o pedido
 * segurado passaria antes de a resposta chegar ou cair.
 */
function fimDoPedido(page: Page, caminho: string): Promise<Request> {
  const eDele = (pedido: Request): boolean => new URL(pedido.url()).pathname === caminho
  return Promise.race([page.waitForEvent('requestfinished', eDele), page.waitForEvent('requestfailed', eDele)])
}

/** As consultas de quem precisa de atenção no cache da aba. */
const daAtencaoNoCache = async (page: Page) => (await queryCache(page)).filter((consulta) => JSON.stringify(consulta.chave).includes('atencao'))

/**
 * A professora abre a aba Alunos de uma turma com seis alunos e o desempenho aprovado: Ana acertou tudo, Álvaro metade, o primeiro João nada; Bruna está no desempenho sem lote aprovado; Zélia e o outro João nem constam
 * nele. Dora está no desempenho e não na lista: foi transferida (ou teve o acesso desativado) entre uma leitura e a outra. Cada caso paga a entrada, e por isso os dois que leem esta aba são dois (o do prazo de 15 s).
 */
async function abrirAbaComDesempenho(page: Page): Promise<{ readonly marca: string; readonly alvaro: AlunoNaTurmaDeTeste; readonly bruna: AlunoNaTurmaDeTeste; readonly zelia: AlunoNaTurmaDeTeste }> {
  const { api, professora, turma, alunos, marca } = await prepararCenario(page)
  const [zelia, alvaro, bruna, ana, joao, outroJoao] = alunos
  if (zelia === undefined || alvaro === undefined || bruna === undefined || ana === undefined || joao === undefined || outroJoao === undefined) throw new Error('faltou aluno')
  api.desempenho = desempenhoDe(turma.turmaId, [
    { alunoId: ana.usuarioId, nome: ana.nome, acertos: 2, total: 2 },
    { alunoId: alvaro.usuarioId, nome: alvaro.nome, acertos: 1, total: 2 },
    { alunoId: joao.usuarioId, nome: joao.nome, acertos: 0, total: 2 },
    { alunoId: bruna.usuarioId, nome: bruna.nome, acertos: 0, total: 0 },
    { alunoId: randomUUID(), nome: `Dora Sintética ${marca}`, acertos: 2, total: 2 },
  ])
  await abrirJaEntrando(page, professora, enderecoDaAba(turma))
  await expect(linhaDe(page, ana.nome)).toContainText('2 de 2', { timeout: SIGN_IN_TIMEOUT_MS })
  return { marca, alvaro, bruna, zelia }
}

test.describe('Alunos na turma aberta: a lista de nomes e os acertos', () => {
  test('os alunos em ordem de nome, e não na de id da API; os acertos aprovados de cada um; sem correção aprovada e quem saiu da turma, sem número', async ({ page }) => {
    const { marca, alvaro, bruna, zelia } = await abrirAbaComDesempenho(page)
    // Em ordem de nome (a lista chegou em ordem de id): "Álvaro" com o A, os dois "João" em duas linhas, Dora entre Bruna e João.
    expect(await nomesNaTela(page)).toEqual([
      `Álvaro Sintético ${marca}`,
      `Ana Sintética ${marca}`,
      `Bruna Sintética ${marca}`,
      `Dora Sintética ${marca}`,
      `João Sintético ${marca}`,
      `João Sintético ${marca}`,
      `Zélia Sintética ${marca}`,
    ])
    await expect(linhaDe(page, alvaro.nome)).toContainText('1 de 2')
    await expect(linhaDe(page, alvaro.nome)).toContainText('EM13CNT101: 1 de 2')
    await expect(linhaDe(page, bruna.nome)).toContainText('Sem correção aprovada')
    await expect(linhaDe(page, zelia.nome)).toContainText('Sem correção aprovada')
    await expect(linhaDe(page, `Dora Sintética ${marca}`)).toContainText('Saiu da turma')
    await expect(linhaDe(page, `Dora Sintética ${marca}`)).not.toContainText(/\d de \d/)
    await expect(regiaoDosAlunos(page)).not.toContainText('0 de 0')
    await expect(regiaoDosAlunos(page)).toContainText('7 alunos, em ordem de nome')
  })

  test('a lista de alunos não é ranking: os únicos controles são o nome, que abre a ficha, e o menu de cada aluno da turma, sem nota, média, posição nem ordem por acerto, e cabe na tela', async ({ page }) => {
    const { marca } = await abrirAbaComDesempenho(page)
    // Não é ranking: os únicos controles da região são o nome de cada aluno, que abre a ficha (atencao-na-turma, 10.0), e o menu "Ações" de quem está na turma (a senha provisória, 12.0); nenhum de ordem, busca ou filtro, e nenhuma palavra de nota, de média ou de posição na aba.
    await expect(regiaoDosAlunos(page).getByRole('button')).toHaveCount(13)
    await expect(regiaoDosAlunos(page).getByRole('button', { name: /^Abrir a ficha de / })).toHaveCount(7)
    await expect(regiaoDosAlunos(page).getByRole('button', { name: /Ações$/ })).toHaveCount(6)
    await expect(linhaDe(page, `Dora Sintética ${marca}`).getByRole('button')).toHaveText([`Dora Sintética ${marca}`])
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    await expect(principal(page)).not.toContainText(PALAVRAS_DE_RANKING)
    expect(await horizontalOverflow(page)).toBe(0)
    // A varredura de acessibilidade da lista é a do caso de 360 px, abaixo (a mesma aba): repeti-la aqui custa a entrada de novo e passa do prazo de 15 s.
  })

  test('a lista não fica na memória da aba: sai o nome ao deixar a aba, volta a ser lida ao voltar; nenhum nome em localStorage, sessionStorage, endereço nem log da web', async ({ page }) => {
    const { professora, turma, alunos, marca } = await prepararCenario(page, undefined)
    const nomeDeUm = alunos[0]?.nome
    if (nomeDeUm === undefined) throw new Error('faltou aluno')
    const lista = vigiarALista(page)
    const logs: string[] = []
    page.on('console', (mensagem) => logs.push(mensagem.text()))
    page.on('pageerror', (erro) => logs.push(erro.message))
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))
    await expect(linhaDe(page, nomeDeUm)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    // O controle: com a aba aberta, o cache guarda os nomes. Sem isto, a ausência depois não provaria nada.
    expect(JSON.stringify(await queryCache(page))).toContain(nomeDeUm)
    expect(lista.turmas).toEqual([turma.turmaId])

    const guardado = await page.evaluate(() => JSON.stringify({ local: { ...window.localStorage }, sessao: { ...window.sessionStorage }, endereco: window.location.href }))
    expect(guardado).not.toContain(marca)
    expect(guardado).not.toContain(encodeURIComponent(marca))

    // Sai da aba (Hoje), sem recarregar: a lista sai do cache. Volta, e ela é lida de novo.
    await irPara(page, `/professor/turmas/${turma.turmaId}?aba=hoje`)
    await expect(principal(page).getByRole('tab', { name: 'Hoje', selected: true })).toBeVisible()
    await expect.poll(async () => JSON.stringify(await queryCache(page)), { timeout: 5_000 }).not.toContain(nomeDeUm)
    await irPara(page, enderecoDaAba(turma))
    await expect(linhaDe(page, nomeDeUm)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    expect(lista.turmas).toEqual([turma.turmaId, turma.turmaId])

    // Nenhum nome em log da web: a auditoria da leitura é a da API.
    expect(logs.join('\n')).not.toContain(marca)
    expect(logs.join('\n')).not.toMatch(/Sintétic/)
  })

  test('resposta atrasada: a lista da primeira turma, ainda a caminho quando a professora abre a segunda, não troca os alunos dela: a leitura sai do ar e nada dela fica no cache', async ({ page }) => {
    const marca = randomUUID().slice(0, 8)
    await mockAssistenteApi(page)
    const professora = await criarEquipeComSenha()
    const primeira = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Química'], `8ºA sintética ${marca}`)
    const segunda = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Física'], `8ºB sintética ${marca}`)
    await confirmarVinculosNoBanco(professora.escolaId, [...primeira.vinculoIds, ...segunda.vinculoIds])
    await matricularAlunosNaTurmaNoBanco(professora.escolaId, primeira.turmaId, [`Aluno da primeira ${marca}`])
    await matricularAlunosNaTurmaNoBanco(professora.escolaId, segunda.turmaId, [`Aluno da segunda ${marca}`])
    // A lista da primeira turma fica presa até a professora estar na segunda.
    let abrir: () => void = () => undefined
    const aberta = new Promise<void>((resolver) => {
      abrir = resolver
    })
    await page.route(`**/v1/turmas/${primeira.turmaId}/alunos*`, async (rota: Route) => {
      await aberta
      await rota.fallback().catch(() => undefined)
    })

    await abrirJaEntrando(page, professora, enderecoDaAba(primeira))
    await expect(principal(page).getByRole('status').filter({ hasText: 'Carregando os alunos da turma…' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const fim = fimDoPedido(page, `/v1/turmas/${primeira.turmaId}/alunos`)
    await irPara(page, enderecoDaAba(segunda))
    await expect(linhaDe(page, `Aluno da segunda ${marca}`)).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    abrir()
    await fim
    // Ao trocar de turma a web cancela a leitura da primeira (o `signal` da consulta), e o navegador a aborta antes de a resposta chegar: o
    // que o caso prova é que, com a leitura solta, a segunda não mostra nome da primeira, e a primeira, que já saiu da tela, não deixa nome no cache.
    await expect.poll(async () => JSON.stringify(await queryCache(page)), { timeout: 5_000 }).not.toContain(`Aluno da primeira ${marca}`)
    await expect(principal(page)).not.toContainText(`Aluno da primeira ${marca}`)
    expect(await nomesNaTela(page)).toEqual([`Aluno da segunda ${marca}`])
  })

  test('1366 × 768: a página fica parada com um aluno na lista, e quem rola é o painel da aba', async ({ page }) => {
    const { professora, turma, alunos } = await prepararCenario(page, [`Ana Sintética ${randomUUID().slice(0, 8)}`])
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))
    await expect(linhaDe(page, alunos[0]?.nome ?? '')).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await soOPainelDaAbaRola(page)
  })

  test('360 px: a lista vira linhas sem rolar de lado, cada uma com ao menos 56 px, e o nome comprido quebra', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    const comprido = `Maria Aparecida de Nazaré Sintética Albuquerque de Souza e Silva ${randomUUID().slice(0, 8)}`
    const { professora, turma } = await prepararCenario(page, [comprido, `Bia Sintética ${randomUUID().slice(0, 8)}`])
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))

    const itens = regiaoDosAlunos(page).locator('[data-tabela="lista"] > li')
    await expect(itens).toHaveCount(2, { timeout: SIGN_IN_TIMEOUT_MS })
    expect(await horizontalOverflow(page)).toBe(0)
    for (const caixa of await itens.evaluateAll((lista) => lista.map((item) => item.getBoundingClientRect().toJSON() as { width: number; height: number; right: number }))) {
      expect(caixa.height).toBeGreaterThanOrEqual(56)
      expect(caixa.right).toBeLessThanOrEqual(360)
    }
    // O nome comprido quebra em mais de uma linha, dentro do cartão, e não corta nem estica.
    const nome = itens.filter({ hasText: comprido }).locator('> div:first-child')
    const altura = await nome.evaluate((elemento) => elemento.getBoundingClientRect().height)
    const umaLinha = await itens.filter({ hasText: 'Bia Sintética' }).locator('> div:first-child').evaluate((elemento) => elemento.getBoundingClientRect().height)
    expect(altura).toBeGreaterThan(umaLinha)
    expect(await seriousViolations(page)).toEqual([])
  })
})

const regiaoDaAtencao = (page: Page): Locator => principal(page).getByRole('region', { name: 'Precisam de atenção' })
const NINGUEM_EM_ATENCAO = 'Ninguém precisa de atenção agora'

/** Os alunos de "Precisam de atenção", na ordem da tela, cada um com os motivos escritos. */
function quemPrecisa(page: Page): Promise<{ nome: string; motivos: string[] }[]> {
  return regiaoDaAtencao(page)
    .locator('ul[aria-label="Alunos que precisam de atenção"] > li')
    .evaluateAll((itens) => itens.map((item) => ({ nome: item.querySelector(':scope > div > button')?.textContent ?? '', motivos: [...item.querySelectorAll(':scope > ul > li')].map((motivo) => motivo.textContent ?? '') })))
}

/**
 * A professora de Matemática com a turma confirmada e a semente de quem precisa de atenção nela, tudo no banco: a lista que a tela mostra é a que a API calcula. O primeiro caso lê tudo da API de
 * verdade; os outros simulam o resto da casca e os acertos (`mockAssistenteApi`, que não atende `/atencao`), pelo prazo de 15 s: a leitura simulada não passa pela rede limitada do perfil.
 */
async function prepararAtencao(
  opcoes: { readonly tituloDaProva?: string } = {},
): Promise<{ readonly professora: EquipeDeTeste; readonly turma: AlocacaoDeTeste; readonly alunos: TurmaComAtencao & { readonly transferidoId: string }; readonly marca: string }> {
  const marca = randomUUID().slice(0, 8)
  const professora = await criarEquipeComSenha()
  const turma = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Matemática'])
  await confirmarVinculosNoBanco(professora.escolaId, turma.vinculoIds)
  const alunos = await semearAtencaoNaTurma(professora.escolaId, turma.turmaId, professora.usuarioId, { marca, ...opcoes })
  return { professora, turma, alunos, marca }
}

test.describe('Alunos: "Precisam de atenção", com a API de verdade (atencao-na-turma, 9.0; RF1, RF5; D88)', () => {
  test('quem precisa aparece em ordem de nome com cada motivo, o transferido e quem está em dia ficam fora, sem nota nem ranking; a 1366 × 768 a página fica parada', async ({ page }) => {
    const { professora, turma, alunos } = await prepararAtencao()
    const lista = vigiarALista(page)
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))

    await expect(regiaoDaAtencao(page)).toContainText(alunos.soAbaixo, { timeout: SIGN_IN_TIMEOUT_MS })
    // O controle do caso da turma alheia, abaixo: o vigia vê o pedido da atenção, e o cache a guarda com `atencao` na chave. Basta que ele conste: a volta do foco à janela ou a
    // remontagem da aba pedem a atenção outra vez sem defeito nenhum, e exigir um pedido só derrubaria o caso por isso.
    expect(lista.daAtencao).toContain(turma.turmaId)
    expect(await daAtencaoNoCache(page)).toHaveLength(1)
    expect(await quemPrecisa(page)).toEqual([
      { nome: alunos.comDoisMotivos, motivos: ['Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades', 'Não enviou: Prova de frações'] },
      { nome: alunos.soNaoEnviou, motivos: ['Não enviou: Prova de frações'] },
      { nome: alunos.soAbaixo, motivos: ['Abaixo da metade em EF07MA01: 2 de 8, em 2 atividades'] },
    ])
    await expect(regiaoDaAtencao(page)).toContainText('Quem acertou menos da metade numa habilidade, em ao menos 2 atividades e 4 questões dela')
    await expect(regiaoDaAtencao(page)).not.toContainText(alunos.transferido)
    await expect(regiaoDaAtencao(page)).not.toContainText(alunos.emDia)
    // O controle do "ficam fora": quem está em dia é aluno da turma, e a tabela o mostra.
    await expect(linhaDe(page, alunos.emDia)).toBeVisible()
    await expect(principal(page)).not.toContainText(VOCABULARIO_DE_NOTA)
    await expect(principal(page)).not.toContainText(PALAVRAS_DE_RANKING)
    await soOPainelDaAbaRola(page)
  })

  test('360 × 800: sem rolagem de lado, com o título de uma atividade comprido e sem espaço no motivo, e a aba não tem violação grave', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await mockAssistenteApi(page)
    const comprido = `Prova${'defraçõesequivalentes'.repeat(4)}`
    const { professora, turma, alunos } = await prepararAtencao({ tituloDaProva: comprido })
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))

    await expect(regiaoDaAtencao(page).getByRole('listitem').filter({ hasText: `Não enviou: ${comprido}` }).first()).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await expect(regiaoDaAtencao(page)).toContainText(alunos.comDoisMotivos)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    // O painel da aba também não rola de lado: o motivo comprido quebra dentro do cartão.
    expect(await page.getByRole('tabpanel').evaluate((painel) => painel.scrollWidth - painel.clientWidth)).toBeLessThanOrEqual(0)
    expect(await seriousViolations(page)).toEqual([])
  })

  test('resposta atrasada: a atenção da primeira turma, ainda a caminho quando a professora abre a segunda, não aparece nela nem fica no cache', async ({ page }) => {
    await mockAssistenteApi(page)
    const { professora, turma: primeira, marca } = await prepararAtencao()
    const segunda = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Física'], `8ºB sintética ${marca}`)
    await confirmarVinculosNoBanco(professora.escolaId, segunda.vinculoIds)
    let abrir: () => void = () => undefined
    const aberta = new Promise<void>((resolver) => {
      abrir = resolver
    })
    await page.route(`**/v1/turmas/${primeira.turmaId}/atencao`, async (rota: Route) => {
      await aberta
      await rota.fallback().catch(() => undefined)
    })

    await abrirJaEntrando(page, professora, enderecoDaAba(primeira))
    await expect(regiaoDaAtencao(page).getByRole('status').filter({ hasText: 'Carregando quem precisa de atenção…' })).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const fim = fimDoPedido(page, `/v1/turmas/${primeira.turmaId}/atencao`)
    await irPara(page, enderecoDaAba(segunda))
    await expect(regiaoDaAtencao(page)).toContainText(NINGUEM_EM_ATENCAO, { timeout: SIGN_IN_TIMEOUT_MS })
    abrir()
    await fim
    await expect.poll(async () => JSON.stringify(await daAtencaoNoCache(page)), { timeout: 5_000 }).not.toContain(marca)
    await expect(regiaoDaAtencao(page)).toContainText(NINGUEM_EM_ATENCAO)
    await expect(regiaoDaAtencao(page)).not.toContainText(/Sintétic/)
  })
})

const nomeQueAbre = (regiao: Locator, nome: string): Locator => regiao.getByRole('button', { name: `Abrir a ficha de ${nome}` })
const fichaDe = (page: Page, nome: string): Locator => page.getByRole('dialog', { name: `Ficha de ${nome}` })
const corpoDa = (ficha: Locator): Locator => ficha.locator('[data-painel-miolo]')
const fichasNoCache = async (page: Page) => (await queryCache(page)).filter((consulta) => Array.isArray(consulta.chave) && consulta.chave[1] === 'ficha')

/** O que a aba tem guardado fora da memória: o endereço e os dois armazenamentos do navegador. */
const foraDaMemoria = (page: Page): Promise<string> => page.evaluate(() => JSON.stringify({ local: { ...window.localStorage }, sessao: { ...window.sessionStorage }, endereco: window.location.href }))

test.describe('Alunos: a ficha do aluno, com a API de verdade (atencao-na-turma, 10.0; RF2)', () => {
  test('o nome em "Precisam de atenção" abre a ficha, com as quatro seções e de onde vêm os números; nada dela vai ao endereço nem ao armazenamento, e fechada ela sai do cache', async ({ page, hasTouch }) => {
    await mockAssistenteApi(page)
    const { professora, turma, alunos, marca } = await prepararAtencao()
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))
    const nome = nomeQueAbre(regiaoDaAtencao(page), alunos.comDoisMotivos)
    await expect(nome).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    const endereco = page.url()

    await activate(nome, hasTouch)
    const ficha = fichaDe(page, alunos.comDoisMotivos)
    await expect(ficha.getByRole('heading', { level: 3 })).toHaveText(['Por que está em atenção', 'Por habilidade', 'O que enviou', 'Contestações'])
    await expect(ficha).toContainText('Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo')
    await expect(ficha.getByRole('list', { name: 'Motivos de atenção' }).getByRole('listitem')).toHaveText(['Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades', 'Não enviou: Prova de frações'])
    await expect(ficha.getByRole('list', { name: 'Atividades de EF07MA01' }).getByRole('listitem')).toHaveText([/^Múltiplos e divisores: lista 1, \d\d\/\d\d: 1\sde\s4$/, /^Múltiplos e divisores: lista 2, \d\d\/\d\d: 2\sde\s4$/])
    await expect(ficha.getByRole('list', { name: 'Entregas' }).getByRole('listitem')).toHaveText([/lista 1.*Enviou em .*Correção aprovada$/, /lista 2.*Enviou em .*Correção aprovada$/, /^Prova de frações, \d\d\/\d\dNão enviou$/])
    await expect(ficha).toContainText('Nenhuma contestação')
    await expect(ficha).not.toContainText(VOCABULARIO_DE_NOTA)
    await expect(ficha).not.toContainText(PALAVRAS_DE_RANKING)
    await expect(ficha).not.toContainText(alunos.emDia)
    // O controle da saída do cache, abaixo: aberta, a ficha está nele.
    expect(await fichasNoCache(page)).toHaveLength(1)
    expect(page.url()).toBe(endereco)
    const guardado = await foraDaMemoria(page)
    expect(guardado).not.toContain(marca)
    expect(guardado).not.toContain('ficha')

    await activate(ficha.getByRole('button', { name: 'Fechar' }), hasTouch)
    await expect(ficha).toHaveCount(0)
    await expect(nome).toBeFocused()
    await expect.poll(async () => fichasNoCache(page), { timeout: 5_000 }).toEqual([])
  })

  test('o nome em "Por aluno" abre a ficha de quem se transferiu, que diz só "Saiu da turma", e o foco volta ao nome', async ({ page, hasTouch }) => {
    const api = await mockAssistenteApi(page)
    const { professora, turma, alunos } = await prepararAtencao()
    // A lista de nomes da API já não traz o transferido; ele aparece em "Por aluno" enquanto os acertos ainda o trazem.
    api.desempenho = desempenhoDe(turma.turmaId, [{ alunoId: alunos.transferidoId, nome: alunos.transferido, acertos: 1, total: 2 }])
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))

    const nome = nomeQueAbre(regiaoDosAlunos(page), alunos.transferido)
    await expect(nome).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(nome, hasTouch)
    await expect(corpoDa(fichaDe(page, alunos.transferido))).toHaveText('Saiu da turma')
    await page.keyboard.press('Escape')
    await expect(nome).toBeFocused()
  })

  test('com a ficha aberta, a tela não tem violação grave de acessibilidade', async ({ page, hasTouch }) => {
    await mockAssistenteApi(page)
    const { professora, turma, alunos } = await prepararAtencao()
    await abrirJaEntrando(page, professora, enderecoDaAba(turma))
    const nome = nomeQueAbre(regiaoDaAtencao(page), alunos.comDoisMotivos)
    await expect(nome).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
    await activate(nome, hasTouch)
    await expect(fichaDe(page, alunos.comDoisMotivos)).toContainText('Nenhuma contestação')
    expect(await seriousViolations(page)).toEqual([])
  })

  /** A caixa de um controle, para medir o alvo de toque. */
  async function caixaDe(controle: Locator): Promise<{ width: number; height: number }> {
    const caixa = await controle.boundingBox()
    if (caixa === null) throw new Error('o controle não está na tela')
    return caixa
  }

  for (const [largura, altura] of [
    [360, 800],
    [1366, 768],
  ] as const) {
    test(`${String(largura)} × ${String(altura)} com a ficha aberta: sem rolagem de lado, o nome e o "Fechar" com 44 px, e só o painel rola`, async ({ page, hasTouch }) => {
      await page.setViewportSize({ width: largura, height: altura })
      await mockAssistenteApi(page)
      const comprido = `Prova${'defraçõesequivalentes'.repeat(4)}`
      const { professora, turma, alunos } = await prepararAtencao({ tituloDaProva: comprido })
      await abrirJaEntrando(page, professora, enderecoDaAba(turma))
      const nome = nomeQueAbre(regiaoDaAtencao(page), alunos.comDoisMotivos)
      await expect(nome).toBeVisible({ timeout: SIGN_IN_TIMEOUT_MS })
      for (const regiao of [regiaoDaAtencao(page), regiaoDosAlunos(page)]) {
        const alvo = await caixaDe(nomeQueAbre(regiao, alunos.comDoisMotivos))
        expect(Math.min(alvo.width, alvo.height)).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
      }

      await activate(nome, hasTouch)
      const ficha = fichaDe(page, alunos.comDoisMotivos)
      await expect(ficha).toContainText('Nenhuma contestação')
      const fechar = await caixaDe(ficha.getByRole('button', { name: 'Fechar' }))
      expect(Math.min(fechar.width, fechar.height)).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura)
      // O título comprido e sem espaço quebra dentro do painel: nem o painel rola de lado.
      expect(await corpoDa(ficha).evaluate((miolo) => miolo.scrollWidth - miolo.clientWidth)).toBeLessThanOrEqual(0)
      // O que passa da altura rola no miolo do painel, com o cabeçalho e a página parados.
      expect(await corpoDa(ficha).evaluate((miolo) => miolo.scrollHeight - miolo.clientHeight)).toBeGreaterThan(0)
      const antes = await caixaDe(ficha.getByRole('heading', { level: 2 }))
      const daPagina = await page.evaluate(() => window.scrollY)
      await corpoDa(ficha).evaluate((miolo) => miolo.scrollTo(0, miolo.scrollHeight))
      expect(await ficha.getByRole('heading', { level: 2 }).boundingBox()).toEqual(antes)
      expect(await page.evaluate(() => window.scrollY)).toBe(daPagina)
      // No computador a aba por trás também continua parada; a 360 px a página rola com o conteúdo da aba, como sem a ficha.
      if (largura >= 768) expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('Alunos: a turma de outra pessoa não lê a lista (regra 10, itens 4 e 6)', () => {
  /** Uma turma de outra escola, uma de outro professor da mesma escola e uma com o vínculo ainda pendente: nenhuma deixa ler os nomes. */
  for (const [caso, preparar] of [
    [
      'de outra escola',
      async (_professora: EquipeDeTeste): Promise<AlocacaoDeTeste & { escolaId: string }> => {
        const outra = await criarEquipeComSenha()
        const dela = await criarAlocacaoDoProfessor(outra.escolaId, outra.usuarioId, ['Geografia'])
        await confirmarVinculosNoBanco(outra.escolaId, dela.vinculoIds)
        return { ...dela, escolaId: outra.escolaId }
      },
    ],
    [
      'de outro professor da mesma escola',
      async (professora: EquipeDeTeste): Promise<AlocacaoDeTeste & { escolaId: string }> => {
        const colega = await criarProfessoraNaEscola(professora)
        const dele = await criarAlocacaoDoProfessor(colega.escolaId, colega.usuarioId, ['Geografia'])
        await confirmarVinculosNoBanco(colega.escolaId, dele.vinculoIds)
        return { ...dele, escolaId: colega.escolaId }
      },
    ],
    [
      'com o vínculo pendente',
      async (professora: EquipeDeTeste): Promise<AlocacaoDeTeste & { escolaId: string }> => {
        const pendente = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, ['Geografia'])
        return { ...pendente, escolaId: professora.escolaId }
      },
    ],
  ] as const) {
    test(`a turma ${caso} responde "Turma indisponível", não lê a lista e não mostra nem o nome dos alunos dela`, async ({ page }) => {
      const { professora } = await prepararCenario(page)
      const alheia = await preparar(professora)
      const dela = await matricularAlunosNaTurmaNoBanco(alheia.escolaId, alheia.turmaId, [`Aluno alheio ${randomUUID().slice(0, 8)}`])
      const lista = vigiarALista(page)
      await abrirJaEntrando(page, professora, enderecoDaAba(alheia))

      await expect(principal(page).getByRole('status').filter({ hasText: 'Esta turma não está disponível' })).toContainText(TURMA_INDISPONIVEL, { timeout: SIGN_IN_TIMEOUT_MS })
      await expect(page.getByRole('tab')).toHaveCount(0)
      await expect(regiaoDosAlunos(page)).toHaveCount(0)
      await expect(page.locator('body')).not.toContainText(alheia.turmaNome)
      for (const aluno of dela) await expect(page.locator('body')).not.toContainText(aluno.nome)
      expect(lista.turmas).not.toContain(alheia.turmaId)
      // Nem quem precisa de atenção: nenhum pedido a `/atencao` saiu, e o cache não tem consulta dela.
      expect(lista.daAtencao).toEqual([])
      expect(await daAtencaoNoCache(page)).toEqual([])
      // A chave de uma consulta que falhou leva o id que a professora digitou no endereço (a da estrutura da turma, da 9.x): o que não
      // pode existir é dado da turma alheia, nem consulta da lista de nomes dela.
      const cache = await queryCache(page)
      expect(cache.filter((consulta) => Array.isArray(consulta.chave) && consulta.chave[0] === 'alunos-da-turma')).toEqual([])
      // O vínculo pendente é da própria professora e consta de `meus-vinculos`, com o id da turma: o dado da turma é o que não pode existir.
      const dados = JSON.stringify(cache.filter((consulta) => !(Array.isArray(consulta.chave) && consulta.chave[0] === 'meus-vinculos')).map((consulta) => consulta.dado))
      expect(dados).not.toContain(alheia.turmaId)
      for (const aluno of dela) expect(dados).not.toContain(aluno.nome)
    })
  }
})
