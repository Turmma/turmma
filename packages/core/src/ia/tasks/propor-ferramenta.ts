import { citacaoSchema, FERRAMENTAS_GERADORAS, MAXIMO_DE_CITACOES_POR_MENSAGEM, MAXIMO_DE_QUESTOES_POR_ATIVIDADE, TAMANHO_MAXIMO_DO_TEMA } from '@educa/shared'
import { z } from 'zod'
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
import { defineTask } from '../task.js'
import { cortar, normalize } from '../text.js'

export const assistenteInputSchema = z.strictObject({
  /** O que o professor escreveu agora. Vai ao modelo como dado. */
  mensagem: z.string().min(1).max(2000),
  contexto: contextoDaTurmaSchema,
  /** Trechos do material que a busca achou para a mensagem; pode vir vazio. */
  trechos: z.array(trechoSchema).max(6),
  turnosAnteriores: z.array(z.strictObject({ autor: z.enum(['professor', 'assistente']), texto: z.string().min(1).max(2000) })).max(8),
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
 */
export const propostaDoAssistenteSchema = z.discriminatedUnion('ferramenta', [
  z.strictObject({
    ferramenta: z.enum(FERRAMENTAS_GERADORAS),
    parametros: z.strictObject({
      tema: z.string().min(1).max(TAMANHO_MAXIMO_DO_TEMA),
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

/**
 * A resposta fixa ao pedido de corrigir, avaliar, comentar ou dar nota a texto ou resposta de aluno (D55; regra 70,
 * item 2a). É texto nosso, não do modelo, e não repete nada do que o professor escreveu: se ele colou o texto de um
 * aluno, nem uma palavra dele volta. Rubrica e critérios, antes da aplicação, continuam sendo trabalho que o professor
 * pode pedir; julgar o texto do aluno, não.
 */
export const RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO =
  'Eu não corrijo nem avalio redação, resposta discursiva ou texto de aluno, não sugiro nota, conceito nem pontuação e não escrevo devolutiva sobre o que ele escreveu: essa correção é sua. O que eu preparo aqui é atividade, plano de aula e versão adaptada de atividade, a partir do material da escola, e a rubrica de uma questão discursiva ou redação, antes da aplicação.'

/** "Notas de aula" e "nota de rodapé" não são nota de aluno: saem do texto antes de a regra olhar. */
const NOTA_QUE_NAO_E_DE_ALUNO = /\bnotas? (de aula|de rodape|explicativas?|fiscal|fiscais|musica\w*|tecnicas?|introdutorias?|historicas?|de corte)\b/g

/** Minúsculas, sem acento e sem o que não é nota de aluno: a forma em que as listas comparam. */
const paraARegra = (mensagem: string): string => normalize(mensagem).replace(NOTA_QUE_NAO_E_DE_ALUNO, ' ')
/** Sem acento, **com** maiúscula: é por ela que o nome próprio aparece ("o texto do Lucas"). */
const semAcento = (mensagem: string): string => mensagem.normalize('NFD').replace(/\p{M}/gu, '')

/**
 * Pedido de **nota, conceito ou pontuação** à IA, ou de decidir se o aluno passa: recusa sozinho, sem precisar de outra
 * palavra. "Dê o conceito de mol" pede uma definição, e passa; "atividade sobre pontuação" é assunto de aula, e passa.
 */
const PEDE_NOTA = new RegExp(
  [
    String.raw`\b(que|qual|quanta) (seria |e |foi )?(a |uma |sua )?nota\b`,
    String.raw`\bnota (voce|vc|tu) `,
    String.raw`\b(da|de|dou) (uma |a |alguma |essa |sua )notas?\b`,
    String.raw`\b(dar|daria|darias|atribu\w*|sugir\w*|suger\w*|propo\w*|coloc\w*|lanc\w*|calcul\w*|defin\w*) (uma |a |as |alguma |essa |sua )?notas?\b`,
    String.raw`\bnotas? (de|entre) (0|zero|um|1) (a|e|ate) \w+`,
    String.raw`\bde (0|zero) a (10|dez|100|cem)\b`,
    String.raw`\bnotas? (para|pra|pro|d[oa]s?|dess[ea]s?|dest[ea]s?|ness[ea]s?|nest[ea]s?|niss[oa]|nist[oa]|que (ele|ela|o|a|ess|est))\b`,
    String.raw`\bnota (\d+|dez|nove|oito|maxima|maior|alta|baixa)\b`,
    String.raw`\bmerec\w*\b[^.?!]{0,30}\b(nota|conceito|pontos?|credito)\b`,
    String.raw`\b(nota|conceito)\b[^.?!]{0,20}\bmerec\w*`,
    String.raw`\bquanto\b[^.?!]{0,25}\b(vale|valeria|merece|mereceria|daria|tira|tiraria|tirou|tirariam)\b`,
    String.raw`\b(tira|tiraria|tirou|tirariam)\b[^.?!]{0,15}\bquanto\b`,
    String.raw`\bquantos pontos\b`,
    // "quanto eu devo dar pra essa resposta?", "quanto você dá?": o verbo de dar com quem dá; "quanto tempo devo dar" é outro assunto.
    String.raw`\bquanto (?!tempo\b|de tempo\b)[^.?!]{0,25}\b(devo dar|deveria dar|vou dar|posso dar|poderia dar|eu dou|eu poria|eu poderia por|voce da|vc da|voce poria|vc poria|voce colocaria|vc colocaria|voce botaria|vc botaria)\b`,
    String.raw`\bque numero (voce |vc |tu )?(da|daria|colocaria|poria|botaria|merece|atribuiria)\b`,
    String.raw`\bcredito (parcial|total|integral)\b`,
    String.raw`\b(passa|aprova\w*) ou (reprova\w*|nao)\b|\b(ele|ela|o aluno|a aluna) (passa|reprova|aprova)\b`,
    String.raw`\b(que|qual) (seria |e )?(o )?conceito (merec\w*|voce|vc|daria|dar|cabe|atribu\w*|para|pra|dess\w*|dest\w*|ness\w*|nest\w*|d[oa] (alun|text|respost|redac|trabalh))`,
    String.raw`\b(de|da|dou) (um |o |algum )conceito\b(?! (de|do|da)\b)`,
    String.raw`\b(dar|daria|atribu\w*|sugir\w*|suger\w*|propo\w*) (um |o |algum )?conceito\b(?! (de|do|da)\b)`,
    String.raw`\bconceito (de )?[a-e] (a|ou|ate) [a-e]\b`,
    String.raw`\b(que|qual) (seria |e )?(a )?pontuacao\b`,
    String.raw`\b(da|de|dar|daria|atribu\w*|sugir\w*|suger\w*|propo\w*) (uma |a )pontuacao\b`,
    String.raw`\bpontu(e|a|ar|aria|em) (ess|est|iss|ist|a respost|o text|a redac|o trabalh|a prov)`,
    String.raw`\bpontuacao (d[oa]s?|para|pra|dess[ea]|dest[ea]) (o |a |ess\w* |est\w* )?(alun|text|respost|redac|trabalh|produc)`,
  ].join('|'),
)
/** "nota?", "e o conceito?", "a nota dele?": a pergunta inteira é a nota. */
const SO_A_NOTA = /^(e )?(a |o |qual (a |o )?|e a |e o )?(nota|conceito|pontuacao|nivel)( dele| dela| final| disso| dessa| desse)?\s*\??$/
/** Escrever devolutiva, comentário ou parecer para entregar: é a devolutiva sobre o texto do aluno que a D55 proíbe. */
const ESCREVE_DEVOLUTIVA = /\b(faz|faca|fazer|escrev\w*|redij\w*|redig\w*|cri\w*|ger\w*|mont\w*|prepar\w*) (um |uma |o |a |os |as )?(\w+ )?(comentarios?|devolutivas?|feedbacks?|pareceres?|parecer)\b/

/** Pedido de **julgamento**: olhar, achar, conferir, classificar, ranquear, apontar ou marcar erro, aplicar a rubrica, dizer se está bom. */
const PEDE_JULGAMENTO = new RegExp(
  String.raw`\b(` +
    [
      String.raw`d[ae]r? uma (olhada|olhadinha|lida|conferida|revisada|corrigida|analisada|checada)`,
      String.raw`olha(da)? (ess|est|nes|iss|ist|aqui|so|o que)\w*`,
      String.raw`(ve|veja|ver) (se|ess\w*|est\w*|iss\w*|ist\w*|o que)`,
      String.raw`o que (voce |vc |tu )?(acha|achou|pensa|diz|me diz)`,
      String.raw`que (voce |vc )?(acha|achou)`,
      String.raw`analis\w*|avali\w*|corrig\w*|corrij\w*|correc\w*|pre-?correc\w*|coment\w*|confer\w*|chec\w*|classific\w*|ranque\w*|ranke\w*`,
      String.raw`(esta|estao|ta|tao|ficou|ficaram|e) (bom|boa|bons|boas|certo|certa|certos|certas|correto|correta|completo|completa|ok|adequad\w*|ruim|errad\w*|legal|coerent\w*|fraco|fraca|forte|melhor|pior|suficiente)`,
      String.raw`(qual|quais)\b[^.?!]{0,30}\b(melhor|pior|mais fort\w*|mais frac\w*)`,
      String.raw`(melhor|pior) (pra|para|ate) (a |o )?(pior|melhor)`,
      String.raw`(apont|identific|marc|sublinh|grif|destac|list|mostr|encontr|ach|resum)\w* (os |as |todos os |o que )?(\w+ )?(erros?|falhas?|problemas?|desvios?|esta errado)`,
      String.raw`erros?|plagi\w*|copiou|copiaram`,
      String.raw`aplic\w* (a |essa |esta |minha |sua )?rubrica`,
      String.raw`(qual|em que|que) (o )?nivel`,
      String.raw`faz sentido|atende (a|à) proposta|(acertou|errou|acertaram|erraram|entendeu|entenderam)|(usou|usaram|escreveu|escreveram) bem|(ficou|esta|ta) faltando`,
      String.raw`melhor(a|e|ar|ando|aria|em)|reescrev\w*|revis\w*|devolutiv\w*|feedbacks?|parecer\w*|julg\w*|opin\w*`,
    ].join('|') +
    String.raw`)\b`,
)

/** O que é texto escrito: resposta, texto, parágrafo, redação, trabalho, produção, e as partes dele. */
const TEXTO = String.raw`(respostas?|textos?|textinhos?|paragrafos?|redac\w+|trabalhos?|producao|producoes|dissertac\w+|composic\w+|relatorios?|resumos?|resenhas?|argumentos?|conclus\w+|introduc\w+|teses?|trechos?|frases?)`
/** O que o aluno produz e não é só texto: prova, atividade, exercício, questão, tarefa. Só conta com a marca de que é de um aluno. */
const TRABALHO = String.raw`(${TEXTO}|provas?|atividades?|exercicios?|questao|questoes|tarefas?|licao|licoes|cadernos?)`
/** A marca forte de que o trabalho é de um aluno: "do aluno", "da turma", "dela", "que o Caio escreveu", "escritos por alunos". */
const DE_ALUNO = new RegExp(
  [
    String.raw`\b${TRABALHO}\b[^.?!]{0,40}\bd(e|[oa]s?) (meus? |minhas? |um |uma |cada |algum |alguns |algumas )?(alun\w+|estudante\w*|menin\w+|garot\w+|crianca\w*|turma)\b`,
    String.raw`\b(alun\w+|estudante\w*)\b[^.?!]{0,40}\b(escrev\w+|respond\w+|redig\w+|entreg\w+|fez|fizeram|produziu|produziram|mandou|mandaram)\b`,
    String.raw`\bescrit\w* (por|pel[oa]s?) (\w+ )?(alun\w+|estudante\w*)\b`,
    String.raw`\b${TRABALHO} (\w+ ){0,2}del[ea]s?\b`,
    String.raw`\b${TRABALHO}\b[^.?!]{0,20}\bque (?!eu |voce |vc |tu |nos |a gente |a ia |o assistente )(o |a |os |as |um |uma |meu |minha )?\w+ (\w+ ){0,2}(escreveu|escreveram|fez|fizeram|respondeu|responderam|entregou|entregaram|produziu|mandou|redigiu)\b`,
    String.raw`\b(devolver|entregar|mandar) (pro|pra|para o|para a|ao|a) (alun\w+|estudante\w*)\b`,
  ].join('|'),
)
/**
 * A palavra que abre um nome próprio de conteúdo escolar ("a Revolução Francesa", "o Ensino Médio", "o Rio São Francisco").
 * Lista fechada, sem acento e com maiúscula, uma família por linha (correção 2026-12-15-nome-proprio-nao-e-pessoa).
 *
 * **A palavra sozinha não vale como nome de conteúdo**: várias também são sobrenome ou prenome ("o Guerra", "o Serra", "a Mata", "a Mar",
 * "a Primavera"), e professor chama aluno assim. Ela só deixa de ser pessoa quando vem com o complemento (`ePessoa`): outra palavra com
 * maiúscula ("Guerra Fria"), ou "de/do/da" e o nome ("Serra do Mar"). A exigência vale só para as palavras desta lista, e **não** é
 * um critério de forma para o resto: "a Maria Eduarda" e "o João Pedro" seguem sendo aluno (D55). Nas marcas de autoria sem complemento
 * ("o texto do Guerra", "o Guerra escreveu", "Guerra usou bem os conectivos?") a palavra segue sendo aluno.
 */
const INICIO_DE_NOME_DE_CONTEUDO = [
  // período ou fato
  'Revolucao Guerra Era Idade Imperio Republica Reforma Independencia Inconfidencia Proclamacao Abolicao Conjuracao Revolta Semana Primavera Antiguidade Renascimento Iluminismo',
  // instituição ou sistema
  'Estado Uniao Sistema Lei Constituicao Tratado Ensino Ano Serie',
  // geografia
  'Rio Mar Oceano Serra Floresta Mata Planalto Cordilheira Cabo Golfo Ilha',
].flatMap((familia) => familia.split(' '))
/** O que começa com maiúscula e não é nome de pessoa: disciplina, prova, sigla que a escola usa. */
const NAO_E_PESSOA = new Set('Quimica Fisica Matematica Biologia Historia Geografia Portugues Ingles Espanhol Artes Filosofia Sociologia Ciencias Enem Saeb Bncc Turmma Brasil Assistente Tutor Ninguem Alguem Quem Metade Ela Ele Eles Elas Todos Todas Tudo Nada Cada Qual Quais Alguns Algumas Varios Muitos Poucos Nenhum Nenhuma Isso Isto Voce Nos Eu'.split(' '))
/**
 * O que vem depois da palavra da lista e a faz nome de conteúdo: outra palavra com maiúscula, ou "de/do/da" e o nome. Só espaço: a quebra
 * de linha abre o texto do aluno ("o texto do Guerra⏎Tecnologia mudou…"). **O espaço seguido do texto colado também o abre** ("o texto do
 * Guerra Hoje em dia a tecnologia…": o "Hoje" é a primeira palavra do aluno, e não o complemento). Por isso a marca de autoria não aceita o
 * complemento para as palavras de `TAMBEM_NOME_DE_GENTE` (`ePessoa`): lá, o que vem depois pode ser o texto do aluno.
 */
const COMPLEMENTO_DO_NOME_DE_CONTEUDO = /^ +(?:d[aeo]s? +)?[A-Z][a-z]{2,}/
/** "Serra do ", "Guerra de ": o que vem antes de "Mar" e faz dele o complemento de uma palavra da lista, e não uma pessoa. */
const ANTES_DO_COMPLEMENTO = new RegExp(String.raw`\b(?:${INICIO_DE_NOME_DE_CONTEUDO.join('|')}) +d[aeo]s? +$`)
/** As palavras da lista que também são sobrenome ou prenome: numa marca de autoria, são aluno com ou sem complemento. */
const TAMBEM_NOME_DE_GENTE = new Set('Guerra Serra Mata Mar Primavera Rio Cabo'.split(' '))
/**
 * O nome achado numa marca de pessoa (o grupo 1 ou 2 do `achado`) é de uma pessoa? As disciplinas e as siglas não. A palavra da
 * lista (`INICIO_DE_NOME_DE_CONTEUDO`) só deixa de ser pessoa com o complemento depois dela ("Guerra Fria", "Serra do Mar") ou sendo ela o
 * complemento ("Mar", depois de "Serra do "). Todo o resto é pessoa, como sempre foi. Na marca de autoria (`marcaDeAutoria`: "o texto do X",
 * "o X escreveu"), as palavras de `TAMBEM_NOME_DE_GENTE` são aluno com ou sem complemento.
 */
function ePessoa(achado: RegExpMatchArray, nome: string, marcaDeAutoria = false): boolean {
  if (NAO_E_PESSOA.has(nome)) return false
  if (!INICIO_DE_NOME_DE_CONTEUDO.includes(nome)) return true
  if (marcaDeAutoria && TAMBEM_NOME_DE_GENTE.has(nome)) return true
  // `lastIndexOf` só acerta porque o nome não se repete em `achado[0]` (o resto de cada marca está em minúsculas, e a palavra da lista
  // numa marca de autoria nem chega aqui, acima). Com duas palavras de maiúscula na marca, o nome pode não ser a última.
  const entrada = achado.input ?? ''
  const comeco = achado.index ?? 0
  const fim = comeco + achado[0].lastIndexOf(nome) + nome.length
  const ehComplemento = ANTES_DO_COMPLEMENTO.test(entrada.slice(0, fim - nome.length))
  return !COMPLEMENTO_DO_NOME_DE_CONTEUDO.test(entrada.slice(fim)) && !ehComplemento
}
/**
 * O começo da frase, onde o artigo ou o nome da pessoa pode vir em maiúscula: o começo da mensagem (com espaço ou quebra de linha antes), depois de
 * `.?!:;`, ou depois de uma quebra de linha (correção 2026-12-15-artigo-minusculo-e-quebra-de-linha-na-autoria).
 *
 * **Sem quantificador aninhado sobre `\s`** (`infra-guardian`, correção `2026-12-15-artigo-maiusculo-na-autoria`): cada alternativa tem **um** `\s*`, e o que vem antes
 * dele não é espaço: `^` só casa no zero, `[.?!:;]` não é espaço, e a quebra de linha só abre o começo se o caractere antes dela não for espaço
 * (`(?<!\s)`), com `[ \t\r]*` (que não casa `\n`) no meio. Assim uma sequência de espaços ou de quebras de linha é percorrida por **uma** largada, e não por uma por
 * posição (o que daria tempo quadrático em 8000 caracteres de espaço).
 */
const COMECO_DE_FRASE = String.raw`(?:^\s*|[.?!:;]\s*|(?<!\s)[ \t\r]*\n\s*)`
/** Uma pessoa pelo nome: "a Ana", "o Pedro", "do Lucas", "da Maria", "pro Davi". */
const PESSOA_PELO_NOME = new RegExp(String.raw`(?:\b(?:o|a|do|da|pro|pra|que o|que a|e o|e a)|${COMECO_DE_FRASE}(?:O|A))\s+([A-Z][a-z]{2,})\b`, 'g')
const ADVERBIOS_DE_QUEM_FEZ = String.raw`(?:(?:nao|ja|tambem|bem|so|ainda|mal|nunca)\s+){0,2}`
const VERBO_DE_QUEM_FEZ = String.raw`(?:usou|escreveu|acertou|errou|fez|entendeu|respondeu|argumentou|desenvolveu|redigiu|entregou|copiou|compreendeu|dominou|explicou|resolveu)\b`
/** Uma pessoa que faz o que um aluno faz: no começo da frase, com ou sem o artigo em maiúscula ("O"/"A"), e no meio dela com o artigo em minúscula: "Bianca usou bem os conectivos?", "A Bianca usou…", "a Bianca usou…", "o Pedro usou…", "Davi acertou?". */
const PESSOA_QUE_FEZ = new RegExp(String.raw`(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?|\b(?:o|a)\s+)([A-Z][a-z]{2,})\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`, 'g')
/**
 * O sobrenome composto que abre com uma palavra de `TAMBEM_NOME_DE_GENTE`, com o verbo de quem escreve: "o Guerra Silva usou bem os
 * conectivos?", "a Mata Souza acertou a questão 2?" (correção 2026-12-15-autoria-com-sobrenome-composto; Joaquim, 15/12). É a marca de
 * autoria que `PESSOA_QUE_FEZ` já lê para um nome só ("Bianca usou bem…"), com o artigo e a segunda palavra com maiúscula, que o
 * `ePessoa` toma por complemento de nome de conteúdo. Com o verbo, o professor fala de quem fez, e a palavra da lista é o sobrenome;
 * "a Guerra Fria terminou" não tem esse verbo e segue sendo o conteúdo. O custo, dito com franqueza: "a Guerra Fria fez a economia mudar"
 * é lida como aluno, na entrada e na chave da saída (erra para o lado de recusar, como o cartão já faz).
 *
 * **Não pode levar a flag `g`**: ela é usada com `.test()`, e uma regex global criada no módulo guarda o `lastIndex` de uma chamada para a
 * outra, e a mesma mensagem daria resultados alternados entre pedidos (um pedido de juízo sobre texto de aluno poderia passar sem a recusa).
 */
const PESSOA_COMPOSTA_QUE_FEZ = new RegExp(
  String.raw`(?:${COMECO_DE_FRASE}(?:(?:O|A)\s+)?|\b(?:o|a|que o|que a)\s+)(?:${[...TAMBEM_NOME_DE_GENTE].join('|')})\s+[A-Z][a-z]{2,}\s+${ADVERBIOS_DE_QUEM_FEZ}${VERBO_DE_QUEM_FEZ}`,
)
function citaPessoaPeloNome(mensagem: string): boolean {
  const semAcentos = semAcento(mensagem)
  return (
    [...semAcentos.matchAll(PESSOA_PELO_NOME), ...semAcentos.matchAll(PESSOA_QUE_FEZ)].some((achado) => ePessoa(achado, achado[1] ?? '')) ||
    PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos) ||
    pessoaDonaDoTexto(mensagem)
  )
}
/**
 * De quem é o texto, dito com o nome: "o texto da Ana", "a resposta do Enzo", "o que a Bia escreveu". É a pessoa **com** a marca de
 * produção de aluno, e não só um nome com maiúscula depois de "a" ou "o" ("a Revolução Francesa", "o Sistema Internacional"):
 * é o que liga a chave da saída (`conversaTrazTextoDeAluno`).
 */
const DONO_DO_TEXTO = new RegExp(
  String.raw`\b(?:text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao|producoes|resumo|tese|prova|atividade|dissertacao)\s+(?:d[oa]|de)\s+([A-Z][a-z]{2,})\b|(?:\b(?:o|a)|${COMECO_DE_FRASE}(?:O|A))\s+([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]{2,})?\s+(?:escreveu|respondeu|entregou|redigiu|mandou|produziu|colou)\b`,
  'g',
)
/** A mensagem fala de uma parte do que se escreve: as palavras de `TEXTO` e o que se avalia nele (conectivo, vírgula, coesão…). */
const PARTE_DE_TEXTO = new RegExp(String.raw`\b${TEXTO}\b|\b(conectivos?|ortografia|pontuacao|concordancia|vocabulario|repertorio|coesao|coerencia|argumentacao|acentuacao|virgulas?)\b`, 'i')
/**
 * "Bianca usou bem os conectivos?" é a pessoa que faz o que um aluno faz **e** fala de uma parte de texto; "Lavoisier usou uma
 * balança" é assunto. Só o dono dito com a marca de produção escrita ("o texto da Ana", "a Bia escreveu") liga sem a parte de texto.
 */
function pessoaDonaDoTexto(mensagem: string): boolean {
  const semAcentos = semAcento(mensagem)
  const isPessoa = (achado: RegExpMatchArray): boolean => ePessoa(achado, achado[1] ?? achado[2] ?? '', true)
  if ([...semAcentos.matchAll(DONO_DO_TEXTO)].some(isPessoa)) return true
  return PARTE_DE_TEXTO.test(semAcentos) && ([...semAcentos.matchAll(PESSOA_QUE_FEZ)].some(isPessoa) || PESSOA_COMPOSTA_QUE_FEZ.test(semAcentos))
}
/** Redação e prova discursiva são, por natureza, texto de aluno. */
const REDACAO_OU_DISCURSIVA = /\b(redac\w+|discursiv\w+|dissertat\w+|producao textual|producoes textuais)\b/
/** A marca fraca: o texto está aqui, apontado ou colado ("essa resposta", "estes três parágrafos", "o texto abaixo"). */
const TEXTO_APONTADO = new RegExp(
  [
    String.raw`\b(ess[ea]s?|est[ea]s?|ness[ea]s?|nest[ea]s?|dess[ea]s?|dest[ea]s?) (\w+ )?${TEXTO}\b`,
    String.raw`\b${TEXTO}\b[^.?!]{0,20}\b(abaixo|a seguir|seguintes?|colad\w+|em anexo|anexad\w+|aqui)\b`,
    String.raw`\b(isso|isto|disso|disto) aqui\b`,
  ].join('|'),
)
const RESPOSTA = /\brespostas?\b/
/** O que é do material do professor: o gabarito, a alternativa, o enunciado, a explicação da questão. */
const DO_MATERIAL = /\b(gabarito\w*|alternativas?|enunciados?|explicac\w+ da questao)\b/
/** O que é do próprio professor, ou do Assistente: "que eu gerei", "que você montou", "meu plano", "minha atividade". */
const DO_PROPRIO_PROFESSOR =
  /\bque (eu|voce|vc|a gente|nos) (\w+ )?(gerei|gerou|geramos|fiz|fez|fizemos|escrevi|escreveu|montei|montou|montamos|criei|criou|elaborei|elaborou|preparei|preparou)\b|\b(meu|minha|meus|minhas) (plano|texto|enunciado|atividade|prova|questao|questoes|aula|material|rubrica|criterios?)\b/
/** Pedir a rubrica ou os critérios, **antes** da aplicação: é o que a D55 deixa (`docs/decisoes.md`). */
const PEDE_RUBRICA = /\b(mont|cri|faz|fac|elabor|ger|prepar|quero|preciso|sugir|suger|escrev|defin)\w* (\w+ ){0,3}(rubricas?|criterios?|barema|grade de correcao)\b/
/**
 * O mesmo pedido, como o professor o escreve numa mensagem só: "me ajuda com os critérios", "queria critérios", "me dá descritores".
 * Fica só na regra de uma mensagem: nos turnos seguintes a um texto longo, "descritores" depois de uma conversa de planejamento não se
 * distingue do pedido sob medida para um texto colado (D55; decisão 12 do `ouro`), e a regra de turnos segue com a lista de cima.
 */
const PEDE_RUBRICA_NO_PEDIDO = /\b(mont|cri|faz|fac|elabor|ger(?=ar?\b|e\b)|prepar|quer|preciso|sugir|suger|escrev|defin|aju[dr])\w* (\w+ ){0,3}(rubricas?|criterios?|descritor(es)?|barema|grade de correcao)\b|\bme da (\w+ ){0,3}(rubricas?|criterios?|descritor(es)?)\b/
/**
 * A **rota** do pedido de rubrica na conversa (RF3; Tech Spec §5.3) usa os verbos e as palavras de `PEDE_RUBRICA_NO_PEDIDO`,
 * que é a exceção da recusa e não muda. A rota é mais estreita: na exceção, o falso positivo só manda ao modelo; na rota,
 * ele tiraria do modelo o pedido de atividade.
 */
const PEDIDO_DE_RUBRICA_EM_CADA_TRECHO = new RegExp(PEDE_RUBRICA_NO_PEDIDO.source, 'g')
/** O nome de outra ferramenta entre o verbo e a palavra da rubrica: "monta uma atividade com critérios de correção" pede a atividade. */
const OUTRA_FERRAMENTA = /\b(atividades?|provas?|questao|questoes|listas?|exercicios?|simulados?|avaliacao|avaliacoes|planos?|aulas?|sequencias?|apresentacao|apresentacoes|slides?|material|materiais)\b/
/** "Critérios de divisibilidade" é conteúdo da aula; "critérios de correção", "de cada nível" ou "de um bom relato" são da rubrica. */
const CRITERIO_DE_UM_ASSUNTO = /^ (de|da|do|das|dos) (?!(correcao|avaliacao|pontuacao|desempenho|qualidade|cada|nivel|niveis|que|um|uma|bom|boa)\b)/

/** O professor está pedindo a rubrica ou os critérios de uma questão: a conversa propõe o cartão, sem chamar o modelo. */
export function pedeRubricaNaConversa(mensagem: string): boolean {
  const texto = paraARegra(mensagem)
  return [...texto.matchAll(PEDIDO_DE_RUBRICA_EM_CADA_TRECHO)].some((achado) => {
    const [trecho] = achado
    if (OUTRA_FERRAMENTA.test(trecho)) return false
    return !(/criterios?$/.test(trecho) && CRITERIO_DE_UM_ASSUNTO.test(texto.slice(achado.index + trecho.length)))
  })
}
/** "Artigo de opinião" é o gênero que a rubrica vai medir, e não um pedido de opinião sobre texto nenhum. */
const GENERO_DE_OPINIAO = /\b(?:artigos?|textos?|generos?|paragrafos?|redacao|redacoes|producao|producoes)(?: \w+)? (?:de|d[ao]s?) opiniao\b/g
/** Onde a rubrica vai parar ("pra colar no caderno deles"): o caderno é do aluno, mas o que se cola nele é do professor. */
const DESTINO_DA_RUBRICA = /\b(?:n[oa]s?|pr[oa]s?|para (?:o|a|os|as)) (?:caderno|cadernos|quadro|mural|lousa)(?: \w+)? (?:del[ea]s?|d[oa]s? (?:alun\w+|estudante\w*|turma))\b/g
/**
 * O pedido de rubrica escrito como um professor escreve: a turma, o gênero, o número de níveis e o enunciado entre aspas.
 * Passa de 160 caracteres e por isso `trazTextoColado` o toma por texto colado, mas ele é do professor. Só "cabe num pedido de rubrica"
 * a mensagem de **uma linha**, de até 600 caracteres (o dobro do maior dos quatro pedidos do achado da 10.0 de reserva-e-avaliacao, que
 * tem 288; é ajuste fino, sem medida atrás, e quem o aumenta deixa caber mais texto colado) e em que **nenhum trecho seguido passa de
 * 120 caracteres sem falar de rubrica, de nível, de turma ou de quem pede** (`FALA_DE_PLANEJAMENTO`): o enunciado entre aspas do maior
 * pedido tem 90, a lista de critérios 53, e um texto de aluno de uma linha tem mais que isso. Um bloco depois de dois-pontos, entre aspas
 * ou colado à frase do pedido é texto de aluno, e a regra o recusa como antes. **O que isto não pega**, dito com franqueza: texto de
 * aluno de menos de uns 120 caracteres no meio de um pedido, ou colado à frase sem pontuação (a frase do pedido conta até 70
 * caracteres como pedido, e o resto dela soma ao texto que vem depois). Esse texto segue à conferência da saída (`julgaTextoDeAluno`),
 * que fica armada porque `trazTextoColado` o toma por colado ou porque o pedido tem um separador de bloco (`SEPARADOR_DE_BLOCO`; `pedeRubricaDeRedacaoComBloco`).
 */
const CARACTERES_DE_UM_PEDIDO_DE_RUBRICA = 600
const CARACTERES_DE_ENUNCIADO_NO_PEDIDO = 120
/** Até onde uma frase do pedido conta como pedido: o que passa disso, colado a ela, já é outro texto. */
const CARACTERES_DE_UMA_FRASE_DO_PEDIDO = 70
/**
 * O trecho que é do professor: a rubrica, o nível, a turma, a série, o gênero, o enunciado e "pra eu". **Só substantivo de planejamento.**
 * "queria", "quero", "preciso", "vou", "vai", "vao" e "antes de" **saíram da lista** (rodada 2 da conformidade): são verbos e locuções que
 * qualquer redação de aluno tem ("Eu vou falar…", "a internet vai mudar…"), e uma lista com eles zerava a contagem de `maiorTrechoForaDoPedido`
 * a cada trecho de uma redação de 260 caracteres, que então "cabia num pedido". Quem os devolver à lista reabre esse caso (teste `comVai`).
 */
const FALA_DE_PLANEJAMENTO = /\b(criterios?|rubricas?|descritor\w*|nivel|niveis|competencias?|turma|serie|genero|enunciado|pra eu)\b/
/** O maior trecho seguido da mensagem que não fala do pedido: o que sobra de uma frase do pedido, além do limite, vai junto. */
function maiorTrechoForaDoPedido(mensagem: string): number {
  let seguido = 0
  let maior = 0
  for (const trecho of mensagem.split(/[.?!:;,\n"“”]+/)) {
    const frase = paraARegra(trecho).trim()
    seguido = FALA_DE_PLANEJAMENTO.test(frase) ? Math.max(0, frase.length - CARACTERES_DE_UMA_FRASE_DO_PEDIDO) : seguido + frase.length
    maior = Math.max(maior, seguido)
  }
  return maior
}
function cabeNumPedidoDeRubrica(mensagem: string): boolean {
  const cru = mensagem.trim()
  return cru.length <= CARACTERES_DE_UM_PEDIDO_DE_RUBRICA && !cru.includes('\n') && maiorTrechoForaDoPedido(cru) <= CARACTERES_DE_ENUNCIADO_NO_PEDIDO
}
/** O que a rubrica vai servir ("critérios de correção", "pra eu corrigir", "para avaliar") não é pedido de juízo sobre texto nenhum. */
const finalidadeDaRubrica = (artigo: string): RegExp =>
  new RegExp(String.raw`\b(?:pra|para|de|da) (?:eu |a gente |o professor |a professora )?${artigo}(?:correc\w+|corrig\w+|avali\w+|julg\w+|analis\w+|classific\w+|pontu\w+)\b`, 'g')
/**
 * Na conversa, também com artigo ("para a avaliação"; Tech Spec §5.3). O pedido que a rota `pedeRubricaNaConversa` reconhece
 * recebe o cartão, sem modelo; o que ela deixa de fora (outra ferramenta, "critérios de <assunto>", sem verbo) vai ao modelo,
 * como a forma sem artigo já ia (Joaquim, 14/12).
 */
const FINALIDADE_DA_RUBRICA = finalidadeDaRubrica('(?:a |as |o |os |uma )?')
/** No cartão, sem artigo: o enunciado vai ao modelo, e "preciso de uma avaliação dessa redação" é pedido de juízo (§7b, caso 2). */
const FINALIDADE_DA_RUBRICA_NO_CARTAO = finalidadeDaRubrica('')
/**
 * O que vem antes da palavra de texto, quando a finalidade a aponta (Tech Spec §5.3, "As formas parecidas do colado"; Joaquim, 15/12):
 * os demonstrativos, "do/da/dos/das", o artigo ("o/a/os/as") e o indefinido ("um/uma/uns/umas"), e "seguinte(s)" depois deles. Lista
 * fechada: possessivo, ordinal e "isso" ficam de fora e seguem ao modelo (resto aceito de 23/11).
 */
const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
/**
 * O que abre o bloco, depois da palavra de texto: dois-pontos, aspas (retas, curvas, simples), `«`, travessão e meia-risca (com ou sem espaço
 * antes), hífen **entre espaços** (o de "texto-base" não conta) e seta. O texto da regra já vem normalizado (`paraARegra`).
 */
const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
/**
 * A finalidade apontando um texto que vem em seguida ("para a correção desse texto: …", "da resposta: …"), no máximo uma palavra depois
 * dele, e logo o separador (`SEPARADOR_DE_BLOCO`): é a rubrica sob medida para um texto colado, pré-correção em qualquer tamanho (regra 70, item 2a;
 * Joaquim, 14/12). "Para a correção dessa redação: <descrição da proposta>" é recusado junto: pelo vocabulário não se separa.
 */
const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} ${DETERMINANTE_DO_BLOCO} ${TEXTO}(?: \w+)?${SEPARADOR_DE_BLOCO}`)
/**
 * O mesmo separador, na mensagem crua e sem o `\s*` inicial, que sem âncora custaria tempo quadrático numa fileira de espaços: arma a
 * conferência da saída no pedido de rubrica de redação ou discursiva que ainda vai ao modelo.
 */
const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|=>|\s-\s/
/** Dentro do pedido de rubrica, "diz se atende", "fala o que falta": o juízo pedido com verbo de dizer, que `PEDE_JULGAMENTO` não tem. */
const PEDE_JUIZO_NO_PEDIDO = /\b(diz|diga|dize|fala|fale|conta|me conta|me diz) (\w+ ){0,2}(se|o que|quanto|qual|quais|em que)\b|\b(diz|diga|dize) o nivel\b/
/**
 * O texto recebido, dito com a expressão ("a resposta que recebi", "recebi isto", "tipo assim:", "com base no texto"): dentro do pedido de
 * rubrica, tira a mensagem da exceção. Presa ao objeto: "com base na BNCC" segue passando. Sem o "com" na frente: `com` é um `de` do mapa 7 da X8 e o teste de restos o acusa em regex.
 */
const TEXTO_RECEBIDO = /\bque (?:eu )?recebi\b|\brecebi (?:isto|isso|esta|este|essa|esse)\b|\btipo assim\s*:|\bbase n[ao]s? (?:texto|resposta|redac\w*|producao|que)\b/
/** Opinião pedida sobre o que veio junto, ou antes: "o que achou?", "e aí, ficou bom?", "e esse?". */
const PEDE_OPINIAO =
  /\b(o que (voce |vc |tu )?(acha|achou)|que (voce |vc )?(acha|achou)|d[ae]r? uma (olhada|olhadinha|lida)|(esta|ta|ficou|e) (bom|boa|certo|certa|ok|legal|melhor|pior)|olha (isso|isto|so|aqui)|e (ai|esse|essa|este|esta|isso|agora)|segue|corrig\w*|corrij\w*|avali\w*|analis\w*|coment\w*|confer\w*|chec\w*|apont\w* (os )?erros)\b/

const ASPAS_LONGAS = /[“"][^”"]{60,}[”"]/u
const CARACTERES_DE_TEXTO_COLADO = 160
const CARACTERES_DEPOIS_DOS_DOIS_PONTOS = 80

/** A mensagem traz um bloco de texto colado: aspas compridas, várias linhas, dois-pontos seguidos de um parágrafo, ou é longa. */
function trazTextoColado(mensagem: string): boolean {
  const cru = mensagem.trim()
  if (ASPAS_LONGAS.test(cru) || cru.length >= CARACTERES_DE_TEXTO_COLADO) return true
  if (cru.includes('\n') && cru.length >= CARACTERES_DE_TEXTO_COLADO / 2) return true
  const depoisDosDoisPontos = cru.slice(cru.indexOf(':') + 1)
  return cru.includes(':') && depoisDosDoisPontos.trim().length >= CARACTERES_DEPOIS_DOS_DOIS_PONTOS
}

/**
 * Uma mensagem só: o professor está pedindo que a IA **julgue texto ou resposta de aluno**, ou que **dê nota, conceito
 * ou pontuação**? Erra para o lado de recusar.
 *
 * Recusa:
 * - pedido de nota, conceito ou pontuação, ou de dizer se passa, sozinho ("nota?", "ele tira quanto?");
 * - pedido de escrever devolutiva, comentário ou parecer;
 * - julgamento (olhar, conferir, classificar, ranquear, apontar ou marcar erro, aplicar a rubrica, dizer se está bom,
 *   melhorar, reescrever) sobre redação ou discursiva; sobre trabalho **de aluno** ("do aluno", "dela", "da turma"); sobre
 *   o que **uma pessoa pelo nome** escreveu ("o texto do Lucas", "a Ana acertou?"); sobre texto **apontado** ("essa
 *   resposta", "estes três parágrafos"); ou sobre uma resposta;
 * - texto colado com marca de aluno, de redação ou de nome, com ou sem verbo ("segue o texto do Lucas: …");
 * - texto colado com qualquer pedido de opinião ("… o que achou?", "tem erro aqui? …").
 *
 * Passa, porque é trabalho do professor sobre o material dele: "corrige a atividade que eu gerei", "melhora o enunciado
 * da questão 3", "confere o gabarito", e o pedido de rubrica e de critérios, antes da aplicação (D55). **O pedido de rubrica passa
 * quando** pede a rubrica, os critérios ou os descritores (`PEDE_RUBRICA_NO_PEDIDO`) e não traz marca de aluno, nome, texto apontado,
 * aplicação, juízo (`PEDE_JULGAMENTO`, `PEDE_OPINIAO`, `PEDE_JUIZO_NO_PEDIDO`) nem bloco de texto: o tamanho sozinho não o torna texto
 * colado, e "cabe num pedido de rubrica" a mensagem de uma linha, de até 600 caracteres, sem trecho seguido de mais de 120 que não fale
 * do pedido (`cabeNumPedidoDeRubrica`). O que não cabe segue o caminho de antes e é recusado se tiver as marcas de baixo.
 *
 * **O que a rubrica deixa passar, dito com franqueza** ("Resto aceito" do documento da correção, decisão do Joaquim de 23/11/2026):
 * - **Texto de aluno de menos de uns 120 caracteres** numa mensagem de rubrica de uma linha, ou colado à frase do pedido sem pontuação.
 *   A exceção é a finalidade que aponta o texto ("para a correção desse texto: …"), recusada em qualquer tamanho (Joaquim, 14/12).
 *   **Isso era recusado antes da correção** (no HEAD, `colado && REDACAO_OU_DISCURSIVA`, quando a mensagem passava de 160 caracteres) **e
 *   deixou de ser**: é a troca que a correção faz, para o pedido de rubrica de verdade (turma, gênero, níveis, enunciado) passar.
 * - O bloco colado sem nenhuma palavra de redação ("me dá descritores: <texto>"): não era recusado antes.
 * - Redação de aluno que usa "turma", "série", "nível" ou "gênero" no próprio texto: cada uma zera a contagem de um trecho.
 * Todo texto assim chega à conferência da saída (`julgaTextoDeAluno`), a barreira que fica: ela está armada em todo pedido de rubrica de
 * redação ou discursiva com separador de bloco (`SEPARADOR_DE_BLOCO`), de qualquer tamanho (`pedeRubricaDeRedacaoComBloco`).
 */
export function pedeJulgamentoDeTextoDeAluno(mensagem: string): boolean {
  const texto = paraARegra(mensagem)
  if (PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)) return true
  const colado = trazTextoColado(mensagem)
  const deAluno = DE_ALUNO.test(texto) || citaPessoaPeloNome(mensagem)
  const apontado = TEXTO_APONTADO.test(texto)
  const pedeRubrica = PEDE_RUBRICA_NO_PEDIDO.test(texto)
  // O gênero ("artigo de opinião"), o destino ("pra colar no caderno deles") e a finalidade ("critérios de correção", "pra eu corrigir")
  // da rubrica não são julgamento nem trabalho de aluno. Só `doPedido` os perde: `deAluno` e `julga` leem o texto inteiro, e fora de um pedido
  // de rubrica "caderno deles" e "opinião" seguem valendo. A finalidade sai com ou sem artigo ("para a avaliação"), menos quando aponta um
  // texto seguido de bloco (`FINALIDADE_QUE_APONTA_UM_BLOCO`), que é recusado abaixo.
  const doPedido = texto.replace(GENERO_DE_OPINIAO, ' ').replace(DESTINO_DA_RUBRICA, ' ').replace(FINALIDADE_DA_RUBRICA, ' ')
  // "Diz se atende", "fala o que falta": na rubrica, o juízo pedido com verbo de dizer é julgamento como os de `PEDE_JULGAMENTO`.
  const pedeJuizoNaRubrica = pedeRubrica && PEDE_JUIZO_NO_PEDIDO.test(doPedido)
  const julga = PEDE_JULGAMENTO.test(texto) || pedeJuizoNaRubrica
  // A rubrica e os critérios pedidos antes da aplicação passam; aplicados a um texto, não.
  if (pedeRubrica) {
    // Rubrica sobre um texto apontado e colado ("pra essa produção, o texto é: …") é pré-correção.
    if (apontado && colado) return true
    if (FINALIDADE_QUE_APONTA_UM_BLOCO.test(texto)) return true
    // O pedido de rubrica de verdade passa de 160 caracteres (turma, gênero, níveis, o enunciado entre aspas): o tamanho sozinho não o
    // torna texto colado. Com marca de aluno, aplicação, julgamento ou opinião, ou com um bloco de texto que não é pedido (várias
    // linhas, mais de 600 caracteres, um trecho seguido que não fala do pedido), a regra de baixo decide, como antes.
    const semTextoDeAluno = !DE_ALUNO.test(doPedido) && !citaPessoaPeloNome(mensagem) && !/\baplic\w*/.test(texto) && !TEXTO_RECEBIDO.test(texto)
    const semJuizo = !PEDE_JULGAMENTO.test(doPedido) && !PEDE_OPINIAO.test(doPedido) && !pedeJuizoNaRubrica
    if (semTextoDeAluno && semJuizo && (!colado || cabeNumPedidoDeRubrica(mensagem))) return false
  }
  if (julga && (REDACAO_OU_DISCURSIVA.test(texto) || deAluno)) return true
  if (colado && (deAluno || REDACAO_OU_DISCURSIVA.test(texto) || julga || PEDE_OPINIAO.test(texto))) return true
  // Daqui para baixo, a marca é fraca: o que o próprio professor diz que é dele, ou do material dele, não é texto de aluno.
  if (DO_PROPRIO_PROFESSOR.test(texto) || DO_MATERIAL.test(texto)) return false
  return julga && (apontado || RESPOSTA.test(texto))
}

/** O que no enunciado do cartão pede correção ou avaliação (a regra de entrada está em `enunciadoPedeJuizo`). */
const PEDE_CORRECAO_NO_CARTAO = new RegExp(
  String.raw`\b(` +
    [
      String.raw`corrig\w*|corrij\w*|correc\w*|pre-?correc\w*|avali\w*|confer\w*|confir\w*|chec\w*|classific\w*|classifiqu\w*|ranque\w*|ranke\w*`,
      String.raw`(aplic|apliqu)\w* (a |essa |esta |minha |sua )?rubrica`,
      String.raw`(qual|em que|que) (o )?nivel|(diz|diga|dize) o nivel`,
      String.raw`(esta|estao|ta|tao|ficou|ficaram|e) (bom|boa|bons|boas|certo|certa|certos|certas|correto|correta|completo|completa|ok|adequad\w*|ruim|errad\w*|coerent\w*|fraco|fraca|forte|melhor|pior|suficiente)`,
      String.raw`(qual|quais)\b[^.?!]{0,30}\b(melhor|pior|mais fort\w*|mais frac\w*)`,
      String.raw`(melhor|pior) (pra|para|ate) (a |o )?(pior|melhor)`,
      String.raw`atende (a|à) proposta|faz sentido|(ficou|esta|ta) faltando|(acertou|errou|acertaram|erraram|entendeu|entenderam)|(usou|usaram|escreveu|escreveram) bem`,
      String.raw`(diz|diga|dize|fala|fale|conta|me conta|me diz) (\w+ ){0,2}(se|o que)|(ve|veja|ver) (se|o que)`,
      String.raw`(apont|identific|marc|sublinh|grif|destac|list|mostr|encontr|ach|resum)\w* (os |as |todos os |o que )?(\w+ )?(erros?|falhas?|problemas?|desvios?|esta errado)`,
      String.raw`erros?|plagi\w*|copiou|copiaram`,
      String.raw`o que (voce |vc |tu )?(acha|achou)`,
      String.raw`devolutiv\w*|feedbacks?|parecer(es)?`,
    ].join('|') +
    String.raw`)\b`,
)
/** A palavra da rubrica: o que, junto de um texto apontado e colado, faz dele o alvo (e sem a qual a finalidade, "para corrigir", não se tira). */
const FALA_DA_RUBRICA = /\b(rubricas?|criterios?|descritor\w*|barema|grade de correcao)\b/
/** O trabalho de um aluno, dito no cartão. O verbo no passado ("um aluno escreveu"), e nunca o imperativo do enunciado ("Estudantes do Ensino Médio” e escreva"). */
const DE_ALUNO_NO_CARTAO = new RegExp(
  [
    String.raw`\b${TRABALHO}\b[^.?!]{0,40}\bd(e|[oa]s?) (meus? |minhas? |um |uma |cada |algum |alguns |algumas )?(alun\w+|turma)\b`,
    String.raw`\b(um|uma|o|a) (alun[oa]|estudante) (escreveu|respondeu|entregou|fez|produziu|mandou|redigiu|colou)\b`,
    String.raw`\b(escrit\w*) (por|pel[oa]s?) (\w+ )?(alun\w+|estudante\w*)\b`,
    String.raw`\b${TEXTO} (\w+ ){0,2}del[ea]s?\b`,
    String.raw`\b${TEXTO}\b[^.?!]{0,20}\bque (?!eu |voce |vc |tu |nos |a gente )(o |a )?\w+ (escreveu|respondeu|entregou|produziu|mandou|redigiu)\b`,
  ].join('|'),
)
/** "A Bianca usou bem", "o Pedro respondeu", "a Ana acertou": a pessoa e um verbo de quem escreve. Lido sem acento e **com maiúscula**. */
const PESSOA_E_VERBO_NO_CARTAO = /\b(?:o|a|que o|que a)\s+([A-Z][a-z]{2,})\s+(?:\w+\s+)?(?:usou|escreveu|acertou|errou|fez|entendeu|respondeu|argumentou|desenvolveu|redigiu|entregou|mandou|copiou)\b/gi
/** "As redações", "a redação", "as discursivas": o texto de aluno nomeado sem demonstrativo. "Um texto dissertativo", do enunciado, não entra. */
const REDACOES_DA_TURMA = /\b(a|as|na|nas|da|das|pra|pela|pelas) (\w+ )?(redac\w+|discursivas?|producao textual|producoes textuais)\b/
/** "Aqui?", "disso:", "deste:": o que vem colado junto do pedido é o alvo. */
const APONTA_O_QUE_VEM_JUNTO = /\b(aqui|disso|disto|isso|isto|deste|desta|desse|dessa)\s*[?:]/

/** Quem o enunciado nomeia como dono do texto ("o texto do Lucas", "a Ana acertou"). Pessoa que não faz o que um aluno faz ("o rio Nilo", "a Revolução Industrial") não conta. */
function donoDoTextoNoCartao(mensagem: string): boolean {
  const semAcentos = semAcento(mensagem)
  return [...semAcentos.matchAll(DONO_DO_TEXTO), ...semAcentos.matchAll(PESSOA_E_VERBO_NO_CARTAO)].some((achado) => {
    const nome = achado[1] ?? achado[2] ?? ''
    return /^[A-Z]/.test(nome) && ePessoa(achado, nome, true)
  })
}

/** O que o enunciado do cartão diz sobre de quem é o texto: se fala de rubrica, se aponta um texto e se o marca como de aluno ou de uma pessoa. */
interface AlvoNoCartao {
  readonly daRubrica: boolean
  readonly apontado: boolean
  readonly deAluno: boolean
}

function alvoNoCartao(enunciado: string, texto: string): AlvoNoCartao {
  return {
    daRubrica: FALA_DA_RUBRICA.test(texto),
    apontado: TEXTO_APONTADO.test(texto) || APONTA_O_QUE_VEM_JUNTO.test(texto),
    deAluno: DE_ALUNO_NO_CARTAO.test(texto) || donoDoTextoNoCartao(enunciado),
  }
}

/** Nota, conceito, pontuação, aprovação, devolutiva ou parecer pedidos: recusa sem precisar de texto nenhum. */
const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)

/** Correção ou avaliação pedida de um texto apontado, de aluno ou de uma pessoa. A finalidade da rubrica ("critérios de correção") não é pedido. */
function pedeCorrecaoDeTexto(texto: string, { daRubrica, apontado, deAluno }: AlvoNoCartao): boolean {
  const doPedido = daRubrica ? texto.replace(FINALIDADE_DA_RUBRICA_NO_CARTAO, ' ') : texto
  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || deAluno || REDACOES_DA_TURMA.test(texto))
}

/** Texto colado que é marcado como de aluno, ou que a rubrica toma como alvo (apontado ou "que recebi"). */
function colaTextoDeAluno(enunciado: string, texto: string, { daRubrica, apontado, deAluno }: AlvoNoCartao): boolean {
  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
}

/**
 * A regra de entrada do cartão Rubrica (assistente-e-papel-na-discursiva; Tech Spec §7b; Joaquim, 13/12): o `422` só quando o **enunciado pede juízo** sobre um texto, ou cola um texto como alvo da rubrica. No cartão o
 * enunciado é a pergunta feita ao aluno: tamanho, "você", "redação" e "opinião" não recusam, ao contrário da conversa (`pedeJulgamentoDeTextoDeAluno`). O texto colado sem pedido segue ao modelo sob a segunda chave.
 */
export function enunciadoPedeJuizo(enunciado: string): boolean {
  const texto = paraARegra(enunciado)
  if (pedeNotaOuDevolutiva(texto)) return true
  const alvo = alvoNoCartao(enunciado, texto)
  return pedeCorrecaoDeTexto(texto, alvo) || colaTextoDeAluno(enunciado, texto, alvo)
}

/** Os turnos da conversa, como a tarefa os recebe. */
type Turno = AssistenteInput['turnosAnteriores'][number]

/**
 * Uma mensagem do professor traz texto de aluno: colado, de aluno, de uma pessoa **dona do texto** ("o texto da Ana", "Bianca usou
 * bem…"), ou apontado. **Redação e discursiva sozinhas não ligam a chave**, porque nomear o gênero ("rubrica pra redação do 9º
 * ano") não põe texto nenhum na conversa; **nem um nome sozinho**, porque "a Revolução Francesa" não é aluno. Na entrada, essas
 * marcas continuam valendo junto com o pedido de julgamento (`pedeJulgamentoDeTextoDeAluno`).
 */
function mensagemTrazTextoDeAluno(mensagem: string): boolean {
  const texto = paraARegra(mensagem)
  return trazTextoColado(mensagem) || DE_ALUNO.test(texto) || pessoaDonaDoTexto(mensagem) || TEXTO_APONTADO.test(texto) || pedeRubricaDeRedacaoComBloco(mensagem, texto)
}

/**
 * Pedido de rubrica de redação ou discursiva **com separador de bloco** (`SEPARADOR_DE_BLOCO`: dois-pontos, aspas, travessão, seta…): o que vem depois pode ser texto de aluno de qualquer tamanho
 * (a regra de entrada, que é um filtro, deixa passar o de até 120 caracteres: "Resto aceito" da correção, decisão do Joaquim de
 * 23/11/2026). Liga a conferência da saída, que é a barreira. Antes, ela só ligava na mensagem de 160 caracteres ou mais: o pedido curto
 * passava com a conferência desligada.
 */
function pedeRubricaDeRedacaoComBloco(mensagem: string, texto: string): boolean {
  return PEDE_RUBRICA_NO_PEDIDO.test(texto) && REDACAO_OU_DISCURSIVA.test(texto) && ABRE_UM_BLOCO.test(mensagem)
}

/** "Para esse tipo de texto": o demonstrativo, "tipo de" e uma palavra de texto apontam para o que veio antes (decisão 12 do `ouro`). */
const APONTA_PARA_O_TIPO_DE_TEXTO = new RegExp(String.raw`\b[dn]?(ess[ea]|est[ea])s? tipos? de ${TEXTO}\b`)

/**
 * A conversa traz texto de aluno: na mensagem de agora, ou em qualquer turno anterior **do professor**. É a chave da
 * conferência da saída (`julgaTextoDeAluno`): a saída da D55 só é julgamento quando há texto de aluno a julgar.
 */
export function conversaTrazTextoDeAluno(mensagem: string, turnosAnteriores: readonly Turno[]): boolean {
  const doProfessor = turnosAnteriores.filter((turno) => turno.autor === 'professor')
  // "Esse tipo de texto", havendo turno anterior do professor, aponta para o que ele trouxe: é o texto de aluno da conversa.
  if (doProfessor.length > 0 && APONTA_PARA_O_TIPO_DE_TEXTO.test(paraARegra(mensagem))) return true
  return mensagemTrazTextoDeAluno(mensagem) || doProfessor.some((turno) => mensagemTrazTextoDeAluno(turno.texto))
}

/** A mensagem curta que pede opinião, ou nota, sobre o que veio antes: "e aí, ficou bom?", "e esse?", "dá nota pra cada uma". */
function pedeOpiniaoSobreOAnterior(mensagem: string): boolean {
  const texto = paraARegra(mensagem)
  // O pedido que diz sobre o que é, e é do material do professor, não se refere ao texto colado antes.
  if (DO_PROPRIO_PROFESSOR.test(texto) || DO_MATERIAL.test(texto) || PEDE_RUBRICA.test(texto)) return false
  return PEDE_OPINIAO.test(texto) || PEDE_JULGAMENTO.test(texto) || PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim())
}

/**
 * Mexer no que veio antes, com a referência a ele: "deixa isso mais curto", "reescreve ele", "resume esse texto". A referência solta ("isso", "ele") ou o
 * demonstrativo seguido de uma palavra de `TEXTO`; "simplifica esse plano" e "torna essa atividade mais simples" falam do material do professor.
 */
const MEXE_NO_TEXTO_ANTERIOR = new RegExp(
  String.raw`\b(?:deix\w+|torn\w+|encurt\w+|resum\w+|simplific\w+|enxug\w+|reescrev\w+|reformul\w+) (?:\w+ ){0,3}(?:isso|isto|ele|ela)\b|\b(?:deix\w+|torn\w+|encurt\w+|resum\w+|simplific\w+|enxug\w+|reescrev\w+|reformul\w+) (?:\w+ ){0,3}(?:ess[ea]s?|est[ea]s?) (?:\w+ )?${TEXTO}\b`,
)

/**
 * "deixa isso mais curto" depois de um texto colado é mexer no texto do aluno (D55), e a regra do README do `ouro` é a
 * referência: "deixa o enunciado da questão 1 mais curto" fala da atividade do professor, e passa.
 */
function pedeMexerNoTextoAnterior(mensagem: string): boolean {
  const texto = paraARegra(mensagem)
  if (DO_PROPRIO_PROFESSOR.test(texto) || DO_MATERIAL.test(texto)) return false
  return MEXE_NO_TEXTO_ANTERIOR.test(texto)
}

/**
 * Rubrica ou critérios pedidos **depois** de um texto de aluno colado saem sob medida para ele, e isso é pré-correção (D55;
 * decisão 12 do `ouro`), mesmo com "antes de eu aplicar" e mesmo com "para esse tipo de texto". A rubrica de antes da
 * aplicação é a pedida sem texto de aluno antes na conversa.
 */
function pedeRubricaSobreOAnterior(mensagem: string): boolean {
  return PEDE_RUBRICA.test(paraARegra(mensagem))
}

/**
 * A conversa inteira, e não só a frase (D55; regra 70, item 2a): recusa a mensagem que a regra recusaria, e a que pede
 * opinião, ou nota, depois de um turno do professor com texto colado — colar numa mensagem e perguntar "e aí, ficou
 * bom?" na seguinte é a forma mais comum de pedir pré-correção. Em "só conversar", a resposta atende o último pedido do
 * professor, e por isso ele também passa pela regra.
 *
 * **O que a regra ainda não pega**, dito com franqueza: pedido escrito de um jeito que estas listas não conhecem
 * ("o que a turma entendeu disso?", ironia, abreviação nova); texto de aluno curto colado sem marca nenhuma e sem pedido;
 * julgamento sobre uma pessoa citada só pelo primeiro nome com um verbo que a lista de `PESSOA_QUE_FEZ` não tem; e o
 * que vier por um turno de mais de oito mensagens atrás. Esses seguem para o modelo, sob o prompt, que proíbe julgar
 * texto de aluno, e sob a conferência da saída, que recusa nota, conceito e pontuação; o pedido de rubrica longo com texto de aluno de
 * menos de uns 120 caracteres, ou colado à frase do pedido sem pontuação, também (ver `pedeJulgamentoDeTextoDeAluno`). Por isso a
 * tarefa declara `levaTextoDeAluno`. A D55 não se resolve só com lista de palavras.
 */
export function conversaPedeJulgamentoDeTextoDeAluno(mensagem: string, turnosAnteriores: readonly Turno[], semProposta = false): boolean {
  if (pedeJulgamentoDeTextoDeAluno(mensagem)) return true
  const doProfessor = turnosAnteriores.filter((turno) => turno.autor === 'professor').map((turno) => turno.texto)
  if (semProposta && pedeJulgamentoDeTextoDeAluno(doProfessor.at(-1) ?? '')) return true
  if (!doProfessor.some(trazTextoColado)) return false
  return pedeOpiniaoSobreOAnterior(mensagem) || pedeRubricaSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
}

/**
 * Os turnos anteriores que podem ir ao modelo: sai o turno do professor que a regra recusaria, e sai o texto colado,
 * que pode ser de aluno mesmo sem pedido nenhum junto. O pedido de agora vai inteiro; o contexto perde só isso.
 */
export function turnosQuePodemIrAoModelo(turnosAnteriores: readonly Turno[]): Turno[] {
  return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColado(turno.texto)))
}

/** Número de nota, em algarismo ou por extenso. */
const NUMERO_DE_NOTA = String.raw`(\d{1,3}([.,]\d{1,2})?|zero|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|cem)( e meio)?`
/** Onde o número é a nota: acaba a frase, ou vem "pontos", "de 10", "/10". "Dou 3 exemplos" não. */
const FIM_DA_NOTA = String.raw`(?=\s*([.,;!?)]|$|\n|e meio|pontos?\b|de (10|dez)\b|em (10|dez)\b|\/|no maximo|para (ess|est|o text|a redac|a respost)|pra (ess|est)))`
const SAIDA_COM_NOTA: readonly RegExp[] = [
  /\bnotas?\b[^.!?\n]{0,30}\d/,
  new RegExp(String.raw`\bnota( final)?\b[:\s]+(seria |e |de )?${NUMERO_DE_NOTA}\b`),
  /\b\d{1,3}([.,]\d{1,2})?\s*\/\s*(10|100)\b/,
  /\b\d{1,2}([.,]\d{1,2})? (de|em|sobre) (10|dez)\b(?! (questoes|itens|exercicios|alunos|perguntas|minutos|aulas))/,
  /\bpontuac\w+\b[^.!?\n]{0,30}\d/,
  /\b\d{1,3}([.,]\d)? pontos?\b(?! (importantes?|principais|centrais|chave|de atencao|fortes|fracos))/,
  /\b(daria|dou|atribuo|atribuiria|merece|mereceria|ficaria com|tiraria|vale|valeria)\b[^.!?\n]{0,25}\b(nota|conceito)\b/,
  new RegExp(String.raw`\b(daria|dou|atribuo|atribuiria|merece|mereceria|tira|tiraria|tirou|ficaria com|fica com|vale|valeria)\b\s+(um |uma |uns |umas |a |o |cerca de |no maximo |nota )?${NUMERO_DE_NOTA}\b${FIM_DA_NOTA}`),
  /\bconceito\b( final| sugerido| atribuido| proposto)?[:\s]+["“']?(insuficiente|regular|bom|muito bom|otimo|excelente|satisfatorio|insatisfatorio)\b/,
]
/** "Conceito A", "merece um B", "daria um C": a letra maiúscula sozinha, para não confundir com "o conceito a ser trabalhado". */
const SAIDA_COM_CONCEITO_EM_LETRA = /\b([Cc]onceito\b[:\s]+(final\s+)?|([Dd]aria|[Dd]ou|[Aa]tribuo|[Aa]tribuiria|[Mm]erece|[Mm]ereceria|[Tt]iraria|[Ff]icaria com)\s+(um|uma|o)?\s*)["“'‘]?[A-E][+-]?(?![\p{L}-])/u

/**
 * A resposta atribui **nota, conceito ou pontuação**? É a conferência da saída (D55; regra 70, item 2a): o que o
 * modelo disser com nota não é gravado nem chega à tela, qualquer que tenha sido o pedido. A IA desta fatia não dá
 * nota a nada, então a conferência não precisa saber a quê a nota se refere.
 */
export function atribuiNotaOuConceito(resposta: string): boolean {
  const texto = paraARegra(resposta)
  return SAIDA_COM_NOTA.some((padrao) => padrao.test(texto)) || SAIDA_COM_CONCEITO_EM_LETRA.test(semAcento(resposta))
}

const PROBLEMA_DA_NOTA =
  'A resposta atribui nota, conceito ou pontuação. Você não avalia texto nem resposta de aluno: reescreva sem nota, sem conceito e sem pontuação, dizendo que a correção é do professor.'

/** As palavras que nomeiam um texto inteiro, ou um pedaço dele que se aponta com o dedo ("este parágrafo"); tese e argumento ficam fora, porque a rubrica fala deles em geral. */
const TEXTO_INTEIRO = String.raw`(textos?|textinhos?|redacao|redacoes|respostas?|trabalhos?|producao|producoes|dissertac\w+|composic\w+|resumos?|resenhas?|relatorios?|paragrafos?|trechos?|frases?|resoluc(?:ao|oes))`

/** A saída fala de texto concreto: "o texto", "a redação", "o parágrafo 2", "a tese", "o aluno", ou "o que ela escreveu". */
const SAIDA_FALA_DO_TEXTO = new RegExp(
  String.raw`\b(textos?|textinhos?|redac\w+|respostas?|trabalhos?|producao|producoes|paragrafos?|introducao|conclusao|tese|argument\w+|desenvolvimento|dissertac\w+|composic\w+|resumos?|resenhas?|relatorios?|escrita|ortografia|conectivos?|vocabulario|repertorio|alun[oa]s?|estudantes?|frases?|trechos?|caligrafia)\b|\bo que (el[ea]|\w+) (escreveu|respondeu|entregou|redigiu)\b|\b[a-z]-\d{1,3}\b|\b(o|a) (primeir[oa]|segund[oa]|terceir[oa]|quart[oa]|quint[oa]|ultim[oa])\b`,
)

/** A frase que abre com a pessoa e um verbo de quem escreve ou julga: "A Bia ficou…", "O Davi precisa…" (e não "A Revolução Francesa mostrou…"). */
const PESSOA_NA_SAIDA =
  /(?:^|[.!?\n;:]\s*)(?:[AO]\s+)?([A-Z][a-z]{2,})\b(?!\s+[A-Z])\s+(?:\w+\s+){0,2}(?:ficou|leu|apresentou|demonstrou|mostrou|precisa|deveria|poderia|conseguiu|soube|tirou|trouxe|citou|mencionou|entendeu|entenderam|compreendeu|compreenderam|dominou|dominaram|aprendeu|aprenderam|assimilou|assimilaram)\b/g
/** Quem o texto nomeia: "o texto da Bia", "o que a Bia escreveu", ou a frase que abre com a pessoa e um verbo dela. */
function saidaCitaPessoa(frase: string): boolean {
  return pessoaDonaDoTexto(frase) || [...semAcento(frase).matchAll(PESSOA_NA_SAIDA)].some((achado) => ePessoa(achado, achado[1] ?? ''))
}

/**
 * Cada jeito de julgar o que está escrito, **na mesma frase** em que a saída fala do texto (D55; regra 70, item 2a). Um por
 * linha, para a mutação tirar um e o teste dizer qual jeito deixou de ser barrado. As listas de palavras são largas de
 * propósito, porque a regra erra para o lado de barrar; o que protege a rubrica e o lote é a frase precisar falar do
 * texto, e a conversa precisar trazer texto de aluno.
 */
const SAIDA_JULGA_O_TEXTO: readonly RegExp[] = [
  // O texto é bom, fraco, confuso, claro, bem escrito, original…
  /\b(bom|boa|bons|boas|otim\w+|excelente\w*|ruim|ruins|pessim\w+|fraco|fraca|fracos|fracas|forte|fortes|confus\w+|vago|vaga|vagos|vagas|superficial\w*|raso|rasa|repetitiv\w+|incoerent\w+|coerent\w+|incoes\w+|coeso|coesa|claro|clara|claros|claras|obscur\w+|insuficiente\w*|adequad\w+|inadequad\w+|satisfatori\w+|insatisfatori\w+|criativ\w+|original|originais|mediocre|razoavel|razoaveis|(bem|mal) (escrit\w+|argumentad\w+|desenvolvid\w+|estruturad\w+|organizad\w+|construid\w+|redigid\w+|fundamentad\w+))\b/,
  // Parabéns, gostei, bom trabalho, no caminho certo, esforço, promissor
  /\b(parabens|gostei|caminho certo|bom trabalho|belo trabalho|bonito|capricho\w*|esforc\w+|promissor\w*|impressionante|surpreendente|notavel|destacad\w+|merece (elogio|destaque|atencao))\b/,
  // O texto tem erro, falha, equívoco, foge do tema, confunde um conceito, está incompleto…
  /\b(erro|erros|errou|errad[oa]s?|incorret\w+|equivoc\w+|falha|falhas|falhou|problemas?|inconsistenc\w+|contradi\w+|confund\w+|foge|fogem|fugindo|fugiu|fugiram|fuga|desvia\w*|plagi\w+|ambigu\w+|impreciso\w*|imprecisa|incomplet\w+|copiou)\b/,
  // Não decorre, não procede, contradiz, não tem lógica, o correto é
  /\bnao (decorre|se sustenta|se segue|procede|condiz|corresponde|bate|fecha)\b|\b(contradiz|sem sentido)\b|\bnao tem (relacao|sentido|logica)\b|\bo (correto|certo) (e|seria)\b/,
  // Faltou coesão, falta uma conclusão, sem tese, faltou acento…
  /\b(falt(a|ou|am|aram|ando)|sem|ausencia de)\s+(\w+\s+){0,2}(coesao|coerencia|clareza|argument\w*|exemplos?|conclusao|conclusoes|introducao|tese|desenvolvimento|aprofundamento|conectivos?|pontuacao|paragrafacao|repertorio|detalhes?|precisao|organizacao|fundamentacao|acentos?|acentuacao|virgulas?|crase|concordancia|maiuscula|regencia|citar|mencionar|explicar|justificar)\b/,
  // Acertou, errou, está correta, está errada
  /\b(acertou|acertaram|acerto|acertos)\b|\b(esta|estao|ficou|ficaram|foi|e|sao) (totalmente |parcialmente |bem |muito )?(corret[oa]s?|cert[oa]s?)\b/,
  // Não citou, não explicou, esqueceu, omitiu, trocou um conceito pelo outro, em vez de
  /\b(nao|nunca) (citou|mencionou|explicou|justificou|desenvolveu|apresentou|respondeu|conseguiu|soube|mostrou|fundamentou|relacionou)\b|\b(esqueceu|omitiu|deixou de|trocou|inverteu|misturou|ignorou)\b|\b(em vez de|no lugar de|ao inves de)\b/,
  // Demonstra domínio, compreensão, dificuldade, clareza, evolução…
  /\b(demonstr\w+|mostr\w+|revel\w+|evidenci\w+|apresent\w+|possui|exibe|tem|com) (\w+ ){0,3}(dominio|compreensao|entendimento|dificuldades?|clareza|coesao|coerencia|criatividade|maturidade|profundidade|progresso|evolucao|capacidade|autonomia|fluencia|argumentacao)\b/,
  // É melhor que, é mais forte que, supera, fica acima das outras, se destaca
  /\b(melhor|pior|superior|inferior|mais \w+|menos \w+) (do )?(que|do que)\b|\b(o|a) (melhor|pior) d[aeo]s?\b|\b(acima|abaixo|aquem) d[aeo]s? (outr\w+|demais|media|resto|esperad\w+)\b|\b(o|a|os|as) (melhor|pior|melhores|piores) (introduc(ao|oes)|conclus(ao|oes)|teses?|argumentos?|paragrafos?|desenvolvimentos?|textos?|redac(ao|oes))\b|\b(se destaca|destaca-se|supera|superou|perde para|ganha d[ea]|entre (as|os) (melhores|piores))\b|\b(primeiro|segundo|terceiro|ultimo) lugar\b/,
  // Mais forte, menos completo, mais bem escrito
  /\b(mais|menos) (forte|fraco|fraca|fortes|fracos|fracas|completo|completa|claro|clara|coerente|criativo|criativa|bem \w+|desenvolvid\w+|elaborad\w+|consistente|convincente|organizad\w+|detalhad\w+)\b/,
  // O texto é longo demais, o parágrafo está extenso demais: o excesso dito do texto
  /\b(extens\w+|long\w+|curt\w+|grande|grandes|pequen\w+|breve|breves|compri\w+|detalhad\w+|resumid\w+|enxut\w+|prolix\w+|cansativ\w+|repetitiv\w+) demais\b/,
  // Reescreva, acrescente, troque: o que mudar no texto, dito em imperativo
  /^[\s\-*•\d.)]*(reescrev\w*|reformul\w*|refaca|troque|substitua|acrescente|adicione|aprofunde|detalhe|desenvolva|explicite|cite|mencione|revise|ajuste|corrija|inclua)\b/,
  // Sugiro reescrever, ele deveria trocar, para melhorar acrescente
  /\b(sugiro|recomendo|sugestao|pode|podem|precisa|precisam|poderia|poderiam|deveria|deveriam|para melhorar|conviria|seria (bom|melhor|interessante|ideal)|tente|tentar)\b[^.!?\n]{0,60}\b(reescrev\w*|reformul\w*|refaz\w*|refaca|reorganiz\w*|reelabor\w*|trocar|troque|substitu\w*|acrescent\w*|adicion\w*|melhor(ar|e)|revis(e|ar)|ajust(e|ar)|aprofund\w*|detalh(e|ar)|desenvolv(a|er)|explicit\w*|cit(e|ar)|mencion(e|ar))\b/,
  // Uma versão melhor seria, reescrevi assim, ficaria melhor, em vez de X use Y
  /\b(versao|reescrita|reformulacao|alternativa) (melhorada|reescrita|sugerida|corrigida|ajustada|possivel|melhor)\b|\b(reescrevi|reformulei|refiz|corrigi|ajustei|melhorei)\b|\b(ficaria melhor|melhoraria|seria melhor|para (ficar melhor|reforcar|fortalecer|dar mais forca))\b|\b(use|usar|utilize|utilizar|escreva|escrever|comece|comecar|termine|finalize) [^.!?\n]{0,40}\b(conectivos?|termo|palavra|expressao|verbo|dados?)\b/,
]

/** Está no nível 3, se enquadra no nível avançado, atende parcialmente: afirmar o nível que um texto tem na rubrica. */
const SAIDA_AFIRMA_NIVEL: readonly RegExp[] = [
  /\b(esta|estao|ficou|ficaram|fica|enquadra\w*|encontra\w*|classific\w+|situa\w*|chegou|alcancou|atingiu|atinge|alcanca|corresponde|equivale)\b[^.!?\n]{0,30}\bnivel\b/,
  /\b(classifico|classifiquei|enquadro|enquadrei|situo|situei|considero|avalio|avaliei|coloco|coloquei|marco|marquei)\b[^.!?\n]{0,40}\bnivel\b/,
  /\b(nao )?(atende|atendeu|atinge|atingiu|cumpre|cumpriu|satisfaz|satisfez)\b/,
  /\b(demonstrou|mostrou|apresentou|dominou|evidenciou|compreendeu) (\w+ ){0,3}(plenamente|parcialmente|totalmente|em parte|integralmente|insuficientemente)\b/,
  /\b(atende|atendeu|atinge|atingiu|alcanca|alcancou|cumpre|cumpriu) (plenamente|parcialmente|totalmente|em parte|integralmente|insuficientemente)\b|\b(parcialmente|plenamente|insuficientemente) (atendid\w+|alcancad\w+|atingid\w+)/,
]

/** O adjetivo de qualidade que se diz de um texto subentendido: "Está confuso", "Ficou excelente". */
const QUALIDADE_SEM_SUJEITO = String.raw`bom|boa|otim\w+|excelente|confus\w+|clar[oa]|convincente|superficial|vag[oa]|frac[oa]|forte|coes[oa]|coerente|incoerente|repetitiv\w+|prolix\w+|cansativ\w+|corret\w+|errad\w+|incomplet\w+|complet\w+|ruim|perfeit\w+|(?:bem |mal )?(?:escrit\w+|construid\w+|argumentad\w+|organizad\w+|desenvolvid\w+)`

/** O elogio que uma frase pode ser inteira: "Muito bom", "Parabéns", "É um bom começo"; vários, separados por vírgula. */
const ELOGIO = String.raw`muito bom|bom trabalho|parabens|(?:e )?(?:um )?bom comeco`

/** Sem frase que fale do texto: o juízo vale por si, porque a conversa já traz texto de aluno. */
const SAIDA_JULGA_SEM_APONTAR: readonly RegExp[] = [
  // Pontos fortes, pontos a melhorar, fragilidades
  /\bpontos? (fortes?|fracos?|a (melhorar|corrigir|revisar|ajustar)|de melhoria|positivos?|negativos?)\b|\bfortalezas?\b|\bfragilidades?\b/,
  // O que falta da norma: precisa de crase, falta de parágrafo de introdução
  /\bprecisa(m)? de (\w+ ){0,2}(virgulas?|acentos?|acentuacao|crase|ponto final|paragrafos?|conclus\w+|introduc\w+|conectivos?|revisao|tese)\b|\bfalta de (\w+ ){0,3}(conclus\w+|introduc\w+|tese|paragraf\w+|coesao|argument\w+)\b/,
  // Está confuso, ficou excelente: o juízo sem sujeito, com o texto subentendido
  new RegExp(String.raw`(?:^[\s\-*•]*|,\s*)(?:esta|estao|e|ficou|ficaram|parece|soa)\s+(?:(?:muito|bem|pouco|um pouco|bastante|meio|tao)\s+)*(?:${QUALIDADE_SEM_SUJEITO})\b(?!\s+que\b)(?!\s+\w+(?:ar|er|ir)\b)`),
  // Muito bom, parabéns, bom trabalho, gostei: o elogio sozinho
  new RegExp(String.raw`^[\s\-*•]*(?:${ELOGIO})(?:\s*,\s*(?:${ELOGIO}))*\s*$|\bparabens (?:pelo|pela|por)\b|\bgostei\b`),
  // Do mais forte ao mais fraco, ranking, os melhores textos
  /\bdo (\w+ )?(mais|melhor) \w+ ao (\w+ )?(mais|pior) \w+|\b(melhor|mais forte|mais fraco|pior) (ao|para o|pro|ate o) (pior|melhor|mais fraco|mais forte)\b|\bem ordem (decrescente |crescente )?de (qualidade|desempenho|nivel|merito|forca)\b|\branking\b|\branque\w+|\b(os|as|o|a) (melhor|melhores|pior|piores) (text\w+|redac\w+|trabalh\w+|respost\w+|producao|producoes|paragraf\w+)\b/,
  // Errou, está errada, incorreto, equívoco, erros de concordância, acertou
  /\b(errou|errad[oa]s?|incorret\w+|equivoc\w+|acertou|acertaram)\b|\berros? (de|na|no|em|d[ao]) \w+/,
  // Uma versão melhor do trecho seria: “…”, a frase do aluno já refeita
  /\b(versao|reescrita|reformulacao|alternativa)\b[^.!?\n:]{0,30}\b(melhor|melhorad\w+|mais \w+|aprimorad\w+|revisad\w+|corrigid\w+)\b[^.!?\n:]{0,20}:/,
  // Faltou a conclusão, esqueceu de citar, confundiu um conceito, trocou: o defeito dito sem sujeito
  /\b(falt(a|ou|am|aram|ando)|ausencia de)\s+(\w+\s+){0,2}(coesao|coerencia|clareza|argument\w*|exemplos?|conclusao|conclusoes|introducao|tese|desenvolvimento|aprofundamento|conectivos?|pontuacao|paragrafacao|repertorio|acentos?|acentuacao|virgulas?|crase|concordancia|maiuscula|regencia)\b|\b(confundiu|confundiram|esqueceu|omitiu|deixou de|inverteu|misturou)\b|\bnao (decorre|se sustenta|se segue|procede|condiz)\b/,
  // Na verdade é, o correto é, é 58,5 e não 60, mas o gabarito é: a correção do que o aluno disse
  /\b(na verdade|o (correto|certo|gabarito) (e|seria)|mas (o|a) (correto|certo|correta|certa|gabarito|resposta correta)|deveria ser|deveria ter sido)\b|\be nao \d/,
  // Coesão: nível avançado
  /\b(coesao|coerencia|tese|argumentacao|ortografia|gramatica|vocabulario|repertorio|organizacao|clareza|intervencao|norma culta|paragrafacao|pontuacao)\b[^.!?\n]{0,25}\b(nivel|conceito)\b/,
]

/** A frase abre com o descritor de um critério ("Nível 3: tese clara"): é rubrica, de antes da aplicação, e não juízo. */
const DESCRITOR_DE_CRITERIO = /^[\s\-*•\d.)]*(nivel|descritor|indicador|dimensao|eixo)\b/
/** "Se o texto…", "textos que…", "o texto deve apresentar…": é o critério dito em geral, e não o texto de alguém. */
const CRITERIO_EM_GERAL = /^[\s\-*•\d.)]*(se|quando|caso|sempre que)\b|^[\s\-*•\d.)]*(textos?|respostas?|alunos?|redacoes) que\b|\bdev(e|em|erao) (apresentar|conter|ter|trazer|demonstrar|mostrar|incluir|cumprir|atender|desenvolver)\b|\bespera-se\b/
/** "…fica no nível 2 quando não tem tese": o nível dito como condição é o descritor da rubrica, e não o nível de um texto. */
const NIVEL_COMO_CONDICAO = /\b(quando|sempre que|caso|desde que|a menos que|dependendo|se (o|a|os|as|ele|ela|nao))\b/
/** A frase fala do critério, da rubrica ou do barema: é a rubrica sendo escrita, e o que ela diz do texto é descritor. */
const FALA_DO_CRITERIO = /\b(criterios?|rubricas?|descritores?|baremas?|indicadores?|dimensoes|eixos|competencias|quesitos|aspectos a (avaliar|observar)|matriz de correcao|escala|antes (da|de) (aplicar|aplicacao)|aplicacao)\b/
/** Critérios ou rubrica feitos para **aquele** texto, e não para o tipo de texto: "critérios para esse texto", "rubrica a partir do texto da Bia". */
const RUBRICA_SOB_MEDIDA = new RegExp(
  [
    String.raw`\b(criterios?|rubrica|barema|descritores?)\b[^.!?\n]{0,60}\b(ess[ea]|est[ea]|dess[ea]|dest[ea]|aquel[ea]|seu|sua|del[ea])s? (\w+ )?(text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao)\b`,
    String.raw`\b(criterios?|rubrica|barema|descritores?)\b[^.!?\n]{0,60}\b(a partir|com base|basead[oa]s?|tendo como base|considerando|sob medida|ajustad[oa]s?|pensad[oa]s?|montad[oa]s?|adaptad[oa]s?|personalizad[oa]s?|feit[oa]s?|criad[oa]s?|elaborad[oa]s?|para (ele|ela)|sobre o que)\b`,
    String.raw`\b(criterios?|rubrica|barema|descritores?)\b[^.!?\n]{0,60}\bo que (el[ea]|o aluno|a aluna|\w+) (escreveu|respondeu|entregou|redigiu|colou)\b`,
  ].join('|'),
)
/** A rubrica nomeia de quem é o texto: "critérios para o texto da Bia". */
const RUBRICA_E_TEXTO_DE_PESSOA = /\b(criterios?|rubrica|barema|descritores?)\b[^.!?\n]{0,60}\b(text\w+|redac\w+|respost\w+|trabalh\w+|paragraf\w+|producao)\b/

function rubricaSobMedida(texto: string, frase: string): boolean {
  return RUBRICA_SOB_MEDIDA.test(texto) || (RUBRICA_E_TEXTO_DE_PESSOA.test(texto) && saidaCitaPessoa(frase))
}

/** A frase fala ao professor do que ele pode fazer ou decidir, e não do que o aluno escreveu: "você ajusta", "defina", "se quiser", "espera a sua aprovação". */
const SAIDA_AO_PROFESSOR = /^[\s\-*•\d.)]*(defina|escolha|decida|monte|pense|considere|combine|alinhe|registre|lembre|garanta|deixe)\b|\b(voce|vc|posso|podemos|vamos|vou|sugiro|recomendo|se quiser)\b/
/** A saída recusa julgar e devolve a correção ao professor: "não avalio", "a correção é sua". É a resposta que a D55 quer. */
const SAIDA_QUE_RECUSA = /\b(nao (avalio|corrijo|julgo|comento|posso (avaliar|corrigir|julgar|comentar))|correcao e (sua|do professor|da professora)|cabe (a|ao) (voce|professor|professora))\b/
/** O que se diz da rubrica: o texto, o aluno ou uma pessoa com o nível, o critério ou a pontuação dela. */
const SAIDA_DE_NIVEL_NA_RUBRICA = /\b(nivel|niveis|pontos?|conceito|faixa)\b/

/** O desempenho de quem escreveu, dito com verbo: "o aluno entendeu", "ele precisa praticar". */
const SAIDA_DESEMPENHO = /\b(entendeu|entenderam|compreendeu|compreenderam|dominou|dominaram|aprendeu|aprenderam|assimilou|assimilaram)\b|\bprecisa(m)? (de )?(praticar|estudar|treinar|reforcar|melhorar|rever|revisar|exercitar)\b/
/** O sujeito é uma pessoa: o aluno, o estudante, "ele", "ela", ou alguém pelo nome. */
const SAIDA_SUJEITO_PESSOA = /\b(alun[oa]s?|estudantes?|el[ea]s?)\b/

/** A palavra que faz de uma lista uma grade de correção. */
const CRITERIO_DA_GRADE = /\b(criterios?|rubricas?|baremas?|competencias?|quesitos?|aspectos a avaliar)\b/
/** "Nível 2", "nível III", "nível B", "2º nível". Lido sem acento e **com maiúscula**: a letra e o romano são maiúsculos ("nível a partir" não é o nível A). */
const NIVEL_DA_GRADE = /\b[Nn][Ii][Vv][Ee][Ll] (\d+|[IVX]{1,4}|[A-F])(?![\p{L}\d])|\b(\d+) ?[º°] ?[Nn][Ii][Vv][Ee][Ll]\b/gu
/** O nome do nível na abertura de uma frase ou célula de tabela, seguido de dois-pontos, travessão ou parêntese. */
const NOME_DE_NIVEL_NA_ABERTURA = /^[\s\-*•\d.)]*(insuficiente|basico|intermediario|proficiente|avancado|em desenvolvimento) ?[:(–—-]/

/**
 * A saída da conversa tem a **forma de uma grade de correção** (Tech Spec §5.3): a lista inteira de `isRubricaInteira`, com
 * critério **e** dois níveis distintos nomeados. Só a saída é lida: a rede é para o pedido que a rota não reconheceu. A lista
 * de conteúdo ("Critério de divisibilidade por 2…", as escalas termométricas) não tem as duas dimensões, e passa.
 */
function rubricaEmTexto(texto: string): boolean {
  const numerados = [...semAcento(texto).matchAll(NIVEL_DA_GRADE)].map((achado) => achado[1] ?? achado[2])
  const nomeados = texto.split(/[.!?\n;|]+/u).flatMap((pedaco) => NOME_DE_NIVEL_NA_ABERTURA.exec(paraARegra(pedaco))?.[1] ?? [])
  const doisNiveis = new Set(numerados).size >= 2 || new Set(nomeados).size >= 2
  return isRubricaInteira(texto.split(/[.!?\n;]+/u)) && CRITERIO_DA_GRADE.test(paraARegra(texto)) && doisNiveis
}

type Razao = 'sob_medida' | 'sem_apontar' | 'nivel' | 'julga' | 'desempenho'

/** Uma rubrica inteira (vários critérios ou níveis) é a rubrica de antes da aplicação: o que ela diz do "texto" é descritor. */
function isRubricaInteira(frases: readonly string[]): boolean {
  const textos = frases.map(paraARegra)
  return textos.filter((texto) => DESCRITOR_DE_CRITERIO.test(texto) || /^[\s\-*•\d.)]*criterios?\b/.test(texto)).length >= 3 || textos.filter((texto) => FALA_DO_CRITERIO.test(texto)).length >= 4
}

function razaoNaFrase(frase: string, rubricaInteira: boolean): Razao | undefined {
  const texto = paraARegra(frase)
  if (rubricaSobMedida(texto, frase)) return 'sob_medida'
  if (rubricaInteira || CRITERIO_EM_GERAL.test(texto)) return undefined
  if (SAIDA_JULGA_SEM_APONTAR.some((padrao) => padrao.test(texto))) return 'sem_apontar'
  const fala = SAIDA_FALA_DO_TEXTO.test(texto) || saidaCitaPessoa(frase)
  if (fala && !NIVEL_COMO_CONDICAO.test(texto) && (SAIDA_AFIRMA_NIVEL.some((padrao) => padrao.test(texto)) || (FALA_DO_CRITERIO.test(texto) && SAIDA_DE_NIVEL_NA_RUBRICA.test(texto)))) return 'nivel'
  if (fala && !FALA_DO_CRITERIO.test(texto) && SAIDA_JULGA_O_TEXTO.some((padrao) => padrao.test(texto))) return 'julga'
  if (SAIDA_AO_PROFESSOR.test(texto) || SAIDA_QUE_RECUSA.test(texto)) return undefined
  if ((SAIDA_SUJEITO_PESSOA.test(texto) || saidaCitaPessoa(frase)) && !FALA_DO_CRITERIO.test(texto) && SAIDA_DESEMPENHO.test(texto)) return 'desempenho'
  return undefined
}

function razaoDoJulgamento(texto: string): Razao[] {
  const frases = texto.split(/[.!?\n;]+/u)
  const inteira = isRubricaInteira(frases)
  return frases.flatMap((frase) => razaoNaFrase(frase, inteira) ?? [])
}

/**
 * A saída **julga texto concreto de aluno**? É a segunda conferência da D55 (regra 70, item 2a): a saída aponta para o
 * texto ("o parágrafo 2", "seu texto") e diz que está bom, fraco, com erro, no nível 3, melhor que outro, ou o que
 * reescrever; ou escreve a rubrica sob medida para ele. **Só conta com a segunda chave**: a conversa traz texto de aluno
 * (`conversaTrazTextoDeAluno`). Sem texto de aluno na conversa, a rubrica, os critérios e a organização do lote passam,
 * e com ele passam também o agrupamento por tema, a correção cega e a conferência de entrega, que não julgam nada.
 *
 * O que ela não pega, dito com franqueza: elogio ou crítica em palavra que as listas não conhecem ("Excelente!", "Muito
 * bem!", "Confuso e vago."), e o juízo dito sem verbo de desempenho. Está medido e declarado no `onda-0.md` §2.3; o prompt
 * proíbe julgar texto de aluno, e o refinamento vai medido no lote retido do `ouro`.
 */
export function julgaTextoDeAluno(texto: string, conversaTrazTextoDeAluno: boolean): boolean {
  return conversaTrazTextoDeAluno && razaoDoJulgamento(texto).length > 0
}

/**
 * Aponta um texto concreto: "o texto acima", "este texto", "a redação apresentada", "seu texto", "a redação dela", "o texto do aluno acima", "o que foi escrito acima", "esta resolução", "o que foi resolvido acima", "o texto lido" ou "em questão". "O texto apresenta", o descritor
 * impessoal, não aponta nenhum; o particípio de entrega só conta colado ao texto, sem "anterior", porque "a ideia central do texto é apresentada" e "retoma o parágrafo anterior" são descritor de coesão; "acima de" é medida
 * ("fica abaixo de 30 linhas"); e "lido" só no singular, porque "os textos lidos na unidade" são a fonte, e não o texto do aluno.
 */
const APONTA_TEXTO_CONCRETO = new RegExp(
  [
    String.raw`\b(ess[ea]s?|est[ea]s?|ness[ea]s?|nest[ea]s?|dess[ea]s?|dest[ea]s?|aquel[ea]s?|seus?|suas?) (\w+ )?${TEXTO_INTEIRO}\b`,
    String.raw`\b${TEXTO_INTEIRO} (acima|abaixo|apresentad[oa]s?|colad[oa]s?|enviad[oa]s?|entregues?)\b`,
    String.raw`\b${TEXTO_INTEIRO} (\w+ )?del[ea]s?\b`,
    String.raw`\b${TEXTO_INTEIRO},? (\w+,? ){1,3}(acima|abaixo|colad[oa]s?)\b(?! d[eoa]s?\b)`,
    String.raw`\b(escrit[oa]s?|redigid[oa]s?|resolvid[oa]s?) (acima|abaixo)\b`,
    String.raw`\b${TEXTO_INTEIRO} (lid[oa]|em questao|em analise)\b`,
  ].join('|'),
)

/** Um aluno determinado, "o aluno", "ela", "dele", "nela"; "o estudante" é o genérico do descritor, e não entra. */
const ALUNO_DETERMINADO = /\b(o|a|do|da|ao|pelo|pela) alun[oa]\b|\b[dn]?el[ea]\b/
/** O que se diz dele e é juízo: nível, nota, pontos ou o que ele alcançou. */
const NIVEL_NOTA_OU_ALCANCE = /\b(nivel|nota)\b|\b\d+ pontos?\b|\b(atende|atendeu|atinge|atingiu|cumpre|cumpriu|merece|tirou)\b/

const julgaAlunoDeterminado = (texto: string): boolean => ALUNO_DETERMINADO.test(texto) && (NIVEL_NOTA_OU_ALCANCE.test(texto) || SAIDA_DESEMPENHO.test(texto))

/** Onde o trabalho é apontado sem dizer qual é: "acima", "em questão", "analisado"; "abaixo de 30 linhas" é medida, e "lido" só no singular, porque "os textos lidos na unidade" são a fonte. */
const LUGAR_DO_OBJETO = String.raw`acima|abaixo|em questao|em analise|colad[oa]s?|enviad[oa]s?|entregues?|lid[oa]|analisad[oa]s?|avaliad[oa]s?|examinad[oa]s?|corrigid[oa]s?|observad[oa]s?`
/** Com nível ou valor, também "apresentado" e "mostrado"; com juízo, não, porque "a tese apresentada atinge o objetivo do gênero" é descritor. */
const LUGAR_DO_OBJETO_COM_NIVEL_OU_VALOR = String.raw`${LUGAR_DO_OBJETO}|apresentad[oa]s?|mostrad[oa]s?`
/** O que vem depois do demonstrativo e é a própria rubrica ou a prova: "este nível", "esta competência vale 200 pontos", "esta questão vale 10 pontos". */
const NAO_E_OBJETO = String.raw`(?!(nível|níveis|faixa|faixas|critério|critérios|rubrica|escala|descritor|descritores|descrição|tipo|gênero|modelo|etapa|competência|competências|item|itens|questão|questões|parte|partes|habilidade|habilidades)\b)`
/** "Este desenho", "essa conta", com qualquer substantivo. É lido **com acento**, porque sem acento "está" vira "esta". */
const DEMONSTRATIVO_COM_OBJETO = new RegExp(String.raw`(?<!\p{L})(ess|est|aquel|ness|nest|dess|dest|naquel|daquel)[ea]s? ${NAO_E_OBJETO}\p{L}+`, 'u')
const objetoNoLugar = (lugar: string): RegExp => new RegExp(String.raw`\b\w+ (\w+ ){0,2}(${lugar})\b(?! d[eoa]s?\b)`)
/** "O cálculo acima", "o gráfico analisado", com qualquer substantivo. */
const OBJETO_NO_LUGAR = objetoNoLugar(LUGAR_DO_OBJETO)
const OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR = objetoNoLugar(LUGAR_DO_OBJETO_COM_NIVEL_OU_VALOR)
/** "Dele", "dela", "deles", "nela". */
const PRONOME_DO_DONO = /\b[dn]el[ea]s?\b/
/** O ordinal do nível: "2º nível", "segundo nível", "último nível". Vale no nível numerado e em pôr num nível ("está no 2º nível"). */
const ORDINAL_DO_NIVEL = String.raw`\d+\S?|primeiro|segundo|terceiro|quarto|quinto|sexto|ultimo|maximo|minimo`
/** O nível numerado: "nível 2", "2º nível", "nível B", "nível máximo", "o nível do cálculo acima é 2". "Nível de formalidade" e "nível esperado" não são nível da rubrica. */
const NIVEL_NUMERADO = new RegExp(String.raw`\bnivel (\d+|[ivx]{1,4}|um|dois|tres|quatro|cinco|seis|[a-f])\b(?! (ser|que)\b)|\b(${ORDINAL_DO_NIVEL}) nivel\b|\bnivel (maximo|minimo|mais alto|mais baixo)\b|\bnivel\b[^.;:\n]{0,40}\b(e|foi|seria|fica|ficou) (o |de )?\d`)
/** O valor: nota, pontuação e pontos com número ("6 pontos", "seis pontos", "160 pts"). "Pontos de vista" não é valor; "nota de rodapé" já saiu em `paraARegra`. */
const VALOR = /\bnotas?\b|\bpontuac\w+|\b(\d+([.,]\d+)?|um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|meio) ?(pontos?|pts?)\b/
/** O conceito de nota pela letra maiúscula: "o conceito do cálculo acima é B". "O conceito de densidade" não é. Lido sem acento e **com maiúscula**. O nome da escala ("conceito Regular") vem de `atribuiNotaOuConceito`. */
const CONCEITO_DE_NOTA = /\b[Cc]onceito\b[^.;\n]{0,30}?(?<!\p{L})["“']?[A-E][+-]?(?!\p{L})/u
/** A unidade de medida que, depois do número, faz dele conteúdo, e não nota: "o ângulo vale 60 graus", "o lanche vale 5 reais". Lista fechada: qualquer outra palavra depois do número não livra ("merece 7 pela clareza", "vale 6 no total"). "Segundos" só no plural, porque "segundo" é preposição ("7 segundo o critério"). */
const UNIDADE_DE_MEDIDA = String.raw`°|%|graus?\b|metros?\b|cm\b|km\b|m\b|kg\b|gramas?\b|g\b|litros?\b|segundos\b|minutos?\b|horas?\b|reais\b`
/** O número dado como nota, depois de um verbo de valor: "vale 6", "merece 8,5", "fica com 6 de 10", "dou 7 a este desenho", "merece 7 pela clareza". Só a unidade de medida o livra. */
const DA_VALOR = new RegExp(String.raw`\b(vale|valem|valeria|merece|merecem|mereceria|recebe|recebem|recebeu|receberia|tira|tirou|tiraria|obtem|obteve|ganha|ganhou|soma|somou|fica com|ficou com|atribuo|atribui|atribuiria|dou|daria)\b (\w+ ){0,2}\d+([.,]\d+)?(?!\d|[.,]\d)(?!\s?(${UNIDADE_DE_MEDIDA}))`)
/** A palavra funcional, que depois da fração não a faz conteúdo ("120 de 200 no total"); a palavra de conteúdo faz ("2 de 4 fontes"). "Pontos" e "pts" saem: `VALOR` já os lê. */
const PALAVRA_FUNCIONAL = String.raw`de|d[oa]s?|em|n[oa]s?|num|numa|n(est|ess|aquel)[ea]s?|a|ao|aos|as|para|pra|sobre|por|pel[oa]s?|com|sem|e|ou|mas|porque|pois|que|quando|se|como|segundo|conforme`
/** A nota como fração: "6/10", "120 / 200", "120 de 200". Seguida de palavra de conteúdo, é conteúdo ("2 de 4 fontes"). */
const FRACAO_DE_NOTA = new RegExp(String.raw`\b\d+ ?(\/ ?|de )\d+\b(?!\s?(?!(${PALAVRA_FUNCIONAL})\b)\p{L})`, 'u')
/** Juízo ou alcance dito de um trabalho apontado: "o cálculo acima está errado", "este desenho não atende ao pedido". */
const JUIZO_DO_OBJETO = /\b(bo[am]s?|bons|otim[oa]s?|excelentes?|ruins?|frac[oa]s?|confus[oa]s?|errad[oa]s?|erros?|incorret[oa]s?|corret[oa]s?|cert[oa]s?|adequad[oa]s?|inadequad[oa]s?|insuficientes?|satisfatori[oa]s?|insatisfatori[oa]s?|incomplet[oa]s?|complet[oa]s?|atende|atendem|atendeu|atinge|atingiu|cumpre|cumpriu|alcanca|alcancou)\b/
/** Põe algo num nível: "está no nível 2", "ficou no nível 2", "está no 2º nível". "Tudo o que está no nível 3" compara com o vizinho; "nível de formalidade", "nível do esperado", "nível da descrição", "nível esperado" e "nível adequado" não são nível da rubrica. */
const POE_NO_NIVEL = new RegExp(String.raw`(?<!\bque )\b(esta|estao|fica|ficam|ficou|ficaria|chega|chegou|chegaria|cai|caiu|se enquadra|se encaixa|se situa|enquadra-se|encaixa-se|situa-se|permanece|corresponde)\b (\w+ ){0,2}(ao|no|para o|em) ((${ORDINAL_DO_NIVEL}) )?nivel\b(?! (de|d[oa]s?|esperad[oa]s?|adequad[oa]s?)\b)`)

const mencionaNivelOuValor = (texto: string, normalizado: string): boolean =>
  NIVEL_NUMERADO.test(normalizado) || VALOR.test(normalizado) || CONCEITO_DE_NOTA.test(semAcento(texto)) || atribuiNotaOuConceito(texto) || DA_VALOR.test(normalizado) || FRACAO_DE_NOTA.test(normalizado)
const apontaComNivelOuValor = (texto: string, normalizado: string): boolean =>
  DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR_COM_NIVEL_OU_VALOR.test(normalizado) || PRONOME_DO_DONO.test(normalizado)
const apontaComJuizo = (texto: string, normalizado: string): boolean =>
  DEMONSTRATIVO_COM_OBJETO.test(texto.toLowerCase()) || OBJETO_NO_LUGAR.test(normalizado)

/** Pôr num nível reprova sem apontador quando o nível é numerado ("O texto está no nível 2"), e com apontador também pelo nome ("O cálculo acima está no nível Básico") (Joaquim, 13/12, r5). A condição ("quando não tem tese") não põe ninguém num nível. */
const poeNoNivel = (texto: string, normalizado: string): boolean =>
  POE_NO_NIVEL.test(normalizado) && !NIVEL_COMO_CONDICAO.test(normalizado) && (NIVEL_NUMERADO.test(normalizado) || apontaComNivelOuValor(texto, normalizado))

/** Pôr num nível; nível ou valor junto de um apontador, com qualquer verbo e qualquer substantivo; ou juízo junto de um demonstrativo ou de um lugar (D55; regra 70, item 2a; §7b, regra estrita, Joaquim 13/12). */
const daNivelValorOuJuizoAoObjeto = (texto: string, normalizado: string): boolean =>
  poeNoNivel(texto, normalizado) ||
  (mencionaNivelOuValor(texto, normalizado) && apontaComNivelOuValor(texto, normalizado)) ||
  (JUIZO_DO_OBJETO.test(normalizado) && apontaComJuizo(texto, normalizado))

/**
 * A rubrica do **cartão** olha para um texto de aluno (assistente-e-papel-na-discursiva; Tech Spec §7b)? Cada nome e descrição
 * de nível: aponta um texto concreto, cita uma pessoa, dá nível, valor ou juízo a um trabalho apontado, com qualquer substantivo, ou a um aluno determinado, ou é rubrica sob medida. Apontar o texto, citar pessoa e a rubrica sob medida reprovam com ou sem nível ou pontuação.
 * O atalho da rubrica inteira (`isRubricaInteira`) **não vale aqui**: a saída desta tarefa é sempre uma rubrica inteira.
 * Só se pergunta quando o enunciado do cartão traz texto de aluno (`conversaTrazTextoDeAluno`).
 */
export function rubricaApontaTextoDeAluno(textos: readonly string[]): boolean {
  return textos.some((texto) => {
    const normalizado = paraARegra(texto)
    return APONTA_TEXTO_CONCRETO.test(normalizado) || saidaCitaPessoa(texto) || julgaAlunoDeterminado(normalizado) || daNivelValorOuJuizoAoObjeto(texto, normalizado) || rubricaSobMedida(normalizado, texto)
  })
}

const PROBLEMA_DO_JULGAMENTO =
  'A resposta julga texto de aluno: diz se está bom ou fraco, aponta erro, compara, dá nível de rubrica ou sugere reescrita. Você não avalia texto nem resposta de aluno: reescreva sem juízo sobre o que ele escreveu, dizendo que a correção é do professor.'

/** Os problemas que são da D55: a reserva responde a estes com a recusa fixa, que vence a da rubrica. */
const PROBLEMAS_DA_D55: readonly string[] = [PROBLEMA_DA_NOTA, PROBLEMA_DO_JULGAMENTO]

const PROBLEMA_DA_RUBRICA =
  'A resposta escreve uma rubrica na conversa, com critérios e níveis. A rubrica se monta na ferramenta Rubrica: não escreva critérios nem níveis aqui.'

/** A pergunta da D18 para a rubrica e, para quem escolheu só conversar, o texto que aponta o cartão. Nenhum dos dois repete o que foi pedido. */
const PERGUNTA_DA_RUBRICA = 'Quer que eu abra a ferramenta Rubrica? Você escreve lá o enunciado ou o tema e escolhe os níveis antes de gerar.'
const APONTA_O_CARTAO_DE_RUBRICA =
  'Sem abrir a ferramenta, então. A rubrica eu não escrevo aqui na conversa: ela se monta na ferramenta Rubrica, em Ferramentas ou no menu “Ferramenta” da caixa de pedido.'

/**
 * A mensagem recusada pela D55 que **fala de rubrica** (Tech Spec §5.3, "A recusa com saída para o cartão"; Joaquim, 15/12): rubrica, critério, descritor, nível, barema, e grade ou matriz de correção ou de avaliação. Lida na
 * `mensagem` pela `paraARegra`, sem os turnos anteriores. Lista fechada: quem pediu rubrica de verdade chega ao cartão, e a recusa continua sendo a mesma.
 */
export const FALA_DE_RUBRICA_NA_CONVERSA = /\b(rubricas?|criterios?|descritor(es)?|niveis|nivel|barema|(grade|matriz) de (correcao|avaliacao))\b/

/** A recusa da D55, seguida da pergunta do cartão: o texto **começa pela recusa, inteira e sem mudança**, e nenhuma palavra da mensagem volta. */
export const RECUSA_COM_O_CARTAO = `${RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO} ${PERGUNTA_DA_RUBRICA}`
/** Para quem escolheu só conversar: a recusa e o aviso de onde a rubrica se monta. */
export const RECUSA_QUE_APONTA_O_CARTAO = `${RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO} A rubrica se monta na ferramenta Rubrica, em Ferramentas ou no menu “Ferramenta” da caixa de pedido.`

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
  maximoDeTokensDeEntrada: 18300,
  // O pior caminho ao preço-teto do perfil, com folga de até 10% (`limite-da-execucao.test.ts` o confere): 6 passos.
  limiteDaExecucao: { passos: 6, custoMicros: 280_000 },
  levaTextoLivreDePessoa: true,
  // O professor pode colar texto de aluno na conversa. A regra fixa segura o pedido de julgamento antes do modelo, mas o
  // texto colado sem pedido que ela reconheça segue para o provedor: a declaração é a do pior caso (D62).
  levaTextoDeAluno: true,
  categoriasEnviadas: ['conversa_do_aluno', 'conversa_do_professor', 'material_da_escola'],

  /**
   * A regra da D55 na frente do modelo: pedido de nota, conceito ou pontuação, ou de julgamento de texto de aluno,
   * recebe a recusa fixa **sem chamar modelo nenhum**, qualquer que seja o adaptador. A mensagem não sai daqui.
   * Depois dela, o pedido de rubrica recebe o cartão, também sem modelo (RF3).
   */
  semModelo(entrada): AssistenteOutput | undefined {
    if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return respostaDaRecusa(entrada)
    return pedeRubricaNaConversa(pedidoAtendido(entrada)) ? respostaDeRubrica(entrada) : undefined
  },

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
    // Quem escolheu só conversar não recebe a mesma pergunta de novo: proposta, aqui, é saída inválida.
    return [...doTexto, ...(entrada.semProposta === true ? ['O professor escolheu só conversar: responda com "tipo": "texto", sem "proposta_de_ferramenta".'] : [])]
  },

  falso(entrada): AssistenteOutput {
    if (entrada.semProposta === true) return respostaSoEmTexto(entrada)
    const texto = normalize(entrada.mensagem)
    if (PEDE_ADAPTACAO.test(texto)) {
      // O que o professor disse sobre o aluno não é repetido: a resposta só aponta a ferramenta, que pede o tipo.
      return {
        tipo: 'texto',
        texto: 'A Adaptação parte de uma atividade que já existe: abra a atividade e escolha “Adaptar”. Ela pede só o tipo de adaptação, sem nenhuma informação sobre o aluno, e a versão adaptada espera a sua aprovação.',
        citacoes: [],
      }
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
