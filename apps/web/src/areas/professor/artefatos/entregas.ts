import { FUNCOES, NOME_DO_TIPO_DE_ENTREGA, ROTULOS_DA_ADAPTACAO, TAMANHO_MAXIMO_DA_JUSTIFICATIVA, TAMANHO_MINIMO_DA_JUSTIFICATIVA, type AdaptacaoAplicada, type Entrega } from '@educa/shared'
import type { Aprovacao } from '../../../components/ui/ai/approval'
import { formatNumber } from '../../../format'

/**
 * O que a tela diz de uma entrega (glossário, "Entrega"; regra 70, item 3): a situação dela diante da aprovação, o que
 * o Assistente fez, o que espera a professora e o que acontece quando ela aprova. Texto curto, na primeira pessoa do
 * agente, e **nunca sobre aluno**: a entrega fala do que foi produzido.
 */

/** Quem decidiu e não está mais na escola: o registro fica, sem o nome (o id sobrevive à eliminação da pessoa). */
export const AUTOR_QUE_SAIU = 'pessoa que não está mais na escola'

/**
 * A situação da entrega para a `ApprovalLine`: pendente, aprovada por quem e quando, ou rejeitada com o motivo. A
 * decidida que chegar sem a data (o contrato não deixa) é mostrada como pendente: a tela não afirma uma aprovação que
 * não sabe datar.
 */
export function aprovacaoDaEntrega(entrega: Pick<Entrega, 'estado' | 'decididaEm' | 'decididaPor' | 'justificativa'>): Aprovacao {
  if (entrega.estado === 'pendente' || entrega.decididaEm === null) return { estado: 'pendente' }
  const por = entrega.decididaPor?.nome ?? AUTOR_QUE_SAIU
  switch (entrega.estado) {
    case 'aprovada':
      return { estado: 'aprovada', por, quando: entrega.decididaEm }
    case 'substituida':
      return { estado: 'substituida', por, quando: entrega.decididaEm }
    case 'rejeitada':
      return { estado: 'rejeitada', por, quando: entrega.decididaEm, motivo: entrega.justificativa ?? '' }
  }
}

/** O verbo da linha, com o gênero do que foi aprovado: a versão adaptada é "Aprovada por"; a correção, também. */
export const VERBO_DA_ENTREGA = 'Aprovada por'

/** "Fonte ampliada + Tempo adicional (50% a mais)": os tipos escolhidos, e nunca o motivo. */
export function textoDaAdaptacao(adaptacao: AdaptacaoAplicada): string {
  return adaptacao.tipos.map((tipo) => (tipo === 'tempo_adicional' && adaptacao.tempoExtraPercentual !== undefined ? `${ROTULOS_DA_ADAPTACAO[tipo]} (${String(adaptacao.tempoExtraPercentual)}% a mais)` : ROTULOS_DA_ADAPTACAO[tipo])).join(' + ')
}

function daTurma(nomeDaTurma: string | undefined): string {
  return nomeDaTurma === undefined ? '' : ` da turma ${nomeDaTurma}`
}

/** "1 discursiva espera a sua correção", "3 discursivas esperam a sua correção": só a contagem que a lista de entregas traz (`discursivas.pendentes`), nunca aluno. */
export function textoDasDiscursivasQueEsperam(pendentes: number): string {
  return pendentes === 1 ? '1 discursiva espera a sua correção' : `${formatNumber(pendentes)} discursivas esperam a sua correção`
}

/**
 * O que o Assistente diz da entrega, no balão de "O que o Assistente fez": o que fez, e o que falta para valer. Só o trabalho, sem
 * número de aluno nem nome: o detalhe abre na tela da própria entrega.
 *
 * **O Assistente só diz que corrigiu o que corrigiu** (discursiva-e-redacao, 14.0; D55; Tech Spec §4, "Como a contagem chega à fala e à fila"): com discursiva, a fala diz que as objetivas são dele e quantas discursivas esperam a professora; na atividade sem objetiva
 * (a redação), ele não diz que corrigiu, e, com tudo corrigido, a fala diz que foi a professora, nunca em voz passiva.
 */
export function falaDaEntrega(entrega: Pick<Entrega, 'tipo' | 'titulo' | 'discursivas'>, nomeDaTurma: string | undefined): string {
  // O título da entrega de adaptação é o da própria versão adaptada (a API o devolve assim), e já diz o que ela é.
  if (entrega.tipo === 'versao_adaptada') return `Preparei "${entrega.titulo}"${daTurma(nomeDaTurma)}. Esta versão adaptada só pode ir aos alunos depois que você aprovar.`
  const discursivas = entrega.discursivas
  if (discursivas === undefined) return `Corrigi "${entrega.titulo}"${daTurma(nomeDaTurma)}. O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar.`
  if (discursivas.objetivas === 0) {
    if (discursivas.pendentes === 0) return `Você corrigiu as discursivas de "${entrega.titulo}"${daTurma(nomeDaTurma)}. Nada chega aos alunos antes da sua aprovação.`
    return `"${entrega.titulo}"${daTurma(nomeDaTurma)} encerrou. ${textoDasDiscursivasQueEsperam(discursivas.pendentes)}. Nada chega aos alunos antes da sua aprovação.`
  }
  const objetivas = `Corrigi as questões objetivas de "${entrega.titulo}"${daTurma(nomeDaTurma)}.`
  if (discursivas.pendentes === 0) return `${objetivas} O diagnóstico só chega aos alunos depois que você revisar os destaques e aprovar.`
  return `${objetivas} ${textoDasDiscursivasQueEsperam(discursivas.pendentes)}. O diagnóstico só chega aos alunos depois que você corrigir as discursivas, revisar os destaques e aprovar.`
}

/**
 * O que a entrega pendente da adaptação diz quando a função está suspensa (agentes, RF14; Tech Spec §9, "Professor"): que a função está suspensa **nesta escola**, e o que a
 * professora ainda pode fazer, que é rejeitar. **Não diz quem suspendeu** (a coordenação ou a Turmma): a professora lê a mesma frase nas duas origens, e a
 * segunda é nossa operação, que a escola não escolhe (RF10; a guarda da 7.0 confere os outros avisos).
 */
export const AVISO_DA_ADAPTACAO_SUSPENSA = 'Esta função está suspensa nesta escola: a versão adaptada só pode ser rejeitada.'

/** O que a tela diz quando o servidor recusa a aprovação por a função ter sido suspensa **depois** de a tela abrir (`FUNCAO_SUSPENSA`): nada foi aprovado, e a frase do aviso do item. */
export const AVISO_DA_APROVACAO_RECUSADA_POR_SUSPENSAO = `A função foi suspensa enquanto você decidia, e nada foi aprovado. ${AVISO_DA_ADAPTACAO_SUSPENSA}`

/**
 * O que a entrega pendente diz quando a função que a fez está suspensa (D60): que a função está suspensa, e o que a professora ainda pode decidir — suspender não decide
 * nada por ela. A versão adaptada e a correção de objetiva só se rejeitam enquanto durar a suspensão (AIA da adaptação e da correção, 1.7). Sem data: o contrato não diz
 * desde quando. A entrega já decidida não diz nada: ela não espera mais ninguém.
 *
 * Nenhum texto diz quem suspendeu (a coordenação ou a Turmma), e a guarda `suspensao-sem-autor` o confere. O último ramo (a função que nenhuma entrega
 * de hoje tem) mantém "continua esperando a sua decisão", que para ela é verdade: só a adaptação e a correção têm regra de suspensão sobre a decisão.
 */
export function avisoDaFuncaoSuspensa(entrega: Pick<Entrega, 'estado' | 'funcao'>, suspensa: boolean): string | undefined {
  if (!suspensa || entrega.estado !== 'pendente') return undefined
  if (entrega.funcao === 'adaptacao') return AVISO_DA_ADAPTACAO_SUSPENSA
  const decisao = entrega.funcao === 'correcao_de_objetiva' ? 'Esta correção, por ora, só pode ser rejeitada.' : 'Esta entrega continua esperando a sua decisão.'
  return `A função "${FUNCOES[entrega.funcao].nome}" está suspensa nesta escola: o Assistente não prepara outra enquanto isso. ${decisao}`
}

/**
 * Como a versão adaptada sai em PDF, pela situação da entrega dela (regra 70, item 3): a aprovada sai limpa; a que ainda
 * espera a decisão sai como **rascunho**, marcada em toda página; **a rejeitada não sai**. O artefato que não é versão
 * adaptada (sem entrega) é rascunho da professora e sai como está.
 */
export type SaidaEmPdf = 'limpa' | 'rascunho' | 'nao_exporta'

export function saidaEmPdf(entrega: { readonly estado: Entrega['estado'] } | null): SaidaEmPdf {
  if (entrega === null || entrega.estado === 'aprovada') return 'limpa'
  return entrega.estado === 'pendente' ? 'rascunho' : 'nao_exporta'
}

export const TEXTO_DO_RASCUNHO_EM_PDF = 'Esta versão ainda espera a sua decisão: o PDF sai marcado como rascunho em todas as páginas.'
export const TEXTO_DA_REJEITADA_SEM_PDF = 'Esta versão foi rejeitada e não pode ser exportada: ela não vai aos alunos. Peça outra versão adaptada a partir da atividade de origem.'

/** O título só muda enquanto a versão adaptada espera a decisão: depois de decidida, o que foi decidido não muda de nome. */
export function canRenomear(entrega: { readonly estado: Entrega['estado'] } | null): boolean {
  return entrega === null || entrega.estado === 'pendente'
}

/** O aviso do título e do tema: os dois vão para o modelo, e não são lugar de escrever sobre aluno (regra 20, item 3). */
export const AVISO_DE_TEXTO_SEM_ALUNO = 'Não escreva nome nem condição de aluno.'

/** Os filtros da conversa do Assistente em "O que o Assistente fez" (11.4; P14): tudo, o que espera a professora, e por função. */
export const FILTROS_DO_TIME = [
  { id: 'tudo', rotulo: 'Tudo' },
  { id: 'esperando', rotulo: 'Esperando você' },
  { id: 'correcao_de_objetiva', rotulo: 'Correção' },
  { id: 'adaptacao', rotulo: 'Adaptação' },
] as const
export type FiltroDoTime = (typeof FILTROS_DO_TIME)[number]['id']

export function isFiltroDoTime(valor: string): valor is FiltroDoTime {
  return FILTROS_DO_TIME.some((filtro) => filtro.id === valor)
}

/** As entregas que o filtro deixa passar. */
export function entregasDoFiltro(entregas: readonly Entrega[], filtro: FiltroDoTime): Entrega[] {
  if (filtro === 'tudo') return [...entregas]
  if (filtro === 'esperando') return entregas.filter((entrega) => entrega.estado === 'pendente')
  return entregas.filter((entrega) => entrega.funcao === filtro)
}

/**
 * A entrega se decide por `POST /v1/entregas/:id/decidir`? Só a versão adaptada pendente. O lote de correção se aprova
 * na tela de revisão, que grava o registro da validação (D56): aqui ele aparece, e a decisão dele não.
 */
export function decideAqui(entrega: Pick<Entrega, 'tipo' | 'estado'>): boolean {
  return entrega.tipo === 'versao_adaptada' && entrega.estado === 'pendente'
}

/**
 * A professora vê **Aprovar** na entrega? Só se ela se decide aqui e a função dela não está suspensa (agentes, RF14): com a adaptação suspensa, só **Rejeitar** fica. Sem a
 * resposta do time (carregando, ou a leitura falhou) a tela não afirma a suspensão e mostra Aprovar: quem recusa de verdade é o servidor, com `FUNCAO_SUSPENSA`.
 */
export function canAprovarAqui(entrega: Pick<Entrega, 'tipo' | 'estado'>, funcaoSuspensa: boolean): boolean {
  return decideAqui(entrega) && !funcaoSuspensa
}

/** Os limites da justificativa de quem rejeita, os do contrato: o `Textarea` conta e o `problemaDoTexto` diz o que falta. */
export const LIMITES_DA_JUSTIFICATIVA = { minimo: TAMANHO_MINIMO_DA_JUSTIFICATIVA, maximo: TAMANHO_MAXIMO_DA_JUSTIFICATIVA } as const

/** O aviso do campo da justificativa: ela fala da saída da IA, e não de aluno (regra 20). */
export const AVISO_DA_JUSTIFICATIVA = 'Diga o que está errado na versão, para o Assistente refazer. Não escreva nome de aluno nem o motivo da adaptação.'

/** O que o diálogo de aprovar mostra antes de confirmar (regra 50, item 8): o que é, de qual turma, e o que muda. */
export function resumoDaAprovacao(entrega: Pick<Entrega, 'tipo' | 'titulo'>, nomeDaTurma: string | undefined): readonly [{ rotulo: string; valor: string }, ...{ rotulo: string; valor: string }[]] {
  return [
    { rotulo: NOME_DO_TIPO_DE_ENTREGA[entrega.tipo], valor: entrega.titulo },
    { rotulo: 'Turma', valor: nomeDaTurma ?? 'Turma da atividade' },
    { rotulo: 'Feita por', valor: 'Assistente de ensino, com IA' },
  ]
}

export const EFEITO_DE_APROVAR = 'Só depois da sua aprovação esta versão pode ir aos alunos da turma. Fica registrado que você aprovou, com a data e a hora.'
export const EFEITO_DE_REJEITAR = 'A versão não vai aos alunos. Fica registrado que você rejeitou, com a data, a hora e o motivo.'
