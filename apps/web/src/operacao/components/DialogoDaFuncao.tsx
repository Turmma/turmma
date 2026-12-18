import type { ChaveDeFuncao, MotivoDaTurmma } from '@educa/shared'
import { useState } from 'react'
import { useSingleSubmit } from '../../components/dialogs'
import { Select } from '../../components/ui/fields/Select'
import { ConfirmDialog } from '../../components/ui/overlays/ConfirmDialog'
import { retomarFuncaoNaOperacao, suspenderFuncaoNaOperacao, type AlvoDaFuncao, type FuncaoAlterada } from '../api/funcoes'
import { dicaDoMotivo, falhaDaFuncao, isMotivoDaTurmma, OPCOES_DE_MOTIVO_DA_TURMMA, textoDaAbrangencia, textosDaConfirmacao } from '../textos-das-funcoes'
import { AvisoNoDialogo } from './AvisoDeInatividade'
import { useRegistrarDialogoDaOperacao } from './DialogoDaOperacao'

/** Onde a ação vale, fotografado na abertura: em todas as escolas (com quantas são, pela API), ou numa escola. */
export type AbrangenciaDaFuncao = { readonly tipo: 'todas'; readonly escolas: number } | { readonly tipo: 'escola'; readonly id: string; readonly nome: string; readonly rede: string }

/** Sobre o que o diálogo age, fotografado na abertura: a função, a abrangência e a linha da tela de onde o botão saiu. */
export interface AlvoDoDialogoDaFuncao {
  readonly funcao: { readonly chave: ChaveDeFuncao; readonly nome: string }
  readonly abrangencia: AbrangenciaDaFuncao
  readonly linha: 'em-todas' | 'na-escola'
}

interface Props {
  readonly acao: 'suspender' | 'retomar'
  readonly alvo: AlvoDoDialogoDaFuncao
  readonly aoFechar: () => void
  /** A função como a API devolveu. Roda mesmo com o diálogo já fechado (o pedido saiu e a pessoa cancelou antes da resposta): quem o recebe fecha só a abertura em que o pedido saiu. */
  readonly aoConcluir: (alterada: FuncaoAlterada) => void
  /** O `NAO_ENCONTRADO`: a lista que mostrou o botão já não vale, e a tela a lê de novo com este diálogo aberto. */
  readonly aoNaoEncontrar: () => void
  /** O foco ao fechar quando o botão que abriu já saiu da tela. */
  readonly focoDeReserva?: () => void
}

/** O que o botão de confirmar manda: retomar não leva nada, e suspender leva o motivo da lista. */
type Pedido = { readonly acao: 'retomar' } | { readonly acao: 'suspender'; readonly motivo: MotivoDaTurmma }

const alvoDaApi = (abrangencia: AbrangenciaDaFuncao): AlvoDaFuncao => (abrangencia.tipo === 'todas' ? { tipo: 'todas' } : { tipo: 'escola', id: abrangencia.id })

/** O pedido de suspender ou de retomar, um por vez: o `NAO_ENCONTRADO` avisa a tela, que lê as listas de novo com este diálogo aberto. */
function useConfirmarFuncao({ acao, alvo, aoConcluir, aoNaoEncontrar }: Pick<Props, 'acao' | 'alvo' | 'aoConcluir' | 'aoNaoEncontrar'>) {
  return useSingleSubmit({
    mutationFn: (pedido: Pedido) =>
      pedido.acao === 'retomar'
        ? retomarFuncaoNaOperacao(alvoDaApi(alvo.abrangencia), alvo.funcao.chave)
        : suspenderFuncaoNaOperacao(alvoDaApi(alvo.abrangencia), alvo.funcao.chave, pedido.motivo),
    onSuccess: aoConcluir,
    onError: (erro) => {
      if (falhaDaFuncao(acao, erro).listaMudou) aoNaoEncontrar()
    },
  })
}

/**
 * A confirmação de suspender ou retomar uma função, em todas as escolas ou numa (agentes, F11, 12.0; regra 50, item 8): diz a
 * função, a abrangência (com quantas escolas, em todas), o efeito e, ao suspender, pede o motivo da lista fechada, em
 * português. Confirmar é a segunda coisa que se alcança no Tab, depois de Cancelar (D59), e o foco começa no texto.
 *
 * - **Um pedido só**: o clique duplo manda um (`useSingleSubmit`).
 * - **A falha fica no diálogo**: o 429 com a espera e o 503 deixam o diálogo aberto e o mesmo botão tenta de novo. O
 *   `NAO_ENCONTRADO` também fica nele, com o texto da ação, e tira o botão de confirmar: a lista já foi lida de novo.
 * - O aviso de inatividade vai dentro do diálogo aberto, onde continua alcançável (`DialogoDaOperacao.tsx`).
 */
export function DialogoDaFuncao({ acao, alvo, aoFechar, aoConcluir, aoNaoEncontrar, focoDeReserva }: Props) {
  useRegistrarDialogoDaOperacao()
  const [motivo, definirMotivo] = useState('')
  const { enviar, mutacao } = useConfirmarFuncao({ acao, alvo, aoConcluir, aoNaoEncontrar })
  const falha = mutacao.isError ? falhaDaFuncao(acao, mutacao.error) : undefined
  const listaAtualizada = falha?.listaMudou === true
  const textos = textosDaConfirmacao(acao, alvo.funcao, alvo.abrangencia)
  const suspender = acao === 'suspender'

  function confirmar(): void {
    if (!suspender) enviar({ acao: 'retomar' })
    else if (isMotivoDaTurmma(motivo)) enviar({ acao: 'suspender', motivo })
  }

  return (
    <ConfirmDialog
      titulo={textos.titulo}
      familia={suspender ? 'perigo' : 'oficial'}
      resumo={[
        { rotulo: 'Função', valor: alvo.funcao.nome },
        { rotulo: 'Abrangência', valor: textoDaAbrangencia(alvo.abrangencia) },
      ]}
      efeito={textos.efeito}
      aviso={textos.aviso}
      rotuloDeConfirmar={textos.rotuloDeConfirmar}
      rotuloConfirmando={textos.rotuloConfirmando}
      rotuloDeCancelar={listaAtualizada ? 'Fechar' : 'Cancelar'}
      aoConfirmar={confirmar}
      aoFechar={aoFechar}
      confirmando={mutacao.isPending}
      impedido={listaAtualizada || (suspender && !isMotivoDaTurmma(motivo))}
      {...(falha === undefined ? {} : { falha: falha.texto })}
      {...(focoDeReserva === undefined ? {} : { focoDeReserva })}
      rodape={<AvisoNoDialogo />}
    >
      {suspender && <CampoDoMotivo motivo={motivo} aoMudar={definirMotivo} emTodas={alvo.abrangencia.tipo === 'todas'} />}
    </ConfirmDialog>
  )
}

/** O motivo da suspensão, da lista fechada e em português: obrigatório, e a chave nunca aparece. */
function CampoDoMotivo({ motivo, aoMudar, emTodas }: { readonly motivo: string; readonly aoMudar: (motivo: string) => void; readonly emTodas: boolean }) {
  return (
    <Select
      rotulo="Motivo"
      obrigatoria
      opcoes={OPCOES_DE_MOTIVO_DA_TURMMA}
      valor={motivo}
      aoMudar={aoMudar}
      marcador="Escolha o motivo"
      dica={dicaDoMotivo(emTodas)}
    />
  )
}
