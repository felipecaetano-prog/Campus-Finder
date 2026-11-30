export type CodigoHttp = 400 | 401 | 403 | 404 | 409 | 422 | 429;

/** Erro de aplicação com código HTTP, como uma API real retornaria. */
export class AppError extends Error {
  readonly status: CodigoHttp;
  readonly campos?: Record<string, string>;

  constructor(status: CodigoHttp, message: string, campos?: Record<string, string>) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.campos = campos;
  }
}

export function mensagemErro(e: unknown): string {
  if (e instanceof Error) return e.message;
  return 'Ocorreu um erro inesperado.';
}

export type Resultado<T> = { dados: T; erro: null } | { dados: null; erro: Error };

/** Executa uma leitura de serviço e devolve o erro em vez de lançar. */
export function tentar<T>(fn: () => T): Resultado<T> {
  try {
    return { dados: fn(), erro: null };
  } catch (e) {
    return { dados: null, erro: e instanceof Error ? e : new Error(String(e)) };
  }
}
