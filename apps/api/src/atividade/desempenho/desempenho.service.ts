import { DomainException, AuditoriaRecorder, requestSessao, type Database } from '@educa/core'
import { alcanceDe, ErrorCode, desempenhoDaTurmaResponseSchema, MAXIMO_DE_HABILIDADES_NO_DESEMPENHO, type DesempenhoDaTurmaQuery, type DesempenhoDaTurmaResponse } from '@educa/shared'
import { AtencaoRepository } from '../atencao/atencao.repository.js'
import { DesempenhoRepository, type DisciplinasDaLeitura } from './desempenho.repository.js'

const registro = new AuditoriaRecorder()

interface Soma {
  acertos: number
  total: number
}

/**
 * `GET /v1/turmas/:id/desempenho` (MVP, A3; D34, D45, D46): o acerto por habilidade da turma e de cada aluno dela,
 * **só de lote aprovado**. Correção pendente ou rejeitada não entra em número nenhum. São contagens de questões:
 * não há nota, conceito, faixa, posição nem texto sobre aluno.
 *
 * - **A professora** com vínculo `confirmado` na turma lê o desempenho **nas disciplinas dela** naquela turma, sem
 *   registro. A professora de outra turma responde como inexistente.
 * - **A coordenação** (`nominal_auditado`) é obrigada a dizer a finalidade, e a leitura grava `turma.desempenho_lido`
 *   **na mesma transação, a cada leitura, antes de responder** (regra 20, item 10): sem registro, sem resposta. A
 *   finalidade é conferida antes de procurar a turma, então a falta dela responde igual para qualquer id. A turma de
 *   outra escola responde como inexistente, **sem** gravar auditoria.
 * - Entram os alunos que estão na turma agora; a soma da turma é a soma deles, para o número da tela fechar.
 */
export class DesempenhoService {
  constructor(private readonly banco: Database) {}

  async read(turmaId: string, { finalidade }: DesempenhoDaTurmaQuery): Promise<DesempenhoDaTurmaResponse> {
    const alcance = alcanceDe(requestSessao().papel, 'desempenho_da_turma', 'ler')
    const nominalAuditado = alcance === 'nominal_auditado'
    if (!nominalAuditado && alcance !== 'turma_vinculada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    if (nominalAuditado && finalidade === undefined) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)

    // `repeatable read`: o acerto sai de quatro leituras (`AtencaoRepository.acertos`), e elas e a contagem dos lotes são do mesmo instante. Não é `read only` porque a leitura da coordenação grava a auditoria aqui dentro.
    const resposta = await this.banco.transaction(async (tx) => {
      const desempenho = new DesempenhoRepository(tx)
      let disciplinas: DisciplinasDaLeitura
      if (nominalAuditado) {
        if (!(await desempenho.turmaDaEscola(turmaId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        disciplinas = 'todas'
      } else {
        disciplinas = await desempenho.disciplinasDaProfessora(turmaId)
        if (disciplinas.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      }

      const lotesAprovados = await desempenho.lotesAprovados(turmaId, disciplinas)
      const alunos = await desempenho.alunos(turmaId)
      const acertos = lotesAprovados === 0 ? [] : await new AtencaoRepository(tx).acertosPorAlunoEHabilidade(turmaId, disciplinas)
      const descricoes = lotesAprovados === 0 ? new Map<string, string>() : await desempenho.descricoesDasHabilidades(turmaId, disciplinas)

      // `null` é a questão sem habilidade da BNCC (classificacao-bncc, 10.0): a linha dela fica à parte, sem código nem descrição inventados e nunca somada à de uma habilidade.
      const habilidade = (codigo: string | null) => (codigo === null ? null : { codigo, descricao: descricoes.get(codigo) ?? codigo })
      const daTurma = new Set(alunos.map((aluno) => aluno.alunoId))
      const porAluno = new Map<string, Map<string | null, Soma>>()
      const porHabilidade = new Map<string | null, Soma & { alunosAbaixoDaMetade: number }>()
      for (const linha of acertos) {
        // Quem saiu da turma não é mais aluno desta professora: o resultado dele sai do painel da turma (regra 20, item 5).
        if (!daTurma.has(linha.alunoId)) continue
        const doAluno = porAluno.get(linha.alunoId) ?? new Map<string | null, Soma>()
        doAluno.set(linha.codigo, { acertos: linha.acertos, total: linha.total })
        porAluno.set(linha.alunoId, doAluno)
        const soma = porHabilidade.get(linha.codigo) ?? { acertos: 0, total: 0, alunosAbaixoDaMetade: 0 }
        soma.acertos += linha.acertos
        soma.total += linha.total
        if (linha.acertos * 2 < linha.total) soma.alunosAbaixoDaMetade += 1
        porHabilidade.set(linha.codigo, soma)
      }
      // Na ordem do código, e a linha sem habilidade por último.
      const codigos = [...porHabilidade.keys()].sort((a, b) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1)).slice(0, MAXIMO_DE_HABILIDADES_NO_DESEMPENHO)

      const montada = {
        turmaId,
        lotesAprovados,
        porHabilidade: codigos.map((codigo) => ({ habilidade: habilidade(codigo), ...(porHabilidade.get(codigo) ?? { acertos: 0, total: 1, alunosAbaixoDaMetade: 0 }) })),
        alunos: alunos.map((aluno) => {
          const doAluno = porAluno.get(aluno.alunoId) ?? new Map<string | null, Soma>()
          const partes = codigos.flatMap((codigo) => {
            const soma = doAluno.get(codigo)
            return soma === undefined ? [] : [{ habilidade: habilidade(codigo), acertos: soma.acertos, total: soma.total }]
          })
          return { alunoId: aluno.alunoId, nome: aluno.nome, acertos: partes.reduce((soma, parte) => soma + parte.acertos, 0), total: partes.reduce((soma, parte) => soma + parte.total, 0), porHabilidade: partes }
        }),
      }
      if (nominalAuditado && finalidade !== undefined) {
        await registro.save(tx, 'turma.desempenho_lido', { entidadeId: turmaId, depois: { quantidade: montada.alunos.length, lotesAprovados }, finalidade })
      }
      return montada
    }, { isolationLevel: 'repeatable read' })
    return desempenhoDaTurmaResponseSchema.parse(resposta)
  }
}
