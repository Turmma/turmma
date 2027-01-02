// A prioridade entre as duas specs (X9, tarefa 2.0): quem é a atual, a linha que a seguinte não pode levar, as tarefas que
// não correm juntas de uma spec para a outra e quem o encontro manda avisar. O que custa caro errado é a seguinte tomar a
// linha de que a atual precisava, e duas specs mexendo no mesmo arquivo. `exemplo` é a atual e `b`, a seguinte.
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { andares, documento, limparAndares, segundaSpec, TASKS, travaDaMaquinaNaMao, type Andares } from './andares-de-teste.ts'
import { abandonar, abrir, encontro, lerQuadro, marcarTarefaFeita, partida, type Resultado, segurar, soltar } from './linhas.ts'
import { andaresDoGit, comAMaquina, dono, type Registro } from './maquina.ts'
import { quemAvisar, recusaPelaPrioridade, specAtual } from './prioridade.ts'
import { gravarLinha } from './quadro.ts'

const SEM_CAMINHO = '# Tarefa\n\n## Testes\n'

async function passa(comando: Promise<Resultado>): Promise<Resultado> {
  const resultado = await comando
  expect(resultado.codigo, resultado.texto).toBe(0)
  return resultado
}

/** As duas specs, com `exemplo` aberta antes: é a atual. */
async function duasSpecs(linhasDeB = [1, 2, 3]) {
  const a = await andares([1, 2, 3])
  const b = await segundaSpec(a, linhasDeB)
  return { a, b }
}

/** A atual com a 2.0 na linha 1 e a 3.0 pronta: com uma correção na linha 2, sobra só a 3. */
async function comUmaLinhaLivre(a: Andares) {
  await passa(partida(a.spec, 1, '2'))
  await passa(partida(a.spec, 2, 'correcao:x'))
}

function commitar(a: Andares, raiz: string, arquivos: Record<string, string>) {
  for (const [arquivo, conteudo] of Object.entries(arquivos)) a.escrever(raiz, arquivo, conteudo)
  a.git(raiz, 'add', '-A')
  a.git(raiz, 'commit', '-q', '--allow-empty', '-m', 'Muda o plano')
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

const avisoDe = async (raiz: string, funcionalidade: string) => comAMaquina(raiz, {}, (maquina) => quemAvisar(raiz, maquina, funcionalidade))

const atualDe = async (raiz: string) => specAtual(await registroDe(raiz), andaresDoGit(raiz))

const ATUAL_COM_A_3 = 'RECUSADO: exemplo é a atual e tem a 3.0 pronta para esta linha.'

describe('a atual tem prioridade sobre a linha', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('sem tarefa pronta na atual, a seguinte leva a última linha (RF6.1)', async () => {
    const { a, b } = await duasSpecs()
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, '3'))
    await passa(partida(b.raiz, 3, '2'))
  })

  it('uma linha livre e uma tarefa pronta: recusada; duas livres e uma pronta: parte (RF6.2, parte D)', async () => {
    const { a, b } = await duasSpecs()
    await comUmaLinhaLivre(a)
    expect(await partida(b.raiz, 3, '2')).toEqual({ codigo: 1, texto: ATUAL_COM_A_3 })
    expect(lerQuadro(b.raiz)?.linhas.find((linha) => linha.numero === 3)?.tarefa).toBeNull()
    await passa(abandonar(a.spec, 2))
    await passa(partida(b.raiz, 3, '2'))
  })

  it('a pronta que se toca com o que a seguinte tem em curso não segura a linha (RF6.3)', async () => {
    const { a, b } = await duasSpecs()
    commitar(a, b.raiz, { 'tasks/prd-b/2_task.md': documento(2, 'apps/web/b.ts') })
    await passa(partida(a.spec, 1, '2'))
    await passa(segurar(a.spec, '3', 'para a b levar o arquivo antes'))
    await passa(partida(b.raiz, 2, '2'))
    await passa(soltar(a.spec, '3'))
    await passa(partida(b.raiz, 3, '3'))
  })

  it.each(['3', 'tudo'])('a tarefa segurada não segura a linha: `segurar %s` (RF6.4)', async (alvo) => {
    const { a, b } = await duasSpecs()
    await comUmaLinhaLivre(a)
    expect((await partida(b.raiz, 3, '2')).codigo).toBe(1)
    await passa(segurar(a.spec, alvo, 'parada do Joaquim'))
    await passa(partida(b.raiz, 3, '2'))
  })

  it('quando os itens 4 e 5 a negam, responde o 4, do que já está em curso', async () => {
    const { a, b } = await duasSpecs()
    commitar(a, b.raiz, { 'tasks/prd-b/2_task.md': documento(2, 'apps/web/a.ts') })
    await comUmaLinhaLivre(a)
    expect(await partida(b.raiz, 3, '2')).toEqual({ codigo: 1, texto: 'RECUSADO: a 2.0 não corre ao lado da 2.0 de exemplo: as duas preveem apps/web/a.ts.' })
  })

  it('sem linha livre e sem tarefa pronta na atual, a recusa não inventa tarefa', async () => {
    const { a, b } = await duasSpecs()
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, '3'))
    await passa(partida(b.raiz, 3, '2'))
    await passa(segurar(a.spec, 'tudo', 'parada'))
    expect(await comAMaquina(a.spec, {}, (maquina) => recusaPelaPrioridade(a.spec, maquina, 'b', null))).toBe('Nenhuma linha está livre.')
  })

  it('a correção da seguinte também não leva a linha de que a atual precisa (RF6.17)', async () => {
    const { a, b } = await duasSpecs()
    await comUmaLinhaLivre(a)
    expect(await partida(b.raiz, 3, 'correcao:fuso')).toEqual({ codigo: 1, texto: ATUAL_COM_A_3 })
    await passa(segurar(a.spec, '3', 'espera'))
    await passa(partida(b.raiz, 3, 'correcao:fuso'))
  })

  it('o `abrir` da seguinte na última linha, com tarefa pronta na atual, é recusado (RF6.20)', async () => {
    const { a, b } = await duasSpecs([])
    await comUmaLinhaLivre(a)
    const checkout = join(a.base, 'b3')
    a.git(b.raiz, 'worktree', 'add', '-q', '-b', 'spec/b--l3', checkout)
    expect(await abrir(b.raiz, 3, checkout, { instalar: false })).toEqual({ codigo: 1, texto: ATUAL_COM_A_3 })
    expect(lerQuadro(b.raiz)).toBeNull()
    await passa(segurar(a.spec, '3', 'espera'))
    await passa(abrir(b.raiz, 3, checkout, { instalar: false }))
  })

  it('o `abrir` recusado, pela prioridade ou pelo commit a mais na linha, não grava `construcaoDesde` (RF6.13)', async () => {
    const { a, b } = await duasSpecs([])
    await comUmaLinhaLivre(a)
    const checkout = join(a.base, 'b3')
    a.git(b.raiz, 'worktree', 'add', '-q', '-b', 'spec/b--l3', checkout)
    const antes = await registroDe(a.spec)
    expect((await abrir(b.raiz, 3, checkout, { instalar: false })).codigo).toBe(1)
    expect(await registroDe(a.spec)).toEqual(antes)
    await passa(segurar(a.spec, '3', 'espera'))
    // A linha e a spec andam cada uma para um lado: o `merge --ff-only` é a última recusa antes de gravar.
    commitar(a, checkout, { 'apps/api/x.ts': 'x\n' })
    commitar(a, b.raiz, { 'apps/api/y.ts': 'y\n' })
    expect((await abrir(b.raiz, 3, checkout, { instalar: false })).texto).toContain('tem commit que a spec/b não tem')
    expect(await registroDe(a.spec)).toEqual(antes)
    a.git(checkout, 'reset', '-q', '--hard', 'spec/b')
    await passa(abrir(b.raiz, 3, checkout, { instalar: false }))
    expect((await registroDe(a.spec)).specs.map(({ funcionalidade, construcaoDesde }) => [funcionalidade, construcaoDesde !== null])).toEqual([
      ['exemplo', true],
      ['b', true],
    ])
  })

  it('vale o plano commitado da atual: o `tasks.md` apagado no disco não libera a seguinte (RF6.25)', async () => {
    const { a, b } = await duasSpecs()
    await comUmaLinhaLivre(a)
    rmSync(join(a.spec, 'tasks/prd-exemplo/tasks.md'))
    expect(await partida(b.raiz, 3, '2')).toEqual({ codigo: 1, texto: ATUAL_COM_A_3 })
  })

  it('a tarefa em curso que o plano commitado não tem se toca com todas', async () => {
    const { a, b } = await duasSpecs()
    gravarLinha(a.spec, 'spec/exemplo', 1, (linha) => (linha === undefined ? null : { ...linha, tarefa: 9 }))
    expect((await partida(b.raiz, 3, '2')).texto).toBe(
      'RECUSADO: a 2.0 não corre ao lado da 9.0 de exemplo: a 9.0 de exemplo não declara caminho em "Arquivos previstos" (tasks/prd-exemplo/9_task.md).',
    )
    // O que a própria spec tem em curso não entra no item 4: quem o confere é a regra de dentro da spec.
    await passa(partida(a.spec, 2, '3'))
  })
})

describe('uma spec só parte como antes', { timeout: 120_000 }, () => {
  afterEach(limparAndares)

  const F7 = join(import.meta.dirname, '../../tasks/prd-chat-e-ferramentas-professor')

  it('com a lista da F7 em três linhas, as partidas são as de antes, também pela última linha com duas prontas (RF18.2)', async () => {
    const a = await andares([1, 2, 3])
    const plano = Object.fromEntries(
      readdirSync(F7)
        .filter((arquivo) => arquivo === 'tasks.md' || arquivo.endsWith('_task.md'))
        .map((arquivo) => [`tasks/prd-exemplo/${arquivo}`, readFileSync(join(F7, arquivo), 'utf8').replaceAll('- [x]', '- [ ]')]),
    )
    commitar(a, a.spec, plano)
    await passa(partida(a.spec, 1, 'correcao:um'))
    await passa(partida(a.spec, 2, 'correcao:dois'))
    await passa(partida(a.spec, 3, '1'))
    await passa(abandonar(a.spec, 1))
    await passa(abandonar(a.spec, 2))
    await passa(partida(a.spec, 2, '8'))
    await passa(abandonar(a.spec, 2))
    await passa(abandonar(a.spec, 3))
    let lista = plano['tasks/prd-exemplo/tasks.md'] ?? ''
    const concluir = (...tarefas: number[]) => {
      for (const tarefa of tarefas) lista = marcarTarefaFeita(lista, tarefa)
      commitar(a, a.spec, { 'tasks/prd-exemplo/tasks.md': lista })
    }
    concluir(1, 8)
    for (const rodada of [[2], [12], [3, 5], [13, 4], [14], [10], [6]]) {
      for (const [indice, tarefa] of rodada.entries()) await passa(partida(a.spec, indice + 1, String(tarefa)))
      for (const indice of rodada.keys()) await passa(abandonar(a.spec, indice + 1))
      concluir(...rodada)
    }
  })
})

describe('quem é a atual', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('a que abriu antes é a atual, mesmo que a outra parta antes, e continua sem o quadro (RF6.18)', async () => {
    const { a, b } = await duasSpecs()
    await passa(segurar(a.spec, 'tudo', 'ainda não'))
    await passa(partida(b.raiz, 3, '2'))
    await passa(soltar(a.spec, 'tudo'))
    expect(await partida(b.raiz, 2, '3')).toEqual({ codigo: 1, texto: 'RECUSADO: exemplo é a atual e tem a 2.0 pronta para esta linha.' })
    // Morrer entre o registro e o quadro: a data ficou, e o quadro não.
    rmSync(join(a.spec, '.processo/linhas.json'))
    expect(await atualDe(a.spec)).toBe('exemplo')
  })

  it('o `abrir` que morre ao gravar o quadro já deixou a data no registro (RF6.18)', async () => {
    const a = await andares([])
    const checkout = join(a.base, 'l1')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/exemplo--l1', checkout)
    // Uma pasta no lugar do provisório do quadro: a gravação dele falha.
    mkdirSync(join(a.spec, `.processo/linhas.json.${String(process.pid)}.tmp`), { recursive: true })
    await expect(abrir(a.spec, 1, checkout, { instalar: false })).rejects.toThrow('EISDIR')
    expect(lerQuadro(a.spec)).toBeNull()
    expect((await registroDe(a.spec)).specs.map(({ funcionalidade, construcaoDesde }) => [funcionalidade, construcaoDesde !== null])).toEqual([['exemplo', true]])
  })

  it('a data é a do primeiro `abrir`, e o dono registrado antes continua', async () => {
    const a = await andares([])
    await passa(dono(a.spec, 'exemplo', 'Orquestrador 2', { terminalId: 't1' }))
    for (const [numero, agora] of [[1, '2027-01-01T10:00:00.000Z'], [2, '2027-01-02T10:00:00.000Z']] as const) {
      const checkout = join(a.base, `l${String(numero)}`)
      a.git(a.spec, 'worktree', 'add', '-q', '-b', `spec/exemplo--l${String(numero)}`, checkout)
      await passa(abrir(a.spec, numero, checkout, { instalar: false, agora: new Date(agora) }))
    }
    expect((await registroDe(a.spec)).specs).toEqual([
      { funcionalidade: 'exemplo', orquestrador: 'Orquestrador 2', terminalId: 't1', arquiteto: null, construcaoDesde: '2027-01-01T10:00:00.000Z', pousada: false },
    ])
  })

  it('a spec com quadro e sem registro é a mais nova, qualquer que seja o nome (RF6.19)', async () => {
    const { a, b } = await duasSpecs()
    await mudarRegistro(a.spec, (registro) => (registro.specs = registro.specs.filter((spec) => spec.funcionalidade === 'exemplo')))
    expect(await atualDe(a.spec)).toBe('exemplo')
    await comUmaLinhaLivre(a)
    expect(await partida(b.raiz, 3, '2')).toEqual({ codigo: 1, texto: ATUAL_COM_A_3 })
  })

  it('a spec registrada sem andar nunca é a atual, nem a com andar que ainda não constrói (RF6.19)', async () => {
    const { a } = await duasSpecs()
    await mudarRegistro(a.spec, (registro) =>
      registro.specs.push({ funcionalidade: 'fantasma', orquestrador: 'Orquestrador', terminalId: null, arquiteto: null, construcaoDesde: '2020-01-01T00:00:00.000Z', pousada: false }),
    )
    expect(await atualDe(a.spec)).toBe('exemplo')
    // A branch que não é de spec não vira andar dela, ainda que o resto do nome seja o de uma registrada.
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'nota/fantasma', join(a.base, 'nota'))
    expect(await atualDe(a.spec)).toBe('exemplo')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/aaa', join(a.base, 'em-escrita'))
    await mudarRegistro(a.spec, (registro) => (registro.specs = []))
    // Sem registro nenhum, vale o nome, e a que está só em escrita (sem quadro) não entra na conta.
    expect(await atualDe(a.spec)).toBe('b')
  })

  it('dois quadros sem registro se desempatam pelo nome, em qualquer ordem de andares (parte A)', async () => {
    const { a } = await duasSpecs()
    const vazio = { specs: [], espera: [], pouso: null, validacao: null, decisoes: [], paradas: [] }
    const doGit = andaresDoGit(a.spec)
    expect(specAtual(vazio, doGit)).toBe('b')
    expect(specAtual(vazio, [...doGit].reverse())).toBe('b')
    expect(specAtual(vazio, [])).toBeNull()
  })

  it('a pousada deixa de ser a atual: `b` pousada não muda nada, `exemplo` pousada passa a vez (RF6.24)', async () => {
    const { a, b } = await duasSpecs()
    await comUmaLinhaLivre(a)
    const pousar = (funcionalidade: string, pousada: boolean) =>
      mudarRegistro(a.spec, (registro) => {
        for (const spec of registro.specs) if (spec.funcionalidade === funcionalidade) spec.pousada = pousada
      })
    await pousar('b', true)
    expect(await atualDe(a.spec)).toBe('exemplo')
    await pousar('b', false)
    await pousar('exemplo', true)
    expect(await atualDe(a.spec)).toBe('b')
    await passa(partida(b.raiz, 3, '2'))
  })
})

describe('tarefas que se tocam não correm juntas, de uma spec para a outra', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  const RECUSA = 'RECUSADO: a 3.0 não corre ao lado da 2.0 de exemplo: '

  it.each([
    ['o mesmo arquivo', documento(2, 'apps/web/a.ts'), documento(3, 'apps/web/a.ts'), 'as duas preveem apps/web/a.ts.'],
    ['a pasta que cobre o arquivo', documento(2, 'apps/web/'), documento(3, 'apps/web/x/y.ts'), 'as duas preveem apps/web/.'],
    [
      'dois troncos',
      documento(2, 'packages/shared/src/a.ts'),
      documento(3, 'apps/api/drizzle/0001.sql'),
      'as duas mexem em migration, schema ou contrato compartilhado (apps/api/drizzle/0001.sql e packages/shared/src/a.ts).',
    ],
    ['a da atual sem caminho', SEM_CAMINHO, documento(3, 'apps/api/b3.ts'), 'a 2.0 de exemplo não declara caminho em "Arquivos previstos" (tasks/prd-exemplo/2_task.md).'],
    ['a da seguinte sem caminho', documento(2, 'apps/web/a.ts'), SEM_CAMINHO, 'a 3.0 de b não declara caminho em "Arquivos previstos" (tasks/prd-b/3_task.md).'],
  ])('%s: recusada com a spec, a tarefa e o arquivo (RF7.1, parte D)', async (_, daAtual, daSeguinte, motivo) => {
    const { a, b } = await duasSpecs()
    commitar(a, a.spec, { 'tasks/prd-exemplo/2_task.md': daAtual })
    commitar(a, b.raiz, { 'tasks/prd-b/3_task.md': daSeguinte })
    await passa(segurar(a.spec, '3', 'fora deste caso'))
    await passa(partida(a.spec, 1, '2'))
    expect(await partida(b.raiz, 2, '3')).toEqual({ codigo: 1, texto: `${RECUSA}${motivo}` })
    // Sem nada da atual em curso nem pronto, a mesma tarefa parte.
    await passa(segurar(a.spec, 'tudo', 'parada'))
    await passa(abandonar(a.spec, 1))
    await passa(partida(b.raiz, 2, '3'))
  })

  it.each([
    ['o da atual', 'packages/shared/src/a.ts', 'apps/api/b3.ts'],
    ['o da seguinte', 'apps/web/a.ts', 'packages/shared/src/b.ts'],
  ])('o tronco de um lado só não se toca com nada: %s', async (_, daAtual, daSeguinte) => {
    const { a, b } = await duasSpecs()
    commitar(a, a.spec, { 'tasks/prd-exemplo/2_task.md': documento(2, daAtual) })
    commitar(a, b.raiz, { 'tasks/prd-b/3_task.md': documento(3, daSeguinte) })
    await passa(segurar(a.spec, '3', 'fora deste caso'))
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(b.raiz, 2, '3'))
  })

  it('a atual também é recusada quando se toca com o que a seguinte tem em curso (RF7.2)', async () => {
    const { a, b } = await duasSpecs()
    commitar(a, b.raiz, { 'tasks/prd-b/3_task.md': documento(3, 'apps/web/a.ts') })
    await passa(segurar(a.spec, '2', 'para a b levar o arquivo antes'))
    await passa(partida(b.raiz, 1, '3'))
    await passa(soltar(a.spec, '2'))
    expect(await partida(a.spec, 2, '2')).toEqual({ codigo: 1, texto: 'RECUSADO: a 2.0 não corre ao lado da 3.0 de b: as duas preveem apps/web/a.ts.' })
    await passa(partida(a.spec, 2, '3'))
  })

  it('o par que não se toca parte, sem autorização no `tasks.md` de ninguém (RF7.3)', async () => {
    const { a, b } = await duasSpecs()
    await passa(partida(a.spec, 1, '3'))
    await passa(partida(b.raiz, 2, '3'))
  })

  it('a que se toca com uma pronta da atual, ainda sem linha, é recusada, com linhas de sobra (RF7.4)', async () => {
    const { a, b } = await duasSpecs()
    commitar(a, b.raiz, { 'tasks/prd-b/3_task.md': documento(3, 'apps/web/a.ts') })
    expect(await partida(b.raiz, 1, '3')).toEqual({
      codigo: 1,
      texto: 'RECUSADO: a 3.0 não corre ao lado da 2.0 de exemplo, que é a atual e a tem pronta: as duas preveem apps/web/a.ts.',
    })
    await passa(partida(b.raiz, 1, '2'))
  })
})

describe('quem o encontro manda avisar', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  const AVISO_DA_ATUAL = 'Avise o Orquestrador: exemplo tem tarefa pronta para partir (3.0).'

  it('o dono da outra que tem o que partir, e nunca o próprio; a seguinte só quando a partida dela passaria', async () => {
    const { a } = await duasSpecs()
    await comUmaLinhaLivre(a)
    // Sem dono registrado, é o Orquestrador do térreo.
    expect(await avisoDe(a.spec, 'b')).toBe(AVISO_DA_ATUAL)
    await passa(dono(a.spec, 'exemplo', 'Orquestrador A'))
    await passa(dono(a.spec, 'b', 'Orquestrador 2'))
    expect(await avisoDe(a.spec, 'b')).toBe('Avise o Orquestrador A: exemplo tem tarefa pronta para partir (3.0).')
    expect(await avisoDe(a.spec, 'exemplo')).toBe('')
    await passa(abandonar(a.spec, 2))
    expect(await avisoDe(a.spec, 'exemplo')).toBe('Avise o Orquestrador 2: b tem tarefa pronta para partir (2.0, 3.0).')
    expect(await avisoDe(a.spec, 'b')).toBe('Avise o Orquestrador A: exemplo tem tarefa pronta para partir (3.0).')
  })

  it('sem tarefa pronta na outra, não cita ninguém, também com uma spec ainda sem `tasks.md`', async () => {
    const { a } = await duasSpecs()
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/em-escrita', join(a.base, 'em-escrita'))
    await passa(segurar(a.spec, 'tudo', 'parada'))
    expect(await avisoDe(a.spec, 'b')).toBe('')
  })

  it('o encontro que não consegue a trava da máquina solta a linha, avança a spec e diz que não viu a outra', async () => {
    const { a } = await duasSpecs()
    await passa(partida(a.spec, 1, '2'))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    const trava = await travaDaMaquinaNaMao(a.spec)
    const feito = await encontro(a.spec, 1, { push: false, comandoSobATrava: 'true', prazoDaMaquinaMs: 300 })
    await trava.soltar()
    expect(feito.codigo, feito.texto).toBe(0)
    expect(feito.texto).toContain('Não deu para ver se a outra spec tem tarefa pronta. RECUSADO: outro comando está com a máquina.')
    expect(lerQuadro(a.spec)?.linhas.find((linha) => linha.numero === 1)?.tarefa).toBeNull()
  })

  it('o aviso se calcula com a linha já solta: com as três ocupadas, o encontro da atual cita quem passa a caber', async () => {
    const { a, b } = await duasSpecs()
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, 'correcao:x'))
    await passa(segurar(a.spec, 'tudo', 'parada'))
    await passa(partida(b.raiz, 3, '2'))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    const feito = await encontro(a.spec, 1, { push: false, comandoSobATrava: 'true' })
    expect(feito.texto).toContain('Avise o Orquestrador: b tem tarefa pronta para partir (3.0).')
  })

  it('o quadro ilegível da outra não derruba o que o encontro já fez, nem o push que falhou', async () => {
    const { a, b } = await duasSpecs()
    await passa(partida(a.spec, 1, '2'))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    a.escrever(b.raiz, '.processo/linhas.json', '{')
    // Sem `origin`, o push falha: o código 3 e a frase dele têm de chegar a quem chamou.
    const feito = await encontro(a.spec, 1, { comandoSobATrava: 'true' })
    expect(feito.codigo, feito.texto).toBe(3)
    expect(feito.texto).toContain('O PUSH FALHOU')
    expect(feito.texto).toContain('\nNão deu para ver se a outra spec tem tarefa pronta. ')
    expect(lerQuadro(a.spec)?.linhas.find((linha) => linha.numero === 1)?.tarefa).toBeNull()
  })

  it('a pronta que se toca com o que quem avisa tem em curso não conta, e a que ela deixava de fora conta', async () => {
    const { a, b } = await duasSpecs()
    // A 3.0 e a 4.0 de `exemplo` não correm juntas entre si (o tasks.md não as autoriza), e a 3.0 vem antes na lista.
    const lista = marcarTarefaFeita(TASKS, 2)
    await passa(segurar(a.spec, 'tudo', 'para a b levar o arquivo antes'))
    commitar(a, b.raiz, { 'tasks/prd-b/2_task.md': documento(2, 'apps/web/b.ts') })
    await passa(partida(b.raiz, 1, '2'))
    await passa(soltar(a.spec, 'tudo'))
    commitar(a, a.spec, { 'tasks/prd-exemplo/tasks.md': lista })
    expect(await avisoDe(a.spec, 'b')).toBe('Avise o Orquestrador: exemplo tem tarefa pronta para partir (4.0).')
  })
})
