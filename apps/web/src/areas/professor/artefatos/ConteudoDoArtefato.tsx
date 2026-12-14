import { ROTULO_SEM_HABILIDADE, type ArtefatoResponse, type Citacao, type ConteudoDoArtefato as Conteudo, type ConteudoDeAtividade, type ConteudoDePlanoDeAula } from '@educa/shared'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { CitationChip } from '../../../components/ui/ai/CitationChip'
import { Sources } from '../../../components/ui/ai/Sources'
import { PageThumbnail } from '../../../components/ui/ai/PageThumbnail'
import type { TitulosDosMateriais } from '../../../components/ui/ai/source-labels'
import { formatDateTime } from '../../../format'
import { isSoRubrica } from './editor-de-discursivas'

/** A letra de cada alternativa, pelo índice que o contrato usa (0 a 3). */
const LETRAS = ['a', 'b', 'c', 'd'] as const

/** As citações de um artefato, na ordem em que aparecem: as das questões e as das discursivas, ou as do plano. */
export function citacoesDoConteudo(conteudo: Conteudo): readonly Citacao[] {
  if (conteudo.tipo !== 'atividade_objetiva') return conteudo.citacoes
  return [...conteudo.questoes.map((questao) => questao.citacao), ...(conteudo.discursivas ?? []).flatMap((discursiva) => (discursiva.citacao === undefined ? [] : [discursiva.citacao]))]
}

/** O que a tela diz da discursiva que um modelo escreveu sem trecho do material para citar (assistente-e-papel-na-discursiva; RF2). */
export const TEXTO_DA_RUBRICA_SEM_PAGINA = 'Rubrica sem página do material'

interface PropsDoConteudo {
  readonly conteudo: Conteudo
  readonly materiais: TitulosDosMateriais
  /**
   * `resumido` é o que cabe na resposta dentro da conversa: os enunciados com a página de cada um, ou os objetivos e as
   * etapas do plano. O artefato aberto mostra tudo: alternativas, gabarito, explicação e a miniatura da página.
   */
  readonly resumido?: boolean
  /**
   * O gabarito à vista (o padrão): a alternativa certa marcada, em texto e em cor, e a explicação, que o diz por extenso.
   * O interruptor "Gabarito" do documento aberto o desliga para a professora projetar ou imprimir a atividade sem a resposta
   * (telas do professor, 6.0). Só muda o que se vê: o conteúdo é o mesmo, e a página de origem de cada questão fica.
   */
  readonly comGabarito?: boolean
  /**
   * Quem desenha a linha da habilidade de cada questão, no artefato aberto (classificacao-bncc, 11.0): a tela do artefato põe ali a habilidade com o capítulo e o botão "Trocar". Sem ele, vale a linha simples (a conversa não troca nada).
   */
  readonly habilidadeDaQuestao?: (questao: ConteudoDeAtividade['questoes'][number], indice: number) => ReactNode
  /**
   * O gabarito **efetivo** de cada questão e as correções que o explicam, como a API os devolve (correcao-e-atencao, 9.0; Tech Spec, seção 5.7). Onde o efetivo difere do que o modelo escreveu, a alternativa certa é a efetiva, a anterior
   * aparece riscada e dita em texto, e a explicação (escrita para o gabarito anterior) diz isso. Sem eles (a conversa, o conteúdo de antes), vale o gabarito do conteúdo.
   */
  readonly gabaritoEfetivo?: ArtefatoResponse['gabaritoEfetivo']
  readonly correcoesDoGabarito?: ArtefatoResponse['correcoesDoGabarito']
}

type CorrecaoDoGabarito = NonNullable<ArtefatoResponse['correcoesDoGabarito']>[number]

/** A alternativa como a professora a lê, em maiúscula: 0 é A. */
const letra = (alternativa: number): string => (LETRAS[alternativa] ?? String(alternativa + 1)).toUpperCase()

/**
 * Quem corrigiu o gabarito da questão e quando. A frase diz "de <o gabarito que o modelo escreveu> para <o efetivo>": é a letra que a explicação ao lado e a alternativa riscada ("Gabarito anterior") usam, mesmo que a
 * questão tenha sido corrigida mais de uma vez (B → D → C diz "de B para C"). O autor e a data são os da última correção. O autor eliminado (sem linha em `usuario`) vem sem nome, e a frase continua; o desativado segue com o nome.
 */
function FraseDoGabaritoCorrigido({ correcao, doModelo }: { correcao: CorrecaoDoGabarito; doModelo: number }) {
  return (
    <p className="min-w-0 text-sm break-words text-apoio">
      Gabarito corrigido de {letra(doModelo)} para {letra(correcao.alternativa)}
      {correcao.corrigidoPor === null ? '' : ` por ${correcao.corrigidoPor.nome}`} em {formatDateTime(correcao.corrigidoEm)}.
    </p>
  )
}

type QuestaoLida = ConteudoDeAtividade['questoes'][number]

/** O que a professora lê de uma questão: o gabarito efetivo (`efetivo`), e `corrigida` quando ele difere do que o modelo escreveu (`questao.gabarito`). */
interface GabaritoDaQuestao {
  readonly efetivo: number
  readonly corrigida: boolean
  readonly comGabarito: boolean
}

function SeloDoGabarito() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium">
      <Check aria-hidden="true" size={14} strokeWidth={2.4} />
      Gabarito
    </span>
  )
}

function Alternativas({ questao, gabarito }: { questao: QuestaoLida; gabarito: GabaritoDaQuestao }) {
  const { efetivo, corrigida, comGabarito } = gabarito
  return (
    <ol className="flex min-w-0 flex-col gap-1.5">
      {questao.alternativas.map((alternativa, posicao) => {
        const certa = comGabarito && posicao === efetivo
        const anterior = comGabarito && corrigida && posicao === questao.gabarito
        return (
          <li key={posicao} className={`flex min-w-0 items-start gap-2 rounded-linha px-2.5 py-1.5 ${certa ? 'bg-ok-cx text-ok' : 'text-apoio'}`}>
            <span className="shrink-0 font-medium">{LETRAS[posicao] ?? String(posicao + 1)})</span>
            <span className={`min-w-0 flex-1 break-words ${anterior ? 'line-through' : ''}`}>{alternativa}</span>
            {/* O gabarito é dito em texto e em ícone, e não só pela cor (regra 50, item 11). */}
            {certa && <SeloDoGabarito />}
            {/* O gabarito anterior é riscado e dito em texto: a cor e o traço não são o único sinal. */}
            {anterior && <span className="shrink-0 text-[13px] font-medium">Gabarito anterior</span>}
          </li>
        )
      })}
    </ol>
  )
}

function HabilidadeDaQuestao({ questao, indice, habilidadeDaQuestao }: { questao: QuestaoLida; indice: number; habilidadeDaQuestao: PropsDoConteudo['habilidadeDaQuestao'] }) {
  if (habilidadeDaQuestao !== undefined) return habilidadeDaQuestao(questao, indice)
  return (
    <p className="min-w-0 text-sm break-words text-sutil">
      {questao.habilidade === null ? (
        <span className="font-medium">{ROTULO_SEM_HABILIDADE}</span>
      ) : (
        <>
          <span className="font-medium">Habilidade {questao.habilidade.codigo}: </span>
          {questao.habilidade.descricao}
        </>
      )}
    </p>
  )
}

/** A explicação da IA, que só vale ao lado do gabarito para o qual foi escrita: onde um professor o corrigiu, a frase da correção vem antes e a explicação diz isso. */
function ExplicacaoDaQuestao({ questao, corrigida, ultimaCorrecao }: { questao: QuestaoLida; corrigida: boolean; ultimaCorrecao: CorrecaoDoGabarito | undefined }) {
  return (
    <>
      {ultimaCorrecao !== undefined && corrigida && <FraseDoGabaritoCorrigido correcao={ultimaCorrecao} doModelo={questao.gabarito} />}
      <p className="min-w-0 text-sm break-words text-apoio">
        <span className="font-medium text-tinta">Explicação{corrigida ? ' (escrita para o gabarito anterior)' : ''}: </span>
        {questao.explicacao}
      </p>
    </>
  )
}

interface PropsDaQuestao {
  readonly questao: QuestaoLida
  readonly indice: number
  readonly materiais: TitulosDosMateriais
  readonly resumido: boolean
  readonly comGabarito: boolean
  readonly habilidadeDaQuestao: PropsDoConteudo['habilidadeDaQuestao']
  readonly gabaritoEfetivo: PropsDoConteudo['gabaritoEfetivo']
  readonly correcoesDoGabarito: PropsDoConteudo['correcoesDoGabarito']
}

function QuestaoDaAtividade({ questao, indice, materiais, resumido, comGabarito, habilidadeDaQuestao, gabaritoEfetivo, correcoesDoGabarito }: PropsDaQuestao) {
  // O gabarito que vale é o efetivo; o que o modelo escreveu é o "anterior" quando um professor o corrigiu, e a explicação foi escrita para ele.
  const efetivo = gabaritoEfetivo?.[indice] ?? questao.gabarito
  const corrigida = efetivo !== questao.gabarito
  const ultimaCorrecao = correcoesDoGabarito?.findLast((correcao) => correcao.questao === indice + 1)
  return (
    <li className={`flex min-w-0 flex-col gap-3 ${resumido ? '' : 'rounded-cartao border border-linha bg-superficie p-4 lg:p-5'}`}>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="min-w-0 break-words whitespace-pre-wrap text-tinta">
            <span className="font-semibold">{indice + 1}. </span>
            {questao.enunciado} <CitationChip citacao={questao.citacao} materiais={materiais} />
          </p>
          {resumido ? null : (
            <>
              <Alternativas questao={questao} gabarito={{ efetivo, corrigida, comGabarito }} />
              {comGabarito && <ExplicacaoDaQuestao questao={questao} corrigida={corrigida} ultimaCorrecao={ultimaCorrecao} />}
              <HabilidadeDaQuestao questao={questao} indice={indice} habilidadeDaQuestao={habilidadeDaQuestao} />
            </>
          )}
        </div>
        {!resumido && <PageThumbnail citacao={questao.citacao} materiais={materiais} />}
      </div>
    </li>
  )
}

function Atividade({ conteudo, ...resto }: Omit<PropsDaQuestao, 'questao' | 'indice'> & { conteudo: ConteudoDeAtividade }) {
  return (
    <ol className="flex min-w-0 flex-col gap-4">
      {conteudo.questoes.map((questao, indice) => (
        // A posição é a identidade da questão: o contrato a numera pela posição (`docs/mvp-contratos.md`, seção 2).
        <QuestaoDaAtividade key={indice} questao={questao} indice={indice} {...resto} />
      ))}
      {/* No documento aberto a discursiva é do editor, com a rubrica inteira; no resumo, o enunciado com a página, depois das objetivas. */}
      {resto.resumido &&
        (conteudo.discursivas ?? []).map((discursiva, indice) => (
          <li key={`discursiva-${String(indice)}`} data-discursiva-no-resumo="" className="min-w-0 break-words whitespace-pre-wrap text-tinta">
            <span className="font-semibold">{conteudo.questoes.length + indice + 1}. </span>
            {discursiva.enunciado}{' '}
            {discursiva.citacao !== undefined && <CitationChip citacao={discursiva.citacao} materiais={resto.materiais} />}
            {discursiva.citacao === undefined && isSoRubrica(conteudo) && <span className="text-sm text-sutil">{TEXTO_DA_RUBRICA_SEM_PAGINA}</span>}
          </li>
        ))}
    </ol>
  )
}

function Plano({ conteudo, materiais, resumido }: { conteudo: ConteudoDePlanoDeAula; materiais: TitulosDosMateriais; resumido: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-sm text-sutil">Duração: {conteudo.duracaoMinutos} min</p>
      <section className="flex min-w-0 flex-col gap-1.5">
        <h3 className="text-base font-semibold text-tinta">Objetivos</h3>
        <ul className="flex min-w-0 list-disc flex-col gap-1 pl-5 text-apoio">
          {conteudo.objetivos.map((objetivo, indice) => (
            <li key={indice} className="break-words">
              {objetivo}
            </li>
          ))}
        </ul>
      </section>
      <section className="flex min-w-0 flex-col gap-2">
        <h3 className="text-base font-semibold text-tinta">Etapas</h3>
        <ol className="flex min-w-0 flex-col gap-3">
          {conteudo.etapas.map((etapa, indice) => (
            <li key={indice} className="flex min-w-0 flex-col gap-1">
              <p className="min-w-0 break-words text-tinta">
                <span className="font-medium">
                  {indice + 1}. {etapa.titulo}
                </span>{' '}
                <span className="text-sm text-sutil">· {etapa.minutos} min</span>
              </p>
              {!resumido && (
                <p className="min-w-0 break-words whitespace-pre-wrap text-apoio">
                  {etapa.descricao}
                  {etapa.citacao !== undefined && (
                    <>
                      {' '}
                      <CitationChip citacao={etapa.citacao} materiais={materiais} />
                    </>
                  )}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>
      {!resumido && (
        <>
          <section className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-base font-semibold text-tinta">Como avaliar</h3>
            <p className="min-w-0 break-words whitespace-pre-wrap text-apoio">{conteudo.avaliacao}</p>
          </section>
          <section className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-base font-semibold text-tinta">Habilidades</h3>
            <ul className="flex min-w-0 flex-col gap-1 text-sm text-sutil">
              {conteudo.habilidades.length === 0 && <li className="break-words">{ROTULO_SEM_HABILIDADE}</li>}
              {conteudo.habilidades.map((habilidade) => (
                <li key={habilidade.codigo} className="break-words">
                  <span className="font-medium">{habilidade.codigo}: </span>
                  {habilidade.descricao}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}

/**
 * O que o Assistente gerou, como a professora o lê: a atividade (questões, alternativas, gabarito e explicação, que são
 * dela e nunca do aluno) ou o plano de aula. **Toda questão e toda etapa dizem de que página saíram** (D6): o chip no
 * texto, a miniatura ao lado e a lista de fontes no fim.
 *
 * O texto do modelo entra como texto, com as quebras de linha dele, e nunca como HTML. A assinatura da IA é de quem usa
 * a peça: o artefato aberto e a resposta da conversa a põem em cima.
 */
export function ConteudoDoArtefato({ conteudo, materiais, resumido = false, comGabarito = true, habilidadeDaQuestao, gabaritoEfetivo, correcoesDoGabarito }: PropsDoConteudo) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {conteudo.tipo === 'atividade_objetiva' ? <Atividade conteudo={conteudo} materiais={materiais} resumido={resumido} comGabarito={comGabarito} habilidadeDaQuestao={habilidadeDaQuestao} gabaritoEfetivo={gabaritoEfetivo} correcoesDoGabarito={correcoesDoGabarito} /> : <Plano conteudo={conteudo} materiais={materiais} resumido={resumido} />}
      <Sources citacoes={citacoesDoConteudo(conteudo)} materiais={materiais} />
    </div>
  )
}
