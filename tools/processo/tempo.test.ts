// O tempo de cada linha (X9, tarefa 3.0, RF16): o que cada comando anota e a soma que a retro lê no lugar da conta à mão.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { andarDeCorrecao, andares, documento, limparAndares, travaDaMaquinaNaMao, type Andares } from './andares-de-teste.ts'
import { avulsa, soltarAvulsa } from './espera.ts'
import { abandonar, encontro, fechar, partida, type Resultado, segurar, soltar } from './linhas.ts'
import { anotar, caminhoDoTempo, type Evento, executarTempo, lerEventos, lerIntervalo, somar, tempo } from './tempo.ts'

const as = (hora: string) => new Date(`2027-01-02T${hora}:00`)

async function passa(comando: Promise<Resultado>): Promise<Resultado> {
  const resultado = await comando
  expect(resultado.codigo, resultado.texto).toBe(0)
  return resultado
}

const encontrar = (a: Andares, numero: number, hora: string) => passa(encontro(a.spec, numero, { push: false, comandoSobATrava: 'true', agora: as(hora) }))

/** A 4.0 mexe no arquivo da 3.0: depois da 2.0, o que a prende deixa de ser a dependência e vira o arquivo. */
async function comA4NoArquivoDaA3() {
  const a = await andares([1, 2, 3])
  a.escrever(a.spec, 'tasks/prd-exemplo/4_task.md', documento(4, 'apps/web/b.ts'))
  a.git(a.spec, 'commit', '-q', '-am', 'Toca o arquivo da 3.0')
  // As aberturas do preparo foram anotadas com a hora de verdade: o registro começa na primeira partida do caso.
  rmSync(caminhoDoTempo(a.spec))
  return a
}

const linhasDoTempo = (texto: string) => texto.split('\n').slice(1)

describe('os minutos de cada linha', { timeout: 60_000 }, () => {
  afterEach(limparAndares)

  it('somam o intervalo: tarefa, correção, outra spec e sem trabalho, este por motivo (RF16.1, RF16.2)', async () => {
    const a = await comA4NoArquivoDaA3()
    await passa(partida(a.spec, 1, '2', { agora: as('10:00') }))
    await passa(partida(a.spec, 2, '3', { agora: as('10:00') }))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    await encontrar(a, 1, '10:30')
    await passa(segurar(a.spec, '4', 'espera o Joaquim', { agora: as('11:00') }))
    const lido = tempo(a.spec, 'exemplo', { agora: as('11:20') })
    expect(lido.codigo, lido.texto).toBe(0)
    expect(linhasDoTempo(lido.texto)).toEqual([
      '  linha 1: tarefa 30 min, correção 0 min, outra spec 0 min, sem trabalho 50 min (arquivo em comum 30 min, segurada 20 min)',
      '  linha 2: tarefa 80 min, correção 0 min, outra spec 0 min, sem trabalho 0 min',
      '  linha 3: tarefa 0 min, correção 0 min, outra spec 0 min, sem trabalho 80 min (dependência 30 min, arquivo em comum 30 min, segurada 20 min)',
    ])
    const data = (hora: string) => as(hora).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    expect(lido.texto.split('\n')[0]).toBe(`Tempo das linhas de exemplo, de ${data('10:00')} a ${data('11:20')}:`)
    // O texto do `segurar` não vai para o registro, que guarda 90 dias.
    expect(readFileSync(caminhoDoTempo(a.spec), 'utf8')).not.toContain('Joaquim')
  })

  it('o `--descontar` tira o intervalo de todas as linhas (RF16.3)', async () => {
    const a = await comA4NoArquivoDaA3()
    await passa(partida(a.spec, 1, '2', { agora: as('10:00') }))
    await passa(partida(a.spec, 2, 'correcao:x', { agora: as('10:00') }))
    const lido = tempo(a.spec, 'exemplo', { agora: as('11:00'), descontar: '2027-01-02T10:10..2027-01-02T10:25' })
    expect(linhasDoTempo(lido.texto).map((linha) => linha.split(' (')[0])).toEqual([
      '  linha 1: tarefa 45 min, correção 0 min, outra spec 0 min, sem trabalho 0 min',
      '  linha 2: tarefa 0 min, correção 45 min, outra spec 0 min, sem trabalho 0 min',
      '  linha 3: tarefa 0 min, correção 0 min, outra spec 0 min, sem trabalho 45 min',
    ])
  })

  it('cada comando que muda uma linha anota o evento', async () => {
    const a = await andares([1])
    await passa(partida(a.spec, 1, '2'))
    await passa(abandonar(a.spec, 1))
    await passa(segurar(a.spec, '3', 'x'))
    await passa(soltar(a.spec, '3'))
    await passa(avulsa(a.spec, 2, andarDeCorrecao(a, 'v')))
    await passa(soltarAvulsa(a.spec, 'v'))
    await passa(partida(a.spec, 1, 'correcao:y'))
    a.entregar(1, 0, { 'apps/web/y.ts': 'y\n' }, '(correção y)')
    await passa(encontro(a.spec, 1, { push: false, comandoSobATrava: 'true' }))
    await passa(fechar(a.spec, { push: false }))
    expect(lerEventos(a.spec).map(({ evento, dono, linha, tarefa, correcao }) => [evento, dono, linha, tarefa, correcao])).toEqual([
      ['abrir', 'exemplo', 1, null, null],
      ['partida', 'exemplo', 1, 2, null],
      ['abandonar', 'exemplo', 1, null, null],
      ['segurar', 'exemplo', null, null, null],
      ['soltar', 'exemplo', null, null, null],
      ['avulsa', 'avulsa', 2, null, 'v'],
      ['soltou', 'avulsa', 2, null, 'v'],
      ['partida', 'exemplo', 1, null, 'y'],
      ['encontro', 'exemplo', 1, null, null],
      ['fechar', 'exemplo', null, null, null],
    ])
  })

  it('o comando recusado não anota nada', async () => {
    const a = await andares([1])
    const antes = lerEventos(a.spec)
    expect((await abandonar(a.spec, 1)).codigo).toBe(1)
    expect(lerEventos(a.spec)).toEqual(antes)
  })

  it('sem a trava da máquina, ou com o registro ilegível, o comando faz o que fez e avisa que o registro se perdeu', async () => {
    const a = await andares([1, 2])
    await passa(partida(a.spec, 1, '2'))
    const trava = await travaDaMaquinaNaMao(a.spec)
    const solta = await abandonar(a.spec, 1, { prazoDaMaquinaMs: 300 })
    await trava.soltar()
    expect(solta.codigo, solta.texto).toBe(0)
    expect(solta.texto).toContain('\nO registro de tempo se perdeu: RECUSADO: outro comando está com a máquina.')
    writeFileSync(caminhoDoTempo(a.spec), '{\n')
    const ilegivel = `${caminhoDoTempo(a.spec)} não se lê. Conserte a linha que não é JSON, ou apague o arquivo para recomeçar a conta`
    const partiu = await passa(partida(a.spec, 1, '2'))
    expect(partiu.texto).toContain(`\nO registro de tempo se perdeu: ${ilegivel}`)
    expect(tempo(a.spec, 'exemplo')).toEqual({ codigo: 1, texto: `RECUSADO: ${ilegivel}` })
  })

  it('o registro com mais de 90 dias sai na gravação seguinte, e o de 90 fica (RF16.4)', async () => {
    const a = await andares([])
    const dia = 24 * 60 * 60 * 1000
    const agora = as('10:00')
    const gravar = (atras: number) => expect(anotar(a.spec, { dono: 'exemplo', linha: atras, evento: 'encontro' }, new Date(agora.getTime() - atras * dia))).toBe('')
    gravar(91)
    gravar(90)
    expect(lerEventos(a.spec).map((evento) => evento.linha)).toEqual([91, 90])
    gravar(0)
    expect(lerEventos(a.spec).map((evento) => evento.linha)).toEqual([90, 0])
  })

  it('sem registro, ou com intervalo que não se lê, é recusa; o comando pede a funcionalidade', async () => {
    const a = await andares([])
    expect(tempo(a.spec, 'exemplo')).toEqual({ codigo: 1, texto: 'RECUSADO: não há registro de tempo de exemplo' })
    anotar(a.spec, { dono: 'exemplo', linha: 1, evento: 'partida', tarefa: 2 }, as('10:00'))
    const ilegivel = (texto: string) => `RECUSADO: "${texto}" não é um intervalo: use <de>..<ate>, com data e hora (2027-01-01T18:00..2027-01-02T08:00)`
    for (const descontar of ['ontem..hoje', '2027-01-02T11:00..2027-01-02T10:00', '2027-01-02T10:00', '']) {
      expect(tempo(a.spec, 'exemplo', { descontar }).texto).toBe(ilegivel(descontar))
    }
    const uso = { codigo: 1, texto: 'RECUSADO: use `tempo <funcionalidade> [--descontar <de>..<ate>]`' }
    expect(executarTempo(a.spec, [])).toEqual(uso)
    expect(executarTempo(a.spec, ['exemplo', '--de', 'x'])).toEqual(uso)
    expect(executarTempo(a.spec, ['exemplo', '--descontar', 'x']).texto).toBe(ilegivel('x'))
    expect(executarTempo(a.spec, ['exemplo']).codigo).toBe(0)
    const noite = '2027-01-01T18:00..2027-01-02T08:00'
    expect(executarTempo(a.spec, ['exemplo', '--descontar', noite]).codigo).toBe(0)
    expect(executarTempo(a.spec, ['exemplo', '--descontar', noite, '--descontar', noite])).toEqual({
      codigo: 1,
      texto: 'RECUSADO: o `--descontar` só vale uma vez: use `tempo <funcionalidade> [--descontar <de>..<ate>]`',
    })
  })
})

describe('a soma', () => {
  const evento = (hora: string, campos: Partial<Evento>): Evento => ({ quando: as(hora).toISOString(), dono: 'a', linha: 1, evento: 'partida', tarefa: null, correcao: null, presas: [], prontas: [], ...campos })
  const minutos = (ms: number) => ms / 60_000
  const ler = (eventos: Evento[], agora: string, desconto: [number, number] | null = null) => somar(eventos, 'a', as(agora).getTime(), desconto)?.linhas.map(({ tarefa, correcao, outra, parada }) => ({
    tarefa: minutos(tarefa),
    correcao: minutos(correcao),
    outra: minutos(outra),
    parada: Object.fromEntries(Object.entries(parada).map(([motivo, ms]) => [motivo, minutos(ms)])),
  }))

  it('a linha de outra spec é "outra spec", a da avulsa é correção, e o evento alheio não muda o motivo', () => {
    const eventos = [
      evento('09:00', { dono: 'b', linha: 2, tarefa: 1 }),
      evento('10:00', { tarefa: 2, prontas: [3] }),
      evento('10:10', { dono: 'avulsa', linha: 3, evento: 'avulsa', correcao: 'v' }),
      evento('10:30', { dono: 'b', linha: 2, evento: 'encontro', presas: [{ numero: 9, motivo: 'segurada' }] }),
    ]
    expect(ler(eventos, '11:00')).toEqual([
      { tarefa: 60, correcao: 0, outra: 0, parada: {} },
      { tarefa: 0, correcao: 0, outra: 30, parada: { 'tarefa pronta sem partir': 30 } },
      { tarefa: 0, correcao: 50, outra: 0, parada: { 'tarefa pronta sem partir': 10 } },
    ])
  })

  it('o `fechar`, se é o último da spec, encerra a conta; o que vem depois dele não entra', () => {
    const eventos = [
      evento('10:00', { tarefa: 2 }),
      evento('10:30', { evento: 'encontro' }),
      evento('10:40', { linha: null, evento: 'fechar' }),
      evento('11:00', { dono: 'b', tarefa: 1 }),
    ]
    expect(ler(eventos, '12:00')?.[0]).toEqual({ tarefa: 30, correcao: 0, outra: 0, parada: { 'sem tarefa pendente': 10 } })
    expect(somar(eventos, 'a', as('12:00').getTime())?.ate).toBe(as('10:40').getTime())
    expect(somar(eventos, 'c', 0)).toBeNull()
  })

  it('o desconto que começa num intervalo e acaba em outro sai só do que ele cobre de cada um (RF16.3)', () => {
    const eventos = [
      evento('10:00', { tarefa: 2 }),
      evento('10:20', { linha: 2, correcao: 'x' }),
      evento('10:40', { linha: 3, tarefa: 3 }),
      evento('11:00', { linha: 3, evento: 'encontro' }),
    ]
    // De 10:30 a 10:50: nada do primeiro intervalo, 10 min do segundo, 10 do terceiro e nada do último.
    expect(ler(eventos, '11:20', [as('10:30').getTime(), as('10:50').getTime()])).toEqual([
      { tarefa: 60, correcao: 0, outra: 0, parada: {} },
      { tarefa: 0, correcao: 40, outra: 0, parada: { 'sem tarefa pendente': 20 } },
      { tarefa: 10, correcao: 0, outra: 0, parada: { 'sem tarefa pendente': 50 } },
    ])
  })

  it('o intervalo se lê com data e hora, e o fim vem depois', () => {
    expect(lerIntervalo('2027-01-02T10:00..2027-01-02T11:00')).toEqual([as('10:00').getTime(), as('11:00').getTime()])
    expect(lerIntervalo('2027-01-02T10:00..2027-01-02T10:00')).toBeUndefined()
  })
})
