export class Ficha {
  #envioDaTentativa(enviadaEm: Date | null): Date | null {
    return enviadaEm
  }

  ler(enviadaEm: Date | null): Date | null {
    return this.#envioDaTentativa(enviadaEm)
  }
}
