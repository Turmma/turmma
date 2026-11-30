import { ArrowLeft } from 'lucide-react'
import { Link } from 'wouter'
import { ALUNO_ROUTES } from '../../paths'

/** O link do topo das telas de uma atividade (a em andamento, o "Antes de começar" e a prova no papel): uma peça só, para elas não divergirem. */
export function VoltarParaTarefas() {
  return (
    // Relativo à área: o `Route` aninhado em `/aluno` resolve o `to` a partir da base dela.
    <Link to={ALUNO_ROUTES.atividades} className="inline-flex min-h-11 items-center gap-2 self-start text-caramelo-texto underline">
      <ArrowLeft aria-hidden="true" size={18} />
      Voltar para Tarefas
    </Link>
  )
}
