// A espera por uma linha (X9, tarefa 3.0): quem está na fila, quem está à frente, a linha da correção avulsa e o quadro da
// máquina inteira. O que custa caro errado é a correção esperar para sempre porque tarefa nova a fura, ou o Orquestrador
// ler no quadro uma partida que a máquina recusaria. `exemplo` é a atual e `b`, a seguinte.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { andarDeCorrecao, andares, documento, limparAndares, segundaSpec, TASKS, type Andares } from './andares-de-teste.ts'
import { aFrenteDe, avulsa, avisoDaEspera, desistir, recusaDaEspera, soltarAvulsa } from './espera.ts'
import { abandonar, abrir, encontro, lerQuadro, partida, quadro, type Resultado, segurar, textoDoQuadro } from './linhas.ts'
import { caminhoDoRegistro, comAMaquina, dono, type Registro, tirarDono } from './maquina.ts'
import { ehAAtual, marcasDaSeguinte, quemAvisar } from './prioridade.ts'

const AGORA = new Date('2027-01-02T12:00:00.000Z')
const HORA = AGORA.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const NA_FRENTE = (slug: string) => `RECUSADO: a correção ${slug} espera linha desde ${HORA}, e vem antes.`
const SEM_LINHA = (slug: string, posicao: number) => `Sem linha livre: a correção ${slug} está na espera, em ${String(posicao)}º lugar. Ela recebe a primeira que terminar.`

async function passa(comando: Promise<Resultado>): Promise<Resultado> {
  const resultado = await comando
  expect(resultado.codigo, resultado.texto).toBe(0)
  return resultado
}

async function registroDe(raiz: string): Promise<Registro> {
  return (await comAMaquina(raiz, {}, ({ registro }) => registro)) as Registro
}

async function mudarRegistro(raiz: string, mudar: (registro: Registro) => void) {
  await comAMaquina(raiz, {}, ({ registro, gravar }) => {
    mudar(registro)
    gravar()
  })
}

const filaDe = async (raiz: string) => (await registroDe(raiz)).espera.map((item) => item.slug)
const linhaDe = (raiz: string, numero: number) => lerQuadro(raiz)?.linhas.find((linha) => linha.numero === numero)

/** As três linhas com correções de `exemplo`: o jeito mais curto de encher a máquina. */
async function cheia(a: Andares) {
  for (const [numero, slug] of [
    [1, 'um'],
    [2, 'dois'],
    [3, 'tres'],
  ] as const) {
    await passa(partida(a.spec, numero, `correcao:${slug}`))
  }
}

const pedirAvulsa = (a: Andares, slug: string, numero: number, checkout: string) => avulsa(a.spec, numero, checkout, { agora: AGORA })
const pedirDaSpec = (a: Andares, slug: string, numero = 1) => partida(a.spec, numero, `correcao:${slug}`, { agora: AGORA })

describe('quem está na espera passa na frente de tarefa nova', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('com uma avulsa na espera, uma linha livre não vai para tarefa de `a` nem de `b`; duas livres: uma parte (RF6.6, parte D)', async () => {
    const a = await andares([1, 2, 3])
    const b = await segundaSpec(a, [1, 2, 3])
    await cheia(a)
    const v = andarDeCorrecao(a, 'v')
    expect(await pedirAvulsa(a, 'v', 1, v)).toEqual({ codigo: 1, texto: SEM_LINHA('v', 1) })
    await passa(abandonar(a.spec, 1))
    expect(await partida(a.spec, 1, '2')).toEqual({ codigo: 1, texto: NA_FRENTE('v') })
    expect(await partida(b.raiz, 1, '2')).toEqual({ codigo: 1, texto: NA_FRENTE('v') })
    expect(linhaDe(a.spec, 1)?.tarefa).toBeNull()
    await passa(abandonar(a.spec, 2))
    await passa(partida(a.spec, 1, '2'))
  })

  it('duas na espera e uma linha livre: a segunda continua em 2º, e a primeira recebe a linha (RF6.7, RF6.14)', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    const [primeira, segunda] = [andarDeCorrecao(a, 'v1'), andarDeCorrecao(a, 'v2')]
    await pedirAvulsa(a, 'v1', 1, primeira)
    expect(await pedirAvulsa(a, 'v2', 1, segunda)).toEqual({ codigo: 1, texto: SEM_LINHA('v2', 2) })
    // A mesma correção pedida de novo mantém o lugar e a hora, e não vira outra entrada.
    expect(await avulsa(a.spec, 2, primeira, { agora: new Date('2027-01-02T13:00:00.000Z') })).toEqual({ codigo: 1, texto: SEM_LINHA('v1', 1) })
    expect((await registroDe(a.spec)).espera.map(({ slug, desde }) => [slug, desde])).toEqual([
      ['v1', AGORA.toISOString()],
      ['v2', AGORA.toISOString()],
    ])
    await passa(abandonar(a.spec, 1))
    expect(await pedirAvulsa(a, 'v2', 1, segunda)).toEqual({ codigo: 1, texto: SEM_LINHA('v2', 2) })
    expect(existsSync(join(segunda, '.processo/avulsa.json'))).toBe(false)
    await passa(pedirAvulsa(a, 'v1', 1, primeira))
    expect(await filaDe(a.spec)).toEqual(['v2'])
  })

  it('a correção em 1º na espera abre a linha que a spec nunca abriu: a partida manda abrir (RF6.8)', async () => {
    const a = await andares([1, 2])
    const w = andarDeCorrecao(a, 'w')
    await passa(pedirAvulsa(a, 'w', 3, w))
    await passa(partida(a.spec, 1, 'correcao:um'))
    await passa(partida(a.spec, 2, 'correcao:dois'))
    expect(await pedirDaSpec(a, 'x')).toEqual({ codigo: 1, texto: SEM_LINHA('x', 1) })
    await passa(soltarAvulsa(a.spec, 'w'))
    const abra = 'A linha 3 está livre: abra-a (`node tools/processo/linhas.ts abrir 3 <checkout>`) e rode a partida nela.'
    expect((await pedirDaSpec(a, 'x')).texto).toBe(`RECUSADO: a linha 1 está com a correção um; o encontro dela vem antes. ${abra}`)
    expect((await pedirDaSpec(a, 'x', 3)).texto).toBe(`RECUSADO: a linha 3 não está aberta (linhas.ts abrir). ${abra}`)
    // A tarefa não ouve "abra": a linha que sobra é da correção.
    expect((await partida(a.spec, 3, '2')).texto).toBe('RECUSADO: a linha 3 não está aberta (linhas.ts abrir)')
    const l3 = join(a.base, 'l3')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/exemplo--l3', l3)
    await passa(abrir(a.spec, 3, l3, { instalar: false }))
    await passa(pedirDaSpec(a, 'x', 3))
    expect(await filaDe(a.spec)).toEqual([])
    expect(linhaDe(a.spec, 3)?.correcao).toBe('x')
  })

  it('atrás da avulsa, o `abrir` da correção da spec é recusado (RF6.9)', async () => {
    const a = await andares([1, 2])
    const [w, v] = [andarDeCorrecao(a, 'w'), andarDeCorrecao(a, 'v')]
    await passa(pedirAvulsa(a, 'w', 3, w))
    await passa(partida(a.spec, 1, 'correcao:um'))
    await passa(partida(a.spec, 2, 'correcao:dois'))
    await pedirAvulsa(a, 'v', 1, v)
    expect(await pedirDaSpec(a, 'y')).toEqual({ codigo: 1, texto: SEM_LINHA('y', 2) })
    await passa(soltarAvulsa(a.spec, 'w'))
    const l3 = join(a.base, 'l3')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/exemplo--l3', l3)
    expect(await abrir(a.spec, 3, l3, { instalar: false })).toEqual({ codigo: 1, texto: NA_FRENTE('v') })
    await passa(desistir(a.spec, 'v'))
    await passa(abrir(a.spec, 3, l3, { instalar: false }))
  })

  it('a tarefa não fura a correção da própria spec: a linha aberta e livre é dela (RF6.10)', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    await pedirDaSpec(a, 'x')
    await passa(abandonar(a.spec, 1))
    expect(await partida(a.spec, 1, '2')).toEqual({ codigo: 1, texto: NA_FRENTE('x') })
    await passa(pedirDaSpec(a, 'x'))
    expect(await filaDe(a.spec)).toEqual([])
  })

  it('a correção da spec que chega atrás da avulsa, com uma linha livre, entra em 2º (RF6.11)', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    await pedirAvulsa(a, 'v', 1, andarDeCorrecao(a, 'v'))
    await passa(abandonar(a.spec, 1))
    expect(await pedirDaSpec(a, 'x')).toEqual({ codigo: 1, texto: SEM_LINHA('x', 2) })
    expect(linhaDe(a.spec, 1)?.correcao).toBeNull()
  })

  it('a avulsa que chega atrás da correção da spec, com uma linha livre, entra em 2º e não a leva (RF6.12)', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    await pedirDaSpec(a, 'x')
    await passa(abandonar(a.spec, 1))
    const v = andarDeCorrecao(a, 'v')
    expect(await pedirAvulsa(a, 'v', 1, v)).toEqual({ codigo: 1, texto: SEM_LINHA('v', 2) })
    expect(existsSync(join(v, '.processo/avulsa.json'))).toBe(false)
  })

  it('quem já tem linha não conta na espera, avulsa ou de spec (RF6.14)', async () => {
    const a = await andares([1, 2, 3])
    await passa(partida(a.spec, 1, 'correcao:x'))
    await passa(pedirAvulsa(a, 'v', 2, andarDeCorrecao(a, 'v')))
    // A morte entre a gravação da linha e a saída da fila.
    await mudarRegistro(a.spec, (registro) => {
      registro.espera = [
        { slug: 'x', dona: 'exemplo', orquestrador: 'Orquestrador', desde: AGORA.toISOString() },
        { slug: 'v', dona: 'avulsa', orquestrador: 'Orquestrador', desde: AGORA.toISOString() },
      ]
    })
    await passa(partida(a.spec, 3, '2'))
  })

  it('a correção que já corre numa linha não entra na espera quando pedida de novo', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    expect((await pedirDaSpec(a, 'um', 2)).texto).toBe('RECUSADO: a linha 2 está com a correção dois; o encontro dela vem antes')
    expect(await filaDe(a.spec)).toEqual([])
  })

  it('a correção da seguinte não entra na espera: sem linha, ela só é recusada', async () => {
    const a = await andares([1, 2, 3])
    const b = await segundaSpec(a, [1])
    await cheia(a)
    expect((await partida(b.raiz, 1, 'correcao:y')).texto).toBe('RECUSADO: a linha 1 está com a correção um de exemplo. Livre: nenhuma.')
    expect(await filaDe(a.spec)).toEqual([])
  })

  it('o `abrir` de `b`, sem correção na fila, na última linha livre com correção na espera: recusado (RF6.20)', async () => {
    const a = await andares([1, 2])
    const b = await segundaSpec(a)
    const w = andarDeCorrecao(a, 'w')
    await passa(pedirAvulsa(a, 'w', 3, w))
    await passa(partida(a.spec, 1, 'correcao:um'))
    await passa(partida(a.spec, 2, 'correcao:dois'))
    await pedirAvulsa(a, 'v', 1, andarDeCorrecao(a, 'v'))
    await passa(soltarAvulsa(a.spec, 'w'))
    await passa(segurar(a.spec, 'tudo', 'parada'))
    const b3 = join(a.base, 'b3')
    a.git(b.raiz, 'worktree', 'add', '-q', '-b', 'spec/b--l3', b3)
    expect(await abrir(b.raiz, 3, b3, { instalar: false })).toEqual({ codigo: 1, texto: NA_FRENTE('v') })
    await passa(desistir(a.spec, 'v'))
    await passa(abrir(b.raiz, 3, b3, { instalar: false }))
  })

  it('o `abrir` da seguinte desconta a linha que é de quem está na espera (RF6.20)', async () => {
    const a = await andares([1, 2])
    const b = await segundaSpec(a)
    await passa(partida(a.spec, 1, 'correcao:um'))
    await passa(segurar(a.spec, '3', 'fora deste caso'))
    andarDeCorrecao(a, 'v')
    await mudarRegistro(a.spec, (registro) => (registro.espera = [{ slug: 'v', dona: 'avulsa', orquestrador: 'Orquestrador', desde: AGORA.toISOString() }]))
    const b3 = join(a.base, 'b3')
    a.git(b.raiz, 'worktree', 'add', '-q', '-b', 'spec/b--l3', b3)
    // Duas livres, uma da correção na espera: a outra é da 2.0 da atual.
    expect(await abrir(b.raiz, 3, b3, { instalar: false })).toEqual({ codigo: 1, texto: 'RECUSADO: exemplo é a atual e tem a 2.0 pronta para esta linha.' })
    await passa(desistir(a.spec, 'v'))
    await passa(abrir(b.raiz, 3, b3, { instalar: false }))
  })

  it('a correção que já espera não passa a obedecer ao item 5 quando a atual muda, no `abrir` e na `partida`', async () => {
    const a = await andares([1, 2])
    await segundaSpec(a, [1])
    await passa(pedirAvulsa(a, 'w', 3, andarDeCorrecao(a, 'w')))
    await passa(partida(a.spec, 1, 'correcao:um'))
    await passa(partida(a.spec, 2, 'correcao:dois'))
    expect(await pedirDaSpec(a, 'x')).toEqual({ codigo: 1, texto: SEM_LINHA('x', 1) })
    await passa(soltarAvulsa(a.spec, 'w'))
    // `b` passa a ser a atual, com tarefa pronta e uma linha livre só.
    await mudarRegistro(a.spec, (registro) => {
      for (const spec of registro.specs) if (spec.funcionalidade === 'b') spec.construcaoDesde = '2000-01-01T00:00:00.000Z'
    })
    const l3 = join(a.base, 'l3')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/exemplo--l3', l3)
    await passa(abrir(a.spec, 3, l3, { instalar: false }))
    await passa(pedirDaSpec(a, 'x', 3))
    expect(await filaDe(a.spec)).toEqual([])
  })

  it('só a correção que espera escapa do item 5: outra da mesma spec, mesmo com o slug de uma avulsa na fila, obedece', async () => {
    const a = await andares([1, 2])
    await segundaSpec(a, [1])
    andarDeCorrecao(a, 'y')
    await mudarRegistro(a.spec, (registro) => {
      for (const spec of registro.specs) if (spec.funcionalidade === 'b') spec.construcaoDesde = '2000-01-01T00:00:00.000Z'
      registro.espera = [
        { slug: 'x', dona: 'exemplo', orquestrador: 'Orquestrador', desde: AGORA.toISOString() },
        { slug: 'y', dona: 'avulsa', orquestrador: 'Orquestrador', desde: AGORA.toISOString() },
      ]
    })
    expect((await pedirDaSpec(a, 'y')).texto).toBe('RECUSADO: b é a atual e tem a 2.0 pronta para esta linha.')
  })

  it('a entrada que a morte deixa na espera sai quando a correção deixa a linha: abandonar, --soltar e encontro', async () => {
    const a = await andares([1, 2])
    const naEspera = (slug: string, dona: string) => ({ slug, dona, orquestrador: 'Orquestrador', desde: AGORA.toISOString() })
    await passa(partida(a.spec, 1, 'correcao:x'))
    await passa(partida(a.spec, 2, 'correcao:y'))
    await passa(pedirAvulsa(a, 'v', 3, andarDeCorrecao(a, 'v')))
    await mudarRegistro(a.spec, (registro) => (registro.espera = [naEspera('x', 'exemplo'), naEspera('y', 'exemplo'), naEspera('v', 'avulsa')]))
    await passa(abandonar(a.spec, 1))
    expect(await filaDe(a.spec)).toEqual(['y', 'v'])
    await passa(soltarAvulsa(a.spec, 'v'))
    expect(await filaDe(a.spec)).toEqual(['y'])
    a.entregar(2, 0, { 'apps/web/y.ts': 'y\n' }, '(correção y)')
    const junto = await passa(encontro(a.spec, 2, { push: false, comandoSobATrava: 'true' }))
    expect(await filaDe(a.spec)).toEqual([])
    expect(junto.texto).not.toContain('a correção y espera linha')
  })

  it('a seguinte não leva a linha que sobra depois da espera quando a atual tem tarefa pronta', async () => {
    const a = await andares([1, 2, 3])
    const b = await segundaSpec(a, [3])
    await cheia(a)
    await pedirDaSpec(a, 'x')
    await passa(abandonar(a.spec, 1))
    await passa(abandonar(a.spec, 3))
    await passa(segurar(a.spec, '3', 'fora deste caso'))
    // Duas livres, uma da correção na espera: a outra é da 2.0 da atual.
    const pronta = 'RECUSADO: exemplo é a atual e tem a 2.0 pronta para esta linha.'
    expect(await partida(b.raiz, 3, '2')).toEqual({ codigo: 1, texto: pronta })
    expect(await comAMaquina(a.spec, {}, (maquina) => quemAvisar(a.spec, maquina, 'exemplo'))).toBe('')
    await passa(desistir(a.spec, 'x'))
    expect(await comAMaquina(a.spec, {}, (maquina) => quemAvisar(a.spec, maquina, 'exemplo'))).toBe('Avise o Orquestrador: b tem tarefa pronta para partir (2.0, 3.0).')
    await passa(partida(b.raiz, 3, '2'))
  })

  it('a correção da spec e a avulsa de mesmo slug são duas entradas, e cada uma espera a sua vez', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    const x = andarDeCorrecao(a, 'x')
    await pedirAvulsa(a, 'x', 1, x)
    expect(await pedirDaSpec(a, 'x')).toEqual({ codigo: 1, texto: SEM_LINHA('x', 2) })
    await passa(abandonar(a.spec, 1))
    // A avulsa chegou antes: a da spec, de mesmo slug, não conta só quem tem o slug dela.
    expect(await pedirDaSpec(a, 'x')).toEqual({ codigo: 1, texto: SEM_LINHA('x', 2) })
    await passa(pedirAvulsa(a, 'x', 1, x))
    expect((await registroDe(a.spec)).espera.map((item) => item.dona)).toEqual(['exemplo'])
  })

  it('duas correções da spec na espera: a segunda não passa a primeira', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    await pedirDaSpec(a, 'x')
    await pedirDaSpec(a, 'y')
    await passa(abandonar(a.spec, 1))
    expect(await pedirDaSpec(a, 'y')).toEqual({ codigo: 1, texto: SEM_LINHA('y', 2) })
    await passa(pedirDaSpec(a, 'x'))
    expect(await filaDe(a.spec)).toEqual(['y'])
  })

  it('a recusa manda abrir a linha livre que a spec não abriu, só à correção da atual', async () => {
    const a = await andares([1, 2])
    const b = await segundaSpec(a, [1])
    await passa(partida(a.spec, 1, 'correcao:um'))
    const ocupada = 'RECUSADO: a linha 1 está com a correção um; o encontro dela vem antes'
    expect((await pedirDaSpec(a, 'x')).texto).toBe(
      `${ocupada}. A linha 3 está livre: abra-a (\`node tools/processo/linhas.ts abrir 3 <checkout>\`) e rode a partida nela.`,
    )
    // A correção da seguinte não ouve "abra": a linha livre é da atual antes.
    expect(await partida(b.raiz, 3, 'correcao:y')).toEqual({ codigo: 1, texto: 'RECUSADO: a linha 3 não está aberta (linhas.ts abrir)' })
  })

  it('a linha ocupada responde antes da tarefa; a árvore suja e o commit a mais param a partida; a hora é a dada', async () => {
    const a = await andares([1, 2])
    await passa(partida(a.spec, 1, '2'))
    expect((await partida(a.spec, 1, '1')).texto).toBe('RECUSADO: a linha 1 está com a tarefa 2.0; o encontro dela vem antes')
    const checkout = a.checkouts.get(2) ?? ''
    a.escrever(checkout, 'apps/web/solto.ts', 's\n')
    expect((await partida(a.spec, 2, '3')).texto).toContain(`${checkout} tem alteração na árvore:\n?? apps/`)
    a.git(checkout, 'add', '-A')
    a.git(checkout, 'commit', '-q', '-m', 'Fica na linha')
    a.escrever(a.spec, 'apps/web/outro.ts', 'o\n')
    a.git(a.spec, 'add', '-A')
    a.git(a.spec, 'commit', '-q', '-m', 'A spec anda')
    expect((await partida(a.spec, 2, '3')).texto).toContain('a linha 2 tem commit que a spec/exemplo não tem: falta o encontro dela.')
    a.git(checkout, 'reset', '-q', '--hard', 'HEAD~1')
    await passa(partida(a.spec, 2, '3', { agora: AGORA }))
    expect(linhaDe(a.spec, 2)?.desde).toBe(AGORA.toISOString())
  })

  it('sem ninguém à frente não há recusa da espera, e sem spec construindo quem pede é a atual', () => {
    expect(recusaDaEspera(aFrenteDe([], () => true), 0)).toBeNull()
    expect(ehAAtual({ specs: [], espera: [], pouso: null, validacao: null, decisoes: [], paradas: [] }, [], 'nova')).toBe(true)
  })

  it('o aviso cita os primeiros da espera, tantos quantas linhas há livres, e nenhuma tarefa quando as livres são deles', async () => {
    const a = await andares([1, 2, 3])
    await segundaSpec(a)
    await cheia(a)
    await pedirAvulsa(a, 'v1', 1, andarDeCorrecao(a, 'v1'))
    await pedirAvulsa(a, 'v2', 1, andarDeCorrecao(a, 'v2'))
    const avisos = async () => comAMaquina(a.spec, {}, (maquina) => [...avisoDaEspera(maquina), quemAvisar(a.spec, maquina, 'b')])
    const aviso = (slug: string) => `Avise o Orquestrador: a correção ${slug} espera linha, e a que se soltou é dela.`
    expect(await avisos()).toEqual([''])
    await passa(abandonar(a.spec, 1))
    expect(await avisos()).toEqual([aviso('v1'), ''])
    await passa(abandonar(a.spec, 2))
    expect(await avisos()).toEqual([aviso('v1'), aviso('v2'), ''])
    await passa(abandonar(a.spec, 3))
    expect(await avisos()).toEqual([aviso('v1'), aviso('v2'), 'Avise o Orquestrador: exemplo tem tarefa pronta para partir (2.0, 3.0).'])
  })
})

describe('a linha da correção avulsa (parte A)', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('dá a linha com o ambiente de teste dela, e a solta', async () => {
    const a = await andares([])
    const v = andarDeCorrecao(a, 'v')
    const dada = await passa(pedirAvulsa(a, 'v', 2, v))
    expect(dada.texto).toBe(`Linha 2 com a correção avulsa v, em ${v}, com o ambiente de teste 2. Terminais: Implementador 2 e Mesa 2.`)
    expect(readFileSync(join(v, '.processo/ambiente'), 'utf8')).toBe('2\n')
    expect(JSON.parse(readFileSync(join(v, '.processo/avulsa.json'), 'utf8'))).toEqual({ slug: 'v', linha: 2, desde: AGORA.toISOString() })
    // Pedida de novo na mesma linha, fica como está, também com a máquina cheia; noutra, é recusada: a avulsa tem uma linha só.
    await passa(pedirAvulsa(a, 'w', 1, andarDeCorrecao(a, 'w')))
    await passa(pedirAvulsa(a, 'u', 3, andarDeCorrecao(a, 'u')))
    await passa(pedirAvulsa(a, 'v', 2, v))
    await passa(soltarAvulsa(a.spec, 'w'))
    expect((await pedirAvulsa(a, 'v', 1, v)).texto).toBe('RECUSADO: a correção avulsa v já está na linha 2. Solte com `node tools/processo/linhas.ts avulsa --soltar v`')
    expect((await soltarAvulsa(a.spec, 'v')).texto).toBe('Linha 2 solta: a correção avulsa v deixou de ser dela.')
    expect(existsSync(join(v, '.processo/avulsa.json'))).toBe(false)
    await passa(pedirAvulsa(a, 'v', 1, v))
  })

  it('a linha de outra dona, com outra livre, é recusada e diz qual', async () => {
    const a = await andares([1])
    await passa(partida(a.spec, 1, '2'))
    const v = andarDeCorrecao(a, 'v')
    expect(await pedirAvulsa(a, 'v', 1, v)).toEqual({ codigo: 1, texto: 'RECUSADO: a linha 1 está com a tarefa 2.0 de exemplo. Livre: 2, 3.' })
    expect(await filaDe(a.spec)).toEqual([])
    await passa(pedirAvulsa(a, 'v', 2, v))
  })

  it('recusa o número fora de 1 a 3, o checkout que não existe, o que não é de correção e o de outro repositório', async () => {
    const a = await andares([])
    const outro = await andares([])
    const v = andarDeCorrecao(a, 'v')
    for (const numero of [0, 4, 1.5]) expect((await avulsa(a.spec, numero, v)).texto).toBe('RECUSADO: a linha é um inteiro de 1 a 3')
    expect((await avulsa(a.spec, 1, join(a.base, 'nada'))).texto).toBe(`RECUSADO: ${join(a.base, 'nada')} não existe`)
    expect((await avulsa(a.spec, 1, a.spec)).texto).toBe(`RECUSADO: ${a.spec} está na branch "spec/exemplo", e a linha avulsa é de um andar correcao/<slug>`)
    expect((await avulsa(a.spec, 1, andarDeCorrecao(outro, 'fora'))).texto).toBe(`RECUSADO: ${join(outro.base, 'fora')} não é um checkout deste repositório`)
    await passa(avulsa(a.spec, 3, v))
  })

  it('soltar o que não tem linha e desistir do que não espera são recusas', async () => {
    const a = await andares([1, 2, 3])
    const v = andarDeCorrecao(a, 'v')
    const semLinha = { codigo: 1, texto: 'RECUSADO: a correção v não tem linha' }
    expect(await soltarAvulsa(a.spec, 'v')).toEqual(semLinha)
    expect(await soltarAvulsa(a.spec, 'nunca')).toEqual({ codigo: 1, texto: 'RECUSADO: a correção nunca não tem linha' })
    expect(await desistir(a.spec, 'v')).toEqual({ codigo: 1, texto: 'RECUSADO: a correção v não está na espera' })
    await cheia(a)
    await pedirAvulsa(a, 'v', 1, v)
    await pedirDaSpec(a, 'x')
    expect(await desistir(a.spec, 'x')).toEqual({ codigo: 0, texto: 'A correção x saiu da espera (exemplo).' })
    expect(await filaDe(a.spec)).toEqual(['v'])
    // A avulsa e a da spec de mesmo slug saem juntas, e a saída diz de quem era cada uma.
    await pedirDaSpec(a, 'v')
    expect((await desistir(a.spec, 'v')).texto).toBe('A correção v saiu da espera (avulsa, exemplo).')
    expect(await filaDe(a.spec)).toEqual([])
  })

  it('a espera grava o Orquestrador do terminal que pediu, e `Orquestrador` sem registro', async () => {
    const a = await andares([1, 2, 3])
    await passa(dono(a.spec, 'exemplo', 'Orquestrador A', { terminalId: 't1' }))
    await cheia(a)
    await avulsa(a.spec, 1, andarDeCorrecao(a, 'v1'), { terminalId: 't1' })
    await avulsa(a.spec, 1, andarDeCorrecao(a, 'v2'), { terminalId: 't9' })
    await avulsa(a.spec, 1, andarDeCorrecao(a, 'v3'))
    await pedirDaSpec(a, 'x')
    expect((await registroDe(a.spec)).espera.map(({ slug, dona, orquestrador }) => [slug, dona, orquestrador])).toEqual([
      ['v1', 'avulsa', 'Orquestrador A'],
      ['v2', 'avulsa', 'Orquestrador'],
      ['v3', 'avulsa', 'Orquestrador'],
      ['x', 'exemplo', 'Orquestrador A'],
    ])
  })

  it('a `partida` imprime o Orquestrador da spec que parte (RF17.8)', async () => {
    const a = await andares([1])
    const b = await segundaSpec(a, [2])
    await passa(dono(a.spec, 'b', 'Orquestrador 2'))
    await passa(segurar(a.spec, '3', 'fora deste caso'))
    expect((await passa(partida(a.spec, 1, '2'))).texto).toMatch(/\n {2}orquestrador: Orquestrador$/)
    expect((await passa(partida(b.raiz, 2, '2'))).texto).toMatch(/\n {2}orquestrador: Orquestrador 2$/)
  })
})

describe('o quadro mostra a máquina inteira', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  const linhasDe = (texto: string, prefixo: string) => texto.split('\n').filter((linha) => linha.startsWith(prefixo))

  it('as três linhas, com o dono da que não é desta spec, a que não foi aberta e a espera', async () => {
    const a = await andares([1, 2])
    const b = await segundaSpec(a, [2])
    await passa(partida(b.raiz, 2, 'correcao:y'))
    const texto = textoDoQuadro(a.spec)
    expect(linhasDe(texto, '  linha ')).toEqual([`  linha 1: ociosa — ${a.checkouts.get(1) ?? ''}`, '  linha 2: com a correção y de b', '  linha 3: livre, não aberta aqui'])
    expect(texto).not.toContain('Na espera')
    await passa(pedirAvulsa(a, 'w', 3, andarDeCorrecao(a, 'w')))
    await passa(partida(a.spec, 1, 'correcao:um'))
    await pedirAvulsa(a, 'v', 1, andarDeCorrecao(a, 'v'))
    await pedirDaSpec(a, 'x')
    expect(linhasDe(textoDoQuadro(a.spec), 'Na espera')).toEqual([`Na espera: 1º a correção v (avulsa), desde ${HORA}; 2º a correção x (exemplo), desde ${HORA}`])
    expect(linhasDe(textoDoQuadro(a.spec), '  linha 3')).toEqual(['  linha 3: com a correção avulsa w'])
  })

  it('"Partem agora" e "Sem linha" só listam o que a partida aceita: a pronta da atual segura a linha (RF8.2)', async () => {
    const a = await andares([1, 2, 3])
    const b = await segundaSpec(a, [1, 2])
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, 'correcao:x'))
    // Uma linha livre (a 3) e a 3.0 da atual pronta.
    expect(textoDoQuadro(b.raiz)).not.toMatch(/Partem agora|Sem linha/)
    expect(textoDoQuadro(b.raiz)).not.toContain('NENHUMA TAREFA LIBERADA')
    await passa(abandonar(a.spec, 2))
    // Duas livres, a 2 e a 3: uma é da atual, e a seguinte leva uma só.
    expect(linhasDe(textoDoQuadro(b.raiz), 'Partem agora')).toEqual(['Partem agora: linha 2 → 2.0'])
    expect(textoDoQuadro(b.raiz)).not.toContain('Sem linha')
    await passa(segurar(a.spec, 'tudo', 'parada'))
    expect(linhasDe(textoDoQuadro(b.raiz), 'Partem agora')).toEqual(['Partem agora: linha 2 → 2.0'])
    expect(linhasDe(textoDoQuadro(b.raiz), 'Sem linha')).toEqual(['Sem linha: 3.0. Abra mais uma linha.'])
  })

  it('não lista a que se toca com o que a outra tem em curso, nem com a pronta da atual', async () => {
    const a = await andares([1, 2, 3])
    const b = await segundaSpec(a, [2, 3])
    a.escrever(b.raiz, 'tasks/prd-b/2_task.md', documento(2, 'apps/web/a.ts'))
    a.git(b.raiz, 'commit', '-q', '-am', 'Toca o arquivo de exemplo')
    // A 2.0 de `exemplo` pronta, sem linha: a 2.0 de b, que se toca com ela, sai da lista.
    expect(linhasDe(textoDoQuadro(b.raiz), 'Partem agora')).toEqual(['Partem agora: linha 2 → 3.0'])
    await passa(partida(a.spec, 1, '2'))
    expect(linhasDe(textoDoQuadro(b.raiz), 'Partem agora')).toEqual(['Partem agora: linha 2 → 3.0'])
    expect((await partida(b.raiz, 2, '2')).codigo).toBe(1)
    await passa(partida(b.raiz, 2, '3'))
  })

  it('as linhas livres que a espera já tem não são de tarefa', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    await pedirAvulsa(a, 'v', 1, andarDeCorrecao(a, 'v'))
    await passa(abandonar(a.spec, 1))
    expect(textoDoQuadro(a.spec)).not.toContain('Partem agora')
    await passa(abandonar(a.spec, 2))
    expect(linhasDe(textoDoQuadro(a.spec), 'Partem agora')).toEqual(['Partem agora: linha 1 → 2.0'])
  })

  it('com mais gente na espera do que linhas livres, o quadro não diz que nada parte (RF8.2)', async () => {
    const a = await andares([1, 2])
    await passa(pedirAvulsa(a, 'w', 3, andarDeCorrecao(a, 'w')))
    for (const slug of ['v1', 'v2', 'v3']) andarDeCorrecao(a, slug)
    await mudarRegistro(a.spec, (registro) => (registro.espera = ['v1', 'v2', 'v3'].map((slug) => ({ slug, dona: 'avulsa', orquestrador: 'Orquestrador', desde: AGORA.toISOString() }))))
    // Duas ociosas, duas tarefas prontas e três na fila.
    expect(textoDoQuadro(a.spec)).not.toMatch(/Partem agora|Sem linha/)
  })

  it('com tudo segurado e nada em curso, o quadro manda parar', async () => {
    const a = await andares([])
    await passa(segurar(a.spec, 'tudo', 'parada'))
    expect(textoDoQuadro(a.spec)).toContain('NENHUMA TAREFA LIBERADA, e nada em curso: pare e reporte.')
  })

  it('"Abra mais" conta só as linhas livres que a spec não abriu', async () => {
    const a = await andares([])
    const b = await segundaSpec(a)
    await passa(segurar(a.spec, 'tudo', 'parada'))
    await passa(pedirAvulsa(a, 'v', 1, andarDeCorrecao(a, 'v')))
    await passa(pedirAvulsa(a, 'w', 2, andarDeCorrecao(a, 'w')))
    expect(linhasDe(textoDoQuadro(b.raiz), 'Sem linha')).toEqual(['Sem linha: 2.0. Abra mais uma linha.'])
  })

  it('a marca é só da outra spec, na tarefa pendente que prevê arquivo que a atual mudou desde a develop', async () => {
    const a = await andares([1])
    a.git(a.spec, 'branch', 'develop')
    const b = await segundaSpec(a, [2])
    a.escrever(b.raiz, 'tasks/prd-b/2_task.md', documento(2, 'apps/web/a.ts'))
    // A 1.0 de b já está concluída: prevê o mesmo arquivo e não entra na marca.
    a.escrever(b.raiz, 'tasks/prd-b/1_task.md', documento(1, 'apps/web/a.ts'))
    a.git(b.raiz, 'add', '-A')
    a.git(b.raiz, 'commit', '-q', '-m', 'Toca o arquivo de exemplo')
    // A atual mudou o arquivo que a 2.0 dela mesma ainda prevê.
    a.escrever(a.spec, 'apps/web/a.ts', 'a\n')
    a.git(a.spec, 'add', '-A')
    a.git(a.spec, 'commit', '-q', '-m', 'Muda o arquivo')
    const marcas = () => comAMaquina(a.spec, {}, (maquina) => marcasDaSeguinte(a.spec, maquina))
    expect(await marcas()).toEqual(['b mexe em arquivo que exemplo já mudou: 2.0 (apps/web/a.ts).'])
    a.git(a.spec, 'branch', '-f', 'develop', 'spec/exemplo')
    expect(await marcas()).toEqual([])
  })

  it('com tudo concluído o quadro diz que acabou, e não que travou', async () => {
    const a = await andares([])
    a.escrever(a.spec, 'tasks/prd-exemplo/tasks.md', TASKS.replaceAll('- [ ]', '- [x]'))
    const texto = textoDoQuadro(a.spec)
    expect(texto).toContain('Todas as tarefas concluídas')
    expect(texto).not.toContain('NENHUMA TAREFA LIBERADA')
  })

  it('sem conseguir ver a máquina, mostra as próprias linhas e não diz o que parte', async () => {
    const a = await andares([1])
    const registro = readFileSync(caminhoDoRegistro(a.spec), 'utf8')
    writeFileSync(caminhoDoRegistro(a.spec), '{')
    const texto = textoDoQuadro(a.spec)
    expect(linhasDe(texto, '  linha ')).toEqual([`  linha 1: ociosa — ${a.checkouts.get(1) ?? ''}`])
    expect(texto).toContain(`Não deu para ver a máquina (${caminhoDoRegistro(a.spec)} não se lê.`)
    expect(texto).not.toContain('Partem agora')
    writeFileSync(caminhoDoRegistro(a.spec), registro)
    const b = await segundaSpec(a)
    a.escrever(b.raiz, '.processo/linhas.json', '{')
    expect(quadro(a.spec).codigo).toBe(0)
    expect(quadro(a.spec).texto).toContain('Não deu para ver a máquina (')
  })

  it('a vez presa há mais de 1 h avisa, a do pouso e a do Validador; o `--tirar` a solta, com a espera (RF10.6)', async () => {
    const a = await andares([1, 2, 3])
    const agora = new Date('2027-01-02T15:00:00.000Z')
    const vez = (dona: string, desde: string) => ({ dona, desde, commit: null })
    const avisos = () => linhasDe(textoDoQuadro(a.spec, { agora }), 'A vez')
    const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    const aviso = (nome: string, dona: string, desde: string) =>
      `A vez ${nome} está com ${dona} há mais de 1 h, desde ${hora(desde)}. Se o andar dela sumiu, \`node tools/processo/maquina.ts dono ${dona} --tirar\` a solta.`
    // Na hora exata ainda não é presa.
    await mudarRegistro(a.spec, (registro) => (registro.pouso = vez('sumida', '2027-01-02T14:00:00.000Z')))
    expect(avisos()).toEqual([])
    await mudarRegistro(a.spec, (registro) => (registro.pouso = vez('sumida', '2027-01-02T13:59:00.000Z')))
    expect(avisos()).toEqual([aviso('do pouso', 'sumida', '2027-01-02T13:59:00.000Z')])
    await mudarRegistro(a.spec, (registro) => {
      registro.pouso = null
      registro.validacao = vez('sumida', '2027-01-02T12:00:00.000Z')
      registro.espera = [{ slug: 'x', dona: 'sumida', orquestrador: 'Orquestrador', desde: '2027-01-02T12:00:00.000Z' }]
    })
    expect(avisos()).toEqual([aviso('do Validador', 'sumida', '2027-01-02T12:00:00.000Z')])
    await passa(tirarDono(a.spec, 'sumida'))
    expect(avisos()).toEqual([])
    expect(await filaDe(a.spec)).toEqual([])
  })
})
