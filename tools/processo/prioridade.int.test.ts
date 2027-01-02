// A prioridade entre as specs pela linha de comando (X9, tarefa 2.0): as corridas entre os encontros e as partidas das duas, em
// processos separados, com a ordem forçada (`cenarios.md`, parte C), e o que o encontro diz a quem conduz.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { andaresComOrigem, documento, encontroPreso, limparAndares, rodar, segundaSpec, TASKS, travaDaMaquinaNaMao, type Andares } from './andares-de-teste.ts'
import { lerQuadro, marcarTarefaFeita, partida, type Resultado, segurar, soltar } from './linhas.ts'
import { dono } from './maquina.ts'

async function passa(comando: Promise<Resultado>): Promise<void> {
  const resultado = await comando
  expect(resultado.codigo, resultado.texto).toBe(0)
}

const linhaDe = (raiz: string, numero: number) => lerQuadro(raiz)?.linhas.find((linha) => linha.numero === numero)

function commitar(a: Andares, raiz: string, arquivos: Record<string, string>) {
  for (const [arquivo, conteudo] of Object.entries(arquivos)) a.escrever(raiz, arquivo, conteudo)
  a.git(raiz, 'add', '-A')
  a.git(raiz, 'commit', '-q', '-m', 'Muda o plano')
}

// O `rodar` liga a verificação de mentira, e a saída de todo comando começa pelo aviso dela: por isso as recusas se procuram
// dentro do texto.

/** O que o Implementador de `b` entrega na linha dela: o código, a lista marcada e o commit com a marca e as revisões. */
function entregarDeB(a: Andares, checkout: string, numero: number) {
  const lista = join(checkout, 'tasks/prd-b/tasks.md')
  writeFileSync(lista, marcarTarefaFeita(readFileSync(lista, 'utf8'), numero))
  a.escrever(checkout, `apps/api/b${String(numero)}.ts`, 'b\n')
  a.git(checkout, 'add', '-A')
  a.git(checkout, 'commit', '-q', '-m', `Entrega (tarefa ${String(numero)}.0)\n\nRevisões: revisor-geral APROVADO (1ª rodada)`)
}

describe('a última linha e as duas specs', () => {
  afterEach(limparAndares)

  it.each(['a correção primeiro', 'a tarefa primeiro'])('C1. a correção da atual e a tarefa da seguinte pela última linha: uma recebe (%s)', async (ordem) => {
    const a = await andaresComOrigem([1, 2, 3])
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, '3'))
    const b = await segundaSpec(a, [3])
    const comandos = [() => rodar(a.spec, ['partida', '3', 'correcao:x']), () => rodar(b.raiz, ['partida', '3', '2'])]
    const trava = await travaDaMaquinaNaMao(a.spec)
    const rodando = []
    for (const comando of ordem === 'a correção primeiro' ? comandos : [...comandos].reverse()) {
      const execucao = comando()
      await trava.entrou(execucao)
      rodando.push(execucao)
    }
    await trava.soltar()
    const saidas = await Promise.all(rodando.map((execucao) => execucao.terminou))
    expect(saidas.map((saida) => saida.codigo).sort()).toEqual([0, 1])
    expect(saidas.find((saida) => saida.codigo === 1)?.texto).toContain('a linha 3 está com')
    const venceuACorrecao = linhaDe(a.spec, 3)?.correcao === 'x'
    expect(linhaDe(b.raiz, 3)?.tarefa).toBe(venceuACorrecao ? null : 2)
  })

  it('a linha que a seguinte solta vai para a atual quando ela volta a ter tarefa, e nenhuma em curso muda (RF6.5)', async () => {
    const a = await andaresComOrigem([1, 2, 3])
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, 'correcao:x'))
    await passa(segurar(a.spec, '3', 'ainda não'))
    const b = await segundaSpec(a, [3])
    await passa(partida(b.raiz, 3, '2'))
    await passa(soltar(a.spec, '3'))
    const emCurso = [linhaDe(a.spec, 1), linhaDe(a.spec, 2)]
    expect((await rodar(b.raiz, ['abandonar', '3']).terminou).codigo).toBe(0)
    const daSeguinte = await rodar(b.raiz, ['partida', '3', '3']).terminou
    expect([daSeguinte.codigo, daSeguinte.texto]).toEqual([1, expect.stringContaining('RECUSADO: exemplo é a atual e tem a 3.0 pronta para esta linha.\n') as string])
    const daAtual = await rodar(a.spec, ['partida', '3', '3']).terminou
    expect(daAtual.codigo, daAtual.texto).toBe(0)
    expect([linhaDe(a.spec, 1), linhaDe(a.spec, 2)]).toEqual(emCurso)
  })
})

describe('o encontro de uma spec e a partida da outra', () => {
  afterEach(limparAndares)

  // A 3.0 e a 4.0 esperam a 2.0 e correm juntas: o encontro da 2.0 libera as duas.
  const DUAS_ESPERAM_A_2 = TASKS.replace('| 3.0 | 1.0 | — |', '| 3.0 | 2.0 | — |').replace('| 4.0 | 2.0 | — |', '| 4.0 | 2.0 | 3.0 |')

  async function atualComA2Entregue() {
    const a = await andaresComOrigem([1, 2, 3])
    commitar(a, a.spec, { 'tasks/prd-exemplo/tasks.md': DUAS_ESPERAM_A_2, 'tasks/prd-exemplo/4_task.md': documento(4, 'apps/web/c.ts') + '\n' })
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, 'correcao:x'))
    const b = await segundaSpec(a, [3])
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    return { a, b }
  }

  it('C9. o encontro antes: a tarefa liberada é vista, e a seguinte é recusada', async () => {
    const { a, b } = await atualComA2Entregue()
    const encontro = await rodar(a.spec, ['encontro', '1']).terminou
    expect(encontro.codigo, encontro.texto).toBe(0)
    const daSeguinte = await rodar(b.raiz, ['partida', '3', '2']).terminou
    expect([daSeguinte.codigo, daSeguinte.texto]).toEqual([1, expect.stringContaining('RECUSADO: exemplo é a atual e tem a 3.0 pronta para esta linha.\n') as string])
  })

  it('C9. o encontro preso na verificação: a seguinte parte, e a atual leva a próxima linha', async () => {
    const { a, b } = await atualComA2Entregue()
    const parado = await encontroPreso(a.base, a.spec, 1)
    const daSeguinte = await rodar(b.raiz, ['partida', '3', '2']).terminou
    expect(daSeguinte.codigo, daSeguinte.texto).toBe(0)
    parado.soltar()
    expect((await parado.terminou).codigo).toBe(0)
    const daAtual = await rodar(a.spec, ['partida', '1', '3']).terminou
    expect(daAtual.codigo, daAtual.texto).toBe(0)
  })

  it('C10. a partida da seguinte na mesma linha é recusada até o encontro terminar', async () => {
    const a = await andaresComOrigem([1, 2])
    const b = await segundaSpec(a, [1])
    await passa(partida(a.spec, 1, '2'))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    const parado = await encontroPreso(a.base, a.spec, 1)
    const durante = await rodar(b.raiz, ['partida', '1', '2']).terminou
    expect([durante.codigo, durante.texto]).toEqual([1, expect.stringContaining('RECUSADO: a linha 1 está com a tarefa 2.0 de exemplo. Livre: 2, 3.\n') as string])
    parado.soltar()
    expect((await parado.terminou).codigo).toBe(0)
    const depois = await rodar(b.raiz, ['partida', '1', '2']).terminou
    expect(depois.codigo, depois.texto).toBe(0)
  })

  it('C11. a verificação do encontro não prende a partida da outra noutra linha', async () => {
    const a = await andaresComOrigem([1, 2])
    const b = await segundaSpec(a, [3])
    await passa(partida(a.spec, 1, '2'))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    const parado = await encontroPreso(a.base, a.spec, 1)
    const daSeguinte = await rodar(b.raiz, ['partida', '3', '2'], { EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS: '3000' }).terminou
    expect(daSeguinte.codigo, daSeguinte.texto).toBe(0)
    expect(parado.jaSaiu()).toBe(false)
    parado.soltar()
    expect((await parado.terminou).codigo).toBe(0)
  })

  it('o encontro de `b` cita o Orquestrador de `exemplo` quando ela tem tarefa pronta, e não cita sem ela (RF6.21)', async () => {
    const a = await andaresComOrigem([1, 2])
    const b = await segundaSpec(a, [3])
    await passa(dono(a.spec, 'exemplo', 'Orquestrador'))
    await passa(dono(a.spec, 'b', 'Orquestrador 2'))
    const checkout = b.checkouts.get(3) ?? ''
    await passa(partida(b.raiz, 3, '2'))
    entregarDeB(a, checkout, 2)
    const comPronta = await rodar(b.raiz, ['encontro', '3']).terminou
    expect(comPronta.codigo, comPronta.texto).toBe(0)
    expect(comPronta.texto).toContain('\nAvise o Orquestrador: exemplo tem tarefa pronta para partir (2.0, 3.0).\n')
    expect(comPronta.texto).not.toContain('Avise o Orquestrador 2')
    await passa(segurar(a.spec, 'tudo', 'parada'))
    await passa(partida(b.raiz, 3, '3'))
    entregarDeB(a, checkout, 3)
    const semPronta = await rodar(b.raiz, ['encontro', '3']).terminou
    expect(semPronta.codigo, semPronta.texto).toBe(0)
    expect(semPronta.texto).not.toContain('Avise')
    // Sem aviso, nem a linha dele: entre o push e o quadro há uma linha em branco só.
    expect(semPronta.texto).not.toContain('\n\n\n')
  })
})
