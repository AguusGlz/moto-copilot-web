import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { useMediaQuery } from '../shared/lib/useMediaQuery'
import { Button } from '../shared/ui/Button'

const NARROW = '(max-width: 760px)'
const SIDEBAR_ID = 'sidebar'

interface LayoutProps {
  title: string
  sidebar?: ReactNode
  children: ReactNode
}

export function Layout({ title, sidebar, children }: LayoutProps) {
  const narrow = useMediaQuery(NARROW)
  const [open, setOpen] = useState(false)
  // Si la pantalla se agranda con el menú abierto, no debe reaparecer al achicarla.
  if (open && !narrow) setOpen(false)
  // Elegir una conversación también cierra el menú.
  const { key } = useLocation()
  const [lastKey, setLastKey] = useState(key)
  if (key !== lastKey) {
    setLastKey(key)
    setOpen(false)
  }
  const drawerOpen = narrow && open

  const menuRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    if (!drawerOpen) {
      if (wasOpen.current) menuRef.current?.focus()
      wasOpen.current = false
      return
    }
    wasOpen.current = true
    closeRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [drawerOpen])

  const close = () => {
    setOpen(false)
  }

  return (
    <div className="flex h-full">
      {(!narrow || open) && (
        <aside
          id={SIDEBAR_ID}
          aria-label="Menú principal"
          className={`flex flex-col gap-1 overflow-y-auto bg-side px-3 py-4.5 text-side-ink ${
            narrow ? 'fixed inset-y-0 left-0 z-20 w-[78%]' : 'w-61 shrink-0'
          }`}
        >
          <div className="mb-3 flex min-h-8 items-center justify-between gap-2">
            <p className="px-2.5 font-title text-[25px] leading-tight font-bold">Moto Copilot</p>
            {narrow && (
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="min-h-11 rounded-lg px-3.5 hover:bg-white/10"
              >
                Cerrar
              </button>
            )}
          </div>
          <Link
            to="/"
            className="mb-2 flex min-h-11 shrink-0 items-center rounded-lg bg-white px-3.5 font-semibold text-[#12373d] hover:bg-[#dfeceb]"
          >
            Nueva conversación
          </Link>
          {sidebar}
        </aside>
      )}

      {drawerOpen && (
        <div data-testid="backdrop" onClick={close} className="fixed inset-0 z-10 bg-black/40" />
      )}

      <div inert={drawerOpen} className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-15 shrink-0 items-center gap-2 border-b border-line px-6 py-2 max-[760px]:px-2.5">
          {narrow && (
            <Button
              ref={menuRef}
              aria-expanded={open}
              aria-controls={open ? SIDEBAR_ID : undefined}
              onClick={() => {
                setOpen(true)
              }}
            >
              Menú
            </Button>
          )}
          <h1 className="line-clamp-2 min-w-0 flex-1 wrap-anywhere font-title text-[21px] leading-tight font-bold">
            {title}
          </h1>
        </header>
        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  )
}
