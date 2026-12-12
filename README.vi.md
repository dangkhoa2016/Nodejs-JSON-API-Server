# Node.js JSON API Server

[![Nodejs 22.x](https://img.shields.io/badge/Nodejs-22.x-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Nodejs 24.x](https://img.shields.io/badge/Nodejs-24.x-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Nodejs 26.x](https://img.shields.io/badge/Nodejs-26.x-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![CI](https://github.com/dangkhoa2016/Nodejs-JSON-API-Server/actions/workflows/test.yml/badge.svg)](https://github.com/dangkhoa2016/Nodejs-JSON-API-Server/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> 🌐 Language / Ngôn ngữ: [English](README.md) | **Tiếng Việt**

Một REST API tương thích JSONPlaceholder, được xây dựng chủ yếu bằng **Node.js built-ins** — dependency runtime duy nhất là `argon2` dùng để băm mật khẩu admin. Dùng `node:sqlite` để lưu trữ và một Redis client tự xây dựng trên giao thức RESP qua TCP sockets.

## Bắt đầu nhanh

Yêu cầu Node.js từ 22.13.0 và Yarn Classic 1.x. Redis là tùy chọn. Khi không có Redis, giới hạn tần suất dùng bộ nhớ cục bộ.

```bash
git clone https://github.com/dangkhoa2016/Nodejs-JSON-API-Server.git
cd Nodejs-JSON-API-Server
yarn install --frozen-lockfile
yarn db:setup
yarn start
```

`db:setup` tạo bảng SQLite, nạp cài đặt và lấy dữ liệu mẫu qua mạng từ JSONPlaceholder.

Mở terminal thứ hai để kiểm tra máy chủ hoặc lấy danh sách bài viết.

```bash
curl -fsS http://localhost:3000/health
curl -fsS 'http://localhost:3000/api/posts?_page=1&_limit=3'
```

## Điểm nổi bật

- **Zero-framework, dependency tối thiểu** — Chỉ **1 dependency production** (`argon2`). HTTP, SQLite, networking — tất cả đều dùng built-ins của Node.js. Không Express, không ORM, không Redis driver.
- **Redis client tự xây dựng** — Một Redis client hoàn chỉnh triển khai **giao thức RESP** qua TCP sockets. Hỗ trợ `AUTH`, `SELECT`, `EVAL` (Lua script), chuỗi kết nối URL, và tự động kết nối lại — tất cả trong ~200 dòng.
- **Giới hạn tốc độ đa tầng** — Redis (Lua nguyên tử), fallback sang in-memory (LRU, 10k mục). Tích hợp circuit breaker (3 lỗi → mở 30s), trích xuất IP proxy dựa trên CIDR, và thời gian chặn tăng dần (5 ph → 20 ph → 1 giờ).
- **Docker tối ưu cho production** — Multi-stage build, **user không phải root**, tự động thiết lập DB khi khởi động, file `.env` bị loại trừ. Dotenv bị bỏ qua trong production — mọi cấu hình đều qua biến môi trường.
- **Cấu hình runtime** — Cập nhật cài đặt rate-limit và Redis qua admin API **mà không cần khởi động lại**. Thay đổi có hiệu lực ngay lập tức qua ghi đè trong bộ nhớ.
- **Bảo mật Argon2** — Mật khẩu admin được băm bằng argon2, kết quả được lưu cache với TTL 5 giây và LRU 1k mục. Ngăn chặn SQL injection qua danh sách trắng cột và thoát LIKE. Giới hạn kích thước body ở 1 MB.
- **Dev server với file watching tích hợp** — `npm run dev` dùng cờ `--watch` gốc của Node. Không cần Nodemon, chokidar, hay bất kỳ dependency thêm nào.
- **Tài liệu song ngữ** — Đầy đủ tài liệu bằng **tiếng Anh và tiếng Việt** cho README, hướng dẫn kiểm thử và kiến trúc kỹ thuật.

## Công nghệ sử dụng

- **Node.js 22.13.0+** — runtime với `node:sqlite`, `node:http`, `node:net` tích hợp sẵn
- **node:sqlite** — cơ sở dữ liệu SQLite (tích hợp sẵn)
- **node:http** — HTTP server (tích hợp sẵn, không dùng Express/Fastify)
- **node:net** — TCP sockets cho Redis client RESP tự xây dựng (tích hợp sẵn)
- **argon2** — băm mật khẩu an toàn cho xác thực admin (dependency runtime duy nhất)
- **RESP protocol** — Redis client tự xây dựng, triển khai Redis Serialization Protocol qua TCP
- **dotenv** — tải file môi trường (chỉ là dev dependency, bỏ qua trong production)
- **vitest** — trình chạy kiểm thử với vùng phủ V8 gốc (dev dependency)

## Docker

### Tải image từ GHCR

```bash
IMAGE=ghcr.io/dangkhoa2016/nodejs-json-api-server:latest
docker pull "$IMAGE"
```

Workflow xuất bản image cho Linux AMD64 và ARM64 khi `Test` qua kiểm thử trên `main`. Dùng tag `latest-<SHA ngắn>` để triển khai một commit cụ thể. Chủ repository cần đặt package ở chế độ công khai sau lần xuất bản đầu tiên để cộng đồng có thể tải image.

### Build từ mã nguồn

```bash
docker build -t json-api-server .
IMAGE=json-api-server
```

### Chạy container

```bash
docker run -d --name json-api-server \
  -p 127.0.0.1:3000:3000 \
  -v json-api-node-data:/app/storage \
  "$IMAGE"
curl -fsS --retry 15 --retry-connrefused http://localhost:3000/health
```

Entrypoint tạo cơ sở dữ liệu và seed cấu hình cục bộ theo mặc định, không gọi nguồn dữ liệu mẫu. Thêm `-e SEED_DATA_ON_STARTUP=true` trước tên image để nạp dữ liệu mẫu. Volume lưu SQLite qua các lần tạo lại container. Image chạy bằng người dùng `app` và đọc cấu hình từ biến môi trường.

Để cấu hình khóa quản trị hoặc Redis, sao chép `.env.prod.example` thành `.env.prod`, điền các giá trị cần dùng và thêm `--env-file .env.prod` trước tên image.

## Cấu hình

Dùng [`.env.example`](.env.example) khi phát triển. `PORT` mặc định là `3000` và SQLite lưu tại `./storage/data.db`. Đặt `ADMIN_KEY` trước khi nạp cài đặt để bật API quản trị. Đặt `REDIS_URL` nếu dùng Redis. Xem [cấu hình chi tiết](docs/TECHNICAL.vi.md#cấu-hình).

## API Endpoints

### Tài nguyên

| Method   | Path                        | Mô tả                  |
|----------|-----------------------------|------------------------------|
| `GET`    | `/api/users`                | Danh sách tất cả user        |
| `GET`    | `/api/users/:id`            | Lấy user theo ID             |
| `GET`    | `/api/users/:id/posts`      | Bài viết của user            |
| `GET`    | `/api/users/:id/albums`     | Album của user               |
| `GET`    | `/api/users/:id/todos`      | Việc cần làm của user        |
| `GET`    | `/api/posts`                | Danh sách tất cả bài viết    |
| `GET`    | `/api/posts/:id`            | Lấy bài viết theo ID         |
| `GET`    | `/api/posts/:id/comments`   | Bình luận của bài viết       |
| `GET`    | `/api/comments`             | Danh sách tất cả bình luận   |
| `GET`    | `/api/albums`               | Danh sách tất cả album       |
| `GET`    | `/api/albums/:id/photos`    | Ảnh trong album              |
| `GET`    | `/api/photos`               | Danh sách tất cả ảnh         |
| `GET`    | `/api/todos`                | Danh sách tất cả việc cần làm|
| `POST`   | `/api/:table`               | Tạo tài nguyên mới           |
| `PUT`    | `/api/:table/:id`           | Thay thế toàn bộ tài nguyên  |
| `PATCH`  | `/api/:table/:id`           | Cập nhật một phần            |
| `DELETE` | `/api/:table/:id`           | Xóa tài nguyên               |

CRUD công khai hỗ trợ sáu tài nguyên mẫu. Đọc hoặc cập nhật bảng `settings` cần xác thực qua [Admin API](#admin-api).

> **Xóa tầng (cascade)**: Xóa `user` sẽ xóa `posts`, `albums`, và `todos` của họ. Xóa `post` sẽ xóa `comments` của nó. Xóa `album` sẽ xóa `photos` của nó.

Mọi thao tác ghi yêu cầu JSON object; trường không hợp lệ hoặc sai kiểu trả 422, body không hợp lệ trả 400, xung đột ràng buộc trả 409. PUT thay thế toàn bộ trường (trường thiếu nhận giá trị mặc định), PATCH chỉ đổi trường được gửi.

### Lọc theo query string và phân trang

```bash
# Lọc bài viết theo userId
curl -fsS 'http://localhost:3000/api/posts?userId=1'

# Lọc việc cần làm theo userId và trạng thái hoàn thành
curl -fsS 'http://localhost:3000/api/todos?userId=1&completed=false'

# Lọc bình luận theo postId
curl -fsS 'http://localhost:3000/api/comments?postId=1'
```

Các cột có thể lọc khác nhau theo bảng (ví dụ: `title`, `email`, `username`). Trường `completed` chấp nhận chuỗi `true`/`false`.

### Phân trang

| Tham số    | Mô tả                                    | Ví dụ                      |
|-----------|------------------------------------------------|------------------------------|
| `_page`   | Số trang (bắt đầu từ 1), dùng với `_limit`     | `?_page=1&_limit=10`        |
| `_limit`  | Số mục mỗi trang (mặc định: `DEFAULT_PAGE_SIZE`)| `?_page=2&_limit=5`         |
| `_start`  | Chỉ số bắt đầu để cắt                         | `?_start=10&_end=20`        |
| `_end`    | Chỉ số kết thúc (không bao gồm) để cắt         | `?_start=0&_end=5`          |

Danh sách tài nguyên dùng `DEFAULT_PAGE_SIZE` (10) theo mặc định và bị giới hạn bởi `MAX_PAGE_SIZE` (100), kể cả truy vấn chỉ có offset. Khoảng đảo ngược trả HTTP 400. Nested route luôn áp dụng ID của tài nguyên cha.

### Tìm kiếm

Tìm kiếm trên các cột văn bản bằng tham số `q`. Các cột có thể tìm kiếm khác nhau theo bảng:

| Bảng       | Cột có thể tìm kiếm                    |
|------------|-------------------------------------------|
| `users`    | `name`, `username`, `email`               |
| `posts`    | `title`, `body`                           |
| `comments` | `name`, `email`, `body`                   |
| `albums`   | `title`                                   |
| `photos`   | `title`                                   |
| `todos`    | `title`                                   |

```bash
# Tìm bài viết theo tiêu đề hoặc nội dung
curl -fsS 'http://localhost:3000/api/posts?q=first'

# Kết hợp tìm kiếm với bộ lọc
curl -fsS 'http://localhost:3000/api/posts?q=Post&userId=1'

# Tìm việc cần làm
curl -fsS 'http://localhost:3000/api/todos?q=groceries'
```

### Sắp xếp

| Tham số    | Giá trị         | Mô tả                          |
|----------|----------------|--------------------------------------|
| `_sort`  | tên cột        | Cột để sắp xếp                       |
| `_order` | `asc` / `desc` | Hướng sắp xếp (mặc định: `asc`)      |

```bash
# Sắp xếp bài viết theo tiêu đề tăng dần
curl -fsS 'http://localhost:3000/api/posts?_sort=title&_order=asc'

# Sắp xếp bài viết theo tiêu đề giảm dần
curl -fsS 'http://localhost:3000/api/posts?_sort=title&_order=desc'

# Kết hợp sắp xếp với phân trang
curl -fsS 'http://localhost:3000/api/posts?_sort=id&_order=desc&_limit=2'
```

### Endpoint hệ thống

| Path                              | Mô tả                          |
|-----------------------------------|--------------------------------------|
| `GET /`                           | Thông tin API với các endpoint có sẵn|
| `GET /api`                        | Thông tin API (giống như trên)       |
| `GET /health`                     | Trạng thái server (Redis, bảng, cấu hình giới hạn tốc độ) |
| `GET /api/health`                 | Giống như trên                       |
| `GET /api/admin/settings`         | Danh sách tất cả cài đặt (yêu cầu xác thực) |
| `PATCH /api/admin/settings/:key`  | Cập nhật giá trị cài đặt — thay đổi rate-limit & Redis có **hiệu lực ngay lập tức** (yêu cầu xác thực) |
| `POST /api/admin/reset-database`  | Xóa bảng dữ liệu và seed lại từ JSONPlaceholder (yêu cầu xác thực) |

### Admin API

Đặt `ADMIN_KEY` và nạp cài đặt trước lần sử dụng đầu tiên. API quản trị xác thực Bearer token bằng bản băm Argon2 trong bảng `settings`. Danh sách cài đặt che khóa quản trị, mật khẩu Redis và URL Redis.

```bash
# Danh sách tất cả cài đặt
curl http://localhost:3000/api/admin/settings \
  -H "Authorization: Bearer my-secret-key"

# Cập nhật cài đặt
curl -X PATCH http://localhost:3000/api/admin/settings/RATE_LIMIT_MAX \
  -H "Authorization: Bearer my-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"value": "120"}'

# Đặt lại database (xóa toàn bộ dữ liệu và tải lại từ JSONPlaceholder)
curl -X POST http://localhost:3000/api/admin/reset-database \
  -H "Authorization: Bearer my-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"confirm": true}'
```

`ADMIN_KEY` được băm bằng **argon2** trước khi lưu trữ. Khi cập nhật mật khẩu qua `PATCH /api/admin/settings/ADMIN_KEY`, giá trị mới tự động được băm. Mật khẩu không bao giờ được lưu dưới dạng văn bản thuần túy.

**Cập nhật cấu hình runtime**: Khi patching cài đặt rate-limit (`RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`) hoặc cài đặt kết nối Redis (`REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`, `REDIS_PASSWORD`, `REDIS_URL`), server áp dụng thay đổi ngay lập tức qua lớp `RuntimeConfig` — không cần khởi động lại. Thay đổi rate-limit gọi `rateLimiter.updateConfig()` để hot-swap hành vi middleware, trong khi cài đặt Redis kích hoạt kết nối lại an toàn qua `Redis.reconnect()`.

Kết quả xác minh Argon2 được **lưu cache trong bộ nhớ 5 giây** cho mỗi token, tránh băm lặp lại trên các request admin liên tiếp. Khi có lỗi, kết quả cũng được lưu cache là không hợp lệ — ngăn chặn rò rỉ thông tin qua timing hoặc thông báo lỗi.

---

Hai bản Node.js và Python dùng chung hợp đồng tài nguyên: JSON object đúng kiểu trường khai báo, phân trang có giới hạn, xóa cascade nhiều cấp và mã HTTP tương ứng. Cấu trúc JSON lỗi và tài liệu riêng theo framework vẫn khác nhau. Cấu hình proxy đáng tin cậy bằng `TRUSTED_PROXIES` (mảng JSON IP/CIDR); mặc định chỉ tin loopback. Request trong thời gian bị chặn không kéo dài lần chặn hiện tại.

## Response Headers

Các phản hồi đi qua bộ giới hạn tần suất đang bật có các header dưới đây. Tuyến kiểm tra trạng thái, thông tin API, favicon và yêu cầu CORS preflight bỏ qua bước giới hạn tần suất.

```
Access-Control-Allow-Origin: *
X-Powered-By: json-api-server/1.0
X-RateLimit-Limit:     100                     ← per-method: 100 (GET/HEAD), 50 (POST/PUT/PATCH), 33 (DELETE)
X-RateLimit-Remaining: 99
X-RateLimit-Reset:     <Unix timestamp>    ← thời điểm kết thúc cửa sổ hoặc lệnh chặn, tính bằng giây
X-RateLimit-Store:     redis   ← "redis" hoặc "memory"
```

Khi vượt quá giới hạn tốc độ, response `429 Too Many Requests` được trả về:

```
X-RateLimit-Limit:     100
X-RateLimit-Remaining: 0
X-RateLimit-Reset:     <Unix timestamp>    ← thời điểm kết thúc cửa sổ hoặc lệnh chặn, tính bằng giây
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

## Ví dụ

```bash
# Danh sách user
curl http://localhost:3000/api/users

# Tạo bài viết mới
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -d '{"userId": 1, "title": "Hello", "body": "World"}'

# Cập nhật một phần
curl -X PATCH http://localhost:3000/api/posts/1 \
  -H "Content-Type: application/json" \
  -d '{"title": "Updated title"}'

# Xóa
curl -X DELETE http://localhost:3000/api/posts/1

# Kiểm tra sức khỏe
curl http://localhost:3000/health
```

Xem [docs/TECHNICAL.vi.md](docs/TECHNICAL.vi.md) để biết kiến trúc và ghi chú triển khai chi tiết.

## Database

- **7 bảng:** `users`, `posts`, `comments`, `albums`, `photos`, `todos`, `settings`
- **Chế độ WAL** cho hiệu suất đọc đồng thời tốt hơn
- **Ràng buộc khóa ngoại** được thực thi qua `PRAGMA foreign_keys=ON`
- **Dữ liệu mẫu** được lấy từ [JSONPlaceholder](https://jsonplaceholder.typicode.com) lần chạy đầu:
  - 10 users (với `address` và `company` lưu dưới dạng JSON, phân tích khi đọc)
  - 100 bài viết
  - 500 bình luận
  - 100 album
  - 5000 ảnh
  - 200 việc cần làm
  - 14 cài đặt (biến môi trường: `NODE_ENV`, `PORT`, `DB_PATH`, `DEBUG_SQL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`, `REDIS_PASSWORD`, `REDIS_URL`, `RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, `DEFAULT_PAGE_SIZE`, `ADMIN_KEY`)

### Script hỗ trợ

```bash
sqlite3 storage/data.db < manual/inspect-queries.sql
```

Script này chạy các truy vấn toàn diện để kiểm tra số lượng dòng, metadata cột, quan hệ, kiểm tra toàn vẹn và thống kê.

### Script Database

| Script        | Lệnh                   | Mô tả                                           |
|---------------|---------------------------|-------------------------------------------------------|
| `db:migrate`  | `npm run db:migrate`      | Tạo 7 bảng (dotenv được tải bởi config.js)            |
| `db:seed`     | `npm run db:seed`         | Nạp dữ liệu mẫu từ [JSONPlaceholder](https://jsonplaceholder.typicode.com) sau khi tạo bảng |
| `db:seed-settings` | `npm run db:seed-settings` | Seed biến môi trường vào bảng `settings` (dotenv được tải bởi config.js) |
| `db:setup`    | `npm run db:setup`        | Tạo bảng, nạp dữ liệu mẫu, rồi nạp cài đặt |
| `test`        | `npm test`                | Chạy kiểm thử tích hợp vitest                         |
| `test:coverage` | `npm run test:coverage` | Chạy kiểm thử với báo cáo vùng phủ V8                 |

---

## Kiểm thử

Bộ kiểm thử Vitest gồm kiểm thử tích hợp qua HTTP và SQLite, cùng các bài kiểm thử đơn vị.

```bash
npm test              # Chạy tất cả kiểm thử một lần
npm run test:watch    # Chế độ watch
npm run test:coverage # Tạo báo cáo độ bao phủ V8
```

Xem [hướng dẫn kiểm thử](tests/README.vi.md) để biết tài liệu đầy đủ.

## Dự án tương tự

- [JSON API Server With Dashboard UI](https://github.com/dangkhoa2016/JSON-API-Server-With-Dashboard-UI) — Ứng dụng TypeScript có dashboard Vue cùng API REST và tRPC.
- [Python JSON API Server](https://github.com/dangkhoa2016/Python-JSON-API-Server) — API REST viết bằng Python, dùng FastAPI, SQLAlchemy bất đồng bộ và tài liệu OpenAPI tương tác.

## Giấy phép

[MIT](LICENSE) — Bản quyền (c) 2026 Dang Khoa &lt;i.am@dangkhoa.dev&gt;

## Ghi công

Dự án này có sử dụng tài nguyên đồ họa từ Flaticon:
* [Sustainability stickers](https://www.flaticon.com/free-stickers/sustainability) được sáng tạo bởi [Manuel Viveros - Flaticon](https://www.flaticon.com/authors/manuel-viveros?type=sticker)
