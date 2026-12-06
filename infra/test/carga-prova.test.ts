import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { raizRepositorio } from '../../tools/ci/executar.ts'
import { conteudoDeAtividadeSchema, MAXIMO_DO_LIMITE_DE_CARACTERES } from '../../packages/shared/src/index.ts'
import { argumentosDoK6DaProva, conteudoDaRedacao } from '../scripts/carga-prova.ts'
import {
  ALUNOS_DA_PROVA,
  AVANCO_MINIMO_DO_LIMITE_S,
  codigoDeSaidaDaProva,
  ITENS_DA_PROVA,
  ALUNOS_POR_TURMA_DA_PROVA,
  descreverProva,
  contarOsErrosDaApi,
  janelasDoWal,
  julgarProva,
  LIMITE_DA_REDACAO,
  LIMITE_DA_VOLTA_S,
  LIMITE_P95_DO_PUT_MS,
  lerResumoDaProva,
  QUEDA_DURACAO_S,
  QUEDA_INICIO_S,
  REDE_CAI_APOS_S,
  REDE_CAI_DURACAO_S,
  REDACAO_FIM_S,
  REDACAO_INTERVALO_NO_FIM_S,
  REDACAO_INTERVALO_S,
  REDACAO_ULTIMO_MINUTO_EM_S,
  RESPOSTAS_ESPERADAS,
  tetoDeWalPorMinutoMb,
  TURMAS_POR_ESCOLA_DA_PROVA,
  walPorMinuto,
  type AmostraDoWal,
  type BancoNaRedacao,
  type CanarioDaQueda,
  type MedidaDaProva,
  type ResumoDaProva,
} from '../scripts/conferir-carga-prova.ts'

/**
 * O cenário "a prova da manhã" sem subir nada (avaliacao-e-correcao, tarefa 6.0; `cenarios.md`, seção 5): o veredito critério por critério, o controle negativo e as constantes que
 * o k6 repete. A execução de verdade é `npm run carga:prova`, manual, com a corrida registrada no documento da tarefa.
 */

const T0 = new Date('2026-11-26T10:00:00Z')
const emSegundos = (s: number): Date => new Date(T0.getTime() + s * 1_000)

const LIMPA: MedidaDaProva = {
  k6: { putFluxoNormalP95Ms: 18, putDaVoltaP95Ms: 1_600, filaDaVoltaMaxS: 38, respostasEnviadas: RESPOSTAS_ESPERADAS, putFalhasForaDaQueda: 0, respostasInesperadas: 0, textosFinaisConfirmados: 0, sequenciasConfirmadas: 0 },
  respostasGravadas: RESPOSTAS_ESPERADAS,
  lacuna: { duracaoS: 92, inicio: emSegundos(0), fim: emSegundos(92) },
  encerradasNaQueda: 0,
  // Venceu 40 s depois do início da queda; o limite gravado anda os 40 s que a queda cobriu e o resto até o fim dela.
  canario: { fechaEm: emSegundos(40), encerradaEm: emSegundos(150), limiteGravadoEm: emSegundos(40 + 52) },
}

/** O resumo do k6 da medida limpa, com o que o caso muda: sem `!`, porque a medida limpa sempre tem resumo. */
const k6Com = (mudanca: Partial<ResumoDaProva>): ResumoDaProva => ({ putFluxoNormalP95Ms: 18, putDaVoltaP95Ms: 1_600, filaDaVoltaMaxS: 38, respostasEnviadas: RESPOSTAS_ESPERADAS, putFalhasForaDaQueda: 0, respostasInesperadas: 0, textosFinaisConfirmados: 0, sequenciasConfirmadas: 0, ...mudanca })
const canarioCom = (mudanca: Partial<CanarioDaQueda>): CanarioDaQueda => ({ fechaEm: emSegundos(40), encerradaEm: emSegundos(150), limiteGravadoEm: emSegundos(92), ...mudanca })

const criterios = (medida: MedidaDaProva): string[] => julgarProva(medida).map(({ criterio }) => criterio)

describe('o veredito da prova da manhã', () => {
  it('a escala é a do `cenarios.md`: 10 escolas, 6 turmas, 35 alunos, 20 itens', () => {
    expect(ALUNOS_DA_PROVA).toBe(2_100)
    expect(RESPOSTAS_ESPERADAS).toBe(42_000)
    expect(julgarProva(LIMPA)).toEqual([])
  })

  it('p95 do PUT do fluxo normal no teto ou acima reprova; abaixo passa', () => {
    expect(criterios({ ...LIMPA, k6: k6Com({ putFluxoNormalP95Ms: LIMITE_P95_DO_PUT_MS - 1 }) })).toEqual([])
    expect(criterios({ ...LIMPA, k6: k6Com({ putFluxoNormalP95Ms: LIMITE_P95_DO_PUT_MS }) })).toEqual(['put_p95'])
    expect(criterios({ ...LIMPA, k6: k6Com({ putFluxoNormalP95Ms: 780 }) })).toEqual(['put_p95'])
  })

  it('o PUT de quem se recupera não tem teto: p95 de 1,6 s na volta passa, e a volta é julgada pela fila', () => {
    expect(criterios({ ...LIMPA, k6: k6Com({ putDaVoltaP95Ms: 4_900 }) })).toEqual([])
  })

  it('a fila que levou 60 s ou mais para esvaziar depois do fim da queda reprova; abaixo passa', () => {
    expect(criterios({ ...LIMPA, k6: k6Com({ filaDaVoltaMaxS: LIMITE_DA_VOLTA_S - 1 }) })).toEqual([])
    expect(criterios({ ...LIMPA, k6: k6Com({ filaDaVoltaMaxS: LIMITE_DA_VOLTA_S }) })).toEqual(['fila_da_volta'])
    expect(criterios({ ...LIMPA, k6: k6Com({ filaDaVoltaMaxS: 190 }) })).toEqual(['fila_da_volta'])
  })

  it('sem nenhuma fila que atravessou a queda, a volta não foi medida: sem amostra, e não aprovada', () => {
    expect(criterios({ ...LIMPA, k6: k6Com({ filaDaVoltaMaxS: undefined }) })).toEqual(['sem_amostra'])
  })

  it('resposta enviada pelo cliente que o banco não tem, ou que o banco tem a mais, reprova: nada se perde nem se duplica', () => {
    expect(criterios({ ...LIMPA, respostasGravadas: RESPOSTAS_ESPERADAS - 1 })).toEqual(['resposta_perdida'])
    expect(criterios({ ...LIMPA, respostasGravadas: RESPOSTAS_ESPERADAS + 1 })).toEqual(['resposta_perdida'])
  })

  it('aluno que não terminou (enviadas abaixo das esperadas, mesmo com o banco igual) reprova', () => {
    const faltando = RESPOSTAS_ESPERADAS - ITENS_DA_PROVA
    expect(criterios({ ...LIMPA, k6: k6Com({ respostasEnviadas: faltando }), respostasGravadas: faltando })).toEqual(['resposta_nao_enviada'])
  })

  it('falha fora da janela da queda reprova, no PUT e nas outras chamadas', () => {
    expect(criterios({ ...LIMPA, k6: k6Com({ putFalhasForaDaQueda: 1 }) })).toEqual(['put_falhou_fora_da_queda'])
    expect(criterios({ ...LIMPA, k6: k6Com({ respostasInesperadas: 1 }) })).toEqual(['resposta_inesperada'])
  })

  it('sem resumo do k6, ou sem nenhuma resposta, a medida não diz nada', () => {
    expect(criterios({ ...LIMPA, k6: undefined })).toEqual(['sem_amostra'])
    expect(criterios({ ...LIMPA, k6: k6Com({ respostasEnviadas: 0 }), respostasGravadas: 0 })).toEqual(['sem_amostra'])
    expect(criterios({ ...LIMPA, k6: k6Com({ putFluxoNormalP95Ms: undefined }) })).toEqual(['sem_amostra'])
  })

  it('a queda que o pulso não gravou reprova; a gravada abaixo de 75 s também', () => {
    expect(criterios({ ...LIMPA, lacuna: undefined })).toContain('queda_nao_gravada')
    expect(criterios({ ...LIMPA, lacuna: { duracaoS: QUEDA_DURACAO_S - 16, inicio: emSegundos(0), fim: emSegundos(74) } })).toContain('queda_nao_gravada')
    expect(criterios({ ...LIMPA, lacuna: { duracaoS: QUEDA_DURACAO_S - 15, inicio: emSegundos(0), fim: emSegundos(75) } })).toEqual([])
  })

  it('prova encerrada durante a queda reprova, e a que venceu nela e foi encerrada antes de a queda acabar também', () => {
    expect(criterios({ ...LIMPA, encerradasNaQueda: 1 })).toEqual(['encerrada_na_queda'])
    expect(criterios({ ...LIMPA, canario: canarioCom({ encerradaEm: emSegundos(60) }) })).toEqual(['encerrada_na_queda'])
  })

  it('a prova que venceu na queda e nunca foi encerrada reprova: a rotina não voltou', () => {
    expect(criterios({ ...LIMPA, canario: canarioCom({ encerradaEm: null, limiteGravadoEm: null }) })).toEqual(['canario_nao_encerrado'])
    expect(criterios({ ...LIMPA, canario: undefined })).toEqual(['canario_nao_encerrado'])
  })

  it('o limite que a queda não andou reprova; andando o mínimo, passa', () => {
    const fechaEm = emSegundos(40)
    expect(criterios({ ...LIMPA, canario: canarioCom({ limiteGravadoEm: new Date(fechaEm.getTime() + (AVANCO_MINIMO_DO_LIMITE_S - 1) * 1_000) }) })).toEqual(['limite_nao_andou'])
    expect(criterios({ ...LIMPA, canario: canarioCom({ limiteGravadoEm: new Date(fechaEm.getTime() + AVANCO_MINIMO_DO_LIMITE_S * 1_000) }) })).toEqual([])
  })
})

/** O grupo em redação limpo: 2.100 alunos, 48 gravações cada, o WAL a 150 MB por minuto (teto de 204,8 com 1 GB e 5 min), o autovacuum passando e poucos multixacts. */
const MB = 1024 * 1024
const SEQUENCIAS = ALUNOS_DA_PROVA * 48
const amostrasDoWal = (mbPorMinuto: readonly number[]): AmostraDoWal[] => mbPorMinuto.reduce<AmostraDoWal[]>((amostras, mb) => [...amostras, { emS: (amostras.at(-1)?.emS ?? 0) + 60, bytes: (amostras.at(-1)?.bytes ?? 0) + mb * MB }], [{ emS: 0, bytes: 7 * MB }])
const BANCO_DA_REDACAO: BancoNaRedacao = {
  linhas: ALUNOS_DA_PROVA,
  textosCompletos: ALUNOS_DA_PROVA,
  somaDasSequencias: SEQUENCIAS,
  wal: amostrasDoWal([40, 150, 90]),
  maxWalMb: 1024,
  checkpointTimeoutS: 300,
  autovacuumDaTabela: 5,
  autovacuumDaToast: 6,
  mortasDaToast: 1_200,
  tamanhoMb: 90,
  multixacts: 30_000,
  multixactAteOVacuumForcado: 400_000_000,
}
const K6_DA_REDACAO = k6Com({ respostasEnviadas: SEQUENCIAS, textosFinaisConfirmados: ALUNOS_DA_PROVA, sequenciasConfirmadas: SEQUENCIAS })
/** A medida do grupo em redação: nenhuma resposta de objetiva é gravada, e o que se julga são os textos e o banco. */
const naRedacao = (banco: Partial<BancoNaRedacao> = {}, k6: Partial<ResumoDaProva> = {}): MedidaDaProva => ({ ...LIMPA, respostasGravadas: 0, k6: { ...K6_DA_REDACAO, ...k6 }, redacao: { ...BANCO_DA_REDACAO, ...banco } })

describe('o veredito do grupo em redação', () => {
  it('a medida limpa passa, sem nenhuma resposta de objetiva no banco; o p95, a fila da volta, a falha fora da queda e a queda continuam valendo', () => {
    expect(julgarProva(naRedacao())).toEqual([])
    expect(criterios(naRedacao({}, { putFluxoNormalP95Ms: LIMITE_P95_DO_PUT_MS }))).toEqual(['put_p95'])
    expect(criterios(naRedacao({}, { filaDaVoltaMaxS: LIMITE_DA_VOLTA_S }))).toEqual(['fila_da_volta'])
    expect(criterios(naRedacao({}, { putFalhasForaDaQueda: 1 }))).toEqual(['put_falhou_fora_da_queda'])
    expect(criterios(naRedacao({}, { respostasInesperadas: 1 }))).toEqual(['resposta_inesperada'])
    expect(criterios({ ...naRedacao(), encerradasNaQueda: 1 })).toEqual(['encerrada_na_queda'])
    expect(criterios(naRedacao({}, { respostasEnviadas: 0 }))).toEqual(['sem_amostra'])
  })

  it('zero texto perdido: a linha que falta, o texto incompleto no banco e a `sequencia` atrás da confirmada reprovam', () => {
    expect(criterios(naRedacao({ linhas: ALUNOS_DA_PROVA - 1 }))).toEqual(['texto_perdido'])
    expect(criterios(naRedacao({ textosCompletos: ALUNOS_DA_PROVA - 1 }))).toEqual(['texto_perdido'])
    expect(criterios(naRedacao({ somaDasSequencias: SEQUENCIAS - 1 }))).toEqual(['texto_perdido'])
    expect(criterios(naRedacao({ somaDasSequencias: SEQUENCIAS + 1 }))).toEqual(['texto_perdido'])
  })

  it('o aluno que não teve o texto completo confirmado reprova, mesmo com o banco igual ao que o cliente confirmou', () => {
    expect(criterios(naRedacao({ textosCompletos: ALUNOS_DA_PROVA - 1 }, { textosFinaisConfirmados: ALUNOS_DA_PROVA - 1 }))).toEqual(['texto_nao_enviado'])
  })

  it('o minuto mais pesado de WAL acima do `max_wal_size` dividido pelos minutos do `checkpoint_timeout` reprova; no teto passa', () => {
    expect(tetoDeWalPorMinutoMb(1024, 300)).toBeCloseTo(204.8)
    expect(criterios(naRedacao({ wal: amostrasDoWal([40, 204.8, 40]) }))).toEqual([])
    expect(criterios(naRedacao({ wal: amostrasDoWal([40, 206, 40]) }))).toEqual(['wal_por_minuto'])
    // O teto sai do banco: com o dobro de `max_wal_size`, o mesmo minuto passa.
    expect(criterios(naRedacao({ wal: amostrasDoWal([40, 206, 40]), maxWalMb: 2048 }))).toEqual([])
    expect(criterios(naRedacao({ wal: amostrasDoWal([40, 150, 40]), checkpointTimeoutS: 600 }))).toEqual(['wal_por_minuto'])
  })

  it('o pico do WAL é o de qualquer janela de um minuto, e não só o dos minutos cheios; o relatório lista um minuto depois do outro', () => {
    // Amostras de 30 em 30 s: 150 MB entre 30 e 90 s, e 100 em cada um dos dois minutos cheios.
    const amostras = [0, 25, 100, 175, 200].map((mb, posicao) => ({ emS: posicao * 30, bytes: mb * MB }))
    expect(janelasDoWal(amostras)).toEqual([100, 150, 100])
    expect(walPorMinuto(amostras)).toEqual([100, 100])
    // A janela que durou mais de um minuto é trazida a um minuto.
    expect(janelasDoWal([{ emS: 0, bytes: 0 }, { emS: 80, bytes: 120 * MB }])).toEqual([90])
  })

  it('sem um minuto inteiro de WAL medido, a medida não diz nada', () => {
    expect(criterios(naRedacao({ wal: [{ emS: 0, bytes: 0 }, { emS: 59, bytes: MB }] }))).toEqual(['sem_amostra'])
    expect(criterios(naRedacao({ wal: [] }))).toEqual(['sem_amostra'])
  })

  it('o autovacuum que não passou pela tabela, ou pela TOAST dela, reprova', () => {
    expect(criterios(naRedacao({ autovacuumDaTabela: 0 }))).toEqual(['autovacuum_nao_passou'])
    expect(criterios(naRedacao({ autovacuumDaToast: 0 }))).toEqual(['autovacuum_nao_passou'])
    expect(criterios(naRedacao({ autovacuumDaTabela: 1, autovacuumDaToast: 1 }))).toEqual([])
  })

  it('o multixact consumido além de mil provas assim até o vacuum forçado reprova; no teto passa', () => {
    expect(criterios(naRedacao({ multixacts: 400_000 }))).toEqual([])
    expect(criterios(naRedacao({ multixacts: 400_001 }))).toEqual(['multixact'])
  })

  it('a descrição traz os textos, o WAL por minuto, o autovacuum e o multixact', () => {
    const linhas = descreverProva(naRedacao()).join('\n')
    expect(linhas).toContain(`${String(SEQUENCIAS)} gravações confirmadas`)
    expect(linhas).toContain('WAL: 40, 150, 90 MB em cada minuto; o mais pesado 150 MB (teto 205 MB)')
    expect(linhas).toContain('autovacuum: 5 vezes na resposta_discursiva e 6 na TOAST')
    expect(linhas).toContain('multixact: 30000 consumidos (teto 400000)')
  })
})

describe('os erros das APIs na corrida', () => {
  it('conta só o `http.erro`, por status e código, do mais frequente ao menos, sem ler o corpo', () => {
    const erro = (status: number, codigo: string) => `api-1-1  | {"evento":"http.erro","status":${String(status)},"codigo":"${codigo}","erro":"x"}`
    const log = [erro(503, 'TEMPO_ESGOTADO'), erro(429, 'LIMITE_EXCEDIDO'), erro(429, 'LIMITE_EXCEDIDO'), 'api-2-1  | {"evento":"outro","status":500,"codigo":"NAO_CONTA"}', 'texto solto', erro(404, 'NAO_ENCONTRADO')].join('\n')
    expect(contarOsErrosDaApi(log)).toEqual([
      { status: 429, codigo: 'LIMITE_EXCEDIDO', total: 2 },
      { status: 503, codigo: 'TEMPO_ESGOTADO', total: 1 },
      { status: 404, codigo: 'NAO_ENCONTRADO', total: 1 },
    ])
    expect(contarOsErrosDaApi('')).toEqual([])
  })
})

describe('os controles negativos', () => {
  it('o PUT atrasado em 600 ms passa só se o cenário reprovar pelo p95 do fluxo normal; reprovar por outra coisa não prova nada', () => {
    const lento = julgarProva({ ...LIMPA, k6: k6Com({ putFluxoNormalP95Ms: 640 }) })
    expect(codigoDeSaidaDaProva(lento, 'put_p95')).toBe(0)
    expect(codigoDeSaidaDaProva(julgarProva({ ...LIMPA, respostasGravadas: 1 }), 'put_p95')).toBe(1)
    expect(codigoDeSaidaDaProva([], 'put_p95')).toBe(1)
  })

  it('as APIs fora por 150 s passam só se o cenário reprovar pela fila da volta, mesmo com outras reprovações ao lado', () => {
    const longa = julgarProva({ ...LIMPA, k6: k6Com({ filaDaVoltaMaxS: 74 }) })
    expect(codigoDeSaidaDaProva(longa, 'fila_da_volta')).toBe(0)
    expect(codigoDeSaidaDaProva(julgarProva({ ...LIMPA, k6: k6Com({ filaDaVoltaMaxS: 74, putFluxoNormalP95Ms: 900 }) }), 'fila_da_volta')).toBe(0)
    // O PUT lento não prova a volta, e a volta longa não prova o PUT.
    expect(codigoDeSaidaDaProva(julgarProva({ ...LIMPA, k6: k6Com({ putFluxoNormalP95Ms: 640 }) }), 'fila_da_volta')).toBe(1)
    expect(codigoDeSaidaDaProva(longa, 'put_p95')).toBe(1)
    expect(codigoDeSaidaDaProva([], 'fila_da_volta')).toBe(1)
  })

  it('sem controle negativo, sai 0 só sem reprovação', () => {
    expect(codigoDeSaidaDaProva([], undefined)).toBe(0)
    expect(codigoDeSaidaDaProva(julgarProva({ ...LIMPA, respostasGravadas: 1 }), undefined)).toBe(1)
  })
})

describe('o resumo do k6', () => {
  it('lê o p95 do fluxo normal e o da volta, o máximo da fila da volta e a contagem de cada contador; o que não está no resumo é zero ou ausente', () => {
    const resumo = lerResumoDaProva({
      metrics: {
        put_fluxo_normal_ms: { 'p(95)': 212.5 },
        put_da_volta_ms: { 'p(95)': 1_620 },
        fila_esvaziada_na_volta_s: { max: 41.2 },
        put_ms: { 'p(95)': 999 },
        respostas_enviadas: { count: 41_990 },
        put_falhas_fora_da_queda: { count: 2 },
        textos_finais_confirmados: { count: 2_099 },
        sequencias_confirmadas: { count: 100_752 },
      },
    })
    expect(resumo).toEqual({ putFluxoNormalP95Ms: 212.5, putDaVoltaP95Ms: 1_620, filaDaVoltaMaxS: 41.2, respostasEnviadas: 41_990, putFalhasForaDaQueda: 2, respostasInesperadas: 0, textosFinaisConfirmados: 2_099, sequenciasConfirmadas: 100_752 })
    expect(lerResumoDaProva(undefined)).toBeUndefined()
    expect(lerResumoDaProva({ metrics: {} })).toEqual({ putFluxoNormalP95Ms: undefined, putDaVoltaP95Ms: undefined, filaDaVoltaMaxS: undefined, respostasEnviadas: 0, putFalhasForaDaQueda: 0, respostasInesperadas: 0, textosFinaisConfirmados: 0, sequenciasConfirmadas: 0 })
  })
})

describe('o k6 repete as constantes do veredito', () => {
  const script = readFileSync(join(raizRepositorio, 'infra/k6/prova-online.js'), 'utf8')
  const constante = (nome: string): number => Number(new RegExp(`^const ${nome} = (\\d+)$`, 'm').exec(script)?.[1])
  const doApp = (arquivo: string, padrao: RegExp): number => Number(padrao.exec(readFileSync(join(raizRepositorio, arquivo), 'utf8'))?.[1]?.replaceAll('_', ''))

  it('os itens, a queda, a rede e o teto do p95 são os mesmos', () => {
    expect(constante('ITENS')).toBe(ITENS_DA_PROVA)
    expect(constante('QUEDA_INICIO_S')).toBe(QUEDA_INICIO_S)
    expect(constante('QUEDA_DURACAO_S')).toBe(QUEDA_DURACAO_S)
    expect(constante('REDE_CAI_APOS_S')).toBe(REDE_CAI_APOS_S)
    expect(constante('REDE_CAI_DURACAO_S')).toBe(REDE_CAI_DURACAO_S)
    expect(constante('LIMITE_P95_DO_PUT_MS')).toBe(LIMITE_P95_DO_PUT_MS)
    expect(constante('LIMITE_DA_VOLTA_S')).toBe(LIMITE_DA_VOLTA_S)
    expect(constante('INTERVALO_DO_TEMPO_S')).toBe(30)
  })

  it('o cliente do k6 imita a fila do app: o recuo, o jitter e o prazo do PUT são os de `respostas.ts` e `client.ts`', () => {
    const respostas = 'apps/web/src/areas/aluno/respostas.ts'
    expect(constante('PRIMEIRA_ESPERA_DA_FILA_MS')).toBe(doApp(respostas, /^export const PRIMEIRA_ESPERA_DA_FILA_MS = ([\d_]+)$/m))
    expect(constante('MAIOR_ESPERA_DA_FILA_MS')).toBe(doApp(respostas, /^export const MAIOR_ESPERA_DA_FILA_MS = ([\d_]+)$/m))
    expect(constante('JITTER_DA_FILA_PCT')).toBe(Math.round(100 * doApp(respostas, /^export const JITTER_DA_FILA = ([\d.]+)$/m)))
    // A volta da rede: cada aluno sorteia de 0 a isto antes de reenviar, e o k6 sorteia com o mesmo teto (Tech Spec §9).
    expect(constante('ESPERA_MAXIMA_NA_VOLTA_DA_REDE_MS')).toBe(doApp(respostas, /^export const ESPERA_MAXIMA_NA_VOLTA_DA_REDE_MS = ([\d_]+)$/m))
    expect(script).toContain('Math.random() * ESPERA_MAXIMA_NA_VOLTA_DA_REDE_MS')
    expect(constante('PRAZO_DO_PUT_MS')).toBe(doApp('apps/web/src/api/client.ts', /PRAZOS_DA_CHAMADA_MS = \{[^}]*\bprova: ([\d_]+)/))
  })

  it('a redação do k6 é a do veredito: a cadência da Tech Spec §5.3, o limite de 5.000 e o último minuto de todos', () => {
    expect(constante('REDACAO_INTERVALO_S')).toBe(REDACAO_INTERVALO_S)
    expect(constante('REDACAO_ULTIMO_MINUTO_EM_S')).toBe(REDACAO_ULTIMO_MINUTO_EM_S)
    expect(constante('REDACAO_FIM_S')).toBe(REDACAO_FIM_S)
    expect(constante('REDACAO_INTERVALO_NO_FIM_S')).toBe(REDACAO_INTERVALO_NO_FIM_S)
    expect(constante('LIMITE_DA_REDACAO')).toBe(LIMITE_DA_REDACAO)
    // No máximo 6 por minuto fora do fim; o último minuto, depois da janela da volta, é medido no fluxo normal; e o texto completo é o maior que a redação aceita.
    expect(60 / REDACAO_INTERVALO_S).toBeLessThanOrEqual(6)
    expect(REDACAO_FIM_S - REDACAO_ULTIMO_MINUTO_EM_S).toBe(60)
    expect(REDACAO_ULTIMO_MINUTO_EM_S).toBeGreaterThanOrEqual(QUEDA_INICIO_S + QUEDA_DURACAO_S + LIMITE_DA_VOLTA_S)
    expect(LIMITE_DA_REDACAO).toBe(MAXIMO_DO_LIMITE_DE_CARACTERES.redacao)
  })

  it('a cadência da redação cabe nos limites de requisição por usuário e por escola do ambiente (regra 80, item 1)', () => {
    const doAmbiente = (nome: string): number => Number(new RegExp(`^${nome}=(\\d+)$`, 'm').exec(readFileSync(join(raizRepositorio, '.env.example'), 'utf8'))?.[1])
    // O pior minuto de um aluno: as gravações do último minuto, mais as duas leituras do tempo. O da escola, os 210 alunos dela nesse minuto.
    const doAluno = 60 / REDACAO_INTERVALO_NO_FIM_S + 60 / constante('INTERVALO_DO_TEMPO_S')
    const daEscola = doAluno * TURMAS_POR_ESCOLA_DA_PROVA * ALUNOS_POR_TURMA_DA_PROVA
    expect([doAluno, daEscola]).toEqual([14, 2_940])
    expect(doAluno).toBeLessThan(doAmbiente('LIMITE_REQ_USUARIO_MIN'))
    expect(daEscola).toBeLessThan(doAmbiente('LIMITE_REQ_ESCOLA_MIN'))
  })

  it('o driver aplica a redação que o contrato aceita e passa o grupo ao k6', () => {
    const conteudo = conteudoDeAtividadeSchema.parse(JSON.parse(conteudoDaRedacao('Redação sintética')))
    expect([conteudo.questoes, conteudo.discursivas?.map(({ formato, limiteDeCaracteres }) => [formato, limiteDeCaracteres])]).toEqual([[], [['redacao', LIMITE_DA_REDACAO]]])
    expect(argumentosDoK6DaProva('redacao')).toContain('GRUPO=redacao')
    expect(argumentosDoK6DaProva()).toContain('GRUPO=objetiva')
    expect(script).toContain("const EM_REDACAO = __ENV.GRUPO === 'redacao'")
  })

  it('o cenário usa as rotas reais do aluno, e o PUT só conta o 200', () => {
    for (const rota of ['/comecar', '/respostas/', '/discursivas/1', '/tempo', '/enviar']) expect(script).toContain(rota)
    expect(script).toContain('resposta.status !== 200')
    expect(script).toContain("put_fluxo_normal_ms: [`p(95)<${LIMITE_P95_DO_PUT_MS}`]")
    expect(script).toContain("fila_esvaziada_na_volta_s: [`max<${LIMITE_DA_VOLTA_S}`]")
  })
})
