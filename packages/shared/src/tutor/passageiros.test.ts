import { describe, expect, it } from 'vitest'
import { ErrorCode } from '../errors/error-code.js'
import { PASSAGEIROS, SEM_RESPOSTA_DO_TUTOR, SEM_RESPOSTA_POR_CODIGO } from './passageiros.js'

describe('PASSAGEIROS: os erros que a tela deixa tentar de novo', () => {
  it('é a lista inteira, com os três de entrada e de teto da IA', () => {
    expect([...PASSAGEIROS].sort()).toEqual(
      [
        ErrorCode.IA_INDISPONIVEL,
        ErrorCode.IA_TEMPO_ESGOTADO,
        ErrorCode.IA_SAIDA_INVALIDA,
        ErrorCode.IA_ENTRADA_INVALIDA,
        ErrorCode.PEDIDO_ACIMA_DO_TETO,
        ErrorCode.EXECUCAO_INTERROMPIDA,
        ErrorCode.INDISPONIVEL_TENTE_DE_NOVO,
        ErrorCode.TEMPO_ESGOTADO,
        ErrorCode.ERRO_INTERNO,
      ].sort(),
    )
  })

  it('o que pede mudança antes não passa sozinho: orçamento, função suspensa, tema sem material', () => {
    for (const codigo of [ErrorCode.IA_ORCAMENTO_ESGOTADO, ErrorCode.FUNCAO_SUSPENSA, ErrorCode.MATERIAL_INSUFICIENTE, ErrorCode.LIMITE_DIARIO_DO_TUTOR]) {
      expect(PASSAGEIROS).not.toContain(codigo)
    }
  })

  it('não repete código', () => {
    expect(new Set(PASSAGEIROS).size).toBe(PASSAGEIROS.length)
  })
})

describe('SEM_RESPOSTA_POR_CODIGO: a decisão, código a código, sobre a pergunta que o Tutor não respondeu (regra 70, item 4)', () => {
  it('todo código do catálogo tem uma decisão, e nenhuma sobra', () => {
    expect(Object.keys(SEM_RESPOSTA_POR_CODIGO).sort()).toEqual(Object.values(ErrorCode).sort())
  })

  it('contam como sem resposta só os passageiros e o corte do limite da execução: mudar uma decisão passa por aqui', () => {
    const contam = Object.entries(SEM_RESPOSTA_POR_CODIGO).filter(([, decisao]) => decisao === 'sem_resposta')
    expect(contam.map(([codigo]) => codigo).sort()).toEqual(
      [
        ErrorCode.ERRO_INTERNO,
        ErrorCode.EXECUCAO_INTERROMPIDA,
        ErrorCode.IA_ENTRADA_INVALIDA,
        ErrorCode.IA_INDISPONIVEL,
        ErrorCode.IA_SAIDA_INVALIDA,
        ErrorCode.IA_TEMPO_ESGOTADO,
        ErrorCode.INDISPONIVEL_TENTE_DE_NOVO,
        ErrorCode.LIMITE_DA_EXECUCAO,
        ErrorCode.PEDIDO_ACIMA_DO_TETO,
        ErrorCode.TEMPO_ESGOTADO,
      ].sort(),
    )
    expect(Object.values(SEM_RESPOSTA_POR_CODIGO).filter((decisao) => decisao !== 'sem_resposta' && decisao !== 'nao_conta')).toEqual([])
  })

  it('a lista que a consulta usa sai do registro', () => {
    expect([...SEM_RESPOSTA_DO_TUTOR].sort()).toEqual(Object.values(ErrorCode).filter((codigo) => SEM_RESPOSTA_POR_CODIGO[codigo] === 'sem_resposta').sort())
  })
})

describe('SEM_RESPOSTA_DO_TUTOR: o que a supervisão do professor conta como pergunta sem resposta', () => {
  it('são os passageiros e o corte do limite da execução, e só ele a mais', () => {
    expect([...SEM_RESPOSTA_DO_TUTOR].sort()).toEqual([...PASSAGEIROS, ErrorCode.LIMITE_DA_EXECUCAO].sort())
  })

  it('o corte do limite não é passageiro: repetir o mesmo pedido dá o mesmo corte, e a tela não oferece "Tentar de novo"', () => {
    expect(PASSAGEIROS).not.toContain(ErrorCode.LIMITE_DA_EXECUCAO)
  })

  it('a volta do código para antes da 8.0 tira da supervisão a pergunta cortada: o critério de lá era só `PASSAGEIROS`, e o de agora conta o corte (`docs/runbook.md`, "Voltar o código depois da agentes 9.0")', () => {
    // O código anterior à 8.0 contava como "sem resposta" apenas os `PASSAGEIROS`: o turno que terminou `LIMITE_DA_EXECUCAO` sai de `semRespostaHoje` e de `ultimasTrocas`.
    const contaNoCodigoAnterior = (erro: ErrorCode): boolean => PASSAGEIROS.includes(erro)
    const contaAgora = (erro: ErrorCode): boolean => SEM_RESPOSTA_DO_TUTOR.includes(erro)
    expect(contaNoCodigoAnterior(ErrorCode.LIMITE_DA_EXECUCAO)).toBe(false)
    expect(contaAgora(ErrorCode.LIMITE_DA_EXECUCAO)).toBe(true)
  })

  it('não repete código', () => {
    expect(new Set(SEM_RESPOSTA_DO_TUTOR).size).toBe(SEM_RESPOSTA_DO_TUTOR.length)
  })
})
