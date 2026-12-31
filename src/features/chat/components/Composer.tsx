import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { useMediaQuery } from '../../../shared/lib/useMediaQuery'
import { Button } from '../../../shared/ui/Button'

/** The same limit the API enforces. */
const MAX_LENGTH = 4000

interface ComposerProps {
  busy: boolean
  /** Returns whether the message was accepted. If not, the text stays so it is not lost. */
  onSend: (content: string) => boolean
  onStop?: () => void
}

export function Composer({ busy, onSend, onStop }: ComposerProps) {
  const [content, setContent] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  // On a touch screen, focus would open the keyboard over the content.
  const touch = useMediaQuery('(max-width: 760px)')

  const send = () => {
    if (busy) return
    if (content.trim() && onSend(content)) setContent('')
    inputRef.current?.focus()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    // While an accent or an Asian character is being composed, Enter confirms it.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    send()
  }

  const onClick = (event: MouseEvent) => {
    if (!busy) send()
    // The second click of a double click on Send lands on Stop.
    else if (event.detail < 2) onStop?.()
  }

  return (
    <div className="shrink-0 px-6 pt-3 pb-4.5 max-[760px]:px-3">
      <div className="mx-auto flex max-w-190 items-end gap-1.5 rounded-[14px] border-[1.5px] border-soft bg-bg p-2 focus-within:border-red">
        <textarea
          ref={inputRef}
          autoFocus={!touch}
          aria-label="Your message"
          placeholder="Ask about motorcycles"
          rows={1}
          maxLength={MAX_LENGTH}
          value={content}
          onChange={(event) => {
            setContent(event.target.value)
          }}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 outline-none placeholder:text-soft"
        />
        <Button variant={busy ? 'outline' : 'primary'} onClick={onClick}>
          {busy && onStop ? 'Stop' : 'Send'}
        </Button>
      </div>
    </div>
  )
}
