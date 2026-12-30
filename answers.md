# Kết quả và giải trình — S11 Bài 06 (Hủy được cả cuộc họp đã diễn ra)

## 1. Giải thích kết quả bước Đỏ (`tests/cancel-started.test.js`)

Khi chạy `npm test` sau khi thêm 5 test mới (chưa sửa code sản phẩm), kết quả là **13 tests: 9 pass, 4 fail** (chi tiết ở `evidence/02-red-test.txt`):

| Ca test | Trạng thái ở bước Đỏ | Dòng lỗi chính / Giải thích |
|---|---|---|
| `hủy lịch trong tương lai thì được` | **Qua ngay (PASS)** | **Vì sao qua ngay:** Mã ban đầu trong `server/index.js` cho phép hủy mọi lịch đang có trạng thái `booked` mà không kiểm tra ngày giờ, nên trường hợp hủy lịch tương lai vốn đã chạy đúng từ trước. Test này đóng vai trò giữ đường đúng không bị vỡ khi thêm quy tắc chặn. |
| `hủy lịch ngày đã qua bị từ chối 409 và giữ nguyên trạng thái Đã đặt` | Đỏ (FAIL) | `actual: 200, expected: 409` — máy chủ vẫn cho hủy lịch hôm qua. |
| `hủy lịch đã bắt đầu trong hôm nay bị từ chối 409 và giữ nguyên trạng thái Đã đặt` | Đỏ (FAIL) | `actual: 200, expected: 409` — máy chủ không so giờ bắt đầu của lịch trong ngày hôm nay. |
| `hủy các buổi còn lại chỉ hủy các buổi chưa bắt đầu, giữ nguyên buổi đã qua` | Đỏ (FAIL) | `actual: [7, 8, 9], expected: [8, 9]` — `scope: 'following'` hủy luôn cả buổi đã qua (`id: 7`). |
| `hủy các buổi còn lại khi mọi buổi đều đã qua thì từ chối 409` | Đỏ (FAIL) | `actual: 200, expected: 409` — máy chủ hủy cả chuỗi đã qua năm 2020. |

## 2. Kiểm soát thay đổi qua Git (Red → Green → Refactor)

- Commit gốc: `5d7e178` (`Base: bản nhận được ex06/app`).
- Commit Đỏ: `fca820a` — chỉ thêm duy nhất `tests/cancel-started.test.js` (xác nhận qua `git status` trước khi commit).
- Commit Xanh: `7bb180f` — chỉ sửa `server/index.js` (`23 insertions(+), 9 deletions(-)`), `git diff -- tests` trống hoàn toàn.
- Commit Dọn: `ac4db88` — tách `getCurrentLocalDateTime` và `isBookingNotStarted` trong `server/index.js`, `npm test` giữ nguyên 13/13 pass, `git diff -- tests` trống.

## 3. Kiểm tra thực tế trên giao diện web

Chạy máy chủ `ex06/app` trên cơ sở dữ liệu tạm, tạo hai lịch cho `Nam`:
1. **Lịch hôm qua (`29/12/2026 · 09:00–10:00`, Phòng Sen, "Họp hôm qua"):** Bấm `Hủy lịch` → `Xác nhận hủy` → máy chủ trả mã `409`, giao diện hiện lỗi *"Không thể hủy lịch đã bắt đầu hoặc đã qua"*, thẻ lịch giữ nguyên trạng thái `Đã đặt`. Bằng chứng: `evidence/web-cancel-past-rejected.png`.
2. **Lịch ngày mai (`31/12/2026 · 09:00–10:00`, Phòng Trúc, "Họp ngày mai"):** Bấm `Hủy lịch` → `Xác nhận hủy` → máy chủ trả `200`, thẻ lịch chuyển sang `Đã hủy` và ẩn nút `Hủy lịch`. Bằng chứng: `evidence/web-cancel-future-ok.png`.
