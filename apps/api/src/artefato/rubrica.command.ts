import { DomainException, LLMError, MAXIMO_DE_TRECHOS_DA_RUBRICA, citacaoDaFrase, fraseMaisProxima, frasesDoMaterial, gerarRubrica, type Database, type DatabaseTransaction } from '@educa/core'
import { ErrorCode, conteudoDeAtividadeSchema, type Citacao, type ExecucaoInput, type FormatoDaDiscursiva, type ParametrosDaRubrica, type ResultadoGravado } from '@educa/shared'
import { anotarNaConversa } from '../assistente/artefato-na-conversa.js'
import { TurmaDoProfessorRepository } from '../assistente/turma-do-professor.repository.js'
import { contextoDaTarefa } from '../ia/contexto-da-tarefa.js'
import type { EntradaDaTarefa, ExecucaoCommand, ExecucaoLida, Preparado, SaidaDaTarefa } from '../ia/execucao-command.js'
import type { TrechoDoMaterial, TrechoSearch } from '../material/trecho-search.js'
import { ArtefatoRepository } from './artefato.repository.js'

/** O limite de caracteres com que a discursiva do cartão nasce; o professor o troca ao editar. Na discursiva são as 12 pautas da folha, e na redação cabem as 30 linhas de uma prova. */
export const LIMITE_DE_CARACTERES_DO_CARTAO: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 800, redacao: 3000 }

/** O que a execução leu antes de chamar o modelo: os campos gravados do cartão, a disciplina pelo nome e os trechos entregues. */
export interface LidoDaRubrica {
  readonly parametros: ParametrosDaRubrica
  readonly conversaId: string | undefined
  readonly disciplina: string
  readonly entregues: readonly TrechoDoMaterial[]
}

/** O título do artefato **não leva o enunciado** (nele pode ter vindo texto de aluno colado): o gênero, na redação, e a disciplina, na discursiva. A redação sem gênero é recusada por `parametrosDaRubricaSchema`: o `?? disciplina` só satisfaz o tipo. */
export const tituloDaRubrica = ({ formato, genero }: ParametrosDaRubrica, disciplina: string): string => (formato === 'redacao' ? `Redação: ${genero ?? disciplina}` : `Questão discursiva de ${disciplina}`).slice(0, 160)

/** A página que a discursiva cita: a da frase dos trechos entregues mais próxima do enunciado, e a primeira quando nenhuma tem palavra em comum. Sem trecho, sem citação. */
export function citacaoDaRubrica(entregues: readonly TrechoDoMaterial[], enunciado: string): Citacao | undefined {
  const frases = frasesDoMaterial(entregues)
  const frase = fraseMaisProxima(frases, enunciado) ?? frases[0]
  return frase === undefined ? undefined : citacaoDaFrase(frase)
}

/**
 * Gerar a rubrica do cartão (assistente-e-papel-na-discursiva; RF2, Tech Spec §5, item 2): o que sai é **rascunho do professor**, uma `atividade_objetiva` sem objetiva e com uma discursiva ou redação que ele escreveu,
 * com a rubrica do modelo (autonomia 1: sem entrega, sem aluno). Confere o vínculo de novo ao rodar e busca o material **da disciplina na escola**, sem o recorte de série: ele só situa o modelo.
 */
export class GerarRubricaCommand implements ExecucaoCommand<EntradaDaTarefa<typeof gerarRubrica>, SaidaDaTarefa<typeof gerarRubrica>, LidoDaRubrica> {
  readonly tarefa = gerarRubrica
  readonly fila = 'ferramenta' as const

  constructor(
    private readonly banco: Database,
    private readonly trechos: TrechoSearch,
  ) {}

  async preparar(execucao: ExecucaoLida): Promise<Preparado<EntradaDaTarefa<typeof gerarRubrica>, LidoDaRubrica>> {
    // O agendador já conferiu que a execução é da tarefa deste comando: os campos são os gravados com ela, e não os do corpo de um reenvio.
    const { parametros, conversaId } = execucao.entrada as Extract<ExecucaoInput, { tarefa: 'gerar_rubrica' }>
    const turma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(parametros.turmaId, parametros.disciplinaId)
    if (turma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const entregues = await this.trechos.findNaEscola({ texto: parametros.enunciado, disciplinaId: parametros.disciplinaId, limite: MAXIMO_DE_TRECHOS_DA_RUBRICA })
    const { formato, enunciado, genero, criterios, niveis, nomesDosNiveis } = parametros
    return {
      lido: { parametros, conversaId, disciplina: turma.disciplina, entregues },
      entrada: {
        formato,
        enunciado,
        genero,
        criterios,
        niveis,
        rotulosDosNiveis: nomesDosNiveis,
        contexto: contextoDaTarefa(turma),
        trechos: entregues.map(({ materialId, pagina, texto }) => ({ materialId, pagina, texto })),
      },
    }
  }

  async concluir(saida: SaidaDaTarefa<typeof gerarRubrica>, { parametros, conversaId, disciplina, entregues }: LidoDaRubrica, tx: DatabaseTransaction, execucaoId: string): Promise<ResultadoGravado> {
    const { turmaId, disciplinaId, formato, enunciado, genero } = parametros
    const citacao = citacaoDaRubrica(entregues, enunciado)
    const conteudo = conteudoDeAtividadeSchema.safeParse({
      tipo: 'atividade_objetiva',
      titulo: tituloDaRubrica(parametros, disciplina),
      questoes: [],
      discursivas: [{ formato, enunciado, ...(genero === undefined ? {} : { genero }), habilidade: null, limiteDeCaracteres: LIMITE_DE_CARACTERES_DO_CARTAO[formato], rubrica: saida, ...(citacao === undefined ? {} : { citacao }) }],
    })
    if (!conteudo.success) throw new LLMError('IA_SAIDA_INVALIDA')
    const artefatoId = await new ArtefatoRepository(tx).create({ turmaId, disciplinaId, conteudo: conteudo.data, execucaoId })
    await anotarNaConversa(tx, conversaId, execucaoId, { artefatoId, ferramenta: 'rubrica', titulo: conteudo.data.titulo })
    return { tipo: 'artefato', artefatoId, entregaId: null }
  }
}
