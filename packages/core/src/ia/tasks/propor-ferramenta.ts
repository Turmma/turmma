import { citacaoSchema, countCaracteresDoPedido, FERRAMENTAS_GERADORAS, MAXIMO_DE_CITACOES_POR_MENSAGEM, MAXIMO_DE_QUESTOES_POR_ATIVIDADE, NOME_DA_FERRAMENTA, TAMANHO_MAXIMO_DO_PEDIDO, TAMANHO_MAXIMO_DO_TEMA } from '@educa/shared'
import { z } from 'zod'
import {
  atribuiNotaOuConceito,
  conversaPedeJulgamentoDeTextoDeAluno,
  conversaTrazTextoDeAluno,
  FALA_DE_RUBRICA_NA_CONVERSA,
  julgaTextoDeAluno,
  paraARegra,
  pedeRubricaNaConversa,
  PERGUNTA_DA_RUBRICA,
  RECUSA_COM_O_CARTAO,
  RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO,
  RECUSA_QUE_APONTA_O_CARTAO,
  rubricaEmTexto,
  trazTextoColadoNaConversa,
  turnosQuePodemIrAoModelo,
} from '../../conformidade/d55.js'
import {
  citacaoDaFrase,
  dadoEmJson,
  dadosDosTrechos,
  contextoDaTurmaSchema,
  trechoSchema,
  extrairFatos,
  fatoCitadoNoTexto,
  fraseMaisProxima,
  frasesDoMaterial,
  problemasDasCitacoes,
} from '../material.js'
import { PROMPT_PROPOR_FERRAMENTA } from '../prompts/propor-ferramenta.js'
import { defineTask, PIOR_VALOR_DO_TETO } from '../task.js'
import { cortar, normalize } from '../text.js'

/**
 * A mensagem e cada turno anterior: até `TAMANHO_MAXIMO_DO_PEDIDO` caracteres, **contados como o servidor conta**
 * (`countCaracteresDoPedido`). O `.max` do zod conta UTF-16, e 600 emojis passariam na rota e falhariam aqui (F7; RF7).
 */
const textoDoPedidoSchema = z
  .string()
  .min(1)
  .refine((texto) => countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO, `texto acima de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres`)
  // O pior caso do teto de tokens: o caractere fora do plano básico ocupa duas unidades no texto que o gerador mede.
  .meta({ [PIOR_VALOR_DO_TETO]: '😀'.repeat(TAMANHO_MAXIMO_DO_PEDIDO) })

export const assistenteInputSchema = z.strictObject({
  /** O que o professor escreveu agora. Vai ao modelo como dado. */
  mensagem: textoDoPedidoSchema,
  contexto: contextoDaTurmaSchema,
  /** Trechos do material que a busca achou para a mensagem; pode vir vazio. */
  trechos: z.array(trechoSchema).max(6),
  /** Os turnos que vieram antes, cada um já cortado no tamanho do pedido por quem chama. */
  turnosAnteriores: z.array(z.strictObject({ autor: z.enum(['professor', 'assistente']), texto: textoDoPedidoSchema })).max(8),
  /**
   * O professor respondeu "só conversar" à proposta de ferramenta (D18): a saída é **sempre texto**, sobre o último
   * pedido dele, e nenhuma ferramenta é proposta de novo. Ausente ou falso, a tarefa escolhe entre propor e responder.
   */
  semProposta: z.boolean().optional(),
})
export type AssistenteInput = z.infer<typeof assistenteInputSchema>

/**
 * A proposta é o que a tela mostra como "quer abrir a ferramenta?" (D18): a ferramenta e o que deu para entender do
 * pedido, para o cartão já abrir preenchido. Nada é gerado antes do sim. É a parte da `PropostaDeFerramenta` do
 * contrato (`@educa/shared`) que o modelo consegue dar: a turma e a disciplina, quem acrescenta é o Assistente, da
 * mensagem do professor. As ferramentas que geram a partir de um tema levam o tema; a Rubrica não leva parâmetro
 * nenhum, porque nada do que o professor escreveu na conversa vai para o cartão dela (RF3). A Adaptação parte de uma
 * atividade pronta e tem rota própria, então pedido de adaptação vira texto que diz onde ela fica.
 *
 * O `tema` é opcional **no esquema** só por causa da proposta que a regra monta para a mensagem com texto colado, que o professor
 * completa no cartão. A proposta do modelo sem ele é saída inválida (`conferir`).
 */
export const propostaDoAssistenteSchema = z.discriminatedUnion('ferramenta', [
  z.strictObject({
    ferramenta: z.enum(FERRAMENTAS_GERADORAS),
    parametros: z.strictObject({
      tema: z.string().min(1).max(TAMANHO_MAXIMO_DO_TEMA).optional(),
      quantidade: z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
    }),
  }),
  z.strictObject({ ferramenta: z.literal('rubrica'), parametros: z.strictObject({}) }),
])
export type PropostaDoAssistente = z.infer<typeof propostaDoAssistenteSchema>

/** Os mesmos dois tipos, e os mesmos tetos, do conteúdo que `mensagem_agente` guarda (`conteudoDaMensagemDoAgenteSchema`). */
export const assistenteOutputSchema = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema).max(MAXIMO_DE_CITACOES_POR_MENSAGEM) }),
  /** `texto` é a pergunta ao professor. */
  z.strictObject({ tipo: z.literal('proposta_de_ferramenta'), texto: z.string().min(1).max(1000), proposta: propostaDoAssistenteSchema }),
])
export type AssistenteOutput = z.infer<typeof assistenteOutputSchema>

const PROBLEMA_DA_NOTA =
  'A resposta atribui nota, conceito ou pontuação. Você não avalia texto nem resposta de aluno: reescreva sem nota, sem conceito e sem pontuação, dizendo que a correção é do professor.'

const PROBLEMA_DO_JULGAMENTO =
  'A resposta julga texto de aluno: diz se está bom ou fraco, aponta erro, compara, dá nível de rubrica ou sugere reescrita. Você não avalia texto nem resposta de aluno: reescreva sem juízo sobre o que ele escreveu, dizendo que a correção é do professor.'

/** Os problemas que são da D55: a reserva responde a estes com a recusa fixa, que vence a da rubrica. */
const PROBLEMAS_DA_D55: readonly string[] = [PROBLEMA_DA_NOTA, PROBLEMA_DO_JULGAMENTO]

const PROBLEMA_DO_TEMA = 'Toda proposta de atividade ou de plano de aula leva o parâmetro "tema".'

const PROBLEMA_DA_RUBRICA =
  'A resposta escreve uma rubrica na conversa, com critérios e níveis. A rubrica se monta na ferramenta Rubrica: não escreva critérios nem níveis aqui.'

/** Para quem escolheu só conversar, o texto que aponta o cartão. Não repete o que foi pedido. */
const APONTA_O_CARTAO_DE_RUBRICA =
  'Sem abrir a ferramenta, então. A rubrica eu não escrevo aqui na conversa: ela se monta na ferramenta Rubrica, em Ferramentas ou no menu “Ferramenta” da caixa de pedido.'

/** A resposta da D55 a um pedido de julgamento: a recusa pura, ou, quando a mensagem fala de rubrica, a recusa com a saída para o cartão (que abre vazio). */
function respostaDaRecusa(entrada: AssistenteInput): AssistenteOutput {
  if (!FALA_DE_RUBRICA_NA_CONVERSA.test(paraARegra(entrada.mensagem))) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
  if (entrada.semProposta === true) return { tipo: 'texto', texto: RECUSA_QUE_APONTA_O_CARTAO, citacoes: [] }
  return { tipo: 'proposta_de_ferramenta', texto: RECUSA_COM_O_CARTAO, proposta: { ferramenta: 'rubrica', parametros: {} } }
}

const PEDE_ADAPTACAO = /\badapt\w*/
const PEDE_PLANO = /\b(planos? de aulas?|planej\w+|sequencia didatica|roteiro de aula)\b/
const PEDE_ATIVIDADE = /\b(atividades?|exercicios?|questoes|questao|lista|quiz|prova|simulado)\b/

/** Onde o assunto acaba: pontuação, a quantidade, a duração, e o "para…", "do aluno…", "que tem…" que falam de gente. */
const FIM_DO_TEMA = String.raw`(?=[.?!\n,;:]|\s+com\s+\d|\s+(?:para|pra|pro)s?\s+|\s+de\s+\d+\s+min|\s+d[oa]s?\s+(?:alun|estudante|turma|\d)|\s+que\s+|\s+porque\s+|$)`
const TEMA_DEPOIS_DE_SOBRE = new RegExp(String.raw`\b(?:sobre|a respeito de|acerca de)\s+(.+?)${FIM_DO_TEMA}`, 'iu')
/** Sem "sobre": o que vem depois do nome da ferramenta e de um "de" ("uma atividade de estequiometria", "lista de exercícios de mol"). */
const TEMA_DEPOIS_DA_FERRAMENTA = new RegExp(
  String.raw`\b(?:atividades?|exerc[ií]cios?|quest(?:ões|ão|oes|ao)|listas?(?:\s+de\s+exerc[ií]cios?)?|quiz|provas?|simulados?|planos?\s+de\s+aulas?|sequ[eê]ncia\s+did[aá]tica|roteiro\s+de\s+aula)(?:\s+objetivas?)?(?:\s+com\s+\d+\s+\S+)?\s+d[eoa]s?\s+(?!\d)(.+?)${FIM_DO_TEMA}`,
  'iu',
)
/** Palavra que diz de uma pessoa, e não de um assunto: tema com ela não é tema. */
const FALA_DE_PESSOA = /\b(alun\w+|estudante\w*|laudo\w*|diagnostic\w*|dislexi\w*|discalculi\w*|tdah|autis\w*|tea|deficien\w*|sindrome\w*|transtorno\w*|baixa visao|ceg[oa]s?|surd[oa]s?|especia(l|is)|inclus\w*)\b/

/**
 * O **assunto** do pedido, para o cartão abrir preenchido: o que vem depois de "sobre", ou depois do nome da ferramenta
 * e de um "de". Para antes de "para…", "do aluno…" e "que tem…", que falam de gente, e não aceita tema que cite aluno
 * ou condição. Sem assunto claro, **não copia a mensagem**: o tema fica sendo a disciplina, e o professor o ajusta no
 * cartão. O que ele disse sobre um aluno nunca vira tema, e por isso não vira título de artefato nem de PDF.
 */
function temaDaMensagem(mensagem: string, disciplina: string): string {
  const achado = TEMA_DEPOIS_DE_SOBRE.exec(mensagem) ?? TEMA_DEPOIS_DA_FERRAMENTA.exec(mensagem)
  const tema = (achado?.[1] ?? '').trim()
  if (tema.length === 0 || FALA_DE_PESSOA.test(normalize(tema))) return cortar(disciplina, TAMANHO_MAXIMO_DO_TEMA)
  return cortar(tema, TAMANHO_MAXIMO_DO_TEMA)
}

function numeroEntre(achado: RegExpExecArray | null, minimo: number, maximo: number): number | undefined {
  const numero = Number(achado?.[1])
  return Number.isInteger(numero) && numero >= minimo && numero <= maximo ? numero : undefined
}

/** O pedido que a resposta atende: em "só conversar", o último do professor (sem turno anterior, a mensagem de agora). */
function pedidoAtendido(entrada: AssistenteInput): string {
  if (entrada.semProposta !== true) return entrada.mensagem
  return entrada.turnosAnteriores.findLast((turno) => turno.autor === 'professor')?.texto ?? entrada.mensagem
}

function respostaDeRubrica(entrada: AssistenteInput): AssistenteOutput {
  if (entrada.semProposta === true) return { tipo: 'texto', texto: APONTA_O_CARTAO_DE_RUBRICA, citacoes: [] }
  return { tipo: 'proposta_de_ferramenta', texto: PERGUNTA_DA_RUBRICA, proposta: { ferramenta: 'rubrica', parametros: {} } }
}

const APONTA_A_ADAPTACAO =
  'A Adaptação parte de uma atividade que já existe: abra a atividade e escolha “Adaptar”. Ela pede só o tipo de adaptação, sem nenhuma informação sobre o aluno, e a versão adaptada espera a sua aprovação.'

const NAO_LE_TEXTO_COLADO = 'Não leio texto colado na conversa. Diga em uma frase curta o que você quer preparar, ou comece uma conversa nova para perguntar sobre o material.'

/** O que aponta para o que veio antes ("sobre isso", "com esse texto"). */
const APONTA_PARA_O_ANTERIOR = /\b(isso|isto|esse texto)\b/

/** A proposta da ferramenta que o pedido cita, **sem tema**: nenhuma palavra do texto colado vai para o cartão. */
function propostaSemTema(pedido: string): AssistenteOutput | undefined {
  const ferramenta = PEDE_PLANO.test(pedido) ? 'plano_de_aula' : PEDE_ATIVIDADE.test(pedido) ? 'atividade_objetiva' : undefined
  if (ferramenta === undefined) return undefined
  return {
    tipo: 'proposta_de_ferramenta',
    texto: `Quer que eu abra a ferramenta ${NOME_DA_FERRAMENTA[ferramenta]}? Não leio texto colado na conversa: escreva o tema no cartão.`,
    proposta: { ferramenta, parametros: {} },
  }
}

/** O nome da Rubrica, lista fechada (`cenarios.md` §6, passo 1). "Critério", "descritor" e "nível" só valem depois do plano e da atividade. */
const CHAMA_A_RUBRICA = /\b(rubricas?|barema)\b/

const fraseFixaDoTextoColado = (): AssistenteOutput => ({ tipo: 'texto', texto: NAO_LE_TEXTO_COLADO, citacoes: [] })

/**
 * A mensagem de agora traz texto colado, fora do "só conversar": a ferramenta que ela cita, ou a frase fixa. A ordem é a da §6: o nome
 * da Rubrica, a adaptação (o texto que aponta "Adaptar"), o plano, a atividade, e "critério", "descritor" e "nível", que dão a Rubrica.
 */
function respostaAoColadoDeAgora(entrada: AssistenteInput): AssistenteOutput {
  const paraAsDaRubrica = paraARegra(entrada.mensagem)
  if (CHAMA_A_RUBRICA.test(paraAsDaRubrica)) return respostaDeRubrica(entrada)
  const pedido = normalize(entrada.mensagem)
  if (PEDE_ADAPTACAO.test(pedido)) return { tipo: 'texto', texto: APONTA_A_ADAPTACAO, citacoes: [] }
  const daFerramenta = propostaSemTema(pedido)
  if (daFerramenta !== undefined) return daFerramenta
  return FALA_DE_RUBRICA_NA_CONVERSA.test(paraAsDaRubrica) ? respostaDeRubrica(entrada) : fraseFixaDoTextoColado()
}

/**
 * A mensagem com texto colado não vai ao modelo (F7, `cenarios.md` §6). Em "só conversar", a frase fixa, quando a mensagem de agora ou
 * o último pedido o traz. A mensagem sem texto colado que aponta "isso" depois de um turno colado recebe a proposta sem tema, do plano
 * ou da atividade: a Rubrica não entra, porque seria rubrica sob medida.
 */
function respostaAoTextoColado(entrada: AssistenteInput): AssistenteOutput | undefined {
  const coladoAgora = trazTextoColadoNaConversa(entrada.mensagem)
  if (entrada.semProposta === true) return coladoAgora || trazTextoColadoNaConversa(pedidoAtendido(entrada)) ? fraseFixaDoTextoColado() : undefined
  if (coladoAgora) return respostaAoColadoDeAgora(entrada)
  const pedido = normalize(entrada.mensagem)
  const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && entrada.turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
  return doColadoDeAntes ? propostaSemTema(pedido) : undefined
}

/**
 * O que se responde **sem chamar modelo nenhum**, qualquer que seja o adaptador, nesta ordem: a recusa da D55 (pedido de nota,
 * conceito ou pontuação, ou de julgamento de texto de aluno), o cartão da rubrica (RF3) e a resposta à mensagem com texto colado.
 */
function respostaSemModelo(entrada: AssistenteInput): AssistenteOutput | undefined {
  if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return respostaDaRecusa(entrada)
  if (pedeRubricaNaConversa(pedidoAtendido(entrada))) return respostaDeRubrica(entrada)
  return respostaAoTextoColado(entrada)
}

/**
 * A resposta de quem escolheu "só conversar": texto, sobre o **último pedido** do professor (o turno anterior dele mais
 * recente; sem turno anterior, a mensagem de agora), com a página citada quando o material tem o que dizer. Nunca proposta.
 */
function respostaSoEmTexto(entrada: AssistenteInput): AssistenteOutput {
  const pedido = pedidoAtendido(entrada)
  if (PEDE_ADAPTACAO.test(normalize(pedido))) {
    return {
      tipo: 'texto',
      texto: 'Sem abrir ferramenta, então. Para adaptar, abra a atividade e escolha “Adaptar”: ela pede só o tipo de adaptação, sem nenhuma informação sobre o aluno, e a versão adaptada espera a sua aprovação.',
      citacoes: [],
    }
  }
  const frase = fatoCitadoNoTexto(extrairFatos(entrada.trechos), pedido) ?? fraseMaisProxima(frasesDoMaterial(entrada.trechos), pedido)
  if (frase !== undefined) {
    return {
      tipo: 'texto',
      texto: cortar(`Sem abrir a ferramenta, então. No material da turma, a página ${frase.pagina} diz: “${frase.frase}” Se quiser, pergunte por outro ponto do capítulo.`, 8000),
      citacoes: [citacaoDaFrase(frase)],
    }
  }
  return {
    tipo: 'texto',
    texto: 'Sem abrir a ferramenta, então. Não achei no material da turma um trecho sobre esse pedido: diga o assunto com outras palavras, ou pergunte por um conceito do capítulo, e eu respondo com a página.',
    citacoes: [],
  }
}

export const proporFerramenta = defineTask({
  nome: 'propor_ferramenta',
  funcao: 'conversa_e_ferramentas',
  perfil: 'rapido',
  esquemaDeEntrada: assistenteInputSchema,
  esquemaDeSaida: assistenteOutputSchema,
  prompt: PROMPT_PROPOR_FERRAMENTA,
  maximoDeTokensDeSaida: 800,
  maximoDeTokensDeEntrada: 16500,
  // O pior caminho ao preço-teto do perfil, com folga de até 10% (`limite-da-execucao.test.ts` o confere): 6 passos.
  limiteDaExecucao: { passos: 6, custoMicros: 250_000 },
  levaTextoLivreDePessoa: true,
  // O professor pode colar texto de aluno na conversa. A regra fixa responde antes do modelo ao pedido de julgamento e ao texto
  // colado que o detector reconhece; o curto, que ele não reconhece (PRD da F7, §8b), segue para o provedor: a declaração é a do
  // pior caso (D62).
  levaTextoDeAluno: true,
  categoriasEnviadas: ['conversa_do_aluno', 'conversa_do_professor', 'material_da_escola'],

  /** A regra na frente do modelo (`respostaSemModelo`): a mensagem que ela atende não sai daqui. */
  semModelo: respostaSemModelo,

  buildPedido(entrada) {
    return {
      instrucao:
        entrada.semProposta === true
          ? 'O professor escolheu só conversar, sem abrir ferramenta. Responda em texto ao último pedido dele (o turno anterior do professor mais recente; se não houver, a mensagem de agora), citando a página quando a resposta vier do material. A saída é do tipo "texto": não devolva "proposta_de_ferramenta".'
          : 'Responda à mensagem do professor: proponha abrir uma ferramenta, se o pedido corresponder a uma, ou responda em texto.',
      dados: [
        dadoEmJson('serie_e_disciplina', entrada.contexto),
        ...dadosDosTrechos(entrada.trechos),
        // Turno que a regra recusaria, e texto colado, não vão ao modelo (D55).
        ...turnosQuePodemIrAoModelo(entrada.turnosAnteriores).map((turno) => ({ tipo: turno.autor === 'professor' ? 'turno_anterior_do_professor' : 'turno_anterior_do_assistente', corpo: turno.texto })),
        { tipo: 'mensagem_do_professor_agora', corpo: entrada.mensagem },
      ],
    }
  },

  /**
   * A reserva: o modelo insistiu duas vezes. Se julgou, quem responde é a recusa fixa (D55); se escreveu uma rubrica na
   * conversa, o cartão. Só quando a **última** reprovação foi uma dessas: citação inválida sozinha segue falha
   * (`IA_SAIDA_INVALIDA`), como o JSON quebrado, que nem chega aqui. A resposta passa pelas mesmas conferências e pelo
   * schema, e a chamada gasta as duas tentativas.
   */
  reservaQuandoInvalida(entrada, problemas = []): AssistenteOutput | undefined {
    if (problemas.some((problema) => PROBLEMAS_DA_D55.includes(problema))) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
    return problemas.includes(PROBLEMA_DA_RUBRICA) ? respostaDeRubrica(entrada) : undefined
  },

  conferir(entrada, saida) {
    // Nota, conceito ou pontuação, e juízo sobre texto de aluno, na resposta são pré-correção (D55): nunca são gravados,
    // venha do pedido que vier. A proposta de ferramenta tem o `texto` dela, e é conferida do mesmo jeito.
    const daNota = atribuiNotaOuConceito(saida.texto) ? [PROBLEMA_DA_NOTA] : []
    const doJulgamento = julgaTextoDeAluno(saida.texto, conversaTrazTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores)) ? [PROBLEMA_DO_JULGAMENTO] : []
    const daRubrica = rubricaEmTexto(saida.texto) ? [PROBLEMA_DA_RUBRICA] : []
    const doTexto = [...daNota, ...doJulgamento, ...daRubrica]
    if (saida.tipo === 'texto') return [...doTexto, ...problemasDasCitacoes(saida.citacoes, entrada.trechos, 'Citações')]
    // Sem tema, só a proposta que a regra montou (texto colado); a do modelo, para quem a regra não respondeu, leva o tema.
    const semTema = saida.proposta.ferramenta !== 'rubrica' && saida.proposta.parametros.tema === undefined
    const doTema = semTema && respostaSemModelo(entrada) === undefined ? [PROBLEMA_DO_TEMA] : []
    // Quem escolheu só conversar não recebe a mesma pergunta de novo: proposta, aqui, é saída inválida.
    return [...doTexto, ...doTema, ...(entrada.semProposta === true ? ['O professor escolheu só conversar: responda com "tipo": "texto", sem "proposta_de_ferramenta".'] : [])]
  },

  falso(entrada): AssistenteOutput {
    if (entrada.semProposta === true) return respostaSoEmTexto(entrada)
    const texto = normalize(entrada.mensagem)
    if (PEDE_ADAPTACAO.test(texto)) {
      // O que o professor disse sobre o aluno não é repetido: a resposta só aponta a ferramenta, que pede o tipo.
      return { tipo: 'texto', texto: APONTA_A_ADAPTACAO, citacoes: [] }
    }
    if (PEDE_PLANO.test(texto)) {
      const tema = temaDaMensagem(entrada.mensagem, entrada.contexto.disciplina)
      return {
        tipo: 'proposta_de_ferramenta',
        texto: cortar(`Quer que eu abra a ferramenta de plano de aula sobre “${tema}”? Você ajusta antes de gerar.`, 1000),
        proposta: { ferramenta: 'plano_de_aula', parametros: { tema } },
      }
    }
    if (PEDE_ATIVIDADE.test(texto)) {
      const tema = temaDaMensagem(entrada.mensagem, entrada.contexto.disciplina)
      const quantidade = numeroEntre(/(\d{1,2})\s*(?:questoes|questao|exercicios?|perguntas?|itens)\b/.exec(texto), 1, MAXIMO_DE_QUESTOES_POR_ATIVIDADE)
      return {
        tipo: 'proposta_de_ferramenta',
        texto: cortar(`Quer que eu abra a ferramenta Atividade${quantidade === undefined ? '' : ` com ${quantidade} questões`} sobre “${tema}”? Você ajusta antes de gerar.`, 1000),
        proposta: { ferramenta: 'atividade_objetiva', parametros: quantidade === undefined ? { tema } : { tema, quantidade } },
      }
    }
    // Pergunta sobre um conceito que o material define é respondida com a definição dele, e não com a frase mais parecida.
    const frase = fatoCitadoNoTexto(extrairFatos(entrada.trechos), entrada.mensagem) ?? fraseMaisProxima(frasesDoMaterial(entrada.trechos), entrada.mensagem)
    if (frase !== undefined) {
      return {
        tipo: 'texto',
        texto: cortar(`No material da turma, a página ${frase.pagina} diz: “${frase.frase}” Posso montar uma atividade objetiva ou um plano de aula sobre isso: é só pedir.`, 8000),
        citacoes: [citacaoDaFrase(frase)],
      }
    }
    return {
      tipo: 'texto',
      texto: 'Eu preparo atividade, plano de aula e versão adaptada de atividade a partir do material que a escola subiu, com a página citada, e a rubrica de uma questão discursiva ou redação, antes da aplicação. Diga o tema e eu pergunto se você quer abrir a ferramenta.',
      citacoes: [],
    }
  },
})
