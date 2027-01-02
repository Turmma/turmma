// O que o pouso recusa e o que ele faz, comando a comando, contra um git de verdade e um `gh` de mentira (X9, tarefa 7.0;
// `cenarios.md`, partes A e B). As corridas e o que roda como processo estão em `pouso.int.test.ts`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { andaresDoPouso, limparAndares, segundaSpec } from './andares-de-teste.ts'
import { caminhoDoRegistro, decisao, dono, lerRegistro } from './maquina.ts'
import { gravarCarimbo } from './portao.ts'
import { conferir, executar, pegar, soltar, trazer, validar, validarFim } from './pouso.ts'
import { CAMINHO_DA_TRAVA, pegarTrava } from './quadro.ts'
import { SUITES_DO_PORTAO_COMPLETO } from './revisoes.ts'

afterEach(limparAndares)

type Montado = Awaited<ReturnType<typeof andaresDoPouso>>

const opcoes = (m: Montado) => ({ ambiente: m.gh.ambiente })
const registro = (m: Montado) => lerRegistro(caminhoDoRegistro(m.spec))

/** A spec pronta para pousar, e o que o `conferir` diz dela. */
async function pronta() {
  const m = await andaresDoPouso()
  m.pronta(m.spec, 'exemplo')
  return m
}

const carimbar = (raiz: string, inicio: Date) => gravarCarimbo(raiz, { inicio: inicio.toISOString(), suites: SUITES_DO_PORTAO_COMPLETO })
const daquiAUmaHora = () => new Date(Date.now() + 3_600_000)

/** O merge e o push feitos de outro clone: o `origin/develop` daqui não sabe deles até um `fetch`. */
function naDevelopDeOutroClone(m: Montado, branch?: string) {
  const clone = join(m.base, 'outro-clone')
  m.git(m.base, 'clone', '-q', '-b', 'develop', join(m.base, 'origem.git'), clone)
  m.git(clone, 'config', 'user.name', 'outro')
  m.git(clone, 'config', 'user.email', 'outro@exemplo.invalid')
  if (branch === undefined) m.commitar(clone, { 'docs/gabriel.md': 'x\n' }, 'Integra')
  else m.git(clone, 'merge', '-q', '--no-edit', `origin/${branch}`)
  m.git(clone, 'push', '-q', 'origin', 'develop')
}

/** Nem a referência do GitHub, nem como buscá-la. */
function semDevelopDoGithub(m: Montado) {
  m.git(m.spec, 'remote', 'set-url', 'origin', join(m.base, 'nao-existe.git'))
  m.git(m.spec, 'update-ref', '-d', 'refs/remotes/origin/develop')
}

describe('onde cada comando roda', () => {
  it.each(['spec/exemplo--l1', 'feature/x'])('trazer, conferir, validar e pegar recusam a branch %s, que não é de spec nem de correção', async (branch) => {
    const m = await andaresDoPouso()
    m.git(m.spec, 'switch', '-q', '-c', branch)
    for (const pedido of [trazer(m.spec, opcoes(m)), conferir(m.spec, opcoes(m)), validar(m.spec, opcoes(m)), pegar(m.spec, opcoes(m))]) {
      const resultado = await pedido
      expect(resultado.codigo).toBe(1)
      expect(resultado.texto).toContain(`e aqui é ${branch}.`)
    }
  })

  it('com o HEAD solto, diz que é um HEAD solto', async () => {
    const m = await andaresDoPouso()
    m.git(m.spec, 'switch', '-q', '--detach')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('e aqui é um HEAD solto.')
  })

  it('a correção avulsa não se valida', async () => {
    const m = await andaresDoPouso()
    const andar = m.avulsaPronta('um')
    expect((await validar(andar, opcoes(m))).texto).toContain('a correção avulsa não se valida')
    expect(registro(m)?.validacao ?? null).toBeNull()
  })

  it('comando desconhecido, `soltar` sem dona e bandeira que não existe pedem o uso', async () => {
    const m = await andaresDoPouso()
    for (const argumentos of [['pousar'], ['pousar', 'exemplo'], ['soltar'], ['conferir', '--agora']]) {
      const resultado = await executar(m.spec, argumentos, m.gh.ambiente)
      expect(resultado.codigo, argumentos.join(' ')).toBe(1)
      expect(resultado.texto).toContain('use `trazer`')
    }
  })

  it('a linha de comando chama o comando pedido, com o `--fim` e o `--pousou`', async () => {
    const m = await pronta()
    const rodar = async (...argumentos: string[]) => (await executar(m.spec, argumentos, m.gh.ambiente)).texto
    expect(await rodar('trazer')).toContain('nada a trazer')
    expect(await rodar('conferir')).toContain('pode pousar')
    expect(await rodar('validar')).toContain('O Validador é de exemplo')
    expect(await rodar('validar', '--fim', 'exemplo')).toContain('devolveu o Validador')
    expect(await rodar('pegar')).toContain('A vez do pouso é de exemplo')
    expect(await rodar('soltar', 'exemplo', '--pousou')).toContain('não está na develop do GitHub')
    expect(await rodar('soltar', 'exemplo')).toContain('sem pousar')
  })
})

describe('trazer', () => {
  it('traz com o último commit da develop só de documento, sobre código verde (RF10.9)', async () => {
    const m = await andaresDoPouso()
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    const documento = m.naDevelop({ 'docs/novo.md': '# x\n' }, { estado: null })
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(m.ponta(m.spec)).toBe(documento)
    expect((await trazer(m.spec, opcoes(m))).texto).toContain('nada a trazer')
  })

  it('a develop local só com documento e a do GitHub com código novo: entram as duas', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const e = 1\n' })
    const doGithub = m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    m.git(m.terreo, 'reset', '--hard', '-q', 'HEAD~1')
    const local = m.commitar(m.terreo, { 'docs/retro.md': '# retro\n' }, 'Retro')
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(resultado.texto).toContain('Entrou em spec/exemplo: develop e origin/develop.')
    for (const sha of [doGithub, local]) expect(m.git(m.spec, 'merge-base', sha, 'HEAD')).toBe(sha)
  })

  it('a develop local à frente da do GitHub só com documento: entra a local', async () => {
    const m = await andaresDoPouso()
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    const local = m.naDevelop({ 'docs/retro.md': '# retro\n' }, { push: false, estado: null })
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.texto).toContain('Entrou em spec/exemplo: develop.')
    expect(m.ponta(m.spec)).toBe(local)
  })

  it('a develop local que juntou a do GitHub à mão, sem código próprio, entra', async () => {
    const m = await andaresDoPouso()
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    m.git(m.terreo, 'reset', '--hard', '-q', 'HEAD~1')
    m.commitar(m.terreo, { 'docs/retro.md': '# retro\n' }, 'Retro')
    m.git(m.terreo, 'merge', '-q', '--no-edit', 'origin/develop')
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(m.ponta(m.spec)).toBe(m.ponta(m.terreo))
  })

  it('a develop do GitHub à frente da local: entra a do GitHub', async () => {
    const m = await andaresDoPouso()
    m.naDevelop({ 'apps/api/antes.ts': 'export const a = 1\n' })
    const doGithub = m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    m.git(m.terreo, 'reset', '--hard', '-q', 'HEAD~1')
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.texto).toContain('Entrou em spec/exemplo: origin/develop.')
    expect(m.ponta(m.spec)).toBe(doGithub)
  })

  it('recusa a develop local com código que não foi para o GitHub, e a spec não anda', async () => {
    const m = await andaresDoPouso()
    const antes = m.ponta(m.spec)
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' }, { push: false, estado: null })
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.codigo).toBe(1)
    expect(resultado.texto).toContain('não foi para o GitHub')
    expect(m.ponta(m.spec)).toBe(antes)
  })

  it('sem o GitHub, traz e avisa que a esteira não foi conferida (RF10.2)', async () => {
    const m = await andaresDoPouso()
    const novo = m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' }, { estado: null })
    m.gh.cair()
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(resultado.texto).toContain('a esteira da develop não foi conferida')
    expect(m.ponta(m.spec)).toBe(novo)
  })

  it('sem o GitHub, a develop local com código não enviado entra com o aviso', async () => {
    const m = await andaresDoPouso()
    const local = m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' }, { push: false, estado: null })
    m.gh.cair()
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(m.ponta(m.spec)).toBe(local)
  })

  it('sem a develop do GitHub conhecida, o trazer olha só a local', async () => {
    const m = await andaresDoPouso()
    semDevelopDoGithub(m)
    expect((await trazer(m.spec, opcoes(m))).texto).toContain('nada a trazer')
  })

  it('a correção avulsa traz sem esperar a trava de quadro nenhum', async () => {
    const m = await andaresDoPouso()
    const andar = m.avulsaPronta('um')
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    const trava = await pegarTrava(join(andar, CAMINHO_DA_TRAVA), 1_000)
    if (typeof trava === 'string') throw new Error(trava)
    const resultado = await trazer(andar, { ...opcoes(m), prazoDaTravaMs: 100 })
    await trava.soltar()
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('o trazer busca a develop do GitHub antes de olhar', async () => {
    const m = await andaresDoPouso()
    naDevelopDeOutroClone(m)
    expect((await trazer(m.spec, opcoes(m))).texto).toContain('Entrou em spec/exemplo: origin/develop.')
  })

  it('sem buscar a develop do GitHub, avisa e segue com a que está aqui', async () => {
    const m = await andaresDoPouso()
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    m.git(m.spec, 'remote', 'set-url', 'origin', join(m.base, 'nao-existe.git'))
    const resultado = await trazer(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(resultado.texto).toContain('não consegui buscar a develop')
  })
})

describe('conferir', () => {
  it('o `gh` que não responde no prazo conta como sem GitHub', async () => {
    const m = await pronta()
    const [chegou, sinal] = [join(m.base, 'gh.chegou'), join(m.base, 'gh.sinal')]
    // O `gh` parado desiste em 1,5 s e responde verde: sem o prazo, a spec passaria.
    const ambiente = { ...m.gh.ambiente, GH_DE_TESTE_CHEGOU: chegou, GH_DE_TESTE_SINAL: sinal, GH_DE_TESTE_VOLTAS: '75' }
    const resultado = conferir(m.spec, { ambiente, prazoDoGhMs: 300 })
    expect(resultado.texto).toContain('o GitHub não respondeu')
  })

  it('a spec pronta pode pousar', async () => {
    const m = await pronta()
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(resultado.texto).toContain('spec/exemplo pode pousar')
  })

  it('recusa quando a develop local andou (RF10.1)', async () => {
    const m = await pronta()
    m.naDevelop({ 'docs/a.md': 'a\n' }, { push: false, estado: null })
    expect(conferir(m.spec, opcoes(m)).texto).toContain('a develop não está no HEAD')
  })

  it('recusa quando só a develop do GitHub andou (RF10.1)', async () => {
    const m = await pronta()
    m.naDevelop({ 'docs/a.md': 'a\n' }, { estado: null })
    m.git(m.terreo, 'reset', '--hard', '-q', 'HEAD~1')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('a origin/develop não está no HEAD')
  })

  it('sem a develop do GitHub conhecida, o conferir olha só a local', async () => {
    const m = await pronta()
    semDevelopDoGithub(m)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('o conferir busca a develop do GitHub antes de olhar', async () => {
    const m = await pronta()
    naDevelopDeOutroClone(m)
    expect(conferir(m.spec, opcoes(m)).texto).toContain('a origin/develop não está no HEAD')
  })

  it('sem buscar a develop do GitHub, o conferir e o validar respondem com o aviso', async () => {
    const m = await pronta()
    m.git(m.spec, 'remote', 'set-url', 'origin', join(m.base, 'nao-existe.git'))
    for (const resultado of [conferir(m.spec, opcoes(m)), await validar(m.spec, opcoes(m))]) {
      expect(resultado.codigo, resultado.texto).toBe(0)
      expect(resultado.texto).toContain('\nAVISO: não consegui buscar a develop do GitHub; vale a que já está aqui.')
    }
  })

  it('o código que a spec renomeou para documento continua pedindo esteira', async () => {
    const m = await pronta()
    m.git(m.spec, 'mv', 'apps/web/exemplo.ts', 'docs/exemplo.md')
    m.git(m.spec, 'commit', '-q', '-m', 'Muda de lugar')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('está sem execução no último commit com código')
  })

  it('o merge só de documento sobre o código verde vale, mesmo com código mais novo na develop', async () => {
    const m = await pronta()
    const codigo = { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' }
    // Depois do verde da spec: o log por data, sem o primeiro pai, passaria por este commit antes do dela.
    vi.stubEnv('GIT_COMMITTER_DATE', daquiAUmaHora().toISOString())
    m.naDevelop(codigo)
    vi.unstubAllEnvs()
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('sem a branch develop, recusa', async () => {
    const m = await pronta()
    m.git(m.terreo, 'switch', '-q', '--detach')
    m.git(m.spec, 'branch', '-q', '-D', 'develop')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('não há a branch develop')
  })

  it.each([
    ['vermelha', 'vermelha'],
    ['rodando', 'rodando'],
    [null, 'sem execução'],
  ] as const)('recusa a esteira %s no último commit com código (RF10.1)', async (estado, dito) => {
    const m = await pronta()
    const codigo = m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 2\n' })
    if (estado !== null) m.esteira(m.spec, estado)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo).toBe(1)
    expect(resultado.texto).toContain(`a esteira da spec/exemplo está ${dito} no último commit com código (${codigo.slice(0, 7)})`)
  })

  it('recusa a spec sem validação (RF10.1)', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' })
    m.esteira(m.spec)
    expect(conferir(m.spec, opcoes(m)).texto).toContain('exemplo não tem validação aprovada')
  })

  it.each([
    ['REPROVADA**', 1],
    ['APROVADA COM RESSALVAS**', 1],
    ['APROVADA COM RESSALVAS** — ressalvas aceitas por Joaquim em 02/01/2027', 0],
  ])('o veredito "%s" sai com %i', async (veredito, codigo) => {
    const m = await pronta()
    m.validada(m.spec, 'exemplo', veredito)
    m.esteira(m.spec)
    expect(conferir(m.spec, opcoes(m)).codigo).toBe(codigo)
  })

  it.each(['sem a linha', '**Commit validado:** `0000000`'])('recusa o validacao.md cujo commit validado não se acha (%s)', async (linha) => {
    const m = await pronta()
    m.commitar(m.spec, { 'tasks/prd-exemplo/validacao.md': `${linha}\n**Veredito: APROVADA**\n` }, 'Valida')
    m.esteira(m.spec)
    expect(conferir(m.spec, opcoes(m)).texto).toContain('não diz um "Commit validado" que exista aqui')
  })

  it('o commit validado é o da rodada da funcionalidade, não o da rodada de uma tarefa no topo', async () => {
    const m = await pronta()
    const funcionalidade = readFileSync(join(m.spec, 'tasks/prd-exemplo/validacao.md'), 'utf8').replace('# Validação', '## Rodada 1')
    const daTarefa = '## Rodada 2\n\n**Escopo:** tarefa 2.0\n**Commit validado:** `0000000`\n**Veredito: APROVADA**\n'
    m.commitar(m.spec, { 'tasks/prd-exemplo/validacao.md': `${daTarefa}\n${funcionalidade}` }, 'Valida a tarefa')
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('recusa a D repetida com outro título, e aceita a mesma linha duas vezes (RF9.17)', async () => {
    const m = await pronta()
    const decisoes = (segunda: string) => {
      m.commitar(m.spec, { 'docs/decisoes.md': `**D92 — Um título.**\n\ntexto\n\n**D93 — Outra.**\n\n${segunda}\n` }, 'Decide')
      m.esteira(m.spec)
      return conferir(m.spec, opcoes(m))
    }
    expect(decisoes('**D92 — Um título.**').codigo).toBe(0)
    const recusada = decisoes('**D92 — Outro título.**')
    expect(recusada.codigo).toBe(1)
    expect(recusada.texto).toContain('a D92 aparece duas vezes')
  })

  it('recusa a faixa de migration cruzada com a de outra spec, e a reserva ilegível', async () => {
    const m = await pronta()
    const outra = await segundaSpec(m)
    const reservar = (raiz: string, funcionalidade: string, faixa: string) =>
      m.commitar(raiz, { [`tasks/prd-${funcionalidade}/tasks.md`]: `**Migrations reservadas:** ${faixa}\n` }, 'Reserva')
    reservar(m.spec, 'exemplo', '0083 a 0085')
    reservar(outra.raiz, 'b', '0090')
    m.esteira(m.spec)
    expect(conferir(m.spec, opcoes(m)).codigo).toBe(0)
    reservar(outra.raiz, 'b', '0085 a 0087')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('faixa de migration cruzada')
    reservar(outra.raiz, 'b', 'do 85 em diante')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('reserva de migrations ilegível')
  })

  it('a correção avulsa recusa a D repetida, a faixa cruzada e a develop que andou, como a spec', async () => {
    const m = await andaresDoPouso()
    const outra = await segundaSpec(m)
    const andar = m.avulsaPronta('um')
    const reservar = (raiz: string, funcionalidade: string, faixa: string) =>
      m.commitar(raiz, { [`tasks/prd-${funcionalidade}/tasks.md`]: `**Migrations reservadas:** ${faixa}\n` }, 'Reserva')
    m.commitar(andar, { 'docs/decisoes.md': '**D92 — Um título.**\n\n**D92 — Outro título.**\n' }, 'Decide')
    expect(conferir(andar, opcoes(m)).texto).toContain('a D92 aparece duas vezes')
    m.commitar(andar, { 'docs/decisoes.md': '**D92 — Um título.**\n' }, 'Conserta a decisão')
    expect(conferir(andar, opcoes(m)).codigo).toBe(0)
    reservar(m.spec, 'exemplo', '0083 a 0085')
    reservar(outra.raiz, 'b', '0085')
    expect(conferir(andar, opcoes(m)).texto).toContain('faixa de migration cruzada')
    reservar(outra.raiz, 'b', '0086')
    expect(conferir(andar, opcoes(m)).codigo).toBe(0)
    m.naDevelop({ 'docs/a.md': 'a\n' }, { estado: null })
    expect(conferir(andar, opcoes(m)).texto).toContain('não está no HEAD')
  })

  it('sem o GitHub, pede o portão completo começado depois do último código (RF10.2)', async () => {
    const m = await pronta()
    m.gh.cair()
    const semCarimbo = conferir(m.spec, opcoes(m))
    expect(semCarimbo.codigo).toBe(1)
    expect(semCarimbo.texto).toContain('o portão completo local não vale')
    carimbar(m.spec, new Date('2020-01-01T00:00:00Z'))
    expect(conferir(m.spec, opcoes(m)).codigo).toBe(1)
    carimbar(m.spec, daquiAUmaHora())
    const comCarimbo = conferir(m.spec, opcoes(m))
    expect(comCarimbo.codigo, comCarimbo.texto).toBe(0)
  })

  it('o portão da tarefa não vale pelo completo', async () => {
    const m = await pronta()
    m.gh.cair()
    gravarCarimbo(m.spec, { inicio: daquiAUmaHora().toISOString(), suites: ['typecheck', 'lint', 'test'] })
    expect(conferir(m.spec, opcoes(m)).codigo).toBe(1)
  })

  it('sem o GitHub, o portão vale com documento commitado depois dele, e não com código alterado depois dele', async () => {
    const m = await andaresDoPouso()
    const haHoras = (horas: number) => new Date(Date.now() - horas * 3_600_000)
    vi.stubEnv('GIT_COMMITTER_DATE', haHoras(2).toISOString())
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' })
    vi.unstubAllEnvs()
    m.validada(m.spec, 'exemplo')
    m.gh.cair()
    carimbar(m.spec, haHoras(1))
    const comDocumento = conferir(m.spec, opcoes(m))
    expect(comDocumento.codigo, comDocumento.texto).toBe(0)
    writeFileSync(join(m.spec, 'apps/web/exemplo.ts'), 'export const exemplo = 3\n')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('o portão completo local não vale')
  })

  /** A spec validada, e a `develop` que anda depois, já trazida e com a soma verde. */
  async function trazidaDepoisDaValidacao(arquivo: string) {
    const m = await pronta()
    m.naDevelop({ [arquivo]: 'novo\n' })
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.esteira(m.spec)
    return m
  }

  it('manda validar de novo quando a develop trouxe código em arquivo da spec (RF10.13)', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/comum.ts': 'export const comum = 1\nexport const dela = 1\n' })
    m.validada(m.spec, 'exemplo')
    m.naDevelop({ 'apps/web/comum.ts': 'export const outro = 1\nexport const comum = 1\n' })
    await trazer(m.spec, opcoes(m))
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo).toBe(1)
    expect(resultado.texto).toContain('(apps/web/comum.ts): valide de novo')
  })

  it.each(['apps/api/alheio.ts', 'tasks/prd-exemplo/estado.md'])('não manda validar de novo quando veio só %s (RF10.13)', async (arquivo) => {
    const m = await trazidaDepoisDaValidacao(arquivo)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  const grande = (primeira: string, ultima: string) => [primeira, ...Array.from({ length: 20 }, (_, n) => `export const c${String(n)} = ${String(n)}`), ultima, ''].join('\n')

  /** A spec com um arquivo que já estava na `develop`, mudado por ela, ainda sem validação. */
  async function comArquivoDaDevelop() {
    const m = await andaresDoPouso()
    m.naDevelop({ 'apps/web/grande.ts': grande('// um', '// fim') })
    m.git(m.spec, 'merge', '-q', '--ff-only', 'develop')
    m.commitar(m.spec, { 'apps/web/grande.ts': grande('// da spec', '// fim') })
    return m
  }

  /** A `develop` renomeia o arquivo da spec, que o traz e só então é validada: o código dela vive no nome novo. */
  async function renomeadaAntesDaValidacao() {
    const m = await comArquivoDaDevelop()
    m.git(m.terreo, 'mv', 'apps/web/grande.ts', 'apps/web/renomeado.ts')
    m.naDevelop({})
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.validada(m.spec, 'exemplo')
    return m
  }

  it('manda validar de novo quando a develop renomeou e alterou um arquivo da spec', async () => {
    const m = await comArquivoDaDevelop()
    m.validada(m.spec, 'exemplo')
    m.git(m.terreo, 'mv', 'apps/web/grande.ts', 'apps/web/renomeado.ts')
    m.naDevelop({ 'apps/web/renomeado.ts': grande('// um', '// da develop') })
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(1)
    // O nome antigo vem dos commits da spec; o novo, do que ela tem no HEAD.
    expect(resultado.texto).toContain('(apps/web/grande.ts, apps/web/renomeado.ts): valide de novo')
  })

  it('manda validar de novo quando a develop altera, depois da validação, o arquivo da spec que renomeou antes', async () => {
    const m = await renomeadaAntesDaValidacao()
    m.naDevelop({ 'apps/web/renomeado.ts': grande('// um', '// da develop') })
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(1)
    expect(resultado.texto).toContain('(apps/web/renomeado.ts): valide de novo')
  })

  it('com o arquivo da spec renomeado antes da validação, o alheio que só uma das develop tem não pede outra', async () => {
    const m = await renomeadaAntesDaValidacao()
    m.naDevelop({ 'apps/api/alheio.ts': 'export const a = 1\n' })
    // A local fica sem o arquivo alheio e com um documento que a do GitHub não tem: nenhuma contém a outra.
    m.git(m.terreo, 'reset', '--hard', '-q', 'HEAD~1')
    m.commitar(m.terreo, { 'docs/retro.md': '# retro\n' }, 'Retro')
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('manda validar de novo quando a resolução à mão fica com o arquivo da develop que a spec só tinha renomeado', async () => {
    const m = await andaresDoPouso()
    m.git(m.spec, 'mv', 'apps/web/comum.ts', 'apps/web/exemplo.ts')
    m.commitar(m.spec, {})
    m.validada(m.spec, 'exemplo')
    m.naDevelop({ 'apps/web/comum.ts': 'export const comum = 2\n' })
    m.git(m.spec, 'merge', '-q', '--no-commit', '-s', 'ours', 'develop')
    m.git(m.spec, 'checkout', 'develop', '--', 'apps/web/comum.ts')
    m.git(m.spec, 'commit', '-q', '-m', 'Traz a develop')
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(1)
    expect(resultado.texto).toContain('(apps/web/comum.ts): valide de novo')
  })

  it('manda validar de novo pelo código que só a develop do GitHub tem', async () => {
    const m = await comArquivoDaDevelop()
    m.validada(m.spec, 'exemplo')
    m.naDevelop({ 'apps/web/grande.ts': grande('// um', '// da develop') })
    m.git(m.terreo, 'reset', '--hard', '-q', 'HEAD~1')
    m.commitar(m.terreo, { 'docs/retro.md': '# retro\n' }, 'Retro')
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.esteira(m.spec)
    expect(conferir(m.spec, opcoes(m)).texto).toContain('(apps/web/grande.ts): valide de novo')
  })

  it('sem o GitHub, manda validar de novo pelo código que só a develop local tem', async () => {
    const m = await comArquivoDaDevelop()
    m.validada(m.spec, 'exemplo')
    m.naDevelop({ 'apps/web/grande.ts': grande('// um', '// da develop') }, { push: false, estado: null })
    m.gh.cair()
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    carimbar(m.spec, daquiAUmaHora())
    expect(conferir(m.spec, opcoes(m)).texto).toContain('(apps/web/grande.ts): valide de novo')
  })

  it('o documento que a spec também mudou não pede validação nova', async () => {
    const m = await andaresDoPouso()
    const mapa = (linha: string) => `# LGPD\n\n| Dado | Retenção |\n|---|---|\n| nome | 1 ano |\n${linha}`
    m.commitar(m.spec, { 'docs/lgpd.md': mapa('| turma | 2 anos |\n') })
    m.validada(m.spec, 'exemplo')
    m.naDevelop({ 'docs/lgpd.md': mapa('| matrícula | 5 anos |\n') })
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('o código que veio antes da validação não pede outra', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/comum.ts': 'export const comum = 1\nexport const dela = 1\n' })
    m.naDevelop({ 'apps/web/comum.ts': 'export const outro = 1\nexport const comum = 1\n' })
    await trazer(m.spec, opcoes(m))
    m.validada(m.spec, 'exemplo')
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('b pousa primeiro: a é recusada até trazer a develop (RF10.14)', async () => {
    const m = await pronta()
    const outra = await segundaSpec(m)
    m.git(outra.raiz, 'reset', '--hard', '-q', 'develop')
    m.pronta(outra.raiz, 'b')
    m.pousar('spec/b')
    expect(conferir(m.spec, opcoes(m)).texto).toContain('não está no HEAD')
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    m.esteira(m.spec)
    const resultado = conferir(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })
})

describe('validar', () => {
  it('recusa sem a develop no HEAD, e não toma a vez (RF10.3)', async () => {
    const m = await andaresDoPouso()
    m.naDevelop({ 'docs/a.md': 'a\n' }, { estado: null })
    const resultado = await validar(m.spec, opcoes(m))
    expect(resultado.texto).toContain('não está no HEAD')
    expect(registro(m)?.validacao ?? null).toBeNull()
  })

  it('a spec que não recebeu código da develop parte sem esperar a esteira (RF10.11)', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' })
    m.esteira(m.spec, 'rodando')
    const resultado = await validar(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(registro(m)?.validacao).toMatchObject({ dona: 'exemplo', commit: m.ponta(m.spec) })
  })

  /** A spec com código dela e o que a `develop` trouxe por merge. */
  async function recebeu(arquivo: string, estado: 'verde' | 'rodando' = 'verde') {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' })
    // O código da spec já estava verde antes do merge: só o verde sobre a soma conta.
    m.esteira(m.spec, estado)
    m.naDevelop({ [arquivo]: 'novo\n' })
    expect((await trazer(m.spec, opcoes(m))).codigo).toBe(0)
    return m
  }

  it('a spec que recebeu código da develop espera a esteira verde sobre a soma (RF10.10)', async () => {
    const m = await recebeu('apps/api/novo.ts')
    m.esteira(m.spec, 'rodando')
    const correndo = await validar(m.spec, opcoes(m))
    expect(correndo.codigo).toBe(1)
    expect(correndo.texto).toContain('A spec recebeu código da develop')
    expect(registro(m)?.validacao ?? null).toBeNull()
    m.esteira(m.spec)
    expect((await validar(m.spec, opcoes(m))).codigo).toBe(0)
  })

  it('a spec que recebeu só documento parte sem a esteira', async () => {
    const m = await recebeu('docs/novo.md', 'rodando')
    expect((await validar(m.spec, opcoes(m))).codigo).toBe(0)
  })

  it('o código trazido antes de um encontro de linha continua contando', async () => {
    const m = await andaresDoPouso()
    m.git(m.spec, 'switch', '-q', '-c', 'spec/exemplo--l1')
    m.commitar(m.spec, { 'apps/web/linha.ts': 'export const linha = 1\n' })
    m.git(m.spec, 'switch', '-q', 'spec/exemplo')
    m.commitar(m.spec, { 'docs/x.md': 'x\n' }, 'Anota')
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    await trazer(m.spec, opcoes(m))
    m.git(m.spec, 'switch', '-q', 'spec/exemplo--l1')
    m.git(m.spec, 'merge', '-q', '--no-edit', 'spec/exemplo')
    m.git(m.spec, 'switch', '-q', 'spec/exemplo')
    m.git(m.spec, 'merge', '-q', '--ff-only', 'spec/exemplo--l1')
    expect((await validar(m.spec, opcoes(m))).texto).toContain('A spec recebeu código da develop')
  })

  it('o validar busca a develop do GitHub antes de olhar', async () => {
    const m = await andaresDoPouso()
    naDevelopDeOutroClone(m)
    expect((await validar(m.spec, opcoes(m))).texto).toContain('a origin/develop não está no HEAD')
  })

  it('o merge de uma linha não é código recebido da develop', async () => {
    const m = await andaresDoPouso()
    m.git(m.spec, 'switch', '-q', '-c', 'spec/exemplo--l1')
    m.commitar(m.spec, { 'apps/web/linha.ts': 'export const linha = 1\n' })
    m.git(m.spec, 'switch', '-q', 'spec/exemplo')
    m.commitar(m.spec, { 'docs/x.md': 'x\n' }, 'Anota')
    m.git(m.spec, 'merge', '-q', '--no-edit', 'spec/exemplo--l1')
    const resultado = await validar(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('a vez da outra recusa desde quando, e só o `--fim` da dona a libera (RF10.12)', async () => {
    const m = await andaresDoPouso()
    const outra = await segundaSpec(m)
    expect((await validar(m.spec, opcoes(m))).codigo).toBe(0)
    const desde = registro(m)?.validacao?.desde ?? ''
    const recusada = await validar(outra.raiz, opcoes(m))
    expect(recusada.texto).toBe(`RECUSADO: o Validador está com exemplo desde ${desde}.`)
    expect((await validarFim(m.spec, 'b')).texto).toContain('o Validador não está com b')
    expect(registro(m)?.validacao?.dona).toBe('exemplo')
    expect((await validar(m.spec, opcoes(m))).codigo).toBe(0)
    expect(registro(m)?.validacao?.desde).toBe(desde)
    expect((await validarFim(outra.raiz, 'exemplo')).codigo).toBe(0)
    expect((await validar(outra.raiz, opcoes(m))).codigo).toBe(0)
  })
})

describe('pegar e soltar', () => {
  it('pegar grava o commit, e pedido de novo pela mesma dona confere e regrava', async () => {
    const m = await pronta()
    expect((await pegar(m.spec, opcoes(m))).codigo).toBe(0)
    const { desde, commit } = registro(m)?.pouso ?? { desde: '', commit: '' }
    expect(commit).toBe(m.ponta(m.spec))
    const novo = m.commitar(m.spec, { 'docs/x.md': 'x\n' }, 'Anota')
    expect((await pegar(m.spec, opcoes(m))).codigo).toBe(0)
    expect(registro(m)?.pouso).toEqual({ dona: 'exemplo', desde, commit: novo })
  })

  it('pedido de novo, o que a primeira conferência recusa não tira a vez que a dona já tinha', async () => {
    const m = await pronta()
    expect((await pegar(m.spec, opcoes(m))).codigo).toBe(0)
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 2\n' })
    expect((await pegar(m.spec, opcoes(m))).codigo).toBe(1)
    expect(registro(m)?.pouso?.dona).toBe('exemplo')
  })

  it('o `--pousou` busca a develop do GitHub antes de conferir o commit', async () => {
    const m = await pronta()
    await pegar(m.spec, opcoes(m))
    m.git(m.spec, 'push', '-q', 'origin', 'spec/exemplo')
    naDevelopDeOutroClone(m, 'spec/exemplo')
    const resultado = await soltar(m.spec, 'exemplo', { pousou: true })
    expect(resultado.codigo, resultado.texto).toBe(0)
  })

  it('o que o `conferir` recusa não toma a vez', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' })
    m.esteira(m.spec)
    const resultado = await pegar(m.spec, opcoes(m))
    expect(resultado.texto).toContain('não tem validação aprovada')
    expect(registro(m)?.pouso ?? null).toBeNull()
  })

  it('a vez da spec recusa a avulsa, a da avulsa recusa a spec, e a correção não pede validação (RF10.4)', async () => {
    const m = await pronta()
    const andar = m.avulsaPronta('um')
    expect((await pegar(m.spec, opcoes(m))).codigo).toBe(0)
    const avulsa = await pegar(andar, opcoes(m))
    expect(avulsa.codigo).toBe(1)
    expect(avulsa.texto).toContain('a vez do pouso é de exemplo, desde')
    expect((await soltar(m.spec, 'exemplo')).codigo).toBe(0)
    const livre = await pegar(andar, opcoes(m))
    expect(livre.codigo, livre.texto).toBe(0)
    expect(registro(m)?.pouso?.dona).toBe('um')
    const spec = await pegar(m.spec, opcoes(m))
    expect(spec.codigo).toBe(1)
    expect(spec.texto).toContain('a vez do pouso é de um, desde')
  })

  it('com a vez da outra, o motivo é a vez, mesmo que o `conferir` também recusasse', async () => {
    const m = await pronta()
    const outra = await segundaSpec(m)
    expect((await pegar(m.spec, opcoes(m))).codigo).toBe(0)
    expect((await pegar(outra.raiz, opcoes(m))).texto).toContain('a vez do pouso é de exemplo')
  })

  it('com o registro da máquina ilegível, o pegar recusa e não grava nada', async () => {
    const m = await pronta()
    const caminho = caminhoDoRegistro(m.spec)
    mkdirSync(join(caminho, '..'), { recursive: true })
    writeFileSync(caminho, '{')
    const resultado = await pegar(m.spec, opcoes(m))
    expect(resultado.codigo, resultado.texto).toBe(1)
    expect(resultado.texto).toContain('não se lê. Conserte o arquivo')
    expect(readFileSync(caminho, 'utf8')).toBe('{')
  })

  it('só a dona solta a vez', async () => {
    const m = await pronta()
    await pegar(m.spec, opcoes(m))
    expect((await soltar(m.spec, 'b')).texto).toBe('RECUSADO: a vez do pouso não é de b.')
    expect(registro(m)?.pouso?.dona).toBe('exemplo')
  })

  it('sem `--pousou` a spec não fica pousada; com ele, e o commit na develop, fica (RF6.24)', async () => {
    const m = await pronta()
    await dono(m.spec, 'exemplo', 'Orquestrador')
    const pousada = () => registro(m)?.specs.find((spec) => spec.funcionalidade === 'exemplo')?.pousada
    await pegar(m.spec, opcoes(m))
    expect((await soltar(m.spec, 'exemplo')).codigo).toBe(0)
    expect([pousada(), registro(m)?.pouso]).toEqual([false, null])
    await pegar(m.spec, opcoes(m))
    const antes = await soltar(m.spec, 'exemplo', { pousou: true })
    expect(antes.texto).toContain('não está na develop do GitHub')
    expect([pousada(), registro(m)?.pouso?.dona]).toEqual([false, 'exemplo'])
    m.pousar('spec/exemplo')
    const depois = await soltar(m.spec, 'exemplo', { pousou: true })
    expect(depois.codigo, depois.texto).toBe(0)
    expect(depois.texto).toBe('exemplo pousou, e a vez está livre.')
    expect([pousada(), registro(m)?.pouso]).toEqual([true, null])
  })

  it('o commit que só está na develop local não conta como pousado', async () => {
    const m = await pronta()
    await pegar(m.spec, opcoes(m))
    m.git(m.terreo, 'merge', '-q', '--no-edit', 'spec/exemplo')
    expect((await soltar(m.spec, 'exemplo', { pousou: true })).codigo).toBe(1)
  })

  it('a vez sem commit gravado (o `pegar` que morreu no meio) não se solta como pousada', async () => {
    const m = await pronta()
    await pegar(m.spec, opcoes(m))
    const caminho = caminhoDoRegistro(m.spec)
    const dado = JSON.parse(readFileSync(caminho, 'utf8')) as { pouso: { commit: string | null } }
    dado.pouso.commit = null
    mkdirSync(join(caminho, '..'), { recursive: true })
    writeFileSync(caminho, JSON.stringify(dado))
    expect((await soltar(m.spec, 'exemplo', { pousou: true })).texto).toContain('não está na develop do GitHub')
  })

  it('o `--pousou` marca só a dona e apaga só as reservas de decisão da dona; a desistência não apaga nenhuma (RF10.8)', async () => {
    const m = await pronta()
    const outra = await segundaSpec(m)
    await dono(m.spec, 'exemplo', 'Orquestrador')
    await dono(outra.raiz, 'b', 'Orquestrador 2')
    await decisao(m.spec, 'a de exemplo')
    await decisao(outra.raiz, 'a de b')
    const reservas = () => registro(m)?.decisoes.map((item) => item.funcionalidade)
    await pegar(m.spec, opcoes(m))
    await soltar(m.spec, 'exemplo')
    expect(reservas()).toEqual(['exemplo', 'b'])
    await pegar(m.spec, opcoes(m))
    m.pousar('spec/exemplo')
    await soltar(m.spec, 'exemplo', { pousou: true })
    expect(reservas()).toEqual(['b'])
    expect(registro(m)?.specs.map((spec) => [spec.funcionalidade, spec.pousada])).toEqual([
      ['exemplo', true],
      ['b', false],
    ])
  })
})
