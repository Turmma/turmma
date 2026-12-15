import type { AtividadeAplicada, FolhasResponse } from '@educa/shared'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { useId } from 'react'
import { Link } from 'wouter'
import { folhasQueryOptions } from './api'
import { useImpressaoNoPapel, type Impressao } from './impressao-no-papel'
import { LancarAMao } from './LancarAMao'
import { PresencaDaLinha } from './PresencaDaLinha'
import { useLancamentoNoPapel, type Lancamento } from './lancamento-no-papel'
import {
  haFolhaParaImprimir,
  nadaFoiLido,
  SELO_DA_FOLHA,
  SELO_DA_PRESENCA,
  TEXTO_DA_TURMA_SEM_ALUNOS,
  TEXTO_DO_ERRO_AO_SALVAR,
  TEXTO_DO_ERRO_DAS_FOLHAS,
  TEXTO_DO_ERRO_DE_SABER_AS_DISCURSIVAS,
  TEXTO_DO_VAZIO_DO_PAPEL,
  TEXTO_DO_VAZIO_SEM_OBJETIVA,
  textoDasContagens,
  textoDaTrocaDeRespostas,
  textoDasLancadas,
  textoDasPresencas,
  textoDeDesfazerLeitura,
  textoDeDesfazerPresenca,
  textoDoErroDoPdf,
} from './painel-no-papel'
import { INTERVALO_DO_ACOMPANHAMENTO_MS } from '../atividades/api/acompanhamento'
import { alunosDoAcompanhamento, type ComNomeNaTela } from '../atividades/prova-online'
import { artefatoQueryOptions } from '../artefatos/api/artefatos'
import { caminhoDaLeituraDoProfessor, caminhoDoLancamentoDasDiscursivasDoProfessor } from '../../../paths'
import { LoadingState } from '../../../components/states/index'
import { Button } from '../../../components/ui/Button'
import { SECONDARY_LINK_CLASSES } from '../../../components/ui/button-variants'
import { SectionHeader } from '../../../components/ui/Page'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'

interface PainelNoPapelProps {
  readonly aplicada: AtividadeAplicada
  /** Onde o foco vai quando a confirmação fecha e quem a abriu saiu da tela. */
  readonly focoDeReserva: () => void
}

type FolhaNaLista = FolhasResponse['alunos'][number]

/** A falha da primeira leitura: a mensagem em português e "Tentar de novo", que lê de novo (sem lista na tela, ler de novo volta ao carregando). */
function ErroDasFolhas({ folhas }: { readonly folhas: UseQueryResult<FolhasResponse> }) {
  return (
    <div className="rounded-cartao border-2 border-erro bg-erro-cx p-4">
      <p role="alert" className="t-apoio text-erro">
        {TEXTO_DO_ERRO_DAS_FOLHAS}
      </p>
      <div className="mt-3">
        <Button onClick={() => void folhas.refetch({ cancelRefetch: false })}>Tentar de novo</Button>
      </div>
    </div>
  )
}

/** Os estados de antes do dado (regra 50, item 5): carregando, e erro só sem leitura nenhuma (a releitura que falha deixa a última lista). */
function EstadosDasFolhas({ folhas }: { readonly folhas: UseQueryResult<FolhasResponse> }) {
  return (
    <>
      {folhas.isPending && <LoadingState rotulo="Carregando as folhas da prova…" />}
      {folhas.isError && folhas.data === undefined && <ErroDasFolhas folhas={folhas} />}
    </>
  )
}

interface ContagensEAcoesProps {
  readonly aplicada: AtividadeAplicada
  readonly contagens: FolhasResponse['contagens']
  readonly impressao: Impressao
}

/** O caminho da leitura: a tela é da 15.0, e o endereço, de `paths.ts`. */
function LerFolhas({ atividadeAplicadaId }: { readonly atividadeAplicadaId: string }) {
  return (
    <Link to={caminhoDaLeituraDoProfessor(atividadeAplicadaId)} className={SECONDARY_LINK_CLASSES}>
      Ler folhas
    </Link>
  )
}

/** O caminho do lançamento das discursivas (assistente-e-papel-na-discursiva): só há o que lançar quando a API devolve a contagem de algum aluno, o que ela só faz na prova encerrada com discursiva e com alguém no lote. */
function LancarAsDiscursivas({ atividadeAplicadaId, alunos }: { readonly atividadeAplicadaId: string; readonly alunos: FolhasResponse['alunos'] }) {
  if (!alunos.some((aluno) => aluno.discursivas !== undefined)) return null
  return (
    <Link to={caminhoDoLancamentoDasDiscursivasDoProfessor(atividadeAplicadaId)} className={`${SECONDARY_LINK_CLASSES} self-start`}>
      Lançar as discursivas
    </Link>
  )
}

/** Se a prova tem discursiva: sem objetiva, sempre; com objetiva, quem diz é o artefato (só ele é lido nesse caso). */
function useSeTemDiscursiva({ questoes, artefatoId }: AtividadeAplicada) {
  const artefato = useQuery({ ...artefatoQueryOptions(artefatoId), enabled: questoes > 0 })
  const conteudo = artefato.data?.conteudo
  return { comDiscursiva: questoes === 0 || (conteudo?.tipo === 'atividade_objetiva' && (conteudo.discursivas?.length ?? 0) > 0), artefato }
}

/**
 * "Imprimir as discursivas" (assistente-e-papel-na-discursiva; RF4): a folha à parte, uma por prova. A prova sem objetiva sempre a tem; a que tem objetiva, só quando o artefato tem discursiva (a lista das folhas não diz isso
 * com a prova aberta). Falhando essa leitura, a tela diz que não sabe, em vez de esconder o botão calada.
 */
function ImprimirAsDiscursivas({ aplicada, impressao }: { readonly aplicada: AtividadeAplicada; readonly impressao: Impressao }) {
  const semObjetiva = aplicada.questoes === 0
  const { comDiscursiva, artefato } = useSeTemDiscursiva(aplicada)
  if (artefato.isError && artefato.data === undefined) {
    return (
      <div className="flex min-w-0 basis-full flex-wrap items-center gap-3">
        <p role="alert" className="min-w-0 flex-1 basis-56 rounded-controle bg-erro-cx p-3 break-words text-erro">
          {TEXTO_DO_ERRO_DE_SABER_AS_DISCURSIVAS}
        </p>
        <Button variante="secundario" disabled={artefato.isFetching} onClick={() => void artefato.refetch({ cancelRefetch: false })}>
          Tentar de novo
        </Button>
      </div>
    )
  }
  if (!comDiscursiva) return null
  return (
    <Button variante={semObjetiva ? 'primario' : 'secundario'} disabled={impressao.ocupado} onClick={impressao.imprimirAsDiscursivas}>
      Imprimir as discursivas
    </Button>
  )
}

/** "Imprimir cadernos": desligado enquanto um PDF baixa e quando nenhum aluno tem folha ativa. */
function ImprimirOsCadernos({ contagens, impressao }: { readonly contagens: FolhasResponse['contagens']; readonly impressao: Impressao }) {
  const desligado = impressao.ocupado || !haFolhaParaImprimir(contagens)
  return (
    <Button disabled={desligado} onClick={impressao.imprimirTodos}>
      Imprimir cadernos
    </Button>
  )
}

/**
 * "<n> lidas · <n> faltam", "Imprimir cadernos" (o de 44 px da seção), "Imprimir as discursivas" e "Ler folhas", que só existe com a prova aberta: depois de encerrada a API recusa a leitura (RF12). A prova sem objetiva não tem caderno
 * nem folha a ler: conta presenças e imprime só as discursivas.
 */
function ContagensEAcoes({ aplicada, contagens, impressao }: ContagensEAcoesProps) {
  const semObjetiva = aplicada.questoes === 0
  return (
    <>
      <p role="status" data-contagens="" className="min-w-0 font-medium break-words text-tinta">
        {semObjetiva ? textoDasPresencas(contagens) : textoDasContagens(contagens)}
      </p>
      <div className="flex min-w-0 flex-wrap gap-2">
        {!semObjetiva && <ImprimirOsCadernos contagens={contagens} impressao={impressao} />}
        {!semObjetiva && aplicada.estado === 'aberta' && <LerFolhas atividadeAplicadaId={aplicada.id} />}
        {/* Por último: na prova com objetiva ele só entra quando o artefato chega, e não empurra o "Ler folhas" de quem ia clicar. */}
        <ImprimirAsDiscursivas aplicada={aplicada} impressao={impressao} />
      </div>
    </>
  )
}

function AvisoDeErro({ texto }: { readonly texto: string }) {
  return (
    <p role="alert" className="min-w-0 rounded-controle bg-erro-cx p-3 break-words text-erro">
      {texto}
    </p>
  )
}

/** O que o PDF e a reimpressão dizem fora da lista: "Gerando o PDF…" e os erros. O erro de reimprimir com a confirmação aberta é do diálogo, e não daqui. */
function AvisosDoPapel({ impressao }: { readonly impressao: Impressao }) {
  return (
    <>
      <p role="status" className="min-w-0 text-sm break-words text-sutil empty:hidden">
        {impressao.pdf.isPending ? 'Gerando o PDF…' : ''}
      </p>
      {impressao.pdf.isError && <AvisoDeErro texto={textoDoErroDoPdf(impressao.pdf.error)} />}
      {impressao.reimprimir.isError && impressao.reimprimindo === undefined && <AvisoDeErro texto={TEXTO_DO_ERRO_AO_SALVAR} />}
    </>
  )
}

/**
 * "Imprima os cadernos…" só com a leitura terminada, com alunos e nada lido; a turma sem alunos diz isso. Os dois saem de um dado que já chegou: carregando e erro não os mostram.
 * O convite não esconde a lista: os alunos com folha ficam abaixo dele.
 */
function ConviteDoPapel({ dados, semObjetiva }: { readonly dados: FolhasResponse; readonly semObjetiva: boolean }) {
  if (dados.alunos.length === 0) return <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DA_TURMA_SEM_ALUNOS}</p>
  if (!nadaFoiLido(dados.contagens)) return null
  return <p className="min-w-0 text-sm break-words text-sutil">{semObjetiva ? TEXTO_DO_VAZIO_SEM_OBJETIVA : TEXTO_DO_VAZIO_DO_PAPEL}</p>
}

interface FolhaRowProps {
  readonly folha: ComNomeNaTela<FolhaNaLista>
  readonly aplicada: AtividadeAplicada
  readonly impressao: Impressao
  readonly lancamento: Lancamento
}

/**
 * Os botões da linha, só com a prova aberta. Quem ainda não tem folha imprime o caderno (a folha nasce). Quem tem reimprime (a atual deixa de valer, e a confirmação diz isso antes) e **lança à mão** (RF12; na folha de
 * baixo), e quem já tem respostas, lidas ou lançadas, **desfaz a leitura** (confirma antes). O lançamento e o desfazer pedem folha ativa: a API responde `404` ao `sem_folha`. Na prova sem objetiva não há caderno, letra nem
 * folha a ler: a linha só marca e desfaz a presença (`PresencaDaLinha`).
 */
function AcoesDaLinha({ folha, aplicada, impressao, lancamento }: FolhaRowProps) {
  const { aluno, nomeNaTela } = folha
  if (aplicada.questoes === 0) return <PresencaDaLinha aplicada={aplicada} folha={folha} linhas={impressao.linhas} lancamento={lancamento} />
  if (aplicada.estado !== 'aberta') return null
  if (aluno.situacao === 'sem_folha') {
    return (
      <Button variante="secundario" tamanho="compacto" aria-label={`Imprimir caderno de ${nomeNaTela}`} disabled={impressao.ocupado} onClick={() => impressao.refazerAFolha(aluno.alunoId, true)}>
        Imprimir caderno
      </Button>
    )
  }
  const comRespostas = aluno.situacao === 'lida' || aluno.situacao === 'manual'
  const desfazer = comRespostas ? (
    <Button variante="secundario" tamanho="compacto" aria-label={`Desfazer leitura de ${nomeNaTela}`} onClick={() => lancamento.openDesfazer({ alunoId: aluno.alunoId, nomeNaTela })}>
      Desfazer leitura
    </Button>
  ) : null
  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      <Button variante="secundario" tamanho="compacto" aria-label={`Lançar à mão as respostas de ${nomeNaTela}`} onClick={() => lancamento.openLancamento({ alunoId: aluno.alunoId, nomeNaTela })}>
        Lançar à mão
      </Button>
      {desfazer}
      <Button variante="secundario" tamanho="compacto" aria-label={`Reimprimir a folha de ${nomeNaTela}`} disabled={impressao.ocupado} onClick={() => impressao.openReimpressao({ alunoId: aluno.alunoId, nomeNaTela })}>
        Reimprimir
      </Button>
    </div>
  )
}

/** Um cartão por aluno: o nome, a situação da folha em texto e a ação. A linha aceita o foco por código, para ele não se perder quando o botão sai dela. */
function LinhaDaFolha({ folha, aplicada, impressao, lancamento }: FolhaRowProps) {
  const selo = (aplicada.questoes === 0 ? SELO_DA_PRESENCA : SELO_DA_FOLHA)[folha.aluno.situacao]
  return (
    <li
      ref={(elemento) => {
        if (elemento !== null) impressao.linhas.current.set(folha.aluno.alunoId, elemento)
      }}
      tabIndex={-1}
      data-folha-do-aluno={folha.aluno.situacao}
      className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-cartao border-2 border-borda bg-superficie p-3 outline-offset-4"
    >
      <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1">
        <p className="min-w-0 font-medium break-words text-tinta">{folha.nomeNaTela}</p>
        <div>
          <StatusBadge familia={selo.familia}>{selo.texto}</StatusBadge>
        </div>
        {folha.aluno.discursivas !== undefined && <p className="min-w-0 text-sm break-words text-sutil">{textoDasLancadas(folha.aluno.discursivas)}</p>}
      </div>
      <AcoesDaLinha folha={folha} aplicada={aplicada} impressao={impressao} lancamento={lancamento} />
    </li>
  )
}

/** A confirmação do "Reimprimir": o efeito vem antes, com o nome do aluno clicado, e o erro de gravar fica nela (regra 50, item 8). */
function ConfirmarReimpressao({ aplicada, impressao, focoDeReserva }: { readonly aplicada: AtividadeAplicada; readonly impressao: Impressao; readonly focoDeReserva: () => void }) {
  const aluno = impressao.reimprimindo
  if (aluno === undefined) return null
  return (
    <ConfirmDialog
      titulo="Reimprimir a folha"
      familia="perigo"
      resumo={[
        { rotulo: 'Aluno', valor: aluno.nomeNaTela },
        { rotulo: 'Prova', valor: aplicada.titulo },
      ]}
      efeito={`A folha atual de ${aluno.nomeNaTela} deixa de valer.`}
      rotuloDeConfirmar="Reimprimir"
      rotuloConfirmando="Reimprimindo…"
      aoConfirmar={() => impressao.refazerAFolha(aluno.alunoId, false)}
      aoFechar={() => impressao.definirReimprimindo(undefined)}
      confirmando={impressao.reimprimir.isPending}
      focoDeReserva={focoDeReserva}
      {...(impressao.reimprimir.isError ? { falha: TEXTO_DO_ERRO_AO_SALVAR } : {})}
    />
  )
}

/** Um cartão por aluno, em ordem de nome (nunca de situação; dois com o mesmo nome ganham "(1 de 2)" e "(2 de 2)"). */
function ListaDeFolhas({ alunos, aplicada, impressao, lancamento }: { readonly alunos: FolhasResponse['alunos']; readonly aplicada: AtividadeAplicada; readonly impressao: Impressao; readonly lancamento: Lancamento }) {
  return (
    <ul className="flex min-w-0 flex-col gap-2">
      {alunosDoAcompanhamento(alunos).map((folha) => (
        <LinhaDaFolha key={folha.aluno.alunoId} folha={folha} aplicada={aplicada} impressao={impressao} lancamento={lancamento} />
      ))}
    </ul>
  )
}

interface DadosDoPapelProps {
  readonly aplicada: AtividadeAplicada
  readonly dados: FolhasResponse
  readonly impressao: Impressao
  readonly lancamento: Lancamento
}

/** O que só existe com a leitura terminada: as contagens e as ações, os avisos do PDF, o convite e um cartão por aluno, em ordem de nome (nunca de situação). */
function DadosDoPapel({ aplicada, dados, impressao, lancamento }: DadosDoPapelProps) {
  return (
    <>
      <ContagensEAcoes aplicada={aplicada} contagens={dados.contagens} impressao={impressao} />
      <LancarAsDiscursivas atividadeAplicadaId={aplicada.id} alunos={dados.alunos} />
      <AvisosDoPapel impressao={impressao} />
      <ConviteDoPapel dados={dados} semObjetiva={aplicada.questoes === 0} />
      {dados.alunos.length > 0 && <ListaDeFolhas alunos={dados.alunos} aplicada={aplicada} impressao={impressao} lancamento={lancamento} />}
    </>
  )
}

interface LancamentoNaTelaProps {
  readonly aplicada: AtividadeAplicada
  readonly dados: FolhasResponse | undefined
  readonly lancamento: Lancamento
  readonly focoDeReserva: () => void
}

/** A folha de lançar à mão e a pergunta de trocar, quando há um lançamento aberto. A folha é montada a cada abertura e desmontada ao fechar (nada do aluno anterior sobra), e a pergunta sai com a folha. */
function LancamentoNaTela({ aplicada, dados, lancamento, focoDeReserva }: LancamentoNaTelaProps) {
  const aluno = lancamento.lancando
  if (aluno === undefined) return null
  const situacao = dados?.alunos.find((folha) => folha.alunoId === aluno.alunoId)?.situacao
  const marcasDaTroca = lancamento.trocando
  const pergunta =
    marcasDaTroca === undefined ? null : (
      <ConfirmDialog
        titulo="Trocar as respostas"
        familia="perigo"
        resumo={[
          { rotulo: 'Aluno', valor: aluno.nomeNaTela },
          { rotulo: 'Prova', valor: aplicada.titulo },
        ]}
        efeito={textoDaTrocaDeRespostas(aluno.nomeNaTela, situacao)}
        rotuloDeConfirmar="Trocar pelas minhas"
        rotuloConfirmando="Trocando…"
        aoConfirmar={() => lancamento.save(aluno, marcasDaTroca, true)}
        aoFechar={lancamento.closeTroca}
        confirmando={lancamento.lancar.isPending}
        focoDeReserva={lancamento.focarNoCartao(aluno.alunoId, focoDeReserva)}
        {...(lancamento.falhaDaTroca ? { falha: TEXTO_DO_ERRO_AO_SALVAR } : {})}
      />
    )
  return (
    <>
      <LancarAMao
        nomeNaTela={aluno.nomeNaTela}
        questoes={aplicada.questoes}
        gravadas={lancamento.gravadas.get(aluno.alunoId) ?? []}
        salvando={lancamento.lancar.isPending && lancamento.trocando === undefined}
        falhou={lancamento.falhaDaFolha}
        aoSalvar={(marcas) => lancamento.save(aluno, marcas, false)}
        aoFechar={lancamento.closeLancamento}
        focoDeReserva={lancamento.focarNoCartao(aluno.alunoId, focoDeReserva)}
      />
      {pergunta}
    </>
  )
}

/** A confirmação do "Desfazer leitura" (ou, na prova sem objetiva, da presença): o efeito vem antes, com o nome do aluno clicado, e o erro de gravar fica nela (regra 50, item 8). */
function ConfirmarDesfazer({ aplicada, lancamento, focoDeReserva }: { readonly aplicada: AtividadeAplicada; readonly lancamento: Lancamento; readonly focoDeReserva: () => void }) {
  const aluno = lancamento.desfazendo
  if (aluno === undefined) return null
  const semObjetiva = aplicada.questoes === 0
  return (
    <ConfirmDialog
      titulo={semObjetiva ? 'Desfazer a presença' : 'Desfazer a leitura'}
      familia="perigo"
      resumo={[
        { rotulo: 'Aluno', valor: aluno.nomeNaTela },
        { rotulo: 'Prova', valor: aplicada.titulo },
      ]}
      efeito={semObjetiva ? textoDeDesfazerPresenca(aluno.nomeNaTela) : textoDeDesfazerLeitura(aluno.nomeNaTela)}
      rotuloDeConfirmar={semObjetiva ? 'Desfazer a presença' : 'Desfazer leitura'}
      rotuloConfirmando="Desfazendo…"
      aoConfirmar={() => lancamento.confirmarDesfazer(aluno)}
      aoFechar={lancamento.closeDesfazer}
      confirmando={lancamento.desfazer.isPending}
      focoDeReserva={lancamento.focarNoCartao(aluno.alunoId, focoDeReserva)}
      {...(lancamento.desfazer.isError ? { falha: TEXTO_DO_ERRO_AO_SALVAR } : {})}
    />
  )
}

/**
 * **O painel no papel** (prova-no-papel, 12.0; RF2, RF4, RF14; `docs/interface.md` 1.9), no painel ao lado da atividade, no lugar de "Acompanhar": a prova no papel não tem
 * relógio de aluno para acompanhar. Mostra "<n> lidas · <n> faltam", um cartão por aluno com a situação da folha **em texto**, "Imprimir cadernos", "Ler folhas" e, por aluno, imprimir o
 * caderno (quem entrou depois e ainda não tem folha) ou reimprimir (a folha atual deixa de valer, e a confirmação diz isso antes).
 *
 * - **Uma leitura só** (`GET …/papel/folhas`), **relida a cada 15 s enquanto a prova está aberta e a janela está à vista** (a leitura das folhas acontece em outra tela, ou em outro aparelho), com
 *   os quatro estados: carregando, erro (só sem leitura nenhuma), "Imprima os cadernos…" (só com a leitura terminada e nada lido) e com dado. A lista sai da memória com o painel (`gcTime: 0`), e voltar
 *   da leitura relê as contagens.
 * - **O PDF** é um por vez (`useImpressaoNoPapel`). O `429` diz de quem é o limite: o do próprio usuário pede para esperar o PDF que baixa; o da escola e o da instância pedem um minuto.
 * - **Reimprimir cria o código novo e só depois baixa o PDF**; a lista é relida antes de o diálogo fechar, e o código nunca aparece na tela.
 * - **Só a prova aberta** reimprime e lê: depois de encerrada, a API recusa as duas coisas (RF12), e a tela não as oferece.
 * - **Com discursiva** (assistente-e-papel-na-discursiva): "Imprimir as discursivas" e, encerrada, "Lançar as discursivas" e "Discursivas: N de M lançadas" por aluno do lote, com os números da API. **Sem objetiva** não há caderno nem folha a ler:
 *   a linha marca e desfaz a presença, e as contagens são de presentes.
 * - **Não diz versão nem ordem** (PRD §4), e não fala em nota: ela só existe depois da validação humana no lote (D7, D56), que é da 17.0.
 */
export function PainelNoPapel({ aplicada, focoDeReserva }: PainelNoPapelProps) {
  const idDoTitulo = useId()
  const aberta = aplicada.estado === 'aberta'
  const folhas = useQuery({ ...folhasQueryOptions(aplicada.id), ...(aberta ? { refetchInterval: INTERVALO_DO_ACOMPANHAMENTO_MS, refetchIntervalInBackground: false } : {}) })
  const impressao = useImpressaoNoPapel(aplicada)
  const lancamento = useLancamentoNoPapel(aplicada, impressao.linhas)
  const dados = folhas.data
  return (
    <section data-painel-no-papel="" aria-labelledby={idDoTitulo} className="flex min-w-0 flex-col gap-3">
      <SectionHeader id={idDoTitulo} titulo="Prova no papel" nivel={3} />
      <EstadosDasFolhas folhas={folhas} />
      {dados !== undefined && <DadosDoPapel aplicada={aplicada} dados={dados} impressao={impressao} lancamento={lancamento} />}
      <ConfirmarReimpressao aplicada={aplicada} impressao={impressao} focoDeReserva={focoDeReserva} />
      <LancamentoNaTela aplicada={aplicada} dados={dados} lancamento={lancamento} focoDeReserva={focoDeReserva} />
      <ConfirmarDesfazer aplicada={aplicada} lancamento={lancamento} focoDeReserva={focoDeReserva} />
    </section>
  )
}
