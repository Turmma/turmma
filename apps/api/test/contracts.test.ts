import { CHAVES_DE_CREDENCIAL } from '@educa/core'
import * as shared from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

/**
 * Nenhuma resposta traz senha, hash, segredo de MFA, identificador externo, refresh ou campo de credencial (RF18;
 * Tech Spec, seção 7). A varredura percorre todo esquema de resposta exportado por `packages/shared` (os
 * `*ResponseSchema`), em qualquer profundidade: contrato que uma tarefa seguinte criar entra sozinho, sem mudar este
 * teste.
 */

/** Nomes que nenhum campo de resposta pode ter, nem como parte do nome (`senhaHash`, `refreshToken`). */
const CHAVES_PROIBIDAS = ['senha', 'hash', 'segredo', 'sujeito', 'refresh', 'cifrado'] as const

/** As chaves de credencial que o redact do log remove em qualquer nível (`authorization`, `cookie`, `set-cookie`): também nunca vão num corpo. */
const CHAVES_DE_CREDENCIAL_DO_REDACT: readonly string[] = CHAVES_DE_CREDENCIAL

/**
 * Contratos que só a equipe recebe e que podem levar e-mail. Aluno não tem e-mail (regra 20, item 2): em qualquer
 * outro contrato, `email` é recusado. Vazia no F1 até aqui.
 */
const CONTRATOS_SO_DA_EQUIPE: readonly string[] = []

/**
 * Exceções nominais, declaradas aqui e revistas uma a uma: o contrato e as chaves que ele pode ter. São duas, e pelo
 * mesmo motivo: `/v1/conta/mfa/configurar` (tarefa 6.0 do F1) e `/v1/operacao/sessao/mfa/configurar` (tarefa 7.0 da
 * A0) devolvem o segredo em texto uma vez, com `no-store`, para a pessoa colar no gerenciador de senhas do computador.
 * Os `codigosRecuperacao` não batem em nenhuma chave proibida e por isso não precisam de exceção.
 */
const EXCECOES_NOMINAIS: Readonly<Record<string, readonly string[]>> = {
  configurarMfaResponseSchema: ['segredo'],
  configurarSegundoFatorDeOperadorResponseSchema: ['segredo'],
  // A senha provisória do aluno: mostrada uma vez, na resposta de quem a gera (acesso-e-convites, tarefa 9.0). Nenhuma leitura a devolve.
  senhaProvisoriaResponseSchema: ['senha'],
}

/** Os caminhos de todo campo do esquema, em qualquer profundidade (`itens[].aluno.nome`). */
function camposDoEsquema(esquema: z.ZodType, caminho = '', vistos = new Set<z.ZodType>()): string[] {
  if (vistos.has(esquema)) return []
  vistos.add(esquema)
  const definicao = esquema._zod.def as unknown as Record<string, unknown> & { type: string }
  const filho = (valor: unknown, sufixo = '') => camposDoEsquema(valor as z.ZodType, `${caminho}${sufixo}`, vistos)
  switch (definicao.type) {
    case 'object':
      return Object.entries(definicao['shape'] as Record<string, z.ZodType>).flatMap(([campo, valor]) => {
        const aqui = caminho === '' ? campo : `${caminho}.${campo}`
        return [aqui, ...camposDoEsquema(valor, aqui, vistos)]
      })
    case 'array':
      return filho(definicao['element'], '[]')
    case 'optional':
    case 'nullable':
    case 'default':
    case 'prefault':
    case 'readonly':
    case 'catch':
    case 'nonoptional':
      return filho(definicao['innerType'])
    case 'union':
      return (definicao['options'] as z.ZodType[]).flatMap((opcao) => filho(opcao))
    case 'intersection':
      return [...filho(definicao['left']), ...filho(definicao['right'])]
    case 'record':
      return filho(definicao['valueType'], '{}')
    case 'pipe':
      return [...filho(definicao['in']), ...filho(definicao['out'])]
    case 'tuple':
      return (definicao['items'] as z.ZodType[]).flatMap((item) => filho(item, '[]'))
    case 'lazy':
      return filho((definicao['getter'] as () => z.ZodType)())
    default:
      return []
  }
}

/** Os campos proibidos de um contrato, com o motivo. Vazio quando o contrato está limpo. */
function problemasDoContrato(nome: string, esquema: z.ZodType): string[] {
  const permitidas = EXCECOES_NOMINAIS[nome] ?? []
  const proibidas = [...CHAVES_PROIBIDAS, ...CHAVES_DE_CREDENCIAL_DO_REDACT, ...(CONTRATOS_SO_DA_EQUIPE.includes(nome) ? [] : ['email'])]
  return camposDoEsquema(esquema).flatMap((caminho) => {
    const campo = (caminho.split('.').at(-1) ?? caminho).replace(/(\[\]|\{\})+$/, '').toLowerCase()
    if (permitidas.some((permitida) => permitida.toLowerCase() === campo)) return []
    return proibidas.filter((proibida) => campo.includes(proibida)).map((proibida) => `${nome}: ${caminho} (${proibida})`)
  })
}

const esquemasDeResposta: Array<[string, z.ZodType]> = Object.entries(shared as Record<string, unknown>).flatMap(([nome, valor]) =>
  nome.endsWith('ResponseSchema') && valor instanceof z.ZodType ? [[nome, valor] as [string, z.ZodType]] : [],
)

describe('contratos de saída: nenhuma resposta traz credencial, segredo ou identificador externo', () => {
  it('a varredura enxerga os contratos exportados, e os campos deles', () => {
    const nomes = esquemasDeResposta.map(([nome]) => nome)
    expect(nomes).toEqual(
      expect.arrayContaining(['contextResponseSchema', 'systemStatusResponseSchema', 'avisosResponseSchema', 'jobStateResponseSchema', 'jobAcceptedResponseSchema', 'configurarMfaResponseSchema', 'ativarMfaResponseSchema']),
    )
    expect(camposDoEsquema(shared.configurarMfaResponseSchema)).toEqual(['uri', 'segredo'])
    expect(camposDoEsquema(shared.contextResponseSchema)).toEqual(['escolaId', 'usuarioId', 'papel', 'sessaoId', 'anoLetivoId'])
    expect(CHAVES_DE_CREDENCIAL_DO_REDACT).toEqual(['authorization', 'cookie', 'set-cookie'])
  })

  it('nenhum contrato de resposta exportado tem campo proibido', () => {
    expect(esquemasDeResposta.flatMap(([nome, esquema]) => problemasDoContrato(nome, esquema))).toEqual([])
  })

  it('a exceção do segredo vale só no contrato do configurar: o mesmo campo em outro contrato é reprovado', () => {
    expect(problemasDoContrato('configurarMfaResponseSchema', shared.configurarMfaResponseSchema)).toEqual([])
    expect(problemasDoContrato('ativarMfaResponseSchema', shared.configurarMfaResponseSchema)).toEqual(['ativarMfaResponseSchema: segredo (segredo)'])
  })

  it('privacidade: reprova o contrato de fixture com senhaHash, em qualquer profundidade e forma', () => {
    const fixture = z.object({
      usuarioId: z.uuid(),
      senhaHash: z.string(),
      acessos: z.array(z.object({ escola: z.object({ mfaSegredo: z.string().optional() }) })).nullable(),
      externo: z.union([z.object({ sujeitoExterno: z.string() }), z.null()]),
      porEscola: z.record(z.string(), z.object({ refreshToken: z.string() })),
      cabecalhos: z.object({ Cookie: z.string() }),
    })
    expect(problemasDoContrato('fixtureResponseSchema', fixture)).toEqual([
      'fixtureResponseSchema: senhaHash (senha)',
      'fixtureResponseSchema: senhaHash (hash)',
      'fixtureResponseSchema: acessos[].escola.mfaSegredo (segredo)',
      'fixtureResponseSchema: externo.sujeitoExterno (sujeito)',
      'fixtureResponseSchema: porEscola{}.refreshToken (refresh)',
      'fixtureResponseSchema: cabecalhos.Cookie (cookie)',
    ])
  })

  it('F2, RF17: a grade sai sem e-mail: o professor da aula vai só com id e nome, e o calendário não tem pessoa', () => {
    expect(camposDoEsquema(shared.gradeResponseSchema)).toEqual([
      'aulas',
      'aulas[].id',
      'aulas[].turmaId',
      'aulas[].disciplinaId',
      'aulas[].professor',
      'aulas[].professor.usuarioId',
      'aulas[].professor.nome',
      'aulas[].diaSemana',
      'aulas[].inicio',
      'aulas[].fim',
      'aulas[].sala',
    ])
    expect(problemasDoContrato('gradeResponseSchema', shared.gradeResponseSchema)).toEqual([])
    expect(camposDoEsquema(shared.calendarioResponseSchema)).toEqual(['eventos', 'eventos[].id', 'eventos[].tipo', 'eventos[].inicio', 'eventos[].fim', 'eventos[].descricao'])
    // A varredura reprova a grade que passasse a levar o e-mail do professor, em qualquer profundidade.
    const comEmail = z.object({ aulas: z.array(z.object({ professor: z.object({ usuarioId: z.uuid(), nome: z.string(), email: z.email() }) })) })
    expect(problemasDoContrato('gradeResponseSchema', comEmail)).toEqual(['gradeResponseSchema: aulas[].professor.email (email)'])
  })

  it('F2, 12.0: a grade lida pelo professor recusa o e-mail do colega em qualquer aula, e a consulta exige a turma e não aceita a escola', () => {
    const aula = { id: randomUUID(), turmaId: randomUUID(), disciplinaId: null, professor: { usuarioId: randomUUID(), nome: 'Colega' }, diaSemana: 1, inicio: '08:00', fim: '08:50', sala: null }
    expect(shared.gradeResponseSchema.safeParse({ aulas: [aula] }).success).toBe(true)
    expect(shared.gradeResponseSchema.safeParse({ aulas: [aula, { ...aula, professor: { ...aula.professor, email: 'colega@escola.invalid' } }] }).success).toBe(false)
    expect(shared.gradeQuerySchema.safeParse({ turmaId: aula.turmaId }).success).toBe(true)
    expect(shared.gradeQuerySchema.safeParse({}).success).toBe(false)
    expect(shared.gradeQuerySchema.safeParse({ turmaId: aula.turmaId, escolaId: randomUUID() }).success).toBe(false)
  })

  it('F2: a prévia e o gravar das planilhas entram na varredura e saem sem campo proibido', () => {
    const nomes = esquemasDeResposta.map(([nome]) => nome)
    expect(nomes).toEqual(expect.arrayContaining(['previaDaPlanilhaResponseSchema', 'gravarPlanilhaResponseSchema', 'gradeResponseSchema', 'calendarioResponseSchema']))
    expect(camposDoEsquema(shared.gravarPlanilhaResponseSchema)).toEqual(['id'])
  })

  it('F7 2.0: o envio ao Assistente responde a execução e a conversa, e a leitura diz o id dela, sem título nem dono; a varredura os enxerga', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toEqual(expect.arrayContaining(['mensagemAceitaResponseSchema', 'conversaDoAssistenteResponseSchema']))
    expect(camposDoEsquema(shared.mensagemAceitaResponseSchema)).toEqual(['execucaoId', 'conversaId'])
    const daLeitura = camposDoEsquema(shared.conversaDoAssistenteResponseSchema)
    expect(daLeitura).toContain('conversaId')
    // O único título é o do material que o cartão gerou, na linha dele (4.0, Tech Spec §4): o da conversa não sai.
    expect(daLeitura.filter((campo) => /titulo|usuario|escola/iu.test(campo))).toEqual(['mensagens[].titulo'])
  })

  it('F7 12.0: a lista e a leitura por id das conversas saem com as chaves declaradas, sem dono, execução nem consumo, e recusam chave a mais', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toEqual(expect.arrayContaining(['conversasDoAssistenteResponseSchema', 'mensagensDaConversaResponseSchema']))
    const doResumo = ['id', 'titulo', 'atualizadaEm', 'anoLetivo', 'anoLetivo.id', 'anoLetivo.ano', 'somenteLeitura']
    expect(camposDoEsquema(shared.conversasDoAssistenteResponseSchema)).toEqual(['conversas', ...doResumo.map((campo) => `conversas[].${campo}`), 'proximo'])
    const daLeitura = camposDoEsquema(shared.mensagensDaConversaResponseSchema)
    expect(daLeitura.filter((campo) => campo.startsWith('conversa.'))).toEqual(doResumo.map((campo) => `conversa.${campo}`))
    expect(daLeitura.filter((campo) => !campo.includes('.'))).toEqual(['conversa', 'mensagens', 'anterior'])
    expect(daLeitura.filter((campo) => /usuario|execucao|consumo|escola/iu.test(campo))).toEqual([])
    const resumo = { id: randomUUID(), titulo: 'Reagente limitante', atualizadaEm: '2026-05-10T12:00:00.000Z', anoLetivo: { id: randomUUID(), ano: 2026 }, somenteLeitura: false }
    expect(shared.conversasDoAssistenteResponseSchema.safeParse({ conversas: [resumo] }).success).toBe(true)
    expect(shared.conversasDoAssistenteResponseSchema.safeParse({ conversas: [{ ...resumo, usuarioId: randomUUID() }] }).success).toBe(false)
    expect(shared.conversasDoAssistenteResponseSchema.safeParse({ conversas: [{ ...resumo, anoLetivo: { ...resumo.anoLetivo, escolaId: randomUUID() } }] }).success).toBe(false)
    expect(shared.mensagensDaConversaResponseSchema.safeParse({ conversa: resumo, mensagens: [] }).success).toBe(true)
    expect(shared.mensagensDaConversaResponseSchema.safeParse({ conversa: resumo, mensagens: [], execucaoId: randomUUID() }).success).toBe(false)
  })

  it('F7 4.0: a linha do que o cartão gerou sai com o título, a ferramenta e o `artefatoId` anulável, sem execução nem dono, e recusa chave a mais', () => {
    const linha = { id: randomUUID(), criadaEm: '2026-05-10T12:00:00.000Z', autor: 'agente', tipo: 'artefato_gerado', artefatoId: randomUUID(), ferramenta: 'atividade_objetiva', titulo: 'Atividade — mol' }
    const resumo = { id: randomUUID(), titulo: 'Reagente limitante', atualizadaEm: '2026-05-10T12:00:00.000Z', anoLetivo: { id: randomUUID(), ano: 2026 }, somenteLeitura: false }
    const lida = shared.mensagensDaConversaResponseSchema.parse({ conversa: resumo, mensagens: [linha, { ...linha, artefatoId: null }] })
    for (const mensagem of lida.mensagens) expect(Object.keys(mensagem).sort()).toEqual(['artefatoId', 'autor', 'criadaEm', 'ferramenta', 'id', 'tipo', 'titulo'])
    for (const aMais of [{ execucaoId: randomUUID() }, { usuarioId: randomUUID() }, { texto: 'x' }]) {
      expect(shared.mensagensDaConversaResponseSchema.safeParse({ conversa: resumo, mensagens: [{ ...linha, ...aMais }] }).success, JSON.stringify(aMais)).toBe(false)
    }
  })

  it('F7 3.0: o PATCH da conversa responde a conversa com as chaves declaradas, recusa chave a mais, e o corpo dele só aceita o título', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toEqual(expect.arrayContaining(['renomearConversaResponseSchema']))
    expect(camposDoEsquema(shared.renomearConversaResponseSchema)).toEqual(['id', 'titulo', 'atualizadaEm', 'anoLetivo', 'anoLetivo.id', 'anoLetivo.ano', 'somenteLeitura'])
    const resumo = { id: randomUUID(), titulo: 'Reagente limitante', atualizadaEm: '2026-05-10T12:00:00.000Z', anoLetivo: { id: randomUUID(), ano: 2026 }, somenteLeitura: false }
    expect(shared.renomearConversaResponseSchema.safeParse(resumo).success).toBe(true)
    expect(shared.renomearConversaResponseSchema.safeParse({ ...resumo, usuarioId: randomUUID() }).success).toBe(false)
    expect(shared.renomearConversaRequestSchema.safeParse({ titulo: 'novo' }).success).toBe(true)
    expect(shared.renomearConversaRequestSchema.safeParse({ titulo: 'novo', apagadaEm: null }).success).toBe(false)
  })

  it('agentes 3.1: as funções de uma escola, na Operação, trazem o apelido só da Turmma e nada de quem suspendeu pela coordenação, e a varredura as enxerga', () => {
    const nomes = esquemasDeResposta.map(([nome]) => nome)
    expect(nomes).toEqual(expect.arrayContaining(['funcoesDaEscolaNaOperacaoResponseSchema', 'funcoesDaOperacaoResponseSchema']))
    const suspensao = ['suspensaEm', 'motivo', 'suspensaPor']
    expect(camposDoEsquema(shared.funcoesDaEscolaNaOperacaoResponseSchema)).toEqual([
      'funcoes',
      'funcoes[].chave',
      'funcoes[].nome',
      'funcoes[].emTodas',
      ...suspensao.map((campo) => `funcoes[].emTodas.${campo}`),
      // A da escola reusa o esquema da em todas, e a varredura não o repete.
      'funcoes[].naEscola',
      'funcoes[].pelaCoordenacao',
      'funcoes[].pelaCoordenacao.suspensaEm',
      'funcoes[].pelaCoordenacao.motivo',
    ])
    expect(camposDoEsquema(shared.funcoesDaEscolaNaOperacaoResponseSchema).filter((campo) => campo.startsWith('funcoes[].pelaCoordenacao') && /suspensaPor|usuario|autor/iu.test(campo))).toEqual([])
    expect(camposDoEsquema(shared.funcoesDaOperacaoResponseSchema)).toEqual(['funcoes', 'funcoes[].chave', 'funcoes[].nome', 'funcoes[].emTodas', ...suspensao.map((campo) => `funcoes[].emTodas.${campo}`)])
  })

  it('agentes 5.1: a Governança traz a suspensão da Turmma sem o apelido de quem a fez, e a resposta de suspender e retomar da coordenação a traz também; a varredura as enxerga', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toEqual(expect.arrayContaining(['funcoesDaGovernancaResponseSchema', 'funcaoDaGovernancaResponseSchema']))
    const daTurmma = ['suspensaoPelaTurmma', 'suspensaoPelaTurmma[].suspensaEm', 'suspensaoPelaTurmma[].motivo', 'suspensaoPelaTurmma[].emTodas']
    const daCoordenacao = ['suspensao', 'suspensao.suspensaEm', 'suspensao.motivo']
    const doTime = ['chave', 'nome', 'autonomia', 'altoRisco', 'fazSozinha', 'esperaAprovacao', 'suspensa']
    expect(camposDoEsquema(shared.funcaoDaGovernancaResponseSchema)).toEqual([...doTime, ...daCoordenacao, ...daTurmma])
    expect(camposDoEsquema(shared.funcoesDaGovernancaResponseSchema).filter((campo) => campo.includes('suspensaoPelaTurmma'))).toEqual(daTurmma.map((campo) => `agentes[].funcoes[].${campo}`))
    // Nenhuma das duas leva o apelido da Turmma (`suspensaPor`, que só a Operação lê) nem quem suspendeu pela coordenação.
    for (const esquema of [shared.funcaoDaGovernancaResponseSchema, shared.funcoesDaGovernancaResponseSchema]) expect(camposDoEsquema(esquema).filter((campo) => /suspensaPor|suspensa_por|usuario|autor/iu.test(campo))).toEqual([])
    const lida = { ...shared.buildTime(new Set(['adaptacao'] as const)).agentes.flatMap((agente) => agente.funcoes)[2], suspensao: null, suspensaoPelaTurmma: [{ suspensaEm: new Date().toISOString(), motivo: 'incidente', emTodas: true }] }
    expect(shared.funcaoDaGovernancaResponseSchema.safeParse(lida).success).toBe(true)
    expect(shared.funcaoDaGovernancaResponseSchema.safeParse({ ...lida, suspensaoPelaTurmma: [{ ...lida.suspensaoPelaTurmma[0], suspensaPor: 'ana-ops' }] }).success).toBe(false)
    expect(shared.funcaoDaGovernancaResponseSchema.safeParse({ ...lida, suspensaoPelaTurmma: [{ ...lida.suspensaoPelaTurmma[0], motivo: 'a professora errou' }] }).success).toBe(false)
  })

  it('agentes 4.0: as rotas em todas as escolas respondem a função com o apelido só da Turmma, estrita, e o corpo do suspender recusa campo a mais; a varredura enxerga a resposta', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toEqual(expect.arrayContaining(['funcaoDaOperacaoResponseSchema', 'funcoesDaOperacaoResponseSchema']))
    expect(camposDoEsquema(shared.funcaoDaOperacaoResponseSchema)).toEqual(['chave', 'nome', 'emTodas', 'emTodas.suspensaEm', 'emTodas.motivo', 'emTodas.suspensaPor'])
    expect(camposDoEsquema(shared.funcaoDaOperacaoResponseSchema).filter((campo) => /suspensa_por|usuario|autor/iu.test(campo))).toEqual([])
    const lida = { chave: 'adaptacao', nome: 'Adaptação', emTodas: { suspensaEm: new Date().toISOString(), motivo: 'incidente', suspensaPor: 'ana-ops' } }
    expect(shared.funcaoDaOperacaoResponseSchema.safeParse(lida).success).toBe(true)
    expect(shared.funcaoDaOperacaoResponseSchema.safeParse({ ...lida, escolaId: randomUUID() }).success).toBe(false)
    expect(shared.funcaoDaOperacaoResponseSchema.safeParse({ ...lida, emTodas: { ...lida.emTodas, suspensaPorId: randomUUID() } }).success).toBe(false)
    expect(shared.funcaoDaOperacaoResponseSchema.safeParse({ ...lida, emTodas: { ...lida.emTodas, motivo: 'a professora errou' } }).success).toBe(false)
    expect(shared.suspenderPelaTurmmaRequestSchema.safeParse({ motivo: 'incidente' }).success).toBe(true)
    expect(shared.suspenderPelaTurmmaRequestSchema.safeParse({ motivo: 'incidente', escolaId: randomUUID() }).success).toBe(false)
  })

  it('camada-ia 5.0: `GET /v1/operacao/uso` traz o grupo `ia` só com número, e `GET …/escolas/:id/uso-ia` os 12 meses sem pessoa, função, modelo, aviso nem teto', () => {
    const nomes = esquemasDeResposta.map(([nome]) => nome)
    expect(nomes).toEqual(expect.arrayContaining(['usoDoPainelResponseSchema', 'usoDeIaDaEscolaDoPainelResponseSchema']))
    const doUso = camposDoEsquema(shared.usoDoPainelResponseSchema).filter((campo) => campo.startsWith('itens[].ia'))
    const periodo = (prefixo: string) => ['execucoes', 'chamadas', 'tokens', 'custoMicros', 'chamadasPeloProvedorDeReserva'].map((campo) => `${prefixo}.${campo}`)
    expect(doUso).toEqual([
      'itens[].ia',
      'itens[].ia.hoje',
      ...periodo('itens[].ia.hoje'),
      // O mês reusa o esquema de hoje, e a varredura não o repete.
      'itens[].ia.mes',
      'itens[].ia.alunosAtivos',
      'itens[].ia.valorPorAlunoMicros',
      'itens[].ia.origemDoValor',
      'itens[].ia.porcentagem',
      'itens[].ia.situacao',
    ])
    // agentes, 10.0: as paradas no limite são número e o nome da tarefa do catálogo, sem execução nem pessoa.
    const doNoLimite = camposDoEsquema(shared.usoDoPainelResponseSchema).filter((campo) => campo.startsWith('itens[].noLimite'))
    expect(doNoLimite).toEqual(['itens[].noLimite', 'itens[].noLimite.hoje', 'itens[].noLimite.mes', 'itens[].noLimite.porTarefa', 'itens[].noLimite.porTarefa[].tarefa', 'itens[].noLimite.porTarefa[].hoje', 'itens[].noLimite.porTarefa[].mes'])
    // 8.0: a rede e o orçamento da escola, fora do `ia`, são os da lista de escolas: id e nome da rede, e só número no orçamento (nenhuma pessoa).
    const daLinha = camposDoEsquema(shared.usoDoPainelResponseSchema).filter((campo) => campo.startsWith('itens[].rede') || campo.startsWith('itens[].orcamento'))
    expect(daLinha).toEqual([
      'itens[].rede',
      'itens[].rede.id',
      'itens[].rede.nome',
      'itens[].orcamento',
      'itens[].orcamento.proprio',
      'itens[].orcamento.proprio.valorPorAlunoMicros',
      'itens[].orcamento.proprio.tetoDeSegurancaPercentual',
      'itens[].orcamento.vigente',
      'itens[].orcamento.vigente.valorPorAlunoMicros',
      'itens[].orcamento.vigente.origemDoValor',
      'itens[].orcamento.vigente.tetoDeSegurancaPercentual',
      'itens[].orcamento.vigente.origemDoTeto',
    ])
    expect(camposDoEsquema(shared.usoDeIaDoPeriodoDoPainelSchema)).toEqual(['execucoes', 'chamadas', 'tokens', 'custoMicros', 'chamadasPeloProvedorDeReserva'])
    const dosMeses = camposDoEsquema(shared.usoDeIaDaEscolaDoPainelResponseSchema)
    expect(dosMeses).toEqual([
      'meses',
      'meses[].execucoes',
      'meses[].chamadas',
      'meses[].tokens',
      'meses[].custoMicros',
      'meses[].chamadasPeloProvedorDeReserva',
      'meses[].mes',
      'meses[].alunosAtivos',
      'meses[].valorPorAlunoMicros',
      'meses[].origemDoValor',
      'meses[].porcentagem',
      'meses[].situacao',
    ])
    for (const proibido of ['alunoId', 'usuarioId', 'nome', 'funcao', 'modelo', 'provedorId', 'aviso', 'teto', 'entrada', 'saida']) {
      expect([...doUso, ...dosMeses].filter((campo) => campo.toLowerCase().includes(proibido.toLowerCase())), proibido).toEqual([])
    }
    expect(problemasDoContrato('usoDoPainelResponseSchema', shared.usoDoPainelResponseSchema)).toEqual([])
    expect(problemasDoContrato('usoDeIaDaEscolaDoPainelResponseSchema', shared.usoDeIaDaEscolaDoPainelResponseSchema)).toEqual([])
  })

  it('ingestao-do-material 4.0: `GET /v1/materiais/:id` entra na varredura com os capítulos, e só com o que o painel mostra: nem o texto das páginas, nem hash, nem quem enviou', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toContain('materialComCapitulosResponseSchema')
    const campos = camposDoEsquema(shared.materialComCapitulosResponseSchema)
    expect(campos.filter((campo) => campo.startsWith('capitulos'))).toEqual(['capitulos', 'capitulos[].ordem', 'capitulos[].numero', 'capitulos[].titulo', 'capitulos[].paginaInicial', 'capitulos[].paginaFinal'])
    for (const proibido of ['sha256', 'enviadoPor', 'texto']) expect(campos).not.toContain(proibido)
    expect(problemasDoContrato('materialComCapitulosResponseSchema', shared.materialComCapitulosResponseSchema)).toEqual([])
    // O capítulo é estrito: campo a mais é recusado, e o título passa do teto da coluna não.
    const capitulo = { ordem: 1, numero: 1, titulo: 'Capítulo 1', paginaInicial: 1, paginaFinal: 2 }
    expect(shared.capituloDoMaterialSchema.safeParse(capitulo).success).toBe(true)
    expect(shared.capituloDoMaterialSchema.safeParse({ ...capitulo, texto: 'a página inteira' }).success).toBe(false)
    expect(shared.capituloDoMaterialSchema.safeParse({ ...capitulo, titulo: 'a'.repeat(shared.TAMANHO_MAXIMO_DO_TITULO_DO_CAPITULO + 1) }).success).toBe(false)
  })

  it('classificacao-bncc 7.0: as seções do `GET /v1/materiais/:id` e a lista de habilidades entram na varredura, e saem sem `corrigidaPor`, sem `execucaoId` e sem `falhasSeguidas`', () => {
    const nomes = esquemasDeResposta.map(([nome]) => nome)
    expect(nomes).toEqual(expect.arrayContaining(['materialComCapitulosResponseSchema', 'secaoDoMaterialResponseSchema', 'reclassificarResponseSchema', 'habilidadesBnccResponseSchema']))
    const campos = camposDoEsquema(shared.materialComCapitulosResponseSchema)
    expect(campos.filter((campo) => campo.startsWith('secoes'))).toEqual([
      'secoes',
      'secoes[].id',
      'secoes[].ordem',
      'secoes[].paginaInicial',
      'secoes[].paginaFinal',
      'secoes[].capitulo',
      'secoes[].capitulo.numero',
      'secoes[].capitulo.titulo',
      'secoes[].situacao',
      'secoes[].habilidades',
      'secoes[].habilidades[].codigo',
      'secoes[].habilidades[].descricao',
      'secoes[].habilidades[].origem',
      'secoes[].corrigida',
    ])
    expect(campos).toContain('classificacaoSuspensa')
    for (const proibido of ['corrigidaPor', 'corrigidaEm', 'execucaoId', 'falhasSeguidas', 'classificadaEm']) expect(campos.filter((campo) => campo.includes(proibido))).toEqual([])
    for (const nome of ['materialComCapitulosResponseSchema', 'secaoDoMaterialResponseSchema', 'reclassificarResponseSchema', 'habilidadesBnccResponseSchema'] as const) expect(problemasDoContrato(nome, shared[nome])).toEqual([])
    // A seção é estrita: quem corrigiu e a execução não passam, nem por engano.
    const secao = { id: '0196c0a8-7b2c-7000-8000-000000000001', ordem: 1, paginaInicial: 1, paginaFinal: 2, capitulo: null, situacao: 'classificada', habilidades: [], corrigida: true }
    expect(shared.secaoDoMaterialResponseSchema.safeParse(secao).success).toBe(true)
    expect(shared.secaoDoMaterialResponseSchema.safeParse({ ...secao, corrigidaPor: secao.id }).success).toBe(false)
    expect(shared.secaoDoMaterialResponseSchema.safeParse({ ...secao, execucaoId: secao.id }).success).toBe(false)
  })

  it('ingestao-do-material 10.0: `GET /v1/artefatos/:id` traz as `fontes` só com materialId, título, edição e substituído: nem hash, nem chave do objeto, nem quem enviou, nem licenciante', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toContain('artefatoResponseSchema')
    const campos = camposDoEsquema(shared.artefatoResponseSchema)
    expect(campos.filter((campo) => campo.startsWith('fontes'))).toEqual(['fontes', 'fontes[].materialId', 'fontes[].titulo', 'fontes[].edicao', 'fontes[].substituido'])
    for (const proibido of ['sha256', 'chave', 'enviadoPor', 'licenciante', 'licencaId', 'licenca', 'titularidade']) expect(campos.filter((campo) => campo.startsWith('fontes'))).not.toContain(`fontes[].${proibido}`)
    expect(problemasDoContrato('artefatoResponseSchema', shared.artefatoResponseSchema)).toEqual([])
    // A seção de cada questão (classificacao-bncc, 11.0): o capítulo, as páginas e as habilidades com a origem; nunca quem corrigiu nem a execução.
    expect(campos.filter((campo) => campo.startsWith('secoesDasQuestoes'))).toEqual([
      'secoesDasQuestoes',
      'secoesDasQuestoes[].capitulo',
      'secoesDasQuestoes[].capitulo.numero',
      'secoesDasQuestoes[].capitulo.titulo',
      'secoesDasQuestoes[].paginaInicial',
      'secoesDasQuestoes[].paginaFinal',
      'secoesDasQuestoes[].habilidades',
      'secoesDasQuestoes[].habilidades[].codigo',
      'secoesDasQuestoes[].habilidades[].origem',
    ])
    for (const proibido of ['corrigidaPor', 'corrigida_por', 'execucaoId', 'execucao_id']) expect(campos.filter((campo) => campo.includes(proibido)), proibido).toEqual([])
    // A fonte é estrita: campo a mais (o licenciante, o hash) é recusado.
    const fonte = { materialId: randomUUID(), titulo: 'Química 2', edicao: '2025', substituido: false }
    expect(shared.fonteDoArtefatoSchema.safeParse(fonte).success).toBe(true)
    expect(shared.fonteDoArtefatoSchema.safeParse({ ...fonte, licenciante: 'Editora' }).success).toBe(false)
    expect(shared.fonteDoArtefatoSchema.safeParse({ ...fonte, sha256: 'abc' }).success).toBe(false)
  })

  it('reengenharia-continuacao 9.0: `GET /v1/tutor/uso` entra na varredura e traz, por aluno, só os campos declarados: a contagem das perguntas sem resposta, e nunca o texto delas, o código do erro nem a execução', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toContain('usoDoTutorResponseSchema')
    const campos = camposDoEsquema(shared.usoDoTutorResponseSchema)
    expect(campos.filter((campo) => campo.startsWith('alunos'))).toEqual([
      'alunos',
      'alunos[].aluno',
      'alunos[].aluno.id',
      'alunos[].aluno.nome',
      'alunos[].trocasHoje',
      'alunos[].semRespostaHoje',
      'alunos[].ultimaTrocaEm',
      'alunos[].ultimaReferencia',
      'alunos[].ultimaReferencia.atividadeAplicadaId',
      'alunos[].ultimaReferencia.questao',
      'alunos[].ultimaReferencia.materialId',
      'alunos[].ultimaReferencia.pagina',
    ])
    expect(campos.filter((campo) => /texto|pergunta|mensagem|erro|codigo|execucao/i.test(campo))).toEqual([])
    expect(problemasDoContrato('usoDoTutorResponseSchema', shared.usoDoTutorResponseSchema)).toEqual([])
    // O aluno é estrito: o campo a mais (o texto da pergunta cortada, o código) é recusado.
    const aluno = { aluno: { id: randomUUID(), nome: 'Aluno Sintético' }, trocasHoje: 1, semRespostaHoje: 2, ultimaTrocaEm: new Date().toISOString(), ultimaReferencia: { atividadeAplicadaId: null, questao: null, materialId: null, pagina: null } }
    expect(shared.usoDoAlunoSchema.safeParse(aluno).success).toBe(true)
    expect(shared.usoDoAlunoSchema.safeParse({ ...aluno, ultimaSemResposta: 'não entendi a questão 3' }).success).toBe(false)
    expect(shared.usoDoAlunoSchema.safeParse({ ...aluno, erro: 'IA_INDISPONIVEL' }).success).toBe(false)
  })

  it('avaliacao-e-correcao 5.0: `GET …/acompanhamento` entra na varredura e traz, por aluno, só o id, o nome, a situação e o `limiteEm`: nunca saída da aba, tempo adicional, percentual nem quem deu a extensão (D70, D88)', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toContain('acompanhamentoResponseSchema')
    const campos = camposDoEsquema(shared.acompanhamentoResponseSchema)
    expect(campos).toEqual(['atividadeAplicadaId', 'agora', 'alunos', 'alunos[].alunoId', 'alunos[].nome', 'alunos[].situacao', 'alunos[].limiteEm'])
    expect(campos.filter((campo) => /saida|tempoAdicional|percentual|concedid|adicional/i.test(campo))).toEqual([])
    expect(problemasDoContrato('acompanhamentoResponseSchema', shared.acompanhamentoResponseSchema)).toEqual([])
    // O aluno é estrito: a contagem de saídas, posta no acompanhamento, é recusada.
    const aluno = { alunoId: randomUUID(), nome: 'Aluno Sintético', situacao: 'fazendo', limiteEm: new Date().toISOString() }
    expect(shared.acompanhamentoDoAlunoSchema.safeParse(aluno).success).toBe(true)
    expect(shared.acompanhamentoDoAlunoSchema.safeParse({ ...aluno, saidas: 2 }).success).toBe(false)
    expect(shared.acompanhamentoDoAlunoSchema.safeParse({ ...aluno, saidasDaAba: 2 }).success).toBe(false)
  })

  it('avaliacao-e-correcao 8.0: só a `correcao` do professor (o lote e a abertura do destaque) traz `saidasDaAba`, e opcional; nenhum outro contrato, do aluno, da coordenação nem da rede, tem campo de saída da aba (D70, D88)', () => {
    const comSaida = esquemasDeResposta.filter(([, esquema]) => camposDoEsquema(esquema).some((campo) => /saidas?(daaba)?$/i.test(campo))).map(([nome]) => nome)
    expect(comSaida.sort()).toEqual(['correcaoDoLoteResponseSchema', 'destaqueAbertoResponseSchema'])
    // No lote, a contagem é por aluno (`destaques[]` e `outras[]`); no registro da validação, só a marca de que a coluna foi mostrada, sem número.
    expect(camposDoEsquema(shared.correcaoDoLoteResponseSchema).filter((campo) => /saida/i.test(campo)).sort()).toEqual(['destaques[].saidasDaAba', 'outras[].saidasDaAba', 'validacao.apresentado.saidaDaAbaMostrada'])
    expect(shared.loteApresentadoSchema.shape.saidaDaAbaMostrada.safeParse(true).success).toBe(true)
    expect(shared.loteApresentadoSchema.shape.saidaDaAbaMostrada.safeParse(3).success).toBe(false)
    // É opcional: a atividade sem prova nem tem o campo.
    const aluno = { alunoId: randomUUID(), nome: 'Aluno Sintético', acertos: 1, total: 2, emBranco: 0 }
    expect(shared.correcaoDoAlunoSchema.safeParse(aluno).success).toBe(true)
    expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno, saidasDaAba: 3 }).success).toBe(true)
    // A saída é contagem inteira, nunca um horário nem uma lista de instantes.
    expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno, saidasDaAba: -1 }).success).toBe(false)
    expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno, saidasDaAba: '3' }).success).toBe(false)
    expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno, saidas: [new Date().toISOString()] }).success).toBe(false)
  })

  it('avaliacao-e-correcao 3.0: o que o aluno lê da prova (`comecar`, `prova`, `tempo`, `minhas-atividades`) leva só o `limiteEm` dele, e nunca a saída da aba, o tempo adicional nem o percentual', () => {
    const doAluno = {
      provaOnlineResponseSchema: shared.provaOnlineResponseSchema,
      provaAntesDeComecarResponseSchema: shared.provaAntesDeComecarResponseSchema,
      provaEmAndamentoResponseSchema: shared.provaEmAndamentoResponseSchema,
      tempoResponseSchema: shared.tempoResponseSchema,
      minhasAtividadesResponseSchema: shared.minhasAtividadesResponseSchema,
    }
    for (const [nome, esquema] of Object.entries(doAluno)) {
      const campos = camposDoEsquema(esquema)
      for (const proibido of ['saida', 'saidas', 'tempoAdicional', 'adicional', 'percentual', 'extensao', 'concedidoPor', 'concedida']) {
        // A exceção é uma só, e antiga: `adaptacao.tempoExtraPercentual` é o da **versão adaptada**, que vale para a turma inteira que a recebeu (MVP, A2), e não o de um aluno (D35).
        expect(campos.filter((campo) => campo !== 'adaptacao.tempoExtraPercentual' && campo.toLowerCase().includes(proibido.toLowerCase())), `${nome}: ${proibido}`).toEqual([])
      }
    }
    expect(camposDoEsquema(shared.tempoResponseSchema).sort()).toEqual(['agora', 'envio', 'limiteEm'])
    // O contrato é estrito: o campo a mais (o percentual do aluno) é recusado, e não repassado.
    const tempo = { limiteEm: new Date().toISOString(), agora: new Date().toISOString(), envio: null }
    expect(shared.tempoResponseSchema.safeParse(tempo).success).toBe(true)
    expect(shared.tempoResponseSchema.safeParse({ ...tempo, percentual: 50 }).success).toBe(false)
  })

  it('prova-no-papel 3.0: `GET …/papel/folhas` e a reimpressão entram na varredura e não trazem versão, ordem, gabarito nem explicação, em nenhum fundo; a lista leva o nome e o código da folha, e nada a mais (D83)', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toEqual(expect.arrayContaining(['folhasResponseSchema', 'reimpressaoResponseSchema']))
    expect(camposDoEsquema(shared.folhasResponseSchema)).toEqual([
      'questoes',
      'alunos',
      'alunos[].alunoId',
      'alunos[].nome',
      'alunos[].codigo',
      'alunos[].situacao',
      // Assistente-e-papel-na-discursiva, 1.0: quantas discursivas do aluno já têm o lançamento. Duas contagens, sem nível, devolutiva nem texto.
      'alunos[].discursivas',
      'alunos[].discursivas.lancadas',
      'alunos[].discursivas.total',
      'contagens',
      'contagens.alunos',
      'contagens.lidas',
      'contagens.manuais',
      'contagens.faltam',
      'contagens.semFolha',
    ])
    expect(camposDoEsquema(shared.reimpressaoResponseSchema)).toEqual(['codigo'])
    for (const esquema of [shared.folhasResponseSchema, shared.reimpressaoResponseSchema]) {
      expect(camposDoEsquema(esquema).filter((campo) => /versa?o|versoes|ordem|gabarito|explica/i.test(campo))).toEqual([])
    }
    expect(problemasDoContrato('folhasResponseSchema', shared.folhasResponseSchema)).toEqual([])
    // O contrato é estrito: a versão posta no item da lista, ou na reimpressão, é recusada.
    const item = { alunoId: randomUUID(), nome: 'Aluno Sintético', codigo: '0123456789AB', situacao: 'lida' }
    expect(shared.folhaNaListaSchema.safeParse(item).success).toBe(true)
    expect(shared.folhaNaListaSchema.safeParse({ ...item, versao: 2 }).success).toBe(false)
    expect(shared.reimpressaoResponseSchema.safeParse({ codigo: '0123456789AB', versao: 2 }).success).toBe(false)
  })

  it('assistente-e-papel-na-discursiva 7.0: o lançamento do papel leva o nome do aluno, a questão do professor e a correção, e nenhum texto de aluno, `ref`, semente, matrícula, nota nem total', () => {
    expect(camposDoEsquema(shared.discursivasDoAlunoNoPapelResponseSchema).filter((campo) => !campo.startsWith('discursivas[].questao'))).toEqual([
      'aluno',
      'aluno.id',
      'aluno.nome',
      'discursivas',
      'discursivas[].numero',
      'discursivas[].correcao',
      'discursivas[].correcao.niveis',
      'discursivas[].correcao.devolutiva',
      'discursivas[].correcao.aprovada',
      'discursivas[].correcao.versao',
    ])
    expect(camposDoEsquema(shared.correcaoDaDiscursivaNoPapelSchema)).toEqual(['niveis', 'devolutiva', 'aprovada', 'versao'])
    for (const [nome, esquema] of [['discursivasDoAlunoNoPapelResponseSchema', shared.discursivasDoAlunoNoPapelResponseSchema], ['correcaoDaDiscursivaNoPapelSchema', shared.correcaoDaDiscursivaNoPapelSchema]] as const) {
      expect(problemasDoContrato(nome, esquema)).toEqual([])
      expect(camposDoEsquema(esquema).filter((campo) => /(^|\.)(texto|ref|semente|matricula|nota|total|corrigidaPor)$/i.test(campo))).toEqual([])
    }
  })

  it('prova-no-papel 5.0: a leitura devolve só o `alunoId`, e o `409` leva as marcas na posição do caderno, sem versão, ordem, gabarito, explicação, origem nem numeração original (D83)', () => {
    expect(esquemasDeResposta.map(([nome]) => nome)).toEqual(expect.arrayContaining(['leituraResponseSchema', 'leituraDiferenteResponseSchema']))
    expect(camposDoEsquema(shared.leituraResponseSchema)).toEqual(['alunoId'])
    expect(camposDoEsquema(shared.leituraDiferenteResponseSchema)).toEqual(['erro', 'erro.codigo', 'erro.mensagem', 'erro.requisicaoId', 'erro.marcas', 'erro.marcas[].posicao', 'erro.marcas[].marca'])
    for (const esquema of [shared.leituraResponseSchema, shared.leituraDiferenteResponseSchema]) {
      expect(camposDoEsquema(esquema).filter((campo) => /versa?o|versoes|ordem|gabarito|explica|origem|questao|alternativa|conferida|registrada/i.test(campo))).toEqual([])
    }
    expect(problemasDoContrato('leituraResponseSchema', shared.leituraResponseSchema)).toEqual([])
    expect(problemasDoContrato('leituraDiferenteResponseSchema', shared.leituraDiferenteResponseSchema)).toEqual([])
    // O contrato é estrito: a versão ou a origem posta na resposta é recusada, e não repassada.
    expect(shared.leituraResponseSchema.safeParse({ alunoId: randomUUID() }).success).toBe(true)
    expect(shared.leituraResponseSchema.safeParse({ alunoId: randomUUID(), versao: 2 }).success).toBe(false)
    expect(shared.marcaGravadaSchema.safeParse({ posicao: 1, marca: 'A' }).success).toBe(true)
    expect(shared.marcaGravadaSchema.safeParse({ posicao: 1, marca: 'A', origem: 'leitura' }).success).toBe(false)
    expect(shared.marcaGravadaSchema.safeParse({ posicao: 1, marca: 'A', conferida: true }).success).toBe(false)
  })

  it('prova-no-papel 6.0: o lançamento à mão responde `204` sem corpo, o corpo que ele recebe só tem as marcas (posição e letra) e `substituir`, e o `409` é o da leitura (D83)', () => {
    // Nenhum contrato de resposta para o lançamento nem para o desfazer: o `204` não tem corpo, e o `409` é o `leituraDiferenteResponseSchema` já varrido.
    expect(esquemasDeResposta.map(([nome]) => nome).filter((nome) => /lancar|desfazer/i.test(nome))).toEqual([])
    expect(camposDoEsquema(shared.lancarRespostasRequestSchema)).toEqual(['marcas', 'marcas[].posicao', 'marcas[].marca', 'substituir'])
    // O autor, a origem, a conferência e a versão não entram pelo corpo: o contrato é estrito.
    const marca = { posicao: 1, marca: 'A' }
    expect(shared.lancarRespostasRequestSchema.safeParse({ marcas: [marca] }).success).toBe(true)
    for (const intruso of [{ registradaPor: randomUUID() }, { origem: 'leitura' }, { versao: 2 }]) expect(shared.lancarRespostasRequestSchema.safeParse({ marcas: [marca], ...intruso }).success).toBe(false)
    expect(shared.lancarRespostasRequestSchema.safeParse({ marcas: [{ ...marca, conferida: true }] }).success).toBe(false)
  })

  it('prova-no-papel 7.0: a origem de cada resposta é só do professor (`correcao` e destaque) e do registro da validação, em contagens sem id; a anulada vem como `anulada: true`, e nenhuma saída traz versão, ordem, explicação nem autor (D56, D83)', () => {
    const comOrigem = esquemasDeResposta.filter(([, esquema]) => camposDoEsquema(esquema).some((campo) => /origemDasRespostas|origem\.conferidas/.test(campo))).map(([nome]) => nome)
    // O lote aprovado devolve o registro da validação com as três contagens; a origem por aluno só vem na leitura do lote e na abertura do destaque.
    expect(comOrigem.sort()).toEqual(['correcaoDoLoteResponseSchema', 'destaqueAbertoResponseSchema', 'loteAprovadoResponseSchema'])
    // `outras[]` usa o mesmo esquema de `destaques[]`, e a varredura não repete esquema já visto: os campos da origem aparecem uma vez, sob `destaques[]`, e `outras[].origem` só como campo.
    expect(camposDoEsquema(shared.correcaoDoLoteResponseSchema).filter((campo) => /origem/i.test(campo)).sort()).toEqual([
      'destaques[].origem',
      'destaques[].origem.conferidas',
      'destaques[].origem.leitura',
      'destaques[].origem.manual',
      'outras[].origem',
      'validacao.apresentado.origemDasRespostas',
      'validacao.apresentado.origemDasRespostas.conferidas',
      'validacao.apresentado.origemDasRespostas.lidas',
      'validacao.apresentado.origemDasRespostas.manuais',
    ])
    // Nenhum contrato da correção traz versão, ordem, explicação nem quem registrou; o `gabarito` é o da questão, nunca o do aluno.
    for (const esquema of [shared.correcaoDoLoteResponseSchema, shared.destaqueAbertoResponseSchema]) {
      expect(camposDoEsquema(esquema).filter((campo) => /versa?o|versoes|ordem|explica|registrada|autor/i.test(campo))).toEqual([])
    }
    expect(camposDoEsquema(shared.correcaoDoLoteResponseSchema).filter((campo) => /gabarito/i.test(campo))).toEqual(['resumo.porQuestao[].gabarito', 'gabaritoDesatualizado'])
    // O contrato é estrito: a origem só tem os três campos, a contagem só tem os três números, e a lista de conferidas é de questões.
    const origem = { leitura: true, conferidas: [1, 3], manual: false }
    const aluno = { alunoId: randomUUID(), nome: 'Aluno Sintético', acertos: 1, total: 2, emBranco: 0 }
    expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno, origem }).success).toBe(true)
    expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno }).success).toBe(true)
    for (const intruso of [{ registradaPor: randomUUID() }, { versao: 2 }, { posicoes: [1] }]) expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno, origem: { ...origem, ...intruso } }).success).toBe(false)
    expect(shared.correcaoDoAlunoSchema.safeParse({ ...aluno, origem: { ...origem, conferidas: [0] } }).success).toBe(false)
    expect(shared.loteApresentadoSchema.shape.origemDasRespostas.safeParse({ lidas: 3, conferidas: 2, manuais: 1 }).success).toBe(true)
    expect(shared.loteApresentadoSchema.shape.origemDasRespostas.safeParse({ lidas: 3, conferidas: 2, manuais: 1, alunos: [randomUUID()] }).success).toBe(false)
    expect(shared.loteApresentadoSchema.shape.origemDasRespostas.safeParse({ lidas: 3, conferidas: 2 }).success).toBe(false)
    // A questão anulada só diz `anulada: true`: sem alternativa, e nunca `false`.
    const questao = { questao: 1, alternativa: null, gabarito: 0, correta: false }
    expect(shared.corrigidaResponseSchema.safeParse({ ...questao, anulada: true }).success).toBe(true)
    expect(shared.corrigidaResponseSchema.safeParse({ ...questao, anulada: false }).success).toBe(false)
  })

  it('prova-no-papel 10.0: o que o aluno lê do papel (`prova` e `meu-diagnostico`) leva `modo`, `janela` e a `anulada`, e nenhuma versão, origem nem folha; a `anulada` só existe como `true` (D83)', () => {
    const doAluno = { provaOnlineResponseSchema: shared.provaOnlineResponseSchema, provaAntesDeComecarResponseSchema: shared.provaAntesDeComecarResponseSchema, provaEmAndamentoResponseSchema: shared.provaEmAndamentoResponseSchema, meuDiagnosticoResponseSchema: shared.meuDiagnosticoResponseSchema }
    for (const [nome, esquema] of Object.entries(doAluno)) {
      // `ordemDasAlternativas` é o índice original de cada alternativa na prova que o aluno vê, e já existia: só `versao`, a origem e a folha estão proibidas.
      expect(camposDoEsquema(esquema).filter((campo) => /versa?o|versoes|origem|registrada|folha|conferida/i.test(campo)), nome).toEqual([])
    }
    expect(camposDoEsquema(shared.provaAntesDeComecarResponseSchema)).toContain('modo')
    expect(camposDoEsquema(shared.provaEmAndamentoResponseSchema)).toEqual(expect.arrayContaining(['modo', 'janela']))
    expect(camposDoEsquema(shared.meuDiagnosticoResponseSchema)).toContain('questoes[].anulada')
    // O modo é um dos dois conhecidos, e a janela, as duas pontas juntas ou nada: o contrato é estrito.
    const tempo = { limiteEm: null, agora: new Date().toISOString(), envio: 'papel' }
    const prova = {
      comecou: true,
      atividadeAplicadaId: randomUUID(),
      titulo: 'Prova sintética',
      avaliativa: true,
      estado: 'encerrada',
      adaptacao: null,
      questoes: [{ numero: 1, enunciado: 'Enunciado', alternativas: ['a', 'b', 'c', 'd'], ordemDasAlternativas: [0, 1, 2, 3] }],
      respostas: [],
      enviadaEm: null,
      modo: 'papel_foto',
      janela: { abreEm: new Date().toISOString(), fechaEm: new Date(Date.now() + 60_000).toISOString() },
      tempo,
    }
    expect(shared.provaOnlineResponseSchema.safeParse(prova).success).toBe(true)
    expect(shared.provaOnlineResponseSchema.safeParse({ ...prova, modo: 'foto' }).success).toBe(false)
    expect(shared.provaOnlineResponseSchema.safeParse({ ...prova, versao: 2 }).success).toBe(false)
    const { modo: _modo, ...semModo } = prova
    expect(shared.provaOnlineResponseSchema.safeParse(semModo).success).toBe(false)
    const questao = { numero: 1, alternativa: null, gabarito: 0, correta: false, explicacao: 'Explicação', citacao: { materialId: randomUUID(), pagina: 1, trecho: 'Trecho sintético' } }
    expect(shared.questaoDoDiagnosticoSchema.safeParse({ ...questao, anulada: true }).success).toBe(true)
    expect(shared.questaoDoDiagnosticoSchema.safeParse({ ...questao, anulada: false }).success).toBe(false)
    expect(shared.questaoDoDiagnosticoSchema.safeParse({ ...questao, origem: 'leitura' }).success).toBe(false)
  })

  it('discursiva-e-redacao 8.0: o que o aluno lê das discursivas (`meu-diagnostico`) e o que a professora lê ao aprovar não têm total, soma, média, percentual, nota nem conceito (D46, D55)', () => {
    const proibido = /total|soma|media|percent|nota|conceito|pontu|acert/i
    expect(camposDoEsquema(shared.meuDiagnosticoResponseSchema).filter((campo) => campo.startsWith('discursivas[]') && proibido.test(campo))).toEqual([])
    expect(camposDoEsquema(shared.meuDiagnosticoResponseSchema)).toEqual(expect.arrayContaining(['discursivas[].texto', 'discursivas[].correcao.niveis', 'discursivas[].correcao.devolutiva', 'discursivas[].correcao.corrigidaPor.nome']))
    expect(camposDoEsquema(shared.correcaoDoLoteResponseSchema).filter((campo) => campo.startsWith('discursivas') && proibido.test(campo))).toEqual([])
    // O registro da validação guarda a contagem e o id de quem corrigiu: nenhum nível, devolutiva, texto, aluno nem nome.
    const apresentado = camposDoEsquema(shared.loteApresentadoSchema).filter((campo) => campo.startsWith('discursivas'))
    expect(apresentado).toEqual(['discursivas', 'discursivas.corrigidas', 'discursivas.emBranco', 'discursivas.cega', 'discursivas.corrigidasPor'])
    // O contrato é estrito: a discursiva do aluno com campo a mais, ou um total, é recusada.
    const discursiva = {
      numero: 4,
      formato: 'discursiva',
      enunciado: 'Enunciado sintético',
      rubrica: { criterios: [{ nome: 'Argumentação', niveis: [{ nome: '0', descricao: 'Nada.' }, { nome: '1', descricao: 'Algo.' }] }] },
      texto: 'Texto sintético',
      emBranco: false,
      correcao: { niveis: [1], devolutiva: 'Devolutiva sintética', corrigidaPor: { nome: 'Professora Sintética' } },
    }
    expect(shared.discursivaDoDiagnosticoSchema.safeParse(discursiva).success).toBe(true)
    expect(shared.discursivaDoDiagnosticoSchema.safeParse({ ...discursiva, total: 1 }).success).toBe(false)
    expect(shared.discursivaDoDiagnosticoSchema.safeParse({ ...discursiva, correcao: { ...discursiva.correcao, soma: 1 } }).success).toBe(false)
    expect(shared.loteApresentadoSchema.shape.discursivas.safeParse({ corrigidas: 1, emBranco: 0, cega: true, corrigidasPor: [randomUUID()] }).success).toBe(true)
    expect(shared.loteApresentadoSchema.shape.discursivas.safeParse({ corrigidas: 1, emBranco: 0, cega: true, corrigidasPor: [{ id: randomUUID(), nome: 'Nome' }] }).success).toBe(false)
  })

  it('e-mail é recusado em contrato que pode chegar ao aluno, e só passa em contrato declarado da equipe', () => {
    const comEmail = z.object({ itens: z.array(z.object({ usuarioId: z.uuid(), email: z.email() })) })
    expect(problemasDoContrato('alunosDaTurmaResponseSchema', comEmail)).toEqual(['alunosDaTurmaResponseSchema: itens[].email (email)'])
    expect(CONTRATOS_SO_DA_EQUIPE).toEqual([])
    expect(EXCECOES_NOMINAIS).toEqual({ configurarMfaResponseSchema: ['segredo'], configurarSegundoFatorDeOperadorResponseSchema: ['segredo'], senhaProvisoriaResponseSchema: ['senha'] })
  })
})
