// O pouso rodado como processo, com o git de verdade (X9, tarefa 7.0; `cenarios.md`, partes B e C): as recusas do `trazer`
// que deixam a árvore como estava, o `soltar` no térreo e as corridas. O resto está em `pouso.test.ts`.
import { chmodSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  aguardar,
  aguardarArquivo,
  andaresDoPouso,
  CLI_DO_POUSO,
  encontroPreso,
  limparAndares,
  naFila,
  rodar,
  segundaSpec,
  travaDaMaquinaNaMao,
} from './andares-de-teste.ts'
import { partida } from './linhas.ts'
import { caminhoDoRegistro, lerRegistro } from './maquina.ts'
import { CAMINHO_DA_TRAVA } from './quadro.ts'

afterEach(limparAndares)

type Montado = Awaited<ReturnType<typeof andaresDoPouso>>

const registro = (m: Montado) => lerRegistro(caminhoDoRegistro(m.spec))
const pouso = (m: Montado, raiz: string, argumentos: string[], ambiente: Record<string, string> = {}) =>
  rodar(raiz, argumentos, { PATH: m.gh.ambiente.PATH, ...ambiente }, CLI_DO_POUSO)
const rodarAte = async (m: Montado, raiz: string, ...argumentos: string[]) => await pouso(m, raiz, argumentos).terminou

describe('trazer', () => {
  /** O que a recusa não pode mudar: o HEAD, a árvore e o merge em aberto. */
  const estado = (m: Montado) => ({
    head: m.ponta(m.spec),
    arvore: m.git(m.spec, 'status', '--porcelain'),
    mergeAberto: existsSync(join(m.spec, '.git/MERGE_HEAD')),
  })

  /** Roda o `trazer` e confere o código, o motivo e que nada mudou. */
  async function recusado(m: Montado, codigo: number, motivo: string) {
    const antes = estado(m)
    const resultado = await rodarAte(m, m.spec, 'trazer')
    expect(resultado.codigo, resultado.texto).toBe(codigo)
    expect(resultado.texto).toContain(motivo)
    expect(estado(m)).toEqual(antes)
    expect(antes.mergeAberto).toBe(false)
  }

  /** A spec com um commit dela e a `develop` com outro, em arquivos diferentes. */
  async function duas(esteira: 'verde' | 'vermelha' | 'rodando' | null = 'verde') {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' })
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' }, { estado: esteira })
    return m
  }

  it.each([
    ['vermelha', 'vermelha'],
    ['rodando', 'rodando'],
    [null, 'sem execução'],
  ] as const)('recusa a esteira da develop %s (RF10.15)', async (esteira, dito) => {
    const m = await duas(esteira)
    await recusado(m, 1, `a esteira da develop está ${dito} no último commit com código`)
  })

  it('recusa a árvore suja (RF10.15)', async () => {
    const m = await duas()
    writeFileSync(join(m.spec, 'apps/web/novo.ts'), 'x\n')
    await recusado(m, 1, 'a árvore não está limpa')
  })

  it.each(['merge.documento.driver', 'merge.diario.driver'])('recusa sem o %s no git config (RF10.15)', async (chave) => {
    const m = await duas()
    m.git(m.spec, 'config', '--unset', chave)
    await recusado(m, 1, `o driver de merge não está no git config (${chave})`)
  })

  it('o conflito sai com o código 4 e os arquivos, e aborta (RF10.15)', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/comum.ts': 'export const comum = 2\n' })
    m.naDevelop({ 'apps/web/comum.ts': 'export const comum = 3\n' })
    await recusado(m, 4, 'Em conflito:\napps/web/comum.ts')
  })

  it('o conflito só no segundo merge desfaz também o primeiro', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/api/novo.ts': 'export const a = 2\n' })
    m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    m.git(m.terreo, 'reset', '--hard', '-q', 'HEAD~1')
    // A local, que entra primeiro, não conflita: quem conflita é a do GitHub.
    m.commitar(m.terreo, { 'docs/retro.md': 'r\n' }, 'Retro')
    await recusado(m, 4, 'CONFLITO ao trazer a origin/develop')
  })

  it('recusa a soma que passa do teto da base fixa, e desfaz o merge (RF10.15)', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { '.claude/rules/99-grande.md': 'r'.repeat(15_000) })
    m.naDevelop({ 'CLAUDE.md': 'c'.repeat(30_000) })
    await recusado(m, 1, 'acima do teto')
  })

  it('o merge que o git recusa sem conflito também não deixa nada', async () => {
    const m = await duas()
    const gancho = join(m.spec, '.git/hooks/pre-merge-commit')
    writeFileSync(gancho, '#!/bin/sh\necho "o gancho recusou" >&2\nexit 1\n')
    chmodSync(gancho, 0o755)
    await recusado(m, 1, 'o merge da origin/develop falhou, e nada mudou')
  })

  it('traz, e imprime as linhas que entraram no mapa de docs/lgpd.md (RF11.5)', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'docs/lgpd.md': '# LGPD\n\n| Dado | Retenção |\n|---|---|\n| nome | 1 ano |\n| turma | 2 anos |\n' })
    m.naDevelop({ 'docs/lgpd.md': '# LGPD\n\nNota da develop.\n\n| Dado | Retenção |\n|---|---|\n| nome | 1 ano |\n| matrícula | 5 anos |\n' })
    const resultado = await rodarAte(m, m.spec, 'trazer')
    expect(resultado.codigo, resultado.texto).toBe(0)
    // Só o que entrou, sem as linhas em branco e sem o cabeçalho do diff.
    expect(resultado.texto).toContain('Linhas que entraram em docs/lgpd.md:\nNota da develop.\n| matrícula | 5 anos |\n')
    expect(resultado.texto).not.toContain('| turma |')
  })

  it('não imprime o mapa quando ele não mudou (RF11.5)', async () => {
    const m = await duas()
    const resultado = await rodarAte(m, m.spec, 'trazer')
    expect(resultado.codigo, resultado.texto).toBe(0)
    expect(resultado.texto).not.toContain('Linhas que entraram')
  })

  it('espera o encontro que está com o quadro, e o HEAD fica com os dois (C12)', async () => {
    const m = await andaresDoPouso([1])
    expect((await partida(m.spec, 1, '2')).codigo).toBe(0)
    m.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    const naDevelop = m.naDevelop({ 'apps/api/novo.ts': 'export const a = 1\n' })
    const encontro = await encontroPreso(m.base, m.spec, 1)
    const trazer = pouso(m, m.spec, ['trazer'])
    await aguardar(() => trazer.jaSaiu() || naFila(join(m.spec, CAMINHO_DA_TRAVA)) >= 1, 'o trazer na fila do quadro')
    encontro.soltar()
    const [doEncontro, doTrazer] = [await encontro.terminou, await trazer.terminou]
    expect([doEncontro.codigo, doTrazer.codigo], `${doEncontro.texto}\n${doTrazer.texto}`).toEqual([0, 0])
    expect(m.git(m.spec, 'merge-base', naDevelop, 'HEAD')).toBe(naDevelop)
    expect(m.git(m.spec, 'show', 'HEAD:apps/web/a.ts')).toBe('a')
  })
})

describe('pousar', () => {
  it('com a develop vermelha e um documento novo, a avulsa traz, fica verde e pousa; a spec segue recusada (RF10.7)', async () => {
    const m = await andaresDoPouso()
    m.commitar(m.spec, { 'apps/web/exemplo.ts': 'export const exemplo = 1\n' })
    const andar = m.avulsaPronta('um')
    m.naDevelop({ 'apps/api/quebrado.ts': 'export const a = 1\n' }, { estado: 'vermelha' })
    m.naDevelop({ 'docs/retro.md': '# retro\n' }, { estado: null })
    const daSpec = await rodarAte(m, m.spec, 'trazer')
    expect(daSpec.codigo, daSpec.texto).toBe(1)
    expect(daSpec.texto).toContain('A develop só entra na spec verde')
    const daAvulsa = await rodarAte(m, andar, 'trazer')
    expect(daAvulsa.codigo, daAvulsa.texto).toBe(0)
    expect(daAvulsa.texto).toContain('É a correção que a conserta')
    m.commitar(andar, { 'apps/api/quebrado.ts': 'export const a = 2\n' }, 'Conserta (correção um)')
    const semVerde = await rodarAte(m, andar, 'pegar')
    expect(semVerde.codigo, semVerde.texto).toBe(1)
    expect(semVerde.texto).toContain('a esteira da correcao/um está')
    m.esteira(andar)
    expect((await rodarAte(m, andar, 'pegar')).codigo).toBe(0)
    m.pousar('correcao/um')
    const solto = await rodarAte(m, m.terreo, 'soltar', 'um', '--pousou')
    expect(solto.codigo, solto.texto).toBe(0)
    expect(registro(m)?.pouso).toBeNull()
  })

  it('o `soltar --pousou` roda no térreo, com o andar já desfeito, e só com o commit na develop (RF10.5)', async () => {
    const m = await andaresDoPouso()
    const outra = await segundaSpec(m)
    m.pronta(outra.raiz, 'b')
    expect((await rodarAte(m, outra.raiz, 'pegar')).codigo).toBe(0)
    const semPush = await rodarAte(m, m.terreo, 'soltar', 'b', '--pousou')
    expect(semPush.codigo).toBe(1)
    expect(semPush.texto).toContain('não está na develop do GitHub')
    m.pousar('spec/b')
    m.git(m.spec, 'worktree', 'remove', '--force', outra.raiz)
    const semVez = await rodarAte(m, m.terreo, 'soltar', 'exemplo', '--pousou')
    expect(semVez.texto).toContain('a vez do pouso não é de exemplo')
    const solto = await rodarAte(m, m.terreo, 'soltar', 'b', '--pousou')
    expect(solto.codigo, solto.texto).toBe(0)
    expect(registro(m)?.pouso).toBeNull()
  })
})

describe('corridas pela vez', () => {
  /** Duas specs prontas: a `exemplo` e a `b`. */
  async function duasProntas() {
    const m = await andaresDoPouso()
    const outra = await segundaSpec(m)
    m.pronta(m.spec, 'exemplo')
    m.pronta(outra.raiz, 'b')
    return { m, outra: outra.raiz }
  }

  /** Os dois comandos na fila da trava da máquina, soltos juntos: exatamente um sai com a vez. */
  async function disputar(m: Montado, comando: string, uma: string, outra: string) {
    const trava = await travaDaMaquinaNaMao(m.spec)
    const primeiro = pouso(m, uma, [comando])
    await trava.entrou(primeiro)
    const segundo = pouso(m, outra, [comando])
    await trava.entrou(segundo)
    await trava.soltar()
    return [await primeiro.terminou, await segundo.terminou]
  }

  it.each([
    ['C5: a avulsa e a spec', 'avulsa'],
    ['C6: duas specs', 'spec'],
  ])('%s pedem a vez do pouso, e só uma recebe', async (_nome, quem) => {
    const { m, outra } = await duasProntas()
    const segunda = quem === 'avulsa' ? m.avulsaPronta('um') : outra
    const saidas = await disputar(m, 'pegar', m.spec, segunda)
    expect(saidas.map((saida) => saida.codigo).sort(), saidas.map((saida) => saida.texto).join('\n')).toEqual([0, 1])
    expect(saidas.find((saida) => saida.codigo === 1)?.texto).toContain('a vez do pouso é de')
  })

  it('C6: duas specs pedem o Validador, e só uma recebe', async () => {
    const { m, outra } = await duasProntas()
    const saidas = await disputar(m, 'validar', m.spec, outra)
    expect(saidas.map((saida) => saida.codigo).sort(), saidas.map((saida) => saida.texto).join('\n')).toEqual([0, 1])
    expect(saidas.find((saida) => saida.codigo === 1)?.texto).toContain('o Validador está com')
  })

  it('a vez solta enquanto a segunda conferência roda não volta', async () => {
    const { m } = await duasProntas()
    const [chegou, sinal] = [join(m.base, 'gh.chegou'), join(m.base, 'gh.sinal')]
    // Cada conferência chama o `gh` duas vezes: o comando para na primeira chamada da segunda.
    const parado = pouso(m, m.spec, ['pegar'], { GH_DE_TESTE_CHEGOU: chegou, GH_DE_TESTE_SINAL: sinal, GH_DE_TESTE_PULAR: '2' })
    // Só escreve o sinal de chegada quem parou, e a essa altura a vez já foi tomada.
    await aguardarArquivo(chegou)
    expect(registro(m)?.pouso?.dona).toBe('exemplo')
    expect((await rodarAte(m, m.spec, 'soltar', 'exemplo')).codigo).toBe(0)
    writeFileSync(sinal, '')
    const resultado = await parado.terminou
    expect(resultado.codigo, resultado.texto).toBe(1)
    expect(resultado.texto).toContain('foi solta enquanto a conferência rodava')
    expect(registro(m)?.pouso).toBeNull()
  })

  it('C8: a outra pousa entre o `conferir` e a vez, e a vez não fica', async () => {
    const { m, outra } = await duasProntas()
    const [chegou, sinal] = [join(m.base, 'gh.chegou'), join(m.base, 'gh.sinal')]
    const parado = pouso(m, outra, ['pegar'], { GH_DE_TESTE_CHEGOU: chegou, GH_DE_TESTE_SINAL: sinal })
    // A primeira conferência já leu a `develop` e está no `gh`.
    await aguardarArquivo(chegou)
    expect((await rodarAte(m, m.spec, 'pegar')).codigo).toBe(0)
    m.pousar('spec/exemplo')
    expect((await rodarAte(m, m.spec, 'soltar', 'exemplo', '--pousou')).codigo).toBe(0)
    writeFileSync(sinal, '')
    const resultado = await parado.terminou
    expect(resultado.codigo, resultado.texto).toBe(1)
    expect(resultado.texto).toContain('não está no HEAD')
    expect(registro(m)?.pouso).toBeNull()
  })
})
