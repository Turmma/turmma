import { ErrorCode, MOTIVOS_DA_TURMMA, NOME_DO_MOTIVO_DA_TURMMA, type ChaveDeFuncao, type MotivoDaTurmma } from '@educa/shared'
import { ApiError } from '../api/client'
import { EFEITO_DA_SUSPENSAO } from '../efeito-da-suspensao'
import { formatQuantity } from '../format'
import { textoDoErroDaOperacao, TEXTO_DA_ESCOLA_QUE_NAO_EXISTE } from './textos'

/**
 * Os textos da aba Funções da Operação (agentes, F11, 12.0; Tech Spec, seção 9; `cenarios.md`, seção 5). Ficam aqui, no chunk da
 * operação, como os de `textos.ts`. O **motivo** sai sempre de `NOME_DO_MOTIVO_DA_TURMMA` (português comum): a chave da lista
 * fechada nunca chega à tela. O **efeito** de suspender é o `EFEITO_DA_SUSPENSAO` da Governança, o mesmo que a escola lê; o de
 * retomar diz o que volta a funcionar. Nenhum texto daqui diz quem da escola suspendeu: a Operação só lê a suspensão da
 * coordenação (D76; guarda `suspensao-sem-autor`).
 */

/** As opções do motivo no diálogo de suspender, na ordem da lista fechada, em português. */
export const OPCOES_DE_MOTIVO_DA_TURMMA = MOTIVOS_DA_TURMMA.map((motivo) => ({ valor: motivo, rotulo: NOME_DO_MOTIVO_DA_TURMMA[motivo] }))

export function isMotivoDaTurmma(valor: string): valor is MotivoDaTurmma {
  return (MOTIVOS_DA_TURMMA as readonly string[]).includes(valor)
}

export const ROTULO_DA_BUSCA_DE_ESCOLA = 'Buscar escola pelo nome'
export const DICA_DA_BUSCA_DE_ESCOLA = 'Sem escola escolhida, a tela mostra o estado de cada função em todas as escolas. Escolhendo uma, mostra também o da escola.'

/** O vazio de verdade: nenhuma escola no sistema. A suspensão em todas as escolas vale também para a que nascer depois (RF9). */
export const TEXTO_SEM_ESCOLA_NAS_FUNCOES = {
  titulo: 'Nenhuma escola criada ainda.',
  descricao: 'A suspensão em todas as escolas vale também para as que forem criadas depois.',
  link: 'Ir para Escolas',
} as const

/** A rede de uma escola, ao lado do nome: o nome da escola se repete entre redes, e é pela rede que se distinguem. */
export function textoDaRede(rede: string): string {
  return `Rede: ${rede}`
}

/** A dica do campo do motivo: onde ele fica registrado, que muda com a abrangência. */
export function dicaDoMotivo(emTodas: boolean): string {
  const onde = emTodas ? 'de cada escola afetada' : 'da escola'
  return `Fica na auditoria ${onde}, e a coordenação o lê na Governança.`
}

/** A busca que não achou: entre as escolas já lidas, e o que fazer a seguir. */
export const TEXTO_DA_BUSCA_SEM_ACHADOS = 'Nenhuma escola lida tem esse nome.'

/** O quanto da lista a busca já leu, e por que "Ler mais" existe: a API devolve 25 escolas por vez. */
export function textoDasEscolasLidas(lidas: number, total: number): string {
  return `Lidas ${formatQuantity(lidas, 'escola', 'escolas')} de ${total.toLocaleString('pt-BR')}.`
}

/** Quantas escolas a busca achou entre as lidas, e quantas aparecem aqui. */
export function textoDasEscolasAchadas(achadas: number, mostradas: number): string {
  const achou = achadas === 1 ? '1 escola achada' : `${achadas.toLocaleString('pt-BR')} escolas achadas`
  return achadas > mostradas ? `${achou}. Aparecem as ${String(mostradas)} primeiras: digite mais do nome.` : `${achou}.`
}

/** O estado da Turmma numa abrangência, sem suspensão. */
export const SEM_SUSPENSAO_EM_TODAS = 'Sem suspensão em todas as escolas'
export const SEM_SUSPENSAO_NA_ESCOLA = 'Sem suspensão da Turmma nesta escola'
export const SEM_SUSPENSAO_DA_COORDENACAO = 'Sem suspensão da coordenação'

/** A linha da coordenação é só leitura: esta tela não a retoma (RF10). */
export const SO_LEITURA_DA_COORDENACAO = 'Esta tela só mostra: a escola retoma a dela.'

export const ROTULO_DA_LINHA = {
  'em-todas': 'Em todas as escolas',
  'na-escola': 'Nesta escola',
  coordenacao: 'Pela coordenação',
} as const

export type EscopoDaFuncao = keyof typeof ROTULO_DA_LINHA

/** O que o botão diz, por linha e ação: o nome acessível acrescenta a função (WCAG 2.5.3). */
export const ROTULO_DO_BOTAO = {
  'em-todas': { suspender: 'Suspender em todas as escolas', retomar: 'Retomar em todas as escolas' },
  'na-escola': { suspender: 'Suspender nesta escola', retomar: 'Retomar nesta escola' },
} as const

/** A abrangência da confirmação, no resumo. */
export function textoDaAbrangencia(abrangencia: { readonly tipo: 'todas'; readonly escolas: number } | { readonly tipo: 'escola'; readonly nome: string; readonly rede: string }): string {
  return abrangencia.tipo === 'todas' ? `Em todas as escolas (${formatQuantity(abrangencia.escolas, 'escola', 'escolas')})` : `Só na escola ${abrangencia.nome}, da rede ${abrangencia.rede}`
}

const A_ESCOLA_CRIADA_DEPOIS = ' Vale também para as escolas criadas depois, até a Turmma retomar.'

/** O efeito de suspender: o que a escola lê em Agentes, e, em todas, que a escola nova também fica de fora. */
export function efeitoDeSuspender(chave: ChaveDeFuncao, emTodas: boolean): string {
  return emTodas ? `${EFEITO_DA_SUSPENSAO[chave]}${A_ESCOLA_CRIADA_DEPOIS}` : EFEITO_DA_SUSPENSAO[chave]
}

/** O que volta a funcionar ao retomar: só a suspensão da Turmma daquela abrangência sai, e a função só volta onde nenhuma outra a segura. */
export function efeitoDeRetomar(nome: string, abrangencia: { readonly tipo: 'todas' } | { readonly tipo: 'escola'; readonly nome: string }): string {
  if (abrangencia.tipo === 'todas') {
    return `A função "${nome}" volta a funcionar nas escolas em que a suspensão em todas era a única que a segurava. Onde a escola, ou a Turmma só naquela escola, também a suspendeu, ela segue suspensa.`
  }
  return `A função "${nome}" volta a funcionar na escola ${abrangencia.nome} se esta for a única suspensão que a segura. Se a suspensão em todas as escolas, ou a da escola, continuar, ela segue suspensa.`
}

/** O que fica registrado, e quem retoma: a escola lê "Turmma", nunca o apelido de quem operou (`autorParaAEscola`). */
export function avisoDaSuspensao(emTodas: boolean): string {
  const onde = emTodas ? 'de cada escola' : 'da escola'
  return `A suspensão fica na auditoria ${onde}, como "Turmma", sem o seu apelido. A coordenação a vê na Governança, com a data e o motivo, e só a Turmma a retoma.`
}

export function avisoDaRetomada(emTodas: boolean): string {
  const onde = emTodas ? 'de cada escola' : 'da escola'
  return `A retomada fica na auditoria ${onde}, como "Turmma", sem o seu apelido.`
}

/** A suspensão que já não está em vigor: a lista é lida de novo, e o diálogo fica com o aviso. */
export const TEXTO_DA_SUSPENSAO_QUE_JA_SAIU = 'Essa suspensão já não está em vigor. A lista foi atualizada.'

/**
 * O texto de uma falha de suspender ou retomar. `NAO_ENCONTRADO` (a escola não existe, ou não há suspensão da Turmma ali para
 * retomar) tem o texto da ação e **muda a lista**: o diálogo fica aberto com o aviso, a tela lê as funções de novo e o botão de
 * confirmar sai. O resto (429 com a espera, 503, o prazo) é o texto comum da operação, e o mesmo botão tenta de novo.
 */
export function falhaDaFuncao(acao: 'suspender' | 'retomar', erro: unknown): { readonly texto: string; readonly listaMudou: boolean } {
  if (erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO) return { texto: acao === 'retomar' ? TEXTO_DA_SUSPENSAO_QUE_JA_SAIU : TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true }
  return { texto: textoDoErroDaOperacao(erro), listaMudou: false }
}

/** A abrangência como o anúncio a lê: em todas, ou numa escola com o nome dela e o da rede, porque o nome se repete entre redes. */
type AbrangenciaDoAnuncio = { readonly tipo: 'todas' } | { readonly tipo: 'escola'; readonly nome: string; readonly rede: string }

/** O anúncio de uma suspensão que valeu. */
export function anuncioDaSuspensao(nome: string, abrangencia: AbrangenciaDoAnuncio): string {
  return abrangencia.tipo === 'todas' ? `A função "${nome}" está suspensa em todas as escolas.` : `A função "${nome}" está suspensa na escola ${abrangencia.nome}, da rede ${abrangencia.rede}.`
}

/**
 * O anúncio de uma retomada: "voltou a funcionar" só quando a resposta mostra que nenhuma outra suspensão segura a função na escola
 * (`livre`). Em todas a resposta não diz nada das escolas, e o texto diz que onde outra suspensão a segura ela segue suspensa.
 */
export function anuncioDaRetomada(nome: string, abrangencia: AbrangenciaDoAnuncio, livre: boolean): string {
  if (abrangencia.tipo === 'todas') return `A suspensão da função "${nome}" em todas as escolas foi retomada. Onde outra suspensão a segura, ela segue suspensa.`
  const onde = `na escola ${abrangencia.nome}, da rede ${abrangencia.rede}`
  return livre ? `A função "${nome}" voltou a funcionar ${onde}.` : `A suspensão da Turmma na função "${nome}" foi retomada ${onde}, mas outra suspensão ainda a segura.`
}

/** A abrangência como os textos a leem: em todas, ou numa escola com o nome dela. */
type AbrangenciaDoTexto = { readonly tipo: 'todas' } | { readonly tipo: 'escola'; readonly nome: string }

/** Tudo o que a confirmação diz, por ação: o título, o efeito, o aviso e o rótulo do botão que confirma. */
export interface TextosDaConfirmacao {
  readonly titulo: string
  readonly efeito: string
  readonly aviso: string
  readonly rotuloDeConfirmar: string
  readonly rotuloConfirmando: string
}

export function textosDaConfirmacao(acao: 'suspender' | 'retomar', funcao: { readonly chave: ChaveDeFuncao; readonly nome: string }, abrangencia: AbrangenciaDoTexto): TextosDaConfirmacao {
  const emTodas = abrangencia.tipo === 'todas'
  if (acao === 'suspender') {
    return {
      titulo: `Suspender a função ${funcao.nome}`,
      efeito: efeitoDeSuspender(funcao.chave, emTodas),
      aviso: avisoDaSuspensao(emTodas),
      rotuloDeConfirmar: `Suspender ${funcao.nome}`,
      rotuloConfirmando: 'Suspendendo…',
    }
  }
  return {
    titulo: `Retomar a função ${funcao.nome}`,
    efeito: efeitoDeRetomar(funcao.nome, abrangencia),
    aviso: avisoDaRetomada(emTodas),
    rotuloDeConfirmar: `Retomar ${funcao.nome}`,
    rotuloConfirmando: 'Retomando…',
  }
}
