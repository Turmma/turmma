// A máquina que as specs dividem (X9, tarefa 1.0): a linha que é de outra spec ou de uma avulsa, a tarefa segurada, o dono
// de cada spec, o registro. O que custa caro errado é duas specs na mesma linha, que é o mesmo ambiente de teste e o mesmo par
// de terminais, e um registro ilegível recriado vazio.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { andares, limparAndares, segundaSpec, travaDaMaquinaNaMao, type Andares } from './andares-de-teste.ts'
import { abandonar, abrir, encontro, lerQuadro, opcoesDoAmbiente, partida, segurar, soltar, textoDoQuadro } from './linhas.ts'
import {
  andaresDoGit,
  caminhoDoRegistro,
  comAMaquina,
  decisao,
  dono,
  executar,
  ocupacoes,
  opcoesDaMaquina,
  parada,
  recusaDaLinhaDeOutra,
  type Registro,
  tirarDono,
} from './maquina.ts'
import { gravarLinha, gravarPorRenomeacao } from './quadro.ts'

const AGORA = '2027-01-01T10:00:00.000Z'

const registroDe = (raiz: string) => JSON.parse(readFileSync(caminhoDoRegistro(raiz), 'utf8')) as Registro
const gravarRegistro = (raiz: string, registro: Partial<Registro>) =>
  gravarPorRenomeacao(caminhoDoRegistro(raiz), { specs: [], espera: [], pouso: null, validacao: null, decisoes: [], paradas: [], ...registro })
const spec = (funcionalidade: string, campos: Partial<Registro['specs'][number]> = {}): Registro['specs'][number] => ({
  funcionalidade,
  orquestrador: 'Orquestrador',
  terminalId: null,
  arquiteto: null,
  construcaoDesde: null,
  pousada: false,
  ...campos,
})

/** Um `maestri` de mentira no `PATH` enquanto `corpo` roda: o comando em processo não toca no status do térreo de verdade, também quando a recusa que o protege cai. */
async function comMaestriDeMentira<T>({ base }: Andares, corpo: () => Promise<T>): Promise<T> {
  const bin = join(base, 'bin')
  mkdirSync(bin)
  writeFileSync(join(bin, 'maestri'), '#!/bin/sh\nexit 0\n', { mode: 0o755 })
  const antes = process.env['PATH']
  process.env['PATH'] = `${bin}:${antes ?? ''}`
  try {
    return await corpo()
  } finally {
    process.env['PATH'] = antes
  }
}

/** As duas specs com as três linhas abertas e ociosas em cada uma. */
async function duasSpecs() {
  const a = await andares([1, 2, 3])
  const b = await segundaSpec(a, [1, 2, 3])
  return { a, b }
}

/** O andar de uma correção avulsa, na branch dela. */
function andarDeCorrecao({ base, spec: raiz, git }: Andares, slug: string, pasta = slug) {
  const checkout = join(base, pasta)
  git(raiz, 'worktree', 'add', '-q', '-b', `correcao/${slug}`, checkout)
  return checkout
}

function escreverAvulsa(a: Andares, checkout: string, slug: string, linha: number) {
  a.escrever(checkout, '.processo/avulsa.json', JSON.stringify({ slug, linha, desde: AGORA }))
}

describe('a máquina tem três linhas, e as duas specs as enxergam', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('com duas linhas em `a` e uma em `b`, a quarta partida é recusada, em `a` e em `b`, com o dono (RF5.1, parte D)', async () => {
    const { a, b } = await duasSpecs()
    expect((await partida(a.spec, 1, '2')).codigo).toBe(0)
    expect((await partida(a.spec, 2, '3')).codigo).toBe(0)
    expect((await partida(b.raiz, 3, '2')).codigo).toBe(0)
    const naAtual = await partida(a.spec, 3, 'correcao:x')
    // A correção da atual que não acha linha entra na espera (3.0): não leva a 3, que é de `b`.
    expect(naAtual).toEqual({ codigo: 1, texto: 'Sem linha livre: a correção x está na espera, em 1º lugar. Ela recebe a primeira que terminar.' })
    const naSeguinte = await partida(b.raiz, 1, '3')
    expect(naSeguinte).toEqual({ codigo: 1, texto: 'RECUSADO: a linha 1 está com a tarefa 2.0 de exemplo. Livre: nenhuma.' })
    expect(lerQuadro(a.spec)?.linhas.find((linha) => linha.numero === 3)?.correcao).toBeNull()
    expect(lerQuadro(b.raiz)?.linhas.find((linha) => linha.numero === 1)?.tarefa).toBeNull()
  })

  it('a recusa diz quais linhas estão livres, e a partida numa delas passa', async () => {
    const { a, b } = await duasSpecs()
    expect((await partida(b.raiz, 1, '2')).codigo).toBe(0)
    expect((await partida(a.spec, 1, '2')).texto).toBe('RECUSADO: a linha 1 está com a tarefa 2.0 de b. Livre: 2, 3.')
    expect((await partida(a.spec, 2, '2')).codigo).toBe(0)
    expect((await partida(b.raiz, 2, '3')).texto).toBe('RECUSADO: a linha 2 está com a tarefa 2.0 de exemplo. Livre: 3.')
  })

  it('só a linha pedida, e de outra dona, recusa', () => {
    const emUso = [{ linha: 2, dona: 'spec/b', oQue: 'a tarefa 1.0 de b' }]
    expect(recusaDaLinhaDeOutra(emUso, 2, 'spec/a')).toBe('a linha 2 está com a tarefa 1.0 de b. Livre: 1, 3.')
    expect(recusaDaLinhaDeOutra(emUso, 2, 'spec/b')).toBeNull()
    expect(recusaDaLinhaDeOutra(emUso, 1, 'spec/a')).toBeNull()
  })

  it('a correção de uma spec ocupa a linha como a tarefa, e a recusa a nomeia', async () => {
    const { a, b } = await duasSpecs()
    expect((await partida(b.raiz, 1, 'correcao:fuso')).codigo).toBe(0)
    expect((await partida(a.spec, 1, '2')).texto).toContain('a linha 1 está com a correção fuso de b.')
  })

  it('a correção avulsa ocupa a linha dela, e a recusa traz o slug (RF5.2)', async () => {
    const a = await andares([1, 2, 3])
    escreverAvulsa(a, andarDeCorrecao(a, '2027-01-01-vite'), '2027-01-01-vite', 3)
    expect(await partida(a.spec, 3, '2')).toEqual({ codigo: 1, texto: 'RECUSADO: a linha 3 está com a correção avulsa 2027-01-01-vite. Livre: 1, 2.' })
    expect((await partida(a.spec, 2, '2')).codigo).toBe(0)
  })

  it('o `linhas.json` de uma spec copiado para o andar de uma correção não ocupa linha (RF5.3)', async () => {
    const { a, b } = await duasSpecs()
    const correcao = andarDeCorrecao(a, 'x')
    expect((await partida(b.raiz, 2, '2')).codigo).toBe(0)
    a.escrever(correcao, '.processo/linhas.json', readFileSync(join(b.raiz, '.processo/linhas.json'), 'utf8'))
    expect((await abandonar(b.raiz, 2)).codigo).toBe(0)
    const partiu = await partida(a.spec, 2, '2')
    expect(partiu.codigo, partiu.texto).toBe(0)
  })

  it('o `avulsa.json` copiado para o andar de outra branch não ocupa linha (RF5.3)', async () => {
    const a = await andares([1, 2, 3])
    const outraCorrecao = andarDeCorrecao(a, 'y')
    escreverAvulsa(a, outraCorrecao, 'x', 2)
    escreverAvulsa(a, a.checkouts.get(1) ?? '', 'x', 2)
    const partiu = await partida(a.spec, 2, '2')
    expect(partiu.codigo, partiu.texto).toBe(0)
  })

  it('linha aberta e parada de outra spec não ocupa (RF5.4)', async () => {
    const { a } = await duasSpecs()
    const partiu = await partida(a.spec, 2, '2')
    expect(partiu.codigo, partiu.texto).toBe(0)
  })

  it('linha em abertura de outra spec ocupa (RF5.4)', async () => {
    const { a, b } = await duasSpecs()
    gravarLinha(b.raiz, 'spec/b', 2, (atual) => (atual === undefined ? null : { ...atual, abrindo: true }))
    expect((await partida(a.spec, 2, '2')).texto).toBe('RECUSADO: a linha 2 está com a abertura em curso de b. Livre: 1, 3.')
  })

  it('a spec conta pelo quadro dela, sem estar no registro (RF5.5)', async () => {
    const { a, b } = await duasSpecs()
    expect((await partida(b.raiz, 2, '2')).codigo).toBe(0)
    // O `abrir` anota quando cada uma começou a construir: a spec de antes disso não está no registro.
    gravarRegistro(a.spec, { specs: [] })
    expect((await partida(a.spec, 2, '2')).codigo).toBe(1)
    expect(registroDe(a.spec).specs).toEqual([])
  })

  it('o `abrir` recusa a linha em uso por outra spec e não toca no checkout; em linha livre passa', async () => {
    const a = await andares([])
    const b = await segundaSpec(a, [1])
    expect((await partida(b.raiz, 1, '2')).codigo).toBe(0)
    const checkout = join(a.base, 'l1')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/exemplo--l1', checkout)
    const recusado = await abrir(a.spec, 1, checkout, { instalar: false })
    expect(recusado).toEqual({ codigo: 1, texto: 'RECUSADO: a linha 1 está com a tarefa 2.0 de b. Livre: 2, 3.' })
    expect(existsSync(join(checkout, '.processo/ambiente'))).toBe(false)
    expect(lerQuadro(a.spec)).toBeNull()
    expect((await abandonar(b.raiz, 1)).codigo).toBe(0)
    expect((await abrir(a.spec, 1, checkout, { instalar: false })).codigo).toBe(0)
  })
})

describe('a tarefa segurada', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('a segurada não parte, com o motivo e o comando que a solta; as outras partem, e ela continua segurada (RF5.6, item 3)', async () => {
    const a = await andares()
    const segurada = await segurar(a.spec, '2', 'o Joaquim decide o texto')
    expect(segurada.codigo, segurada.texto).toBe(0)
    expect((await partida(a.spec, 1, '2')).texto).toBe('RECUSADO: a 2.0 está segurada: o Joaquim decide o texto. Solte com `node tools/processo/linhas.ts soltar 2`')
    expect((await partida(a.spec, 2, '3')).codigo).toBe(0)
    expect(lerQuadro(a.spec)?.segurando).toEqual([{ tarefa: 2, motivo: 'o Joaquim decide o texto' }])
    expect((await partida(a.spec, 1, '2')).codigo).toBe(1)
    expect((await soltar(a.spec, '2.0')).texto).toBe('a 2.0 de exemplo está solta.')
    expect(lerQuadro(a.spec)?.segurando).toEqual([])
    // Depois da 3.0, que corre com a 2.0.
    const partiu = await partida(a.spec, 1, '2')
    expect(partiu.codigo, partiu.texto).toBe(0)
  })

  it('o abandonar e o encontro preservam o que está segurado', async () => {
    const a = await andares()
    expect((await partida(a.spec, 1, '2')).codigo).toBe(0)
    expect((await segurar(a.spec, '4', 'espera a AIA')).codigo).toBe(0)
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    expect((await encontro(a.spec, 1, { push: false, comandoSobATrava: 'true' })).codigo).toBe(0)
    expect((await partida(a.spec, 2, '3')).codigo).toBe(0)
    expect((await abandonar(a.spec, 2)).codigo).toBe(0)
    expect(lerQuadro(a.spec)?.segurando).toEqual([{ tarefa: 4, motivo: 'espera a AIA' }])
  })

  it('`tudo` segura todas as tarefas da spec, e o `soltar tudo` as devolve', async () => {
    const a = await andares()
    expect((await segurar(a.spec, 'tudo', 'parada do Joaquim')).codigo).toBe(0)
    expect((await segurar(a.spec, 'tudo', 'parada do Joaquim')).texto).toBe('tudo de exemplo está segurada: parada do Joaquim. Solte com `node tools/processo/linhas.ts soltar tudo`.')
    for (const [linha, alvo] of [[1, '2'], [2, '3']] as const) {
      expect((await partida(a.spec, linha, alvo)).texto).toContain('está segurada: parada do Joaquim. Solte com `node tools/processo/linhas.ts soltar tudo`')
    }
    expect((await partida(a.spec, 1, 'correcao:x')).codigo).toBe(0)
    expect((await abandonar(a.spec, 1)).codigo).toBe(0)
    expect((await soltar(a.spec, 'tudo')).codigo).toBe(0)
    expect((await partida(a.spec, 1, '2')).codigo).toBe(0)
  })

  it('o quadro lista a segurada entre as presas e não a dá como quem parte agora', async () => {
    const a = await andares()
    expect(textoDoQuadro(a.spec)).toContain('Partem agora: linha 1 → 2.0; linha 2 → 3.0')
    expect((await segurar(a.spec, '2', 'espera o Gabriel')).codigo).toBe(0)
    const texto = textoDoQuadro(a.spec)
    expect(texto).toContain('Presas: 2.0 (segurada: espera o Gabriel)')
    expect(texto).toContain('Partem agora: linha 1 → 3.0\n')
  })

  it('segurar de novo troca o motivo, e não duplica', async () => {
    const a = await andares()
    await segurar(a.spec, '2', 'um')
    await segurar(a.spec, '2.0', '  dois  ')
    expect(lerQuadro(a.spec)?.segurando).toEqual([{ tarefa: 2, motivo: 'dois' }])
  })

  it('o que o `segurar` recusa, com o parecido que passa', async () => {
    const a = await andares()
    expect((await partida(a.spec, 1, '2')).codigo).toBe(0)
    expect((await segurar(a.spec, 'fuso', 'm')).texto).toBe('RECUSADO: "fuso" não é tarefa (5 ou 5.0) nem tudo')
    expect((await segurar(a.spec, '3x', 'm')).texto).toBe('RECUSADO: "3x" não é tarefa (5 ou 5.0) nem tudo')
    expect((await segurar(a.spec, '3', '   ')).texto).toBe('RECUSADO: segurar pede o motivo entre aspas')
    expect((await segurar(a.spec, '9', 'm')).texto).toBe('RECUSADO: a 9.0 não está no tasks.md')
    expect((await segurar(a.spec, '1', 'm')).texto).toBe('RECUSADO: a 1.0 já está concluída')
    expect((await segurar(a.spec, '2', 'm')).texto).toMatch(/a 2\.0 está em curso/)
    expect(lerQuadro(a.spec)?.segurando).toBeUndefined()
    expect((await segurar(a.spec, '3', 'm')).codigo).toBe(0)
    expect((await segurar(a.checkouts.get(1) ?? '', '4', 'm')).texto).toMatch(/roda no andar da spec/)
  })

  it('o `soltar` do que não estava segurado é recusado, e o segurado continua', async () => {
    const a = await andares()
    await segurar(a.spec, '2', 'm')
    for (const alvo of ['3', 'tudo', 'fuso']) {
      expect((await soltar(a.spec, alvo)).texto).toBe(`RECUSADO: "${alvo}" não está segurada em exemplo`)
    }
    expect(lerQuadro(a.spec)?.segurando).toEqual([{ tarefa: 2, motivo: 'm' }])
    expect((await soltar(a.checkouts.get(1) ?? '', '2')).texto).toMatch(/roda no andar da spec/)
  })
})

describe('o dono de cada spec', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('registra o Orquestrador com o terminal e o Arquiteto, e regravar guarda o que a spec já tinha', async () => {
    const a = await andares([])
    expect((await dono(a.spec, 'exemplo', 'Orquestrador', { terminalId: 't1', arquiteto: 'Arquiteto' })).codigo).toBe(0)
    expect(registroDe(a.spec).specs).toEqual([spec('exemplo', { terminalId: 't1', arquiteto: 'Arquiteto' })])
    gravarRegistro(a.spec, { specs: [spec('exemplo', { arquiteto: 'Arquiteto', construcaoDesde: AGORA, pousada: true })] })
    expect((await dono(a.spec, 'exemplo', 'Orquestrador 2', { terminalId: 't2' })).codigo).toBe(0)
    expect(registroDe(a.spec).specs).toEqual([spec('exemplo', { orquestrador: 'Orquestrador 2', terminalId: 't2', arquiteto: 'Arquiteto', construcaoDesde: AGORA, pousada: true })])
    await dono(a.spec, 'exemplo', 'Orquestrador 2', { arquiteto: 'Arquiteto 2' })
    expect(registroDe(a.spec).specs[0]?.arquiteto).toBe('Arquiteto 2')
    // Sem `MAESTRI_TERMINAL_ID`, só o nome.
    expect(registroDe(a.spec).specs[0]?.terminalId).toBeNull()
  })

  it('a segunda spec se registra sem apagar a primeira', async () => {
    const { a } = await duasSpecs()
    await dono(a.spec, 'exemplo', 'Orquestrador')
    await dono(a.spec, 'b', 'Orquestrador 2')
    expect(registroDe(a.spec).specs.map(({ funcionalidade }) => funcionalidade)).toEqual(['exemplo', 'b'])
  })

  it('spec nova sem andar é recusada, e nada é gravado (RF17.11)', async () => {
    const a = await andares([])
    gravarRegistro(a.spec, { specs: [spec('outra')] })
    const recusado = await dono(a.spec, 'fantasma', 'Orquestrador')
    expect(recusado).toEqual({ codigo: 1, texto: 'RECUSADO: fantasma não está no registro e não tem andar (spec/fantasma). Abra o andar da spec antes.' })
    expect(registroDe(a.spec).specs).toEqual([spec('outra')])
  })

  it('a pousada sem andar é regravada (RF17.11)', async () => {
    const a = await andares([])
    gravarRegistro(a.spec, { specs: [spec('fantasma', { pousada: true })] })
    const regravada = await dono(a.spec, 'fantasma', 'Orquestrador 2', { terminalId: 't9' })
    expect(regravada.codigo, regravada.texto).toBe(0)
    expect(registroDe(a.spec).specs).toEqual([spec('fantasma', { orquestrador: 'Orquestrador 2', terminalId: 't9', pousada: true })])
  })

  it('o `--tirar` leva a spec, a espera e as vezes dela, e não as da outra', async () => {
    const a = await andares([])
    const vez = (dona: string) => ({ dona, desde: AGORA, commit: null })
    const espera = (slug: string, dona: string) => ({ slug, dona, orquestrador: 'Orquestrador', desde: AGORA })
    gravarRegistro(a.spec, { specs: [spec('x'), spec('y')], espera: [espera('um', 'x'), espera('dois', 'y')], pouso: vez('x'), validacao: vez('x') })
    expect((await tirarDono(a.spec, 'x')).codigo).toBe(0)
    expect(registroDe(a.spec)).toEqual({ specs: [spec('y')], espera: [espera('dois', 'y')], pouso: null, validacao: null, decisoes: [], paradas: [] })
    gravarRegistro(a.spec, { specs: [spec('x')], pouso: vez('y'), validacao: vez('y') })
    await tirarDono(a.spec, 'x')
    expect(registroDe(a.spec)).toMatchObject({ pouso: vez('y'), validacao: vez('y') })
  })

  it('o `--tirar` com linha em uso é recusado, e a linha ociosa não segura', async () => {
    const a = await andares([1])
    await dono(a.spec, 'exemplo', 'Orquestrador')
    expect((await partida(a.spec, 1, '2')).codigo).toBe(0)
    const recusado = await tirarDono(a.spec, 'exemplo')
    expect(recusado).toEqual({ codigo: 1, texto: 'RECUSADO: a linha 1 está com a tarefa 2.0 de exemplo' })
    expect(registroDe(a.spec).specs).toHaveLength(1)
    expect((await abandonar(a.spec, 1)).codigo).toBe(0)
    expect((await tirarDono(a.spec, 'exemplo')).codigo).toBe(0)
    expect(registroDe(a.spec).specs).toEqual([])
  })

  it('a linha em uso de outra spec não segura o `--tirar` de quem não tem andar', async () => {
    const a = await andares([1])
    expect((await partida(a.spec, 1, '2')).codigo).toBe(0)
    gravarRegistro(a.spec, { specs: [spec('fantasma')] })
    expect((await tirarDono(a.spec, 'fantasma')).codigo).toBe(0)
    expect(registroDe(a.spec).specs).toEqual([])
  })
})

describe('o registro da máquina', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('sem o arquivo, ele nasce vazio, com todos os campos', async () => {
    const a = await andares([])
    expect(existsSync(caminhoDoRegistro(a.spec))).toBe(false)
    await comAMaquina(a.spec, {}, () => null)
    expect(registroDe(a.spec)).toEqual({ specs: [], espera: [], pouso: null, validacao: null, decisoes: [], paradas: [] })
  })

  it('o que o comando muda e não grava não vai para o disco', async () => {
    const a = await andares([])
    await comAMaquina(a.spec, {}, ({ registro }) => registro.paradas.push({ terminal: 't', pergunta: 'p' }))
    expect(registroDe(a.spec).paradas).toEqual([])
  })

  const ILEGIVEIS = [
    ['não é JSON', '{'],
    ['é null', 'null'],
    ['não tem specs', '{"espera":[],"decisoes":[],"paradas":[]}'],
    ['não tem espera', '{"specs":[],"decisoes":[],"paradas":[]}'],
    ['não tem decisoes', '{"specs":[],"espera":[],"paradas":[]}'],
    ['não tem paradas', '{"specs":[],"espera":[],"decisoes":[]}'],
  ] as const

  it.each(ILEGIVEIS)('o registro que %s é recusado e fica como estava', async (_, conteudo) => {
    const a = await andares([1])
    const caminho = caminhoDoRegistro(a.spec)
    mkdirSync(dirname(caminho), { recursive: true })
    writeFileSync(caminho, conteudo)
    const novo = join(a.base, 'l2')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', 'spec/exemplo--l2', novo)
    const resultados = await comMaestriDeMentira(a, async () => [
      await dono(a.spec, 'exemplo', 'Orquestrador'),
      await tirarDono(a.spec, 'exemplo'),
      await decisao(a.spec, 'um título'),
      await parada(a.spec, 'Arquiteto', 'pergunta'),
      await partida(a.spec, 1, '2'),
      await abrir(a.spec, 2, novo, { instalar: false }),
    ])
    for (const resultado of resultados) {
      expect(resultado).toEqual({ codigo: 1, texto: `RECUSADO: ${caminho} não se lê. Conserte o arquivo; nada foi gravado.` })
    }
    expect(readFileSync(caminho, 'utf8')).toBe(conteudo)
    expect(lerQuadro(a.spec)?.linhas.map(({ numero, tarefa }) => [numero, tarefa])).toEqual([[1, null]])
    expect(existsSync(join(novo, '.processo'))).toBe(false)
  })

  it('a spec pousada fica no registro até o `retro.md` dela estar na `develop`', async () => {
    const a = await andares([])
    a.git(a.spec, 'branch', 'develop')
    gravarRegistro(a.spec, { specs: [spec('exemplo', { pousada: true }), spec('outra')] })
    await comAMaquina(a.spec, {}, () => null)
    expect(registroDe(a.spec).specs).toHaveLength(2)
    const develop = join(a.base, 'terreo')
    a.git(a.spec, 'worktree', 'add', '-q', develop, 'develop')
    for (const funcionalidade of ['exemplo', 'outra']) a.escrever(develop, `tasks/prd-${funcionalidade}/retro.md`, '# Retro\n')
    a.git(develop, 'add', '-A')
    a.git(develop, 'commit', '-q', '-m', 'Retro')
    await comAMaquina(a.spec, {}, () => null)
    // A que não pousou fica, mesmo com o `retro.md` na `develop`.
    expect(registroDe(a.spec).specs).toEqual([spec('outra')])
  })

  it('a pasta de andar que sumiu recusa, e diz o `git worktree prune`; podada, o comando passa (RF5.8)', async () => {
    const a = await andares([1])
    const sumida = andarDeCorrecao(a, 'x')
    rmSync(sumida, { recursive: true, force: true })
    const recusado = await partida(a.spec, 1, '2')
    expect(recusado.texto).toBe(`RECUSADO: a pasta do andar ${sumida} sumiu, e não se sabe o que a linha dele fazia. Se ele foi apagado, rode \`git worktree prune\`.`)
    a.git(a.spec, 'worktree', 'prune')
    expect((await partida(a.spec, 1, '2')).codigo).toBe(0)
  })

  it('a trava da máquina presa além do prazo recusa, e nada é gravado; solta, o comando passa', async () => {
    const a = await andares([1])
    const trava = await travaDaMaquinaNaMao(a.spec)
    const recusado = await partida(a.spec, 1, '2', { prazoDaMaquinaMs: 300 })
    expect(recusado).toEqual({ codigo: 1, texto: 'RECUSADO: outro comando está com a máquina. Tente de novo quando ele terminar.' })
    expect((await dono(a.spec, 'exemplo', 'Orquestrador', { prazoDaMaquinaMs: 300 })).codigo).toBe(1)
    await trava.soltar()
    expect(lerQuadro(a.spec)?.linhas[0]?.tarefa).toBeNull()
    expect((await partida(a.spec, 1, '2', { prazoDaMaquinaMs: 300 })).codigo).toBe(0)
  })

  it('o prazo da trava da máquina vem do ambiente só quando é um número positivo', () => {
    expect(opcoesDaMaquina({ EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS: '300' })).toEqual({ prazoDaMaquinaMs: 300 })
    expect(opcoesDaMaquina({ EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS: '0' })).toEqual({})
    expect(opcoesDaMaquina({})).toEqual({})
    expect(opcoesDoAmbiente({ EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS: '300' })).toMatchObject({ prazoDaMaquinaMs: 300 })
  })

  it('os andares são os do git, com a branch de cada um e a vazia no HEAD solto; as ocupações saem deles', async () => {
    const a = await andares([1])
    const solto = join(a.base, 'solto')
    a.git(a.spec, 'worktree', 'add', '-q', '--detach', solto)
    expect(andaresDoGit(a.spec).map(({ pasta, branch }) => [pasta.slice(a.base.length + 1), branch]).sort()).toEqual([
      ['l1', 'spec/exemplo--l1'],
      ['solto', ''],
      ['spec', 'spec/exemplo'],
    ])
    expect(ocupacoes(andaresDoGit(a.spec))).toEqual([])
    await partida(a.spec, 1, '2')
    expect(ocupacoes(andaresDoGit(a.spec))).toEqual([{ linha: 1, dona: 'spec/exemplo', oQue: 'a tarefa 2.0 de exemplo' }])
  })
})

describe('os argumentos do `maquina.ts`', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  const USO = /^RECUSADO: use `dono <funcionalidade> <orquestrador>/

  it.each([
    ['sem comando', []],
    ['comando que não existe', ['pousar']],
    ['`dono` sem funcionalidade', ['dono']],
    ['`dono` sem o nome', ['dono', 'exemplo']],
    ['`--tirar` sem funcionalidade', ['dono', '--tirar']],
    ['`parada` sem a pergunta', ['parada', 'Arquiteto']],
    ['`parada` sem nada', ['parada']],
    ['opção que não existe', ['dono', 'exemplo', 'X', '--forçar']],
    ['`--arquiteto` sem nome', ['dono', 'exemplo', 'X', '--arquiteto']],
  ])('%s: mostra o uso, e não grava', async (_, argumentos) => {
    const a = await andares([])
    const resultado = await comMaestriDeMentira(a, () => executar(a.spec, argumentos, {}))
    expect(resultado.codigo).toBe(1)
    expect(resultado.texto).toMatch(USO)
    expect(existsSync(caminhoDoRegistro(a.spec))).toBe(false)
  })

  it('o `dono` lê o terminal do ambiente e o Arquiteto da opção, e o `--tirar` tira', async () => {
    const a = await andares([])
    expect((await executar(a.spec, ['dono', 'exemplo', 'Orquestrador', '--arquiteto', 'Arquiteto 2'], { MAESTRI_TERMINAL_ID: 't1' })).codigo).toBe(0)
    expect(registroDe(a.spec).specs).toEqual([spec('exemplo', { terminalId: 't1', arquiteto: 'Arquiteto 2' })])
    expect((await executar(a.spec, ['dono', 'exemplo', '--tirar'], {})).codigo).toBe(0)
    expect(registroDe(a.spec).specs).toEqual([])
  })
})

describe('o número de decisão', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  // A citação no meio da linha não é decisão tomada.
  const decisoes = (numero: number) => `# Decisões\n\n**D1 — a.**\n\n**D${String(numero)} — b.**\nveja a **D999 —** acima\n`

  it('sem título, recusa e não reserva', async () => {
    const a = await andares([])
    for (const titulo of ['', '   ']) expect((await decisao(a.spec, titulo)).texto).toBe('RECUSADO: a decisão pede o título entre aspas')
    expect((await executar(a.spec, ['decisao'], {})).texto).toBe('RECUSADO: a decisão pede o título entre aspas')
    expect(existsSync(caminhoDoRegistro(a.spec))).toBe(false)
  })

  it('o maior da `develop` conta, e a reserva anterior também', async () => {
    const a = await andares([])
    a.escrever(a.spec, 'docs/decisoes.md', decisoes(90))
    a.git(a.spec, 'add', '-A')
    a.git(a.spec, 'commit', '-q', '-m', 'Decisões')
    a.git(a.spec, 'branch', 'develop')
    rmSync(join(a.spec, 'docs/decisoes.md'))
    expect((await decisao(a.spec, 'uma')).texto).toBe('D91')
    expect((await decisao(a.spec, 'outra')).texto).toBe('D92')
    expect((await decisao(a.spec, '  uma  ')).texto).toBe('D91')
    expect(registroDe(a.spec).decisoes).toEqual([
      { numero: 91, titulo: 'uma', funcionalidade: 'exemplo' },
      { numero: 92, titulo: 'outra', funcionalidade: 'exemplo' },
    ])
  })

  it('sem `develop` e sem documento, começa em D1', async () => {
    const a = await andares([])
    expect((await decisao(a.spec, 'primeira')).texto).toBe('D1')
  })

  it.each([
    ['spec/exemplo--l1', 'exemplo'],
    ['correcao/fuso', 'fuso'],
    ['develop', 'develop'],
  ])('pedida da branch %s, a reserva é de %s', async (branch, funcionalidade) => {
    const a = await andares([])
    const checkout = join(a.base, 'outro')
    a.git(a.spec, 'worktree', 'add', '-q', '-b', branch, checkout)
    await decisao(checkout, 'x')
    expect(registroDe(a.spec).decisoes[0]?.funcionalidade).toBe(funcionalidade)
  })

  it('o título reservado devolve o mesmo número, também pedido por outra spec', async () => {
    const { a, b } = await duasSpecs()
    expect((await decisao(a.spec, 'mesma')).texto).toBe('D1')
    expect((await decisao(b.raiz, 'mesma')).texto).toBe('D1')
    expect(registroDe(a.spec).decisoes).toHaveLength(1)
  })
})
