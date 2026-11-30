# Lab 6 — Kết quả và so sánh kiểm thử

| Tiêu chí | Postman / Newman | OWASP ZAP | SonarQube |
|---|---|---|---|
| Loại kiểm thử | Functional API test | DAST | SAST |
| Chạy ứng dụng? | Có | Có | Không |
| Phát hiện chính | Sai response, status code, contract API | XSS, headers thiếu, lỗi runtime | Bugs, code smells, security hotspots |
| Cần source code? | Không | Không | Có |
| Giai đoạn CI | Sau deploy | Sau deploy | Trước / trong build |
| Kết quả lab | 5 requests; undefined/12 assertions passed | 34 alert instances (High 4, Medium 10, Low 12, Info 8) | 0 (0 bugs, 0 vulnerabilities, 0 code smells) |

SAST phân tích source trước / trong build; Newman xác nhận API sau deploy; DAST dò bảo mật trên ứng dụng đang chạy. Ba lớp này bổ trợ nhau.
