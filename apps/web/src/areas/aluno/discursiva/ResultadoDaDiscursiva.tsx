import type { DiscursivaDoDiagnostico } from '@educa/shared'
import { MEDIA_LG, useMediaQuery } from '../../../components/ui/media-query'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { FALA_DA_DISCURSIVA_EM_BRANCO, FALA_DA_RESPOSTA_NA_FOLHA, nivelMarcadoNoCriterio, textoDeQuemCorrigiu, tituloDaDiscursiva, tituloDasDiscursivas } from '../atividade'

/**
 * Quanto cabe da lista das discursivas antes de ela rolar por dentro, a partir de 1024 px: a redação de 5.000 caracteres com a rubrica de 5 critérios de 6 níveis é longa, e a janela do Chromebook (1366 × 768) é a medida (RF17;
 * Tech Spec §9). `relative`: o que é absoluto dentro da lista só é recortado por um ancestral posicionado. Abaixo de 1024 px rola a página, e o que não pode acontecer é a rolagem de lado.
 */
const LISTA_QUE_ROLA = 'relative lg:max-h-[clamp(14rem,calc(100dvh_-_28rem),44rem)] lg:overflow-y-auto'

/** A rubrica como a professora a escreveu, com o **nível que ela marcou** em cada critério e os outros à vista, na ordem escrita. Marca em texto e em borda: cor sozinha não diz nada (regra 50, item 11). */
function Rubrica({ item }: { readonly item: DiscursivaDoDiagnostico }) {
  return (
    <section aria-label="Rubrica" className="flex min-w-0 flex-col gap-3">
      <h5 className="text-sm font-semibold text-sutil">Rubrica</h5>
      {item.rubrica.criterios.map((criterio, posicao) => {
        const marcado = nivelMarcadoNoCriterio(item.correcao, posicao)
        return (
          // Dois critérios podem ter o mesmo nome: a posição na rubrica, que não muda, desempata a chave.
          <div key={`${String(posicao)}:${criterio.nome}`} role="group" aria-label={criterio.nome} className="flex min-w-0 flex-col gap-1.5 rounded-controle border border-linha p-3">
            <p className="min-w-0 text-base font-semibold break-words text-tinta">{criterio.nome}</p>
            <ul className="flex min-w-0 flex-col gap-1.5">
              {criterio.niveis.map((nivel, indice) => (
                <li
                  // A posição do nível é a marca que a professora gravou; o nome pode se repetir.
                  key={`${String(indice)}:${nivel.nome}`}
                  data-nivel={marcado === indice ? 'marcado' : 'outro'}
                  className={`flex min-w-0 flex-col items-start gap-1 rounded-controle border p-2 ${marcado === indice ? 'border-noite bg-realce-suave' : 'border-transparent'}`}
                >
                  {marcado === indice && <StatusBadge familia="info">Nível marcado</StatusBadge>}
                  <p className="min-w-0 text-base break-words text-apoio">
                    <span className="font-semibold text-tinta">{nivel.nome}</span>: {nivel.descricao}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

/** O enunciado; na redação, o tema, o gênero e o texto motivador, como na prova. */
function Enunciado({ item }: { readonly item: DiscursivaDoDiagnostico }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {item.formato === 'redacao' && <p className="text-sm font-semibold text-sutil">Tema</p>}
      <p className="min-w-0 leading-relaxed break-words whitespace-pre-wrap text-tinta">{item.enunciado}</p>
      {item.genero !== undefined && (
        <p className="min-w-0 text-base break-words text-apoio">
          <span className="font-semibold text-tinta">Gênero:</span> {item.genero}
        </p>
      )}
      {item.textoMotivador !== undefined && (
        <section aria-label="Texto motivador" className="flex min-w-0 flex-col gap-1 rounded-controle bg-realce-suave p-3">
          <h5 className="text-sm font-semibold text-sutil">Texto motivador</h5>
          <p className="min-w-0 leading-relaxed break-words whitespace-pre-wrap text-tinta">{item.textoMotivador}</p>
        </section>
      )}
    </div>
  )
}

/**
 * O que o aluno escreveu, ou onde está. No papel o texto não entra no sistema (`texto` nulo): a seção diz onde a resposta está, e não mostra um bloco de texto vazio. O `texto: ''` da prova online não é nulo, e segue como era.
 * A em branco diz o fato nos dois casos.
 */
function RespostaDoAluno({ item }: { readonly item: DiscursivaDoDiagnostico }) {
  const naFolha = item.texto === null
  return (
    <section aria-label={naFolha ? 'Sua resposta' : 'Seu texto'} className="flex min-w-0 flex-col gap-1">
      <h5 className="text-sm font-semibold text-sutil">{naFolha ? 'Sua resposta' : 'Seu texto'}</h5>
      {item.emBranco ? (
        <p className="min-w-0 break-words text-apoio">{FALA_DA_DISCURSIVA_EM_BRANCO}</p>
      ) : naFolha ? (
        <p className="min-w-0 break-words text-tinta">{FALA_DA_RESPOSTA_NA_FOLHA}</p>
      ) : (
        <p className="min-w-0 leading-relaxed break-words whitespace-pre-wrap text-tinta">{item.texto}</p>
      )}
    </section>
  )
}

/** Um item: o que o aluno escreveu, o nível marcado em cada critério, a devolutiva e **quem corrigiu**, a pessoa. Sem total, soma, média, percentual, selo de IA nem assinatura de função. */
function Item({ item }: { readonly item: DiscursivaDoDiagnostico }) {
  const correcao = item.correcao
  return (
    <li data-discursiva-corrigida={item.emBranco ? 'em_branco' : 'corrigida'} className="flex min-w-0 flex-col gap-3 rounded-controle border border-linha p-3">
      <h4 className="min-w-0 text-base font-semibold break-words text-tinta">{tituloDaDiscursiva(item)}</h4>
      <Enunciado item={item} />

      <RespostaDoAluno item={item} />

      {/* A rubrica só existe onde há nível marcado: a resposta em branco não tem o que marcar, e a rubrica sem marca seria uma rubrica vazia. */}
      {correcao?.niveis != null && <Rubrica item={item} />}

      {correcao?.devolutiva != null && (
        <section aria-label="Devolutiva" className="flex min-w-0 flex-col gap-1">
          <h5 className="text-sm font-semibold text-sutil">Devolutiva</h5>
          <p className="min-w-0 leading-relaxed break-words whitespace-pre-wrap text-tinta">{correcao.devolutiva}</p>
        </section>
      )}

      {correcao !== null && <p className="min-w-0 text-sm break-words text-apoio">{textoDeQuemCorrigiu(correcao.corrigidaPor)}</p>}
    </li>
  )
}

/**
 * O resultado das discursivas e da redação, **depois da aprovação do lote** (discursiva-e-redacao, 15.0; RF17; `docs/interface.md` §1.10, Parte A): o texto do aluno, a rubrica com o nível que a professora marcou, a devolutiva e
 * "Corrigida por <nome>". **A IA não escreveu nada aqui** (D55): a parte da discursiva fica fora do bloco da correção de objetiva, sem a assinatura da função nem o selo "IA", e **nada é somado, convertido ou comparado**: os
 * níveis são texto, na ordem em que a professora os escreveu (RF4, RF17).
 */
export function ResultadoDaDiscursiva({ discursivas, rolaSozinha = true }: { readonly discursivas: readonly DiscursivaDoDiagnostico[]; readonly rolaSozinha?: boolean }) {
  // A lista rola por dentro a partir de 1024 px, com nome e foco para rolar pelo teclado; abaixo disso rola a página, e não há o que focar nem o que nomear.
  // `rolaSozinha` é falso na mista, onde o resultado inteiro rola numa região só (`Atividade.tsx`).
  const listaRola = useMediaQuery(MEDIA_LG) && rolaSozinha
  if (discursivas.length === 0) return null
  return (
    <section aria-labelledby="titulo-das-discursivas" data-resultado-da-discursiva="" className="flex min-w-0 flex-col gap-3">
      <h3 id="titulo-das-discursivas" className="text-base font-semibold text-tinta">
        {tituloDasDiscursivas(discursivas)}
      </h3>
      <div {...(listaRola ? { role: 'group', 'aria-label': 'Respostas escritas e corrigidas', tabIndex: 0 } : {})} className={`min-w-0 ${rolaSozinha ? LISTA_QUE_ROLA : ''}`}>
        <ol className="flex min-w-0 flex-col gap-3">
          {discursivas.map((item) => (
            <Item key={item.numero} item={item} />
          ))}
        </ol>
      </div>
    </section>
  )
}
