import { MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA, ROTULO_SEM_HABILIDADE, type ArtefatoResponse, type Discursiva } from '@educa/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { ARTEFATOS_QUERY_KEY } from '../../../api/chaves-do-professor'
import { Button } from '../../../components/ui/Button'
import { FieldError, FormField } from '../../../components/ui/fields/FormField'
import { Textarea } from '../../../components/ui/fields/Textarea'
import { SeletorDeHabilidades } from '../../../components/habilidades/SeletorDeHabilidades'
import { SectionHeader } from '../../../components/ui/Page'
import { CitationChip } from '../../../components/ui/ai/CitationChip'
import { PageThumbnail } from '../../../components/ui/ai/PageThumbnail'
import { titulosDasFontes, type TitulosDosMateriais } from '../../../components/ui/ai/source-labels'
import { TEXTO_DA_RUBRICA_SEM_PAGINA } from './ConteudoDoArtefato'
import { artefatoQueryOptions, escreverDiscursivas, habilidadesDoArtefatoQueryOptions } from './api/artefatos'
import {
  acrescentarCriterio,
  acrescentarNivel,
  conferirDiscursivas,
  discursivaVazia,
  mudarCriterio,
  mudarNivel,
  nomeDoItem,
  MAXIMO_DA_DESCRICAO_DO_NIVEL,
  MAXIMO_DO_TEXTO_MOTIVADOR,
  rascunhoDaDiscursiva,
  removerCriterio,
  removerNivel,
  rotuloDaRubrica,
  rotuloDeRemover,
  rotuloDoEnunciado,
  textoDaFalhaDoEditor,
  textoDoIntervaloDoLimite,
  textoDoLimiteDaResposta,
  falhaMudouOArtefato,
  TEXTO_DO_CRITERIO_A_MAIS,
  TEXTO_DO_NIVEL_A_MAIS,
  TEXTO_DO_ULTIMO_CRITERIO,
  TEXTO_DO_ULTIMO_NIVEL,
  vagasParaDiscursivas,
  vistaDoEditor,
  type CriterioRascunho,
  type DiscursivaRascunho,
  type ErrosDaDiscursiva,
  type ErrosDoCriterio,
  type ErrosDoNivel,
  type ErrosDoFormulario,
  type HabilidadeRascunho,
  type NivelRascunho,
  type VistaDoEditor,
} from './editor-de-discursivas'
import { ROTULO_DE_DEIXAR_SEM_HABILIDADE, ROTULO_DE_TROCAR } from './troca-de-habilidade'

export const TEXTO_DA_ATIVIDADE_MUDOU = 'A atividade foi aplicada ou adaptada enquanto você escrevia, e o que você escreveu não foi salvo.'

/** A habilidade da discursiva, ao lado do enunciado, na leitura: o mesmo texto da questão objetiva. */
function LinhaDaHabilidade({ habilidade }: { habilidade: HabilidadeRascunho | null }) {
  return (
    <p className="min-w-0 text-sm break-words text-sutil">
      {habilidade === null ? (
        <span className="font-medium">{ROTULO_SEM_HABILIDADE}</span>
      ) : (
        <>
          <span className="font-medium">Habilidade {habilidade.codigo}: </span>
          {habilidade.descricao}
        </>
      )}
    </p>
  )
}

interface PropsDaDiscursivaLida {
  readonly discursiva: Discursiva
  readonly numero: number
  readonly materiais: TitulosDosMateriais
  /** Um modelo escreveu o documento: sem página citada, a tela diz. Na atividade escrita à mão não há página para faltar. */
  readonly dizSemPagina: boolean
}

/** Uma discursiva como a professora a lê: o enunciado com a página do material, o limite, a habilidade e a rubrica, critério por critério, na ordem escrita. Sem gabarito, sem nota e sem soma dos níveis (D55, D46). */
function LeituraDaDiscursiva({ discursiva, numero, materiais, dizSemPagina }: PropsDaDiscursivaLida) {
  const redacao = discursiva.formato === 'redacao'
  const { citacao } = discursiva
  return (
    <li data-discursiva={numero} className="flex min-w-0 flex-col gap-3 rounded-cartao border border-linha bg-superficie p-4 lg:p-5">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <p className="min-w-0 flex-1 break-words whitespace-pre-wrap text-tinta">
          <span className="font-semibold">{numero}. </span>
          {redacao && <span className="font-medium">Tema: </span>}
          {discursiva.enunciado}
          {citacao !== undefined && (
            <>
              {' '}
              <CitationChip citacao={citacao} materiais={materiais} />
            </>
          )}
        </p>
        {citacao !== undefined && <PageThumbnail citacao={citacao} materiais={materiais} />}
      </div>
      {citacao === undefined && dizSemPagina && (
        <p data-sem-pagina="" className="min-w-0 text-sm break-words text-sutil">
          {TEXTO_DA_RUBRICA_SEM_PAGINA}
        </p>
      )}
      {discursiva.genero !== undefined && (
        <p className="min-w-0 text-sm break-words text-apoio">
          <span className="font-medium text-tinta">Gênero: </span>
          {discursiva.genero}
        </p>
      )}
      {discursiva.textoMotivador !== undefined && (
        <p className="min-w-0 text-sm break-words whitespace-pre-wrap text-apoio">
          <span className="font-medium text-tinta">Texto motivador: </span>
          {discursiva.textoMotivador}
        </p>
      )}
      <p className="min-w-0 text-sm text-apoio">{textoDoLimiteDaResposta(discursiva.limiteDeCaracteres)}</p>
      <LinhaDaHabilidade habilidade={discursiva.habilidade} />
      <div className="flex min-w-0 flex-col gap-2">
        <p className="font-medium text-tinta">Rubrica</p>
        <ul className="flex min-w-0 flex-col gap-3">
          {discursiva.rubrica.criterios.map((criterio, indice) => (
            <li key={indice} className="flex min-w-0 flex-col gap-1">
              <p className="min-w-0 font-medium break-words text-tinta">
                {indice + 1}. {criterio.nome}
              </p>
              <ol className="flex min-w-0 flex-col gap-1 pl-4 text-sm text-apoio">
                {criterio.niveis.map((nivel, posicao) => (
                  <li key={posicao} className="min-w-0 break-words">
                    <span className="font-medium text-tinta">{nivel.nome}</span>: {nivel.descricao}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      </div>
    </li>
  )
}

interface PropsDaEscolhaDaHabilidade {
  readonly artefatoId: string
  readonly numero: number
  readonly habilidade: HabilidadeRascunho | null
  readonly aoEscolher: (habilidade: HabilidadeRascunho | null) => void
  readonly desligada: boolean
}

/** A habilidade da discursiva no editor: o texto dela, "Trocar", e o seletor da troca da questão objetiva (as candidatas do recorte da turma e da disciplina), com uma escolha só. */
function EscolhaDaHabilidade({ artefatoId, numero, habilidade, aoEscolher, desligada }: PropsDaEscolhaDaHabilidade) {
  const [aberta, definirAberta] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  const candidatas = useQuery({ ...habilidadesDoArtefatoQueryOptions(artefatoId), enabled: aberta })

  function recolher(): void {
    definirAberta(false)
    requestAnimationFrame(() => botao.current?.focus())
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <LinhaDaHabilidade habilidade={habilidade} />
        </div>
        <Button ref={botao} variante="discreto" tamanho="compacto" disabled={desligada} aria-expanded={aberta} aria-label={`${ROTULO_DE_TROCAR} a habilidade da discursiva ${String(numero)}`} onClick={() => definirAberta(true)}>
          {ROTULO_DE_TROCAR}
        </Button>
      </div>
      {aberta && (
        <div className="flex min-w-0 flex-col gap-3 rounded-cartao border border-linha bg-superficie p-3">
          <SeletorDeHabilidades
            rotulo={`Habilidades para a discursiva ${String(numero)}`}
            itens={candidatas.data?.itens}
            carregando={candidatas.isPending}
            erro={candidatas.isError}
            aoTentarDeNovo={() => void candidatas.refetch({ cancelRefetch: false })}
            semComponente={candidatas.data?.semComponente === true}
            selecionados={[]}
            maximo={1}
            aoMudar={(codigos) => {
              const escolhida = candidatas.data?.itens.find((item) => item.codigo === codigos[0])
              if (escolhida !== undefined) {
                aoEscolher({ codigo: escolhida.codigo, descricao: escolhida.descricao })
                recolher()
              }
            }}
            aoFechar={recolher}
          />
          <div className="flex flex-wrap gap-3">
            <Button
              variante="secundario"
              onClick={() => {
                aoEscolher(null)
                recolher()
              }}
            >
              {ROTULO_DE_DEIXAR_SEM_HABILIDADE}
            </Button>
            <Button variante="secundario" onClick={recolher}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** O aviso de limite ou de mínimo de uma ação ("A rubrica tem no máximo 6 critérios."): região `status`, que o leitor de tela anuncia sem tirar o foco do botão. */
function AvisoDaAcao({ id, texto }: { id: string; texto: string | undefined }) {
  return <div role="status">{texto === undefined ? null : <FieldError id={id}>{texto}</FieldError>}</div>
}

type AplicarMudanca = (novo: DiscursivaRascunho | undefined, chaveDoAviso: string, texto: string) => void

interface PropsDoNivel {
  readonly rascunho: DiscursivaRascunho
  readonly criterio: CriterioRascunho
  readonly nivel: NivelRascunho
  readonly numeroDoCriterio: number
  readonly numeroDoNivel: number
  readonly erros: ErrosDoNivel | undefined
  readonly chaveDoAviso: string
  readonly aoMudar: (rascunho: DiscursivaRascunho) => void
  readonly aplicar: AplicarMudanca
}

const DICA_DO_NOME_DO_NIVEL = 'Pode ser um número, como 120. Os níveis valem na ordem em que você os escreve.'

/** Um nível da rubrica: o nome (com a dica no primeiro), a descrição e o "Remover o nível", que diz o mínimo em vez de tirar o segundo. */
function NivelDoFormulario({ rascunho, criterio, nivel, numeroDoCriterio, numeroDoNivel, erros, chaveDoAviso, aoMudar, aplicar }: PropsDoNivel) {
  const sufixo = `${String(numeroDoNivel)} do critério ${String(numeroDoCriterio)}`
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-controle bg-fundo-suave p-3">
      <FormField
        rotulo={`Nome do nível ${sufixo}`}
        {...(numeroDoNivel === 1 ? { dica: DICA_DO_NOME_DO_NIVEL } : {})}
        value={nivel.nome}
        onChange={(evento) => aoMudar(mudarNivel(rascunho, criterio.chave, nivel.chave, { nome: evento.target.value }))}
        erro={erros?.nome}
        autoComplete="off"
      />
      <Textarea
        rotulo={`Descrição do nível ${sufixo}`}
        valor={nivel.descricao}
        aoMudar={(descricao) => aoMudar(mudarNivel(rascunho, criterio.chave, nivel.chave, { descricao }))}
        linhas={2}
        maximo={MAXIMO_DA_DESCRICAO_DO_NIVEL}
        erro={erros?.descricao}
      />
      <Button variante="discreto" tamanho="compacto" className="self-start" onClick={() => aplicar(removerNivel(rascunho, criterio.chave, nivel.chave), chaveDoAviso, TEXTO_DO_ULTIMO_NIVEL)} aria-label={`Remover o nível ${sufixo}`}>
        Remover o nível
      </Button>
    </li>
  )
}

interface PropsDoCriterio {
  readonly rascunho: DiscursivaRascunho
  readonly criterio: CriterioRascunho
  readonly numero: number
  readonly erros: ErrosDoCriterio | undefined
  readonly aviso: string | undefined
  readonly idDoAviso: string
  readonly chaveDoAviso: string
  readonly aoMudar: (rascunho: DiscursivaRascunho) => void
  readonly aplicar: AplicarMudanca
}

/** Um critério da rubrica, em `fieldset` próprio: o nome, os níveis na ordem, o aviso das ações de nível e os botões de acrescentar nível e remover o critério. */
function CriterioDoFormulario({ rascunho, criterio, numero, erros, aviso, idDoAviso, chaveDoAviso, aoMudar, aplicar }: PropsDoCriterio) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-controle border border-linha p-3" aria-describedby={idDoAviso}>
      <legend className="px-1 font-medium text-tinta">Critério {numero}</legend>
      <FormField rotulo={`Nome do critério ${String(numero)}`} value={criterio.nome} onChange={(evento) => aoMudar(mudarCriterio(rascunho, criterio.chave, { ...criterio, nome: evento.target.value }))} erro={erros?.nome} autoComplete="off" />
      <ol className="flex min-w-0 flex-col gap-3">
        {criterio.niveis.map((nivel, posicao) => (
          <NivelDoFormulario key={nivel.chave} rascunho={rascunho} criterio={criterio} nivel={nivel} numeroDoCriterio={numero} numeroDoNivel={posicao + 1} erros={erros?.niveis[posicao]} chaveDoAviso={chaveDoAviso} aoMudar={aoMudar} aplicar={aplicar} />
        ))}
      </ol>
      <AvisoDaAcao id={idDoAviso} texto={aviso} />
      <div className="flex flex-wrap gap-3">
        <Button variante="secundario" onClick={() => aplicar(acrescentarNivel(rascunho, criterio.chave), chaveDoAviso, TEXTO_DO_NIVEL_A_MAIS)} aria-label={`Acrescentar nível ao critério ${String(numero)}`}>
          Acrescentar nível
        </Button>
        <Button variante="discreto" onClick={() => aplicar(removerCriterio(rascunho, criterio.chave), rascunho.chave, TEXTO_DO_ULTIMO_CRITERIO)} aria-label={`Remover o critério ${String(numero)}`}>
          Remover o critério
        </Button>
      </div>
    </fieldset>
  )
}

interface PropsDaRedacao {
  readonly rascunho: DiscursivaRascunho
  readonly erros: ErrosDaDiscursiva | undefined
  readonly aoMudar: (rascunho: DiscursivaRascunho) => void
}

/** O que só a redação tem: o gênero (obrigatório) e o texto motivador (opcional). */
function CamposDaRedacao({ rascunho, erros, aoMudar }: PropsDaRedacao) {
  return (
    <>
      <FormField rotulo="Gênero" obrigatorio dica="O gênero do texto que o aluno escreve, como dissertativo-argumentativo." value={rascunho.genero} onChange={(evento) => aoMudar({ ...rascunho, genero: evento.target.value })} erro={erros?.genero} autoComplete="off" />
      <Textarea rotulo="Texto motivador (opcional)" valor={rascunho.textoMotivador} aoMudar={(textoMotivador) => aoMudar({ ...rascunho, textoMotivador })} linhas={4} maximo={MAXIMO_DO_TEXTO_MOTIVADOR} erro={erros?.textoMotivador} />
    </>
  )
}

/** Uma mudança que o limite recusa vira o aviso da ação (a tela diz o limite); a que passa vira o rascunho novo. */
function mudancaOuAviso(aoMudar: (rascunho: DiscursivaRascunho) => void, aoAvisar: (chave: string, texto: string) => void): AplicarMudanca {
  return (novo, chaveDoAviso, texto) => {
    if (novo === undefined) aoAvisar(chaveDoAviso, texto)
    else aoMudar(novo)
  }
}

interface PropsDoItem {
  readonly rascunho: DiscursivaRascunho
  readonly numero: number
  readonly erros: ErrosDaDiscursiva | undefined
  readonly avisos: Readonly<Record<string, string>>
  readonly artefatoId: string | undefined
  readonly desligado: boolean
  readonly removivel: boolean
  readonly aoMudar: (rascunho: DiscursivaRascunho) => void
  readonly aoAvisar: (chave: string, texto: string) => void
  readonly aoRemover: () => void
}

/** Os campos de uma discursiva ou da redação, com a rubrica: um `fieldset` por critério, rótulo em todo campo e o erro embaixo do campo que o tem. */
function ItemDoFormulario({ rascunho, numero, erros, avisos, artefatoId, desligado, removivel, aoMudar, aoAvisar, aoRemover }: PropsDoItem) {
  const redacao = rascunho.formato === 'redacao'
  const nome = nomeDoItem(rascunho.formato, numero)
  const idDoAvisoDosCriterios = useId()
  const aplicar = mudancaOuAviso(aoMudar, aoAvisar)
  return (
    <fieldset data-item-do-formulario={numero} disabled={desligado} className="flex min-w-0 flex-col gap-4 rounded-cartao border border-linha bg-superficie p-4">
      <legend className="px-1 font-semibold text-tinta">{nome}</legend>
      <Textarea rotulo={rotuloDoEnunciado(rascunho.formato)} valor={rascunho.enunciado} aoMudar={(enunciado) => aoMudar({ ...rascunho, enunciado })} obrigatorio linhas={4} maximo={MAXIMO_DO_ENUNCIADO_DA_DISCURSIVA[rascunho.formato]} erro={erros?.enunciado} />
      {redacao && <CamposDaRedacao rascunho={rascunho} erros={erros} aoMudar={aoMudar} />}
      <FormField
        rotulo="Limite de caracteres da resposta"
        obrigatorio
        type="number"
        inputMode="numeric"
        dica={`O aluno não escreve além dele: ${textoDoIntervaloDoLimite(rascunho.formato)}.`}
        value={rascunho.limite}
        onChange={(evento) => aoMudar({ ...rascunho, limite: evento.target.value })}
        erro={erros?.limite}
      />
      {artefatoId !== undefined && <EscolhaDaHabilidade artefatoId={artefatoId} numero={numero} habilidade={rascunho.habilidade} aoEscolher={(habilidade) => aoMudar({ ...rascunho, habilidade })} desligada={desligado} />}
      <fieldset className="flex min-w-0 flex-col gap-3" aria-describedby={idDoAvisoDosCriterios}>
        <legend className="font-medium text-tinta">{rotuloDaRubrica(rascunho.formato, numero)}</legend>
        {rascunho.criterios.map((criterio, posicao) => {
          const chaveDoAviso = `${rascunho.chave}/${criterio.chave}`
          return <CriterioDoFormulario key={criterio.chave} rascunho={rascunho} criterio={criterio} numero={posicao + 1} erros={erros?.criterios[posicao]} aviso={avisos[chaveDoAviso]} idDoAviso={`${idDoAvisoDosCriterios}-${criterio.chave}`} chaveDoAviso={chaveDoAviso} aoMudar={aoMudar} aplicar={aplicar} />
        })}
        <AvisoDaAcao id={idDoAvisoDosCriterios} texto={avisos[rascunho.chave]} />
        <Button variante="secundario" className="self-start" onClick={() => aplicar(acrescentarCriterio(rascunho), rascunho.chave, TEXTO_DO_CRITERIO_A_MAIS)}>
          Acrescentar critério
        </Button>
      </fieldset>
      {removivel && (
        <Button variante="discreto" className="self-start" onClick={aoRemover} aria-label={`Remover ${nome.toLowerCase()}`}>
          {rotuloDeRemover(rascunho.formato)}
        </Button>
      )}
    </fieldset>
  )
}

interface PropsDoFormulario {
  readonly rascunhos: readonly DiscursivaRascunho[]
  readonly aoMudar: (rascunhos: readonly DiscursivaRascunho[]) => void
  readonly erros: ErrosDoFormulario | undefined
  /** Quantas questões objetivas a atividade já tem: o total das duas passa de 20 e a última discursiva não sai se a atividade ficasse vazia. */
  readonly objetivas: number
  /** Com o artefato já gravado a habilidade se escolhe; na criação ele ainda não existe, e a habilidade fica para o documento. */
  readonly artefatoId: string | undefined
  readonly desligado: boolean
  /** A redação vem sozinha: só o formulário de discursivas acrescenta outra. */
  readonly podeAcrescentar: boolean
}

/**
 * A lista de discursivas do editor e da criação à mão (`techspec.md` §9): cada uma com os campos e a rubrica de 1 a 6 critérios, com 2 a 6 níveis, e o erro no campo. O limite de uma ação (o 7º critério, o 7º nível, o último
 * critério) não esconde nem desliga o botão: ele diz o limite, numa região `status`.
 */
export function FormularioDeDiscursivas({ rascunhos, aoMudar, erros, objetivas, artefatoId, desligado, podeAcrescentar }: PropsDoFormulario) {
  const [avisos, definirAvisos] = useState<Readonly<Record<string, string>>>({})
  const vagas = vagasParaDiscursivas(objetivas, rascunhos.length)
  const mudar = (novos: readonly DiscursivaRascunho[]): void => {
    definirAvisos({})
    aoMudar(novos)
  }
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {rascunhos.map((rascunho, indice) => (
        <ItemDoFormulario
          key={rascunho.chave}
          rascunho={rascunho}
          numero={objetivas + indice + 1}
          erros={erros?.itens[indice]}
          avisos={avisos}
          artefatoId={artefatoId}
          desligado={desligado}
          removivel={rascunho.formato === 'discursiva' && (rascunhos.length > 1 || objetivas > 0)}
          aoMudar={(novo) => mudar(rascunhos.map((atual) => (atual.chave === rascunho.chave ? novo : atual)))}
          aoAvisar={(chave, texto) => definirAvisos({ [chave]: texto })}
          aoRemover={() => mudar(rascunhos.filter((atual) => atual.chave !== rascunho.chave))}
        />
      ))}
      {podeAcrescentar && (
        <Button variante="secundario" className="self-start" disabled={desligado || vagas === 0} onClick={() => mudar([...rascunhos, discursivaVazia('discursiva')])}>
          Acrescentar discursiva
        </Button>
      )}
      {podeAcrescentar && vagas === 0 && <p className="text-sm text-sutil">A atividade já tem as 20 questões que cabem.</p>}
      {erros?.geral !== undefined && (
        <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
          {erros.geral}
        </p>
      )}
    </div>
  )
}

interface PropsDaLeitura {
  readonly vista: VistaDoEditor
  readonly mudou: boolean
  readonly materiais: TitulosDosMateriais
  readonly dizSemPagina: boolean
}

/** A leitura: o aviso de que a atividade mudou enquanto a professora escrevia, a frase do porquê de estar fechada, e cada discursiva com a rubrica. */
function LeituraDasDiscursivas({ vista, mudou, materiais, dizSemPagina }: PropsDaLeitura) {
  return (
    <>
      {mudou && (
        <p role="status" className="min-w-0 rounded-controle bg-info-cx p-3 break-words text-info">
          {TEXTO_DA_ATIVIDADE_MUDOU}
        </p>
      )}
      {vista.motivo !== undefined && <p className="min-w-0 text-sm break-words text-sutil">{vista.motivo}</p>}
      {vista.discursivas.length > 0 && (
        <ol className="flex min-w-0 flex-col gap-4">
          {vista.discursivas.map((discursiva, indice) => (
            <LeituraDaDiscursiva key={indice} discursiva={discursiva} numero={vista.objetivas + indice + 1} materiais={materiais} dizSemPagina={dizSemPagina} />
          ))}
        </ol>
      )}
    </>
  )
}

interface PropsDoFormularioDoEditor {
  readonly rascunhos: readonly DiscursivaRascunho[]
  readonly aoMudar: (rascunhos: readonly DiscursivaRascunho[]) => void
  readonly erros: ErrosDoFormulario | undefined
  readonly objetivas: number
  readonly artefatoId: string
  readonly salvando: boolean
  readonly falha: string
  readonly tituloRef: RefObject<HTMLHeadingElement | null>
  readonly aoSalvar: () => void
  readonly aoCancelar: () => void
}

/** O formulário do editor: o aviso de que nada muda para a turma antes de salvar, os campos, a falha de salvar (que deixa o que foi escrito) e os dois botões, "Salvar" o único cheio. */
function FormularioDoEditor({ rascunhos, aoMudar, erros, objetivas, artefatoId, salvando, falha, tituloRef, aoSalvar, aoCancelar }: PropsDoFormularioDoEditor) {
  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault()
        aoSalvar()
      }}
      className="flex min-w-0 flex-col gap-4"
    >
      <h3 ref={tituloRef} tabIndex={-1} className="text-sm font-medium text-sutil">
        Editando. Nada muda para a turma enquanto você não salvar.
      </h3>
      <FormularioDeDiscursivas rascunhos={rascunhos} aoMudar={aoMudar} erros={erros} objetivas={objetivas} artefatoId={artefatoId} desligado={salvando} podeAcrescentar={rascunhos.every((rascunho) => rascunho.formato === 'discursiva')} />
      <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro empty:hidden">
        {falha}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar'}
        </Button>
        <Button variante="secundario" disabled={salvando} onClick={aoCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

/** O foco do editor: ao abrir vai ao título dele; ao fechar volta ao botão que o abriu, no render que o religa. */
function useFocoDoEditor(aberto: boolean) {
  const botaoDeEditar = useRef<HTMLButtonElement>(null)
  const tituloDoEditor = useRef<HTMLHeadingElement>(null)
  const focoPendente = useRef(false)
  const abrindo = useRef(false)
  useEffect(() => {
    if (aberto && abrindo.current) {
      abrindo.current = false
      tituloDoEditor.current?.focus()
    }
    if (!aberto && focoPendente.current) {
      focoPendente.current = false
      botaoDeEditar.current?.focus()
    }
  }, [aberto])
  /** O editor vai abrir: o foco vai ao título dele assim que ele aparece. */
  const levarFocoAoTitulo = (): void => {
    abrindo.current = true
  }
  /** O editor vai fechar: o foco volta ao botão que o abriu, no render que o religa. */
  const devolverFocoAoBotao = (): void => {
    focoPendente.current = true
  }
  return { botaoDeEditar, tituloDoEditor, levarFocoAoTitulo, devolverFocoAoBotao }
}

/**
 * As discursivas e a rubrica no artefato aberto (discursiva-e-redacao, 11.0; RF1, RF3a, RF4; `docs/interface.md` 1.10): a leitura de cada uma e, **até a atividade ir à turma ou ganhar versão adaptada**, o editor, com o `PUT` da lista
 * inteira. Depois disso (ou na versão adaptada), só leitura, com a frase do porquê: a rubrica fica fixa a partir do primeiro aluno (RF7). O que o Assistente gerou antes da aplicação a professora lê e edita aqui; o editor não pede nada a
 * modelo, e nada daqui toca texto de aluno (D55).
 */
export function EditorDeDiscursivas({ artefato }: { artefato: ArtefatoResponse }) {
  const cliente = useQueryClient()
  const idDoTitulo = useId()
  const [rascunhos, definirRascunhos] = useState<readonly DiscursivaRascunho[] | undefined>(undefined)
  const [tentou, definirTentou] = useState(false)
  const [mudou, definirMudou] = useState(false)
  const foco = useFocoDoEditor(rascunhos !== undefined)

  const salvar = useMutation({
    mutationFn: (discursivas: Parameters<typeof escreverDiscursivas>[1]) => escreverDiscursivas(artefato.id, discursivas),
    onSuccess: (gravado) => {
      cliente.setQueryData(artefatoQueryOptions(artefato.id).queryKey, gravado)
      void cliente.invalidateQueries({ queryKey: ARTEFATOS_QUERY_KEY })
      foco.devolverFocoAoBotao()
      definirRascunhos(undefined)
    },
    onError: (erro) => {
      // Aplicada ou adaptada por outra aba enquanto a tela estava aberta: a leitura é refeita, o editor fecha e a frase diz que nada foi salvo.
      if (falhaMudouOArtefato(erro)) {
        void cliente.invalidateQueries({ queryKey: artefatoQueryOptions(artefato.id).queryKey })
        definirMudou(true)
        definirRascunhos(undefined)
        salvar.reset()
      }
    },
  })

  const vista = vistaDoEditor(artefato)
  if (vista === undefined) return null
  const editando = rascunhos !== undefined && vista.motivo === undefined
  const { discursivas: guardadas, objetivas } = vista

  const entrarNaEdicao = (): void => {
    salvar.reset()
    definirMudou(false)
    definirTentou(false)
    foco.levarFocoAoTitulo()
    definirRascunhos(guardadas.length === 0 ? [discursivaVazia('discursiva')] : guardadas.map(rascunhoDaDiscursiva))
  }

  const largarEdicao = (): void => {
    salvar.reset()
    foco.devolverFocoAoBotao()
    definirRascunhos(undefined)
  }

  const confirmarSalvar = (): void => {
    if (rascunhos === undefined || salvar.isPending) return
    definirTentou(true)
    const lido = conferirDiscursivas(rascunhos, objetivas)
    if (lido.pedido !== undefined) salvar.mutate(lido.pedido)
  }

  return (
    <section aria-labelledby={idDoTitulo} data-editor-de-discursivas="" className="flex min-w-0 flex-col gap-3">
      <SectionHeader
        id={idDoTitulo}
        titulo={vista.titulo}
        {...(editando ? {} : { apoio: vista.apoio })}
        {...(editando || vista.motivo !== undefined ? {} : { acao: <BotaoDeEditar botaoRef={foco.botaoDeEditar} rotulo={vista.rotuloDoBotao} aoClicar={entrarNaEdicao} /> })}
      />
      {editando ? (
        <FormularioDoEditor
          rascunhos={rascunhos}
          aoMudar={definirRascunhos}
          erros={tentou ? conferirDiscursivas(rascunhos, objetivas).erros : undefined}
          objetivas={objetivas}
          artefatoId={artefato.id}
          salvando={salvar.isPending}
          falha={salvar.isError ? textoDaFalhaDoEditor(salvar.error) : ''}
          tituloRef={foco.tituloDoEditor}
          aoSalvar={confirmarSalvar}
          aoCancelar={largarEdicao}
        />
      ) : (
        <LeituraDasDiscursivas vista={vista} mudou={mudou} materiais={titulosDasFontes(artefato.fontes)} dizSemPagina={vista.dizSemPagina} />
      )}
    </section>
  )
}

function BotaoDeEditar({ botaoRef, rotulo, aoClicar }: { botaoRef: RefObject<HTMLButtonElement | null>; rotulo: string; aoClicar: () => void }) {
  return (
    <Button ref={botaoRef} variante="secundario" tamanho="compacto" onClick={aoClicar}>
      {rotulo}
    </Button>
  )
}
