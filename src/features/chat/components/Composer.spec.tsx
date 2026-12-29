import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Composer } from './Composer'

const input = () => screen.getByRole('textbox', { name: 'Tu mensaje' })
const accept = () => vi.fn<(content: string) => boolean>(() => true)

test('Enter envía y Shift+Enter agrega una línea', async () => {
  const onSend = accept()
  render(<Composer busy={false} onSend={onSend} />)
  await userEvent.type(input(), 'Uno{Shift>}{Enter}{/Shift}dos{Enter}')
  expect(onSend).toHaveBeenCalledExactlyOnceWith('Uno\ndos')
  expect(input()).toHaveValue('')
})

test('Enter no envía mientras se compone una letra', () => {
  const onSend = accept()
  render(<Composer busy={false} onSend={onSend} />)
  fireEvent.change(input(), { target: { value: 'に' } })
  fireEvent.keyDown(input(), { key: 'Enter', isComposing: true })
  expect(onSend).not.toHaveBeenCalled()
})

test('un texto solo con espacios no se envía', async () => {
  const onSend = accept()
  render(<Composer busy={false} onSend={onSend} />)
  await userEvent.type(input(), '   {Enter}')
  await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))
  expect(onSend).not.toHaveBeenCalled()
})

test('si no se acepta, el texto no se pierde', async () => {
  render(<Composer busy={false} onSend={() => false} />)
  await userEvent.type(input(), 'Hola{Enter}')
  expect(input()).toHaveValue('Hola')
})

test('durante la respuesta, Enviar pasa a Detener y se puede ir escribiendo', async () => {
  const onSend = accept()
  const onStop = vi.fn()
  render(<Composer busy onSend={onSend} onStop={onStop} />)
  await userEvent.type(input(), 'Otra{Enter}')
  expect(onSend).not.toHaveBeenCalled()
  expect(input()).toHaveValue('Otra')
  await userEvent.click(screen.getByRole('button', { name: 'Detener' }))
  expect(onStop).toHaveBeenCalledOnce()
})

test('un doble clic envía una vez y no detiene la respuesta', async () => {
  const onStop = vi.fn()
  const onSend = vi.fn<(content: string) => boolean>(() => {
    view.rerender(<Composer busy onSend={onSend} onStop={onStop} />)
    return true
  })
  const view = render(<Composer busy={false} onSend={onSend} onStop={onStop} />)
  await userEvent.type(input(), 'Hola')
  await userEvent.dblClick(screen.getByRole('button', { name: 'Enviar' }))
  expect(onSend).toHaveBeenCalledOnce()
  expect(onStop).not.toHaveBeenCalled()
})
