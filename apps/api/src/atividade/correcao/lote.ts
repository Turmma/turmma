import { ALTERNATIVAS_POR_QUESTAO, type DiagnosticoGravado, type DiscursivasApresentadas, type DiscursivasDaTela, type Habilidade, type LoteApresentado, type MotivoDeDestaque, type OrigemDaCorrecao, type QuestaoObjetiva, type RecorrecaoApresentada, type ResumoDoLote } from '@educa/shared'
import { createHash } from 'node:crypto'
import { ANULADA, quaseTodosAcertaram, type RespostasDaTentativa } from '@educa/core'

/** Uma linha de `correcao`, com o que o lote soma e mostra. */
export interface CorrecaoDoLote {
  readonly alunoId: string
  readonly acertos: number
  readonly total: number
  readonly emBranco: number
  readonly porHabilidade: DiagnosticoGravado
  readonly destaques: readonly MotivoDeDestaque[]
  readonly destaqueAbertoEm: Date | null
}

export interface DadosDoLote {
  readonly questoes: readonly QuestaoObjetiva[]
  readonly alunosDaTurma: number
  readonly correcoes: readonly CorrecaoDoLote[]
  /** As respostas de cada aluno corrigido, pelo id dele: é de onde sai a contagem por alternativa. */
  readonly respostas: ReadonlyMap<string, RespostasDaTentativa>
  /** O lote é de uma avaliativa, cuja coluna "Saiu da aba" a professora vê: o registro guarda **só que ela foi mostrada**, nunca a contagem por aluno (D56, D70). */
  readonly saidaDaAbaMostrada?: boolean
  /**
   * Só o lote da prova no papel: como as respostas de cada aluno corrigido entraram, pelo id dele (`CorrecaoDeObjetivaRepository.origemPorAluno`). É de onde saem as três contagens do registro da validação (RF16). Ausente no lote
   * online: o registro dele não as tem.
   */
  readonly origens?: ReadonlyMap<string, OrigemDaCorrecao>
  /** Só no lote **recorrigido** (o gabarito dele não é o do que ele toma por base): o que o registro da validação guarda dessa recorreção, só em contagem (`recorrecaoApresentada`). */
  readonly recorrecao?: RecorrecaoApresentada
  /** Só a atividade com discursiva: as contagens que o registro da validação guarda (`discursivasApresentadas`). Nunca nível, devolutiva nem aluno. */
  readonly discursivas?: DiscursivasApresentadas
}

const SEM_RESPOSTAS: RespostasDaTentativa = new Map()

/**
 * A descrição de cada habilidade da atividade, pelo código: o diagnóstico gravado só tem o código. A questão sem habilidade (classificacao-bncc, 10.0) entra com a chave `null`, uma só para todas elas, e
 * nunca se soma à de um código.
 */
export function habilidadesDaAtividade(questoes: readonly QuestaoObjetiva[]): Map<string | null, Habilidade | null> {
  const habilidades = new Map<string | null, Habilidade | null>()
  for (const questao of questoes) {
    const codigo = questao.habilidade?.codigo ?? null
    if (!habilidades.has(codigo)) habilidades.set(codigo, questao.habilidade)
  }
  return habilidades
}

/**
 * O resumo do lote (D33), **só com número somado** e sem pessoa: é o que a professora vê em `GET …/correcao` e o que a
 * validação guarda em `apresentado.resumo` (D56). Os dois saem desta função, das mesmas linhas de `correcao`.
 *
 * `mediaDeAcertos` é a média de **questões acertadas**, com duas casas: não é nota nem percentual convertido (D46). A
 * distribuição tem uma faixa por contagem de acertos, de zero ao total.
 *
 * **As duas contagens não se misturam** (decisão do pacote Z, aluno transferido). `corrigidos` é **quem respondeu**: a
 * correção é do trabalho feito, então quem abriu a atividade nesta turma entra, mesmo que tenha saído dela antes do
 * encerramento; é o denominador de todo número do resumo (média, distribuição, por questão, por habilidade).
 * `alunosDaTurma` é o número atual da turma, pelo vínculo, à parte: não é denominador de nada, e pode ser menor que
 * `corrigidos` depois de uma transferência.
 */
export function resumoDoLote({ questoes, alunosDaTurma, correcoes, respostas }: DadosDoLote): ResumoDoLote {
  const somaDeAcertos = correcoes.reduce((soma, correcao) => soma + correcao.acertos, 0)
  const habilidades = habilidadesDaAtividade(questoes)
  const porHabilidade = new Map<string | null, { acertos: number; total: number }>()
  for (const correcao of correcoes) {
    for (const parte of correcao.porHabilidade) {
      const soma = porHabilidade.get(parte.codigo) ?? { acertos: 0, total: 0 }
      soma.acertos += parte.acertos
      soma.total += parte.total
      porHabilidade.set(parte.codigo, soma)
    }
  }
  return {
    alunosDaTurma,
    corrigidos: correcoes.length,
    questoes: questoes.length,
    mediaDeAcertos: correcoes.length === 0 ? 0 : Math.round((somaDeAcertos / correcoes.length) * 100) / 100,
    distribuicao: Array.from({ length: questoes.length + 1 }, (_, acertos) => ({ de: acertos, ate: acertos, alunos: correcoes.filter((correcao) => correcao.acertos === acertos).length })),
    // Na ordem em que a habilidade aparece na atividade. A que não é da atividade (não acontece: o artefato não muda) fica de fora.
    porHabilidade: [...habilidades.entries()].flatMap(([codigo, habilidade]) => {
      const soma = porHabilidade.get(codigo)
      return soma === undefined ? [] : [{ habilidade, acertos: soma.acertos, total: soma.total }]
    }),
    porQuestao: questoes.map((questao, indice) => {
      const porAlternativa = Array.from({ length: ALTERNATIVAS_POR_QUESTAO }, () => 0)
      let emBranco = 0
      let anuladas = 0
      for (const correcao of correcoes) {
        const marcada = (respostas.get(correcao.alunoId) ?? SEM_RESPOSTAS).get(indice + 1)
        if (marcada === undefined) emBranco += 1
        // A anulada da prova no papel conta como erro e fora do branco (prova-no-papel, 7.0): não tem alternativa, e tem a coluna dela.
        else if (marcada === ANULADA) anuladas += 1
        else porAlternativa[marcada] = (porAlternativa[marcada] ?? 0) + 1
      }
      // `quaseTodosAcertaram` é fato da questão (D88): só o relatório por questão o diz, e nenhum aluno ganha destaque por errá-la. O `GET …/correcao` e o `apresentado` o recebem desta mesma função.
      const acertos = porAlternativa[questao.gabarito] ?? 0
      return { numero: indice + 1, habilidade: questao.habilidade, gabarito: questao.gabarito, acertos, porAlternativa, emBranco, ...(anuladas > 0 ? { anuladas } : {}), quaseTodosAcertaram: quaseTodosAcertaram(acertos, correcoes.length) }
    }),
  }
}

/**
 * As três contagens da origem das respostas do lote da prova no papel (RF16; D56), uma por aluno corrigido, **sem se sobrepor**: lançado à mão (`manuais`), lido com ao menos uma questão que o professor conferiu na tela (`conferidas`) e lido sem
 * nenhuma dúvida (`lidas`). Soma os corrigidos. O aluno corrigido sem origem (não acontece no papel, onde toda resposta tem) não entra em nenhuma.
 */
function origemDasRespostas(correcoes: readonly CorrecaoDoLote[], origens: ReadonlyMap<string, OrigemDaCorrecao>): NonNullable<LoteApresentado['origemDasRespostas']> {
  const contagens = { lidas: 0, conferidas: 0, manuais: 0 }
  for (const correcao of correcoes) {
    const origem = origens.get(correcao.alunoId)
    if (origem === undefined) continue
    if (origem.manual) contagens.manuais += 1
    else if (origem.conferidas.length > 0) contagens.conferidas += 1
    else contagens.lidas += 1
  }
  return contagens
}

/**
 * O que a validação guarda como **apresentado** (D56): o resumo e os destaques, cada um com o id do aluno e os motivos,
 * em ordem de id, e, no lote da avaliativa, a marca de que a coluna "Saiu da aba" foi mostrada (sem a contagem de ninguém). Sem nome e sem texto. Montado no servidor, das linhas de `correcao`: nada daqui vem do cliente.
 */
export function loteApresentado(dados: DadosDoLote): LoteApresentado {
  return {
    resumo: resumoDoLote(dados),
    destaques: dados.correcoes
      .filter((correcao) => correcao.destaques.length > 0)
      .map((correcao) => ({ alunoId: correcao.alunoId, motivos: [...correcao.destaques] }))
      .sort((a, b) => (a.alunoId < b.alunoId ? -1 : a.alunoId > b.alunoId ? 1 : 0)),
    ...(dados.saidaDaAbaMostrada === true ? { saidaDaAbaMostrada: true as const } : {}),
    ...(dados.origens === undefined ? {} : { origemDasRespostas: origemDasRespostas(dados.correcoes, dados.origens) }),
    ...(dados.recorrecao === undefined ? {} : { recorrecao: dados.recorrecao }),
    ...(dados.discursivas === undefined ? {} : { discursivas: dados.discursivas }),
  }
}

/** O que as contagens das discursivas leem: os alunos do lote, quantas discursivas a atividade tem, as respostas escritas da aplicação, a versão mais nova de cada correção e o nome de quem corrigiu (ausente se a pessoa foi eliminada). */
export interface DadosDasDiscursivas {
  readonly alunosDoLote: readonly string[]
  readonly discursivas: number
  /** As respostas escritas na plataforma. **Indefinido na prova no papel**: o texto não entra no sistema, e quem diz se o aluno escreveu é o lançamento do professor (`emBranco`). */
  readonly escritas: readonly { readonly alunoId: string; readonly numero: number }[] | undefined
  /** A versão mais nova de cada resposta; `emBranco` é a sem níveis marcados. */
  readonly ultimas: readonly { readonly alunoId: string; readonly numero: number; readonly cega: boolean; readonly corrigidaPor: string; readonly emBranco: boolean }[]
  readonly nomes: ReadonlyMap<string, string>
}

const chaveDaResposta = (alunoId: string, numero: number): string => `${alunoId}:${String(numero)}`

/** Uma resposta que a prova no papel ainda espera: o aluno e o número da discursiva. */
export interface RespostaSemLancamento {
  readonly alunoId: string
  readonly numero: number
}

/**
 * As pendentes da **prova no papel** (assistente-e-papel-na-discursiva; Tech Spec §5, "Aprovar"): o texto não entra no sistema, então pendente é **o aluno do lote sem nenhuma versão no número**. É a mesma conta do Aprovar, do
 * `GET …/correcao`, da lista das folhas e da lista de entregas.
 */
export function semLancamento(alunos: readonly string[], numeros: readonly number[], versoes: readonly RespostaSemLancamento[]): RespostaSemLancamento[] {
  const lancadas = new Set(versoes.map(({ alunoId, numero }) => chaveDaResposta(alunoId, numero)))
  return alunos.flatMap((alunoId) => numeros.filter((numero) => !lancadas.has(chaveDaResposta(alunoId, numero))).map((numero) => ({ alunoId, numero })))
}

/**
 * As discursivas do lote como a professora as vê antes de aprovar (RF15; D56), e de onde sai o que a validação guarda (`discursivasApresentadas`). **Corrigidas** são as respostas escritas dos alunos do lote que já têm correção; **em branco**, as que esses
 * alunos não escreveram (a sem linha também); a escrita de quem não é do lote não conta em nenhuma. **Cega** só é verdadeira se toda correção da aplicação (inclusive a só com devolutiva, de resposta em branco) foi feita sem o nome à vista; sem nenhuma
 * correção, é falsa: nada foi feito às cegas. **corrigidasPor** é cada pessoa que corrigiu na aplicação, uma vez, em ordem de id, com o nome (nulo se a pessoa foi eliminada). Só conta: nada daqui lê texto nem devolutiva, e do nível só se há algum (D55).
 *
 * **Na prova no papel** (`escritas` indefinido) **corrigidas** são os lançamentos dos alunos do lote com níveis, e **em branco**, os sem níveis: a contagem é da versão mais nova, e o que ainda não foi lançado não entra em nenhuma.
 *
 * `corrigidas` e `emBranco` contam só os alunos do lote; `cega` e `corrigidasPor` olham **todas** as versões mais novas da aplicação, online e no papel, e não mudam o que o lote aprova.
 */
export function discursivasDoLote({ alunosDoLote, discursivas, escritas, ultimas, nomes }: DadosDasDiscursivas): DiscursivasDaTela {
  const doLote = new Set(alunosDoLote)
  const contagem = (): { corrigidas: number; emBranco: number } => {
    if (escritas === undefined) {
      const lancadas = ultimas.filter(({ alunoId }) => doLote.has(alunoId))
      return { corrigidas: lancadas.filter(({ emBranco }) => !emBranco).length, emBranco: lancadas.filter(({ emBranco }) => emBranco).length }
    }
    const escritasDoLote = escritas.filter(({ alunoId }) => doLote.has(alunoId))
    const corrigidas = new Set(ultimas.map(({ alunoId, numero }) => chaveDaResposta(alunoId, numero)))
    return { corrigidas: escritasDoLote.filter(({ alunoId, numero }) => corrigidas.has(chaveDaResposta(alunoId, numero))).length, emBranco: doLote.size * discursivas - escritasDoLote.length }
  }
  const ids = [...new Set(ultimas.map(({ corrigidaPor }) => corrigidaPor))].sort()
  return {
    ...contagem(),
    cega: ultimas.length > 0 && ultimas.every(({ cega }) => cega),
    corrigidasPor: ids.map((id) => ({ id, nome: nomes.get(id) ?? null })),
  }
}

/** A mesma contagem como o registro da validação a guarda: quem corrigiu só pelo id (como o aluno do destaque). */
export function discursivasApresentadas({ corrigidasPor, ...contagem }: DiscursivasDaTela): DiscursivasApresentadas {
  return { ...contagem, corrigidasPor: corrigidasPor.map(({ id }) => id) }
}

/** Uma questão cujo gabarito mudou entre o que o lote toma por base e o gabarito dele: de qual alternativa (`de`) para qual (`para`). */
export interface QuestaoRecorrigida {
  readonly numero: number
  readonly de: number
  readonly para: number
}

/**
 * As questões em que o gabarito **do lote** (`agora`) difere do gabarito de **base** (`antes`): o do lote aprovado que ele substitui, ou, sem lote aprovado antes, o do artefato (correcao-e-atencao, 5.0; Tech Spec, seção 4). Em ordem de
 * número. A questão corrigida e depois devolvida à alternativa de antes não aparece: o que a professora revisa é a diferença, e não o caminho.
 */
export function questoesRecorrigidas(antes: readonly number[], agora: readonly number[]): QuestaoRecorrigida[] {
  return agora.flatMap((para, indice) => {
    const de = antes[indice]
    return de === undefined || de === para ? [] : [{ numero: indice + 1, de, para }]
  })
}

/** O acerto de um aluno no lote, como a comparação o lê. */
export interface AcertoDoAluno {
  readonly alunoId: string
  readonly acertos: number
  readonly total: number
}

/** Um aluno cujo número de acertos mudou entre o lote aprovado que o recorrigido substitui (`antes`) e o recorrigido (`agora`). */
export interface AlunoQueMudou {
  readonly alunoId: string
  readonly nome: string
  readonly antes: { readonly acertos: number; readonly total: number }
  readonly agora: { readonly acertos: number; readonly total: number }
}

/**
 * Quem mudou de acerto, **contra o lote aprovado** e não contra a versão anterior do pendente (cenarios.md, RF2: o aluno que mudou na 1ª correção e voltou na 2ª não conta). Só entra quem tem correção nos dois lotes e acertos
 * diferentes; a ordem é a de `agora` (nome e id). É a lista que a professora lê em `GET …/correcao`: o registro da validação guarda só quantos.
 */
export function alunosQueMudaram(antes: readonly AcertoDoAluno[], agora: readonly (AcertoDoAluno & { readonly nome: string })[]): AlunoQueMudou[] {
  const doAprovado = new Map(antes.map((correcao) => [correcao.alunoId, correcao]))
  return agora.flatMap(({ alunoId, nome, acertos, total }) => {
    const anterior = doAprovado.get(alunoId)
    return anterior === undefined || anterior.acertos === acertos ? [] : [{ alunoId, nome, antes: { acertos: anterior.acertos, total: anterior.total }, agora: { acertos, total } }]
  })
}

/** O que o lote recorrigido mudou: as questões e, **só com lote aprovado a substituir**, o id dele e quem mudou de acerto contra ele. */
export interface Recorrecao {
  readonly questoes: readonly QuestaoRecorrigida[]
  readonly substituicao?: { readonly substitui: string; readonly alunosQueMudaram: readonly AlunoQueMudou[] }
}

/** O que o registro da validação guarda da recorreção: as questões, o lote que substitui e **quantos** mudaram. Nunca quem nem quantos acertos (regra 20, item 2): a lista por aluno vai só para a tela da professora. */
export function recorrecaoApresentada(recorrecao: Recorrecao): RecorrecaoApresentada {
  const { substituicao } = recorrecao
  return {
    questoes: [...recorrecao.questoes],
    ...(substituicao === undefined ? {} : { substitui: substituicao.substitui, mudaram: substituicao.alunosQueMudaram.length }),
  }
}

/** A marca do que foi apresentado: muda se qualquer número ou destaque mudar. É o que liga a leitura da professora à aprovação dela. */
export function marcaDoApresentado(apresentado: LoteApresentado): string {
  return createHash('sha256').update(JSON.stringify(apresentado)).digest('hex')
}

/** A correção mais recente do gabarito da questão `numero` que a deixou na alternativa `para`: quem a fez e quando. Nenhuma, se a alternativa nunca foi gravada (o gabarito de antes de qualquer correção). */
export function ultimaCorrecaoDaQuestao<Correcao extends { readonly questao: number; readonly alternativa: number }>(correcoes: readonly Correcao[], numero: number, para: number): Correcao | undefined {
  return correcoes.filter((correcao) => correcao.questao === numero && correcao.alternativa === para).at(-1)
}
