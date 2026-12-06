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
    database.test.js                 # Database CRUD, pagination, search, sort, SQL injection (10 tests)
    migrate.test.js                  # Migration success and failure paths (2 tests)
    seed.test.js                     # Seed with real DB + mocked deps, JSONPlaceholder fetch (5 tests)
    sql-logger.test.js               # SQL query logger wrapping tests (5 tests)
  middleware/
    rate-limiter.test.js             # In-memory and Redis rate limiter paths (6 tests)
  redis/
    redis.test.js                    # RESP protocol encoding/parsing, constructor options (25 tests)
  server/
    coverage-printlog.test.js        # Printlog and server export V8 coverage (4 tests)
    graceful-shutdown.test.js        # SIGINT/SIGTERM handler coverage (1 test)
    integration.test.js              # API integration tests — real HTTP + SQLite (77 tests)
    server.test.js                   # Server request handler, admin auth, graceful shutdown (13 tests)
  helpers/
    coverage.js                      # Shared test utilities (save/restore/setEnv/clearCjs)
    index.js                         # startServer / stopServer / request utilities
    seed.js                          # Standalone script to create & seed temp DB
    seed-settings-coverage.test.js   # Seed-settings.js V8 coverage (4 tests)
```

**Tổng cộng: 168 bài kiểm thử trong 13 tệp.**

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
| `config/load-env.js`           | `tests/config/load-env.test.js` | Thư mục biến môi trường tạm, dotenv giả lập; kiểm tra chuỗi nạp, override:false, ENOENT và lỗi phân tích cú pháp |
| `db/index.js`                  | `tests/db/database.test.js`   | Dùng cơ sở dữ liệu `node:sqlite` thực; kiểm tra phân trang, tìm kiếm, sắp xếp và SQL injection |
| `middleware/rate-limiter.js`   | `tests/middleware/rate-limiter.test.js` | Nhập mô-đun một lần; gọi `createRateLimiter()` với cấu hình khác nhau trong từng bài kiểm thử |
| `redis/index.js`               | `tests/redis/redis.test.js`  | Kiểm tra trực tiếp mã hóa và phân tích RESP, cùng các tùy chọn hàm khởi tạo |
| `server/index.js`              | `tests/server/server.test.js` | Gọi `requestHandler()` với đối tượng yêu cầu/phản hồi giả lập; chèn cơ sở dữ liệu giả lập vào bộ nhớ đệm CJS; kiểm tra bộ nhớ đệm xác thực và tắt máy chủ an toàn (13 bài kiểm thử) |
| `server/index.js` (ESM)        | `tests/server/coverage-printlog.test.js` | Dùng `import()` động để V8 theo dõi printLog, startServer và nhánh bắt lỗi 500 |
| `server/index.js` (tiến trình con) | `tests/server/graceful-shutdown.test.js` | Gửi SIGINT/SIGTERM qua tiến trình con (độ bao phủ V8) |
| `db/migrate.js`                | `tests/db/migrate.test.js`   | Chạy migration thực và kiểm tra nhánh lỗi khi cơ sở dữ liệu bị hỏng |
| `db/seed.js`                   | `tests/db/seed.test.js`      | Tiêm phụ thuộc: truyền vào `database` và `fetch` |
| `db/seed-settings.js`          | `tests/seed-settings-coverage.test.js` | Các nhánh dùng cơ sở dữ liệu thực và giả lập (độ bao phủ V8) |
| `db/sql-logger.js`             | `tests/db/sql-logger.test.js`| Kiểm tra hành vi lớp bọc proxy với exec/prepare/run/get/all |

<a id="key-testing-patterns"></a>
### Các kỹ thuật kiểm thử chính

- **Chèn vào bộ nhớ đệm CJS**: Kiểm thử máy chủ chèn `db/index.js` giả lập vào `require.cache` của CJS trước khi nạp `server/index.js`, để các lần gọi `require()` của CommonJS nhận đúng mô-đun giả lập.
- **Nạp cấu hình khi cần**: `middleware/rate-limiter.js` đọc cấu hình bên trong `createRateLimiter()` thay vì ở cấp mô-đun. Nhờ vậy, bài kiểm thử có thể tạo bộ giới hạn với các cấu hình khác nhau mà không cần nhập lại mô-đun.
- **Tiêm phụ thuộc khi nạp dữ liệu mẫu**: `db/seed.js` nhận các tham số `database` và `fetch`, nên không cần giả lập `require('https')` và `require('../db')`.
- **Chỉ thị đo độ bao phủ của V8**: Chú thích `/* v8 ignore */` loại trừ những nhánh mà V8 không theo dõi được qua chuỗi mô-đun CJS, chẳng hạn điểm vào CLI, trình xử lý tín hiệu và các phần đo không được giữa các worker.

<a id="configuration"></a>
## Cấu hình

`vitest.config.js` đặt `NODE_ENV=test` và `PORT=3199`. Cơ chế giới hạn tốc độ **không** bị tắt trên toàn bộ bộ kiểm thử, mà chỉ bị tắt trong hàm hỗ trợ kiểm thử tích hợp (`tests/helpers/index.js`). Nhờ vậy, kiểm thử đơn vị có thể chạy bộ giới hạn tốc độ với các giá trị cấu hình thực.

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

<!-- Bản dịch của phiên bản tiếng Anh df74d66458be. -->
