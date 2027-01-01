import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Message } from './Message'

test('HTML is shown as text', () => {
  const { container } = render(
    <Message role="assistant" content="Look at <img src=x onerror=alert(1)> this" />,
  )
  expect(screen.getByText(/<img src=x onerror=alert\(1\)>/)).toBeVisible()
  expect(container.querySelector('img')).toBeNull()
})

test('images and links stay as text', () => {
  const { container } = render(
    <Message
      role="assistant"
      content={'![Photo](https://example.com/a.png) and [the sheet](https://example.com)'}
    />,
  )
  expect(container).toHaveTextContent('Photo and the sheet')
  expect(container.querySelector('img, a')).toBeNull()
})

test('formats lists and tables', () => {
  render(<Message role="assistant" content={'- One\n- Two\n\n| A | B |\n|---|---|\n| 1 | 2 |'} />)
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(screen.getByRole('table')).toBeVisible()
})

test('the user message is not interpreted', () => {
  render(<Message role="user" content="**Hello**" />)
  expect(screen.getByText('**Hello**')).toBeVisible()
})

test('says so if the answer was stopped', () => {
  render(<Message role="assistant" content="One" stopped />)
  expect(screen.getByText('Answer stopped')).toBeVisible()
})
