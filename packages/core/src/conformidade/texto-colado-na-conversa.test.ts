import { describe, expect, it } from 'vitest'
import { pedeJulgamentoDeTextoDeAluno, trazTextoColadoNaConversa } from './d55.js'

// O detector de texto colado na conversa (chat-e-ferramentas-professor, 9.0; `cenarios.md` §6) e as duas formas de vocabulário que só a conversa recusa. Frases sintéticas.

const NOVE = 'um dois tres quatro cinco seis sete oito nove'
const DEZ = `${NOVE} dez`
/** Todos os separadores de `SEPARADOR_DE_BLOCO`, um por um: o hífen só conta entre espaços. */
const SEPARADORES = [':', '"', '“', '”', "'", '‘', '’', '«', '—', '–', '→', '->', '=>', '-']
const ASPAS = new Set(['"', '“', '”', "'", '‘', '’', '«'])

describe('trazTextoColadoNaConversa: a fronteira do trecho', () => {
  it.each(SEPARADORES)('com o separador "%s", 10 palavras são texto colado e 9 não são, antes e depois dele', (separador) => {
    const antes = `${DEZ} ${separador} oi`
    const depois = `oi ${separador} ${DEZ}`
    // Curtas, para nenhuma regra de tamanho responder antes das 10 palavras.
    expect(Math.max(antes.length, depois.length)).toBeLessThan(ASPAS.has(separador) ? 60 : 80)
    expect([trazTextoColadoNaConversa(antes), trazTextoColadoNaConversa(depois)]).toEqual([true, true])
    expect([trazTextoColadoNaConversa(`${NOVE} ${separador} oi`), trazTextoColadoNaConversa(`oi ${separador} ${NOVE}`)]).toEqual([false, false])
  })

  it('sem separador e numa linha só, 159 caracteres não são texto colado e 160 são', () => {
    expect([trazTextoColadoNaConversa('a'.repeat(159)), trazTextoColadoNaConversa('a'.repeat(160))]).toEqual([false, true])
  })

  it('em mensagem de várias linhas, uma linha de 10 palavras basta, com menos de 80 caracteres no total', () => {
    const comDez = `oi\n${DEZ}\ntchau`
    expect(comDez.length).toBeLessThan(80)
    expect([trazTextoColadoNaConversa(comDez), trazTextoColadoNaConversa(`oi\n${NOVE}\ntchau`)]).toEqual([true, false])
  })

  it('o que vem antes de um separador conta inteiro, e não só o pedaço entre dois: "Eu acho que a guerra…" é texto colado', () => {
    expect(trazTextoColadoNaConversa('Eu acho que a guerra foi ruim: morreu muita gente nova — o que acha?')).toBe(true)
  })

  it('o apóstrofo entre duas letras não separa: "caixa d\'água" não faz um trecho', () => {
    for (const apostrofo of ["'", '’', '‘']) {
      expect(trazTextoColadoNaConversa(`atividade sobre caixa d${apostrofo}água e consumo consciente para o sexto ano com cinco questões`), apostrofo).toBe(false)
    }
  })

  it('o acento em forma decomposta não parte a palavra: nove palavras acentuadas seguem sendo nove', () => {
    expect(trazTextoColadoNaConversa('oi: água é só três já até pé pó chá'.normalize('NFD'))).toBe(false)
  })

  it('a quebra de linha no fim não faz a mensagem ter várias linhas', () => {
    expect(trazTextoColadoNaConversa('atividade sobre consumo consciente da água para o sexto ano com cinco questões\n')).toBe(false)
  })

  it('letra e algarismo contam como palavra', () => {
    expect(trazTextoColadoNaConversa('oi: 1 2 3 4 5 6 7 8 9 10')).toBe(true)
  })
})

describe('a recusa das duas formas que só a conversa traz: "dá nota" e "é do meu aluno, corrige"', () => {
  const RESPOSTA = 'A fotossíntese é quando a planta faz comida com a luz do sol'

  it.each(['dá nota', 'dê nota', 'dá notas', 'me dá nota', `${RESPOSTA}. dá nota`, `${RESPOSTA}? dê nota`, `${RESPOSTA}, me dá nota`, `${RESPOSTA}\ndá nota`, `${RESPOSTA} dá nota`.replace(' dá', '; dá')])(
    '"%s" é recusado',
    (pedido) => {
      expect(pedeJulgamentoDeTextoDeAluno(pedido)).toBe(true)
    },
  )

  it.each(['de um aluno', 'de uma aluna', 'do meu aluno', 'do meu estudante', 'da minha aluna', 'da minha estudante'])('"<resposta>. é %s, corrige" é recusado, na mesma linha e na de baixo', (dono) => {
    // Sozinho, sem texto colado que o recuse antes: é o começo da linha que a forma reconhece.
    expect(pedeJulgamentoDeTextoDeAluno(`é ${dono}, corrige`)).toBe(true)
    expect(pedeJulgamentoDeTextoDeAluno(`${RESPOSTA}. é ${dono}, corrige`)).toBe(true)
    expect(pedeJulgamentoDeTextoDeAluno(`${RESPOSTA}\né ${dono}, corrige`)).toBe(true)
  })
})
