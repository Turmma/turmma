import { correcaoDaDiscursivaNoPapelSchema, discursivasDoAlunoNoPapelResponseSchema, folhasResponseSchema, leituraResponseSchema, reimpressaoResponseSchema, type CorrecaoDaDiscursivaNoPapel, type DiscursivasDoAlunoNoPapelResponse, type FolhasResponse, type LancarDiscursivaRequest, type LancarRespostasRequest, type LerFolhaRequest, type LeituraResponse, type MarcaGravada, type ReimpressaoResponse } from '@educa/shared'
import { queryOptions } from '@tanstack/react-query'
import { ATIVIDADES_QUERY_KEY, DISCURSIVAS_QUERY_KEY } from '../../../api/chaves-do-professor'
import { EMPTY_BODY } from '../../../api/client'
import { quemEstaNaSessao, authedGet, authedRequest } from '../../../api/sessao'
import { baixarPdf, saveArquivo } from '../artefatos/api/artefatos'

/**
 * A prova no papel vista pelo professor da turma (prova-no-papel, 12.0; Tech Spec §4): a lista das folhas com as contagens, o PDF dos cadernos e a
 * reimpressão. A escola, o ano e a pessoa vêm do token, e o `alunoId` que vai na rota é conferido pela API contra a turma da aplicação (regra 10, item 4).
 * **Nenhuma saída traz versão, ordem, gabarito nem imagem**: o professor nunca vê qual aluno tem qual versão (PRD §4).
 */
const CAMINHO = '/v1/atividades-aplicadas'

const doPapel = (atividadeAplicadaId: string): string => `${CAMINHO}/${encodeURIComponent(atividadeAplicadaId)}/papel`

/**
 * `GET …/papel/folhas`: um aluno por linha, com a situação da folha (`sem_folha`, `falta`, `lida`, `manual`) e as contagens (RF14).
 *
 * - **A chave leva a aplicação e a pessoa da sessão**: a segunda pessoa na mesma aba, sem recarregar, nunca lê a lista da anterior, e a resposta atrasada de
 *   outra prova cai na chave dela, e não na desta.
 * - **`gcTime: 0`**: o nome do aluno sai da memória quando o painel sai da tela (regra 20), e voltar ao painel, vindo da leitura, relê as contagens.
 */
export function folhasQueryOptions(atividadeAplicadaId: string) {
  return queryOptions({
    queryKey: [...ATIVIDADES_QUERY_KEY, 'papel-folhas', quemEstaNaSessao()?.usuarioId ?? null, atividadeAplicadaId],
    queryFn: ({ signal }): Promise<FolhasResponse> => authedGet(`${doPapel(atividadeAplicadaId)}/folhas`, folhasResponseSchema, signal),
    gcTime: 0,
  })
}

/**
 * `POST …/papel/folhas/:alunoId/reimpressao`: o código novo da folha do aluno, e o antigo deixa de valer; o aluno sem folha (entrou depois) ganha a
 * primeira. O código não vai à tela: ele só sobe, no QR do PDF que se imprime em seguida.
 */
export function reimprimirFolha(atividadeAplicadaId: string, alunoId: string): Promise<ReimpressaoResponse> {
  return authedRequest(`${doPapel(atividadeAplicadaId)}/folhas/${encodeURIComponent(alunoId)}/reimpressao`, reimpressaoResponseSchema, { metodo: 'POST', corpo: {} })
}

/**
 * `PUT …/papel/alunos/:alunoId/respostas`: o lançamento à mão, as letras de cada posição **do caderno do aluno** (a tela nunca sabe a versão). `204`. Por cima de respostas com outras marcas a API
 * responde `409 LEITURA_DIFERENTE`, e só com `substituir` ela troca (e audita). O corpo é estrito: sem origem, sem autor e sem `conferida`.
 */
export function lancarRespostas(atividadeAplicadaId: string, alunoId: string, marcas: readonly MarcaGravada[], substituir: boolean): Promise<void> {
  const corpo: LancarRespostasRequest = { marcas: [...marcas], substituir }
  return authedRequest(`${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/respostas`, EMPTY_BODY, { metodo: 'PUT', corpo })
}

/** `DELETE …/papel/alunos/:alunoId/respostas`: desfaz a leitura do aluno (a tentativa sai) e a folha pode ser lida de novo. `204`, também sem respostas. */
export function desfazerRespostas(atividadeAplicadaId: string, alunoId: string): Promise<void> {
  return authedRequest(`${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/respostas`, EMPTY_BODY, { metodo: 'DELETE' })
}

/**
 * `GET …/papel/cadernos.pdf`: o caderno e a folha de cada aluno com folha ativa, em ordem alfabética, ou só os de um (`alunoId`). É binário, e por isso passa
 * pelo mesmo pedido do PDF do artefato (a sessão no cabeçalho, nunca na URL); o arquivo vai ao navegador como download. O `PDF_OCUPADO` sai com o `motivo`.
 */
export async function baixarOsCadernos(atividadeAplicadaId: string, alunoId?: string): Promise<void> {
  const consulta = alunoId === undefined ? '' : `?alunoId=${encodeURIComponent(alunoId)}`
  saveArquivo(await baixarPdf(`${doPapel(atividadeAplicadaId)}/cadernos.pdf${consulta}`, 'cadernos.pdf'))
}

/**
 * `GET …/papel/discursivas.pdf` (assistente-e-papel-na-discursiva): a folha das discursivas, uma cópia sem nome de ninguém, sem parâmetro. Divide com os cadernos o limite de um PDF por usuário, e o `PDF_OCUPADO` sai com o `motivo`.
 */
export async function baixarAsDiscursivas(atividadeAplicadaId: string): Promise<void> {
  saveArquivo(await baixarPdf(`${doPapel(atividadeAplicadaId)}/discursivas.pdf`, 'discursivas.pdf'))
}

/** "Marcar presente" na prova sem objetiva: o lançamento à mão sem marca nenhuma, que cria a tentativa; o `desfazerRespostas` a apaga. */
export function marcarPresenca(atividadeAplicadaId: string, alunoId: string): Promise<void> {
  return lancarRespostas(atividadeAplicadaId, alunoId, [], false)
}

/**
 * `PUT …/papel/leituras/:codigo`: as marcas de uma folha lida, na posição do caderno, e `substituir`. **O corpo só tem isso** (RF6): a imagem nunca sobe, e o schema da API é estrito. O código vai na rota porque a folha é
 * dele; quem o procura é o servidor, com a escola e a aplicação do token. A resposta diz de quem é a folha.
 */
export function readFolha(atividadeAplicadaId: string, codigo: string, corpo: LerFolhaRequest): Promise<LeituraResponse> {
  return authedRequest(`${doPapel(atividadeAplicadaId)}/leituras/${encodeURIComponent(codigo)}`, leituraResponseSchema, { metodo: 'PUT', corpo })
}

const discursivasDoAluno = (atividadeAplicadaId: string, alunoId: string): string => `${doPapel(atividadeAplicadaId)}/alunos/${encodeURIComponent(alunoId)}/discursivas`

/**
 * `GET …/papel/alunos/:alunoId/discursivas` (assistente-e-papel-na-discursiva): as discursivas de um aluno do lote, com a rubrica e a versão mais nova do lançamento. **A chave leva o aluno**: a resposta atrasada de um nunca preenche a tela do
 * seguinte. `gcTime: 0`: o nome e o que foi lançado não ficam na memória depois de a tela sair (regra 20).
 */
export function discursivasDoAlunoQueryOptions(atividadeAplicadaId: string, alunoId: string) {
  return queryOptions({
    queryKey: [...DISCURSIVAS_QUERY_KEY, atividadeAplicadaId, 'papel', alunoId],
    queryFn: ({ signal }): Promise<DiscursivasDoAlunoNoPapelResponse> => authedGet(discursivasDoAluno(atividadeAplicadaId, alunoId), discursivasDoAlunoNoPapelResponseSchema, signal),
    gcTime: 0,
  })
}

/** `PUT …/papel/alunos/:alunoId/discursivas/:numero`: o nível de cada critério (nulo na em branco) e a devolutiva, sem texto do aluno. Idempotente antes da aprovação; depois dela, sem `reabrir`, `CONFLITO`. */
export function lancarDiscursiva(atividadeAplicadaId: string, alunoId: string, numero: number, pedido: LancarDiscursivaRequest): Promise<CorrecaoDaDiscursivaNoPapel> {
  return authedRequest(`${discursivasDoAluno(atividadeAplicadaId, alunoId)}/${String(numero)}`, correcaoDaDiscursivaNoPapelSchema, { metodo: 'PUT', corpo: pedido })
}
