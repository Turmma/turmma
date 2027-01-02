// O ensaio do RF19 (X9; `cenarios.md`, parte B): duas specs de mentira e uma correção avulsa, da abertura aos pousos, num
// repositório temporário, na ordem em que as coisas acontecem e só pelos comandos de verdade. Cada etapa parte do que a
// anterior deixou: a que falha deixa as seguintes vermelhas, e a primeira vermelha é a que caiu.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { limparAndares, type Saida } from './andares-de-teste.ts'
import {
  ARQUIVO_COMUM,
  ARQUIVO_DE_B,
  DECISOES_DA_BASE,
  type Ensaio,
  interfaceCom,
  LGPD_DA_BASE,
  montarEnsaio,
  ocupantesNoQuadro,
  ORQUESTRADORES,
  parteDeCada,
} from './ensaio-de-teste.ts'

const AVULSA = 'aviso'
const FRASE_DE_B = 'A barra lateral recolhe no celular.'
const FRASE_DA_AVULSA = 'A barra lateral vai para o topo no celular.'
const LINHA_DE_A = '| cor da pasta | 1 ano |\n'
const LINHA_DE_B = '| número do armário | 2 anos |\n'
const LGPD_DAS_DUAS = `${LGPD_DA_BASE}${LINHA_DE_A}${LINHA_DE_B}`
const DECISOES_DAS_DUAS = `${DECISOES_DA_BASE}\n**D91 — o que a spec a guarda.**\n\n**D92 — o que a spec b guarda.**\n`

describe('o ensaio de duas specs e uma correção avulsa (RF19.1)', () => {
  let e: Ensaio
  let a: string
  let b: string
  let avulsa: string
  let concluida = 0

  beforeAll(() => {
    e = montarEnsaio()
    ;({ a, b } = e.specs)
    avulsa = join(e.base, AVULSA)
  }, 60_000)
  afterAll(limparAndares)

  /** O comando que tem de sair com 0. Devolve o que ele disse. */
  async function feito(execucao: Promise<Saida>): Promise<string> {
    const saida = await execucao
    expect(saida.codigo, saida.texto).toBe(0)
    return saida.texto
  }

  /** As três linhas como cada uma das duas specs as vê. */
  const quadros = async () => ({ a: ocupantesNoQuadro(await feito(e.linhas(a)), 'a'), b: ocupantesNoQuadro(await feito(e.linhas(b)), 'b') })
  const ocupadas = async (esperadas: string[]) => {
    expect(await quadros(), 'os dois quadros').toEqual({ a: esperadas, b: esperadas })
  }
  const abrir = (spec: 'a' | 'b', linha: number) => feito(e.linhas(e.specs[spec], 'abrir', String(linha), e.andarDaLinha(spec, linha)))
  const partir = (spec: 'a' | 'b', linha: number, tarefa: number) => feito(e.linhas(e.specs[spec], 'partida', String(linha), String(tarefa)))
  const encontrar = (spec: 'a' | 'b', linha: number) => feito(e.linhas(e.specs[spec], 'encontro', String(linha)))

  function etapa(numero: number, nome: string, corpo: () => Promise<void>): void {
    it(`etapa ${String(numero)}: ${nome}`, async () => {
      expect(concluida, 'a etapa anterior não terminou').toBe(numero - 1)
      await corpo()
      concluida = numero
    })
  }

  etapa(1, '`a` ocupa duas linhas, `b` a terceira, e os dois quadros dizem o mesmo', async () => {
    for (const spec of ['a', 'b'] as const) await feito(e.maquina(e.specs[spec], 'dono', spec, ORQUESTRADORES[spec].nome))
    await abrir('a', 1)
    await abrir('a', 2)
    await feito(e.linhas(a, 'segurar', '5', 'espera o roteiro'))
    await feito(e.linhas(a, 'segurar', '6', 'espera o roteiro'))
    await partir('a', 1, 2)
    await partir('a', 2, 3)
    await abrir('b', 3)
    await feito(e.linhas(b, 'segurar', '4', 'espera o roteiro'))
    await partir('b', 3, 2)
    await ocupadas(['tarefa 2.0 de a', 'tarefa 3.0 de a', 'tarefa 2.0 de b'])
  })

  etapa(2, 'a partida que colide é recusada, dos dois lados', async () => {
    e.entregar('a', 1, 2)
    await encontrar('a', 1)
    await abrir('b', 1)

    const deB = await e.linhas(b, 'partida', '1', '3')
    expect([deB.codigo, deB.texto], 'a colisão da seguinte').toEqual([1, expect.stringContaining(`RECUSADO: a 3.0 não corre ao lado da 3.0 de a: as duas preveem ${ARQUIVO_COMUM}.`)])
    const deA = await e.linhas(a, 'partida', '1', '4')
    expect([deA.codigo, deA.texto], 'a colisão da atual').toEqual([1, expect.stringContaining(`RECUSADO: a 4.0 não corre ao lado da 2.0 de b: as duas preveem ${ARQUIVO_DE_B}.`)])
    await ocupadas(['livre', 'tarefa 3.0 de a', 'tarefa 2.0 de b'])

    await feito(e.linhas(a, 'soltar', '5'))
    await partir('a', 1, 5)
  })

  etapa(3, 'a linha que `b` solta vai para `a`, e a correção avulsa passa na frente', async () => {
    await feito(e.linhas(a, 'soltar', '6'))
    await feito(e.linhas(b, 'soltar', '4'))
    e.entregar('b', 3, 2)
    const encontroDeB = await encontrar('b', 3)
    expect(encontroDeB, 'quem o encontro de b avisa').toContain('Avise o Orquestrador: a tem tarefa pronta para partir (4.0, 6.0).')
    const deB = await e.linhas(b, 'partida', '3', '4')
    expect([deB.codigo, deB.texto], 'a linha que b soltou não volta para b').toEqual([1, expect.stringContaining('RECUSADO: a é a atual e tem a 4.0 pronta para esta linha.')])
    await abrir('a', 3)
    await partir('a', 3, 6)

    e.git(e.terreo, 'worktree', 'add', '-q', '-b', `correcao/${AVULSA}`, avulsa, 'develop')
    const semLinha = await e.linhas(e.terreo, 'avulsa', '3', avulsa)
    expect([semLinha.codigo, semLinha.texto]).toEqual([1, expect.stringContaining(`Sem linha livre: a correção ${AVULSA} está na espera, em 1º lugar.`)])

    e.entregar('a', 2, 3)
    expect(await encontrar('a', 2)).toContain(`Avise o Orquestrador: a correção ${AVULSA} espera linha, e a que se soltou é dela.`)
    expect(await feito(e.linhas(b)), 'a marca da 3.0 de b').toContain(`b mexe em arquivo que a já mudou: 3.0 (${ARQUIVO_COMUM}).`)
    const deA = await e.linhas(a, 'partida', '2', '4')
    expect(deA.codigo, 'a partida de a com a avulsa na espera').toBe(1)
    expect(deA.texto, 'o motivo da recusa de a').toContain(`a correção ${AVULSA} espera linha desde`)
    await feito(e.linhas(e.terreo, 'avulsa', '2', avulsa))
    expect(e.registro().espera, 'a espera gravada').toEqual([])
    await ocupadas(['tarefa 5.0 de a', `correção avulsa ${AVULSA}`, 'tarefa 6.0 de a'])
  })

  etapa(4, 'as duas criam migration, pedem o número da decisão antes de escrever e mexem no mesmo ponto do mapa', async () => {
    const numeros = [await feito(e.maquina(a, 'decisao', 'o que a spec a guarda')), await feito(e.maquina(b, 'decisao', 'o que a spec b guarda'))]
    expect(numeros, 'dois números, sem nenhum escrito').toEqual(['D91\n', 'D92\n'])

    e.entregar('a', 1, 5, (checkout) => {
      // A de `a` é gerada depois da de `b`: o `when` dela é o maior.
      e.criarMigration(checkout, '0001_alfa', 'alfa', 3000)
      e.acrescentar(checkout, 'docs/lgpd.md', LINHA_DE_A)
      e.acrescentar(checkout, 'docs/decisoes.md', '\n**D91 — o que a spec a guarda.**\n')
    })
    await encontrar('a', 1)
    await partir('a', 1, 4)
    e.entregar('a', 3, 6)
    expect(await encontrar('a', 3)).toContain('Avise o Orquestrador 2: b tem tarefa pronta para partir (3.0, 4.0).')

    await partir('b', 3, 3)
    e.entregar('b', 3, 3, (checkout) => {
      e.criarMigration(checkout, '0004_gama', 'gama', 2000)
      e.acrescentar(checkout, 'docs/lgpd.md', LINHA_DE_B)
      e.acrescentar(checkout, 'docs/decisoes.md', '\n**D92 — o que a spec b guarda.**\n')
      e.escrever(checkout, 'docs/interface.md', interfaceCom(FRASE_DE_B))
    })
    await encontrar('b', 3)
    await ocupadas(['tarefa 4.0 de a', `correção avulsa ${AVULSA}`, 'livre'])
  })

  etapa(5, '`a` pousa; `b` é recusada enquanto a vez é de `a`, e a vez se solta no térreo, sem o andar', async () => {
    e.entregar('a', 1, 4)
    await encontrar('a', 1)
    await feito(e.linhas(a, 'fechar'))
    await feito(e.pouso(a, 'validar'))
    e.escrever(a, 'tasks/prd-a/validacao.md', `# Validação\n\n**Commit validado:** \`${e.git(a, 'rev-parse', '--short', 'HEAD')}\`\n**Veredito: APROVADA**\n`)
    e.commitar(a, 'Valida a')
    e.esteiraVerde(a)
    await feito(e.pouso(a, 'validar', '--fim', 'a'))
    await feito(e.pouso(a, 'conferir'))
    await feito(e.pouso(a, 'pegar'))

    const deB = await e.pouso(b, 'pegar')
    expect(deB.codigo).toBe(1)
    expect(deB.texto, 'o motivo da recusa de b').toContain('a vez do pouso é de a, desde')

    e.pousar('spec/a')
    e.desfazerAndares(a, e.andarDaLinha('a', 1), e.andarDaLinha('a', 2), e.andarDaLinha('a', 3))
    await feito(e.pouso(e.terreo, 'soltar', 'a', '--pousou'))
    expect(e.registro().pouso, 'a vez depois do pouso de a').toBeNull()
  })

  etapa(6, '`b` traz a `develop`, os documentos se juntam, e o `juntar` conserta a migration que a guarda acusa', async () => {
    const antes = await e.pouso(b, 'conferir')
    expect(antes.codigo).toBe(1)
    expect(antes.texto).toContain('não está no HEAD')

    expect(await feito(e.pouso(b, 'trazer'))).toContain(`Linhas que entraram em docs/lgpd.md:\n${LINHA_DE_A}`)
    expect(e.ler(b, 'docs/lgpd.md'), 'o mapa com as duas linhas').toBe(LGPD_DAS_DUAS)
    expect(e.ler(b, 'docs/decisoes.md')).toBe(DECISOES_DAS_DUAS)

    const acusada = await e.migrations(b, 'conferir')
    expect(acusada.codigo).toBe(1)
    expect(acusada.texto).toContain('0004_gama: `when` que não passa o de 0001_alfa')
    await feito(e.migrations(b, 'juntar'))
    const consertada = await e.migrations(b, 'conferir')
    expect([consertada.codigo, consertada.texto], 'a guarda depois do juntar').toEqual([0, 'Diário e reservas de migration certos.\n'])
    expect(e.diario(b).map((entrada) => entrada.tag)).toEqual(['0000_base', '0001_alfa', '0004_gama'])
    e.commitar(b, 'Junta as migrations (correção junta-de-b)\n\nRevisões: revisor-geral APROVADO (1ª rodada)')
  })

  etapa(7, 'a avulsa pousa, e o `trazer` de `b` dá conflito na frase que as duas alteraram', async () => {
    e.escrever(avulsa, 'docs/interface.md', interfaceCom(FRASE_DA_AVULSA))
    e.escrever(avulsa, 'apps/api/aviso.ts', 'export const aviso = 1\n')
    e.commitar(avulsa, `Conserta (correção ${AVULSA})\n\nRevisões: revisor-geral APROVADO (1ª rodada)`)
    e.git(avulsa, 'push', '-q', 'origin', `correcao/${AVULSA}`)
    await feito(e.linhas(avulsa, 'conferir'))
    await feito(e.pouso(avulsa, 'trazer'))
    e.esteiraVerde(avulsa)
    await feito(e.pouso(avulsa, 'pegar'))
    e.pousar(`correcao/${AVULSA}`)
    await feito(e.pouso(e.terreo, 'soltar', AVULSA, '--pousou'))
    await feito(e.linhas(e.terreo, 'avulsa', '--soltar', AVULSA))
    // Lido antes de o andar sumir, que soltaria a linha de qualquer jeito.
    expect(ocupantesNoQuadro(await feito(e.linhas(b)), 'b'), 'a linha da avulsa depois de solta').toEqual(['livre', 'livre', 'livre'])
    e.desfazerAndares(avulsa)

    const antes = e.git(b, 'rev-parse', 'HEAD')
    const emConflito = await e.pouso(b, 'trazer')
    expect([emConflito.codigo, emConflito.texto], 'o conflito de b').toEqual([4, 'CONFLITO ao trazer a origin/develop: nada mudou. É parada do Joaquim. Em conflito:\ndocs/interface.md\n'])
    expect([e.git(b, 'rev-parse', 'HEAD'), e.git(b, 'status', '--porcelain'), existsSync(join(e.git(b, 'rev-parse', '--absolute-git-dir'), 'MERGE_HEAD'))]).toEqual([antes, '', false])

    // Consertada: `b` fica com a frase que chegou.
    writeFileSync(join(b, 'docs/interface.md'), interfaceCom(FRASE_DA_AVULSA))
    e.commitar(b, 'Fica com a frase que chegou')
    await feito(e.pouso(b, 'trazer'))
    expect(e.ler(b, 'docs/interface.md')).toBe(interfaceCom(FRASE_DA_AVULSA))
  })

  etapa(8, '`b` pousa: a `develop` tem o trabalho das duas, e nada sobra', async () => {
    await partir('b', 1, 4)
    e.entregar('b', 1, 4)
    await encontrar('b', 1)
    expect(ocupantesNoQuadro(await feito(e.linhas(b)), 'b'), 'nenhuma linha sobra').toEqual(['livre', 'livre', 'livre'])
    await feito(e.linhas(b, 'fechar'))
    e.esteiraVerde(b)
    await feito(e.pouso(b, 'validar'))
    e.escrever(b, 'tasks/prd-b/validacao.md', `# Validação\n\n**Commit validado:** \`${e.git(b, 'rev-parse', '--short', 'HEAD')}\`\n**Veredito: APROVADA**\n`)
    e.commitar(b, 'Valida b')
    e.esteiraVerde(b)
    await feito(e.pouso(b, 'validar', '--fim', 'b'))
    await feito(e.pouso(b, 'conferir'))
    await feito(e.pouso(b, 'pegar'))
    e.pousar('spec/b')
    e.desfazerAndares(b, e.andarDaLinha('b', 1), e.andarDaLinha('b', 3))
    await feito(e.pouso(e.terreo, 'soltar', 'b', '--pousou'))

    const { pouso, validacao, espera, specs } = e.registro()
    expect({ pouso, validacao, espera }, 'nenhuma vez nem espera').toEqual({ pouso: null, validacao: null, espera: [] })
    expect(specs.map((spec) => [spec.funcionalidade, spec.pousada]).sort(), 'as duas pousadas').toEqual([
      ['a', true],
      ['b', true],
    ])

    const doTrabalho = e.git(e.terreo, 'ls-files', 'apps').split('\n')
    expect(doTrabalho).toEqual([
      'apps/api/aviso.ts',
      ARQUIVO_DE_B,
      'apps/api/b/quatro.ts',
      ARQUIVO_COMUM,
      'apps/web/a-cinco.ts',
      'apps/web/a-dois.ts',
      'apps/web/a-seis.ts',
    ])
    expect(e.ler(e.terreo, ARQUIVO_COMUM), 'a 3.0 das duas no mesmo arquivo').toBe(parteDeCada(3, 3))
    expect(e.ler(e.terreo, ARQUIVO_DE_B), 'a 4.0 de a e a 2.0 de b no mesmo arquivo').toBe(parteDeCada(4, 2))
    expect(e.ler(e.terreo, 'docs/lgpd.md')).toBe(LGPD_DAS_DUAS)
    expect(e.ler(e.terreo, 'docs/decisoes.md')).toBe(DECISOES_DAS_DUAS)
    expect(e.ler(e.terreo, 'docs/interface.md')).toBe(interfaceCom(FRASE_DA_AVULSA))
    expect(e.diario(e.terreo).map((entrada) => entrada.tag)).toEqual(['0000_base', '0001_alfa', '0004_gama'])
  })
})
