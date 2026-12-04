// A cópia como era no serviço do aluno.
function envioDaTentativa(tentativa: { enviadaEm: Date | null }): { enviadaEm: Date | null } {
  return { enviadaEm: tentativa.enviadaEm }
}

export const usa = envioDaTentativa
