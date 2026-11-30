import { NOME_DO_MOTIVO_DE_DESTAQUE, type AtividadeAplicada, type Destaque, type DestaqueAbertoResponse, type MotivoDeDestaque, type CorrecaoDoLoteResponse, type OrigemDaCorrecao, type ResumoDoLote } from '@educa/shared'
import { caminhoDaTurmaDoProfessor, PROFESSOR_ROUTES } from '../../../paths'
import type { ConfirmDialogRow } from '../../../components/ui/overlays/ConfirmDialog'
import { formatDayAndTime } from '../../../format'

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
  padrao_de_erro: 'A mesma alternativa em todas as questões, ou erro em questões que quase toda a turma acertou.',
}

/** Por que a correção do aluno foi destacada, em texto: "Em branco · Padrão de erro para conferir". */
export function motivosDoDestaque(destaque: Pick<Destaque, 'motivos'>): string {
  return destaque.motivos.map((motivo) => NOME_DO_MOTIVO_DE_DESTAQUE[motivo]).join(' · ')
}

/**
 * O que se acrescenta ao "padrão de erro" quando a professora anulou alguma questão (prova no papel, 17.0): a anulada conta como erro, e com a prova toda anulada e a turma acertando, o destaque
 * aponta a decisão **dela**, não o aluno (regra 70, item 7; D57).
 */
export const EXPLICACAO_DO_PADRAO_COM_ANULADA = 'Questão anulada conta como erro: se este destaque vem dela, ele aponta a sua decisão de anular, e não o aluno.'

/** A explicação de cada motivo do destaque, uma frase por motivo. */
export function explicacoesDoDestaque(destaque: Pick<Destaque, 'motivos'>): string {
  return destaque.motivos.map((motivo) => EXPLICACAO_DO_MOTIVO[motivo]).join(' ')
}

/** A mesma, num lote com questão anulada: o padrão de erro diz que ela pode ser a causa. */
export function explicacoesDoDestaqueComAnulada(destaque: Pick<Destaque, 'motivos'>): string {
  const frases = [explicacoesDoDestaque(destaque)]
  if (destaque.motivos.includes('padrao_de_erro')) frases.push(EXPLICACAO_DO_PADRAO_COM_ANULADA)
  return frases.join(' ')
}

/** A pista curta, na linha fechada do destaque de padrão de erro, num lote com questão anulada: a frase inteira só vem com o destaque aberto (regra 70, item 7). */
export const PISTA_DO_PADRAO_COM_ANULADA = 'Há questão anulada: pode ser a sua decisão'

/**
 * A linha do destaque na lista: o motivo, os acertos e, quando o lote os traz, como a resposta entrou (só o papel), a pista da questão anulada (só o padrão de erro, só com anulada no lote) e as saídas da aba (só a
 * avaliativa online). Cada parte é um `if`, e a ordem é a de leitura.
 */
export function detalheDoDestaque(destaque: Destaque, lote: { readonly comAnulada: boolean; readonly comSaidas: boolean }): string {
  const partes = [motivosDoDestaque(destaque), acertosDoAluno(destaque)]
  if (destaque.origem !== undefined) partes.push(textoDaOrigem(destaque.origem))
  if (lote.comAnulada && destaque.motivos.includes('padrao_de_erro')) partes.push(PISTA_DO_PADRAO_COM_ANULADA)
  if (lote.comSaidas) partes.push(`${ROTULO_DA_SAIDA_DA_ABA}: ${textoDasSaidas(destaque)}`)
  return partes.join(' · ')
}

/** O lote tem questão anulada? A chave `anuladas` só existe na questão que tem uma (o lote online e o gravado antes da F6b não a trazem). */
export function hasAnulada(resumo: Pick<ResumoDoLote, 'porQuestao'>): boolean {
  return resumo.porQuestao.some((questao) => questao.anuladas !== undefined)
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

/** "2 de 5 acertos", e quantas ficaram em branco quando ficou alguma. */
export function acertosDoAluno(correcao: { readonly acertos: number; readonly total: number; readonly emBranco: number }): string {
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
  /** Por que o botão de aprovar está desligado, ou `undefined` quando ele está ligado. */
  readonly porQue: string | undefined
}

/**
 * O contador ao lado do botão de aprovar, que **diz por que ele está desligado** (D33; regra 50, item 8): faltam destaques
 * para abrir. Quem libera o botão é a API (`podeAprovar`), e não a conta da tela: se as duas discordarem, vale a API, e o
 * texto manda atualizar.
 */
export function contadorDosDestaques(correcao: Pick<CorrecaoDoLoteResponse, 'destaques' | 'destaquesAbertos' | 'podeAprovar'>): ContadorDosDestaques {
  const total = correcao.destaques.length
  const faltam = total - correcao.destaquesAbertos
  const texto = total === 0 ? 'Nenhuma correção destacada neste lote' : `${String(correcao.destaquesAbertos)} de ${String(total)} ${total === 1 ? 'destaque aberto' : 'destaques abertos'}`
  if (correcao.podeAprovar) return { texto, porQue: undefined }
  if (faltam > 0) return { texto, porQue: faltam === 1 ? 'Abra o destaque que falta para liberar a aprovação.' : `Abra os ${String(faltam)} destaques que faltam para liberar a aprovação.` }
  return { texto, porQue: 'A aprovação ainda não foi liberada. Atualize a tela.' }
}

/** O nome do botão que recusa o lote. Está na barra presa, com o mesmo tamanho do que aprova (D59), e o diálogo se chama igual. */
export const ROTULO_DE_REJEITAR_O_LOTE = 'Rejeitar a correção'

/** "Aprovar 28 correções": o botão diz o que acontece, com a quantidade. */
export function rotuloDeAprovar(corrigidos: number): string {
  return corrigidos === 1 ? 'Aprovar 1 correção' : `Aprovar ${String(corrigidos)} correções`
}

/** O que o diálogo de aprovar mostra antes de confirmar: a atividade, a turma, quantas correções e os destaques abertos. */
export function resumoDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'titulo' | 'resumo' | 'destaques' | 'destaquesAbertos'>, nomeDaTurma: string | undefined): readonly [ConfirmDialogRow, ...ConfirmDialogRow[]] {
  return [
    { rotulo: 'Atividade', valor: correcao.titulo },
    { rotulo: 'Turma', valor: nomeDaTurma ?? 'Turma da atividade' },
    { rotulo: 'Correções', valor: textoDosCorrigidos(correcao.resumo) },
    { rotulo: 'Destaques abertos', valor: `${String(correcao.destaquesAbertos)} de ${String(correcao.destaques.length)}` },
  ]
}

export const EFEITO_DE_APROVAR_O_LOTE =
  'O diagnóstico por habilidade chega aos alunos da turma. Fica registrado o que a tela mostrou, os destaques que você abriu e que você confirmou, com a data e a hora.'
export const EFEITO_DE_REJEITAR_O_LOTE = 'Nenhum aluno recebe o diagnóstico desta correção. Fica registrado que você rejeitou, com a data, a hora e o motivo.'
export const AVISO_DA_REJEICAO_DO_LOTE = 'Diga o que está errado na correção (o gabarito de uma questão, por exemplo). Não escreva nome de aluno.'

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
export function situacaoDaAplicacao(aplicada: Pick<AtividadeAplicada, 'estado' | 'avaliativa' | 'participacao' | 'modo'>): string {
  const { enviaram, alunos } = aplicada.participacao
  if (aplicada.modo === 'papel_foto') return [aplicada.estado === 'aberta' ? 'Aberta' : 'Encerrada', 'no papel', `${String(enviaram)} de ${textoDeAlunos(alunos)} com respostas`].join(' · ')
  const partes = [aplicada.estado === 'aberta' ? 'Aberta para a turma' : 'Encerrada', aplicada.avaliativa ? 'avaliativa' : 'prática', `${String(enviaram)} de ${textoDeAlunos(alunos)} ${enviaram === 1 ? 'enviou' : 'enviaram'}`]
  return partes.join(' · ')
}

/** O que a professora escolhe ao aplicar, e o que cada escolha faz com o Tutor (D36, regra 70, item 4c). */
export const ESCOLHA_DE_AVALIATIVA = [
  { valor: 'pratica', avaliativa: false, rotulo: 'É prática', descricao: 'O Tutor continua disponível para a turma, conduzindo por perguntas.' },
  { valor: 'avaliativa', avaliativa: true, rotulo: 'É avaliativa', descricao: 'O Tutor fica pausado para a turma durante a prova, da abertura até a prova fechar (ou até o fim do tempo de quem recebeu mais).' },
] as const

/**
 * A avaliativa **sem janela** (a de antes da F6) que está aberta: o Tutor da turma fica pausado até a professora encerrar (regra 70, item 4c).
 * A avaliativa com janela é a de `AVISO_DA_PROVA_ABERTA`: o Tutor trava só dentro dela (Tech Spec §5.10).
 */
export const AVISO_DA_AVALIATIVA_ABERTA = 'É avaliativa: o Tutor está pausado para a turma até você encerrar.'

/** A prova com janela que está aberta: o Tutor pausa da abertura até a prova fechar (ou até o fim do tempo de quem recebeu mais), e não até a professora encerrar (Tech Spec §5.10, item 10). */
export const AVISO_DA_PROVA_ABERTA = 'É avaliativa: o Tutor fica pausado para a turma durante a prova, da abertura até a prova fechar (ou até o fim do tempo de quem recebeu mais).'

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
 * abriu a atividade, ou a escola suspendeu a correção de objetiva. Com um lote rejeitado, encerrar de novo corrige de novo.
 */
export type SemCorrecao = 'ninguem_respondeu' | 'correcao_suspensa' | 'lote_rejeitado'

export function semCorrecao(aplicada: Pick<AtividadeAplicada, 'estado' | 'entrega' | 'participacao'>): SemCorrecao | undefined {
  if (aplicada.estado !== 'encerrada') return undefined
  if (aplicada.entrega === null) return aplicada.participacao.iniciaram === 0 ? 'ninguem_respondeu' : 'correcao_suspensa'
  return aplicada.entrega.estado === 'rejeitada' ? 'lote_rejeitado' : undefined
}

export const TEXTO_SEM_CORRECAO: Readonly<Record<SemCorrecao, string>> = {
  ninguem_respondeu: 'Nenhum aluno abriu a atividade: não há o que corrigir.',
  correcao_suspensa: 'A atividade encerrou sem corrigir: a coordenação suspendeu a correção de objetiva nesta escola. Quando a função voltar, peça a correção de novo.',
  lote_rejeitado: 'Você rejeitou a correção desta atividade. Peça a correção de novo quando o que estava errado for resolvido.',
}

export const EFEITO_DE_APLICAR = 'Os alunos da turma passam a ver a atividade e podem responder. Fica registrado que você aplicou, com a data e a hora.'
/** O que aplicar **no papel** faz (prova-no-papel, 11.0; regra 50, item 8): os alunos não respondem pelo sistema, e cada um recebe a folha de uma versão. */
export const EFEITO_DE_APLICAR_NO_PAPEL =
  'A turma faz a prova no papel: cada aluno ativo da turma recebe uma folha de resposta e uma versão do caderno, e os alunos não respondem pelo sistema. Fica registrado que você aplicou, com a data e a hora.'
export const EFEITO_DE_ENCERRAR =
  'As respostas param agora: quem não enviou fica com o que respondeu até aqui. O Assistente corrige as objetivas, e a correção fica esperando você revisar e aprovar. Os alunos só veem o resultado depois disso.'
/**
 * O que encerrar **a prova no papel** faz (prova-no-papel, 17.0; regra 50, item 8): a leitura fecha (depois, a API recusa ler, lançar à mão e desfazer, RF12) e a correção pelo gabarito vira o lote que espera a professora.
 * Não diz "o Assistente corrige": a leitura da folha é de visão computacional no navegador, sem IA (D83), e a pessoa que valida é a professora.
 */
export const EFEITO_DE_ENCERRAR_NO_PAPEL =
  'A leitura das folhas fecha agora: depois disto não dá para ler, lançar à mão nem desfazer a leitura de ninguém. A correção sai pelo gabarito, e fica esperando você revisar e aprovar. Os alunos só veem o resultado depois disso.'
/** O botão e o diálogo que encerram a prova no papel: o nome diz as duas coisas que acontecem. */
export const ROTULO_DE_ENCERRAR_E_CORRIGIR = 'Encerrar e corrigir'

/** O nome do grupo de abas, para o leitor de tela. */
export const ROTULO_DAS_ABAS_DA_CORRECAO = 'Seções da correção'

/** As três abas, na ordem em que aparecem. A primeira é a que o endereço sem `?aba=` abre. */
export const ABAS_DA_CORRECAO = [
  { id: 'destaques', rotulo: 'Destaques' },
  { id: 'outras', rotulo: 'Outras' },
  { id: 'resumo', rotulo: 'Resumo' },
] as const
export type AbaDaCorrecao = (typeof ABAS_DA_CORRECAO)[number]['id']

/** Os dois parâmetros do endereço: a aba aberta e o destaque aberto ao lado. Só id e valor de lista fechada, nunca nome (regra 20, item 9). */
export const ABA_PARAM = 'aba'
export const DESTAQUE_PARAM = 'ver'

/** A aba do endereço (`?aba=`). Valor que não é de nenhuma aba cai em Destaques, sem erro. */
export function abaDoEndereco(busca: string): AbaDaCorrecao {
  const valor = new URLSearchParams(busca).get(ABA_PARAM)
  return ABAS_DA_CORRECAO.find((aba) => aba.id === valor)?.id ?? 'destaques'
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
export function numerosDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'destaques' | 'destaquesAbertos'>): readonly [NumeroDoLote, NumeroDoLote, NumeroDoLote] {
  return faixaDoLote(correcao, 'Quem não abriu a atividade não tem correção.')
}

/** A faixa de números do lote da prova no papel: a mesma, e quem não tem correção é quem ficou sem folha lida ou lançada (17.0). */
export function numerosDoLoteNoPapel(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'destaques' | 'destaquesAbertos'>): readonly [NumeroDoLote, NumeroDoLote, NumeroDoLote] {
  return faixaDoLote(correcao, 'Quem ficou sem folha lida ou lançada não tem correção.')
}

function faixaDoLote(correcao: Pick<CorrecaoDoLoteResponse, 'resumo' | 'destaques' | 'destaquesAbertos'>, semCorrecao: string): readonly [NumeroDoLote, NumeroDoLote, NumeroDoLote] {
  const total = correcao.destaques.length
  return [
    { rotulo: 'Corrigidas', valor: String(correcao.resumo.corrigidos), apoio: `Na turma hoje: ${String(correcao.resumo.alunosDaTurma)}. ${semCorrecao}` },
    {
      rotulo: 'Destaques abertos',
      valor: total === 0 ? '0' : `${String(correcao.destaquesAbertos)} de ${String(total)}`,
      apoio: total === 0 ? 'Nenhum para abrir antes de aprovar.' : correcao.destaquesAbertos >= total ? 'Todos abertos.' : 'Abra todos antes de aprovar.',
    },
    { rotulo: 'Acerto médio', valor: textoDaMedia(correcao.resumo), apoio: 'Por aluno que respondeu.' },
  ]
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

export const AVISO_DO_GABARITO = 'Uma questão em que quase todos erram a mesma alternativa pode ter o gabarito errado. Se for o caso, rejeite a correção e diga qual questão.'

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
