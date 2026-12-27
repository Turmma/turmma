// As mutações da tarefa, conferidas por máquina (D79, proposta M1 da retrospectiva do F3).
//
// A maior causa de reprovação do F3 (17 em 14 tarefas, grupo A) foi regra ou cláusula sem teste que falhe sem ela, e
// em cinco delas a seção "Mutações" afirmava um vermelho que não acontecia. Três rodadas de texto ("rode a mutação",
// "termo a termo", "confira antes da primeira rodada") não mexeram no número. Aqui a seção vira entrada do portão da
// tarefa: cada bloco diz o arquivo, o trecho, o que entra no lugar e o teste; o portão aplica, roda o teste, exige
// vermelho e restaura. O carimbo guarda a impressão dos blocos, e o commit é bloqueado se eles mudaram depois.
//
// O bloco, no documento da tarefa ou da correção:
//
//   ```mutacao
//   arquivo: apps/api/src/privacidade/titulares.repository.ts
//   teste: apps/api/test/pedido-titular.int.test.ts › a coordenação de outra escola não acha o pedido
//     .where(and(
//   -   eq(pedidos.escolaId, escolaId),
//       eq(pedidos.id, id),
//   ```
//
// Depois das duas linhas de cabeçalho vem um pedaço de diff: linha que começa com `-` sai, com `+` entra, e com espaço
// é contexto, que fica e serve para o trecho existir uma vez só no arquivo. O espaço do começo e do fim de cada linha
// não conta. Em `teste:`, o nome do caso depois de ` › ` é opcional: sem ele roda o arquivo inteiro.
//
// O vermelho que vale é o de um caso que rodou e falhou. Mutação que deixa o arquivo com erro de sintaxe, ou o módulo sem
// carregar, derruba o teste sem que caso nenhum rode, e o código de saída é o mesmo: a corrida lê o relatório do Vitest ou do
// Playwright e recusa essa mutação com o motivo (M2 da retrospectiva da X7). O caso que roda e lança também conta: é um caso
// que caiu.
//
// "Nenhum caso falhou" inclui mais que sintaxe: o `beforeAll` que lança (o Vitest pode deixar `numFailedTests` em 0, com os casos
// pulados) e o ambiente que não subiu antes de o teste rodar (o compose do `tools/ci/e2e.ts`, sem relatório) caem como erro de carga
// também. O portão fica vermelho, o que está certo, e o motivo diz isso; a mutação de produção que só quebra o preparo de um teste
// de integração precisa de um trecho que ainda deixe um caso rodar e falhar.
//
// Uma linha de cabeçalho, `falha: <trecho da linha do expect>`, é opcional e diz qual asserção tem de cair (X8, M1 da retrospectiva):
//
//   falha: not.toContain('insertAuditoria')
//
// A corrida lê no relatório (a pilha do Vitest, `errors[].location` do Playwright) a primeira linha do arquivo de teste em que o caso
// caiu, lê essa linha no arquivo e recusa o bloco com "vermelho em outra asserção" se o trecho não está nela: o caso com um `expect`
// positivo antes da negativa fica vermelho na positiva, e esse vermelho não prova a cláusula. O trecho que não existe no arquivo de
// teste é recusado antes de qualquer corrida. Sem a linha, nada muda: vale o vermelho de qualquer caso.
//
// Outra linha de cabeçalho, `projeto: celular`, é opcional e só vale para teste de e2e: diz em que projeto do
// Playwright o caso roda. Sem ela é o `chromebook`. A cláusula que só existe no celular (o ramo de toque, o menu de baixo)
// não é alcançada no computador, e o teste ficaria verde sem ela; o bloco diz onde ela se prova.
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface Mutacao {
  arquivo: string
  teste: string
  /** O nome do caso, ou um pedaço dele. `null`: o arquivo de teste inteiro. */
  caso: string | null
  /** O projeto do Playwright onde o caso de e2e roda. Ausente: `chromebook`. Só o bloco que declara a linha o tem. */
  projeto?: ProjetoDoE2e
  /** O trecho da linha do `expect` que tem de cair no arquivo de teste. Ausente: vale o vermelho de qualquer caso. */
  falha?: string
  /** O que tem de estar no arquivo hoje: contexto e linhas que saem, na ordem. */
  antes: string[]
  /** O que fica no lugar: contexto e linhas que entram, na ordem. */
  depois: string[]
}

export interface Leitura {
  mutacoes: Mutacao[]
  /** Bloco que não deu para ler: o portão recusa antes de rodar qualquer coisa. */
  erros: string[]
}

/** Os projetos de `playwright.config.ts`. O primeiro é o que vale quando o bloco não diz. */
export const PROJETOS_DO_E2E = ['chromebook', 'celular'] as const
export type ProjetoDoE2e = (typeof PROJETOS_DO_E2E)[number]

const BLOCO = /^```mutacao[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gm

/** Lê os blocos `mutacao` de um documento. Bloco malformado vira erro com o número dele, e não some. */
export function lerMutacoes(documento: string): Leitura {
  const mutacoes: Mutacao[] = []
  const erros: string[] = []
  let numero = 0
  for (const bloco of documento.matchAll(BLOCO)) {
    numero += 1
    const linhas = (bloco[1] ?? '').split(/\r?\n/)
    let arquivo: string | null = null
    let teste: string | null = null
    let projeto: string | null = null
    let falha: string | null = null
    const antes: string[] = []
    const depois: string[] = []
    let saiAlguma = false
    let erro: string | null = null
    for (const linha of linhas) {
      if (linha.trim() === '') continue
      const cabecalho = /^(arquivo|teste|projeto|falha):\s*(.+?)\s*$/.exec(linha)
      if (cabecalho && antes.length === 0 && depois.length === 0) {
        if (cabecalho[1] === 'arquivo') arquivo = cabecalho[2] ?? null
        else if (cabecalho[1] === 'teste') teste = cabecalho[2] ?? null
        else if (cabecalho[1] === 'falha') falha = cabecalho[2] ?? null
        else projeto = cabecalho[2] ?? null
        continue
      }
      const marca = linha[0]
      const texto = linha.slice(1).trim()
      if (marca === '-') {
        antes.push(texto)
        saiAlguma = true
      } else if (marca === '+') depois.push(texto)
      else if (marca === ' ') {
        antes.push(texto)
        depois.push(texto)
      } else {
        erro = `linha "${linha}" não começa com "-", "+" nem espaço`
        break
      }
    }
    if (!erro && !arquivo) erro = 'falta a linha "arquivo:"'
    if (!erro && !teste) erro = 'falta a linha "teste:"'
    if (!erro && !saiAlguma) erro = 'nenhuma linha começa com "-": a mutação precisa tirar ou trocar um trecho que existe'
    if (!erro && antes.join('\n') === depois.join('\n')) erro = 'o que entra é igual ao que sai'
    if (!erro && projeto !== null) {
      if (!PROJETOS_DO_E2E.some((nome) => nome === projeto)) erro = `projeto "${projeto}" não existe (${PROJETOS_DO_E2E.join(' ou ')})`
      else if (tipoDoTeste((teste ?? '').split(' › ')[0]?.trim() ?? '') !== 'e2e') erro = '"projeto:" só vale para teste de e2e'
    }
    if (erro || !arquivo || !teste) {
      erros.push(`mutação ${String(numero)}: ${erro ?? 'bloco incompleto'}`)
      continue
    }
    const [caminhoDoTeste = '', ...caso] = teste.split(' › ')
    const doBloco = PROJETOS_DO_E2E.find((nome) => nome === projeto)
    mutacoes.push({
      arquivo,
      teste: caminhoDoTeste.trim(),
      caso: caso.length > 0 ? caso.join(' › ').trim() : null,
      ...(doBloco ? { projeto: doBloco } : {}),
      ...(falha ? { falha } : {}),
      antes,
      depois,
    })
  }
  return { mutacoes, erros }
}

/**
 * A impressão dos blocos, que o carimbo guarda. Sai do que o portão conferiu, e não do texto da seção: reescrever a
 * frase em volta não invalida nada, e mudar um trecho, um teste ou acrescentar um bloco invalida.
 */
export function impressaoDasMutacoes(mutacoes: readonly Mutacao[]): string {
  return createHash('sha256').update(JSON.stringify(mutacoes)).digest('hex').slice(0, 16)
}

function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Aplica a mutação ao conteúdo do arquivo. O trecho tem de existir **uma** vez: zero é linha velha (o código mudou
 * depois de ela ser escrita, que foi o defeito da 15.0 do F3), e duas ou mais é trecho que não diz qual cláusula sai.
 */
export function aplicarMutacao(conteudo: string, mutacao: Mutacao): { mutado: string } | { recusa: string } {
  const trecho = new RegExp(mutacao.antes.map(escapar).join('[ \\t]*\\r?\\n[ \\t]*'), 'g')
  const achados = [...conteudo.matchAll(trecho)]
  if (achados.length === 0) return { recusa: `o trecho não está em ${mutacao.arquivo}: o código mudou depois de a mutação ser escrita` }
  if (achados.length > 1) {
    return { recusa: `o trecho aparece ${String(achados.length)} vezes em ${mutacao.arquivo}: acrescente linhas de contexto (começadas por espaço) até sobrar uma` }
  }
  const achado = achados[0]
  if (!achado) return { recusa: 'trecho não localizado' }
  const inicio = achado.index
  // O recuo da primeira linha do trecho vale para as que entram: o arquivo mutado continua legível se o teste falhar.
  const recuo = /[ \t]*$/.exec(conteudo.slice(0, inicio).split('\n').at(-1) ?? '')?.[0] ?? ''
  const novo = mutacao.depois.join(`\n${recuo}`)
  return { mutado: conteudo.slice(0, inicio) + novo + conteudo.slice(inicio + achado[0].length) }
}

export type TipoDeTeste = 'unidade' | 'integracao' | 'infra' | 'processo' | 'e2e'

export function tipoDoTeste(teste: string): TipoDeTeste | null {
  if (/^e2e\/.*\.spec\.ts$/.test(teste)) return 'e2e'
  if (/^infra\/.*\.int\.test\.ts$/.test(teste)) return 'infra'
  // O teste do git hook roda contra um git de verdade e não sobe o compose: projeto próprio (`vitest.config.ts`).
  if (/^tools\/processo\/.*\.int\.test\.ts$/.test(teste)) return 'processo'
  if (/\.int\.test\.ts$/.test(teste)) return 'integracao'
  if (/\.test\.tsx?$/.test(teste)) return 'unidade'
  return null
}

/** O que serve a web e as APIs ao e2e são imagens construídas: mutar o fonte sem reconstruir não muda o que o teste vê. */
export function pedeReconstrucao(mutacao: Mutacao): boolean {
  return tipoDoTeste(mutacao.teste) === 'e2e' && /^(apps|packages)\//.test(mutacao.arquivo)
}

/**
 * O comando que roda o teste de uma mutação. No e2e, um projeto só, o que o bloco declara (`chromebook` sem a linha): a
 * mutação prova a regra, não o perfil de máquina, mas a regra que só vale no celular só cai lá.
 */
export function comandoDoTeste(mutacao: Mutacao): string[] | null {
  const tipo = tipoDoTeste(mutacao.teste)
  if (tipo === null) return null
  if (tipo === 'e2e') {
    const filtro = [...(mutacao.caso ? [`--grep=${mutacao.caso}`] : []), `--project=${mutacao.projeto ?? PROJETOS_DO_E2E[0]}`]
    return pedeReconstrucao(mutacao)
      ? ['node', 'tools/ci/e2e.ts', '--manter-ambiente', mutacao.teste, ...filtro]
      : ['npx', 'playwright', 'test', mutacao.teste, ...filtro]
  }
  return ['npx', 'vitest', 'run', '--project', tipo, mutacao.teste, ...(mutacao.caso ? ['-t', mutacao.caso] : [])]
}

export interface Resultado {
  mutacao: Mutacao
  /** `vermelho` é o único que passa: o teste caiu com a cláusula fora. `recusada` inclui o teste que passou do prazo. */
  veredito: 'vermelho' | 'verde' | 'recusada'
  motivo?: string
}

/** O teto de uma corrida, da limpa e da mutada: acima disso o teste trava, e não demora (RF4, M3 da X5). */
export const TETO_DA_CORRIDA_MS = 10 * 60_000
/** O piso do prazo da mutada: a limpa de 1 s não faz de 3 s o prazo de um teste que sobe o compose. */
export const PISO_DO_PRAZO_MS = 60_000
/** Do SIGTERM ao SIGKILL no grupo do teste que passou do prazo. */
export const ESPERA_ATE_SIGKILL_MS = 5_000
/** O `testTimeout` do Vitest quando o projeto não declara (`vitest.config.ts`). */
const TESTTIMEOUT_PADRAO_DO_VITEST_MS = 5_000
/** O `timeout` do Playwright quando o caso não declara (`playwright.config.ts`); `test.slow()` triplica. */
const TIMEOUT_PADRAO_DO_E2E_MS = 30_000

/**
 * O que a corrida devolve: `true` passou, `false` caiu porque um caso falhou, `'estourou'` foi morta no prazo e `'carga'` caiu
 * sem caso nenhum falhar (erro de sintaxe, módulo que não carrega, nenhum caso rodou). O relógio de quem chama também decide
 * (um `rodar` que não sabe medir só devolve `false`), e a corrida que levou mais que o prazo conta como estourada. `{ outra }`: um caso
 * falhou, mas não na linha que `falha` pedia (só com o quarto argumento); `outra` diz a linha que caiu.
 */
export type Rodar = (comando: string[], prazoMs?: number, restaurar?: Restauracao, falha?: FalhaEsperada) => boolean | 'estourou' | 'carga' | { outra: string }

/**
 * A asserção que o bloco diz que tem de cair (`falha:`): o arquivo de teste, como o bloco o escreveu, e o trecho da linha do `expect`.
 * Com ela, a corrida devolve `{ outra }` (o motivo, com a linha que caiu) quando o caso vermelho caiu em outro lugar.
 */
export interface FalhaEsperada {
  teste: string
  trecho: string
}

/**
 * O arquivo que a mutada alterou e o que ele era: o supervisor o devolve quando o grupo do teste acaba, por qualquer caminho.
 * O `finally` de `conferirMutacoes` não alcança o portão morto por Ctrl-C (o Node morre no sinal sem rodá-lo, preso no `spawnSync`),
 * e o supervisor, que recebe o mesmo sinal do terminal, é quem fica de pé.
 */
export interface Restauracao {
  arquivo: string
  original: string
}

export interface OpcoesDaConferencia {
  /** O relógio, em ms. Injetado, a corrida de 61 s não espera 61 s. */
  agora?: () => number
  /** O prazo da mutada, dado o que a limpa levou e o `testTimeout` da mutação. Injetado, o teste de processo usa 2 s. */
  prazoDaMutada?: (limpaMs: number, testTimeoutMs: number) => number
  /** O `testTimeout` de uma mutação. Sem ele, lê o do caso no arquivo de teste e o do projeto na configuração. */
  testTimeoutMs?: (mutacao: Mutacao) => number
}

/**
 * O prazo da mutada: o maior entre 3 × a corrida limpa, o `testTimeout` (o do caso, ou o do projeto) e 60 s, e nunca
 * mais que 10 min. Teste que cai com a cláusula fora cai antes do que o limpo leva; o que passa disso travou.
 */
export function prazoDaMutada(limpaMs: number, testTimeoutMs: number): number {
  return Math.min(TETO_DA_CORRIDA_MS, Math.max(3 * limpaMs, testTimeoutMs, PISO_DO_PRAZO_MS))
}

function numero(texto: string): number {
  return Number(texto.replaceAll('_', ''))
}

/** O `testTimeout` que o projeto declara em `vitest.config.ts`, ou o padrão do Vitest. No e2e (ou sem teste), o `timeout` do Playwright. */
export function testTimeoutDoProjeto(configuracao: string, tipo: TipoDeTeste | null): number {
  if (tipo === null || tipo === 'e2e') return TIMEOUT_PADRAO_DO_E2E_MS
  // `unidade` não declara: a integração e a infra repartem o mesmo objeto, que declara, e o `processo` declara o mesmo valor.
  if (tipo === 'unidade') return TESTTIMEOUT_PADRAO_DO_VITEST_MS
  const [declarado] = [...configuracao.matchAll(/\btestTimeout:\s*([\d_]+)/g)].map((achado) => numero(achado[1] ?? '0'))
  return declarado ?? TESTTIMEOUT_PADRAO_DO_VITEST_MS
}

/**
 * O prazo que o caso citado declara no próprio arquivo de teste: `it('nome', async () => { … }, 120_000)`,
 * `{ timeout: 120_000 }`, `test.setTimeout(120_000)` ou `test.slow()` (3 × o padrão do e2e). O trecho do caso vai do nome dele
 * até o próximo `it('`/`test('`/`describe('` que começa a linha (com o nome do caso, e não `test.setTimeout(`). `null`: o caso não declara, ou a mutação roda o arquivo todo.
 */
export function testTimeoutDoCaso(fonteDoTeste: string, caso: string | null): number | null {
  const trecho = caso === null ? undefined : trechoDoCaso(fonteDoTeste, caso)
  if (trecho === undefined) return null
  const setTimeout = /\btest\.setTimeout\(\s*([\d_]+)\s*\)/.exec(trecho)
  if (setTimeout) return numero(setTimeout[1] ?? '0')
  if (/\btest\.slow\(\s*\)/.test(trecho)) return 3 * TIMEOUT_PADRAO_DO_E2E_MS
  const declarado = /\btimeout:\s*([\d_]+)/.exec(trecho) ?? /\}\s*,\s*([\d_]+)\s*\)\s*;?\s*$/.exec(trecho.trimEnd())
  return declarado ? numero(declarado[1] ?? '0') : null
}

/** O próximo caso que começa a linha, com o nome entre aspas: o `test.setTimeout(` de dentro de um caso não conta. */
const PROXIMO_CASO = /\n[ \t]*(?:it|test|describe)(?:\.\w+)*\(\s*['"`]/

/** Do nome do caso até o próximo; `undefined` se o nome não está no arquivo. */
function trechoDoCaso(fonteDoTeste: string, caso: string): string | undefined {
  return fonteDoTeste.split(caso)[1]?.split(PROXIMO_CASO)[0]
}

/** O `testTimeout` de uma mutação: o do caso, quando ele declara, e senão o do projeto. */
export function testTimeoutDaMutacao(raiz: string, mutacao: Mutacao): number {
  const doCaso = testTimeoutDoCaso(readFileSync(join(raiz, mutacao.teste), 'utf8'), mutacao.caso)
  if (doCaso !== null) return doCaso
  const configuracao = join(raiz, 'vitest.config.ts')
  return testTimeoutDoProjeto(existsSync(configuracao) ? readFileSync(configuracao, 'utf8') : '', tipoDoTeste(mutacao.teste))
}

function segundos(ms: number): string {
  return `${String(Math.round(ms / 100) / 10)} s`
}

const TETO_EM_TEXTO = `${String(TETO_DA_CORRIDA_MS / 60_000)} min`

/** O motivo da recusa da mutação que a corrida mutada não provou, ou `null` se ela caiu na linha certa ou ficou verde (o chamador distingue). */
function motivoDaMutadaRecusada(
  corrida: ReturnType<Rodar>,
  { mutadaMs, prazo, limpaMs, testTimeout, falha }: { mutadaMs: number; prazo: number; limpaMs: number; testTimeout: number; falha: string | undefined },
): string | null {
  if (corrida === 'estourou' || mutadaMs > prazo) {
    return `o teste passou do prazo de ${segundos(prazo)} com a cláusula fora (o maior entre 3 × a corrida limpa de ${segundos(limpaMs)}, o testTimeout de ${segundos(testTimeout)} e ${segundos(PISO_DO_PRAZO_MS)}, até ${TETO_EM_TEXTO}): foi morto, com o grupo de processo, e o arquivo voltou ao que era`
  }
  if (corrida === 'carga') {
    return 'o teste ficou vermelho por erro de carga, e não por um caso que falhou (sintaxe, módulo que não carrega, preparo do teste que lançou, ambiente que não subiu ou nenhum caso rodou): a mutação não prova a cláusula. Troque o trecho por código válido, que o arquivo de teste consiga carregar e rodar'
  }
  if (typeof corrida === 'object') {
    return `vermelho em outra asserção: o caso caiu, mas não no expect que "falha:" cita (\`${falha ?? ''}\`): ${corrida.outra}. A mutação não prova a cláusula: troque-a por uma que deixe as asserções anteriores verdes, ou corrija o trecho de "falha:"`
  }
  return null
}

/** O que a corrida mutada confere no relatório: ausente se o bloco não tem `falha:`. */
function falhaEsperada(mutacao: Mutacao): FalhaEsperada | undefined {
  return mutacao.falha === undefined ? undefined : { teste: mutacao.teste, trecho: mutacao.falha }
}

/** O trecho de `falha:` que não está no arquivo de teste não prova nada: recusado antes de qualquer corrida. */
function recusaDaFalhaQueNaoExiste(raiz: string, mutacao: Mutacao): string | null {
  if (mutacao.falha === undefined || readFileSync(join(raiz, mutacao.teste), 'utf8').includes(mutacao.falha)) return null
  return `a linha "falha:" cita \`${mutacao.falha}\`, que não está em ${mutacao.teste}: copie o trecho da linha do expect que tem de cair`
}

/**
 * Confere as mutações, uma a uma. Para cada par de teste e caso, uma corrida limpa antes, que tem de passar e de caber no
 * teto de 10 min: sem ela, um nome de caso errado ou um teste já vermelho contaria como mutação provada, e a limpa
 * também dá a medida do prazo da mutada. O arquivo é restaurado sempre, também quando o teste estoura ou é morto no prazo.
 */
export function conferirMutacoes(
  raiz: string,
  mutacoes: readonly Mutacao[],
  rodar: Rodar,
  avisar: (texto: string) => void = () => undefined,
  opcoes: OpcoesDaConferencia = {},
): Resultado[] {
  const agora = opcoes.agora ?? Date.now
  const calcularPrazo = opcoes.prazoDaMutada ?? prazoDaMutada
  const limpos = new Map<string, { passou: boolean; estourou: boolean; ms: number }>()
  const resultados: Resultado[] = []
  for (const [indice, mutacao] of mutacoes.entries()) {
    const rotulo = `mutação ${String(indice + 1)} de ${String(mutacoes.length)} (${mutacao.arquivo} → ${mutacao.teste}${mutacao.caso ? ` › ${mutacao.caso}` : ''})${mutacao.projeto ? ` [${mutacao.projeto}]` : ''}`
    const recusar = (motivo: string) => {
      avisar(`✗ ${rotulo}: ${motivo}\n`)
      resultados.push({ mutacao, veredito: 'recusada', motivo })
    }
    const caminho = join(raiz, mutacao.arquivo)
    const comando = comandoDoTeste(mutacao)
    if (!existsSync(caminho)) {
      recusar(`${mutacao.arquivo} não existe`)
      continue
    }
    if (comando === null || !existsSync(join(raiz, mutacao.teste))) {
      recusar(`${mutacao.teste} não existe ou não é arquivo de teste`)
      continue
    }
    const semTrecho = recusaDaFalhaQueNaoExiste(raiz, mutacao)
    if (semTrecho !== null) {
      recusar(semTrecho)
      continue
    }
    const original = readFileSync(caminho, 'utf8')
    const aplicada = aplicarMutacao(original, mutacao)
    if ('recusa' in aplicada) {
      recusar(aplicada.recusa)
      continue
    }
    const chave = comando.join(' ')
    let limpa = limpos.get(chave)
    if (!limpa) {
      const inicio = agora()
      const corrida = rodar(comando, TETO_DA_CORRIDA_MS)
      const ms = agora() - inicio
      limpa = { passou: corrida === true, estourou: corrida === 'estourou' || ms > TETO_DA_CORRIDA_MS, ms }
      limpos.set(chave, limpa)
    }
    if (limpa.estourou) {
      recusar(`a corrida limpa do teste citado passou do teto de ${TETO_EM_TEXTO} (levou ${segundos(limpa.ms)}): o teste trava ou é lento demais para provar mutação, e nenhuma foi aplicada`)
      continue
    }
    if (!limpa.passou) {
      recusar('o teste citado não passa sem a mutação (ou o nome do caso não acha teste nenhum): conserte o teste antes')
      continue
    }
    const testTimeout = (opcoes.testTimeoutMs ?? ((alvo: Mutacao) => testTimeoutDaMutacao(raiz, alvo)))(mutacao)
    const prazo = calcularPrazo(limpa.ms, testTimeout)
    let corridaMutada: ReturnType<Rodar>
    let mutadaMs: number
    try {
      writeFileSync(caminho, aplicada.mutado)
      const inicio = agora()
      corridaMutada = rodar(comando, prazo, { arquivo: caminho, original }, falhaEsperada(mutacao))
      mutadaMs = agora() - inicio
    } finally {
      writeFileSync(caminho, original)
    }
    const motivo = motivoDaMutadaRecusada(corridaMutada, { mutadaMs, prazo, limpaMs: limpa.ms, testTimeout, falha: mutacao.falha })
    if (motivo !== null) {
      recusar(motivo)
    } else if (corridaMutada === true) {
      avisar(`✗ ${rotulo}: o teste continuou verde sem a cláusula. Falta o teste que falhe sem ela.\n`)
      resultados.push({ mutacao, veredito: 'verde', motivo: 'o teste continuou verde sem a cláusula' })
    } else {
      avisar(`✓ ${rotulo}: vermelho\n`)
      resultados.push({ mutacao, veredito: 'vermelho' })
    }
  }
  return resultados
}

/** O código com que o supervisor sai quando matou o grupo no prazo. Um teste que cai sai com 1. */
export const SAIDA_DO_PRAZO = 124
export const MARCA_DO_SUPERVISOR = '--supervisionar-corrida'

/** Manda o sinal ao grupo de processo inteiro. `false`: o grupo não existe mais (ou o sinal 0 não achou ninguém). */
export function sinalAoGrupo(grupo: number, sinal: NodeJS.Signals | 0): boolean {
  try {
    process.kill(-grupo, sinal)
    return true
  } catch {
    return false
  }
}

/**
 * O supervisor: roda o comando em grupo de processo próprio (`detached` é um `setsid`: o pgid é o do filho) e, passado o
 * prazo, manda SIGTERM ao grupo inteiro, e não só ao filho: o teste abre `npx`, `vitest`, `docker compose` e `sleep`, e o
 * `spawnSync` com `timeout` só alcançaria o primeiro, deixando o neto segurando o `flock`. Os containers que o `docker compose` subiu ficam fora do grupo, e este não os alcança (o `compose down` do ambiente é de quem o subiu). Se o grupo ainda
 * existe `esperaMs` depois, SIGKILL. O mesmo vale quando o filho sai e deixa um neto vivo no grupo: o neto não sobrevive ao
 * teste. Sai com 0 se o comando passou, 1 se caiu, `SAIDA_DO_PRAZO` se foi morto no prazo ou por sinal, e 127 se o
 * programa nem abriu. Não é exportado: só roda como processo, pelo `rodarCalado`.
 */
function supervisionar(comando: string[], prazoMs: number, esperaMs: number): Promise<number> {
  return new Promise((resolver) => {
    const [programa = '', ...argumentos] = comando
    // O pgid do grupo do teste só existe depois do `spawn`; os tratadores de sinal, registrados antes dele, o leem quando rodam.
    const grupo: { id?: number | undefined } = {}
    let estourou = false
    /** SIGTERM ao grupo e, passada a espera, SIGKILL: o fim do grupo, e não só o do filho (o `sh` que sai deixa o neto, que ignora o SIGTERM). */
    const acabarOGrupo = (): Promise<void> =>
      new Promise((acabou) => {
        const dono = grupo.id
        if (dono === undefined || !sinalAoGrupo(dono, 0)) return acabou()
        sinalAoGrupo(dono, 'SIGTERM')
        const limite = Date.now() + esperaMs
        const espiar = setInterval(() => {
          const vivo = sinalAoGrupo(dono, 0)
          if (vivo && Date.now() < limite) return
          clearInterval(espiar)
          sinalAoGrupo(dono, 'SIGKILL')
          acabou()
        }, 25)
      })
    const terminar = (): void => {
      // O prazo e um sinal podem chegar os dois: uma vez só, senão cada chamada abre outro `setInterval`.
      if (estourou) return
      estourou = true
      void acabarOGrupo().then(() => resolver(SAIDA_DO_PRAZO))
    }
    // Ctrl-C no portão não alcança o grupo do teste (outra sessão): o supervisor o leva junto. Os tratadores existem **antes** do
    // filho: com o `process.on` depois do `spawn`, um sinal que chegasse entre os dois (máquina carregada) matava o supervisor sem
    // tratador e deixava o grupo vivo.
    for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sinal, terminar)
    const filho = spawn(programa, argumentos, { stdio: 'ignore', detached: true })
    grupo.id = filho.pid
    if (grupo.id === undefined) {
      filho.on('error', () => resolver(127))
      return
    }
    setTimeout(terminar, prazoMs)
    filho.on('close', (codigo) => {
      if (estourou) return
      // O filho saiu, mas o grupo pode ter ficado com um neto: sem o fim dele, o neto segura o `flock` da fila de carga.
      void acabarOGrupo().then(() => resolver(codigo === 0 ? 0 : 1))
    })
  })
}

/**
 * Devolve a fonte que a mutada alterou: escreve a original (guardada pelo `rodarCalado`) sobre o arquivo e apaga a cópia. É um
 * `writeFileSync` sobre o arquivo que já existe, e não um `copyFileSync`: este aplica ao destino o modo da cópia (0644) e tiraria
 * o bit de execução do hook de shell que o portão muta.
 */
function restaurarOArquivo(destino: string, origem: string): void {
  try {
    writeFileSync(destino, readFileSync(origem))
  } finally {
    rmSync(origem, { force: true })
  }
}

/**
 * A cópia do supervisor que as corridas executam. O portão muta `mutacoes.ts` e roda o teste: se o supervisor fosse o
 * arquivo vivo, uma mutação dentro dele mudaria o supervisor que mede o teste dela, e o vermelho dela poderia voltar verde.
 * A cópia leva o fonte de quando o `Rodar` nasce (antes de qualquer mutação), num arquivo que o conteúdo nomeia.
 *
 * Restrição: a cópia roda fora desta pasta, e por isso este arquivo só pode importar módulos `node:`. Um import relativo
 * novo quebra toda corrida (o supervisor não abre), e o portão leria isso como "o teste não passa limpo". O `import()` de
 * `alternativasDoDocumento` não conta: o supervisor nunca chega a ele.
 */
function copiaDoSupervisor(): string {
  const fonte = readFileSync(fileURLToPath(import.meta.url), 'utf8')
  const copia = join(tmpdir(), `educa-supervisor-${createHash('sha256').update(fonte).digest('hex').slice(0, 16)}.ts`)
  const provisorio = `${copia}.${String(process.pid)}`
  writeFileSync(provisorio, fonte)
  renameSync(provisorio, copia)
  return copia
}

/** Quem lê o relatório: o formato do Vitest (`--reporter=json`) e o do Playwright (repórter `json`). */
export type LeitorDoRelatorio = 'vitest' | 'playwright'

/**
 * A variável que o `playwright.config.ts` lê para gravar o relatório `json` (`VARIAVEL_DO_RELATORIO_DO_E2E`, em
 * `tools/ci/duracao-do-e2e.ts`). Repetida aqui porque este arquivo só pode importar módulos `node:` (ver `copiaDoSupervisor`);
 * `mutacoes.test.ts` prova que as duas são a mesma.
 */
const VARIAVEL_DO_RELATORIO_DO_PLAYWRIGHT = 'EDUCA_RELATORIO_DO_E2E'

export interface RelatorioPreparado {
  /** O comando que roda, já com o que grava o relatório. */
  comando: string[]
  /** O que a corrida acrescenta ao ambiente do teste. */
  env: Record<string, string>
  leitor: LeitorDoRelatorio
}

/**
 * O que cada tipo de corrida recebe para gravar o relatório em `arquivo`. O Vitest ganha o repórter `json` na linha de comando
 * (a saída da corrida é descartada, então trocar o repórter dele não tira nada de ninguém); o Playwright, que perderia a lista
 * se o repórter fosse trocado, grava pela variável que a configuração dele já lê. `null`: comando que não é de teste do
 * repositório, e então vale o código de saída.
 *
 * O relatório do Vitest guarda o nome de cada caso e a mensagem de cada asserção que falhou. Só dado sintético entra nos testes
 * (regra 20, item 17), e é isso que o mantém inofensivo; a pasta temporária de `rodarCalado`, apagada no fim da corrida, existe
 * também para esse conteúdo não ficar no disco depois dela. O que o portão mostra no terminal a partir dele (`falhaNaLinhaCerta`) é a linha
 * do código do arquivo de teste e o número dela, e nunca a mensagem da asserção: `failureMessages` traz valores de fixture, e quem mexer no
 * motivo não deve passar a mostrá-los (regra 20, itens 9 e 17).
 */
export function prepararRelatorio(comando: string[], arquivo: string): RelatorioPreparado | null {
  const [programa, segundo] = comando
  if (programa === 'npx' && segundo === 'vitest') return { comando: [...comando, '--reporter=json', `--outputFile=${arquivo}`], env: {}, leitor: 'vitest' }
  const playwright = (programa === 'npx' && segundo === 'playwright') || (programa === 'node' && segundo === 'tools/ci/e2e.ts')
  return playwright ? { comando, env: { [VARIAVEL_DO_RELATORIO_DO_PLAYWRIGHT]: arquivo }, leitor: 'playwright' } : null
}

/** O número que está no caminho do JSON, ou 0 se o caminho não existe ou não termina num número. */
function contagemNoJson(relatorio: unknown, ...caminho: string[]): number {
  let atual = relatorio
  for (const chave of caminho) {
    if (typeof atual !== 'object' || atual === null) return 0
    atual = (atual as Record<string, unknown>)[chave]
  }
  return typeof atual === 'number' ? atual : 0
}

/**
 * O relatório mostra ao menos um caso que rodou e falhou? É o que separa o vermelho que prova a cláusula do que só mostra que
 * o arquivo não carregou: no Vitest, `numFailedTests` (a sintaxe e o módulo que falta deixam 0, com `numFailedTestSuites` 1); no
 * Playwright, `stats.unexpected` (a sintaxe deixa 0, com `errors` preenchido). Relatório ausente, ilegível ou de outra forma
 * não prova nada.
 */
export function casoFalhouNoRelatorio(leitor: LeitorDoRelatorio, texto: string | null): boolean {
  if (texto === null) return false
  let relatorio: unknown
  try {
    relatorio = JSON.parse(texto)
  } catch {
    return false
  }
  return (leitor === 'vitest' ? contagemNoJson(relatorio, 'numFailedTests') : contagemNoJson(relatorio, 'stats', 'unexpected')) > 0
}

/** Os campos de um objeto do JSON, ou `null` se o valor não é objeto. */
function objeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor) ? (valor as Record<string, unknown>) : null
}

function lista(valor: unknown): unknown[] {
  return Array.isArray(valor) ? valor : []
}

/** A linha do primeiro frame do arquivo de teste num texto de pilha (`…/arquivo:linha:coluna`). */
function linhaNaPilha(pilha: string, teste: string): number | null {
  const frame = new RegExp(`(?:^|[\\s(/\\\\])${escapar(teste.replaceAll('\\', '/'))}:(\\d+):\\d+`).exec(pilha.replaceAll('\\', '/'))
  return frame ? Number(frame[1]) : null
}

/** Os casos que falharam no Vitest, cada um com a linha do arquivo de teste em que caiu (`null`: a pilha não tem frame dele). */
function linhasDoVitest(relatorio: unknown, teste: string): (number | null)[] {
  const linhas: (number | null)[] = []
  for (const arquivo of lista(objeto(relatorio)?.testResults)) {
    for (const caso of lista(objeto(arquivo)?.assertionResults)) {
      const dados = objeto(caso)
      if (dados?.status !== 'failed') continue
      const pilhas = lista(dados.failureMessages).filter((texto): texto is string => typeof texto === 'string')
      linhas.push(pilhas.map((pilha) => linhaNaPilha(pilha, teste)).find((linha) => linha !== null) ?? null)
    }
  }
  return linhas
}

/**
 * O erro do Playwright cai no arquivo de teste se `location.file` é ele, absoluto ou relativo ao `testDir`. Limite conhecido: o relativo só é
 * comparado pelo fim do caminho, e um apoio de mesmo nome de arquivo noutra pasta do `testDir` também passaria; é improvável, e apertar
 * a comparação muda o comportamento (`TODO.md`).
 */
function ehOArquivo(file: unknown, teste: string): boolean {
  if (typeof file !== 'string') return false
  const alvo = teste.replaceAll('\\', '/')
  const achado = file.replaceAll('\\', '/')
  return achado === alvo || achado.endsWith(`/${alvo}`) || alvo.endsWith(`/${achado}`)
}

/** Os resultados de caso que falharam, em qualquer profundidade das suites do relatório do Playwright. */
function resultadosFalhos(suite: unknown): Record<string, unknown>[] {
  const dados = objeto(suite)
  const daqui = lista(dados?.specs)
    .flatMap((especificacao) => lista(objeto(especificacao)?.tests))
    .flatMap((execucao) => lista(objeto(execucao)?.results))
    .map(objeto)
    .filter((resultado): resultado is Record<string, unknown> => resultado?.status === 'failed' || resultado?.status === 'timedOut')
  return [...lista(dados?.suites).flatMap(resultadosFalhos), ...daqui]
}

/** A linha do arquivo de teste num erro do Playwright: `location`, ou a pilha se o erro foi lançado num apoio. */
function linhaDoErro(resultado: Record<string, unknown>, teste: string): number | null {
  const erro = objeto(lista(resultado.errors)[0] ?? resultado.error)
  const local = objeto(erro?.location)
  if (ehOArquivo(local?.file, teste) && typeof local?.line === 'number') return local.line
  const pilha = [erro?.stack, erro?.message].find((texto): texto is string => typeof texto === 'string')
  return pilha === undefined ? null : linhaNaPilha(pilha, teste)
}

/** Os casos que falharam no Playwright, cada um com a linha do arquivo de teste (`null`: nem `location` nem a pilha a dão). */
function linhasDoPlaywright(relatorio: unknown, teste: string): (number | null)[] {
  return resultadosFalhos(relatorio).map((resultado) => linhaDoErro(resultado, teste))
}

/**
 * A linha `falha:` do bloco confere com o relatório? `null`: ao menos um caso vermelho caiu numa linha do arquivo de teste que tem o
 * `trecho`. Senão, o motivo, com a linha que caiu e o texto dela. Basta um caso: `-t` pode pegar mais de um, e o que caiu na linha
 * certa prova a cláusula. Relatório que não se lê, ou pilha sem frame do arquivo de teste, não prova a linha e também é motivo.
 */
export function falhaNaLinhaCerta(leitor: LeitorDoRelatorio, texto: string | null, fonteDoTeste: string, teste: string, trecho: string): string | null {
  let relatorio: unknown
  try {
    relatorio = JSON.parse(texto ?? '')
  } catch {
    return 'o relatório da corrida não se lê, e a linha em que o caso caiu não se sabe'
  }
  const linhas = leitor === 'vitest' ? linhasDoVitest(relatorio, teste) : linhasDoPlaywright(relatorio, teste)
  const fonte = fonteDoTeste.split('\n')
  if (linhas.some((linha) => linha !== null && (fonte[linha - 1] ?? '').includes(trecho))) return null
  const primeira = linhas.find((linha) => linha !== null)
  if (primeira === undefined) return `não achei no relatório a linha de ${teste} em que o caso caiu`
  return `o caso caiu na linha ${String(primeira)} de ${teste} (\`${(fonte[primeira - 1] ?? '').trim()}\`)`
}

/** O que a corrida diz, dado o código de saída do supervisor e o relatório que o teste gravou (se gravou). */
function veredictoDaCorrida(status: number | null, relatorio: RelatorioPreparado | null, arquivo: string, raiz: string, falha?: FalhaEsperada): ReturnType<Rodar> {
  if (status === SAIDA_DO_PRAZO) return 'estourou'
  if (status === 0) return true
  if (relatorio === null) return false
  const texto = existsSync(arquivo) ? readFileSync(arquivo, 'utf8') : null
  if (!casoFalhouNoRelatorio(relatorio.leitor, texto)) return 'carga'
  if (!falha) return false
  // Limite conhecido: a fonte do teste é lida depois da corrida; se o `arquivo:` do bloco for o próprio arquivo de teste, as linhas são as da mutada.
  const outra = falhaNaLinhaCerta(relatorio.leitor, texto, readFileSync(resolve(raiz, falha.teste), 'utf8'), falha.teste, falha.trecho)
  return outra === null ? false : { outra }
}

/**
 * Roda o comando calado: a saída de dezenas de corridas esconderia a linha que importa. Cada corrida é um supervisor
 * (a cópia deste arquivo, chamada com `--supervisionar-corrida`) que dá ao teste o grupo de processo e o prazo.
 *
 * O teste que sai com erro tem o relatório lido: se nenhum caso falhou nele, a corrida devolve `'carga'`, e não `false`.
 * `preparar` é injetado só pelo teste, que não tem Vitest nem Playwright para chamar.
 */
export function rodarCalado(
  raiz: string,
  opcoes: { esperaAteSigkillMs?: number; preparar?: (comando: string[], arquivo: string) => RelatorioPreparado | null } = {},
): Rodar {
  const supervisor = copiaDoSupervisor()
  return (comando, prazoMs = TETO_DA_CORRIDA_MS, restaurar, falha) => {
    const pasta = mkdtempSync(join(tmpdir(), 'educa-corrida-'))
    try {
      const arquivo = join(pasta, 'relatorio.json')
      const relatorio = (opcoes.preparar ?? prepararRelatorio)(comando, arquivo)
      // A original vai para a pasta da corrida, e o supervisor a devolve ao arquivo quando o grupo do teste acaba.
      const copiaDaOriginal = join(pasta, 'original')
      if (restaurar) writeFileSync(copiaDaOriginal, restaurar.original)
      const aRestaurar = restaurar ? ['--restaurar', restaurar.arquivo, copiaDaOriginal] : []
      const resultado = spawnSync(
        process.execPath,
        [...process.execArgv, supervisor, MARCA_DO_SUPERVISOR, String(prazoMs), String(opcoes.esperaAteSigkillMs ?? ESPERA_ATE_SIGKILL_MS), ...aRestaurar, '--', ...(relatorio?.comando ?? comando)],
        { cwd: raiz, stdio: 'ignore', env: { ...process.env, ...relatorio?.env, EDUCA_BANCO_NOVO: undefined } },
      )
      return veredictoDaCorrida(resultado.status, relatorio, arquivo, raiz, falha)
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  }
}

export interface CarimboDasMutacoes {
  documento: string
  impressao: string
  total: number
}

/**
 * O e2e roda contra imagens construídas: a última mutação de tela deixou no ar a web mutada. Reconstrói do fonte
 * restaurado, com o teste dela verde, para a vitrine e a Mesa fotografarem a tela de verdade. `null`: não há o que
 * reconstruir, ou reconstruiu. Só `true` é reconstrução: a que passou do teto (`'estourou'`) e a que caiu deixam a web
 * mutada no ar, e o portão fica vermelho.
 */
export function reconstruirDepoisDasMutacoes(mutacoes: readonly Mutacao[], rodar: Rodar): string | null {
  const ultima = mutacoes.filter(pedeReconstrucao).at(-1)
  const comando = ultima ? comandoDoTeste(ultima) : null
  if (comando === null) return null
  const corrida = rodar(comando)
  if (corrida === true) return null
  return corrida === 'estourou' ? `a web não reconstruiu depois das mutações: a corrida passou do teto de ${TETO_EM_TEXTO}` : 'a web não reconstruiu depois das mutações'
}

/** O que o portão da tarefa faz com as mutações do documento: o carimbo (ausente se o documento não tem bloco), ou o motivo do vermelho. */
export type ConferenciaDoDocumento = { carimbo?: CarimboDasMutacoes } | { vermelho: string }

export function conferirMutacoesDoDocumento(
  raiz: string,
  documento: string,
  conteudo: string,
  rodar: Rodar,
  avisar: (texto: string) => void,
  opcoes: OpcoesDaConferencia = {},
): ConferenciaDoDocumento {
  const { mutacoes, erros } = lerMutacoes(conteudo)
  if (erros.length > 0) return { vermelho: erros.join('; ') }
  if (mutacoes.length === 0) return {}
  avisar(`\n▶ mutações de ${documento} (${String(mutacoes.length)})\n`)
  const resultados = conferirMutacoes(raiz, mutacoes, rodar, avisar, opcoes)
  // A web volta ao fonte restaurado mesmo quando alguma mutação reprovou.
  const reconstrucao = reconstruirDepoisDasMutacoes(mutacoes, rodar)
  const falhas = resultados.filter((resultado) => resultado.veredito !== 'vermelho')
  if (falhas.length > 0) return { vermelho: `${String(falhas.length)} de ${String(mutacoes.length)} mutações não deixaram o teste vermelho ou foram recusadas` }
  if (reconstrucao !== null) return { vermelho: reconstrucao }
  return { carimbo: { documento, impressao: impressaoDasMutacoes(mutacoes), total: mutacoes.length } }
}

/**
 * O que o commit e a Mesa perguntam: as mutações deste documento, como estão escritas agora, foram conferidas pelo
 * último portão? Documento sem bloco nenhum só é cobrado quando a árvore altera código de produto (RF17): aí ele precisa
 * dos blocos ou da linha `**Sem mutação:** <motivo>`, e o carimbo tem de ser do portão deste documento.
 *
 * `alterados` é a lista de arquivos alterados da árvore do commit (`arquivosAlterados`), obrigatória de propósito: sem ela
 * a exigência do RF17 não teria de onde saber se há produção.
 */
export function avaliarMutacoes(
  carimbo: { documento?: string; mutacoes?: CarimboDasMutacoes } | null,
  documento: string,
  conteudo: string,
  alterados: readonly string[],
): string | null {
  const { mutacoes, erros } = lerMutacoes(conteudo)
  const comando = `node tools/processo/portao-local.ts --tarefa ${documento}`
  if (erros.length > 0) return `portão local: ${erros.join('; ')}. Corrija o bloco e rode \`${comando}\`.`
  if (mutacoes.length === 0) return avaliarSemBloco(carimbo?.documento, documento, conteudo, alterados, comando)
  const conferidas = carimbo?.mutacoes
  if (!conferidas || conferidas.documento !== documento) {
    return `portão local: as ${String(mutacoes.length)} mutações de ${documento} não foram conferidas pelo último portão. Rode \`${comando}\`.`
  }
  if (conferidas.impressao !== impressaoDasMutacoes(mutacoes)) {
    return `portão local: a seção "Mutações" de ${documento} mudou depois do último portão. Rode \`${comando}\` de novo.`
  }
  return null
}

/**
 * O documento sem bloco: só é cobrado com produção alterada (RF17), e então precisa da linha `Sem mutação` com motivo e do
 * carimbo do portão deste documento (`documentoDoCarimbo`), porque sem bloco o carimbo não traz mais nada que diga de quem é.
 */
function avaliarSemBloco(documentoDoCarimbo: string | undefined, documento: string, conteudo: string, alterados: readonly string[], comando: string): string | null {
  const exigencia = exigenciaDeMutacao(alterados, conteudo)
  if (exigencia !== null) return `portão local: ${exigencia}`
  if (!alterados.some(ehArquivoDeProducao) || documentoDoCarimbo === documento) return null
  return `portão local: o último portão não foi o de ${documento}: a linha "Sem mutação:" só vale com o portão deste documento. Rode \`${comando}\`.`
}

// ─── Produção sem mutação (RF17) e cláusula sem bloco (RF5) ───

/**
 * Produção é o arquivo de `apps/<pacote>/src/**` ou `packages/<pacote>/src/**` que não é teste nem `.d.ts`: é o que o
 * usuário executa, e por isso cada cláusula dele precisa de quem a prove. Teste é o que a convenção do repositório chama
 * de teste: `*.test.ts(x)`, `*.spec.ts`, `__fixtures__/` e `test/`. `apps/web/vite.config.ts` fica fora: não está em `src`.
 */
export function ehArquivoDeProducao(arquivo: string): boolean {
  if (!/^(?:apps|packages)\/[^/]+\/src\//.test(arquivo)) return false
  if (/\.d\.ts$/.test(arquivo)) return false
  if (/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(arquivo)) return false
  return !/(?:^|\/)(?:test|tests|__tests__|__fixtures__)\//.test(arquivo)
}

/**
 * O que o `--faltando` lê: a produção (`ehArquivoDeProducao`), o código de `tools/` (script, guarda, ferramenta do processo), o dos scripts de
 * `infra/scripts/` (M1 da retro da F5b: o `.some` → `.every` de `reprovadoPeloIndisponivel`, da 9.0, escapou e virou escalada) e a migration `.sql` do
 * Drizzle (`packages/core/drizzle/`, M2 da retro da F6b), que a produção não cobre. Fora, em `tools/` e em `infra/scripts/`: o que não é código
 * (documento, dado, gancho sem extensão, em que `?` e `&&` de texto corrido passariam por condição), teste, `.d.ts` e as pastas `test/`,
 * `tests/`, `__tests__/`, `__fixtures__/` e `fixtures/`. Só o `--faltando` e o relatório do portão usam: o RF17 (`exigenciaDeMutacao`) segue só com
 * a produção.
 */
export function ehArquivoDoFaltando(arquivo: string): boolean {
  if (ehArquivoDeProducao(arquivo)) return true
  if (/^packages\/core\/drizzle\/[^/]+\.sql$/.test(arquivo)) return true
  if (!/^(?:tools|infra\/scripts)\/.+\.[cm]?[jt]sx?$/.test(arquivo)) return false
  if (/\.d\.ts$/.test(arquivo)) return false
  if (/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(arquivo)) return false
  return !/(?:^|\/)(?:test|tests|__tests__|__fixtures__|fixtures)\//.test(arquivo)
}

/**
 * A linha `**Sem mutação:** <motivo>` do documento: `motivo` (há uma com motivo), `vazia` (há, sem motivo, ou só o
 * `<motivo>` do modelo) ou `ausente`. A linha existe para a tarefa de produção que não tem cláusula a provar (tipo,
 * renomeação, texto), e o motivo é o que o revisor lê para discordar.
 */
export function semMutacaoDeclarada(conteudo: string): 'motivo' | 'vazia' | 'ausente' {
  const linhas = [...conteudo.matchAll(/^\*\*Sem mutação:\*\*[ \t]*(.*?)[ \t]*$/gm)].map((achado) => achado[1] ?? '')
  if (linhas.length === 0) return 'ausente'
  return linhas.some((motivo) => motivo !== '' && !/^<[^>]*>$/.test(motivo)) ? 'motivo' : 'vazia'
}

/**
 * O que o RF17 recusa: a árvore altera produção e o documento não tem bloco de mutação nem a linha `Sem mutação` com
 * motivo. `conteudo` nulo é o documento que não se achou. `null`: não exige, ou está atendido.
 */
export function exigenciaDeMutacao(alterados: readonly string[], conteudo: string | null): string | null {
  const producao = alterados.filter(ehArquivoDeProducao)
  if (producao.length === 0) return null
  const quais = `${producao.slice(0, 3).join(', ')}${producao.length > 3 ? ', …' : ''}`
  if (conteudo === null) {
    return `a árvore altera código de produto (${quais}) e não achei o documento da tarefa entre os alterados. Passe-o: \`node tools/processo/portao-local.ts --tarefa <documento>\`.`
  }
  if (lerMutacoes(conteudo).mutacoes.length > 0) return null
  const declarada = semMutacaoDeclarada(conteudo)
  if (declarada === 'motivo') return null
  const falta = declarada === 'vazia' ? 'a linha "**Sem mutação:**" está sem motivo' : 'não há bloco de mutação nem a linha "**Sem mutação:** <motivo>"'
  return `a árvore altera código de produto (${quais}) e no documento ${falta}. Cada cláusula nova ganha um bloco; só quando não há cláusula a provar (tipo, renomeação, texto) vale a linha, com o motivo.`
}

/**
 * O documento que o portão da tarefa confere quando ninguém o diz: o único documento de tarefa ou de correção alterado na
 * árvore. Achá-lo pela alteração, e não por ter bloco, é o que faz a tarefa de produção sem bloco ser cobrada no documento
 * dela, e não ficar fora da conferência. Com mais de um alterado não se escolhe: quem roda diz qual.
 */
export function documentoDaTarefa(alterados: readonly string[]): string | null {
  const candidatos = alterados.filter((arquivo) => /^tasks\/(?:prd-[^/]+\/\d+_task|correcoes\/[^/]+)\.md$/.test(arquivo))
  return candidatos.length === 1 ? (candidatos[0] ?? null) : null
}

/** O que está dentro de um template string: SQL (`sql\``, `execute(`, `query(`) ou script Lua (`eval(`, `defineCommand`, `redis.call`). */
export type ModeloDoTemplate = 'sql' | 'lua'

export interface LinhaAcrescentada {
  arquivo: string
  linha: number
  texto: string
  /** Só quando a linha está dentro de um template string de SQL ou de Lua (`linhasDeTemplateComScript`): ela é lida como tal, e não como TypeScript. */
  modelo?: ModeloDoTemplate
  /** Com o `modelo`: a linha tem TypeScript junto do template (a que o abre, a que o fecha, a de um template de uma linha só), e continua lida como TypeScript também. */
  mista?: boolean
  /** Só quando a linha está dentro de um `and(` ou `or(` de várias linhas (`argumentosDeVariasLinhas`): os argumentos que ela toca. */
  argumentos?: ArgumentoDeGrupo[]
}

/** As linhas que um `git diff -U0` acrescenta, com o arquivo e o número delas no arquivo novo. Arquivo apagado não tem linha nova. */
export function linhasAcrescentadas(diff: string): LinhaAcrescentada[] {
  const linhas: LinhaAcrescentada[] = []
  let arquivo: string | null = null
  let numero = 0
  let noTrecho = false
  for (const linha of diff.split('\n')) {
    if (linha.startsWith('diff --git ')) {
      noTrecho = false
      // O git põe entre aspas o nome com acento (`+++ "b/…"`), que não casa com o cabeçalho abaixo: sem zerar, as linhas do
      // arquivo seguinte ficariam no anterior.
      arquivo = null
      continue
    }
    if (!noTrecho) {
      const novo = /^\+\+\+ (?:b\/(.+)|\/dev\/null)$/.exec(linha)
      if (novo) arquivo = novo[1] ?? null
    }
    const cabecalho = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(linha)
    if (cabecalho) {
      noTrecho = true
      numero = Number(cabecalho[1])
      continue
    }
    if (noTrecho && arquivo !== null && linha.startsWith('+')) {
      linhas.push({ arquivo, linha: numero, texto: linha.slice(1) })
      numero += 1
    }
  }
  return linhas
}

/**
 * O texto da linha sem o que está entre aspas e sem o comentário do fim: `'a && b'` e `// se x ? y` não são condição. Do modelo de texto
 * (crase) sai só o texto fixo: o código de cada `${…}` fica, também sem o texto entre aspas dele, porque o ternário e o `&&` de dentro dele são
 * condição (M1 da retro da F6: três das sete linhas sem prova da F6 eram o ternário de um `${…}`).
 */
function semTextoLiteral(linha: string): string {
  return linha
    .replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, (texto) => (texto.startsWith('`') ? codigoDoModelo(texto) : "''"))
    .replace(/\s\/\/.*$/, '')
}

/** De um modelo de texto, as aspas vazias no lugar do texto fixo e, depois delas, o código de cada `${…}` (as chaves de dentro contadas). */
function codigoDoModelo(modelo: string): string {
  let codigo = "''"
  for (let i = 1; i < modelo.length - 1; i += 1) {
    if (modelo[i] === '\\') i += 1
    else if (modelo[i] === '$' && modelo[i + 1] === '{') {
      let aberta = 1
      let fim = i + 2
      while (fim < modelo.length && aberta > 0) {
        if (modelo[fim] === '{') aberta += 1
        else if (modelo[fim] === '}') aberta -= 1
        fim += 1
      }
      // Sem o `}` que fechou o `${` ou, se ele não fechou, sem a crase do fim do modelo.
      codigo += ` ${semTextoLiteral(modelo.slice(i + 2, fim - 1))}`
      i = fim - 1
    }
  }
  return codigo
}

/** A expressão regular escrita no código: depois de `(`, `,`, `=`, `:`, `[`, `!`, `&`, `|`, `?`, `{`, `}`, `;` ou `return`, ou `new RegExp(`. */
const EXPRESSAO_REGULAR = /(?:^|[(,=:[!&|?{};]|\breturn\b)\s*\/(?![/*])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[dgimsuvy]*|\bnew RegExp\(/

interface OperadorDeCondicao {
  nome: string
  acha: (codigo: string, inteiro: string) => boolean
  /** Só vale em alguns arquivos: sem o nome do arquivo (o texto vazio), ele não vale. */
  doArquivo?: (arquivo: string) => boolean
}

/** O limite de um esquema do zod: o que o servidor recusa e o teste tem de provar. Em `packages/shared/src`, onde moram os esquemas (M2 da retro da F6b, d). */
const LIMITE_DO_ZOD = /(?<!Math)\.(?:min|max|length|nonnegative|positive|int|regex)\(|\bz\.uuid\(/

/** A comparação entre espaços, que o genérico (`Array<string>`), o JSX e o `=>` não têm. */
const COMPARACAO_ENTRE_ESPACOS = /\s(?:<=?|>=?|===|!==)\s/
/** A comparação depois de um `return`, sem um `;` no meio. */
const COMPARACAO_NO_RETURN = new RegExp(`\\breturn\\b[^;]*${COMPARACAO_ENTRE_ESPACOS.source}`)

/**
 * O corpo da arrow que começa em `resto` (o que vem depois do `=>`): acaba na vírgula ou no ponto e vírgula dele e no fecho que não abriu nele, e o
 * que está entre chaves (o corpo com chaves, que o `return-cmp` lê, o objeto e o atributo de JSX) fica de fora.
 */
function corpoDaArrow(resto: string): string {
  // `abertos` conta parênteses, colchetes e chaves, para achar o fim do corpo; `chaves` conta só as chaves, para deixar o que está nelas fora dele.
  let abertos = 0
  let chaves = 0
  let corpo = ''
  for (const c of resto) {
    if (abertos === 0 && ',;)]}'.includes(c)) break
    if ('([{'.includes(c)) abertos += 1
    else if (')]}'.includes(c)) abertos -= 1
    chaves += saldoDeChaves(c)
    if (chaves === 0) corpo += c
  }
  return corpo
}

/** A linha tem uma arrow sem chaves com comparação no corpo (M1 da retro da F6d, a)? O corpo que continua na linha de baixo não é visto. */
function arrowComComparacao(codigo: string): boolean {
  return [...codigo.matchAll(/=>/g)].some((arrow) => COMPARACAO_ENTRE_ESPACOS.test(corpoDaArrow(codigo.slice(arrow.index + 2))))
}

// M1 da retro da F7: a cláusula que não é condição e escapava da lista (o `@Header` da 3.0 e o `.normalize` da 9.0). O `.map`, o `.join`, o `.reduce` e o
// `.concat` ficam de fora: são, quase sempre, montagem de tela. Só na produção.
const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_TEXTO, ...TRANSFORMACOES_DE_LISTA].join('|')})\\(`)

// Os do Nest que mudam a resposta, os da guarda e os da casa que a ligam ou desligam (permissão, rota pública, limite de uso, desafio) ou tiram da consulta
// o escopo de escola (`@Unscoped`, regra 10, item 9).
const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_RESPOSTA, ...DECORADORES_DA_GUARDA].join('|')})\\(`)

/** Os operadores de condição, com o jeito de achar cada um: no texto sem aspas nem comentário do fim, ou no texto inteiro (a expressão regular). */
const OPERADORES_DE_CONDICAO: readonly OperadorDeCondicao[] = [
  { nome: 'if', acha: (codigo) => /\bif\s*\(/.test(codigo) },
  { nome: '&&', acha: (codigo) => codigo.includes('&&') },
  { nome: '||', acha: (codigo) => codigo.includes('||') },
  { nome: '??', acha: (codigo) => codigo.includes('??') },
  { nome: '?:', acha: (codigo) => /(?:^|\s)\?(?=\s|$)/.test(codigo) },
  { nome: 'case', acha: (codigo) => /^case\b/.test(codigo) },
  { nome: '.where(', acha: (codigo) => codigo.includes('.where(') },
  // A trava de linha do Drizzle (`.for('update', { of })`): quem a tira reabre a corrida que ela fechava. O `Symbol.for(` não é ela (M1 da retro da F6).
  { nome: '.for(', acha: (codigo) => /(?<!Symbol)\.for\(/.test(codigo) },
  { nome: 'regex', acha: (_codigo, inteiro) => EXPRESSAO_REGULAR.test(inteiro) },
  // O `return` que devolve uma comparação entre espaços: a anisotropia da 14.0 da F6b era uma só (M2 da retro da F6b, c).
  { nome: 'return-cmp', acha: (codigo) => COMPARACAO_NO_RETURN.test(codigo) },
  // O mesmo na arrow sem chaves: o `findLast((c) => c.questao === n)` da 9.0 da F6d não tem `return` (M1 da retro da F6d, a).
  { nome: 'arrow-cmp', acha: arrowComComparacao },
  { nome: 'limite', acha: (codigo) => LIMITE_DO_ZOD.test(codigo), doArquivo: (arquivo) => arquivo.startsWith('packages/shared/src/') },
  { nome: 'transformacao', acha: (codigo) => TRANSFORMACAO.test(codigo), doArquivo: ehArquivoDeProducao },
  { nome: 'decorador', acha: (codigo) => DECORADOR.test(codigo), doArquivo: ehArquivoDeProducao },
]

/** O que a migration `.sql` tem de condição: o `CHECK (`, o `TRIGGER` e o `WHEN (` (M2 da retro da F6b, e) e o `REFERENCES` da FK (M1 da retro da F6d, b), em qualquer caixa. */
const OPERADORES_DE_SQL: readonly { nome: string; acha: RegExp }[] = [
  { nome: 'CHECK', acha: /\bCHECK\s*\(/i },
  { nome: 'TRIGGER', acha: /\bTRIGGER\b/i },
  { nome: 'WHEN', acha: /\bWHEN\s*\(/i },
  { nome: 'REFERENCES', acha: /\bREFERENCES\b/i },
]

/** Diz se o arquivo é migration `.sql`: lida só pelos operadores de SQL, e nunca como TypeScript. */
export function ehMigrationSql(arquivo: string): boolean {
  return arquivo.endsWith('.sql')
}

/** O SQL da linha sem o texto entre aspas simples, o identificador entre aspas duplas e o comentário `--`. */
function sqlSemTexto(linha: string): string {
  return linha
    .replace(/'[^']*'/g, "''")
    .replace(/"[^"]*"/g, '""')
    .replace(/--.*$/, '')
}

/** O operador vale neste arquivo: o que não escolhe arquivo vale em todos, e o do zod só em `packages/shared/src`. */
function valeNoArquivo(operador: OperadorDeCondicao, arquivo: string): boolean {
  return operador.doArquivo === undefined || operador.doArquivo(arquivo)
}

/**
 * Os operadores de condição que a linha tem: `if`, `&&`, `||`, `??`, ternário de valor, `case`, `.where(`, `.for(`, expressão regular e a
 * comparação no `return` ou no corpo da arrow sem chaves. Com o arquivo da linha, também o limite do zod (em `packages/shared/src`), na produção a
 * transformação de texto ou de lista e o decorador que muda a resposta ou a guarda e, na migration `.sql`, só o `CHECK`, o `TRIGGER`, o `WHEN` e o
 * `REFERENCES`. Sem o arquivo, só os de TypeScript que valem em qualquer lugar.
 */
export function condicoesDaLinha(texto: string, arquivo = ''): string[] {
  const aparada = texto.trim()
  if (/^(?:\/\/|\/\*|\*)/.test(aparada)) return []
  if (ehMigrationSql(arquivo)) {
    const sql = sqlSemTexto(aparada)
    return OPERADORES_DE_SQL.filter((operador) => operador.acha.test(sql)).map((operador) => operador.nome)
  }
  const codigo = semTextoLiteral(aparada)
  return OPERADORES_DE_CONDICAO.filter((operador) => valeNoArquivo(operador, arquivo) && operador.acha(codigo, aparada)).map((operador) => operador.nome)
}

// ─── Termo a termo (M1 da retro da F2c) ───

/** Antes do primeiro termo da linha: `const x =`, `return`, `x =` e `x ||=`. */
const ANTES_DO_PRIMEIRO_TERMO = /^(?:(?:export\s+)?(?:const|let|var)\s+[\w$]+(?:\s*:\s*[^=]+?)?\s*=(?![=>])\s*|return\s+|[\w$.[\]]+\s*(?:[|&?]{2}=|=)(?![=>])\s*)/
/** O que vem antes do termo quando a linha abre com `if (x) return a && b` ou `(x) => a && b`. */
const ANTES_DO_PRIMEIRO_TERMO_DEPOIS_DE_PARENTESES = /^.*?\)\s+(?:=>\s*|return\s+)/

/** Uma expressão regular de TypeScript pode começar depois destes caracteres e de `return`; depois de qualquer outro, `/` divide. */
const ANTES_DE_REGEX = /(?:^|[(,=:[!&|?{};]|\breturn)$/

/** O fim, depois de `i`, do texto entre aspas simples ou duplas: não passa da linha (a quebra fica para quem lê a seguir), e o `\` pula o caractere seguinte. */
function fimDoTextoEntreAspas(texto: string, i: number): number {
  const aspa = texto[i]
  let j = i + 1
  while (j < texto.length && texto[j] !== aspa && texto[j] !== '\n') j += texto[j] === '\\' ? 2 : 1
  return texto[j] === aspa ? j + 1 : j
}

/** O fim, depois de `i`, do modelo de texto que abre na crase de `i`: `${}` incluído, e o `\` pula o caractere seguinte. Não trata a crase aninhada dentro de `${}`: o modelo acaba na primeira de dentro. */
function fimDoModeloDeTexto(texto: string, i: number): number {
  let j = i + 1
  while (j < texto.length && texto[j] !== '`') j += texto[j] === '\\' ? 2 : 1
  return j + 1
}

/** O fim da expressão regular que começa em `i` (a barra), com a classe `[...]` e o `\` lidos. */
function fimDaExpressaoRegular(texto: string, i: number): number {
  let j = i + 1
  let naClasse = false
  while (j < texto.length && texto[j] !== '\n') {
    const c = texto[j]
    if (c === '\\') j += 2
    else {
      if (c === '[') naClasse = true
      else if (c === ']') naClasse = false
      else if (c === '/' && !naClasse) return j + 1
      j += 1
    }
  }
  return j
}

/** O texto a que o termo se resume: sem a atribuição, o `return` nem o `if (x) return` que vêm antes do primeiro. */
function soOTermo(operando: string): string {
  let termo = operando.trim().replace(ANTES_DO_PRIMEIRO_TERMO, '')
  termo = termo.replace(ANTES_DO_PRIMEIRO_TERMO_DEPOIS_DE_PARENTESES, '')
  return termo.replace(ANTES_DO_PRIMEIRO_TERMO, '').trim()
}

interface GrupoDeTermos {
  de: number
  chamada: boolean
  /** Um `&&` ou um `||` cortou este grupo: o último operando acaba onde o ternário (`a && b ? x : y`) começa. */
  logico: boolean
  operandos: { de: number; ate: number }[]
}

/** O leitor de uma linha: um grupo para cada parêntese, colchete ou chave aberto, e os cortes de cada grupo viram os operandos dele. */
class LeitorDeTermos {
  readonly #texto: string
  readonly #grupos: GrupoDeTermos[] = [{ de: 0, chamada: false, logico: false, operandos: [] }]
  readonly #achados: { de: number; texto: string }[] = []
  #i = 0
  #fim: number
  #recente = ''

  constructor(texto: string) {
    this.#texto = texto
    this.#fim = texto.length
  }

  readonly #tratadores: Record<string, (c: string) => void> = {
    "'": () => this.#aspas(),
    '"': () => this.#aspas(),
    '`': () => this.#modelo(),
    '/': () => this.#barra(),
    '&': (c) => this.#logico(c),
    '|': (c) => this.#logico(c),
    '(': (c) => this.#abrir(c),
    '[': (c) => this.#abrir(c),
    '{': (c) => this.#abrir(c),
    ')': (c) => this.#fecharGrupo(c),
    ']': (c) => this.#fecharGrupo(c),
    '}': (c) => this.#fecharGrupo(c),
    ',': (c) => this.#virgula(c),
  }

  ler(): string[] {
    while (this.#i < this.#texto.length) {
      const c = this.#texto[this.#i] ?? ''
      const tratar = this.#tratadores[c] ?? ((outro: string) => this.#comum(outro))
      tratar(c)
    }
    // No fim da linha os grupos que ficaram abertos (a condição continua na linha de baixo) fecham de dentro para fora.
    while (this.#grupos.length > 0) {
      this.#fechar(this.#topo(), this.#fim, this.#grupos.length === 1)
      this.#grupos.pop()
    }
    return this.#achados.sort((a, b) => a.de - b.de).map((achado) => achado.texto)
  }

  #topo(): GrupoDeTermos {
    return this.#grupos[this.#grupos.length - 1] as GrupoDeTermos
  }

  #comum(c: string): void {
    if (!/\s/.test(c)) this.#recente += c
    this.#i += 1
  }

  #aspas(): void {
    this.#i = fimDoTextoEntreAspas(this.#texto, this.#i)
    this.#recente += "'"
  }

  /** Modelo de texto: o que está dentro, `${}` incluído, não é termo. */
  #modelo(): void {
    let j = this.#i + 1
    while (j < this.#texto.length && this.#texto[j] !== '`') j += this.#texto[j] === '\\' ? 2 : 1
    this.#i = j + 1
    this.#recente += "'"
  }

  #barra(): void {
    const proximo = this.#texto[this.#i + 1]
    const depoisDeEspaco = this.#i === 0 || /\s/.test(this.#texto[this.#i - 1] ?? '')
    if (proximo === '/' && depoisDeEspaco) {
      this.#fim = this.#i
      this.#i = this.#texto.length
    } else if (proximo === '*') {
      const fim = this.#texto.indexOf('*/', this.#i + 2)
      this.#i = fim === -1 ? this.#texto.length : fim + 2
    } else if (proximo !== '/' && ANTES_DE_REGEX.test(this.#recente.slice(-8))) {
      this.#i = fimDaExpressaoRegular(this.#texto, this.#i)
      this.#recente += 'r'
    } else this.#comum('/')
  }

  #logico(c: string): void {
    if (this.#texto[this.#i + 1] !== c) return this.#comum(c)
    if (this.#texto[this.#i + 2] === '=') this.#i += 3
    else {
      const grupo = this.#topo()
      this.#cortar(grupo, this.#i, this.#i + 2)
      grupo.logico = true
      this.#i += 2
    }
    this.#recente += c
  }

  #abrir(c: string): void {
    const chamada = c === '(' && /(?:^|[^\w$])(?:and|or)$/.test(this.#texto.slice(0, this.#i))
    this.#grupos.push({ de: this.#i + 1, chamada, logico: false, operandos: [] })
    this.#i += 1
    this.#recente += c
  }

  #fecharGrupo(c: string): void {
    if (this.#grupos.length > 1) {
      this.#fechar(this.#topo(), this.#i, false)
      this.#grupos.pop()
    }
    this.#i += 1
    this.#recente += c
  }

  #virgula(c: string): void {
    const grupo = this.#topo()
    if (grupo.chamada) this.#cortar(grupo, this.#i, this.#i + 1)
    else {
      // Fora de and/or a vírgula separa argumentos, ou propriedades: cada pedaço é um grupo à parte.
      this.#fechar(grupo, this.#i, this.#grupos.length === 1)
      grupo.de = this.#i + 1
    }
    this.#i += 1
    this.#recente += c
  }

  #cortar(grupo: GrupoDeTermos, ate: number, proximo: number): void {
    grupo.operandos.push({ de: grupo.de, ate })
    grupo.de = proximo
  }

  /** O grupo acaba em `ate`: com dois operandos ou mais, cada um vira um termo. */
  #fechar(grupo: GrupoDeTermos, ate: number, ehTopo: boolean): void {
    const operandos = [...grupo.operandos, { de: grupo.de, ate }]
    const termos = operandos
      .map((operando, indice) => ({ de: operando.de, texto: this.#termo(grupo, operando, indice, operandos.length - 1, ehTopo) }))
      .filter((termo) => termo.texto !== '')
    if (termos.length >= 2) this.#achados.push(...termos)
    grupo.operandos = []
    grupo.logico = false
  }

  #termo(grupo: GrupoDeTermos, operando: { de: number; ate: number }, indice: number, ultimo: number, ehTopo: boolean): string {
    let termo = this.#texto.slice(operando.de, operando.ate)
    if (ehTopo && indice === 0) termo = soOTermo(termo)
    if (ehTopo && indice === ultimo) termo = termo.replace(/[\s,;{]+$/, '')
    if (grupo.logico && indice === ultimo) termo = termo.replace(/\s\?\s[\s\S]*$/, '')
    return termo.trim()
  }
}

/**
 * Os termos de uma linha com vários: os argumentos de `and(...)` e de `or(...)`, e os dois lados de `&&` e de `||`, em cada
 * grupo de parênteses da linha, na ordem em que aparecem (o termo que contém outros vem antes deles). Uma linha com um termo
 * só, ou sem `and`, `or`, `&&` nem `||`, devolve `[]`. Não entram os que estão entre aspas, em modelo de texto, em expressão
 * regular nem em comentário; `||=` e `&&=` não são termo. A linha acaba com grupos abertos (a condição segue na de baixo): eles
 * fecham no fim da linha, de dentro para fora.
 *
 * Limites conhecidos, que a autoconferência 1 do `criar-tasks` manda conferir à mão: (1) o `and(` e o `or(` valem pelo nome, e uma
 * função sua com esse nome também é lida como tal; (2) o `&&` dentro de um `and(` vira mais um termo dele, e não um grupo próprio;
 * (3) o `and(` ou o `or(` com um argumento por linha (`.where(`, `and(`, `eq(t.escolaId, escolaId),`, cada um na sua) não é lido aqui, que
 * lê uma linha por vez: quem o junta é `argumentosDeVariasLinhas`, que olha o arquivo inteiro, e o `--faltando` lista cada linha de argumento
 * (os limites dele estão no comentário dessa função, e o bloco que tira `eq(t.escolaId, escolaId),` de uma consulta cobre o de todas as outras do arquivo);
 * (4) o ternário: `return x ? a && b : c` devolve `x ? a` e `b : c`, porque o corte tira o `? ...` do fim e não o `x ?` do começo.
 */
export function termosDaLinha(texto: string): string[] {
  const aparada = texto.trim()
  return /^(?:\/\/|\/\*|\*)/.test(aparada) ? [] : new LeitorDeTermos(aparada).ler()
}

// ─── O and( e o or( de várias linhas (M4 da retro da X6) ───

/** Um argumento de um `and(` ou de um `or(` que abre e fecha em linhas diferentes, visto pela linha do arquivo que ele toca. */
export interface ArgumentoDeGrupo {
  /** A primeira linha do argumento no arquivo: o que separa dois argumentos de texto igual. */
  de: number
  /** O texto do argumento, sem a vírgula do fim; o de várias linhas, só a primeira linha dele. */
  termo: string
  /** Os outros argumentos do mesmo `and(` ou `or(`, escritos do mesmo jeito, sem os iguais a este. */
  irmaos: string[]
}

interface Argumento {
  de: number
  ate: number
}

interface QuadroDeArgumentos {
  chamada: boolean
  linhaDaAbertura: number
  /** Onde o argumento em leitura começa (o primeiro caractere que não é espaço nem comentário) e onde o último token dele acaba. */
  inicio: number | null
  fim: number
  argumentos: Argumento[]
}

/** O leitor de um arquivo inteiro: um quadro para cada parêntese, colchete ou chave aberto, e as vírgulas de um `and(`/`or(` cortam os argumentos dele. */
class LeitorDeArgumentos {
  readonly #texto: string
  readonly #quadros: QuadroDeArgumentos[] = [{ chamada: false, linhaDaAbertura: 1, inicio: null, fim: 0, argumentos: [] }]
  readonly #mapa = new Map<number, ArgumentoDeGrupo[]>()
  readonly #inicioDeLinha: number[] = [0]
  #i = 0
  #recente = ''

  constructor(texto: string) {
    this.#texto = texto
    for (let j = 0; j < texto.length; j += 1) if (texto[j] === '\n') this.#inicioDeLinha.push(j + 1)
  }

  ler(): Map<number, ArgumentoDeGrupo[]> {
    while (this.#i < this.#texto.length) this.#passo()
    return this.#mapa
  }

  #topo(): QuadroDeArgumentos {
    return this.#quadros[this.#quadros.length - 1] as QuadroDeArgumentos
  }

  /** A linha (a primeira é a 1) do caractere na posição `indice`. */
  #linhaDe(indice: number): number {
    let de = 0
    let ate = this.#inicioDeLinha.length - 1
    while (de < ate) {
      const meio = Math.ceil((de + ate) / 2)
      if ((this.#inicioDeLinha[meio] ?? 0) <= indice) de = meio
      else ate = meio - 1
    }
    return de + 1
  }

  #passo(): void {
    const c = this.#texto[this.#i] ?? ''
    const proximo = this.#texto[this.#i + 1]
    if (/\s/.test(c)) this.#i += 1
    else if (c === '/' && proximo === '/') this.#i = this.#fimDaLinha()
    else if (c === '/' && proximo === '*') this.#i = this.#fimDoComentario()
    else this.#simbolo(c)
  }

  /** O que não é espaço nem comentário: começa o argumento em leitura, e é vírgula, abertura, fecho ou parte de um token. */
  #simbolo(c: string): void {
    const quadro = this.#topo()
    // O fecho do próprio quadro não começa argumento: a vírgula do último argumento deixa `inicio` vazio até ele.
    if (c !== ')' && c !== ']' && c !== '}') quadro.inicio ??= this.#i
    if (c === ',') this.#virgula(quadro)
    else this.#agrupador(c, quadro)
  }

  #agrupador(c: string, quadro: QuadroDeArgumentos): void {
    if (c === '(' || c === '[' || c === '{') this.#abrir(c)
    else if (c === ')' || c === ']' || c === '}') this.#fechar(c)
    else {
      this.#token(c)
      quadro.fim = this.#i
    }
  }

  #fimDaLinha(): number {
    const quebra = this.#texto.indexOf('\n', this.#i)
    return quebra === -1 ? this.#texto.length : quebra
  }

  #fimDoComentario(): number {
    const fim = this.#texto.indexOf('*/', this.#i + 2)
    return fim === -1 ? this.#texto.length : fim + 2
  }

  /** Texto entre aspas, modelo de texto e expressão regular valem por um token só; o resto avança um caractere. */
  #token(c: string): void {
    if (c === "'" || c === '"') {
      this.#i = fimDoTextoEntreAspas(this.#texto, this.#i)
      this.#recente += "'"
    } else if (c === '`') {
      this.#i = fimDoModeloDeTexto(this.#texto, this.#i)
      this.#recente += "'"
    } else if (c === '/' && ANTES_DE_REGEX.test(this.#recente.slice(-8))) {
      this.#i = fimDaExpressaoRegular(this.#texto, this.#i)
      this.#recente += 'r'
    } else {
      this.#i += 1
      this.#recente += c
    }
  }

  #virgula(quadro: QuadroDeArgumentos): void {
    if (quadro.chamada && quadro.inicio !== null) {
      quadro.argumentos.push({ de: quadro.inicio, ate: quadro.fim })
      quadro.inicio = null
    }
    this.#i += 1
    this.#recente += ','
  }

  #abrir(c: string): void {
    const chamada = c === '(' && /(?:^|[^\w$])(?:and|or)$/.test(this.#texto.slice(Math.max(0, this.#i - 4), this.#i))
    this.#quadros.push({ chamada, linhaDaAbertura: this.#linhaDe(this.#i), inicio: null, fim: this.#i + 1, argumentos: [] })
    this.#i += 1
    this.#recente += c
  }

  #fechar(c: string): void {
    if (this.#quadros.length > 1) {
      const quadro = this.#quadros.pop() as QuadroDeArgumentos
      if (quadro.chamada) {
        if (quadro.inicio !== null) quadro.argumentos.push({ de: quadro.inicio, ate: quadro.fim })
        if (quadro.argumentos.length >= 2 && this.#linhaDe(this.#i) !== quadro.linhaDaAbertura) this.#emitir(quadro.argumentos)
      }
      this.#topo().fim = this.#i + 1
    }
    this.#i += 1
    this.#recente += c
  }

  /** O texto do argumento: numa linha só, ele inteiro; em várias, a primeira linha, sem o comentário do fim. */
  #termo(argumento: Argumento, primeira: number, ultima: number): string {
    if (primeira === ultima) return this.#texto.slice(argumento.de, argumento.ate).replace(/\s+/g, ' ').trim()
    return this.#texto.slice(argumento.de, this.#inicioDeLinha[primeira] ?? this.#texto.length).trimEnd().replace(/\s\/\/.*$/, '').trim()
  }

  /**
   * O `and(` ou `or(` que fechou: cada linha de cada argumento entra no mapa, menos a que um grupo de dentro já ocupou (a linha de um
   * `or(` dentro do `and(` é do argumento do `or(`, e a do `or(` que abre e a que fecha são do argumento do `and(`). Limite: o `or(` de dentro
   * com o primeiro argumento na linha da abertura deixa todas as linhas do argumento `or(...)` ocupadas, e esse argumento não vira item do `and(`.
   */
  #emitir(argumentos: Argumento[]): void {
    const ocupadas = new Set(this.#mapa.keys())
    const vistos = argumentos.map((argumento) => {
      const primeira = this.#linhaDe(argumento.de)
      const ultima = this.#linhaDe(argumento.ate - 1)
      return { primeira, ultima, termo: this.#termo(argumento, primeira, ultima) }
    })
    for (const { primeira, ultima, termo } of vistos) {
      const irmaos = [...new Set(vistos.map((outro) => outro.termo).filter((outro) => outro !== termo))]
      for (let linha = primeira; linha <= ultima; linha += 1) {
        if (!ocupadas.has(linha)) this.#mapa.set(linha, [...(this.#mapa.get(linha) ?? []), { de: primeira, termo, irmaos }])
      }
    }
  }
}

/**
 * Os argumentos de cada `and(` e `or(` que abre e fecha em linhas diferentes, por linha do arquivo (a primeira é a 1): a linha `eq(t.escolaId,
 * escolaId),` de um `and(` com um argumento por linha não tem termo nem condição olhada sozinha, e é a cláusula de escopo da regra 10.
 * A linha de um argumento de várias linhas entra com o argumento todo (o termo dele é a primeira linha), e a de um grupo de dentro com
 * os argumentos do grupo mais interno. O `and(` e o `or(` valem pelo nome, e texto entre aspas, modelo de texto, expressão regular
 * e comentário não contam. Um `and(` de uma linha só, ou com um argumento só, fica de fora: é o caso de `termosDaLinha`.
 *
 * Limites conhecidos, que a autoconferência 1 do `criar-tasks` manda conferir à mão: (1) o `or(` de dentro com o primeiro argumento na linha da
 * abertura (`or(eq(a),` na linha de cima e `eq(b))` na de baixo) ocupa todas as linhas do argumento `or(...)` do `and(` de fora, e esse argumento nunca
 * é listado como item do `and(`; (2) o modelo de texto com crase aninhada dentro de `${}` (`` `a ${x ? `b` : `c`} z` ``) acaba na primeira crase de dentro
 * (`fimDoModeloDeTexto`), e o resto da linha é lido como código; (3) o bloco casa o argumento pelo **texto** (`blocoTiraOArgumento`, como o `blocoTiraOTermo` casa o
 * termo): o que tira o `eq(t.escolaId, escolaId),` de uma consulta tira da lista o argumento igual de todas as outras do mesmo arquivo, e o `and(` com o
 * escopo de tenant da regra 10 pede um bloco por consulta, conferido à mão.
 */
export function argumentosDeVariasLinhas(fonte: string): Map<number, ArgumentoDeGrupo[]> {
  return new LeitorDeArgumentos(fonte).ler()
}

// ─── SQL e Lua em template string (M1 da retro da F2c) ───

const MARCAS_DE_LUA = /\bredis\.p?call\s*\(|\b(?:KEYS|ARGV)\s*\[/
const ANTES_DE_LUA = /\b(?:eval|evalsha|defineCommand)\s*\(|\blua\s*:\s*$/i
const ANTES_DE_SQL = /\b(?:execute|query)\s*\(\s*$/

function modeloDoTemplate(antes: string, corpo: string): ModeloDoTemplate | null {
  const naLinha = antes.slice(antes.lastIndexOf('\n') + 1)
  if (/(?:^|[^\w$])sql(?:\.\w+)?$/.test(antes)) return 'sql'
  if (ANTES_DE_LUA.test(naLinha) || MARCAS_DE_LUA.test(corpo)) return 'lua'
  return ANTES_DE_SQL.test(naLinha) ? 'sql' : null
}

/** A linha de SQL que tem uma condição ou uma comparação: é o que faz valer listar a linha que mistura SQL e TypeScript (`sql\`now()\`` não tem). */
const CONDICAO_DE_SQL = /\b(?:where|and|or|on|case|when|having|exists|not|is|in|between|like|limit|join|union)\b|[=<>]/i

export interface LinhaDeTemplate {
  modelo: ModeloDoTemplate
  /** A linha em que o template abre ou fecha, ou que o tem inteiro: tem TypeScript junto, e continua lida como TypeScript também. */
  mista: boolean
}

interface ModeloEmLeitura {
  /** O que vem antes da crase que abre, para a etiqueta e o `eval(`. */
  antes: string
  abre: number
  corpo: string
  textoPorLinha: Map<number, string>
}

/** O leitor de um arquivo: o código e os templates dele, com a linha em que cada coisa está. */
class LeitorDeTemplates {
  readonly #fonte: string
  readonly #achadas = new Map<number, LinhaDeTemplate>()
  #linha = 1
  #i = 0
  #recente = ''

  constructor(fonte: string) {
    this.#fonte = fonte
  }

  readonly #tratadores: Record<string, (c: string) => void> = {
    '\n': () => {
      this.#linha += 1
      this.#i += 1
    },
    "'": () => this.#aspas(),
    '"': () => this.#aspas(),
    '`': () => this.#modelo(),
    '/': () => this.#barra(),
  }

  ler(): Map<number, LinhaDeTemplate> {
    this.#codigo(false)
    return this.#achadas
  }

  /** Lê o código até o fim do arquivo, ou, na interpolação `${}`, até a chave que a fecha. */
  #codigo(deInterpolacao: boolean): void {
    let chaves = 0
    while (this.#i < this.#fonte.length) {
      const c = this.#fonte[this.#i] ?? ''
      if (deInterpolacao && c === '}' && chaves === 0) {
        this.#i += 1
        return
      }
      if (deInterpolacao) chaves += saldoDeChaves(c)
      const tratar = this.#tratadores[c] ?? ((outro: string) => this.#comum(outro))
      tratar(c)
    }
  }

  #comum(c: string): void {
    if (!/\s/.test(c)) this.#recente += c
    if (this.#recente.length > 64) this.#recente = this.#recente.slice(-16)
    this.#i += 1
  }

  #aspas(): void {
    this.#i = fimDoTextoEntreAspas(this.#fonte, this.#i)
    this.#recente += "'"
  }

  #barra(): void {
    const proximo = this.#fonte[this.#i + 1]
    if (proximo === '/') {
      while (this.#i < this.#fonte.length && this.#fonte[this.#i] !== '\n') this.#i += 1
    } else if (proximo === '*') {
      const fim = this.#fonte.indexOf('*/', this.#i + 2)
      const fechado = fim === -1 ? this.#fonte.length : fim + 2
      this.#linha += this.#fonte.slice(this.#i, fechado).split('\n').length - 1
      this.#i = fechado
    } else if (ANTES_DE_REGEX.test(this.#recente.slice(-8))) {
      this.#i = fimDaExpressaoRegular(this.#fonte, this.#i)
      this.#recente += 'r'
    } else this.#comum('/')
  }

  #modelo(): void {
    const modelo: ModeloEmLeitura = { antes: this.#fonte.slice(Math.max(0, this.#i - 200), this.#i), abre: this.#linha, corpo: '', textoPorLinha: new Map() }
    this.#i += 1
    while (this.#i < this.#fonte.length && this.#fonte[this.#i] !== '`') this.#passoDoModelo(modelo)
    this.#registrar(modelo)
    this.#i += 1
    this.#recente += "'"
  }

  #passoDoModelo(modelo: ModeloEmLeitura): void {
    const c = this.#fonte[this.#i] ?? ''
    if (c === '\\') {
      if (this.#fonte[this.#i + 1] === '\n') this.#linha += 1
      else this.#guardar(modelo, 'x')
      modelo.corpo += ' '
      this.#i += 2
    } else if (c === '$' && this.#fonte[this.#i + 1] === '{') {
      this.#guardar(modelo, 'x')
      modelo.corpo += ' '
      this.#i += 2
      this.#codigo(true)
    } else {
      if (c === '\n') this.#linha += 1
      else this.#guardar(modelo, c)
      modelo.corpo += c
      this.#i += 1
    }
  }

  #guardar(modelo: ModeloEmLeitura, texto: string): void {
    modelo.textoPorLinha.set(this.#linha, (modelo.textoPorLinha.get(this.#linha) ?? '') + texto)
  }

  /** O template acabou: se é de SQL ou de Lua, as linhas dele com texto entram. */
  #registrar(modelo: ModeloEmLeitura): void {
    const dele = modeloDoTemplate(modelo.antes, modelo.corpo)
    if (dele === null) return
    for (const [numero, texto] of modelo.textoPorLinha) {
      if (texto.trim() === '') continue
      const mista = numero === modelo.abre || numero === this.#linha
      if (mista && dele === 'sql' && !CONDICAO_DE_SQL.test(texto)) continue
      this.#achadas.set(numero, { modelo: dele, mista })
    }
  }
}

/** Quanto o caractere muda a conta das chaves abertas na interpolação. */
function saldoDeChaves(c: string): number {
  if (c === '{') return 1
  return c === '}' ? -1 : 0
}

/**
 * As linhas de um arquivo que têm SQL ou Lua de um template string, com o que é cada uma. É SQL o template com a etiqueta `sql`
 * (também `sql.raw`) ou passado a `execute(` e `query(`; é Lua o passado a `eval(`, `evalsha(` ou `defineCommand(`, o da propriedade
 * `lua:` e o que traz `redis.call(`, `KEYS[` ou `ARGV[`. A linha **de dentro** de um template de várias linhas (entre a que abre e a que
 * fecha, com texto) entra sempre; a que abre, a que fecha e a do template de uma linha só têm TypeScript junto (`mista`) e entram
 * quando o Lua tem texto nelas ou o SQL tem uma condição ou comparação. A interpolação `${}` é código. Limite conhecido: o SQL em
 * template sem etiqueta e fora de `execute(` e `query(` não é visto, e uma crase dentro de expressão regular só é lida certa quando a
 * barra vem depois de `(`, `,`, `=`, `:`, `[`, `!`, `&`, `|`, `?`, `{`, `}`, `;` ou `return`.
 */
export function linhasDeTemplateComScript(fonte: string): Map<number, LinhaDeTemplate> {
  return new LeitorDeTemplates(fonte).ler()
}

// ─── A lista do --faltando ───

export interface LinhaSemBloco extends LinhaAcrescentada {
  condicoes: string[]
  /** Quando a linha tem vários termos, o termo deste item: um item por termo. */
  termo?: string
}

/** A linha tem o texto como palavra inteira? `b` não está em `ab` nem em `a.b`; o que não começa nem termina em letra casa de qualquer jeito. */
function contemOTermo(linha: string, termo: string): boolean {
  const comeco = /^[\w$]/.test(termo) ? '(?<![\\w$.])' : ''
  const fim = /[\w$]$/.test(termo) ? '(?![\\w$])' : ''
  return new RegExp(`${comeco}${escapar(termo)}${fim}`).test(linha)
}

/** O motivo só vale para termo de três caracteres ou mais: o `a` ou o `b` de uma crase qualquer não prova nada. */
const MENOR_TERMO_COM_MOTIVO = 3

/** O bloco tira este termo e deixa os outros? Os termos de dentro dele saem com ele, e os que o contêm ou o contêm a ele não são "outros". */
function blocoTiraOTermo(mutacao: Mutacao, termo: string, termos: readonly string[]): boolean {
  if (!mutacao.antes.some((linha) => contemOTermo(linha, termo))) return false
  if (mutacao.depois.some((linha) => contemOTermo(linha, termo))) return false
  const deDentro = termos.filter((outro) => outro !== termo && contemOTermo(termo, outro))
  if (deDentro.some((outro) => mutacao.depois.some((linha) => contemOTermo(linha, outro)))) return false
  const outros = termos.filter((outro) => outro !== termo && !contemOTermo(termo, outro) && !contemOTermo(outro, termo))
  return outros.every((outro) => mutacao.depois.some((linha) => contemOTermo(linha, outro)))
}

/**
 * O que o documento escreve na seção "Mutações", fora dos blocos `mutacao`: é onde mora o motivo de uma linha ou de um termo sem
 * bloco. A "Correção" cita linhas inteiras e termos de passagem, e isso não é motivo.
 */
export function prosaSemBlocos(documento: string): string {
  const secao = /^## Mutações[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(documento)
  return (secao?.[1] ?? '').replace(BLOCO, '')
}

/** A linha de dentro de um template de SQL ou de Lua que carrega código: sem o comentário, o fecho solto e o `end` do Lua. */
function ehCodigoDoTemplate(texto: string): boolean {
  const aparada = texto.trim()
  if (/^(?:--|\/\/)/.test(aparada) || !/[\p{L}\d]/u.test(aparada)) return false
  return !/^(?:end|else|then|do)[\s,;)]*$/i.test(aparada)
}

/** O bloco tira este argumento do `and(` ou do `or(` e deixa os irmãos? Os irmãos moram em outras linhas, e o bloco só não pode tirar nenhum que cite. */
function blocoTiraOArgumento(mutacao: Mutacao, argumento: ArgumentoDeGrupo): boolean {
  const cita = (linhas: readonly string[], texto: string) => linhas.some((linha) => contemOTermo(linha, texto))
  if (!cita(mutacao.antes, argumento.termo) || cita(mutacao.depois, argumento.termo)) return false
  return argumento.irmaos.every((irmao) => !cita(mutacao.antes, irmao) || cita(mutacao.depois, irmao))
}

interface ContextoDoFaltando {
  citadas: ReadonlyMap<string, ReadonlySet<string>>
  mutacoes: readonly Mutacao[]
  cobertoPorMotivo: (termo: string) => boolean
  /** Os argumentos de `and(`/`or(` de várias linhas que já tiveram a vez (`arquivo`, primeira linha e termo): o de várias linhas é um item só. */
  argumentosVistos: Set<string>
}

/** Um item por argumento que a linha toca num `and(`/`or(` de várias linhas e que nem um bloco do mesmo arquivo nem um motivo alcança. */
function itensDosArgumentos(nova: LinhaAcrescentada, condicoes: string[], contexto: ContextoDoFaltando): LinhaSemBloco[] {
  const doArquivo = contexto.mutacoes.filter((mutacao) => mutacao.arquivo === nova.arquivo)
  return (nova.argumentos ?? [])
    .filter((argumento) => {
      const chave = `${nova.arquivo}:${String(argumento.de)}:${argumento.termo}`
      const novo = !contexto.argumentosVistos.has(chave)
      contexto.argumentosVistos.add(chave)
      return novo && !contexto.cobertoPorMotivo(argumento.termo) && !doArquivo.some((mutacao) => blocoTiraOArgumento(mutacao, argumento))
    })
    .map((argumento) => ({ ...nova, condicoes: condicoes.length > 0 ? condicoes : ['termos'], termo: argumento.termo }))
}

/** Um item por termo que nem um bloco do mesmo arquivo nem um motivo alcança. */
function itensPorTermo(nova: LinhaAcrescentada, condicoes: string[], termos: readonly string[], contexto: ContextoDoFaltando): LinhaSemBloco[] {
  const doArquivo = contexto.mutacoes.filter((mutacao) => mutacao.arquivo === nova.arquivo)
  return termos
    .filter((termo) => !contexto.cobertoPorMotivo(termo) && !doArquivo.some((mutacao) => blocoTiraOTermo(mutacao, termo, termos)))
    .map((termo) => ({ ...nova, condicoes, termo }))
}

/** A linha com vários termos: um item por argumento de `and(`/`or(` de várias linhas que ela toca, e um por termo dela. */
function itensDeVariosTermos(nova: LinhaAcrescentada, condicoes: string[], termos: readonly string[], contexto: ContextoDoFaltando): LinhaSemBloco[] {
  return [...itensDosArgumentos(nova, condicoes, contexto), ...itensPorTermo(nova, condicoes.length > 0 ? condicoes : ['termos'], termos, contexto)]
}

/**
 * A linha dentro de um `and(`/`or(` de várias linhas: os argumentos que ela toca e, quando ela só continua um argumento que começou antes
 * (`ids ?? [],` dentro de um `inArray(` quebrado), a condição dela também, como a ferramenta listava antes de juntar as linhas.
 */
function itensDaLinhaDeArgumento(nova: LinhaAcrescentada, argumentos: readonly ArgumentoDeGrupo[], condicoes: string[], alcancada: boolean, contexto: ContextoDoFaltando): LinhaSemBloco[] {
  const doArgumento = itensDosArgumentos(nova, condicoes, contexto)
  const continuacao = argumentos.every((argumento) => argumento.de !== nova.linha)
  return continuacao && condicoes.length > 0 && !alcancada ? [...doArgumento, { ...nova, condicoes }] : doArgumento
}

/** As condições da linha nova: as de TypeScript, e o modelo quando ela traz um template de SQL ou de Lua junto. */
function condicoesDaLinhaNova(nova: LinhaAcrescentada): string[] {
  return [...condicoesDaLinha(nova.texto, nova.arquivo), ...(nova.modelo === undefined ? [] : [nova.modelo])]
}

/**
 * A linha de migration `.sql` com `CHECK (`, `TRIGGER`, `WHEN (` ou `REFERENCES`: um item, ou nenhum se um bloco a alcança. Não é TypeScript: o `||` dela é
 * concatenação e não parte a linha em termos, e o modelo de texto não existe.
 */
function itensDaMigration(nova: LinhaAcrescentada, contexto: ContextoDoFaltando): LinhaSemBloco[] {
  const alcancada = contexto.citadas.get(nova.arquivo)?.has(nova.texto.trim()) === true
  const condicoes = condicoesDaLinha(nova.texto, nova.arquivo)
  return condicoes.length > 0 && !alcancada ? [{ ...nova, condicoes }] : []
}

/** Os itens de uma linha nova: um, um por termo, ou nenhum se um bloco a alcança. */
function itensDaLinha(nova: LinhaAcrescentada, contexto: ContextoDoFaltando): LinhaSemBloco[] {
  const alcancada = contexto.citadas.get(nova.arquivo)?.has(nova.texto.trim()) === true
  if (nova.modelo !== undefined && nova.mista !== true) {
    return ehCodigoDoTemplate(nova.texto) && !alcancada ? [{ ...nova, condicoes: [nova.modelo] }] : []
  }
  const condicoes = condicoesDaLinhaNova(nova)
  const termos = [...new Set(termosDaLinha(nova.texto))]
  if (termos.length >= 2) return itensDeVariosTermos(nova, condicoes, termos, contexto)
  if (nova.argumentos !== undefined) return itensDaLinhaDeArgumento(nova, nova.argumentos, condicoes, alcancada, contexto)
  return condicoes.length > 0 && !alcancada ? [{ ...nova, condicoes }] : []
}

/**
 * As linhas acrescentadas em produção com condição que nenhum bloco alcança. Alcançar é um bloco do **mesmo arquivo**
 * citar o texto da linha (trecho que sai, troca ou serve de contexto): o `.where(and(` do exemplo do `executar-task` é
 * contexto, e é ele que localiza a cláusula que sai.
 *
 * A linha com vários termos (`and(eq(a), eq(b))`, `a && b`, `a || b`) é um item por termo, e o termo só sai da lista com um
 * bloco do mesmo arquivo que o **tire e deixe os outros** (`blocoTiraOTermo`: trocar a linha inteira, ou citá-la como contexto,
 * não alcança termo nenhum), ou com um motivo na seção "Mutações" do documento (`prosaSemBlocos`) cuja crase seja **igual** ao termo: a crase que traz a linha inteira
 * ou um nome maior (`podeEditarTudo` não cobre `podeEditar`) não cobre termo nenhum. A linha de
 * dentro de um template de SQL ou de Lua (`LinhaAcrescentada.modelo`) é listada sem condição de TypeScript, e a mesma regra do bloco
 * a tira da lista; a que tem TypeScript junto (`mista`) é lida também como TypeScript, e leva o modelo entre as condições.
 *
 * A linha de um argumento de `and(`/`or(` de várias linhas (`LinhaAcrescentada.argumentos`) é um item por argumento, o de várias linhas um
 * item só (`blocoTiraOArgumento`): o bloco tira o argumento e não tira nenhum irmão que cite, e os irmãos podem estar em outras linhas.
 */
export function linhasSemBloco(novas: readonly LinhaAcrescentada[], mutacoes: readonly Mutacao[], prosa = ''): LinhaSemBloco[] {
  const citadas = new Map<string, Set<string>>()
  for (const mutacao of mutacoes) {
    const doArquivo = citadas.get(mutacao.arquivo) ?? new Set<string>()
    for (const linha of mutacao.antes) doArquivo.add(linha)
    citadas.set(mutacao.arquivo, doArquivo)
  }
  const emCrases = new Set([...prosa.matchAll(/`([^`\n]+)`/g)].map((achado) => (achado[1] ?? '').trim()))
  const contexto: ContextoDoFaltando = {
    citadas,
    mutacoes,
    cobertoPorMotivo: (termo) => termo.length >= MENOR_TERMO_COM_MOTIVO && emCrases.has(termo),
    argumentosVistos: new Set<string>(),
  }
  return novas
    .filter((nova) => ehArquivoDoFaltando(nova.arquivo))
    .flatMap((nova) => (ehMigrationSql(nova.arquivo) ? itensDaMigration(nova, contexto) : itensDaLinha(nova, contexto)))
    .sort((a, b) => (a.arquivo === b.arquivo ? a.linha - b.linha : a.arquivo < b.arquivo ? -1 : 1))
}

/**
 * O que a árvore acrescentou em produção e em `tools/` em relação ao HEAD: o diff dos versionados e todas as linhas dos arquivos
 * novos. A linha que cai dentro de um template string de SQL ou de Lua do arquivo como está agora leva o `modelo` (`linhasDeTemplateComScript`).
 */
export function linhasNovasDaArvore(raiz: string): LinhaAcrescentada[] {
  const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const novas = linhasAcrescentadas(git('diff', '-U0', '--no-color', '--no-ext-diff', '--no-renames', 'HEAD', '--', 'apps', 'packages', 'tools', 'infra/scripts'))
  for (const arquivo of git('ls-files', '--others', '--exclude-standard', '-z', '--', 'apps', 'packages', 'tools', 'infra/scripts').split('\0')) {
    if (arquivo === '') continue
    const linhas = readFileSync(join(raiz, arquivo), 'utf8').split('\n')
    if (linhas.at(-1) === '') linhas.pop()
    linhas.forEach((texto, indice) => novas.push({ arquivo, linha: indice + 1, texto }))
  }
  const doFaltando = novas.filter((nova) => ehArquivoDoFaltando(nova.arquivo))
  const lidos = new Map(
    [...new Set(doFaltando.map((nova) => nova.arquivo))].filter((arquivo) => !ehMigrationSql(arquivo)).map((arquivo) => {
      const fonte = readFileSync(join(raiz, arquivo), 'utf8')
      return [arquivo, { templates: linhasDeTemplateComScript(fonte), argumentos: argumentosDeVariasLinhas(fonte) }] as const
    }),
  )
  return doFaltando.map((nova) => {
    const doArquivo = lidos.get(nova.arquivo)
    const doTemplate = doArquivo?.templates.get(nova.linha)
    const argumentos = doArquivo?.argumentos.get(nova.linha)
    const comTemplate = doTemplate === undefined ? nova : { ...nova, modelo: doTemplate.modelo, mista: doTemplate.mista }
    return argumentos === undefined ? comTemplate : { ...comTemplate, argumentos }
  })
}

/** O texto do `--faltando`: a lista, ou a frase de que não falta nada. Só informa: quem decide é o `test-engineer`. */
export function relatorioDoFaltando(faltando: readonly LinhaSemBloco[], documento: string): string {
  if (faltando.length === 0) return `Nenhuma linha nova de produção com condição fica sem bloco em ${documento}.\n`
  const linhas = faltando.map(
    (nova) => `  ${nova.arquivo}:${String(nova.linha)}  [${nova.condicoes.join(' ')}]  ${nova.texto.trim()}${nova.termo === undefined ? '' : `  (termo \`${nova.termo}\`)`}`,
  )
  return `Linhas novas de produção com condição que nenhum bloco de ${documento} alcança (${String(faltando.length)}):\n${linhas.join('\n')}\n`
}

/** O `--faltando` de um documento já lido, como o comando e o portão da tarefa o imprimem: os blocos e a prosa do documento contra as linhas novas da árvore. */
export function faltandoDoDocumento(raiz: string, texto: string, documento: string): string {
  return relatorioDoFaltando(linhasSemBloco(linhasNovasDaArvore(raiz), lerMutacoes(texto).mutacoes, prosaSemBlocos(texto)), documento)
}

// Chamado como supervisor (`rodarCalado`), este arquivo não é módulo: roda o comando e sai com o código da corrida.
if (process.argv[2] === MARCA_DO_SUPERVISOR) {
  // prazo, espera, [`--restaurar` destino origem], `--`, e o comando.
  const argumentosDoSupervisor = process.argv.slice(3)
  const separador = argumentosDoSupervisor.indexOf('--')
  const [prazo = '0', espera = '0', ...opcoes] = argumentosDoSupervisor.slice(0, separador)
  const comando = argumentosDoSupervisor.slice(separador + 1)
  const codigo = await supervisionar(comando, Number(prazo), Number(espera))
  // Com o grupo do teste já acabado: o teste não lê mais a fonte, e o portão (vivo ou morto por Ctrl-C) a encontra como era.
  if (opcoes[0] === '--restaurar') restaurarOArquivo(opcoes[1] ?? '', opcoes[2] ?? '')
  process.exit(codigo)
}

/**
 * O `--alternativas` de um documento já lido: nos arquivos que o diff tocou, o que cada bloco do documento deixa no fonte. O import é tardio
 * porque o `alternativas.ts` lê a árvore do TypeScript, e a cópia do supervisor não o alcança (`copiaDoSupervisor`).
 */
export async function alternativasDoDocumento(raiz: string, texto: string, documento: string): Promise<string> {
  const { alternativasSemBloco, relatorioDasAlternativas } = await import('./alternativas.ts')
  const { mutacoes } = lerMutacoes(texto)
  const tocadas = new Map<string, Set<number>>()
  for (const { arquivo, linha } of linhasNovasDaArvore(raiz)) {
    if (/\.[cm]?[jt]sx?$/.test(arquivo)) tocadas.set(arquivo, (tocadas.get(arquivo) ?? new Set<number>()).add(linha))
  }
  const arquivos = [...tocadas].map(([arquivo, linhas]) => {
    const fonte = readFileSync(join(raiz, arquivo), 'utf8')
    const mutadas = mutacoes
      .filter((mutacao) => mutacao.arquivo === arquivo)
      .flatMap((mutacao) => {
        const aplicada = aplicarMutacao(fonte, mutacao)
        return 'mutado' in aplicada ? [aplicada.mutado] : []
      })
    return { arquivo, fonte, tocadas: linhas, mutadas }
  })
  return relatorioDasAlternativas(alternativasSemBloco(arquivos), documento)
}

// `node tools/processo/mutacoes.ts --faltando|--alternativas <documento>`: só imprimem, e saem 0 também quando a lista não vem.
const CONFERENCIAS = new Map<string, { oQue: string; listar: (raiz: string, texto: string, documento: string) => string | Promise<string> }>([
  ['--faltando', { oQue: 'as linhas sem bloco', listar: faltandoDoDocumento }],
  ['--alternativas', { oQue: 'as alternativas sem bloco', listar: alternativasDoDocumento }],
])
const conferencia = CONFERENCIAS.get(process.argv[2] ?? '')
if (conferencia && resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const documento = process.argv[3]
  if (!documento) {
    process.stderr.write(`uso: node tools/processo/mutacoes.ts ${process.argv[2] ?? ''} <tasks/.../documento.md>\n`)
    process.exit(2)
  }
  const raizDaArvore = process.env['CLAUDE_PROJECT_DIR'] ?? process.cwd()
  // Sem `await` no topo do módulo: quem importa este arquivo não espera por uma conferência que é só do comando.
  void Promise.resolve()
    .then(() => conferencia.listar(raizDaArvore, readFileSync(join(raizDaArvore, documento), 'utf8'), documento))
    .then(
      (saida) => process.stdout.write(saida),
      (erro: unknown) => process.stdout.write(`não foi possível listar ${conferencia.oQue} (${(erro as Error).message})\n`),
    )
}
