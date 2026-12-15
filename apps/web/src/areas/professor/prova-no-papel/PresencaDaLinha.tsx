import type { AtividadeAplicada, FolhasResponse } from '@educa/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, type RefObject } from 'react'
import { folhasQueryOptions, marcarPresenca, reimprimirFolha } from './api'
import type { Lancamento } from './lancamento-no-papel'
import { textoDoErroDaPresenca } from './painel-no-papel'
import { atividadesAplicadasQueryOptions } from '../atividades/api/atividades'
import type { ComNomeNaTela } from '../atividades/prova-online'
import { Button } from '../../../components/ui/Button'

interface PresencaDaLinhaProps {
  readonly aplicada: AtividadeAplicada
  readonly folha: ComNomeNaTela<FolhasResponse['alunos'][number]>
  readonly linhas: RefObject<Map<string, HTMLLIElement>>
  readonly lancamento: Lancamento
}

/**
 * **A presença na prova sem objetiva** (assistente-e-papel-na-discursiva; RF4; Tech Spec §5, item 4): a prova só de discursivas ou de redação não tem folha a ler, e quem diz quem fez é a professora. "Marcar presente" é o
 * lançamento à mão sem marca nenhuma; "Desfazer" apaga, com a confirmação do painel antes. Só a prova aberta: depois de encerrada a API recusa as duas coisas.
 *
 * - **Uma linha, um pedido**: cada aluno tem o seu, e marcar um não segura o botão do outro (a professora marca a turma inteira em seguida). O clique duplo manda um só.
 * - **Quem entrou depois** ainda não tem folha, e a API grava a presença na folha do aluno: ela nasce antes, pela mesma rota da reimpressão. Na prova sem objetiva não há o que imprimir dela.
 * - **Gravou ou não, a lista e a atividade são relidas**: a contagem de presentes é da API, e a prova pode ter sido encerrada em outra aba. O erro fica na linha, mesmo quando a releitura tira o botão.
 */
export function PresencaDaLinha({ aplicada, folha: { aluno, nomeNaTela }, linhas, lancamento }: PresencaDaLinhaProps) {
  const cliente = useQueryClient()
  const trava = useRef(false)
  const marcar = useMutation({
    mutationFn: async () => {
      if (aluno.situacao === 'sem_folha') await reimprimirFolha(aplicada.id, aluno.alunoId)
      await marcarPresenca(aplicada.id, aluno.alunoId)
    },
    onSettled: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: folhasQueryOptions(aplicada.id).queryKey }),
        cliente.invalidateQueries({ queryKey: atividadesAplicadasQueryOptions(aplicada.turmaId).queryKey }),
      ])
      trava.current = false
      // O botão que tinha o foco sai (ou fica desligado enquanto grava): o foco vai à linha do aluno, sem puxar quem já foi para outra.
      const linha = linhas.current.get(aluno.alunoId)
      if (linha !== undefined && (document.activeElement === document.body || linha.contains(document.activeElement))) linha.focus()
    },
  })

  function marcarUmaVez(): void {
    if (trava.current) return
    trava.current = true
    marcar.mutate()
  }

  function openDesfazer(): void {
    marcar.reset()
    lancamento.openDesfazer({ alunoId: aluno.alunoId, nomeNaTela })
  }

  const aberta = aplicada.estado === 'aberta'
  const presente = aluno.situacao === 'manual' || aluno.situacao === 'lida'
  if (!aberta && !marcar.isError) return null
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      {aberta && <BotaoDaPresenca presente={presente} nomeNaTela={nomeNaTela} gravando={marcar.isPending} aoMarcar={marcarUmaVez} aoDesfazer={openDesfazer} />}
      {marcar.isError && <ErroDaPresenca erro={marcar.error} />}
    </div>
  )
}

interface BotaoDaPresencaProps {
  readonly presente: boolean
  readonly nomeNaTela: string
  readonly gravando: boolean
  readonly aoMarcar: () => void
  readonly aoDesfazer: () => void
}

/** As chaves são diferentes para o botão ser outro depois de marcar: um segundo Enter não desfaz o que acabou de gravar. */
function BotaoDaPresenca({ presente, nomeNaTela, gravando, aoMarcar, aoDesfazer }: BotaoDaPresencaProps) {
  if (presente) {
    return (
      <Button key="desfazer" variante="secundario" tamanho="compacto" aria-label={`Desfazer a presença de ${nomeNaTela}`} onClick={aoDesfazer}>
        Desfazer
      </Button>
    )
  }
  return (
    <Button key="marcar" variante="secundario" aria-label={`${gravando ? 'Marcando…' : 'Marcar presente'}: ${nomeNaTela}`} disabled={gravando} onClick={aoMarcar}>
      {gravando ? 'Marcando…' : 'Marcar presente'}
    </Button>
  )
}

function ErroDaPresenca({ erro }: { readonly erro: unknown }) {
  return (
    <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
      {textoDoErroDaPresenca(erro)}
    </p>
  )
}
