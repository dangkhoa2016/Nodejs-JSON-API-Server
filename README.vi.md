# json-api-server

> 🌐 Ngôn ngữ: [English](README.md) | **Tiếng Việt**

API REST tương thích JSONPlaceholder, chủ yếu sử dụng **các mô-đun tích hợp của Node.js**. Phụ thuộc duy nhất khi chạy là `argon2` để băm mật khẩu quản trị. Dùng `node:sqlite` để lưu trữ và trình khách Redis tự triển khai giao thức RESP thô trên socket TCP.

<a id="technologies-used"></a>
## Công nghệ sử dụng

- **Node.js >= 22** — môi trường chạy với `node:sqlite`, `node:http`, `node:net` và các mô-đun tích hợp khác.
- **node:sqlite** — bộ máy cơ sở dữ liệu SQLite (tích hợp)
- **node:http** — máy chủ HTTP (tích hợp, không dùng Express/Fastify)
- **node:net** — socket TCP thô cho trình khách Redis RESP tự triển khai (tích hợp)
- **argon2** — băm mật khẩu an toàn để xác thực quản trị (phụ thuộc duy nhất khi chạy)
- **Giao thức RESP** — trình khách Redis tự triển khai giao thức tuần tự hóa Redis trên TCP
- **dotenv** — nạp tệp môi trường (chỉ là phụ thuộc phát triển, bị bỏ qua trong production)
- **vitest** — công cụ chạy kiểm thử với đo độ bao phủ gốc của V8 (phụ thuộc phát triển)

<a id="requirements"></a>
## Yêu cầu

- **Node.js >= 22** (dùng mô-đun tích hợp `node:sqlite`)
- **Redis** (tùy chọn; giới hạn tốc độ dùng bộ nhớ nếu Redis không khả dụng)

<a id="quick-start"></a>
## Bắt đầu nhanh

```bash
git clone <repo-url>
cd json-api-server

npm run db:setup   # create tables + seed data (required before first start)
npm start          # start server
# or with file watching for development:
npm run dev
```

## Docker

<a id="build"></a>
### Tạo image

```bash
docker build -t json-api-server .
```

<a id="run"></a>
### Chạy

```bash
docker run -d -p 3000:3000 -v ./storage:/app/storage --name json-api-server json-api-server
```

Entrypoint tự động chạy `npm run db:setup` (migrate và nạp dữ liệu mẫu) khi container khởi động.

<a id="environment-variables"></a>
### Biến môi trường

```bash
docker run -d -p 3000:3000 \
  -e PORT=3000 \
  -e ADMIN_KEY=my-secret-key \
  -e REDIS_HOST=redis \
  -v ./storage:/app/storage \
  --name json-api-server json-api-server
```

<a id="notes"></a>
### Lưu ý

- Container chạy bằng người dùng `app` không có quyền root.
- Các tệp cơ sở dữ liệu được lưu bền vững trong `/app/storage` (khai báo dưới dạng `VOLUME`).
- Mặc định đặt `NODE_ENV=production`. Do dotenv **bị bỏ qua**, mọi cấu hình phải được cung cấp qua biến môi trường (xem bên dưới).
- Các tệp `.env` và `.env.*` bị **loại trừ** bởi `.dockerignore` và **không được sao chép** vào image.
- Entrypoint chạy `npm run db:setup` khi container khởi động.

<a id="environment-configuration"></a>
### Cấu hình môi trường

Container chạy với `NODE_ENV=production`. Trong chế độ này, `src/config/load-env.js` **bỏ qua hoàn toàn dotenv**. Vì `.dockerignore` cũng loại trừ tất cả tệp `.env*`, bạn **phải** truyền cấu hình qua biến môi trường Docker.

**Khuyến nghị**: truyền rõ từng biến:

```bash
docker run -d -p 3000:3000 \
  -e PORT=3000 \
  -e ADMIN_KEY=my-secret-key \
  -e REDIS_HOST=redis \
  -e SEED_API_BASE_URL=https://jsonplaceholder.typicode.com \
  -v ./storage:/app/storage \
  --name json-api-server json-api-server
```

**Cách khác — gắn tệp môi trường** (chỉ hoạt động với `NODE_ENV=production-local`):

```bash
docker run -d -p 3000:3000 \
  -e NODE_ENV=production-local \
  -v ./.env.prod:/app/.env.prod \
  -v ./storage:/app/storage \
  --name json-api-server json-api-server
```

> **Lưu ý:** Node 22 có thể cảnh báo rằng `node:sqlite` đang thử nghiệm. Cảnh báo này không ảnh hưởng đến việc sử dụng.

---

<a id="configuration"></a>
## Cấu hình

`src/config/load-env.js` nạp các tệp môi trường (tự chạy qua `src/config/index.js`). Mọi tệp hiện có trong chuỗi đều được nạp với `override: false`, nên giá trị `process.env` và các tệp đứng trước được ưu tiên hơn các tệp sau. Biến môi trường hệ thống luôn có mức ưu tiên cao nhất (ví dụ `PORT=5000 npm start`).

Nếu không được đặt, `NODE_ENV` mặc định là `development`. Trong **production**, ứng dụng **không dùng** `dotenv`; hãy đặt biến môi trường qua môi trường triển khai (systemd, Docker, Kubernetes, v.v.).

| NODE_ENV            | dotenv | Chuỗi dự phòng (thử lần lượt) |
|---------------------|--------|----------------------------------|
| `development`       | ✅     | `.env` ← `.env.dev` ← `.env.development` |
| `production-local`  | ✅     | `.env.prod` ← `.env.production` |
| `test`              | ✅     | `.env.test` |
| `production`        | ❌ bỏ qua | _(dùng biến môi trường hệ thống)_ |

<a id="variables"></a>
### Biến môi trường

| Biến                   | Mặc định    | Mô tả                                  |
|------------------------|-------------|----------------------------------------|
| `PORT`                 | `3000`      | Cổng máy chủ                           |
| `DB_PATH`              | `./storage/data.db` | Đường dẫn tệp cơ sở dữ liệu SQLite |
| `REDIS_URL`            | _(không đặt)_ | URL kết nối Redis (được ưu tiên). Định dạng: `redis://user:password@host:port/db` |
| `REDIS_HOST`           | `127.0.0.1` | Địa chỉ máy chủ Redis                  |
| `REDIS_PORT`           | `6379`      | Cổng Redis                             |
| `REDIS_DB`             | `0`         | Chỉ số cơ sở dữ liệu Redis             |
| `REDIS_PASSWORD`       | _(không đặt)_ | Mật khẩu Redis (dành cho `AUTH`)        |
| `RATE_LIMIT_ENABLED`   | `true`      | Bật hoặc tắt giới hạn tốc độ           |
| `RATE_LIMIT_MAX`       | `100`       | Số yêu cầu tối đa trong mỗi khoảng     |
| `DEBUG_SQL`            | `false`     | Ghi mọi truy vấn SQL ra stderr (`true`/`false`) |
| `RATE_LIMIT_WINDOW_MS` | `60000`     | Khoảng tính giới hạn, đơn vị ms (mặc định 1 phút) |
| `SEED_API_BASE_URL`    | `https://jsonplaceholder.typicode.com` | URL cơ sở của API cung cấp dữ liệu mẫu |
| `MAX_BODY_SIZE`        | `1048576`   | Kích thước tối đa của nội dung yêu cầu, tính bằng byte (tối thiểu 1) |
| `DEFAULT_PAGE_SIZE`   | `10`        | Số kết quả mặc định mỗi trang khi phân trang bằng `_page` và `_limit` |
| `ADMIN_KEY`           | _(không có)_ | Khóa chính để xác thực các yêu cầu API quản trị (token Bearer) |
| **Cập nhật khi đang chạy** | —           | Cập nhật `RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB` hoặc `REDIS_PASSWORD` qua API quản trị để áp dụng ngay, không cần khởi động lại máy chủ |

---

<a id="api-endpoints"></a>
## Điểm cuối API

<a id="resources"></a>
### Tài nguyên

| Phương thức | Đường dẫn                   | Mô tả                        |
|----------|-----------------------------|------------------------------|
| `GET`    | `/api/users`                | Liệt kê tất cả người dùng    |
| `GET`    | `/api/users/:id`            | Lấy người dùng theo ID       |
| `GET`    | `/api/users/:id/posts`      | Bài viết theo người dùng     |
| `GET`    | `/api/users/:id/albums`     | Album theo người dùng        |
| `GET`    | `/api/users/:id/todos`      | Việc cần làm theo người dùng |
| `GET`    | `/api/posts`                | Liệt kê tất cả bài viết      |
| `GET`    | `/api/posts/:id`            | Lấy bài viết theo ID         |
| `GET`    | `/api/posts/:id/comments`   | Bình luận của bài viết       |
| `GET`    | `/api/comments`             | Liệt kê tất cả bình luận     |
| `GET`    | `/api/albums`               | Liệt kê tất cả album         |
| `GET`    | `/api/albums/:id/photos`    | Ảnh trong album              |
| `GET`    | `/api/photos`               | Liệt kê tất cả ảnh           |
| `GET`    | `/api/todos`                | Liệt kê mọi việc cần làm     |
| `POST`   | `/api/:table`               | Tạo tài nguyên mới           |
| `PUT`    | `/api/:table/:id`           | Thay thế toàn bộ tài nguyên  |
| `PATCH`  | `/api/:table/:id`           | Cập nhật một phần            |
| `DELETE` | `/api/:table/:id`           | Xóa tài nguyên               |

> **Xóa theo quan hệ**: Xóa một `user` sẽ xóa `posts`, `albums` và `todos` của người đó. Xóa một `post` sẽ xóa `comments` liên quan. Xóa một `album` sẽ xóa `photos` trong album đó.

<a id="query-string-filtering--pagination"></a>
### Lọc và phân trang bằng tham số truy vấn

```bash
# Filter posts by userId
GET /api/posts?userId=1

# Filter todos by userId and completed status
GET /api/todos?userId=1&completed=false

# Filter comments by postId
GET /api/comments?postId=1
```

Các cột lọc được tùy theo bảng (ví dụ: `title`, `email`, `username`). Trường `completed` nhận chuỗi `true` hoặc `false`.

<a id="pagination"></a>
### Phân trang

| Tham số   | Mô tả                                          | Ví dụ                        |
|-----------|------------------------------------------------|------------------------------|
| `_page`   | Số trang (bắt đầu từ 1), dùng với `_limit`     | `?_page=1&_limit=10`        |
| `_limit`  | Số mục mỗi trang (mặc định: `DEFAULT_PAGE_SIZE`)  | `?_page=2&_limit=5`         |
| `_start`  | Chỉ số bắt đầu của đoạn cần lấy                 | `?_start=10&_end=20`        |
| `_end`    | Chỉ số kết thúc (không bao gồm) của đoạn cần lấy | `?_start=0&_end=5`          |

<a id="search"></a>
### Tìm kiếm

Tìm trong các cột văn bản bằng tham số `q`. Những cột có thể tìm kiếm thay đổi theo từng bảng:

| Bảng       | Cột có thể tìm kiếm                         |
|------------|-------------------------------------------|
| `users`    | `name`, `username`, `email`               |
| `posts`    | `title`, `body`                           |
| `comments` | `name`, `email`, `body`                   |
| `albums`   | `title`                                   |
| `photos`   | `title`                                   |
| `todos`    | `title`                                   |

```bash
# Search posts by title or body
GET /api/posts?q=first

# Combine search with filter
GET /api/posts?q=Post&userId=1

# Search todos
GET /api/todos?q=groceries
```

<a id="sorting"></a>
### Sắp xếp

| Tham số  | Giá trị        | Mô tả                                 |
|----------|----------------|--------------------------------------|
| `_sort`  | tên cột        | Cột dùng để sắp xếp                   |
| `_order` | `asc` / `desc` | Thứ tự sắp xếp (mặc định: `asc`)    |

```bash
# Sort posts by title ascending
GET /api/posts?_sort=title&_order=asc

# Sort posts by title descending
GET /api/posts?_sort=title&_order=desc

# Combine sort with pagination
GET /api/posts?_sort=id&_order=desc&_limit=2
```

<a id="system-endpoints"></a>
### Điểm cuối hệ thống

| Đường dẫn                         | Mô tả                                 |
|-----------------------------------|--------------------------------------|
| `GET /`                           | Thông tin API và các endpoint có sẵn |
| `GET /api`                        | Thông tin API (như trên)              |
| `GET /health`                     | Trạng thái máy chủ (Redis, các bảng, cấu hình giới hạn tần suất) |
| `GET /api/health`                 | Như trên                              |
| `GET /api/admin/settings`         | Liệt kê toàn bộ thiết lập (cần xác thực) |
| `PATCH /api/admin/settings/:key`  | Cập nhật giá trị thiết lập. Các thay đổi về giới hạn tần suất và Redis có **hiệu lực ngay** khi máy chủ đang chạy (cần xác thực) |
| `POST /api/admin/reset-database`  | Xóa dữ liệu trong các bảng và nạp lại từ JSONPlaceholder (cần xác thực) |

<a id="admin-api"></a>
### API quản trị

Các endpoint quản trị được bảo vệ bằng xác thực token Bearer, sử dụng biến môi trường `ADMIN_KEY`. Giá trị thiết lập được lưu trong bảng `settings` của cơ sở dữ liệu.

```bash
# List all settings
curl http://localhost:3000/api/admin/settings \
  -H "Authorization: Bearer my-secret-key"

# Update a setting
curl -X PATCH http://localhost:3000/api/admin/settings/NODE_ENV \
  -H "Authorization: Bearer my-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"value": "production"}'

# Reset database (clears all data and re-fetches from JSONPlaceholder)
curl -X POST http://localhost:3000/api/admin/reset-database \
  -H "Authorization: Bearer my-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"confirm": true}'
```

`ADMIN_KEY` được băm bằng **argon2** trước khi lưu. Khi cập nhật mật khẩu qua `PATCH /api/admin/settings/ADMIN_KEY`, giá trị mới được tự động băm. Mật khẩu không bao giờ được lưu dưới dạng văn bản thuần.

**Cập nhật cấu hình khi đang chạy**: Khi cập nhật cấu hình giới hạn tần suất (`RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`) hoặc cấu hình kết nối Redis (`REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`, `REDIS_PASSWORD`, `REDIS_URL`), máy chủ áp dụng thay đổi tức thời qua lớp `RuntimeConfig` mà không cần khởi động lại. Thay đổi giới hạn tần suất gọi `rateLimiter.updateConfig()` để cập nhật hành vi middleware ngay; cấu hình Redis kích hoạt kết nối lại an toàn qua `Redis.reconnect()`.

Kết quả xác minh Argon2 được **lưu đệm trong bộ nhớ trong 5 giây** cho mỗi token để tránh băm lặp lại khi có các yêu cầu quản trị liên tiếp. Khi có lỗi, kết quả cũng được lưu đệm là không hợp lệ, nhằm ngăn rò rỉ qua thời gian phản hồi hoặc thông báo lỗi.

---

<a id="response-headers"></a>
## Header phản hồi

Mọi phản hồi đều có header CORS và giới hạn tốc độ:

```
Access-Control-Allow-Origin: *
X-Powered-By: json-api-server/1.0
X-RateLimit-Limit:     100
X-RateLimit-Remaining: 99
X-RateLimit-Reset:     58      ← seconds until window resets
X-RateLimit-Store:     redis   ← "redis" or "memory"
```

Khi vượt giới hạn tốc độ, máy chủ trả về `429 Too Many Requests`:

```
X-RateLimit-Limit:     100
X-RateLimit-Remaining: 0
X-RateLimit-Reset:     0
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

<a id="examples"></a>
## Ví dụ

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

---

<a id="architecture"></a>
## Kiến trúc

```
json-api-server/
├── bin/
│   └── start.js                 # Entry point — loads .env via src/config/load-env.js, starts server
├── src/
│   ├── config/
│   │   ├── index.js              # Centralized config — auto-loads dotenv via load-env.js, exports camelCase
│   │   ├── load-env.js           # Shared dotenv loader — auto-run on require, skips in production
│   │   ├── runtime-config.js     # Thread-safe in-memory config overrides for runtime updates (rate-limit, Redis)
│   │   └── setting-defs.js       # Setting definitions for 14 env vars (NODE_ENV, PORT, ADMIN_KEY, etc.)
│   ├── db/
│   │   ├── index.js              # SQLite layer (node:sqlite) — CRUD operations (reads config)
│   │   ├── migrate.js            # Table creation (standalone via npm run db:migrate)
│   │   ├── seed.js               # Fetches seed data from JSONPlaceholder API, auto-runs migrate
│   │   ├── seed-settings.js      # Seeds 14 env vars (NODE_ENV, PORT, ADMIN_KEY, etc.) into settings table
│   │   └── sql-logger.js         # Shared Proxy wrappers — logs exec/prepare/run/get/all to stderr
│   ├── middleware/
│   │   └── rate-limiter.js       # Rate limiter (Redis/in-memory, circuit breaker, escalating blocks)
│   ├── redis/
│   │   └── index.js              # Pure-Node Redis client via RESP protocol over TCP
│   ├── public/
│   │   ├── favicon.ico           # Favicon (ICO format)
│   │   ├── favicon.png           # Favicon (PNG format)
│   │   └── license.md            # Flaticon license file
│   └── server/
│       ├── index.js              # HTTP server, graceful shutdown, startup orchestration
│       └── route.js              # Route parser, request handlers, admin auth, favicon, runtime config updates
├── tests/
│   ├── config/
│   │   ├── config.test.js           # Config defaults and env var branches (9)
│   │   └── load-env.test.js         # Load-env file loading chain and error paths (7)
│   ├── db/
│   │   ├── database.test.js         # Database CRUD, pagination, search, sort, SQL injection, cascade delete (11)
│   │   ├── migrate.test.js          # Migration success and failure paths (2)
│   │   ├── seed.test.js             # Seed with real DB + mocked deps, JSONPlaceholder fetch (5)
│   │   └── sql-logger.test.js       # SQL query logger wrapping (5)
│   ├── middleware/
│   │   └── rate-limiter.test.js     # In-memory, Redis, circuit breaker, proxy IPs, updateConfig (57)
│   ├── redis/
│   │   └── redis.test.js            # RESP protocol encoding/parsing, constructor options, eval, reconnect (33)
│   ├── server/
│   │   ├── coverage-printlog.test.js # Printlog and server export V8 coverage (4)
│   │   ├── graceful-shutdown.test.js # SIGINT/SIGTERM handler coverage (1)
│   │   ├── index.test.js            # Server request handler, admin auth, graceful shutdown (13)
│   │   ├── integration.test.js      # API integration tests — real HTTP + SQLite, runtime PATCH (81)
│   │   └── route.test.js            # Route parsing, favicon, health, admin auth cache, runtime config (18)
│   ├── README.md                    # Testing documentation (English)
│   ├── README.vi.md                 # Testing documentation (Vietnamese)
│   └── helpers/
│       ├── coverage.js              # Test-coverage utilities (save/restore/setEnv/clearCjs/configMockFactory)
│       ├── index.js                 # startServer / stopServer / request utilities
│       ├── mock-factory.js          # Mock factory helpers (mkDb/mkReq/mkRes/mkRedis/mkSettingsTable)
│       └── seed.js                  # Standalone script to create & seed temp DB
│   └── seed-settings-coverage.test.js  # Seed-settings.js V8 coverage (4)
├── manual/
│   ├── admin.sh                 # Admin panel curl commands
│   ├── albums.sh                # Albums endpoints
│   ├── comments.sh              # Comments endpoints
│   ├── curl.sh                  # Quick curl commands
│   ├── health.sh                # Health endpoint
│   ├── inspect-queries.sql      # SQL queries for database inspection
│   ├── inspect.sh               # Database inspection script
│   ├── inspect-docker-data.sh   # Docker data inspection script
│   ├── photos.sh                # Photos endpoints
│   ├── posts.sh                 # Posts endpoints
│   ├── todos.sh                 # Todos endpoints
│   └── users.sh                 # Users endpoints
├── manual-test-coverage/
│   ├── README.md                    # Coverage verification documentation
│   └── verify-commit-coverage.sh    # Coverage verification script
├── Dockerfile                   # Docker image definition
├── docker-entrypoint.sh         # Container entrypoint script
├── .dockerignore                # Docker ignore rules
├── storage/                     # SQLite database files (auto-created)
├── temp/                        # Temporary files (gitignored)
├── .env                         # Base configuration (tried first in development — highest priority)
├── .env.dev                     # Development fallback (tried if .env not found)
├── .env.test                    # Test configuration (port 3001, separate DB, no rate limit)
├── .env.prod.example            # Production template (copy to .env.prod)
├── .env.example                 # Reference for all available variables
├── package.json                 # Metadata and scripts
├── LICENSE                      # MIT license
├── README.md                    # Documentation
├── .gitignore                   # Git ignore rules
└── vitest.config.js             # Vitest test runner configuration
```

<a id="startup-flow"></a>
### Luồng khởi động

```
bin/start.js → src/config/load-env.js (loads .env per NODE_ENV, skipped in production)
  → src/server/index.js
      ├── src/config/index.js     (centralized config, auto-loads dotenv)
      ├── src/db/index.js         (SQLite CRUD)
      ├── src/redis/index.js      (pure RESP + AUTH + URL)
      └── src/middleware/rate-limiter.js (Redis || in-memory, circuit breaker, escalating blocks)

# Standalone scripts: npm run db:migrate / npm run db:seed / npm run db:setup (config loads dotenv automatically)
```

<a id="request-flow"></a>
### Luồng xử lý yêu cầu

```
HTTP Request → CORS headers → Rate limiter → Route parser → Handler → JSON Response
```

---

<a id="database"></a>
## Cơ sở dữ liệu

- **7 bảng:** `users`, `posts`, `comments`, `albums`, `photos`, `todos`, `settings`
- **Chế độ WAL** giúp cải thiện hiệu suất đọc đồng thời.
- **Khóa ngoại** được áp dụng qua `PRAGMA foreign_keys=ON`.
- **Dữ liệu mẫu** được lấy từ [JSONPlaceholder](https://jsonplaceholder.typicode.com) trong lần chạy đầu:
  - 10 người dùng (`address` và `company` lưu dạng JSON, được phân tích khi đọc)
  - 100 bài viết
  - 500 bình luận
  - 100 album
  - 5.000 ảnh
  - 200 việc cần làm
  - 14 thiết lập (biến môi trường: `NODE_ENV`, `PORT`, `DB_PATH`, `DEBUG_SQL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`, `REDIS_PASSWORD`, `REDIS_URL`, `RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, `DEFAULT_PAGE_SIZE`, `ADMIN_KEY`)

<a id="helper-script"></a>
### Tập lệnh hỗ trợ

```bash
sqlite3 storage/data.db < manual/inspect-queries.sql
```

Tập lệnh chạy các truy vấn để kiểm tra số dòng, metadata cột, quan hệ dữ liệu, tính toàn vẹn và thống kê.

<a id="database-scripts"></a>
### Tập lệnh cơ sở dữ liệu

| Tập lệnh     | Lệnh                      | Mô tả                                                 |
|---------------|---------------------------|-------------------------------------------------------|
| `db:migrate`  | `npm run db:migrate`      | Tạo 7 bảng (config.js nạp dotenv)                     |
| `db:seed`     | `npm run db:seed`         | Lấy dữ liệu mẫu từ [JSONPlaceholder](https://jsonplaceholder.typicode.com), tự động chạy migrate và seed-settings |
| `db:seed-settings` | `npm run db:seed-settings` | Nạp biến môi trường vào bảng `settings` (config.js nạp dotenv) |
| `db:setup`    | `npm run db:setup`        | Chạy `db:seed` và `db:seed-settings` (migrate, JSONPlaceholder và thiết lập từ môi trường) |
| `test`        | `npm test`                | Chạy các bài kiểm thử tích hợp bằng vitest              |
| `test:coverage` | `npm run test:coverage` | Chạy kiểm thử kèm báo cáo độ bao phủ V8                 |

---

<a id="testing"></a>
## Kiểm thử

Sử dụng **vitest** với **đo độ bao phủ gốc của V8**. **250 bài kiểm thử trong 14 tệp** bao quát toàn bộ hệ thống, từ kiểm thử tích hợp (máy chủ HTTP thật và SQLite) đến kiểm thử đơn vị cho từng mô-đun.

```bash
npm test              # Run all tests once
npm run test:watch    # Watch mode
npm run test:coverage # With coverage report (100% across all metrics)
```

Xem [tests/README.md](tests/README.md) để biết tài liệu đầy đủ.
---

<a id="implementation-notes"></a>
## Ghi chú triển khai

- **Ít phụ thuộc khi chạy** — chỉ dùng `argon2` để băm mật khẩu quản trị; những phần còn lại dùng các mô-đun tích hợp của Node.js (`http`, `url`, `fs`, `path`, `net`, `node:sqlite`). `dotenv` là phụ thuộc phát triển.
- **Giao thức RESP thuần** — trình khách Redis trong `src/redis/index.js` triển khai giao thức tuần tự hóa Redis trên socket TCP thô mà không dùng thư viện bên thứ ba. Hỗ trợ xác thực mật khẩu bằng `AUTH` và chuỗi kết nối `REDIS_URL`.
- **Cấu hình tập trung** — tất cả biến môi trường được đọc trong `src/config/index.js` và xuất dưới dạng camelCase (`port`, `dbPath`, `redisOpts`, `rateLimitMax`, `dbDebugSql`, `sensitiveKeys`, v.v.) để dùng trong toàn bộ mã nguồn.
- **Bộ giới hạn tần suất** — \`src/middleware/rate-limiter.js\` có cơ chế ngắt mạch khi Redis gặp lỗi, nhận diện IP qua proxy tin cậy theo CIDR, tăng dần thời gian chặn (5 phút → 20 phút → 1 giờ), dùng tập lệnh Redis Lua nguyên tử và cơ chế dự phòng trong bộ nhớ loại bỏ theo LRU. \`createRateLimiter()\` nhận trực tiếp các tùy chọn thay vì đọc cấu hình khi cần.
- **Cấu hình khi đang chạy** — Cập nhật cấu hình giới hạn tần suất hoặc Redis qua API quản trị để áp dụng thay đổi tức thời bằng `RuntimeConfig` (ghi đè trong bộ nhớ), không cần khởi động lại máy chủ. Giới hạn tần suất được cập nhật ngay bằng `rateLimiter.updateConfig()`; Redis kết nối lại bằng `Redis.reconnect()`.
- **Tập lệnh dữ liệu mẫu dễ kiểm thử**: `src/db/seed.js` nhận cả `database` lẫn `fetch` qua dependency injection, cho phép kiểm thử đơn vị đầy đủ mà không cần mock `require()`.
- **Ghi nhật ký truy vấn SQL** — `src/db/sql-logger.js` xuất các bộ bọc Proxy `wrapDb` và `wrapStmt` để ghi lại các lệnh gọi `exec`, `prepare`, `run`, `get` và `all` vào stderr. `src/db/index.js` sử dụng chúng qua `getWrappedDb()` khi `DEBUG_SQL=true`.
- **Hỗ trợ nhiều môi trường** — `src/config/index.js` gọi `src/config/load-env.js` ở cấp mô-đun để nạp lần lượt các tệp dotenv theo thứ tự ưu tiên với `override: false`. Các giá trị có sẵn trong `process.env` và tệp đứng trước được ưu tiên hơn tệp sau. Các thành phần (máy chủ, migrate và seed) chỉ cần gọi `src/config/index.js` để nhận đúng giá trị. Trong môi trường production, dotenv bị bỏ qua hoàn toàn; biến môi trường phải do môi trường triển khai cung cấp.
- **Ngăn chèn mã SQL** — `src/db/index.js` xác thực `_sort` theo danh sách cột được cho phép và đặt định danh trong `""`; các ký tự đại diện LIKE (`%`, `_`) được thoát để ngăn chèn mã qua tham số `q`
- **Bộ nhớ đệm xác thực Argon2** — `src/server/route.js` lưu đệm kết quả xác minh `ADMIN_KEY` trong `Map` với TTL 5 giây và giới hạn 1.000 mục, tránh băm bằng argon2 nhiều lần khi các yêu cầu quản trị đến dồn dập
- **CORS** bật trên mọi route.
- **Tắt có kiểm soát**: xử lý `SIGINT` và `SIGTERM` để đóng máy chủ và kết nối Redis an toàn.

<a id="license"></a>
## Giấy phép

[MIT](LICENSE) — Copyright (c) 2026 Dang Khoa &lt;i.am@dangkhoa.dev&gt;

<a id="credits"></a>
## Ghi công

Dự án này sử dụng hình ảnh từ Flaticon:
* [Bộ nhãn dán về tính bền vững](https://www.flaticon.com/free-stickers/sustainability) do [Manuel Viveros - Flaticon](https://www.flaticon.com/authors/manuel-viveros?type=sticker) tạo

<!-- Bản dịch của phiên bản tiếng Anh 8355e681ab4a. -->
