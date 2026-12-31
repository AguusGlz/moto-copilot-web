import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { chatMessage } from '../../../test/server'
import { initialChatState, type ChatState } from '../model/reducer'
import { Thread } from './Thread'

const message = { clientMessageId: 'm1', content: 'Hola' }
const streaming = (text: string): ChatState => ({
  ...initialChatState,
  status: 'streaming',
  message,
  text,
})

/** jsdom no calcula tamaños: el contenido mide 1000 y la ventana, 200. */
function measure(element: HTMLElement) {
  vi.spyOn(element, 'scrollHeight', 'get').mockReturnValue(1000)
  vi.spyOn(element, 'clientHeight', 'get').mockReturnValue(200)
}

function renderThread(state: ChatState) {
  const props = { history: [], onRetry: vi.fn(), onAsk: vi.fn() }
  const view = render(<Thread {...props} state={state} />)
  const thread = screen.getByTestId('thread')
  measure(thread)
  return {
    thread,
    update: (next: ChatState) => {
      view.rerender(<Thread {...props} state={next} />)
    },
  }
}

test('sigue la respuesta si el usuario está al final', () => {
  const { thread, update } = renderThread(streaming('Uno'))
  update(streaming('Uno dos'))
  expect(thread.scrollTop).toBe(1000)
})

test('no mueve la pantalla si el usuario subió a leer', () => {
  const { thread, update } = renderThread(streaming('Uno'))
  thread.scrollTop = 100
  fireEvent.scroll(thread)
  update(streaming('Uno dos'))
  expect(thread.scrollTop).toBe(100)

  // Un mensaje nuevo sí lo lleva al final.
  update({ ...streaming(''), message: { ...message, clientMessageId: 'm2' } })
  expect(thread.scrollTop).toBe(1000)
})

test('el lector de pantalla anuncia la respuesta terminada, no cada palabra', () => {
  const { update } = renderThread(streaming('Uno'))
  const status = screen.getByRole('status')
  const during = status.textContent
  update(streaming('Uno dos'))
  expect(status.textContent).toBe(during)
  update({ ...initialChatState, answer: 'Uno dos' })
  expect(status).toHaveTextContent('Respuesta: Uno dos')
})

test('no repite el mensaje en curso si el servidor ya lo guardó', () => {
  const history = [
    chatMessage({ content: 'Anterior' }),
    chatMessage({ content: 'Hola', client_message_id: 'm1' }),
  ]
  render(<Thread history={history} state={streaming('Uno')} onRetry={vi.fn()} onAsk={vi.fn()} />)
  expect(screen.getByText('Anterior')).toBeVisible()
  expect(screen.getAllByText('Hola')).toHaveLength(1)
})

test('una falla se avisa y se puede reintentar', async () => {
  const onRetry = vi.fn()
  const state: ChatState = { ...streaming('Uno'), status: 'error', errorCode: 'NETWORK' }
  render(<Thread history={[]} state={state} onRetry={onRetry} onAsk={vi.fn()} />)
  expect(screen.getByRole('alert')).toHaveTextContent('Se cortó la conexión.')
  expect(screen.getByText('Uno')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
  expect(onRetry).toHaveBeenCalledOnce()
})
