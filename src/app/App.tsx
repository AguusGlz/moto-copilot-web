import { Layout } from './Layout'

export function App() {
  return (
    <Layout title="Nueva conversación">
      <div className="mx-auto max-w-225">
        <h2 className="mb-2 font-title text-[clamp(32px,4.4vw,46px)] leading-[1.1] font-bold">
          ¿Qué querés saber de tu próxima moto?
        </h2>
        <p className="text-lg text-soft">
          Compará modelos, encontrá la que te queda bien o resolvé un service.
        </p>
        <p className="mt-6 text-soft">El chat todavía está en construcción.</p>
      </div>
    </Layout>
  )
}
