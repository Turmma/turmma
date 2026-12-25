import { describe, expect, it, vi } from 'vitest'
import { adaptarArtefatoRequestSchema, gerarComFerramentaRequestSchema, indiceDaQuestaoSchema, renomearArtefatoRequestSchema, artefatoResponseSchema, secaoDaQuestaoSchema, trocarHabilidadeRequestSchema, rotuloDaFonte, TITULO_DA_FONTE_SEM_LINHA } from './artefato.js'
import { conteudoDeAtividadeSchema, conteudoDePlanoDeAulaSchema, conteudoDoArtefatoSchema, habilidadeSchema, MAXIMO_DE_CARACTERES_DA_HABILIDADE, descricaoParaOModelo, questaoObjetivaSchema, ROTULO_SEM_HABILIDADE, TIPOS_DE_ADAPTACAO } from './conteudo.js'
import {
  conversaDoAssistenteQuerySchema,
  conteudoDaMensagemDoAgenteSchema,
  conteudoDoTurnoDoAgenteSchema,
  mensagemDaConversaSchema,
  mensagemAoAssistenteRequestSchema,
  conteudoDaMensagemDoUsuarioSchema,
  countCaracteresDoPedido,
  normalizeTextoDoPedido,
  cortarEmCaracteres,
  TAMANHO_MAXIMO_DO_PEDIDO,
  TAMANHO_MAXIMO_DO_TEMA,
  mensagensDaConversaResponseSchema,
  mensagemAceitaResponseSchema,
  tituloDaConversa,
  TITULO_PADRAO_DA_CONVERSA,
  FERRAMENTAS_GERADORAS,
  MAXIMO_DE_MENSAGENS_POR_PAGINA,
  NOME_DA_FERRAMENTA,
  parametrosDeFerramentaSchema,
  propostaDeFerramentaSchema,
  RESPOSTAS_A_PROPOSTA,
} from './conversa.js'
import { gerarRubricaRequestSchema, parametrosDaRubricaSchema } from './rubrica.js'
import { entregasQuerySchema, entregaSchema, decidirEntregaRequestSchema, TAMANHO_MINIMO_DA_JUSTIFICATIVA } from './entrega.js'

// Valores fixos e sintéticos: o pacote não tem os tipos do Node.
const UM_ID = '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'
const OUTRO_ID = '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c'
const CHAVE = '4f1c2d3e-5a6b-4c7d-8e9f-0a1b2c3d4e5f'
const AGORA = '2026-10-04T13:00:00.000Z'

const citacao = { materialId: UM_ID, pagina: 151, trecho: 'O reagente limitante é o que acaba primeiro.' }
const questao = {
  enunciado: 'Qual é o reagente limitante na reação de 2 mol de H2 com 2 mol de O2?',
  alternativas: ['H2', 'O2', 'H2O', 'Nenhum'],
  gabarito: 0,
  habilidade: { codigo: 'QUI.EM.05', descricao: 'Identificar o reagente limitante e o reagente em excesso.' },
  citacao,
  explicacao: 'A proporção é de 2 H2 para 1 O2, então o H2 acaba primeiro.',
}
const atividade = { tipo: 'atividade_objetiva', titulo: 'Lista de estequiometria', questoes: [questao] }
const plano = {
  tipo: 'plano_de_aula',
  titulo: 'Reagente limitante',
  objetivos: ['Identificar o reagente limitante'],
  habilidades: [questao.habilidade],
  duracaoMinutos: 50,
  etapas: [{ titulo: 'Abertura', minutos: 10, descricao: 'Retomar a equação balanceada.' }],
  avaliacao: 'Três questões no fim da aula.',
  citacoes: [citacao],
}

describe('conteúdo do artefato: toda geração cita a página (D6; regra 30, item 12)', () => {
  it('a atividade e o plano com citação passam, e o conteúdo é o que foi escrito', () => {
    expect(conteudoDoArtefatoSchema.parse(atividade)).toEqual(atividade)
    expect(conteudoDoArtefatoSchema.parse(plano)).toEqual(plano)
  })

  it('questão sem citação, com citação sem página ou sem material, e plano sem citação nenhuma são recusados', () => {
    const { citacao: _semCitacao, ...semCitacao } = questao
    expect(questaoObjetivaSchema.safeParse(semCitacao).success).toBe(false)
    expect(conteudoDeAtividadeSchema.safeParse({ ...atividade, questoes: [semCitacao] }).success).toBe(false)
    expect(questaoObjetivaSchema.safeParse({ ...questao, citacao: { materialId: UM_ID, trecho: 'sem página' } }).success).toBe(false)
    expect(questaoObjetivaSchema.safeParse({ ...questao, citacao: { pagina: 3, trecho: 'sem material' } }).success).toBe(false)
    expect(questaoObjetivaSchema.safeParse({ ...questao, citacao: { ...citacao, pagina: 0 } }).success).toBe(false)
    expect(conteudoDePlanoDeAulaSchema.safeParse({ ...plano, citacoes: [] }).success).toBe(false)
    const { citacoes: _semCitacoes, ...planoSemCitacoes } = plano
    expect(conteudoDePlanoDeAulaSchema.safeParse(planoSemCitacoes).success).toBe(false)
  })

  it('campo a mais é recusado em qualquer nível, e não descartado: o que o modelo inventar não entra', () => {
    for (const [caso, conteudo] of [
      ['na atividade', { ...atividade, observacao: 'turma fraca' }],
      ['na questão', { ...atividade, questoes: [{ ...questao, dica: 'a resposta é a primeira' }] }],
      ['na citação', { ...atividade, questoes: [{ ...questao, citacao: { ...citacao, url: 'https://exemplo.invalid' } }] }],
      ['na habilidade', { ...atividade, questoes: [{ ...questao, habilidade: { ...questao.habilidade, aluno: 'Ana' } }] }],
      ['no plano', { ...plano, perfilDaTurma: 'agitada' }],
      ['na etapa do plano', { ...plano, etapas: [{ ...plano.etapas[0], alunoQuePrecisaDeAtencao: 'João' }] }],
    ] as const) {
      expect(conteudoDoArtefatoSchema.safeParse(conteudo).success, caso).toBe(false)
    }
  })

  it('a questão tem quatro alternativas e gabarito dentro delas', () => {
    expect(questaoObjetivaSchema.safeParse({ ...questao, alternativas: ['a', 'b', 'c'] }).success).toBe(false)
    expect(questaoObjetivaSchema.safeParse({ ...questao, gabarito: 4 }).success).toBe(false)
    expect(questaoObjetivaSchema.safeParse({ ...questao, gabarito: -1 }).success).toBe(false)
  })

  it('a adaptação do conteúdo é só tipo de lista fechada: texto livre, tipo inventado e campo sobre o aluno são recusados', () => {
    for (const tipo of TIPOS_DE_ADAPTACAO) expect(conteudoDeAtividadeSchema.safeParse({ ...atividade, adaptacao: { tipos: [tipo] } }).success, tipo).toBe(true)
    for (const [caso, adaptacao] of [
      ['texto livre no lugar do tipo', { tipos: ['o aluno tem baixa visão'] }],
      ['campo de observação', { tipos: ['fonte_ampliada'], observacao: 'para o João, que tem laudo' }],
      ['campo de aluno', { tipos: ['fonte_ampliada'], alunoId: UM_ID }],
      ['texto no lugar do objeto', 'fonte ampliada para o João'],
      ['sem tipo nenhum', { tipos: [] }],
    ] as const) {
      expect(conteudoDeAtividadeSchema.safeParse({ ...atividade, adaptacao }).success, caso).toBe(false)
    }
  })
})

describe('adaptar um artefato (D35, D67)', () => {
  it('aceita tipos da lista com a chave do envio, e tempo extra só junto de tempo_adicional', () => {
    expect(adaptarArtefatoRequestSchema.parse({ tipos: ['fonte_ampliada', 'linguagem_direta'], chaveEnvio: CHAVE })).toEqual({ tipos: ['fonte_ampliada', 'linguagem_direta'], chaveEnvio: CHAVE })
    expect(adaptarArtefatoRequestSchema.safeParse({ tipos: ['tempo_adicional'], tempoExtraPercentual: 50, chaveEnvio: CHAVE }).success).toBe(true)
    expect(adaptarArtefatoRequestSchema.safeParse({ tipos: ['fonte_ampliada'], tempoExtraPercentual: 50, chaveEnvio: CHAVE }).success).toBe(false)
    expect(adaptarArtefatoRequestSchema.safeParse({ tipos: ['tempo_adicional'], tempoExtraPercentual: 500, chaveEnvio: CHAVE }).success).toBe(false)
  })

  it('texto livre sobre o aluno não tem por onde entrar: campo a mais, tipo fora da lista, tipo repetido e pedido sem tipo são recusados', () => {
    for (const [caso, corpo] of [
      ['descrição do aluno', { tipos: ['fonte_ampliada'], descricao: 'aluno com TDAH, precisa de menos texto', chaveEnvio: CHAVE }],
      ['motivo', { tipos: ['fonte_ampliada'], motivo: 'laudo de baixa visão', chaveEnvio: CHAVE }],
      ['aluno', { tipos: ['fonte_ampliada'], alunoId: UM_ID, chaveEnvio: CHAVE }],
      ['tipo que é texto livre', { tipos: ['para o aluno surdo do 2ºB'], chaveEnvio: CHAVE }],
      ['tipos como texto', { tipos: 'fonte_ampliada', chaveEnvio: CHAVE }],
      ['tipo repetido', { tipos: ['fonte_ampliada', 'fonte_ampliada'], chaveEnvio: CHAVE }],
      ['sem tipo', { tipos: [], chaveEnvio: CHAVE }],
      ['sem chave', { tipos: ['fonte_ampliada'] }],
      ['escola no corpo', { tipos: ['fonte_ampliada'], chaveEnvio: CHAVE, escolaId: UM_ID }],
    ] as const) {
      expect(adaptarArtefatoRequestSchema.safeParse(corpo).success, caso).toBe(false)
    }
  })
})

describe('ferramentas e artefato', () => {
  it('gerar pede turma, disciplina, tema e chave, só para as ferramentas que geram; escola e ano não vêm do cliente', () => {
    const corpo = { turmaId: UM_ID, disciplinaId: OUTRO_ID, tema: 'Reagente limitante', quantidade: 5, chaveEnvio: CHAVE }
    expect(gerarComFerramentaRequestSchema.parse(corpo)).toEqual(corpo)
    expect(FERRAMENTAS_GERADORAS).toEqual(['atividade_objetiva', 'plano_de_aula'])
    for (const [caso, errado] of [
      ['sem chave', { ...corpo, chaveEnvio: undefined }],
      ['tema vazio', { ...corpo, tema: '   ' }],
      ['questões demais', { ...corpo, quantidade: 21 }],
      ['escola no corpo', { ...corpo, escolaId: UM_ID }],
      ['ano no corpo', { ...corpo, anoLetivoId: UM_ID }],
      ['professor no corpo', { ...corpo, professorId: UM_ID }],
    ] as const) {
      expect(gerarComFerramentaRequestSchema.safeParse(errado).success, caso).toBe(false)
    }
  })

  it('renomear muda só o título: o conteúdo gerado não se edita por aqui', () => {
    expect(renomearArtefatoRequestSchema.parse({ titulo: ' Lista 2 ' })).toEqual({ titulo: 'Lista 2' })
    expect(renomearArtefatoRequestSchema.safeParse({ titulo: 'Lista 2', conteudo: atividade }).success).toBe(false)
    expect(renomearArtefatoRequestSchema.safeParse({ titulo: '' }).success).toBe(false)
  })

  it('a resposta do artefato traz a versão adaptada com os tipos e o estado da entrega, e nada sobre aluno', () => {
    const resumido = { id: UM_ID, tipo: 'atividade_objetiva', titulo: 'Lista', turmaId: UM_ID, disciplinaId: OUTRO_ID, origemId: null, adaptacao: null, entrega: null, criadoEm: AGORA }
    const adaptada = { ...resumido, id: OUTRO_ID, origemId: UM_ID, adaptacao: { tipos: ['fonte_ampliada'] }, entrega: { id: UM_ID, estado: 'pendente', decididaEm: null } }
    const resposta = { ...resumido, conteudo: atividade, versoesAdaptadas: [adaptada], aplicacoes: [], fontes: [], secoesDasQuestoes: [], classificacaoSuspensa: false }
    expect(artefatoResponseSchema.safeParse(resposta).success).toBe(true)
    expect(artefatoResponseSchema.safeParse({ ...resposta, versoesAdaptadas: [{ ...adaptada, alunos: [UM_ID] }] }).success).toBe(false)
    expect(artefatoResponseSchema.safeParse({ ...resposta, versoesAdaptadas: [{ ...adaptada, adaptacao: { tipos: ['fonte_ampliada'], paraQuem: 'Ana' } }] }).success).toBe(false)
  })

  it('a troca da habilidade da questão (classificacao-bncc, 11.0): o corpo é só o código da lista da BNCC ou `null`, e o índice é a posição, com um ou dois dígitos', () => {
    expect(trocarHabilidadeRequestSchema.parse({ codigo: 'EM13CNT102' })).toEqual({ codigo: 'EM13CNT102' })
    expect(trocarHabilidadeRequestSchema.parse({ codigo: null })).toEqual({ codigo: null })
    // O texto da habilidade nunca vem do cliente; código fora da lista, minúsculo, ausente ou com campo a mais é recusado.
    for (const corpo of [{ codigo: 'EM13CNT999' }, { codigo: 'em13cnt102' }, { codigo: '' }, {}, { codigo: 'EM13CNT102', descricao: 'Texto do cliente' }, { codigo: 7 }]) expect(trocarHabilidadeRequestSchema.safeParse(corpo).success, JSON.stringify(corpo)).toBe(false)
    expect(['0', '7', '19'].map((indice) => indiceDaQuestaoSchema.parse(indice))).toEqual([0, 7, 19])
    for (const indice of ['20', '-1', '001', '0x1', '1e1', '+3', ' 3', '']) expect(indiceDaQuestaoSchema.safeParse(indice).success, indice).toBe(false)
  })

  it('a seção da questão traz o capítulo, as páginas e as habilidades com a origem, e nada de quem corrigiu', () => {
    const daQuestao = { capitulo: { numero: 3, titulo: 'Reações químicas' }, paginaInicial: 1, paginaFinal: 3, habilidades: [{ codigo: 'EM13CNT101', origem: 'ia' }] }
    expect(secaoDaQuestaoSchema.safeParse(daQuestao).success).toBe(true)
    expect(secaoDaQuestaoSchema.safeParse({ ...daQuestao, capitulo: null }).success).toBe(true)
    expect(secaoDaQuestaoSchema.safeParse({ ...daQuestao, habilidades: [{ codigo: 'EM13CNT101', origem: 'ia', corrigidaPor: UM_ID }] }).success).toBe(false)
    expect(secaoDaQuestaoSchema.safeParse({ ...daQuestao, habilidades: Array.from({ length: 6 }, () => ({ codigo: 'EM13CNT101', origem: 'ia' })) }).success, 'mais de cinco').toBe(false)
  })

  it('as fontes do artefato (10.0): a resposta as exige, a fonte é estrita, e o rótulo é o mesmo texto da tela e do PDF', () => {
    const resumido = { id: UM_ID, tipo: 'atividade_objetiva', titulo: 'Lista', turmaId: UM_ID, disciplinaId: OUTRO_ID, origemId: null, adaptacao: null, entrega: null, criadoEm: AGORA }
    const resposta = { ...resumido, conteudo: atividade, versoesAdaptadas: [], aplicacoes: [], secoesDasQuestoes: [], classificacaoSuspensa: false }
    expect(artefatoResponseSchema.safeParse(resposta).success, 'sem fontes').toBe(false)
    const fonte = { materialId: UM_ID, titulo: 'Química 2', edicao: '2024', substituido: true }
    expect(artefatoResponseSchema.safeParse({ ...resposta, fontes: [fonte] }).success).toBe(true)
    expect(artefatoResponseSchema.safeParse({ ...resposta, fontes: [{ ...fonte, licenciante: 'Editora' }] }).success).toBe(false)
    expect(artefatoResponseSchema.safeParse({ ...resposta, fontes: [{ ...fonte, edicao: '' }] }).success, 'edição vazia').toBe(false)
    expect(rotuloDaFonte({ titulo: 'Química 2', edicao: null, substituido: false })).toBe('Química 2')
    expect(rotuloDaFonte({ titulo: 'Química 2', edicao: '2025', substituido: false })).toBe('Química 2 (2025)')
    expect(rotuloDaFonte(fonte)).toBe('Química 2 (2024, edição anterior)')
    expect(rotuloDaFonte({ titulo: 'Química 2', edicao: null, substituido: true })).toBe('Química 2 (edição anterior)')
    expect(rotuloDaFonte({ titulo: TITULO_DA_FONTE_SEM_LINHA, edicao: null, substituido: false })).toBe('material da escola')
  })
})

describe('conversa com o Assistente (D18; regra 70, item 8)', () => {
  it('a mensagem leva texto, turma, disciplina e chave; escola, ano e dono da thread não vêm do cliente', () => {
    const corpo = { texto: 'Monta uma lista de estequiometria para o 2ºB', turmaId: UM_ID, disciplinaId: OUTRO_ID, chaveEnvio: CHAVE }
    expect(mensagemAoAssistenteRequestSchema.parse(corpo)).toEqual(corpo)
    for (const campo of ['escolaId', 'anoLetivoId', 'usuarioId', 'threadId']) expect(mensagemAoAssistenteRequestSchema.safeParse({ ...corpo, [campo]: UM_ID }).success, campo).toBe(false)
    // A conversa é a única escolha do cliente, e é um id: a posse dela é conferida no servidor.
    expect(mensagemAoAssistenteRequestSchema.parse({ ...corpo, conversaId: UM_ID })).toEqual({ ...corpo, conversaId: UM_ID })
    expect(mensagemAoAssistenteRequestSchema.safeParse({ ...corpo, conversaId: 'conversa-1' }).success).toBe(false)
    expect(mensagemAoAssistenteRequestSchema.safeParse({ ...corpo, texto: '' }).success).toBe(false)
    expect(mensagemAoAssistenteRequestSchema.safeParse({ ...corpo, chaveEnvio: 'chave-1' }).success).toBe(false)
  })

  it('RF7: o pedido é contado por pontos de código depois da forma NFC: 600 com acento decomposto e com emoji cabem, ainda que o `length` passe', () => {
    expect(TAMANHO_MAXIMO_DO_PEDIDO).toBe(600)
    const decomposto = 'e\u0301'.repeat(600)
    const emojis = '😀'.repeat(600)
    for (const texto of [decomposto, emojis]) expect(texto.length).toBeGreaterThan(600)
    expect([countCaracteresDoPedido(decomposto), countCaracteresDoPedido(emojis), countCaracteresDoPedido(`${emojis}a`)]).toEqual([600, 600, 601])
  })

  it('o texto adversarial perto de 100 KB não é normalizado, nem no contrato nem na conta, e conta como longo (regra 80, item 3)', () => {
    // Marcas combinantes fora de ordem: a forma NFC custa o quadrado do tamanho.
    const adversarial = `a${'\u0301'.repeat(24_000)}${'\u0323'.repeat(24_000)}`
    const normalize = vi.spyOn(String.prototype, 'normalize')
    const lido = mensagemAoAssistenteRequestSchema.parse({ texto: adversarial, turmaId: UM_ID, disciplinaId: OUTRO_ID, chaveEnvio: CHAVE })
    const conta = countCaracteresDoPedido(adversarial)
    const normalizados = normalize.mock.contexts.map((contexto) => String(contexto).length).filter((tamanho) => tamanho > 4_800)
    normalize.mockRestore()
    expect(normalizados).toEqual([])
    expect(lido.texto === adversarial).toBe(true)
    expect(conta).toBe(48_001)
  })

  it('o teto bruto é de 4.800 unidades: até ele o texto vai para NFC, acima volta como veio; 600 letras de quatro unidades cabem', () => {
    const noTeto = 'e\u0301'.repeat(2_400)
    expect(noTeto).toHaveLength(4_800)
    expect(normalizeTextoDoPedido(noTeto)).toHaveLength(2_400)
    expect(normalizeTextoDoPedido(`${noTeto}a`)).toHaveLength(4_801)
    const quatroUnidades = 'ᾂ'.normalize('NFD').repeat(600)
    expect(quatroUnidades).toHaveLength(2_400)
    expect(countCaracteresDoPedido(quatroUnidades)).toBe(600)
  })

  it('RF7: o corte fica no começo do texto, na forma NFC, sem partir o emoji que está no limite', () => {
    expect(cortarEmCaracteres(`${'a'.repeat(599)}😀resto`, 600)).toBe(`${'a'.repeat(599)}😀`)
    expect(cortarEmCaracteres('e\u0301e\u0301e\u0301', 2)).toBe('éé')
    expect(cortarEmCaracteres('curto', 600)).toBe('curto')
  })

  it('RF7: o contrato do pedido não recusa por tamanho (quem recusa é o serviço, com o código dele), entrega o texto aparado em NFC, e a mensagem antiga de até 2.000 continua legível', () => {
    const corpo = { texto: '  e\u0301 isso  ', turmaId: UM_ID, disciplinaId: OUTRO_ID, chaveEnvio: CHAVE }
    expect(mensagemAoAssistenteRequestSchema.parse(corpo).texto).toBe('é isso')
    expect(mensagemAoAssistenteRequestSchema.safeParse({ ...corpo, texto: 'a'.repeat(2001) }).success).toBe(true)
    expect(conteudoDaMensagemDoUsuarioSchema.safeParse({ tipo: 'texto', texto: 'a'.repeat(2000) }).success).toBe(true)
    expect(conteudoDaMensagemDoUsuarioSchema.safeParse({ tipo: 'texto', texto: 'a'.repeat(2001) }).success).toBe(false)
  })

  it('"só conversar" é uma marca opcional de lista fechada: sem ela nada muda, e ela não aceita texto livre', () => {
    const corpo = { texto: 'Só conversar', turmaId: UM_ID, disciplinaId: OUTRO_ID, chaveEnvio: CHAVE }
    expect(RESPOSTAS_A_PROPOSTA).toEqual(['so_conversar'])
    expect(mensagemAoAssistenteRequestSchema.parse(corpo)).toEqual(corpo)
    expect(mensagemAoAssistenteRequestSchema.parse({ ...corpo, resposta: 'so_conversar' })).toEqual({ ...corpo, resposta: 'so_conversar' })
    for (const resposta of ['abrir_ferramenta', 'gerar', '', 'prefiro conversar sobre o aluno', null, true]) {
      expect(mensagemAoAssistenteRequestSchema.safeParse({ ...corpo, resposta }).success, String(resposta)).toBe(false)
    }
    // Continua estrito: a marca não abre a porta para campo vizinho.
    expect(mensagemAoAssistenteRequestSchema.safeParse({ ...corpo, resposta: 'so_conversar', proposta: { ferramenta: 'atividade_objetiva' } }).success).toBe(false)
  })

  it('o Assistente responde texto com página citada ou a proposta de ferramenta; a proposta só de ferramenta que gera', () => {
    const parametros = { turmaId: UM_ID, disciplinaId: OUTRO_ID, tema: 'Reagente limitante', quantidade: 5 }
    expect(conteudoDaMensagemDoAgenteSchema.safeParse({ tipo: 'texto', texto: 'O capítulo 7 trata disso.', citacoes: [citacao] }).success).toBe(true)
    expect(conteudoDaMensagemDoAgenteSchema.safeParse({ tipo: 'proposta_de_ferramenta', texto: 'Quer abrir a ferramenta?', proposta: { ferramenta: 'atividade_objetiva', parametros } }).success).toBe(true)
    // A Adaptação parte de um artefato e tem rota própria: o Assistente não a propõe com tema solto.
    expect(conteudoDaMensagemDoAgenteSchema.safeParse({ tipo: 'proposta_de_ferramenta', texto: 'Quer adaptar?', proposta: { ferramenta: 'adaptacao', parametros } }).success).toBe(false)
    expect(conteudoDaMensagemDoAgenteSchema.safeParse({ tipo: 'texto', texto: 'Sem citações declaradas.' }).success).toBe(false)
    expect(conteudoDaMensagemDoAgenteSchema.safeParse({ tipo: 'nota', texto: '7,5' }).success).toBe(false)
  })

  it('o `artefato_gerado` se grava e se lê como artefato, ferramenta e título, e não é turno da conversa', () => {
    const gravado = { tipo: 'artefato_gerado', artefatoId: UM_ID, ferramenta: 'atividade_objetiva', titulo: 'Reagente limitante' }
    expect(conteudoDaMensagemDoAgenteSchema.parse(gravado)).toStrictEqual(gravado)
    expect(conteudoDoTurnoDoAgenteSchema.safeParse(gravado).success).toBe(false)
    expect(conteudoDoTurnoDoAgenteSchema.safeParse({ tipo: 'texto', texto: 'O capítulo 7 trata disso.', citacoes: [] }).success).toBe(true)
    for (const ferramenta of ['plano_de_aula', 'rubrica']) expect(conteudoDaMensagemDoAgenteSchema.safeParse({ ...gravado, ferramenta }).success, ferramenta).toBe(true)
    // Sem teto na leitura: o título de 160 que a troca de nome alongou continua legível.
    expect(conteudoDaMensagemDoAgenteSchema.safeParse({ ...gravado, titulo: 't'.repeat(175) }).success).toBe(true)
  })

  it('o `artefato_gerado` fora da forma não é lido: campo a mais, id que não é uuid, ferramenta de fora da conversa e título vazio', () => {
    const gravado = { tipo: 'artefato_gerado', artefatoId: UM_ID, ferramenta: 'atividade_objetiva', titulo: 'Reagente limitante' }
    for (const fora of [{ alunoId: OUTRO_ID }, { artefatoId: 'artefato-1' }, { ferramenta: 'adaptacao' }, { titulo: '' }]) {
      expect(conteudoDaMensagemDoAgenteSchema.safeParse({ ...gravado, ...fora }).success, JSON.stringify(fora)).toBe(false)
    }
  })

  it('o `artefato_gerado` sai com `artefatoId`, nulo quando não se alcança, e recusa chave a mais', () => {
    const lido = { id: OUTRO_ID, criadaEm: AGORA, autor: 'agente', tipo: 'artefato_gerado', artefatoId: UM_ID, ferramenta: 'rubrica', titulo: 'Questão discursiva de Química' }
    expect(mensagemDaConversaSchema.parse(lido)).toStrictEqual(lido)
    expect(mensagemDaConversaSchema.parse({ ...lido, artefatoId: null })).toStrictEqual({ ...lido, artefatoId: null })
    expect(mensagemDaConversaSchema.safeParse({ ...lido, texto: 'x' }).success).toBe(false)
    expect(mensagemDaConversaSchema.safeParse({ ...lido, autor: 'usuario' }).success).toBe(false)
  })

  it('a conversa devolve as mensagens do professor e do agente, com teto, e não aceita filtro de outra pessoa', () => {
    const doProfessor = { id: UM_ID, autor: 'usuario', tipo: 'texto', texto: 'Monta uma lista', turmaId: UM_ID, disciplinaId: OUTRO_ID, criadaEm: AGORA }
    const doAgente = { id: OUTRO_ID, autor: 'agente', tipo: 'texto', texto: 'Aqui está.', citacoes: [citacao], criadaEm: AGORA }
    const conversa = { id: UM_ID, titulo: 'Lista', atualizadaEm: AGORA, anoLetivo: { id: OUTRO_ID, ano: 2026 }, somenteLeitura: false }
    expect(mensagensDaConversaResponseSchema.safeParse({ conversa, mensagens: [doProfessor, doAgente] }).success).toBe(true)
    expect(mensagemDaConversaSchema.safeParse({ ...doAgente, autor: 'usuario' }).success).toBe(false)
    expect(mensagensDaConversaResponseSchema.safeParse({ conversa, mensagens: Array.from({ length: MAXIMO_DE_MENSAGENS_POR_PAGINA + 1 }, () => doAgente) }).success).toBe(false)
    expect(conversaDoAssistenteQuerySchema.parse({})).toEqual({ limite: 50 })
    for (const campo of ['usuarioId', 'professorId', 'threadId']) expect(conversaDoAssistenteQuerySchema.safeParse({ [campo]: UM_ID }).success, campo).toBe(false)
    expect(mensagensDaConversaResponseSchema.safeParse({ conversa, mensagens: [doProfessor] }).success).toBe(true)
    // O `202` do envio leva as duas, e só elas.
    expect(mensagemAceitaResponseSchema.parse({ execucaoId: UM_ID, conversaId: OUTRO_ID })).toEqual({ execucaoId: UM_ID, conversaId: OUTRO_ID })
    for (const fora of [{ execucaoId: UM_ID }, { conversaId: OUTRO_ID }, { execucaoId: UM_ID, conversaId: OUTRO_ID, titulo: 'x' }]) {
      expect(mensagemAceitaResponseSchema.safeParse(fora).success, JSON.stringify(fora)).toBe(false)
    }
  })
})

describe('o título que a conversa nova leva (F7; RF1)', () => {
  it('é a primeira frase do pedido: corta no ponto, na interrogação, na exclamação e na quebra de linha, e junta os espaços', () => {
    for (const sinal of ['.', '?', '!', '\n', '\r\n']) {
      expect(tituloDaConversa(`monta uma prova${sinal}com dez questões`), JSON.stringify(sinal)).toBe('monta uma prova')
    }
    expect(tituloDaConversa('  monta   uma\t prova  ')).toBe('monta uma prova')
  })

  it('passando de 44 letras, corta em 44 e põe reticências; com 44, fica inteira; a letra acentuada e o emoji contam um', () => {
    expect(tituloDaConversa('a'.repeat(44))).toBe('a'.repeat(44))
    expect(tituloDaConversa('a'.repeat(45))).toBe(`${'a'.repeat(44)}…`)
    expect(tituloDaConversa('p'.repeat(60))).toBe(`${'p'.repeat(44)}…`)
    expect(tituloDaConversa('é'.repeat(44))).toBe('é'.repeat(44))
    expect(tituloDaConversa(`${'a'.repeat(43)}🧪🧪`)).toBe(`${'a'.repeat(43)}🧪…`)
    // O espaço que sobra no corte não fica antes das reticências.
    expect(tituloDaConversa(`${'a'.repeat(43)} bcd`)).toBe(`${'a'.repeat(43)}…`)
  })

  it('começo vazio é pulado; sem frase nenhuma, o título padrão', () => {
    expect(tituloDaConversa('...monta uma prova')).toBe('monta uma prova')
    expect(tituloDaConversa('?\nplano de aula')).toBe('plano de aula')
    for (const texto of ['...', '?!', '. . .']) expect(tituloDaConversa(texto), texto).toBe(TITULO_PADRAO_DA_CONVERSA)
    expect(TITULO_PADRAO_DA_CONVERSA).toBe('Conversa com o Assistente')
  })
})

describe('entrega: aprovar ou rejeitar com justificativa (regra 70, item 3)', () => {
  it('rejeitar exige justificativa, e aprovar não a aceita', () => {
    expect(decidirEntregaRequestSchema.parse({ decisao: 'aprovar' })).toEqual({ decisao: 'aprovar' })
    expect(decidirEntregaRequestSchema.safeParse({ decisao: 'rejeitar' }).success).toBe(false)
    expect(decidirEntregaRequestSchema.safeParse({ decisao: 'rejeitar', justificativa: 'x'.repeat(TAMANHO_MINIMO_DA_JUSTIFICATIVA - 1) }).success).toBe(false)
    expect(decidirEntregaRequestSchema.safeParse({ decisao: 'rejeitar', justificativa: '        ' }).success).toBe(false)
    expect(decidirEntregaRequestSchema.safeParse({ decisao: 'rejeitar', justificativa: 'O enunciado mudou o que é cobrado.' }).success).toBe(true)
    expect(decidirEntregaRequestSchema.safeParse({ decisao: 'aprovar', justificativa: 'aprovado com ressalva' }).success).toBe(false)
    expect(decidirEntregaRequestSchema.safeParse({ decisao: 'publicar' }).success).toBe(false)
    // Quem decide vem da sessão, nunca do corpo.
    expect(decidirEntregaRequestSchema.safeParse({ decisao: 'aprovar', decididaPor: UM_ID }).success).toBe(false)
  })

  it('a entrega e a consulta dela não têm nota nem filtro por professor', () => {
    const entrega = { id: UM_ID, tipo: 'lote_de_correcao', funcao: 'correcao_de_objetiva', estado: 'pendente', turmaId: UM_ID, titulo: 'Lista', artefatoId: null, atividadeAplicadaId: OUTRO_ID, criadaEm: AGORA, decididaEm: null, decididaPor: null, justificativa: null }
    expect(entregaSchema.safeParse(entrega).success).toBe(true)
    expect(entregaSchema.safeParse({ ...entrega, nota: 7.5 }).success).toBe(false)
    expect(entregaSchema.safeParse({ ...entrega, funcao: 'corretor' }).success).toBe(false)
    expect(entregasQuerySchema.safeParse({ estado: 'pendente', turmaId: UM_ID }).success).toBe(true)
    expect(entregasQuerySchema.safeParse({ estado: 'pendente', professorId: UM_ID }).success).toBe(false)
  })
})

describe('a habilidade da questão é da BNCC, ou nenhuma (classificacao-bncc, 10.0)', () => {
  it('a descrição da BNCC acima do teto do contrato (300) vai cortada em palavra, com reticências, e cabe no schema; a que cabe vai como está', () => {
    const curta = 'Analisar e representar transformações e conservações em sistemas.'
    expect(descricaoParaOModelo(curta)).toBe(curta)
    const exata = 'a'.repeat(MAXIMO_DE_CARACTERES_DA_HABILIDADE)
    expect(descricaoParaOModelo(exata)).toBe(exata)
    const longa = Array.from({ length: 200 }, (_, indice) => `palavra${String(indice)}`).join(' ')
    const cortada = descricaoParaOModelo(longa)
    expect(cortada.length).toBeLessThanOrEqual(MAXIMO_DE_CARACTERES_DA_HABILIDADE)
    expect(cortada.endsWith('…')).toBe(true)
    expect(longa.startsWith(cortada.slice(0, -1))).toBe(true)
    expect(longa.charAt(cortada.length - 1)).toBe(' ')
    expect(habilidadeSchema.safeParse({ codigo: 'EM13CNT101', descricao: cortada }).success).toBe(true)
    expect(habilidadeSchema.safeParse({ codigo: 'EM13CNT101', descricao: 'x'.repeat(MAXIMO_DE_CARACTERES_DA_HABILIDADE + 1) }).success).toBe(false)
  })

  it('a questão sem habilidade é conteúdo válido: `habilidade: null`', () => {
    expect(questaoObjetivaSchema.safeParse({ ...questao, habilidade: null }).success).toBe(true)
    expect(questaoObjetivaSchema.safeParse({ ...questao, habilidade: undefined }).success).toBe(false)
  })

  it('o código antigo (`QUI.EM.05`) das atividades de antes continua legível, e o da BNCC também', () => {
    expect(questaoObjetivaSchema.safeParse(questao).success).toBe(true)
    expect(questaoObjetivaSchema.safeParse({ ...questao, habilidade: { codigo: 'EM13CNT101', descricao: 'Analisar e representar as transformações e conservações em sistemas.' } }).success).toBe(true)
  })

  it('o plano aceita nenhuma habilidade, quando nenhuma seção citada tem', () => {
    expect(conteudoDePlanoDeAulaSchema.safeParse({ ...plano, habilidades: [] }).success).toBe(true)
  })
})

describe('a leitura aceita os três formatos de habilidade (correção 2026-11-20-leitura-de-habilidade-nula)', () => {
  it('a questão sem habilidade é conteúdo válido (`habilidade: null`), e a com habilidade, a de antes, continua', () => {
    expect(questaoObjetivaSchema.safeParse({ ...questao, habilidade: null }).success).toBe(true)
    expect(questaoObjetivaSchema.safeParse(questao).success).toBe(true)
    // `null` é explícito: a chave ausente continua recusada.
    const { habilidade: _habilidade, ...semAChave } = questao
    expect(questaoObjetivaSchema.safeParse(semAChave).success).toBe(false)
    expect(conteudoDeAtividadeSchema.safeParse({ ...atividade, questoes: [{ ...questao, habilidade: null }, questao] }).success).toBe(true)
    expect(conteudoDoArtefatoSchema.safeParse({ ...atividade, questoes: [{ ...questao, habilidade: null }] }).success).toBe(true)
  })

  it('o plano aceita nenhuma habilidade, e continua recusando mais de seis', () => {
    expect(conteudoDePlanoDeAulaSchema.safeParse({ ...plano, habilidades: [] }).success).toBe(true)
    expect(conteudoDoArtefatoSchema.safeParse({ ...plano, habilidades: [] }).success).toBe(true)
    expect(conteudoDePlanoDeAulaSchema.safeParse({ ...plano, habilidades: Array.from({ length: 7 }, () => questao.habilidade) }).success).toBe(false)
  })

  it('o rótulo da leitura é o texto fixo "Sem habilidade"', () => {
    expect(ROTULO_SEM_HABILIDADE).toBe('Sem habilidade')
  })
})

describe('os parâmetros da geração com discursivas (assistente-e-papel-na-discursiva; RF1)', () => {
  const base = { turmaId: UM_ID, disciplinaId: OUTRO_ID, tema: 'Reagente limitante' }
  const lidos = (campos: object) => parametrosDeFerramentaSchema.safeParse({ ...base, ...campos })
  const problemas = (campos: object) => lidos(campos).error?.issues.map(({ code, path }) => ({ code, path })) ?? []

  it('cada discursiva pesa 5 no teto de 20: 5+3 e 15+1 passam, e 6+3 recusa em `quantidade`; sem discursiva, as 20 objetivas cabem', () => {
    expect(lidos({ quantidade: 5, discursivas: 3 }).success).toBe(true)
    expect(lidos({ quantidade: 15, discursivas: 1 }).success).toBe(true)
    expect(lidos({ quantidade: 20 }).success).toBe(true)
    expect(lidos({ quantidade: 20, discursivas: 0 }).success).toBe(true)
    expect(problemas({ quantidade: 6, discursivas: 3 })).toEqual([{ code: 'custom', path: ['quantidade'] }])
    expect(problemas({ quantidade: 16, discursivas: 1 })).toEqual([{ code: 'custom', path: ['quantidade'] }])
  })

  it('a `quantidade` ausente conta o padrão 5: 3 discursivas passam, e a quarta é recusada no teto delas e no peso, somada aos 5', () => {
    expect(lidos({ discursivas: 3 }).success).toBe(true)
    expect(problemas({ discursivas: 4 })).toEqual([{ code: 'too_big', path: ['discursivas'] }, { code: 'custom', path: ['quantidade'] }])
    for (const discursivas of [-1, 1.5]) expect(lidos({ discursivas }).success, String(discursivas)).toBe(false)
  })

  it('o pedido de gerar leva o mesmo peso e continua estrito', () => {
    const corpo = { ...base, chaveEnvio: CHAVE, discursivas: 3 }
    expect(gerarComFerramentaRequestSchema.safeParse({ ...corpo, quantidade: 5 }).success).toBe(true)
    expect(gerarComFerramentaRequestSchema.safeParse({ ...corpo, quantidade: 6 }).success).toBe(false)
    expect(gerarComFerramentaRequestSchema.safeParse({ ...corpo, escolaId: UM_ID }).success).toBe(false)
    for (const campo of [{ escolaId: UM_ID }, { anoLetivoId: UM_ID }, { turmaId: 'não é uuid' }]) expect(lidos({ discursivas: 1, ...campo }).success, Object.keys(campo)[0]).toBe(false)
  })

  it('a proposta de rubrica leva só a turma e a disciplina; a geradora pode levar o tema e discursivas', () => {
    const contexto = { turmaId: UM_ID, disciplinaId: OUTRO_ID }
    const aceita = (ferramenta: string, parametros: object) => propostaDeFerramentaSchema.safeParse({ ferramenta, parametros }).success
    expect(aceita('rubrica', contexto)).toBe(true)
    for (const campo of [{ enunciado: 'Explique a ideia central.' }, { tema: 'A água' }, { escolaId: UM_ID }, { anoLetivoId: UM_ID }]) expect(aceita('rubrica', { ...contexto, ...campo }), Object.keys(campo)[0]).toBe(false)
    expect(aceita('atividade_objetiva', { ...base, discursivas: 2 })).toBe(true)
    expect(aceita('adaptacao', base)).toBe(false)
    expect(NOME_DA_FERRAMENTA.rubrica).toBe('Rubrica')
  })

  it('a proposta da geradora sem `tema` (texto colado) é lida; o pedido de geração segue exigindo o tema', () => {
    const contexto = { turmaId: UM_ID, disciplinaId: OUTRO_ID }
    for (const ferramenta of FERRAMENTAS_GERADORAS) expect(propostaDeFerramentaSchema.safeParse({ ferramenta, parametros: contexto }).success, ferramenta).toBe(true)
    expect(gerarComFerramentaRequestSchema.safeParse({ ...contexto, chaveEnvio: CHAVE }).success).toBe(false)
    expect(parametrosDeFerramentaSchema.safeParse(contexto).success).toBe(false)
    // O que vale com o tema vale sem ele: o peso das discursivas, e nenhuma chave a mais.
    const semTema = (parametros: object) => propostaDeFerramentaSchema.safeParse({ ferramenta: 'atividade_objetiva', parametros: { ...contexto, ...parametros } }).success
    expect([semTema({ quantidade: 6, discursivas: 3 }), semTema({ enunciado: 'Explique.' }), semTema({ tema: '' })]).toEqual([false, false, false])
    // Os limites de cada campo, que o pedido de geração e a proposta leem do mesmo objeto.
    const pedido = (campos: object) => parametrosDeFerramentaSchema.safeParse({ ...contexto, tema: 'Mol', ...campos })
    expect([pedido({ turmaId: 'não é uuid' }).success, pedido({ disciplinaId: 'não é uuid' }).success, pedido({ quantidade: 0 }).success]).toEqual([false, false, false])
    expect([pedido({ tema: 'a'.repeat(TAMANHO_MAXIMO_DO_TEMA) }).success, pedido({ tema: 'a'.repeat(TAMANHO_MAXIMO_DO_TEMA + 1) }).success]).toEqual([true, false])
    expect(pedido({ quantidade: 21 }).error?.issues.map(({ code }) => code)).toContain('too_big')
  })
})

describe('os parâmetros do cartão Rubrica (assistente-e-papel-na-discursiva; RF2)', () => {
  const cartao = { turmaId: UM_ID, disciplinaId: OUTRO_ID, formato: 'discursiva', enunciado: 'Explique a ideia central do texto.', niveis: 4 }
  const redacao = { ...cartao, formato: 'redacao', genero: 'Artigo de opinião' }
  const aceita = (corpo: object) => parametrosDaRubricaSchema.safeParse(corpo).success
  const textos = (quantos: number, tamanho = 8) => Array.from({ length: quantos }, () => 'a'.repeat(tamanho))

  it('a discursiva passa sem gênero nem critérios; a redação sem gênero é recusada', () => {
    expect(aceita(cartao)).toBe(true)
    expect(aceita(redacao)).toBe(true)
    expect(aceita({ ...redacao, genero: undefined })).toBe(false)
  })

  it('o enunciado vai até 1.200, e o tema da redação, até 600; nenhum dos dois é vazio', () => {
    expect([aceita({ ...cartao, enunciado: 'a'.repeat(1200) }), aceita({ ...redacao, enunciado: 'a'.repeat(600) })]).toEqual([true, true])
    expect([aceita({ ...cartao, enunciado: 'a'.repeat(1201) }), aceita({ ...redacao, enunciado: 'a'.repeat(601) }), aceita({ ...cartao, enunciado: '   ' })]).toEqual([false, false, false])
  })

  it('o gênero vai até 80; os critérios são de 1 a 6 nomes de até 80; os níveis, de 2 a 6', () => {
    expect([aceita({ ...redacao, genero: 'a'.repeat(80) }), aceita({ ...cartao, criterios: textos(1, 80) }), aceita({ ...cartao, criterios: textos(6) }), aceita({ ...cartao, niveis: 2 }), aceita({ ...cartao, niveis: 6 })]).toEqual([true, true, true, true, true])
    for (const campo of [{ genero: 'a'.repeat(81) }, { criterios: [] }, { criterios: textos(7) }, { criterios: textos(1, 81) }, { criterios: ['  '] }, { niveis: 1 }, { niveis: 7 }, { niveis: 2.5 }]) expect(aceita({ ...redacao, ...campo }), JSON.stringify(campo).slice(0, 60)).toBe(false)
  })

  it('os nomes dos níveis são tantos quantos os níveis, de até 40, e podem ser números', () => {
    expect(aceita({ ...cartao, nomesDosNiveis: ['0', '40', '80', '120'] })).toBe(true)
    expect(aceita({ ...cartao, nomesDosNiveis: textos(4, 40) })).toBe(true)
    for (const nomesDosNiveis of [textos(3), textos(5), textos(4, 41), ['a', 'b', 'c', ' ']]) expect(aceita({ ...cartao, nomesDosNiveis }), String(nomesDosNiveis.length)).toBe(false)
  })

  it('escola e ano não vêm do cliente, e o pedido de gerar leva a chave e as mesmas conferências', () => {
    for (const campo of [{ escolaId: UM_ID }, { anoLetivoId: UM_ID }, { textoDoAluno: 'Resposta.' }]) expect(aceita({ ...cartao, ...campo }), Object.keys(campo)[0]).toBe(false)
    const pedido = { ...cartao, chaveEnvio: CHAVE }
    expect(gerarRubricaRequestSchema.safeParse(pedido).success).toBe(true)
    expect(gerarRubricaRequestSchema.safeParse(cartao).success).toBe(false)
    expect(gerarRubricaRequestSchema.safeParse({ ...pedido, escolaId: UM_ID }).success).toBe(false)
    expect(gerarRubricaRequestSchema.safeParse({ ...pedido, formato: 'redacao' }).success).toBe(false)
  })
})
