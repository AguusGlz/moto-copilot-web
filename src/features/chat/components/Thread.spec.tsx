import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { chatMessage } from '../../../test/server'
import { initialChatState, type ChatState } from '../model/reducer'
import { Thread } from './Thread'

const message = { clientMessageId: 'm1', content: 'Hello' }
const streaming = (text: string): ChatState => ({
  ...initialChatState,
  status: 'streaming',
  message,
  text,
})

/** jsdom does not compute sizes: the content measures 1000 and the window, 200. */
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

test('follows the answer if the user is at the end', () => {
  const { thread, update } = renderThread(streaming('One'))
  update(streaming('One two'))
  expect(thread.scrollTop).toBe(1000)
})

test('does not move the page if the user scrolled up to read', () => {
  const { thread, update } = renderThread(streaming('One'))
  thread.scrollTop = 100
  fireEvent.scroll(thread)
  update(streaming('One two'))
  expect(thread.scrollTop).toBe(100)

  // A new message does take them to the end.
  update({ ...streaming(''), message: { ...message, clientMessageId: 'm2' } })
  expect(thread.scrollTop).toBe(1000)
})

test('the screen reader announces the finished answer, not every word', () => {
  const { update } = renderThread(streaming('One'))
  const status = screen.getByRole('status')
  const during = status.textContent
  update(streaming('One two'))
  expect(status.textContent).toBe(during)
  update({ ...initialChatState, answer: 'One two' })
  expect(status).toHaveTextContent('Answer: One two')
})

test('does not repeat the message in progress if the server already saved it', () => {
  const history = [
    chatMessage({ content: 'Earlier' }),
    chatMessage({ content: 'Hello', client_message_id: 'm1' }),
  ]
  render(<Thread history={history} state={streaming('One')} onRetry={vi.fn()} onAsk={vi.fn()} />)
  expect(screen.getByText('Earlier')).toBeVisible()
  expect(screen.getAllByText('Hello')).toHaveLength(1)
})

test('a failure is reported and can be retried', async () => {
  const onRetry = vi.fn()
  const state: ChatState = { ...streaming('One'), status: 'error', errorCode: 'NETWORK' }
  render(<Thread history={[]} state={state} onRetry={onRetry} onAsk={vi.fn()} />)
  expect(screen.getByRole('alert')).toHaveTextContent('The connection was lost.')
  expect(screen.getByText('One')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(onRetry).toHaveBeenCalledOnce()
})
