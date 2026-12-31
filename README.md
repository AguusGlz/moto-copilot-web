# Moto Copilot: web

Front de Moto Copilot, un chat especializado en motos que ayuda a elegir cuál comprar y a mantenerla.

## Estado

En desarrollo. Ya se puede conversar: la respuesta llega de a poco, se puede detener o reintentar, y el historial queda guardado. Si le preguntan por otro tema, lo dice y propone preguntas de motos.

El diseño completo está en [`moto-copilot-api`](https://github.com/AguusGlz/moto-copilot-api), junto con el backend. Ver [Frontend](https://github.com/AguusGlz/moto-copilot-api/blob/develop/docs/design/04-frontend.md).

![Conversación sobre los rivales de una moto](docs/img/chat.png)

_Respuesta de ejemplo. Por defecto, la API contesta con un texto simulado._

Un tema ajeno se rechaza sin cortar la conversación:

![Rechazo de una receta, con tres preguntas de motos para seguir](docs/img/fuera-de-tema.png)

En el celular:

<img src="docs/img/celular.png" alt="La misma conversación en un celular" width="300">

## Cómo levantarlo

Hacen falta [Node.js](https://nodejs.org/) 26 y [Docker](https://docs.docker.com/get-started/get-docker/), para la API.

Primero, la API. Por defecto usa respuestas simuladas, sin clave ni costo:

```bash
git clone https://github.com/AguusGlz/moto-copilot-api
cd moto-copilot-api
docker compose up --build
```

Después, en otra terminal, el front:

```bash
git clone https://github.com/AguusGlz/moto-copilot-web
cd moto-copilot-web
npm install
npm run dev
```

Queda en <http://localhost:5173>. Los pedidos a `/v1` y `/health` se reenvían a la API, que tiene que estar corriendo en el puerto 8000.

## Controles

Son los mismos que corren en cada PR:

```bash
npm run lint
npm run typecheck
npm test -- --run
npm run build
npm run e2e                      # en un navegador, con la API corriendo en modo simulado
bash scripts/check_public.sh     # sin claves, emails reales ni registros internos
```

`npm run format` corrige el formato. La primera vez, `npm run e2e` necesita `npx playwright install chromium`.

`npm run api:types` actualiza los tipos de la API. Espera que `moto-copilot-api` esté clonado al lado.

## Organización

```
src/
├── app/        rutas y estructura de la pantalla
├── features/   un módulo por funcionalidad; por ahora, `chat`
├── shared/     lo que usan varias funcionalidades
└── test/       utilidades de los tests
e2e/            recorridos en un navegador
```

Cada test va al lado de su archivo.
