import { Button } from '../../../shared/ui/Button'

const EXAMPLES = [
  'What does the Himalayan 450 compete with?',
  'Which motorcycle suits me?',
  'How often do I change the oil?',
]

/** After an unrelated topic, suggests questions that can be answered. */
export function OffTopicExamples({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div role="group" aria-label="Example questions" className="-mt-3 mb-6.5 flex flex-wrap gap-2">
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
