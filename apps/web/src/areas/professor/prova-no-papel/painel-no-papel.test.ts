import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../api/client'
import { haFolhaParaImprimir, nadaFoiLido, TEXTO_DO_ERRO_DO_PDF, TEXTO_DO_PDF_DA_ESCOLA, TEXTO_DO_PDF_DO_USUARIO, textoDasContagens, textoDoErroDoPdf } from './painel-no-papel'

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
  it('"<n> lidas · <n> faltam" usa os dois números, cada um no seu lugar', () => {
    expect(textoDasContagens({ lidas: 3, faltam: 7 })).toBe('3 lidas · 7 faltam')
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
