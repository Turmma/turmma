import type { Reprovacao } from './carga.ts'

/**
 * O veredito do cenário "a prova da manhã" (avaliacao-e-correcao, tarefa 6.0; `cenarios.md`, seção 5; Tech Spec, seção 7c), sem subir nada: o que o k6 mediu e o que o banco guardou, critério por
 * critério. O cenário é `infra/k6/prova-online.js` e o driver é `infra/scripts/carga-prova.ts`.
 */

/** O que o k6 tem escrito nas constantes dele, e que `infra/test/carga-prova.test.ts` confere contra estas. */
export const ESCOLAS_DA_PROVA = 10
export const TURMAS_POR_ESCOLA_DA_PROVA = 6
export const ALUNOS_POR_TURMA_DA_PROVA = 35
export const ITENS_DA_PROVA = 20
export const LIMITE_P95_DO_PUT_MS = 500
/** A fila de cada aluno que atravessou a queda esvazia em até isto depois do fim previsto dela (`cenarios.md` §5). */
export const LIMITE_DA_VOLTA_S = 60
export const QUEDA_INICIO_S = 180
export const QUEDA_DURACAO_S = 90
export const REDE_CAI_APOS_S = 120
export const REDE_CAI_DURACAO_S = 60
/** Uma fração dos alunos fica sem rede, por 1 min: um em cada dez. */
export const UM_ALUNO_EM_CADA_SEM_REDE = 10
/** O tempo que a queda anda do limite de quem estava em prova: no mínimo isto, dos 90 s. */
export const AVANCO_MINIMO_DO_LIMITE_S = 30
/** A lacuna que o pulso grava tem de ser da duração da queda, menos a folga do primeiro pulso depois do `unpause`. */
export const FOLGA_DA_LACUNA_S = 15

export const ALUNOS_DA_PROVA = ESCOLAS_DA_PROVA * TURMAS_POR_ESCOLA_DA_PROVA * ALUNOS_POR_TURMA_DA_PROVA
export const RESPOSTAS_ESPERADAS = ALUNOS_DA_PROVA * ITENS_DA_PROVA

/**
 * O grupo em redação do mesmo cenário (discursiva-e-redacao, tarefa 5.0; Tech Spec §7c), com os mesmos alunos e os mesmos dois acidentes: a cadência é a da Tech Spec §5.3 (a cada 10 s; no último minuto, o de todos juntos, a cada
 * 5 s), em segundos desde o começo do cenário, e o texto cresce até o limite.
 */
export const REDACAO_INTERVALO_S = 10
export const REDACAO_ULTIMO_MINUTO_EM_S = 360
export const REDACAO_FIM_S = 420
export const REDACAO_INTERVALO_NO_FIM_S = 5
export const LIMITE_DA_REDACAO = 5000
/** Quantas provas iguais a esta têm de caber até o vacuum forçado do multixact (`autovacuum_multixact_freeze_max_age`): com menos, o `for share` das gravações o traria para dentro do ano. */
export const PROVAS_ATE_O_VACUUM_FORCADO = 1000
/** A janela, em segundos, da medida do WAL: o pico é o do minuto mais pesado, comece ele onde começar. */
const JANELA_DO_WAL_S = 60

/** O que o k6 escreveu no `--summary-export`, no que o veredito usa. */
export interface ResumoDaProva {
  /** O p95 do PUT do aluno que não está se recuperando (`put_fluxo_normal_ms`): o do critério. */
  readonly putFluxoNormalP95Ms: number | undefined
  /** O p95 do PUT de quem se recupera (`put_da_volta_ms`): só para ler, sem limite. */
  readonly putDaVoltaP95Ms: number | undefined
  /** O maior tempo que uma fila levou para esvaziar depois do fim previsto da queda (`fila_esvaziada_na_volta_s`); `undefined` se nenhuma atravessou a queda. */
  readonly filaDaVoltaMaxS: number | undefined
  readonly respostasEnviadas: number
  readonly putFalhasForaDaQueda: number
  readonly respostasInesperadas: number
  /** Na redação, quantos alunos tiveram o texto completo confirmado e enviaram. */
  readonly textosFinaisConfirmados: number
  /** Na redação, a soma, de todos os alunos, da `sequencia` do último 200 de cada um. */
  readonly sequenciasConfirmadas: number
}

/** A posição do WAL num instante do cenário: segundos desde a primeira leitura e bytes desde o começo do banco. */
export interface AmostraDoWal {
  readonly emS: number
  readonly bytes: number
}

/** O que o banco guardou, e o que ele fez, no grupo em redação. */
export interface BancoNaRedacao {
  /** As linhas da `resposta_discursiva`, quantas têm o texto completo, e a soma das `sequencia` delas. */
  readonly linhas: number
  readonly textosCompletos: number
  readonly somaDasSequencias: number
  readonly wal: readonly AmostraDoWal[]
  /** O `max_wal_size` e o `checkpoint_timeout` do banco do cenário. */
  readonly maxWalMb: number
  readonly checkpointTimeoutS: number
  /** Quantas vezes o autovacuum passou pela `resposta_discursiva` e pela TOAST dela, as versões mortas que ficaram na TOAST e o tamanho da tabela inteira no fim. */
  readonly autovacuumDaTabela: number
  readonly autovacuumDaToast: number
  readonly mortasDaToast: number
  readonly tamanhoMb: number
  /** Os multixacts que o cenário consumiu, e o `autovacuum_multixact_freeze_max_age`. */
  readonly multixacts: number
  readonly multixactAteOVacuumForcado: number
}

/** A prova que vence durante a queda e que a rotina não pode encerrar até o pulso voltar: o que o banco guardou dela. */
export interface CanarioDaQueda {
  readonly fechaEm: Date
  readonly encerradaEm: Date | null
  /** O `enviada_em` que o encerramento gravou na tentativa dela: o limite, andado pela queda. */
  readonly limiteGravadoEm: Date | null
}

export interface MedidaDaProva {
  readonly k6: ResumoDaProva | undefined
  readonly respostasGravadas: number
  /** A lacuna que o pulso gravou ao voltar da queda: duração, início e fim. */
  readonly lacuna: { readonly duracaoS: number; readonly inicio: Date; readonly fim: Date } | undefined
  /** Quantas provas foram encerradas entre o início e o fim da queda. */
  readonly encerradasNaQueda: number
  readonly canario: CanarioDaQueda | undefined
  /** Só no grupo em redação: com ele, o que se perde ou não é o texto, e o banco é julgado também pelo WAL, pelo autovacuum e pelo multixact. */
  readonly redacao?: BancoNaRedacao
}

const reprovar = (criterio: string, detalhe: string): Reprovacao => ({ criterio, detalhe })

/** Lê o `--summary-export` do k6 (o `p(95)` do PUT do fluxo normal e o da volta, o `max` da fila da volta, o `count` de cada contador). Sem o arquivo, ou sem a métrica, o resumo não existe. */
export function lerResumoDaProva(resumo: unknown): ResumoDaProva | undefined {
  if (typeof resumo !== 'object' || resumo === null || !('metrics' in resumo)) return undefined
  const metricas = resumo.metrics as Record<string, Record<string, unknown> | undefined>
  const numero = (valor: unknown): number | undefined => (typeof valor === 'number' && Number.isFinite(valor) ? valor : undefined)
  const contagem = (nome: string): number => numero(metricas[nome]?.['count']) ?? 0
  return {
    putFluxoNormalP95Ms: numero(metricas['put_fluxo_normal_ms']?.['p(95)']),
    putDaVoltaP95Ms: numero(metricas['put_da_volta_ms']?.['p(95)']),
    filaDaVoltaMaxS: numero(metricas['fila_esvaziada_na_volta_s']?.['max']),
    respostasEnviadas: contagem('respostas_enviadas'),
    putFalhasForaDaQueda: contagem('put_falhas_fora_da_queda'),
    respostasInesperadas: contagem('respostas_inesperadas'),
    textosFinaisConfirmados: contagem('textos_finais_confirmados'),
    sequenciasConfirmadas: contagem('sequencias_confirmadas'),
  }
}

/** O p95 do PUT do fluxo normal e a fila da volta: os dois números que a decisão de 27/11/2026 separou. */
function julgarOTempo(putFluxoNormalP95Ms: number, filaDaVoltaMaxS: number | undefined): Reprovacao[] {
  const reprovacoes: Reprovacao[] = []
  if (putFluxoNormalP95Ms >= LIMITE_P95_DO_PUT_MS) {
    reprovacoes.push(reprovar('put_p95', `o p95 do PUT de resposta no fluxo normal foi de ${String(Math.round(putFluxoNormalP95Ms))} ms, e o teto é ${String(LIMITE_P95_DO_PUT_MS)} ms`))
  }
  if (filaDaVoltaMaxS === undefined) {
    reprovacoes.push(reprovar('sem_amostra', 'nenhuma fila de aluno atravessou a queda: a volta não foi medida'))
  } else if (filaDaVoltaMaxS >= LIMITE_DA_VOLTA_S) {
    reprovacoes.push(reprovar('fila_da_volta', `a fila de um aluno levou ${String(Math.round(filaDaVoltaMaxS))} s para esvaziar depois do fim da queda, e o teto é ${String(LIMITE_DA_VOLTA_S)} s`))
  }
  return reprovacoes
}

function julgarAsFalhas(k6: ResumoDaProva): Reprovacao[] {
  const reprovacoes: Reprovacao[] = []
  if (k6.putFalhasForaDaQueda > 0) reprovacoes.push(reprovar('put_falhou_fora_da_queda', `${String(k6.putFalhasForaDaQueda)} PUT falharam fora da janela da queda`))
  if (k6.respostasInesperadas > 0) reprovacoes.push(reprovar('resposta_inesperada', `${String(k6.respostasInesperadas)} chamadas (começar, tempo ou enviar) falharam fora da janela da queda`))
  return reprovacoes
}

function julgarAsRespostas(k6: ResumoDaProva, respostasGravadas: number): Reprovacao[] {
  const reprovacoes: Reprovacao[] = []
  if (k6.respostasEnviadas !== respostasGravadas) {
    reprovacoes.push(reprovar('resposta_perdida', `o cliente deu ${String(k6.respostasEnviadas)} respostas como enviadas e o banco tem ${String(respostasGravadas)}: resposta de prova não se perde nem se duplica`))
  }
  if (k6.respostasEnviadas !== RESPOSTAS_ESPERADAS) {
    reprovacoes.push(reprovar('resposta_nao_enviada', `eram ${String(RESPOSTAS_ESPERADAS)} respostas e o cliente enviou ${String(k6.respostasEnviadas)}: algum aluno não conseguiu terminar a prova`))
  }
  return reprovacoes
}

/**
 * Zero texto perdido: cada aluno terminou, e a linha dele na `resposta_discursiva` é a do último 200, com o texto completo. Só ele escreve nela, e a `sequencia` gravada nunca passa da última mandada: a soma das gravadas só é
 * a das confirmadas se cada uma for.
 */
function julgarOsTextos(k6: ResumoDaProva, banco: BancoNaRedacao): Reprovacao[] {
  const reprovacoes: Reprovacao[] = []
  if (k6.textosFinaisConfirmados !== ALUNOS_DA_PROVA) {
    reprovacoes.push(reprovar('texto_nao_enviado', `eram ${String(ALUNOS_DA_PROVA)} textos e ${String(k6.textosFinaisConfirmados)} foram confirmados completos e enviados: algum aluno não conseguiu terminar a redação`))
  }
  if (banco.linhas !== ALUNOS_DA_PROVA || banco.textosCompletos !== k6.textosFinaisConfirmados || banco.somaDasSequencias !== k6.sequenciasConfirmadas) {
    reprovacoes.push(
      reprovar('texto_perdido', `o banco tem ${String(banco.linhas)} textos, ${String(banco.textosCompletos)} completos e a soma das sequências ${String(banco.somaDasSequencias)}; o cliente confirmou ${String(k6.textosFinaisConfirmados)} completos e a soma ${String(k6.sequenciasConfirmadas)}: texto confirmado não se perde`),
    )
  }
  return reprovacoes
}

/** Quantas vezes as APIs registraram cada erro HTTP, por status e código: é o que diz de que tipo foram as falhas que o k6 só conta. O log só traz o `evento`, o `status` e o `codigo`, nunca o corpo do pedido. */
export function contarOsErrosDaApi(log: string): Array<{ readonly status: number; readonly codigo: string; readonly total: number }> {
  const contagem = new Map<string, { status: number; codigo: string; total: number }>()
  for (const linha of log.split('\n')) {
    if (!linha.includes('"evento":"http.erro"')) continue
    const status = Number(/"status":(\d+)/.exec(linha)?.[1])
    const codigo = /"codigo":"([A-Z_]+)"/.exec(linha)?.[1] ?? '?'
    const chave = `${String(status)} ${codigo}`
    contagem.set(chave, { status, codigo, total: (contagem.get(chave)?.total ?? 0) + 1 })
  }
  return [...contagem.values()].sort((a, b) => b.total - a.total)
}

const emMb = (bytes: number): number => bytes / (1024 * 1024)

/** A janela de um minuto que começa na amostra `inicio`: o WAL dela, em MB por minuto, e a amostra que a fecha. `undefined` quando não há amostra um minuto depois. */
function janelaDoWal(amostras: readonly AmostraDoWal[], inicio: number): { readonly mb: number; readonly fim: number } | undefined {
  const de = amostras[inicio]
  const fim = amostras.findIndex(({ emS }) => de !== undefined && emS - de.emS >= JANELA_DO_WAL_S)
  const ate = amostras[fim]
  if (de === undefined || ate === undefined) return undefined
  return { mb: (emMb(ate.bytes - de.bytes) / (ate.emS - de.emS)) * JANELA_DO_WAL_S, fim }
}

/** O WAL, em MB por minuto, de cada janela de um minuto que começa em uma amostra qualquer: o pico se tira destas. */
export function janelasDoWal(amostras: readonly AmostraDoWal[]): number[] {
  return amostras.flatMap((_, inicio) => janelaDoWal(amostras, inicio)?.mb ?? [])
}

/** O WAL de cada minuto do cenário, um depois do outro, para o relatório. */
export function walPorMinuto(amostras: readonly AmostraDoWal[]): number[] {
  const minutos: number[] = []
  for (let janela = janelaDoWal(amostras, 0); janela !== undefined; janela = janelaDoWal(amostras, janela.fim)) minutos.push(janela.mb)
  return minutos
}

/** O teto do WAL por minuto: o que cabe no `max_wal_size` entre dois checkpoints por tempo. Acima disso o volume força checkpoints, e cada um traz de volta as páginas inteiras para o WAL. */
export const tetoDeWalPorMinutoMb = (maxWalMb: number, checkpointTimeoutS: number): number => maxWalMb / (checkpointTimeoutS / 60)

/** O WAL, o autovacuum e o multixact da redação: o texto é reescrito inteiro a cada gravação, e cada uma toma a aplicação `for share`. */
function julgarOBancoNaRedacao(banco: BancoNaRedacao): Reprovacao[] {
  const janelas = janelasDoWal(banco.wal)
  if (janelas.length === 0) return [reprovar('sem_amostra', 'o WAL não foi medido por um minuto inteiro: a medida não diz nada')]
  const reprovacoes: Reprovacao[] = []
  const pico = Math.max(...janelas)
  const teto = tetoDeWalPorMinutoMb(banco.maxWalMb, banco.checkpointTimeoutS)
  if (pico > teto) reprovacoes.push(reprovar('wal_por_minuto', `o minuto mais pesado gerou ${String(Math.round(pico))} MB de WAL, e o teto é ${String(Math.round(teto))} MB (\`max_wal_size\` dividido pelos minutos do \`checkpoint_timeout\`)`))
  if (banco.autovacuumDaTabela === 0 || banco.autovacuumDaToast === 0) {
    reprovacoes.push(reprovar('autovacuum_nao_passou', `o autovacuum passou ${String(banco.autovacuumDaTabela)} vezes pela \`resposta_discursiva\` e ${String(banco.autovacuumDaToast)} pela TOAST dela: as versões velhas do texto só se acumulam`))
  }
  const tetoDeMultixacts = banco.multixactAteOVacuumForcado / PROVAS_ATE_O_VACUUM_FORCADO
  if (banco.multixacts > tetoDeMultixacts) reprovacoes.push(reprovar('multixact', `o cenário consumiu ${String(banco.multixacts)} multixacts, e o teto é ${String(Math.round(tetoDeMultixacts))} (${String(PROVAS_ATE_O_VACUUM_FORCADO)} provas assim até o vacuum forçado)`))
  return reprovacoes
}

function julgarOK6(k6: ResumoDaProva | undefined, medida: MedidaDaProva): Reprovacao[] {
  if (k6 === undefined || k6.putFluxoNormalP95Ms === undefined || k6.respostasEnviadas === 0) return [reprovar('sem_amostra', 'o k6 não deixou resumo, ou nenhuma resposta foi enviada: a medida não diz nada')]
  const doQueSeEnviou = medida.redacao === undefined ? julgarAsRespostas(k6, medida.respostasGravadas) : [...julgarOsTextos(k6, medida.redacao), ...julgarOBancoNaRedacao(medida.redacao)]
  return [...julgarOTempo(k6.putFluxoNormalP95Ms, k6.filaDaVoltaMaxS), ...doQueSeEnviou, ...julgarAsFalhas(k6)]
}

function julgarOCanario(canario: CanarioDaQueda | undefined, lacuna: MedidaDaProva['lacuna']): Reprovacao[] {
  if (canario?.encerradaEm == null || canario.limiteGravadoEm === null) {
    return [reprovar('canario_nao_encerrado', 'a prova que venceu durante a queda não foi encerrada depois dela: a rotina não voltou a rodar')]
  }
  const reprovacoes: Reprovacao[] = []
  if (lacuna !== undefined && canario.encerradaEm.getTime() < lacuna.fim.getTime()) {
    reprovacoes.push(reprovar('encerrada_na_queda', 'a prova que venceu durante a queda foi encerrada antes de a queda terminar'))
  }
  const avancoS = (canario.limiteGravadoEm.getTime() - canario.fechaEm.getTime()) / 1_000
  if (avancoS < AVANCO_MINIMO_DO_LIMITE_S) {
    reprovacoes.push(reprovar('limite_nao_andou', `a queda devia andar o limite de quem estava em prova em pelo menos ${String(AVANCO_MINIMO_DO_LIMITE_S)} s, e andou ${String(Math.round(avancoS))} s`))
  }
  return reprovacoes
}

function julgarAQueda(medida: MedidaDaProva): Reprovacao[] {
  const { lacuna } = medida
  const reprovacoes: Reprovacao[] = []
  if (lacuna === undefined || lacuna.duracaoS < QUEDA_DURACAO_S - FOLGA_DA_LACUNA_S) {
    reprovacoes.push(reprovar('queda_nao_gravada', `o pulso devia gravar uma lacuna de ~${String(QUEDA_DURACAO_S)} s, e gravou ${lacuna === undefined ? 'nenhuma' : `${String(Math.round(lacuna.duracaoS))} s`}`))
  }
  if (medida.encerradasNaQueda > 0) {
    reprovacoes.push(reprovar('encerrada_na_queda', `${String(medida.encerradasNaQueda)} provas foram encerradas durante a queda: com a API parada nada encerra, porque o tempo dos alunos ainda vai andar`))
  }
  return [...reprovacoes, ...julgarOCanario(medida.canario, lacuna)]
}

/** Os critérios da prova da manhã, na ordem do `cenarios.md`: o p95 do fluxo normal, a fila que esvazia na volta, a resposta que não se perde, e a queda que anda o limite sem encerrar. Vazio, o cenário passou. */
export function julgarProva(medida: MedidaDaProva): Reprovacao[] {
  return [...julgarOK6(medida.k6, medida), ...julgarAQueda(medida)]
}

/**
 * Os controles negativos, e o critério pelo qual cada um precisa reprovar: o PUT atrasado em 600 ms reprova pelo p95 do fluxo normal; as APIs fora por 150 s em vez de 90 (o k6 sem saber)
 * reprovam pela volta. Reprovar porque o ambiente não funcionou não prova que o limite importa.
 */
export type ControleNegativoDaProva = 'put_p95' | 'fila_da_volta'

export function codigoDeSaidaDaProva(reprovacoes: readonly Reprovacao[], controleNegativo: ControleNegativoDaProva | undefined): number {
  if (controleNegativo !== undefined) return reprovacoes.some((reprovacao) => reprovacao.criterio === controleNegativo) ? 0 : 1
  return reprovacoes.length === 0 ? 0 : 1
}

const em = (valor: number | undefined, unidade: string): string => (valor === undefined ? '-' : `${String(Math.round(valor))} ${unidade}`)

function descreverOCanario(canario: CanarioDaQueda | undefined): string {
  if (canario?.encerradaEm == null) return '  prova que venceu na queda: não encerrada'
  const avancoS = ((canario.limiteGravadoEm?.getTime() ?? 0) - canario.fechaEm.getTime()) / 1_000
  return `  prova que venceu na queda: encerrada ${canario.encerradaEm.toISOString()}, limite andou ${String(Math.round(avancoS))} s`
}

function descreverARedacao(k6: ResumoDaProva | undefined, banco: BancoNaRedacao): string[] {
  const janelas = janelasDoWal(banco.wal)
  return [
    `  textos: ${String(k6?.respostasEnviadas ?? 0)} gravações confirmadas; ${String(k6?.textosFinaisConfirmados ?? 0)} textos completos confirmados e ${String(banco.textosCompletos)} no banco, em ${String(banco.linhas)} linhas, de ${String(ALUNOS_DA_PROVA)} alunos; soma das sequências ${String(k6?.sequenciasConfirmadas ?? 0)} no cliente e ${String(banco.somaDasSequencias)} no banco`,
    `  WAL: ${walPorMinuto(banco.wal).map((mb) => String(Math.round(mb))).join(', ')} MB em cada minuto; o mais pesado ${janelas.length === 0 ? '-' : String(Math.round(Math.max(...janelas)))} MB (teto ${String(Math.round(tetoDeWalPorMinutoMb(banco.maxWalMb, banco.checkpointTimeoutS)))} MB)`,
    `  autovacuum: ${String(banco.autovacuumDaTabela)} vezes na resposta_discursiva e ${String(banco.autovacuumDaToast)} na TOAST, ${String(banco.mortasDaToast)} versões mortas na TOAST e ${String(Math.round(banco.tamanhoMb))} MB no fim`,
    `  multixact: ${String(banco.multixacts)} consumidos (teto ${String(Math.round(banco.multixactAteOVacuumForcado / PROVAS_ATE_O_VACUUM_FORCADO))})`,
  ]
}

export function descreverProva(medida: MedidaDaProva): string[] {
  const { k6, lacuna, redacao } = medida
  const oQueSeGravou = redacao === undefined ? [`  respostas: ${String(k6?.respostasEnviadas ?? 0)} enviadas pelo cliente, ${String(medida.respostasGravadas)} gravadas, ${String(RESPOSTAS_ESPERADAS)} esperadas`] : descreverARedacao(k6, redacao)
  return [
    `  PUT no fluxo normal: p95 ${em(k6?.putFluxoNormalP95Ms, 'ms')} (teto ${String(LIMITE_P95_DO_PUT_MS)} ms); na volta (sem teto): p95 ${em(k6?.putDaVoltaP95Ms, 'ms')}`,
    `  volta da queda: a fila mais lenta esvaziou ${em(k6?.filaDaVoltaMaxS, 's')} depois do fim dela (teto ${String(LIMITE_DA_VOLTA_S)} s)`,
    ...oQueSeGravou,
    `  queda: lacuna de ${em(lacuna?.duracaoS, 's')}, ${String(medida.encerradasNaQueda)} provas encerradas durante ela`,
    descreverOCanario(medida.canario),
  ]
}
