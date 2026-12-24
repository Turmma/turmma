import { sql, type SQL } from 'drizzle-orm'
import { TABELAS_AUDITADAS_NA_TROCA_DE_NOME } from '../auditoria/acoes.js'
import { AuditoriaRecorder } from '../auditoria/auditoria-recorder.js'
import type { AutoriaDoCicloDeVida } from '../ciclo-de-vida/ciclo-de-vida.service.js'
import { requireEscolaId } from '../context/context-escola.js'
import type { Database } from '../db/database.js'
import { ESPACO_DO_NOME } from './nome-comparavel.js'

/** O que entra no lugar do nome: o mesmo texto nas oito colunas, para quem lê saber que havia um nome ali. */
export const NOME_REMOVIDO = '[nome removido]'

/** Quantas linhas **examinadas** (não alteradas) cada faixa percorre: a tarefa curta que a janela letiva confere entre uma e outra. */
export const FAIXA_DA_TROCA_DE_NOME = 1000

/**
 * O teto de texto de cada faixa, além do de linhas: o custo do regex cresce com os bytes, e o worker roda com `statement_timeout` de
 * 2 s (regra 80, item 3). Só com as duas caixas, antes do NFD, 1.000 linhas de 12 KB levaram 580 ms e 1.000 de 50 KB passaram de 2 s.
 * Com o padrão de hoje (NFC e NFD, um lookbehind só, os escapes do JSON marcados), o custo de um `update` em `jsonb` de cerca de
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
 * Cada escape do `::text` do `jsonb` e o caractere de controle que fica no lugar dele enquanto o nome é procurado: o texto do
 * JSON não tem controle cru, e nenhum deles é letra nem espaço. Sem isso, a letra do escape é lida como a primeira letra do nome
 * ("Nelson" casa o `\n` seguido de "elson"): a troca quebra o documento, e a eliminação falha em toda tentativa. A barra escrita
 * no texto (`\\`) vem primeiro: só a barra que sobra depois dela abre escape.
 */
const ESCAPES_DO_JSON = [
  ['\\\\', '\u0001'],
  ['\\n', '\u0002'],
  ['\\t', '\u0003'],
  ['\\r', '\u0004'],
  ['\\b', '\u0005'],
  ['\\f', '\u0006'],
] as const
const MARCA_DO_ESCAPE: ReadonlyMap<string, string> = new Map(ESCAPES_DO_JSON)

/**
 * A expressão regular do nome para o Postgres (`regexp_replace` e `~`, sem a flag `i`): **sem caixa** montada letra a
 * letra, e não pela flag, para não depender da configuração de caractere do banco; com **fronteira de palavra**
 * (`Ana Souza` dentro de `Mariana Souza` não casa); espaços do nome casam qualquer espaço, inclusive o que não quebra linha,
 * seguido ou não de outro; e **nas duas formas do acento**, qualquer que seja a do cadastro e a do texto, sem reescrever o resto
 * dele: a letra sem acento vira uma classe (`[aA]`), e a com acento, uma alternação (`(?:é|É|…)`) das duas caixas com o acento na
 * letra (NFC) e à parte (NFD). A letra com dois acentos, que o português não tem, só casa inteira (NFC) ou toda separada (NFD).
 * No `jsonb` o nome é escapado **para JSON antes de virar regex** (`"`, `\`), porque é o `::text` do `jsonb` que se procura, já
 * com as marcas de `ESCAPES_DO_JSON`, e o apóstrofo e o acento saem como estão. Todo metacaractere de regex do nome é escapado.
 */
function padraoDoNome(nome: string, tipo: 'jsonb' | 'text'): string {
  const composto = nome.trim().normalize('NFC')
  const emJson = (): string => JSON.stringify(composto).slice(1, -1).replace(/\\[\\ntrbf]/g, (escape) => MARCA_DO_ESCAPE.get(escape) ?? escape)
  const alvo = (tipo === 'jsonb' ? emJson() : composto).replace(/\s+/gu, ' ')
  let corpo = ''
  for (const letra of alvo) {
    if (letra === ' ') {
      corpo += `${ESPACO_DO_NOME}+`
      continue
    }
    const caixas = [letra, letra.toLowerCase(), letra.toUpperCase()].filter((caixa) => [...caixa].length === 1)
    const formas = [...new Set(caixas.flatMap((caixa) => [caixa, caixa.normalize('NFD')]))]
    // A forma com o acento à parte tem mais de um ponto de código, e não cabe numa classe `[...]`.
    if (formas.some((forma) => [...forma].length > 1)) corpo += `(?:${formas.join('|')})`
    else if (formas.length > 1) corpo += `[${formas.join('')}]`
    else corpo += ESPECIAIS_DO_REGEX.has(letra) ? `\\${letra}` : letra
  }
  return `${ANTES_DO_NOME}${corpo}${tipo === 'jsonb' ? DEPOIS_DO_NOME_EM_JSON : DEPOIS_DO_NOME_EM_TEXTO}`
}

/** A condição que acha o nome no campo e o valor do campo já sem ele, para o `where` e o `set` da mesma instrução. */
export function trocaDoNome(campo: SQL, nome: string, tipo: 'jsonb' | 'text'): { readonly casa: SQL; readonly trocado: SQL } {
  const padrao = padraoDoNome(nome, tipo)
  const lido = tipo === 'jsonb' ? ESCAPES_DO_JSON.reduce((texto, [escape, marca]) => sql`replace(${texto}, ${escape}, ${marca})`, sql`${campo}::text`) : campo
  const semNome = sql`regexp_replace(${lido}, ${padrao}, ${NOME_REMOVIDO}, 'g')`
  const trocado = tipo === 'jsonb' ? sql`${ESCAPES_DO_JSON.reduce((texto, [escape, marca]) => sql`replace(${texto}, ${marca}, ${escape})`, semNome)}::jsonb` : semNome
  return { casa: sql`${lido} ~ ${padrao}`, trocado }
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
    // Nome vazio casaria tudo: nada a procurar.
    if (nome.trim() === '') return { concluida: true, linhas: 0 }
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
