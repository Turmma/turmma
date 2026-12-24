import { ErrorCode, renomearConversaRequestSchema, type RenomearConversaResponse } from '@educa/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { useLocation } from 'wouter'
import { CONVERSA_QUERY_KEY } from '../../../api/chaves-do-professor'
import { codigoDoErro } from '../../../api/ciclo-de-execucao'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/fields/FormField'
import { MEDIA_MD, useMediaQuery } from '../../../components/ui/media-query'
import { ConfirmDialog } from '../../../components/ui/overlays/ConfirmDialog'
import { Menu, type MenuItem } from '../../../components/ui/overlays/Menu'
import { PROFESSOR_ROUTES } from '../../../paths'
import { AVISO_DE_TEXTO_SEM_ALUNO } from '../artefatos/entregas'
import { conversaDoAssistenteQueryOptions, deleteConversa, renameConversa } from './api/assistente'
import { CONVERSA_APAGADA, FOCAR_A_CAIXA, esquecerConversa } from './memoria-do-professor'

const ACOES_NO_CELULAR: readonly MenuItem[] = [
  { id: 'renomear', rotulo: 'Renomear', icone: Pencil },
  { id: 'apagar', rotulo: 'Apagar', icone: Trash2, perigo: true },
]

interface PropsDoNome {
  readonly titulo: string
  readonly salvando: boolean
  readonly falhou: boolean
  readonly aoSalvar: (titulo: string) => void
  readonly aoCancelar: () => void
}

/** O campo no lugar do título: Enter e "Salvar" gravam, Esc e "Cancelar" desistem. O limite é o do contrato da rota. */
function FormularioDoNome({ titulo, salvando, falhou, aoSalvar, aoCancelar }: PropsDoNome) {
  const [nome, definirNome] = useState(titulo)
  const [tentou, definirTentou] = useState(false)
  const conferido = renomearConversaRequestSchema.safeParse({ titulo: nome })

  function aoEnviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    definirTentou(true)
    if (conferido.success) aoSalvar(conferido.data.titulo)
  }

  function aoTeclar(evento: KeyboardEvent<HTMLFormElement>): void {
    if (evento.key !== 'Escape') return
    evento.preventDefault()
    aoCancelar()
  }

  return (
    <form noValidate onSubmit={aoEnviar} onKeyDown={aoTeclar} className="flex w-full min-w-0 flex-col gap-3">
      <FormField
        rotulo="Nome da conversa"
        dica={AVISO_DE_TEXTO_SEM_ALUNO}
        erro={tentou && !conferido.success ? 'Escreva um nome de 1 a 80 letras.' : undefined}
        value={nome}
        onChange={(evento) => definirNome(evento.target.value)}
        autoComplete="off"
        autoFocus
      />
      <p role="alert" className="rounded-controle bg-erro-cx p-3 break-words text-erro empty:hidden">
        {falhou ? 'Não foi possível renomear. Tente de novo.' : ''}
      </p>
      {/* A troca do rótulo do botão não chega ao leitor de tela: quem anuncia o envio é a região, que já existe antes dele. */}
      <span role="status" className="sr-only">
        {salvando ? 'Salvando…' : ''}
      </span>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variante="secundario">
          {salvando ? 'Salvando…' : 'Salvar'}
        </Button>
        <Button variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

export interface GerirDaConversa {
  /** O campo está no lugar do título: a tela deixa o `h1` só para o leitor. */
  readonly renomeando: boolean
  /** O que vai no cabeçalho: os dois botões (o menu "Mais ações" no celular), ou o formulário do nome. */
  readonly acoes: ReactNode
  readonly dialogo: ReactNode
}

interface PedidoDoNome {
  readonly id: string
  readonly nome: string
}

/** O renomear da conversa: se o campo está aberto, o envio e o foco de volta aos botões. */
function useRenomear(reler: () => void, botoes: RefObject<HTMLDivElement | null>) {
  const cliente = useQueryClient()
  const [aberto, definirAberto] = useState(false)
  const focoPendente = useRef(false)
  // O segundo Enter chega antes de a mutação dizer que está no ar. Guarda o pedido que trava o envio: o fim de um pedido
  // que ela já abandonou não destrava o seguinte.
  const noAr = useRef<PedidoDoNome>(undefined)

  // O formulário some com o foco dentro dele: volta ao "Renomear" (ao "Mais ações", no celular), que remonta com o fechar.
  useEffect(() => {
    if (!focoPendente.current) return
    focoPendente.current = false
    botoes.current?.querySelector('button')?.focus()
  }, [aberto, botoes])

  const mutacao = useMutation({
    mutationFn: ({ id, nome }: PedidoDoNome) => renameConversa(id, nome),
    onSuccess: (renomeada: RenomearConversaResponse, { id }) => {
      cliente.setQueryData(conversaDoAssistenteQueryOptions(id).queryKey, (lido) => lido && { ...lido, pages: lido.pages.map((pagina) => ({ ...pagina, conversa: renomeada })) })
      void cliente.invalidateQueries({ queryKey: CONVERSA_QUERY_KEY })
    },
    onSettled: (_resposta, _erro, pedido) => {
      if (noAr.current === pedido) noAr.current = undefined
    },
  })

  function close(): void {
    focoPendente.current = true
    mutacao.reset()
    noAr.current = undefined
    definirAberto(false)
  }

  function save(id: string, nome: string): void {
    if (noAr.current !== undefined) return
    const pedido = { id, nome }
    noAr.current = pedido
    mutacao.mutate(pedido, {
      onSuccess: close,
      // Apagada em outra aba: a leitura é quem diz, e a tela troca.
      onError: (erro) => {
        if (codigoDoErro(erro) === ErrorCode.NAO_ENCONTRADO) reler()
      },
    })
  }

  return { aberto, open: () => definirAberto(true), close, save, salvando: mutacao.isPending, falhou: mutacao.isError }
}

/** O apagar da conversa: a confirmação, o pedido e a ida ao Início. */
function useApagar() {
  const cliente = useQueryClient()
  const [, navegar] = useLocation()
  const [confirmando, definirConfirmando] = useState(false)
  // O segundo clique chega antes de a mutação dizer que está no ar.
  const noAr = useRef(false)
  const naTela = useRef(false)
  useEffect(() => {
    naTela.current = true
    return () => {
      naTela.current = false
    }
  }, [])

  // O que sai da aba com a apagada, depois de a consulta dela ter sido descartada. As outras são lidas de novo.
  function forget(id: string): void {
    esquecerConversa(id)
    void cliente.invalidateQueries({ queryKey: CONVERSA_QUERY_KEY })
  }

  const mutacao = useMutation({
    mutationFn: (id: string) => deleteConversa(id),
    onSuccess: (_resposta, id) => {
      // Com a tela do pedido ainda aqui, quem descarta é o `onSuccess` do `mutate`, que não roda depois de ela sair.
      if (naTela.current) return
      // Esvaziar a consulta, e não tirá-la: o dado sai do cache, e, se ela voltou à conversa numa tela nova, essa tela é
      // avisada, lê de novo e não a encontra. Antes do `forget`, para ser uma leitura só.
      void cliente.resetQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
      forget(id)
    },
    onSettled: () => {
      noAr.current = false
    },
  })

  function open(): void {
    if (!noAr.current) mutacao.reset()
    definirConfirmando(true)
  }

  function confirmar(id: string): void {
    if (noAr.current) return
    noAr.current = true
    mutacao.mutate(id, {
      onSuccess: () => {
        CONVERSA_APAGADA.guardar(true)
        FOCAR_A_CAIXA.guardar(true)
        navegar(PROFESSOR_ROUTES.novaConversa, { replace: true })
        // A apagada sai do cache: voltar ao endereço dela pergunta à API. Só na mesma passada da navegação: com a tela dela
        // ficando, o redesenho recria a consulta e lê de novo a que acabou de ser apagada.
        cliente.removeQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
        forget(id)
      },
    })
  }

  return { confirmando, open, close: () => definirConfirmando(false), confirmar, apagando: mutacao.isPending, falhou: mutacao.isError }
}

/**
 * **Renomear e apagar a conversa** (chat-e-ferramentas-professor, 10.0; RF3), no cabeçalho dela. Valem em qualquer ano e com a
 * função suspensa: a conversa é dela. Só existem depois que ela nasce e é lida (`titulo`).
 *
 * O que muda a tela depois da resposta (fechar o campo, ir ao Início) vai no `mutate`, que não roda com a tela já
 * desmontada: a resposta atrasada de uma pessoa não move a seguinte. O que só acerta o cache vai na mutação.
 */
export function useGerirConversa(conversaId: string | undefined, titulo: string | undefined, reler: () => void): GerirDaConversa {
  const aLargura = useMediaQuery(MEDIA_MD)
  const botoes = useRef<HTMLDivElement>(null)
  const nome = useRenomear(reler, botoes)
  const exclusao = useApagar()

  if (conversaId === undefined || titulo === undefined) return { renomeando: false, acoes: undefined, dialogo: null }

  const acoes = nome.aberto ? (
    <FormularioDoNome titulo={titulo} salvando={nome.salvando} falhou={nome.falhou} aoSalvar={(novo) => nome.save(conversaId, novo)} aoCancelar={nome.close} />
  ) : (
    <div ref={botoes} className="flex flex-wrap items-center gap-2">
      {aLargura ? (
        <>
          <Button variante="secundario" tamanho="compacto" onClick={nome.open}>
            <Pencil aria-hidden="true" size={16} strokeWidth={1.75} />
            Renomear
          </Button>
          <Button variante="perigo" tamanho="compacto" onClick={exclusao.open}>
            <Trash2 aria-hidden="true" size={16} strokeWidth={1.75} />
            Apagar
          </Button>
        </>
      ) : (
        <Menu rotulo="Mais ações" icone={Ellipsis} soIcone alinhamento="fim" itens={ACOES_NO_CELULAR} aoEscolher={(acao) => (acao === 'renomear' ? nome.open() : exclusao.open())} />
      )}
    </div>
  )

  const dialogo = exclusao.confirmando ? (
    <ConfirmDialog
      titulo={`Apagar “${titulo}”?`}
      familia="perigo"
      resumo={[{ rotulo: 'Não dá para desfazer', valor: 'As mensagens saem do sistema nas próximas noites.' }]}
      efeito="O que você criou nela continua em Criados."
      rotuloDeConfirmar="Apagar"
      rotuloConfirmando="Apagando…"
      confirmando={exclusao.apagando}
      {...(exclusao.falhou ? { falha: 'Não foi possível apagar. Tente de novo.' } : {})}
      aoConfirmar={() => exclusao.confirmar(conversaId)}
      aoFechar={exclusao.close}
    />
  ) : null

  return { renomeando: nome.aberto, acoes, dialogo }
}
