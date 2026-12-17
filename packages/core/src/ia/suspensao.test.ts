import { describe, expect, it } from 'vitest'
import { runInContext } from '../context/context.js'
import { InMemorySuspensoes, porFuncaoEData, type SuspensaoVigente } from './suspensao.js'

const ESCOLA_A = 'escola-a'
const ESCOLA_B = 'escola-b'
const naEscola = <T>(escolaId: string, funcao: () => T): T => runInContext({ requisicaoId: 'r', escolaId }, funcao)

const turmma = (funcao: SuspensaoVigente['funcao'], suspensaEm: string, emTodas = false): SuspensaoVigente => ({ origem: 'turmma', funcao, suspensaEm: new Date(suspensaEm), motivo: 'incidente', emTodas })

describe('a ordem das suspensões vigentes (agentes, 1.4)', () => {
  it('por função e, dentro dela, da mais antiga para a mais nova, qualquer que seja a ordem de chegada', () => {
    const recente = turmma('adaptacao', '2026-12-02T10:00:00Z')
    const antiga = turmma('adaptacao', '2026-12-01T10:00:00Z', true)
    const outraFuncao = turmma('correcao_de_objetiva', '2026-11-01T10:00:00Z')
    expect([outraFuncao, recente, antiga].sort(porFuncaoEData)).toEqual([antiga, recente, outraFuncao])
    expect([antiga, outraFuncao, recente].sort(porFuncaoEData)).toEqual([antiga, recente, outraFuncao])
  })
})

describe('InMemorySuspensoes: as duas origens, como a porta em Postgres (agentes, 1.4)', () => {
  it('a da coordenação vale só na escola dela, e a da Turmma na escola vale só nela', async () => {
    const suspensoes = new InMemorySuspensoes()
    suspensoes.suspender(ESCOLA_A, 'adaptacao')
    suspensoes.suspenderPelaTurmma(ESCOLA_B, 'correcao_de_objetiva')
    expect(await naEscola(ESCOLA_A, () => suspensoes.estaSuspensa('adaptacao'))).toBe(true)
    expect(await naEscola(ESCOLA_B, () => suspensoes.estaSuspensa('adaptacao'))).toBe(false)
    expect(await naEscola(ESCOLA_B, () => suspensoes.estaSuspensa('correcao_de_objetiva'))).toBe(true)
    expect(await naEscola(ESCOLA_A, () => suspensoes.estaSuspensa('correcao_de_objetiva'))).toBe(false)
  })

  it('a da Turmma em todas vale em qualquer escola, e só na função dela', async () => {
    const suspensoes = new InMemorySuspensoes()
    suspensoes.suspenderPelaTurmma(null, 'adaptacao')
    for (const escola of [ESCOLA_A, ESCOLA_B]) {
      expect(await naEscola(escola, () => suspensoes.estaSuspensa('adaptacao'))).toBe(true)
      expect(await naEscola(escola, () => suspensoes.estaSuspensa('correcao_de_objetiva'))).toBe(false)
    }
  })

  it('a função volta só com as três retomadas: uma origem não retoma a outra', async () => {
    const suspensoes = new InMemorySuspensoes()
    suspensoes.suspender(ESCOLA_A, 'adaptacao')
    suspensoes.suspenderPelaTurmma(ESCOLA_A, 'adaptacao')
    suspensoes.suspenderPelaTurmma(null, 'adaptacao')
    const suspensa = () => naEscola(ESCOLA_A, () => suspensoes.estaSuspensa('adaptacao'))
    suspensoes.retomar(ESCOLA_A, 'adaptacao')
    expect(await suspensa()).toBe(true)
    // A "em todas" sai primeiro: a da Turmma na escola é outra linha, e sozinha ainda suspende.
    suspensoes.retomarPelaTurmma(null, 'adaptacao')
    expect(await suspensa()).toBe(true)
    suspensoes.retomarPelaTurmma(ESCOLA_A, 'adaptacao')
    expect(await suspensa()).toBe(false)
  })

  it('vigentes(): as três origens da escola do contexto, ordenadas, com o motivo e se é em todas; as de outra escola ficam de fora', async () => {
    const suspensoes = new InMemorySuspensoes()
    suspensoes.suspender(ESCOLA_A, 'correcao_de_objetiva', 'erro_recorrente')
    suspensoes.suspenderPelaTurmma(ESCOLA_A, 'adaptacao', 'revisao_da_aia')
    suspensoes.suspenderPelaTurmma(null, 'adaptacao', 'troca_de_modelo_ou_prompt')
    suspensoes.suspender(ESCOLA_B, 'tutor_com_o_aluno')
    suspensoes.suspenderPelaTurmma(ESCOLA_B, 'resumo_e_alerta')
    const vigentes = await naEscola(ESCOLA_A, () => suspensoes.vigentes())
    expect(vigentes.map((suspensao) => (suspensao.origem === 'turmma' ? `${suspensao.funcao}:turmma:${suspensao.motivo}:${String(suspensao.emTodas)}` : `${suspensao.funcao}:coordenacao:${String(suspensao.motivo)}`)).sort()).toEqual([
      'adaptacao:turmma:revisao_da_aia:false',
      'adaptacao:turmma:troca_de_modelo_ou_prompt:true',
      'correcao_de_objetiva:coordenacao:erro_recorrente',
    ])
    expect(vigentes.map((suspensao) => suspensao.funcao)).toEqual(['adaptacao', 'adaptacao', 'correcao_de_objetiva'])
  })

  it('sem escola no contexto, lança: nem `estaSuspensa` nem `vigentes()` respondem', async () => {
    const suspensoes = new InMemorySuspensoes()
    suspensoes.suspenderPelaTurmma(null, 'adaptacao')
    await expect(suspensoes.estaSuspensa('adaptacao')).rejects.toThrow('consulta com escopo sem escola no contexto')
    await expect(suspensoes.vigentes()).rejects.toThrow('consulta com escopo sem escola no contexto')
  })
})
