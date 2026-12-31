import { useLayoutEffect, useRef, type RefObject } from 'react'

const MARGIN_PX = 48

/**
 * Sigue el final de una lista que crece, salvo que el usuario haya subido a leer.
 *
 * Con un `jumpKey` nuevo baja siempre: por ejemplo, al enviar un mensaje.
 */
export function useStickToBottom(
  ref: RefObject<HTMLElement | null>,
  content: unknown,
  jumpKey: unknown,
): { onScroll: () => void } {
  const atBottom = useRef(true)
  const lastJump = useRef(jumpKey)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    if (jumpKey && jumpKey !== lastJump.current) atBottom.current = true
    lastJump.current = jumpKey
    if (atBottom.current) element.scrollTop = element.scrollHeight
  }, [ref, content, jumpKey])

  return {
    onScroll: () => {
      const element = ref.current
      if (!element) return
      atBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < MARGIN_PX
    },
  }
}
