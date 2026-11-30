import type { MarcaDaFolha } from '@educa/shared'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Sheet } from '../../../components/ui/overlays/Sheet'
import type { ImagemRgba } from './leitor/imagem'
import { OPCOES_DO_LANCAMENTO, TEXTO_DO_ERRO_AO_SALVAR } from './painel-no-papel'

export const TEXTO_DE_ESCOLHER_UMA_OPCAO = 'Escolha uma opção.'
export const TEXTO_DO_RECORTE_QUE_NAO_VEIO = 'Não foi possível mostrar a linha desta questão. Escolha a foto desta folha de novo.'

interface ConferenciaProps {
  /** O nome do aluno como a lista da turma o escreve: o nome acessível do recorte e a primeira linha do painel. */
  readonly nome: string
  /** A posição da questão no caderno, de 1. */
  readonly posicao: number
  /** Qual das questões em dúvida da folha esta é e quantas são: "1 de 2". */
  readonly ordem: number
  readonly total: number
  /** O recorte da linha, RGBA, só na memória da página. Sem ele não há o que conferir, e a escolha não vale. */
  readonly recorte: ImagemRgba | undefined
  readonly salvando: boolean
  /** O gravar que falhou: a mesma frase de toda ação que grava. */
  readonly falhou: boolean
  readonly aoConfirmar: (marca: MarcaDaFolha) => void
  readonly aoFechar: () => void
  readonly focoDeReserva: () => void
}

/**
 * O recorte da linha da folha, pintado num `canvas` **na própria tela**: a imagem nunca vira `toDataURL`, URL de objeto, atributo nem armazenamento do navegador (regra 20; Tech Spec §5, passo 4). O nome acessível diz de quem
 * é a folha e qual é a questão; a imagem em si não tem texto que o leitor de tela alcance, e a escolha de quem enxerga é a mesma de quem não enxerga: a lista de opções.
 */
function RecorteDaLinha({ imagem, nomeAcessivel }: { readonly imagem: ImagemRgba; readonly nomeAcessivel: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const contexto = canvas.current?.getContext('2d')
    if (contexto === null || contexto === undefined) return
    // A cópia é do `ArrayBuffer` do canvas: o `ImageData` não aceita a visão que veio do worker com buffer compartilhável.
    contexto.putImageData(new ImageData(new Uint8ClampedArray(imagem.pixels), imagem.largura, imagem.altura), 0, 0)
  }, [imagem])
  return <canvas ref={canvas} width={imagem.largura} height={imagem.altura} role="img" aria-label={nomeAcessivel} className="block h-auto w-full rounded-controle border-2 border-borda bg-papel" />
}

/**
 * **A conferência da dúvida** (prova-no-papel, 16.0; RF8; Tech Spec §5, passo 4, e §7b; `docs/interface.md` 1.9): o recorte da linha em dúvida e as seis escolhas, A, B, C, D, "Em branco" e "Anulada (conta como erro)". Só o professor
 * escolhe: nenhuma começa marcada, e nada vira marca sem o "Confirmar" dele (a validação humana, D56). Na folha de baixo a 360 px e no painel ao lado no computador, com o foco preso e devolvido a quem abriu.
 *
 * - **Uma questão por vez**: a folha com duas dúvidas abre a segunda depois de "Confirmar" a primeira; quem monta esta tela a remonta por questão (`key`), e a escolha da anterior não passa para a seguinte.
 * - **Sem recorte não há escolha**: o "Confirmar" fica desligado e a tela diz o que fazer.
 * - **Fechar** (o "Fechar" do alto e o Esc) fica livre, também com o gravar no ar (sair nunca é mais difícil que entrar; D59).
 */
export function Conferencia({ nome, posicao, ordem, total, recorte, salvando, falhou, aoConfirmar, aoFechar, focoDeReserva }: ConferenciaProps) {
  const formulario = useId()
  return (
    <Sheet
      titulo="Conferir a folha"
      aoFechar={aoFechar}
      focoDeReserva={focoDeReserva}
      rodape={
        <Button type="submit" form={formulario} disabled={salvando || recorte === undefined} className="min-h-11">
          {salvando ? 'Salvando…' : 'Confirmar'}
        </Button>
      }
    >
      {/* A questão seguinte remonta o formulário, e não a folha de baixo: a escolha da anterior não passa para ela, e o foco do `dialog` não se perde. */}
      <FormularioDaConferencia key={posicao} formulario={formulario} nome={nome} posicao={posicao} ordem={ordem} total={total} recorte={recorte} salvando={salvando} falhou={falhou} aoConfirmar={aoConfirmar} />
    </Sheet>
  )
}

/**
 * O aviso de erro, lido na hora (`role="alert"`) e **trazido à vista**: ele nasce no fim do miolo que rola, e quem toca "Confirmar" no rodapé fixo, com as opções no alto, não veria por que nada aconteceu (13.0, `LancarAMao`).
 * `scrollIntoView?.` porque o jsdom não o tem.
 */
function Alerta({ texto }: { readonly texto: string }) {
  const alerta = useRef<HTMLParagraphElement>(null)
  useEffect(() => void alerta.current?.scrollIntoView?.({ block: 'nearest' }), [])
  return (
    <p ref={alerta} role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
      {texto}
    </p>
  )
}

type FormularioProps = Pick<ConferenciaProps, 'nome' | 'posicao' | 'ordem' | 'total' | 'recorte' | 'salvando' | 'falhou' | 'aoConfirmar'> & { readonly formulario: string }

function FormularioDaConferencia({ formulario, nome, posicao, ordem, total, recorte, salvando, falhou, aoConfirmar }: FormularioProps) {
  const [escolhida, definirEscolhida] = useState<MarcaDaFolha | undefined>(undefined)
  const [faltou, definirFaltou] = useState(false)
  const titulo = useRef<HTMLParagraphElement>(null)
  const raiz = useRef<HTMLFormElement>(null)
  const rotulo = `Questão ${String(posicao)}`

  // A segunda questão em dúvida entra no lugar da primeira: o foco que estava no "Confirmar" dela vai para o título da nova, em vez de se perder.
  useEffect(() => {
    if (ordem > 1) titulo.current?.focus()
  }, [ordem])

  function send(evento: { preventDefault: () => void }): void {
    evento.preventDefault()
    if (escolhida === undefined) {
      definirFaltou(true)
      raiz.current?.querySelector<HTMLElement>('input[type="radio"]')?.focus()
      return
    }
    aoConfirmar(escolhida)
  }

  return (
    <form ref={raiz} id={formulario} noValidate className="flex min-w-0 flex-col gap-4" onSubmit={send}>
      <p ref={titulo} tabIndex={-1} className="min-w-0 font-medium break-words text-tinta">
        {nome}
        {total > 1 ? ` · ${String(ordem)} de ${String(total)}` : ''}
      </p>
      <p className="min-w-0 text-sm break-words text-sutil">Veja a linha da folha e escolha o que o aluno marcou nesta questão.</p>
      {recorte === undefined ? (
        <Alerta texto={TEXTO_DO_RECORTE_QUE_NAO_VEIO} />
      ) : (
        <RecorteDaLinha imagem={recorte} nomeAcessivel={`${rotulo} da folha de ${nome}`} />
      )}
      <fieldset disabled={salvando || recorte === undefined} className="flex min-w-0 flex-col gap-1 rounded-controle border-2 border-borda p-3">
        <legend className="px-1 font-medium">{rotulo}</legend>
        <div className="grid min-w-0 grid-cols-1 gap-x-4 sm:grid-cols-2">
          {OPCOES_DO_LANCAMENTO.map(({ marca, rotulo: texto }) => (
            <label key={marca} className="flex min-h-11 min-w-0 items-center gap-2">
              <input
                type="radio"
                name={`${formulario}-escolha`}
                value={marca}
                checked={escolhida === marca}
                onChange={() => {
                  definirFaltou(false)
                  definirEscolhida(marca)
                }}
                className="h-6 w-6 shrink-0 accent-noite"
              />
              <span className="min-w-0 break-words">{texto}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p role="status" className="min-w-0 text-sm break-words text-sutil empty:hidden">
        {salvando ? 'Salvando as respostas…' : ''}
      </p>
      {faltou && <Alerta texto={TEXTO_DE_ESCOLHER_UMA_OPCAO} />}
      {falhou && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
    </form>
  )
}
