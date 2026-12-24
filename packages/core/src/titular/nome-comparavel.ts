import { SEPARADORES_DO_NOME } from '@educa/shared'
import { sql, type AnyColumn, type SQL } from 'drizzle-orm'

/** As grafias do apóstrofo de "d'Ávila": o do teclado, os tipográficos que o editor de texto põe no lugar e os acentos usados como ele. */
export const APOSTROFOS_DO_NOME = "'\u2018\u2019\u02bc\u00b4`"

/** As grafias do hífen de um nome composto. O `-` vem primeiro: dentro de `[...]`, é o único lugar em que ele não abre intervalo. */
export const HIFENS_DO_NOME = '-\u2010\u2011\u2013'

const GRAFIAS = `${APOSTROFOS_DO_NOME}${HIFENS_DO_NOME}`
const GRAFIAS_IGUALADAS = `${"'".repeat(APOSTROFOS_DO_NOME.length)}${'-'.repeat(HIFENS_DO_NOME.length)}`

/**
 * O nome como as comparações o leem, no banco: o acento numa forma só (NFC ou NFD são o mesmo nome), o apóstrofo e o hífen
 * numa grafia só, os espaços e controles seguidos (`SEPARADORES_DO_NOME`) como um, sem espaço nas pontas e sem caixa. É a leitura da troca de nome, com
 * uma exceção: a barra escrita no texto ("Ana\Souza", "Ana\nSouza") separa as palavras na troca e não aqui.
 */
export const nomeComparavel = (nome: SQL | AnyColumn): SQL<string> =>
  sql<string>`lower(btrim(regexp_replace(translate(normalize(${nome}, NFC), ${GRAFIAS}, ${GRAFIAS_IGUALADAS}), ${`[${SEPARADORES_DO_NOME}]+`}, ' ', 'g')))`
