import { useQuery } from '@tanstack/react-query'
import { NavLink } from 'react-router'
import { conversationsQuery } from '../api/queries'

export function ConversationList() {
  const { data, isError, refetch } = useQuery(conversationsQuery)

  if (isError && !data) {
    return (
      <div className="px-3.5 py-2 text-[15px]">
        <p>No pude cargar tus conversaciones.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="min-h-11 underline underline-offset-4"
        >
          Reintentar
        </button>
      </div>
    )
  }
  if (!data?.length) return null
  return (
    <nav aria-labelledby="conversations-title">
      <h2 id="conversations-title" className="px-3.5 pt-2.5 pb-0.5 text-sm text-[#a9c4c2]">
        Conversaciones
      </h2>
      <ul className="flex flex-col gap-1">
        {data.map(({ id, title }) => (
          <li key={id}>
            <NavLink
              to={`/c/${id}`}
              title={title}
              className="block truncate rounded-lg px-3.5 py-2.5 leading-6 hover:bg-white/11 aria-[current=page]:bg-white/11"
            >
              {title}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
