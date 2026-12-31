const listeners = new Set<() => void>()
let width = 1280

/** jsdom does not implement `matchMedia`. This version only understands `(max-width: Npx)`. */
function matches(query: string): boolean {
  const max = /^\(max-width: (\d+)px\)$/.exec(query)?.[1]
  if (max === undefined) throw new Error(`Query not supported in tests: ${query}`)
  return width <= Number(max)
}

window.matchMedia = (query) =>
  ({
    get matches() {
      return matches(query)
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }) as unknown as MediaQueryList

export function setViewportWidth(value: number): void {
  width = value
  listeners.forEach((listener) => {
    listener()
  })
}
