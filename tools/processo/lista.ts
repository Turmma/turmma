// A lista de tarefas conferida antes de sair (X9, RF15): termina larga, ou o fim vira fila?
//
//   node tools/processo/lista.ts <funcionalidade>
//
// Simula a construção em três linhas com o `distribuir` das linhas, o mesmo que decide a partida de verdade, e com o tempo
// mediano de uma tarefa grande e de uma pequena. Mostra a cadeia de dependências mais longa, quantas linhas ficam paradas
// no último terço do tempo e o arquivo que enfileira ali. Acima de uma linha parada, em média, recusa, a menos que o
// `tasks.md` diga o motivo.
//
// Existe porque a F7 terminou com as 18 tarefas quase em fila: várias mexiam no mesmo arquivo de tela, e a dependência
// sozinha não mostrava.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lerPorte } from './estado.ts'
import { distribuir, lerPlano, seSobrepoem, type TarefaDoPlano } from './linhas.ts'
import { MAXIMO_DE_LINHAS, recusa, type Resultado } from './quadro.ts'

/** As medianas da F7, em minutos. */
const MINUTOS_POR_PORTE = { grande: 145, pequeno: 105 } as const
const LINHAS_PARADAS_TOLERADAS = 1
const ROTULO_DO_FIM_ESTREITO = '**Fim estreito:**'

interface TarefaDaLista extends TarefaDoPlano {
  minutos: number
}

interface Cadeia {
  numeros: number[]
  minutos: number
}

interface Fim {
  /** Linhas paradas no último terço do tempo, em média. */
  paradas: number
  /** O arquivo em comum que mais tempo segurou, no último terço, tarefa com as dependências prontas. */
  enfileira: string | null
}

/** Um intervalo entre duas entregas: o que corre nele e o que, com as dependências prontas, não partiu. */
interface Trecho {
  de: number
  ate: number
  rodando: TarefaDaLista[]
  esperando: TarefaDaLista[]
}

const nome = (numero: number) => `${String(numero)}.0`

/** A tarefa que depende de número fora da lista nunca parte: é recusa, antes de qualquer conta. */
function dependenciaQueNaoExiste(plano: readonly TarefaDaLista[]): string | null {
  const numeros = new Set(plano.map((tarefa) => tarefa.numero))
  for (const tarefa of plano) {
    const falta = tarefa.dependeDe.filter((numero) => !numeros.has(numero))
    if (falta.length > 0) return `a ${nome(tarefa.numero)} depende de ${falta.map(nome).join(', ')}, que não está na lista`
  }
  return null
}

const maiorCadeia = (cadeias: readonly Cadeia[]) => cadeias.reduce<Cadeia>((maior, cadeia) => (cadeia.minutos > maior.minutos ? cadeia : maior), { numeros: [], minutos: 0 })

/** A cadeia de dependências que soma mais tempo. Só em lista que a simulação já percorreu: com ciclo, não acabaria. */
function cadeiaMaisLonga(plano: readonly TarefaDaLista[]): Cadeia {
  const ate = (tarefa: TarefaDaLista): Cadeia => {
    const antes = maiorCadeia(plano.filter((outra) => tarefa.dependeDe.includes(outra.numero)).map(ate))
    return { numeros: [...antes.numeros, tarefa.numero], minutos: antes.minutos + tarefa.minutos }
  }
  return maiorCadeia(plano.map(ate))
}

/**
 * As linhas pegam o que o `distribuir` daria, na ordem da lista, a cada entrega. Texto quando sobra tarefa e nenhuma
 * parte, que com toda dependência na lista é ciclo.
 */
function simular(plano: readonly TarefaDaLista[]): Trecho[] | string {
  const trechos: Trecho[] = []
  const feitas = new Set<number>()
  let correndo: { tarefa: TarefaDaLista; fim: number }[] = []
  let agora = 0
  while (feitas.size < plano.length) {
    const ociosas = Array.from({ length: MAXIMO_DE_LINHAS - correndo.length }, (_, indice) => indice + 1)
    // A lista se mede inteira, como se nada estivesse feito: o `feita` é o desta conta, e não a marca `[x]`.
    const { partidas } = distribuir(
      plano.map((tarefa) => ({ ...tarefa, feita: feitas.has(tarefa.numero) })),
      correndo.map((item) => item.tarefa.numero),
      ociosas,
    )
    for (const partida of partidas) {
      const tarefa = plano.find((candidata) => candidata.numero === partida.tarefa) as TarefaDaLista
      correndo.push({ tarefa, fim: agora + tarefa.minutos })
    }
    if (correndo.length === 0) return `há ciclo nas dependências: ${plano.filter((tarefa) => !feitas.has(tarefa.numero)).map((tarefa) => nome(tarefa.numero)).join(', ')} nunca partem`
    const proxima = Math.min(...correndo.map((item) => item.fim))
    const rodando = correndo.map((item) => item.tarefa)
    const esperando = plano.filter((tarefa) => !feitas.has(tarefa.numero) && !rodando.includes(tarefa) && tarefa.dependeDe.every((numero) => feitas.has(numero)))
    trechos.push({ de: agora, ate: proxima, rodando, esperando })
    agora = proxima
    for (const item of correndo) if (item.fim <= agora) feitas.add(item.tarefa.numero)
    correndo = correndo.filter((item) => item.fim > agora)
  }
  return trechos
}

/** Entre dois caminhos que se sobrepõem, o mais longo: o arquivo, e não a pasta que o cobre. */
function arquivosEmComum(uma: TarefaDaLista, outras: readonly TarefaDaLista[]): Set<string> {
  const comuns = new Set<string>()
  for (const outra of outras) {
    for (const arquivo of uma.arquivos) {
      for (const candidato of outra.arquivos) {
        if (seSobrepoem(arquivo, candidato)) comuns.add(arquivo.length >= candidato.length ? arquivo : candidato)
      }
    }
  }
  return comuns
}

/** Teste e documento andam junto do código que enfileira: no empate, o código é citado. */
const ehTesteOuDocumento = (arquivo: string) => /\.(test|spec)\.|\.md$/.test(arquivo)

function medirOFim(trechos: readonly Trecho[]): Fim {
  const duracao = trechos[trechos.length - 1]?.ate ?? 0
  // Em terços de minuto, para o começo do último terço ser inteiro e a média de uma linha parada dar exatamente 1.
  const comecoDoFim = 2 * duracao
  const pesos = new Map<string, number>()
  let paradas = 0
  for (const trecho of trechos) {
    const noFim = Math.max(0, 3 * trecho.ate - Math.max(3 * trecho.de, comecoDoFim))
    if (noFim === 0) continue
    paradas += noFim * (MAXIMO_DE_LINHAS - trecho.rodando.length)
    for (const tarefa of trecho.esperando) {
      for (const arquivo of arquivosEmComum(tarefa, trecho.rodando)) pesos.set(arquivo, (pesos.get(arquivo) ?? 0) + noFim)
    }
  }
  const [primeiro] = [...pesos].sort(
    ([um, pesoDoUm], [outro, pesoDoOutro]) =>
      pesoDoOutro - pesoDoUm || Number(ehTesteOuDocumento(um)) - Number(ehTesteOuDocumento(outro)) || um.localeCompare(outro),
  )
  return { paradas: paradas / duracao, enfileira: primeiro?.[0] ?? null }
}

/** O motivo escrito no `tasks.md`; `null` sem a linha, ou com o rótulo sem nada depois. */
function lerFimEstreito(conteudoTasks: string): string | null {
  const motivo = new RegExp(`^${ROTULO_DO_FIM_ESTREITO.replace(/\*/g, '\\*')}(.*)$`, 'm').exec(conteudoTasks)?.[1]?.trim()
  return motivo === undefined || motivo === '' ? null : motivo
}

const umaCasa = (numero: number) => numero.toFixed(1).replace('.', ',')

export function conferirLista(raiz: string, funcionalidade: string): Resultado {
  const pasta = join(raiz, 'tasks', `prd-${funcionalidade}`)
  const doPlano = lerPlano(raiz, funcionalidade)
  if (doPlano.length === 0) return recusa(`não há tarefa em tasks/prd-${funcionalidade}/tasks.md`)
  const plano: TarefaDaLista[] = []
  for (const tarefa of doPlano) {
    const documento = join(pasta, `${String(tarefa.numero)}_task.md`)
    if (!existsSync(documento)) return recusa(`a ${nome(tarefa.numero)} não tem ${String(tarefa.numero)}_task.md, de onde vêm o porte e os arquivos`)
    plano.push({ ...tarefa, minutos: MINUTOS_POR_PORTE[lerPorte(readFileSync(documento, 'utf8')).porte] })
  }
  const falta = dependenciaQueNaoExiste(plano)
  if (falta !== null) return recusa(falta)
  const trechos = simular(plano)
  if (typeof trechos === 'string') return recusa(trechos)
  const cadeia = cadeiaMaisLonga(plano)
  const { paradas, enfileira } = medirOFim(trechos)
  const relatorio = [
    `Lista de ${funcionalidade}: ${String(plano.length)} tarefas em ${String(MAXIMO_DE_LINHAS)} linhas, com ${String(MINUTOS_POR_PORTE.grande)} min por tarefa grande e ${String(MINUTOS_POR_PORTE.pequeno)} por pequena`,
    `Cadeia mais longa: ${cadeia.numeros.map(nome).join(' → ')} (${String(cadeia.numeros.length)} tarefas, ${String(cadeia.minutos)} min)`,
    `Linhas paradas no último terço: ${umaCasa(paradas)} de ${String(MAXIMO_DE_LINHAS)}, em média`,
    `Arquivo que enfileira no último terço: ${enfileira ?? 'nenhum'}`,
  ]
  if (paradas <= LINHAS_PARADAS_TOLERADAS) return { codigo: 0, texto: relatorio.join('\n') }
  const motivo = lerFimEstreito(readFileSync(join(pasta, 'tasks.md'), 'utf8'))
  if (motivo !== null) return { codigo: 0, texto: [...relatorio, `Fim estreito aceito: ${motivo}`].join('\n') }
  return recusa(
    [
      `fim estreito, com mais de uma linha parada no último terço. Redesenhe a lista, ou escreva no tasks.md \`${ROTULO_DO_FIM_ESTREITO} <arquivo e por que não se divide>\`.`,
      ...relatorio,
    ].join('\n'),
  )
}

if (import.meta.filename === process.argv[1]) {
  const funcionalidade = process.argv[2]
  const resultado = funcionalidade === undefined ? recusa('use `lista.ts <funcionalidade>`') : conferirLista(process.cwd(), funcionalidade)
  process.stdout.write(`${resultado.texto}\n`)
  process.exitCode = resultado.codigo
}
