import { readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import configuracao from '../../vitest.config.ts'
import { limiteDeTrabalhadores } from '../testes/limite-de-trabalhadores.ts'

// A unidade do portão caiu em "Test timed out" quatro corridas seguidas, em conjuntos de casos que mudavam, com a carga da máquina
// entre 7 e 40 em 12 núcleos e só o Vitest rodando. Parte da unidade sobe processo e build de verdade (o build da web, o
// `npm run lint`, o `size-limit`, os CLIs de `tools/`), e cada um já usa vários núcleos: um trabalhador por núcleo satura a máquina, e o
// caso que levava uns segundos livre passava de 5 s. Dois fatos mantêm isso longe: o limite de trabalhadores e o prazo próprio de quem sobe
// processo. O resto da suíte continua no padrão do Vitest (5 s): unidade lenta de verdade tem de aparecer.

const RAIZ = join(import.meta.dirname, '../..')

interface ProjetoDoVitest {
  test?: { name?: string; maxWorkers?: number; fileParallelism?: boolean; sequence?: { groupOrder?: number } }
}

const projetos = (configuracao as { test?: { projects?: ProjetoDoVitest[] } }).test?.projects ?? []
const projeto = (nome: string): ProjetoDoVitest | undefined => projetos.find((candidato) => candidato.test?.name === nome)

describe('a unidade não satura a máquina', () => {
  it('o projeto unidade usa exatamente o limite de trabalhadores da máquina', () => {
    const unidade = projeto('unidade')
    expect(unidade, 'o projeto unidade existe na configuração').toBeDefined()
    expect(unidade?.test?.maxWorkers, 'sem maxWorkers o Vitest usa um trabalhador por núcleo menos um').toBe(limiteDeTrabalhadores(availableParallelism()))
  })

  it('projetos que rodam em paralelo no mesmo groupOrder declaram o mesmo maxWorkers: o Vitest 5 recusa o contrário e o `npm test` nem começa', () => {
    // `integracao` e `infra` têm `fileParallelism: false` (um trabalhador) e ficam de fora; `unidade` e `processo` rodam em paralelo.
    const emParalelo = projetos.filter((candidato) => candidato.test?.fileParallelism !== false)
    expect(emParalelo.map((candidato) => candidato.test?.name)).toEqual(expect.arrayContaining(['unidade', 'processo']))
    const porGrupo = new Map<number, ProjetoDoVitest[]>()
    for (const candidato of emParalelo) {
      const grupo = candidato.test?.sequence?.groupOrder ?? 0
      porGrupo.set(grupo, [...(porGrupo.get(grupo) ?? []), candidato])
    }
    for (const [grupo, doGrupo] of porGrupo) {
      const limites = new Set(doGrupo.map((candidato) => candidato.test?.maxWorkers))
      expect(limites.size, `groupOrder ${String(grupo)}: ${doGrupo.map((candidato) => `${String(candidato.test?.name)}=${String(candidato.test?.maxWorkers)}`).join(', ')}`).toBe(1)
    }
  })
})

describe('quem sobe processo ou build declara o próprio prazo', () => {
  // [arquivo, título do describe]. O prazo é o de um travamento, e não o da velocidade da máquina: 30 s é o piso.
  const QUEM_SOBE_PROCESSO: [string, string][] = [
    ['apps/web/chunk-names.test.ts', 'o build de verdade da web'],
    ['tools/ci/scripts.test.ts', 'scripts ci:* reais'],
    ['tools/ci/conferir-entregas.test.ts', 'ci:conferir-entregas, a terceira camada do RF14'],
    ['tools/ci/esteira.test.ts', 'esteira do GitHub (.github/workflows/ci.yml)'],
    ['tools/ci/medir.test.ts', 'o script que o job `medir` roda'],
    ['tools/guardas/filtros-casam.test.ts', 'nenhum filtro casa vazio (X8)'],
    ['tools/guardas/guardas.test.ts', 'tamanho com catraca (RF11, R37)'],
    ['tools/processo/harness/aviso-de-sessao.test.ts', 'o hook de entrada com o prefixo /seguir (RF29)'],
    ['tools/processo/hook-portao.test.ts', 'o hook do portão que não carrega bloqueia o Bash'],
    ['tools/processo/hook-portao.test.ts', 'o hook nega o desvio do git hook e a linha Fora do processo (RF14)'],
    ['tools/processo/hook-portao.test.ts', 'o Write não reescreve documento que já tem a seção "Revisões"'],
    ['tools/processo/hook-portao.test.ts', 'o hook recusa o laço de espera com pgrep -f'],
    ['tools/processo/linhas.test.ts', 'partida, encontro e fechamento, em repositórios de verdade'],
    ['tools/processo/mutacoes.test.ts', '--faltando, sobre uma árvore de verdade'],
    ['tools/processo/mutacoes.test.ts', 'o relatório da corrida: só o caso que rodou e falhou prova a cláusula'],
    ['tools/processo/portao-local.test.ts', 'o portão local como processo, num repositório de teste'],
    ['tools/processo/revisoes.test.ts', 'hooks sobre um repositório de verdade'],
    ['tools/ci/tamanho-web.test.ts', 'teto do bundle da web (.size-limit.json)'],
    ['tools/guardas/guardas.test.ts', 'processadores do worker: nenhuma afirmação de tipo (totais do expurgo, A0b)'],
    ['tools/guardas/guardas.test.ts', 'guarda desligada por comentário'],
    ['tools/guardas/guardas.test.ts', 'configuração das guardas'],
    ['tools/renomear/conferir.test.ts', 'conferir: a linha de comando'],
    ['tools/renomear/restos.test.ts', 'restos: a linha de comando'],
    ['tools/processo/revisoes.test.ts', 'achados separados por documento, com índice'],
  ]

  const escapar = (texto: string): string => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const numero = (texto: string | undefined): number => Number((texto ?? '0').replaceAll('_', ''))

  it.each(QUEM_SOBE_PROCESSO)('%s › %s', (arquivo, titulo) => {
    const fonte = readFileSync(join(RAIZ, arquivo), 'utf8')
    const declaracao = new RegExp(`describe\\('${escapar(titulo)}', \\{ timeout: ([\\d_]+) \\}`).exec(fonte)
    expect(declaracao, `${arquivo}: o describe "${titulo}" declara { timeout }`).not.toBeNull()
    expect(numero(declaracao?.[1])).toBeGreaterThanOrEqual(30_000)
  })

  it('no portão local como processo, o prazo do caso é maior que o do processo filho', () => {
    const fonte = readFileSync(join(RAIZ, 'tools/processo/portao-local.test.ts'), 'utf8')
    const doDescribe = /describe\('o portão local como processo, num repositório de teste', \{ timeout: ([\d_]+) \}/.exec(fonte)
    const doFilho = /encoding: 'utf8',\n\s+timeout: ([\d_]+),/.exec(fonte.slice(doDescribe?.index ?? fonte.length))
    expect(numero(doFilho?.[1])).toBeGreaterThan(0)
    expect(numero(doDescribe?.[1])).toBeGreaterThan(numero(doFilho?.[1]))
  })

  // [arquivo, início do título do caso, prazo mínimo]. O prazo está no fim do próprio `it`, e subiu porque o que ele roda (o `npm run lint`
  // inteiro, o `playwright --list` por fatia, o portão em vários processos) estourou o prazo anterior (240 s, 60 s e 30 s) com a máquina carregada.
  const CASOS_COM_PRAZO_PROPRIO: [string, string, number][] = [
    ['tools/guardas/catraca.test.ts', 'npm run lint está verde com a linha de base', 600_000],
    ['tools/ci/esteira.test.ts', 'o teto do e2e cobre a suíte que existe', 180_000],
    ['tools/processo/revisoes.test.ts', 'o portão da tarefa, rodado como processo, fica vermelho com produção sem bloco', 180_000],
    ['tools/processo/revisoes.test.ts', 'o conferir e o revisores veem a produção sem bloco', 180_000],
    ['tools/processo/revisoes.test.ts', 'o portão local, rodado como processo, não carimba o que a suíte editou', 180_000],
  ]

  it.each(CASOS_COM_PRAZO_PROPRIO)('%s › %s', (arquivo, titulo, minimo) => {
    const fonte = readFileSync(join(RAIZ, arquivo), 'utf8')
    const inicio = fonte.indexOf(`it('${titulo}`)
    expect(inicio, `${arquivo}: o caso "${titulo}" existe`).toBeGreaterThanOrEqual(0)
    const doCaso = fonte.slice(inicio).split(/\n {2}(?:it|describe)\(/)[0] ?? ''
    const prazos = [...doCaso.matchAll(/^ {2}\}, ([\d_]+)\)/gm)]
    expect(prazos, `${arquivo}: o caso "${titulo}" termina com o prazo`).toHaveLength(1)
    expect(numero(prazos[0]?.[1])).toBeGreaterThanOrEqual(minimo)
  })
})
