// O driver de merge `documento` (X9, RF11; `techspec.md` §5.3), para os cinco documentos do `.gitattributes`. O git o chama na
// raiz do checkout, como `node tools/processo/git-hooks/juncao-de-documento.ts %O %A %B %L` (gravado pelo `prepare`): o resultado
// vai para o `%A`, e a saída diferente de 0 é conflito. `%A` é o lado daqui; `%B` é o que chega (a `develop`, no `trazer`).
//
// Só se resolve sozinho o trecho em que **os dois lados apenas inseriram**, com o que chega antes; se isso poria texto entre uma
// tabela e a linha daqui que a continuava, o trecho fica em conflito. Depois se confere o documento
// inteiro: linha de tabela, título ou `D<n>` que não se repetia em nenhum dos lados e passou a se repetir vira conflito, com as
// duas marcadas. É o que impede o mapa de dados de `docs/lgpd.md` de ganhar o mesmo dado duas vezes sem ninguém ver (regra 20).
//
// O mesmo arquivo é o driver `diario`, do `_journal.json` das migrations (RF9), com `diario` como quinto argumento: as entradas de
// quem chega vão antes das daqui, cada uma uma vez.
//
// Sem trava de "fui eu que fui chamado": driver que não roda e sai 0 daria o lado daqui por resolvido, e o outro se perderia.
//
// Limites: a tabela é a linha que começa com `|`; renomear o título sob o qual ela está a torna outra para a conferência, e o
// cerco de código é o de três crases ou tis. **Só linha de tabela, título e `D<n>` são conferidos.** O resto que os dois inserem
// entra duas vezes sem aviso: a prosa igual no mesmo ponto; a mesma entidade escrita pelas duas specs dentro de um cerco de
// código (onde ficam as de `docs/modelo-de-dados.md`); e dois parágrafos "Revista em" sob a mesma decisão, mesmo que se
// contradigam. Quem revisa o merge lê esses trechos.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

interface Conflito {
  daqui: string[]
  base: string[]
  deLa: string[]
}

/** Uma linha já resolvida, ou um conflito que o driver não resolve. */
type Trecho = string | Conflito

// Marcador longo na saída intermediária: nenhuma linha de documento se confunde com ele. O do resultado é o `%L` do git.
const TAMANHO_INTERNO = 32
const marca = (sinal: string, tamanho: number): string => sinal.repeat(tamanho)

/** O `git merge-file --diff3`, lido em linhas e conflitos. */
function juntarPeloGit(base: string, daqui: string, deLa: string): Trecho[] {
  const saida = spawnSync(
    'git',
    ['merge-file', '-p', '--diff3', `--marker-size=${String(TAMANHO_INTERNO)}`, '-L', 'daqui', '-L', 'base', '-L', 'deLa', daqui, base, deLa],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  const trechos: Trecho[] = []
  let conflito: Conflito | null = null
  let lado: keyof Conflito = 'daqui'
  for (const linha of saida.stdout.split('\n')) {
    if (linha === `${marca('<', TAMANHO_INTERNO)} daqui`) {
      conflito = { daqui: [], base: [], deLa: [] }
      lado = 'daqui'
    } else if (conflito === null) trechos.push(linha)
    else if (linha === `${marca('|', TAMANHO_INTERNO)} base`) lado = 'base'
    else if (linha === marca('=', TAMANHO_INTERNO)) lado = 'deLa'
    else if (linha === `${marca('>', TAMANHO_INTERNO)} deLa`) {
      trechos.push(conflito)
      conflito = null
    } else conflito[lado].push(linha)
  }
  // O `merge-file` sai com o número de conflitos. Diferente de 0 sem conflito lido é falha dele (sem saída nenhuma) ou documento em
  // CRLF, cujas marcas terminam em `\r` e passariam por texto.
  if (saida.status !== 0 && trechos.every((trecho) => typeof trecho === 'string')) throw new Error(`git merge-file sem conflito que se leia: ${saida.stderr}`)
  return trechos
}

const ehDeTabela = (linha: string): boolean => /^\s*\|/.test(linha)

/** Juntar poria o texto de quem chega entre a tabela e a linha daqui que a continuava: ela sairia da tabela dela, calada. */
const tiraDaTabela = ({ daqui, deLa }: Conflito): boolean => daqui.slice(0, 1).some(ehDeTabela) && !deLa.every(ehDeTabela)

/** Os dois só inseriram (nada da base no trecho): entram os dois, o de quem chega antes. */
const resolverInsercoes = (trechos: Trecho[]): Trecho[] =>
  trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))

/** A célula ou o título sem negrito, código, espaço repetido e diferença de maiúscula. */
const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').replace(/\s+/g, ' ').toLowerCase()

/** A chave da linha de tabela: a primeira célula até o primeiro `(`, `:` ou `;`. */
function chaveDaCelula(linha: string): string {
  const celula = linha.split('|')[1] ?? ''
  return (normalizar(celula).split(/[(:;]/)[0] ?? '').trim()
}

/**
 * A chave de cada linha do documento que não pode se repetir, ou `null`: o título (`#`), o `D<n>` que abre uma decisão, e a
 * linha de uma tabela, que vale só dentro dela (o título acima e o cabeçalho dizem qual é).
 */
function chaves(linhas: string[]): (string | null)[] {
  let cercado = false
  let titulo = ''
  let tabela: string | null = null
  return linhas.map((linha) => {
    if (/^\s*(```|~~~)/.test(linha)) {
      cercado = !cercado
      return null
    }
    if (cercado) return null
    if (ehDeTabela(linha)) {
      if (tabela === null) {
        tabela = `${titulo}\n${normalizar(linha)}`
        return null
      }
      const chave = chaveDaCelula(linha)
      return chave === '' ? null : `linha\n${tabela}\n${chave}`
    }
    tabela = null
    if (/^#{1,6} /.test(linha)) {
      titulo = normalizar(linha)
      return `titulo\n${titulo}`
    }
    const decisao = /^\*\*(D\d+)\b/.exec(linha)?.[1]
    return decisao === undefined ? null : `decisao\n${decisao}`
  })
}

/** Quantas vezes cada chave aparece. */
function contar(daLeitura: (string | null)[]): Map<string, number> {
  const contagem = new Map<string, number>()
  for (const chave of daLeitura) if (chave !== null) contagem.set(chave, (contagem.get(chave) ?? 0) + 1)
  return contagem
}

/**
 * As posições, em `trechos`, das linhas cuja chave se repete no resultado e não se repetia em nenhum dos dois lados. O resultado
 * se lê duas vezes, com um lado de cada conflito por vez: a cópia que só está num deles conta, e a linha que os dois alteraram
 * não conta duas vezes.
 */
function repetidas(trechos: Trecho[], entradas: string[][]): Set<number> {
  const dosLados = entradas.map((linhas) => contar(chaves(linhas)))
  const posicoes = (['daqui', 'deLa'] as const).flatMap((lado) => {
    const leitura = trechos.flatMap((trecho, posicao) => (typeof trecho === 'string' ? [{ linha: trecho, posicao }] : trecho[lado].map((linha) => ({ linha, posicao }))))
    const doResultado = chaves(leitura.map((item) => item.linha))
    const noResultado = contar(doResultado)
    return leitura.flatMap(({ posicao }, indice) => {
      // A linha sem chave vale `''`, que a contagem nunca tem.
      const chave = doResultado[indice] ?? ''
      const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.every((dele) => (dele.get(chave) ?? 0) <= 1)
      return nova ? [posicao] : []
    })
  })
  return new Set(posicoes)
}

/** A linha repetida, entre marcas de conflito. A que já está dentro de um conflito fica como está: ele já a marca. */
function marcar(trecho: Trecho, tamanho: number): Trecho[] {
  if (typeof trecho !== 'string') return [trecho]
  const rotulo = 'repetida neste documento depois do merge'
  return [`${marca('<', tamanho)} ${rotulo}`, trecho, marca('=', tamanho), `${marca('>', tamanho)} ${rotulo}`]
}

const escreverConflito = (conflito: Conflito, tamanho: number): string[] => [
  `${marca('<', tamanho)} daqui`,
  ...conflito.daqui,
  `${marca('|', tamanho)} base`,
  ...conflito.base,
  marca('=', tamanho),
  ...conflito.deLa,
  `${marca('>', tamanho)} de lá`,
]

/**
 * O diário das migrations, juntado por entrada (a `tag`) contra a base: a que um lado apagou ou renomeou sai, a que um lado
 * mudou vale como ele a deixou, e a mudada de dois jeitos é conflito.
 */
function juntarDiarios(base: string, daqui: string, deLa: string): string {
  const [antes, nosso, deles] = [base, daqui, deLa].map((arquivo) => JSON.parse(readFileSync(arquivo, 'utf8')) as { entries: { tag: string }[] })
  const porTag = (diario: typeof antes) => new Map(diario?.entries.map((entrada) => [entrada.tag, JSON.stringify(entrada)]))
  const [naBase, noNosso, noDeles] = [porTag(antes), porTag(nosso), porTag(deles)]
  const entries = [...new Set([...noDeles.keys(), ...noNosso.keys()])].flatMap((tag) => {
    const [b, n, d] = [naBase.get(tag), noNosso.get(tag), noDeles.get(tag)]
    if (n !== d && n !== b && d !== b) throw new Error(`a entrada ${tag} do diário mudou dos dois lados`)
    const vale = n === b ? d : n
    return vale === undefined ? [] : [JSON.parse(vale) as { tag: string }]
  })
  return JSON.stringify({ ...nosso, entries }, null, 2)
}

/** Grava a junção em `daqui`; devolve se sobrou conflito. */
function juntarDocumentos(base: string, daqui: string, deLa: string, tamanho: number): boolean {
  const entradas = [daqui, deLa].map((arquivo) => readFileSync(arquivo, 'utf8').split('\n'))
  const trechos = resolverInsercoes(juntarPeloGit(base, daqui, deLa))
  const marcadas = repetidas(trechos, entradas)
  const resultado = trechos.flatMap((trecho, posicao) => (marcadas.has(posicao) ? marcar(trecho, tamanho) : [trecho]))
  writeFileSync(daqui, resultado.flatMap((trecho) => (typeof trecho === 'string' ? [trecho] : escreverConflito(trecho, tamanho))).join('\n'))
  return trechos.some((trecho) => typeof trecho !== 'string') || marcadas.size > 0
}

const [base = '', daqui = '', deLa = '', marcador = '', tipo = ''] = process.argv.slice(2)
const tamanho = Number(marcador)
try {
  if (tipo === 'diario') writeFileSync(daqui, juntarDiarios(base, daqui, deLa))
  else process.exitCode = juntarDocumentos(base, daqui, deLa, tamanho) ? 1 : 0
} catch (erro) {
  // O `%A` ainda é só o lado daqui: quem o desse por resolvido perderia o outro. Vão os dois, inteiros, entre marcas.
  process.stderr.write(`A junção falhou: ${String(erro)}\n`)
  // O `_journal.json` não termina em quebra de linha: sem ela, a marca grudaria no fim do conteúdo.
  const inteiro = (arquivo: string): Buffer[] => {
    const conteudo = readFileSync(arquivo)
    return conteudo.at(-1) === 10 ? [conteudo] : [conteudo, Buffer.from('\n')]
  }
  writeFileSync(
    daqui,
    Buffer.concat([
      Buffer.from(`${marca('<', tamanho)} daqui\n`),
      ...inteiro(daqui),
      Buffer.from(`${marca('=', tamanho)}\n`),
      ...inteiro(deLa),
      Buffer.from(`${marca('>', tamanho)} de lá\n`),
    ]),
  )
  process.exitCode = 1
}
