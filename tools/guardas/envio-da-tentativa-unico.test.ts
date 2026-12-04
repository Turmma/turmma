import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { raizRepositorio } from '../ci/executar.ts'
import { alvosQueSumiram, CAMINHO_DA_FUNCAO, CAMINHO_DO_ALUNO, copiasDaEntrega, lerFontesDeApps, type ArquivoLido } from './envio-da-tentativa-unico.ts'

// A entrega da tentativa é uma função só, a do `packages/core` (atencao-na-turma, 2.0).

const PASTA_DAS_FIXTURES = 'tools/guardas/__fixtures__/envio-da-tentativa-unico'
const NA_API = 'apps/api/src/atividade/atencao/atencao.service.ts'

const lerFixture = (nome: string): string => readFileSync(join(raizRepositorio, PASTA_DAS_FIXTURES, nome), 'utf8')
const fixtureComo = (nome: string, caminho: string): ArquivoLido => ({ caminho, texto: lerFixture(nome) })

const raizes: string[] = []
afterEach(() => {
  for (const raiz of raizes.splice(0)) rmSync(raiz, { recursive: true, force: true })
})

function raizCom(arquivos: Record<string, string>): string {
  const raiz = mkdtempSync(join(tmpdir(), 'envio-da-tentativa-unico-'))
  raizes.push(raiz)
  for (const [caminho, texto] of Object.entries(arquivos)) {
    mkdirSync(dirname(join(raiz, caminho)), { recursive: true })
    writeFileSync(join(raiz, caminho), texto)
  }
  return raiz
}

describe('a cópia da entrega em apps/', () => {
  it.each([
    ['declaracao.ts', 2],
    ['arrow.ts', 1],
    ['expressao-nomeada.ts', 1],
    ['metodo.ts', 2],
    ['metodo-privado.ts', 2],
    ['metodo-do-objeto.ts', 2],
    ['membro-da-classe.ts', 2],
    ['propriedade-com-arrow.ts', 2],
    ['propriedade-com-funcao.ts', 2],
  ])('%s é acusado, na linha da declaração', (nome, linha) => {
    expect(copiasDaEntrega([fixtureComo(nome, NA_API)])).toEqual([`${NA_API}:${String(linha)}`])
  })

  it('importar, chamar, reexportar, desestruturar e citar o nome não é cópia', () => {
    expect(copiasDaEntrega([fixtureComo('legitimo.ts', NA_API)])).toEqual([])
  })

  it('a leitura alcança todo .ts e .tsx de apps/, e só o que a instalação e o build geram fica fora, pelo caminho', () => {
    const copia = lerFixture('arrow.ts')
    const raiz = raizCom({
      'apps/api/src/dist/copia.ts': copia,
      'apps/api/test/auxiliar.ts': copia,
      'apps/web/src/tela.tsx': copia,
      'apps/api/dist/gerado.ts': copia,
      'apps/web/node_modules/pacote/index.ts': copia,
      'apps/api/src/notas.md': copia,
    })
    expect(copiasDaEntrega(lerFontesDeApps(raiz)).sort()).toEqual(['apps/api/src/dist/copia.ts:1', 'apps/api/test/auxiliar.ts:1', 'apps/web/src/tela.tsx:1'])
  })
})

describe('o alvo some', () => {
  const FUNCAO = 'export function envioDaTentativa(): void {}'
  const ALUNO = "import { DomainException, envioDaTentativa } from '@educa/core'"
  const completos = { [CAMINHO_DA_FUNCAO]: FUNCAO, [CAMINHO_DO_ALUNO]: ALUNO }

  it('com a função no core e a tela do aluno a importando de lá, nada sumiu', () => {
    expect(alvosQueSumiram(raizCom(completos))).toEqual([])
    expect(alvosQueSumiram(raizCom({ ...completos, [CAMINHO_DO_ALUNO]: "import { envioDaTentativa as entrega } from '@educa/core'" }))).toEqual([])
  })

  it('o arquivo da função apagado reprova, sem lançar', () => {
    const raiz = raizCom({ [CAMINHO_DO_ALUNO]: ALUNO })
    expect(() => alvosQueSumiram(raiz)).not.toThrow()
    expect(alvosQueSumiram(raiz)).toEqual([CAMINHO_DA_FUNCAO])
  })

  it.each([
    ['renomeada', 'export function entregaDaTentativa(): void {}'],
    ['sem export', 'function envioDaTentativa(): void {}'],
    ['só reexportada', "export { envioDaTentativa } from './outro.js'"],
    ['trocada por um tipo com o mesmo nome', 'export interface envioDaTentativa {}'],
  ])('a função %s no arquivo dela reprova', (_caso, texto) => {
    expect(alvosQueSumiram(raizCom({ ...completos, [CAMINHO_DA_FUNCAO]: texto }))).toEqual([CAMINHO_DA_FUNCAO])
  })

  it.each([
    ['sem o import', "import { DomainException } from '@educa/core'"],
    ['com o import de outro lugar', "import { envioDaTentativa } from './envio.js'"],
    ['com o import de um subcaminho do core', "import { envioDaTentativa } from '@educa/core/material'"],
    ['com o nome como import padrão', "import envioDaTentativa from '@educa/core'"],
    ['com o import só de tipo', "import type { envioDaTentativa } from '@educa/core'"],
    ['com o nome só de tipo no import', "import { type envioDaTentativa } from '@educa/core'"],
    ['com o import do core inteiro', "import * as core from '@educa/core'"],
    ['com o core só reexportado', "export { envioDaTentativa } from '@educa/core'"],
  ])('a tela do aluno %s reprova', (_caso, texto) => {
    expect(alvosQueSumiram(raizCom({ ...completos, [CAMINHO_DO_ALUNO]: texto }))).toEqual([CAMINHO_DO_ALUNO])
  })

  it('a tela do aluno apagada reprova, sem lançar', () => {
    const raiz = raizCom({ [CAMINHO_DA_FUNCAO]: FUNCAO })
    expect(() => alvosQueSumiram(raiz)).not.toThrow()
    expect(alvosQueSumiram(raiz)).toEqual([CAMINHO_DO_ALUNO])
  })
})

describe('o repositório de verdade', () => {
  it('nenhum arquivo de apps/ tem a sua cópia da entrega', () => {
    const arquivos = lerFontesDeApps(raizRepositorio)
    // A lista vazia não é "nada a cobrar": é a leitura que não achou os arquivos.
    expect(arquivos.length).toBeGreaterThan(300)
    expect(copiasDaEntrega(arquivos)).toEqual([])
  })

  it('a função e a tela do aluno estão onde a guarda espera', () => {
    expect(alvosQueSumiram(raizRepositorio)).toEqual([])
  })
})
