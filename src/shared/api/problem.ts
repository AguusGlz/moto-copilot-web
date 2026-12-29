/** Error de la API o de la red. `code` es el de Problem Details. */
export class ApiError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, status = 0) {
    super(code)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

/** No hubo respuesta, o se cortó por la mitad. */
export const NETWORK = 'NETWORK'
export const UNKNOWN = 'UNKNOWN'

export function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError(NETWORK)
}

export async function readProblem(response: Response): Promise<ApiError> {
  // Un proxy puede contestar algo que no es JSON.
  const body: unknown = await response.json().catch(() => null)
  const code =
    typeof body === 'object' && body !== null && 'code' in body && typeof body.code === 'string'
      ? body.code
      : UNKNOWN
  return new ApiError(code, response.status)
}
