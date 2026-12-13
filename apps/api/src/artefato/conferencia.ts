import { comOGabarito, diaDeUso, DomainException, gabaritoDoArtefato, gabaritoEfetivo, LLMError, systemClock, type RegistroDoGabarito } from '@educa/core'
import { ErrorCode, conteudoDeAtividadeSchema, type AdaptacaoAplicada, type Citacao, type ConteudoDeAtividade, type ConteudoDoArtefato, type Habilidade } from '@educa/shared'
import type { TrechoComHabilidades } from '../material/trecho-search.js'
import type { ArtefatoLido, ArtefatoRepository } from './artefato.repository.js'

/**
 * A habilidade que não é da **seção da página citada** sai na gravação (classificacao-bncc, 10.0; Tech Spec, seção 5, "Geração"), na objetiva e na discursiva: a questão fica com `habilidade: null` e o plano perde aquele código. A conferência da
 * saída da tarefa já barrou o código que não veio em trecho nenhum; este é o caso do código que veio, mas de outra seção (o capítulo 3 na questão que cita o capítulo 7). O plano vale a **união das seções que cita**
 * (as citações da lista e as de cada etapa). A que fica é gravada **com a descrição da tabela**, a do trecho entregue (`habilidade_bncc`, no tamanho do contrato), e nunca a que o modelo escreveu: o texto que a tela e o
 * diagnóstico mostram como da BNCC é o da BNCC. Devolve o conteúdo e quantas habilidades anulou, para a métrica `ia.habilidade_anulada`.
 */
export function anularHabilidadesForaDaSecao(conteudo: ConteudoDoArtefato, entregues: readonly TrechoComHabilidades[]): { readonly conteudo: ConteudoDoArtefato; readonly anuladas: number } {
  const doTrecho = (citacao: Citacao): readonly Habilidade[] => entregues.find((trecho) => trecho.materialId === citacao.materialId && trecho.pagina === citacao.pagina)?.habilidades ?? []
  if (conteudo.tipo === 'atividade_objetiva') {
    let anuladas = 0
    const daPaginaCitada = <Item extends { habilidade: Habilidade | null; citacao?: Citacao | undefined }>(item: Item): Item => {
      const { habilidade, citacao } = item
      if (habilidade === null) return item
      // Sem página citada não há seção de onde a habilidade possa ter vindo.
      const oficial = citacao === undefined ? undefined : doTrecho(citacao).find((daPagina) => daPagina.codigo === habilidade.codigo)
      if (oficial !== undefined) return { ...item, habilidade: { codigo: oficial.codigo, descricao: oficial.descricao } }
      anuladas += 1
      return { ...item, habilidade: null }
    }
    const questoes = conteudo.questoes.map(daPaginaCitada)
    const discursivas = conteudo.discursivas?.map(daPaginaCitada)
    return { conteudo: { ...conteudo, questoes, ...(discursivas === undefined ? {} : { discursivas }) }, anuladas }
  }
  const dasSecoesCitadas = new Map(citacoesDoConteudo(conteudo).flatMap((citacao) => doTrecho(citacao).map((habilidade): [string, Habilidade] => [habilidade.codigo, habilidade])))
  const habilidades = conteudo.habilidades.flatMap((habilidade) => {
    const oficial = dasSecoesCitadas.get(habilidade.codigo)
    return oficial === undefined ? [] : [{ codigo: oficial.codigo, descricao: oficial.descricao }]
  })
  return { conteudo: { ...conteudo, habilidades }, anuladas: conteudo.habilidades.length - habilidades.length }
}

/** Toda citação que o conteúdo guarda: a de cada questão e a de cada discursiva que tem uma, ou a lista do plano e a de cada etapa. */
export function citacoesDoConteudo(conteudo: ConteudoDoArtefato): Citacao[] {
  if (conteudo.tipo === 'atividade_objetiva') {
    return [...conteudo.questoes.map((questao) => questao.citacao), ...(conteudo.discursivas ?? []).flatMap((discursiva) => (discursiva.citacao === undefined ? [] : [discursiva.citacao]))]
  }
  return [...conteudo.citacoes, ...conteudo.etapas.flatMap((etapa) => (etapa.citacao === undefined ? [] : [etapa.citacao]))]
}

/** A mesma página do mesmo material, com o mesmo trecho: é a citação que o artefato já tinha, e não outra. */
export const mesmaCitacao = (a: Citacao, b: Citacao): boolean => a.materialId === b.materialId && a.pagina === b.pagina && a.trecho === b.trecho

/** A mesma habilidade, ou nenhuma nas duas: a questão sem habilidade (classificacao-bncc, 10.0) continua sem ela na versão adaptada. */
const mesmaHabilidade = (a: Habilidade | null, b: Habilidade | null): boolean => (a === null || b === null ? a === b : a.codigo === b.codigo && a.descricao === b.descricao)

const mesmosTipos = (a: readonly string[], b: readonly string[]): boolean => [...a].sort().join(',') === [...b].sort().join(',')

/** O que a versão adaptada guarda no lugar da explicação da questão que não está mais no gabarito do modelo. Não diz quem corrigiu. */
export const EXPLICACAO_RETIRADA = 'O gabarito desta questão foi corrigido por um professor da escola, e a explicação escrita pela IA para o gabarito anterior foi retirada.'

/**
 * A explicação foi escrita pela IA para o gabarito do artefato `original`: a questão de `conteudo` que está em **outro** gabarito a perde e leva `EXPLICACAO_RETIRADA`. A versão
 * adaptada pedida depois da correção nasce no gabarito novo, e os leitores, que comparam o gabarito lido com o do artefato **dela**, não alcançariam a explicação antiga. A questão devolvida ao gabarito do modelo fica com a dele.
 * As questões são comparadas **pela posição**: um `conteudo` que não saiu do próprio `original` (a saída do modelo) só pode entrar depois de `exigirAdaptacaoFiel`, que garante a mesma quantidade e a mesma ordem.
 */
export function semAExplicacaoDoGabaritoAnterior(original: ConteudoDeAtividade, conteudo: ConteudoDeAtividade): ConteudoDeAtividade {
  return { ...conteudo, questoes: conteudo.questoes.map((questao, indice) => (questao.gabarito === original.questoes[indice]?.gabarito ? questao : { ...questao, explicacao: EXPLICACAO_RETIRADA })) }
}

/**
 * A atividade original **no gabarito efetivo** (correcao-e-atencao, 9.0; Tech Spec, seção 5.7): cada questão com o último gabarito que um professor corrigiu, ou o do modelo onde ninguém corrigiu. É o que a adaptação manda ao
 * modelo e o que `exigirAdaptacaoFiel` confere: a versão adaptada nasce com o gabarito de agora, e a que voltar com o antigo é `IA_SAIDA_INVALIDA`. Na questão que mudou de gabarito a explicação antiga também não vai ao modelo
 * (`semAExplicacaoDoGabaritoAnterior`); o resto do conteúdo é o do original.
 */
export function atividadeNoGabaritoEfetivo(original: ConteudoDeAtividade, correcoes: readonly RegistroDoGabarito[]): ConteudoDeAtividade {
  return semAExplicacaoDoGabaritoAnterior(original, { ...original, questoes: comOGabarito(original.questoes, gabaritoEfetivo(gabaritoDoArtefato(original.questoes), correcoes)) })
}

/**
 * A versão adaptada muda a forma, **nunca o que é cobrado** (D67; `docs/aia/adaptacao.md`): as mesmas questões, na
 * mesma ordem, com as mesmas alternativas em número, o mesmo gabarito, a mesma habilidade e a mesma citação; e a
 * `adaptacao` gravada é exatamente a que o professor pediu. A camada de IA confere isso na saída do modelo; esta é a
 * conferência de quem grava. O `original` é o da atividade **no gabarito efetivo** (`atividadeNoGabaritoEfetivo`), e o gabarito que a versão repete é o dele. Fora disso, `IA_SAIDA_INVALIDA`, e nem a versão nem a entrega nascem.
 */
export function exigirAdaptacaoFiel(original: ConteudoDeAtividade, adaptada: ConteudoDeAtividade, pedida: AdaptacaoAplicada): void {
  const fiel =
    adaptada.questoes.length === original.questoes.length &&
    adaptada.questoes.every((questao, indice) => {
      const origem = original.questoes[indice]
      return (
        origem !== undefined &&
        questao.gabarito === origem.gabarito &&
        questao.alternativas.length === origem.alternativas.length &&
        mesmaHabilidade(questao.habilidade, origem.habilidade) &&
        questao.citacao.materialId === origem.citacao.materialId &&
        questao.citacao.pagina === origem.citacao.pagina &&
        questao.citacao.trecho === origem.citacao.trecho
      )
    }) &&
    adaptada.adaptacao !== undefined &&
    mesmosTipos(adaptada.adaptacao.tipos, pedida.tipos) &&
    adaptada.adaptacao.tempoExtraPercentual === pedida.tempoExtraPercentual
  if (!fiel) throw new LLMError('IA_SAIDA_INVALIDA')
}

/** A atividade que pode ser adaptada: objetiva, e que não é ela mesma uma versão adaptada. Fora disso, `CONFLITO`. */
export function atividadeOriginal(lido: ArtefatoLido): ConteudoDeAtividade {
  const conteudo = conteudoDeAtividadeSchema.safeParse(lido.conteudo)
  if (lido.tipo !== 'atividade_objetiva' || lido.origemId !== null || !conteudo.success || conteudo.data.adaptacao !== undefined) throw new DomainException(ErrorCode.CONFLITO)
  return conteudo.data
}

/**
 * A atividade só se adapta se o material que ela cita ainda está em uso (RF7, RF11, D5): a adaptação manda o trecho citado ao modelo e grava uma versão nova, com entrega, que cita de novo a página. Licença
 * que não vale hoje, `LICENCA_VENCIDA`; edição substituída, ou cuja linha o expurgo apagou, `EDICAO_SUBSTITUIDA`: a professora gera a atividade de novo, que cita a edição atual. **Só se chama com o artefato já achado no alcance.**
 */
export async function exigirMaterialEmUso(artefatos: ArtefatoRepository, conteudo: ConteudoDeAtividade): Promise<void> {
  const ids = [...new Set(citacoesDoConteudo(conteudo).map((citacao) => citacao.materialId))]
  const fora = await artefatos.materiaisForaDoUso(ids, diaDeUso(systemClock.agora()))
  if (fora.licencaVencida) throw new DomainException(ErrorCode.LICENCA_VENCIDA)
  if (fora.substituido) throw new DomainException(ErrorCode.EDICAO_SUBSTITUIDA)
}
