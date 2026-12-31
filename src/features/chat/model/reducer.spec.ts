import { expect, test } from 'vitest'
import { chatReducer, initialChatState, type ChatAction } from './reducer'

const message = { clientMessageId: 'm1', content: 'Hello' }
const play = (...actions: ChatAction[]) => actions.reduce(chatReducer, initialChatState)
const send: ChatAction = { type: 'send', message }

test('sending shows the message right away', () => {
  expect(play(send)).toMatchObject({ status: 'sending', message, text: '' })
})

test('receiving keeps adding text', () => {
  const state = play(send, { type: 'receive', text: 'One ' }, { type: 'receive', text: 'two' })
  expect(state).toMatchObject({ status: 'streaming', text: 'One two' })
})

test('completing frees the chat and keeps the answer to announce it', () => {
  const state = play(send, { type: 'receive', text: 'Done' }, { type: 'complete' })
  expect(state).toEqual({ ...initialChatState, answer: 'Done' })
})

test('a failure keeps the message and what arrived', () => {
  const state = play(send, { type: 'receive', text: 'One' }, { type: 'fail', code: 'NETWORK' })
  expect(state).toMatchObject({ status: 'error', errorCode: 'NETWORK', message, text: 'One' })
})

test('stopping frees the chat', () => {
  expect(play(send, { type: 'receive', text: 'One' }, { type: 'stop' })).toEqual(initialChatState)
})

test('retrying uses the same identifier and starts from scratch', () => {
  const failed = play(send, { type: 'receive', text: 'One' }, { type: 'fail', code: 'NETWORK' })
  const state = chatReducer(failed, { type: 'send', message: failed.message ?? message })
  expect(state).toEqual({ ...initialChatState, status: 'sending', message })
})
