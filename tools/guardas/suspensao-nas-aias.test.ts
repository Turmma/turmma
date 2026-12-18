import { describe, expect, it } from 'vitest'
import { FUNCOES, type ChaveDeFuncao } from '@educa/shared'
import {
  CAMINHO_DO_MAPA,
  chavesDeAltoRisco,
  leitorDoRepositorio,
  mapaDoReadme,
  MARCA_DA_F9,
  problemasDasAias,
  SEM_FALTA,
  type Leitor,
} from './suspensao-nas-aias.ts'

const ARQUIVO_DA_CHAVE: Readonly<Record<string, string>> = {
  correcao_de_objetiva: 'correcao.md',
  adaptacao: 'adaptacao.md',
  classificacao_do_material: 'diagnostico.md',
  tutor_com_o_aluno: 'tutor.md',
  sinais_para_o_professor: 'sinais.md',
  resumo_e_alerta: 'sinais.md',
}
const CHAVES = chavesDeAltoRisco()
const PROVA = '`apps/api/src/x.int.test.ts › o caso que existe` e `docs/runbook.md`'
const ARQUIVOS_DA_PROVA = { 'apps/api/src/x.int.test.ts': "it('o caso que existe no arquivo', () => {})", 'docs/runbook.md': '# Runbook' }

const linha = (situacao: string, prova: string): string => `| ${situacao} | o que acontece | ${prova} |`
const TRES_LINHAS = [linha('Suspensão da coordenação', PROVA), linha('**Suspensão da Turmma**, numa escola ou em todas', PROVA), linha('Incidente', PROVA)]
const tabela = (linhas: readonly string[], cabecalho = '| Situação | Comportamento | Prova |'): string => [cabecalho, '|---|---|---|', ...linhas].join('\n')

function readme(chaves: readonly string[] = CHAVES, arquivos: Readonly<Record<string, string>> = ARQUIVO_DA_CHAVE): string {
  const linhas = chaves.map((chave) => `| \`${chave}\` | \`${arquivos[chave] ?? ''}\` |`)
  return `# AIAs\n\n## O mapa chave → arquivo\n\n| Chave | Arquivo |\n|---|---|\n${linhas.join('\n')}\n\n## Outro\n`
}

function secao(corpo: string, titulo = '### 6.5 Suspensão numa escola'): string {
  return `# AIA\n\n## Etapa 6\n\n${titulo}\n\n${corpo}\n\n### 6.6 Atualização\n\ntexto\n`
}

interface Repositorio {
  readme?: string | null
  aias?: Readonly<Record<string, string>>
  extra?: Readonly<Record<string, string>>
  pasta?: boolean
}

function leitorDe({ readme: leitura = readme(), aias = {}, extra = {}, pasta = true }: Repositorio = {}): Leitor {
  const completas: Record<string, string> = { ...ARQUIVOS_DA_PROVA, ...extra }
  if (leitura !== null) completas[CAMINHO_DO_MAPA] = leitura
  for (const arquivo of new Set(Object.values(ARQUIVO_DA_CHAVE))) {
    completas[`docs/aia/${arquivo}`] = aias[arquivo] ?? secao(tabela(TRES_LINHAS) + '\n\n**[pendente]** F9 nos sinais do Tutor.')
  }
  for (const [arquivo, conteudo] of Object.entries(aias)) completas[`docs/aia/${arquivo}`] = conteudo
  return { existe: (caminho) => (caminho === 'docs/aia' ? pasta : caminho in completas), ler: (caminho) => completas[caminho] }
}

/** Roda a guarda sobre as chaves dadas, com o mapa só delas. */
function roda(chaves: ChaveDeFuncao[], repositorio: Repositorio = {}): string[] {
  return problemasDasAias(chaves, leitorDe({ readme: readme(chaves), ...repositorio }))
}

describe('guarda: a AIA diz como suspender a função', () => {
  it('as chaves vêm de `FUNCOES`: são as seis de alto risco, e a conversa e as ferramentas ficam de fora', () => {
    expect(CHAVES).toEqual(['correcao_de_objetiva', 'adaptacao', 'classificacao_do_material', 'tutor_com_o_aluno', 'sinais_para_o_professor', 'resumo_e_alerta'])
    expect(CHAVES.every((chave) => FUNCOES[chave].altoRisco)).toBe(true)
    expect(Object.keys(FUNCOES).filter((chave) => !CHAVES.includes(chave as ChaveDeFuncao))).toEqual(['conversa_e_ferramentas'])
  })

  it('no repositório, cada função de alto risco está no mapa do README, e a AIA dela tem a tabela com as três linhas e a prova de cada uma', () => {
    const leitor = leitorDoRepositorio()
    expect(problemasDasAias(CHAVES, leitor)).toEqual([])
    const mapa = mapaDoReadme(leitor.ler(CAMINHO_DO_MAPA) ?? '')
    expect([...(mapa?.keys() ?? [])]).toEqual(CHAVES)
  })

  it('passa: o repositório de teste tem a tabela, a prova com arquivo e caso, e os sinais do Tutor marcados', () => {
    expect(problemasDasAias(CHAVES, leitorDe())).toEqual([])
  })

  it('reprova: função de alto risco fora do mapa, e chave do mapa que não é função de alto risco', () => {
    const semATutor = CHAVES.filter((chave) => chave !== 'tutor_com_o_aluno')
    expect(problemasDasAias(CHAVES, leitorDe({ readme: readme(semATutor) }))).toEqual([`tutor_com_o_aluno: função de alto risco fora do mapa de ${CAMINHO_DO_MAPA}`])
    const comAConversa = readme([...CHAVES, 'conversa_e_ferramentas'], { ...ARQUIVO_DA_CHAVE, conversa_e_ferramentas: 'tutor.md' })
    expect(problemasDasAias(CHAVES, leitorDe({ readme: comAConversa }))).toEqual(['conversa_e_ferramentas: o mapa cita uma chave que não é função de alto risco em FUNCOES'])
  })

  it('reprova: o mapa aponta arquivo que não existe, ou que não é um arquivo da pasta das AIAs (outra pasta, o lote retido)', () => {
    const aponta = (arquivo: string): string => readme(CHAVES, { ...ARQUIVO_DA_CHAVE, tutor_com_o_aluno: arquivo })
    expect(problemasDasAias(CHAVES, leitorDe({ readme: aponta('sumiu.md') }))).toEqual(['tutor_com_o_aluno: o mapa aponta docs/aia/sumiu.md, que não existe'])
    for (const fora of ['ouro-retido/RETIDOS.md', '../runbook.md', 'tutor.ts', 'tutor.md.bak', '.md', '']) {
      expect(problemasDasAias(CHAVES, leitorDe({ readme: aponta(fora) })), fora).toEqual([`tutor_com_o_aluno: o mapa aponta "${fora}", que não é um arquivo de docs/aia/`])
    }
  })

  it('reprova: tabela sem uma das três linhas, uma de cada vez', () => {
    for (const [indice, nome] of ['Suspensão da coordenação', 'Suspensão da Turmma', 'Incidente'].entries()) {
      const aia = secao(tabela(TRES_LINHAS.filter((_, posicao) => posicao !== indice)))
      expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': aia } }), nome).toEqual([`tutor_com_o_aluno: a tabela de docs/aia/tutor.md não tem a linha "${nome}"`])
    }
  })

  it('reprova: a tabela com outro cabeçalho não conta, e a que tem as colunas na ordem certa, com marcação de negrito, conta', () => {
    const outro = secao(tabela(TRES_LINHAS, '| Quando | Comportamento | Prova |'))
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': outro } })).toHaveLength(3)
    const duasColunas = secao(tabela(TRES_LINHAS, '| Situação | Comportamento |'))
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': duasColunas } })).toHaveLength(3)
    const negrito = secao(tabela(TRES_LINHAS, '| **Situação** | Comportamento | PROVA |'))
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': negrito } })).toEqual([])
  })

  it('reprova: outro título, tabela em bloco de código ou fora da seção; o número na frente do título não atrapalha', () => {
    const outroTitulo = secao(tabela(TRES_LINHAS), '### 6.5 Suspensão da função')
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': outroTitulo } })).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md não tem a seção "Suspensão numa escola"'])
    const emCodigo = secao('```\n' + tabela(TRES_LINHAS) + '\n```')
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': emCodigo } })).toHaveLength(3)
    const foraDaSecao = `${secao('só texto')}\n### 6.7 Outra\n\n${tabela(TRES_LINHAS)}\n`
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': foraDaSecao } })).toHaveLength(3)
    const emTituloEmCodigo = `# AIA\n\n\`\`\`\n### 6.5 Suspensão numa escola\n\`\`\`\n\n${tabela(TRES_LINHAS)}\n`
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': emTituloEmCodigo } })).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md não tem a seção "Suspensão numa escola"'])
    const semNumero = `## Suspensão numa escola\n\n${tabela(TRES_LINHAS)}\n\n## Depois\n`
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': semNumero } })).toEqual([])
  })

  it('a seção vai até o próximo título do mesmo nível, e os subtítulos dela continuam nela', () => {
    const comSubtitulo = secao(`#### Sobre a coordenação\n\n  texto recuado\n#sem-espaco-nao-e-titulo\n\n${tabela(TRES_LINHAS)}`)
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': comSubtitulo } })).toEqual([])
  })

  it('as linhas da tabela podem vir em mais de uma tabela da seção, separadas por texto, e a tabela na última linha da seção também vale', () => {
    const separadas = secao(`${tabela(TRES_LINHAS.slice(0, 2))}\n\ntexto no meio\n\n${tabela([TRES_LINHAS[2] ?? ''])}`)
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': separadas } })).toEqual([])
    const noFim = `# AIA\n\n## Suspensão numa escola\n\n${tabela(TRES_LINHAS)}`
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': noFim } })).toEqual([])
    const emSecaoSeparada = `${secao('texto')}\n### 6.6 Outra\n\n${tabela(TRES_LINHAS.slice(0, 1))}\n\ntexto\n\n${tabela(TRES_LINHAS.slice(1))}\n`
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': emSecaoSeparada } })).toHaveLength(3)
  })

  it('reprova: prova com arquivo que não existe, ou da pasta do lote retido, sem ler o que há nela', () => {
    const lidos: string[] = []
    const inexistente = secao(tabela([linha('Suspensão da coordenação', '`apps/api/src/some.int.test.ts`'), TRES_LINHAS[1] ?? '', TRES_LINHAS[2] ?? '']))
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': inexistente } })).toEqual([
      'tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova cita apps/api/src/some.int.test.ts, que não existe',
    ])
    const retido = secao(tabela([linha('Suspensão da coordenação', '`docs/aia/ouro-retido/RETIDOS.json`'), TRES_LINHAS[1] ?? '', TRES_LINHAS[2] ?? '']))
    const leitorComRetido = leitorDe({ readme: readme(['tutor_com_o_aluno']), aias: { 'tutor.md': retido }, extra: { 'docs/aia/ouro-retido/RETIDOS.json': 'conteúdo retido' } })
    const resultado = problemasDasAias(['tutor_com_o_aluno'], { existe: leitorComRetido.existe, ler: (caminho) => (lidos.push(caminho), leitorComRetido.ler(caminho)) })
    expect(resultado).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova cita docs/aia/ouro-retido/RETIDOS.json, e o lote retido não é prova'])
    expect(lidos).not.toContain('docs/aia/ouro-retido/RETIDOS.json')
    expect(leitorComRetido.ler('docs/aia/ouro-retido/RETIDOS.json')).toBe('conteúdo retido')
  })

  it('reprova: o caminho da prova com `.`, `..` ou barra no começo é recusado sem ler, e o lote retido não entra por outra grafia', () => {
    for (const caminho of ['./docs/aia/ouro-retido/RETIDOS.json', 'docs/aia/x/../ouro-retido/RETIDOS.json', '../docs/aia/ouro-retido/RETIDOS.json', '/docs/aia/ouro-retido/RETIDOS.json', 'docs//aia/ouro-retido/RETIDOS.json']) {
      const lidos: string[] = []
      const aia = secao(tabela([linha('Suspensão da coordenação', `\`${caminho} › frase\``), TRES_LINHAS[1] ?? '', TRES_LINHAS[2] ?? '']))
      const base = leitorDe({ readme: readme(['tutor_com_o_aluno']), aias: { 'tutor.md': aia }, extra: { 'docs/aia/ouro-retido/RETIDOS.json': 'frase retida', [caminho]: 'frase retida' } })
      const resultado = problemasDasAias(['tutor_com_o_aluno'], { existe: base.existe, ler: (lido) => (lidos.push(lido), base.ler(lido)) })
      expect(resultado, caminho).toEqual([`tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova cita ${caminho}, e o caminho tem de ser a partir da raiz, sem "." nem ".."`])
      expect(lidos.filter((lido) => lido.includes('ouro-retido')), caminho).toEqual([])
    }
  })

  it('reprova: prova `arquivo › caso` com o caso que o arquivo não tem; caso vazio; o `…` no fim vale como começo do nome', () => {
    const com = (prova: string): string => secao(tabela([linha('Suspensão da coordenação', prova), TRES_LINHAS[1] ?? '', TRES_LINHAS[2] ?? '']))
    const resultado = (prova: string): string[] => roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': com(prova) } })
    expect(resultado('`apps/api/src/x.int.test.ts › o caso inventado`')).toEqual([
      'tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova cita o caso "o caso inventado", que não está em apps/api/src/x.int.test.ts',
    ])
    expect(resultado('`apps/api/src/x.int.test.ts › …`')).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova cita apps/api/src/x.int.test.ts com o caso vazio'])
    expect(resultado('`apps/api/src/x.int.test.ts › o caso que existe…`')).toEqual([])
    expect(resultado('`apps/api/src/x.int.test.ts › o caso que existe...`')).toEqual([])
    expect(resultado('`apps/api/src/x.int.test.ts`')).toEqual([])
  })

  it('reprova: "leitura do código" sem motivo, e linha sem prova nenhuma; com o motivo, passa', () => {
    const com = (prova: string): string => secao(tabela([linha('Suspensão da coordenação', prova), TRES_LINHAS[1] ?? '', TRES_LINHAS[2] ?? '']))
    const resultado = (prova: string): string[] => roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': com(prova) } })
    const semMotivo = 'tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": "leitura do código" sem o motivo: diga o que o código faz ou não faz'
    expect(resultado('leitura do código')).toEqual([semMotivo])
    expect(resultado('**leitura do código**: `apps/api/src/x.int.test.ts`')).toEqual([semMotivo])
    expect(resultado('leitura do código `um dois três quatro`')).toEqual([semMotivo])
    expect(resultado('leitura do código: ; , . ( ) ** :')).toEqual([semMotivo])
    expect(resultado('leitura do código: ab cd')).toEqual([semMotivo])
    expect(resultado('leitura do código: não consulta suspensão')).toEqual([])
    expect(resultado('Leitura do código: o serviço não consulta a suspensão')).toEqual([])
    expect(resultado('**leitura do código**: o serviço não consulta a suspensão')).toEqual([])
    expect(resultado('`EFEITO_DA_SUSPENSAO.adaptacao`')).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova não aponta arquivo nem diz "leitura do código"'])
    expect(resultado('`/v1/governanca/funcoes/adaptacao`')).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova não aponta arquivo nem diz "leitura do código"'])
    expect(resultado('—')).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova não aponta arquivo nem diz "leitura do código"'])
    expect(resultado('`POST /v1/governanca/funcoes/:chave/suspender` e `FUNCAO_SUSPENSA`')).toEqual(['tutor_com_o_aluno: docs/aia/tutor.md, linha "Suspensão da coordenação": a prova não aponta arquivo nem diz "leitura do código"'])
  })

  it('reprova: a prova de linha que não é das três, na mesma tabela, também confere', () => {
    const aia = secao(tabela([...TRES_LINHAS, linha('Lote pendente', '`apps/api/src/some.int.test.ts`')]))
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': aia } })).toEqual([
      'tutor_com_o_aluno: docs/aia/tutor.md, linha "Lote pendente": a prova cita apps/api/src/some.int.test.ts, que não existe',
    ])
  })

  it('"Falta:" é proibido na adaptação e no `resumo_e_alerta`, e a do Tutor passa com ele', () => {
    expect(SEM_FALTA).toEqual(['adaptacao', 'resumo_e_alerta'])
    const comFalta = secao(`${tabela(TRES_LINHAS)}\n\n**Falta:** o caso do incidente.`)
    expect(roda(['adaptacao'], { aias: { 'adaptacao.md': comFalta } })).toEqual(['adaptacao: a seção de docs/aia/adaptacao.md deixa algo por fazer ("Falta:"), e esta função fecha a suspensão'])
    expect(roda(['resumo_e_alerta'], { aias: { 'sinais.md': comFalta } })).toEqual(['resumo_e_alerta: a seção de docs/aia/sinais.md deixa algo por fazer ("Falta:"), e esta função fecha a suspensão'])
    expect(roda(['tutor_com_o_aluno'], { aias: { 'tutor.md': comFalta } })).toEqual([])
    const comFaltaNegrito = secao(`${tabela(TRES_LINHAS)}\n\n**Falta**: o caso do incidente.`)
    expect(problemasDasAias(['adaptacao'], leitorDe({ readme: readme(['adaptacao']), aias: { 'adaptacao.md': comFaltaNegrito } }))).toHaveLength(1)
    const faltaNoutraSecao = `${secao(tabela(TRES_LINHAS))}\nFalta: algo de outra seção.\n`
    expect(roda(['adaptacao'], { aias: { 'adaptacao.md': faltaNoutraSecao } })).toEqual([])
    const faltaEmCodigo = secao(`${tabela(TRES_LINHAS)}\n\n\`\`\`\nFalta: exemplo\n\`\`\``)
    expect(roda(['adaptacao'], { aias: { 'adaptacao.md': faltaEmCodigo } })).toEqual([])
  })

  it('os sinais do Tutor ficam marcados **[pendente]** F9, e só eles', () => {
    expect(MARCA_DA_F9).toBe('**[pendente]** F9')
    const semMarca = secao(tabela(TRES_LINHAS))
    expect(roda(['sinais_para_o_professor'], { aias: { 'sinais.md': semMarca } })).toEqual(['sinais_para_o_professor: a seção de docs/aia/sinais.md não marca os sinais do Tutor com **[pendente]** F9'])
    expect(roda(['resumo_e_alerta', 'tutor_com_o_aluno'], { aias: { 'sinais.md': semMarca, 'tutor.md': semMarca } })).toEqual([])
    const marcaForaDaSecao = `${semMarca}\n**[pendente]** F9\n`
    expect(roda(['sinais_para_o_professor'], { aias: { 'sinais.md': marcaForaDaSecao } })).toHaveLength(1)
  })

  it('reprova: sem mapa, sem chaves de alto risco ou sem `docs/aia/`: o alvo não existe', () => {
    expect(problemasDasAias(CHAVES, leitorDe({ readme: null }))).toEqual([`${CAMINHO_DO_MAPA} não tem o mapa "chave → arquivo": o alvo da guarda não existe`])
    expect(problemasDasAias(CHAVES, leitorDe({ readme: '# AIAs\n\n## Outro título\n\n| `tutor_com_o_aluno` | `tutor.md` |\n' }))).toEqual([`${CAMINHO_DO_MAPA} não tem o mapa "chave → arquivo": o alvo da guarda não existe`])
    expect(problemasDasAias(CHAVES, leitorDe({ readme: '# AIAs\n\n## O mapa chave → arquivo\n\nsem tabela\n' }))).toEqual([`${CAMINHO_DO_MAPA} não tem o mapa "chave → arquivo": o alvo da guarda não existe`])
    expect(problemasDasAias([], leitorDe())).toEqual(['nenhuma função de alto risco em FUNCOES: o alvo da guarda não existe'])
    expect(problemasDasAias(CHAVES, leitorDe({ pasta: false }))).toEqual(['docs/aia/ não existe: o alvo da guarda não existe'])
  })
})
