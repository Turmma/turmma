import { sql, type AnyColumn, type SQL } from 'drizzle-orm'

/**
 * O que separa as palavras de um nome, como classe de regex do Postgres: o `[[:space:]]` dele e os espaços que não quebram
 * linha, que ele não inclui e o cadastro aceita. São os do `\s` do JavaScript, que a expressão da troca de nome lê no nome.
 */
export const ESPACO_DO_NOME = '[[:space:]\u00a0\u2007\u202f\ufeff]'

/**
 * O nome como as comparações o leem, no banco: o acento numa forma só (NFC ou NFD são o mesmo nome), os espaços seguidos como
 * um, sem espaço nas pontas e sem caixa. É a mesma leitura da troca de nome: o que ela casa, o homônimo vê e a busca acha.
 */
export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> => sql<string>`lower(btrim(regexp_replace(normalize(${nome}, NFC), ${`${ESPACO_DO_NOME}+`}, ' ', 'g')))`
