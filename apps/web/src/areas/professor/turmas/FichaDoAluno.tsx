import { ROTULO_SEM_HABILIDADE, type FichaDoAlunoResponse } from '@educa/shared'
import { useId, useRef, type ReactNode } from 'react'
import { EXPLICACAO_SEM_HABILIDADE } from '../../../components/habilidades/sem-habilidade'
import { ErrorState, LoadingState } from '../../../components/states/index'
import { Sheet } from '../../../components/ui/overlays/Sheet'
import { SectionHeader } from '../../../components/ui/Page'
import { TEXTO_DE_QUEM_SAIU } from './alunos-da-turma'
import { useFichaDoAluno } from './api/ficha'
import {
  CRITERIO_DA_ATENCAO,
  ORIGEM_DA_FICHA,
  TEXTO_DA_FICHA_QUE_CARREGA,
  TEXTO_DO_CORTE_DA_FICHA,
  TEXTO_SEM_CONTESTACAO,
  TEXTO_SEM_CORRECAO_NA_FICHA,
  TEXTO_SEM_ENTREGA,
  TEXTO_SEM_MOTIVO,
  textoDaAtividade,
  textoDaContestacaoNaFicha,
  textoDaEntrega,
  textoDesde,
  textoDoAcertoNaAtividade,
  textoDoAndamentoDaContestacao,
  textoDoMotivo,
  TITULO_DAS_CONTESTACOES,
  TITULO_DAS_ENTREGAS,
  TITULO_DOS_MOTIVOS,
  TITULO_POR_HABILIDADE,
  tituloDaFicha,
} from './textos-da-atencao'

interface PropsDaFicha {
  readonly turmaId: string
  readonly alunoId: string
  /** O nome de quem foi tocado: o título do painel enquanto a ficha carrega. */
  readonly nome: string
  readonly aoFechar: () => void
  /** Para onde o foco vai ao fechar quando o nome que abriu a ficha já saiu da tela. */
  readonly focoDeReserva: () => void
}

/**
 * **A ficha do aluno** (atencao-na-turma, 10.0; RF2; `docs/interface.md` 1.7), no painel ao lado (folha de baixo a 360 px): por que ele
 * está em atenção, os acertos por habilidade atividade a atividade, o que enviou desde que entrou na turma e as contestações dele, com a
 * linha de onde vêm os números. Quem saiu da turma mostra só isso, sem número.
 *
 * Quem abre guarda o aluno no estado da página, **nunca no endereço** (regra 50, item 7), e a leitura sai do cache quando o painel fecha.
 * A releitura que falha **tira os números**: a ficha não fica mostrando, como atual, o que não conseguiu reler.
 */
export default function FichaDoAluno({ turmaId, alunoId, nome, aoFechar, focoDeReserva }: PropsDaFicha) {
  const ficha = useFichaDoAluno(turmaId, alunoId)
  const miolo = useRef<HTMLDivElement>(null)
  function retry(): void {
    // O botão sai da tela quando a releitura responde: o foco vai antes para o conteúdo do painel.
    miolo.current?.focus()
    void ficha.refetch({ cancelRefetch: false })
  }
  return (
    <Sheet titulo={tituloDaFicha(nome)} aoFechar={aoFechar} focoDeReserva={focoDeReserva}>
      <div ref={miolo} tabIndex={-1} className="flex min-w-0 flex-col gap-6">
        {ficha.isPending && <LoadingState rotulo={TEXTO_DA_FICHA_QUE_CARREGA} />}
        {ficha.isError && <ErrorState erro={ficha.error} tentando={ficha.isFetching} aoTentarDeNovo={retry} />}
        {!ficha.isError && ficha.data !== undefined && <Conteudo dados={ficha.data} />}
      </div>
    </Sheet>
  )
}

function Conteudo({ dados }: { readonly dados: FichaDoAlunoResponse }) {
  if (dados.saiuDaTurma) return <p className="t-cartao text-tinta">{TEXTO_DE_QUEM_SAIU}</p>
  return (
    <>
      <p className="t-apoio text-sutil">{ORIGEM_DA_FICHA}</p>
      <Secao titulo={TITULO_DOS_MOTIVOS} apoio={CRITERIO_DA_ATENCAO}>
        <Motivos motivos={dados.motivos} />
      </Secao>
      <Secao titulo={TITULO_POR_HABILIDADE}>
        <PorHabilidade habilidades={dados.porHabilidade} />
      </Secao>
      <Secao titulo={TITULO_DAS_ENTREGAS} apoio={dados.desde === null ? undefined : textoDesde(dados.desde)}>
        <Entregas entregas={dados.entregas} />
      </Secao>
      <Secao titulo={TITULO_DAS_CONTESTACOES}>
        <Contestacoes contestacoes={dados.contestacoes} />
      </Secao>
      {dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_FICHA}</p>}
    </>
  )
}

function Secao({ titulo, apoio, children }: { readonly titulo: string; readonly apoio?: string | undefined; readonly children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-2">
      <SectionHeader id={id} nivel={3} titulo={titulo} {...(apoio === undefined ? {} : { apoio })} />
      {children}
    </section>
  )
}

const SemNada = ({ texto }: { readonly texto: string }) => <p className="t-apoio text-apoio">{texto}</p>

/** A lista com a borda de sempre, uma linha por fato. */
function Lista({ rotulo, children }: { readonly rotulo: string; readonly children: ReactNode }) {
  return (
    <ul aria-label={rotulo} className="min-w-0 divide-y-2 divide-borda rounded-cartao border-2 border-borda bg-superficie">
      {children}
    </ul>
  )
}

function FichaItem({ titulo, apoio, children }: { readonly titulo: string; readonly apoio?: string; readonly children?: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col gap-1 px-4 py-3">
      <p className="t-apoio font-semibold break-words text-tinta">{titulo}</p>
      {apoio !== undefined && <p className="t-apoio break-words text-apoio">{apoio}</p>}
      {children}
    </li>
  )
}

function Motivos({ motivos }: { readonly motivos: FichaDoAlunoResponse['motivos'] }) {
  if (motivos.length === 0) return <SemNada texto={TEXTO_SEM_MOTIVO} />
  return (
    <Lista rotulo="Motivos de atenção">
      {motivos.map((motivo, indice) => (
        <li key={`${motivo.tipo}-${String(indice)}`} className="t-apoio min-w-0 px-4 py-3 break-words text-tinta">
          {textoDoMotivo(motivo)}
        </li>
      ))}
    </Lista>
  )
}

function PorHabilidade({ habilidades }: { readonly habilidades: FichaDoAlunoResponse['porHabilidade'] }) {
  // Sem lote aprovado não há número nenhum a mostrar, nem "0 de 0".
  if (habilidades.length === 0) return <SemNada texto={TEXTO_SEM_CORRECAO_NA_FICHA} />
  return (
    <Lista rotulo="Acertos por habilidade">
      {habilidades.map(({ habilidade, acertos, total, atividades }) => {
        const codigo = habilidade?.codigo ?? ROTULO_SEM_HABILIDADE
        return (
          <FichaItem key={codigo} titulo={`${codigo}: ${String(acertos)} de ${String(total)}`} apoio={habilidade?.descricao ?? EXPLICACAO_SEM_HABILIDADE}>
            <ul aria-label={`Atividades de ${codigo}`} className="flex min-w-0 flex-col gap-0.5">
              {atividades.map((atividade) => (
                <li key={atividade.id} className="t-apoio break-words text-tinta">
                  {textoDoAcertoNaAtividade(atividade)}
                </li>
              ))}
            </ul>
          </FichaItem>
        )
      })}
    </Lista>
  )
}

function Entregas({ entregas }: { readonly entregas: FichaDoAlunoResponse['entregas'] }) {
  if (entregas.length === 0) return <SemNada texto={TEXTO_SEM_ENTREGA} />
  return (
    <Lista rotulo="Entregas">
      {entregas.map((entrega) => (
        <FichaItem key={entrega.atividadeId} titulo={textoDaAtividade(entrega.titulo, entrega.data)} apoio={textoDaEntrega(entrega)} />
      ))}
    </Lista>
  )
}

/** Fato, em texto neutro: sem família de cor de pendência nem de erro, para não parecer motivo de atenção. */
function Contestacoes({ contestacoes }: { readonly contestacoes: FichaDoAlunoResponse['contestacoes'] }) {
  if (contestacoes.length === 0) return <SemNada texto={TEXTO_SEM_CONTESTACAO} />
  return (
    <Lista rotulo="Contestações do aluno">
      {contestacoes.map((contestacao) => (
        // A mesma questão pode ter sido contestada em duas aplicações da atividade: a data entra na chave.
        <FichaItem key={`${contestacao.atividadeId}-${String(contestacao.questao)}-${contestacao.criadaEm}`} titulo={textoDaContestacaoNaFicha(contestacao)} apoio={textoDoAndamentoDaContestacao(contestacao)} />
      ))}
    </Lista>
  )
}
