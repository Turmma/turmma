// O plano de uma spec (o `tasks.md` com os "Arquivos previstos" de cada tarefa) e quem parte agora. É conta pura sobre o
// texto: `linhas.ts` lê o plano do disco do próprio andar, e `prioridade.ts`, o commitado da branch de cada spec.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lerDependencias, lerParalelismo, lerTarefas } from './estado.ts'
import { PREFIXO_DA_BRANCH_DE_SPEC, type Segurada, tenta } from './quadro.ts'

export interface TarefaDoPlano {
  numero: number
  titulo: string
  feita: boolean
  dependeDe: number[]
  /** O que o Arquiteto autorizou, já nos dois sentidos. */
  paralelaCom: number[]
  /** Os caminhos de "Arquivos previstos" do documento. Sem nenhum, a tarefa não corre em paralelo. */
  arquivos: string[]
}

/**
 * Caminho de verdade, e não prosa: `a/b/c.ts`, a pasta de primeiro nível (`apps/`, com a barra) e o arquivo da raiz
 * (`package.json`, com extensão que tem letra: `1.0` e `v1.2` são versão, e não arquivo). A palavra solta (`e2e`) é descrição.
 */
function ehCaminhoPrevisto(candidato: string): boolean {
  return /^[\w.@-]+(\/[\w.@*[\]-]+)+\/?$/.test(candidato) || /^[\w.@-]+\/$/.test(candidato) || /^[\w@-][\w.@-]*\.[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*$/.test(candidato)
}

/**
 * Os caminhos da tabela "Arquivos previstos" de um `N_task.md`. Só o que é caminho: `apps/web/src/x.tsx`, entre
 * crases ou solto. "A casca do aluno" não diz que arquivo é, e por isso não prova que duas tarefas não se tocam.
 */
export function lerArquivosPrevistos(conteudoTask: string): string[] {
  const inicio = conteudoTask.indexOf('\n## Arquivos previstos')
  if (inicio === -1) return []
  const fim = conteudoTask.indexOf('\n## ', inicio + 1)
  const caminhos = new Set<string>()
  for (const linha of conteudoTask.slice(inicio, fim === -1 ? undefined : fim).split('\n')) {
    if (!linha.startsWith('|')) continue
    const celula = linha.split('|')[1] ?? ''
    const entreCrases = [...celula.matchAll(/`([^`]+)`/g)].map((achado) => achado[1] ?? '')
    for (const candidato of entreCrases.length > 0 ? entreCrases : [celula.trim()]) {
      if (ehCaminhoPrevisto(candidato)) caminhos.add(candidato)
    }
  }
  return [...caminhos]
}

/** Migration, schema e contrato compartilhado: o diário de migrations e os índices conflitam sempre. */
const TRONCO = [/(^|\/)drizzle\//, /\/db\/schema(\/|\.ts$)/, /^packages\/shared\//]

export function ehDoTronco(arquivo: string): boolean {
  return TRONCO.some((padrao) => padrao.test(arquivo))
}

/** `apps/web/src/areas/x/` cobre o que está dentro dela; `**` e `*` no fim valem a pasta. */
function comoPrefixo(caminho: string): string {
  return caminho.replace(/\/?\*+.*$/, '/')
}

export function seSobrepoem(um: string, outro: string): boolean {
  const [a, b] = [comoPrefixo(um), comoPrefixo(outro)]
  return a === b || (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b))
}

/** Em que duas tarefas se tocam, olhando só os arquivos: vale dentro de uma spec e de uma spec para a outra. */
export type Colisao = { semCaminho: TarefaDoPlano } | { arquivo: string } | { tronco: [string, string] }

export function comoSeTocam(uma: TarefaDoPlano, outra: TarefaDoPlano): Colisao | null {
  for (const tarefa of [uma, outra]) {
    if (tarefa.arquivos.length === 0) return { semCaminho: tarefa }
  }
  for (const arquivo of uma.arquivos) {
    const comum = outra.arquivos.find((candidato) => seSobrepoem(arquivo, candidato))
    if (comum !== undefined) return { arquivo: arquivo.length <= comum.length ? arquivo : comum }
  }
  const [daUma, daOutra] = [uma.arquivos.find(ehDoTronco), outra.arquivos.find(ehDoTronco)]
  return daUma !== undefined && daOutra !== undefined ? { tronco: [daUma, daOutra] } : null
}

/** Por que duas tarefas da mesma spec não correm juntas; `null` quando correm. */
export function porQueNaoJuntas(uma: TarefaDoPlano, outra: TarefaDoPlano): string | null {
  const [a, b] = [`${String(uma.numero)}.0`, `${String(outra.numero)}.0`]
  if (!uma.paralelaCom.includes(outra.numero) && !outra.paralelaCom.includes(uma.numero)) return `o tasks.md não autoriza a ${a} em paralelo com a ${b}`
  const toque = comoSeTocam(uma, outra)
  if (toque === null) return null
  if ('semCaminho' in toque) return `a ${String(toque.semCaminho.numero)}.0 não declara caminho em "Arquivos previstos"`
  if ('arquivo' in toque) return `a ${a} e a ${b} preveem ${toque.arquivo}`
  return `a ${a} e a ${b} mexem em migration, schema ou contrato compartilhado`
}

export interface Pendentes {
  /** Pendentes com as dependências concluídas e que correm junto com tudo o que está em curso. */
  livres: TarefaDoPlano[]
  presas: { numero: number; motivo: string }[]
}

export function situacaoDasPendentes(plano: readonly TarefaDoPlano[], emCurso: readonly number[], segurando: readonly Segurada[] = []): Pendentes {
  const feitas = new Set(plano.filter((tarefa) => tarefa.feita).map((tarefa) => tarefa.numero))
  const correndo = plano.filter((tarefa) => emCurso.includes(tarefa.numero))
  const pendentes: Pendentes = { livres: [], presas: [] }
  for (const tarefa of plano) {
    if (tarefa.feita || emCurso.includes(tarefa.numero)) continue
    const falta = tarefa.dependeDe.filter((numero) => !feitas.has(numero))
    const segurada = seguradaDa(segurando, tarefa.numero)
    const motivo =
      segurada !== undefined
        ? `segurada: ${segurada.motivo}`
        : falta.length > 0
        ? `espera ${falta.map((numero) => `${String(numero)}.0`).join(', ')}`
        : correndo.map((outra) => porQueNaoJuntas(tarefa, outra)).find((achado) => achado !== null)
    if (motivo === undefined || motivo === null) pendentes.livres.push(tarefa)
    else pendentes.presas.push({ numero: tarefa.numero, motivo })
  }
  return pendentes
}

export const seguradaDa = (segurando: readonly Segurada[], numero: number) => segurando.find((item) => item.tarefa === 'tudo' || item.tarefa === numero)

export interface Distribuicao {
  partidas: { linha: number; tarefa: number }[]
  /** Livres que correm junto com as que partem, mas não têm linha ociosa: é o que pede abrir mais uma. */
  semLinha: number[]
}

/** Quem parte agora, na ordem da lista: cada escolhida corre junto com as em curso e com as já escolhidas. */
export function distribuir(plano: readonly TarefaDoPlano[], emCurso: readonly number[], ociosas: readonly number[], segurando: readonly Segurada[] = []): Distribuicao {
  const distribuicao: Distribuicao = { partidas: [], semLinha: [] }
  const filaDeLinhas = [...ociosas].sort((a, b) => a - b)
  const escolhidas: TarefaDoPlano[] = []
  for (const tarefa of situacaoDasPendentes(plano, emCurso, segurando).livres) {
    if (escolhidas.some((outra) => porQueNaoJuntas(tarefa, outra) !== null)) continue
    escolhidas.push(tarefa)
    const linha = filaDeLinhas.shift()
    if (linha === undefined) distribuicao.semLinha.push(tarefa.numero)
    else distribuicao.partidas.push({ linha, tarefa: tarefa.numero })
  }
  return distribuicao
}

/** O conteúdo de um arquivo da spec, pelo caminho a partir da raiz; `null` quando não existe. */
type Leitura = (caminho: string) => string | null

function montarPlano(ler: Leitura, funcionalidade: string): TarefaDoPlano[] {
  const pasta = `tasks/prd-${funcionalidade}`
  const conteudo = ler(`${pasta}/tasks.md`)
  if (conteudo === null) return []
  const dependencias = lerDependencias(conteudo)
  const declarado = lerParalelismo(conteudo)
  const paralelas = (numero: number) =>
    new Set([...(declarado.get(numero) ?? []), ...[...declarado].filter(([, outras]) => outras.includes(numero)).map(([outra]) => outra)])
  return lerTarefas(conteudo).map((tarefa) => {
    const documento = ler(`${pasta}/${String(tarefa.numero)}_task.md`)
    return {
      ...tarefa,
      dependeDe: dependencias.get(tarefa.numero) ?? [],
      paralelaCom: [...paralelas(tarefa.numero)].filter((outra) => outra !== tarefa.numero),
      arquivos: documento === null ? [] : lerArquivosPrevistos(documento),
    }
  })
}

/** O plano do disco de um andar: é o do próprio andar, com o que ainda não foi commitado. */
export function lerPlano(raiz: string, funcionalidade: string): TarefaDoPlano[] {
  return montarPlano((caminho) => (existsSync(join(raiz, caminho)) ? readFileSync(join(raiz, caminho), 'utf8') : null), funcionalidade)
}

/** O plano commitado na branch da spec: é o que vale para a outra spec, que não lê o disco do andar alheio. */
export function lerPlanoCommitado(raiz: string, funcionalidade: string): TarefaDoPlano[] {
  return montarPlano((caminho) => {
    const lido = tenta(raiz, 'show', `${PREFIXO_DA_BRANCH_DE_SPEC}${funcionalidade}:${caminho}`)
    return lido.ok ? lido.saida : null
  }, funcionalidade)
}
