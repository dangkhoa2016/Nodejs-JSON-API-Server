<a id="testing"></a>
# Kiểm thử

> 🌐 Ngôn ngữ: [English](README.md) | **Tiếng Việt**

<a id="stack"></a>
## Công nghệ

- **vitest** — trình chạy kiểm thử
- **@vitest/coverage-v8** — đo độ bao phủ mã bằng V8

<a id="commands"></a>
## Lệnh

```sh
npm test                 # Run all tests once
npm run test:watch       # Watch mode
npm run test:coverage    # Run with coverage report
```

<a id="structure"></a>
## Cấu trúc

```
tests/
  config/
    config.test.js                   # Config defaults and env var branches (9 tests)
    load-env.test.js                 # Chain-loading, override:false, production skip, fallback (7 tests)
  db/
    database.test.js                 # Database CRUD, pagination, search, sort, SQL injection, cascade delete (11 tests)
    migrate.test.js                  # Migration success and failure paths (2 tests)
    seed.test.js                     # Seed with real DB + mocked deps, JSONPlaceholder fetch (5 tests)
    sql-logger.test.js               # SQL query logger wrapping tests (5 tests)
  middleware/
    rate-limiter.test.js             # In-memory, Redis, circuit breaker, proxy IPs, updateConfig hot-swap (57 tests)
  redis/
    redis.test.js                    # RESP protocol encoding/parsing, constructor options, eval method, reconnect (33 tests)
  server/
    coverage-printlog.test.js        # Printlog and server export V8 coverage (4 tests)
    graceful-shutdown.test.js        # SIGINT/SIGTERM handler coverage (1 test)
    integration.test.js              # API integration tests — real HTTP + SQLite, runtime PATCH settings (81 tests)
    index.test.js                    # Server request handler, admin auth, graceful shutdown (13 tests)
    route.test.js                    # Route parsing, favicon, health, admin auth cache, runtime config updates (18 tests)
  helpers/
    coverage.js                      # Shared test utilities (save/restore/setEnv/clearCjs/configMockFactory)
    mock-factory.js                  # Mock factory helpers (mkDb/mkReq/mkRes/mkRedis/mkSettingsTable)
    index.js                         # startServer / stopServer / request utilities
    seed.js                          # Standalone script to create & seed temp DB
  seed-settings-coverage.test.js     # Seed-settings.js V8 coverage (4 tests)
```

**Tổng cộng: 250 bài kiểm thử trong 14 tệp.**

<a id="test-design"></a>
## Thiết kế kiểm thử

<a id="integration-tests-testsserverintegrationtestjs"></a>
### Kiểm thử tích hợp (`tests/server/integration.test.js`)

Mỗi lần chạy tạo một cơ sở dữ liệu SQLite tạm thời, độc lập, nạp dữ liệu kiểm thử bằng tiến trình con (`helpers/seed.js`), rồi khởi động máy chủ trên cổng 3199. Bài kiểm thử gửi yêu cầu HTTP thực và xác minh toàn bộ vòng đời của yêu cầu, bao gồm phân trang (`_page`/`_limit`/`_start`/`_end`), tìm kiếm (`q`), sắp xếp (`_sort`/`_order`) và các thao tác CRUD. Hàm hỗ trợ kiểm thử tắt cơ chế giới hạn tốc độ bằng `RATE_LIMIT_ENABLED=false`. Thư mục tạm được dọn dẹp sau khi toàn bộ bài kiểm thử kết thúc.

<a id="unit-tests-testsconfig-testsdb-testsmiddleware-testsredis-testsserver"></a>
### Kiểm thử đơn vị (`tests/config/`, `tests/db/`, `tests/middleware/`, `tests/redis/`, `tests/server/`)

Kiểm thử đơn vị kiểm tra riêng từng mô-đun mã nguồn. Mỗi mô-đun có một tệp kiểm thử riêng:

| Mô-đun                         | Tệp kiểm thử                    | Phương pháp |
|--------------------------------|------------------------------|----------|
| `config/index.js`              | `tests/config/config.test.js` | Nhập lại mô-đun với các giá trị `process.env` khác nhau |
| `config/runtime-config.js`     | _(được kiểm tra qua route.test.js và integration.test.js)_ | Ghi đè cấu hình trong bộ nhớ khi cập nhật cài đặt lúc chạy |
| `config/load-env.js`           | `tests/config/load-env.test.js` | Thư mục biến môi trường tạm, dotenv giả lập; kiểm tra chuỗi nạp, override:false, ENOENT và lỗi phân tích cú pháp |
| `db/index.js`                  | `tests/db/database.test.js`   | Dùng cơ sở dữ liệu `node:sqlite` thực; kiểm tra phân trang, tìm kiếm, sắp xếp và SQL injection |
| `middleware/rate-limiter.js`   | `tests/middleware/rate-limiter.test.js` | Nhập mô-đun một lần; giả lập Redis và kho trong bộ nhớ; kiểm tra circuit breaker, IP qua proxy và thời gian chặn tăng dần |
| `redis/index.js`               | `tests/redis/redis.test.js`  | Kiểm tra trực tiếp mã hóa và phân tích RESP, cùng các tùy chọn hàm khởi tạo |
| `server/index.js`              | `tests/server/index.test.js`  | Gọi `requestHandler()` với đối tượng yêu cầu/phản hồi giả lập; chèn cơ sở dữ liệu giả lập vào bộ nhớ đệm CJS; kiểm tra bộ nhớ đệm xác thực và tắt máy chủ an toàn (13 bài kiểm thử) |
| `server/route.js`              | `tests/server/route.test.js`  | Phân tích tuyến, favicon, thân yêu cầu null, endpoint kiểm tra trạng thái, xác thực quản trị, loại bỏ mục khỏi bộ nhớ đệm xác thực, reset-database, tuyến không xác định và cập nhật cấu hình lúc chạy (giới hạn tốc độ và Redis) |
| `server/index.js` (ESM)        | `tests/server/coverage-printlog.test.js` | Dùng `import()` động để V8 theo dõi printLog, startServer và nhánh bắt lỗi 500 |
| `server/index.js` (tiến trình con) | `tests/server/graceful-shutdown.test.js` | Gửi SIGINT/SIGTERM qua tiến trình con (độ bao phủ V8) |
| `db/migrate.js`                | `tests/db/migrate.test.js`   | Chạy migration thực và kiểm tra nhánh lỗi khi cơ sở dữ liệu bị hỏng |
| `db/seed.js`                   | `tests/db/seed.test.js`      | Tiêm phụ thuộc: truyền vào `database` và `fetch` |
| `db/seed-settings.js`          | `tests/seed-settings-coverage.test.js` | Các nhánh dùng cơ sở dữ liệu thực và giả lập (độ bao phủ V8) |
| `db/sql-logger.js`             | `tests/db/sql-logger.test.js`| Kiểm tra hành vi lớp bọc proxy với exec/prepare/run/get/all |

<a id="key-testing-patterns"></a>
### Các kỹ thuật kiểm thử chính

- **Chèn vào bộ nhớ đệm CJS**: Kiểm thử máy chủ chèn `db/index.js` giả lập vào `require.cache` của CJS trước khi nạp `server/index.js`, để các lần gọi `require()` của CommonJS nhận đúng mô-đun giả lập.
- **Kiểm thử bộ giới hạn tốc độ**: `middleware/rate-limiter.js` nhận tùy chọn qua `createRateLimiter({enabled, max, windowMs})`, giúp kiểm tra nhiều cấu hình, giả lập Redis và mô phỏng trạng thái circuit breaker mà không cần nhập lại mô-đun. Bài kiểm thử bao gồm chế độ dự phòng trong bộ nhớ, chế độ Redis, trích xuất IP qua proxy theo CIDR và thời gian chặn tăng dần.
- **Tiêm phụ thuộc khi nạp dữ liệu mẫu**: `db/seed.js` nhận các tham số `database` và `fetch`, nên không cần giả lập `require('https')` và `require('../db')`.
- **Kiểm thử cấu hình lúc chạy**: Các thay đổi cấu hình lúc chạy được kiểm tra bằng cả kiểm thử đơn vị (`route.test.js` với kỹ thuật chèn vào bộ nhớ đệm CJS) và kiểm thử tích hợp (`integration.test.js` gửi yêu cầu HTTP thực). Phương thức `updateConfig()` trên middleware giới hạn tốc độ được kiểm tra trực tiếp trong `rate-limiter.test.js`, còn khả năng kết nối lại Redis được kiểm tra trong `redis.test.js` với máy chủ TCP thực.
- **Chỉ thị đo độ bao phủ của V8**: Chú thích `/* v8 ignore */` loại trừ những nhánh mà V8 không theo dõi được qua chuỗi mô-đun CJS, chẳng hạn điểm vào CLI, trình xử lý tín hiệu và các phần đo không được giữa các worker.

<a id="configuration"></a>
## Cấu hình

`vitest.config.js` đặt `NODE_ENV=test` và `PORT=3199`. Cơ chế giới hạn tốc độ bị tắt trong hàm hỗ trợ kiểm thử tích hợp (`tests/helpers/index.js`) nhưng được bật mặc định trong kiểm thử đơn vị, nhằm kiểm tra đầy đủ bộ giới hạn tốc độ, bao gồm circuit breaker và thời gian chặn tăng dần.

## CI/CD

GitHub Actions (`.github/workflows/test.yml`) chạy kiểm thử trên Node.js 22, 23 và 26. Báo cáo độ bao phủ chỉ được tạo trên Node.js 26 và được tải lên dưới dạng artifact.

<a id="coverage"></a>
## Độ bao phủ

```sh
npm run test:coverage
```

| Chỉ số      | Độ bao phủ |
|-------------|----------|
| Câu lệnh    | 100%    |
| Nhánh       | 100%    |
| Hàm         | 100%    |
| Dòng        | 100%    |

Tất cả các tệp mã nguồn đạt độ bao phủ V8 100% ở mọi chỉ số.

<!-- Bản dịch của phiên bản tiếng Anh 6cb6caeabbd4. -->
