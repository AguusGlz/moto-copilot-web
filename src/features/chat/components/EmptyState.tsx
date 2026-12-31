import { Landscape } from './Landscape'

const EXAMPLES = [
  { topic: 'Compare', question: 'I want a Himalayan 450. What does it compete with?' },
  {
    topic: 'Choose',
    question: 'I’m 1.70 m tall and ride on road and gravel. Which one suits me?',
  },
  { topic: 'Maintain', question: 'How often should I change the oil?' },
]

export function EmptyState({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="mx-auto max-w-225">
      <Landscape />
      <h2 className="mt-6.5 mb-2 font-title text-[clamp(32px,4.4vw,46px)] leading-[1.1] font-bold">
        What do you want to know about your next motorcycle?
      </h2>
      <p className="text-lg text-soft">
        Compare models, find the one that fits you or sort out a service.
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
