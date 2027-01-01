# Moto Copilot: web

[![CI](https://github.com/AguusGlz/moto-copilot-web/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/AguusGlz/moto-copilot-web/actions/workflows/ci.yml)

The front end of Moto Copilot, a chat that specializes in motorcycles and helps you choose which one to buy and maintain it.

This repo is the screen. The back end, the design and the story of how it was built are in [`moto-copilot-api`](https://github.com/AguusGlz/moto-copilot-api).

![Conversation about a motorcycle's rivals, with a comparison table](docs/img/chat.png)

_Example answer. By default, the API replies with a simulated text._

## What it does today

- **Streamed answers.** The text appears as it is written. You can stop it, and what was written is kept.
- **History.** Every conversation has its own address and survives a reload.
- **Recovery.** If the connection drops, it keeps what arrived and offers to retry without duplicating the message.
- **One topic.** An unrelated question is declined, and the chat suggests motorcycle questions instead:

![A recipe request is declined, with three motorcycle questions to go on](docs/img/off-topic.png)

- **Phone and desktop**, in light or dark mode, with keyboard and screen reader support:

<img src="docs/img/mobile.png" alt="The same conversation on a phone" width="300">

Charts, sources and agents come in later deliveries. They can already be seen in the [prototype](https://github.com/AguusGlz/moto-copilot-api/blob/develop/docs/design/04-frontend.md).

## Built with

React 19, TypeScript, Vite, Tailwind CSS and TanStack Query. Tested with Vitest, Testing Library, MSW and Playwright. The reasons behind each choice are in [Technology](https://github.com/AguusGlz/moto-copilot-api/blob/develop/docs/design/05-technology.md).

## Run it

You need [Node.js](https://nodejs.org/) 26, and [Docker](https://docs.docker.com/get-started/get-docker/) for the API.

First, the API. By default it uses simulated answers, with no key and no cost:

```bash
git clone https://github.com/AguusGlz/moto-copilot-api
cd moto-copilot-api
docker compose up --build
```

Then, in another terminal, the front end:

```bash
git clone https://github.com/AguusGlz/moto-copilot-web
cd moto-copilot-web
npm install
npm run dev
```

Open <http://localhost:5173>. Requests to `/v1` and `/health` are forwarded to the API, which has to be running on port 8000.

## Checks

The same ones run on every PR:

```bash
npm run lint
npm run typecheck
npm test -- --run
npm run build
npm run e2e                      # in a browser, with the API running in simulated mode
bash scripts/check_public.sh     # no keys, real emails or internal registries
```

`npm run format` fixes the formatting. The first time, `npm run e2e` needs `npx playwright install chromium`.

`npm run api:types` updates the API types. It expects `moto-copilot-api` to be cloned next to this repo.

## How it is organized

```
src/
├── app/        routes and page layout
├── features/   one module per feature; for now, `chat`
├── shared/     what several features use
└── test/       test helpers
e2e/            walkthroughs in a browser
```

Each test sits next to its file.
