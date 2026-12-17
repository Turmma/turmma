// Cada exportação é uma forma de escrever a atribuição que o regex de hoje (`/coordenação (suspendeu|pausou)|[Ss]uspensa pela coordenação|coordenação tiver suspendido/`) não pega. Uma por linha.
export const MAIUSCULA = 'Coordenação suspendeu a função nesta escola.'
export const TODA_EM_MAIUSCULA = 'A COORDENAÇÃO SUSPENDEU A FUNÇÃO.'
export const QUEBRA_NO_JSX = (
  <p>
    A coordenação
    suspendeu a função nesta escola.
  </p>
)
export const ESPACO_DOBRADO = <p>A coordenação  suspendeu a função nesta escola.</p>
export const NO_MEIO_DE_UM_ELEMENTO = <p>A coordenação <strong>suspendeu</strong> a função nesta escola.</p>
export const SOMA = 'A coordenação ' + 'suspendeu a função nesta escola.'
export const SOMA_NO_MEIO_DA_PALAVRA = 'A coorde' + 'nação suspendeu a função nesta escola.'
export const MODELO = (nome: string) => `A coordenação suspendeu a função "${nome}" nesta escola.`
export const MODELO_COM_A_FUNCAO_NO_MEIO = (nome: string) => `A coordenação ${nome} suspendeu a função nesta escola.`
export const MODELO_COM_A_PALAVRA_DENTRO = (nome: string) => `${'A coordenação'} suspendeu a função "${nome}".`
export const SEM_ACENTO = 'A coordenacao suspendeu a funcao nesta escola.'
export const ESCAPE_UNICODE = 'A coordena\u00e7\u00e3o suspendeu a fun\u00e7\u00e3o nesta escola.'
export const ESCAPE_DE_CHAVES = 'A coordena\u{e7}\u{e3}o pausou a função nesta escola.'
export const DECOMPOSTO = 'A coordenac\u0327a\u0303o suspendeu a função nesta escola.'
export const ENTIDADE_NO_JSX = <p>A coordena&ccedil;&atilde;o suspendeu a função nesta escola.</p>
export const ENTIDADE_NUMERICA = <p>A coordena&#231;&#227;o suspendeu a função nesta escola.</p>
export const PALAVRA_NO_MEIO = 'A coordenação da escola suspendeu a função.'
export const DUAS_PALAVRAS_NO_MEIO = 'A coordenação da nossa escola pausou a função.'
export const AO_CONTRARIO = 'A função está suspensa nesta escola pela coordenação.'
export const AO_CONTRARIO_SEM_ACENTO = 'A função foi pausada pela coordenacao.'
export const NO_FEMININO_E_PLURAL = 'As funções foram suspensas pelas coordenações.'
export const NO_PRESENTE = 'A coordenação suspende a função nesta escola.'
export const PARTICIPIO = 'A coordenação tiver suspendido a função, o Assistente avisa.'
export const NA_PAUSA = 'A coordenação pausa o Tutor por enquanto.'
export const PLURAL_SEM_ACENTO = 'As coordenacoes pausaram a função nesta escola.'
export const SUSPENDIDA = 'A função foi suspendida pela coordenação nesta escola.'
export const SUSPENSA_PELA = 'A função está suspensa pela coordenação.'
export const ENTIDADE_HEXADECIMAL = <p>A coordena&#xe7;&#xe3;o suspendeu a função nesta escola.</p>
export const PARENTESES_NA_SOMA = ('A coordenação ') + 'suspendeu a função nesta escola.'
export const ARGUMENTO_DE_CHAMADA_SOMADO = 'Aviso: ' + mostrar('A coordenação suspendeu a função nesta escola.')
export const TEXTO_NO_ATRIBUTO_NAO_CONTA_MAS_O_FILHO_SIM = <section><p>A coordenação suspendeu a função nesta escola.</p></section>
export const EXPRESSAO_NO_JSX = <p>A coordenação {'suspendeu'} a função nesta escola.</p>
export const FRAGMENTO = <>A coordenação suspendeu a função nesta escola.</>
