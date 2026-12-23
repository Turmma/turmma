import { NOME_DA_FERRAMENTA, type MensagemDoAgente } from '@educa/shared'
import { Link } from 'wouter'
import { buttonVariants } from '../../../components/ui/button-variants'
import { caminhoDoArtefatoDoProfessor } from '../../../paths'

/**
 * A linha do que um cartão desta conversa gerou (F7; RF2): o título, a ferramenta e o caminho até a folha em Criados. Junto
 * do link vai o que ele abre: **um rascunho**, que a professora revisa antes de usar (regra 70, item 3). A turma que ela
 * não acompanha mais não tem link (a API responde sem o id): o título fica, com o motivo.
 */
export function ArtefatoNaConversa({ mensagem }: { readonly mensagem: Extract<MensagemDoAgente, { tipo: 'artefato_gerado' }> }) {
  const { artefatoId, ferramenta, titulo } = mensagem
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <p className="w-full min-w-0 break-words">Criado em Criados: {titulo}</p>
      <p className="text-sm text-sutil">Ferramenta: {NOME_DA_FERRAMENTA[ferramenta]}</p>
      {artefatoId === null ? (
        <p className="text-sm text-sutil">Você não acompanha mais esta turma.</p>
      ) : (
        <>
          <p className="text-sm text-sutil">É um rascunho: revise antes de usar com a turma.</p>
          {/* Relativo à área: o `Route` aninhado em `/professor` resolve o `to` a partir da base dela. */}
          <Link to={caminhoDoArtefatoDoProfessor(artefatoId)} aria-label={`Abrir em Criados: ${titulo}`} className={buttonVariants({ variante: 'secundario', tamanho: 'compacto' })}>
            Abrir em Criados
          </Link>
        </>
      )}
    </div>
  )
}
