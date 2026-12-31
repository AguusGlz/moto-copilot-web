import { Button } from '../../../shared/ui/Button'

const EXAMPLES = [
  '¿Contra qué compite la Himalayan 450?',
  '¿Qué moto me conviene?',
  '¿Cada cuánto cambio el aceite?',
]

/** Después de un tema ajeno, propone preguntas que sí se pueden responder. */
export function OffTopicExamples({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div
      role="group"
      aria-label="Preguntas de ejemplo"
      className="-mt-3 mb-6.5 flex flex-wrap gap-2"
    >
      {EXAMPLES.map((question) => (
        <Button
          key={question}
          onClick={() => {
            onAsk(question)
          }}
        >
          {question}
        </Button>
      ))}
    </div>
  )
}
