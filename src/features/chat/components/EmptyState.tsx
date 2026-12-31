import { Landscape } from './Landscape'

const EXAMPLES = [
  { topic: 'Comparar', question: 'Quiero una Himalayan 450, ¿contra qué compite?' },
  { topic: 'Elegir', question: 'Mido 1,70 y hago ruta y ripio, ¿cuál me conviene?' },
  { topic: 'Mantener', question: '¿Cada cuánto le cambio el aceite?' },
]

export function EmptyState({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="mx-auto max-w-225">
      <Landscape />
      <h2 className="mt-6.5 mb-2 font-title text-[clamp(32px,4.4vw,46px)] leading-[1.1] font-bold">
        ¿Qué querés saber de tu próxima moto?
      </h2>
      <p className="text-lg text-soft">
        Compará modelos, encontrá la que te queda bien o resolvé un service.
      </p>
      <div className="mt-5 grid grid-cols-3 gap-3 max-[760px]:grid-cols-1">
        {EXAMPLES.map(({ topic, question }) => (
          <button
            key={topic}
            type="button"
            onClick={() => {
              onAsk(question)
            }}
            className="flex flex-col rounded-xl border border-line p-3.5 text-left leading-snug hover:border-red"
          >
            <span className="mb-1 text-[15px] text-soft">{topic}</span>
            {question}
          </button>
        ))}
      </div>
    </div>
  )
}
