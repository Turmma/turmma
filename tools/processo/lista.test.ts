// A conferência da lista (X9, RF15). As duas listas reais de `__fixtures__/listas/` são cópia da árvore: o `tasks.md`
// inteiro e, de cada `N_task.md`, o cabeçalho e os "Arquivos previstos". As pequenas, montadas aqui, isolam uma regra cada.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { conferirLista } from './lista.ts'

const FIXTURES = join(import.meta.dirname, '__fixtures__', 'listas')
const CLI = join(import.meta.dirname, 'lista.ts')
const F7 = 'chat-e-ferramentas-professor'
const TELAS = 'telas-do-professor'

const pastas: string[] = []
afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true })
})

function raizVazia(): string {
  const raiz = mkdtempSync(join(tmpdir(), 'lista-'))
  pastas.push(raiz)
  return raiz
}

function daArvore(funcionalidade: string): string {
  const raiz = raizVazia()
  cpSync(join(FIXTURES, funcionalidade), join(raiz, 'tasks', `prd-${funcionalidade}`), { recursive: true })
  return raiz
}

interface Tarefa {
  depende?: number[]
  arquivos?: string[]
  porte?: 'pequeno' | 'grande'
}

/** Uma lista `x` com as tarefas na ordem, todas autorizadas em paralelo entre si. */
function lista(tarefas: Tarefa[], extra = ''): string {
  const raiz = raizVazia()
  const pasta = join(raiz, 'tasks', 'prd-x')
  mkdirSync(pasta, { recursive: true })
  const numeros = tarefas.map((_, indice) => indice + 1)
  const linhas = tarefas.map((tarefa, indice) => {
    const depende = (tarefa.depende ?? []).map((numero) => `${String(numero)}.0`).join(', ') || '—'
    const paralelas = numeros.filter((numero) => numero !== indice + 1).map((numero) => `${String(numero)}.0`).join(', ') || '—'
    return `| ${String(indice + 1)}.0 | ${depende} | ${paralelas} |`
  })
  const conteudo = [
    '# Tarefas',
    '',
    extra,
    '## Lista',
    '',
    ...numeros.map((numero) => `- [ ] **${String(numero)}.0 — a ${String(numero)}**`),
    '',
    '## Dependências e paralelismo',
    '',
    '| Tarefa | Depende de | Pode correr em paralelo com |',
    '|---|---|---|',
    ...linhas,
    '',
  ].join('\n')
  writeFileSync(join(pasta, 'tasks.md'), conteudo)
  for (const [indice, tarefa] of tarefas.entries()) {
    const arquivos = (tarefa.arquivos ?? [`apps/web/t${String(indice + 1)}.ts`]).map((arquivo) => `| \`${arquivo}\` | novo |`)
    writeFileSync(
      join(pasta, `${String(indice + 1)}_task.md`),
      [`# Tarefa ${String(indice + 1)}.0`, '', `**Porte:** ${tarefa.porte ?? 'pequeno'}`, '', '## Arquivos previstos', '', '| Arquivo | Novo ou alterado |', '|---|---|', ...arquivos, ''].join('\n'),
    )
  }
  return raiz
}

/** A cadeia de uma tarefa só: uma corre, duas linhas ficam paradas. */
const estreita = (extra = '') => lista([{}, { depende: [1] }], extra)

describe('as listas da árvore', () => {
  it('a F7 é acusada, com a cadeia, o arquivo que enfileira e as linhas paradas, e a saída diz o que fazer', () => {
    const resultado = conferirLista(daArvore(F7), F7)
    expect(resultado.codigo).toBe(1)
    // A saída inteira, linha a linha. Fica em arquivo porque cita um caminho real da árvore, dado da lista copiada.
    expect(`${resultado.texto}\n`).toBe(readFileSync(join(FIXTURES, F7, 'saida-do-lista.txt'), 'utf8'))
  })

  it('a de telas-do-professor passa', () => {
    const resultado = conferirLista(daArvore(TELAS), TELAS)
    expect(resultado.codigo).toBe(0)
    expect(resultado.texto.split('\n')).toEqual([
      `Lista de ${TELAS}: 14 tarefas em 3 linhas, com 145 min por tarefa grande e 105 por pequena`,
      'Cadeia mais longa: 1.0 → 2.0 → 3.0 → 5.0 → 6.0 → 11.0 (6 tarefas, 790 min)',
      'Linhas paradas no último terço: 0,7 de 3, em média',
      'Arquivo que enfileira no último terço: nenhum',
    ])
  })
})

describe('o fim estreito', () => {
  it('com uma linha parada, em média, passa; com duas, é recusado', () => {
    const duas = conferirLista(lista([{}, {}]), 'x')
    expect(duas).toMatchObject({ codigo: 0 })
    expect(duas.texto).toContain('Linhas paradas no último terço: 1,0 de 3')
    const uma = conferirLista(estreita(), 'x')
    expect(uma).toMatchObject({ codigo: 1 })
    expect(uma.texto).toContain('Linhas paradas no último terço: 2,0 de 3')
  })

  it('com o motivo escrito, passa e mostra o motivo', () => {
    const resultado = conferirLista(estreita('**Fim estreito:** `motor.ts` não se divide\n'), 'x')
    expect(resultado.codigo).toBe(0)
    expect(resultado.texto.split('\n').at(-1)).toBe('Fim estreito aceito: `motor.ts` não se divide')
  })

  it('o rótulo sem motivo, ou citado no meio de uma frase, não vale', () => {
    expect(conferirLista(estreita('**Fim estreito:**   \n'), 'x').codigo).toBe(1)
    expect(conferirLista(estreita('A linha **Fim estreito:** diz o motivo\n'), 'x').codigo).toBe(1)
  })

  it('o arquivo citado é o que segura no último terço, e não o que segurou no começo', () => {
    // A 1.0 e a 2.0 dividem o arquivo no começo; o último terço é a 3.0 sozinha, na cadeia.
    const resultado = conferirLista(lista([{ arquivos: ['apps/web/x.ts'] }, { arquivos: ['apps/web/x.ts'] }, { depende: [2] }]), 'x')
    expect(resultado.texto).toContain('Arquivo que enfileira no último terço: nenhum')
  })

  /** Três em fila pelo mesmo arquivo: a 1.0, grande, empurra a 3.0 esperando a 2.0 para dentro do último terço. */
  const emFila = (primeira: string[], segunda: string[], terceira: string[]) =>
    lista([{ arquivos: primeira, porte: 'grande' }, { arquivos: segunda }, { arquivos: terceira }])

  it('só cita quem está pronta e esperando: a entregue, a que corre e a que espera dependência ficam de fora', () => {
    const arquivos = ['apps/web/x.ts']
    const resultado = conferirLista(lista([{ arquivos, porte: 'grande' }, { arquivos, depende: [1] }, { arquivos, depende: [2] }]), 'x')
    expect(resultado.texto).toContain('Arquivo que enfileira no último terço: nenhum')
  })

  it('quem espera por mexer no contrato compartilhado, sem arquivo em comum, não cita arquivo nenhum', () => {
    const resultado = conferirLista(emFila(['packages/shared/src/a.ts'], ['packages/shared/src/b.ts'], ['packages/shared/src/c.ts']), 'x')
    expect(resultado.texto).toContain('Linhas paradas no último terço: 2,0 de 3')
    expect(resultado.texto).toContain('Arquivo que enfileira no último terço: nenhum')
  })

  it('soma o tempo de cada espera: duas mais curtas pelo mesmo arquivo pesam mais que uma longa por outro', () => {
    // Sete grandes em cadeia põem no último terço a fila do `x` (8.0 a 10.0, duas esperando) e depois a do `y` (11.0 e 12.0).
    const antes: Tarefa[] = Array.from({ length: 7 }, (_, indice) => ({ porte: 'grande', depende: indice === 0 ? [] : [indice] }))
    const doX: Tarefa = { arquivos: ['apps/web/x.ts'], depende: [7] }
    const doY: Tarefa = { arquivos: ['apps/web/y.ts'], depende: [10] }
    const resultado = conferirLista(lista([...antes, doX, doX, doX, { ...doY, porte: 'grande' }, doY]), 'x')
    expect(resultado.texto).toContain('Arquivo que enfileira no último terço: apps/web/x.ts')
  })

  it('no empate entre dois arquivos de código, cita o primeiro pelo nome', () => {
    const arquivos = ['apps/web/z.ts', 'apps/web/a.ts']
    const resultado = conferirLista(emFila(arquivos, arquivos, arquivos), 'x')
    expect(resultado.texto).toContain('Arquivo que enfileira no último terço: apps/web/a.ts')
  })

  it('o arquivo que segura é citado no lugar da pasta que o cobre', () => {
    const arquivo = ['apps/web/painel/Mensagens.tsx']
    const resultado = conferirLista(emFila(arquivo, ['apps/web/painel/'], arquivo), 'x')
    expect(resultado.texto).toContain('Arquivo que enfileira no último terço: apps/web/painel/Mensagens.tsx')
  })

  it('no empate, cita o código, e não o teste dele nem o documento', () => {
    // Os três vêm antes do código na ordem alfabética.
    const arquivos = ['apps/web/Painel.test.tsx', 'apps/web/Leia.md', 'e2e/painel.spec.ts', 'tools/painel.ts']
    const resultado = conferirLista(emFila(arquivos, arquivos, arquivos), 'x')
    expect(resultado.texto).toContain('Arquivo que enfileira no último terço: tools/painel.ts')
  })
})

describe('o que não se mede', () => {
  it('ciclo é recusa, com as tarefas que nunca partem', () => {
    expect(conferirLista(lista([{}, { depende: [3] }, { depende: [2] }]), 'x')).toEqual({ codigo: 1, texto: 'RECUSADO: há ciclo nas dependências: 2.0, 3.0 nunca partem' })
  })

  it('dependência que não está na lista é recusa', () => {
    expect(conferirLista(lista([{}, { depende: [7] }]), 'x')).toEqual({ codigo: 1, texto: 'RECUSADO: a 2.0 depende de 7.0, que não está na lista' })
  })

  it('funcionalidade sem tarefa e tarefa sem documento são recusa', () => {
    expect(conferirLista(raizVazia(), 'x')).toEqual({ codigo: 1, texto: 'RECUSADO: não há tarefa em tasks/prd-x/tasks.md' })
    const raiz = lista([{}, {}])
    rmSync(join(raiz, 'tasks', 'prd-x', '2_task.md'))
    expect(conferirLista(raiz, 'x')).toEqual({ codigo: 1, texto: 'RECUSADO: a 2.0 não tem 2_task.md, de onde vêm o porte e os arquivos' })
  })
})

describe('como comando', () => {
  const rodar = (raiz: string, ...argumentos: string[]) => spawnSync(process.execPath, [CLI, ...argumentos], { cwd: raiz, encoding: 'utf8' })

  it('sai 0 na lista que passa e 1 na acusada ou sem a funcionalidade', () => {
    const passa = rodar(daArvore(TELAS), TELAS)
    expect(passa.status).toBe(0)
    expect(passa.stdout).toContain('Linhas paradas no último terço: 0,7 de 3')
    expect(rodar(daArvore(F7), F7).status).toBe(1)
    const sem = rodar(raizVazia())
    expect(sem.status).toBe(1)
    expect(sem.stdout).toBe('RECUSADO: use `lista.ts <funcionalidade>`\n')
  })
})
