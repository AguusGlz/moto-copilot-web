import { memo } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * El texto viene de un modelo, así que no puede cargar ni abrir nada: el HTML se
 * muestra como texto, las imágenes como su descripción y los enlaces sin destino.
 */
const COMPONENTS: Components = {
  a: ({ children }) => <>{children}</>,
  img: ({ alt }) => <>{alt}</>,
  table: ({ children }) => (
    <div role="group" aria-label="Tabla" tabIndex={0} className="table-scroll">
      <table>{children}</table>
    </div>
  ),
}
const PLUGINS = [remarkGfm]

interface MessageProps {
  role: 'user' | 'assistant'
  content: string
  stopped?: boolean
}

export const Message = memo(function Message({ role, content, stopped = false }: MessageProps) {
  if (role === 'user') {
    return (
      <p className="mb-6.5 ml-auto w-fit max-w-[85%] rounded-[14px_14px_4px_14px] bg-panel px-4 py-3 wrap-anywhere whitespace-pre-wrap">
        <span className="sr-only">Vos: </span>
        {content}
      </p>
    )
  }
  return (
    <div className="mb-6.5">
      <p className="sr-only">Moto Copilot:</p>
      <div className="markdown">
        <Markdown components={COMPONENTS} remarkPlugins={PLUGINS}>
          {content}
        </Markdown>
      </div>
      {stopped && <p className="mt-2 text-[15px] text-soft">Respuesta detenida</p>}
    </div>
  )
})
