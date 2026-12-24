import { comEspacosSimples, SEPARADORES_DO_NOME } from '@educa/shared'
import { sql, type SQL } from 'drizzle-orm'
import { TABELAS_AUDITADAS_NA_TROCA_DE_NOME } from '../auditoria/acoes.js'
import { AuditoriaRecorder } from '../auditoria/auditoria-recorder.js'
import type { AutoriaDoCicloDeVida } from '../ciclo-de-vida/ciclo-de-vida.service.js'
import { requireEscolaId } from '../context/context-escola.js'
import type { Database } from '../db/database.js'
import { APOSTROFOS_DO_NOME, HIFENS_DO_NOME } from './nome-comparavel.js'

/** O que entra no lugar do nome: o mesmo texto nas oito colunas, para quem lê saber que havia um nome ali. */
export const NOME_REMOVIDO = '[nome removido]'

/** Quantas linhas **examinadas** (não alteradas) cada faixa percorre: a tarefa curta que a janela letiva confere entre uma e outra. */
export const FAIXA_DA_TROCA_DE_NOME = 1000

/**
 * O teto de texto de cada faixa, além do de linhas: o custo do regex cresce com os bytes, e o worker roda com `statement_timeout` de
 * 2 s (regra 80, item 3). Só com as duas caixas, antes do NFD, 1.000 linhas de 12 KB levaram 580 ms e 1.000 de 50 KB passaram de 2 s.
 * Com o padrão de hoje (NFC e NFD, um lookbehind só, os escapes do JSON lidos como os caracteres), o custo de um `update` em `jsonb` de cerca de
 * 4 MB cresce com o tamanho do nome e com as vezes que ele aparece por linha (o Postgres refaz o lookbehind do começo do texto a
 * cada uma). Numa máquina sob carga: 0,05 s (o nome que não aparece), 0,7 s (12 letras, 90 vezes), 1,7 s (55 letras, 68 vezes) e
 * 3,7 a 4,1 s (cerca de 200 letras, 12 a 19 vezes), que **passa dos 2 s** e falha o job em toda tentativa. É improvável em texto
 * real, e está no `TODO.md` ("Medir a faixa da troca de nome na VPS"). A faixa sempre leva ao menos uma linha.
 */
export const ORCAMENTO_DA_FAIXA_EM_BYTES = 4 * 1024 * 1024

/** Uma coluna de texto livre onde o nome do titular pode ter sido escrito por uma pessoa ou gerado pela IA. */
export interface ColunaDaTroca {
  readonly tabela: 'execucao_agente' | 'consumo_ia' | 'artefato' | 'thread_agente' | 'mensagem_agente' | 'entrega'
  readonly coluna: string
  /** `jsonb` é trocado pelo texto dele e volta a `jsonb` (o resultado tem de ser JSON válido); `text` é trocado direto. */
  readonly tipo: 'jsonb' | 'text'
  /** A coluna aceita nulo: a faixa lê só as linhas com texto, pelo índice parcial de texto não nulo da 0036. */
  readonly anulavel: boolean
  /**
   * O tamanho máximo que o check da tabela aceita (`artefato_titulo_preenchido`, `entrega_justificativa_preenchida`): o
   * `[nome removido]` é mais comprido que um nome curto, e o texto que ficaria acima do limite é cortado, em vez de o check
   * derrubar a faixa e, com ela, a eliminação inteira.
   */
  readonly limite?: number
}

/**
 * As colunas de texto livre da troca de nome, na ordem em que são percorridas (Tech Spec do F3, seção 5, "Eliminação",
 * etapa 2). O tema do professor e o texto do modelo (`execucao_agente.entrada`, `consumo_ia`), o que o Assistente produziu e
 * o professor aprovou (`artefato`), o título e as mensagens da conversa do professor com o Assistente (`thread_agente`,
 * `mensagem_agente`) e a justificativa de quem rejeitou uma entrega (`entrega.justificativa`).
 *
 * **Ficam de fora, de propósito:** `incidente` e `incidente_escola` (o texto é da nossa equipe, e a regra "nenhum dado de
 * titular" é disciplina de quem escreve: runbook, "Ao registrar o incidente"); a conversa do Tutor e os sinais (a
 * conversa do aluno sai por inteiro com o `on delete cascade` da eliminação dele); a lista de nomes e a matrícula (saem
 * pelo ciclo de vida); o texto livre da contestação do vínculo (sai no encerramento do ano); o registro da aula
 * (`aula.conteudo`, F2b: a professora pode ter escrito o nome de um aluno, e o texto sai na virada do ano, na mesma transação que
 * encerra o ano, como o da contestação: o nome eliminado não passa dela); e o complemento do pedido
 * (nunca existe). **O nome anterior a uma correção não é procurado** (Tech Spec, seção 13).
 */
export const COLUNAS_DA_TROCA_DE_NOME: readonly ColunaDaTroca[] = [
  { tabela: 'execucao_agente', coluna: 'entrada', tipo: 'jsonb', anulavel: false },
  { tabela: 'consumo_ia', coluna: 'entrada', tipo: 'jsonb', anulavel: true },
  { tabela: 'consumo_ia', coluna: 'saida', tipo: 'jsonb', anulavel: true },
  { tabela: 'artefato', coluna: 'titulo', tipo: 'text', anulavel: false, limite: 160 },
  { tabela: 'artefato', coluna: 'conteudo', tipo: 'jsonb', anulavel: false },
  { tabela: 'thread_agente', coluna: 'titulo', tipo: 'text', anulavel: false, limite: 80 },
  { tabela: 'mensagem_agente', coluna: 'conteudo', tipo: 'jsonb', anulavel: false },
  { tabela: 'entrega', coluna: 'justificativa', tipo: 'text', anulavel: true, limite: 500 },
]

/** O que o alvo da troca diz ao job: de quem é o nome, de qual pedido e quem assina. */
export interface PedidoDeTroca {
  readonly pedidoId: string
  /** O nome completo atual do titular, sem tratamento: a troca o escapa para regex e para JSON. */
  readonly nome: string
  /** Quem assina cada `titular.nome_trocado`: a pessoa do contexto, ou a rotina. */
  readonly autoria: AutoriaDoCicloDeVida
  /** `true` quando a janela letiva abriu: conferida **antes de cada faixa**, e a troca para sem erro. */
  readonly janelaAberta: () => boolean
  /** Linhas examinadas por faixa. Só o teste troca. */
  readonly faixa?: number
}

export interface ResultadoDaTroca {
  /** `false`: a janela abriu no meio, e o que já foi trocado fica. Quem chama não elimina e deixa o pedido `agendado`. */
  readonly concluida: boolean
  /** Quantas linhas mudaram, no total. Nunca por tabela: a coordenação não recebe a contagem (RF15). */
  readonly linhas: number
}

const registro = new AuditoriaRecorder()
const ESPECIAIS_DO_REGEX = new Set([...'\\^$.|?*+()[]{}'])
const AUDITADAS: ReadonlySet<string> = new Set(TABELAS_AUDITADAS_NA_TROCA_DE_NOME)

/** O que é parte de uma palavra: letra, número, `_` e o acento à parte do NFD (U+0300 a U+036F), que o `[[:alnum:]]` não inclui. */
const DA_PALAVRA = '[[:alnum:]_\u0300-\u036f]'
/** Fronteira de palavra antes e depois do nome. */
const ANTES_DO_NOME = `(?<!${DA_PALAVRA})`
const DEPOIS_DO_NOME_EM_TEXTO = `(?!${DA_PALAVRA})`
/** Em JSON, o nome que é o fim de uma **chave** (`"tipo":`) não é trocado: a chave faz parte do formato, e o check do tipo a exige. */
const DEPOIS_DO_NOME_EM_JSON = `(?!${DA_PALAVRA})(?!"[[:space:]]*:)`

/**
 * O que fica no lugar da barra escrita no texto (`\\` no `::text` do `jsonb`) enquanto o nome é procurado: um não caractere do
 * Unicode, reservado para uso interno de programa. Não é letra nem espaço, e os 31 controles já têm dono (`ESCAPES_DO_JSON`).
 */
const MARCA_DA_BARRA = '\ufdd0'

/** Os controles que o `::text` do `jsonb` escreve com uma letra. Os outros saem como `\u00XX`. */
const ESCAPES_CURTOS: ReadonlyMap<number, string> = new Map([
  [8, '\\b'],
  [9, '\\t'],
  [10, '\\n'],
  [12, '\\f'],
  [13, '\\r'],
])

/**
 * Cada escape do `::text` do `jsonb` e o caractere que fica no lugar dele enquanto o nome é procurado: os 31 controles voltam a
 * ser o que são, e a busca no documento lê o mesmo que no texto solto. A quebra de linha e a tabulação separam as palavras do
 * nome, e a letra ou o último dígito do escape não é lido como parte dele ("Nelson" não casa o `\n` seguido de "elson"). O texto
 * do `jsonb` não tem controle cru, e por isso a volta é exata, salvo para o texto que já traga um dos não caracteres usados como
 * marca: na linha trocada, o U+FDD0 volta como barra, e o U+FDD1 a U+FDD5, como a letra (o documento segue válido). A barra
 * escrita no texto vem primeiro: só a barra que sobra depois dela abre escape. A aspa (`\"`) fica como está: solta, fecharia o
 * texto do documento.
 */
const ESCAPES_DO_JSON: ReadonlyArray<readonly [escrito: string, lido: string]> = [
  ['\\\\', MARCA_DA_BARRA],
  ...Array.from({ length: 31 }, (_, indice) => {
    const codigo = indice + 1
    return [ESCAPES_CURTOS.get(codigo) ?? `\\u${codigo.toString(16).padStart(4, '0')}`, String.fromCharCode(codigo)] as const
  }),
]

/**
 * A quebra de linha ou a tabulação que chegou como texto, a barra e a letra: a letra vira uma marca (outro não caractere), que
 * não é parte de palavra e separa as do nome, e volta a ser a letra depois. A barra fica onde está.
 */
const LETRAS_DEPOIS_DA_BARRA: ReadonlyMap<string, string> = new Map([
  ['n', '\ufdd1'],
  ['t', '\ufdd2'],
  ['r', '\ufdd3'],
  ['b', '\ufdd4'],
  ['f', '\ufdd5'],
])

type Troca = readonly [escrito: string, lido: string]

/** A barra escrita no texto como a procura a lê: no `jsonb`, a marca dela; no texto solto, ela mesma. */
const barraLida = (tipo: 'jsonb' | 'text'): string => (tipo === 'jsonb' ? MARCA_DA_BARRA : '\\')

/** As trocas que marcam a letra depois da barra, a mesma no texto lido e no nome procurado. */
const marcasDasLetras = (tipo: 'jsonb' | 'text'): Troca[] => [...LETRAS_DEPOIS_DA_BARRA].map(([letra, marca]) => [`${barraLida(tipo)}${letra}`, `${barraLida(tipo)}${marca}`])

/**
 * As formas em que uma letra pode estar escrita: a composta (NFC), a toda separada (NFD) e, na letra de dois acentos ("ễ"), com
 * um deles na letra e o outro à parte. Só entra a que o Unicode lê como a mesma letra.
 */
function formasDaLetra(letra: string): string[] {
  const separada = letra.normalize('NFD')
  const [base = '', ...acentos] = separada
  const pelaMetade = acentos.map((acento, i) => `${(base + acento).normalize('NFC')}${acentos.filter((_, j) => j !== i).join('')}`)
  return [letra, separada, ...pelaMetade.filter((forma) => forma.normalize('NFC') === letra.normalize('NFC'))]
}

/** O pedaço da expressão que casa uma letra do nome: qualquer grafia do apóstrofo ou do hífen, as duas caixas e as formas do acento. */
function pedacoDaLetra(letra: string): string {
  const grafias = [APOSTROFOS_DO_NOME, HIFENS_DO_NOME].find((iguais) => iguais.includes(letra))
  if (grafias !== undefined) return `[${grafias}]`
  const caixas = [letra, letra.toLowerCase(), letra.toUpperCase()].filter((caixa) => [...caixa].length === 1)
  const formas = [...new Set(caixas.flatMap(formasDaLetra))]
  // A forma com o acento à parte tem mais de um ponto de código, e não cabe numa classe `[...]`.
  if (formas.some((forma) => [...forma].length > 1)) return `(?:${formas.join('|')})`
  if (formas.length > 1) return `[${formas.join('')}]`
  return ESPECIAIS_DO_REGEX.has(letra) ? `\\${letra}` : letra
}

/**
 * A expressão regular do nome para o Postgres (`regexp_replace` e `~`, sem a flag `i`): **sem caixa** montada letra a
 * letra, e não pela flag, para não depender da configuração de caractere do banco; com **fronteira de palavra**
 * (`Ana Souza` dentro de `Mariana Souza` não casa); espaços do nome casam qualquer espaço ou controle (`SEPARADORES_DO_NOME`),
 * seguido ou não de outro; o apóstrofo e o hífen, qualquer grafia deles; e **o acento nas formas de `formasDaLetra`** (na letra
 * de dois acentos, os dois soltos na ordem trocada não casam: `TODO.md`), qualquer que seja a do cadastro e a do texto, sem
 * reescrever o resto dele: a letra sem acento vira uma classe (`[aA]`), e a
 * com acento, uma alternação (`(?:é|É|…)`) das duas caixas.
 *
 * **A barra escrita no texto** separa as palavras como um espaço, sozinha ("Ana\Souza") ou com a letra `n`, `t`, `r`, `b` ou `f`
 * (`LETRAS_DEPOIS_DA_BARRA`). O nome que
 * começa por essa letra, logo depois da barra, casa também a marca dela: "\nelson" é "Nelson" depois de uma barra.
 *
 * No `jsonb` a procura é no `::text` já lido por `ESCAPES_DO_JSON`: do nome, só a barra vira a marca e a aspa é escapada, e o
 * controle fica cru. O nome que tem a barra e a letra é marcado como o texto. Todo metacaractere de regex do nome é escapado.
 * Um lookbehind só e nenhum grupo de captura: o grupo, com o segundo ramo nos espaços, dobrava o custo do nome comprido
 * (`ORCAMENTO_DA_FAIXA_EM_BYTES`).
 */
function padraoDoNome(nome: string, tipo: 'jsonb' | 'text'): string {
  const composto = comEspacosSimples(nome)
  const comoNoDocumento = (): string => composto.replaceAll('\\', MARCA_DA_BARRA).replaceAll('"', '\\"')
  const escritoNaColuna = tipo === 'jsonb' ? comoNoDocumento() : composto
  const alvo = marcasDasLetras(tipo).reduce((texto, [escrito, marca]) => texto.replaceAll(escrito, marca), escritoNaColuna)
  const separador = `[${SEPARADORES_DO_NOME}${tipo === 'jsonb' ? MARCA_DA_BARRA : '\\\\'}${[...LETRAS_DEPOIS_DA_BARRA.values()].join('')}]`
  const partes = [...alvo].map((letra) => (letra === ' ' ? `${separador}+` : pedacoDaLetra(letra)))
  const marcaDoComeco = LETRAS_DEPOIS_DA_BARRA.get(alvo.charAt(0).toLowerCase())
  if (marcaDoComeco !== undefined) partes[0] = `(?:${String(partes[0])}|${marcaDoComeco})`
  return `${ANTES_DO_NOME}${partes.join('')}${tipo === 'jsonb' ? DEPOIS_DO_NOME_EM_JSON : DEPOIS_DO_NOME_EM_TEXTO}`
}

/** A condição que acha o nome no campo e o valor do campo já sem ele, para o `where` e o `set` da mesma instrução. */
export function trocaDoNome(campo: SQL, nome: string, tipo: 'jsonb' | 'text'): { readonly casa: SQL; readonly trocado: SQL } {
  const padrao = padraoDoNome(nome, tipo)
  const trocas: readonly Troca[] = [...(tipo === 'jsonb' ? ESCAPES_DO_JSON : []), ...marcasDasLetras(tipo)]
  const texto = tipo === 'jsonb' ? sql`${campo}::text` : campo
  // Os 26 controles que saem como `\u00XX` são raros: os `replace` deles só rodam no documento que tem algum, e não nos 4 MB de toda faixa.
  const semRaros = trocas.filter(([escrito]) => !escrito.startsWith('\\u'))
  const conformeODocumento = (montar: (lista: typeof trocas) => SQL): SQL =>
    tipo === 'jsonb' ? sql`case when strpos(${texto}, ${'\\u00'}) > 0 then ${montar(trocas)} else ${montar(semRaros)} end` : montar(trocas)
  const lido = conformeODocumento((lista) => lista.reduce((valor, [escrito, marca]) => sql`replace(${valor}, ${escrito}, ${marca})`, texto))
  const semNome = sql`regexp_replace(${lido}, ${padrao}, ${NOME_REMOVIDO}, 'g')`
  // Na ordem contrária: a barra é a primeira a ser lida e a última a voltar.
  const devolvido = conformeODocumento((lista) => lista.reduceRight((valor, [escrito, marca]) => sql`replace(${valor}, ${marca}, ${escrito})`, semNome))
  return { casa: sql`${lido} ~ ${padrao}`, trocado: tipo === 'jsonb' ? sql`${devolvido}::jsonb` : devolvido }
}

/** Os `id`s da faixa que cabem no orçamento de bytes, em ordem: ao menos o primeiro, e nenhum que faça a soma passar dele. */
function idsDentroDoOrcamento(linhas: ReadonlyArray<{ id: string; bytes: number }>): string[] {
  const ids: string[] = []
  let somados = 0
  for (const { id, bytes } of linhas) {
    if (ids.length > 0 && somados + bytes > ORCAMENTO_DA_FAIXA_EM_BYTES) break
    ids.push(id)
    somados += bytes
  }
  return ids
}

/**
 * A troca do nome completo do aluno por `[nome removido]` nos textos livres da escola do contexto (F3, tarefa 15.0; RF15;
 * Tech Spec do F3, seção 5, "Eliminação", etapa 2; regra 20, itens 15 e 19). Só o nome **completo** e **atual**: o primeiro nome
 * sozinho fica, e o nome anterior a uma correção não é procurado (seção 13).
 *
 * - **Faixas de `FAIXA_DA_TROCA_DE_NOME` linhas examinadas** e de até `ORCAMENTO_DA_FAIXA_EM_BYTES` de texto (ao menos uma linha), por `id`, num índice `(escola_id, id)` parcial de texto não
 *   nulo: cada faixa é uma transação curta (um `select` das linhas e um `update` das que casam), e **a janela letiva é
 *   conferida antes de cada uma**. A faixa em que ninguém casou também avança o cursor, e é por isso que o tempo de uma
 *   faixa não depende de quantas linhas mudaram.
 * - **Cada linha alterada de execução, consumo, artefato e entrega grava `titular.nome_trocado`** (a tabela, o id e o
 *   pedido), na mesma transação da faixa, a partir do `returning`: o que a IA gerou e o professor aprovou fica registrado
 *   por linha (regra 70, item 6). A conversa do professor é trocada sem entrada por linha.
 * - **O resultado tem de ser JSON válido**: o `::jsonb` do `update` falha a faixa, e com ela o job, se a troca quebrou o
 *   documento; o job repete e o alerta de 48 h aparece. A fronteira de palavra e a recusa de trocar uma chave protegem o
 *   caso comum.
 * - **Idempotente:** o que já foi trocado não casa mais. A noite seguinte, depois de uma interrupção pela janela, recomeça da
 *   primeira faixa e só altera o que sobrou.
 * - A escola vem do contexto, nunca do argumento; toda instrução leva `escola_id`.
 */
export class TrocaDeNome {
  constructor(private readonly banco: Database) {}

  async trocar({ pedidoId, nome, autoria, janelaAberta, faixa = FAIXA_DA_TROCA_DE_NOME }: PedidoDeTroca): Promise<ResultadoDaTroca> {
    const escolaId = requireEscolaId()
    // Nome sem letra (só espaço ou controle) casaria tudo: nada a procurar.
    if (comEspacosSimples(nome) === '') return { concluida: true, linhas: 0 }
    let linhas = 0
    // Uma entrada de auditoria por linha, mesmo quando duas colunas dela mudam (`consumo_ia.entrada` e `.saida`, `artefato.titulo` e `.conteudo`).
    const auditadas = new Set<string>()
    for (const coluna of COLUNAS_DA_TROCA_DE_NOME) {
      let depoisDe: string | undefined
      for (;;) {
        if (janelaAberta()) return { concluida: false, linhas }
        const faixaFeita = await this.banco.transaction(async (tx) => {
          const examinadas = await tx.execute<{ id: string; bytes: number }>(this.#examinar(coluna, escolaId, depoisDe, faixa))
          if (examinadas.rows.length === 0) return { ultimo: undefined, fim: true, alteradas: 0 }
          const ids = idsDentroDoOrcamento(examinadas.rows)
          const alteradas = await tx.execute<{ id: string }>(this.#trocar(coluna, escolaId, ids, nome))
          if (AUDITADAS.has(coluna.tabela)) {
            const tabela = coluna.tabela as (typeof TABELAS_AUDITADAS_NA_TROCA_DE_NOME)[number]
            const novas = alteradas.rows.map(({ id }) => id).filter((id) => !auditadas.has(`${tabela}/${id}`))
            for (const id of novas) await registro.save(tx, 'titular.nome_trocado', { entidadeId: id, depois: { tabela, pedidoId }, ...autoria })
            // Só marca depois de gravar: a faixa que desfaz (transação) não deixa a linha como já assinada.
            for (const id of novas) auditadas.add(`${tabela}/${id}`)
          }
          // Fim só quando a faixa veio curta **e** nada dela ficou de fora pelo orçamento: o cursor é o último `id` que entrou.
          return { ultimo: ids[ids.length - 1], fim: ids.length === examinadas.rows.length && examinadas.rows.length < faixa, alteradas: alteradas.rows.length }
        })
        linhas += faixaFeita.alteradas
        if (faixaFeita.fim || faixaFeita.ultimo === undefined) break
        depoisDe = faixaFeita.ultimo
      }
    }
    return { concluida: true, linhas }
  }

  /** Os `id`s da próxima faixa: as linhas da escola com texto, depois do cursor, em ordem de `id`. */
  #examinar(coluna: ColunaDaTroca, escolaId: string, depoisDe: string | undefined, faixa: number): SQL {
    const tabela = sql.identifier(coluna.tabela)
    const campo = sql.identifier(coluna.coluna)
    return sql`
      select id, octet_length(${campo}::text) as bytes from ${tabela}
      where escola_id = ${escolaId}
        ${depoisDe === undefined ? sql`` : sql`and id > ${depoisDe}::uuid`}
        ${coluna.anulavel ? sql`and ${campo} is not null` : sql``}
      order by id
      limit ${faixa}
    `
  }

  /** A troca nas linhas da faixa que casam com o nome, devolvendo as que mudaram. */
  #trocar(coluna: ColunaDaTroca, escolaId: string, ids: readonly string[], nome: string): SQL {
    const tabela = sql.identifier(coluna.tabela)
    const campo = sql.identifier(coluna.coluna)
    const lista = `{${ids.join(',')}}`
    const { casa, trocado } = trocaDoNome(sql`${campo}`, nome, coluna.tipo)
    const limite = coluna.limite
    return sql`
      update ${tabela} set ${campo} = ${limite === undefined ? trocado : sql`left(${trocado}, ${limite})`}
      where escola_id = ${escolaId} and id = any(${lista}::uuid[]) and ${casa}
      returning id
    `
  }
}
