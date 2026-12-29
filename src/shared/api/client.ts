import { ApiError, NETWORK, readProblem } from './problem'

/** `fetch` que convierte cualquier falla en `ApiError`. Cancelar no es una falla. */
export async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch (error) {
    if (init?.signal?.aborted) throw error
    throw new ApiError(NETWORK)
  }
  if (!response.ok) throw await readProblem(response)
  return response
}

export function postJson(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: signal ?? null,
  })
}
