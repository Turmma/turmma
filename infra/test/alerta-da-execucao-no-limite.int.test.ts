import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { parse, stringify } from 'yaml'
import { lerAmbienteDeTeste, valorObrigatorio } from '../../tools/ci/compose.ts'
import { raizRepositorio } from '../../tools/ci/executar.ts'
import { composeAssincronoOuFalha, recriarDoZero } from '../../tools/testes/compose.ts'
import { alertaCom, lerRegrasNoGrafana, REGRAS_PROVISIONADAS, type EstadoDoAlerta } from '../scripts/ensaio-alertas.ts'

// O alerta "Execução de IA cortada no limite da tarefa" (agentes, tarefa 10.0; RF7) contra a observabilidade do compose de teste, em duas provas:
// - o disparo, no Grafana com a regra provisionada, com séries que entram pelo mesmo OTLP das aplicações: a escola com um corte dispara, e a série em zero e a escola sem série, não;
// - a volta ao normal, no `promtool` da própria imagem, com a expressão lida do arquivo da regra: esperar os 15 min da janela no Grafana não caberia na suíte.
const ambiente = lerAmbienteDeTeste()
const GRAFANA = `http://127.0.0.1:${valorObrigatorio(ambiente, 'GRAFANA_PORTA_HOST')}`
const UID = REGRAS_PROVISIONADAS.iaExecucaoNoLimite
const METRICA = 'ia_execucao_no_limite_total'

const comCorte = randomUUID()
const emZero = randomUUID()
const semSerie = randomUUID()

/** Um ponto do contador, como o `worker-ia` o exporta (soma cumulativa e monotônica), por OTLP/HTTP, de dentro do contêiner: o coletor não publica porta na máquina. */
async function exportar(pontos: ReadonlyArray<{ escolaId: string; tarefa: string; valor: number }>): Promise<void> {
  const agora = BigInt(Date.now()) * 1_000_000n
  const texto = (chave: string, valor: string) => ({ key: chave, value: { stringValue: valor } })
  const corpo = {
    resourceMetrics: [
      {
        resource: { attributes: [texto('service.namespace', 'educa'), texto('service.name', 'worker'), texto('service.instance.id', 'ensaio-do-limite')] },
        scopeMetrics: [
          {
            scope: { name: 'ensaio' },
            metrics: [
              {
                name: 'ia.execucao.no_limite',
                sum: {
                  aggregationTemporality: 2,
                  isMonotonic: true,
                  dataPoints: pontos.map(({ escolaId, tarefa, valor }) => ({
                    asInt: String(valor),
                    startTimeUnixNano: String(agora - 60_000_000_000n),
                    timeUnixNano: String(agora),
                    attributes: [texto('escola_id', escolaId), texto('tarefa', tarefa)],
                  })),
                },
              },
            ],
          },
        ],
      },
    ],
  }
  await composeAssincronoOuFalha('exec', '-T', 'observabilidade', 'curl', '--fail', '--silent', '--show-error', '-H', 'Content-Type: application/json', '-d', JSON.stringify(corpo), 'http://localhost:4318/v1/metrics')
}

const alertaDe = async (escolaId: string) => alertaCom((await lerRegrasNoGrafana(GRAFANA)).get(UID), { escola_id: escolaId })
const estadoDe = async (escolaId: string): Promise<EstadoDoAlerta> => (await alertaDe(escolaId))?.estado ?? 'normal'

/** O instante da última avaliação da regra, como o Grafana o diz; `undefined` antes da primeira. */
async function ultimaAvaliacao(): Promise<string | undefined> {
  const resposta = await fetch(`${GRAFANA}/api/prometheus/grafana/api/v1/rules`, { signal: AbortSignal.timeout(5_000) })
  const corpo = (await resposta.json()) as { data: { groups: Array<{ rules: Array<{ uid?: string; lastEvaluation?: string }> }> } }
  const instante = corpo.data.groups.flatMap((grupo) => grupo.rules).find((regra) => regra.uid === UID)?.lastEvaluation
  return instante === undefined || instante.startsWith('0001-') ? undefined : instante
}

/** A expressão da consulta `A` da regra provisionada: o `promtool` roda a mesma que o Grafana. */
async function expressaoDaRegra(): Promise<string> {
  const arquivo = await readFile(join(raizRepositorio, 'infra/grafana/alertas/ia-execucao-no-limite.yaml'), 'utf8')
  const { groups } = parse(arquivo) as { groups: Array<{ rules: Array<{ data: Array<{ refId: string; model: { expr?: string } }> }> }> }
  const expressao = groups[0]?.rules[0]?.data.find((consulta) => consulta.refId === 'A')?.model.expr
  if (expressao === undefined) throw new Error('a regra não tem a consulta A')
  return expressao
}

describe('alerta de execução de IA cortada no limite, na observabilidade local', () => {
  let pasta = ''

  beforeAll(async () => {
    pasta = await mkdtemp(join(tmpdir(), 'alerta-no-limite-'))
    // Contêiner novo: sem série nem estado de alerta de outra execução.
    await recriarDoZero('observabilidade')
  }, 600_000)

  afterAll(async () => {
    if (pasta !== '') await rm(pasta, { recursive: true, force: true })
    await composeAssincronoOuFalha('stop', 'observabilidade')
  }, 180_000)

  it('um corte dispara o alerta na escola e na tarefa dele; a série em zero e a escola sem corte ficam normais', async () => {
    expect((await lerRegrasNoGrafana(GRAFANA)).get(UID)?.titulo).toBe('Execução de IA cortada no limite da tarefa')
    await exportar([
      { escolaId: comCorte, tarefa: 'turno_do_tutor', valor: 1 },
      { escolaId: emZero, tarefa: 'turno_do_tutor', valor: 0 },
    ])
    const dasQueNaoDisparam: EstadoDoAlerta[] = []
    await expect
      .poll(
        async () => {
          dasQueNaoDisparam.push(await estadoDe(emZero), await estadoDe(semSerie))
          return estadoDe(comCorte)
        },
        { timeout: 180_000, interval: 2_000 },
      )
      .toBe('disparado')
    // Mais duas avaliações da regra depois do disparo, contadas pelo Grafana (e não por relógio), para um alerta atrasado das outras aparecer.
    const avaliacoes = new Set<string>()
    await expect
      .poll(
        async () => {
          const instante = await ultimaAvaliacao()
          if (instante !== undefined) avaliacoes.add(instante)
          dasQueNaoDisparam.push(await estadoDe(emZero), await estadoDe(semSerie))
          return avaliacoes.size
        },
        { timeout: 120_000, interval: 2_000 },
      )
      .toBeGreaterThanOrEqual(3)
    expect(dasQueNaoDisparam.filter((estado) => estado !== 'normal')).toEqual([])
    expect((await alertaDe(comCorte))?.rotulos).toMatchObject({ escola_id: comCorte, tarefa: 'turno_do_tutor' })
  }, 300_000)

  it('volta ao normal 15 min depois do último corte, dispara de novo no corte seguinte e vê o corte que nasce com a série ou depois de o contador zerar', async () => {
    const serie = (escola: string) => `${METRICA}{escola_id="${escola}", tarefa="turno_do_tutor"}`
    const disparados = (...escolas: string[]) => escolas.map((escola) => ({ exp_labels: { escola_id: escola, tarefa: 'turno_do_tutor' } }))
    const aos = (minuto: number, ...escolas: string[]) => ({ eval_time: `${String(minuto)}m`, alertname: 'Corte', exp_alerts: disparados(...escolas) })
    await writeFile(join(pasta, 'regras.yml'), stringify({ groups: [{ name: 'corte', interval: '1m', rules: [{ alert: 'Corte', expr: `(${await expressaoDaRegra()}) > 0` }] }] }))
    await writeFile(
      join(pasta, 'teste.yml'),
      stringify({
        rule_files: ['regras.yml'],
        evaluation_interval: '1m',
        tests: [
          {
            interval: '1m',
            input_series: [
              // Nasce no minuto 3, já em 1: o primeiro corte daquela escola e tarefa.
              { series: serie('nasce'), values: '_x3 1+0x60' },
              // Existe desde o começo e soma 1 no minuto 31.
              { series: serie('soma'), values: '1+0x30 2+0x40' },
              // O processo zera no minuto 21 e já volta com um corte.
              { series: serie('zera'), values: '3+0x20 1+0x50' },
              { series: serie('em-zero'), values: '0+0x70' },
            ],
            alert_rule_test: [aos(4, 'nasce', 'soma', 'zera'), aos(17, 'nasce'), aos(20), aos(22, 'zera'), aos(40, 'soma'), aos(48)],
          },
        ],
      }),
    )
    for (const arquivo of ['regras.yml', 'teste.yml']) await composeAssincronoOuFalha('cp', join(pasta, arquivo), `observabilidade:/tmp/${arquivo}`)
    const saida = await composeAssincronoOuFalha('exec', '-T', 'observabilidade', '/otel-lgtm/prometheus/promtool', 'test', 'rules', '/tmp/teste.yml')
    expect(saida).toContain('SUCCESS')
  }, 180_000)
})
