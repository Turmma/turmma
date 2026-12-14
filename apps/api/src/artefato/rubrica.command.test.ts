import { describe, expect, it } from 'vitest'
import { citacaoDaRubrica, tituloDaRubrica } from './rubrica.command.js'

const MATERIAL = '0195c000-0000-7000-8000-000000000001'
const trecho = (pagina: number, texto: string) => ({ materialId: MATERIAL, disciplinaId: MATERIAL, pagina, texto, serieIds: [], titulo: 'Material sintético' })

describe('o que o cartão Rubrica monta antes de gravar (assistente-e-papel-na-discursiva, 4.0)', () => {
  const trechos = [trecho(3, 'A massa molar é a massa de um mol de uma substância.'), trecho(7, 'O reagente limitante é o que acaba primeiro numa reação química.')]

  it('cita a página da frase mais próxima do enunciado, e não a do primeiro trecho', () => {
    expect(citacaoDaRubrica(trechos, 'Explique o que é o reagente limitante de uma reação.')).toEqual({ materialId: MATERIAL, pagina: 7, trecho: 'O reagente limitante é o que acaba primeiro numa reação química.' })
  })

  it('sem palavra em comum, cita a primeira frase entregue; sem trecho, não cita', () => {
    expect(citacaoDaRubrica(trechos, 'Tordesilhas')).toEqual({ materialId: MATERIAL, pagina: 3, trecho: 'A massa molar é a massa de um mol de uma substância.' })
    expect(citacaoDaRubrica([], 'Tordesilhas')).toBeUndefined()
  })

  it('o título é o gênero na redação e a disciplina na discursiva, mesmo com gênero, e nunca o enunciado', () => {
    const campos = { turmaId: MATERIAL, disciplinaId: MATERIAL, enunciado: 'SENTINELA', niveis: 3, genero: 'Artigo de opinião' }
    expect([tituloDaRubrica({ ...campos, formato: 'redacao' }, 'Química'), tituloDaRubrica({ ...campos, formato: 'discursiva' }, 'Química')]).toEqual(['Redação: Artigo de opinião', 'Questão discursiva de Química'])
  })
})
