import {
  discursivaEscritaSchema,
  ErrorCode,
  MAXIMO_DE_CRITERIOS_DA_RUBRICA,
  MAXIMO_DE_ITENS_NA_ATIVIDADE,
  MAXIMO_DE_NIVEIS_DO_CRITERIO,
  MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA,
  MAXIMO_DO_LIMITE_DE_CARACTERES,
  MINIMO_DE_NIVEIS_DO_CRITERIO,
  MINIMO_DO_LIMITE_DE_CARACTERES,
  type ArtefatoResponse,
  type Citacao,
  type Discursiva,
  type DiscursivaEscrita,
  type FormatoDaDiscursiva,
} from '@educa/shared'
import { ApiError, errorMessage } from '../../../api/client'
import { formatNumber } from '../../../format'

/**
 * O que o editor das discursivas diz e decide, sem React (discursiva-e-redacao, 11.0; RF1, RF2, RF3a, RF4; `techspec.md` §3 e §9): o rascunho que a tela edita, o que fecha o
 * editor e por quê, a conferência campo a campo antes de mandar e o texto de cada falha. O enunciado e a rubrica podem ter sido gerados pelo Assistente antes de chegar aqui
 * (assistente-e-papel-na-discursiva; RF1, RF2): **o editor não pede nada a modelo**, e o que a professora salva é o que ela deixou escrito. Nada sobre texto de aluno passa por aqui (D55). A API é quem decide (`PUT /v1/artefatos/:id/discursivas`, `POST /v1/artefatos/a-mao`); a tela só não manda o que ela recusaria e diz o que fazer.
 */

export const MAXIMO_DO_GENERO = 80
export const MAXIMO_DO_TEXTO_MOTIVADOR = 3000
export const MAXIMO_DO_NOME_DO_CRITERIO = 80
export const MAXIMO_DO_NOME_DO_NIVEL = 40
export const MAXIMO_DA_DESCRICAO_DO_NIVEL = 400

export const TEXTO_DO_EDITOR_FECHADO = 'As discursivas e a rubrica não mudam depois que a atividade vai à turma ou ganha versão adaptada. Para mudá-las, escreva outra atividade.'
export const TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA = 'Esta é a versão adaptada: ela repete as discursivas e a rubrica da atividade de origem. Para mudá-las, mude na atividade de origem antes de adaptar.'
export const TEXTO_DA_FALHA_DO_EDITOR = 'Não foi possível salvar as discursivas. Tente de novo em instantes.'
export const TEXTO_DA_FALHA_DA_CRIACAO = 'Não foi possível criar a atividade. Tente de novo em instantes.'
export const TEXTO_DO_CONTRATO_RECUSADO = 'Confira os campos: algum não serve para a atividade.'
export const TEXTO_DO_TOTAL_VAZIO = 'A atividade precisa de pelo menos uma questão.'
export const TEXTO_DO_ULTIMO_CRITERIO = 'A rubrica precisa de pelo menos 1 critério.'
export const TEXTO_DO_ULTIMO_NIVEL = `Cada critério precisa de pelo menos ${String(MINIMO_DE_NIVEIS_DO_CRITERIO)} níveis.`
export const TEXTO_DO_CRITERIO_A_MAIS = `A rubrica tem no máximo ${String(MAXIMO_DE_CRITERIOS_DA_RUBRICA)} critérios.`
export const TEXTO_DO_NIVEL_A_MAIS = `Cada critério tem no máximo ${String(MAXIMO_DE_NIVEIS_DO_CRITERIO)} níveis.`
export const TEXTO_DA_DISCURSIVA_A_MAIS = `A atividade tem no máximo ${String(MAXIMO_DE_ITENS_NA_ATIVIDADE)} questões, somando as objetivas e as discursivas.`

/** Por que o editor está fechado, ou `undefined` quando está aberto: a versão adaptada repete a origem, e a atividade já aplicada ou adaptada não muda mais (`techspec.md` §5, passo 1). */
export function motivoDoEditorFechado(artefato: Pick<ArtefatoResponse, 'origemId' | 'aplicacoes' | 'versoesAdaptadas'>): string | undefined {
  if (artefato.origemId !== null) return TEXTO_DO_EDITOR_DA_VERSAO_ADAPTADA
  if (artefato.aplicacoes.length > 0 || artefato.versoesAdaptadas.length > 0) return TEXTO_DO_EDITOR_FECHADO
  return undefined
}

/** A escrita fechada por `CONFLITO`: a leitura do artefato que a tela tem está velha (outra aba aplicou ou adaptou), e é lida de novo. */
export function falhaMudouOArtefato(erro: unknown): boolean {
  return erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO
}

/** O texto de cada falha de gravar: `CONFLITO` diz que a atividade já foi aplicada; o que a API disse com código do catálogo, a frase dele; o resto, uma frase só. */
export function textoDaFalhaDoEditor(erro: unknown, padrao: string = TEXTO_DA_FALHA_DO_EDITOR): string {
  if (falhaMudouOArtefato(erro)) return TEXTO_DO_EDITOR_FECHADO
  if (erro instanceof ApiError && (erro.codigo === ErrorCode.NAO_ENCONTRADO || erro.codigo === ErrorCode.LIMITE_EXCEDIDO || erro.codigo === ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)) return errorMessage(erro)
  return padrao
}

export interface NivelRascunho {
  readonly chave: string
  readonly nome: string
  readonly descricao: string
}

export interface CriterioRascunho {
  readonly chave: string
  readonly nome: string
  readonly niveis: readonly NivelRascunho[]
}

/** A habilidade como o rascunho a guarda: o código vai ao servidor, a descrição é só para a tela dizer qual é. */
export interface HabilidadeRascunho {
  readonly codigo: string
  readonly descricao: string
}

/** Uma discursiva como a professora a edita: tudo texto, que é o que os campos guardam. `limite` é o número como ela o escreveu. */
export interface DiscursivaRascunho {
  readonly chave: string
  readonly formato: FormatoDaDiscursiva
  readonly enunciado: string
  readonly genero: string
  readonly textoMotivador: string
  readonly limite: string
  readonly habilidade: HabilidadeRascunho | null
  readonly criterios: readonly CriterioRascunho[]
  /** A página do material que a geração citou. O editor não a muda: só a devolve, e a API recusa uma que o artefato não cite. */
  readonly citacao?: Citacao
}

let contadorDeChaves = 0
/** Uma chave de lista que não muda quando a posição muda: remover o critério 1 não passa o texto dele ao 2. */
function chaveNova(): string {
  contadorDeChaves += 1
  return `c${String(contadorDeChaves)}`
}

export function nivelVazio(): NivelRascunho {
  return { chave: chaveNova(), nome: '', descricao: '' }
}

export function criterioVazio(): CriterioRascunho {
  return { chave: chaveNova(), nome: '', niveis: Array.from({ length: MINIMO_DE_NIVEIS_DO_CRITERIO }, nivelVazio) }
}

/** A discursiva em branco: um critério com os dois níveis que a rubrica exige no mínimo. Nenhum texto vem preenchido: o enunciado e a rubrica são do professor. */
export function discursivaVazia(formato: FormatoDaDiscursiva): DiscursivaRascunho {
  return { chave: chaveNova(), formato, enunciado: '', genero: '', textoMotivador: '', limite: '', habilidade: null, criterios: [criterioVazio()] }
}

/** A discursiva gravada no artefato, como rascunho para editar. */
export function rascunhoDaDiscursiva(discursiva: Discursiva): DiscursivaRascunho {
  return {
    chave: chaveNova(),
    formato: discursiva.formato,
    enunciado: discursiva.enunciado,
    genero: discursiva.genero ?? '',
    textoMotivador: discursiva.textoMotivador ?? '',
    limite: String(discursiva.limiteDeCaracteres),
    habilidade: discursiva.habilidade === null ? null : { codigo: discursiva.habilidade.codigo, descricao: discursiva.habilidade.descricao },
    ...(discursiva.citacao === undefined ? {} : { citacao: discursiva.citacao }),
    criterios: discursiva.rubrica.criterios.map((criterio) => ({
      chave: chaveNova(),
      nome: criterio.nome,
      niveis: criterio.niveis.map((nivel) => ({ chave: chaveNova(), nome: nivel.nome, descricao: nivel.descricao })),
    })),
  }
}

/** Quantas discursivas a atividade ainda aceita acrescentar: 20 no total, somando as objetivas. */
export function vagasParaDiscursivas(objetivas: number, discursivas: number): number {
  return Math.max(0, MAXIMO_DE_ITENS_NA_ATIVIDADE - objetivas - discursivas)
}

/**
 * Acrescenta um critério vazio, ou devolve `undefined` quando a rubrica já tem os 6: a tela diz o limite em vez de calar o botão (o 7º é o erro, o 6º entra).
 */
export function acrescentarCriterio(discursiva: DiscursivaRascunho): DiscursivaRascunho | undefined {
  if (discursiva.criterios.length >= MAXIMO_DE_CRITERIOS_DA_RUBRICA) return undefined
  return { ...discursiva, criterios: [...discursiva.criterios, criterioVazio()] }
}

/** Tira o critério, ou devolve `undefined` quando é o único: a rubrica tem de 1 a 6. */
export function removerCriterio(discursiva: DiscursivaRascunho, chaveDoCriterio: string): DiscursivaRascunho | undefined {
  if (discursiva.criterios.length <= 1) return undefined
  return { ...discursiva, criterios: discursiva.criterios.filter((criterio) => criterio.chave !== chaveDoCriterio) }
}

/** Acrescenta um nível vazio ao critério, ou devolve `undefined` quando ele já tem os 6. */
export function acrescentarNivel(discursiva: DiscursivaRascunho, chaveDoCriterio: string): DiscursivaRascunho | undefined {
  const criterio = discursiva.criterios.find((candidato) => candidato.chave === chaveDoCriterio)
  if (criterio === undefined || criterio.niveis.length >= MAXIMO_DE_NIVEIS_DO_CRITERIO) return undefined
  return mudarCriterio(discursiva, chaveDoCriterio, { ...criterio, niveis: [...criterio.niveis, nivelVazio()] })
}

/** Tira o nível do critério, ou devolve `undefined` quando ele ficaria com menos de 2: os níveis são de 2 a 6. */
export function removerNivel(discursiva: DiscursivaRascunho, chaveDoCriterio: string, chaveDoNivel: string): DiscursivaRascunho | undefined {
  const criterio = discursiva.criterios.find((candidato) => candidato.chave === chaveDoCriterio)
  if (criterio === undefined || criterio.niveis.length <= MINIMO_DE_NIVEIS_DO_CRITERIO) return undefined
  return mudarCriterio(discursiva, chaveDoCriterio, { ...criterio, niveis: criterio.niveis.filter((nivel) => nivel.chave !== chaveDoNivel) })
}

export function mudarCriterio(discursiva: DiscursivaRascunho, chaveDoCriterio: string, criterio: CriterioRascunho): DiscursivaRascunho {
  return { ...discursiva, criterios: discursiva.criterios.map((candidato) => (candidato.chave === chaveDoCriterio ? criterio : candidato)) }
}

export function mudarNivel(discursiva: DiscursivaRascunho, chaveDoCriterio: string, chaveDoNivel: string, campos: Partial<Pick<NivelRascunho, 'nome' | 'descricao'>>): DiscursivaRascunho {
  const criterio = discursiva.criterios.find((candidato) => candidato.chave === chaveDoCriterio)
  if (criterio === undefined) return discursiva
  return mudarCriterio(discursiva, chaveDoCriterio, { ...criterio, niveis: criterio.niveis.map((nivel) => (nivel.chave === chaveDoNivel ? { ...nivel, ...campos } : nivel)) })
}

export interface ErrosDoNivel {
  readonly nome?: string
  readonly descricao?: string
}

export interface ErrosDoCriterio {
  readonly nome?: string
  readonly niveis: readonly ErrosDoNivel[]
}

export interface ErrosDaDiscursiva {
  readonly enunciado?: string
  readonly genero?: string
  readonly textoMotivador?: string
  readonly limite?: string
  readonly criterios: readonly ErrosDoCriterio[]
}

export interface ErrosDoFormulario {
  readonly itens: readonly ErrosDaDiscursiva[]
  readonly geral?: string
}

export const rotuloDoEnunciado = (formato: FormatoDaDiscursiva): string => (formato === 'redacao' ? 'Tema da redação' : 'Enunciado')

/** "De 100 a 1.500 caracteres": o que o campo do limite aceita, por formato. */
export function textoDoIntervaloDoLimite(formato: FormatoDaDiscursiva): string {
  return `de ${formatNumber(MINIMO_DO_LIMITE_DE_CARACTERES[formato])} a ${formatNumber(MAXIMO_DO_LIMITE_DE_CARACTERES[formato])} caracteres`
}

function erroDoLimite(texto: string, formato: FormatoDaDiscursiva): string | undefined {
  const limpo = texto.trim()
  if (limpo === '') return 'Diga o limite de caracteres da resposta.'
  const numero = /^\d+$/.test(limpo) ? Number(limpo) : Number.NaN
  if (!(numero >= MINIMO_DO_LIMITE_DE_CARACTERES[formato] && numero <= MAXIMO_DO_LIMITE_DE_CARACTERES[formato])) return `O limite vai ${textoDoIntervaloDoLimite(formato)}, em número inteiro.`
  return undefined
}

function conferirTextoObrigatorio(texto: string, maximo: number, falta: string, passa: string): string | undefined {
  const tamanho = texto.trim().length
  if (tamanho === 0) return falta
  if (tamanho > maximo) return passa
  return undefined
}

/** Só inclui a chave quando há erro: o tipo estrito do projeto não aceita `chave: undefined`. */
function sem<T extends object>(campos: { [K in keyof T]: T[K] | undefined }): T {
  return Object.fromEntries(Object.entries(campos).filter(([, valor]) => valor !== undefined)) as T
}

function errosDaDiscursiva(discursiva: DiscursivaRascunho): ErrosDaDiscursiva {
  const { formato } = discursiva
  const redacao = formato === 'redacao'
  const enunciado = conferirTextoObrigatorio(
    discursiva.enunciado,
    MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[formato],
    redacao ? 'Escreva o tema da redação.' : 'Escreva o enunciado da questão.',
    `${rotuloDoEnunciado(formato)} passa de ${formatNumber(MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[formato])} caracteres.`,
  )
  const genero = redacao ? conferirTextoObrigatorio(discursiva.genero, MAXIMO_DO_GENERO, 'Diga o gênero do texto que o aluno vai escrever.', `O gênero passa de ${String(MAXIMO_DO_GENERO)} caracteres.`) : undefined
  const textoMotivador = redacao && discursiva.textoMotivador.trim().length > MAXIMO_DO_TEXTO_MOTIVADOR ? `O texto motivador passa de ${formatNumber(MAXIMO_DO_TEXTO_MOTIVADOR)} caracteres.` : undefined
  const limite = erroDoLimite(discursiva.limite, formato)
  const criterios = discursiva.criterios.map((criterio) => ({
    ...sem<{ nome: string }>({ nome: conferirTextoObrigatorio(criterio.nome, MAXIMO_DO_NOME_DO_CRITERIO, 'Dê um nome ao critério.', `O nome do critério passa de ${String(MAXIMO_DO_NOME_DO_CRITERIO)} caracteres.`) }),
    niveis: criterio.niveis.map((nivel) =>
      sem<ErrosDoNivel>({
        nome: conferirTextoObrigatorio(nivel.nome, MAXIMO_DO_NOME_DO_NIVEL, 'Dê um nome ao nível.', `O nome do nível passa de ${String(MAXIMO_DO_NOME_DO_NIVEL)} caracteres.`),
        descricao: conferirTextoObrigatorio(nivel.descricao, MAXIMO_DA_DESCRICAO_DO_NIVEL, 'Descreva o que o aluno mostra neste nível.', `A descrição do nível passa de ${String(MAXIMO_DA_DESCRICAO_DO_NIVEL)} caracteres.`),
      }),
    ),
  }))
  return { ...sem<Omit<ErrosDaDiscursiva, 'criterios'>>({ enunciado, genero, textoMotivador, limite }), criterios }
}

function comErro(erros: ErrosDaDiscursiva): boolean {
  return erros.enunciado !== undefined || erros.genero !== undefined || erros.textoMotivador !== undefined || erros.limite !== undefined || erros.criterios.some((criterio) => criterio.nome !== undefined || criterio.niveis.some((nivel) => nivel.nome !== undefined || nivel.descricao !== undefined))
}

function itemDoPedido(discursiva: DiscursivaRascunho): unknown {
  const redacao = discursiva.formato === 'redacao'
  return {
    formato: discursiva.formato,
    enunciado: discursiva.enunciado,
    ...(redacao ? { genero: discursiva.genero } : {}),
    ...(redacao && discursiva.textoMotivador.trim() !== '' ? { textoMotivador: discursiva.textoMotivador } : {}),
    limiteDeCaracteres: Number(discursiva.limite.trim()),
    habilidade: discursiva.habilidade?.codigo ?? null,
    ...(discursiva.citacao === undefined ? {} : { citacao: discursiva.citacao }),
    rubrica: { criterios: discursiva.criterios.map((criterio) => ({ nome: criterio.nome, niveis: criterio.niveis.map((nivel) => ({ nome: nivel.nome, descricao: nivel.descricao })) })) },
  }
}

export interface Conferido {
  readonly erros: ErrosDoFormulario
  /** O que a API recebe, só quando nenhum campo tem erro. */
  readonly pedido: DiscursivaEscrita[] | undefined
}

/**
 * Confere o rascunho **campo a campo** antes de mandar e, sem erro, monta o que a API recebe. A conta é a do contrato (`@educa/shared`, `discursivaEscritaSchema`): os tetos
 * (enunciado 1.200, tema 600, limite de 100 a 1.500 ou de 500 a 5.000, rubrica de 1 a 6 critérios com 2 a 6 níveis) vêm de lá, e o texto é medido sem o espaço das pontas, como o contrato o mede.
 * `objetivas` é quantas questões objetivas o artefato tem: com elas a soma passa de 20 ou não.
 */
export function conferirDiscursivas(rascunhos: readonly DiscursivaRascunho[], objetivas: number): Conferido {
  const itens = rascunhos.map(errosDaDiscursiva)
  let geral: string | undefined
  if (rascunhos.length + objetivas === 0) geral = TEXTO_DO_TOTAL_VAZIO
  else if (rascunhos.length + objetivas > MAXIMO_DE_ITENS_NA_ATIVIDADE) geral = TEXTO_DA_DISCURSIVA_A_MAIS
  if (itens.some(comErro) || geral !== undefined) return { erros: geral === undefined ? { itens } : { itens, geral }, pedido: undefined }
  const lidos = rascunhos.map((rascunho) => discursivaEscritaSchema.safeParse(itemDoPedido(rascunho)))
  const pedido: DiscursivaEscrita[] = []
  for (const lido of lidos) {
    // O contrato recusa o que os campos não pegam (um código de habilidade que a BNCC não tem): a tela diz uma frase só.
    if (!lido.success) return { erros: { itens, geral: TEXTO_DO_CONTRATO_RECUSADO }, pedido: undefined }
    pedido.push(lido.data)
  }
  return { erros: { itens }, pedido }
}

/** O resumo que a leitura diz do limite: "Resposta de até 1.500 caracteres". */
export function textoDoLimiteDaResposta(limite: number): string {
  return `Resposta de até ${formatNumber(limite)} caracteres`
}

/** As três adaptações que reescrevem texto de questão: nenhuma alcança o enunciado nem a rubrica da discursiva e da redação, que entram na versão adaptada como o professor as escreveu (D55; Tech Spec §5, passo 1). */
const ADAPTACOES_QUE_NAO_ALCANCAM_A_DISCURSIVA: readonly string[] = ['linguagem_direta', 'enunciado_simplificado', 'leitura_de_apoio']

export const TEXTO_DAS_ADAPTACOES_E_A_DISCURSIVA =
  'Nesta versão, as adaptações de linguagem (Linguagem direta, Enunciado simplificado e Leitura de apoio) mudam só as questões objetivas: o enunciado e a rubrica das discursivas e da redação ficam como você escreveu.'

/** A versão adaptada que leva discursiva e pediu alguma das três adaptações de linguagem: a tela diz, antes de a professora aprovar, o que elas não alcançam. */
export function adaptacaoNaoAlcancaADiscursiva(artefato: Pick<ArtefatoResponse, 'adaptacao' | 'conteudo'>): boolean {
  if (artefato.adaptacao === null || artefato.conteudo.tipo !== 'atividade_objetiva') return false
  if ((artefato.conteudo.discursivas ?? []).length === 0) return false
  return artefato.adaptacao.tipos.some((tipo) => ADAPTACOES_QUE_NAO_ALCANCAM_A_DISCURSIVA.includes(tipo))
}

/** O que o documento é, para a linha de dados do alto: a atividade que ninguém gerou diz o que a professora escreveu (a redação, ou as discursivas) e que foi à mão. */
export function nomeDoDocumento(artefato: Pick<ArtefatoResponse, 'tipo' | 'origemId' | 'escritoAMao' | 'conteudo'>, nomeDoTipo: string): string {
  if (artefato.origemId !== null) return 'Versão adaptada'
  if (artefato.escritoAMao !== true || artefato.conteudo.tipo !== 'atividade_objetiva') return nomeDoTipo
  return artefato.conteudo.questoes.length === 0 && artefato.conteudo.discursivas?.length === 1 && artefato.conteudo.discursivas[0]?.formato === 'redacao' ? 'Redação, escrita à mão' : 'Atividade escrita à mão'
}

/** O nome do item no formulário: "Redação", ou "Discursiva 3" (a numeração segue as objetivas). */
export function nomeDoItem(formato: FormatoDaDiscursiva, numero: number): string {
  return formato === 'redacao' ? 'Redação' : `Discursiva ${String(numero)}`
}

/** A legenda da rubrica do item. */
export function rotuloDaRubrica(formato: FormatoDaDiscursiva, numero: number): string {
  return formato === 'redacao' ? 'Rubrica da redação' : `Rubrica da discursiva ${String(numero)}`
}

/** O texto do botão que tira o item. */
export function rotuloDeRemover(formato: FormatoDaDiscursiva): string {
  return formato === 'redacao' ? 'Remover a redação' : 'Remover a discursiva'
}

/**
 * A atividade sem objetiva: o artefato do cartão Rubrica. É só nele que uma discursiva pode ter vindo do modelo sem página, e só dele se diz "Rubrica sem página do material". Na atividade com objetivas a gerada tem sempre a página
 * (Tech Spec, seção 8), e a sem página é a que a professora escreveu à mão: a tela não diz dela o que a IA deixou de fazer.
 */
export const isSoRubrica = (conteudo: { readonly questoes: readonly unknown[] }): boolean => conteudo.questoes.length === 0

/** O que a tela do editor mostra de uma atividade, antes de saber se a professora está editando. */
export interface VistaDoEditor {
  readonly discursivas: readonly Discursiva[]
  readonly objetivas: number
  readonly motivo: string | undefined
  readonly titulo: string
  readonly apoio: string
  readonly rotuloDoBotao: string
  /** A discursiva sem página diz que não tem: só a do artefato gerado pelo cartão Rubrica. */
  readonly dizSemPagina: boolean
}

const APOIO_SEM_DISCURSIVA = 'Escreva uma questão aberta, com a rubrica. A correção é sempre sua.'
const APOIO_COM_DISCURSIVA = 'Revise a rubrica antes de aplicar. A correção é sua: o Assistente não corrige nem sugere nível.'
/** Na atividade escrita à mão não houve Assistente, e a orientação não o cita. */
const APOIO_DA_ESCRITA_A_MAO = 'Revise a rubrica antes de aplicar. A correção é sempre sua.'

function tituloDoEditor(discursivas: readonly Discursiva[], objetivas: number): string {
  if (discursivas.length === 1 && discursivas[0]?.formato === 'redacao') return 'Redação'
  return objetivas > 0 ? 'Questões discursivas' : 'Discursivas'
}

function rotuloDoBotaoDeEditar(discursivas: readonly Discursiva[]): string {
  if (discursivas.length === 0) return 'Acrescentar discursiva'
  return discursivas.length === 1 && discursivas[0]?.formato === 'redacao' ? 'Editar a redação' : 'Editar as discursivas'
}

function apoioDoEditor(discursivas: readonly Discursiva[], escritoAMao: boolean): string {
  if (discursivas.length === 0) return APOIO_SEM_DISCURSIVA
  return escritoAMao ? APOIO_DA_ESCRITA_A_MAO : APOIO_COM_DISCURSIVA
}

/** `undefined` quando a tela não mostra nada: o artefato não é atividade, ou não tem discursiva e já não aceita acrescentar. */
export function vistaDoEditor(artefato: ArtefatoResponse): VistaDoEditor | undefined {
  const { conteudo } = artefato
  if (conteudo.tipo !== 'atividade_objetiva') return undefined
  const discursivas = conteudo.discursivas ?? []
  const motivo = motivoDoEditorFechado(artefato)
  if (discursivas.length === 0 && motivo !== undefined) return undefined
  const objetivas = conteudo.questoes.length
  return {
    discursivas,
    objetivas,
    motivo,
    titulo: tituloDoEditor(discursivas, objetivas),
    apoio: apoioDoEditor(discursivas, artefato.escritoAMao === true),
    rotuloDoBotao: rotuloDoBotaoDeEditar(discursivas),
    dizSemPagina: artefato.escritoAMao !== true && isSoRubrica(conteudo),
  }
}
