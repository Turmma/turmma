import type { QuestaoObjetiva } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import {
  ANULADA,
  corrigirTentativa,
  destaquesDaTentativa,
  DISTANCIA_DO_HISTORICO,
  MINIMO_DE_QUESTOES_NO_HISTORICO,
  MINIMO_DE_QUESTOES_PARA_COMPARAR_COM_O_HISTORICO,
  MINIMO_DE_RESPOSTAS_PARA_MESMA_ALTERNATIVA,
  quaseTodosAcertaram,
  type HistoricoAprovado,
  type RespostasDaTentativa,
} from './correcao-de-objetiva.js'

const MATERIAL = '018f4e2a-7b1c-7d3e-9a4b-0123456789ab'

/** Uma questão com o gabarito e a habilidade dados (`null` é a questão sem habilidade). O texto é sintético: a conta não o lê. O código antigo (`QUI.EM.05`) é só um texto aqui: a conta o trata como qualquer outro. */
function questao(gabarito: number, codigo: string | null = 'QUI.EM.05'): QuestaoObjetiva {
  return {
    enunciado: 'Enunciado sintético',
    alternativas: ['a', 'b', 'c', 'd'],
    gabarito,
    habilidade: codigo === null ? null : { codigo, descricao: `Habilidade ${codigo}` },
    citacao: { materialId: MATERIAL, pagina: 1, trecho: 'trecho' },
    explicacao: 'explicação',
  }
}

/** As respostas na ordem das questões; `null` é a questão em branco e `ANULADA`, a questão que o professor anulou na prova no papel. */
function respostas(...marcadas: (number | typeof ANULADA | null)[]): RespostasDaTentativa {
  return new Map(marcadas.flatMap((alternativa, indice) => (alternativa === null ? [] : [[indice + 1, alternativa] as const])))
}

const GABARITOS = [0, 1, 2, 3, 0]
const QUESTOES = GABARITOS.map((gabarito, indice) => questao(gabarito, indice < 3 ? 'QUI.EM.05' : 'QUI.EM.06'))
const TUDO_CERTO = respostas(...GABARITOS)

/** Os destaques de uma tentativa, com o histórico dado. Nada aqui diz o que os colegas fizeram: o destaque não os compara com o aluno (D88). */
function destaques(marcadas: RespostasDaTentativa, { historico, questoes = QUESTOES, discursivasEmBranco }: { historico?: HistoricoAprovado; questoes?: QuestaoObjetiva[]; discursivasEmBranco?: boolean } = {}) {
  return destaquesDaTentativa({ questoes, respostas: marcadas, correcao: corrigirTentativa(questoes, marcadas), historico, discursivasEmBranco })
}

describe('correção de objetiva: a questão sem habilidade (classificacao-bncc, 10.0)', () => {
  it('conta numa linha à parte, com `codigo: null`, e nunca soma à de um código; as duas sem habilidade somam entre si', () => {
    const questoes = [questao(0, 'EM13CNT101'), questao(1, null), questao(2, null), questao(3, 'EM13CNT101')]
    const correcao = corrigirTentativa(questoes, respostas(0, 1, 0, 3))
    expect(correcao.porHabilidade).toEqual([
      { codigo: 'EM13CNT101', acertos: 2, total: 2 },
      { codigo: null, acertos: 1, total: 2 },
    ])
    expect(correcao).toMatchObject({ acertos: 3, total: 4, emBranco: 0 })
  })

  it('a linha sem habilidade segue a ordem da atividade, e não vai para o fim: com a questão 1 sem habilidade, ela vem primeiro no diagnóstico', () => {
    const questoes = [questao(0, null), questao(1, 'EM13CNT101'), questao(2, 'EM13CNT102')]
    expect(corrigirTentativa(questoes, respostas(0, 1, 3)).porHabilidade).toEqual([
      { codigo: null, acertos: 1, total: 1 },
      { codigo: 'EM13CNT101', acertos: 1, total: 1 },
      { codigo: 'EM13CNT102', acertos: 0, total: 1 },
    ])
  })

  it('a atividade toda sem habilidade tem uma linha só, com o total das questões', () => {
    expect(corrigirTentativa([questao(0, null), questao(1, null)], respostas(null, 1)).porHabilidade).toEqual([{ codigo: null, acertos: 1, total: 2 }])
  })
})

describe('correção de objetiva: a conta', () => {
  it('compara cada resposta com o gabarito e conta acertos, total e em branco; a questão errada não é acerto nem branco', () => {
    expect(corrigirTentativa(QUESTOES, respostas(0, 1, 3, null, 0))).toEqual({
      acertos: 3,
      total: 5,
      emBranco: 1,
      porHabilidade: [
        { codigo: 'QUI.EM.05', acertos: 2, total: 3 },
        { codigo: 'QUI.EM.06', acertos: 1, total: 2 },
      ],
    })
  })

  it('a prova em branco tem zero acertos e todas as questões em branco, com o total de cada habilidade', () => {
    expect(corrigirTentativa(QUESTOES, respostas())).toEqual({
      acertos: 0,
      total: 5,
      emBranco: 5,
      porHabilidade: [
        { codigo: 'QUI.EM.05', acertos: 0, total: 3 },
        { codigo: 'QUI.EM.06', acertos: 0, total: 2 },
      ],
    })
  })

  it('o gabarito é o do índice da alternativa: a alternativa de índice 0 só acerta a questão cujo gabarito é 0', () => {
    expect(corrigirTentativa(QUESTOES, respostas(0, 0, 0, 0, 0)).acertos).toBe(2)
    expect(corrigirTentativa(QUESTOES, TUDO_CERTO)).toMatchObject({ acertos: 5, emBranco: 0 })
  })

  it('o que sai é contagem: não há nota, conceito, percentual nem texto', () => {
    expect(Object.keys(corrigirTentativa(QUESTOES, TUDO_CERTO)).sort()).toEqual(['acertos', 'emBranco', 'porHabilidade', 'total'])
  })

  it('resposta em questão que a atividade não tem não conta', () => {
    expect(corrigirTentativa(QUESTOES, new Map([[9, 0]]))).toMatchObject({ acertos: 0, emBranco: 5 })
  })
})

describe('destaques: em branco', () => {
  it('a prova sem resposta nenhuma é destacada como em branco, e só como em branco, mesmo com histórico alto', () => {
    expect(destaques(respostas(), { historico: { acertos: 10, total: 10 } })).toEqual(['em_branco'])
  })

  it('uma questão respondida já não é prova em branco', () => {
    expect(destaques(respostas(0))).toEqual([])
  })

  // Discursiva e redação (discursiva-e-redacao, 6.0; RF2, RF11, D33): a prova em branco é a **inteira**, objetivas e discursivas.
  it('as objetivas em branco com uma discursiva escrita não são prova em branco', () => {
    expect(destaques(respostas(), { discursivasEmBranco: false })).toEqual([])
  })

  it('as objetivas em branco com as discursivas também em branco são prova em branco', () => {
    expect(destaques(respostas(), { discursivasEmBranco: true })).toEqual(['em_branco'])
  })

  it('sem dizer nada das discursivas, a prova só objetiva em branco segue em branco', () => {
    expect(destaques(respostas(null, null, null, null, null))).toEqual(['em_branco'])
  })

  it('a redação escrita numa atividade sem objetiva (`total = 0`) não é prova em branco, e a deixada em branco é', () => {
    expect(destaques(respostas(), { questoes: [], discursivasEmBranco: false })).toEqual([])
    expect(destaques(respostas(), { questoes: [], discursivasEmBranco: true })).toEqual(['em_branco'])
  })

  it('a atividade sem objetiva tem a correção de total 0 e a habilidade vazia', () => {
    expect(corrigirTentativa([], respostas())).toEqual({ acertos: 0, total: 0, emBranco: 0, porHabilidade: [] })
  })

  it('a objetiva respondida com a discursiva em branco não é prova em branco', () => {
    expect(destaques(respostas(0), { discursivasEmBranco: true })).toEqual([])
  })
})

describe('destaques: fora do histórico do próprio aluno', () => {
  const historicoAlto: HistoricoAprovado = { acertos: 9, total: 10 }

  it('sem histórico, não dispara, por pior que seja o resultado', () => {
    expect(destaques(respostas(1, 0, 0, 0, 1))).toEqual([])
  })

  it(`histórico com menos de ${String(MINIMO_DE_QUESTOES_NO_HISTORICO)} questões não é histórico: não dispara`, () => {
    expect(destaques(respostas(1, 0, 0, 0, 1), { historico: { acertos: MINIMO_DE_QUESTOES_NO_HISTORICO - 1, total: MINIMO_DE_QUESTOES_NO_HISTORICO - 1 } })).toEqual([])
    expect(destaques(respostas(1, 0, 0, 0, 1), { historico: { acertos: MINIMO_DE_QUESTOES_NO_HISTORICO, total: MINIMO_DE_QUESTOES_NO_HISTORICO } })).toEqual(['fora_do_historico'])
  })

  it('dispara na queda: de 90% no histórico para 20% na atividade', () => {
    expect(destaques(respostas(0, 0, 0, 0, 1), { historico: historicoAlto })).toEqual(['fora_do_historico'])
  })

  it('dispara também no salto para cima: é fato para a professora abrir, não acusação', () => {
    expect(destaques(TUDO_CERTO, { historico: { acertos: 2, total: 10 } })).toEqual(['fora_do_historico'])
  })

  it(`o limiar é a distância de ${String(DISTANCIA_DO_HISTORICO)}: exatamente nela dispara, um pouco abaixo não`, () => {
    // 4 de 5 (0,8) contra 4 de 10 (0,4): distância 0,4.
    expect(destaques(respostas(0, 1, 2, 3, 1), { historico: { acertos: 4, total: 10 } })).toEqual(['fora_do_historico'])
    // 4 de 5 (0,8) contra 5 de 10 (0,5): distância 0,3.
    expect(destaques(respostas(0, 1, 2, 3, 1), { historico: { acertos: 5, total: 10 } })).toEqual([])
  })

  it(`atividade com menos de ${String(MINIMO_DE_QUESTOES_PARA_COMPARAR_COM_O_HISTORICO)} questões não se compara com o histórico`, () => {
    const curta = QUESTOES.slice(0, MINIMO_DE_QUESTOES_PARA_COMPARAR_COM_O_HISTORICO - 1)
    expect(destaques(respostas(1, 0), { historico: historicoAlto, questoes: curta })).toEqual([])
    const noLimite = QUESTOES.slice(0, MINIMO_DE_QUESTOES_PARA_COMPARAR_COM_O_HISTORICO)
    expect(destaques(respostas(1, 0, 0), { historico: historicoAlto, questoes: noLimite })).toEqual(['fora_do_historico'])
  })
})

describe('destaques: padrão de erro', () => {
  it(`a mesma alternativa em todas as respondidas, com erro, a partir de ${String(MINIMO_DE_RESPOSTAS_PARA_MESMA_ALTERNATIVA)} respostas`, () => {
    expect(destaques(respostas(0, 0, 0, 0, null))).toEqual(['padrao_de_erro'])
    expect(destaques(respostas(0, 0, 0, null, null))).toEqual([])
  })

  it('quando o gabarito é mesmo a mesma letra em todas, quem acertou tudo não é destacado', () => {
    const mesmaLetra = [2, 2, 2, 2].map((gabarito) => questao(gabarito))
    expect(destaques(respostas(2, 2, 2, 2), { questoes: mesmaLetra })).toEqual([])
    expect(destaques(respostas(1, 1, 1, 1), { questoes: mesmaLetra })).toEqual(['padrao_de_erro'])
  })

  it('um aluno sozinho, com as cinco questões erradas e respostas variadas, não tem padrão: o destaque não olha o que os colegas fizeram', () => {
    // O caso que compara com a turma (D88) está em `correcao.int.test.ts`, pelo caminho real: aqui só se vê que o padrão do aluno, por si, não dispara.
    expect(destaques(respostas(1, 2, 3, 0, 1))).toEqual([])
  })
})

describe('a questão que quase todos acertaram (D88; RF1)', () => {
  it('9 de 10 corrigidos acertaram: sim; 8 de 10: não, e a fronteira da fração é incluída', () => {
    expect(quaseTodosAcertaram(9, 10)).toBe(true)
    expect(quaseTodosAcertaram(10, 10)).toBe(true)
    expect(quaseTodosAcertaram(8, 10)).toBe(false)
  })

  it('com menos de 5 corrigidos não há "quase todos": 4 de 4 não, 5 de 5 sim', () => {
    // Os números são literais: com a constante, trocar o mínimo moveria os dois lados da fronteira junto.
    expect(quaseTodosAcertaram(4, 4)).toBe(false)
    expect(quaseTodosAcertaram(5, 5)).toBe(true)
  })

  it('a conta é por fração, e não por quantidade: 18 de 20 sim, 17 de 20 não, e 4 de 5 não', () => {
    expect(quaseTodosAcertaram(18, 20)).toBe(true)
    expect(quaseTodosAcertaram(17, 20)).toBe(false)
    expect(quaseTodosAcertaram(4, 5)).toBe(false)
  })
})

describe('destaques: o que sai', () => {
  it('os motivos saem na ordem do contrato, sem repetir, e são só os da lista fechada', () => {
    const tudoNaA = respostas(0, 0, 0, 0, 0)
    expect(destaques(tudoNaA, { historico: { acertos: 10, total: 10 } })).toEqual(['fora_do_historico', 'padrao_de_erro'])
  })

  it('quem foi bem, dentro do histórico e sem padrão, não é destacado', () => {
    expect(destaques(respostas(0, 1, 2, 3, 1), { historico: { acertos: 8, total: 10 } })).toEqual([])
  })
})

describe('a questão anulada da prova no papel (prova-no-papel, 7.0; RF15, RF17; Tech Spec §3 e §7b)', () => {
  it('conta como respondida e errada: 18 certas e uma anulada têm 18 acertos e nenhuma em branco; o branco, no mesmo lugar, é em branco', () => {
    const vinte = Array.from({ length: 20 }, (_, indice) => questao(indice % 4))
    const certas = vinte.map((q) => q.gabarito)
    const comAnulada = new Map<number, number | typeof ANULADA>(certas.map((gabarito, indice) => [indice + 1, gabarito] as const))
    comAnulada.set(7, ANULADA)
    comAnulada.delete(12)
    expect(corrigirTentativa(vinte, comAnulada)).toMatchObject({ acertos: 18, total: 20, emBranco: 1 })
    // A mesma prova, com a anulada trocada por branco: o branco é a única diferença, e o acerto não muda.
    const comBranco = new Map(comAnulada)
    comBranco.delete(7)
    expect(corrigirTentativa(vinte, comBranco)).toMatchObject({ acertos: 18, emBranco: 2 })
  })

  it('a anulada soma ao total da habilidade dela e não ao acerto', () => {
    expect(corrigirTentativa(QUESTOES, respostas(0, 1, 2, 3, ANULADA)).porHabilidade).toEqual([
      { codigo: 'QUI.EM.05', acertos: 3, total: 3 },
      { codigo: 'QUI.EM.06', acertos: 1, total: 2 },
    ])
  })

  it('só anuladas não é em branco: a prova sem uma letra marcada, mas toda anulada, não ganha o destaque "em branco"', () => {
    const soAnuladas = respostas(ANULADA, ANULADA, ANULADA, ANULADA, ANULADA)
    expect(corrigirTentativa(QUESTOES, soAnuladas)).toMatchObject({ acertos: 0, total: 5, emBranco: 0 })
    expect(destaques(soAnuladas)).toEqual([])
    // Uma em branco e as outras anuladas também não: só a prova em que nenhuma questão tem resposta é em branco.
    expect(destaques(respostas(null, ANULADA, ANULADA, ANULADA, ANULADA))).toEqual([])
    expect(destaques(respostas())).toEqual(['em_branco'])
  })

  it('a anulada fica fora de "mesma alternativa em todas": quatro letras iguais e uma anulada ainda são o padrão, e a anulada não faz de si o padrão', () => {
    const gabaritoNaC = [2, 2, 2, 2, 2].map((gabarito) => questao(gabarito))
    expect(destaques(respostas(1, 1, 1, 1, ANULADA), { questoes: gabaritoNaC })).toEqual(['padrao_de_erro'])
    // Três letras iguais e duas anuladas: só há três respostas com letra, abaixo do mínimo, e as anuladas não completam o número.
    expect(destaques(respostas(1, 1, 1, ANULADA, ANULADA), { questoes: gabaritoNaC })).toEqual([])
  })

  it('a anulada sozinha não é padrão de erro (não é alternativa escolhida), e o branco, no mesmo lugar, é "em branco"', () => {
    expect(destaques(respostas(ANULADA, ANULADA, ANULADA, ANULADA, ANULADA))).toEqual([])
    expect(destaques(respostas(null, null, null, null, null))).toEqual(['em_branco'])
  })
})
