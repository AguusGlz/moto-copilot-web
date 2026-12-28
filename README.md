# Moto Copilot: web

Front de Moto Copilot, un chat especializado en motos que ayuda a elegir cuál comprar y a mantenerla.

## Estado

En desarrollo. Ya está la base: la estructura de la pantalla, los temas claro y oscuro, y los controles en cada PR. Lo próximo es el chat.

El diseño completo está en [`moto-copilot-api`](https://github.com/AguusGlz/moto-copilot-api), junto con el backend. Ver [Frontend](https://github.com/AguusGlz/moto-copilot-api/blob/develop/docs/design/04-frontend.md).

![Pantalla base, con la barra lateral](docs/img/base.jpg)

## Cómo levantarlo

Hace falta [Node.js](https://nodejs.org/) 26.

```bash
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
bash scripts/check_public.sh     # sin claves, emails reales ni registros internos
```

`npm run format` corrige el formato.

## Organización

```
src/
├── app/        rutas y estructura de la pantalla
├── features/   un módulo por funcionalidad, desde el próximo PR
├── shared/     lo que usan varias funcionalidades
└── test/       utilidades de los tests
```

Cada test va al lado de su archivo.
