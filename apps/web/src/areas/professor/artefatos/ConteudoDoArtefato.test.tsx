// @vitest-environment jsdom
import { conteudoDeAtividadeSchema } from '@educa/shared'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setupScreen } from '../../../__fixtures__/render-screen'
import { citacoesDoConteudo, ConteudoDoArtefato } from './ConteudoDoArtefato'

/**
 * A linha da habilidade da questão no documento aberto sem quem a desenhe (classificacao-bncc, 11.0): o artefato aberto passa a troca (`habilidadeDaQuestao`), e o conteúdo usado sem ela, fora da conversa, diz a habilidade
 * ou "Sem habilidade", como a 10.0 decidiu. O que a tela do artefato faz com a troca é de `TrocaDeHabilidade.test.tsx`.
 */
setupScreen()

const MATERIAL = '0197a1c0-0000-7000-8000-000000000300'
const conteudo = conteudoDeAtividadeSchema.parse({
  tipo: 'atividade_objetiva',
  titulo: 'Atividade 1',
  questoes: [
    { enunciado: 'Qual a massa de CO₂?', alternativas: ['44 g', '88 g', '24 g', '12 g'], gabarito: 1, habilidade: { codigo: 'EM13CNT101', descricao: 'Analisar as transformações em sistemas.' }, citacao: { materialId: MATERIAL, pagina: 2, trecho: 'Na combustão completa.' }, explicacao: 'Porque sim.' },
    { enunciado: 'Qual o reagente limitante?', alternativas: ['O2', 'H2O', 'H2', 'Nenhum'], gabarito: 2, habilidade: null, citacao: { materialId: MATERIAL, pagina: 5, trecho: 'O limitante acaba primeiro.' }, explicacao: 'Porque sim.' },
  ],
})

describe('a habilidade da questão no conteúdo sem a troca', () => {
  it('diz o código e o texto da habilidade, e "Sem habilidade" na questão que não tem', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} />)
    expect(screen.getByText(/Habilidade EM13CNT101:/)).toBeTruthy()
    expect(screen.getByText('Analisar as transformações em sistemas.', { exact: false })).toBeTruthy()
    expect(screen.getAllByText('Sem habilidade')).toHaveLength(1)
  })

  it('com quem desenhe a linha, é ele que a desenha e a linha simples não aparece', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} habilidadeDaQuestao={(_, indice) => <p>Troca da questão {indice + 1}</p>} />)
    expect(screen.getByText('Troca da questão 1')).toBeTruthy()
    expect(screen.getByText('Troca da questão 2')).toBeTruthy()
    expect(screen.queryByText(/Habilidade EM13CNT101:/)).toBeNull()
    expect(screen.queryByText('Sem habilidade')).toBeNull()
  })
})

/**
 * O gabarito efetivo na visualização do artefato (correcao-e-atencao, 9.0; Tech Spec, seção 5.7): a questão 1 teve o gabarito corrigido de B para D, e a 2 não. A alternativa certa é a efetiva, a anterior aparece riscada e dita em
 * texto, e a explicação da questão corrigida diz que foi escrita para o gabarito anterior; a outra questão não ganha marca nenhuma.
 */
describe('o gabarito efetivo e a explicação escrita para o gabarito anterior', () => {
  const correcao = { questao: 1, anterior: 1, alternativa: 3, corrigidoPor: { nome: 'Professora Sintética Helena' }, corrigidoEm: '2026-12-01T13:40:00.000Z' }
  const questaoDe = (enunciado: RegExp) => screen.getByText(enunciado).closest('li') as HTMLElement
  const alternativaDe = (questao: HTMLElement, texto: string) => within(questao).getByText(texto).closest('li') as HTMLElement

  it('marca a alternativa efetiva como Gabarito, risca a anterior com o texto "Gabarito anterior", diz quem corrigiu e quando, e marca a explicação da questão corrigida', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[3, 2]} correcoesDoGabarito={[correcao]} />)
    const corrigida = questaoDe(/Qual a massa de CO₂\?/)
    // D (12 g) é a certa agora; B (88 g) é a que o modelo escreveu, riscada e dita em texto; as outras não levam marca.
    expect(alternativaDe(corrigida, '12 g').textContent).toMatch(/Gabarito$/)
    expect(alternativaDe(corrigida, '12 g').textContent).not.toContain('Gabarito anterior')
    expect(within(corrigida).getByText('12 g').className).not.toContain('line-through')
    expect(alternativaDe(corrigida, '88 g').textContent).toContain('Gabarito anterior')
    expect(within(corrigida).getByText('88 g').className).toContain('line-through')
    for (const outra of ['44 g', '24 g']) {
      expect(alternativaDe(corrigida, outra).textContent).not.toContain('Gabarito')
      expect(within(corrigida).getByText(outra).className).not.toContain('line-through')
    }
    expect(corrigida.textContent).toMatch(/Gabarito corrigido de B para D por Professora Sintética Helena em 01\/12\/2026/)
    expect(corrigida.textContent).toContain('Explicação (escrita para o gabarito anterior): Porque sim.')
  })

  it('a questão que ninguém corrigiu, na mesma atividade, não ganha marca: a certa é a do conteúdo, nada riscado, nenhuma frase de correção e a explicação sem aviso', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[3, 2]} correcoesDoGabarito={[correcao]} />)
    const intacta = questaoDe(/Qual o reagente limitante\?/)
    expect(alternativaDe(intacta, 'H2').textContent).toMatch(/Gabarito$/)
    expect(intacta.textContent).not.toContain('Gabarito anterior')
    expect(intacta.textContent).not.toContain('Gabarito corrigido')
    expect(intacta.textContent).toContain('Explicação: Porque sim.')
    expect(intacta.textContent).not.toContain('escrita para o gabarito anterior')
    expect(within(intacta).getByText('Nenhum').className).not.toContain('line-through')
  })

  it('com correções em duas questões, cada uma diz a própria frase: as letras, o autor e a data da sua correção, e nada da outra', () => {
    const daSegunda = { questao: 2, anterior: 2, alternativa: 0, corrigidoPor: { nome: 'Professor Sintético Marcos' }, corrigidoEm: '2026-12-02T03:10:00.000Z' }
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[3, 0]} correcoesDoGabarito={[correcao, daSegunda]} />)
    const primeira = questaoDe(/Qual a massa de CO₂\?/)
    const segunda = questaoDe(/Qual o reagente limitante\?/)
    expect(primeira.textContent).toMatch(/Gabarito corrigido de B para D por Professora Sintética Helena em 01\/12\/2026/)
    expect(primeira.textContent).not.toContain('Marcos')
    expect(segunda.textContent).toMatch(/Gabarito corrigido de C para A por Professor Sintético Marcos em 02\/12\/2026/)
    expect(segunda.textContent).not.toContain('Helena')
  })

  it('a questão corrigida duas vezes (B → D → C) diz "de B para C", a letra do gabarito do modelo, que é a da alternativa riscada e a da explicação; o autor e a data são os da última', () => {
    const paraC = { questao: 1, anterior: 3, alternativa: 2, corrigidoPor: { nome: 'Professor Sintético Marcos' }, corrigidoEm: '2026-12-02T03:10:00.000Z' }
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[2, 2]} correcoesDoGabarito={[correcao, paraC]} />)
    const corrigida = questaoDe(/Qual a massa de CO₂\?/)
    expect(corrigida.textContent).toMatch(/Gabarito corrigido de B para C por Professor Sintético Marcos em 02\/12\/2026/)
    expect(corrigida.textContent).not.toContain('de D para C')
    expect(alternativaDe(corrigida, '88 g').textContent).toContain('Gabarito anterior')
    expect(alternativaDe(corrigida, '24 g').textContent).toMatch(/Gabarito$/)
    expect(alternativaDe(corrigida, '12 g').textContent).not.toContain('Gabarito')
  })

  it('o autor eliminado da escola vem sem nome, e a frase continua; o gabarito que voltou ao do conteúdo (B → D → B) não tem marca nem frase', () => {
    const { rerender } = render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[3, 2]} correcoesDoGabarito={[{ ...correcao, corrigidoPor: null }]} />)
    expect(questaoDe(/Qual a massa de CO₂\?/).textContent).toMatch(/Gabarito corrigido de B para D em 01\/12\/2026/)
    rerender(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[1, 2]} correcoesDoGabarito={[correcao, { ...correcao, anterior: 3, alternativa: 1 }]} />)
    const voltou = questaoDe(/Qual a massa de CO₂\?/)
    expect(voltou.textContent).not.toContain('Gabarito anterior')
    expect(voltou.textContent).not.toContain('Gabarito corrigido')
    expect(voltou.textContent).toContain('Explicação: Porque sim.')
  })

  it('com o interruptor do gabarito desligado, a alternativa anterior, a frase e a explicação não aparecem (a atividade sai limpa para projetar)', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} comGabarito={false} gabaritoEfetivo={[3, 2]} correcoesDoGabarito={[correcao]} />)
    expect(screen.queryByText(/Gabarito/)).toBeNull()
    expect(screen.queryByText(/Explicação/)).toBeNull()
    expect(within(questaoDe(/Qual a massa de CO₂\?/)).getByText('88 g').className).not.toContain('line-through')
  })
  it('sem o gabarito efetivo (a conversa, o conteúdo de antes) vale o do conteúdo: a certa marcada, nada riscado, nenhuma frase, e a explicação sem aviso', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} />)
    const primeira = questaoDe(/Qual a massa de CO₂\?/)
    expect(alternativaDe(primeira, '88 g').textContent).toMatch(/Gabarito$/)
    expect(primeira.textContent).not.toContain('Gabarito anterior')
    expect(primeira.textContent).not.toContain('Gabarito corrigido')
    expect(primeira.textContent).toContain('Explicação: Porque sim.')
    expect(within(primeira).getByText('88 g').className).not.toContain('line-through')
  })

  it('o efetivo que difere do conteúdo sem correção na lista (dado inconsistente) marca o gabarito e não escreve a frase nem quebra', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[3, 2]} correcoesDoGabarito={[]} />)
    const corrigida = questaoDe(/Qual a massa de CO₂\?/)
    expect(alternativaDe(corrigida, '12 g').textContent).toMatch(/Gabarito$/)
    expect(corrigida.textContent).not.toContain('Gabarito corrigido')
  })
  it('a alternativa certa é a efetiva, em verde e com a letra; a anterior, riscada e sem a cor da certa; a que ninguém marcou, sem nenhuma das duas', () => {
    render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} gabaritoEfetivo={[3, 2]} correcoesDoGabarito={[correcao]} />)
    const corrigida = questaoDe(/Qual a massa de CO₂\?/)
    expect(alternativaDe(corrigida, '12 g').className).toContain('bg-ok-cx')
    expect(alternativaDe(corrigida, '12 g').textContent).toMatch(/^d\)/)
    expect(alternativaDe(corrigida, '88 g').className).not.toContain('bg-ok-cx')
    expect(alternativaDe(corrigida, '44 g').textContent).toMatch(/^a\)/)
    expect(alternativaDe(corrigida, '44 g').className).not.toContain('bg-ok-cx')
  })
})

describe('o conteúdo resumido (a resposta dentro da conversa)', () => {
  it('traz o enunciado e a página de cada questão, e nada do que é do documento aberto: alternativas, gabarito, explicação, habilidade e miniatura; aberto, traz tudo e a questão é um cartão', () => {
    const { container, rerender } = render(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} resumido />)
    const resumida = screen.getByText(/Qual a massa de CO₂\?/).closest('li') as HTMLElement
    expect(resumida.className).not.toContain('rounded-cartao')
    expect(screen.queryByText('88 g')).toBeNull()
    expect(screen.queryByText('Gabarito', { exact: true })).toBeNull()
    expect(screen.queryByText(/Explicação/)).toBeNull()
    expect(screen.queryByText(/Habilidade EM13CNT101:/)).toBeNull()
    expect(container.querySelector('figure')).toBeNull()
    rerender(<ConteudoDoArtefato conteudo={conteudo} materiais={{}} />)
    const aberta = screen.getByText(/Qual a massa de CO₂\?/).closest('li') as HTMLElement
    expect(aberta.className).toContain('rounded-cartao')
    expect(screen.getByText('88 g')).toBeTruthy()
    expect(container.querySelectorAll('figure').length).toBeGreaterThanOrEqual(2)
  })
})

/** O resumo do resultado da ferramenta e da conversa (assistente-e-papel-na-discursiva, 9.0): a atividade com discursiva, ou só a rubrica, não sai vazia. */
describe('as discursivas no resumo e nas fontes', () => {
  const citacao = { materialId: MATERIAL, pagina: 9, trecho: 'A massa se conserva.' }
  const rubrica = { criterios: [{ nome: 'Argumento', niveis: [{ nome: '0', descricao: 'Não argumenta.' }, { nome: '1', descricao: 'Argumenta.' }] }] }
  const discursiva = { formato: 'discursiva' as const, habilidade: null, limiteDeCaracteres: 800, rubrica }
  const mista = conteudoDeAtividadeSchema.parse({ ...conteudo, discursivas: [{ ...discursiva, enunciado: 'Explique a conservação.', citacao }, { ...discursiva, enunciado: 'Explique o limitante.' }] })
  const doResumo = () => Array.from(document.querySelectorAll('[data-discursiva-no-resumo]'))

  it('o resumo mostra cada discursiva depois das objetivas, numerada, com a página; a sem página na atividade é a escrita à mão, e nada se diz dela', () => {
    render(<ConteudoDoArtefato conteudo={mista} materiais={{}} resumido />)
    expect(doResumo().map((item) => item.textContent)).toEqual([expect.stringMatching(/^3\. Explique a conservação\. Fonte: .*p\. 9$/), '4. Explique o limitante. '])
  })

  it('no artefato do cartão Rubrica, sem objetiva, o resumo diz a falta da página só onde falta', () => {
    const soRubrica = conteudoDeAtividadeSchema.parse({ ...conteudo, questoes: [], discursivas: [{ ...discursiva, enunciado: 'Explique o limitante.' }, { ...discursiva, enunciado: 'Explique a conservação.', citacao }] })
    render(<ConteudoDoArtefato conteudo={soRubrica} materiais={{}} resumido />)
    expect(doResumo().map((item) => item.textContent)).toEqual(['1. Explique o limitante. Rubrica sem página do material', expect.stringMatching(/^2\. Explique a conservação\. Fonte: .*p\. 9$/)])
  })

  it('no documento aberto a discursiva é do editor: o conteúdo não a repete', () => {
    render(<ConteudoDoArtefato conteudo={mista} materiais={{}} />)
    expect(doResumo()).toHaveLength(0)
    expect(screen.queryByText('Explique a conservação.', { exact: false })).toBeNull()
  })

  it('as fontes contam a página citada pela discursiva, depois das das questões; a sem citação não entra', () => {
    expect(citacoesDoConteudo(mista).map((item) => item.pagina)).toEqual([2, 5, 9])
  })
})
