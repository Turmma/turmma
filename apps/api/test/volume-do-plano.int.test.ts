import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import { SessaoFixtures } from './sessao.fixture.js'
import { LINHAS_DO_VOLUME, semearVolumeDoPlano, tirarAsOutrasEscolas } from './volume-do-plano.fixture.js'

describe('a bancada de volume do plano', () => {
  const bancada = new SessaoFixtures()

  afterAll(async () => {
    await bancada.fechar()
  })

  it('fora de uma transação recusa antes de apagar ou gravar linha no banco compartilhado', async () => {
    const conexao = await bancada.pool.connect()
    /** Só o controle de transação chega ao banco: o que apagaria ou gravaria fica anotado e não roda, para a bancada sem a recusa deixar este caso vermelho sem apagar nada. */
    const escritas: string[] = []
    const cliente = {
      query: async (texto: string, valores?: unknown[]) => {
        if (/^(savepoint|release|set local)/.test(texto)) return conexao.query(texto, valores)
        escritas.push(texto.slice(0, 40))
        return { rowCount: LINHAS_DO_VOLUME, rows: [{ antes: 39 }] }
      },
    }
    const onde = { escolaId: randomUUID(), anoLetivoId: randomUUID(), turmaId: randomUUID(), disciplinaId: randomUUID(), autorId: randomUUID() }
    try {
      await expect(tirarAsOutrasEscolas(cliente, onde.escolaId, ['vinculo'])).rejects.toMatchObject({ code: '25P01' })
      await expect(semearVolumeDoPlano(cliente, onde, ['vinculo'])).rejects.toMatchObject({ code: '25P01' })
      expect(escritas).toEqual([])
    } finally {
      conexao.release()
    }
  })
})
