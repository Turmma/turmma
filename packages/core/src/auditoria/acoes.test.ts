import { z } from 'zod'
import { describe, expect, it } from 'vitest'
import { InvariantException } from '@educa/shared'
import { ACOES_DE_AUDITORIA, CAMPOS_PROIBIDOS_NA_AUDITORIA, exigirMapaDeAcoesValido, InvalidAuditoriaMapError, problemasDoMapaDeAcoes, type DefinicaoDeAcao } from './acoes.js'

const acaoCom = (depois: z.ZodObject): Record<string, DefinicaoDeAcao> => ({ 'teste.acao': { entidade: 'teste', antes: null, depois, finalidade: null } })

describe('mapa de ações da auditoria', () => {
  it('o mapa real passa na conferência: nenhum nome proibido, todo objeto estrito, só tipos de id, estado ou data', () => {
    expect(Object.keys(ACOES_DE_AUDITORIA).length).toBeGreaterThan(0)
    expect(problemasDoMapaDeAcoes(ACOES_DE_AUDITORIA)).toEqual([])
  })

  it('o mapa com problema é recusado com um ErroDeInvariante de mensagem fixa e os caminhos num campo; o mapa real passa', () => {
    const mapa: Record<string, DefinicaoDeAcao> = { 'teste.frouxo': { entidade: 'teste', antes: null, depois: z.object({ turmaId: z.uuid() }), finalidade: null } }

    const recusa = (() => {
      try {
        exigirMapaDeAcoesValido(mapa)
      } catch (erro) {
        return erro
      }
      return undefined
    })()

    expect(recusa).toBeInstanceOf(InvalidAuditoriaMapError)
    expect(recusa).toBeInstanceOf(InvariantException)
    expect(recusa).toMatchObject({ name: 'InvalidAuditoriaMapError', message: 'mapa de auditoria inválido', problemas: ['teste.frouxo.depois: objeto não estrito'] })
    expect(() => exigirMapaDeAcoesValido(ACOES_DE_AUDITORIA)).not.toThrow()
  })

  it('a lista proibida é a da Tech Spec, seção 3, mais senha', () => {
    expect([...CAMPOS_PROIBIDOS_NA_AUDITORIA].sort()).toEqual(['complemento', 'email', 'hash', 'matricula', 'nome', 'segredo', 'senha'])
  })

  it.each(CAMPOS_PROIBIDOS_NA_AUDITORIA)('a conferência acha "%s" como campo, como parte do nome e dentro de objeto aninhado', (proibido) => {
    const comMaiuscula = `${proibido[0]?.toUpperCase() ?? ''}${proibido.slice(1)}`
    const mapa: Record<string, DefinicaoDeAcao> = {
      'teste.direto': { entidade: 'teste', antes: null, depois: z.strictObject({ [proibido]: z.uuid() }), finalidade: null },
      'teste.composto': { entidade: 'teste', antes: z.strictObject({ [`aluno${comMaiuscula}`]: z.uuid().optional() }), depois: null, finalidade: null },
      'teste.aninhado': {
        entidade: 'teste',
        antes: null,
        depois: z.strictObject({ itens: z.array(z.strictObject({ turmaId: z.uuid(), [proibido]: z.boolean().nullable() })) }),
        finalidade: null,
      },
    }
    expect(problemasDoMapaDeAcoes(mapa)).toEqual([
      `teste.direto.depois.${proibido}: nome proibido`,
      `teste.composto.antes.aluno${comMaiuscula}: nome proibido`,
      `teste.aninhado.depois.itens.${proibido}: nome proibido`,
    ])
  })

  it('objeto que não é estrito é apontado: campo fora da lista seria descartado em silêncio, e não recusado', () => {
    const mapa: Record<string, DefinicaoDeAcao> = {
      'teste.frouxo': { entidade: 'teste', antes: null, depois: z.object({ turmaId: z.uuid() }), finalidade: null },
      'teste.aninhado': { entidade: 'teste', antes: null, depois: z.strictObject({ vinculo: z.looseObject({ estado: z.enum(['pendente']) }).optional() }), finalidade: null },
    }
    expect(problemasDoMapaDeAcoes(mapa)).toEqual(['teste.frouxo.depois: objeto não estrito', 'teste.aninhado.depois.vinculo: objeto não estrito'])
  })

  // Cada um aceitaria `{ dados: { nome: 'Enzo Martins' } }` ou texto livre sem nenhum campo proibido declarado.
  it.each([
    ['record', z.record(z.string(), z.uuid()), 'tipo não permitido (record)'],
    ['unknown', z.unknown(), 'tipo não permitido (unknown)'],
    ['any', z.any(), 'tipo não permitido (any)'],
    ['union com objeto', z.union([z.strictObject({ turmaId: z.uuid() }), z.null()]), 'tipo não permitido (union)'],
    ['default sobre objeto', z.strictObject({ turmaId: z.uuid() }).default({ turmaId: '0190f5a0-0000-7000-8000-00000000000a' }), 'tipo não permitido (default)'],
    ['readonly', z.strictObject({ turmaId: z.uuid() }).readonly(), 'tipo não permitido (readonly)'],
    ['lazy', z.lazy(() => z.uuid()), 'tipo não permitido (lazy)'],
    ['tuple', z.tuple([z.uuid()]), 'tipo não permitido (tuple)'],
    ['intersection', z.intersection(z.strictObject({ a: z.uuid() }), z.strictObject({ b: z.uuid() })), 'tipo não permitido (intersection)'],
    ['map', z.map(z.string(), z.uuid()), 'tipo não permitido (map)'],
    ['transform', z.uuid().transform((valor) => valor), 'tipo não permitido (pipe)'],
    ['texto sem formato', z.string(), 'texto sem formato de id ou data'],
    ['texto com regex', z.string().regex(/^[a-z]+$/), 'texto sem formato de id ou data'],
    ['texto e-mail', z.email(), 'texto sem formato de id ou data'],
    ['uuid com overwrite', z.uuid().overwrite(() => 'Enzo Martins'), 'texto sem formato de id ou data'],
    ['uuid com trim', z.uuid().trim(), 'texto sem formato de id ou data'],
    ['uuid com refine', z.uuid().refine(() => true), 'texto sem formato de id ou data'],
    ['formato próprio com nome de uuid', z.stringFormat('uuid', () => true), 'texto sem formato de id ou data'],
  ])('%s é recusado em qualquer profundidade, com o caminho', (_caso, esquema, problema) => {
    expect(problemasDoMapaDeAcoes(acaoCom(z.strictObject({ dados: esquema })))).toEqual([`teste.acao.depois.dados: ${problema}`])
    expect(problemasDoMapaDeAcoes(acaoCom(z.strictObject({ lista: z.array(z.strictObject({ dados: esquema.optional() })) })))).toEqual([
      `teste.acao.depois.lista.dados: ${problema}`,
    ])
  })

  it('os tipos que guardam id, estado, código, número ou data passam', () => {
    const esquema = z.strictObject({
      turmaId: z.uuid(),
      estado: z.enum(['pendente', 'confirmado']),
      versao: z.literal(1),
      ativo: z.boolean(),
      tentativas: z.int(),
      decididoEm: z.iso.datetime().nullable(),
      dia: z.iso.date().optional(),
      disciplinas: z.array(z.uuid()),
    })
    expect(problemasDoMapaDeAcoes(acaoCom(esquema))).toEqual([])
  })

  it('acesso_turma.gerado aceita só a validade de 1, 7 ou 30 dias, como o check do banco (A1, 4.0)', () => {
    const depois = ACOES_DE_AUDITORIA['acesso_turma.gerado'].depois
    const base = { turmaId: '0190c7e2-0000-7000-8000-000000000000', expiraEm: '2026-09-26T12:00:00.000Z', substituidos: [] }
    for (const validadeDias of [1, 7, 30]) expect(depois.safeParse({ ...base, validadeDias }).success, String(validadeDias)).toBe(true)
    for (const validadeDias of [0, 2, 31]) expect(depois.safeParse({ ...base, validadeDias }).success, String(validadeDias)).toBe(false)
  })

  it('atividade.aplicada: as versões vão de 1 a 4 e só no papel, inteiras; na online são nulas (prova-no-papel, 3.0)', () => {
    const depois = ACOES_DE_AUDITORIA['atividade.aplicada'].depois
    const base = { artefatoId: '0190c7e2-0000-7000-8000-000000000000', turmaId: '0190c7e2-0000-7000-8000-000000000001', avaliativa: true, versaoAdaptada: false, comTempoAdicional: 0 }
    for (const versoes of [1, 4]) expect(depois.safeParse({ ...base, modo: 'papel_foto', versoes }).success, `papel ${String(versoes)}`).toBe(true)
    expect(depois.safeParse({ ...base, modo: 'online_objetiva', versoes: null }).success, 'online').toBe(true)
    for (const versoes of [0, 5, 1.5, null]) expect(depois.safeParse({ ...base, modo: 'papel_foto', versoes }).success, `papel ${String(versoes)}`).toBe(false)
    expect(depois.safeParse({ ...base, modo: 'online_objetiva', versoes: 2 }).success, 'online com versões').toBe(false)
  })

  it.each(['job.reprocessado', 'job.descartado'] as const)('%s leva o tipo de lista fechada e o chamado inteiro positivo, e nada mais (ingestao-do-material, 3.0)', (acao) => {
    const depois = ACOES_DE_AUDITORIA[acao].depois
    expect(depois.safeParse({ tipo: 'estrutura.gravar-planilha', chamado: 4711 }).success).toBe(true)
    expect(depois.safeParse({ tipo: 'material.extrair-pdf', chamado: 1 }).success).toBe(true)
    // O tipo é de uma lista fechada: texto livre (o `dados` do job, um nome) nunca entra.
    expect(depois.safeParse({ tipo: 'Enzo Martins', chamado: 1 }).success, 'tipo livre').toBe(false)
    for (const chamado of [0, -3, 1.5]) expect(depois.safeParse({ tipo: 'estrutura.gravar-planilha', chamado }).success, String(chamado)).toBe(false)
    expect(depois.safeParse({ tipo: 'estrutura.gravar-planilha', chamado: 1, dados: { materialId: 'x' } }).success, 'campo a mais').toBe(false)
    expect(depois.safeParse({ tipo: 'estrutura.gravar-planilha' }).success, 'sem chamado').toBe(false)
  })

  // MVP de apresentação (D77): o que a fatia audita (regra 20, item 10; regra 70, item 6).
  const UM_ID = '0190c7e2-0000-7000-8000-000000000000'

  it('o MVP audita material enviado, recusado e excluído, a aplicação, a decisão da entrega, o destaque aberto, o lote aprovado, a suspensão e a retomada, e as duas leituras nominais', () => {
    const acoes = Object.keys(ACOES_DE_AUDITORIA)
    for (const acao of [
      'material.enviado',
      'material.recusado',
      'material.excluido',
      'atividade.aplicada',
      'entrega.decidida',
      'correcao.destaque_aberto',
      'lote.aprovado',
      'gabarito.corrigido',
      'contestacao.recusada',
      'funcao.suspensa',
      'funcao.retomada',
      'funcao.suspensa_pela_turmma',
      'funcao.retomada_pela_turmma',
      'turma.desempenho_lido',
      'analista.nominal_lido',
    ]) {
      expect(acoes, acao).toContain(acao)
    }
  })

  it('avaliacao-e-correcao 5.0: `atividade.tempo_estendido` leva só o escopo (aluno ou turma): nunca os minutos nem o aluno, que é adaptação, dado sensível', () => {
    const estendido = ACOES_DE_AUDITORIA['atividade.tempo_estendido']
    expect([estendido.entidade, estendido.antes, estendido.finalidade]).toEqual(['atividade_aplicada', null, null])
    for (const escopo of ['aluno', 'turma']) expect(estendido.depois.safeParse({ escopo }).success, escopo).toBe(true)
    expect(estendido.depois.safeParse({ escopo: 'escola' }).success, 'escopo fora da lista').toBe(false)
    expect(estendido.depois.safeParse({ escopo: 'aluno', minutos: 17 }).success, 'os minutos não entram').toBe(false)
    expect(estendido.depois.safeParse({ escopo: 'aluno', alunoId: UM_ID }).success, 'o aluno não entra').toBe(false)
  })

  it('avaliacao-e-correcao 9.0: `atividade.segunda_chamada_aplicada` leva a original, a turma e só as contagens: nunca os convocados, o percentual nem os minutos', () => {
    const segunda = ACOES_DE_AUDITORIA['atividade.segunda_chamada_aplicada']
    expect([segunda.entidade, segunda.antes, segunda.finalidade]).toEqual(['atividade_aplicada', null, null])
    const valido = { segundaChamadaDe: UM_ID, turmaId: UM_ID, convocados: 2, comTempoAdicional: 0 }
    expect(segunda.depois.safeParse(valido).success).toBe(true)
    expect(segunda.depois.safeParse({ ...valido, convocados: 0 }).success, 'sem convocado não há segunda chamada').toBe(false)
    expect(segunda.depois.safeParse({ ...valido, comTempoAdicional: -1 }).success, 'contagem negativa').toBe(false)
    expect(segunda.depois.safeParse({ ...valido, alunoIds: [UM_ID] }).success, 'os convocados não entram').toBe(false)
    expect(segunda.depois.safeParse({ ...valido, percentual: 50 }).success, 'o percentual não entra').toBe(false)
  })

  it('avaliacao-e-correcao 6.0: `atividade.encerrada_pelo_limite` leva a turma e a contagem de vencidas, uma por aplicação: nunca o aluno, o percentual nem os minutos', () => {
    const encerrada = ACOES_DE_AUDITORIA['atividade.encerrada_pelo_limite']
    expect([encerrada.entidade, encerrada.antes, encerrada.finalidade]).toEqual(['atividade_aplicada', null, null])
    expect(encerrada.depois.safeParse({ turmaId: UM_ID, vencidas: 3 }).success).toBe(true)
    expect(encerrada.depois.safeParse({ turmaId: UM_ID, vencidas: -1 }).success, 'contagem negativa').toBe(false)
    expect(encerrada.depois.safeParse({ turmaId: UM_ID, vencidas: 3, alunoId: UM_ID }).success, 'o aluno não entra').toBe(false)
    expect(encerrada.depois.safeParse({ turmaId: UM_ID, vencidas: 3, percentual: 50 }).success, 'o percentual não entra').toBe(false)
  })

  it('`material.atualizado` leva as séries antes e depois e só se o título mudou: nunca o título, que é texto livre (ingestao-do-material, 12.0)', () => {
    const { antes, depois, finalidade, entidade } = ACOES_DE_AUDITORIA['material.atualizado']
    expect([entidade, finalidade]).toEqual(['material', null])
    expect(antes?.safeParse({ serieIds: [UM_ID] }).success).toBe(true)
    expect(depois.safeParse({ serieIds: [UM_ID], tituloAlterado: true }).success).toBe(true)
    expect(depois.safeParse({ serieIds: [UM_ID], tituloAlterado: true, titulo: 'Apostila da Ana' }).success, 'o título não entra').toBe(false)
    expect(depois.safeParse({ serieIds: [UM_ID], tituloAlterado: 'Apostila' }).success, 'texto no lugar do booleano').toBe(false)
    expect(antes?.safeParse({ serieIds: ['Ana Souza'] }).success, 'série é id').toBe(false)
  })

  it('classificacao-bncc 11.0: a troca da habilidade da questão leva a posição e o código da BNCC (ou nulo), e o código do catálogo antigo sai como `legado`: nunca título, enunciado nem descrição', () => {
    const trocada = ACOES_DE_AUDITORIA['artefato.habilidade_trocada']
    expect(trocada.entidade).toBe('artefato')
    expect(trocada.finalidade).toBeNull()
    expect(trocada.antes?.safeParse({ indice: 0, codigo: 'EF06CI01', legado: false }).success).toBe(true)
    expect(trocada.antes?.safeParse({ indice: 19, codigo: null, legado: true }).success, 'o catálogo antigo e a questão sem habilidade').toBe(true)
    expect(trocada.antes?.safeParse({ indice: 0, codigo: 'QUI.EM.05', legado: true }).success, 'o código antigo não entra').toBe(false)
    expect(trocada.depois.safeParse({ indice: 3, codigo: null }).success, 'trocar por nenhuma').toBe(true)
    expect(trocada.depois.safeParse({ indice: 3, codigo: 'EF06CI99' }).success, 'código que a BNCC não tem').toBe(false)
    expect(trocada.depois.safeParse({ indice: 20, codigo: null }).success, 'a atividade tem até 20 questões').toBe(false)
    expect(trocada.depois.safeParse({ indice: 3, codigo: null, titulo: 'Prova de frações' }).success, 'o título não entra').toBe(false)
    expect(trocada.depois.safeParse({ indice: 3, codigo: 'Mudar as frações' }).success, 'texto livre no lugar do código').toBe(false)
  })

  it('classificacao-bncc 7.0: a correção leva a seção e códigos da BNCC de antes e de depois (até cinco), e o reclassificar e o comando de escola levam só contagens: nunca título, texto nem código solto', () => {
    const corrigida = ACOES_DE_AUDITORIA['material.classificacao_corrigida']
    const reclassificado = ACOES_DE_AUDITORIA['material.reclassificado']
    const daEscola = ACOES_DE_AUDITORIA['escola.reclassificada']
    expect([corrigida.entidade, reclassificado.entidade, daEscola.entidade]).toEqual(['material', 'material', 'escola'])
    expect([corrigida.finalidade, reclassificado.finalidade, daEscola.finalidade]).toEqual([null, null, null])

    const cinco = ['EF06CI01', 'EF06CI02', 'EF06CI03', 'EF06CI04', 'EF06CI05']
    expect(corrigida.antes?.safeParse({ secaoId: UM_ID, habilidades: [] }).success, 'zero é correção válida').toBe(true)
    expect(corrigida.depois.safeParse({ secaoId: UM_ID, habilidades: cinco }).success).toBe(true)
    expect(corrigida.depois.safeParse({ secaoId: UM_ID, habilidades: [...cinco, 'EF06CI06'] }).success, 'seis').toBe(false)
    expect(corrigida.depois.safeParse({ secaoId: UM_ID, habilidades: ['Apostila da Ana'] }).success, 'texto livre no lugar do código').toBe(false)
    expect(corrigida.depois.safeParse({ secaoId: UM_ID, habilidades: ['EF06CI99'] }).success, 'código que a BNCC não tem').toBe(false)
    expect(corrigida.depois.safeParse({ secaoId: UM_ID, habilidades: [], titulo: 'Capítulo 1' }).success, 'o título não entra').toBe(false)
    expect(corrigida.depois.safeParse({ secaoId: 'Capítulo 1', habilidades: [] }).success, 'a seção é id').toBe(false)

    expect(reclassificado.depois.safeParse({ secoes: 3, preservadas: 0 }).success).toBe(true)
    expect(reclassificado.depois.safeParse({ secoes: 3, preservadas: 0, titulo: 'Apostila' }).success).toBe(false)
    expect(reclassificado.depois.safeParse({ secoes: -1, preservadas: 0 }).success).toBe(false)
    expect(daEscola.depois.safeParse({ chamado: 4711, secoes: 500, execucoes: 1 }).success).toBe(true)
    expect(daEscola.depois.safeParse({ chamado: 4711, secoes: 500, execucoes: 1, texto: 'x' }).success).toBe(false)
    expect(daEscola.depois.safeParse({ chamado: 'chamado do Enzo', secoes: 500, execucoes: 1 }).success, 'o chamado é número').toBe(false)
  })

  it('a leitura nominal e a do desempenho de aluno pela coordenação só gravam com finalidade de lista fechada', () => {
    for (const acao of ['turma.desempenho_lido', 'analista.nominal_lido'] as const) {
      const { finalidade } = ACOES_DE_AUDITORIA[acao]
      expect(finalidade, acao).not.toBeNull()
      expect(finalidade.safeParse('quero ver como a professora Ana está indo').success, acao).toBe(false)
      expect(finalidade.safeParse(undefined).success, acao).toBe(false)
    }
    expect(ACOES_DE_AUDITORIA['analista.nominal_lido'].finalidade.options).toEqual(['conversa_pedagogica_a_pedido_do_professor', 'apoio_a_aluno_em_risco', 'pedido_do_titular', 'apuracao_de_denuncia'])
    // Nenhuma finalidade é de avaliar, cobrar ou decidir sobre o professor (regra 70, item 8).
    for (const finalidade of ACOES_DE_AUDITORIA['analista.nominal_lido'].finalidade.options) expect(finalidade).not.toMatch(/avalia|desempenho_do_professor|cobranca|sancao|dispensa|ranking/)
    // As ações que não são leitura de pessoa não aceitam finalidade.
    for (const acao of ['material.enviado', 'entrega.decidida', 'lote.aprovado', 'funcao.suspensa'] as const) expect(ACOES_DE_AUDITORIA[acao].finalidade, acao).toBeNull()
  })

  it('a decisão da entrega não leva a justificativa, e o material recusado leva o que foi declarado, sem título nem licenciante', () => {
    const decidida = ACOES_DE_AUDITORIA['entrega.decidida'].depois
    const base = { tipo: 'versao_adaptada', funcao: 'adaptacao', turmaId: UM_ID, estado: 'rejeitada', artefatoId: UM_ID, atividadeAplicadaId: null }
    expect(decidida.safeParse(base).success).toBe(true)
    expect(decidida.safeParse({ ...base, justificativa: 'O enunciado da questão 2 mudou o que é cobrado' }).success).toBe(false)
    expect(decidida.safeParse({ ...base, estado: 'pendente' }).success).toBe(false)

    const recusado = ACOES_DE_AUDITORIA['material.recusado'].depois
    const declarado = { titularidade: 'terceiro_com_licenca', licenca: 'sem_licenca', declaracao: true, serieIds: [UM_ID], motivo: 'sem_licenca' }
    expect(recusado.safeParse(declarado).success).toBe(true)
    expect(recusado.safeParse({ ...declarado, licenca: 'licenca_aberta', declaracao: false, motivo: 'sem_declaracao' }).success).toBe(true)
    // A licença registrada que recusa o envio entra pelo motivo, e as séries são de 1 a 7 ids.
    for (const motivo of ['licenca_vencida', 'licenca_inexistente']) expect(recusado.safeParse({ ...declarado, motivo }).success, motivo).toBe(true)
    expect(recusado.safeParse({ ...declarado, motivo: 'qualquer_outro' }).success).toBe(false)
    // A lista vazia é a da edição de um material que a migração deixou sem série; o envio a recusa antes, no contrato (`enviarMaterialRequestSchema`).
    expect(recusado.safeParse({ ...declarado, serieIds: [] }).success).toBe(true)
    expect(recusado.safeParse({ ...declarado, serieIds: Array.from({ length: 8 }, () => UM_ID) }).success).toBe(false)
    expect(recusado.safeParse({ titularidade: 'escola', licenca: 'sem_licenca', declaracao: true, motivo: 'sem_licenca' }).success).toBe(false)
    for (const proibido of [{ titulo: 'Apostila Sistema X' }, { licenciante: 'Editora X' }, { arquivo: 'apostila.pdf' }]) expect(recusado.safeParse({ ...declarado, ...proibido }).success, Object.keys(proibido)[0]).toBe(false)
    // O material que entrou só é registrado com licença que permite o uso e com a declaração marcada.
    const enviado = ACOES_DE_AUDITORIA['material.enviado'].depois
    expect(enviado.safeParse({ disciplinaId: UM_ID, titularidade: 'escola', licenca: 'autoria_da_escola', declaracao: true }).success).toBe(true)
    expect(enviado.safeParse({ disciplinaId: UM_ID, titularidade: 'escola', licenca: 'sem_licenca', declaracao: true }).success).toBe(false)
    expect(enviado.safeParse({ disciplinaId: UM_ID, titularidade: 'escola', licenca: 'autoria_da_escola', declaracao: false }).success).toBe(false)
  })

  it('correcao-e-atencao 6.0: `gabarito.corrigido` é do artefato, leva a alternativa de antes e a nova, a questão e só os ids das recorrigidas e das aceitas, sem aluno nem texto', () => {
    const corrigido = ACOES_DE_AUDITORIA['gabarito.corrigido']
    expect([corrigido.entidade, corrigido.finalidade]).toEqual(['artefato', null])
    expect(corrigido.antes.safeParse({ alternativa: 3 }).success).toBe(true)
    for (const invalido of [{ alternativa: 4 }, { alternativa: -1 }, { alternativa: 1.5 }, { alternativa: 1, questao: 2 }]) expect(corrigido.antes.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
    const valido = { questao: 2, alternativa: 0, aplicacoesRecorrigidas: [UM_ID], contestacoesAceitas: [] }
    expect(corrigido.depois.safeParse(valido).success).toBe(true)
    for (const invalido of [{ questao: 0 }, { questao: 1.5 }, { alternativa: 4 }, { alternativa: -1 }, { aplicacoesRecorrigidas: ['7ºA'] }, { contestacoesAceitas: ['Aluna Sintética'] }, { alunoId: UM_ID }, { justificativa: 'texto' }]) {
      expect(corrigido.depois.safeParse({ ...valido, ...invalido }).success, JSON.stringify(invalido)).toBe(false)
    }
  })

  it('discursiva-e-redacao 9.0: `correcao_discursiva.reaberta` e `.descartada` são da aplicação e levam só o aluno, o número, a versão e o lote: nunca nível, devolutiva nem texto', () => {
    for (const acao of ['correcao_discursiva.reaberta', 'correcao_discursiva.descartada'] as const) {
      const definicao = ACOES_DE_AUDITORIA[acao]
      expect([definicao.entidade, definicao.antes, definicao.finalidade], acao).toEqual(['atividade_aplicada', null, null])
      const valido = { alunoId: UM_ID, numero: 4, versao: 2, entregaId: UM_ID }
      expect(definicao.depois.safeParse(valido).success, acao).toBe(true)
      for (const invalido of [{ numero: 0 }, { numero: 21 }, { versao: 0 }, { versao: 1.5 }, { alunoId: 'Aluna Sintética' }, { entregaId: undefined }, { alunoId: undefined }, { devolutiva: 'texto do professor' }, { niveis: [1, 2] }, { texto: 'texto do aluno' }]) {
        expect(definicao.depois.safeParse({ ...valido, ...invalido }).success, `${acao} ${JSON.stringify(invalido)}`).toBe(false)
      }
    }
  })

  it('correcao-e-atencao 8.0: `contestacao.recusada` é da contestação e leva só os ids da aplicação e do aluno: nem a justificativa, nem o nome, nem a questão', () => {
    const recusada = ACOES_DE_AUDITORIA['contestacao.recusada']
    expect([recusada.entidade, recusada.antes, recusada.finalidade]).toEqual(['contestacao_de_questao', null, null])
    const valido = { atividadeAplicadaId: UM_ID, alunoId: UM_ID }
    expect(recusada.depois.safeParse(valido).success).toBe(true)
    for (const invalido of [{ atividadeAplicadaId: '7ºA' }, { alunoId: 'Aluna Sintética' }, { alunoId: undefined }, { atividadeAplicadaId: undefined }, { justificativa: 'texto ao aluno' }, { nome: 'Aluna Sintética' }, { questao: 1 }]) {
      expect(recusada.depois.safeParse({ ...valido, ...invalido }).success, JSON.stringify(invalido)).toBe(false)
    }
  })

  it('o lote aprovado leva a validação e as contagens, e a suspensão, a função e o motivo de lista fechada', () => {
    const lote = ACOES_DE_AUDITORIA['lote.aprovado'].depois
    const base = { estado: 'aprovada', atividadeAplicadaId: UM_ID, turmaId: UM_ID, validacaoId: UM_ID, corrigidos: 30, destaques: 3, destaquesAbertos: 3 }
    expect(lote.safeParse(base).success).toBe(true)
    // Sem o registro da validação não há o que auditar: a aprovação do lote é sempre com ela (D56).
    expect(lote.safeParse({ ...base, validacaoId: undefined }).success).toBe(false)
    expect(lote.safeParse({ ...base, nota: 7.5 }).success).toBe(false)

    const suspensa = ACOES_DE_AUDITORIA['funcao.suspensa'].depois
    expect(suspensa.safeParse({ funcao: 'correcao_de_objetiva', motivo: null }).success).toBe(true)
    expect(suspensa.safeParse({ funcao: 'correcao_de_objetiva', motivo: 'incidente' }).success).toBe(true)
    expect(suspensa.safeParse({ funcao: 'correcao_de_objetiva', motivo: 'a professora Ana reclamou' }).success).toBe(false)
    expect(suspensa.safeParse({ funcao: 'corretor', motivo: null }).success).toBe(false)
  })

  it('agentes 3.4: a suspensão e a retomada da Turmma levam a função, o motivo de lista fechada e se é em todas, sem apelido, pessoa nem texto livre', () => {
    const suspensa = ACOES_DE_AUDITORIA['funcao.suspensa_pela_turmma']
    const retomada = ACOES_DE_AUDITORIA['funcao.retomada_pela_turmma']
    expect([suspensa.entidade, suspensa.antes, suspensa.finalidade]).toEqual(['suspensao_pela_turmma', null, null])
    expect([retomada.entidade, retomada.finalidade]).toEqual(['suspensao_pela_turmma', null])
    const base = { funcao: 'correcao_de_objetiva', motivo: 'incidente', emTodas: false }
    expect(suspensa.depois.safeParse(base).success).toBe(true)
    for (const invalido of [{ ...base, motivo: 'a professora Ana reclamou' }, { ...base, motivo: null }, { ...base, funcao: 'corretor' }, { ...base, emTodas: 'nao' }, { ...base, emTodas: undefined }, { ...base, apelido: 'ana-ops' }, { ...base, suspensaPor: 'ana-ops' }]) {
      expect(suspensa.depois.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
    }
    const antes = { funcao: 'correcao_de_objetiva', suspensaEm: '2026-12-17T10:00:00.000Z', emTodas: false }
    expect(retomada.antes.safeParse(antes).success).toBe(true)
    for (const invalido of [{ ...antes, suspensaEm: 'ontem' }, { ...antes, emTodas: undefined }, { ...antes, motivo: 'incidente' }]) expect(retomada.antes.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
    expect(retomada.depois.safeParse({ retomadaEm: '2026-12-17T11:00:00.000Z' }).success).toBe(true)
    for (const invalido of [{}, { retomadaEm: 'agora' }, { retomadaEm: '2026-12-17T11:00:00.000Z', retomadaPor: 'ana-ops' }]) expect(retomada.depois.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
  })

  it.each([
    ['escola.orcamento_ia_alterado', 'escola'],
    ['rede.orcamento_ia_alterado', 'rede'],
  ] as const)('%s leva só o valor em micros e o teto em %%, antes e depois, cada um nulo onde não há valor próprio, e nada de pessoa (camada-ia, 3.0)', (acao, entidade) => {
    const { antes, depois, finalidade, entidade: daAcao } = ACOES_DE_AUDITORIA[acao]
    expect(daAcao).toBe(entidade)
    expect(finalidade).toBeNull()
    for (const lado of [antes, depois]) {
      expect(lado.safeParse({ valorPorAlunoMicros: 5_000_000, tetoDeSegurancaPercentual: 200 }).success).toBe(true)
      expect(lado.safeParse({ valorPorAlunoMicros: null, tetoDeSegurancaPercentual: null }).success).toBe(true)
      // O valor é positivo e o teto fica de 100 a 1000, como os checks do banco; campo a mais, como o autor, é recusado.
      for (const invalido of [{ valorPorAlunoMicros: 0, tetoDeSegurancaPercentual: 200 }, { valorPorAlunoMicros: 1.5, tetoDeSegurancaPercentual: 200 }, { valorPorAlunoMicros: 1, tetoDeSegurancaPercentual: 99 }, { valorPorAlunoMicros: 1, tetoDeSegurancaPercentual: 1001 }]) {
        expect(lado.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
      }
      expect(lado.safeParse({ valorPorAlunoMicros: 1, tetoDeSegurancaPercentual: 200, autor: 'joaquim' }).success).toBe(false)
      expect(lado.safeParse({ valorPorAlunoMicros: 1 }).success).toBe(false)
    }
  })

  it('finalidade só como enum: texto livre é recusado', () => {
    const mapa = {
      'teste.livre': { entidade: 'teste', antes: null, depois: null, finalidade: z.string().max(200) },
      'teste.codigo': { entidade: 'teste', antes: null, depois: null, finalidade: z.enum(['conferir_turma']) },
    } as unknown as Record<string, DefinicaoDeAcao>
    expect(problemasDoMapaDeAcoes(mapa)).toEqual(['teste.livre.finalidade: precisa ser enum'])
  })
})
