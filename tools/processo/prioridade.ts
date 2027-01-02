// A prioridade entre as specs que constroem ao mesmo tempo (X9, techspec §5.1): quem é a atual, o que uma não pode fazer ao
// lado da outra, e quem o encontro manda avisar.
//
// A atual é a de `construcaoDesde` mais antigo; a outra é a seguinte. A seguinte só leva a linha que a atual não consegue
// usar, e nenhuma das duas roda uma tarefa que se toca com o que a outra tem em curso. O que se sabe da outra vem do quadro
// do andar dela e do plano **commitado** na branch dela, e não do disco alheio.
//
// Quem chama as daqui para decidir uma partida está com a trava da máquina na mão.
import { type Andar, linhasLivres, type Maquina, ocupacoes, quadroValido, type Registro } from './maquina.ts'
import { comoSeTocam, distribuir, lerPlanoCommitado, type TarefaDoPlano, type Colisao } from './plano.ts'
import { PREFIXO_DA_BRANCH_DE_SPEC, type Segurada, SUFIXO_DA_LINHA } from './quadro.ts'

/** O que a trava da máquina entrega a quem decide: o registro e os andares. */
type Quadros = Pick<Maquina, 'registro' | 'andares'>

/** Quando ninguém registrou o dono: é o Orquestrador que o térreo sempre teve. */
const ORQUESTRADOR_SEM_DONO = 'Orquestrador'

interface AndarDeSpec {
  funcionalidade: string
  andar: Andar
}

/** Os andares das specs: a branch `spec/<func>`, e não a de uma linha dela. */
const andaresDeSpec = (andares: readonly Andar[]): AndarDeSpec[] =>
  andares
    .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !andar.branch.includes(SUFIXO_DA_LINHA))
    .map((andar) => ({ funcionalidade: andar.branch.slice(PREFIXO_DA_BRANCH_DE_SPEC.length), andar }))

/**
 * A atual, entre as specs com andar que constroem (têm `construcaoDesde` ou quadro) e não pousaram. A sem registro vale como
 * a mais nova; o empate sai pelo nome. Spec sem andar nunca é a atual. `null` quando nenhuma constrói.
 */
export function specAtual(registro: Registro, andares: readonly Andar[]): string | null {
  const candidatas = andaresDeSpec(andares).flatMap(({ funcionalidade, andar }) => {
    const registrada = registro.specs.find((spec) => spec.funcionalidade === funcionalidade)
    const desde = registrada?.construcaoDesde ?? null
    if (registrada?.pousada === true) return []
    if (desde === null && quadroValido(andar) === null) return []
    // `~` vem depois de qualquer data em ISO: a sem registro fica no fim.
    return [{ funcionalidade, ordem: `${desde ?? '~'} ${funcionalidade}` }]
  })
  return candidatas.sort((a, b) => (a.ordem < b.ordem ? -1 : 1))[0]?.funcionalidade ?? null
}

/** Anota quando a spec começou a construir, só na primeira vez. Spec sem dono entra no registro com o nome vazio. */
export function registrarConstrucao(registro: Registro, funcionalidade: string, desde: string): void {
  const registrada = registro.specs.find((spec) => spec.funcionalidade === funcionalidade)
  if (registrada === undefined) registro.specs.push({ funcionalidade, orquestrador: '', terminalId: null, arquiteto: null, construcaoDesde: desde, pousada: false })
  else registrada.construcaoDesde ??= desde
}

interface Lado {
  funcionalidade: string
  plano: TarefaDoPlano[]
  emCurso: TarefaDoPlano[]
  segurando: Segurada[]
}

/** A tarefa que o quadro diz em curso e o plano commitado não tem: sem caminho, ela se toca com todas. */
const foraDoPlano = (numero: number): TarefaDoPlano => ({ numero, titulo: '', feita: false, dependeDe: [], paralelaCom: [], arquivos: [] })

function ladoDe(raiz: string, { funcionalidade, andar }: AndarDeSpec): Lado {
  const quadro = quadroValido(andar)
  const plano = lerPlanoCommitado(raiz, funcionalidade)
  const emCurso = (quadro?.linhas ?? []).flatMap((linha) => (linha.tarefa === null ? [] : [plano.find((tarefa) => tarefa.numero === linha.tarefa) ?? foraDoPlano(linha.tarefa)]))
  return { funcionalidade, plano, emCurso, segurando: quadro?.segurando ?? [] }
}

/** As que o lado pode começar agora: sem as seguradas nem as que se tocam com o que o outro lado tem em curso. */
function prontasDe(lado: Lado, doOutro: readonly TarefaDoPlano[]): TarefaDoPlano[] {
  const tocam = lado.plano.filter((tarefa) => doOutro.some((outra) => comoSeTocam(tarefa, outra) !== null)).map((tarefa) => ({ tarefa: tarefa.numero, motivo: 'se toca com a outra spec' }))
  const emCurso = lado.emCurso.map((tarefa) => tarefa.numero)
  const { semLinha } = distribuir(lado.plano, emCurso, [], [...lado.segurando, ...tocam])
  return lado.plano.filter((tarefa) => semLinha.includes(tarefa.numero))
}

interface Tocada {
  funcionalidade: string
  tarefa: TarefaDoPlano
}

function motivoDoToque(toque: Colisao, pedida: Tocada, outra: Tocada): string {
  if ('arquivo' in toque) return `as duas preveem ${toque.arquivo}.`
  if ('tronco' in toque) return `as duas mexem em migration, schema ou contrato compartilhado (${toque.tronco.join(' e ')}).`
  const { funcionalidade, tarefa } = toque.semCaminho === pedida.tarefa ? pedida : outra
  return `a ${String(tarefa.numero)}.0 de ${funcionalidade} não declara caminho em "Arquivos previstos" (tasks/prd-${funcionalidade}/${String(tarefa.numero)}_task.md).`
}

/** A recusa da primeira das `outras` que se toca com a pedida, ou `null`. */
function recusaDoToque(pedida: Tocada, outras: readonly Tocada[], complemento = ''): string | null {
  for (const outra of outras) {
    const toque = comoSeTocam(pedida.tarefa, outra.tarefa)
    if (toque !== null) {
      return `a ${String(pedida.tarefa.numero)}.0 não corre ao lado da ${String(outra.tarefa.numero)}.0 de ${outra.funcionalidade}${complemento}: ${motivoDoToque(toque, pedida, outra)}`
    }
  }
  return null
}

const tarefasDe = (funcionalidade: string, tarefas: readonly TarefaDoPlano[]): Tocada[] => tarefas.map((tarefa) => ({ funcionalidade, tarefa }))

/** O que as specs que não são `funcionalidade` têm em curso. */
const emCursoDasOutras = (raiz: string, andares: readonly Andar[], funcionalidade: string): Tocada[] =>
  andaresDeSpec(andares)
    .filter((outra) => outra.funcionalidade !== funcionalidade)
    .flatMap((outra) => tarefasDe(outra.funcionalidade, ladoDe(raiz, outra).emCurso))

/**
 * Item 5: a seguinte não leva a linha de que a atual precisa agora, nem roda tarefa que se toca com uma das que a atual pode
 * começar. Sem tarefa pedida (a abertura e a correção), vale só a conta das linhas.
 */
function recusaDaSeguinte(raiz: string, { registro, andares }: Quadros, funcionalidade: string, pedida: TarefaDoPlano | null): string | null {
  const nomeDaAtual = specAtual(registro, andares)
  if (nomeDaAtual === null || nomeDaAtual === funcionalidade) return null
  const ladoDaSpec = (nome: string) => andaresDeSpec(andares).filter((spec) => spec.funcionalidade === nome).map((spec) => ladoDe(raiz, spec))
  const meuEmCurso = ladoDaSpec(funcionalidade).flatMap((lado) => lado.emCurso)
  const prontas = ladoDaSpec(nomeDaAtual).flatMap((lado) => prontasDe(lado, meuEmCurso))
  const [primeira] = prontas
  if (prontas.length >= linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
  return pedida === null ? null : recusaDoToque({ funcionalidade, tarefa: pedida }, tarefasDe(nomeDaAtual, prontas), ', que é a atual e a tem pronta')
}

/**
 * Os itens 4 e 5 da partida, nesta ordem; `null` quando a spec pode levar a linha. `pedida` é nula na abertura e na
 * correção, que o item 4 não alcança. Com uma spec só, nenhum dos dois se aplica.
 */
export function recusaPelaPrioridade(raiz: string, maquina: Quadros, funcionalidade: string, pedida: TarefaDoPlano | null): string | null {
  // Item 4: a tarefa pedida se toca com o que outra spec tem em curso. Vale para a atual e para a seguinte.
  const emCurso = pedida === null ? null : recusaDoToque({ funcionalidade, tarefa: pedida }, emCursoDasOutras(raiz, maquina.andares, funcionalidade))
  return emCurso ?? recusaDaSeguinte(raiz, maquina, funcionalidade, pedida)
}

/**
 * Quem o encontro manda avisar: o Orquestrador de cada outra spec que tem tarefa que a partida dela aceitaria agora. Vazio
 * quando não há quem avisar.
 */
export function quemAvisar(raiz: string, maquina: Quadros, funcionalidade: string): string {
  const { registro, andares } = maquina
  return andaresDeSpec(andares)
    .filter((outra) => outra.funcionalidade !== funcionalidade)
    .flatMap((outra) => {
      const lado = ladoDe(raiz, outra)
      // O item 4 entra antes de escolher as prontas: a que se toca não pode deixar de fora a que partiria no lugar dela.
      const doOutro = emCursoDasOutras(raiz, andares, lado.funcionalidade).map(({ tarefa }) => tarefa)
      const partem = prontasDe(lado, doOutro).filter((tarefa) => recusaDaSeguinte(raiz, maquina, lado.funcionalidade, tarefa) === null)
      if (partem.length === 0) return []
      // `||`, e não `??`: a spec que entrou no registro pelo `abrir` tem o dono vazio.
      const orquestrador = registro.specs.find((spec) => spec.funcionalidade === lado.funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO
      return [`Avise o ${orquestrador}: ${lado.funcionalidade} tem tarefa pronta para partir (${partem.map((tarefa) => `${String(tarefa.numero)}.0`).join(', ')}).`]
    })
    .join('\n')
}
