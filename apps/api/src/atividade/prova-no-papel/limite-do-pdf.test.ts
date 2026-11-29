import type { Vaga } from '@educa/core'
import { describe, expect, it, vi } from 'vitest'
import { LimiteDoPdf } from './limite-do-pdf.js'

/**
 * Os três limites do PDF dos cadernos (prova-no-papel, 4.0; Tech Spec §7c; regra 80, itens 1, 3 e 7), sem Redis: os dois semáforos são falsos, que contam o que foi tomado e o que foi devolvido. O que fica provado aqui é a **ordem** (instância, usuário, escola) e
 * a **devolução**: a recusa devolve na hora o que já tomou, e `release()` solta as três, uma vez só. A prova com Redis, API e PDF de verdade está em `cadernos.int.test.ts`.
 */

/** Um semáforo falso com `maximo` vagas **por chave** (o usuário ou a escola): guarda quantas estão em uso e quantas vezes cada uma foi devolvida, na ordem em que foram tomadas. */
function semaforo(maximo: number, registro: string[], nome: string) {
  const emUsoPorChave = new Map<string, number>()
  const devolucoes: number[] = []
  return {
    devolucoes,
    emUso: (chave: string) => emUsoPorChave.get(chave) ?? 0,
    semaforo: {
      ocupar: vi.fn((chave: string): Promise<Vaga | undefined> => {
        registro.push(nome)
        const emUso = emUsoPorChave.get(chave) ?? 0
        if (emUso >= maximo) return Promise.resolve(undefined)
        emUsoPorChave.set(chave, emUso + 1)
        const numero = devolucoes.length
        devolucoes.push(0)
        return Promise.resolve({
          release: () => {
            devolucoes[numero] = (devolucoes[numero] ?? 0) + 1
            emUsoPorChave.set(chave, (emUsoPorChave.get(chave) ?? 1) - 1)
            return Promise.resolve()
          },
        })
      }),
    },
  }
}

function montar(porInstancia: number, doUsuario = 1, daEscola = 3) {
  const chamadas: string[] = []
  const usuario = semaforo(doUsuario, chamadas, 'usuario')
  const escola = semaforo(daEscola, chamadas, 'escola')
  const limite = new LimiteDoPdf({ porInstancia, porUsuario: usuario.semaforo, porEscola: escola.semaforo })
  return { limite, usuario, escola, chamadas }
}

const vagas = (tentativa: Awaited<ReturnType<LimiteDoPdf['ocupar']>>) => {
  if (!('vagas' in tentativa)) throw new Error(`recusado: ${tentativa.motivo}`)
  return tentativa.vagas
}

describe('a ordem dos três limites', () => {
  it('a instância cheia recusa antes de olhar o usuário e a escola: nenhum semáforo é consultado', async () => {
    const { limite, usuario, escola, chamadas } = montar(1)
    vagas(await limite.ocupar('u1', 'e1'))
    chamadas.length = 0
    expect(await limite.ocupar('u2', 'e2')).toEqual({ motivo: 'instancia' })
    expect(chamadas).toEqual([])
    expect(usuario.semaforo.ocupar).toHaveBeenCalledTimes(1)
    expect(escola.semaforo.ocupar).toHaveBeenCalledTimes(1)
  })

  it('o usuário vem antes da escola: o usuário no limite é recusado sem consultar a escola', async () => {
    const { limite, chamadas } = montar(5)
    vagas(await limite.ocupar('u1', 'e1'))
    chamadas.length = 0
    expect(await limite.ocupar('u1', 'e1')).toEqual({ motivo: 'usuario' })
    expect(chamadas).toEqual(['usuario'])
  })

  it('com as três vagas livres: instância, usuário e escola, nesta ordem, e o pedido entra', async () => {
    const { limite, chamadas } = montar(5)
    vagas(await limite.ocupar('u1', 'e1'))
    expect(chamadas).toEqual(['usuario', 'escola'])
  })

  it('a escola cheia recusa com o motivo `escola`, depois de o usuário ter vaga', async () => {
    const { limite } = montar(10, 1, 1)
    vagas(await limite.ocupar('u1', 'e1'))
    expect(await limite.ocupar('u2', 'e1')).toEqual({ motivo: 'escola' })
  })
})

describe('a recusa devolve o que já tomou', () => {
  it('a recusa por usuário devolve a vaga da instância: com a instância em 2, o terceiro pedido ainda cabe', async () => {
    const { limite } = montar(2)
    vagas(await limite.ocupar('u1', 'e1'))
    expect(await limite.ocupar('u1', 'e1')).toEqual({ motivo: 'usuario' })
    vagas(await limite.ocupar('u2', 'e2'))
  })

  it('a recusa por escola devolve a vaga do usuário (uma vez) e a da instância', async () => {
    const { limite, usuario } = montar(2, 1, 1)
    vagas(await limite.ocupar('u1', 'e1'))
    expect(await limite.ocupar('u2', 'e1')).toEqual({ motivo: 'escola' })
    // A vaga que o u2 tomou do usuário voltou, uma vez só.
    expect(usuario.devolucoes).toEqual([0, 1])
    expect(usuario.emUso('u1')).toBe(1)
    expect(usuario.emUso('u2')).toBe(0)
    // E a da instância: com a instância em 2, outra escola ainda entra.
    vagas(await limite.ocupar('u3', 'e3'))
  })

  it('a recusa por instância não toma nem devolve nada nos semáforos', async () => {
    const { limite, usuario, escola } = montar(1)
    vagas(await limite.ocupar('u1', 'e1'))
    await limite.ocupar('u2', 'e2')
    expect(usuario.devolucoes).toEqual([0])
    expect(escola.devolucoes).toEqual([0])
  })
})

describe('liberar solta as três, uma vez só', () => {
  it('as vagas do usuário e da escola voltam, e a da instância também: o mesmo usuário entra de novo', async () => {
    const { limite, usuario, escola } = montar(1)
    await vagas(await limite.ocupar('u1', 'e1')).release()
    expect(usuario.devolucoes).toEqual([1])
    expect(escola.devolucoes).toEqual([1])
    vagas(await limite.ocupar('u1', 'e1'))
  })

  it('a segunda chamada não devolve de novo: a vaga de outro pedido não é solta por ela', async () => {
    const { limite, usuario, escola } = montar(2)
    const primeira = vagas(await limite.ocupar('u1', 'e1'))
    vagas(await limite.ocupar('u2', 'e2'))
    await primeira.release()
    await primeira.release()
    expect(usuario.devolucoes).toEqual([1, 0])
    expect(escola.devolucoes).toEqual([1, 0])
    // A instância tem 1 de 2 em uso: um pedido cabe, e o seguinte não (se a segunda chamada tivesse decrementado de novo, caberiam dois).
    vagas(await limite.ocupar('u3', 'e3'))
    expect(await limite.ocupar('u4', 'e4')).toEqual({ motivo: 'instancia' })
  })

  it('a devolução que falha não deixa a vaga da instância presa: o erro sobe, e o próximo pedido cabe', async () => {
    const vagaQueLanca: Vaga = { release: () => Promise.reject(new Error('Redis fora')) }
    const limite = new LimiteDoPdf({
      porInstancia: 1,
      porUsuario: { ocupar: () => Promise.resolve(vagaQueLanca) },
      porEscola: { ocupar: () => Promise.resolve({ release: () => Promise.resolve() }) },
    })
    const presa = vagas(await limite.ocupar('u1', 'e1'))
    await expect(presa.release()).rejects.toThrow('Redis fora')
    vagas(await limite.ocupar('u1', 'e1'))
  })
})

describe('o erro entre as tomadas', () => {
  it('o semáforo da escola que lança devolve a vaga do usuário e a da instância, e o erro sobe', async () => {
    const chamadas: string[] = []
    const usuario = semaforo(1, chamadas, 'usuario')
    const limite = new LimiteDoPdf({ porInstancia: 1, porUsuario: usuario.semaforo, porEscola: { ocupar: () => Promise.reject(new Error('Redis fora')) } })
    await expect(limite.ocupar('u1', 'e1')).rejects.toThrow('Redis fora')
    expect(usuario.devolucoes).toEqual([1])
    // A instância voltou: com o teto em 1, o pedido seguinte chega ao semáforo, em vez de ser recusado por ela.
    await expect(limite.ocupar('u1', 'e1')).rejects.toThrow('Redis fora')
    expect(usuario.devolucoes).toEqual([1, 1])
  })

  it('o semáforo do usuário que lança devolve a vaga da instância, e o erro sobe', async () => {
    const limite = new LimiteDoPdf({ porInstancia: 1, porUsuario: { ocupar: () => Promise.reject(new Error('Redis fora')) }, porEscola: { ocupar: () => Promise.resolve(undefined) } })
    await expect(limite.ocupar('u1', 'e1')).rejects.toThrow('Redis fora')
    await expect(limite.ocupar('u1', 'e1')).rejects.toThrow('Redis fora')
  })
})
