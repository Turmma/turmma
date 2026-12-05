import type { AtencaoDaTurmaResponse } from '@educa/shared'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { useLocation, useSearch } from 'wouter'
import { alunosDaTurmaQueryOptions } from '../../../api/alunos-da-turma'
import { aoTrocarDeSessao } from '../../../api/sessao'
import { TEXTO_DO_ALUNO_QUE_SAIU_DA_TURMA } from '../../../api/senha-provisoria/senha-provisoria'
import { desempenhoDaTurmaQueryOptions } from '../atividades/api/atividades'
import { Button } from '../../../components/ui/Button'
import { StatusAnnouncement } from '../../../components/dialogs'
import { DialogoDaSenhaProvisoria } from '../../../components/senha-provisoria/DialogoDaSenhaProvisoria'
import { ITENS_DA_LINHA_DA_SENHA_PROVISORIA } from '../../../components/senha-provisoria/itens-do-menu'
import { Menu } from '../../../components/ui/overlays/Menu'
import { useDialogState } from '../../../components/ui/overlays/dialog-state'
import { LoadingState, ErrorState, EmptyState } from '../../../components/states/index'
import { ListaDePedidos } from '../../../components/pedidos/ListaDePedidos'
import { Table } from '../../../components/ui/Table'
import { SectionHeader } from '../../../components/ui/Page'
import { formatQuantity } from '../../../format'
import { convitePedido, enderecoSemOConvite, turmaIndisponivel } from './acesso/acesso-da-turma'
import { AcessoDaTurma } from './acesso/AcessoDaTurma'
import { useAtencaoDaTurma } from './api/atencao'
import FichaDoAluno from './FichaDoAluno'
import { buildLinhas, NOTA_DA_QUESTAO_SEM_HABILIDADE, hasQuestaoSemHabilidade, textoDosAcertos, textoPorHabilidade, type LeituraDosAcertos } from './alunos-da-turma'
import {
  REGRA_DA_ATENCAO,
  TEXTO_DA_ATENCAO_QUE_CARREGA,
  TEXTO_DA_ATENCAO_QUE_FALHOU,
  TEXTO_DO_CORTE_DA_ATENCAO,
  TEXTO_SEM_NINGUEM_EM_ATENCAO,
  textoDeAbrirAFicha,
  textoDoMotivo,
  TITULO_DA_ATENCAO,
  TITULO_SEM_NINGUEM_EM_ATENCAO,
} from './textos-da-atencao'

type EscolaDaSessao = Parameters<typeof AcessoDaTurma>[0]['escola']

/** O aluno da ficha aberta: a turma em que foi aberta, quem é e de qual seção veio, para onde o foco volta se o nome sair da tela. */
interface FichaAberta {
  readonly turmaId: string
  readonly alunoId: string
  readonly nome: string
  readonly secao: 'atencao' | 'alunos'
}

interface PropsDosAlunos {
  readonly turmaId: string
  readonly turmaNome: string
  readonly escola: EscolaDaSessao
  /** A leitura dos pedidos ou a da lista de nomes deixou de achar a turma: a página inteira sai, e quem a tira é a `Turma` (regra 10, item 6). */
  readonly aoPerderATurma: () => void
}

/**
 * A aba Alunos da turma aberta (`docs/interface.md` 11.1; telas do professor, 12.0 e 13.0; RF18, RF19, RF21; D34, D46, D69): o
 * acesso da sala (um resumo e o botão "Convidar alunos", que abre o diálogo), os pedidos de nome que a professora aprova ou
 * recusa, quem precisa de atenção e, abaixo, **os alunos da turma em ordem de nome, com os acertos de cada um nas correções
 * aprovadas**.
 *
 * - **O endereço pode pedir o diálogo** (`?aba=alunos&convidar=1`, para onde "Gerar o acesso" leva depois de confirmar a turma): ele
 *   abre uma vez, e fechar tira o pedido do endereço (`replace`), sem passo no histórico. Sem o pedido, o botão abre o diálogo e o
 *   endereço não muda. O endereço nunca leva token, link nem código (regra 20, item 8).
 *
 * - **A lista de nomes** é `GET /v1/turmas/:id/alunos`, lida de cem em cem. A API a entrega em ordem de id, e a tela reordena por
 *   nome **tudo o que já foi lido**, também depois de "Ver mais". Dois alunos com o mesmo nome são duas linhas.
 * - **Os acertos** são os do desempenho, só de lote aprovado. O aluno sem correção aprovada diz isso ("Sem correção aprovada"), e
 *   não "0 de 0". Quem saiu da turma entre as duas leituras (transferido, ou com o acesso desativado) aparece como "Saiu da turma",
 *   sem número, e só quando a lista foi lida até o fim: antes disso ele pode estar numa página que não chegou.
 * - **"Precisam de atenção"** (atencao-na-turma, 9.0; RF1; D88), acima de "Por aluno": a regra escrita e um item por aluno, na ordem de
 *   nome em que a API manda, com cada motivo em texto, sem cor de erro. A leitura é própria: carrega, falha e fica vazia sem tirar
 *   "Por aluno" da tela, e a releitura que falha deixa a lista que já estava.
 * - **A ficha do aluno** (atencao-na-turma, 10.0; RF2) abre pelo nome, nas duas seções, num painel ao lado (`FichaDoAluno`). O aluno aberto
 *   mora no estado desta aba, nunca no endereço; trocar de sessão (a escola do seletor, D87) ou de turma fecha a ficha. Ao fechar, o foco volta ao
 *   nome, e com ele fora da tela, ao título da seção de onde a ficha veio.
 * - **Não é ranking, e a tela não ordena por acerto**: não há controle de ordem, nem média, nem busca por nome, nem selo de adaptação
 *   por aluno, nem a conversa dele (F6, D35, D64, D70). A tabela "Por aluno" não leva situação nem marca de atenção.
 * - **O menu da linha** ("Ações") tem "Gerar senha provisória" para o aluno que está na turma (acesso-e-convites, 12.0; RF13, RF18): ele abre a confirmação, que lê o aluno
 *   (nome, turma, matrícula) fora do cache de consultas e mostra a senha uma vez (`DialogoDaSenhaProvisoria`). O aluno que saiu da turma não tem o menu. A confirmação que
 *   descobre que o aluno não está mais na turma fecha, diz o aviso e lê a lista de novo.
 * - A falha dos acertos não tira os nomes da tela: a lista é o que a professora veio ver, e o erro dos acertos vem sozinho, com o
 *   seu "Tentar de novo".
 */
export default function AlunosDaTurma({ turmaId, turmaNome, escola, aoPerderATurma }: PropsDosAlunos) {
  const tituloDoAcesso = useRef<HTMLHeadingElement>(null)
  const [caminho, navegar] = useLocation()
  const busca = useSearch()
  const alunos = useInfiniteQuery(alunosDaTurmaQueryOptions(turmaId))
  const desempenho = useQuery(desempenhoDaTurmaQueryOptions(turmaId))
  const atencao = useAtencaoDaTurma(turmaId)
  const idDosAlunos = useId()
  const [ficha, definirFicha] = useState<FichaAberta | undefined>(undefined)
  const tituloDaAtencao = useRef<HTMLHeadingElement>(null)
  const tituloDosAlunos = useRef<HTMLHeadingElement>(null)
  // A senha provisória: o diálogo aberto leva o id do aluno, fotografado na abertura, e o aviso do aluno que saiu da turma enquanto a confirmação estava aberta.
  const dialogo = useDialogState<'provisoria', string>()
  const aberta = dialogo.aberta
  const [aviso, definirAviso] = useState('')
  const botaoDeVerMais = useRef<HTMLButtonElement>(null)
  const fimDaLista = useRef<HTMLParagraphElement>(null)
  // "Ver mais" já está no ar: o segundo clique no mesmo instante, antes de o botão desligar, não pede a mesma página outra vez.
  const lendoMais = useRef(false)
  // O que acorda o efeito do foco: só existe depois da leitura da página seguinte.
  const [pedidoDeFoco, definirPedidoDeFoco] = useState(0)

  const lidos = alunos.data?.pages.flatMap((pagina) => pagina.itens) ?? []
  const listaLida = alunos.data !== undefined
  const listaCompleta = listaLida && !alunos.hasNextPage
  const linhas = buildLinhas(lidos, desempenho.data, listaCompleta)
  const leituraDosAcertos: LeituraDosAcertos = desempenho.data !== undefined ? 'lida' : desempenho.isError ? 'falhou' : 'lendo'

  // A lista de nomes deixou de achar a turma: vale como a leitura dos pedidos que deixa de achá-la.
  const semATurma = turmaIndisponivel(alunos.error)
  useEffect(() => {
    if (semATurma) aoPerderATurma()
  }, [semATurma, aoPerderATurma])

  // "Ver mais" troca o botão por ele mesmo, ou pelo fim da lista: o foco não pode ficar no que saiu da tela (regra 50, item 11).
  // Na montagem ainda não há botão nem frase: não há o que focar.
  useEffect(() => {
    if (document.activeElement !== null && document.activeElement !== document.body) return
    ;(botaoDeVerMais.current ?? fimDaLista.current)?.focus()
  }, [pedidoDeFoco])

  // A escola trocada no seletor (D87), ou o fim da sessão, fecha a ficha: a pessoa e a escola seguintes não a herdam.
  useEffect(() => aoTrocarDeSessao(() => definirFicha(undefined)), [])
  // A ficha é da turma em que foi aberta: com outra turma na aba, ela sai, e não pede o aluno de uma na outra.
  if (ficha !== undefined && ficha.turmaId !== turmaId) definirFicha(undefined)

  function openFicha(alunoId: string, nome: string, secao: FichaAberta['secao']): void {
    definirFicha({ turmaId, alunoId, nome, secao })
  }

  function openProvisoria(usuarioId: string): void {
    definirAviso('')
    dialogo.open('provisoria', usuarioId)
  }

  async function verMais(): Promise<void> {
    if (lendoMais.current) return
    lendoMais.current = true
    try {
      await alunos.fetchNextPage()
    } finally {
      lendoMais.current = false
      definirPedidoDeFoco((n) => n + 1)
    }
  }

  // Os acertos só vão a um vazio quando chegaram: o aluno que o desempenho traz e a lista não pode ainda estar a caminho.
  const vazio = listaCompleta && linhas.length === 0 && !desempenho.isPending
  const quemSaiu = linhas.filter((linha) => linha.situacao === 'fora_da_turma').length

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <AcessoDaTurma
        turmaId={turmaId}
        escola={escola}
        titulo={tituloDoAcesso}
        convidarPeloEndereco={convitePedido(busca)}
        aoFecharOConvite={() => {
          if (convitePedido(busca)) navegar(enderecoSemOConvite(caminho, busca), { replace: true })
        }}
      />
      <ListaDePedidos
        turma={{ id: turmaId, nome: turmaNome }}
        quem="professor"
        vazio={{
          titulo: 'Nenhum pedido esperando',
          descricao: 'Os pedidos aparecem aqui quando os alunos entram pelo link da sala ou pelo código da turma e pedem o nome. Confira se o acesso dos alunos está ativo.',
        }}
        aoPerderATurma={aoPerderATurma}
      />

      {/* O aviso fica fora da seção da lista: a leitura que o aluno que saiu dispara pode esvaziar a seção, e a região viva precisa existir antes do texto. */}
      <StatusAnnouncement texto={aviso} />
      <PrecisamDeAtencao leitura={atencao} titulo={tituloDaAtencao} aoAbrirAFicha={(alunoId, nome) => openFicha(alunoId, nome, 'atencao')} />
      {alunos.isPending && <LoadingState rotulo="Carregando os alunos da turma…" />}
      {alunos.isError && !listaLida && <ErrorState erro={alunos.error} tentando={alunos.isFetching} aoTentarDeNovo={() => void alunos.refetch({ cancelRefetch: false })} />}
      {vazio && (
        <EmptyState
          titulo="A lista ainda não chegou"
          descricao="Os alunos aparecem aqui quando entram na turma e você aprova o nome deles. Se a coordenação ainda não montou a lista da turma, peça a ela."
        />
      )}

      {listaLida && linhas.length > 0 && (
        <section aria-labelledby={idDosAlunos} className="flex min-w-0 flex-col gap-3">
          <SectionHeader
            id={idDosAlunos}
            refDoTitulo={tituloDosAlunos}
            titulo="Por aluno"
            apoio={`${formatQuantity(linhas.length, 'aluno', 'alunos')}${listaCompleta ? '' : ' até aqui'}, em ordem de nome. Os acertos são os das correções aprovadas.`}
          />
          {desempenho.isError && desempenho.data === undefined && (
            <ErrorState erro={desempenho.error} tentando={desempenho.isFetching} aoTentarDeNovo={() => void desempenho.refetch({ cancelRefetch: false })} />
          )}
          <Table
            rotulo="Acertos por aluno"
            colunas={[
              { chave: 'nome', titulo: 'Aluno', celula: (linha) => <NomeQueAbreAFicha nome={linha.nome} aoAbrir={() => openFicha(linha.usuarioId, linha.nome, 'alunos')} /> },
              // O aluno que ainda não tem correção aprovada vem sem número: a tela diz isso, em vez de "0 de 0".
              { chave: 'acertos', titulo: 'Acertos', celula: (linha) => textoDosAcertos(linha, leituraDosAcertos) },
              { chave: 'habilidades', titulo: 'Por habilidade', celula: (linha) => textoPorHabilidade(linha) },
              {
                chave: 'acoes',
                titulo: 'Ações',
                // Quem saiu da turma não tem o que fazer aqui: a API não o alcança mais.
                celula: (linha) =>
                  linha.situacao === 'na_turma' ? (
                    <Menu rotulo="Ações" prefixo={linha.nome} itens={ITENS_DA_LINHA_DA_SENHA_PROVISORIA} aoEscolher={() => openProvisoria(linha.usuarioId)} />
                  ) : (
                    <span className="text-sutil">—</span>
                  ),
              },
            ]}
            linhas={linhas}
            chaveDaLinha={(linha) => linha.usuarioId}
          />
          {quemSaiu > 0 && <p className="t-apoio text-sutil">Quem saiu da turma (transferido, ou com o acesso desativado) aparece sem acertos.</p>}
          {hasQuestaoSemHabilidade(linhas) && <p className="t-apoio text-sutil">{NOTA_DA_QUESTAO_SEM_HABILIDADE}</p>}
          {alunos.hasNextPage ? (
            <Button ref={botaoDeVerMais} variante="secundario" onClick={() => void verMais()} disabled={alunos.isFetchingNextPage} className="self-start">
              {alunos.isFetchingNextPage ? 'Carregando…' : 'Ver mais'}
            </Button>
          ) : (
            <p ref={fimDaLista} tabIndex={-1} className="t-apoio text-sutil">
              Todos os alunos da turma estão na lista.
            </p>
          )}
          {alunos.isFetchNextPageError && <ErrorState erro={alunos.error} tentando={alunos.isFetchingNextPage} aoTentarDeNovo={() => void verMais()} />}
        </section>
      )}

      {aberta?.tipo === 'provisoria' && aberta.alvo !== undefined && (
        <DialogoDaSenhaProvisoria
          key={aberta.numero}
          usuarioId={aberta.alvo}
          aoFechar={dialogo.close}
          aoPerderOAluno={() => {
            definirAviso(TEXTO_DO_ALUNO_QUE_SAIU_DA_TURMA)
            dialogo.closeSeAinda(aberta)
            void alunos.refetch({ cancelRefetch: false })
            // Quem saiu da turma sai também de "Precisam de atenção": o aviso diz que a lista foi atualizada.
            void atencao.refetch({ cancelRefetch: false })
          }}
          focoDeReserva={() => (botaoDeVerMais.current ?? fimDaLista.current ?? tituloDoAcesso.current)?.focus()}
        />
      )}

      {ficha === undefined ? null : (
        <FichaDoAluno
          turmaId={turmaId}
          alunoId={ficha.alunoId}
          nome={ficha.nome}
          aoFechar={() => definirFicha(undefined)}
          focoDeReserva={() => ((ficha.secao === 'atencao' ? tituloDaAtencao : tituloDosAlunos).current ?? tituloDoAcesso.current)?.focus()}
        />
      )}
    </div>
  )
}

/**
 * O nome do aluno como o botão que abre a ficha dele: o texto é o nome, e o nome acessível diz o que o toque faz. Alvo de 44 px, e o nome comprido quebra.
 * O clique foca o botão antes de abrir: o Safari não foca o botão no clique, e o painel não saberia a quem devolver o foco ao fechar.
 */
function NomeQueAbreAFicha({ nome, aoAbrir }: { readonly nome: string; readonly aoAbrir: () => void }) {
  function open(evento: MouseEvent<HTMLButtonElement>): void {
    evento.currentTarget.focus()
    aoAbrir()
  }
  return (
    <button type="button" aria-label={textoDeAbrirAFicha(nome)} onClick={open} className="min-h-11 max-w-full min-w-11 self-start rounded-controle text-left break-words text-caramelo-texto underline">
      {nome}
    </button>
  )
}

interface PropsDeQuemPrecisa {
  readonly aoAbrirAFicha: (alunoId: string, nome: string) => void
}

/** Quem precisa de atenção, com a leitura própria: carrega, falha (com a releitura) ou mostra o que veio. A releitura que falha deixa o que já estava. */
function PrecisamDeAtencao({ leitura, titulo, aoAbrirAFicha }: PropsDeQuemPrecisa & { readonly leitura: ReturnType<typeof useAtencaoDaTurma>; readonly titulo: RefObject<HTMLHeadingElement | null> }) {
  const idDoTitulo = useId()
  function retry(): void {
    // O botão sai da tela com a nova tentativa: o foco vai para o título da seção, que fica.
    titulo.current?.focus()
    void leitura.refetch({ cancelRefetch: false })
  }
  return (
    <section aria-labelledby={idDoTitulo} className="flex min-w-0 flex-col gap-3">
      <SectionHeader id={idDoTitulo} refDoTitulo={titulo} titulo={TITULO_DA_ATENCAO} apoio={REGRA_DA_ATENCAO} />
      {leitura.isPending && <LoadingState rotulo={TEXTO_DA_ATENCAO_QUE_CARREGA} />}
      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} tentando={leitura.isFetching} aoTentarDeNovo={retry} />}
      {leitura.data !== undefined && <QuemPrecisa dados={leitura.data} aoAbrirAFicha={aoAbrirAFicha} />}
    </section>
  )
}

/** Na ordem em que a API manda (de nome, e de id no nome repetido): a tela não reordena nem numera. */
function QuemPrecisa({ dados, aoAbrirAFicha }: PropsDeQuemPrecisa & { readonly dados: AtencaoDaTurmaResponse }) {
  return (
    <>
      {dados.alunos.length === 0 && <EmptyState titulo={TITULO_SEM_NINGUEM_EM_ATENCAO} descricao={TEXTO_SEM_NINGUEM_EM_ATENCAO} />}
      {dados.alunos.length > 0 && <ListaDeQuemPrecisa alunos={dados.alunos} aoAbrirAFicha={aoAbrirAFicha} />}
      {dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_ATENCAO}</p>}
    </>
  )
}

function ListaDeQuemPrecisa({ alunos, aoAbrirAFicha }: PropsDeQuemPrecisa & { readonly alunos: AtencaoDaTurmaResponse['alunos'] }) {
  return (
    <ul aria-label="Alunos que precisam de atenção" className="min-w-0 divide-y-2 divide-borda rounded-cartao border-2 border-borda bg-superficie">
      {alunos.map((aluno) => (
        <li key={aluno.alunoId} className="flex min-w-0 flex-col gap-1 px-4 py-3">
          <div className="t-cartao flex min-w-0 flex-col">
            <NomeQueAbreAFicha nome={aluno.nome} aoAbrir={() => aoAbrirAFicha(aluno.alunoId, aluno.nome)} />
          </div>
          <ul aria-label={`Motivos de ${aluno.nome}`} className="flex min-w-0 flex-col gap-0.5">
            {aluno.motivos.map((motivo, indice) => (
              <li key={`${motivo.tipo}-${String(indice)}`} className="t-apoio break-words text-apoio">
                {textoDoMotivo(motivo)}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
