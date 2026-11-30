import { ErrorCode, type LerFolhaRequest } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../api/client'
import { createLeituraDeFolhas, marcasDaLeitura, textoDaConferencia, textoDaLinha, textoDasContagensLocais, type FolhaDaLista } from './leitura-de-folhas'
import type { QuestaoLida } from './leitor/leitor'
import type { RespostaDeLeitura } from './leitor/protocolo'

/**
 * O que a tela faz com o que o leitor devolve (prova-no-papel, 15.0): o nome pela lista, a folha que não é da prova, a folha com dúvida, as contagens locais e o resultado de cada envio na linha da folha dele.
 * A rede e o relógio são falsos; a fila de envio é a de verdade.
 */
const id = (n: number) => `0197a1c0-0000-7000-8000-${String(n).padStart(12, '0')}`
const codigo = (n: number) => `ABCDEFGHJK${String(10 + n)}`
const aluno = (n: number, nome: string, situacao: FolhaDaLista['situacao'] = 'falta'): FolhaDaLista => ({ alunoId: id(100 + n), nome, situacao, codigo: codigo(n) })
const TURMA: FolhaDaLista[] = [aluno(1, 'Ana Souza'), aluno(2, 'Bia Lima'), aluno(3, 'Caio Rocha', 'lida')]

const letra = (posicao: number, l: 'A' | 'B' | 'C' | 'D'): QuestaoLida => ({ posicao, leitura: { resultado: 'letra', letra: l }, fracoes: [] })
const branco = (posicao: number): QuestaoLida => ({ posicao, leitura: { resultado: 'branco' }, fracoes: [] })
const duvida = (posicao: number): QuestaoLida => ({ posicao, leitura: { resultado: 'conferencia' }, fracoes: [] })
const BOA = [letra(1, 'A'), branco(2), letra(3, 'D')]
const lida = (cod: string, questoes: readonly QuestaoLida[] = BOA): RespostaDeLeitura => ({ tipo: 'lida', id: 1, codigo: cod, questoes })

/** `null` é a lista que ainda não chegou. */
function montar(alunos: readonly FolhaDaLista[] | null = TURMA) {
  const envios: { codigo: string; corpo: LerFolhaRequest; resolver: () => void; recusar: (erro: unknown) => void }[] = []
  const agendados: { funcao: () => void; esperaMs: number; cancelado: boolean }[] = []
  const leitura = createLeituraDeFolhas({
    lista: () => alunos ?? undefined,
    save: (cod, corpo) =>
      new Promise<void>((resolver, recusar) => {
        envios.push({ codigo: cod, corpo, resolver, recusar })
      }),
    agendar: (funcao, esperaMs) => {
      const item = { funcao, esperaMs, cancelado: false }
      agendados.push(item)
      return () => {
        item.cancelado = true
      }
    },
    sortear: () => 0.5,
  })
  const vazio = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0))
  return { leitura, envios, agendados, vazio }
}
const textos = (leitura: ReturnType<typeof montar>['leitura']) => leitura.linhas().map((linha) => ({ ...textoDaLinha(linha) }))

describe('a folha lida: o nome vem da lista, e só marcas e substituir sobem', () => {
  it('a linha diz "Enviando: <nome>" e, quando o PUT volta, "Lida: <nome>"', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    expect(textos(leitura)).toEqual([{ principal: 'Enviando: Ana Souza' }])
    envios[0]?.resolver()
    await vazio()
    expect(textos(leitura)).toEqual([{ principal: 'Lida: Ana Souza' }])
  })

  it('o corpo do PUT tem só `marcas` e `substituir`, com letra ou "branco" na posição do caderno e `conferida: false`', () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1)))
    expect(Object.keys(envios[0]?.corpo ?? {}).sort()).toEqual(['marcas', 'substituir'])
    expect(envios[0]?.corpo).toEqual({
      substituir: false,
      marcas: [
        { posicao: 1, marca: 'A', conferida: false },
        { posicao: 2, marca: 'branco', conferida: false },
        { posicao: 3, marca: 'D', conferida: false },
      ],
    })
    expect(envios[0]?.codigo).toBe(codigo(1))
  })

  it('nenhuma marca sai `anulada` da leitura: a anulação é do professor, na conferência', () => {
    const marcas = marcasDaLeitura([letra(1, 'B'), branco(2)])
    expect(marcas?.some((marca) => marca.marca === 'anulada' || marca.conferida)).toBe(false)
  })

  it('duas "Ana Souza" na turma: cada código lê o nome do aluno dele, com "(1 de 2)" e "(2 de 2)" pela ordem do id', () => {
    const duas = [aluno(1, 'Ana Souza'), aluno(2, 'Ana Souza')]
    const { leitura } = montar(duas)
    leitura.receber(lida(codigo(2)))
    leitura.receber(lida(codigo(1)))
    expect(textos(leitura).map((texto) => texto.principal)).toEqual(['Enviando: Ana Souza (1 de 2)', 'Enviando: Ana Souza (2 de 2)'])
  })

  it('o aluno transferido (fora dos ativos, mas na lista com folha) lê: "Lida: <nome>" e um PUT', async () => {
    const { leitura, envios, vazio } = montar([aluno(7, 'Heitor Transferido', 'lida')])
    leitura.receber(lida(codigo(7)))
    envios[0]?.resolver()
    await vazio()
    expect(textos(leitura)).toEqual([{ principal: 'Lida: Heitor Transferido' }])
    expect(envios).toHaveLength(1)
  })

  it('a mesma folha de novo (o quadro seguinte da câmera) é uma linha só e um PUT só', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    leitura.receber(lida(codigo(1)))
    envios[0]?.resolver()
    await vazio()
    leitura.receber(lida(codigo(1)))
    expect(leitura.linhas()).toHaveLength(1)
    expect(envios).toHaveLength(1)
  })
})

describe('a folha que não é desta prova nunca chega à API', () => {
  it('o código que não está na lista (de outra prova, ou de antes da reimpressão) diz "Esta folha não é desta prova." e nenhum PUT sai', () => {
    const { leitura, envios } = montar()
    leitura.receber(lida('ZZZZZZZZZZZZ'))
    expect(textos(leitura)).toEqual([{ principal: 'Esta folha não é desta prova.' }])
    expect(envios).toHaveLength(0)
  })

  it('o texto lido do QR que nem tem o formato de código (um endereço, um texto qualquer) também não sobe', () => {
    const { leitura, envios } = montar()
    leitura.receber(lida('https://exemplo.com/x'))
    expect(textos(leitura)[0]?.principal).toBe('Esta folha não é desta prova.')
    expect(envios).toHaveLength(0)
  })

  it('o código fora do formato não vale nem se a lista o tivesse: o formato vem antes da procura', () => {
    const { leitura, envios } = montar([{ ...aluno(1, 'Ana Souza'), codigo: 'abc' }])
    leitura.receber(lida('abc'))
    expect(textos(leitura)).toEqual([{ principal: 'Esta folha não é desta prova.' }])
    expect(envios).toHaveLength(0)
  })

  it('sem a lista, nada é lido: nem o código certo sobe', () => {
    const { leitura, envios } = montar(null)
    leitura.receber(lida(codigo(1)))
    expect(textos(leitura)).toEqual([{ principal: 'Esta folha não é desta prova.' }])
    expect(envios).toHaveLength(0)
  })

  it('a foto escolhida leva o número dela: a professora sabe qual refazer', () => {
    const { leitura } = montar()
    leitura.receber(lida('ZZZZZZZZZZZZ'), 3)
    expect(textos(leitura)).toEqual([{ principal: 'Foto 3: Esta folha não é desta prova.' }])
  })

  it('quando o PUT volta FOLHA_NAO_E_DESTA_PROVA (a lista estava velha), a linha diz o mesmo e não recua', async () => {
    const { leitura, envios, agendados, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    envios[0]?.recusar(new ApiError(ErrorCode.FOLHA_NAO_E_DESTA_PROVA))
    await vazio()
    expect(leitura.linhas()[0]?.estado).toBe('fora_da_prova')
    expect(agendados).toHaveLength(0)
  })
})

describe('a folha com dúvida não sai', () => {
  it('uma questão em conferência: nenhum PUT, e a linha diz "Confira <n> questões"', () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A'), duvida(2), duvida(3)]))
    expect(envios).toHaveLength(0)
    expect(textos(leitura)).toEqual([{ principal: 'Ana Souza', detalhe: 'Confira 2 questões' }])
  })

  it('uma só questão fica no singular', () => {
    expect(textoDaConferencia(1)).toBe('Confira 1 questão')
    expect(textoDaConferencia(2)).toBe('Confira 2 questões')
  })

  it('marcasDaLeitura devolve `undefined` com uma questão em conferência: a folha inteira espera', () => {
    expect(marcasDaLeitura([letra(1, 'A'), duvida(2)])).toBeUndefined()
  })
})

describe('as contagens locais', () => {
  it('lidas, em conferência e não enviadas: uma de cada', async () => {
    const terceira = aluno(4, 'Dora Alves')
    const { leitura, envios, vazio } = montar([...TURMA, terceira])
    leitura.receber(lida(codigo(1)))
    envios[0]?.resolver()
    await vazio()
    leitura.receber(lida(codigo(2), [duvida(1)]))
    leitura.receber(lida(codigo(4)))
    envios[1]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    expect(leitura.contagens()).toEqual({ lidas: 1, emConferencia: 1, naoEnviadas: 1, enviando: 0 })
    expect(textoDasContagensLocais(leitura.contagens())).toBe('1 lidas · 1 em conferência · 1 não enviadas')
  })

  it('a contagem `enviando` conta a folha que espera vaga e a que está no ar, e sai com a resposta; o texto das contagens não a mostra', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    leitura.receber(lida(codigo(2)))
    expect(leitura.contagens()).toEqual({ lidas: 0, emConferencia: 0, naoEnviadas: 0, enviando: 2 })
    expect(textoDasContagensLocais(leitura.contagens())).toBe('0 lidas · 0 em conferência · 0 não enviadas')
    envios[0]?.resolver()
    await vazio()
    expect(leitura.contagens().enviando).toBe(1)
    envios[1]?.resolver()
    await vazio()
    expect(leitura.contagens()).toEqual({ lidas: 2, emConferencia: 0, naoEnviadas: 0, enviando: 0 })
  })
})

describe('a mesma folha lida outra vez', () => {
  it('a folha em conferência, lida de novo sem dúvida, é a mesma linha e passa a enviar', () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), [duvida(1)]))
    leitura.receber(lida(codigo(1), BOA))
    expect(textos(leitura)).toEqual([{ principal: 'Enviando: Ana Souza' }])
    expect(envios).toHaveLength(1)
  })

  it('a folha que está no ar, lida de novo com outras marcas, não manda outro PUT nem troca as marcas que já saíram', () => {
    const { leitura, envios } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    leitura.receber(lida(codigo(1), [letra(1, 'B')]))
    expect(envios).toHaveLength(1)
    expect(envios[0]?.corpo.marcas[0]?.marca).toBe('A')
  })

  it('a folha que espera a vaga (quatro no ar), lida de novo com outras marcas, também não entra duas vezes', async () => {
    const cinco = [1, 2, 3, 4, 5].map((n) => aluno(n, `Aluno ${String(n)}`))
    const { leitura, envios, vazio } = montar(cinco)
    for (const n of [1, 2, 3, 4, 5]) leitura.receber(lida(codigo(n), [letra(1, 'A')]))
    expect(envios).toHaveLength(4)
    leitura.receber(lida(codigo(5), [letra(1, 'C')]))
    envios[0]?.resolver()
    await vazio()
    expect(envios.filter((envio) => envio.codigo === codigo(5))).toHaveLength(1)
    expect(envios.find((envio) => envio.codigo === codigo(5))?.corpo.marcas[0]?.marca).toBe('A')
  })

  it('a leitura de uma folha publica uma vez só: a fila que muda de "esperando" para "enviando" não mexe na linha', () => {
    const { leitura } = montar()
    let avisos = 0
    leitura.assinar(() => {
      avisos += 1
    })
    leitura.receber(lida(codigo(1)))
    expect(avisos).toBe(1)
  })

  it('a linha de outra coisa (a folha que não é desta prova) não muda quando a fila de uma folha muda', () => {
    const { leitura } = montar()
    leitura.receber(lida('ZZZZZZZZZZZZ'))
    leitura.receber(lida(codigo(1)))
    expect(leitura.linhas().map((linha) => linha.estado)).toEqual(['enviando', 'fora_da_prova'])
  })

  it('o QR de outra prova, lido pela câmera depois de uma folha lida, ganha a linha dele: não se perde por parecer o quadro anterior', () => {
    const { leitura } = montar()
    leitura.receber(lida(codigo(1)))
    leitura.receber(lida('ZZZZZZZZZZZZ'))
    expect(leitura.linhas().map((linha) => linha.estado)).toEqual(['fora_da_prova', 'enviando'])
  })
})

describe('as linhas de folhas diferentes não se misturam', () => {
  it('a folha em conferência continua em conferência quando outra folha muda de estado na fila', () => {
    const { leitura } = montar()
    leitura.receber(lida(codigo(1), [duvida(1)]))
    leitura.receber(lida(codigo(2)))
    expect(textos(leitura)).toEqual([{ principal: 'Enviando: Bia Lima' }, { principal: 'Ana Souza', detalhe: 'Confira 1 questão' }])
  })

  it('a folha lida de novo troca só a linha dela: as outras ficam com o nome e o estado que tinham', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1), [duvida(1)]))
    leitura.receber(lida(codigo(2)))
    envios[0]?.resolver()
    await vazio()
    leitura.receber(lida(codigo(1)))
    expect(textos(leitura)).toEqual([{ principal: 'Lida: Bia Lima' }, { principal: 'Enviando: Ana Souza' }])
  })
})

describe('a folha recusada', () => {
  it('a câmera não reenvia a folha recusada: os quadros seguintes, com as mesmas marcas ou outras, não mandam PUT, e ela conta como não enviada', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    envios[0]?.recusar(new ApiError(ErrorCode.ERRO_INTERNO))
    await vazio()
    for (let quadro = 0; quadro < 5; quadro += 1) leitura.receber(lida(codigo(1)))
    leitura.receber(lida(codigo(1), [letra(1, 'B')]))
    expect(envios).toHaveLength(1)
    expect(textos(leitura)).toEqual([{ principal: 'Ana Souza', detalhe: 'Não foi possível salvar. Escolha a foto desta folha de novo.' }])
    expect(leitura.contagens()).toEqual({ lidas: 0, emConferencia: 0, naoEnviadas: 1, enviando: 0 })
  })

  it('a foto escolhida de novo, com as mesmas marcas, manda um novo PUT', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    envios[0]?.recusar(new ApiError(ErrorCode.ERRO_INTERNO))
    await vazio()
    leitura.receber(lida(codigo(1)), 1)
    expect(envios).toHaveLength(2)
    expect(textos(leitura)).toEqual([{ principal: 'Enviando: Ana Souza' }])
    envios[1]?.resolver()
    await vazio()
    expect(textos(leitura)).toEqual([{ principal: 'Lida: Ana Souza' }])
  })
})

describe('a folha que já tem marcas e é lida de novo', () => {
  it('a folha que recuava e é lida de novo com dúvida fica em conferência: o recuo dela cai e nenhum PUT sai depois', async () => {
    const { leitura, envios, agendados, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    envios[0]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    expect(textos(leitura)[0]?.principal).toBe('Ana Souza')
    leitura.receber(lida(codigo(1), [duvida(1)]))
    expect(textos(leitura)).toEqual([{ principal: 'Ana Souza', detalhe: 'Confira 1 questão' }])
    expect(agendados[0]?.cancelado).toBe(true)
    await vazio()
    expect(envios).toHaveLength(1)
    expect(textos(leitura)[0]?.detalhe).toBe('Confira 1 questão')
  })

  it('a folha que está no ar, lida de novo com outras marcas, recua com as marcas que já tinha: a leitura nova espera o fim do envio', async () => {
    const { leitura, envios, agendados, vazio } = montar()
    leitura.receber(lida(codigo(1), [letra(1, 'A')]))
    leitura.receber(lida(codigo(1), [letra(1, 'B')]))
    envios[0]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    agendados[0]?.funcao()
    expect(envios).toHaveLength(2)
    expect(envios[1]?.corpo.marcas[0]?.marca).toBe('A')
  })
})

describe('as fotos que não abriram', () => {
  it('duas fotos que não abriram são duas linhas, cada uma com o número da foto', () => {
    const { leitura } = montar()
    leitura.receber({ tipo: 'ilegivel', id: 1 }, 1)
    leitura.receber({ tipo: 'ilegivel', id: 2 }, 2)
    expect(textos(leitura).map((texto) => texto.principal)).toEqual(['Foto 2: Não foi possível ler esta foto. Escolha outra.', 'Foto 1: Não foi possível ler esta foto. Escolha outra.'])
  })

  it('a dica da foto escolhida leva o número dela, e não troca a dica da foto anterior', () => {
    const { leitura } = montar()
    leitura.receber({ tipo: 'nao_lida', id: 1, aviso: 'mais_luz' }, 1)
    leitura.receber({ tipo: 'nao_lida', id: 2, aviso: 'folha_inteira' }, 2)
    expect(textos(leitura).map((texto) => texto.principal)).toEqual(['Foto 2: A folha inteira na foto', 'Foto 1: Mais luz'])
  })
})

describe('o PUT que falha', () => {
  it('o 503 deixa a linha "Não enviada, tentando de novo", e o intervalo vencido manda de novo e marca "Lida" sem nova leitura', async () => {
    const { leitura, envios, agendados, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    envios[0]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    expect(textos(leitura)).toEqual([{ principal: 'Ana Souza', detalhe: 'Não enviada, tentando de novo' }])
    expect(agendados[0]?.esperaMs).toBe(10_000)
    agendados[0]?.funcao()
    expect(envios).toHaveLength(2)
    envios[1]?.resolver()
    await vazio()
    expect(textos(leitura)).toEqual([{ principal: 'Lida: Ana Souza' }])
    expect(envios[1]?.corpo).toEqual(envios[0]?.corpo)
  })

  it('a resposta atrasada marca a linha da folha dela, e não a última', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    leitura.receber(lida(codigo(2)))
    envios[0]?.resolver()
    await vazio()
    const estados = Object.fromEntries(leitura.linhas().map((linha) => [linha.nome, linha.estado]))
    expect(estados).toEqual({ 'Ana Souza': 'lida', 'Bia Lima': 'enviando' })
  })

  it('o 409 LEITURA_DIFERENTE não recua: a linha diz que a folha já foi lida com outras marcas, e conta como em conferência', async () => {
    const { leitura, envios, agendados, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    envios[0]?.recusar(new ApiError(ErrorCode.LEITURA_DIFERENTE))
    await vazio()
    expect(textos(leitura)).toEqual([{ principal: 'Ana Souza', detalhe: 'Esta folha já foi lida com outras marcas.' }])
    expect(agendados).toHaveLength(0)
    expect(leitura.contagens().emConferencia).toBe(1)
  })

  it('a recusa que não passa sozinha diz que não foi possível salvar', async () => {
    const { leitura, envios, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    envios[0]?.recusar(new ApiError(ErrorCode.ERRO_INTERNO))
    await vazio()
    expect(textos(leitura)[0]).toEqual({ principal: 'Ana Souza', detalhe: 'Não foi possível salvar. Escolha a foto desta folha de novo.' })
  })
})

describe('o que o leitor não leu', () => {
  it('a dica da câmera é uma só: a nova troca a antiga, e a folha lida depois a tira', () => {
    const { leitura } = montar()
    leitura.receber({ tipo: 'nao_lida', id: 1, aviso: 'mais_luz' })
    leitura.receber({ tipo: 'nao_lida', id: 2, aviso: 'folha_inteira' })
    expect(textos(leitura)).toEqual([{ principal: 'A folha inteira na foto' }])
    leitura.receber(lida(codigo(1)))
    expect(textos(leitura).map((texto) => texto.principal)).toEqual(['Enviando: Ana Souza'])
  })

  it('a mesma dica no quadro seguinte da câmera não acrescenta outra linha', () => {
    const { leitura } = montar()
    leitura.receber({ tipo: 'nao_lida', id: 1, aviso: 'mais_luz' })
    leitura.receber({ tipo: 'nao_lida', id: 2, aviso: 'mais_luz' })
    expect(leitura.linhas()).toHaveLength(1)
  })

  it('a foto que não é imagem diz qual foto foi; o quadro da câmera que não abriu não diz nada', () => {
    const { leitura } = montar()
    leitura.receber({ tipo: 'ilegivel', id: 1 })
    expect(leitura.linhas()).toHaveLength(0)
    leitura.receber({ tipo: 'ilegivel', id: 2 }, 2)
    expect(textos(leitura)).toEqual([{ principal: 'Foto 2: Não foi possível ler esta foto. Escolha outra.' }])
  })

  it('"aguardando" (o primeiro quadro da câmera) não muda nada', () => {
    const { leitura } = montar()
    leitura.receber({ tipo: 'aguardando', id: 1 })
    expect(leitura.linhas()).toHaveLength(0)
  })
})

describe('encerrar', () => {
  it('as linhas somem, nenhum PUT sai depois, e o resultado de um envio que estava no ar não marca nada', async () => {
    const { leitura, envios, agendados, vazio } = montar()
    leitura.receber(lida(codigo(1)))
    leitura.receber(lida(codigo(2)))
    envios[0]?.recusar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))
    await vazio()
    leitura.encerrar()
    expect(leitura.linhas()).toHaveLength(0)
    envios[1]?.resolver()
    agendados[0]?.funcao()
    await vazio()
    leitura.receber(lida(codigo(3)))
    expect(leitura.linhas()).toHaveLength(0)
    expect(envios).toHaveLength(2)
  })
})
