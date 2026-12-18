import type { Redis } from 'ioredis'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { raizRepositorio } from '../../tools/ci/executar.ts'
import { ancoraDoTitulo, arquivosDeAlertaDoRepositorio, CAMINHO_DO_RUNBOOK, entradasDoRunbook } from '../../tools/guardas/alerta-tem-runbook.ts'
import { MedidorDeTeste, NOMES_NO_PROMETHEUS } from '../../tools/testes/metricas.ts'
import { metricasDa } from '../../tools/testes/promql.ts'
import { ITERACOES_MINIMAS_ARGON2, THREADS_DE_FOLGA_DO_LIBUV } from '../../apps/api/src/credencial/login-config.ts'
import { readEscolaARevogar, OPCAO_DA_ESCOLA } from '../../apps/api/src/ops/revogar-acessos-sala.ts'
import { EVENTO_DO_LIMITE_DA_SALA, JANELA_DOS_LIMITES_DA_SALA_MS, SalaRateLimits, TETO_DE_CODIGOS_ERRADOS_POR_ESCOLA } from '../../apps/api/src/sala/sala-rate-limits.ts'
import { WindowCounter } from '../../apps/api/src/credencial/senha/window-counter.ts'
import { LIMITES_DO_HISTOGRAMA_HTTP_S } from '../../packages/core/src/telemetry/metrics.ts'
import { QUEUE_PRIORITY } from '../../packages/core/src/queue/job-outbox.ts'
import { PARTE_DO_BALDE_GERAL } from '../../packages/core/src/ia/token-limiter.ts'
import { LIMITES_DO_PASSO_3_S as LIMITES_DO_PASSO_3_DA_IMPORTACAO_S } from '../../apps/worker/src/processors/gravar-planilha.ts'
import { MINUTOS_DA_IMPORTACAO_NA_FILA_PARA_ALERTAR } from '../../packages/shared/src/importacao/contratos.ts'
import { HORAS_EM_PREPARACAO_PARA_ALERTAR } from '../../packages/shared/src/privacidade/arquivo.ts'
import { HORAS_AGENDADO_PARA_ALERTAR } from '../../packages/shared/src/privacidade/titular.ts'
import { HORAS_PARA_A_ESCOLA_CONFIRMAR } from '../../packages/shared/src/privacidade/incidente.ts'
import { lerAmbienteExemplo } from '../../tools/ci/compose.ts'
import {
  codigoSorteado,
  criarGatilhoDaFalha,
  estadoDoAlerta,
  executarEnsaioDeAlertas,
  HASH_LENTO_DO_ENSAIO,
  MINUTOS_DO_JOB_DE_PDF_DO_ENSAIO,
  PRIORIDADE_DA_FILA_PDF,
  REGRAS_DO_ENSAIO,
  REGRAS_PROVISIONADAS,
  regrasDaResposta,
  statusForaDoEsperadoNaFalha,
} from '../scripts/ensaio-alertas.ts'
import { PRIORIDADE_DO_LOTE } from '../scripts/expurgo-da-carga.ts'

interface Consulta {
  refId: string
  datasourceUid: string
  model: { expr?: string; instant?: boolean; type?: string; expression?: string; conditions?: Array<{ evaluator: { type: string; params: number[] } }> }
}

interface Regra {
  uid: string
  title: string
  condition: string
  for: string
  noDataState: string
  execErrState: string
  isPaused: boolean
  annotations?: { summary?: string }
  data: Consulta[]
}

interface Grupo {
  orgId: number
  name: string
  folder: string
  interval: string
  rules: Regra[]
}

const regras = arquivosDeAlertaDoRepositorio().flatMap((arquivo) => (parse(arquivo.conteudo) as { groups: Grupo[] }).groups.flatMap((grupo) => grupo.rules.map((regra) => ({ arquivo: arquivo.caminho, grupo, regra }))))

function regraPorUid(uid: string): { grupo: Grupo; regra: Regra } {
  const achada = regras.find((item) => item.regra.uid === uid)
  if (achada === undefined) throw new Error(`regra ${uid} não provisionada`)
  return achada
}

const expressao = (regra: Regra) => regra.data.find((consulta) => consulta.refId === 'A')?.model.expr ?? ''
const limiar = (regra: Regra) => regra.data.find((consulta) => consulta.refId === regra.condition)?.model.conditions?.[0]?.evaluator

describe('regras de alerta provisionadas', () => {
  it('são as das Tech Specs, com o `for:` e o limiar declarados (RF16 do F0; seção 7c da identidade)', () => {
    expect(regras.map(({ regra }) => regra.uid).sort()).toEqual(Object.values(REGRAS_PROVISIONADAS).sort())

    const job = regraPorUid(REGRAS_DO_ENSAIO.jobInterativo).regra
    expect(job.for).toBe('1m')
    // As duas filas em que há alguém esperando na tela: o Tutor (`interativa`) e a ferramenta (`ferramenta`, vaga própria por escola).
    expect(expressao(job)).toBe('max by (fila, escola_id) (job_espera_mais_antiga_s{fila=~"interativa|ferramenta"})')
    expect(limiar(job)).toEqual({ type: 'gt', params: [30] })

    const seguro = regraPorUid(REGRAS_DO_ENSAIO.seguroDoLimite).regra
    expect(seguro.for).toBe('2m')
    // A proporção do seguro com o limiar declarado, ou (`or`, e não `and`) o Redis de cache fora para aquela instância, com ou sem tráfego.
    expect(expressao(seguro)).toBe('max by (instance) ((limite_seguro_ativo{job="educa/api"} >= bool 0.5) or (redis_disponivel{job="educa/api", instancia="cache"} == bool 0))')
    expect(limiar(seguro)).toEqual({ type: 'gt', params: [0] })

    const erro = regraPorUid(REGRAS_DO_ENSAIO.taxa5xx).regra
    expect(erro.for).toBe('5m')
    // A razão de 5xx sobre o total da rota (e não a taxa absoluta de erro), só em rota com tráfego no minuto.
    expect(expressao(erro)).toBe(
      '(sum by (job, http_route) (rate(http_server_request_duration_seconds_count{http_response_status_code=~"5.."}[1m])) / sum by (job, http_route) (rate(http_server_request_duration_seconds_count[1m]))) and (sum by (job, http_route) (rate(http_server_request_duration_seconds_count[1m])) > 0)',
    )
    expect(limiar(erro)).toEqual({ type: 'gt', params: [0.05] })

    const reuso = regraPorUid(REGRAS_PROVISIONADAS.reusoDeRefresh).regra
    // Sem espera: cada reuso já encerrou uma família, e a janela de 10 min está na expressão.
    expect(reuso.for).toBe('0s')
    // O máximo menos o mínimo do contador na janela, por instância e somado: exato, sem a extrapolação do `increase()`,
    // que passaria de 5 com 5 reusos. A instância que reiniciou na janela entra só com o valor atual (os reusos desde o
    // reinício), e não com o acumulado de antes dele.
    expect(expressao(reuso)).toBe(
      'sum (((max_over_time(sessao_renovacao_total{job="educa/api", resultado="reuso"}[10m]) - min_over_time(sessao_renovacao_total{job="educa/api", resultado="reuso"}[10m])) and (resets(sessao_renovacao_total{job="educa/api", resultado="reuso"}[10m]) == 0)) or (sessao_renovacao_total{job="educa/api", resultado="reuso"} and (resets(sessao_renovacao_total{job="educa/api", resultado="reuso"}[10m]) > 0)))',
    )
    expect(limiar(reuso)).toEqual({ type: 'gt', params: [5] })

    const lento = regraPorUid(REGRAS_DO_ENSAIO.loginLento).regra
    expect(lento.for).toBe('3m')
    // O p95 do último minuto, somadas instâncias e métodos, e só com login no minuto: sem tráfego, sem série.
    expect(expressao(lento)).toBe(
      'histogram_quantile(0.95, sum by (le) (rate(login_duracao_seconds_bucket{job="educa/api"}[1m]))) and on () (sum (rate(login_duracao_seconds_count{job="educa/api"}[1m])) > 0)',
    )
    expect(limiar(lento)).toEqual({ type: 'gt', params: [1] })

    const recusado = regraPorUid(REGRAS_DO_ENSAIO.loginHashRecusado).regra
    expect(recusado.for).toBe('3m')
    // Os 503 do semáforo sobre todos os logins (a razão, e não a taxa absoluta), só com login no minuto.
    expect(expressao(recusado)).toBe(
      '(sum (rate(login_hash_recusado_total{job="educa/api"}[1m])) / sum (rate(login_duracao_seconds_count{job="educa/api"}[1m]))) and on () (sum (rate(login_duracao_seconds_count{job="educa/api"}[1m])) > 0)',
    )
    expect(limiar(recusado)).toEqual({ type: 'gt', params: [0.01] })

    const rebaixado = regraPorUid(REGRAS_DO_ENSAIO.loginRebaixado).regra
    expect(rebaixado.for).toBe('2m')
    // Por escola, e basta uma instância com a série em 1: o rebaixamento é de cada instância, e o alerta nunca leva IP.
    expect(expressao(rebaixado)).toBe('max by (escola_id) (login_prioridade_rebaixada{job="educa/api"})')
    expect(limiar(rebaixado)).toEqual({ type: 'gt', params: [0] })

    const limiteEmail = regraPorUid(REGRAS_DO_ENSAIO.loginEmailLimiteIp).regra
    expect(limiteEmail.for).toBe('5m')
    // As rebaixadas por minuto, somadas as instâncias, sem rótulo nenhum.
    expect(expressao(limiteEmail)).toBe('sum (rate(login_limite_email_ip_total{job="educa/api"}[1m])) * 60')
    expect(limiar(limiteEmail)).toEqual({ type: 'gt', params: [20] })

    // L11 (A1, tarefa 9.0): as seguradas por minuto no teto de códigos errados, somadas as instâncias, sem agrupar por
    // escola nem por usuário (a série nem tem escola): a escola vem da linha do log.
    const sala = regraPorUid(REGRAS_DO_ENSAIO.salaCodigoErrado).regra
    expect(sala.for).toBe('5m')
    expect(expressao(sala)).toBe('sum (rate(sala_limite_atingido_total{job="educa/api", tipo="escola"}[1m])) * 60')
    expect(limiar(sala)).toEqual({ type: 'gt', params: [10] })

    // F3, tarefa 3.0: por escola, em qualquer réplica do worker-lote, e só com duas noites seguidas (a série vai de 0 a 2).
    const expurgo = regraPorUid(REGRAS_PROVISIONADAS.expurgoIncompleto).regra
    expect(expurgo.for).toBe('1m')
    expect(expressao(expurgo)).toBe('max by (escola_id) (expurgo_noites_incompletas{job="educa/worker"})')
    expect(limiar(expurgo)).toEqual({ type: 'gt', params: [1] })

    // F3, tarefa 9.0: por escola, em qualquer réplica do worker-lote, e só acima de 24 h da detecção (HORAS_PARA_A_ESCOLA_CONFIRMAR).
    const incidente = regraPorUid(REGRAS_PROVISIONADAS.incidenteSemConfirmacao).regra
    expect(incidente.for).toBe('1m')
    expect(expressao(incidente)).toBe('max by (escola_id) (incidente_horas_sem_confirmacao{job="educa/worker"})')
    expect(limiar(incidente)).toEqual({ type: 'gt', params: [HORAS_PARA_A_ESCOLA_CONFIRMAR] })

    // F3, tarefa 13.0: por escola, em qualquer réplica do worker-lote, e só acima de 2 h esperando o arquivo (HORAS_EM_PREPARACAO_PARA_ALERTAR).
    const arquivo = regraPorUid(REGRAS_PROVISIONADAS.arquivoEmPreparacao).regra
    expect(arquivo.for).toBe('1m')
    expect(expressao(arquivo)).toBe('max by (escola_id) (arquivo_horas_em_preparacao{job="educa/worker"})')
    expect(limiar(arquivo)).toEqual({ type: 'gt', params: [HORAS_EM_PREPARACAO_PARA_ALERTAR] })

    // classificacao-bncc, tarefa 5.0: por escola, em qualquer réplica do worker-lote, e a partir de uma execução atrasada na noite (a série só existe com alguma).
    const classificacao = regraPorUid(REGRAS_PROVISIONADAS.classificacaoAtrasada).regra
    expect(classificacao.for).toBe('1m')
    expect(expressao(classificacao)).toBe('max by (escola_id) (classificacao_execucoes_atrasadas{job="educa/worker"})')
    expect(limiar(classificacao)).toEqual({ type: 'gt', params: [0] })

    // F3, tarefa 15.0: por escola, em qualquer réplica do worker-lote, e só acima de 48 h do prazo da eliminação (HORAS_AGENDADO_PARA_ALERTAR).
    const eliminacao = regraPorUid(REGRAS_PROVISIONADAS.eliminacaoVencida).regra
    expect(eliminacao.for).toBe('1m')
    expect(expressao(eliminacao)).toBe('max by (escola_id) (eliminacao_horas_vencida{job="educa/worker"})')
    expect(limiar(eliminacao)).toEqual({ type: 'gt', params: [HORAS_AGENDADO_PARA_ALERTAR] })

    // F2, tarefa 5.0: a razão de `falhou` sobre os desfechos (`concluida`, `desatualizada`, `falhou`) da última hora, só com importação na hora; acima de 20%.
    const importacaoFalhou = regraPorUid(REGRAS_PROVISIONADAS.importacaoFalhou).regra
    expect(importacaoFalhou.for).toBe('5m')
    expect(expressao(importacaoFalhou)).toBe(
      '(sum (increase(importacao_job_total{job="educa/worker", resultado="falhou"}[1h])) / sum (increase(importacao_job_total{job="educa/worker", resultado=~"concluida|desatualizada|falhou"}[1h]))) and on () (sum (increase(importacao_job_total{job="educa/worker", resultado=~"concluida|desatualizada|falhou"}[1h])) > 0)',
    )
    expect(limiar(importacaoFalhou)).toEqual({ type: 'gt', params: [0.2] })

    // F2, tarefa 5.0: por escola, em qualquer réplica do worker-lote, e só acima de 30 min na fila (MINUTOS_DA_IMPORTACAO_NA_FILA_PARA_ALERTAR).
    const importacaoParada = regraPorUid(REGRAS_PROVISIONADAS.importacaoParada).regra
    expect(importacaoParada.for).toBe('1m')
    expect(expressao(importacaoParada)).toBe('max by (escola_id) (importacao_minutos_na_fila{job="educa/worker"})')
    expect(limiar(importacaoParada)).toEqual({ type: 'gt', params: [MINUTOS_DA_IMPORTACAO_NA_FILA_PARA_ALERTAR] })

    // F2, tarefa 5.0: o p95 do passo 3 do job da planilha na janela de 5 min, só com execução nela; acima de 1 s, que é fronteira de balde.
    const passo3 = regraPorUid(REGRAS_PROVISIONADAS.importacaoPasso3Lento).regra
    expect(passo3.for).toBe('5m')
    expect(expressao(passo3)).toBe(
      'histogram_quantile(0.95, sum by (le) (rate(importacao_passo3_duracao_seconds_bucket{job="educa/worker"}[5m]))) and on () (sum (rate(importacao_passo3_duracao_seconds_count{job="educa/worker"}[5m])) > 0)',
    )
    expect(limiar(passo3)).toEqual({ type: 'gt', params: [1] })

    // reengenharia-continuacao, tarefa 4.0: qualquer recusa por teto de entrada, por tarefa, nos últimos 10 min; acima de zero, sem espera. O gateway
    // cria a série de cada tarefa em zero (llm-gateway.test.ts), e é isso que deixa o `increase()` contar a primeira recusa.
    const acimaDoTeto = regraPorUid(REGRAS_PROVISIONADAS.iaPedidoAcimaDoTeto).regra
    expect(acimaDoTeto.for).toBe('0s')
    expect(expressao(acimaDoTeto)).toBe('sum by (tarefa) (increase(ia_pedido_acima_do_teto_total[10m]))')
    expect(limiar(acimaDoTeto)).toEqual({ type: 'gt', params: [0] })
    // A métrica que o alerta lê é a que o código exporta, com o nome que o Prometheus dá a ela.
    expect(NOMES_NO_PROMETHEUS.pedidoAcimaDoTeto).toEqual(['ia_pedido_acima_do_teto_total'])

    // reengenharia-continuacao, tarefa 7.0: a pergunta do Tutor cortada por esperar mais de 20 s, o aumento dos últimos 10 min por escola (a série que nasce agora vale o valor inteiro: o
    // `or ... * 0` supre o que o `offset 10m` não acha). Três ou mais cortes é o que conta uma escola; uma só com isso é a vaga dela, e duas ou mais é capacidade. O limiar de cada regra e o `3`
    // são o que separa as duas: trocar um deles junta ou desmembra os dois avisos.
    const AUMENTO_DA_ESCOLA = '(sum by (escola_id) (ia_espera_estourada_total) - (sum by (escola_id) (ia_espera_estourada_total offset 10m) or sum by (escola_id) (ia_espera_estourada_total) * 0))'
    const umaEscola = regraPorUid(REGRAS_PROVISIONADAS.iaEsperaEstourada).regra
    expect(umaEscola.for).toBe('0s')
    expect(expressao(umaEscola)).toBe(`(${AUMENTO_DA_ESCOLA} >= 3) and on() (count(${AUMENTO_DA_ESCOLA} >= 3) == 1)`)
    expect(limiar(umaEscola)).toEqual({ type: 'gt', params: [0] })
    const variasEscolas = regraPorUid(REGRAS_PROVISIONADAS.iaEsperaEstouradaEmVarias).regra
    expect(variasEscolas.for).toBe('0s')
    expect(expressao(variasEscolas)).toBe(`count(${AUMENTO_DA_ESCOLA} >= 3)`)
    expect(limiar(variasEscolas)).toEqual({ type: 'gt', params: [1] })
    expect(umaEscola.noDataState).toBe('OK')
    expect(variasEscolas.noDataState).toBe('OK')
    // As duas leem a métrica que o código exporta, com o nome que o Prometheus dá a ela, e só pela escola: nenhum usuário nem execução na consulta.
    expect(NOMES_NO_PROMETHEUS.esperaEstourada).toEqual(['ia_espera_estourada_total'])
    expect(NOMES_NO_PROMETHEUS.execucaoInterrompida).toEqual(['ia_execucao_interrompida_total'])
    for (const regra of [umaEscola, variasEscolas]) expect(expressao(regra)).not.toMatch(/usuario|execucao_id|aluno/)

    // agentes, tarefa 10.0: "Execução de IA cortada no limite da tarefa" é o aumento acima de zero em 15 min, por escola e tarefa. A série nasce no primeiro corte, e o `unless ... offset 15m` é o termo que a vê
    // (o `increase()` não conta o primeiro ponto). O disparo e a volta ao normal com séries de verdade estão em `infra/test/alerta-da-execucao-no-limite.int.test.ts`.
    const noLimite = regraPorUid(REGRAS_PROVISIONADAS.iaExecucaoNoLimite).regra
    expect(noLimite.for).toBe('0s')
    expect(expressao(noLimite)).toBe('sum by (escola_id, tarefa) ((increase(ia_execucao_no_limite_total[15m]) > 0) or (ia_execucao_no_limite_total unless ia_execucao_no_limite_total offset 15m))')
    expect(expressao(noLimite)).not.toMatch(/usuario|aluno|execucao_id|turma/)
    expect(limiar(noLimite)).toEqual({ type: 'gt', params: [0] })
    expect(noLimite.noDataState).toBe('OK')
    expect(NOMES_NO_PROMETHEUS.execucaoNoLimite).toEqual(['ia_execucao_no_limite_total'])

    // ingestao-do-material, tarefa 3.0: a espera do job `pdf` mais antigo acima de 15 min (o limiar, em segundos) **e** nenhuma extração terminada (`pronto` ou
    // `falhou`) nos últimos 15 min; `or vector(0)` cobre o `worker-pdf` sem série. As provas termo a termo estão em `alertas.int.test.ts`.
    const pdfParado = regraPorUid(REGRAS_DO_ENSAIO.pdfParado).regra
    expect(pdfParado.for).toBe('1m')
    expect(expressao(pdfParado)).toBe(
      'max(job_espera_mais_antiga_s{fila="pdf"}) and on () ((sum(increase(material_extracao_total{job="educa/worker", resultado=~"pronto|falhou"}[15m])) or vector(0)) == 0)',
    )
    expect(limiar(pdfParado)).toEqual({ type: 'gt', params: [15 * 60] })
    // O ensaio grava a prioridade da fila `pdf` sem importar o `core`: o valor dele é o do `core`.
    expect(PRIORIDADE_DA_FILA_PDF).toBe(QUEUE_PRIORITY.pdf)
    // O expurgo da carga grava a prioridade da fila de lote sem importar o `core`: o valor dele também é o do `core`.
    expect(PRIORIDADE_DO_LOTE).toBe(QUEUE_PRIORITY.lote)
    expect(MINUTOS_DO_JOB_DE_PDF_DO_ENSAIO).toBeGreaterThan(15)

    // X5, tarefa 44.0: por tipo, em qualquer despachante, com qualquer job falho na tabela (acima de zero), por 1 min.
    const falhouDeVez = regraPorUid(REGRAS_PROVISIONADAS.jobFalhouDeVez).regra
    expect(falhouDeVez.for).toBe('1m')
    expect(expressao(falhouDeVez)).toBe('max by (tipo) (job_falhos)')
    expect(limiar(falhouDeVez)).toEqual({ type: 'gt', params: [0] })

    // reengenharia-continuacao, tarefa 10.0: "Provedor de IA fora" é o disjuntor aberto por 2 min, o maior valor entre as réplicas por provedor, modelo e perfil.
    const provedorFora = regraPorUid(REGRAS_PROVISIONADAS.iaProvedorFora).regra
    expect(provedorFora.for).toBe('2m')
    expect(expressao(provedorFora)).toBe('max by (provedor, modelo, perfil) (ia_disjuntor_aberto)')
    expect(limiar(provedorFora)).toEqual({ type: 'gt', params: [0] })
    expect(provedorFora.noDataState).toBe('OK')
    expect(NOMES_NO_PROMETHEUS.disjuntorDeIaAberto).toEqual(['ia_disjuntor_aberto'])

    // reserva-e-avaliacao, tarefa 2.0: "Provedor de reserva de IA não conferido" é a conferência da D62 da reserva abaixo de 1 por 10 min, o menor valor entre as réplicas por provedor. `noDataState: OK` e nenhum
    // `absent()`: sem reserva configurada a série não existe, e a ausência dela é o normal, e não um defeito.
    const reservaNaoConferida = regraPorUid(REGRAS_PROVISIONADAS.iaProvedorDeReserva).regra
    expect(reservaNaoConferida.for).toBe('10m')
    expect(expressao(reservaNaoConferida)).toBe('min by (provedor) (ia_provedor_de_reserva_conferido)')
    expect(expressao(reservaNaoConferida)).not.toMatch(/absent/)
    expect(limiar(reservaNaoConferida)).toEqual({ type: 'lt', params: [1] })
    expect(reservaNaoConferida.noDataState).toBe('OK')
    expect(NOMES_NO_PROMETHEUS.provedorDeReservaConferido).toEqual(['ia_provedor_de_reserva_conferido'])
    expect(expressao(reservaNaoConferida)).not.toMatch(/escola|usuario|execucao|aluno/)

    // avaliacao-e-correcao, tarefa 2.0: "Pulso da API parado" é a idade do pulso de **cada instância** (`max by (instance)`), com 2 min ou mais por 1 min, e nenhuma soma nem média entre instâncias: a que não
    // pulsa não se esconde atrás da que pulsa. `noDataState: OK` e nenhum `absent()`: a API fora do ar, ou a que ainda não deu o primeiro pulso, não publica a série (a queda tem os alertas dela).
    const pulsoParado = regraPorUid(REGRAS_PROVISIONADAS.pulsoDaApiParado).regra
    expect(pulsoParado.for).toBe('1m')
    expect(expressao(pulsoParado)).toBe('max by (instance) (api_pulso_idade_s{job="educa/api"}) >= 120')
    expect(expressao(pulsoParado)).not.toMatch(/absent|avg|sum|min by|escola|usuario|aluno/)
    expect(limiar(pulsoParado)).toEqual({ type: 'gt', params: [0] })
    expect(pulsoParado.noDataState).toBe('OK')
    expect(NOMES_NO_PROMETHEUS.idadeDoPulso).toEqual(['api_pulso_idade_s'])

    // avaliacao-e-correcao, tarefa 6.0: "Prova vencida ainda aberta" é por escola (`max by (escola_id)`), em qualquer réplica do worker-lote, a partir de uma prova aberta 5 min além do fim **efetivo** (o gauge só conta a que já passou desse prazo): acima de 0, por 1 min.
    const provaAberta = regraPorUid(REGRAS_PROVISIONADAS.provaVencidaAberta).regra
    expect(provaAberta.for).toBe('1m')
    expect(expressao(provaAberta)).toBe('max by (escola_id) (prova_aberta_alem_do_fim{job="educa/worker"})')
    expect(expressao(provaAberta)).not.toMatch(/absent|usuario|aluno|turma|prova_id/)
    expect(limiar(provaAberta)).toEqual({ type: 'gt', params: [0] })
    expect(provaAberta.noDataState).toBe('OK')
    expect(NOMES_NO_PROMETHEUS.provasAbertasAlemDoFim).toEqual(['prova_aberta_alem_do_fim'])

    // avaliacao-e-correcao, tarefa 6.0, e discursiva-e-redacao, tarefa 5.0: "Salvamento de resposta de prova lento" é o p95 do PUT de resposta e o do PUT de texto, **um por rota** (`http_route`), só dessas duas e desse método, na janela de 1 min
    // e só na rota com gravação nela; acima de 500 ms, que é fronteira de balde.
    const putLento = regraPorUid(REGRAS_PROVISIONADAS.provaPutP95).regra
    expect(putLento.for).toBe('3m')
    expect(expressao(putLento)).toBe(
      'histogram_quantile(0.95, sum by (le, http_route) (rate(http_server_request_duration_seconds_bucket{job="educa/api", http_route=~"/v1/atividades-aplicadas/:id/(respostas/:questao|discursivas/:numero)", http_request_method="PUT"}[1m]))) and on (http_route) (sum by (http_route) (rate(http_server_request_duration_seconds_count{job="educa/api", http_route=~"/v1/atividades-aplicadas/:id/(respostas/:questao|discursivas/:numero)", http_request_method="PUT"}[1m])) > 0)',
    )
    expect(limiar(putLento)).toEqual({ type: 'gt', params: [0.5] })
    expect(putLento.noDataState).toBe('OK')
    expect(LIMITES_DO_HISTOGRAMA_HTTP_S).toContain(0.5)

    // camada-ia, tarefa 4.0: o uso do orçamento do mês, por escola, pelo maior valor entre as réplicas do worker-lote. O limiar está na expressão: `>= 0.8` e `>= 1` (o aviso da coordenação vale `>=`) e `> 1` no teto (o lote
    // só espera com o custo **acima** dele). `noDataState: OK`: escola sem orçamento ou sem aluno ativo não tem série. Nenhuma das três leva valor em reais na consulta.
    const orcamentoAos80 = regraPorUid(REGRAS_PROVISIONADAS.iaOrcamentoAos80).regra
    expect(orcamentoAos80.for).toBe('1m')
    expect(expressao(orcamentoAos80)).toBe('max by (escola_id) (ia_orcamento_uso_do_mes{job="educa/worker"}) >= 0.8')
    expect(limiar(orcamentoAos80)).toEqual({ type: 'gt', params: [0] })
    const orcamentoAos100 = regraPorUid(REGRAS_PROVISIONADAS.iaOrcamentoAos100).regra
    expect(orcamentoAos100.for).toBe('1m')
    expect(expressao(orcamentoAos100)).toBe('max by (escola_id) (ia_orcamento_uso_do_mes{job="educa/worker"}) >= 1')
    expect(limiar(orcamentoAos100)).toEqual({ type: 'gt', params: [0] })
    const orcamentoTeto = regraPorUid(REGRAS_PROVISIONADAS.iaOrcamentoTeto).regra
    expect(orcamentoTeto.for).toBe('1m')
    expect(expressao(orcamentoTeto)).toBe('max by (escola_id) (ia_orcamento_uso_do_teto{job="educa/worker"}) > 1')
    expect(limiar(orcamentoTeto)).toEqual({ type: 'gt', params: [0] })
    for (const regra of [orcamentoAos80, orcamentoAos100, orcamentoTeto]) {
      expect(regra.noDataState).toBe('OK')
      expect(expressao(regra)).not.toMatch(/usuario|execucao|aluno/)
    }
    // As duas métricas que as regras leem são as que o código exporta, com o nome que o Prometheus dá a elas; o runbook do teto cita o alerta da classificação, que ele provoca.
    expect(NOMES_NO_PROMETHEUS.usoDoOrcamentoDoMes).toEqual(['ia_orcamento_uso_do_mes'])
    expect(NOMES_NO_PROMETHEUS.usoDoTetoDoOrcamento).toEqual(['ia_orcamento_uso_do_teto'])
    const runbook = entradasDoRunbook(readFileSync(join(raizRepositorio, CAMINHO_DO_RUNBOOK), 'utf8'))
    expect(runbook.get(ancoraDoTitulo(orcamentoTeto.title))).toContain(regraPorUid(REGRAS_PROVISIONADAS.classificacaoAtrasada).regra.title)

    // "Tokens acima de 80 %": o balde cheio, que é o `PARTE_DO_BALDE_GERAL` do contratado (0,8) por 5 min, e o aviso aos 70 %, os dois pelo maior valor entre as réplicas por modelo.
    // O limiar está na expressão (`>= 0,8`, e não `> 0,8`: o uso do teto é a ocupação do balde vezes `PARTE_DO_BALDE_GERAL`, e o balde cheio, ou a reserva que ele recusa, vale exatamente 0,8 e nunca passa dele). O `0,8` é o da constante: o balde e o alerta não divergem.
    const aos80 = regraPorUid(REGRAS_PROVISIONADAS.iaTokensAcimaDe80).regra
    expect(PARTE_DO_BALDE_GERAL).toBe(0.8)
    expect(aos80.for).toBe('5m')
    expect(expressao(aos80)).toBe(`max by (provedor, modelo) (ia_tokens_uso_do_teto) >= ${PARTE_DO_BALDE_GERAL}`)
    expect(limiar(aos80)).toEqual({ type: 'gt', params: [0] })
    const aos70 = regraPorUid(REGRAS_PROVISIONADAS.iaTokensAcimaDe70).regra
    expect(aos70.for).toBe('5m')
    expect(expressao(aos70)).toBe('max by (provedor, modelo) (ia_tokens_uso_do_teto) >= 0.7')
    expect(limiar(aos70)).toEqual({ type: 'gt', params: [0] })
    // O aviso vem antes do alerta: 70 % está abaixo do balde cheio.
    expect(0.7).toBeLessThan(PARTE_DO_BALDE_GERAL)
    expect(NOMES_NO_PROMETHEUS.usoDoTetoDeTokens).toEqual(['ia_tokens_uso_do_teto'])
    // Nenhuma das três leva escola, execução, usuário nem aluno na consulta.
    for (const regra of [provedorFora, aos70, aos80]) expect(expressao(regra)).not.toMatch(/escola|usuario|execucao|aluno/)
  })

  it('reserva-e-avaliacao, tarefa 7.0: o alerta de tokens agrupa por `provedor` e `modelo`, e a reserva falsa com o mesmo modelo do principal falso (ou a reserva do mesmo provedor, com outro modelo) tem o seu alerta', () => {
    for (const uid of [REGRAS_PROVISIONADAS.iaTokensAcimaDe70, REGRAS_PROVISIONADAS.iaTokensAcimaDe80]) {
      const regra = regraPorUid(uid).regra
      // Os rótulos pelos quais a agregação agrupa: o teste os lê da regra e agrupa as séries como o Prometheus agruparia.
      const agrupaPor = /^max by \(([^)]*)\)/.exec(expressao(regra))?.[1]?.split(',').map((rotulo) => rotulo.trim()) ?? []
      expect(agrupaPor).toEqual(['provedor', 'modelo'])
      // Os dois falsos têm o mesmo modelo, e só o `provedor` os distingue; a reserva "outro modelo da Maritaca" tem o mesmo `provedor` do principal, e só o `modelo` a distingue. Cada série é a de um balde, no teto (0,8).
      const series = [
        { provedor: 'falso', modelo: 'falso-deterministico', valor: 0.8 },
        { provedor: 'falso-reserva', modelo: 'falso-deterministico', valor: 0.8 },
        { provedor: 'maritaca', modelo: 'sabia-4', valor: 0.8 },
        { provedor: 'maritaca', modelo: 'sabiazinho-4', valor: 0.8 },
      ]
      const grupos = new Map<string, number>()
      for (const serie of series) {
        const chave = agrupaPor.map((rotulo) => `${rotulo}=${String(serie[rotulo as keyof typeof serie])}`).join(',')
        grupos.set(chave, Math.max(grupos.get(chave) ?? 0, serie.valor))
      }
      expect(grupos.size, regra.title).toBe(4)
      // O texto diz de qual balde é, pelos dois rótulos que a expressão preserva.
      expect(regra.annotations?.summary, regra.title).toContain('{{ $labels.provedor }}')
      expect(regra.annotations?.summary, regra.title).toContain('{{ $labels.modelo }}')
    }
  })

  it('reserva-e-avaliacao, tarefa 4.0: com os dois provedores fora, o "Provedor de IA fora" dispara uma vez para cada `provedor`, mesmo com o mesmo modelo e perfil nos dois', () => {
    const provedorFora = regraPorUid(REGRAS_PROVISIONADAS.iaProvedorFora).regra
    // A expressão inteira, e não só o `by (...)` que se acha nela: a agregação de fora é `max by`, e uma que passe a usar `without` ou `sum by` deixa de ser a que o teste agrupa abaixo.
    expect(expressao(provedorFora)).toBe('max by (provedor, modelo, perfil) (ia_disjuntor_aberto)')
    // Os rótulos pelos quais a agregação de fora agrupa: o teste os lê da regra e agrupa as séries como o Prometheus agruparia.
    const agrupaPor = /^max by \(([^)]*)\)/.exec(expressao(provedorFora))?.[1]?.split(',').map((rotulo) => rotulo.trim()) ?? []
    // Os dois falsos têm o mesmo modelo (`falso-deterministico`) e o mesmo perfil: só o `provedor` os distingue, como a reserva e o principal da fase `reserva` da carga. Cada série é a de um `ResilientAdapter`, em 1 (aberto).
    const series = [
      { provedor: 'falso', modelo: 'falso-deterministico', perfil: 'padrao', valor: 1 },
      { provedor: 'falso-reserva', modelo: 'falso-deterministico', perfil: 'padrao', valor: 1 },
    ]
    const grupos = new Map<string, number>()
    for (const serie of series) {
      const chave = agrupaPor.map((rotulo) => `${rotulo}=${String(serie[rotulo as keyof typeof serie])}`).join(',')
      grupos.set(chave, Math.max(grupos.get(chave) ?? 0, serie.valor))
    }
    // O limiar é `> 0`: cada grupo aberto dispara o seu. Dois grupos, e não um só que esconde o provedor que caiu junto.
    expect(limiar(provedorFora)).toEqual({ type: 'gt', params: [0] })
    expect([...grupos.values()].filter((valor) => valor > 0)).toHaveLength(2)
    // O texto diz qual provedor está fora, pelo rótulo que a expressão preserva.
    expect(agrupaPor).toContain('provedor')
    expect(provedorFora.annotations?.summary).toContain('{{ $labels.provedor }}')
  })

  it('L11: a linha `sala.limite_atingido` que o limite da escola escreve traz o `escolaId` que o comando da entrada do runbook recebe', async () => {
    // O limite da sala de verdade, com o Redis fora (o seguro em memória conta) e uma instância: o teto é o mesmo.
    const medidor = new MedidorDeTeste()
    const linhas: unknown[] = []
    // O cliente fora do ar: só o `status` é lido antes de ir ao seguro.
    const foraDoAr = { status: 'end' } as Pick<Redis, 'status'> as Redis
    const janela = new WindowCounter(foraDoAr, new TextEncoder().encode('chave-de-teste-do-contador-com-32-bytes'), {
      janelaMs: JANELA_DOS_LIMITES_DA_SALA_MS,
      avisarSeguro: () => undefined,
    })
    const limites = new SalaRateLimits({ janela, instancias: 1, medidor: medidor.medidor, logger: { warn: (linha: unknown) => void linhas.push(linha) }, wait: async () => undefined })
    const escolaId = randomUUID()
    try {
      for (let vez = 0; vez < TETO_DE_CODIGOS_ERRADOS_POR_ESCOLA; vez++) await limites.codigoErrado(escolaId)
      await limites.antesDaBusca(escolaId)
      await limites.antesDaBusca(escolaId)
    } finally {
      await medidor.encerrar()
    }
    // Uma linha por escola e janela, com o evento da constante: é o que o runbook manda procurar no log.
    expect(linhas).toEqual([{ evento: EVENTO_DO_LIMITE_DA_SALA, tipo: 'escola', escolaId }])
    const [linha] = linhas as Array<{ escolaId: string }>
    // O comando aceita o campo como o log o entrega, e revoga a escola dele.
    expect(readEscolaARevogar([`--${OPCAO_DA_ESCOLA}`, linha?.escolaId ?? ''])).toBe(escolaId)

    // A entrada do runbook cita o evento, o campo e o comando com a opção que o leitor aceita, e o comando existe.
    const entrada = entradasDoRunbook(readFileSync(join(raizRepositorio, CAMINHO_DO_RUNBOOK), 'utf8')).get(ancoraDoTitulo(regraPorUid(REGRAS_DO_ENSAIO.salaCodigoErrado).regra.title)) ?? ''
    expect(entrada).toContain(`\`${EVENTO_DO_LIMITE_DA_SALA}\``)
    expect(entrada).toContain('`escolaId`')
    expect(entrada).toContain(`npm run -s ops:revogar-acessos-sala -- --${OPCAO_DA_ESCOLA} <escolaId do log>`)
    const pacote = JSON.parse(readFileSync(join(raizRepositorio, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
    expect(pacote.scripts['ops:revogar-acessos-sala']).toMatch(/build -w @educa\/api && node --env-file=\.env\.example apps\/api\/dist\/ops\/revogar-acessos-sala\.js$/)
  })

  it('o limite de 1 s do passo 3 da importação é fronteira de balde do histograma, e a lista de balde do job é a que o alerta lê', () => {
    expect(LIMITES_DO_PASSO_3_DA_IMPORTACAO_S).toContain(1)
  })

  it('o código que o ensaio tenta tem o formato do código da turma: 8 caracteres do alfabeto sem letra que confunde', () => {
    for (let vez = 0; vez < 200; vez++) expect(codigoSorteado()).toMatch(/^[2-9A-HJKMNP-Z]{8}$/)
  })

  it('o limite de 1 s do login lento é fronteira de balde do histograma de login.duracao: o p95 acima de 1 s não é interpolação', () => {
    expect(LIMITES_DO_HISTOGRAMA_HTTP_S).toContain(1)
  })

  it('o hash lento do ensaio é uma configuração que a API aceita: acima da OWASP e com a concorrência dentro das threads do compose', () => {
    const ambiente: Record<string, string | undefined> = { ...lerAmbienteExemplo(), ...HASH_LENTO_DO_ENSAIO }
    expect(Number(ambiente['LOGIN_ARGON2_ITERACOES'])).toBeGreaterThan(ITERACOES_MINIMAS_ARGON2)
    expect(Number(ambiente['LOGIN_HASH_CONCORRENCIA'])).toBeLessThanOrEqual(Number(ambiente['UV_THREADPOOL_SIZE']) - THREADS_DE_FOLGA_DO_LIBUV)
  })

  it('toda regra consulta o Prometheus da observabilidade por consulta instantânea, avalia a cada 10 s e não nasce pausada', () => {
    for (const { arquivo, grupo, regra } of regras) {
      expect(grupo.interval, arquivo).toBe('10s')
      expect(grupo.folder, arquivo).toBe('Educa.ia alertas')
      expect(regra.isPaused, arquivo).toBe(false)
      const consulta = regra.data.find((item) => item.refId === 'A')
      expect(consulta?.datasourceUid, arquivo).toBe('prometheus')
      expect(consulta?.model.instant, arquivo).toBe(true)
      const condicao = regra.data.find((item) => item.refId === regra.condition)
      expect(condicao?.model).toMatchObject({ type: 'threshold', expression: 'A' })
    }
  })

  it('sem dado é normal, e erro de avaliação aparece como erro: série que some não prende o alerta disparado', () => {
    for (const { arquivo, regra } of regras) {
      expect(regra.noDataState, arquivo).toBe('OK')
      expect(regra.execErrState, arquivo).toBe('Error')
    }
  })

  it('toda regra consulta métrica que o código exporta, com o nome do Prometheus, e nenhuma agrupa por usuário', () => {
    const conhecidas = new Set<string>(Object.values(NOMES_NO_PROMETHEUS).flat())
    for (const { arquivo, regra } of regras) {
      const usadas = metricasDa(expressao(regra))
      expect(usadas.length, arquivo).toBeGreaterThan(0)
      for (const nome of usadas) expect(conhecidas.has(nome), `${arquivo}: ${nome}`).toBe(true)
      expect(expressao(regra), arquivo).not.toMatch(/usuario/)
    }
  })

  it('o compose monta a pasta das regras no provisionamento de alertas do Grafana, só para leitura', () => {
    const compose = parse(readFileSync(join(raizRepositorio, 'infra/compose.yml'), 'utf8')) as { services: Record<string, { volumes?: string[] }> }
    expect(compose.services['observabilidade']?.volumes).toContain('./grafana/alertas:/otel-lgtm/grafana/conf/provisioning/alerting:ro')
  })

  it('`npm run ensaio:alertas` constrói o emissor de token e roda o ensaio com as variáveis de .env.example, sobrepostas pelo .env local como no compose', () => {
    const pacote = JSON.parse(readFileSync(join(raizRepositorio, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
    expect(pacote.scripts['ensaio:alertas']).toMatch(/build -w @educa\/api && node --env-file=\.env\.example --env-file-if-exists=\.env infra\/scripts\/ensaio-alertas\.ts$/)
  })
})

describe('leitura do estado das regras na API do Grafana', () => {
  it('classifica os estados do Grafana, inclusive os com motivo entre parênteses', () => {
    expect(estadoDoAlerta('Alerting')).toBe('disparado')
    expect(estadoDoAlerta('Alerting (NoData)')).toBe('disparado')
    expect(estadoDoAlerta('Pending')).toBe('pendente')
    expect(estadoDoAlerta('Normal (NoData)')).toBe('normal')
    expect(estadoDoAlerta('Normal')).toBe('normal')
    expect(estadoDoAlerta('Error')).toBe('erro')
    // Estado que o ensaio não conhece (`Recovering`, de `keep_firing_for`, ou um nome novo do Grafana) não passa por normal.
    expect(() => estadoDoAlerta('Recovering')).toThrow('estado de alerta desconhecido')
    expect(() => estadoDoAlerta('')).toThrow('estado de alerta desconhecido')
  })

  it('lê uid, `for:`, rótulos e início da pendência de cada alerta, e ignora o que não é regra do Grafana', () => {
    const corpo = {
      status: 'success',
      data: {
        groups: [
          {
            name: 'fila',
            rules: [
              {
                uid: REGRAS_DO_ENSAIO.jobInterativo,
                name: 'Job interativo esperando',
                state: 'firing',
                duration: 60,
                alerts: [
                  { labels: { escola_id: 'a', fila: 'interativa' }, state: 'Alerting', activeAt: '2026-09-13T22:07:10Z' },
                  { labels: { escola_id: 'b', fila: 'interativa' }, state: 'Normal', activeAt: '0001-01-01T00:00:00Z' },
                ],
              },
              { name: 'sem uid', state: 'inactive' },
            ],
          },
        ],
      },
    }
    const lidas = regrasDaResposta(corpo)
    expect([...lidas.keys()]).toEqual([REGRAS_DO_ENSAIO.jobInterativo])
    expect(lidas.get(REGRAS_DO_ENSAIO.jobInterativo)).toEqual({
      uid: REGRAS_DO_ENSAIO.jobInterativo,
      titulo: 'Job interativo esperando',
      estado: 'firing',
      duracaoS: 60,
      alertas: [
        { estado: 'disparado', rotulos: { escola_id: 'a', fila: 'interativa' }, desdeMs: Date.parse('2026-09-13T22:07:10Z') },
        { estado: 'normal', rotulos: { escola_id: 'b', fila: 'interativa' }, desdeMs: undefined },
      ],
    })
    expect(regrasDaResposta({ status: 'error' }).size).toBe(0)
  })
})

describe('travas do ensaio', () => {
  it('permissão: fora de AMBIENTE=local o ensaio recusa antes de tocar no compose, no banco ou na API', async () => {
    for (const AMBIENTE of ['producao', 'staging', undefined]) {
      const chamadas: string[][] = []
      const ensaio = executarEnsaioDeAlertas({
        compose: (...argumentos) => {
          chamadas.push(argumentos)
          return Promise.resolve({ codigo: 0, saida: '' })
        },
        composeCom: (_sobreposicao, ...argumentos) => {
          chamadas.push(argumentos)
          return Promise.resolve({ codigo: 0, saida: '' })
        },
        servicos: [],
        apis: ['api-1'],
        apiUrl: 'http://127.0.0.1:1',
        grafanaUrl: 'http://127.0.0.1:1',
        bancoUrl: 'postgres://ninguem@127.0.0.1:1/nada',
        ambiente: { AMBIENTE },
        criarEscolaComSessoes: () => Promise.reject(new Error('não deveria criar escola nem sessão')),
      })
      await expect(ensaio, String(AMBIENTE)).rejects.toThrow('o ensaio de alertas só roda com AMBIENTE=local')
      expect(chamadas, String(AMBIENTE)).toEqual([])
    }
  })

  it('o gatilho só é criado para id de escola em formato UUID: o id entra no texto do DDL', async () => {
    for (const escolaId of ["x'::uuid) execute function pg_sleep(); --", '', '00000000-0000-0000-0000-00000000000G']) {
      // Banco inexistente: se a checagem não recusasse antes, o erro seria de conexão, e não este.
      await expect(criarGatilhoDaFalha('postgres://ninguem@127.0.0.1:1/nada', escolaId)).rejects.toThrow('escola do ensaio precisa ser um UUID')
    }
  })

  it('a falha forçada é 500, e o 503 da guarda de sessão numa máquina ocupada não reprova o ensaio; 429, 401 e requisição sem resposta reprovam', () => {
    // O runner da esteira (run 42844286614): 500 forçado e um 503 da guarda de sessão com o Postgres lento.
    expect(statusForaDoEsperadoNaFalha({ '500': 412, '503': 2 })).toEqual([])
    expect(statusForaDoEsperadoNaFalha({ '500': 412 })).toEqual([])
    // O que o ensaio proíbe: o limite agindo no lugar do 5xx, sessão recusada, e API sem resposta.
    expect(statusForaDoEsperadoNaFalha({ '500': 412, '429': 1 })).toEqual(['429'])
    expect(statusForaDoEsperadoNaFalha({ '500': 412, '503': 2, '401': 1 })).toEqual(['401'])
    expect(statusForaDoEsperadoNaFalha({ '500': 412, sem_resposta: 1 })).toEqual(['sem_resposta'])
    // O desvio mais grave: o gatilho não agiu e o job foi aceito na escola da falha.
    expect(statusForaDoEsperadoNaFalha({ '500': 412, '202': 1 })).toEqual(['202'])
  })
})
