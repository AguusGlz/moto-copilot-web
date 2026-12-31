import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router'
import { describe, expect, test } from 'vitest'
import { setViewportWidth } from '../test/viewport'
import { Layout } from './Layout'

function renderLayout() {
  render(
    <MemoryRouter>
      <Layout title="Consulta sobre la KTM" sidebar={<Link to="/c/1">Otra conversación</Link>}>
        <button>Contenido</button>
      </Layout>
    </MemoryRouter>,
  )
}

const sidebar = () => screen.queryByRole('complementary', { name: 'Menú principal' })
const menuButton = () => screen.getByRole('button', { name: 'Menú' })

describe('en pantalla ancha', () => {
  test('muestra la marca, la conversación nueva y el contenido', () => {
    renderLayout()
    expect(screen.getByText('Moto Copilot')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Nueva conversación' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('heading', { level: 1, name: 'Consulta sobre la KTM' })).toBeVisible()
    expect(screen.getByRole('main')).toContainElement(screen.getByText('Contenido'))
  })

  test('la barra está siempre a la vista, sin botón de menú', () => {
    renderLayout()
    expect(sidebar()).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Menú' })).not.toBeInTheDocument()
  })
})

describe('en pantalla angosta', () => {
  test('la barra empieza cerrada', () => {
    setViewportWidth(390)
    renderLayout()
    expect(sidebar()).not.toBeInTheDocument()
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
  })

  test('se abre con Menú, toma el foco y bloquea el contenido de atrás', async () => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    expect(sidebar()).toBeVisible()
    expect(sidebar()).toContainElement(document.activeElement as HTMLElement)
    expect(screen.getByText('Contenido').closest('[inert]')).not.toBeNull()
  })

  test('se cierra con Escape y devuelve el foco a Menú', async () => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    await userEvent.keyboard('{Escape}')
    expect(sidebar()).not.toBeInTheDocument()
    expect(menuButton()).toHaveFocus()
  })

  test.each([
    ['el botón Cerrar', () => screen.getByRole('button', { name: 'Cerrar' })],
    ['otra conversación', () => screen.getByRole('link', { name: 'Otra conversación' })],
    ['un toque afuera', () => screen.getByTestId('backdrop')],
  ])('se cierra con %s', async (_, target) => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    await userEvent.click(target())
    expect(sidebar()).not.toBeInTheDocument()
  })

  test('al agrandar la pantalla no queda nada bloqueado', async () => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    act(() => {
      setViewportWidth(1280)
    })
    expect(sidebar()).toBeVisible()
    expect(screen.getByText('Contenido').closest('[inert]')).toBeNull()

    // Y al achicarla de nuevo, el menú no reaparece abierto.
    act(() => {
      setViewportWidth(390)
    })
    expect(sidebar()).not.toBeInTheDocument()
  })
})
