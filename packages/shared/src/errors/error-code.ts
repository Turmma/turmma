import type { MarcaGravada } from '../atividade/prova-no-papel.js'

/**
 * Código tipado de toda resposta de erro da API. O frontend decide o que mostrar pelo código,
 * nunca lendo a mensagem (regra 00, item 9).
 */
export const ErrorCode = {
  ERRO_INTERNO: 'ERRO_INTERNO',
  ENTRADA_INVALIDA: 'ENTRADA_INVALIDA',
  NAO_AUTENTICADO: 'NAO_AUTENTICADO',
  NAO_ENCONTRADO: 'NAO_ENCONTRADO',
  CONFLITO: 'CONFLITO',
  TEMPO_ESGOTADO: 'TEMPO_ESGOTADO',
  INDISPONIVEL_TENTE_DE_NOVO: 'INDISPONIVEL_TENTE_DE_NOVO',
  LIMITE_EXCEDIDO: 'LIMITE_EXCEDIDO',
  /** Senha errada repetida segurou a conta por um tempo (429 com `Retry-After`): por conta, nunca por IP. */
  CONTA_SEGURADA: 'CONTA_SEGURADA',
  /**
   * O cookie de renovação acabou de ser trocado por outra aba ou requisição (409): a sessão continua, e a web espera
   * a renovação em andamento e tenta uma vez com o cookie atual.
   */
  JA_RENOVADO: 'JA_RENOVADO',
  /**
   * A conta Google ou Microsoft não entra nesta escola (13.0): não é de um domínio ou tenant que ela liberou, ou não
   * está ligada a ninguém dela. Uma resposta só para todos os casos. Chega à web como `?falha=conta_externa_nao_ligada`.
   */
  CONTA_EXTERNA_NAO_LIGADA: 'CONTA_EXTERNA_NAO_LIGADA',
  /**
   * Área da operação (A0): o acesso de 10 min do operador venceu, e a sessão dele continua viva (401). A web renova e
   * repete, sem mandar a pessoa entrar de novo.
   */
  ACESSO_VENCIDO: 'ACESSO_VENCIDO',
  /**
   * Área da operação (A0): a sessão do operador terminou — 30 min sem uso, 8 h, saída ou operador desativado (401). A
   * web leva à entrada dizendo que a sessão terminou, sem confundir com "não encontrado".
   */
  SESSAO_ENCERRADA: 'SESSAO_ENCERRADA',
  /**
   * A reivindicação do nome pela página pública da sala não foi aceita (A1, tarefa 6.0; 409): nome inexistente, de outra
   * turma ou escola, de ano encerrado, já tomado, ou com a matrícula que não é a dele. Uma resposta só para todos, que
   * não diz qual dos dois errou, o nome ou a matrícula (RF10; regra 10, item 6), e nada é gravado.
   */
  REIVINDICACAO_RECUSADA: 'REIVINDICACAO_RECUSADA',
  /**
   * O material não entra (MVP, D5, D75; 422): a licença declarada não permite o uso, ou a coordenação não marcou a
   * declaração. A recusa acontece antes de abrir o arquivo, não grava `material` e fica na auditoria (`material.recusado`).
   */
  MATERIAL_SEM_LICENCA: 'MATERIAL_SEM_LICENCA',
  /**
   * A licença registrada do material de terceiro não está vigente hoje (ingestao-do-material, 7.0; RF16 e RF17; 422): venceu ou ainda não começou. Sai **antes de abrir o arquivo**, e de novo na
   * transação do envio, que lê a licença `for share` (um `PATCH` que encurta a vigência não passa por um envio em curso). Fica na auditoria (`material.recusado`) e não grava `material`.
   */
  LICENCA_VENCIDA: 'LICENCA_VENCIDA',
  /**
   * O material que o artefato cita foi substituído por uma edição nova, ou a edição antiga já saiu (ingestao-do-material; RF11; 422): a adaptação não herda a citação da edição anterior, e a professora gera a atividade de novo para adaptá-la.
   * Sai antes do `202` e de novo na entrada da execução, antes de o texto do material ir ao modelo.
   */
  EDICAO_SUBSTITUIDA: 'EDICAO_SUBSTITUIDA',
  /**
   * Já há uma edição deste material sendo lida (ingestao-do-material, 8.0; RF10; 409): o alvo ainda está `processando`, ou outra edição sobre ele está. A coordenação espera a leitura terminar;
   * o alvo `processando` é recusado **antes de ler o arquivo**, e a outra edição em andamento, de dentro da transação, sob a trava de envios da escola (o arquivo já chegou ao storage e sai com o desfazer do envio).
   */
  EDICAO_EM_ANDAMENTO: 'EDICAO_EM_ANDAMENTO',
  /**
   * Esta função da IA está suspensa na escola (D60; 409), pela coordenação ou pela Turmma: o servidor recusa executar, e o que já foi
   * produzido continua onde estava. A resposta não diz quem suspendeu.
   */
  FUNCAO_SUSPENSA: 'FUNCAO_SUSPENSA',
  /** O aluno chegou ao freio diário de trocas com o Tutor (D38; 429). O número vem da configuração da escola. */
  LIMITE_DIARIO_DO_TUTOR: 'LIMITE_DIARIO_DO_TUTOR',
  /** A turma gastou o pacote do mês do Tutor (D38; 429): as trocas de todos os alunos da turma somadas. */
  PACOTE_DO_TUTOR_ESGOTADO: 'PACOTE_DO_TUTOR_ESGOTADO',
  /** Há atividade avaliativa aberta para a turma do aluno, e o Tutor fica travado enquanto ela durar (regra 30, item 10; 409). */
  TUTOR_PAUSADO_EM_AVALIACAO: 'TUTOR_PAUSADO_EM_AVALIACAO',
  /**
   * O lote de correção ainda tem caso destacado que o professor não abriu (D33, D56; 409): a aprovação só passa com
   * todos abertos, e a validação não é gravada.
   */
  DESTAQUES_NAO_ABERTOS: 'DESTAQUES_NAO_ABERTOS',
  /** A entrega já foi aprovada ou rejeitada (409): a segunda decisão não grava nada nem troca a primeira. */
  ENTREGA_JA_DECIDIDA: 'ENTREGA_JA_DECIDIDA',
  /**
   * A versão adaptada ainda não foi aprovada pelo professor (regra 70, item 3; 409): enquanto a entrega dela estiver
   * pendente ou rejeitada, ela não é aplicada à turma.
   */
  VERSAO_ADAPTADA_NAO_APROVADA: 'VERSAO_ADAPTADA_NAO_APROVADA',
  /** A atividade foi encerrada pelo professor ou já foi enviada pelo aluno (409): a resposta não é mais aceita. */
  ATIVIDADE_ENCERRADA: 'ATIVIDADE_ENCERRADA',
  /** Prova online (avaliacao-e-correcao, 1.0): alguém já começou, e a janela e o tempo adicional não mudam mais (409). Daí em diante o professor só estende. */
  PROVA_JA_COMECOU: 'PROVA_JA_COMECOU',
  /** Prova online: o aluno alcança a prova, mas ela ainda não abriu ou já fechou (409). Só depois do alcance: o não convocado e o de outra turma recebem `NAO_ENCONTRADO`. */
  PROVA_FORA_DA_JANELA: 'PROVA_FORA_DA_JANELA',
  /**
   * Os erros da camada de IA (MVP; regra 30; regra 80, item 4). São os códigos que `execucao_agente.erro` e
   * `consumo_ia.codigo_de_erro` guardam, e o que a tela recebe em `GET /v1/execucoes/:id`: nunca o erro cru do provedor,
   * que pode repetir o prompt. O provedor não respondeu, recusou por limite ou falhou (503).
   */
  IA_INDISPONIVEL: 'IA_INDISPONIVEL',
  /** A chamada ao modelo, ou a execução inteira, passou do prazo (503). */
  IA_TEMPO_ESGOTADO: 'IA_TEMPO_ESGOTADO',
  /** A saída do modelo não passou no schema nem na conferência da tarefa, mesmo depois da repetição (502). Nada dela é usado. */
  IA_SAIDA_INVALIDA: 'IA_SAIDA_INVALIDA',
  /**
   * O teto de segurança do orçamento de IA da escola foi passado no mês (camada-ia; D14, D40; 429): quem o recebe é a fila de lote, e o processador a adia (`JobAdiadoError`, motivo `orcamento`, sem tentativa) até a virada do mês ou até o teto subir. Quem o devolve em produção é o `OrcamentoRepository`, pela consulta da fila `lote` (o `InMemoryOrcamento` de teste o devolve pelo limite de tokens, sem olhar a fila). O orçamento em si
   * (80% e 100%) nunca recusa chamada. O freio do Tutor por aluno tem código próprio.
   */
  IA_ORCAMENTO_ESGOTADO: 'IA_ORCAMENTO_ESGOTADO',
  /** Quem chamou a camada de IA mandou entrada fora do schema da tarefa (500): é defeito nosso, e nada foi ao modelo. */
  IA_ENTRADA_INVALIDA: 'IA_ENTRADA_INVALIDA',
  /** A execução ficou parada além do prazo porque o processo caiu ou reiniciou no meio dela (503): a varredura a encerrou. */
  EXECUCAO_INTERROMPIDA: 'EXECUCAO_INTERROMPIDA',
  /**
   * O pedido que a tarefa montou passa do teto de entrada dela (503): é defeito nosso, e nada foi ao modelo nem ao orçamento. A
   * entrada passou pelo schema; quem estourou foi o teto declarado, ou o prompt que cresceu depois dele. A tela oferece "Tentar de novo".
   */
  PEDIDO_ACIMA_DO_TETO: 'PEDIDO_ACIMA_DO_TETO',
  /**
   * A execução de IA chegou ao limite que a tarefa declara (agentes, 8.0; 422): o passo seguinte não cabe nos passos nem no custo da execução, e o gateway não o envia. O que saiu antes fica no consumo e conta no orçamento do mês.
   * Vem do worker, lido em `GET /v1/execucoes/:id`, e é definitivo também no lote; tentar de novo é pedido novo.
   */
  LIMITE_DA_EXECUCAO: 'LIMITE_DA_EXECUCAO',
  /**
   * O material da escola não tem trecho sobre o tema pedido (422): sem página para citar, a ferramenta não gera (D6;
   * regra 30, item 12).
   */
  MATERIAL_INSUFICIENTE: 'MATERIAL_INSUFICIENTE',
  /**
   * A escola não tem material `pronto` da série da turma e da disciplina, próprio ou de licença vigente hoje (422; ingestao-do-material, 9.0; RF8). Responde **antes** do `202`: sem execução,
   * sem consumo e sem chamar o modelo. Ao professor diz o que pedir à coordenação; no Tutor do aluno vira um estado da tela, sem fala do Tutor.
   */
  SEM_MATERIAL_DA_SERIE: 'SEM_MATERIAL_DA_SERIE',
  /**
   * O ajuste de retenção pedido pela operação (`ops:retencao`; F3, RF2; 422) não cabe: abaixo do piso ou acima do teto
   * da categoria, acima do prazo da categoria que a trava, ou numa categoria que não se ajusta (registro de acesso,
   * auditoria e os outros prazos fixos). Nada é gravado.
   */
  RETENCAO_FORA_DO_LIMITE: 'RETENCAO_FORA_DO_LIMITE',
  /**
   * O pedido do titular não está no estado que a ação pede (F3, RF16; 409): concluir um pedido já concluído ou
   * cancelado, concluir a eliminação, ou corrigir o nome fora de um pedido de correção aberto. Nada é gravado.
   */
  PEDIDO_EM_ESTADO_INVALIDO: 'PEDIDO_EM_ESTADO_INVALIDO',
  /**
   * O acesso desta pessoa está suspenso porque a escola registrou o pedido de eliminação dela (F3, RF14; 403): os 7 dias
   * até a eliminação de fato, em que a coordenação ainda pode cancelar. **Só sai depois da credencial conferida** (a
   * senha certa, o refresh da sessão ou a conta Google ou Microsoft validada pelo provedor): com a senha errada, a
   * resposta é a da matrícula que não existe, e quem não tem a credencial nunca sabe que há pedido (regra 10, item 6).
   */
  ACESSO_SUSPENSO: 'ACESSO_SUSPENSO',
  /**
   * O aceite do convite copiado de outra escola pede antes a posse do e-mail (acesso-e-convites, tarefa 7.0, RF12; 409): a conta já tem senha, ainda não provou
   * que o e-mail é de quem a usa, e já tem usuário em outra escola. O convite **não** foi usado; o link de verificar foi para o e-mail da conta (no máximo
   * 3 por hora), e depois de abri-lo o mesmo convite vale. A resposta não traz id, nome nem quantidade da outra escola.
   */
  VERIFICACAO_PENDENTE: 'VERIFICACAO_PENDENTE',
  /**
   * O aluno tem a conta da escola ligada (acesso-e-convites, tarefa 9.0, RF13; 409): quem pede a senha provisória é avisado de que ele entra pela conta e não precisa
   * de senha. A senha dele não muda. Só sai a quem alcança o aluno: o professor de outra turma recebe o `NAO_ENCONTRADO` de quem não existe.
   */
  ENTRA_PELA_CONTA_DA_ESCOLA: 'ENTRA_PELA_CONTA_DA_ESCOLA',
  /**
   * A folha, ou o aluno dela, não é desta prova (prova-no-papel, tarefa 3.0; Tech Spec §4, "um só `404` para código e `alunoId`"; 404): o `alunoId` da reimpressão de outra turma, de outra escola, de quem
   * não é aluno e do inexistente, e, quando a 5.0 o usar, o código de folha antigo, de outra aplicação ou inexistente. O corpo é um só, para nenhuma resposta confirmar que o id existe (regra 10, item 6).
   * A aplicação que o professor não alcança segue sendo `NAO_ENCONTRADO`.
   */
  FOLHA_NAO_E_DESTA_PROVA: 'FOLHA_NAO_E_DESTA_PROVA',
  /**
   * O PDF dos cadernos e das folhas (prova-no-papel, tarefa 4.0; Tech Spec §7c, "Limite"), ou o do artefato (discursiva-e-redacao, tarefa 3.0), não pode ser gerado agora (429): os três limites, nesta ordem, são o da instância, o do usuário (um PDF por vez) e o da escola
   * (três ao mesmo tempo). **O envelope leva o `motivo`**, o único código que o faz: a tela diz "Seu PDF ainda está sendo gerado" ao do usuário e "Muitos PDFs sendo gerados agora" aos outros dois, e o `Retry-After` diz quando voltar.
   */
  PDF_OCUPADO: 'PDF_OCUPADO',
  /**
   * A folha, ou as respostas do aluno, já tem outras marcas (prova-no-papel, tarefa 5.0; Tech Spec §4 e §5, passo 5; 409): a leitura de uma folha que já foi lida com letras diferentes, e (6.0) o lançamento à mão por cima de respostas
   * diferentes, sem `substituir`. **O envelope leva as `marcas` gravadas, na posição do caderno** (nunca na numeração original): é o que a tela mostra ao lado da leitura nova para o professor escolher. Só este código as leva, e só o professor da turma o recebe.
   */
  LEITURA_DIFERENTE: 'LEITURA_DIFERENTE',
  /** O aluno já contestou esta questão (correcao-e-atencao, 1.0; Tech Spec, seção 5.5; 409): a segunda não grava nada, e a tela relê o resultado, onde a contestação aparece. Só depois do alcance. */
  JA_CONTESTADA: 'JA_CONTESTADA',
  /** A contestação já foi aceita ou recusada (correcao-e-atencao, 1.0; Tech Spec, seção 5.6; 409): recusar de novo não grava nada nem troca a decisão. Só depois do alcance. */
  CONTESTACAO_JA_DECIDIDA: 'CONTESTACAO_JA_DECIDIDA',
  /** A alternativa que o professor marcou já é a resposta certa da questão (correcao-e-atencao, 1.0; Tech Spec, seção 5.1; 409): nada se grava. Só depois do alcance. */
  GABARITO_JA_E_ESTE: 'GABARITO_JA_E_ESTE',
  /** O texto da discursiva ou da redação passa do limite de caracteres da questão (discursiva-e-redacao; RF9; 422): nada se grava. Só depois do alcance. */
  TEXTO_ACIMA_DO_LIMITE: 'TEXTO_ACIMA_DO_LIMITE',
  /** O nível marcado não existe na rubrica, ou o número de níveis não é o de critérios (discursiva-e-redacao; RF12; 422): nada se grava. Só depois do alcance. */
  NIVEL_INVALIDO: 'NIVEL_INVALIDO',
  /** O lote não aprova com resposta discursiva escrita e sem correção (discursiva-e-redacao; RF15; 409): nada se grava. Só depois do alcance. */
  DISCURSIVAS_PENDENTES: 'DISCURSIVAS_PENDENTES',
  /** O enunciado do cartão Rubrica pede correção, avaliação ou nota de texto de aluno (assistente-e-papel-na-discursiva; D55; 422): a recusa fixa, sem criar execução nem chamar o modelo. */
  JULGAMENTO_DE_TEXTO_DE_ALUNO: 'JULGAMENTO_DE_TEXTO_DE_ALUNO',
  /** A conversa é de um ano letivo que não é o em curso, ou não há ano em curso (chat-e-ferramentas-professor; RF4; 409): ela se lê, e não se continua. Só depois de dono e de não apagada. */
  CONVERSA_DE_ANO_ENCERRADO: 'CONVERSA_DE_ANO_ENCERRADO',
  /**
   * A mensagem ao Assistente passou de `TAMANHO_MAXIMO_DO_PEDIDO` (chat-e-ferramentas-professor, 7.0; RF7). Vem antes de
   * tudo: nada é gravado, contado no limite por usuário nem enviado ao modelo.
   */
  MENSAGEM_LONGA_DEMAIS: 'MENSAGEM_LONGA_DEMAIS',
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

/** Qual limite recusou o PDF (`PDF_OCUPADO`): a instância da API, o usuário (um por vez) ou a escola (três ao mesmo tempo). */
export const MOTIVOS_DO_PDF_OCUPADO = ['instancia', 'usuario', 'escola'] as const
export type MotivoDoPdfOcupado = (typeof MOTIVOS_DO_PDF_OCUPADO)[number]

/**
 * Envelope de toda resposta de erro. Não há campo livre: nem stack, nem consulta, nem valor
 * de campo. "Não encontrado" e "sem permissão" chegam aqui iguais (regra 10, item 6).
 */
export interface ErrorResponse {
  erro: {
    codigo: ErrorCode
    mensagem: string
    requisicaoId: string
    /** Só no `PDF_OCUPADO`: qual dos três limites recusou. Um conjunto fechado de três palavras, nunca texto livre. */
    motivo?: MotivoDoPdfOcupado
    /** Só no `LEITURA_DIFERENTE`: as marcas que já estão gravadas, na posição do caderno do aluno (`MarcaGravada`). Nunca a versão, a ordem nem o gabarito. */
    marcas?: readonly MarcaGravada[]
  }
}
