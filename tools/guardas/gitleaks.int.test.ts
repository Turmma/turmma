import { execFileSync, spawnSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { argumentosGitleaks } from '../ci/etapas-de-guarda.ts'
import { etapasDoSegredo } from '../ci/etapas-do-segredo.ts'
import { raizRepositorio } from '../ci/executar.ts'
import { gitNaPasta, pastaComoRepositorio } from '../ci/pasta-como-repositorio.ts'

// O gitleaks de verdade, na mesma imagem e com os mesmos argumentos da esteira, sobre um
// repositório temporário com o `.gitleaks.toml` do projeto. Prova que o segredo falso reprova
// onde quer que seja commitado, inclusive nos arquivos que têm uma linha na allowlist.
//
// Nenhum caso daqui varre o repositório de verdade: a varredura cresce com o repositório e passa do prazo de um caso, e na
// integração o checkout é raso, só com o último commit (esteira 51228544336). Quem a faz é a guarda `segredo`, na esteira
// (`ci:verificar`) e no portão local.

// O gitleaks descarta o achado genérico cujo segredo contém uma palavra da lista dele, sem diferenciar maiúscula ("vpn", por
// exemplo). Sem vogal não bastava: consoantes soltas formam palavras assim em cerca de 0,5% das chaves (esteira 40214908506).
// Por isso a chave alterna letra e dígito, e duas letras nunca ficam juntas. Isso cobre a palavra de duas letras ou mais; não cobre
// palavra de uma letra só nem palavra que tenha dígito, caso a lista do gitleaks mude de versão. Quem pega essa mudança é o caso
// das 1500 amostras, mais abaixo.
const LETRAS = 'BCDFGHJKLMNPQRSTVWXZbcdfghjklmnpqrstvwxz'
const DIGITOS = '0123456789'
const CAMINHO_DA_FIXTURE = 'tools/guardas/__fixtures__/segredo-falso.ts'

const diretorios: string[] = []

afterEach(() => {
  vi.unstubAllEnvs()
  for (const diretorio of diretorios.splice(0)) rmSync(diretorio, { recursive: true, force: true })
})

function aleatorio(tamanho: number): string {
  return Array.from({ length: tamanho }, (_, posicao) => {
    const grupo = posicao % 2 === 0 ? LETRAS : DIGITOS
    return grupo[randomInt(grupo.length)]
  }).join('')
}

const ARQUIVO_DO_CONVITE = 'apps/api/test/convite.int.test.ts'

/**
 * A linha que o `.gitleaks.toml` perdoa no teste do convite, lida do arquivo real. Escrita aqui como
 * texto, ela seria um achado neste arquivo, que não tem exceção. Se ela sair do teste do convite, a
 * exceção ficou velha, e este teste avisa.
 */
function linhaPerdoadaDoConvite(): string {
  const linha = readFileSync(join(raizRepositorio, ARQUIVO_DO_CONVITE), 'utf8')
    .split('\n')
    .find((texto) => texto.includes('aceitar(deB.token'))
  if (linha === undefined) throw new Error(`a linha perdoada saiu de ${ARQUIVO_DO_CONVITE}: a exceção do .gitleaks.toml ficou velha`)
  return linha
}

/** Token no formato de um PAT do GitHub, aleatório a cada execução e nunca gravado no repositório. */
function tokenFalso(): string {
  return `ghp_${aleatorio(36)}`
}

function git(repositorio: string, ...argumentos: string[]): void {
  gitNaPasta(repositorio, ...argumentos)
}

/**
 * Repositório temporário com o `.gitleaks.toml` do projeto e um commit por item de `commits`,
 * cada um gravando os arquivos dados (conteúdo `null` apaga o arquivo).
 */
function repositorioCom(...commits: Record<string, string | null>[]): string {
  const repositorio = mkdtempSync(join(tmpdir(), 'educa-gitleaks-'))
  diretorios.push(repositorio)
  git(repositorio, 'init', '--quiet')
  copyFileSync(join(raizRepositorio, '.gitleaks.toml'), join(repositorio, '.gitleaks.toml'))
  commits.forEach((arquivos, indice) => {
    for (const [caminho, conteudo] of Object.entries(arquivos)) {
      if (conteudo === null) {
        rmSync(join(repositorio, caminho))
        continue
      }
      mkdirSync(dirname(join(repositorio, caminho)), { recursive: true })
      writeFileSync(join(repositorio, caminho), conteudo)
    }
    git(repositorio, 'add', '--all')
    git(repositorio, 'commit', '--quiet', '--message', `fixture ${indice + 1}`)
  })
  return repositorio
}

interface Varredura {
  codigo: number | null
  saida: string
}

function varrer(repositorio: string): Varredura {
  return rodarGitleaks(argumentosGitleaks(repositorio))
}

/** 64 MB: a varredura de muitas amostras de uma vez imprime um achado por arquivo, e o padrão de 1 MB cortaria a saída. */
function rodarGitleaks(argumentos: string[]): Varredura {
  const resultado = spawnSync('docker', [...argumentos, '--verbose'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  return { codigo: resultado.status, saida: `${resultado.stdout}${resultado.stderr}` }
}

describe('a chave falsa dos testes', () => {
  it('alterna letra e dígito: sem duas letras juntas, nenhuma palavra da lista de descarte do gitleaks cabe nela', () => {
    for (let amostra = 0; amostra < 200; amostra++) {
      const chave = aleatorio(40)
      expect(chave).toHaveLength(40)
      expect(/[A-Za-z]{2}/.test(chave), 'duas letras seguidas').toBe(false)
    }
  })
})

describe('pastaComoRepositorio', () => {
  function pastaComArquivo(): string {
    const pasta = mkdtempSync(join(tmpdir(), 'educa-gitleaks-pasta-'))
    diretorios.push(pasta)
    writeFileSync(join(pasta, 'b.txt'), 'b\n')
    return pasta
  }

  const arquivosVersionados = (pasta: string) => execFileSync('git', ['ls-files'], { cwd: pasta, encoding: 'utf8' }).split('\n').filter(Boolean).sort()

  it('não herda o ambiente de um hook: com GIT_DIR apontando para outro repositório, o init, o add e o commit ficam na pasta', () => {
    const outro = repositorioCom({ 'a.txt': 'a\n' })
    const pasta = pastaComArquivo()
    vi.stubEnv('GIT_DIR', join(outro, '.git'))
    pastaComoRepositorio(pasta, join(raizRepositorio, '.gitleaks.toml'))
    vi.unstubAllEnvs()
    expect(existsSync(join(pasta, '.git'))).toBe(true)
    expect(execFileSync('git', ['rev-list', '--count', 'HEAD'], { cwd: outro, encoding: 'utf8' }).trim()).toBe('1')
    expect(arquivosVersionados(pasta)).toEqual(['.gitleaks.toml', 'b.txt'])
  })

  it('não herda a configuração do desenvolvedor: o init.templateDir do ~/.gitconfig não vale na pasta', () => {
    // O `~/.gitconfig` é onde o git do desenvolvedor lê a configuração global de verdade (a variável `GIT_CONFIG_GLOBAL` já cairia no
    // filtro das `GIT_*`, e não provaria a cláusula). O molde de `git init` leva o arquivo `marcador` a todo `.git` novo, se valesse.
    const casa = mkdtempSync(join(tmpdir(), 'educa-gitleaks-casa-'))
    diretorios.push(casa)
    const molde = join(casa, 'molde')
    mkdirSync(molde)
    writeFileSync(join(molde, 'marcador'), 'x')
    writeFileSync(join(casa, '.gitconfig'), `[init]\n\ttemplateDir = ${molde}\n`)
    const pasta = pastaComArquivo()
    vi.stubEnv('HOME', casa)
    vi.stubEnv('XDG_CONFIG_HOME', join(casa, '.config'))
    pastaComoRepositorio(pasta, join(raizRepositorio, '.gitleaks.toml'))
    vi.unstubAllEnvs()
    expect(existsSync(join(pasta, '.git'))).toBe(true)
    expect(existsSync(join(pasta, '.git', 'marcador'))).toBe(false)
    expect(arquivosVersionados(pasta)).toEqual(['.gitleaks.toml', 'b.txt'])
  })
})

describe('gitleaks com o .gitleaks.toml do projeto', () => {
  it('reprova a chave genérica em todas as amostras de uma vez: nenhuma é descartada como palavra comum (esteira 40214908506)', () => {
    // Esteira 40214908506. Mil e quinhentas amostras no mesmo commit tornam a oscilação certa, e não mais uma questão de sorte.
    // Metade em minúsculas, que é o formato do caso `comprida` (alfabeto menor, entropia mais baixa).
    const total = 1500
    const caminhoDaAmostra = (indice: number) => `tasks/prd-amostra/${indice}_task.md`
    const linhaDaAmostra = (indice: number) => {
      const chave = aleatorio(40)
      return `   ${linhaDeChave('Sort', indice % 2 === 0 ? chave : chave.toLowerCase())}\n`
    }
    const arquivos = Object.fromEntries(Array.from({ length: total }, (_, indice) => [caminhoDaAmostra(indice), linhaDaAmostra(indice)]))
    const { codigo, saida } = varrer(repositorioCom(arquivos))
    expect(codigo).toBe(1)
    // Conta pela linha `File:` da saída `--verbose` do gitleaks v8.30.1 (IMAGEM_GITLEAKS). Se a imagem subir e o formato mudar,
    // este caso falha sem haver vazamento: ajuste a expressão, e não o total.
    const reprovados = new Set(saida.match(/^File:\s+tasks\/prd-amostra\/\d+_task\.md$/gm))
    expect(reprovados.size).toBe(total)
  })

  it('reprova a fixture de segredo falso, sem mostrar o segredo no log', () => {
    const token = tokenFalso()
    const conteudo = readFileSync(join(raizRepositorio, CAMINHO_DA_FIXTURE), 'utf8').replace('__SEGREDO_FALSO__', token)
    const { codigo, saida } = varrer(repositorioCom({ [CAMINHO_DA_FIXTURE]: conteudo }))
    expect(codigo).toBe(1)
    expect(saida).toMatch(/RuleID:\s+github-pat/)
    expect(saida).toContain(`File:        ${CAMINHO_DA_FIXTURE}`)
    expect(saida).not.toContain(token)
  })

  it('reprova o segredo nos arquivos que têm linha na allowlist: a exceção é da linha, não do arquivo', () => {
    const caminhos = ['tasks/prd-fundacao-tecnica/techspec.md', '.claude/skills/playwright-best-practices/advanced/authentication-flows.md', 'apps/api/test/convite.int.test.ts']
    const arquivos = Object.fromEntries(caminhos.map((caminho) => [caminho, `token de exemplo: ${tokenFalso()}\n`]))
    const { codigo, saida } = varrer(repositorioCom(arquivos))
    expect(codigo).toBe(1)
    for (const caminho of caminhos) expect(saida).toContain(`File:        ${caminho}`)
  })

  it('reprova a linha perdoada quando ela aparece em outro arquivo: a exceção é do arquivo e da linha juntos', () => {
    const { codigo, saida } = varrer(repositorioCom({ 'apps/api/test/outro.int.test.ts': `${linhaPerdoadaDoConvite()}\n` }))
    expect(codigo).toBe(1)
    expect(saida).toContain('File:        apps/api/test/outro.int.test.ts')
  })

  it('reprova o segredo colado antes da linha perdoada, na mesma linha: a exceção é da linha inteira, do começo ao fim', () => {
    const colada = `${tokenFalso()} ${linhaPerdoadaDoConvite().trimStart()}\n`
    const { codigo, saida } = varrer(repositorioCom({ [ARQUIVO_DO_CONVITE]: colada }))
    expect(codigo).toBe(1)
    expect(saida).toContain(`File:        ${ARQUIVO_DO_CONVITE}`)
  })

  it('reprova o segredo que foi commitado e apagado no commit seguinte: a varredura é do histórico', () => {
    const caminho = 'apps/api/src/config.ts'
    const repositorio = repositorioCom({ [caminho]: `export const token = '${tokenFalso()}'\n` }, { [caminho]: null })
    const { codigo, saida } = varrer(repositorio)
    expect(codigo).toBe(1)
    expect(saida).toContain(`File:        ${caminho}`)
  })

  it('reprova chave genérica de alta entropia: a allowlist não desliga a regra generic-api-key inteira', () => {
    const chave = aleatorio(40)
    const { codigo, saida } = varrer(repositorioCom({ 'apps/api/src/cliente.ts': `const apiKey = '${chave}'\n` }))
    expect(codigo).toBe(1)
    expect(saida).toMatch(/RuleID:\s+generic-api-key/)
    expect(saida).not.toContain(chave)
  })

  // A linha da tarefa 5.0 do F3 que reprovou a branch da spec em 09/10/2026, e o documento em que ela está.
  const TAREFA_COM_PLANO = 'tasks/prd-lgpd-e-titular/5_task.md'
  // Montada em pedaços: escrita inteira aqui, este arquivo de teste seria reprovado pela própria guarda.
  const COLUNA_DO_PLANO = ['expurgo_execucao_1', 'em'].join('.')
  const linhaDeChave = (rotulo: string, colunas: string) => `${rotulo} ${'Key'}${':'} ${colunas}`
  const LINHA_DO_PLANO = `${' '.repeat(23)}${linhaDeChave('Sort', COLUNA_DO_PLANO)}`

  it('deixa passar as linhas de chave de um plano do Postgres colado no documento de tarefa', () => {
    const plano = [' Sort (actual time=0.750..0.972 rows=4488.00 loops=1)', LINHA_DO_PLANO, `         ${linhaDeChave('Sort', 'desativado_em, id')}`, `   ${linhaDeChave('Group', 'escola_id, tentativa_atividade.aluno_id DESC')}`, ''].join('\n')
    const { codigo, saida } = varrer(repositorioCom({ [TAREFA_COM_PLANO]: plano }))
    expect(codigo, saida).toBe(0)
  })

  it('a exceção do plano é do documento de tarefa e do nome de coluna: fora dele, ou com uma chave no lugar, reprova', () => {
    // A mesma linha em arquivo que não é documento de tarefa.
    const fora = varrer(repositorioCom({ 'docs/plano.md': `${LINHA_DO_PLANO}\n` }))
    expect(fora.codigo, fora.saida).toBe(1)
    expect(fora.saida).toContain('File:        docs/plano.md')
    // Uma chave de verdade no lugar do nome de coluna, no documento de tarefa.
    const chave = aleatorio(40)
    const comChave = varrer(repositorioCom({ [TAREFA_COM_PLANO]: `   ${linhaDeChave('Sort', chave)}\n` }))
    expect(comChave.codigo, comChave.saida).toBe(1)
    expect(comChave.saida).not.toContain(chave)
    // Em minúsculas, mas comprida demais para nome de coluna: também não passa.
    const comprida = varrer(repositorioCom({ [TAREFA_COM_PLANO]: `   ${linhaDeChave('Sort', aleatorio(40).toLowerCase())}\n` }))
    expect(comprida.codigo, comprida.saida).toBe(1)
    // Um segredo em outra linha do mesmo documento: a exceção é da linha, não do arquivo.
    const outraLinha = varrer(repositorioCom({ [TAREFA_COM_PLANO]: `${LINHA_DO_PLANO}\ntoken de exemplo: ${tokenFalso()}\n` }))
    expect(outraLinha.codigo, outraLinha.saida).toBe(1)
    expect(outraLinha.saida).toMatch(/RuleID:\s+github-pat/)
  })

  /** A varredura que o portão local faz nos arquivos ainda sem commit: a pasta vira um repositório de um commit só (`pastaComoRepositorio`), como em `tools/ci/segredo.ts`. */
  function varrerPasta(arquivos: Record<string, string>): Varredura {
    const pasta = mkdtempSync(join(tmpdir(), 'educa-gitleaks-pasta-'))
    diretorios.push(pasta)
    for (const [caminho, conteudo] of Object.entries(arquivos)) {
      mkdirSync(dirname(join(pasta, caminho)), { recursive: true })
      writeFileSync(join(pasta, caminho), conteudo)
    }
    pastaComoRepositorio(pasta, join(raizRepositorio, '.gitleaks.toml'))
    return varrer(pasta)
  }

  it('reprova o segredo em arquivo ainda sem commit, com o caminho relativo, e as exceções por caminho continuam valendo', () => {
    const token = tokenFalso()
    const comSegredo = varrerPasta({ 'apps/api/src/config.ts': `export const token = '${token}'\n`, [TAREFA_COM_PLANO]: `${LINHA_DO_PLANO}\n` })
    expect(comSegredo.codigo, comSegredo.saida).toBe(1)
    expect(comSegredo.saida).toContain('File:        apps/api/src/config.ts')
    expect(comSegredo.saida).not.toContain(TAREFA_COM_PLANO)
    expect(comSegredo.saida).not.toContain(token)
    // Só o plano no documento de tarefa: nada a reprovar. E a mesma linha fora dele reprova, como no histórico.
    const soPlano = varrerPasta({ [TAREFA_COM_PLANO]: `${LINHA_DO_PLANO}\n` })
    expect(soPlano.codigo, soPlano.saida).toBe(0)
    expect(varrerPasta({ 'docs/plano.md': `${LINHA_DO_PLANO}\n` }).codigo).toBe(1)
  })

  it('reprova o segredo nos arquivos que têm exceção, também na varredura de pasta: o caminho perdoado não esvazia o arquivo', () => {
    // O gitleaks `dir` pula o arquivo cujo caminho casa com uma allowlist, sem olhar a regex de linha: o segredo no documento de
    // tarefa só aparecia depois do commit. Cada caminho abaixo tem uma exceção no `.gitleaks.toml`.
    const caminhos = [
      TAREFA_COM_PLANO,
      'tasks/prd-fundacao-tecnica/techspec.md',
      '.claude/skills/playwright-best-practices/advanced/authentication-flows.md',
      ARQUIVO_DO_CONVITE,
      'tasks/correcoes/2026-09-18-gitleaks-le-senha-de-teste-do-convite.md',
    ]
    const arquivos = Object.fromEntries(caminhos.map((caminho) => [caminho, `token de exemplo: ${tokenFalso()}\n`]))
    const { codigo, saida } = varrerPasta(arquivos)
    expect(codigo, saida).toBe(1)
    for (const caminho of caminhos) expect(saida).toContain(`File:        ${caminho}`)
  })

  it('na varredura de pasta, a exceção do plano e a do convite continuam valendo só para a linha: o plano passa, e um segredo na linha ao lado reprova', () => {
    const soPerdoadas = varrerPasta({ [TAREFA_COM_PLANO]: `${LINHA_DO_PLANO}\n`, [ARQUIVO_DO_CONVITE]: `${linhaPerdoadaDoConvite()}\n` })
    expect(soPerdoadas.codigo, soPerdoadas.saida).toBe(0)
    const comSegredo = varrerPasta({ [TAREFA_COM_PLANO]: `${LINHA_DO_PLANO}\ntoken de exemplo: ${tokenFalso()}\n` })
    expect(comSegredo.codigo, comSegredo.saida).toBe(1)
    expect(comSegredo.saida).toContain(`File:        ${TAREFA_COM_PLANO}`)
  })

  it('deixa passar um repositório sem segredo, para a falha acima ser do segredo e não da execução', () => {
    const conteudo = readFileSync(join(raizRepositorio, CAMINHO_DA_FIXTURE), 'utf8')
    const { codigo, saida } = varrer(repositorioCom({ [CAMINHO_DA_FIXTURE]: conteudo }))
    expect(codigo, saida).toBe(0)
  })

  it('num andar, que é uma árvore de trabalho do git, a guarda do portão local varre o histórico, e não sai verde com "0 commits scanned"', () => {
    const caminho = 'apps/api/src/config.ts'
    const token = tokenFalso()
    const repositorio = repositorioCom({ [caminho]: `export const token = '${token}'\n` }, { [caminho]: null })
    const base = mkdtempSync(join(tmpdir(), 'educa-gitleaks-andar-'))
    diretorios.push(base)
    const andar = join(base, 'andar')
    git(repositorio, 'worktree', 'add', '--quiet', '-b', 'andar', andar)
    const { etapas } = etapasDoSegredo(andar, [])
    const { codigo, saida } = rodarGitleaks([...(etapas[0]?.argumentos ?? [])])
    expect(codigo, saida).toBe(1)
    expect(saida).toContain(`File:        ${caminho}`)
    expect(saida).not.toContain(token)
  })
})
