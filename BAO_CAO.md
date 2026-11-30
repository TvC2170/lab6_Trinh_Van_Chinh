# Lab 6 — Báo cáo so sánh các lớp kiểm thử

## Kết quả functional test

Postman/Newman gọi API đang chạy và kiểm tra status code, cấu trúc dữ liệu, dữ liệu trả về, validation và thời gian phản hồi. Bản chạy cục bộ hiện có 5 request, 12 assertion; tất cả đều qua. Báo cáo JSON và log nằm trong `results/`.

## So sánh công cụ

| Tiêu chí | Postman / Newman | OWASP ZAP | SonarQube |
|---|---|---|---|
| Loại | Functional API testing | DAST | SAST |
| Chạy ứng dụng? | Có | Có | Không |
| Phạm vi | API contract, status, response, validation | Lỗ hổng trên ứng dụng đang chạy | Pattern lỗi và chất lượng trong source |
| Cần source code? | Không | Không | Có |
| Vị trí trong CI | Sau khi deploy test environment | Sau khi deploy test environment | Trước hoặc trong build |
| Kết quả cụ thể | `results/newman-report.json` | `results/zap-report.html` và `results/zap-report.json` | Dashboard SonarQube và `results/sonar-scanner.log` |

## Kết luận

SAST phát hiện sớm vấn đề trong mã nguồn; functional tests xác nhận hành vi API; DAST kiểm tra ứng dụng khi đang chạy. Ba lớp kiểm thử bổ trợ nhau và nên được kết hợp trong pipeline. Sample cố ý giữ endpoint debug, CORS mở và phản hồi tìm kiếm chưa escape để phục vụ bài thực hành ZAP; không dùng cấu hình này cho production.

Số lượng issue thực tế của ZAP và SonarQube được ghi trong `results/comparison.md` sau khi GitHub Actions hoàn tất. Không điền trước số liệu khi chưa chạy hai công cụ này.
