import { ALVO_DE_TOQUE_PRINCIPAL_PX, isFocusVisible, seriousViolations } from './support/checks.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { fotoDaFolha, letrasIguais } from './support/professor/folhas.ts'
import { abrirALeitura, escolher, folhaDe, folhasDe, foto, leiturasEnviadas, LEITURA, linhas, montarEscola, QUESTOES, registrosDoNavegador } from './support/professor/leitura.ts'
import { activate } from './support/professor/scenario.ts'
import { expect, test } from './support/profiles.ts'
import { encerrarVinculoDoAlunoNoBanco } from './support/seed.ts'
import { SIGN_IN_TIMEOUT_MS } from './support/casca.ts'

/**
 * **A leitura das folhas da prova no papel, contra a API real** (prova-no-papel, 15.0; RF5 a RF7, RF13 e RF14): as fotos geradas pelo `generateFotoDeTeste` da 14.0 entram pelo seletor, o leitor roda no Web Worker do
 * navegador, e o que sobe é só o código e as marcas. Nos projetos `chromebook` e `celular` (360 px), os dois com CPU 4× mais lenta: o que se espera é que a leitura **termine**, sem medir tempo: cada espera é a de `20 s`, o
 * teto de uma leitura sob a CPU lenta (o prazo do caso é o comum, de 30 s, e nenhum passa de 10 s). A câmera não existe no navegador de teste, e por isso toda tela aqui abre em "Sem câmera. Escolha as
 * fotos das folhas.": o caminho do seletor é o do e2e, e o da câmera (quadro a quadro, trilhas paradas) é da unidade (`LeituraDeFolhas.test.tsx`).
 */
const envelope503 = { erro: { codigo: 'INDISPONIVEL_TENTE_DE_NOVO', mensagem: 'x', requisicaoId: '0190f5a0-0000-7000-8000-000000000001' } }

test.describe('a leitura das folhas, contra a API real (15.0)', () => {
  test('três fotos: "Lida: <nome>" nas três, só `marcas` e `substituir` sobem, e nada da prova fica no navegador; sem câmera, o seletor; a tela cabe, tem alvos de 44 px e foco visível', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page)
    const folhas = await folhasDe(escola)
    const ana = folhaDe(folhas, 'Ana Souza')
    const bia = folhaDe(folhas, 'Bia Lima')
    const caio = folhaDe(folhas, 'Caio Rocha')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await expect(page.getByText('Sem câmera. Escolha as fotos das folhas.')).toBeVisible()
    await expect(page.getByText('Essas fotos têm o nome dos alunos. Apague-as do aparelho e da nuvem depois da leitura.')).toBeVisible()
    await escolher(page, [foto(ana, ['A', 'B', 'C'], 1), foto(bia, ['D', null, 'A'], 2), foto(caio, ['B', 'B', 'B'], 3)])
    for (const nome of ['Ana Souza', 'Bia Lima', 'Caio Rocha']) await expect(linhas(page).getByText(`Lida: ${nome}`)).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('3 lidas · 0 em conferência · 0 não enviadas')).toBeVisible()
    // Só o código (na rota) e as marcas: nada de imagem, de nome nem de nota.
    expect(enviadas).toHaveLength(3)
    const corpoDe = (codigo: string) => {
      const pedido = enviadas.find((item) => item.url().endsWith(`${LEITURA}${codigo}`))
      if (pedido === undefined) throw new Error(`nenhum PUT para ${codigo}`)
      return pedido.postDataJSON() as { marcas: { posicao: number; marca: string; conferida: boolean }[]; substituir: boolean }
    }
    for (const pedido of enviadas) expect(Object.keys(pedido.postDataJSON() as object).sort()).toEqual(['marcas', 'substituir'])
    expect(corpoDe(ana.codigo)).toEqual({
      substituir: false,
      marcas: [
        { posicao: 1, marca: 'A', conferida: false },
        { posicao: 2, marca: 'B', conferida: false },
        { posicao: 3, marca: 'C', conferida: false },
      ],
    })
    expect(corpoDe(bia.codigo).marcas.map((marca) => marca.marca)).toEqual(['D', 'branco', 'A'])
    expect(corpoDe(caio.codigo).marcas.map((marca) => marca.marca)).toEqual(['B', 'B', 'B'])
    await expect(page.locator('img')).toHaveCount(0)
    const registros = await registrosDoNavegador(page)
    for (const folha of folhas) expect(registros).not.toContain(folha.codigo)
    await paginaNaoRola(page)
    expect((await page.getByRole('button', { name: 'Escolher fotos' }).boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    expect((await page.getByRole('button', { name: 'Terminar a leitura' }).boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    expect((await page.getByRole('button', { name: 'Sair' }).boundingBox())?.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)
    if (!hasTouch) {
      await page.getByRole('button', { name: 'Escolher fotos' }).focus()
      expect(await isFocusVisible(page)).toBe(true)
    }
    expect(await seriousViolations(page)).toEqual([])
  })

  test('duas "Ana Souza": o nome vem do aluno da folha, e a mesma foto escolhida duas vezes é uma linha e um PUT só', async ({ page }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Ana Souza'])
    const folhas = await folhasDe(escola)
    const ordenadas = [...folhas].sort((a, b) => (a.alunoId < b.alunoId ? -1 : 1))
    const segunda = ordenadas[1]
    if (segunda === undefined) throw new Error('a turma não tem duas folhas')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(segunda, ['A', 'B', 'C'], 7), foto(segunda, ['A', 'B', 'C'], 7)])
    await expect(linhas(page).getByText('Lida: Ana Souza (2 de 2)')).toBeVisible({ timeout: 20_000 })
    await expect(linhas(page).getByRole('listitem')).toHaveCount(1)
    expect(enviadas).toHaveLength(1)
    expect(enviadas[0]?.url().endsWith(`${LEITURA}${segunda.codigo}`)).toBe(true)
  })

  test('a foto de outra prova diz "Esta folha não é desta prova." e nenhum PUT sai; a folha reimpressa lê pelo código novo, e o código antigo já não é desta prova', async ({ page }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const antes = await folhasDe(escola)
    const ana = folhaDe(antes, 'Ana Souza')
    await escola.dela.reimprimirFolha(escola.atividadeId, ana.alunoId)
    const novo = folhaDe(await folhasDe(escola), 'Ana Souza')
    expect(novo.codigo).not.toBe(ana.codigo)
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [fotoDaFolha({ codigo: 'ZZZZZZZZZZZZ', letras: letrasIguais(QUESTOES), seed: 4 }), foto(ana, ['A', 'A', 'A'], 5)])
    await expect(linhas(page).getByText('Foto 1: Esta folha não é desta prova.')).toBeVisible({ timeout: 20_000 })
    await expect(linhas(page).getByText('Foto 2: Esta folha não é desta prova.')).toBeVisible({ timeout: 20_000 })
    expect(enviadas).toHaveLength(0)
    await escolher(page, [foto(novo, ['A', 'A', 'A'], 6)])
    await expect(linhas(page).getByText('Lida: Ana Souza')).toBeVisible({ timeout: 20_000 })
    expect(enviadas).toHaveLength(1)
    expect(enviadas[0]?.url().endsWith(`${LEITURA}${novo.codigo}`)).toBe(true)
  })

  test('o aluno transferido depois da aplicação (fora da turma, com a folha ativa) lê: "Lida: <nome>" e um PUT', async ({ page }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const folhas = await folhasDe(escola)
    const bia = folhaDe(folhas, 'Bia Lima')
    await encerrarVinculoDoAlunoNoBanco(escola.professora.escolaId, escola.turmaId, bia.alunoId)
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(bia, ['C', 'C', 'C'], 8)])
    await expect(linhas(page).getByText('Lida: Bia Lima')).toBeVisible({ timeout: 20_000 })
    expect(enviadas).toHaveLength(1)
  })

  test('a folha com dúvida não sai: "Confira 1 questão", nenhum PUT, e sair com ela pendente confirma antes', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['dupla', 'A', 'B'], 9)])
    await expect(linhas(page).getByText('Confira 1 questão')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('0 lidas · 1 em conferência · 0 não enviadas')).toBeVisible()
    expect(enviadas).toHaveLength(0)
    await activate(page.getByRole('button', { name: 'Terminar a leitura' }), hasTouch)
    const dialogo = page.getByRole('alertdialog', { name: 'Terminar a leitura?' })
    await expect(dialogo).toBeVisible()
    await activate(dialogo.getByRole('button', { name: 'Continuar lendo' }), hasTouch)
    await expect(dialogo).toBeHidden()
    await expect(page).toHaveURL(new RegExp(`/professor/ler-folhas/${escola.atividadeId}$`))
    await activate(page.getByRole('link', { name: 'Voltar' }), hasTouch)
    await expect(dialogo).toBeVisible()
    await activate(dialogo.getByRole('button', { name: 'Continuar lendo' }), hasTouch)
    await expect(dialogo).toBeHidden()
    await expect(page).toHaveURL(new RegExp(`/professor/ler-folhas/${escola.atividadeId}$`))
    await activate(page.getByRole('button', { name: 'Terminar a leitura' }), hasTouch)
    await activate(page.getByRole('alertdialog', { name: 'Terminar a leitura?' }).getByRole('button', { name: 'Terminar a leitura' }), hasTouch)
    await expect(page).not.toHaveURL(new RegExp(`/professor/ler-folhas/`))
  })

  test('a API em 503 deixa "Não enviada, tentando de novo"; passado o primeiro intervalo ela volta, a folha vira "Lida" sem nova leitura, e nenhum registro do navegador guarda a prova', async ({ page }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    let fora = true
    await page.route(`**${LEITURA}**`, async (rota) => {
      if (fora) await rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify(envelope503) })
      else await rota.continue()
    })
    await abrirALeitura(page, escola)
    await page.clock.install()
    await escolher(page, [foto(ana, ['A', 'B', 'C'], 10)])
    await expect(linhas(page).getByText('Não enviada, tentando de novo')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('0 lidas · 0 em conferência · 1 não enviadas')).toBeVisible()
    const comAFalha = await registrosDoNavegador(page)
    expect(comAFalha).not.toContain(ana.codigo)
    fora = false
    // O teto do primeiro intervalo é 10 s + 20%: passado ele, a folha sai de novo sozinha, com as marcas que já tinha.
    await page.clock.fastForward(13_000)
    await expect(linhas(page).getByText('Lida: Ana Souza')).toBeVisible({ timeout: 20_000 })
    expect(enviadas).toHaveLength(2)
    expect(enviadas[1]?.postData()).toBe(enviadas[0]?.postData())
    expect(await registrosDoNavegador(page)).not.toContain(ana.codigo)
  })

  test('a resposta atrasada marca a linha da folha dela, e não a última: com a primeira no ar, a segunda lê "Lida" e a primeira segue "Enviando"', async ({ page }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const folhas = await folhasDe(escola)
    const ana = folhaDe(folhas, 'Ana Souza')
    const bia = folhaDe(folhas, 'Bia Lima')
    let liberar: () => void = () => undefined
    const segurada = new Promise<void>((resolver) => (liberar = resolver))
    await page.route(`**${LEITURA}${ana.codigo}`, async (rota) => {
      await segurada
      await rota.continue()
    })
    await abrirALeitura(page, escola)
    await escolher(page, [foto(ana, ['A', 'A', 'A'], 11), foto(bia, ['B', 'B', 'B'], 12)])
    await expect(linhas(page).getByText('Lida: Bia Lima')).toBeVisible({ timeout: 20_000 })
    await expect(linhas(page).getByText('Enviando: Ana Souza')).toBeVisible()
    liberar()
    await expect(linhas(page).getByText('Lida: Ana Souza')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('2 lidas · 0 em conferência · 0 não enviadas')).toBeVisible()
  })

  test('recomeço: quem sai da leitura com uma folha "Não enviada" não manda nada depois, mesmo passado o intervalo', async ({ page, hasTouch }) => {
    const escola = await montarEscola(page, ['Ana Souza', 'Bia Lima'])
    const ana = folhaDe(await folhasDe(escola), 'Ana Souza')
    const enviadas = leiturasEnviadas(page)
    await page.route(`**${LEITURA}**`, (rota) => rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify(envelope503) }))
    await abrirALeitura(page, escola)
    await page.clock.install()
    await escolher(page, [foto(ana, ['A', 'B', 'C'], 13)])
    await expect(linhas(page).getByText('Não enviada, tentando de novo')).toBeVisible({ timeout: 20_000 })
    expect(enviadas).toHaveLength(1)
    await activate(page.getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).not.toHaveURL(new RegExp(`/professor/ler-folhas/`), { timeout: SIGN_IN_TIMEOUT_MS })
    await page.clock.fastForward(120_000)
    expect(enviadas).toHaveLength(1)
  })
})
