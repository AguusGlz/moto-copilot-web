import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router'
import { describe, expect, test } from 'vitest'
import { setViewportWidth } from '../test/viewport'
import { Layout } from './Layout'

function renderLayout() {
  render(
    <MemoryRouter>
      <Layout
        title="A question about the KTM"
        sidebar={<Link to="/c/1">Another conversation</Link>}
      >
        <button>Content</button>
      </Layout>
    </MemoryRouter>,
  )
}

const sidebar = () => screen.queryByRole('complementary', { name: 'Main menu' })
const menuButton = () => screen.getByRole('button', { name: 'Menu' })

describe('on a wide screen', () => {
  test('shows the brand, the new conversation link and the content', () => {
    renderLayout()
    expect(screen.getByText('Moto Copilot')).toBeVisible()
    expect(screen.getByRole('link', { name: 'New conversation' })).toHaveAttribute('href', '/')
    expect(
      screen.getByRole('heading', { level: 1, name: 'A question about the KTM' }),
    ).toBeVisible()
    expect(screen.getByRole('main')).toContainElement(screen.getByText('Content'))
  })

  test('the sidebar is always in view, with no menu button', () => {
    renderLayout()
    expect(sidebar()).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Menu' })).not.toBeInTheDocument()
  })
})

describe('on a narrow screen', () => {
  test('the sidebar starts closed', () => {
    setViewportWidth(390)
    renderLayout()
    expect(sidebar()).not.toBeInTheDocument()
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
  })

  test('opens with Menu, takes focus and blocks the content behind', async () => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    expect(sidebar()).toBeVisible()
    expect(sidebar()).toContainElement(document.activeElement as HTMLElement)
    expect(screen.getByText('Content').closest('[inert]')).not.toBeNull()
  })

  test('closes with Escape and returns focus to Menu', async () => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    await userEvent.keyboard('{Escape}')
    expect(sidebar()).not.toBeInTheDocument()
    expect(menuButton()).toHaveFocus()
  })

  test.each([
    ['the Close button', () => screen.getByRole('button', { name: 'Close' })],
    ['another conversation', () => screen.getByRole('link', { name: 'Another conversation' })],
    ['a tap outside', () => screen.getByTestId('backdrop')],
  ])('closes with %s', async (_, target) => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    await userEvent.click(target())
    expect(sidebar()).not.toBeInTheDocument()
  })

  test('nothing stays blocked when the screen grows', async () => {
    setViewportWidth(390)
    renderLayout()
    await userEvent.click(menuButton())
    act(() => {
      setViewportWidth(1280)
    })
    expect(sidebar()).toBeVisible()
    expect(screen.getByText('Content').closest('[inert]')).toBeNull()

    // And when it shrinks again, the menu does not reappear open.
    act(() => {
      setViewportWidth(390)
    })
    expect(sidebar()).not.toBeInTheDocument()
  })
})
