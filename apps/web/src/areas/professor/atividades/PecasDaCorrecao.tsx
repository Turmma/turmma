import type { QuestaoParaCorrigir } from '@educa/shared'
import { Check } from 'lucide-react'
import { useId } from 'react'
import type { Rascunho } from './corrigir'

/**
 * O enunciado e a rubrica marcável, as mesmas peças na correção online ("Corrigir") e no lançamento da prova no papel ("Lançar as discursivas"): o que a professora lê e marca é o mesmo nas duas. Nada aqui soma, sugere ou preenche (D55).
 */

/** O enunciado da questão (na redação, o tema, o gênero e o texto motivador), recolhido: a professora o lê uma vez e corrige trinta respostas. */
export function Enunciado({ questao }: { readonly questao: QuestaoParaCorrigir }) {
  const redacao = questao.formato === 'redacao'
  return (
    <details className="min-w-0 rounded-controle border-2 border-borda bg-fundo-suave p-3">
      <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold text-tinta">{redacao ? 'Tema e texto motivador' : 'Enunciado'}</summary>
      <div className="flex min-w-0 flex-col gap-2 pt-1">
        <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-tinta">{questao.enunciado}</p>
        {questao.genero !== undefined ? (
          <p className="min-w-0 text-base break-words text-apoio">
            <span className="font-semibold text-tinta">Gênero:</span> {questao.genero}
          </p>
        ) : null}
        {questao.textoMotivador !== undefined && <p className="min-w-0 text-base leading-relaxed break-words whitespace-pre-wrap text-apoio">{questao.textoMotivador}</p>}
      </div>
    </details>
  )
}

interface PropsDaRubrica {
  readonly questao: QuestaoParaCorrigir
  readonly niveis: Rascunho['niveis']
  readonly desligada: boolean
  readonly aoMarcar: (criterio: number, nivel: number) => void
}

/** A rubrica como a professora a escreveu: um `fieldset` por critério, com um rádio por nível, na ordem escrita. Cada nível é um alvo de 44 px, com o nome e a descrição dele. Nada é somado. */
export function Rubrica({ questao, niveis, desligada, aoMarcar }: PropsDaRubrica) {
  const base = useId()
  return (
    <>
      {questao.rubrica.criterios.map((criterio, posicao) => (
        // Dois critérios podem ter o mesmo nome: a posição, que não muda, desempata a chave.
        <fieldset key={`${String(posicao)}:${criterio.nome}`} className="flex min-w-0 flex-col gap-1.5 rounded-controle border-2 border-borda p-2" disabled={desligada}>
          <legend className="px-1 text-base font-semibold break-words text-tinta">{criterio.nome}</legend>
          {criterio.niveis.map((nivel, indice) => {
            const marcado = niveis[posicao] === indice
            return (
              <label
                key={`${String(indice)}:${nivel.nome}`}
                className={`relative flex min-h-11 min-w-0 cursor-pointer items-start gap-3 rounded-controle border-2 px-3 py-2 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-solid focus-within:outline-foco ${marcado ? 'border-azul-borda bg-azul-claro text-azul-texto' : 'border-borda bg-fundo text-tinta hover:bg-fundo-suave'}`}
              >
                <input type="radio" name={`${base}-${String(posicao)}`} value={indice} checked={marcado} onChange={() => aoMarcar(posicao, indice)} className="sr-only" />
                <span aria-hidden="true" className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${marcado ? 'border-azul bg-azul text-sobre-cor' : 'border-borda-campo bg-campo'}`}>
                  {marcado && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0 text-base break-words">
                  <span className="font-semibold">{nivel.nome}</span>: {nivel.descricao}
                </span>
              </label>
            )
          })}
        </fieldset>
      ))}
    </>
  )
}
