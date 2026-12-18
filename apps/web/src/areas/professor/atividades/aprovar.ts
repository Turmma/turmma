import { ErrorCode, NOME_DO_MOTIVO_DE_DESTAQUE, type ArtefatoResponse, type AtividadeAplicada, type Destaque, type DestaqueAbertoResponse, type GabaritoCorrigidoResponse, type GabaritoLidoResponse, type MotivoDeDestaque, type CorrecaoDoLoteResponse, type DiscursivasPendentes, type OrigemDaCorrecao, type RecorrecaoDaTela, type RespostasDiscursivasResponse, type ResumoDoLote } from '@educa/shared'
import { ApiError, AVISO_DE_SALVAMENTO_INCERTO, errorMessage, isSalvamentoIncerto } from '../../../api/client'
import { caminhoDaTurmaDoProfessor, PROFESSOR_ROUTES } from '../../../paths'
import type { ConfirmDialogRow } from '../../../components/ui/overlays/ConfirmDialog'
import { formatDayAndTime, formatNumber, formatQuantity } from '../../../format'
import { AUTOR_QUE_SAIU } from '../artefatos/entregas'

/**
 * O que a tela de aprovar a correção diz (`docs/interface.md` 11.5; D33, D46, D56). **É diagnóstico, não nota**: tudo
 * aqui fala em acertos, questões e habilidades. Nenhum texto desta tela usa "nota", "conceito" nem "pontuação", e o
 * teste confere.
 */

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/**
 * Para onde "Voltar para a turma" leva, **relativo à área**: a turma da correção, quando a entrega inteira já a trouxe, e a
 * lista de turmas enquanto ela não chegou ou a leitura falhou. A correção em si não diz a turma.
 */
export function caminhoDeVoltaDaCorrecao(turmaId: string | undefined): string {
  return turmaId === undefined ? PROFESSOR_ROUTES.turmas : caminhoDaTurmaDoProfessor(turmaId)
}

/** "3,4 de 5 questões": a média de acertos da turma, em questões. */
export function textoDaMedia(resumo: Pick<ResumoDoLote, 'mediaDeAcertos' | 'questoes'>): string {
  return `${numero.format(resumo.mediaDeAcertos)} de ${String(resumo.questoes)} ${resumo.questoes === 1 ? 'questão' : 'questões'}`
}

/**
 * Quem respondeu, e a turma de hoje à parte. Não é "N de M": `corrigidos` conta o trabalho feito, inclusive de quem saiu
 * da turma antes de a professora encerrar, e `alunosDaTurma` é a turma de agora. Juntos como fração, depois de uma
 * transferência a tela diria "5 de 4 alunos" (docblock de `resumoDoLote`, na API).
 */
export function textoDosCorrigidos(resumo: Pick<ResumoDoLote, 'corrigidos' | 'alunosDaTurma'>): string {
  const responderam = `${String(resumo.corrigidos)} ${resumo.corrigidos === 1 ? 'aluno respondeu' : 'alunos responderam'}`
  return `${responderam} · ${String(resumo.alunosDaTurma)} na turma hoje`
}

/** A faixa da distribuição: "0 a 1 acerto", "2 acertos", "4 a 5 acertos". */
export function rotuloDaFaixa(faixa: { readonly de: number; readonly ate: number }): string {
  if (faixa.de === faixa.ate) return `${String(faixa.de)} ${faixa.de === 1 ? 'acerto' : 'acertos'}`
  return `${String(faixa.de)} a ${String(faixa.ate)} acertos`
}

export function textoDeAlunos(quantos: number): string {
  return `${String(quantos)} ${quantos === 1 ? 'aluno' : 'alunos'}`
}

/**
 * O que cada motivo de destaque quer dizer, **como fato do trabalho, nunca como juízo sobre o aluno** (D57): o que se vê
 * nas respostas, e não o que isso diria da pessoa.
 */
export const EXPLICACAO_DO_MOTIVO: Readonly<Record<MotivoDeDestaque, string>> = {
  em_branco: 'Nenhuma questão foi respondida.',
  fora_do_historico: 'Os acertos ficaram bem acima ou bem abaixo dos que ele teve nas correções aprovadas desta disciplina.',
  padrao_de_erro: 'A mesma alternativa em todas as questões respondidas.',
}

/** Por que a correção do aluno foi destacada, em texto: "Em branco · Padrão de erro para conferir". */
export function motivosDoDestaque(destaque: Pick<Destaque, 'motivos'>): string {
  return destaque.motivos.map((motivo) => NOME_DO_MOTIVO_DE_DESTAQUE[motivo]).join(' · ')
}

/** A explicação de cada motivo do destaque, uma frase por motivo. */
export function explicacoesDoDestaque(destaque: Pick<Destaque, 'motivos'>): string {
  return destaque.motivos.map((motivo) => EXPLICACAO_DO_MOTIVO[motivo]).join(' ')
}

/**
 * A linha do destaque na lista: o motivo, os acertos e, quando o lote os traz, como a resposta entrou (só o papel) e as saídas da aba (só a avaliativa online). Cada parte é um `if`, e a ordem é a de leitura. Nenhuma parte compara o
 * aluno com os colegas (D88).
 */
export function detalheDoDestaque(destaque: Destaque, lote: { readonly comSaidas: boolean }): string {
  const partes = [motivosDoDestaque(destaque), acertosDoAluno(destaque)].filter((parte) => parte !== '')
  if (destaque.origem !== undefined) partes.push(textoDaOrigem(destaque.origem))
  if (lote.comSaidas) partes.push(`${ROTULO_DA_SAIDA_DA_ABA}: ${textoDasSaidas(destaque)}`)
  return partes.join(' · ')
}

/** O lote tem questão anulada? A chave `anuladas` só existe na questão que tem uma (o lote online e o gravado antes da F6b não a trazem). */
export function hasAnulada(resumo: Pick<ResumoDoLote, 'porQuestao'>): boolean {
  return resumo.porQuestao.some((questao) => questao.anuladas !== undefined)
}

/** O fato da questão que 90% dos corrigidos acertou, com ao menos 5 (D88): vem em texto na linha da questão, e nenhum aluno ganha marca por ele. */
export const QUASE_TODOS_ACERTARAM = 'Quase todos acertaram'

/** "8 de 10", e "8 de 10 · Quase todos acertaram" quando o lote diz que a questão é das que quase todos acertaram. */
export function acertaramNaQuestao(questao: Pick<ResumoDoLote['porQuestao'][number], 'acertos' | 'quaseTodosAcertaram'>, corrigidos: number): string {
  const acertaram = `${String(questao.acertos)} de ${String(corrigidos)}`
  return questao.quaseTodosAcertaram === true ? `${acertaram} · ${QUASE_TODOS_ACERTARAM}` : acertaram
}

/** "1 anulada", "2 anuladas": a coluna "Anuladas" do resumo por questão. A questão sem anulada não traz a chave, e a célula diz "Nenhuma". */
export function textoDasAnuladas(anuladas: number | undefined): string {
  if (anuladas === undefined || anuladas === 0) return 'Nenhuma'
  return `${String(anuladas)} ${anuladas === 1 ? 'anulada' : 'anuladas'}`
}

/** O que o aluno marcou numa questão, na abertura do destaque: a anulada diz isso, e não "Em branco" (ela conta como erro; `cenarios.md` RF16). */
export function marcouNaQuestao(resposta: Pick<DestaqueAbertoResponse['respostas'][number], 'alternativa' | 'anulada'>): string {
  if (resposta.anulada === true) return 'Anulada (conta como erro)'
  return resposta.alternativa === null ? 'Em branco' : letraDaAlternativa(resposta.alternativa)
}

/** O resultado de uma questão na abertura do destaque: a anulada é resposta, e errada, e nunca "Não respondeu". */
export function resultadoDaQuestao(resposta: Pick<DestaqueAbertoResponse['respostas'][number], 'alternativa' | 'anulada' | 'correta'>): string {
  if (resposta.correta) return 'Acertou'
  return resposta.alternativa === null && resposta.anulada !== true ? 'Não respondeu' : 'Errou'
}

/** O lote é da prova no papel? Só nele a API devolve a `origem` de cada aluno. */
export function hasOrigem(correcao: Pick<CorrecaoDoLoteResponse, 'destaques' | 'outras'>): boolean {
  return [...correcao.destaques, ...correcao.outras].some((aluno) => aluno.origem !== undefined)
}

const listaDeQuestoes = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })

/**
 * Como as respostas do aluno entraram, em texto (prova no papel, 17.0; RF16): "lançada à mão", "conferida nas questões 3 e 7" (na numeração original, a do lote) ou "lida". A ordem é a das contagens do registro:
 * a mão primeiro, depois a conferida, depois a lida, e um aluno só conta como uma. **"Conferida" diz que a professora resolveu a dúvida na tela, nunca que abriu a foto** (D56; AIA da correção, 1.10), e esta frase
 * não é somada por aluno entre provas nem por professor.
 */
export function textoDaOrigem(origem: OrigemDaCorrecao): string {
  if (origem.manual) return 'lançada à mão'
  if (origem.conferidas.length === 0) return 'lida'
  const questoes = [...origem.conferidas].sort((a, b) => a - b).map(String)
  return `conferida ${questoes.length === 1 ? 'na questão' : 'nas questões'} ${listaDeQuestoes.format(questoes)}`
}

/**
 * "2 de 5 acertos", e quantas ficaram em branco quando ficou alguma. **Com `total = 0` (a atividade só de discursivas, a redação) não há acerto a dizer, e a frase é vazia**: "0 de 0" diria ao professor que o Assistente corrigiu o que ele não corrigiu (D55;
 * Tech Spec §7b(d)).
 */
export function acertosDoAluno(correcao: { readonly acertos: number; readonly total: number; readonly emBranco: number }): string {
  if (correcao.total === 0) return ''
  const acertos = `${String(correcao.acertos)} de ${String(correcao.total)} ${correcao.total === 1 ? 'acerto' : 'acertos'}`
  return correcao.emBranco === 0 ? acertos : `${acertos} · ${String(correcao.emBranco)} em branco`
}

/** O estado do destaque: fechado, falta abrir; aberto, a hora em que foi aberto (é o que o registro da validação guarda). */
export function estadoDoDestaque(destaque: Pick<Destaque, 'abertoEm'>, opcoes: { fuso?: string; agora?: Date } = {}): { readonly aberto: boolean; readonly texto: string } {
  if (destaque.abertoEm === null) return { aberto: false, texto: 'Falta abrir' }
  return { aberto: true, texto: `Aberto · ${formatDayAndTime(destaque.abertoEm, opcoes)}` }
}

export interface ContadorDosDestaques {
  /** "3 de 5 destaques abertos". */
  readonly texto: string
  /** "Faltam 3 discursivas", só com discursiva esperando a correção da professora (discursiva-e-redacao, 14.0). */
  readonly discursivas: string | undefined
  /** Por que o botão de aprovar está desligado, ou `undefined` quando ele está ligado. */
  readonly porQue: string | undefined
}

/** Quantas respostas discursivas esperam a correção da professora, somadas todas as questões. Sem o campo (a atividade sem discursiva), zero. */
export function discursivasQueFaltam(pendentes: DiscursivasPendentes | undefined): number {
  return Object.values(pendentes ?? {}).reduce((soma, quantas) => soma + quantas, 0)
}

/**
 * "Falta 1 discursiva", "Faltam 3 discursivas": a **soma** das respostas que esperam, a mesma que a seção "Questões discursivas" diz questão a questão ("Faltam 25 respostas"). O número é o da API
 * (`discursivasPendentes`), e a tela não o conta pelos alunos.
 */
export function textoDasDiscursivasQueFaltam(quantas: number): string {
  return quantas === 1 ? 'Falta 1 discursiva' : `Faltam ${formatNumber(quantas)} discursivas`
}

/**
 * O contador ao lado do botão de aprovar, que **diz por que ele está desligado** (D33; regra 50, item 8): faltam destaques
 * para abrir, ou discursivas para corrigir. Quem libera o botão é a API (`podeAprovar`), e não a conta da tela: se as duas
 * discordarem, vale a API, e o texto manda atualizar.
 */
export function contadorDosDestaques(correcao: Pick<CorrecaoDoLoteResponse, 'destaques' | 'destaquesAbertos' | 'podeAprovar' | 'discursivasPendentes' | 'modo'>): ContadorDosDestaques {
  const total = correcao.destaques.length
  const faltam = total - correcao.destaquesAbertos
  const faltamDiscursivas = discursivasQueFaltam(correcao.discursivasPendentes)
  const texto = total === 0 ? 'Nenhuma correção destacada neste lote' : `${String(correcao.destaquesAbertos)} de ${String(total)} ${total === 1 ? 'destaque aberto' : 'destaques abertos'}`
  const discursivas = faltamDiscursivas === 0 ? undefined : textoDasDiscursivasQueFaltam(faltamDiscursivas)
  if (correcao.podeAprovar) return { texto, discursivas, porQue: undefined }
  return { texto, discursivas, porQue: porQueNaoLiberou(faltam, faltamDiscursivas, isLoteDoPapel(correcao)) }
}

/** O que falta para o botão de aprovar ligar. No papel a discursiva não se corrige resposta por resposta: lança-se pela folha. */
function porQueNaoLiberou(destaques: number, discursivas: number, noPapel: boolean): string {
  const quaisDestaques = destaques === 1 ? 'o destaque que falta' : `os ${String(destaques)} destaques que faltam`
  const [fazer, Fazer] = noPapel ? ['lance', 'Lance'] : ['corrija', 'Corrija']
  if (destaques > 0 && discursivas > 0) return `Abra ${quaisDestaques} e ${fazer} as discursivas que faltam para liberar a aprovação.`
  if (destaques > 0) return `Abra ${quaisDestaques} para liberar a aprovação.`
  if (discursivas > 0) return `${Fazer} as discursivas que faltam para liberar a aprovação.`
  return 'A aprovação ainda não foi liberada. Atualize a tela.'
}

/** O que a tela do lote pendente diz com a correção de objetiva suspensa na escola (D60; AIA da correção, 1.7): o que parou e o que ainda se pode fazer, sem dizer quem suspendeu. */
export const AVISO_DO_LOTE_SUSPENSO = 'A função "Correção de objetiva" está suspensa nesta escola. Esta correção fica esperando e pode ser aprovada quando a função voltar; por ora, só pode ser rejeitada. Fale com a coordenação para saber quando ela volta.'

/** O motivo ao lado do botão de aprovar desligado pela suspensão, no lugar do que fala dos destaques. */
export const PORQUE_DA_SUSPENSAO = 'A aprovação está parada: a função está suspensa nesta escola.'

/** "Rever correção": a ação que reabre a correção de **uma** resposta já aprovada (RF16). Não se chama "Corrigir de novo", que é a da objetiva, nem "Corrigir", que é a de quem ainda não corrigiu. */
export const ROTULO_DE_REVER_A_CORRECAO = 'Rever correção'
export const ROTULO_DE_REABRIR_A_CORRECAO = 'Reabrir a correção'
export const TEXTO_DE_REVER_A_CORRECAO = 'Depois de aprovada, uma correção só muda se você a reabrir. O aluno segue lendo a versão aprovada até você aprovar de novo.'

type RespostaParaRever = RespostasDiscursivasResponse['respostas'][number]

/** Quem é a resposta na tela: o nome, quando a leitura o traz (depois de aprovado o lote, a correção às cegas já foi revelada), e senão "Resposta 7". Nunca o id. */
export function quemEstaNaResposta(resposta: Pick<RespostaParaRever, 'aluno' | 'ordem'>): string {
  return resposta.aluno?.nome ?? `Resposta ${String(resposta.ordem)}`
}

/** A resposta que se pode reabrir: a que já tem versão aprovada, ou a em branco que nunca teve correção. A que já tem versão pendente já está reaberta, e a escrita sem correção ainda espera a primeira. */
export function canReabrir(resposta: Pick<RespostaParaRever, 'correcao' | 'emBranco'>): boolean {
  return resposta.correcao === undefined ? resposta.emBranco : resposta.correcao.aprovada
}

/** O que a linha da resposta diz dela: aprovada, em branco, ou já reaberta (a versão nova espera a professora e o lote). */
export function situacaoDaRespostaAprovada(resposta: Pick<RespostaParaRever, 'correcao' | 'emBranco'>): string {
  if (resposta.correcao === undefined) return resposta.emBranco ? 'Em branco' : 'Espera correção'
  return resposta.correcao.aprovada ? 'Aprovada' : 'Reaberta: espera a sua correção'
}

/** A confirmação de reabrir, antes de chamar a API (regra 50, item 8): o aluno, a questão, o que ele segue lendo e o que acontece com o lote. */
export function resumoDeRever(quem: string, numeroDaQuestao: number): readonly [ConfirmDialogRow, ...ConfirmDialogRow[]] {
  return [
    { rotulo: 'Aluno', valor: quem },
    { rotulo: 'Questão', valor: String(numeroDaQuestao) },
    { rotulo: 'O aluno', valor: 'Segue lendo a versão anterior até você aprovar de novo' },
    { rotulo: 'O lote', valor: 'Volta a esperar a sua aprovação' },
  ]
}
export const EFEITO_DE_REVER_A_CORRECAO = 'Você muda o nível e a devolutiva na tela de correção, e a versão anterior não se apaga. Fica registrado que você reabriu esta correção, com a data e a hora.'
export const AVISO_DA_CORRECAO_REABERTA = 'Correção reaberta. O aluno segue lendo a versão anterior, e o lote espera a sua aprovação. Corrija a resposta em “Questões discursivas” e aprove de novo.'

/** O nome do botão que recusa o lote. Está na barra presa, com o mesmo tamanho do que aprova (D59), e o diálogo se chama igual. */
export const ROTULO_DE_REJEITAR_O_LOTE = 'Rejeitar a correção'

/** "Aprovar 28 correções": o botão diz o que acontece, com a quantidade. */
export function rotuloDeAprovar(corrigidos: number): string {
  return corrigidos === 1 ? 'Aprovar 1 correção' : `Aprovar ${String(corrigidos)} correções`
}

/** O lote é da prova **no papel**? Então não há texto de aluno na tela: a discursiva se lança pela folha, aluno por aluno, e não se corrige resposta por resposta (assistente-e-papel-na-discursiva). */
export function isLoteDoPapel(correcao: Pick<CorrecaoDoLoteResponse, 'modo'>): boolean {
  return correcao.modo === 'papel_foto'
}

export const APOIO_DAS_DISCURSIVAS = 'A correção delas é sua, resposta por resposta. O Assistente não corrige nem sugere nível.'
/** O que o lote sem objetiva diz no topo, onde a assinatura da IA não aparece porque ela não corrigiu nada (D55). */
export const QUEM_CORRIGIU_SEM_OBJETIVA = 'Você corrigiu as discursivas, resposta por resposta. Nada chega aos alunos antes da sua aprovação.'
export const QUEM_CORRIGIU_SEM_OBJETIVA_NO_PAPEL = 'A correção das discursivas é sua, pela folha, aluno por aluno. Nada chega aos alunos antes da sua aprovação.'
export const APOIO_DAS_DISCURSIVAS_NO_PAPEL = 'A correção delas é sua: você lê a folha e lança o nível e a devolutiva, aluno por aluno. O Assistente não corrige nem sugere nível.'
export const TEXTO_DE_REVER_NO_PAPEL = 'Depois de aprovada, uma correção só muda se você a reabrir, no lançamento do aluno. O aluno segue lendo a versão aprovada até você aprovar de novo.'

/** A linha "Correção às cegas" do diálogo, quando há discursiva corrigida com o nome: no papel ela nunca é cega, e a frase diz isso em vez de falar em "ao menos uma". */
export const SEM_CEGA_NO_PAPEL = 'Sem correção cega: no papel você lança pelo nome'

function textoDaCega(correcao: Pick<CorrecaoDoLoteResponse, 'modo'>, discursivas: NonNullable<CorrecaoDoLoteResponse['discursivas']>): string {
  if (isLoteDoPapel(correcao)) return SEM_CEGA_NO_PAPEL
  if (discursivas.cega) return 'Sim, todas sem o nome do aluno'
  return discursivas.corrigidas === 0 ? 'Não se aplica' : 'Não, ao menos uma com o nome à vista'
}

/** Quantas correções o botão de aprovar conta: os alunos corrigidos pelo gabarito, ou, na atividade sem objetiva, as respostas que a professora corrigiu. */
export function corrigidosDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'discursivas'>): number {
  return semObjetivas(correcao) ? (correcao.discursivas?.corrigidas ?? 0) : correcao.resumo.corrigidos
}

/** O lote é o da atividade **sem objetiva** (só discursivas, ou a redação)? Então o Assistente não corrigiu nada, e a tela não tem resumo de acerto, "0 de 0" nem a assinatura da correção por IA (D55; Tech Spec §7b(d)). */
export function semObjetivas(correcao: Pick<CorrecaoDoLoteResponse, 'resumo'>): boolean {
  return correcao.resumo.questoes === 0
}

const listaDePessoas = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })

/** Quem corrigiu as discursivas, pelo nome; a pessoa que saiu da escola não tem nome, e a frase diz isso (o id sobrevive no registro). */
export function textoDeQuemCorrigiu(corrigidasPor: NonNullable<CorrecaoDoLoteResponse['discursivas']>['corrigidasPor']): string {
  if (corrigidasPor.length === 0) return 'Ninguém ainda'
  return listaDePessoas.format(corrigidasPor.map((pessoa) => pessoa.nome ?? AUTOR_QUE_SAIU))
}

/**
 * O que o diálogo de aprovar mostra antes de confirmar: a atividade, a turma, quantas correções e os destaques abertos. Com discursivas, mais quatro linhas, **as mesmas contas que o servidor grava em `apresentado.discursivas`**
 * (lidas do `GET`, nunca contadas aqui): quantas discursivas foram corrigidas, quantas ficaram em branco, se foi às cegas e quem corrigiu (discursiva-e-redacao, 14.0; D56).
 */
export function resumoDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'titulo' | 'resumo' | 'destaques' | 'destaquesAbertos' | 'discursivas' | 'modo'>, nomeDaTurma: string | undefined): readonly [ConfirmDialogRow, ...ConfirmDialogRow[]] {
  const total = correcao.destaques.length
  const identificacao: [ConfirmDialogRow, ...ConfirmDialogRow[]] = [
    { rotulo: 'Atividade', valor: correcao.titulo },
    { rotulo: 'Turma', valor: nomeDaTurma ?? 'Turma da atividade' },
  ]
  // Sem objetiva não há correção por gabarito nem destaque: as linhas delas diriam "0 alunos responderam" de uma atividade que foi respondida (D55).
  const base: [ConfirmDialogRow, ...ConfirmDialogRow[]] = semObjetivas(correcao)
    ? identificacao
    : [
        ...identificacao,
        { rotulo: 'Correções', valor: textoDosCorrigidos(correcao.resumo) },
        { rotulo: 'Destaques abertos', valor: total === 0 ? 'Nenhum para abrir' : `${String(correcao.destaquesAbertos)} de ${String(total)}` },
      ]
  const discursivas = correcao.discursivas
  if (discursivas === undefined) return base
  return [
    ...base,
    { rotulo: 'Discursivas corrigidas', valor: formatNumber(discursivas.corrigidas) },
    { rotulo: 'Discursivas em branco', valor: formatNumber(discursivas.emBranco) },
    { rotulo: 'Correção às cegas', valor: textoDaCega(correcao, discursivas) },
    { rotulo: 'Corrigidas por', valor: textoDeQuemCorrigiu(discursivas.corrigidasPor) },
  ]
}

export const EFEITO_DE_APROVAR_O_LOTE =
  'O diagnóstico por habilidade chega aos alunos da turma. Fica registrado o que a tela mostrou, os destaques que você abriu e que você confirmou, com a data e a hora.'
/** Com discursivas, o que chega ao aluno também é o que a professora marcou e escreveu: os níveis e a devolutiva dela. */
export const EFEITO_DE_APROVAR_O_LOTE_COM_DISCURSIVAS =
  'O diagnóstico por habilidade e, nas discursivas, os níveis e a devolutiva que você escreveu chegam aos alunos da turma. Fica registrado o que a tela mostrou, os destaques que você abriu e que você confirmou, com a data e a hora.'
/** Na atividade sem objetiva não há diagnóstico por habilidade: só o que a professora corrigiu. */
export const EFEITO_DE_APROVAR_O_LOTE_SO_DISCURSIVAS =
  'Os níveis e a devolutiva que você escreveu chegam aos alunos da turma. Fica registrado o que a tela mostrou, quem corrigiu e quem confirmou, com a data e a hora.'

/** O que aprovar faz, pelo que o lote tem: só objetivas, objetivas com discursivas, ou só discursivas. */
export function efeitoDeAprovarOLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'discursivas'>): string {
  if (correcao.discursivas === undefined) return EFEITO_DE_APROVAR_O_LOTE
  return semObjetivas(correcao) ? EFEITO_DE_APROVAR_O_LOTE_SO_DISCURSIVAS : EFEITO_DE_APROVAR_O_LOTE_COM_DISCURSIVAS
}

/** A falha ao aprovar que não é nenhum caso conhecido: nada foi publicado, e o lote segue pendente na tela até a API responder (D56). */
export const FALHA_AO_APROVAR = 'Não foi possível aprovar. Nada foi publicado. Tente de novo em instantes.'
export const EFEITO_DE_REJEITAR_O_LOTE = 'Nenhum aluno recebe o diagnóstico desta correção. Fica registrado que você rejeitou, com a data, a hora e o motivo.'
export const AVISO_DA_REJEICAO_DO_LOTE = 'Diga o que está errado na correção. Se for o gabarito de uma questão, não rejeite: corrija o gabarito dela, na aba Resumo. Não escreva nome de aluno.'
/** O mesmo diálogo no lote sem objetiva: não há diagnóstico, gabarito nem aba Resumo (a correção é toda da professora). */
export const EFEITO_DE_REJEITAR_O_LOTE_SO_DISCURSIVAS = 'Nenhum aluno recebe estas correções. Fica registrado que você rejeitou, com a data, a hora e o motivo.'
export const AVISO_DA_REJEICAO_DO_LOTE_SO_DISCURSIVAS = 'Diga o que está errado nas correções. Para mudar a correção de uma resposta, corrija-a em “Questões discursivas”, sem rejeitar o lote. Não escreva nome de aluno.'

/** O que rejeitar faz, pelo que o lote tem: só discursivas (nada de diagnóstico nem de gabarito) ou o de sempre. */
export function efeitoDeRejeitarOLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo'>): string {
  return semObjetivas(correcao) ? EFEITO_DE_REJEITAR_O_LOTE_SO_DISCURSIVAS : EFEITO_DE_REJEITAR_O_LOTE
}

/** A dica do motivo da rejeição, pelo que o lote tem. */
export function avisoDaRejeicaoDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo'>): string {
  return semObjetivas(correcao) ? AVISO_DA_REJEICAO_DO_LOTE_SO_DISCURSIVAS : AVISO_DA_REJEICAO_DO_LOTE
}

/** A letra da alternativa, pelo índice do contrato (0 a 3). Em branco, o travessão. */
export function letraDaAlternativa(alternativa: number | null): string {
  if (alternativa === null) return '—'
  return ['a', 'b', 'c', 'd'][alternativa] ?? String(alternativa + 1)
}

/**
 * A atividade aplicada, numa linha: se está aberta ou encerrada, se é avaliativa, e quantos já enviaram. Sem nome de
 * aluno e sem lista de quem não entregou: só a contagem.
 *
 * **No papel** ninguém envia pelo sistema: o `enviaram` da participação conta quem tem respostas, lidas ou lançadas (a tentativa nasce enviada), e a linha diz isso, "Aberta · no papel · 12 de 30 alunos com respostas", como a "Com respostas"
 * da confirmação de encerrar (prova-no-papel, `textos-do-papel`). A prova no papel é sempre avaliativa, e a linha não repete.
 */
export function situacaoDaAplicacao(aplicada: Pick<AtividadeAplicada, 'estado' | 'avaliativa' | 'participacao' | 'modo' | 'questoes'>): string {
  const { enviaram, alunos } = aplicada.participacao
  if (aplicada.modo === 'papel_foto') {
    // Sem objetiva ninguém "tem respostas": quem conta é quem a professora marcou como presente.
    const comQue = isSoDiscursivaNoPapel(aplicada) ? (alunos === 1 ? 'presente' : 'presentes') : 'com respostas'
    return [aplicada.estado === 'aberta' ? 'Aberta' : 'Encerrada', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${comQue}`].join(' · ')
  }
  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Encerrada', aplicada.avaliativa ? 'avaliativa' : 'prática', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviou' : 'enviaram'}`]
  return partes.join(' · ')
}

/** A linha da atividade na lista da turma: a situação, e as contestações abertas dela, só quando há alguma (correcao-e-atencao, 11.0). É contagem, sem nome de aluno. */
export function situacaoNaLista(aplicada: Pick<AtividadeAplicada, 'estado' | 'avaliativa' | 'participacao' | 'modo' | 'questoes' | 'contestacoesAbertas'>): string {
  const situacao = situacaoDaAplicacao(aplicada)
  const abertas = aplicada.contestacoesAbertas ?? 0
  if (abertas === 0) return situacao
  return `${situacao} · ${abertas === 1 ? '1 contestação aberta' : `${String(abertas)} contestações abertas`}`
}

/** O que a professora escolhe ao aplicar, e o que cada escolha faz com o Tutor (D36, regra 70, item 4c). */
export const ESCOLHA_DE_AVALIATIVA = [
  { valor: 'pratica', avaliativa: false, rotulo: 'É prática', descricao: 'O Tutor continua disponível para a turma, conduzindo por perguntas.' },
  { valor: 'avaliativa', avaliativa: true, rotulo: 'É avaliativa', descricao: 'O Tutor fica pausado para a turma durante a prova, da abertura até a prova fechar (para quem tem mais tempo, até o fim do tempo dele).' },
] as const

/**
 * A avaliativa **sem janela** (a de antes da F6) que está aberta: o Tutor da turma fica pausado até a professora encerrar (regra 70, item 4c).
 * A avaliativa com janela é a de `AVISO_DA_PROVA_ABERTA`: o Tutor trava só dentro dela (Tech Spec §5.10).
 */
export const AVISO_DA_AVALIATIVA_ABERTA = 'É avaliativa: o Tutor está pausado para a turma até você encerrar.'

/** A prova com janela que está aberta: o Tutor pausa da abertura até a prova fechar (para quem tem mais tempo, até o fim do tempo dele), e não até a professora encerrar (Tech Spec §5.10, item 10). */
export const AVISO_DA_PROVA_ABERTA = 'É avaliativa: o Tutor fica pausado para a turma durante a prova, da abertura até a prova fechar (para quem tem mais tempo, até o fim do tempo dele).'

/** A aplicação é uma prova com janela? `janela` é opcional no contrato (a resposta de antes da F6 não a trazia) e nula na atividade sem prova online. */
export function hasJanela(aplicada: Pick<AtividadeAplicada, 'janela'>): boolean {
  return aplicada.janela !== null && aplicada.janela !== undefined
}

/** O aviso da avaliativa aberta: o da prova quando ela tem janela, o de antes da F6 quando não tem. */
export function avisoDaAvaliativaAberta(aplicada: Pick<AtividadeAplicada, 'janela'>): string {
  return hasJanela(aplicada) ? AVISO_DA_PROVA_ABERTA : AVISO_DA_AVALIATIVA_ABERTA
}

/**
 * A atividade encerrada que não tem correção para revisar, e por quê. A API encerra sem corrigir em dois casos: ninguém
 * abriu a atividade, ou a correção de objetiva está suspensa na escola. Com um lote rejeitado, encerrar de novo corrige de novo.
 */
export type SemCorrecao = 'ninguem_respondeu' | 'correcao_suspensa' | 'lote_rejeitado'

export function semCorrecao(aplicada: Pick<AtividadeAplicada, 'estado' | 'entrega' | 'participacao'>): SemCorrecao | undefined {
  if (aplicada.estado !== 'encerrada') return undefined
  if (aplicada.entrega === null) return aplicada.participacao.iniciaram === 0 ? 'ninguem_respondeu' : 'correcao_suspensa'
  return aplicada.entrega.estado === 'rejeitada' ? 'lote_rejeitado' : undefined
}

export const TEXTO_SEM_CORRECAO: Readonly<Record<SemCorrecao, string>> = {
  ninguem_respondeu: 'Nenhum aluno abriu a atividade: não há o que corrigir.',
  correcao_suspensa: 'A atividade encerrou sem corrigir: a função "Correção de objetiva" está suspensa nesta escola. Quando a função voltar, peça a correção de novo.',
  lote_rejeitado: 'Você rejeitou a correção desta atividade. Peça a correção de novo quando o que estava errado for resolvido.',
}

export const TEXTO_SEM_PRESENCA_NENHUMA = 'Nenhum aluno teve a presença marcada: não há discursiva para lançar.'

/** Por que não há correção, em palavras. No papel sem objetiva ninguém "abre" a atividade: o que faltou foi a presença marcada. */
export function textoSemCorrecao(motivo: SemCorrecao, aplicada: Pick<AtividadeAplicada, 'modo' | 'questoes'>): string {
  if (motivo === 'ninguem_respondeu' && isSoDiscursivaNoPapel(aplicada)) return TEXTO_SEM_PRESENCA_NENHUMA
  return TEXTO_SEM_CORRECAO[motivo]
}

export const EFEITO_DE_APLICAR = 'Os alunos da turma passam a ver a atividade e podem responder. Fica registrado que você aplicou, com a data e a hora.'
/** O que aplicar **no papel** faz (prova-no-papel, 11.0; regra 50, item 8): os alunos não respondem pelo sistema, e cada um recebe a folha de uma versão. */
export const EFEITO_DE_APLICAR_NO_PAPEL =
  'A turma faz a prova no papel: cada aluno ativo da turma recebe uma folha de resposta e uma versão do caderno, e os alunos não respondem pelo sistema. Fica registrado que você aplicou, com a data e a hora.'
/**
 * O que a atividade com discursiva acrescenta ao aplicar (discursiva-e-redacao, 11.0; RF7, RF13): se o aluno lê a rubrica antes de responder e se a correção é cega. Os dois vêm ligados (o padrão da API), só aparecem quando há
 * discursiva, e o que a professora escolhe vai no pedido e no resumo antes de confirmar (regra 50, item 8).
 */
export const ROTULO_DA_RUBRICA_AO_ALUNO = 'O aluno lê a rubrica antes de responder'
export const DICA_DA_RUBRICA_AO_ALUNO = 'Ligado: a rubrica aparece na prova, junto da questão. Desligado: o aluno lê só o enunciado. Depois que o primeiro aluno começa, não muda.'
export const ROTULO_DA_CORRECAO_CEGA = 'Correção cega'
export const DICA_DA_CORRECAO_CEGA = 'Ligada: você corrige sem ver o nome do aluno ("Resposta 7"), em ordem embaralhada. O nome volta quando todas as respostas estiverem corrigidas.'
export const EFEITO_DE_APLICAR_COM_DISCURSIVA = `${EFEITO_DE_APLICAR} A correção das discursivas é sua, questão por questão: o Assistente não corrige nem sugere nível.`

/**
 * No papel a rubrica não aparece numa tela do aluno: sai impressa na folha das discursivas (assistente-e-papel-na-discursiva; `cenarios.md` §6). E não há correção às cegas (a API a recusa): a folha leva o nome do aluno, e a tela diz por quê em vez de oferecer.
 */
export const ROTULO_DA_RUBRICA_NO_PAPEL = 'Imprimir a rubrica na folha das discursivas'
export const DICA_DA_RUBRICA_NO_PAPEL = 'Ligado: a folha das discursivas sai com a rubrica de cada questão. Desligado: sai só com as questões.'
export const TEXTO_SEM_CEGA_NO_PAPEL = 'No papel não há correção às cegas: o aluno escreve o nome na folha, e você lança os níveis pelo nome dele.'
/** O papel com objetivas e discursivas: o de sempre, mais a folha à parte e de quem é a correção dela. */
export const EFEITO_DE_APLICAR_NO_PAPEL_COM_DISCURSIVA = `${EFEITO_DE_APLICAR_NO_PAPEL} As discursivas saem numa folha à parte, e a correção delas é sua: o Assistente não corrige nem sugere nível.`
/** O papel só de discursivas ou de redação: não há caderno nem folha de resposta, e quem diz quem fez a prova é a professora. */
export const EFEITO_DE_APLICAR_NO_PAPEL_SEM_OBJETIVA =
  'A turma faz a prova no papel: você imprime a folha das discursivas, e os alunos não respondem pelo sistema. Você marca quem esteve presente, encerra a prova e então lança as discursivas: o Assistente não corrige nem sugere nível. Fica registrado que você aplicou, com a data e a hora.'

/** A prova no papel **sem objetiva** (só discursivas, ou a redação): não tem folha de resposta a ler nem gabarito, e o que se faz antes de encerrar é marcar a presença (assistente-e-papel-na-discursiva; Tech Spec §5, item 4). */
export function isSoDiscursivaNoPapel(aplicada: Pick<AtividadeAplicada, 'modo' | 'questoes'>): boolean {
  return aplicada.modo === 'papel_foto' && aplicada.questoes === 0
}

/** As questões da atividade, para o resumo de aplicar: o número das objetivas, ou, com discursiva, "3 objetivas e 2 discursivas" (a redação é "1 redação"). */
export function textoDasQuestoes(conteudo: ArtefatoResponse['conteudo']): string {
  if (conteudo.tipo !== 'atividade_objetiva') return '—'
  const discursivas = conteudo.discursivas ?? []
  if (discursivas.length === 0) return String(conteudo.questoes.length)
  const redacao = discursivas.length === 1 && discursivas[0]?.formato === 'redacao'
  const partes = [
    ...(conteudo.questoes.length > 0 ? [formatQuantity(conteudo.questoes.length, 'objetiva', 'objetivas')] : []),
    redacao ? '1 redação' : formatQuantity(discursivas.length, 'discursiva', 'discursivas'),
  ]
  return partes.join(' e ')
}

export const EFEITO_DE_ENCERRAR =
  'As respostas param agora: quem não enviou fica com o que respondeu até aqui. O Assistente corrige as objetivas, e a correção fica esperando você revisar e aprovar. Os alunos só veem o resultado depois disso.'
/**
 * O que encerrar faz na atividade **sem objetiva** (só discursivas, ou a redação; discursiva-e-redacao, 14.0): o Assistente não corrige nada, e o texto antigo ("O Assistente corrige as objetivas") dizia o contrário (D55; Tech Spec §9,
 * "Textos que a mudança desmente"). A correção é da professora, resposta por resposta.
 */
export const EFEITO_DE_ENCERRAR_SEM_OBJETIVA =
  'As respostas param agora: quem não enviou fica com o que escreveu até aqui. O Assistente não corrige nada: a correção é sua, resposta por resposta, e fica esperando você aprovar. Os alunos só veem o resultado depois disso.'

/** O que encerrar diz, pela atividade: com objetiva, o texto de sempre; sem nenhuma, o que não menciona correção do Assistente. */
export function efeitoDeEncerrar(aplicada: Pick<AtividadeAplicada, 'questoes'>): string {
  return aplicada.questoes === 0 ? EFEITO_DE_ENCERRAR_SEM_OBJETIVA : EFEITO_DE_ENCERRAR
}
/**
 * O que encerrar **a prova no papel** faz (prova-no-papel, 17.0; regra 50, item 8): a leitura fecha (depois, a API recusa ler, lançar à mão e desfazer, RF12) e a correção pelo gabarito vira o lote que espera a professora.
 * Não diz "o Assistente corrige": a leitura da folha é de visão computacional no navegador, sem IA (D83), e a pessoa que valida é a professora.
 */
export const EFEITO_DE_ENCERRAR_NO_PAPEL =
  'A leitura das folhas fecha agora: depois disto não dá para ler, lançar à mão nem desfazer a leitura de ninguém. A correção sai pelo gabarito, e fica esperando você revisar e aprovar. Os alunos só veem o resultado depois disso.'
/** O botão e o diálogo que encerram a prova no papel: o nome diz as duas coisas que acontecem. */
export const ROTULO_DE_ENCERRAR_E_CORRIGIR = 'Encerrar e corrigir'
/** No papel sem objetiva nada é corrigido ao encerrar: o botão não promete correção, e o efeito diz o que fecha (assistente-e-papel-na-discursiva; D55). */
export const ROTULO_DE_ENCERRAR_A_PROVA = 'Encerrar a prova'
export const EFEITO_DE_ENCERRAR_NO_PAPEL_SEM_OBJETIVA =
  'A presença fecha agora: depois disto não dá para marcar nem desfazer a presença de ninguém. Depois você lança as discursivas e aprova: o Assistente não corrige nada. Os alunos só veem o resultado depois disso.'

/** O nome do grupo de abas, para o leitor de tela. */
export const ROTULO_DAS_ABAS_DA_CORRECAO = 'Seções da correção'

/** As três abas, na ordem em que aparecem. A primeira é a que o endereço sem `?aba=` abre. */
export const ABAS_DA_CORRECAO = [
  { id: 'destaques', rotulo: 'Destaques' },
  { id: 'outras', rotulo: 'Outras' },
  { id: 'resumo', rotulo: 'Resumo' },
] as const
export type AbaDaCorrecao = (typeof ABAS_DA_CORRECAO)[number]['id']

/** As abas do lote: a atividade sem objetiva não tem Resumo (distribuição, habilidade e gabarito são das objetivas), e o endereço `?aba=resumo` cai em Destaques. */
export function abasDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo'>): readonly (typeof ABAS_DA_CORRECAO)[number][] {
  return semObjetivas(correcao) ? ABAS_DA_CORRECAO.filter((aba) => aba.id !== 'resumo') : ABAS_DA_CORRECAO
}

/** Os dois parâmetros do endereço: a aba aberta e o destaque aberto ao lado. Só id e valor de lista fechada, nunca nome (regra 20, item 9). */
export const ABA_PARAM = 'aba'
export const DESTAQUE_PARAM = 'ver'

/** A aba do endereço (`?aba=`). Valor que não é de nenhuma aba cai em Destaques, sem erro. */
export function abaDoEndereco(busca: string, abas: readonly { readonly id: AbaDaCorrecao }[] = ABAS_DA_CORRECAO): AbaDaCorrecao {
  const valor = new URLSearchParams(busca).get(ABA_PARAM)
  return abas.find((aba) => aba.id === valor)?.id ?? 'destaques'
}

/**
 * O destaque que o endereço pede para ver ao lado (`?ver=<alunoId>`): só um destaque **deste lote** e **já aberto**. O id que o
 * lote não tem não abre nada (regra 10, item 6), e o destaque ainda fechado também não: abrir é o clique, e é ele que fica
 * registrado (D56). Recarregar a página com `?ver=` de um destaque fechado, ou colar o endereço de outra pessoa, não registra
 * abertura nenhuma. `abertosAgora` são os que a tela acabou de abrir e que a leitura do lote ainda não trouxe.
 */
export function destaqueDoEndereco<D extends Pick<Destaque, 'alunoId' | 'abertoEm'>>(busca: string, destaques: readonly D[], abertosAgora: ReadonlySet<string>): D | undefined {
  const alunoId = new URLSearchParams(busca).get(DESTAQUE_PARAM)
  const destaque = destaques.find((candidato) => candidato.alunoId === alunoId)
  if (destaque === undefined) return undefined
  return destaque.abertoEm !== null || abertosAgora.has(destaque.alunoId) ? destaque : undefined
}

/**
 * O endereço da tela com a aba posta e o destaque posto ou tirado, sem mexer no resto. `ver: null` tira o parâmetro; sem a
 * chave, ele fica como estava (trocar de aba não fecha nada que esteja aberto, e fechar o painel não troca a aba).
 */
export function enderecoDaCorrecao(caminho: string, busca: string, mudanca: { readonly aba?: AbaDaCorrecao; readonly ver?: string | null }): string {
  const parametros = new URLSearchParams(busca)
  if (mudanca.aba !== undefined) parametros.set(ABA_PARAM, mudanca.aba)
  if (mudanca.ver === null) parametros.delete(DESTAQUE_PARAM)
  else if (mudanca.ver !== undefined) parametros.set(DESTAQUE_PARAM, mudanca.ver)
  const resto = parametros.toString()
  return resto === '' ? caminho : `${caminho}?${resto}`
}

export interface NumeroDoLote {
  readonly rotulo: string
  readonly valor: string
  readonly apoio: string
}

/**
 * A faixa de números do alto da tela: quantas correções há, quantos destaques já foram abertos e o acerto médio **em
 * questões**. São contagens do trabalho da turma, nunca nota (D46): nenhum número aqui é um valor que o aluno "tirou".
 * Quem respondeu e a turma de hoje ficam em números separados (docblock de `textoDosCorrigidos`).
 */
export function numerosDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'destaques' | 'destaquesAbertos' | 'discursivas'>): readonly NumeroDoLote[] {
  // Sem objetiva não há destaque nem acerto: o cartão é o do que a professora corrigiu, e "Corrigidas 0" diria que ninguém foi corrigido (D55).
  if (semObjetivas(correcao)) {
    const { corrigidas = 0, emBranco = 0 } = correcao.discursivas ?? {}
    return [{ rotulo: 'Discursivas corrigidas', valor: formatNumber(corrigidas), apoio: `Em branco: ${formatNumber(emBranco)}. Na turma hoje: ${formatNumber(correcao.resumo.alunosDaTurma)}.` }]
  }
  return faixaDoLote(correcao, 'Quem não abriu a atividade não tem correção.')
}

/** A faixa de números do lote da prova no papel: a mesma, e quem não tem correção é quem ficou sem folha lida ou lançada (17.0). */
export function numerosDoLoteNoPapel(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'destaques' | 'destaquesAbertos'>): readonly NumeroDoLote[] {
  return faixaDoLote(correcao, 'Quem ficou sem folha lida ou lançada não tem correção.')
}

function faixaDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'destaques' | 'destaquesAbertos'>, semCorrecao: string): readonly NumeroDoLote[] {
  const total = correcao.destaques.length
  const numeros: NumeroDoLote[] = [
    { rotulo: 'Corrigidas', valor: String(correcao.resumo.corrigidos), apoio: `Na turma hoje: ${String(correcao.resumo.alunosDaTurma)}. ${semCorrecao}` },
    {
      rotulo: 'Destaques abertos',
      valor: total === 0 ? '0' : `${String(correcao.destaquesAbertos)} de ${String(total)}`,
      apoio: total === 0 ? 'Nenhum para abrir antes de aprovar.' : correcao.destaquesAbertos >= total ? 'Todos abertos.' : 'Abra todos antes de aprovar.',
    },
  ]
  return [...numeros, { rotulo: 'Acerto médio', valor: textoDaMedia(correcao.resumo), apoio: 'Por aluno que respondeu.' }]
}

/** "Abra estes 2 antes de aprovar": o título da aba Destaques, com a quantidade. */
export function tituloDosDestaques(quantos: number): string {
  if (quantos === 0) return 'Nenhuma correção para abrir antes de aprovar'
  return quantos === 1 ? 'Abra este antes de aprovar' : `Abra estes ${String(quantos)} antes de aprovar`
}

/** "As outras 2 correções": o título da aba Outras. */
export function tituloDasOutras(quantas: number): string {
  return quantas === 1 ? 'A outra correção' : `As outras ${String(quantas)} correções`
}

export const APOIO_DAS_OUTRAS = 'Dentro do esperado: não precisam ser abertas uma a uma. Estão em ordem de nome.'

/**
 * As outras correções **em ordem de nome**, e nunca de acerto: a ordem por acerto é um placar, e a lista é para a professora
 * conferir, não para comparar alunos (regra 50, item 9; D57). Nome igual desempata pelo id, para a ordem não depender de quem
 * a API devolveu primeiro.
 */
export function outrasEmOrdemDeNome<C extends { readonly alunoId: string; readonly nome: string }>(outras: readonly C[]): readonly C[] {
  return [...outras].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId))
}

export const AVISO_DO_GABARITO = 'Uma questão em que quase todos erram a mesma alternativa pode ter o gabarito errado. Se for o caso, corrija o gabarito dela: a correção é refeita e espera a sua aprovação.'

/** Uma linha das outras correções, como a tabela a recebe: a coluna "Saiu da aba" lê dela a contagem. */
export type CorrecaoDeAluno = CorrecaoDoLoteResponse['outras'][number]

/** A coluna que só a prova avaliativa tem (D70): quantas vezes a aba da prova perdeu o foco **naquela prova**. */
export const ROTULO_DA_SAIDA_DA_ABA = 'Saiu da aba'

/**
 * O aviso fixo da coluna (D88; `cenarios.md` §4), **sempre** acima da lista e da tabela que a mostram: a contagem não prova nada sozinha, e a tecnologia assistiva também conta. A coluna sem ele
 * não aparece. A saída da aba não é destaque, não trava a aprovação e não muda a ordem de ninguém.
 */
export const AVISO_DA_SAIDA_DA_ABA = 'Conta as vezes em que a aba da prova perdeu o foco. Leitor de tela, teclado virtual e avisos do sistema também contam. Sozinho, não indica cola.'

/** O lote é de uma avaliativa? Só nela a API devolve `saidasDaAba`, e então todas as correções a trazem. */
export function hasSaidaDaAba(correcao: Pick<CorrecaoDoLoteResponse, 'destaques' | 'outras'>): boolean {
  return [...correcao.destaques, ...correcao.outras].some((aluno) => aluno.saidasDaAba !== undefined)
}

/** A contagem como a tela a diz, em número (a coluna e o cartão a 360 px já levam o rótulo). */
export function textoDasSaidas(aluno: { readonly saidasDaAba?: number | undefined }): string {
  return String(aluno.saidasDaAba ?? 0)
}

/** A letra da alternativa como os textos do gabarito a escrevem ("de B para C"; `cenarios.md` §4). */
export function letraDoGabarito(alternativa: number): string {
  return letraDaAlternativa(alternativa).toUpperCase()
}

export const ROTULO_DE_CORRIGIR_O_GABARITO = 'Corrigir o gabarito'
export const ROTULO_CORRIGINDO = 'Corrigindo…'

/** O nome do diálogo, e o do botão da questão para o leitor de tela: o visível mais a questão. */
export function corrigirOGabaritoDaQuestao(numeroDaQuestao: number): string {
  return `${ROTULO_DE_CORRIGIR_O_GABARITO} da questão ${String(numeroDaQuestao)}`
}

/** Com mais turmas que isto o diálogo diz quantas e recolhe a lista dos nomes. */
export const MAXIMO_DE_TURMAS_A_VISTA = 5

const listaDeNomes = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })
const porNome = (a: string, b: string) => a.localeCompare(b, 'pt-BR', { numeric: true })

/** Os nomes das turmas, cada uma uma vez (a original, a adaptada e a segunda chamada são da mesma), em ordem de nome. */
export function nomesDasTurmasDoGabarito(aplicacoes: GabaritoLidoResponse['aplicacoes']): readonly string[] {
  return [...new Map(aplicacoes.map((aplicacao) => [aplicacao.turmaId, aplicacao.turmaNome])).values()].sort(porNome)
}

/** O que a correção faz nas turmas, antes de confirmar (regra 50, item 8). */
export function textoDeOndeFoiAplicada(nomes: readonly string[]): string {
  const onde = nomes.length > MAXIMO_DE_TURMAS_A_VISTA ? `${String(nomes.length)} turmas` : listaDeNomes.format(nomes)
  const quem = nomes.length === 1 ? 'A turma' : 'Cada turma'
  return `A atividade foi aplicada em ${onde}. ${quem} volta a “para revisar”, e o resultado anterior vale até a nova aprovação.`
}

/** Das contestações abertas da questão, quantas a alternativa escolhida aceita e quantas ficam abertas. */
export function contestacoesDaEscolha(abertas: GabaritoLidoResponse['questoes'][number]['abertas'], escolha: number): { readonly aceitas: number; readonly continuam: number } {
  const soma = (linhas: GabaritoLidoResponse['questoes'][number]['abertas']) => linhas.reduce((total, linha) => total + linha.quantidade, 0)
  return { aceitas: soma(abertas.filter((linha) => linha.alternativa === escolha)), continuam: soma(abertas.filter((linha) => linha.alternativa !== escolha)) }
}

export function textoDasQueSeraoAceitas(aceitas: number, escolha: number): string {
  const letra = letraDoGabarito(escolha)
  if (aceitas === 0) return `Nenhuma contestação aberta desta questão marcou ${letra}.`
  return aceitas === 1 ? `1 contestação marcou ${letra} e será aceita.` : `${String(aceitas)} contestações marcaram ${letra} e serão aceitas.`
}

export function textoDasQueContinuamAbertas(continuam: number): string {
  const quantas = continuam === 1 ? '1 contestação marcou outra alternativa.' : `${String(continuam)} contestações marcaram outra alternativa.`
  return `${quantas} Estas continuam abertas: responda cada uma. O aluno lê a sua justificativa.`
}

/** Das turmas que não são do professor, só a contagem, por turma, das abertas na atividade inteira: sem aluno, questão nem alternativa (Tech Spec, seção 4). */
export function textoDasOutrasTurmas({ abertasDeOutrasTurmas, aplicacoes }: Pick<GabaritoLidoResponse, 'abertasDeOutrasTurmas' | 'aplicacoes'>): string | undefined {
  if (abertasDeOutrasTurmas.length === 0) return undefined
  const nomeDa = new Map(aplicacoes.map((aplicacao) => [aplicacao.turmaId, aplicacao.turmaNome]))
  const turmas = abertasDeOutrasTurmas.map((linha) => `${nomeDa.get(linha.turmaId) ?? 'outra turma'} (${String(linha.abertas)})`).sort(porNome)
  return `Contestações abertas nesta atividade em outras turmas: ${listaDeNomes.format(turmas)}. As desta questão que marcam a resposta que você escolher também são aceitas.`
}

export function textoDasAceitas(quantas: number): string {
  return quantas === 1 ? '1 contestação aceita.' : `${String(quantas)} contestações aceitas.`
}

export const TEXTO_ESPERANDO_A_FUNCAO = 'O gabarito fica corrigido, e a correção espera a função voltar.'

type Desfecho = 'para_revisar' | 'ja_no_gabarito' | 'mudou_de_novo' | 'esperando' | 'sem_lote'

/** Na ordem em que as linhas aparecem. */
const FRASE_DO_DESFECHO: Readonly<Record<Desfecho, (turmas: string) => string>> = {
  para_revisar: (turmas) => `${turmas}: para revisar`,
  ja_no_gabarito: (turmas) => `${turmas}: o resultado aprovado já está neste gabarito`,
  mudou_de_novo: (turmas) => `${turmas}: a correção mudou de novo; confira em Atividades da turma`,
  esperando: (turmas) => `${TEXTO_ESPERANDO_A_FUNCAO} Turmas: ${turmas}.`,
  sem_lote: (turmas) => `${turmas}: nada a recorrigir: a prova ainda está aberta ou ninguém fez`,
}

/** O `recorrigida` se lê com o estado do lote **depois** da correção: pendente, para revisar; aprovada, o lote aprovado já estava neste gabarito e nada foi escrito. */
function desfechoDaAplicacao(resultado: GabaritoCorrigidoResponse['aplicacoes'][number]['resultado'], estado: GabaritoLidoResponse['aplicacoes'][number]['estadoDoLote'] | undefined): Desfecho {
  if (resultado === 'sem_lote') return 'sem_lote'
  if (resultado === 'esperando_a_funcao') return 'esperando'
  if (estado === 'pendente') return 'para_revisar'
  return estado === 'aprovada' ? 'ja_no_gabarito' : 'mudou_de_novo'
}

/**
 * O resultado da correção, uma linha por desfecho, com as turmas dele em texto (`cenarios.md` §4, "Estados"). O `sem_lote` junta a aplicação aberta e a encerrada sem resposta numa frase só, e a turma
 * que já aparece em outra linha (a segunda chamada ainda aberta) não é repetida nela.
 */
export function resultadoPorTurma(aplicacoes: GabaritoCorrigidoResponse['aplicacoes'], depois: Pick<GabaritoLidoResponse, 'aplicacoes'>): readonly string[] {
  const nomeDa = new Map(depois.aplicacoes.map((aplicacao) => [aplicacao.turmaId, aplicacao.turmaNome]))
  const estadoDa = new Map(depois.aplicacoes.map((aplicacao) => [aplicacao.atividadeAplicadaId, aplicacao.estadoDoLote]))
  const lidas = aplicacoes.map(({ atividadeAplicadaId, turmaId, resultado }) => ({ nome: nomeDa.get(turmaId) ?? 'Turma da atividade', desfecho: desfechoDaAplicacao(resultado, estadoDa.get(atividadeAplicadaId)) }))
  const comLote = new Set(lidas.filter((lida) => lida.desfecho !== 'sem_lote').map((lida) => lida.nome))
  return Object.entries(FRASE_DO_DESFECHO).flatMap(([desfecho, frase]) => {
    const turmas = new Set(lidas.filter((lida) => lida.desfecho === desfecho && (desfecho !== 'sem_lote' || !comLote.has(lida.nome))).map((lida) => lida.nome))
    return turmas.size === 0 ? [] : [frase(listaDeNomes.format([...turmas].sort(porNome)))]
  })
}

/** Outra correção já deixou a questão com esta resposta: a escolha volta, com o gabarito relido. */
export const isGabaritoJaEEste = (erro: unknown) => erro instanceof ApiError && erro.codigo === ErrorCode.GABARITO_JA_E_ESTE

/** Depois deste erro o que está na tela pode estar velho, e ela relê (`cenarios.md` §4, "Erros"). */
export const pedeReleituraDoGabarito = (erro: unknown) => isGabaritoJaEEste(erro) || isSalvamentoIncerto(erro)

export function textoDaFalhaNoGabarito(erro: unknown): string {
  return isSalvamentoIncerto(erro) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(erro)
}

type QuestaoRecorrigidaDaTela = RecorrecaoDaTela['questoes'][number]

/** "Gabarito corrigido: questão 2, de B para C (Ana, 01/12, 10h40)". */
export function textoDaQuestaoRecorrigida({ numero: questao, de, para, corrigidoPor, corrigidoEm }: QuestaoRecorrigidaDaTela, agora: Date = new Date()): string {
  return `Gabarito corrigido: questão ${String(questao)}, de ${letraDoGabarito(de)} para ${letraDoGabarito(para)} (${corrigidoPor?.nome ?? AUTOR_QUE_SAIU}, ${formatDayAndTime(corrigidoEm, { agora })})`
}

export function textoDeQuemMudou(quantos: number): string {
  if (quantos === 0) return 'Nenhum aluno mudou de acertos'
  return quantos === 1 ? '1 aluno mudou' : `${String(quantos)} alunos mudaram`
}

type AlunoQueMudou = NonNullable<RecorrecaoDaTela['alunosQueMudaram']>[number]

export function antesEAgora({ antes, agora }: AlunoQueMudou): string {
  return `antes ${String(antes.acertos)} de ${String(antes.total)} · agora ${String(agora.acertos)} de ${String(agora.total)}`
}

export const TEXTO_DO_RESULTADO_ANTERIOR = 'O resultado anterior vale até você aprovar.'

/** Acima disto a lista de quem mudou deixa o navegador pular o desenho das linhas fora da vista (regra 50, item 1). */
export const LINHAS_DESENHADAS_DE_UMA_VEZ = 60
