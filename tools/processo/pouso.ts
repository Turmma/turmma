// O pouso de uma spec ou de uma correção avulsa, um de cada vez e com a soma verde (X9, RF10; `techspec.md` §5.4;
// `cenarios.md`, parte A).
//
//   node tools/processo/pouso.ts trazer                                     no andar: o merge da `develop` na branch
//   node tools/processo/pouso.ts validar                                    no andar da spec: toma a vez do Validador
//   node tools/processo/pouso.ts validar --fim <funcionalidade>             de qualquer checkout: devolve a vez
//   node tools/processo/pouso.ts conferir                                   no andar: diz se pousa
//   node tools/processo/pouso.ts pegar                                      no andar: toma a vez do pouso
//   node tools/processo/pouso.ts soltar <funcionalidade|slug> [--pousou]    de qualquer checkout
//
// "A soma verde" é a esteira verde no último commit com código da branch que já tem a `develop` dentro. Com o GitHub fora
// do ar vale o portão completo local, começado depois desse commit. Nenhum comando faz push.
//
// Ordem das travas: a do quadro da spec (só o `trazer`) e depois a da máquina. Nenhuma fica na mão enquanto o git ou o
// `gh` falam com a rede, salvo a do quadro.
import { execFileSync } from 'node:child_process'
import { parseArgs } from 'node:util'
import { julgarBaseFixa, baseDoIndice } from './base-fixa.ts'
import {
  argumentosDaListaDeExecucoes,
  type Commit,
  ehSoDocumento,
  EVENTOS_DO_VEREDITO,
  type Execucao,
  execucoesDoGh,
  situacaoDoFechamento,
} from './esteira.ts'
import { lerValidacao, rodadaQueVale } from './estado.ts'
import {
  andaresDoGit,
  caminhoDoRegistro,
  comAMaquina,
  DOCUMENTO_DAS_DECISOES,
  lerRegistro,
  opcoesDaMaquina,
  type OpcoesDaMaquina,
  PREFIXO_DA_BRANCH_DE_CORRECAO,
  type Vez,
} from './maquina.ts'
import { branchDe, git, PREFIXO_DA_BRANCH_DE_SPEC, recusa, type Resultado, sobATrava, SUFIXO_DA_LINHA, tenta } from './quadro.ts'
import { faixasCruzadas, reservasDosAndares } from './reserva.ts'
import {
  alteracoesDeCodigo,
  arquivosAlterados,
  avaliarCarimbo,
  CHAVE_DO_PORTAO,
  lerCarimbo,
  lerInstantaneos,
  SUITES_DO_PORTAO_COMPLETO,
} from './revisoes.ts'

export const CODIGO_DO_CONFLITO = 4
export const PRAZO_DO_GH_MS = 30_000
const DEVELOP = 'develop'
const DEVELOP_DO_GITHUB = 'origin/develop'
const REFS_DA_DEVELOP = [DEVELOP, DEVELOP_DO_GITHUB] as const
const DOCUMENTO_DA_LGPD = 'docs/lgpd.md'
const DRIVERS_DE_MERGE = ['merge.documento.driver', 'merge.diario.driver']
const AVISO_SEM_FETCH = 'AVISO: não consegui buscar a develop do GitHub; vale a que já está aqui.'

export interface OpcoesDoPouso extends OpcoesDaMaquina {
  /** O ambiente em que o `gh` é procurado; o padrão é o do processo. Só o teste troca o `PATH`. */
  ambiente?: NodeJS.ProcessEnv | undefined
  /** Quanto o `trazer` espera a trava do quadro. Só o teste encurta. */
  prazoDaTravaMs?: number
  /** Quanto cada chamada ao `gh` pode levar. Só o teste encurta. */
  prazoDoGhMs?: number
}

interface Alvo {
  branch: string
  /** A funcionalidade da spec, ou o slug da correção: é o nome que vai na vez. */
  dona: string
  tipo: 'spec' | 'avulsa'
}

const linhasDe = (texto: string) => texto.split('\n').filter((linha) => linha !== '')
const curto = (sha: string) => sha.slice(0, 7)
const existe = (raiz: string, ref: string) => tenta(raiz, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`).ok
const contem = (raiz: string, ancestral: string, de = 'HEAD') => tenta(raiz, 'merge-base', '--is-ancestor', ancestral, de).ok
const buscarDevelop = (raiz: string) => tenta(raiz, 'fetch', '--quiet', 'origin', DEVELOP).ok
/** Busca a `develop` do GitHub; sem conseguir, o aviso que acompanha a resposta. */
const buscarComAviso = (raiz: string) => (buscarDevelop(raiz) ? [] : [AVISO_SEM_FETCH])
const comAvisos = (resultado: Resultado, avisos: readonly string[]): Resultado => ({ ...resultado, texto: [resultado.texto, ...avisos].join('\n') })
const foraDaDevelop = (raiz: string) => REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref)).map((ref) => `^${ref}`)

/** A branch de uma spec (a dela, não a de uma linha) ou a de uma correção avulsa. */
function alvoDe(raiz: string): Alvo | Resultado {
  const branch = branchDe(raiz)
  if (branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !branch.includes(SUFIXO_DA_LINHA)) {
    return { branch, dona: branch.slice(PREFIXO_DA_BRANCH_DE_SPEC.length), tipo: 'spec' }
  }
  if (branch.startsWith(PREFIXO_DA_BRANCH_DE_CORRECAO)) return { branch, dona: branch.slice(PREFIXO_DA_BRANCH_DE_CORRECAO.length), tipo: 'avulsa' }
  return recusa(`este comando roda em spec/<funcionalidade> ou em correcao/<slug>, e aqui é ${branch || 'um HEAD solto'}.`)
}

// ------------------------------------------------------------------------------------------------------------- a esteira

function arquivosContraOPrimeiroPai(raiz: string, sha: string): string[] {
  // O `show` vale também para o commit sem pai, que não tem `^1` para um `diff`. Sem a renomeação, o código que virou `.md`
  // continua contando pelo nome antigo.
  return linhasDe(git(raiz, 'show', '--diff-merges=first-parent', '--no-renames', '--name-only', '--format=', sha))
}

/** Do mais novo até o último commit que alterou código, pelo primeiro pai: é o que o `situacaoDoFechamento` lê. */
function commitsAteOCodigo(raiz: string, ref: string): Commit[] {
  const commits: Commit[] = []
  for (const linha of linhasDe(git(raiz, 'log', '--first-parent', '-200', '--format=%H%x09%s', ref))) {
    const [sha = '', assunto = ''] = linha.split('\t')
    const soDocumento = ehSoDocumento(arquivosContraOPrimeiroPai(raiz, sha))
    commits.push({ sha, assunto, soDocumento })
    if (!soDocumento) break
  }
  return commits
}

/** `null`: o GitHub não respondeu, o que é diferente de não haver execução. */
function execucoesDaBranch(raiz: string, branch: string, opcoes: OpcoesDoPouso): Execucao[] | null {
  try {
    return EVENTOS_DO_VEREDITO.flatMap((evento) =>
      execucoesDoGh(
        execFileSync('gh', argumentosDaListaDeExecucoes(branch, evento), {
          cwd: raiz,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          env: opcoes.ambiente ?? process.env,
          timeout: opcoes.prazoDoGhMs ?? PRAZO_DO_GH_MS,
        }),
      ),
    )
  } catch {
    return null
  }
}

type Esteira = { tipo: 'verde' } | { tipo: 'sem-github' } | { tipo: 'sem-verde'; motivo: string }

const NOME_DA_SITUACAO = { vermelha: 'vermelha', rodando: 'rodando', 'sem-execucao': 'sem execução' } as const

function esteiraDe(raiz: string, branch: string, ref: string, opcoes: OpcoesDoPouso): Esteira {
  const execucoes = execucoesDaBranch(raiz, branch, opcoes)
  if (execucoes === null) return { tipo: 'sem-github' }
  const situacao = situacaoDoFechamento(commitsAteOCodigo(raiz, ref), execucoes)
  if (situacao.tipo === 'verde') return { tipo: 'verde' }
  const commit = curto(situacao.commit?.sha ?? '')
  return { tipo: 'sem-verde', motivo: `a esteira da ${branch} está ${NOME_DA_SITUACAO[situacao.tipo]} no último commit com código (${commit})` }
}

/**
 * A esteira da `develop` é a do GitHub. Commit de código que só está na `develop` local não rodou em esteira nenhuma.
 */
function esteiraDaDevelop(raiz: string, opcoes: OpcoesDoPouso): Esteira {
  const noGithub = esteiraDe(raiz, DEVELOP, DEVELOP_DO_GITHUB, opcoes)
  if (noGithub.tipo !== 'verde') return noGithub
  const porEnviar = linhasDe(git(raiz, 'rev-list', '--no-merges', DEVELOP, `^${DEVELOP_DO_GITHUB}`))
  const comCodigo = porEnviar.find((sha) => !ehSoDocumento(arquivosContraOPrimeiroPai(raiz, sha)))
  if (comCodigo === undefined) return noGithub
  return { tipo: 'sem-verde', motivo: `a develop local tem código que não foi para o GitHub (${curto(comCodigo)}), sem execução da esteira` }
}

/** O portão completo vale pela esteira só se começou depois do último commit com código: o anterior não provou a soma. */
function portaoCompletoVale(raiz: string): boolean {
  const carimbo = lerCarimbo(raiz)
  const alteracoes = alteracoesDeCodigo(raiz, arquivosAlterados(raiz))
  if (carimbo === null || avaliarCarimbo(carimbo, SUITES_DO_PORTAO_COMPLETO, alteracoes, lerInstantaneos(raiz)[CHAVE_DO_PORTAO]) !== null) return false
  const codigo = commitsAteOCodigo(raiz, 'HEAD').find((commit) => !commit.soDocumento)
  return codigo === undefined || Date.parse(carimbo.inicio) >= Number(git(raiz, 'log', '-1', '--format=%ct', codigo.sha)) * 1000
}

/** O motivo de a soma não estar verde, ou `null`. */
function somaSemVerde(raiz: string, branch: string, opcoes: OpcoesDoPouso): string | null {
  const esteira = esteiraDe(raiz, branch, 'HEAD', opcoes)
  if (esteira.tipo === 'verde') return null
  if (esteira.tipo === 'sem-verde') return esteira.motivo
  if (portaoCompletoVale(raiz)) return null
  return 'o GitHub não respondeu, e o portão completo local não vale para este commit: rode `node tools/processo/portao-local.ts --e2e --infra`'
}

// ------------------------------------------------------------------------------------------------------------- a develop

/** O motivo de a `develop`, local ou do GitHub, não estar toda no HEAD, ou `null`. */
function developForaDoHead(raiz: string): string | null {
  if (!existe(raiz, DEVELOP)) return 'não há a branch develop neste repositório.'
  const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref) && !contem(raiz, ref))
  if (fora.length === 0) return null
  return `a ${fora.join(' e a ')} não está no HEAD: rode \`node tools/processo/pouso.ts trazer\``
}

/** Os arquivos que os merges da `develop` trouxeram para a branch, desde `desde` (ou desde sempre). */
function trazidoDaDevelop(raiz: string, desde?: string): string[] {
  const daDevelop = (pai: string) => REFS_DA_DEVELOP.some((ref) => contem(raiz, pai, ref))
  const desdeQuando = desde === undefined ? [] : [`^${desde}`]
  return linhasDe(git(raiz, 'rev-list', '--merges', 'HEAD', ...foraDaDevelop(raiz), ...desdeQuando)).flatMap((merge) => {
    const pais = git(raiz, 'rev-list', '--parents', '-n', '1', merge).split(' ').slice(1)
    // O merge de uma linha não tem pai na `develop`, e o que ele junta é da própria spec.
    if (!pais.some(daDevelop)) return []
    const nossos = pais.filter((pai) => !daDevelop(pai))
    // Sem a renomeação, a lista traz o nome antigo, que é o que a spec mudou.
    return nossos.flatMap((nosso) => linhasDe(git(raiz, 'diff', '--no-renames', '--name-only', nosso, merge)))
  })
}

/** O que entra no HEAD: a `develop` local, a do GitHub, ou as duas quando uma não contém a outra. */
function refsATrazer(raiz: string): string[] {
  const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref) && !contem(raiz, ref))
  if (fora.length < 2) return fora
  if (contem(raiz, DEVELOP, DEVELOP_DO_GITHUB)) return [DEVELOP_DO_GITHUB]
  return contem(raiz, DEVELOP_DO_GITHUB, DEVELOP) ? [DEVELOP] : fora
}

/** O que recusa o `trazer` antes de olhar a `develop`, ou `null`. */
function semCondicaoDeTrazer(raiz: string): string | null {
  if (git(raiz, 'status', '--porcelain') !== '') return 'a árvore não está limpa. Faça o commit antes de trazer a develop.'
  const semDriver = DRIVERS_DE_MERGE.filter((chave) => !tenta(raiz, 'config', '--get', chave).ok)
  if (semDriver.length === 0) return null
  return `o driver de merge não está no git config (${semDriver.join(', ')}): rode \`npm run prepare\`.`
}

/** O merge de cada ref. O que falha, ou a soma acima do teto, deixa o HEAD e a árvore como estavam. */
function juntar(raiz: string, refs: readonly string[]): Resultado | null {
  const antes = git(raiz, 'rev-parse', 'HEAD')
  // A árvore estava limpa: voltar ao commit de antes desfaz o merge em curso e o que já tinha entrado.
  const desfazer = () => git(raiz, 'reset', '--hard', '--quiet', antes)
  for (const ref of refs) {
    const juncao = tenta(raiz, 'merge', '--no-edit', ref)
    if (juncao.ok) continue
    const emConflito = git(raiz, 'diff', '--name-only', '--diff-filter=U')
    desfazer()
    if (emConflito === '') return recusa(`o merge da ${ref} falhou, e nada mudou:\n${juncao.saida}`)
    return { codigo: CODIGO_DO_CONFLITO, texto: `CONFLITO ao trazer a ${ref}: nada mudou. É parada do Joaquim. Em conflito:\n${emConflito}` }
  }
  // O `pre-merge-commit` não roda no avanço simples nem sem os hooks: o teto se confere aqui também.
  const teto = julgarBaseFixa(baseDoIndice(raiz)).recusa
  if (teto === null) return null
  desfazer()
  return recusa(teto)
}

/** As linhas que o merge pôs em `docs/lgpd.md`, com o título; vazio quando ele não mudou. */
function entrouNaLgpd(raiz: string, antes: string): string[] {
  const entraram = git(raiz, 'diff', '--unified=0', antes, 'HEAD', '--', DOCUMENTO_DA_LGPD)
    .split('\n')
    .filter((linha) => linha.startsWith('+') && !linha.startsWith('+++'))
    .map((linha) => linha.slice(1))
    .filter((linha) => linha.trim() !== '')
  return entraram.length === 0 ? [] : [`Linhas que entraram em ${DOCUMENTO_DA_LGPD}:`, ...entraram]
}

function trazerComOQuadro(raiz: string, alvo: Alvo, opcoes: OpcoesDoPouso): Resultado {
  const impedido = semCondicaoDeTrazer(raiz)
  if (impedido !== null) return recusa(impedido)
  const avisos = buscarComAviso(raiz)
  const refs = refsATrazer(raiz)
  if (refs.length === 0) return { codigo: 0, texto: ['A develop já está no HEAD: nada a trazer.', ...avisos].join('\n') }

  const esteira = esteiraDaDevelop(raiz, opcoes)
  if (esteira.tipo === 'sem-github') avisos.push('AVISO: o GitHub não respondeu, e a esteira da develop não foi conferida.')
  if (esteira.tipo === 'sem-verde') {
    if (alvo.tipo === 'spec') return recusa(`${esteira.motivo}. A develop só entra na spec verde.`)
    avisos.push(`AVISO: ${esteira.motivo}. É a correção que a conserta.`)
  }

  const antes = git(raiz, 'rev-parse', 'HEAD')
  const falhou = juntar(raiz, refs)
  if (falhou !== null) return falhou
  const texto = [`Entrou em ${alvo.branch}: ${refs.join(' e ')}. Faça o push e espere a esteira.`, ...entrouNaLgpd(raiz, antes), ...avisos]
  return { codigo: 0, texto: texto.join('\n') }
}

export async function trazer(raiz: string, opcoes: OpcoesDoPouso = {}): Promise<Resultado> {
  const alvo = alvoDe(raiz)
  if ('codigo' in alvo) return alvo
  // A correção avulsa não tem quadro, e ninguém mais mexe na branch dela.
  if (alvo.tipo === 'avulsa') return trazerComOQuadro(raiz, alvo, opcoes)
  return sobATrava(raiz, opcoes, () => trazerComOQuadro(raiz, alvo, opcoes))
}

// ------------------------------------------------------------------------------------------------------- o que se confere

/** O título é o que está na linha do número; o que quebra para a de baixo não entra na comparação. */
function decisaoRepetida(raiz: string): string | null {
  const documento = tenta(raiz, 'show', `HEAD:${DOCUMENTO_DAS_DECISOES}`)
  if (!documento.ok) return null
  const titulos = new Map<string, string>()
  for (const [, numero = '', titulo = ''] of documento.saida.matchAll(/^\*\*D(\d+) — (.*)$/gm)) {
    const anterior = titulos.get(numero)
    if (anterior !== undefined && anterior !== titulo) return `a D${numero} aparece duas vezes em ${DOCUMENTO_DAS_DECISOES}, com títulos diferentes.`
    titulos.set(numero, titulo)
  }
  return null
}

function faixaCruzada(raiz: string): string | null {
  try {
    const [cruzada] = faixasCruzadas(reservasDosAndares(andaresDoGit(raiz)))
    if (cruzada === undefined) return null
    return `faixa de migration cruzada: ${cruzada[0].funcionalidade} e ${cruzada[1].funcionalidade} reservaram o mesmo número.`
  } catch (erro) {
    return (erro as Error).message
  }
}

/** O commit que o Validador viu, na mesma rodada do veredito. */
const commitValidado = (documento: string) => /^\*\*Commit validado:\*\* `?([0-9a-f]{7,40})/m.exec(rodadaQueVale(documento) ?? '')?.[1]

/** Os arquivos que a spec mudou, pelo nome que tinham nos commits dela e pelo que têm no HEAD: a `develop` pode tê-los renomeado. */
function arquivosDaSpec(raiz: string): Set<string> {
  const nosCommits = linhasDe(git(raiz, 'log', '--no-merges', '--no-renames', '--format=', '--name-only', 'HEAD', ...foraDaDevelop(raiz)))
  const diferemDe = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref)).map((ref) => linhasDe(git(raiz, 'diff', '--no-renames', '--name-only', ref, 'HEAD')))
  // O que difere de uma `develop` só veio da outra.
  const noHead = (diferemDe[0] ?? []).filter((arquivo) => diferemDe.every((nomes) => nomes.includes(arquivo)))
  return new Set([...nosCommits, ...noHead])
}

/** Na spec: há validação aprovada, e a `develop` não trouxe depois dela código em arquivo que a spec mudou. */
function semValidacaoQueValha(raiz: string, funcionalidade: string): string | null {
  const caminho = `tasks/prd-${funcionalidade}/validacao.md`
  const documento = tenta(raiz, 'show', `HEAD:${caminho}`)
  const validacao = documento.ok ? lerValidacao(documento.saida) : null
  if (validacao === null || validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
    return `${funcionalidade} não tem validação aprovada em ${caminho}.`
  }
  const validado = commitValidado(documento.saida)
  if (validado === undefined || !existe(raiz, validado)) return `o ${caminho} não diz um "Commit validado" que exista aqui.`
  const dela = arquivosDaSpec(raiz)
  const mexidos = new Set(trazidoDaDevelop(raiz, validado).filter((arquivo) => dela.has(arquivo) && !ehSoDocumento([arquivo])))
  if (mexidos.size === 0) return null
  return `a develop trouxe código em arquivo da spec depois da validação (${[...mexidos].join(', ')}): valide de novo.`
}

function julgarPouso(raiz: string, alvo: Alvo, opcoes: OpcoesDoPouso): Resultado {
  const motivo =
    developForaDoHead(raiz) ??
    somaSemVerde(raiz, alvo.branch, opcoes) ??
    decisaoRepetida(raiz) ??
    faixaCruzada(raiz) ??
    (alvo.tipo === 'spec' ? semValidacaoQueValha(raiz, alvo.dona) : null)
  if (motivo !== null) return recusa(motivo)
  return { codigo: 0, texto: `${alvo.branch} pode pousar: a develop está no HEAD e a soma está verde.` }
}

export function conferir(raiz: string, opcoes: OpcoesDoPouso = {}): Resultado {
  const alvo = alvoDe(raiz)
  if ('codigo' in alvo) return alvo
  const avisos = buscarComAviso(raiz)
  return comAvisos(julgarPouso(raiz, alvo, opcoes), avisos)
}

// --------------------------------------------------------------------------------------------------------------- as vezes

const agora = () => new Date().toISOString()

/** A vez que está com outra dona, ou `null` quando está livre ou já é desta. */
const vezDeOutra = (vez: Vez | null, dona: string) => (vez === null || vez.dona === dona ? null : vez)

async function tomarOValidador(raiz: string, alvo: Alvo, opcoes: OpcoesDoPouso): Promise<Resultado> {
  const fora = developForaDoHead(raiz)
  if (fora !== null) return recusa(fora)
  // Sem código da `develop` por merge, a validação parte como com uma spec só, sem esperar a esteira.
  const vermelho = ehSoDocumento(trazidoDaDevelop(raiz)) ? null : somaSemVerde(raiz, alvo.branch, opcoes)
  if (vermelho !== null) return recusa(`${vermelho}. A spec recebeu código da develop, e a validação é sobre a soma.`)
  return comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
    const vez = registro.validacao
    const outra = vezDeOutra(vez, alvo.dona)
    if (outra !== null) return recusa(`o Validador está com ${outra.dona} desde ${outra.desde}.`)
    registro.validacao = { dona: alvo.dona, desde: vez?.desde ?? agora(), commit: git(raiz, 'rev-parse', 'HEAD') }
    gravar()
    return { codigo: 0, texto: `O Validador é de ${alvo.dona}. Ao receber o veredito: node tools/processo/pouso.ts validar --fim ${alvo.dona}` }
  })
}

export async function validar(raiz: string, opcoes: OpcoesDoPouso = {}): Promise<Resultado> {
  const alvo = alvoDe(raiz)
  if ('codigo' in alvo) return alvo
  if (alvo.tipo !== 'spec') return recusa('a vez do Validador é de uma spec: a correção avulsa não se valida.')
  const avisos = buscarComAviso(raiz)
  return comAvisos(await tomarOValidador(raiz, alvo, opcoes), avisos)
}

export async function validarFim(raiz: string, funcionalidade: string, opcoes: OpcoesDoPouso = {}): Promise<Resultado> {
  return comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
    if (registro.validacao?.dona !== funcionalidade) return recusa(`o Validador não está com ${funcionalidade}.`)
    registro.validacao = null
    gravar()
    return { codigo: 0, texto: `${funcionalidade} devolveu o Validador.` }
  })
}

const pousoDeOutra = (vez: Vez) => recusa(`a vez do pouso é de ${vez.dona}, desde ${vez.desde}.`)

/** Toma a vez e, com ela na mão, confere de novo: a `develop` pode ter andado entre a primeira conferência e a vez. */
export async function pegar(raiz: string, opcoes: OpcoesDoPouso = {}): Promise<Resultado> {
  const alvo = alvoDe(raiz)
  if ('codigo' in alvo) return alvo
  // Só para dizer o motivo certo cedo. Quem decide é a leitura sob a trava, logo abaixo.
  const vista = vezDeOutra(lerRegistro(caminhoDoRegistro(raiz))?.pouso ?? null, alvo.dona)
  if (vista !== null) return pousoDeOutra(vista)
  const antes = conferir(raiz, opcoes)
  if (antes.codigo !== 0) return antes
  const tomada = await comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
    const vez = registro.pouso
    const outra = vezDeOutra(vez, alvo.dona)
    if (outra !== null) return pousoDeOutra(outra)
    registro.pouso = { dona: alvo.dona, desde: vez?.desde ?? agora(), commit: null }
    gravar()
    return { codigo: 0, texto: '' }
  })
  if (tomada.codigo !== 0) return tomada
  const depois = conferir(raiz, opcoes)
  return comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
    const vez = registro.pouso
    if (vez?.dona !== alvo.dona) return recusa('a vez do pouso foi solta enquanto a conferência rodava. Peça de novo.')
    const commit = git(raiz, 'rev-parse', 'HEAD')
    registro.pouso = depois.codigo === 0 ? { ...vez, commit } : null
    gravar()
    if (depois.codigo !== 0) return depois
    return { codigo: 0, texto: `A vez do pouso é de ${alvo.dona}, no commit ${curto(commit)}.` }
  })
}

/** Com `pousou`, o commit da vez tem de estar na `develop` do GitHub; sem, é desistência. */
export async function soltar(raiz: string, dona: string, opcoes: OpcoesDoPouso & { pousou?: boolean } = {}): Promise<Resultado> {
  const pousou = opcoes.pousou ?? false
  if (pousou) buscarDevelop(raiz)
  return comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
    const vez = registro.pouso
    if (vez?.dona !== dona) return recusa(`a vez do pouso não é de ${dona}.`)
    if (pousou) {
      if (vez.commit === null || !contem(raiz, vez.commit, DEVELOP_DO_GITHUB)) {
        return recusa(`o commit de ${dona} não está na develop do GitHub: faça o push antes, ou solte sem --pousou.`)
      }
      registro.specs = registro.specs.map((spec) => (spec.funcionalidade === dona ? { ...spec, pousada: true } : spec))
      registro.decisoes = registro.decisoes.filter((item) => item.funcionalidade !== dona)
    }
    registro.pouso = null
    gravar()
    return { codigo: 0, texto: pousou ? `${dona} pousou, e a vez está livre.` : `${dona} soltou a vez do pouso sem pousar.` }
  })
}

// -------------------------------------------------------------------------------------------------------------------- CLI

const USO = 'use `trazer`, `validar`, `validar --fim <funcionalidade>`, `conferir`, `pegar` ou `soltar <funcionalidade|slug> [--pousou]`'

export async function executar(raiz: string, argumentos: string[], ambiente: NodeJS.ProcessEnv): Promise<Resultado> {
  let lidos
  try {
    lidos = parseArgs({ args: argumentos, allowPositionals: true, options: { fim: { type: 'string' }, pousou: { type: 'boolean' } } })
  } catch {
    return recusa(USO)
  }
  const [comando, dona] = lidos.positionals
  const opcoes: OpcoesDoPouso = { ...opcoesDaMaquina(ambiente), ambiente }
  if (comando === 'trazer') return trazer(raiz, opcoes)
  if (comando === 'validar') return lidos.values.fim === undefined ? validar(raiz, opcoes) : validarFim(raiz, lidos.values.fim, opcoes)
  if (comando === 'conferir') return conferir(raiz, opcoes)
  if (comando === 'pegar') return pegar(raiz, opcoes)
  if (comando === 'soltar' && dona !== undefined) return soltar(raiz, dona, { ...opcoes, pousou: lidos.values.pousou ?? false })
  return recusa(USO)
}

if (import.meta.filename === process.argv[1]) {
  const resultado = await executar(process.cwd(), process.argv.slice(2), process.env)
  process.stdout.write(`${resultado.texto}\n`)
  process.exitCode = resultado.codigo
}
