import { MAXIMO_DE_NIVEIS_DO_CRITERIO, MINIMO_DE_NIVEIS_DO_CRITERIO, nivelDaRubricaSchema, parametrosDaRubricaSchema, rubricaSchema, type Rubrica } from '@educa/shared'
import { z } from 'zod'
import { contextoDaTurmaSchema, dadoEmJson, dadosDosTrechos, trechoSchema } from '../material.js'
import { PROMPT_GERAR_RUBRICA } from '../prompts/gerar-rubrica.js'
import { problemasDaRubricaGerada } from '../rubrica-gerada.js'
import { defineTask } from '../task.js'
import { atribuiNotaNosNiveis } from './gerar-atividade-objetiva.js'
import { conversaTrazTextoDeAluno, rubricaApontaTextoDeAluno } from '../../conformidade/d55.js'

/** Quantos trechos do material cabem no pedido: a rubrica sai do que o professor preencheu, e o material só a situa (Tech Spec §8: ~8.000 tokens de entrada). */
export const MAXIMO_DE_TRECHOS_DA_RUBRICA = 3

const campos = parametrosDaRubricaSchema.shape

/**
 * O que o cartão Rubrica manda ao modelo, sem turma, disciplina nem professor: os campos, a série e a disciplina pelo nome, e os
 * trechos, que podem não existir. Os nomes de nível chamam-se aqui `rotulosDosNiveis`: nenhuma entrada de tarefa tem campo com "nome".
 */
export const rubricaInputSchema = z.strictObject({
  formato: campos.formato,
  /** Na redação, o tema. Texto livre do professor, e nele pode vir texto de aluno colado. */
  enunciado: campos.enunciado,
  genero: campos.genero,
  criterios: campos.criterios,
  niveis: campos.niveis,
  rotulosDosNiveis: z.array(nivelDaRubricaSchema.shape.nome).min(MINIMO_DE_NIVEIS_DO_CRITERIO).max(MAXIMO_DE_NIVEIS_DO_CRITERIO).optional(),
  contexto: contextoDaTurmaSchema,
  trechos: z.array(trechoSchema).max(MAXIMO_DE_TRECHOS_DA_RUBRICA),
})
export type RubricaInput = z.infer<typeof rubricaInputSchema>

/**
 * No cartão, o nível numérico ("120", "de 0 a 200") é pedido do professor, e a conferência de nota **não** roda em nome nem
 * descrição de nível (Tech Spec §7b; Joaquim, 12/12). Na rubrica da atividade, em que os níveis são do modelo, ela roda.
 */
export const CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO: boolean = false

const PROBLEMA_DO_TEXTO_DE_ALUNO = 'A rubrica fala de um texto de aluno. Escreva-a em geral, para o tipo de texto, sem apontar texto nenhum nem citar pessoa.'

/** A segunda chave (§7b): só com texto de aluno no enunciado. O texto curto colado sem marca não a arma, e fica declarado. */
const problemasDaSegundaChave = (enunciado: string, textos: readonly string[]): string[] => (conversaTrazTextoDeAluno(enunciado, []) && rubricaApontaTextoDeAluno(textos) ? [PROBLEMA_DO_TEXTO_DE_ALUNO] : [])

/** Cada texto de um JSON que o esquema recusou começa a própria frase: as aspas viram quebra de linha, para o nome próprio que abre uma descrição ser visto. */
const textosDoJsonCru = (texto: string): string => texto.replaceAll('"', '\n')

const iguais = (saida: readonly string[], pedidos: readonly string[]): boolean => saida.length === pedidos.length && saida.every((nome, indice) => nome === pedidos[indice])

/** O que o modelo escreveu em cada nível: é onde a segunda chave procura o texto de aluno (§7b). */
const textosDosNiveis = (rubrica: Rubrica): string[] => rubrica.criterios.flatMap((criterio) => criterio.niveis.flatMap((nivel) => [nivel.nome, nivel.descricao]))

const CRITERIOS_DO_FALSO = ['Atendimento ao enunciado', 'Organização das ideias', 'Uso da linguagem']
const NIVEIS_DO_FALSO = ['Inicial', 'Em desenvolvimento', 'Adequado', 'Consolidado', 'Avançado', 'Referência']
/** A descrição não repete o nome do critério: o do professor pode trazer palavra que a lista de juízo recusa no texto do modelo. */
const DEGRAUS_DO_FALSO = ['ainda não apresenta', 'apresenta de forma inicial', 'apresenta em parte', 'apresenta', 'apresenta com detalhe', 'apresenta com detalhe e exemplo']

export const gerarRubrica = defineTask({
  nome: 'gerar_rubrica',
  funcao: 'conversa_e_ferramentas',
  perfil: 'padrao',
  esquemaDeEntrada: rubricaInputSchema,
  esquemaDeSaida: rubricaSchema,
  prompt: PROMPT_GERAR_RUBRICA,
  maximoDeTokensDeSaida: 4000,
  maximoDeTokensDeEntrada: 8000,
  // O pior caminho ao preço-teto do perfil, com folga de até 10% (`limite-da-execucao.test.ts` o confere): 6 passos.
  limiteDaExecucao: { passos: 6, custoMicros: 1_550_000 },
  levaTextoLivreDePessoa: true,
  // O enunciado é texto livre, e o professor pode colar ali o texto de um aluno sem pedir correção: a declaração é a do pior caso (D62).
  levaTextoDeAluno: true,
  categoriasEnviadas: ['conversa_do_aluno', 'conversa_do_professor', 'material_da_escola'],

  buildPedido(entrada) {
    const { formato, enunciado, genero, criterios, niveis, rotulosDosNiveis, contexto, trechos } = entrada
    return {
      instrucao: `Escreva a rubrica com ${niveis} níveis em cada critério.`,
      dados: [
        dadoEmJson('campos_do_cartao', { formato, enunciado, genero, nomesDosCriterios: criterios, nomesDosNiveis: rotulosDosNiveis }),
        dadoEmJson('serie_e_disciplina', contexto),
        ...dadosDosTrechos(trechos),
      ],
    }
  },

  conferir(entrada, saida) {
    const problemas: string[] = []
    const { criterios, rotulosDosNiveis } = entrada
    if (criterios !== undefined && !iguais(saida.criterios.map((criterio) => criterio.nome), criterios)) problemas.push('Use exatamente os nomes de critério que vieram nos dados, copiados, na mesma ordem.')
    if (saida.criterios.some((criterio) => criterio.niveis.length !== entrada.niveis)) problemas.push(`Cada critério tem exatamente ${entrada.niveis} níveis.`)
    if (rotulosDosNiveis !== undefined && saida.criterios.some((criterio) => !iguais(criterio.niveis.map((nivel) => nivel.nome), rotulosDosNiveis))) {
      problemas.push('Use exatamente os nomes de nível que vieram nos dados, copiados, na mesma ordem.')
    }
    if (CONFERE_NOTA_NOS_NIVEIS_DO_CARTAO && atribuiNotaNosNiveis(saida)) problemas.push('A rubrica não tem nota, pontos nem conceito.')
    problemas.push(...problemasDaSegundaChave(entrada.enunciado, textosDosNiveis(saida)))
    return [...problemas, ...problemasDaRubricaGerada(saida, 'Rubrica', { criterios: criterios !== undefined, niveis: rotulosDosNiveis !== undefined })]
  },

  // Prosa solta, ou JSON fora do esquema, que fala do texto do aluno: a razão da D55 vai junto na repetição.
  problemasDoTextoRecusado(entrada, texto) {
    return problemasDaSegundaChave(entrada.enunciado, [textosDoJsonCru(texto)])
  },

  falso(entrada): Rubrica {
    const nomesDosNiveis = entrada.rotulosDosNiveis ?? NIVEIS_DO_FALSO.slice(0, entrada.niveis)
    return {
      criterios: (entrada.criterios ?? CRITERIOS_DO_FALSO).map((nome) => ({
        nome,
        niveis: nomesDosNiveis.map((nivel, indice) => ({ nome: nivel, descricao: `O texto ${DEGRAUS_DO_FALSO[indice]} o que este critério pede.` })),
      })),
    }
  },
})
