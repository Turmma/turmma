// As onze frases de tela que atribuíam a suspensão à coordenação antes da agentes 7.0, como estavam em `apps/web/src` (uma por linha: a linha é o que o teste confere).
export const PAUSA_DO_ALUNO = 'A coordenação pausou o Tutor por enquanto. Não é um erro, e não é com você. Se precisar de ajuda na atividade, chame quem dá a aula.'
export const CONVERSA = 'A coordenação suspendeu a conversa e as ferramentas do Assistente nesta escola. Enquanto isso ele não responde a pedidos novos. Fale com a coordenação para saber quando volta.'
export const ADAPTACAO = 'A coordenação suspendeu a Adaptação nesta escola. Enquanto isso o Assistente não prepara versão adaptada nova. Fale com a coordenação para saber quando volta.'
export const LOTE = 'A coordenação suspendeu a função "Correção de objetiva" nesta escola. Esta correção fica esperando e pode ser aprovada quando a função voltar.'
export const SEM_CORRECAO = 'A atividade encerrou sem corrigir: a coordenação suspendeu a correção de objetiva nesta escola. Quando a função voltar, peça a correção de novo.'
export const NO_GABARITO = 'A correção continua no gabarito de antes: a coordenação suspendeu a correção de objetiva nesta escola. Quando a função voltar, peça a correção de novo.'
export const DA_ENTREGA = (nome: string) => `A coordenação suspendeu a função "${nome}" nesta escola: o Assistente não prepara outra enquanto isso.`
export const SELO_DO_TIME = <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>
export const SELO_DA_TURMA = <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>
export const SELO_DA_FERRAMENTA = <StatusBadge familia="info">Suspensa pela coordenação</StatusBadge>
export const AVISO_DAS_FERRAMENTAS = <Alert>Os cartões continuam abertos. Se a coordenação tiver suspendido uma ferramenta, o Assistente avisa na hora de gerar.</Alert>
