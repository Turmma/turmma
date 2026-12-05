import { randomUUID } from 'node:crypto'
import { Client } from 'pg'
import type { LoteApresentado } from '../../packages/shared/src/atividade/correcao.ts'
import { urlDoBancoDeTeste } from '../../tools/ci/compose.ts'
import { habilidadeOficial } from './governanca.ts'
import { matricularAlunosNaTurmaNoBanco } from './seed.ts'

/**
 * A turma com quem precisa de atenção (atencao-na-turma, 9.0; `cenarios.md` §4b; D88), gravada direto no banco: é a semente do e2e da aba Alunos e a da vitrine. Três listas encerradas, com o lote aprovado
 * pela professora e a validação registrada (D56), e **as respostas de cada um batendo com a correção dele**, para a tela da atividade contar a mesma coisa que a lista de atenção. As duas primeiras são de
 * EF07MA01; a terceira, "Prova de frações", é de EF07MA08. Cinco alunos, de nome inventado (regra 20, item 17):
 *
 * - um em dia, acima da metade e com tudo enviado;
 * - um com os dois motivos: 3 de 8 em EF07MA01, em duas atividades, e não enviou a prova;
 * - um que só não enviou a prova;
 * - um só abaixo da metade: 2 de 8;
 * - um **transferido** depois das listas: tem os dois motivos na turma antiga, e por isso a ausência dele na lista é a regra, e não falta de dado.
 *
 * Com `comListaDeDois` (11.0, a aba Hoje) entra uma quarta lista de EF07MA01 que só dois alunos da turma enviaram: é a atividade abaixo do piso de 3, na mesma habilidade de duas que passam dele. Fica fora do padrão porque ela põe
 * "Não enviou" nos outros, e a lista de atenção do e2e de Alunos é a das três.
 *
 * Porque serve aos dois, a semente continua **sintética**: nada de caso "realista" nem de dado copiado de escola de verdade para depurar (regra 20, item 17).
 */
export interface TurmaComAtencao {
  readonly emDia: string
  readonly comDoisMotivos: string
  readonly soNaoEnviou: string
  readonly soAbaixo: string
  readonly transferido: string
}

export const TITULO_DA_PROVA_NAO_ENVIADA = 'Prova de frações'
export const TITULO_DA_LISTA_DE_DOIS = 'Múltiplos e divisores: lista curta'
const QUESTOES = 4
const GABARITO = [0, 1, 2, 3] as const

/** Cada papel da turma, com os acertos em cada lista, na ordem de `LISTAS`; `null` é a lista que o aluno não enviou. */
const POR_PAPEL = {
  emDia: { nome: 'Ana Sintética', acertos: [3, 4, 4, 2] },
  comDoisMotivos: { nome: 'Bruno Sintético', acertos: [1, 2, null, null] },
  soNaoEnviou: { nome: 'Carla Sintética', acertos: [4, 3, null, 3] },
  soAbaixo: { nome: 'Davi Sintético', acertos: [1, 1, 4, null] },
  transferido: { nome: 'Elisa Sintética', acertos: [0, 1, null, null] },
} as const satisfies Record<keyof TurmaComAtencao, { readonly nome: string; readonly acertos: readonly (number | null)[] }>
const ALUNOS = Object.values(POR_PAPEL)

const LISTAS = [
  { titulo: 'Múltiplos e divisores: lista 1', habilidade: 'EF07MA01' },
  { titulo: 'Múltiplos e divisores: lista 2', habilidade: 'EF07MA01' },
  { titulo: TITULO_DA_PROVA_NAO_ENVIADA, habilidade: 'EF07MA08' },
  { titulo: TITULO_DA_LISTA_DE_DOIS, habilidade: 'EF07MA01' },
] as const

async function comBanco<T>(tarefa: (banco: Client) => Promise<T>): Promise<T> {
  const banco = new Client({ connectionString: urlDoBancoDeTeste() })
  await banco.connect()
  try {
    return await tarefa(banco)
  } finally {
    await banco.end()
  }
}

async function id(banco: Client, instrucao: string, parametros: unknown[]): Promise<string> {
  const { rows } = await banco.query<{ id: string }>(instrucao, parametros)
  const criado = rows[0]?.id
  if (criado === undefined) throw new Error(`a semente da atenção não criou a linha: ${instrucao}`)
  return criado
}

/** A alternativa que o aluno marcou: acertou as primeiras `acertos` questões e errou as outras, marcando a seguinte à do gabarito. */
const marcada = (questao: number, acertos: number): number => (questao < acertos ? (GABARITO[questao] ?? 0) : ((GABARITO[questao] ?? 0) + 1) % QUESTOES)

/** O resumo que a professora viu ao aprovar, calculado das mesmas respostas, no formato que o contrato lê (`loteApresentadoSchema`). Só número e código da BNCC. */
function apresentado(habilidade: { readonly codigo: string; readonly descricao: string }, alunosDaTurma: number, enviados: readonly number[]): LoteApresentado {
  const total = enviados.reduce((soma, acertos) => soma + acertos, 0)
  return {
    resumo: {
      alunosDaTurma,
      corrigidos: enviados.length,
      questoes: QUESTOES,
      mediaDeAcertos: total / enviados.length,
      distribuicao: [0, 1, 2, 3, 4].map((faixa) => ({ de: faixa, ate: faixa, alunos: enviados.filter((acertos) => acertos === faixa).length })),
      porHabilidade: [{ habilidade, acertos: total, total: enviados.length * QUESTOES }],
      porQuestao: GABARITO.map((gabarito, questao) => {
        const porAlternativa = [0, 1, 2, 3].map((alternativa) => enviados.filter((acertos) => marcada(questao, acertos) === alternativa).length)
        return { numero: questao + 1, habilidade, gabarito, acertos: porAlternativa[gabarito] ?? 0, porAlternativa, emBranco: 0, quaseTodosAcertaram: false }
      }),
    },
    destaques: [],
  }
}

/**
 * Monta a turma acima na turma (e na disciplina) em que a professora tem vínculo. `marca` vai no fim de cada nome, para o teste que precisa de nomes seus; `tituloDaProva` troca o da lista não enviada.
 */
export async function semearAtencaoNaTurma(
  escolaId: string,
  turmaId: string,
  professoraId: string,
  { marca = '', tituloDaProva = TITULO_DA_PROVA_NAO_ENVIADA, comListaDeDois = false }: { readonly marca?: string; readonly tituloDaProva?: string; readonly comListaDeDois?: boolean } = {},
): Promise<TurmaComAtencao & { readonly transferidoId: string }> {
  const comMarca = (nome: string): string => (marca === '' ? nome : `${nome} ${marca}`)
  const alunos = await matricularAlunosNaTurmaNoBanco(
    escolaId,
    turmaId,
    ALUNOS.map((aluno) => comMarca(aluno.nome)),
  )
  const transferidoId = alunos[ALUNOS.indexOf(POR_PAPEL.transferido)]?.usuarioId
  if (transferidoId === undefined) throw new Error('a semente da atenção não criou o aluno que se transfere')
  await comBanco(async (banco) => {
    const { rows } = await banco.query<{ anoLetivoId: string; disciplinaId: string; serieId: string }>(
      `select v.ano_letivo_id as "anoLetivoId", v.disciplina_id as "disciplinaId", t.serie_id as "serieId"
         from vinculo v join turma t on t.escola_id = v.escola_id and t.id = v.turma_id
        where v.escola_id = $1 and v.turma_id = $2 and v.usuario_id = $3 and v.papel = 'professor' and v.estado = 'confirmado'`,
      [escolaId, turmaId, professoraId],
    )
    const vinculoDela = rows[0]
    if (vinculoDela === undefined) throw new Error('a semente da atenção pede a professora com vínculo confirmado na turma')
    const { anoLetivoId, disciplinaId, serieId } = vinculoDela

    const listas = comListaDeDois ? LISTAS : LISTAS.filter((lista) => lista.titulo !== TITULO_DA_LISTA_DE_DOIS)
    for (const [indice, lista] of listas.entries()) {
      const titulo = lista.habilidade === 'EF07MA08' ? tituloDaProva : lista.titulo
      const habilidade = habilidadeOficial(lista.habilidade)
      const conteudo = {
        tipo: 'atividade_objetiva',
        titulo,
        questoes: GABARITO.map((gabarito, questao) => ({
          enunciado: `Enunciado sintético da questão ${String(questao + 1)}`,
          alternativas: ['Alternativa A', 'Alternativa B', 'Alternativa C', 'Alternativa D'],
          gabarito,
          habilidade,
          citacao: { materialId: randomUUID(), pagina: questao + 1, trecho: 'Trecho sintético do material' },
          explicacao: `Explicação sintética da questão ${String(questao + 1)}`,
        })),
      }
      const artefatoId = await id(
        banco,
        "insert into artefato (escola_id, ano_letivo_id, turma_id, disciplina_id, tipo, titulo, conteudo, criado_por) values ($1, $2, $3, $4, 'atividade_objetiva', $5, $6, $7) returning id",
        [escolaId, anoLetivoId, turmaId, disciplinaId, titulo, JSON.stringify(conteudo), professoraId],
      )
      const aplicadaId = await id(
        banco,
        "insert into atividade_aplicada (escola_id, ano_letivo_id, turma_id, artefato_id, avaliativa, estado, aplicada_por, encerrada_em) values ($1, $2, $3, $4, false, 'encerrada', $5, now()) returning id",
        [escolaId, anoLetivoId, turmaId, artefatoId, professoraId],
      )
      const enviaram = ALUNOS.flatMap((aluno, posicao) => {
        const acertos = aluno.acertos[indice]
        const usuarioId = alunos[posicao]?.usuarioId
        return typeof acertos === 'number' && usuarioId !== undefined ? [{ usuarioId, acertos }] : []
      })

      await banco.query('begin')
      try {
        const entregaId = await id(banco, "insert into entrega (escola_id, ano_letivo_id, turma_id, funcao, tipo, atividade_aplicada_id) values ($1, $2, $3, 'correcao_de_objetiva', 'lote_de_correcao', $4) returning id", [
          escolaId,
          anoLetivoId,
          turmaId,
          aplicadaId,
        ])
        for (const { usuarioId, acertos } of enviaram) {
          await banco.query("insert into tentativa_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, enviada_em, envio) values ($1, $2, $3, $4, now(), 'aluno')", [escolaId, anoLetivoId, aplicadaId, usuarioId])
          for (const questao of GABARITO.keys()) {
            await banco.query('insert into resposta_atividade (escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id, questao, alternativa) values ($1, $2, $3, $4, $5, $6)', [
              escolaId,
              anoLetivoId,
              aplicadaId,
              usuarioId,
              questao + 1,
              marcada(questao, acertos),
            ])
          }
          await banco.query('insert into correcao (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, aluno_id, acertos, total, em_branco, por_habilidade) values ($1, $2, $3, $4, $5, $6, $7, 0, $8)', [
            escolaId,
            anoLetivoId,
            entregaId,
            aplicadaId,
            usuarioId,
            acertos,
            QUESTOES,
            JSON.stringify([{ codigo: habilidade.codigo, acertos, total: QUESTOES }]),
          ])
        }
        await banco.query('insert into validacao_do_lote (escola_id, ano_letivo_id, entrega_id, atividade_aplicada_id, apresentado, aberto, confirmada_por) values ($1, $2, $3, $4, $5, $6, $7)', [
          escolaId,
          anoLetivoId,
          entregaId,
          aplicadaId,
          JSON.stringify(
            apresentado(
              habilidade,
              ALUNOS.length,
              enviaram.map((envio) => envio.acertos),
            ),
          ),
          '[]',
          professoraId,
        ])
        // A aprovação vai direto ao banco, sem a linha de `auditoria` que a aprovação real grava: esta semente não serve para demonstrar a auditoria.
        await banco.query("update entrega set estado = 'aprovada', decidida_por = $3, decidida_em = now() where escola_id = $1 and id = $2", [escolaId, entregaId, professoraId])
        await banco.query('commit')
      } catch (erro) {
        await banco.query('rollback')
        throw erro
      }
    }

    // A transferência, depois das listas: o vínculo nesta turma encerra e o aluno passa a estar em outra da mesma série.
    const destino = await id(banco, 'insert into turma (escola_id, ano_letivo_id, serie_id, nome) values ($1, $2, $3, $4) returning id', [escolaId, anoLetivoId, serieId, `Turma de destino ${randomUUID().slice(0, 8)}`])
    const encerrado = await banco.query<{ criado_por: string }>(
      "update vinculo set estado = 'encerrado', motivo_encerramento = 'realocacao', encerrado_em = now() where escola_id = $1 and turma_id = $2 and usuario_id = $3 and papel = 'aluno' returning criado_por",
      [escolaId, turmaId, transferidoId],
    )
    const quemCriou = encerrado.rows[0]?.criado_por
    if (quemCriou === undefined) throw new Error('a semente da atenção não achou o vínculo do transferido para encerrar')
    await banco.query("insert into vinculo (escola_id, ano_letivo_id, usuario_id, turma_id, papel, estado, decidido_em, criado_por) values ($1, $2, $3, $4, 'aluno', 'confirmado', now(), $5)", [
      escolaId,
      anoLetivoId,
      transferidoId,
      destino,
      quemCriou,
    ])
  })
  return {
    emDia: comMarca(POR_PAPEL.emDia.nome),
    comDoisMotivos: comMarca(POR_PAPEL.comDoisMotivos.nome),
    soNaoEnviou: comMarca(POR_PAPEL.soNaoEnviou.nome),
    soAbaixo: comMarca(POR_PAPEL.soAbaixo.nome),
    transferido: comMarca(POR_PAPEL.transferido.nome),
    // O id do transferido: o e2e da ficha o põe nos acertos, que ainda o trazem quando a lista de nomes já não traz.
    transferidoId,
  }
}
