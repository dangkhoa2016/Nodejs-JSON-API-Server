# Node.js JSON API Server

[![Nodejs 22.x](https://img.shields.io/badge/Nodejs-22.x-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Nodejs 24.x](https://img.shields.io/badge/Nodejs-24.x-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Nodejs 26.x](https://img.shields.io/badge/Nodejs-26.x-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![CI](https://github.com/dangkhoa2016/Nodejs-JSON-API-Server/actions/workflows/test.yml/badge.svg)](https://github.com/dangkhoa2016/Nodejs-JSON-API-Server/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> 🌐 Language / Ngôn ngữ: **English** | [Tiếng Việt](README.vi.md)

A JSONPlaceholder-compatible REST API built mostly with **Node.js built-ins** — the only runtime dependency is `argon2` for admin password hashing. Uses `node:sqlite` for storage and a custom Redis client implemented over the raw RESP protocol via TCP sockets.

## Quick Start

Requires Node.js 22.13.0 or later and Yarn Classic 1.x. Redis is optional. Rate limiting falls back to local memory when Redis is unavailable.

```bash
git clone https://github.com/dangkhoa2016/Nodejs-JSON-API-Server.git
cd Nodejs-JSON-API-Server
yarn install --frozen-lockfile
yarn db:setup
yarn start
```

`db:setup` creates the SQLite tables, loads settings, and fetches sample data from JSONPlaceholder over the network.

Open a second terminal to check the server or list posts.

```bash
curl -fsS http://localhost:3000/health
curl -fsS 'http://localhost:3000/api/posts?_page=1&_limit=3'
```

## Highlights

- **Zero-framework, minimal dependencies** — Only **1 production dependency** (`argon2`). HTTP, SQLite, networking — all Node.js built-ins. No Express, no ORM, no Redis driver.
- **Custom Redis client from scratch** — A full Redis client implementing the **RESP protocol** over raw TCP sockets. Supports `AUTH`, `SELECT`, `EVAL` (Lua scripts), URL connection strings, and automatic reconnect — all in ~200 lines.
- **Multi-tier rate limiting** — Redis (atomic Lua) with an in-memory fallback (LRU, 10k entries). Features a circuit breaker (3 failures → 30s open), CIDR-based trusted proxy extraction, and escalating block durations (5m → 20m → 1h).
- **Production-hardened Docker** — Multi-stage build, **non-root user**, automated DB setup on start, `.env` files excluded. Dotenv is skipped in production — all config comes via environment variables.
- **Runtime configuration** — Update rate-limit and Redis settings via admin API **without restarting**. Changes take immediate effect through in-memory overrides.
- **Argon2 security** — Admin passwords hashed with argon2, results cached with 5s TTL and 1k-entry LRU. SQL injection prevented via column whitelisting and LIKE escaping. Body size limited to 1 MB.
- **Built-in dev server with file watching** — `npm run dev` uses Node's native `--watch` flag. No Nodemon, no chokidar, no extra dependencies.
- **Bilingual documentation** — Full docs in **English and Vietnamese** for README, testing guide, and technical architecture.

## Technologies Used

- **Node.js 22.13.0+** — runtime with built-in `node:sqlite`, `node:http`, `node:net`, etc.
- **node:sqlite** — SQLite database engine (built-in)
- **node:http** — HTTP server (built-in, no Express/Fastify)
- **node:net** — raw TCP sockets for custom Redis RESP client (built-in)
- **argon2** — secure password hashing for admin authentication (only runtime dependency)
- **RESP protocol** — custom Redis client implementing the Redis Serialization Protocol over TCP
- **dotenv** — environment file loading (dev dependency only, skipped in production)
- **vitest** — test runner with V8 native coverage (dev dependency)

## Docker

### Pull from GHCR

```bash
IMAGE=ghcr.io/dangkhoa2016/nodejs-json-api-server:latest
docker pull "$IMAGE"
```

The workflow publishes Linux AMD64 and ARM64 images after `Test` passes on `main`. Use `latest-<short-sha>` to deploy a specific commit. The package is public and supports anonymous pulls.

### Build from source

```bash
docker build -t json-api-server .
IMAGE=json-api-server
```

### Run the container

```bash
docker run -d --name json-api-server \
  -p 127.0.0.1:3000:3000 \
  -v json-api-node-data:/app/storage \
  "$IMAGE"
curl -fsS --retry 15 --retry-connrefused http://localhost:3000/health
```

The entrypoint migrates the database and seeds local settings by default, without contacting the sample-data provider. Add `-e SEED_DATA_ON_STARTUP=true` before the image name to opt into sample data. The volume keeps SQLite data across container replacements. The image runs as the `app` user and reads configuration from environment variables.

To configure an admin key or Redis, copy `.env.prod.example` to `.env.prod`, fill in the values you need, and add `--env-file .env.prod` before the image name.

## Configuration

Use [`.env.example`](.env.example) for local development. `PORT` defaults to `3000`, and SQLite uses `./storage/data.db`. Set `ADMIN_KEY` before seeding settings to enable the admin API. Set `REDIS_URL` if you use Redis. See the [configuration reference](docs/TECHNICAL.md#configuration).

## API Endpoints

### Resources

| Method   | Path                        | Description                  |
|----------|-----------------------------|------------------------------|
| `GET`    | `/api/users`                | List all users               |
| `GET`    | `/api/users/:id`            | Get user by ID               |
| `GET`    | `/api/users/:id/posts`      | Posts by user                |
| `GET`    | `/api/users/:id/albums`     | Albums by user               |
| `GET`    | `/api/users/:id/todos`      | Todos by user                |
| `GET`    | `/api/posts`                | List all posts               |
| `GET`    | `/api/posts/:id`            | Get post by ID               |
| `GET`    | `/api/posts/:id/comments`   | Comments on post             |
| `GET`    | `/api/comments`             | List all comments            |
| `GET`    | `/api/albums`               | List all albums              |
| `GET`    | `/api/albums/:id/photos`    | Photos in album              |
| `GET`    | `/api/photos`               | List all photos              |
| `GET`    | `/api/todos`                | List all todos               |
| `POST`   | `/api/:table`               | Create a new resource        |
| `PUT`    | `/api/:table/:id`           | Replace resource entirely    |
| `PATCH`  | `/api/:table/:id`           | Partial update               |
| `DELETE` | `/api/:table/:id`           | Delete resource              |

Public CRUD covers the six sample resources. Writes require a JSON object; unknown fields and invalid types return 422, malformed bodies return 400, and integrity conflicts return 409. PUT replaces all fields (omitted values become defaults); PATCH only changes supplied fields. Reading or updating the `settings` table requires authentication via the [Admin API](#admin-api).

> **Cascade deletes**: Deleting a `user` removes their `posts`, `albums`, and `todos`. Deleting a `post` removes its `comments`. Deleting an `album` removes its `photos`.

### Query String Filtering & Pagination

```bash
# Filter posts by userId
curl -fsS 'http://localhost:3000/api/posts?userId=1'

# Filter todos by userId and completed status
curl -fsS 'http://localhost:3000/api/todos?userId=1&completed=false'

# Filter comments by postId
curl -fsS 'http://localhost:3000/api/comments?postId=1'
```

Filterable columns vary by table (e.g., `title`, `email`, `username`). The `completed` field accepts `true`/`false` strings.

### Pagination

| Param     | Description                                    | Example                      |
|-----------|------------------------------------------------|------------------------------|
| `_page`   | Page number (1-based), used with `_limit`      | `?_page=1&_limit=10`        |
| `_limit`  | Items per page (default: `DEFAULT_PAGE_SIZE`)  | `?_page=2&_limit=5`         |
| `_start`  | Offset index for slicing                       | `?_start=10&_end=20`        |
| `_end`    | End index (exclusive) for slicing              | `?_start=0&_end=5`          |

All resource lists use `DEFAULT_PAGE_SIZE` (10) by default and cap results at `MAX_PAGE_SIZE` (100), including offset-only requests. Reversed ranges return HTTP 400. Nested routes always enforce the parent ID.

### Search

Search across text columns using the `q` parameter. Searchable columns vary by table:

| Table      | Searchable columns                        |
|------------|-------------------------------------------|
| `users`    | `name`, `username`, `email`               |
| `posts`    | `title`, `body`                           |
| `comments` | `name`, `email`, `body`                   |
| `albums`   | `title`                                   |
| `photos`   | `title`                                   |
| `todos`    | `title`                                   |

```bash
# Search posts by title or body
curl -fsS 'http://localhost:3000/api/posts?q=first'

# Combine search with filter
curl -fsS 'http://localhost:3000/api/posts?q=Post&userId=1'

# Search todos
curl -fsS 'http://localhost:3000/api/todos?q=groceries'
```

### Sorting

| Param    | Values         | Description                          |
|----------|----------------|--------------------------------------|
| `_sort`  | column name    | Column to sort by                    |
| `_order` | `asc` / `desc` | Sort direction (default: `asc`)      |

```bash
# Sort posts by title ascending
curl -fsS 'http://localhost:3000/api/posts?_sort=title&_order=asc'

# Sort posts by title descending
curl -fsS 'http://localhost:3000/api/posts?_sort=title&_order=desc'

# Combine sort with pagination
curl -fsS 'http://localhost:3000/api/posts?_sort=id&_order=desc&_limit=2'
```

### System Endpoints

| Path                              | Description                          |
|-----------------------------------|--------------------------------------|
| `GET /`                           | API info with available endpoints    |
| `GET /api`                        | API info (same as above)             |
| `GET /health`                     | Server status (Redis, tables, rate limit config) |
| `GET /api/health`                 | Same as above                        |
| `GET /api/admin/settings`         | List all settings (requires auth)    |
| `PATCH /api/admin/settings/:key`  | Update a setting value — rate-limit & Redis changes take **immediate effect** at runtime (requires auth) |
| `POST /api/admin/reset-database`  | Clear data tables and re-seed from JSONPlaceholder (requires auth) |

### Admin API

Set `ADMIN_KEY` and seed settings before the first use. The admin API verifies Bearer tokens against the Argon2 hash in the `settings` table. The settings list masks the admin key, Redis password, and Redis URL.

```bash
# List all settings
curl http://localhost:3000/api/admin/settings \
  -H "Authorization: Bearer my-secret-key"

# Update a setting
curl -X PATCH http://localhost:3000/api/admin/settings/RATE_LIMIT_MAX \
  -H "Authorization: Bearer my-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"value": "120"}'

# Reset database (clears all data and re-fetches from JSONPlaceholder)
curl -X POST http://localhost:3000/api/admin/reset-database \
  -H "Authorization: Bearer my-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"confirm": true}'
```

The `ADMIN_KEY` is hashed with **argon2** before storage. When updating the password via `PATCH /api/admin/settings/ADMIN_KEY`, the new value is automatically hashed. Passwords are never stored in plaintext.

**Runtime configuration updates**: When patching rate-limit settings (`RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`) or Redis connection settings (`REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`, `REDIS_PASSWORD`, `REDIS_URL`), the server applies the changes immediately via the `RuntimeConfig` class — no restart required. Rate-limit changes call `rateLimiter.updateConfig()` to hot-swap the middleware's behavior, while Redis settings trigger a graceful reconnect through `Redis.reconnect()`.

Argon2 verification results are **cached in-memory for 5 seconds** per token, avoiding repeated hashing on consecutive admin requests. On error, the result is also cached as invalid — preventing timing or error-message side-channel leaks.

---

The Node.js and Python implementations share the resource contract: JSON objects with declared field types, bounded pagination, recursive cascade deletes, and matching HTTP status codes. Error response envelopes and framework-specific documentation remain implementation-specific. Configure trusted proxies explicitly using `TRUSTED_PROXIES` (JSON array of IPs/CIDRs); the default trusts only loopback. Requests made during an active block do not extend it.

## Response Headers

Responses that pass through the enabled rate limiter include the following headers. Health, API info, favicon, and CORS preflight routes bypass rate limiting.

```
Access-Control-Allow-Origin: *
X-Powered-By: json-api-server/1.0
X-RateLimit-Limit:     100                     ← per-method: 100 (GET/HEAD), 50 (POST/PUT/PATCH), 33 (DELETE)
X-RateLimit-Remaining: 99
X-RateLimit-Reset:     <Unix timestamp>    ← window or block expiry in epoch seconds
X-RateLimit-Store:     redis   ← "redis" or "memory"
```

When the rate limit is exceeded, a `429 Too Many Requests` response is returned:

```
X-RateLimit-Limit:     100
X-RateLimit-Remaining: 0
X-RateLimit-Reset:     <Unix timestamp>    ← window or block expiry in epoch seconds
X-RateLimit-Store:     redis
Retry-After:           300
```

```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Max 100 requests per 60s window.",
  "retryAfter": 300
}
```

---

## Examples

```bash
# List users
curl http://localhost:3000/api/users

# Create a new post
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -d '{"userId": 1, "title": "Hello", "body": "World"}'

# Partial update
curl -X PATCH http://localhost:3000/api/posts/1 \
  -H "Content-Type: application/json" \
  -d '{"title": "Updated title"}'

# Delete
curl -X DELETE http://localhost:3000/api/posts/1

# Health check
curl http://localhost:3000/health
```

See [docs/TECHNICAL.md](docs/TECHNICAL.md) for detailed architecture and implementation notes.

## Database

- **7 tables:** `users`, `posts`, `comments`, `albums`, `photos`, `todos`, `settings`
- **WAL mode** for better concurrent read performance
- **Foreign keys** enforced via `PRAGMA foreign_keys=ON`
- **Seed data** fetched from [JSONPlaceholder](https://jsonplaceholder.typicode.com) when the seed command is run or demo startup is enabled:
  - 10 users (with `address` and `company` stored as JSON, parsed on read)
  - 100 posts
  - 500 comments
  - 100 albums
  - 5000 photos
  - 200 todos
  - 14 settings (environment variables: `NODE_ENV`, `PORT`, `DB_PATH`, `DEBUG_SQL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`, `REDIS_PASSWORD`, `REDIS_URL`, `RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, `DEFAULT_PAGE_SIZE`, `ADMIN_KEY`)

### Helper Script

```bash
sqlite3 storage/data.db < manual/inspect-queries.sql
```

This runs comprehensive queries to inspect row counts, column metadata, relationships, integrity checks, and statistics.

### Database Scripts

| Script        | Command                   | Description                                           |
|---------------|---------------------------|-------------------------------------------------------|
| `db:migrate`  | `npm run db:migrate`      | Creates the 7 tables (dotenv loaded by config.js)      |
| `db:seed`     | `npm run db:seed`         | Loads sample data from [JSONPlaceholder](https://jsonplaceholder.typicode.com) after migration |
| `db:seed-settings` | `npm run db:seed-settings` | Seeds environment variables into `settings` table (dotenv loaded by config.js) |
| `db:setup`    | `npm run db:setup`        | Runs migration, sample data seed, then settings seed |
| `test`        | `npm test`                | Run vitest integration tests                          |
| `test:coverage` | `npm run test:coverage` | Run tests with V8 coverage report                    |

---

## Testing

The Vitest suite includes HTTP and SQLite integration tests as well as unit tests.

```bash
npm test              # Run all tests once
npm run test:watch    # Watch mode
npm run test:coverage # With a V8 coverage report
```

See [tests/README.md](tests/README.md) for full documentation.

## Similar Project

- [JSON API Server With Dashboard UI](https://github.com/dangkhoa2016/JSON-API-Server-With-Dashboard-UI) — TypeScript application with a Vue dashboard and REST and tRPC APIs.
- [Python JSON API Server](https://github.com/dangkhoa2016/Python-JSON-API-Server) — Python REST API with FastAPI, async SQLAlchemy, and interactive OpenAPI documentation.

## License

[MIT](LICENSE) — Copyright (c) 2026 Dang Khoa &lt;i.am@dangkhoa.dev&gt;

## Credits

This project uses graphics from Flaticon:
* [Sustainability stickers](https://www.flaticon.com/free-stickers/sustainability) created by [Manuel Viveros - Flaticon](https://www.flaticon.com/authors/manuel-viveros?type=sticker)
