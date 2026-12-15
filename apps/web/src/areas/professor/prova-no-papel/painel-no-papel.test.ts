import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../api/client'
import { haFolhaParaImprimir, nadaFoiLido, TEXTO_DA_PRESENCA_RECUSADA, TEXTO_DO_ERRO_AO_SALVAR, textoDasPresencas, textoDoErroDaPresenca, textoDosSemPresenca, TEXTO_DO_ERRO_DO_PDF, TEXTO_DO_PDF_DA_ESCOLA, TEXTO_DO_PDF_DO_USUARIO, textoDasContagens, textoDoErroDoPdf, textoDosSemFolha } from './painel-no-papel'

describe('textoDoErroDoPdf', () => {
  it('o limite do próprio usuário diz para esperar o PDF que baixa', () => {
    expect(textoDoErroDoPdf(new ApiError('PDF_OCUPADO', undefined, undefined, 'usuario'))).toBe(TEXTO_DO_PDF_DO_USUARIO)
  })

  it('o limite da escola e o da instância dizem um minuto', () => {
    expect(textoDoErroDoPdf(new ApiError('PDF_OCUPADO', undefined, undefined, 'escola'))).toBe(TEXTO_DO_PDF_DA_ESCOLA)
    expect(textoDoErroDoPdf(new ApiError('PDF_OCUPADO', undefined, undefined, 'instancia'))).toBe(TEXTO_DO_PDF_DA_ESCOLA)
  })

  it('outro código da API e o que não é erro da API dizem a falha comum', () => {
    expect(textoDoErroDoPdf(new ApiError('LIMITE_EXCEDIDO'))).toBe(TEXTO_DO_ERRO_DO_PDF)
    expect(textoDoErroDoPdf(new Error('PDF_OCUPADO'))).toBe(TEXTO_DO_ERRO_DO_PDF)
    // O que só se parece com o erro da API (o mesmo código e o mesmo motivo, mas de outro lugar) não é dele.
    expect(textoDoErroDoPdf({ codigo: 'PDF_OCUPADO', motivo: 'usuario' })).toBe(TEXTO_DO_ERRO_DO_PDF)
    expect(textoDoErroDoPdf(undefined)).toBe(TEXTO_DO_ERRO_DO_PDF)
  })
})

describe('as contagens do painel', () => {
  it('"<n> alunos ficam sem folha" soma quem tem folha por ler e quem nunca teve folha, e sem ninguém não diz zero (RF15, RF18)', () => {
    expect(textoDosSemFolha({ faltam: 3, semFolha: 0 })).toBe('3 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')
    expect(textoDosSemFolha({ faltam: 0, semFolha: 2 })).toBe('2 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')
    expect(textoDosSemFolha({ faltam: 3, semFolha: 2 })).toBe('5 alunos ficam sem folha. Eles entram na segunda chamada, se você abrir.')
    expect(textoDosSemFolha({ faltam: 1, semFolha: 0 })).toBe('1 aluno fica sem folha. Ele entra na segunda chamada, se você abrir.')
    expect(textoDosSemFolha({ faltam: 0, semFolha: 0 })).toBeUndefined()
  })

  it('"<n> lidas · <n> faltam" usa os dois números, cada um no seu lugar', () => {
    expect(textoDasContagens({ lidas: 3, faltam: 7 })).toBe('3 lidas · 7 faltam')
    expect(textoDasContagens({ lidas: 2, faltam: 1 })).toBe('2 lidas · 1 falta')
  })

  it('há o que imprimir quando algum aluno tem folha ativa, e não quando todos estão sem folha', () => {
    expect(haFolhaParaImprimir({ alunos: 5, semFolha: 4 })).toBe(true)
    expect(haFolhaParaImprimir({ alunos: 5, semFolha: 5 })).toBe(false)
    expect(haFolhaParaImprimir({ alunos: 0, semFolha: 0 })).toBe(false)
  })

  it('nada foi lido só quando nem a leitura nem o lançamento à mão tocaram a prova', () => {
    expect(nadaFoiLido({ lidas: 0, manuais: 0 })).toBe(true)
    expect(nadaFoiLido({ lidas: 1, manuais: 0 })).toBe(false)
    expect(nadaFoiLido({ lidas: 0, manuais: 1 })).toBe(false)
  })
})

describe('os textos da prova sem objetiva (assistente-e-papel-na-discursiva)', () => {
  it('o singular e o plural de presentes, e quem entrou depois conta como sem presença', () => {
    expect(textoDasPresencas({ lidas: 0, manuais: 1, faltam: 1, semFolha: 1 })).toBe('1 presente · 2 sem presença marcada')
    expect(textoDasPresencas({ lidas: 0, manuais: 0, faltam: 0, semFolha: 0 })).toBe('0 presentes · 0 sem presença marcada')
    // A folha que a API diz lida é de quem esteve presente, como no selo e na linha do aluno.
    expect(textoDasPresencas({ lidas: 1, manuais: 1, faltam: 0, semFolha: 0 })).toBe('2 presentes · 0 sem presença marcada')
  })

  it('o aviso de quem fica sem presença soma quem falta e quem não tem folha, e não diz zero', () => {
    expect(textoDosSemPresenca({ faltam: 0, semFolha: 0 })).toBeUndefined()
    expect(textoDosSemPresenca({ faltam: 0, semFolha: 1 })).toBe('1 aluno fica sem presença marcada. Ele entra na segunda chamada, se você abrir.')
    expect(textoDosSemPresenca({ faltam: 1, semFolha: 1 })).toBe('2 alunos ficam sem presença marcada. Eles entram na segunda chamada, se você abrir.')
  })

  it('só o `404` da API diz que a prova pode ter sido encerrada; o resto é a falha de salvar', () => {
    expect(textoDoErroDaPresenca(new ApiError('NAO_ENCONTRADO'))).toBe(TEXTO_DA_PRESENCA_RECUSADA)
    expect(textoDoErroDaPresenca(new ApiError('LIMITE_EXCEDIDO'))).toBe(TEXTO_DO_ERRO_AO_SALVAR)
    expect(textoDoErroDaPresenca({ codigo: 'NAO_ENCONTRADO' })).toBe(TEXTO_DO_ERRO_AO_SALVAR)
  })
})
