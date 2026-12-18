import type { ChaveDeFuncao, MotivoDaTurmma, MotivoDeSuspensao } from '@educa/shared'
import { requireEscolaId } from '../context/context-escola.js'
import { LLMError } from './errors.js'

/**
 * Uma suspensão vigente que vale para a escola do contexto, de uma das duas origens (RF10; agentes, F11). **Nunca leva quem suspendeu**: o
 * apelido do operador da Turmma não sai da operação, e o id da coordenação não é preciso para responder "está suspensa?".
 *
 * - `coordenacao`: a da escola (`suspensao_de_funcao`), com o motivo opcional da lista da coordenação;
 * - `turmma`: a da nossa operação (`suspensao_pela_turmma`), com o motivo obrigatório da lista dela, e `emTodas` verdadeiro quando é a
 *   que vale para todas as escolas (a linha de `escola_id` nulo), falso quando é só desta.
 */
export type SuspensaoVigente =
  | { readonly origem: 'coordenacao'; readonly funcao: ChaveDeFuncao; readonly suspensaEm: Date; readonly motivo: MotivoDeSuspensao | null }
  | { readonly origem: 'turmma'; readonly funcao: ChaveDeFuncao; readonly suspensaEm: Date; readonly motivo: MotivoDaTurmma; readonly emTodas: boolean }

/** A ordem em que a porta devolve as vigentes: por função e, dentro dela, da mais antiga para a mais nova. A das duas origens com o mesmo instante fica na ordem em que chegou. */
export function porFuncaoEData(a: SuspensaoVigente, b: SuspensaoVigente): number {
  return a.funcao.localeCompare(b.funcao) || a.suspensaEm.getTime() - b.suspensaEm.getTime()
}

/**
 * A escola pode suspender **uma função** de IA sem desligar as outras (D60), e a Turmma também, na escola ou em todas (agentes, F11): suspende a
 * correção automática e o chat do professor continua. A suspensão vale no servidor, e é esta porta que responde, a cada execução, se a função
 * está suspensa naquela escola agora, **por qualquer das duas origens**, e uma não retoma a outra. **A escola é a do contexto de quem executa**
 * (a requisição ou a execução em segundo plano), lida a cada chamada com `requireEscolaId()`: a porta não a recebe por argumento (regra 10,
 * item 3). A implementação em Postgres lê `suspensao_de_funcao` e `suspensao_pela_turmma`, as duas numa consulta só.
 */
export interface SuspensaoDeFuncao {
  /** Verdadeiro com qualquer suspensão vigente da função: a da coordenação, a da Turmma na escola ou a da Turmma em todas. */
  estaSuspensa(funcao: ChaveDeFuncao): Promise<boolean>
  /** Todas as vigentes que valem para a escola do contexto, de qualquer função e origem, ordenadas por função e por data. */
  vigentes(): Promise<readonly SuspensaoVigente[]>
}

/**
 * A conferência, num ponto só. O `LLMProvider` a faz antes de qualquer chamada de modelo; o domínio a chama onde a
 * função roda **sem** modelo — a correção de objetiva é uma conta, e é função suspensível como as outras.
 *
 * Sem conseguir consultar, não executa: a falha da consulta fecha a porta (`IA_INDISPONIVEL`), não abre. Isso inclui a
 * chamada sem escola no contexto, que a porta recusa antes de qualquer leitura.
 */
export async function exigirFuncaoAtiva(suspensao: SuspensaoDeFuncao, funcao: ChaveDeFuncao): Promise<void> {
  let suspensa: boolean
  try {
    suspensa = await suspensao.estaSuspensa(funcao)
  } catch {
    throw new LLMError('IA_INDISPONIVEL')
  }
  if (suspensa) throw new LLMError('FUNCAO_SUSPENSA')
}

/**
 * Suspensões em memória, para teste. Quem prepara o cenário diz a escola (`suspender`, `retomar`, e `suspenderPelaTurmma`, `retomarPelaTurmma`, em que
 * `null` é "em todas as escolas"); quem consulta (`estaSuspensa`, `vigentes`) é perguntado pela escola do contexto, como a implementação em Postgres, e sem
 * contexto lança.
 */
export class InMemorySuspensoes implements SuspensaoDeFuncao {
  private readonly daCoordenacao = new Map<string, { escolaId: string; funcao: ChaveDeFuncao; suspensaEm: Date; motivo: MotivoDeSuspensao | null }>()
  private readonly daTurmma = new Map<string, { escolaId: string | null; funcao: ChaveDeFuncao; suspensaEm: Date; motivo: MotivoDaTurmma }>()

  suspender(escolaId: string, funcao: ChaveDeFuncao, motivo: MotivoDeSuspensao | null = null): void {
    this.daCoordenacao.set(`${escolaId}:${funcao}`, { escolaId, funcao, suspensaEm: new Date(), motivo })
  }

  retomar(escolaId: string, funcao: ChaveDeFuncao): void {
    this.daCoordenacao.delete(`${escolaId}:${funcao}`)
  }

  suspenderPelaTurmma(escolaId: string | null, funcao: ChaveDeFuncao, motivo: MotivoDaTurmma = 'incidente'): void {
    this.daTurmma.set(`${escolaId ?? '*'}:${funcao}`, { escolaId, funcao, suspensaEm: new Date(), motivo })
  }

  retomarPelaTurmma(escolaId: string | null, funcao: ChaveDeFuncao): void {
    this.daTurmma.delete(`${escolaId ?? '*'}:${funcao}`)
  }

  async estaSuspensa(funcao: ChaveDeFuncao): Promise<boolean> {
    return (await this.vigentes()).some((suspensao) => suspensao.funcao === funcao)
  }

  async vigentes(): Promise<readonly SuspensaoVigente[]> {
    const escolaId = requireEscolaId()
    const daEscola = [...this.daCoordenacao.values()]
      .filter((suspensao) => suspensao.escolaId === escolaId)
      .map((suspensao): SuspensaoVigente => ({ origem: 'coordenacao', funcao: suspensao.funcao, suspensaEm: suspensao.suspensaEm, motivo: suspensao.motivo }))
    const daOperacao = [...this.daTurmma.values()]
      .filter((suspensao) => suspensao.escolaId === escolaId || suspensao.escolaId === null)
      .map((suspensao): SuspensaoVigente => ({ origem: 'turmma', funcao: suspensao.funcao, suspensaEm: suspensao.suspensaEm, motivo: suspensao.motivo, emTodas: suspensao.escolaId === null }))
    return [...daEscola, ...daOperacao].sort(porFuncaoEData)
  }
}
