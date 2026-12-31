import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Button } from './Button'

test('does not submit a form unless asked to', () => {
  render(<Button>Sources</Button>)
  expect(screen.getByRole('button', { name: 'Sources' })).toHaveAttribute('type', 'button')
})

test('reports the click, unless it is disabled', async () => {
  const onClick = vi.fn()
  const { rerender } = render(<Button onClick={onClick}>Send</Button>)
  await userEvent.click(screen.getByRole('button'))
  rerender(
    <Button onClick={onClick} disabled>
      Send
    </Button>,
  )
  await userEvent.click(screen.getByRole('button'))
  expect(onClick).toHaveBeenCalledTimes(1)
})
