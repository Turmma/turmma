import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { FUNCOES, type ChaveDeFuncao } from '@educa/shared'
import { raizRepositorio } from '../ci/executar.ts'

/**
 * Guarda "a AIA diz como suspender a função" (D60; regra 70, itens 5, 6 e 6a; agentes, RF18). Para cada chave de `FUNCOES` com `altoRisco`, a AIA
 * que o mapa de `docs/aia/README.md` aponta tem a seção "Suspensão numa escola" com uma tabela `Situação | Comportamento | Prova` e as três linhas
 * que a escola pergunta (a suspensão da coordenação, a da Turmma e o incidente). Toda linha dessa tabela prova o que diz: aponta arquivo que existe,
 * e o caso dentro dele quando cita um, ou diz "leitura do código" com o motivo.
 *
 * Só lê o arquivo que o mapa nomeia e o que a prova cita, nunca varre `docs/aia/`: `docs/aia/ouro-retido/` é do `conformidade-reviewer` e o texto
 * dele não pode passar por aqui. O caminho que a prova cita é conferido na forma em que está escrito: com `.`, `..` ou barra no começo, a guarda recusa
 * sem ler, para o lote retido não entrar por outra grafia do caminho.
 *
 * O limite que ela declara: `sinais_para_o_professor` e `resumo_e_alerta` dividem `sinais-e-alertas.md`, e a guarda confere a mesma seção para as duas.
 * Se a tabela perder o que diz de uma delas, a outra e a marca F9 seguram o resultado; quem confere qual das duas está dita é a revisão.
 */

export const CAMINHO_DO_MAPA = 'docs/aia/README.md'
export const PASTA_DAS_AIAS = 'docs/aia'
/** O lote retido não é prova de nada: o texto dele não entra no contexto de quem escreve (`executar-task`, passo 3). */
export const PASTA_DO_LOTE_RETIDO = 'docs/aia/ouro-retido/'
export const TITULO_DA_SECAO = 'Suspensão numa escola'
/** O trecho do título da seção do README que traz o mapa. */
export const TITULO_DO_MAPA = 'chave → arquivo'
export const COLUNAS_DA_TABELA = ['Situação', 'Comportamento', 'Prova'] as const
/** As três linhas que a tabela tem, pelo começo da primeira coluna. */
export const LINHAS_DA_TABELA = ['Suspensão da coordenação', 'Suspensão da Turmma', 'Incidente'] as const
/** Funções cuja seção não deixa nada por fazer: um "Falta:" ali é suspensão escrita pela metade. */
export const SEM_FALTA = ['adaptacao', 'resumo_e_alerta'] as const satisfies readonly ChaveDeFuncao[]
/** Os sinais do Tutor dependem da F9 (agentes, PRD §3): a seção diz isso, nesta marca. */
export const MARCA_DA_F9 = '**[pendente]** F9'
export const CHAVE_DA_F9: ChaveDeFuncao = 'sinais_para_o_professor'
const MARCA_DO_CASO = ' › '
const PALAVRAS_DO_MOTIVO = 3

/** O que a guarda lê do repositório: o caminho é sempre a partir da raiz. */
export interface Leitor {
  existe(caminho: string): boolean
  ler(caminho: string): string | undefined
}

export function chavesDeAltoRisco(): ChaveDeFuncao[] {
  return (Object.keys(FUNCOES) as ChaveDeFuncao[]).filter((chave) => FUNCOES[chave].altoRisco)
}

export function leitorDoRepositorio(): Leitor {
  return {
    existe: (caminho) => existsSync(join(raizRepositorio, caminho)),
    ler: (caminho) => (existsSync(join(raizRepositorio, caminho)) ? readFileSync(join(raizRepositorio, caminho), 'utf8') : undefined),
  }
}

interface LinhaDoTexto {
  texto: string
  /** Dentro de bloco de código: não vale como título nem como tabela. */
  cercada: boolean
}

function linhasDe(conteudo: string): LinhaDoTexto[] {
  let cercada = false
  return conteudo.split('\n').map((texto) => {
    if (/^\s*```/.test(texto)) {
      cercada = !cercada
      return { texto, cercada: true }
    }
    return { texto, cercada }
  })
}

/** O título de uma linha fora de bloco de código: o nível (o número de `#`) e o texto, sem o número da seção na frente. */
function tituloDe(linha: LinhaDoTexto): { nivel: number; texto: string } | undefined {
  if (linha.cercada) return undefined
  const marcas = /^#+/.exec(linha.texto)?.[0] ?? ''
  const resto = linha.texto.slice(marcas.length)
  if (marcas === '' || !/^\s/.test(resto)) return undefined
  return { nivel: marcas.length, texto: resto.trim().replace(/^\d+(\.\d+)*\s+/, '') }
}

/** As linhas de uma seção pelo título, até o próximo título do mesmo nível ou acima. */
function secaoDe(linhas: readonly LinhaDoTexto[], ehOTitulo: (texto: string) => boolean): LinhaDoTexto[] | undefined {
  let nivel = 0
  const corpo: LinhaDoTexto[] = []
  for (const linha of linhas) {
    const titulo = tituloDe(linha)
    if (nivel === 0) {
      if (titulo !== undefined && ehOTitulo(titulo.texto)) nivel = titulo.nivel
      continue
    }
    if (titulo !== undefined && titulo.nivel <= nivel) break
    corpo.push(linha)
  }
  return nivel === 0 ? undefined : corpo
}

const celulas = (texto: string): string[] => texto.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((celula) => celula.trim())
const semMarcacao = (texto: string): string => texto.replaceAll('*', '').trim()

/** As tabelas de uma seção: cada uma é um cabeçalho e as linhas de dado, sem a linha de separação. */
function tabelasDe(secao: readonly LinhaDoTexto[]): string[][][] {
  const tabelas: string[][][] = []
  let atual: string[][] = []
  for (const linha of secao) {
    if (!linha.cercada && linha.texto.trimStart().startsWith('|')) {
      atual.push(celulas(linha.texto))
      continue
    }
    if (atual.length > 0) tabelas.push(atual)
    atual = []
  }
  if (atual.length > 0) tabelas.push(atual)
  return tabelas.map((tabela) => tabela.filter((linha) => !linha.every((celula) => /^:?-{3,}:?$/.test(celula))))
}

/** O mapa chave → arquivo do README: chave e arquivo, cada um entre crases, em tabela sob o título do mapa. */
export function mapaDoReadme(readme: string): Map<string, string> | undefined {
  const secao = secaoDe(linhasDe(readme), (titulo) => titulo.includes(TITULO_DO_MAPA))
  if (secao === undefined) return undefined
  const mapa = new Map<string, string>()
  for (const tabela of tabelasDe(secao)) {
    for (const [chave = '', arquivo = ''] of tabela.slice(1)) {
      mapa.set(chave.replaceAll('`', ''), arquivo.replaceAll('`', ''))
    }
  }
  return mapa
}

/** Um caminho de arquivo: tem pasta e extensão. O nome solto, a rota e o identificador não são. */
const PARECE_CAMINHO = /^[\w@./-]*\/[\w@./-]+\.\w+$/

/** O que está errado no arquivo que a prova cita (e no caso dentro dele, se cita um). Lista vazia: está certo. */
function problemasDoArquivoCitado(arquivo: string, resto: readonly string[], caso: string, leitor: Leitor): string[] {
  const forma = posix.normalize(arquivo)
  if (forma !== arquivo || forma.split('/').includes('..') || forma.startsWith('/')) {
    return [`a prova cita ${arquivo}, e o caminho tem de ser a partir da raiz, sem "." nem ".."`]
  }
  if (arquivo.startsWith(PASTA_DO_LOTE_RETIDO)) {
    return [`a prova cita ${arquivo}, e o lote retido não é prova`]
  }
  const conteudo = leitor.ler(arquivo)
  if (conteudo === undefined) {
    return [`a prova cita ${arquivo}, que não existe`]
  }
  if (resto.length > 0 && caso === '') return [`a prova cita ${arquivo} com o caso vazio`]
  if (!conteudo.includes(caso)) return [`a prova cita o caso "${caso}", que não está em ${arquivo}`]
  return []
}

/** O motivo que vem depois de "leitura do código": tem de ter palavras, fora o que está entre crases. */
function problemasDoMotivo(depois: string): string[] {
  const motivo = depois
    .replace(/`[^`]*`/g, '')
    .replace(/[*:;,.()]/g, ' ')
    .match(/\S+/g)
  if ((motivo?.length ?? 0) < PALAVRAS_DO_MOTIVO) return ['"leitura do código" sem o motivo: diga o que o código faz ou não faz']
  return []
}

/** O que a coluna "Prova" de uma linha diz, ou o que está errado nela. */
function problemasDaProva(prova: string, leitor: Leitor): string[] {
  const problemas: string[] = []
  let referencias = 0
  for (const [, trecho = ''] of prova.matchAll(/`([^`]+)`/g)) {
    const [arquivo = '', ...resto] = trecho.split(MARCA_DO_CASO)
    const caso = resto.join(MARCA_DO_CASO).replace(/(…|\.\.\.)$/, '').trim()
    if (!PARECE_CAMINHO.test(arquivo)) continue
    referencias += 1
    problemas.push(...problemasDoArquivoCitado(arquivo, resto, caso, leitor))
  }
  const leitura = /leitura do código/i.exec(prova)
  if (leitura !== null) {
    referencias += 1
    problemas.push(...problemasDoMotivo(prova.slice(leitura.index + leitura[0].length)))
  }
  if (referencias === 0) problemas.push('a prova não aponta arquivo nem diz "leitura do código"')
  return problemas
}

/** O que a seção diz além da tabela: o "Falta:" onde a função fecha a suspensão, e a marca da F9 nos sinais do Tutor. */
function problemasDasMarcas(chave: ChaveDeFuncao, aia: string, secao: readonly LinhaDoTexto[]): string[] {
  const problemas: string[] = []
  const texto = secao.filter((linha) => !linha.cercada).map((linha) => linha.texto).join('\n')
  if ((SEM_FALTA as readonly string[]).includes(chave) && /Falta\*{0,2}:/.test(texto)) problemas.push(`${chave}: a seção de ${aia} deixa algo por fazer ("Falta:"), e esta função fecha a suspensão`)
  if (chave === CHAVE_DA_F9 && !texto.includes(MARCA_DA_F9)) problemas.push(`${chave}: a seção de ${aia} não marca os sinais do Tutor com ${MARCA_DA_F9}`)
  return problemas
}

function problemasDaSecao(chave: ChaveDeFuncao, aia: string, conteudo: string, leitor: Leitor): string[] {
  const secao = secaoDe(linhasDe(conteudo), (titulo) => titulo === TITULO_DA_SECAO)
  if (secao === undefined) return [`${chave}: ${aia} não tem a seção "${TITULO_DA_SECAO}"`]
  const problemas: string[] = []
  const linhasDaTabela = tabelasDe(secao)
    .filter(([cabecalho = []]) => COLUNAS_DA_TABELA.every((coluna, indice) => semMarcacao(cabecalho[indice] ?? '').toLowerCase() === coluna.toLowerCase()))
    .flatMap((tabela) => tabela.slice(1))
  for (const nome of LINHAS_DA_TABELA) {
    if (!linhasDaTabela.some(([situacao = '']) => semMarcacao(situacao).startsWith(nome))) problemas.push(`${chave}: a tabela de ${aia} não tem a linha "${nome}"`)
  }
  for (const [situacao = '', , prova = ''] of linhasDaTabela) {
    for (const problema of problemasDaProva(prova, leitor)) problemas.push(`${chave}: ${aia}, linha "${semMarcacao(situacao).slice(0, 40)}": ${problema}`)
  }
  return [...problemas, ...problemasDasMarcas(chave, aia, secao)]
}

/** O que está errado na entrada de uma função de alto risco no mapa, ou na AIA para onde ele aponta. */
function problemasDaChave(chave: ChaveDeFuncao, arquivo: string | undefined, leitor: Leitor): string[] {
  if (arquivo === undefined) {
    return [`${chave}: função de alto risco fora do mapa de ${CAMINHO_DO_MAPA}`]
  }
  if (!/^[\w-]+\.md$/.test(arquivo)) {
    return [`${chave}: o mapa aponta "${arquivo}", que não é um arquivo de ${PASTA_DAS_AIAS}/`]
  }
  const caminho = `${PASTA_DAS_AIAS}/${arquivo}`
  const conteudo = leitor.ler(caminho)
  if (conteudo === undefined) {
    return [`${chave}: o mapa aponta ${caminho}, que não existe`]
  }
  return problemasDaSecao(chave, caminho, conteudo, leitor)
}

/** O que falta para cada função de alto risco ter a suspensão escrita e provada. Lista vazia: todas têm. */
export function problemasDasAias(chaves: readonly ChaveDeFuncao[], leitor: Leitor): string[] {
  if (chaves.length === 0) return ['nenhuma função de alto risco em FUNCOES: o alvo da guarda não existe']
  if (!leitor.existe(PASTA_DAS_AIAS)) return [`${PASTA_DAS_AIAS}/ não existe: o alvo da guarda não existe`]
  const readme = leitor.ler(CAMINHO_DO_MAPA)
  const mapa = readme === undefined ? undefined : mapaDoReadme(readme)
  if (mapa === undefined || mapa.size === 0) return [`${CAMINHO_DO_MAPA} não tem o mapa "${TITULO_DO_MAPA}": o alvo da guarda não existe`]
  const problemas: string[] = []
  for (const chave of mapa.keys()) {
    if (!chaves.includes(chave as ChaveDeFuncao)) problemas.push(`${chave}: o mapa cita uma chave que não é função de alto risco em FUNCOES`)
  }
  for (const chave of chaves) problemas.push(...problemasDaChave(chave, mapa.get(chave), leitor))
  return problemas
}
