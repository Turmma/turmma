import type { ParadasNoLimiteDoPainel } from '@educa/shared'
import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { SECONDARY_BUTTON_CLASSES } from '../../components/ui/button-variants'
import { formatNumber } from '../../format'
import { NOME_DA_TAREFA_DE_IA } from '../textos'

/** "2 hoje · 3 no mês": cada número fica inteiro com a palavra dele, e a quebra, se houver, é no ponto do meio. */
function HojeENoMes({ hoje, mes }: { hoje: number; mes: number }) {
  return (
    <>
      <span className="whitespace-nowrap">{`${formatNumber(hoje)} hoje`}</span> · <span className="whitespace-nowrap">{`${formatNumber(mes)} no mês`}</span>
    </>
  )
}

/**
 * As execuções de IA da escola que pararam no limite (agentes, 10.0; RF7): o total de hoje e do mês, e, com alguma no mês, "Ver por tarefa", que abre a lista **dentro da própria célula** (a linha da tabela e o
 * cartão crescem, e o que abriu fica à vista mesmo com a tabela rolada de lado). O aberto é estado da célula, presa à linha da escola pela chave dela: não passa a outra escola nem a outra sessão.
 */
export function ParadasNoLimite({ escola, noLimite }: { escola: string; noLimite: ParadasNoLimiteDoPainel }) {
  const [aberta, definirAberta] = useState(false)
  const id = useId()
  return (
    <>
      <span className="block">
        <HojeENoMes hoje={noLimite.hoje} mes={noLimite.mes} />
      </span>
      {noLimite.porTarefa.length > 0 && (
        <button type="button" aria-expanded={aberta} aria-controls={id} onClick={() => definirAberta(!aberta)} className={`${SECONDARY_BUTTON_CLASSES} mt-1 gap-1 whitespace-nowrap`}>
          Ver por tarefa
          <span className="sr-only"> as paradas no limite da escola {escola}</span>
          <ChevronDown aria-hidden="true" className={`size-4 ${aberta ? 'rotate-180' : ''}`} />
        </button>
      )}
      <ul id={id} hidden={!aberta} className="mt-2 flex flex-col gap-1 font-normal">
        {noLimite.porTarefa.map(({ tarefa, hoje, mes }) => (
          <li key={tarefa}>
            <span className="block font-bold">{NOME_DA_TAREFA_DE_IA[tarefa]}</span>
            <HojeENoMes hoje={hoje} mes={mes} />
          </li>
        ))}
      </ul>
    </>
  )
}
