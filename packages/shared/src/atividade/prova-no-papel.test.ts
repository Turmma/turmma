import { describe, expect, it } from 'vitest'
import { aplicarAtividadeRequestSchema, atividadeAplicadaSchema, camposInvalidosDaProva, ENVIOS_DA_TENTATIVA, MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA, ordensPossiveis, SEM_EMBARALHAR } from './atividade-aplicada.js'
import { questaoDoLoteSchema } from './correcao.js'
import { cabeNaFolha, DIAMETRO_DA_BOLINHA_MM, fimDaFolhaEmMm, geometriaDaFolha, MARCA_DE_CANTO_MM, MAXIMO_DE_LINHAS_DA_FOLHA, QR_DA_FOLHA_MM } from './folha.js'
import { cadernosQuerySchema, codigoDaFolhaSchema, correcaoDaDiscursivaNoPapelSchema, discursivasDoAlunoNoPapelResponseSchema, folhasResponseSchema, lancarDiscursivaRequestSchema, lancarRespostasRequestSchema, leituraResponseSchema, lerFolhaRequestSchema, marcaLidaSchema, reimpressaoResponseSchema } from './prova-no-papel.js'

const janela = { abreEm: '2026-12-02T10:00:00.000Z', fechaEm: '2026-12-02T11:30:00.000Z' }
const ALUNO = '0198f3a0-0000-7000-8000-000000000001'
const TUDO = { questoes: true, alternativas: true }
const PAPEL = { artefatoId: ALUNO, turmaId: ALUNO, avaliativa: true, modo: 'papel_foto', versoes: 2, janela, embaralhar: TUDO }

describe('os schemas da prova no papel', () => {
  it('o PUT da leitura é estrito: `imagem` é recusada, e o corpo válido passa com `substituir` falso por padrão', () => {
    const valido = { marcas: [{ posicao: 1, marca: 'A', conferida: false }] }
    expect(lerFolhaRequestSchema.parse(valido)).toEqual({ ...valido, substituir: false })
    expect(lerFolhaRequestSchema.safeParse({ ...valido, imagem: 'data:image/jpeg;base64,AAAA' }).success).toBe(false)
    expect(lerFolhaRequestSchema.safeParse({ marcas: [{ posicao: 1, marca: 'A', conferida: false, imagem: 'x' }] }).success).toBe(false)
  })

  it('o envio `papel` entra em `ENVIOS_DA_TENTATIVA`', () => {
    expect(ENVIOS_DA_TENTATIVA).toContain('papel')
  })

  it('`anulada` só com `conferida`: a leitura nunca anula sozinha; a letra e o branco passam com ou sem conferência', () => {
    expect(marcaLidaSchema.safeParse({ posicao: 3, marca: 'anulada', conferida: false }).success).toBe(false)
    expect(lerFolhaRequestSchema.safeParse({ marcas: [{ posicao: 3, marca: 'anulada', conferida: false }] }).success).toBe(false)
    expect(marcaLidaSchema.safeParse({ posicao: 3, marca: 'anulada', conferida: true }).success).toBe(true)
    for (const marca of ['A', 'B', 'C', 'D', 'branco']) for (const conferida of [true, false]) expect(marcaLidaSchema.safeParse({ posicao: 3, marca, conferida }).success, `${marca} ${String(conferida)}`).toBe(true)
  })

  it('a posição vai de 1 a 20 e não se repete; a marca fora do conjunto é recusada, nas duas rotas de escrita', () => {
    for (const posicao of [0, 21, 1.5]) expect(lerFolhaRequestSchema.safeParse({ marcas: [{ posicao, marca: 'A', conferida: false }] }).success, String(posicao)).toBe(false)
    expect(lerFolhaRequestSchema.safeParse({ marcas: [{ posicao: 1, marca: 'E', conferida: false }] }).success).toBe(false)
    expect(lerFolhaRequestSchema.safeParse({ marcas: [{ posicao: 1, marca: 'A', conferida: false }, { posicao: 1, marca: 'B', conferida: false }] }).success).toBe(false)
    expect(lancarRespostasRequestSchema.safeParse({ marcas: [{ posicao: 2, marca: 'branco' }, { posicao: 2, marca: 'A' }] }).success).toBe(false)
    expect(lancarRespostasRequestSchema.parse({ marcas: [{ posicao: 20, marca: 'anulada' }] })).toEqual({ marcas: [{ posicao: 20, marca: 'anulada' }], substituir: false })
    expect(lancarRespostasRequestSchema.safeParse({ marcas: [{ posicao: 1, marca: 'A', conferida: true }] }).success).toBe(false)
    expect(lancarRespostasRequestSchema.safeParse({ marcas: [{ posicao: 1, marca: 'A' }], imagem: 'data:image/jpeg;base64,AAAA' }).success).toBe(false)
    // Nenhuma marca não é leitura nem lançamento (a leitura vazia gravaria uma tentativa de quem não respondeu nada), e mais de 20 não cabe na folha: 21 sempre repete uma posição ou passa de 20.
    expect(lerFolhaRequestSchema.safeParse({ marcas: [] }).success).toBe(false)
    // No lançamento à mão a lista vazia é o "Marcar presente" da prova sem objetiva, que o serviço recusa na prova com objetiva.
    expect(lancarRespostasRequestSchema.parse({ marcas: [] })).toEqual({ marcas: [], substituir: false })
    const vinte = Array.from({ length: 20 }, (_, indice) => indice + 1)
    expect(lerFolhaRequestSchema.safeParse({ marcas: vinte.map((posicao) => ({ posicao, marca: 'B', conferida: false })) }).success).toBe(true)
    expect(lancarRespostasRequestSchema.safeParse({ marcas: vinte.map((posicao) => ({ posicao, marca: 'B' })) }).success).toBe(true)
    expect(lerFolhaRequestSchema.safeParse({ marcas: [...vinte, 1].map((posicao) => ({ posicao, marca: 'B', conferida: false })) }).success).toBe(false)
    expect(lancarRespostasRequestSchema.safeParse({ marcas: [...vinte, 21].map((posicao) => ({ posicao, marca: 'B' })) }).success).toBe(false)
  })

  it('o código da folha tem 12 caracteres de Crockford: sem `I`, `L`, `O` nem `U`, sem minúscula', () => {
    expect(codigoDaFolhaSchema.safeParse('0123456789AB').success).toBe(true)
    for (const ruim of ['0123456789A', '0123456789ABC', '0123456789AI', '0123456789AL', '0123456789AO', '0123456789AU', '0123456789ab']) expect(codigoDaFolhaSchema.safeParse(ruim).success, ruim).toBe(false)
  })

  it('a query do PDF aceita um `alunoId` ou nenhum, e nada mais', () => {
    expect(cadernosQuerySchema.parse({})).toEqual({})
    expect(cadernosQuerySchema.parse({ alunoId: ALUNO })).toEqual({ alunoId: ALUNO })
    expect(cadernosQuerySchema.safeParse({ alunoId: 'não é uuid' }).success).toBe(false)
    expect(cadernosQuerySchema.safeParse({ alunoId: ALUNO, versao: 1 }).success).toBe(false)
  })

  it('as saídas são estritas e nunca trazem a versão: a leitura, a reimpressão e a lista de folhas, com a situação do enum e o código só quando há folha', () => {
    expect(leituraResponseSchema.safeParse({ alunoId: ALUNO }).success).toBe(true)
    expect(leituraResponseSchema.safeParse({ alunoId: ALUNO, versao: 2 }).success).toBe(false)
    expect(reimpressaoResponseSchema.safeParse({ codigo: '0123456789AB' }).success).toBe(true)
    expect(reimpressaoResponseSchema.safeParse({ codigo: '0123456789AB', versao: 2 }).success).toBe(false)
    expect(reimpressaoResponseSchema.safeParse({ codigo: 'curto' }).success).toBe(false)
    const contagens = { alunos: 3, lidas: 1, manuais: 1, faltam: 0, semFolha: 1 }
    const lista = { questoes: 20, alunos: [{ alunoId: ALUNO, nome: 'Aluna Sintética Ana', codigo: '0123456789AB', situacao: 'lida' }, { alunoId: ALUNO, nome: 'Aluno Sintético Beto', situacao: 'sem_folha' }], contagens }
    expect(folhasResponseSchema.safeParse(lista).success).toBe(true)
    expect(folhasResponseSchema.safeParse({ ...lista, questoes: 1 }).success).toBe(true)
    for (const [nome, ruim] of Object.entries({
      versao: { ...lista, alunos: [{ ...lista.alunos[0], versao: 1 }] },
      situacao: { ...lista, alunos: [{ ...lista.alunos[0], situacao: 'perdida' }] },
      codigo: { ...lista, alunos: [{ ...lista.alunos[0], codigo: 'curto' }] },
      nome: { ...lista, alunos: [{ ...lista.alunos[0], nome: '' }] },
      contagens: { ...lista, contagens: { ...contagens, versao: 1 } },
      lista: { ...lista, extra: true },
      semQuestoes: { alunos: lista.alunos, contagens },
      questoesNegativa: { ...lista, questoes: -1 },
      questoesAcimaDoTeto: { ...lista, questoes: MAXIMO_DE_LINHAS_DA_FOLHA + 1 },
      questoesFracionada: { ...lista, questoes: 2.5 },
      alunoDaLista: { ...lista, alunos: [{ ...lista.alunos[0], alunoId: 'não é uuid' }] },
      alunosEmexcesso: { ...lista, alunos: Array.from({ length: MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA + 1 }, () => lista.alunos[0]) },
      ...Object.fromEntries(['alunos', 'lidas', 'manuais', 'faltam', 'semFolha'].map((campo) => [`${campo} negativo`, { ...lista, contagens: { ...contagens, [campo]: -1 } }])),
    })) expect(folhasResponseSchema.safeParse(ruim).success, nome).toBe(false)
    expect(folhasResponseSchema.safeParse({ ...lista, alunos: Array.from({ length: MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA }, () => lista.alunos[0]) }).success).toBe(true)
    expect(leituraResponseSchema.safeParse({ alunoId: 'não é uuid' }).success).toBe(false)
  })

  it('o registro da validação gravado antes da F6b, sem `anuladas`, continua válido; com `anuladas` também', () => {
    const questao = { numero: 1, habilidade: null, gabarito: 0, acertos: 2, porAlternativa: [2, 1, 0, 0], emBranco: 1 }
    expect(questaoDoLoteSchema.safeParse(questao).success).toBe(true)
    expect(questaoDoLoteSchema.parse({ ...questao, anuladas: 1 })).toMatchObject({ anuladas: 1 })
    expect(questaoDoLoteSchema.safeParse({ ...questao, anuladas: -1 }).success).toBe(false)
  })
})

describe('aplicar no papel: o contrato', () => {
  const campos = (corpo: Record<string, unknown>) => {
    const lido = aplicarAtividadeRequestSchema.safeParse(corpo)
    return lido.success ? [] : lido.error.issues.map((problema) => String(problema.path[0])).sort()
  }

  it('o corpo do papel válido passa, de 1 a 4 versões; sem `modo`, é a prova online de sempre', () => {
    expect(aplicarAtividadeRequestSchema.safeParse(PAPEL).success).toBe(true)
    expect(aplicarAtividadeRequestSchema.safeParse({ ...PAPEL, versoes: 4 }).success).toBe(true)
    expect(aplicarAtividadeRequestSchema.safeParse({ ...PAPEL, versoes: 1, embaralhar: SEM_EMBARALHAR }).success).toBe(true)
    expect(aplicarAtividadeRequestSchema.parse({ artefatoId: ALUNO, turmaId: ALUNO, avaliativa: true, janela, duracaoMin: 40 }).modo).toBe('online_objetiva')
  })

  it('um campo por vez fecha o papel: duração, sem janela, não avaliativa, versões fora de 1 a 4 ou ausentes, versões sem embaralhar, tempo adicional', () => {
    expect(campos({ ...PAPEL, duracaoMin: 40 })).toEqual(['duracaoMin'])
    expect(campos({ ...PAPEL, janela: undefined })).toEqual(['janela'])
    expect(campos({ ...PAPEL, avaliativa: false })).toEqual(['modo'])
    expect(campos({ ...PAPEL, versoes: 0 })).toEqual(['versoes'])
    expect(campos({ ...PAPEL, versoes: 5 })).toEqual(['versoes'])
    expect(campos({ ...PAPEL, versoes: undefined })).toEqual(['versoes'])
    expect(campos({ ...PAPEL, versoes: 1.5 })).toEqual(['versoes'])
    expect(campos({ ...PAPEL, versoes: 2, embaralhar: SEM_EMBARALHAR })).toEqual(['embaralhar'])
    expect(campos({ ...PAPEL, tempoAdicional: [{ alunoId: ALUNO, percentual: 25 }] })).toEqual(['tempoAdicional'])
  })

  it('de 1 a 4 versões, inteiras: a conferência direta recusa 1,5, 0 e 5 e aceita 1 e 4; com mais de uma versão, qualquer um dos dois embaralhamentos basta', () => {
    const base = { avaliativa: true, janela, embaralhar: TUDO, tempoAdicional: [], modo: 'papel_foto' } as const
    for (const versoes of [1.5, 0, 5]) expect(camposInvalidosDaProva({ ...base, versoes }), String(versoes)).toEqual(['versoes'])
    for (const versoes of [1, 4]) expect(camposInvalidosDaProva({ ...base, versoes }), String(versoes)).toEqual([])
    expect(camposInvalidosDaProva({ ...base, versoes: 3, embaralhar: { questoes: true, alternativas: false } })).toEqual([])
    expect(camposInvalidosDaProva({ ...base, versoes: 3, embaralhar: { questoes: false, alternativas: true } })).toEqual([])
    expect(camposInvalidosDaProva({ ...base, versoes: 3, embaralhar: SEM_EMBARALHAR })).toEqual(['embaralhar'])
  })

  it('com o número de questões, as versões acima das ordens distintas que o embaralhar permite são do campo `versoes`: n! só com as questões, 1 questão com 2 versões e 2 questões com 3 recusam, e as alternativas sempre dão ordens de sobra (techspec §5, passo 1)', () => {
    const base = { avaliativa: true, janela, tempoAdicional: [], modo: 'papel_foto' } as const
    const SO_QUESTOES = { questoes: true, alternativas: false }
    const SO_ALTERNATIVAS = { questoes: false, alternativas: true }
    expect(ordensPossiveis(5, SEM_EMBARALHAR)).toBe(1)
    expect(ordensPossiveis(1, SO_QUESTOES)).toBe(1)
    expect(ordensPossiveis(2, SO_QUESTOES)).toBe(2)
    expect(ordensPossiveis(3, SO_QUESTOES)).toBe(6)
    expect(ordensPossiveis(1, SO_ALTERNATIVAS)).toBe(24)
    expect(ordensPossiveis(1, TUDO)).toBe(24)
    expect(ordensPossiveis(2, TUDO)).toBe(2 * 24 * 24)
    // Uma prova longa passa das 4 versões; e, a partir de 171 questões, o fatorial passa do que o número guarda e vira `Infinity` (nunca `NaN`): a recusa continua sendo só das versões a mais.
    expect(ordensPossiveis(45, SO_QUESTOES)).toBeGreaterThan(4)
    expect(ordensPossiveis(171, SO_QUESTOES)).toBe(Infinity)
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 4, questoes: 171 })).toEqual([])
    expect(camposInvalidosDaProva({ ...base, embaralhar: TUDO, versoes: 4, questoes: 400 })).toEqual([])
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 2, questoes: 1 })).toEqual(['versoes'])
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 3, questoes: 2 })).toEqual(['versoes'])
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 2, questoes: 2 })).toEqual([])
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 4, questoes: 3 })).toEqual([])
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 4, questoes: 2 })).toEqual(['versoes'])
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_ALTERNATIVAS, versoes: 4, questoes: 1 })).toEqual([])
    expect(camposInvalidosDaProva({ ...base, embaralhar: TUDO, versoes: 4, questoes: 1 })).toEqual([])
    // Sem embaralhar nenhum, o erro continua sendo do embaralhar (a conferência das versões vem antes); e sem o número de questões, a conferência é a de sempre.
    expect(camposInvalidosDaProva({ ...base, embaralhar: SEM_EMBARALHAR, versoes: 2, questoes: 1 })).toEqual(['embaralhar'])
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 4 })).toEqual([])
    // Versão fora de 1 a 4 é uma recusa só.
    expect(camposInvalidosDaProva({ ...base, embaralhar: SO_QUESTOES, versoes: 5, questoes: 1 })).toEqual(['versoes'])
    // A prova online não tem conta de ordens: o aplicar da API confere o corpo inteiro com `questoes`, e aqui ele não recusa nada (1 questão, só as questões embaralhadas, como no papel que recusaria 2 versões).
    expect(camposInvalidosDaProva({ avaliativa: true, janela, tempoAdicional: [], modo: 'online_objetiva', embaralhar: SO_QUESTOES, questoes: 1 })).toEqual([])
  })

  it('a saída da aplicação diz o modo e as versões: de 1 a 4 no papel, nulas na online, e nunca qual aluno tem qual', () => {
    const lida = { id: ALUNO, artefatoId: ALUNO, turmaId: ALUNO, titulo: 'Prova', avaliativa: true, estado: 'aberta', questoes: 5, aplicadaEm: janela.abreEm, encerradaEm: null, participacao: { alunos: 3, iniciaram: 0, enviaram: 0 }, entrega: null }
    expect(atividadeAplicadaSchema.safeParse(lida).success).toBe(true)
    for (const versoes of [1, 4]) expect(atividadeAplicadaSchema.safeParse({ ...lida, modo: 'papel_foto', versoes }).success, String(versoes)).toBe(true)
    expect(atividadeAplicadaSchema.safeParse({ ...lida, modo: 'online_objetiva', versoes: null }).success).toBe(true)
    for (const versoes of [0, 5, 1.5]) expect(atividadeAplicadaSchema.safeParse({ ...lida, modo: 'papel_foto', versoes }).success, String(versoes)).toBe(false)
    expect(atividadeAplicadaSchema.safeParse({ ...lida, modo: 'presencial' }).success).toBe(false)
    expect(atividadeAplicadaSchema.safeParse({ ...lida, modo: 'papel_foto', versoes: 2, versao: 1 }).success).toBe(false)
  })

  it('a prova online não tem versões', () => {
    expect(campos({ artefatoId: ALUNO, turmaId: ALUNO, avaliativa: true, janela, duracaoMin: 40, versoes: 2 })).toEqual(['versoes'])
    expect(camposInvalidosDaProva({ avaliativa: true, janela: PAPEL.janela, embaralhar: SEM_EMBARALHAR, tempoAdicional: [], versoes: 1 })).toEqual(['versoes'])
  })
})

describe('folha.ts: a geometria da folha, do PDF e do leitor', () => {
  it('as 20 linhas cabem em A4 acima das marcas de baixo; 21 e 0 não', () => {
    expect(MAXIMO_DE_LINHAS_DA_FOLHA).toBe(20)
    expect(cabeNaFolha(20)).toBe(true)
    expect(cabeNaFolha(21)).toBe(false)
    expect(cabeNaFolha(0)).toBe(false)
    expect(cabeNaFolha(2.5)).toBe(false)
    expect(() => geometriaDaFolha(21)).toThrow(RangeError)
    // A margem que sobra com 20 linhas: o conteúdo termina antes da marca de baixo (279 mm).
    expect(fimDaFolhaEmMm(20)).toBeLessThan(279)
    expect(fimDaFolhaEmMm(21)).toBeGreaterThan(276)
  })

  it('as marcas são de 8 mm, nos quatro cantos, e o QR é de 25 mm entre as de cima', () => {
    const { marcasDeCanto, qr } = geometriaDaFolha(20)
    expect(MARCA_DE_CANTO_MM).toBe(8)
    expect(QR_DA_FOLHA_MM).toBe(25)
    expect(marcasDeCanto.map((marca) => [marca.largura, marca.altura])).toEqual([[8, 8], [8, 8], [8, 8], [8, 8]])
    expect(marcasDeCanto.map((marca) => [marca.x, marca.y])).toEqual([[10, 10], [192, 10], [10, 279], [192, 279]])
    expect([qr.largura, qr.altura]).toEqual([25, 25])
    expect(qr.x + qr.largura).toBeLessThan(192)
    expect(qr.y).toBeGreaterThan(18)
  })

  it('há 4 bolinhas por linha, nenhuma sobre uma marca nem para fora das marcas, sem sobrepor a vizinha', () => {
    const { bolinhas, marcasDeCanto, linhas } = geometriaDaFolha(20)
    expect(linhas).toBe(20)
    expect(bolinhas).toHaveLength(80)
    for (const bolinha of bolinhas) {
      expect(bolinha.raio * 2).toBe(DIAMETRO_DA_BOLINHA_MM)
      expect(bolinha.centroX - bolinha.raio).toBeGreaterThan(10 + 8)
      expect(bolinha.centroX + bolinha.raio).toBeLessThan(192)
      expect(bolinha.centroY - bolinha.raio).toBeGreaterThan((marcasDeCanto[0]?.y ?? 0) + 8)
      expect(bolinha.centroY + bolinha.raio).toBeLessThan(marcasDeCanto[2]?.y ?? 0)
    }
    const centros = new Set(bolinhas.map((bolinha) => `${String(bolinha.centroX)}|${String(bolinha.centroY)}`))
    expect(centros.size).toBe(80)
    const daPrimeira = bolinhas.filter((bolinha) => bolinha.linha === 1).map((bolinha) => bolinha.centroX)
    expect(daPrimeira).toEqual([...daPrimeira].sort((x, y) => x - y))
    expect(Math.min(...daPrimeira.slice(1).map((x, indice) => x - (daPrimeira[indice] ?? 0)))).toBeGreaterThan(DIAMETRO_DA_BOLINHA_MM)
  })

  it('a folha de 5 linhas tem as letras de baixo logo depois da última linha', () => {
    const curta = geometriaDaFolha(5)
    const cheia = geometriaDaFolha(20)
    expect(curta.letrasDeBaixoY).toBeLessThan(cheia.letrasDeBaixoY)
    expect(curta.letrasDeBaixoY).toBeGreaterThan(Math.max(...curta.bolinhas.map((bolinha) => bolinha.centroY + bolinha.raio)))
    expect(curta.instrucaoY).toBeGreaterThan(curta.letrasDeBaixoY)
    expect(curta.fimEm).toBe(fimDaFolhaEmMm(5))
  })
})

describe('os contratos da discursiva no papel (assistente-e-papel-na-discursiva; RF5)', () => {
  const rubrica = { criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao: 'Sem argumento.' }, { nome: '1', descricao: 'Com argumento.' }] }] }
  const questao = { formato: 'discursiva', enunciado: 'Explique.', limiteDeCaracteres: 800, rubrica }
  const correcao = { niveis: [1], devolutiva: 'Volte ao texto.', versao: 1, aprovada: false }
  const resposta = { aluno: { id: ALUNO, nome: 'Aluna Sintética' }, discursivas: [{ numero: 4, questao, correcao }] }
  const aceita = (schema: { safeParse(valor: unknown): { success: boolean } }, valor: unknown) => schema.safeParse(valor).success

  it('o lançamento lido tem nível (nulo na em branco), devolutiva, versão e se foi aprovado; a discursiva sem lançamento não traz correção', () => {
    expect(aceita(discursivasDoAlunoNoPapelResponseSchema, resposta)).toBe(true)
    expect(aceita(discursivasDoAlunoNoPapelResponseSchema, { ...resposta, discursivas: [{ numero: 4, questao }] })).toBe(true)
    expect(aceita(correcaoDaDiscursivaNoPapelSchema, { ...correcao, niveis: null, devolutiva: null })).toBe(true)
    for (const campo of [{ versao: 0 }, { versao: undefined }, { aprovada: undefined }, { nota: 10 }, { total: 2 }, { texto: 'Resposta do aluno.' }]) expect(aceita(correcaoDaDiscursivaNoPapelSchema, { ...correcao, ...campo }), Object.keys(campo)[0]).toBe(false)
  })

  it('a tela não recebe texto do aluno, e o número vai de 1 a 20', () => {
    for (const numero of [0, 21]) expect(aceita(discursivasDoAlunoNoPapelResponseSchema, { ...resposta, discursivas: [{ numero, questao }] }), String(numero)).toBe(false)
    expect(aceita(discursivasDoAlunoNoPapelResponseSchema, { ...resposta, discursivas: [{ numero: 4, questao, texto: 'Resposta.' }] })).toBe(false)
    expect(aceita(discursivasDoAlunoNoPapelResponseSchema, { ...resposta, matricula: '123' })).toBe(false)
    expect(aceita(discursivasDoAlunoNoPapelResponseSchema, { ...resposta, aluno: { id: ALUNO, nome: '' } })).toBe(false)
    expect(aceita(discursivasDoAlunoNoPapelResponseSchema, { ...resposta, discursivas: Array.from({ length: 21 }, () => ({ numero: 1, questao })) })).toBe(false)
  })

  it('o `PUT` aceita `niveis` nulo como em branco, e nenhum campo de texto do aluno', () => {
    expect(lancarDiscursivaRequestSchema.parse({ niveis: null, devolutiva: null })).toEqual({ niveis: null, devolutiva: null })
    expect(aceita(lancarDiscursivaRequestSchema, { devolutiva: null })).toBe(false)
    expect(aceita(lancarDiscursivaRequestSchema, { niveis: [0], devolutiva: null, texto: 'Resposta.' })).toBe(false)
    expect(aceita(lancarDiscursivaRequestSchema, { niveis: [0], devolutiva: null, escolaId: ALUNO })).toBe(false)
  })

  it('a lista de folhas aceita a prova sem objetiva e a contagem das discursivas lançadas de cada aluno', () => {
    const contagens = { alunos: 1, lidas: 0, manuais: 1, faltam: 0, semFolha: 0 }
    const linha = { alunoId: ALUNO, nome: 'Aluna Sintética', situacao: 'manual' }
    const lista = (discursivas: object | undefined, questoes = 0) => ({ questoes, contagens, alunos: [{ ...linha, ...(discursivas === undefined ? {} : { discursivas }) }] })
    expect(aceita(folhasResponseSchema, lista({ lancadas: 0, total: 2 }))).toBe(true)
    expect(aceita(folhasResponseSchema, lista(undefined))).toBe(true)
    expect(aceita(folhasResponseSchema, lista(undefined, -1))).toBe(false)
    expect(aceita(folhasResponseSchema, lista({ lancadas: -1, total: 2 }))).toBe(false)
    expect(aceita(folhasResponseSchema, lista({ lancadas: 0, total: 0 }))).toBe(false)
  })
})
