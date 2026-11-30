import type { MarcaDaFolha, MarcaGravada } from '@educa/shared'
import { useId, useRef, useState } from 'react'
import { OPCOES_DO_LANCAMENTO, TEXTO_DE_MARCAR_CADA_QUESTAO, TEXTO_DO_ERRO_AO_SALVAR } from './painel-no-papel'
import { Button } from '../../../components/ui/Button'
import { Sheet } from '../../../components/ui/overlays/Sheet'

interface LancarAMaoProps {
  /** O nome do aluno na tela (com o "(1 de 2)" dos homônimos) e a prova: o que a folha diz de quem e de quê. */
  readonly nomeNaTela: string
  /** Quantas questões a prova tem: uma linha por posição do caderno, de 1 a esse número. */
  readonly questoes: number
  /** O que este painel já gravou para o aluno: a folha abre com isso marcado. Vazio, nada marcado. */
  readonly gravadas: readonly MarcaGravada[]
  readonly salvando: boolean
  /** O salvar que falhou (não o `409`, que é a pergunta): a mesma frase de toda ação que grava. */
  readonly falhou: boolean
  readonly aoSalvar: (marcas: readonly MarcaGravada[]) => void
  readonly aoFechar: () => void
  readonly focoDeReserva: () => void
}

interface QuestaoRowProps {
  readonly posicao: number
  readonly nome: string
  readonly escolhida: MarcaDaFolha | undefined
  /** O aviso de quem tentou salvar sem marcar: a linha diz "falta marcar" em texto, e não só na frase de baixo. */
  readonly faltaMarcar: boolean
  readonly aoEscolher: (marca: MarcaDaFolha) => void
  /** O `id` da primeira opção da linha, para o foco ir a ela quando falta marcar. */
  readonly idDaPrimeira: string
}

/** Uma posição do caderno: A, B, C, D, "Em branco" e "Anulada (conta como erro)", em alvos de 44 px de altura. */
function QuestaoRow({ posicao, nome, escolhida, faltaMarcar, aoEscolher, idDaPrimeira }: QuestaoRowProps) {
  const rotulo = `Questão ${String(posicao)}`
  return (
    <fieldset className="flex min-w-0 flex-col gap-1 rounded-controle border-2 border-borda p-3">
      <legend className="px-1 font-medium">{faltaMarcar ? `${rotulo} · falta marcar` : rotulo}</legend>
      <div className="flex min-w-0 flex-wrap gap-x-4">
        {OPCOES_DO_LANCAMENTO.map(({ marca, rotulo: texto }, indice) => (
          <label key={marca} className="flex min-h-11 min-w-0 items-center gap-2">
            <input
              type="radio"
              name={nome}
              value={marca}
              checked={escolhida === marca}
              onChange={() => aoEscolher(marca)}
              {...(indice === 0 ? { id: idDaPrimeira } : {})}
              className="h-6 w-6 shrink-0 accent-noite"
            />
            <span className="min-w-0 break-words">{texto}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** O `id` da primeira opção de cada linha: é por ele que o formulário a acha para levar o foco. O `name` dos radios é outro, e por isso o `id` não casa com o grupo inteiro. */
function idDaPrimeira(formulario: string, posicao: number): string {
  return `${formulario}-${String(posicao)}-primeira`
}

/** O aviso de erro da folha, lido na hora (`role="alert"`). */
function Alerta({ texto }: { readonly texto: string }) {
  return (
    <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
      {texto}
    </p>
  )
}

function posicoesDe(questoes: number): readonly number[] {
  return Array.from({ length: questoes }, (_, indice) => indice + 1)
}

/**
 * **Lançar à mão** (prova-no-papel, 13.0; RF12; `cenarios.md` §5): na folha de baixo (painel ao lado no computador), uma linha por posição **do caderno do aluno**, com A, B, C, D, "Em branco" e "Anulada (conta
 * como erro)". A tela nunca sabe a versão: as posições são as do papel que o professor tem na mão, e a API as leva à numeração da prova.
 *
 * - **Nenhuma linha começa marcada** (a não ser o que o painel já gravou para este aluno): "Em branco" é uma escolha, e não o que sobra de quem não olhou a linha. Salvar com linha sem marca diz "Marque uma opção em cada
 *   questão." e leva o foco à primeira que falta.
 * - **O que a leitura gravou não é lido do servidor** (a API não tem essa leitura): a folha abre vazia, ou com o que este painel já gravou para o aluno, e o `409` de quem lança outras marcas por cima vira a pergunta "Trocar pelas
 *   suas?" (quem a desenha é o painel). Não há leitura própria, e por isso o "carregando" desta folha é o salvar.
 * - **Cada abertura é uma folha nova**: quem a monta a desmonta ao fechar, e a escolha, o aviso e o erro do aluno anterior não passam para o seguinte.
 * - **Salvar** desliga o botão e as opções enquanto o pedido está no ar, e "Fechar" e Esc continuam livres (sair nunca é mais difícil que entrar; D59).
 * - Nenhuma palavra de nota, conceito ou pontuação: a nota só existe depois da validação humana no lote (D7, D56).
 */
export function LancarAMao({ nomeNaTela, questoes, gravadas, salvando, falhou, aoSalvar, aoFechar, focoDeReserva }: LancarAMaoProps) {
  const formulario = useId()
  const [escolhas, definirEscolhas] = useState<ReadonlyMap<number, MarcaDaFolha>>(() => new Map(gravadas.map(({ posicao, marca }) => [posicao, marca])))
  const [faltou, definirFaltou] = useState(false)
  const raiz = useRef<HTMLFormElement>(null)
  const posicoes = posicoesDe(questoes)

  function escolher(posicao: number, marca: MarcaDaFolha): void {
    definirFaltou(false)
    definirEscolhas((antes) => new Map(antes).set(posicao, marca))
  }

  function send(evento: { preventDefault: () => void }): void {
    evento.preventDefault()
    const marcas: MarcaGravada[] = []
    for (const posicao of posicoes) {
      const marca = escolhas.get(posicao)
      if (marca === undefined) {
        definirFaltou(true)
        const alvo = raiz.current?.elements.namedItem(idDaPrimeira(formulario, posicao))
        if (alvo instanceof HTMLElement) alvo.focus()
        return
      }
      marcas.push({ posicao, marca })
    }
    aoSalvar(marcas)
  }

  return (
    <Sheet
      titulo="Lançar à mão"
      aoFechar={aoFechar}
      focoDeReserva={focoDeReserva}
      rodape={
        <>
          <Button variante="secundario" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button type="submit" form={formulario} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <form ref={raiz} id={formulario} noValidate className="flex min-w-0 flex-col gap-4" onSubmit={send}>
        <p className="min-w-0 font-medium break-words text-tinta">{nomeNaTela}</p>
        <p className="min-w-0 text-sm break-words text-sutil">Marque o que o aluno respondeu em cada questão, na ordem do caderno dele.</p>
        <fieldset disabled={salvando} className="flex min-w-0 flex-col gap-3">
          {posicoes.map((posicao) => (
            <QuestaoRow
              key={posicao}
              posicao={posicao}
              nome={`${formulario}-${String(posicao)}`}
              escolhida={escolhas.get(posicao)}
              faltaMarcar={faltou && !escolhas.has(posicao)}
              aoEscolher={(marca) => escolher(posicao, marca)}
              idDaPrimeira={idDaPrimeira(formulario, posicao)}
            />
          ))}
        </fieldset>
        <p role="status" className="min-w-0 text-sm break-words text-sutil empty:hidden">
          {salvando ? 'Salvando as respostas…' : ''}
        </p>
        {faltou && <Alerta texto={TEXTO_DE_MARCAR_CADA_QUESTAO} />}
        {falhou && <Alerta texto={TEXTO_DO_ERRO_AO_SALVAR} />}
      </form>
    </Sheet>
  )
}
