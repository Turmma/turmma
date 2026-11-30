import type { MarcaGravada } from '@educa/shared'
import { Button } from '../../../components/ui/Button'
import { Sheet } from '../../../components/ui/overlays/Sheet'
import { TEXTO_DA_LEITURA_DIFERENTE } from './leitura-de-folhas'
import { OPCOES_DO_LANCAMENTO, TEXTO_DO_ERRO_AO_SALVAR } from './painel-no-papel'

interface DuasLeiturasProps {
  readonly nome: string
  /** O que a API já tem, na posição do caderno (as marcas que o `409 LEITURA_DIFERENTE` trouxe). */
  readonly anterior: readonly MarcaGravada[]
  /** O que a foto acabou de dizer, na posição do caderno. */
  readonly nova: readonly MarcaGravada[]
  readonly salvando: boolean
  readonly falhou: boolean
  readonly aoFicarComAAnterior: () => void
  readonly aoUsarANova: () => void
  readonly aoFechar: () => void
  readonly focoDeReserva: () => void
}

const ROTULO_DA_MARCA: ReadonlyMap<string, string> = new Map(OPCOES_DO_LANCAMENTO.map(({ marca, rotulo }) => [marca, rotulo]))

function marcaDaPosicao(marcas: readonly MarcaGravada[], posicao: number): string | undefined {
  return marcas.find((marca) => marca.posicao === posicao)?.marca
}

/** Uma das duas leituras, uma linha por questão; a que difere da outra diz "diferente" em texto (estado nunca é só cor; regra 50, item 11). */
function UmaLeitura({ titulo, marcas, outra, posicoes }: { readonly titulo: string; readonly marcas: readonly MarcaGravada[]; readonly outra: readonly MarcaGravada[]; readonly posicoes: readonly number[] }) {
  return (
    <section className="flex min-w-0 flex-col gap-2 rounded-controle border-2 border-borda p-3" aria-label={titulo}>
      <h3 className="t-apoio font-medium text-tinta">{titulo}</h3>
      <ul className="m-0 flex min-w-0 list-none flex-col gap-1 p-0">
        {posicoes.map((posicao) => {
          const aqui = marcaDaPosicao(marcas, posicao)
          const difere = aqui !== marcaDaPosicao(outra, posicao)
          return (
            <li key={posicao} className="min-w-0 break-words">
              {`Questão ${String(posicao)}: ${aqui === undefined ? 'sem marca' : (ROTULO_DA_MARCA.get(aqui) ?? aqui)}`}
              {difere && <span className="text-sutil"> · diferente</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * **As duas leituras** (prova-no-papel, 16.0; RF11; Tech Spec §4, `409 LEITURA_DIFERENTE`; `docs/interface.md` 1.9): a folha já tinha outras marcas, e o professor escolhe a que vale. A anterior (a do servidor) e a nova (a da foto) ficam
 * lado a lado no computador e **empilhadas a 360 px**, na posição do caderno, com a questão que difere dita em texto. "Ficar com a anterior" não manda nada; "Usar a nova" manda a nova com `substituir`, e a troca é auditada.
 */
export function DuasLeituras({ nome, anterior, nova, salvando, falhou, aoFicarComAAnterior, aoUsarANova, aoFechar, focoDeReserva }: DuasLeiturasProps) {
  const posicoes = [...new Set([...anterior, ...nova].map((marca) => marca.posicao))].sort((a, b) => a - b)
  return (
    <Sheet
      titulo="Duas leituras"
      aoFechar={aoFechar}
      focoDeReserva={focoDeReserva}
      rodape={
        <>
          <Button variante="secundario" className="min-h-11" onClick={aoFicarComAAnterior} disabled={salvando}>
            Ficar com a anterior
          </Button>
          <Button className="min-h-11" onClick={aoUsarANova} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Usar a nova'}
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        <p className="min-w-0 font-medium break-words text-tinta">{nome}</p>
        <p className="min-w-0 break-words text-tinta">{TEXTO_DA_LEITURA_DIFERENTE}</p>
        <div data-duas-leituras="" className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          <UmaLeitura titulo="Leitura anterior" marcas={anterior} outra={nova} posicoes={posicoes} />
          <UmaLeitura titulo="Leitura nova" marcas={nova} outra={anterior} posicoes={posicoes} />
        </div>
        {falhou && (
          <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
            {TEXTO_DO_ERRO_AO_SALVAR}
          </p>
        )}
      </div>
    </Sheet>
  )
}
