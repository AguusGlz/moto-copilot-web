import { expect, test } from 'vitest'
import { chatReducer, initialChatState, type ChatAction } from './reducer'

const message = { clientMessageId: 'm1', content: 'Hola' }
const play = (...actions: ChatAction[]) => actions.reduce(chatReducer, initialChatState)
const send: ChatAction = { type: 'send', message }

test('enviar muestra el mensaje enseguida', () => {
  expect(play(send)).toMatchObject({ status: 'sending', message, text: '' })
})

test('recibir va sumando texto', () => {
  const state = play(send, { type: 'receive', text: 'Uno ' }, { type: 'receive', text: 'dos' })
  expect(state).toMatchObject({ status: 'streaming', text: 'Uno dos' })
})

test('completar deja libre el chat y guarda la respuesta para anunciarla', () => {
  const state = play(send, { type: 'receive', text: 'Listo' }, { type: 'complete' })
  expect(state).toEqual({ ...initialChatState, answer: 'Listo' })
})

test('una falla conserva el mensaje y lo recibido', () => {
  const state = play(send, { type: 'receive', text: 'Uno' }, { type: 'fail', code: 'NETWORK' })
  expect(state).toMatchObject({ status: 'error', errorCode: 'NETWORK', message, text: 'Uno' })
})

test('detener deja libre el chat', () => {
  expect(play(send, { type: 'receive', text: 'Uno' }, { type: 'stop' })).toEqual(initialChatState)
})

test('reintentar usa el mismo identificador y empieza de cero', () => {
  const failed = play(send, { type: 'receive', text: 'Uno' }, { type: 'fail', code: 'NETWORK' })
  const state = chatReducer(failed, { type: 'send', message: failed.message ?? message })
  expect(state).toEqual({ ...initialChatState, status: 'sending', message })
})
