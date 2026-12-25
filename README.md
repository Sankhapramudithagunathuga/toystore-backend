# toystore-backend

The API for the Brightwork Toys shop. Node.js, Express and PostgreSQL.

| Request | What it does |
|---|---|
| `GET /health` | Is the app running? Also shows the version |
| `GET /ready` | Can it reach the database? Returns 503 if not |
| `GET /products` | All toys |
| `POST /orders` | Saves an order and returns `{ "id", "totalCents" }` |

## Run it on your computer

```bash
npm install
npm run dev
```

This uses a temporary database inside Node, so you do not need Docker or PostgreSQL. The API runs on http://localhost:3000.

## Settings

| Name | Needed | Meaning |
|---|---|---|
| `DATABASE_URL` | Yes, for `npm start` | PostgreSQL address, see `.env.example` |
| `CORS_ORIGIN` | If the shop is on another address | The shop's address, for example `http://localhost:5173` |
| `PORT` | No | Default is 3000 |
| `APP_VERSION` | No | Shown by `/health`. The pipeline sets it to the commit ID |

The app creates its tables and toys when it starts.

## Checks

```bash
npm run lint
npm run test:coverage
```

Tests use the temporary database on your computer, and a real PostgreSQL in CI.
