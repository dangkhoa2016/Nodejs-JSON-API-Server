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
  server.test.js         # API integration tests (49 tests)
  helpers/
    index.js             # startServer / stopServer / request utilities
    seed.js              # Standalone script to create & seed temp DB
```

**Tổng cộng: 49 bài kiểm thử trong 1 tệp.**

<a id="test-design"></a>
## Thiết kế kiểm thử

Mỗi lần chạy tạo một cơ sở dữ liệu SQLite tạm thời, độc lập, sau đó thiết lập lược đồ, nạp dữ liệu mẫu và khởi động máy chủ trên cổng 3199. Thư mục tạm được dọn dẹp sau khi toàn bộ bài kiểm thử kết thúc. Cơ chế giới hạn tốc độ được tắt trong khi kiểm thử.

## CI/CD

GitHub Actions (`.github/workflows/test.yml`) chạy kiểm thử trên Node.js 22, 23 và 26. Báo cáo độ bao phủ chỉ được tạo trên Node.js 26 và được tải lên dưới dạng artifact.

<a id="coverage"></a>
## Độ bao phủ

```sh
npm run test:coverage
```

Các tệp chính được đo độ bao phủ:

| Tệp        | Câu lệnh | Dòng |
|-------------|-----------|-------|
| server.js   | ~86%      | ~91%  |
| database.js | ~92%      | ~97%  |
| config.js   | 100%      | 100%  |

Độ bao phủ của `rate-limiter.js` và `redis.js` thấp vì cơ chế giới hạn tốc độ bị tắt và Redis không khả dụng trong chế độ kiểm thử. Các tập lệnh CLI `migrate.js` và `seed.js` không được tính vì chúng chạy trong tiến trình con.

<!-- Bản dịch của phiên bản tiếng Anh 8d1f398444f3. -->
