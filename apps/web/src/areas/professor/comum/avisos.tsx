import { ErrorCode, MENSAGENS_DE_ERRO, TAMANHO_MAXIMO_DO_PEDIDO, type ChaveDeFuncao } from '@educa/shared'
import { Hourglass, PauseCircle } from 'lucide-react'
import { aparenciaDaFalha } from '../../../api/ciclo-de-execucao'
import { Button } from '../../../components/ui/Button'
import { Banner } from '../../../components/ui/Banner'
import { QueueAlert } from '../../../components/ui/ai/QueueAlert'

/**
 * O que a tela diz quando uma função do Assistente está suspensa na escola (D60): o que parou e o que continua valendo, sem
 * dizer quem suspendeu (a coordenação ou a Turmma: ao professor não muda nada). É a mesma frase antes de pedir (a tela já sabe, por `GET /v1/time`) e depois de o servidor recusar
 * (`FUNCAO_SUSPENSA`).
 */
export const TEXTO_DA_SUSPENSAO: Readonly<Partial<Record<ChaveDeFuncao, string>>> = {
  conversa_e_ferramentas: 'A função "Conversa e ferramentas" está suspensa nesta escola. Enquanto isso o Assistente não responde a pedidos novos; o que você já gerou continua em Criados. Fale com a coordenação para saber quando volta.',
  adaptacao: 'A função "Adaptação" está suspensa nesta escola. Enquanto isso o Assistente não prepara versão adaptada nova; as que você já aprovou continuam valendo. Fale com a coordenação para saber quando volta.',
}

/** A função suspensa na escola, pela coordenação ou pela Turmma: **aviso que explica, e não erro** — cinza, sem alarme, sem "Tentar de novo". */
export function AvisoDeSuspensao({ funcao }: { funcao: ChaveDeFuncao }) {
  return (
    <div data-funcao-suspensa={funcao}>
      <Banner icone={PauseCircle}>{TEXTO_DA_SUSPENSAO[funcao] ?? MENSAGENS_DE_ERRO.FUNCAO_SUSPENSA}</Banner>
    </div>
  )
}

/**
 * A frase sob a caixa de pedido do Assistente, no Início e na conversa: que ele é uma IA e pode errar, e a regra 70, item 3.
 * "Nada chega à turma sem você aprovar" só vale enquanto nenhuma ferramenta entregar direto à turma: se uma passar a
 * entregar, a frase deixa de ser verdade e sai daqui, nas duas telas de uma vez. Texto, sem link (o mockup o liga a
 * Configurações, que não é destas telas).
 */
export function AvisoDeIA() {
  return (
    <p className="px-2 text-center text-[13px] leading-[18px] text-sutil">
      O Assistente é uma IA e pode errar · <strong className="font-bold">Nada chega à turma sem você aprovar</strong>
    </p>
  )
}

/** O aviso de que a função de uma entrega pendente está suspensa, com o mesmo desenho do aviso de suspensão. */
export function AvisoNaEntregaDeFuncaoSuspensa({ texto }: { texto: string }) {
  return (
    <div data-entrega-de-funcao-suspensa="">
      <Banner icone={PauseCircle}>{texto}</Banner>
    </div>
  )
}

/** O que a tela diz a quem passou do limite de pedidos de IA por minuto: o que houve, e que é só esperar. */
export const TEXTO_DO_LIMITE_DE_PEDIDOS = 'Você fez muitos pedidos ao Assistente em pouco tempo. Espere cerca de um minuto e peça de novo: o seu pedido continua aqui.'

/**
 * O que a professora lê quando a Adaptação é recusada porque o material que a atividade cita saiu de uso: a licença deixou
 * de valer (`LICENCA_VENCIDA`) ou a edição foi substituída (`EDICAO_SUBSTITUIDA`). Os dois pedem o mesmo dela, gerar a
 * atividade de novo, e nenhum deixa ao seu alcance o que o catálogo manda fazer em "Licenças", que é da coordenação.
 *
 * **O texto só é verdadeiro enquanto a Adaptação for a única que devolve esses dois códigos à professora** (hoje,
 * `ArtefatoService.adaptar`): a geração filtra o material fora de uso e não os devolve. `FalhaDoPedido` também serve à
 * conversa e às outras ferramentas, e quem passar a devolver `LICENCA_VENCIDA` ou `EDICAO_SUBSTITUIDA` em outro fluxo
 * escolhe o texto pela função do pedido, em vez de reaproveitar a lista abaixo.
 */
export const TEXTO_DO_MATERIAL_FORA_DE_USO = 'O material que esta atividade cita saiu de uso. Gere a atividade de novo para poder adaptá-la.'

const MATERIAL_FORA_DE_USO: readonly ErrorCode[] = [ErrorCode.LICENCA_VENCIDA, ErrorCode.EDICAO_SUBSTITUIDA]

/**
 * A recusa por tamanho que chega com a professora já escrevendo outra coisa (RF7): o texto recusado não volta, e a frase diz
 * de qual pedido ela fala. É da tela: o código é o mesmo `MENSAGEM_LONGA_DEMAIS`.
 */
export const TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO = `O pedido anterior não foi enviado: passou de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres. O que você escreveu depois continua na caixa. O Assistente trabalha com o material da escola, e texto novo entra pela coordenação. Para pedir de novo, resuma o texto ou use o formulário da ferramenta; rubrica de enunciado próprio se faz no cartão Rubrica.`

interface PropsDaFalha {
  readonly erro: ErrorCode
  /** A função que o pedido usa: é dela a frase da suspensão. */
  readonly funcao: ChaveDeFuncao
  readonly aoTentarDeNovo: () => void
  /** A recusa é de um pedido que já não é o que está na caixa. */
  readonly pedidoAnterior?: boolean
}

/**
 * A falha de um pedido de IA, dentro da conversa e do cartão: **nunca o código nem o erro cru** (regra 80, item 4). O que
 * passa sozinho vira o `QueueAlert`, com "Tentar de novo"; a função suspensa e o limite de pedidos por minuto viram
 * avisos que explicam, sem alarme; e o que pede que
 * algo mude antes (o tema que não está no material, o limite de IA da escola) vem com a mensagem do catálogo.
 */
export function FalhaDoPedido({ erro, funcao, aoTentarDeNovo, pedidoAnterior = false }: PropsDaFalha) {
  const aparencia = aparenciaDaFalha(erro)
  if (aparencia === 'fila') return <QueueAlert situacao="falha" aoTentarDeNovo={aoTentarDeNovo} />
  if (aparencia === 'suspensa') return <AvisoDeSuspensao funcao={funcao} />
  if (aparencia === 'limite')
    return (
      // Cinza e sem alarme: ninguém errou, é o limite por minuto que protege a escola inteira (regra 80, item 1).
      <div data-limite-de-pedidos="" className="flex min-w-0 flex-col items-start gap-2">
        <Banner icone={Hourglass}>{TEXTO_DO_LIMITE_DE_PEDIDOS}</Banner>
        <Button variante="secundario" onClick={aoTentarDeNovo}>
          Pedir de novo
        </Button>
      </div>
    )
  return (
    <p role="alert" data-falha-do-pedido="" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
      {pedidoAnterior ? TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO : MATERIAL_FORA_DE_USO.includes(erro) ? TEXTO_DO_MATERIAL_FORA_DE_USO : MENSAGENS_DE_ERRO[erro]}
    </p>
  )
}
