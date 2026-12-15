import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { TASK_CATALOG } from '../tasks/index.js'

/**
 * A caracterização dos prompts (regra 30, item 6; X6, 1.1): o texto que cada tarefa manda ao modelo como instrução de
 * sistema, preso ao hash e à `versao` que o registro de consumo grava. Escrito e rodado verde **antes** de a tarefa
 * mover o que cada módulo faz ao concluir uma execução (o comando registrado), e vale igual depois: o comando não mexe
 * em prompt.
 *
 * Mudar um prompt muda o hash, e este teste fica vermelho até a `versao` da tarefa e a linha daqui irem juntas: é o que
 * impede a instrução de mudar sem que `consumo_ia` possa dizer "com que instrução a IA disse isso?".
 */
const PROMPTS_CARACTERIZADOS = {
  propor_ferramenta: { versao: '2026-12-14.1', sha256: 'f2a0bda72979ffc88f6092ccafa874577e396b7cc4bad6560ade2d1c37e4349c' },
  gerar_atividade_objetiva: { versao: '2026-12-13.1', sha256: '31516b63e5595f1dbbbbfb8d9b76c3b5d1513756b84f71aec95454a78bf9e1c9' },
  gerar_plano_de_aula: { versao: '2026-11-19.1', sha256: 'e9dc1c5c0b1366e647b9ae8304404aad6fa739e7cdd7616ecf4a3003b7336898' },
  adaptar_atividade: { versao: '2026-10-04.2', sha256: '511761286495398542f2c84a0167dc6c1469183a6a19db28aca3f0674024c846' },
  turno_do_tutor: { versao: '2026-10-22.1', sha256: '7154c8e6a8dea0d595729215960dcc201755cc16fb8559d97df67a843251764c' },
  relatorio_da_correcao: { versao: '2026-10-04.2', sha256: '563f38c01f1effd63bf0d27081879a40f7431b235bd9b21e56c97856c9966d6a' },
  resumo_do_analista: { versao: '2026-10-04.3', sha256: '6be7fca96f41c1f9708053c07bd03fc8ec22fc2e169806324117c21bb8899abd' },
  classificar_secoes: { versao: '2026-11-17.1', sha256: '84ab4e8f59f02fbda31e3a3cd530b8983d6717949f6f18fbf9edd02c67d4881e' },
  gerar_rubrica: { versao: '2026-12-13.5', sha256: '5b63b0caa731fad6fd0258b7d0ada13e23e1d3ab92474eb3c8517d3a9e914c7c' },
} as const

const sha256 = (texto: string): string => createHash('sha256').update(texto).digest('hex')

describe('os prompts caracterizados', () => {
  it('a tabela cobre toda tarefa do catálogo, e só elas', () => {
    expect(Object.keys(PROMPTS_CARACTERIZADOS).sort()).toEqual(Object.keys(TASK_CATALOG).sort())
  })

  it.each(Object.entries(TASK_CATALOG))('%s: a mensagem de sistema bate com o hash e a versão da tarefa', (nome, tarefa) => {
    const esperado = PROMPTS_CARACTERIZADOS[nome as keyof typeof PROMPTS_CARACTERIZADOS]
    expect({ versao: tarefa.prompt.versao, sha256: sha256(tarefa.prompt.sistema) }).toEqual(esperado)
  })
})
