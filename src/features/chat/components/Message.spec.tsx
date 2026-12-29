import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Message } from './Message'

test('el HTML se muestra como texto', () => {
  const { container } = render(
    <Message role="assistant" content="Mirá <img src=x onerror=alert(1)> esto" />,
  )
  expect(screen.getByText(/<img src=x onerror=alert\(1\)>/)).toBeVisible()
  expect(container.querySelector('img')).toBeNull()
})

test('las imágenes y los enlaces quedan como texto', () => {
  const { container } = render(
    <Message
      role="assistant"
      content={'![Foto](https://example.com/a.png) y [la ficha](https://example.com)'}
    />,
  )
  expect(container).toHaveTextContent('Foto y la ficha')
  expect(container.querySelector('img, a')).toBeNull()
})

test('da formato a listas y tablas', () => {
  render(<Message role="assistant" content={'- Uno\n- Dos\n\n| A | B |\n|---|---|\n| 1 | 2 |'} />)
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(screen.getByRole('table')).toBeVisible()
})

test('el mensaje del usuario no se interpreta', () => {
  render(<Message role="user" content="**Hola**" />)
  expect(screen.getByText('**Hola**')).toBeVisible()
})

test('avisa si la respuesta quedó detenida', () => {
  render(<Message role="assistant" content="Uno" stopped />)
  expect(screen.getByText('Respuesta detenida')).toBeVisible()
})
