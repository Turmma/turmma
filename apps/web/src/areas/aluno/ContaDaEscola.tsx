import { mensagemDaLigacao, PARAMETRO_DA_LIGACAO, RESULTADOS_DA_LIGACAO, type ProvedorDeContaDaEscola, type ResultadoDaLigacao } from '@educa/shared'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { acessoDaEscolaQueryOptions, enderecoParaLigarAConta, NOME_DO_PROVEDOR } from '../../api/escola'
import { euQueryOptions } from '../../api/eu'
import { ErrorState } from '../../components/states'
import { Button } from '../../components/ui/Button'

/**
 * Quanto a lista de provedores da escola vale antes de ser lida de novo (regra 80, item 1): a consulta é anônima e entra no balde por IP da escola, o mesmo da entrada dela, e os
 * provedores quase nunca mudam. Toda abertura de "Eu" dos alunos de uma manhã não pode custar uma chamada cada.
 */
export const PRAZO_DOS_PROVEDORES_MS = 10 * 60_000

/** O que a volta do provedor trouxe na barra (`?ligacao=`): um resultado conhecido, ou, para valor estranho, a queda do provedor, e a tela nunca fica sem explicação. */
function resultadoDaBarra(): ResultadoDaLigacao | undefined {
  const valor = new URL(window.location.href).searchParams.get(PARAMETRO_DA_LIGACAO)
  if (valor === null) return undefined
  return RESULTADOS_DA_LIGACAO.find((resultado) => resultado === valor) ?? 'provedor'
}

/**
 * O resultado da volta, tirado da barra (regra 50, item 7): fica no histórico do computador compartilhado e reapareceria em cada F5, e o colega que senta depois não pode ver o aviso
 * do anterior. A leitura é a da primeira renderização, e a limpeza, no efeito, como na entrada da escola.
 */
function useResultadoDaLigacao(): [ResultadoDaLigacao | undefined, () => void] {
  const [resultado, definirResultado] = useState(resultadoDaBarra)
  useEffect(() => {
    if (resultado === undefined) return
    const endereco = new URL(window.location.href)
    endereco.searchParams.delete(PARAMETRO_DA_LIGACAO)
    window.history.replaceState(null, '', `${endereco.pathname}${endereco.search}${endereco.hash}`)
  }, [resultado])
  return [resultado, () => definirResultado(undefined)]
}

/**
 * "Conta da escola" em "Eu" (acesso-e-convites, 15.0; RF14; `cenarios.md`, "Telas"): o aluno que entrou por matrícula liga a conta Google ou Microsoft da escola e passa a entrar por
 * ela. O botão é navegação do navegador (o `iniciar` com `intencao=ligar` responde ao provedor) e a volta traz o resultado no endereço (`?ligacao=`), que a tela mostra e tira da barra.
 *
 * - **Sem provedor liberado pela escola:** nada na tela. O botão aparece só para o que a escola liberou, como na entrada dela.
 * - **Carregando:** nada até saber a escola e os provedores; ao clicar, o botão fica ocupado ("Ligando…") até o navegador sair.
 * - **Rede:** a leitura dos provedores que falha mostra o erro com "Tentar de novo".
 * - **Com dado:** o aviso da volta no lugar do convite. "Conta da escola ligada", sem o botão; `conflito` e `recusada` dizem o próximo passo, sem dizer a quem a conta está ligada;
 *   `recusada` e `provedor` oferecem "Tentar de novo".
 *   O aviso sai quando o aluno tenta de novo.
 */
export function ContaDaEscola() {
  const eu = useQuery(euQueryOptions)
  const slug = eu.data?.escola.slug
  const acesso = useQuery({ ...acessoDaEscolaQueryOptions(slug ?? ''), enabled: slug !== undefined, staleTime: PRAZO_DOS_PROVEDORES_MS })
  const [resultado, limparResultado] = useResultadoDaLigacao()

  if (slug === undefined) return null
  if (acesso.isError) return <ErrorState erro={acesso.error} tentando={acesso.isFetching} aoTentarDeNovo={() => void acesso.refetch({ cancelRefetch: false })} />
  const provedores = acesso.data?.provedores ?? []
  if (provedores.length === 0) return null
  return <SecaoDaConta slug={slug} provedores={provedores} resultado={resultado} aoLigar={limparResultado} />
}

type PropriedadesDaSecao = {
  slug: string
  provedores: readonly ProvedorDeContaDaEscola[]
  resultado: ResultadoDaLigacao | undefined
  aoLigar: () => void
}

/** A seção já com a escola e os provedores conhecidos: o que o aluno vê, e o estado do clique. */
function SecaoDaConta({ slug, provedores, resultado, aoLigar }: PropriedadesDaSecao) {
  const [ligando, definirLigando] = useState(false)

  // O botão "Voltar" do navegador restaura a página como estava, com o botão ocupado: o aluno que desistiu do provedor precisa poder tentar de novo.
  useEffect(() => {
    const restaurada = (evento: PageTransitionEvent) => {
      if (evento.persisted) definirLigando(false)
    }
    window.addEventListener('pageshow', restaurada)
    return () => window.removeEventListener('pageshow', restaurada)
  }, [])

  const ligar = (provedor: ProvedorDeContaDaEscola): void => {
    aoLigar()
    definirLigando(true)
    window.location.assign(enderecoParaLigarAConta(provedor, slug))
  }

  const rotulo = (provedor: ProvedorDeContaDaEscola) => {
    const deNovo = resultado === 'provedor' || resultado === 'recusada'
    if (provedores.length === 1) return deNovo ? 'Tentar de novo' : 'Ligar a conta da escola'
    return deNovo ? `Tentar de novo com a conta ${NOME_DO_PROVEDOR[provedor]}` : `Ligar a conta ${NOME_DO_PROVEDOR[provedor]} da escola`
  }

  return (
    // A partir de 1024 px o cartão deita, com o texto à esquerda, num bloco só, e os botões à direita: em pé ele tomava 166 px, e Eu não cabia em 1366 × 768 (RF20).
    // O texto é um filho só da grade: sem os botões ("ligada") a coluna da direita fica vazia, e a altura dos botões não afasta o título da frase.
    // Com resultado, o aviso toma o lugar do convite para ligar: com os dois o cartão passava de 80 px, e Eu rolava na volta do provedor.
    <section aria-labelledby="titulo-conta-da-escola" className="flex min-w-0 flex-col gap-3 rounded-cartao border-2 border-borda bg-superficie p-4 lg:grid lg:grid-cols-[minmax(18rem,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-0 lg:py-2.5">
      <div className="flex min-w-0 flex-col gap-3 lg:gap-0">
        <h2 id="titulo-conta-da-escola" className="font-medium">
          Conta da escola
        </h2>
        {resultado === undefined && <p className="t-apoio text-apoio">Ligue a conta da escola e entre por ela, sem digitar a matrícula.</p>}
        {resultado !== undefined && (
          <p role={resultado === 'ligada' ? 'status' : 'alert'} className={resultado === 'ligada' ? 'font-medium' : 't-apoio text-erro'}>
            {mensagemDaLigacao(resultado)}
          </p>
        )}
      </div>
      {resultado !== 'ligada' && (
        <div className="flex flex-wrap items-center gap-3">
          {provedores.map((provedor) => (
            <Button key={provedor} variante="secundario" disabled={ligando} onClick={() => ligar(provedor)}>
              {ligando ? 'Ligando…' : rotulo(provedor)}
            </Button>
          ))}
          <span role="status" className="sr-only">
            {ligando ? 'Ligando a conta da escola…' : ''}
          </span>
        </div>
      )}
    </section>
  )
}
