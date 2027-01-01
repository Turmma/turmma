import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { raizRepositorio } from './executar.ts'

// As dependências que o knip achou faltando (X5, 24.0; RF13): cada uma declarada no pacote que a usa, na versão do
// `package-lock.json` e sem faixa, e o knip como `devDependency` da raiz, exato. A lista de quem falta saiu do knip e não
// da leitura à mão: além das nove do plano, a raiz também precisava de `drizzle-orm` e `zod` (os testes de `tools/guardas/`).

interface PacoteJson {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

interface Lock {
  packages: Record<string, PacoteJson & { version?: string; dev?: boolean }>
}

const ler = <T>(caminho: string): T => JSON.parse(readFileSync(join(raizRepositorio, caminho), 'utf8')) as T

const LOCK = ler<Lock>('package-lock.json')
const EXATA = /^\d+\.\d+\.\d+$/

const DA_RAIZ = ['pg', 'ioredis', '@node-rs/argon2', 'otpauth', 'bullmq', 'socket.io-client', '@opentelemetry/sdk-metrics', 'drizzle-orm', 'zod']

const DECLARADAS: [pacote: string, caminho: string, dependencia: string][] = [
  ...DA_RAIZ.map((dependencia): [string, string, string] => ['raiz', 'package.json', dependencia]),
  ['apps/realtime', 'apps/realtime/package.json', 'jose'],
  ['apps/worker', 'apps/worker/package.json', 'drizzle-orm'],
]

describe('dependências declaradas onde são usadas', () => {
  it.each(DECLARADAS)('%s: %s declara %s como devDependency, na versão do lock, sem faixa', (pacote, caminho, dependencia) => {
    const declarada = ler<PacoteJson>(caminho).devDependencies?.[dependencia]
    expect(declarada, `${caminho} não declara ${dependencia} como devDependency, em versão exata: todas só aparecem em test/, tools/, e2e/ ou infra/, e o que vai à imagem (npm ci --omit=dev) não as leva; se alguma passou a ser importada em src/, a declaração é dependency`).toMatch(EXATA)
    expect(declarada).toBe(LOCK.packages[`node_modules/${dependencia}`]?.version)
    // O lock repete a declaração do pacote: sem isso o `npm ci` recusa o lock.
    const entradaDoLock = LOCK.packages[pacote === 'raiz' ? '' : pacote]
    expect(entradaDoLock?.devDependencies?.[dependencia]).toBe(declarada)
  })

  it('o knip é devDependency da raiz e exato em 6.42.1', () => {
    expect(ler<PacoteJson>('package.json').devDependencies?.['knip']).toBe('6.42.1')
    expect(LOCK.packages['']?.devDependencies?.['knip']).toBe('6.42.1')
    expect(LOCK.packages['node_modules/knip']?.version).toBe('6.42.1')
    expect(ler<PacoteJson>('package.json').dependencies?.['knip']).toBeUndefined()
  })

  it.each(['apps/worker/package.json', 'apps/despachante/package.json'])('%s não declara o pino, que ninguém ali importa', (caminho) => {
    const pacote = ler<PacoteJson>(caminho)
    expect({ ...pacote.dependencies, ...pacote.devDependencies }['pino']).toBeUndefined()
    expect(LOCK.packages[caminho.replace('/package.json', '')]?.dependencies?.['pino']).toBeUndefined()
  })
})

// O alerta high GHSA-v775-f652-7rv6 (DoS por erro de upgrade não tratado) está em `engine.io` < 6.6.12, que o `socket.io` do modo
// sala traz sem declarar: só o lock o fixa. A guarda da esteira é o `npm audit` (etapa-de-guarda), que precisa da rede; os casos daqui
// provam no lock, sem rede, que a versão corrigida não volta para a vulnerável (esteira 46624655195).
const VERSAO_CORRIGIDA_DO_ENGINE_IO = '6.6.12'

/** Compara `maior.menor.correcao`, número a número; vale para versão exata, sem sufixo de pré-lançamento. */
function versaoNoMinimo(versao: string, minimo: string): boolean {
  const [a = 0, b = 0, c = 0] = versao.split('.').map(Number)
  const [x = 0, y = 0, z = 0] = minimo.split('.').map(Number)
  if (a !== x) return a > x
  if (b !== y) return b > y
  return c >= z
}

describe('engine.io do modo sala, fora do alerta GHSA-v775-f652-7rv6', () => {
  it.each([
    ['6.6.11', false],
    ['6.6.12', true],
    ['6.5.99', false],
    ['6.7.0', true],
    ['7.0.0', true],
  ])('a comparação de versão: %s no mínimo de 6.6.12 é %s', (versao, esperado) => {
    expect(versaoNoMinimo(versao, VERSAO_CORRIGIDA_DO_ENGINE_IO)).toBe(esperado)
  })
})

// O `ws` chega sem declaração pelo `engine.io` e pelo `socket.io-adapter` do modo sala, que o pedem em `^8.23.0`, e pelo `engine.io-client` do
// `socket.io-client` dos testes: só o lock fixa a versão. Os alertas high acumulados vão até o 8.23.3 (memória esgotada e bloqueio do laço de
// eventos na leitura do frame; entre eles GHSA-8862-65x6-997w e GHSA-25qv-j4h4-x525, os de faixa mais alta), e o 8.23.4 é a primeira versão fora
// de todos. A cópia de desenvolvimento conta: a imagem `web` roda `npm ci` sem `--omit=dev` e a leva.
const VERSAO_CORRIGIDA_DO_WS = '8.23.4'

describe('ws, fora dos alertas high até o 8.23.3', () => {
  it.each([
    ['8.22.99', false],
    ['8.23.3', false],
    ['8.23.4', true],
    ['8.24.0', true],
  ])('a comparação de versão: %s no mínimo de 8.23.4 é %s', (versao, esperado) => {
    expect(versaoNoMinimo(versao, VERSAO_CORRIGIDA_DO_WS)).toBe(esperado)
  })
})

/** Toda cópia do pacote no lock: a do topo e a aninhada em outro pacote, de produção ou de desenvolvimento. */
const copiasNoLock = (nome: string, pacotes: Lock['packages'] = LOCK.packages) =>
  Object.entries(pacotes).filter(([chave]) => chave === `node_modules/${nome}` || chave.endsWith(`/node_modules/${nome}`))

// A guarda da esteira audita só produção (`--omit=dev`). Abaixo do `ws` estão os pacotes de desenvolvimento que o `npm audit` inteiro acusou de
// crítico ou high: o `vite` vai à imagem `web` (e o servidor de desenvolvimento dele, exposto na rede, deixa executar código), e os outros rodam
// na máquina e na esteira. O mínimo é a primeira versão fora de todos os alertas de cada um. Alerta novo não aparece aqui: o caso só impede a volta.
const FORA_DOS_ALERTAS: [pacote: string, minimo: string, alerta: string][] = [
  ['engine.io', VERSAO_CORRIGIDA_DO_ENGINE_IO, 'GHSA-v775-f652-7rv6'],
  ['ws', VERSAO_CORRIGIDA_DO_WS, 'GHSA-8862-65x6-997w'],
  ['vite', '8.3.7', 'GHSA-p4f5-76q4-ffq7'],
  ['cross-spawn', '7.1.1', 'GHSA-w3gc-668g-rf8f'],
  ['undici', '8.12.2', 'GHSA-xjj6-f33q-929c'],
  ['parse5', '8.1.1', 'GHSA-wp8c-jm64-5g84'],
]

describe('o lock, fora dos alertas', () => {
  it('olha a cópia do topo e a aninhada, também a de desenvolvimento, e não o pacote de nome parecido', () => {
    const pacotes = { 'node_modules/ws': {}, 'node_modules/engine.io/node_modules/ws': { dev: true }, 'node_modules/xws': {}, 'node_modules/ws-extra': {} }
    expect(copiasNoLock('ws', pacotes).map(([chave]) => chave)).toEqual(['node_modules/ws', 'node_modules/engine.io/node_modules/ws'])
  })

  it.each(FORA_DOS_ALERTAS)('o lock fixa todo %s em %s ou mais (%s)', (nome, minimo, alerta) => {
    const copias = copiasNoLock(nome)
    expect(copias.length, `o lock não traz o ${nome}`).toBeGreaterThan(0)
    for (const [chave, pacote] of copias) {
      const versao = pacote.version ?? ''
      expect(versao, `${chave} sem versão exata no lock`).toMatch(EXATA)
      expect(versaoNoMinimo(versao, minimo), `${chave} ${versao} no lock: o alerta ${alerta} vale abaixo de ${minimo}`).toBe(true)
    }
  })
})
