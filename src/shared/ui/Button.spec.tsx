import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Button } from './Button'

test('no envía un formulario si no se lo piden', () => {
  render(<Button>Fuentes</Button>)
  expect(screen.getByRole('button', { name: 'Fuentes' })).toHaveAttribute('type', 'button')
})

test('avisa el clic, salvo que esté deshabilitado', async () => {
  const onClick = vi.fn()
  const { rerender } = render(<Button onClick={onClick}>Enviar</Button>)
  await userEvent.click(screen.getByRole('button'))
  rerender(
    <Button onClick={onClick} disabled>
      Enviar
    </Button>,
  )
  await userEvent.click(screen.getByRole('button'))
  expect(onClick).toHaveBeenCalledTimes(1)
})
