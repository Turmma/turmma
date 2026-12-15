import type { AtividadeAplicada } from '@educa/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { acompanhamentoQueryOptions } from './api/acompanhamento'
import { atividadesAplicadasQueryOptions, encerrarAtividade, recarregarAtividades } from './api/atividades'
import { avisoDeQuemAindaFaz, hasAcompanhamento } from './prova-online'
import { Button } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'
import { errorText } from '../../../components/error-text'
import { folhasQueryOptions } from '../prova-no-papel/api'
import { textoDosSemFolha, textoDosSemPresenca } from '../prova-no-papel/painel-no-papel'
import { efeitoDeEncerrar, EFEITO_DE_ENCERRAR_NO_PAPEL, EFEITO_DE_ENCERRAR_NO_PAPEL_SEM_OBJETIVA, isSoDiscursivaNoPapel, ROTULO_DE_ENCERRAR_A_PROVA, ROTULO_DE_ENCERRAR_E_CORRIGIR, textoDeAlunos } from './aprovar'

interface PropsDoEncerramento {
  readonly aplicada: AtividadeAplicada
  /** O nome da turma, no resumo da confirmação. */
  readonly nomeDaTurma: string
  /**
   * Onde o foco vai quando o diálogo fecha e o botão que o abriu não existe mais (a atividade encerrada tira o botão da
   * tela). Quem usa a peça sabe qual é o bloco que continua lá.
   */
  readonly focoDeReserva: () => void
}

/** O aviso de "N alunos ainda estão fazendo": a leitura só sai com a confirmação aberta e na prova com relógio, e vale a relida de agora (`staleTime: 0`). A prova no papel não tem relógio de aluno: o aviso dela é o das folhas. */
function useAvisoDeQuemAindaFaz(aplicada: AtividadeAplicada, aberto: boolean): string | undefined {
  const noPapel = aplicada.modo === 'papel_foto'
  const acompanhamento = useQuery({ ...acompanhamentoQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.estado === 'aberta' && !noPapel && hasAcompanhamento(aplicada) })
  const fazendo = (acompanhamento.data?.alunos ?? []).filter((aluno) => aluno.situacao === 'fazendo').length
  return avisoDeQuemAindaFaz(fazendo)
}

/** O que muda do texto entre a prova com relógio e a no papel: o botão e o diálogo, a linha da participação e o que acontece ao encerrar. */
const ROTULOS_DA_ONLINE = { rotulo: 'Encerrar a atividade', participacao: 'Já enviaram' } as const
const TEXTOS_DO_PAPEL = { rotulo: ROTULO_DE_ENCERRAR_E_CORRIGIR, participacao: 'Com respostas', efeito: EFEITO_DE_ENCERRAR_NO_PAPEL } as const
/** No papel sem objetiva nada se lê nem se corrige: o que conta é a presença. */
const TEXTOS_DO_PAPEL_SEM_OBJETIVA = { rotulo: ROTULO_DE_ENCERRAR_A_PROVA, participacao: 'Presentes', efeito: EFEITO_DE_ENCERRAR_NO_PAPEL_SEM_OBJETIVA } as const

function textosDoEncerramento(aplicada: AtividadeAplicada): { readonly rotulo: string; readonly participacao: string; readonly efeito: string } {
  if (isSoDiscursivaNoPapel(aplicada)) return TEXTOS_DO_PAPEL_SEM_OBJETIVA
  if (aplicada.modo === 'papel_foto') return TEXTOS_DO_PAPEL
  // O que acontece ao encerrar depende de a atividade ter objetiva: sem nenhuma, o Assistente não corrige nada (14.0; D55).
  return { ...ROTULOS_DA_ONLINE, efeito: efeitoDeEncerrar(aplicada) }
}

/**
 * O aviso de "N alunos ficam sem folha" (RF15): as contagens de `GET …/papel/folhas`, **relidas quando a confirmação abre** (`staleTime: 0`) e acompanhadas enquanto ela está aberta (a lista do painel se relê a cada 15 s,
 * e é a mesma chave): o número que a professora lê é o de agora, e não o de quando abriu o painel. Sem leitura (a rede falhou), a confirmação segue sem a frase, e sem ninguém sem folha ela não diz zero.
 */
function useAvisoDeQuemFicaSemFolha(aplicada: AtividadeAplicada, aberto: boolean): string | undefined {
  const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), staleTime: 0, enabled: aberto && aplicada.modo === 'papel_foto' })
  if (folhas.data === undefined) return undefined
  return aplicada.questoes === 0 ? textoDosSemPresenca(folhas.data.contagens) : textoDosSemFolha(folhas.data.contagens)
}

/**
 * **Encerrar a atividade** (A3; telas do professor, 6.0): o botão e a confirmação que diz o que vai acontecer antes (regra 50,
 * item 8) — as respostas param, a correção é feita e fica esperando a professora —, com o resumo da atividade, da turma e de
 * quantos já enviaram. Extraída de `AplicacaoDoArtefato` sem mudar o que faz, para o painel da turma usar a mesma peça (11.0).
 *
 * - **Só a atividade aberta tem o botão.** A encerrada não se encerra de novo por aqui.
 * - **O pedido sai uma vez só**: o clique duplo em "Encerrar a atividade" do diálogo manda um pedido (regra 80, item 7). A
 *   trava é a `decidindo`, que vale dentro do mesmo instante, antes de o botão desligar; o desligamento é o aviso visual.
 * - **O diálogo sobrevive ao botão**: quando o pedido termina, a lista relê e a atividade passa a encerrada, e o botão sai. O
 *   diálogo é desta peça, e só fecha depois da releitura, para o foco ir ao `focoDeReserva` e não ao `body`.
 * - **A falha** fica no diálogo, em português; se a pessoa o fecha, a mensagem fica ao lado do botão.
 * - **Na prova com relógio, a confirmação diz quantos ainda fazem** (RF5; "3 alunos ainda estão fazendo. As respostas salvas deles vão para a correção."): o número vem do
 *   acompanhamento, relido quando o diálogo abre. Sem leitura (a rede falhou), a confirmação segue sem a frase, e com ninguém fazendo ela não diz zero.
 */
export function EncerramentoDaAtividade({ aplicada, nomeDaTurma, focoDeReserva }: PropsDoEncerramento) {
  const cliente = useQueryClient()
  // A atividade como estava quando a confirmação abriu: a releitura troca o `aplicada` por baixo dela, e o resumo não pisca.
  const [aberto, definirAberto] = useState<AtividadeAplicada | undefined>(undefined)
  const decidindo = useRef(false)
  const noPapel = aplicada.modo === 'papel_foto'
  const textos = textosDoEncerramento(aplicada)
  const avisoDaOnline = useAvisoDeQuemAindaFaz(aplicada, aberto !== undefined)
  const avisoDoPapel = useAvisoDeQuemFicaSemFolha(aplicada, aberto !== undefined)
  const aviso = noPapel ? avisoDoPapel : avisoDaOnline
  const encerrar = useMutation({
    mutationFn: () => encerrarAtividade(aplicada.id),
    onSuccess: async () => {
      recarregarAtividades(cliente)
      await cliente.invalidateQueries({ queryKey: atividadesAplicadasQueryOptions(aplicada.turmaId).queryKey })
      definirAberto(undefined)
    },
    onSettled: () => (decidindo.current = false),
  })

  function confirmar(): void {
    if (decidindo.current) return
    decidindo.current = true
    encerrar.mutate()
  }

  return (
    <>
      {aplicada.estado === 'aberta' && (
        <Button
          variante="oficial"
          onClick={() => {
            encerrar.reset()
            definirAberto(aplicada)
          }}
        >
          {textos.rotulo}
        </Button>
      )}
      {encerrar.isError && aberto === undefined && (
        <p role="alert" className="w-full rounded-controle bg-erro-cx p-3 break-words text-erro">
          {errorText(encerrar.error)}
        </p>
      )}
      {aberto !== undefined && (
        <ConfirmDialog
          titulo={textos.rotulo}
          familia="oficial"
          resumo={[
            { rotulo: 'Atividade', valor: aberto.titulo },
            { rotulo: 'Turma', valor: nomeDaTurma },
            { rotulo: textos.participacao, valor: `${String(aberto.participacao.enviaram)} de ${textoDeAlunos(aberto.participacao.alunos)}` },
          ]}
          efeito={textos.efeito}
          {...(aviso === undefined ? {} : { aviso })}
          rotuloDeConfirmar={textos.rotulo}
          rotuloConfirmando="Encerrando…"
          aoConfirmar={confirmar}
          aoFechar={() => definirAberto(undefined)}
          confirmando={encerrar.isPending}
          focoDeReserva={focoDeReserva}
          {...(encerrar.isError ? { falha: errorText(encerrar.error) } : {})}
        />
      )}
    </>
  )
}
