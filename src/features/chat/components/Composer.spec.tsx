import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Composer } from './Composer'

const input = () => screen.getByRole('textbox', { name: 'Your message' })
const accept = () => vi.fn<(content: string) => boolean>(() => true)

test('Enter sends and Shift+Enter adds a line', async () => {
  const onSend = accept()
  render(<Composer busy={false} onSend={onSend} />)
  await userEvent.type(input(), 'One{Shift>}{Enter}{/Shift}two{Enter}')
  expect(onSend).toHaveBeenCalledExactlyOnceWith('One\ntwo')
  expect(input()).toHaveValue('')
})

test('Enter does not send while a character is being composed', () => {
  const onSend = accept()
  render(<Composer busy={false} onSend={onSend} />)
  fireEvent.change(input(), { target: { value: 'に' } })
  fireEvent.keyDown(input(), { key: 'Enter', isComposing: true })
  expect(onSend).not.toHaveBeenCalled()
})

test('a text with only spaces is not sent', async () => {
  const onSend = accept()
  render(<Composer busy={false} onSend={onSend} />)
  await userEvent.type(input(), '   {Enter}')
  await userEvent.click(screen.getByRole('button', { name: 'Send' }))
  expect(onSend).not.toHaveBeenCalled()
})

test('if it is not accepted, the text is not lost', async () => {
  render(<Composer busy={false} onSend={() => false} />)
  await userEvent.type(input(), 'Hello{Enter}')
  expect(input()).toHaveValue('Hello')
})

test('during the answer, Send becomes Stop and typing is still possible', async () => {
  const onSend = accept()
  const onStop = vi.fn()
  render(<Composer busy onSend={onSend} onStop={onStop} />)
  await userEvent.type(input(), 'Another{Enter}')
  expect(onSend).not.toHaveBeenCalled()
  expect(input()).toHaveValue('Another')
  await userEvent.click(screen.getByRole('button', { name: 'Stop' }))
  expect(onStop).toHaveBeenCalledOnce()
})

test('a double click sends once and does not stop the answer', async () => {
  const onStop = vi.fn()
  const onSend = vi.fn<(content: string) => boolean>(() => {
    view.rerender(<Composer busy onSend={onSend} onStop={onStop} />)
    return true
  })
  const view = render(<Composer busy={false} onSend={onSend} onStop={onStop} />)
  await userEvent.type(input(), 'Hello')
  await userEvent.dblClick(screen.getByRole('button', { name: 'Send' }))
  expect(onSend).toHaveBeenCalledOnce()
  expect(onStop).not.toHaveBeenCalled()
})
