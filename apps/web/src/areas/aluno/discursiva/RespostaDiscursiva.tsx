import type { DiscursivaDaProva } from '@educa/shared'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, ChevronDown, ChevronRight } from 'lucide-react'
import { useEffect, useId, useState, useSyncExternalStore, type Ref } from 'react'
import { euQueryOptions } from '../../../api/eu'
import { Button } from '../../../components/ui/Button'
import { FIELD_BOX } from '../../../components/ui/fields/field-styles'
import { MEDIA_LG, useMediaQuery } from '../../../components/ui/media-query'
import { AVISO_DE_OUTRA_JANELA } from '../atividade'
import { gravadorDaAtividade } from '../fila-de-respostas'
import {
  falhaDefinitivaDoTexto,
  limitarOTexto,
  marcaDoTexto,
  TEXTO_DA_FALHA_DO_TEXTO,
  TEXTO_DA_MARCA_DO_TEXTO,
  textoDoContador,
  type EstadoDoTexto,
  type EstadoDosTextos,
  type GravadorDeTexto,
} from './resposta-discursiva'

/**
 * O texto da discursiva e da redação na tela do aluno (discursiva-e-redacao, 12.0; RF8, RF9, RF10; `docs/interface.md` §1.10, "O aluno"). **A IA não lê nem comenta nada aqui** (D55; regra 70, item 2a): não há "Pedir ajuda ao Tutor" na
 * discursiva, e o campo não tem `onPaste`, porque colar não é vedado nem avisado (D57: o vedado é testado, e o que não é vedado não ganha aviso).
 *
 * A regra de quando o texto vai ao servidor mora em `resposta-discursiva.ts`; "Resposta salva" só aparece com a confirmação dele, e nunca com o aviso de outra janela.
 */

/** Liga a atividade ao gravador do texto: o aluno da sessão (o espelho só volta para ele) e o que o servidor tem de mais novo. O relógio do servidor, de que a cadência do último minuto depende, é da prova em foco (`gravador.usarTempo`). */
export function useGravadorDaProva(atividadeAplicadaId: string, discursivas: readonly DiscursivaDaProva[] | undefined): { readonly gravador: GravadorDeTexto; readonly textos: EstadoDosTextos } {
  const cliente = useQueryClient()
  const gravador = gravadorDaAtividade(cliente, atividadeAplicadaId)
  const textos = useSyncExternalStore(gravador.assinar, gravador.read)
  // Quem é o aluno da sessão, lido do cache (a casca é quem busca o `/v1/eu`): o texto que o servidor ainda não confirmou e ficou no espelho (o F5, a sessão vencida) volta e sai, só com o mesmo aluno.
  const alunoDaSessao = useQuery({ ...euQueryOptions, enabled: false }).data?.usuarioId
  useEffect(() => {
    gravador.hidratar()
  }, [alunoDaSessao, gravador])
  useEffect(() => {
    if (discursivas !== undefined) gravador.adotar(discursivas)
  }, [discursivas, gravador])
  return { gravador, textos }
}

function Rubrica({ rubrica }: { readonly rubrica: NonNullable<DiscursivaDaProva['rubrica']> }) {
  const [aberta, definirAberta] = useState(false)
  const id = useId()
  return (
    <section aria-label="Rubrica" data-rubrica={aberta ? 'aberta' : 'recolhida'} className="flex min-w-0 flex-col gap-2">
      <Button variante="secundario" aria-expanded={aberta} aria-controls={id} onClick={() => definirAberta(!aberta)} className="self-start">
        {aberta ? <ChevronDown aria-hidden="true" size={18} className="shrink-0" /> : <ChevronRight aria-hidden="true" size={18} className="shrink-0" />}
        {aberta ? 'Esconder a rubrica' : 'Ver a rubrica'}
      </Button>
      {aberta && (
        <div id={id} className="flex min-w-0 flex-col gap-3">
          {rubrica.criterios.map((criterio, posicao) => (
            // Dois critérios podem ter o mesmo nome: a posição na rubrica, que não muda, desempata a chave.
            <div key={`${String(posicao)}:${criterio.nome}`} className="flex min-w-0 flex-col gap-1.5 rounded-controle border border-linha p-3">
              <h3 className="min-w-0 text-base font-semibold break-words text-tinta">{criterio.nome}</h3>
              <ul className="flex min-w-0 flex-col gap-1">
                {criterio.niveis.map((nivel) => (
                  <li key={nivel.nome} className="min-w-0 text-base break-words text-apoio">
                    <span className="font-semibold text-tinta">{nivel.nome}</span>: {nivel.descricao}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

interface PropsDaResposta {
  readonly discursiva: DiscursivaDaProva
  /** A posição, a partir de 1, em que o aluno vê o item: a mesma de `numero`, porque as discursivas vêm depois das objetivas, na ordem escrita. */
  readonly posicao: number
  readonly item: EstadoDoTexto | undefined
  /** O texto que a tela mostra: o desta janela, ou o da prova lida enquanto o gravador não a adotou. */
  readonly texto: string
  readonly gravador: GravadorDeTexto
  readonly emProva: boolean
  readonly ampliada: boolean
  /** O título do item, que recebe o foco ao trocar de questão. */
  readonly enunciadoRef: Ref<HTMLHeadingElement>
  /** Na prova em tela de foco, a partir de 1024 px a página não rola: o enunciado e a rubrica rolam por dentro, e o campo ocupa o resto. */
  readonly contida: boolean
}

type PropsDoEnunciado = Pick<PropsDaResposta, 'discursiva' | 'posicao' | 'ampliada' | 'enunciadoRef'>

/** O enunciado; na redação, o tema, o gênero e o texto motivador. A rubrica vem logo abaixo, recolhida. */
function Enunciado({ discursiva, posicao, ampliada, enunciadoRef }: PropsDoEnunciado) {
  return (
    <>
      {discursiva.formato === 'redacao' && <p className="text-sm font-semibold text-sutil">Tema</p>}
      <h2 ref={enunciadoRef} tabIndex={-1} className={`min-w-0 rounded-controle leading-relaxed font-normal break-words whitespace-pre-wrap text-tinta ${ampliada ? 'text-2xl' : 'text-[1.0625rem]'}`}>
        <span className="sr-only">Questão {posicao}: </span>
        {discursiva.enunciado}
      </h2>
      {discursiva.genero !== undefined && (
        <p className="min-w-0 text-base break-words text-apoio">
          <span className="font-semibold text-tinta">Gênero:</span> {discursiva.genero}
        </p>
      )}
      {discursiva.textoMotivador !== undefined && (
        <section aria-label="Texto motivador" className="flex min-w-0 flex-col gap-1 rounded-controle bg-realce-suave p-3">
          <h3 className="text-sm font-semibold text-sutil">Texto motivador</h3>
          <p className={`min-w-0 leading-relaxed break-words whitespace-pre-wrap text-tinta ${ampliada ? 'text-xl' : 'text-base'}`}>{discursiva.textoMotivador}</p>
        </section>
      )}
      {discursiva.rubrica !== undefined && <Rubrica rubrica={discursiva.rubrica} />}
    </>
  )
}

/**
 * O que a tela diz do texto: "Salvando…", "Resposta salva", a falha e o aviso de outra janela. Sempre na tela, mesmo vazia: é região de status. Na prova em foco, "Salvando…" e "Resposta salva" são anunciados pela faixa do topo; a
 * falha e o aviso de outra janela, que a faixa não diz, têm a região de status deles.
 */
function EstadoDoTextoNaTela({ id, item, emProva }: { readonly id: string; readonly item: EstadoDoTexto | undefined; readonly emProva: boolean }) {
  const marca = marcaDoTexto(item)
  const falha = item?.falha
  const avisos = (
    <>
      {falha !== undefined && <span className="min-w-0 break-words text-erro">{TEXTO_DA_FALHA_DO_TEXTO[falha]}</span>}
      {item?.alterada === true && <span className="min-w-0 break-words text-apoio">{AVISO_DE_OUTRA_JANELA}</span>}
    </>
  )
  return (
    <div {...(emProva ? {} : { role: 'status' })} id={id} data-resposta={marca} className="flex min-h-6 min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-base">
      {marca === 'salva' && (
        <span className="inline-flex min-w-0 items-center gap-1.5 text-ok">
          <Check aria-hidden="true" size={18} strokeWidth={2.4} className="shrink-0" />
          {TEXTO_DA_MARCA_DO_TEXTO.salva}
        </span>
      )}
      {marca === 'salvando' && <span className="text-sutil">{TEXTO_DA_MARCA_DO_TEXTO.salvando}</span>}
      {emProva ? (
        <div role="status" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          {avisos}
        </div>
      ) : (
        avisos
      )}
    </div>
  )
}

type PropsDoCampo = Pick<PropsDaResposta, 'discursiva' | 'item' | 'texto' | 'gravador' | 'emProva' | 'ampliada' | 'contida'>

/** O campo, o contador e o estado. O campo não tem `onPaste`: colar não é vedado nem avisado (D57). */
function CampoDoTexto({ discursiva, item, texto, gravador, emProva, ampliada, contida }: PropsDoCampo) {
  const id = useId()
  const falha = item?.falha
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${contida ? 'lg:min-h-0' : 'lg:sticky lg:top-4 lg:self-start'}`}>
      <label htmlFor={`${id}-campo`} className="text-base font-semibold text-tinta">
        {discursiva.formato === 'redacao' ? 'Sua redação' : 'Sua resposta'}
      </label>
      <textarea
        id={`${id}-campo`}
        value={texto}
        readOnly={item !== undefined && falhaDefinitivaDoTexto(item)}
        autoComplete="off"
        lang="pt-BR"
        // O `maxLength` conta unidades UTF-16, o dobro do limite no pior caso (o emoji conta 2): quem decide é `limitarOTexto`, por pontos de código, como a API.
        maxLength={discursiva.limiteDeCaracteres * 2}
        aria-describedby={`${id}-contador ${id}-estado`}
        onChange={(evento) => gravador.digitar(discursiva.numero, limitarOTexto(evento.target.value, discursiva.limiteDeCaracteres))}
        onBlur={() => gravador.sair(discursiva.numero)}
        // A caixa do campo do produto (`FIELD_BOX`: borda de 2 px, fundo `campo`, foco colado), que vira `fundo-suave` na recusa definitiva. Com a falha aberta, o campo ainda tem 8 rem para escrever.
        className={`w-full min-w-0 flex-1 p-3 read-only:bg-fundo-suave read-only:text-apoio ${FIELD_BOX} ${contida ? 'min-h-48 lg:min-h-32 lg:resize-none' : 'min-h-64'} ${ampliada ? 'text-xl' : 't-corpo'}`}
      />
      <p id={`${id}-contador`} data-contador="" className="text-sm text-sutil">
        {textoDoContador(texto, discursiva.limiteDeCaracteres)}
      </p>
      <EstadoDoTextoNaTela id={`${id}-estado`} item={item} emProva={emProva} />
      {(falha === 'passageira' || falha === 'tempo_pode_ter_acabado') && (
        <Button variante="secundario" onClick={gravador.tryAgora} className="self-start">
          Tentar salvar agora
        </Button>
      )}
    </div>
  )
}

/** O corpo do cartão do item discursivo: o enunciado e a rubrica de um lado, o campo do outro. Sem "Pedir ajuda ao Tutor" (RF10). */
export function RespostaDiscursiva({ contida, ...props }: PropsDaResposta) {
  // A coluna do enunciado rola por dentro quando a página não rola: o leitor de tela e o teclado precisam alcançá-la, e por isso ela ganha nome e foco.
  const colunaRola = useMediaQuery(MEDIA_LG) && contida
  return (
    <div className={`grid min-w-0 gap-4 lg:grid-cols-2 ${contida ? 'lg:min-h-0 lg:flex-1' : ''}`}>
      <div
        {...(colunaRola ? { role: 'group', 'aria-label': 'Enunciado e rubrica', tabIndex: 0 } : {})}
        className={`flex min-w-0 flex-col gap-3 ${contida ? 'lg:min-h-0 lg:overflow-y-auto lg:pr-1' : ''}`}
      >
        <Enunciado discursiva={props.discursiva} posicao={props.posicao} ampliada={props.ampliada} enunciadoRef={props.enunciadoRef} />
      </div>
      <CampoDoTexto discursiva={props.discursiva} item={props.item} texto={props.texto} gravador={props.gravador} emProva={props.emProva} ampliada={props.ampliada} contida={contida} />
    </div>
  )
}
