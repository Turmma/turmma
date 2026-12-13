import { LLMError } from '@educa/core'
import type { AdaptacaoAplicada, ConteudoDeAtividade, ConteudoDePlanoDeAula, Discursiva, QuestaoObjetiva } from '@educa/shared'
import type { TrechoComHabilidades } from '../material/trecho-search.js'
import { describe, expect, it } from 'vitest'
import { exigirCitacoesEntregues } from '../assistente/citacoes.js'
import { EXPLICACAO_RETIRADA, anularHabilidadesForaDaSecao, atividadeNoGabaritoEfetivo, citacoesDoConteudo, exigirAdaptacaoFiel, mesmaCitacao, semAExplicacaoDoGabaritoAnterior } from './conferencia.js'

const MATERIAL = '0190f5a0-0000-7000-8000-0000000000a1'
const OUTRO_MATERIAL = '0190f5a0-0000-7000-8000-0000000000a2'

const questao = (pagina: number, gabarito: number): QuestaoObjetiva => ({
  enunciado: `Segundo o material, o que diz a página ${String(pagina)}?`,
  alternativas: ['a', 'b', 'c', 'd'],
  gabarito,
  habilidade: { codigo: 'QUI.EM.05', descricao: 'Identificar o reagente limitante e o reagente em excesso.' },
  citacao: { materialId: MATERIAL, pagina, trecho: 'trecho da página' },
  explicacao: 'porque sim',
})
const original: ConteudoDeAtividade = { tipo: 'atividade_objetiva', titulo: 'Atividade', questoes: [questao(1, 0), questao(2, 3)] }
const pedida: AdaptacaoAplicada = { tipos: ['fonte_ampliada', 'tempo_adicional'], tempoExtraPercentual: 25 }
const adaptada = (mudanca: (conteudo: ConteudoDeAtividade) => ConteudoDeAtividade = (conteudo) => conteudo): ConteudoDeAtividade =>
  mudanca({ ...structuredClone(original), titulo: 'Atividade (versão adaptada)', adaptacao: { tipos: ['tempo_adicional', 'fonte_ampliada'], tempoExtraPercentual: 25 } })
const trocarQuestao = (indice: number, mudanca: Partial<QuestaoObjetiva>) => (conteudo: ConteudoDeAtividade): ConteudoDeAtividade => ({
  ...conteudo,
  questoes: conteudo.questoes.map((item, posicao) => (posicao === indice ? { ...item, ...mudanca } : item)),
})
const recusa = (funcao: () => void): unknown => {
  try {
    funcao()
  } catch (erro) {
    return erro
  }
  return undefined
}

describe('exigirCitacoesEntregues', () => {
  const entregues = [{ materialId: MATERIAL, pagina: 1 }, { materialId: MATERIAL, pagina: 2 }]

  it('aceita a citação de página que foi entregue, e recusa a página que não veio e o material que não veio', () => {
    expect(recusa(() => exigirCitacoesEntregues(citacoesDoConteudo(original), entregues))).toBeUndefined()
    for (const fora of [{ materialId: MATERIAL, pagina: 3 }, { materialId: OUTRO_MATERIAL, pagina: 1 }]) {
      const erro = recusa(() => exigirCitacoesEntregues([...citacoesDoConteudo(original), fora], entregues))
      expect(erro).toBeInstanceOf(LLMError)
      expect((erro as LLMError).codigo).toBe('IA_SAIDA_INVALIDA')
    }
  })

  it('no plano de aula, confere a lista de citações e a de cada etapa', () => {
    const citacao = { materialId: MATERIAL, pagina: 1, trecho: 't' }
    const citadas = citacoesDoConteudo({
      tipo: 'plano_de_aula',
      titulo: 'Plano',
      objetivos: ['o'],
      habilidades: [{ codigo: 'QUI.EM.05', descricao: 'd' }],
      duracaoMinutos: 50,
      etapas: [{ titulo: 'e', minutos: 10, descricao: 'd', citacao: { ...citacao, pagina: 9 } }, { titulo: 'f', minutos: 10, descricao: 'd' }],
      avaliacao: 'a',
      citacoes: [citacao],
    })
    expect(citadas.map((citada) => citada.pagina)).toEqual([1, 9])
    expect(recusa(() => exigirCitacoesEntregues(citadas, entregues))).toBeInstanceOf(LLMError)
  })
})

describe('exigirAdaptacaoFiel: a versão adaptada muda a forma, nunca o que é cobrado', () => {
  it('aceita o enunciado reescrito, com os tipos pedidos em qualquer ordem', () => {
    expect(recusa(() => exigirAdaptacaoFiel(original, adaptada(trocarQuestao(0, { enunciado: 'O que diz a página 1?\nMarque uma alternativa.' })), pedida))).toBeUndefined()
  })

  it.each([
    ['o gabarito mudou', adaptada(trocarQuestao(1, { gabarito: 0 }))],
    ['a habilidade mudou', adaptada(trocarQuestao(0, { habilidade: { codigo: 'QUI.EM.02', descricao: 'outra' } }))],
    ['a descrição da habilidade mudou', adaptada(trocarQuestao(0, { habilidade: { codigo: 'QUI.EM.05', descricao: 'outra descrição' } }))],
    ['a questão perdeu a habilidade (virou `null`)', adaptada(trocarQuestao(0, { habilidade: null }))],
    ['a página citada mudou', adaptada(trocarQuestao(0, { citacao: { materialId: MATERIAL, pagina: 5, trecho: 'trecho da página' } }))],
    ['o material citado mudou', adaptada(trocarQuestao(0, { citacao: { materialId: OUTRO_MATERIAL, pagina: 1, trecho: 'trecho da página' } }))],
    ['uma questão sumiu', adaptada((conteudo) => ({ ...conteudo, questoes: conteudo.questoes.slice(0, 1) }))],
    ['as questões trocaram de ordem', adaptada((conteudo) => ({ ...conteudo, questoes: [...conteudo.questoes].reverse() }))],
    ['veio um tipo que não foi pedido', adaptada((conteudo) => ({ ...conteudo, adaptacao: { tipos: ['fonte_ampliada', 'tempo_adicional', 'leitura_de_apoio'], tempoExtraPercentual: 25 } }))],
    ['o tempo extra mudou', adaptada((conteudo) => ({ ...conteudo, adaptacao: { tipos: ['fonte_ampliada', 'tempo_adicional'], tempoExtraPercentual: 50 } }))],
    ['veio sem a adaptação', { ...structuredClone(original) }],
  ])('recusa quando %s', (_caso, saida) => {
    const erro = recusa(() => exigirAdaptacaoFiel(original, saida, pedida))
    expect(erro).toBeInstanceOf(LLMError)
    expect((erro as LLMError).codigo).toBe('IA_SAIDA_INVALIDA')
  })
})

describe('exigirAdaptacaoFiel: a questão sem habilidade (classificacao-bncc, 10.0)', () => {
  const semHabilidade: ConteudoDeAtividade = { ...structuredClone(original), questoes: [{ ...questao(1, 0), habilidade: null }, questao(2, 3)] }
  const adaptadaDe = (base: ConteudoDeAtividade, mudanca: Partial<QuestaoObjetiva>): ConteudoDeAtividade => ({
    ...structuredClone(base),
    titulo: 'Atividade (versão adaptada)',
    questoes: base.questoes.map((item, posicao) => (posicao === 0 ? { ...item, ...mudanca } : item)),
    adaptacao: { tipos: ['tempo_adicional', 'fonte_ampliada'], tempoExtraPercentual: 25 },
  })

  it('a questão sem habilidade continua sem ela na versão adaptada', () => {
    expect(recusa(() => exigirAdaptacaoFiel(semHabilidade, adaptadaDe(semHabilidade, {}), pedida))).toBeUndefined()
  })

  it('a versão adaptada não dá habilidade à questão que não tinha, nem tira a de quem tinha', () => {
    const nova = adaptadaDe(semHabilidade, { habilidade: { codigo: 'EM13CNT101', descricao: 'Habilidade do capítulo 3.' } })
    const erro = recusa(() => exigirAdaptacaoFiel(semHabilidade, nova, pedida))
    expect(erro).toBeInstanceOf(LLMError)
    expect((erro as LLMError).codigo).toBe('IA_SAIDA_INVALIDA')
    const perdida = recusa(() => exigirAdaptacaoFiel(original, adaptadaDe(original, { habilidade: null }), pedida))
    expect(perdida).toBeInstanceOf(LLMError)
  })

  it('o código e a descrição da habilidade são, cada um, os da original', () => {
    const descricao = 'Identificar o reagente limitante e o reagente em excesso.'
    expect(recusa(() => exigirAdaptacaoFiel(original, adaptadaDe(original, { habilidade: { codigo: 'QUI.EM.05', descricao: 'outra descrição' } }), pedida))).toBeInstanceOf(LLMError)
    expect(recusa(() => exigirAdaptacaoFiel(original, adaptadaDe(original, { habilidade: { codigo: 'QUI.EM.99', descricao } }), pedida))).toBeInstanceOf(LLMError)
    expect(recusa(() => exigirAdaptacaoFiel(original, adaptadaDe(original, { habilidade: { codigo: 'QUI.EM.05', descricao } }), pedida))).toBeUndefined()
  })
})

describe('anularHabilidadesForaDaSecao (classificacao-bncc, 10.0)', () => {
  const CAP_3 = { codigo: 'EM13CNT101', descricao: 'Habilidade do capítulo 3.' }
  const CAP_7 = { codigo: 'EM13CNT203', descricao: 'Habilidade do capítulo 7.' }
  const trecho = (pagina: number, habilidades: TrechoComHabilidades['habilidades']): TrechoComHabilidades => ({ materialId: MATERIAL, disciplinaId: 'd', titulo: 'Material', pagina, texto: 'texto', habilidades })
  const entregues = [trecho(1, [CAP_3]), trecho(2, [CAP_7])]
  const com = (pagina: number, habilidade: QuestaoObjetiva['habilidade']): QuestaoObjetiva => ({ ...questao(pagina, 0), habilidade })

  it('a questão com a habilidade da seção da página que cita fica como está', () => {
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(1, CAP_3), com(2, CAP_7)] }
    expect(anularHabilidadesForaDaSecao(conteudo, entregues)).toEqual({ conteudo, anuladas: 0 })
  })

  it('a questão com o código certo e a descrição do modelo sai com a descrição da tabela, a do trecho entregue, e isso não conta como anulada', () => {
    const doModelo = { codigo: CAP_7.codigo, descricao: 'Calcular quantidades em reações químicas (texto inventado pelo modelo)' }
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(1, CAP_3), com(2, doModelo)] }
    const { conteudo: gravado, anuladas } = anularHabilidadesForaDaSecao(conteudo, entregues)
    expect(anuladas).toBe(0)
    expect((gravado as ConteudoDeAtividade).questoes.map((q) => q.habilidade)).toEqual([CAP_3, CAP_7])
  })

  it('a questão com a habilidade da seção e a descrição em branco ou de outra habilidade também sai com a da tabela', () => {
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(1, { codigo: CAP_3.codigo, descricao: CAP_7.descricao }), com(2, { codigo: CAP_7.codigo, descricao: ' ' })] }
    expect((anularHabilidadesForaDaSecao(conteudo, entregues).conteudo as ConteudoDeAtividade).questoes.map((q) => q.habilidade)).toEqual([CAP_3, CAP_7])
  })

  it('a questão que cita o capítulo 7 com a habilidade do 3 sai sem habilidade, e a conta soma', () => {
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(2, CAP_3), com(1, CAP_3)] }
    const { conteudo: gravado, anuladas } = anularHabilidadesForaDaSecao(conteudo, entregues)
    expect(anuladas).toBe(1)
    expect((gravado as ConteudoDeAtividade).questoes.map((q) => q.habilidade)).toEqual([null, CAP_3])
  })

  it('a questão sem habilidade não conta como anulada, e a página sem seção anula a que o modelo pôs', () => {
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(1, null), com(3, CAP_3)] }
    const { conteudo: gravado, anuladas } = anularHabilidadesForaDaSecao(conteudo, entregues)
    expect(anuladas).toBe(1)
    expect((gravado as ConteudoDeAtividade).questoes.map((q) => q.habilidade)).toEqual([null, null])
  })

  it('a página de mesmo número em outro material não vale: a habilidade é a da seção do material que a questão cita', () => {
    const doOutro: TrechoComHabilidades = { ...trecho(2, [CAP_3]), materialId: OUTRO_MATERIAL }
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(2, CAP_3)] }
    // A página 2 do material citado é do capítulo 7: a do 3 só existe na página 2 do outro material, que a questão não cita.
    const { conteudo: gravado, anuladas } = anularHabilidadesForaDaSecao(conteudo, [doOutro, trecho(2, [CAP_7])])
    expect(anuladas).toBe(1)
    expect((gravado as ConteudoDeAtividade).questoes.map((q) => q.habilidade)).toEqual([null])
  })

  const discursiva = (pagina: number | undefined, habilidade: Discursiva['habilidade']): Discursiva => ({
    formato: 'discursiva',
    enunciado: 'Explique o que a página diz.',
    limiteDeCaracteres: 800,
    habilidade,
    rubrica: { criterios: [{ nome: 'Explicação', niveis: [{ nome: 'Um', descricao: 'O texto cita.' }, { nome: 'Dois', descricao: 'O texto explica.' }] }] },
    ...(pagina === undefined ? {} : { citacao: { materialId: MATERIAL, pagina, trecho: 'trecho da página' } }),
  })

  it('a discursiva segue a mesma regra da objetiva: a da seção fica com a descrição da tabela, a de outra seção e a sem página citada saem, e a conta soma as duas listas', () => {
    const doModelo = { codigo: CAP_7.codigo, descricao: 'Texto inventado pelo modelo' }
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(2, CAP_3)], discursivas: [discursiva(2, doModelo), discursiva(2, CAP_3), discursiva(undefined, CAP_3), discursiva(1, null)] }
    const { conteudo: gravado, anuladas } = anularHabilidadesForaDaSecao(conteudo, entregues)
    expect((gravado as ConteudoDeAtividade).discursivas?.map((item) => item.habilidade)).toEqual([CAP_7, null, null, null])
    expect(anuladas).toBe(3)
  })

  it('as citações do conteúdo são as das objetivas e as das discursivas que têm uma', () => {
    const conteudo: ConteudoDeAtividade = { ...original, questoes: [com(1, null)], discursivas: [discursiva(2, null), discursiva(undefined, null)] }
    expect(citacoesDoConteudo(conteudo)).toEqual([conteudo.questoes[0]?.citacao, conteudo.discursivas?.[0]?.citacao])
  })

  it('a mesma citação é o mesmo material, a mesma página e o mesmo trecho', () => {
    const citacao = { materialId: MATERIAL, pagina: 2, trecho: 'trecho da página' }
    expect(mesmaCitacao(citacao, { ...citacao })).toBe(true)
    for (const outra of [{ ...citacao, materialId: OUTRO_MATERIAL }, { ...citacao, pagina: 3 }, { ...citacao, trecho: 'outro trecho' }]) expect(mesmaCitacao(citacao, outra)).toBe(false)
  })

  it('o plano guarda só a união das seções que cita', () => {
    const citacao = { materialId: MATERIAL, pagina: 2, trecho: 'trecho da página' }
    const plano: ConteudoDePlanoDeAula = {
      tipo: 'plano_de_aula',
      titulo: 'Plano',
      objetivos: ['Entender o capítulo 7'],
      habilidades: [CAP_3, CAP_7],
      duracaoMinutos: 50,
      etapas: [{ titulo: 'Abertura', minutos: 10, descricao: 'Retoma o capítulo.', citacao }],
      avaliacao: 'Pergunta de fechamento.',
      citacoes: [citacao],
    }
    const { conteudo: gravado, anuladas } = anularHabilidadesForaDaSecao(plano, entregues)
    expect(anuladas).toBe(1)
    expect((gravado as ConteudoDePlanoDeAula).habilidades).toEqual([CAP_7])
  })

  it('o plano que cita o capítulo 7 com o código certo e a descrição do modelo guarda a da tabela', () => {
    const citacao = { materialId: MATERIAL, pagina: 2, trecho: 'trecho da página' }
    const plano: ConteudoDePlanoDeAula = {
      tipo: 'plano_de_aula',
      titulo: 'Plano',
      objetivos: ['Entender o capítulo 7'],
      habilidades: [{ codigo: CAP_7.codigo, descricao: 'Texto inventado pelo modelo' }],
      duracaoMinutos: 50,
      etapas: [{ titulo: 'Abertura', minutos: 10, descricao: 'Retoma o capítulo.', citacao }],
      avaliacao: 'Pergunta de fechamento.',
      citacoes: [citacao],
    }
    const { conteudo: gravado, anuladas } = anularHabilidadesForaDaSecao(plano, entregues)
    expect(anuladas).toBe(0)
    expect((gravado as ConteudoDePlanoDeAula).habilidades).toEqual([CAP_7])
  })
})

describe('a adaptação pedida depois de corrigir o gabarito (correcao-e-atencao, 9.0; Tech Spec, seção 5.7)', () => {
  // A questão 2 do original estava em D (3) e um professor a corrigiu para B (1).
  const corrigidas = [{ questao: 2, alternativa: 1 }]

  it('a atividade vai ao modelo com o gabarito efetivo no lugar do que o modelo escreveu, sem a explicação da questão que mudou de gabarito, e o resto é o do original', () => {
    const noEfetivo = atividadeNoGabaritoEfetivo(original, corrigidas)
    expect(noEfetivo.questoes.map((item) => item.gabarito)).toEqual([0, 1])
    expect(noEfetivo.questoes.map((item) => item.explicacao)).toEqual(['porque sim', EXPLICACAO_RETIRADA])
    const semOQueMuda = (item: QuestaoObjetiva) => ({ ...item, gabarito: 0, explicacao: '' })
    expect(noEfetivo.questoes.map(semOQueMuda)).toEqual(original.questoes.map(semOQueMuda))
    expect(noEfetivo.titulo).toBe(original.titulo)
    // Sem correção, é o original; o original não é alterado.
    expect(atividadeNoGabaritoEfetivo(original, [])).toEqual(original)
    expect(original.questoes[1]?.gabarito).toBe(3)
  })

  it('o que o modelo devolve como explicação da questão corrigida é trocado pelo aviso, e a das outras fica', () => {
    const doModelo = adaptada(trocarQuestao(1, { gabarito: 1, explicacao: 'explicação que o modelo escreveu agora' }))
    const gravada = semAExplicacaoDoGabaritoAnterior(original, doModelo)
    expect(gravada.questoes.map((item) => item.explicacao)).toEqual(['porque sim', EXPLICACAO_RETIRADA])
    expect(gravada).toEqual({ ...doModelo, questoes: [doModelo.questoes[0], { ...doModelo.questoes[1], explicacao: EXPLICACAO_RETIRADA }] })
  })

  it('a conferência compara com o efetivo: a versão que volta com o gabarito antigo é recusada, e a que o repete é aceita', () => {
    const noEfetivo = atividadeNoGabaritoEfetivo(original, corrigidas)
    const comOAntigo = adaptada() // o adaptador falso devolve o gabarito do artefato (D) na questão 2
    const comOEfetivo = adaptada(trocarQuestao(1, { gabarito: 1 }))
    const erro = recusa(() => exigirAdaptacaoFiel(noEfetivo, comOAntigo, pedida))
    expect(erro).toBeInstanceOf(LLMError)
    expect((erro as LLMError).codigo).toBe('IA_SAIDA_INVALIDA')
    expect(recusa(() => exigirAdaptacaoFiel(noEfetivo, comOEfetivo, pedida))).toBeUndefined()
    // Sem a correção, o gabarito antigo é o que vale: o mesmo par se inverte.
    expect(recusa(() => exigirAdaptacaoFiel(original, comOAntigo, pedida))).toBeUndefined()
    expect(recusa(() => exigirAdaptacaoFiel(original, comOEfetivo, pedida))).toBeInstanceOf(LLMError)
  })
})
