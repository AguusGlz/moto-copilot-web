import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from './App'

test('la pantalla inicial invita a preguntar', () => {
  render(<App />)
  expect(screen.getByRole('heading', { level: 1, name: 'Nueva conversación' })).toBeVisible()
  expect(
    screen.getByRole('heading', { level: 2, name: '¿Qué querés saber de tu próxima moto?' }),
  ).toBeVisible()
})
