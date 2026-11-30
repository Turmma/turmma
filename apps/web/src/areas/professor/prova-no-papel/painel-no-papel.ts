import type { FolhasResponse, MarcaDaFolha, SituacaoDaFolha } from '@educa/shared'
import { ApiError } from '../../../api/client'
import type { StatusFamily } from '../../../components/ui/StatusBadge'

/** Os textos do painel no papel (`cenarios.md` §5 e §6): o que a professora lê, e nunca nota, conceito nem pontuação: a nota só existe depois da validação humana no lote (D7, D56). */
export const TEXTO_DO_VAZIO_DO_PAPEL = 'Imprima os cadernos e, depois da prova, leia as folhas.'
export const TEXTO_DO_ERRO_DAS_FOLHAS = 'Não foi possível carregar as folhas. Tente de novo.'
export const TEXTO_DA_TURMA_SEM_ALUNOS = 'Esta turma ainda não tem alunos.'
export const TEXTO_DO_ERRO_DO_PDF = 'Não foi possível gerar o PDF. Tente de novo.'
export const TEXTO_DO_PDF_DO_USUARIO = 'Seu PDF ainda está sendo gerado. Espere ele baixar.'
export const TEXTO_DO_PDF_DA_ESCOLA = 'Muitos PDFs sendo gerados agora. Tente de novo em um minuto.'
/** O erro de uma ação que grava (reimprimir, desfazer, lançar à mão; depois, confirmar a conferência): o mesmo texto em todas. */
export const TEXTO_DO_ERRO_AO_SALVAR = 'Não foi possível salvar. Tente de novo em instantes.'

/** O que a folha de lançar à mão diz quando falta marcar uma questão: a folha não manda posição em branco por conta própria, "Em branco" é uma escolha. */
export const TEXTO_DE_MARCAR_CADA_QUESTAO = 'Marque uma opção em cada questão.'

/** As opções de cada linha da folha de lançar à mão (`cenarios.md` §5): a letra, ou "Em branco", ou "Anulada (conta como erro)". O valor é a marca que a API aceita. */
export const OPCOES_DO_LANCAMENTO: readonly { readonly marca: MarcaDaFolha; readonly rotulo: string }[] = [
  { marca: 'A', rotulo: 'A' },
  { marca: 'B', rotulo: 'B' },
  { marca: 'C', rotulo: 'C' },
  { marca: 'D', rotulo: 'D' },
  { marca: 'branco', rotulo: 'Em branco' },
  { marca: 'anulada', rotulo: 'Anulada (conta como erro)' },
]

/**
 * A pergunta de quem lança por cima de respostas que já existem: "<nome> já tem respostas (lida). Trocar pelas suas?". O que está entre parênteses é a situação da lista (a leitura ou o lançamento à mão); se a
 * lista não diz (a folha foi desfeita, ou a lista ainda não chegou), a frase fica sem ele, e nunca afirma o que não sabe.
 */
export function textoDaTrocaDeRespostas(nome: string, situacao: SituacaoDaFolha | undefined): string {
  const como = situacao === 'lida' ? ' (lida)' : situacao === 'manual' ? ' (lançada à mão)' : ''
  return `${nome} já tem respostas${como}. Trocar pelas suas?`
}

/** O efeito do "Desfazer leitura", dito antes de confirmar (regra 50, item 8). */
export function textoDeDesfazerLeitura(nome: string): string {
  return `As respostas de ${nome} saem. A folha pode ser lida de novo.`
}

/** A situação de cada aluno em texto, e a família do selo só repete (estado nunca é só cor; regra 50, item 11). */
export const SELO_DA_FOLHA: Readonly<Record<SituacaoDaFolha, { readonly familia: StatusFamily; readonly texto: string }>> = {
  sem_folha: { familia: 'pendente', texto: 'Sem folha' },
  falta: { familia: 'info', texto: 'Falta ler' },
  lida: { familia: 'ok', texto: 'Lida' },
  manual: { familia: 'ok', texto: 'Lançada à mão' },
}

/** "<n> lidas · <n> faltam": os números são os de `contagens`, e a API é quem conta (a folha substituída conta uma vez). */
export function textoDasContagens({ lidas, faltam }: Pick<FolhasResponse['contagens'], 'lidas' | 'faltam'>): string {
  return `${String(lidas)} lidas · ${String(faltam)} faltam`
}

/**
 * O que a confirmação de "Encerrar e corrigir" diz de quem não tem folha lida nem lançada (RF15; `cenarios.md` §5): "<n> alunos ficam sem folha. Eles entram na segunda chamada, se você abrir."
 * É quem tem a folha ainda por ler (`faltam`) e quem entrou depois e nunca teve folha (`semFolha`): os dois não têm tentativa, que é o que a segunda chamada convoca (RF18). Sem ninguém nessa situação a
 * confirmação não diz zero: não diz nada.
 */
export function textoDosSemFolha({ faltam, semFolha }: Pick<FolhasResponse['contagens'], 'faltam' | 'semFolha'>): string | undefined {
  const quantos = faltam + semFolha
  if (quantos === 0) return undefined
  return quantos === 1 ? '1 aluno fica sem folha. Ele entra na segunda chamada, se você abrir.' : `${String(quantos)} alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.`
}

/**
 * Por que o PDF não veio, em palavras: o limite do **próprio usuário** (um PDF por vez) pede para esperar o que já está baixando; o da escola e o da instância pedem um minuto; o resto é a
 * falha comum. O `motivo` vem do envelope do `PDF_OCUPADO`, e só ele distingue os dois primeiros (prova-no-papel, 4.0).
 */
export function textoDoErroDoPdf(erro: unknown): string {
  if (!(erro instanceof ApiError) || erro.codigo !== 'PDF_OCUPADO') return TEXTO_DO_ERRO_DO_PDF
  return erro.motivo === 'usuario' ? TEXTO_DO_PDF_DO_USUARIO : TEXTO_DO_PDF_DA_ESCOLA
}

/** "Imprimir cadernos" só tem o que imprimir quando algum aluno tem folha ativa: sem nenhuma, a API responde `404` e o PDF não existe. */
export function haFolhaParaImprimir(contagens: Pick<FolhasResponse['contagens'], 'alunos' | 'semFolha'>): boolean {
  return contagens.alunos - contagens.semFolha > 0
}

/** Ainda ninguém leu nem lançou nada: é quando o convite "Imprima os cadernos…" cabe. */
export function nadaFoiLido(contagens: Pick<FolhasResponse['contagens'], 'lidas' | 'manuais'>): boolean {
  return contagens.lidas === 0 && contagens.manuais === 0
}
