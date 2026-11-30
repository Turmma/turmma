import type { Locator, Page, Request } from '@playwright/test'
import { servirOsAssetsDireto } from '../assets-diretos.ts'
import { criarAtividadeNoBanco, ProfessoraApiClient } from '../atividade-db.ts'
import { SIGN_IN_TIMEOUT_MS } from '../casca.ts'
import { expect } from '../profiles.ts'
import { colocarAlunoNaTurma, colocarAlunosNaTurmaNoBanco, confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarAlunoComMatricula, criarEquipeComSenha, type EquipeDeTeste } from '../seed.ts'
import { fotoDaFolha, type FotoDeFolha, type LetraDaFolha } from './folhas.ts'

/**
 * O que os e2e da leitura das folhas (prova-no-papel, 15.0 e 16.0) montam do mesmo jeito: a escola com a professora, a turma de Química e a prova **aplicada no papel**, a lista das folhas com o código de cada
 * uma, as leituras que subiram à API e a tela de leitura aberta.
 */
export const DISCIPLINA = 'Química'
export const TITULO = 'Prova de estequiometria'
export const QUESTOES = 3
export const LEITURA = '/papel/leituras/'

export interface Escola {
  readonly professora: EquipeDeTeste
  readonly dela: ProfessoraApiClient
  readonly turmaId: string
  readonly atividadeId: string
}

/** A escola com a professora, a turma de Química com os alunos dados e a prova **aplicada no papel** (cada aluno ativo já tem a folha). A professora tem a sessão aberta. */
export async function montarEscola(page: Page, nomes: readonly string[] = ['Ana Souza', 'Bia Lima', 'Caio Rocha']): Promise<Escola & { readonly alunosIds: readonly string[] }> {
  const professora = await criarEquipeComSenha()
  const alocacao = await criarAlocacaoDoProfessor(professora.escolaId, professora.usuarioId, [DISCIPLINA])
  await confirmarVinculosNoBanco(professora.escolaId, alocacao.vinculoIds)
  const turma = { turmaId: alocacao.turmaId, turmaNome: alocacao.turmaNome, serieNome: '' }
  const [primeiro, ...resto] = nomes
  const alunosIds: string[] = []
  if (primeiro !== undefined) {
    const aluno = await criarAlunoComMatricula({ escola: professora, nome: primeiro })
    await colocarAlunoNaTurma(aluno, turma)
    alunosIds.push(aluno.usuarioId)
  }
  if (resto.length > 0) await colocarAlunosNaTurmaNoBanco(professora.escolaId, alocacao.turmaId, resto)
  const { artefatoId } = await criarAtividadeNoBanco(professora.escolaId, professora.usuarioId, alocacao.turmaId, DISCIPLINA, TITULO)
  // Os pedaços do aplicativo vêm direto, sem a rede do perfil, como em `professor-painel-no-papel.spec.ts`: o que o caso mede é a leitura, e não o download do bundle.
  await servirOsAssetsDireto(page)
  const dela = await ProfessoraApiClient.entrar(page.request, professora)
  const atividadeId = await dela.aplicarNoPapel(artefatoId, alocacao.turmaId, 2)
  return { professora, dela, turmaId: alocacao.turmaId, atividadeId, alunosIds }
}

export interface FolhaDoAluno {
  readonly alunoId: string
  readonly nome: string
  readonly codigo: string
}

/** As folhas da prova pela API, com o código de cada uma (é o que o QR da folha impressa carrega). */
export async function folhasDe(escola: Escola): Promise<FolhaDoAluno[]> {
  const lista = await escola.dela.folhasDoPapel(escola.atividadeId)
  expect(lista.questoes).toBe(QUESTOES)
  return lista.alunos.flatMap((aluno) => (aluno.codigo === undefined ? [] : [{ alunoId: aluno.alunoId, nome: aluno.nome, codigo: aluno.codigo }]))
}
export const folhaDe = (folhas: readonly FolhaDoAluno[], nome: string): FolhaDoAluno => {
  const achada = folhas.find((folha) => folha.nome === nome)
  if (achada === undefined) throw new Error(`a folha de ${nome} não veio na lista`)
  return achada
}

/** As leituras que subiram à API: cada `PUT …/papel/leituras/<código>`, na ordem em que saíram. */
export function leiturasEnviadas(page: Page): Request[] {
  const enviadas: Request[] = []
  page.on('request', (pedido) => {
    if (pedido.method() === 'PUT' && pedido.url().includes(LEITURA)) enviadas.push(pedido)
  })
  return enviadas
}

export const seletor = (page: Page): Locator => page.locator('input[type="file"]')
export const linhas = (page: Page): Locator => page.getByRole('list', { name: 'Folhas lidas' })

/** A tela de leitura aberta, com o leitor pronto: "Escolher fotos" só liga quando o worker abriu e a lista chegou. */
export async function abrirALeitura(page: Page, escola: Escola): Promise<void> {
  await page.goto(`/professor/ler-folhas/${escola.atividadeId}`)
  await expect(page.getByRole('button', { name: 'Escolher fotos' })).toBeEnabled({ timeout: SIGN_IN_TIMEOUT_MS })
}

export async function escolher(page: Page, fotos: readonly FotoDeFolha[]): Promise<void> {
  await seletor(page).setInputFiles([...fotos])
}

export const foto = (folha: FolhaDoAluno, letras: readonly LetraDaFolha[], seed: number): FotoDeFolha => fotoDaFolha({ codigo: folha.codigo, letras, seed })

/** Os registros do navegador que poderiam guardar a prova: `localStorage`, `sessionStorage` e o conteúdo de todo banco do IndexedDB (cada registro de cada loja), num texto só. */
export async function registrosDoNavegador(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const guardados: string[] = []
    for (const armazenamento of [localStorage, sessionStorage]) for (let i = 0; i < armazenamento.length; i += 1) guardados.push(`${armazenamento.key(i) ?? ''}=${armazenamento.getItem(armazenamento.key(i) ?? '') ?? ''}`)
    for (const banco of await indexedDB.databases()) {
      guardados.push(`indexedDB:${banco.name ?? ''}`)
      const aberto = await new Promise<IDBDatabase>((resolver, recusar) => {
        const pedido = indexedDB.open(banco.name ?? '')
        pedido.onsuccess = () => resolver(pedido.result)
        pedido.onerror = () => recusar(pedido.error)
      })
      for (const loja of Array.from(aberto.objectStoreNames)) {
        const registros = await new Promise<unknown[]>((resolver, recusar) => {
          const pedido = aberto.transaction(loja, 'readonly').objectStore(loja).getAll()
          pedido.onsuccess = () => resolver(pedido.result)
          pedido.onerror = () => recusar(pedido.error)
        })
        guardados.push(`indexedDB:${banco.name ?? ''}/${loja}=${JSON.stringify(registros)}`)
      }
      aberto.close()
    }
    return guardados.join('\n')
  })
}
