# Nhật ký giao việc — S11 Bài 06 (Hủy được cả cuộc họp đã diễn ra)

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Viết tệp test `tests/cancel-started.test.js` kiểm tra đủ 3 tiêu chí trong `docs/criteria.md` (hủy lịch tương lai được 200; hủy lịch đã qua hoặc đã bắt đầu trong hôm nay bị từ chối 409 và giữ trạng thái `booked`; hủy các buổi còn lại chỉ hủy buổi chưa bắt đầu). Chưa sửa code sản phẩm, chưa commit. | Tạo `tests/cancel-started.test.js` gồm 5 ca test phủ đủ 3 tiêu chí và ca biên trong ngày hôm nay / chuỗi toàn buổi đã qua. | Chạy `npm test` thấy 9 pass, 4 fail đúng các ca từ chối (lưu vào `evidence/02-red-test.txt`), xem `git status` chỉ có tệp test mới, commit riêng tệp test (`fca820a`). |
| 2 | Cài đặt quy tắc chỉ hủy được lịch chưa bắt đầu (so theo giờ địa phương của máy chạy máy chủ) trong `server/index.js` để tất cả test đều xanh. Không sửa các tệp trong `tests/`, không commit. | Cập nhật nhánh `PATCH /api/bookings/:id/cancel` trong `server/index.js` kiểm tra thời gian hiện tại trước khi hủy đơn lẻ và hủy theo chuỗi `following`. | Tự chạy `npm test` đạt 13/13 pass (`evidence/03-green-test.txt`), kiểm tra `git diff --stat` chỉ đổi `server/index.js` và `git diff -- tests` trống. Commit (`7bb180f`). |
| 3 | Dọn gọn phần kiểm tra thời gian hủy lịch vừa thêm trong `server/index.js` bằng cách tách hàm `getCurrentLocalDateTime` và `isBookingNotStarted`, không đổi hành vi và không sửa tệp test. | Tách hai hàm tiện ích lên đầu `server/index.js` và gọi lại trong nhánh hủy lịch. | Chạy lại `npm test` vẫn đạt 13/13 pass (`evidence/05-refactor-test.txt`), kiểm `git diff -- tests` trống, commit (`ac4db88`). |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | (không có) | `5d7e178` |
| Đỏ (nếu bài có) | `npm test` | `tests 13, pass 9, fail 4` | `actual: 200, expected: 409` ở 3 ca hủy lịch đã qua/đã bắt đầu/chuỗi cũ; `actual: [7, 8, 9], expected: [8, 9]` ở ca hủy các buổi còn lại | `fca820a` |
| Xanh | `npm test` | `tests 13, pass 13, fail 0` | (không có) | `7bb180f` |
| Dọn (Refactor) | `npm test` | `tests 13, pass 13, fail 0` | (không có) | `ac4db88` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Đổi điều kiện trong `server/index.js` thành chỉ so ngày `row.date >= currentDate` (bỏ so giờ bắt đầu `row.startTime > currentTime` trong ngày hôm nay) | Đỏ (`tests 13, pass 12, fail 1`: ca *hủy lịch đã bắt đầu trong hôm nay bị từ chối 409* trả 200 thay vì 409; lưu tại `evidence/04-mutation-test.txt`) | Khôi phục lại `server/index.js` bằng `git checkout -- server/index.js`, xác nhận test có bắt được lỗi ranh giới trong cùng ngày. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Ở bước Xanh, logic ghép chuỗi `currentDate` và `currentTime` được viết trực tiếp bên trong nhánh xử lý HTTP `/cancel` nên lặp lại và khó đọc lại quy tắc.
- Phát hiện bằng cách nào: Đọc kỹ `git diff` trước và sau bước Xanh.
- Đã xử lý và kiểm lại ra sao: Yêu cầu bước Dọn (Refactor) tách thành hai hàm rõ tên `getCurrentLocalDateTime` và `isBookingNotStarted`, sau đó chạy lại `npm test` (13/13 pass) và thử trực tiếp trên giao diện web (hủy lịch hôm qua bị chặn 409, hủy lịch ngày mai thành công).

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  - Tệp `tests/cancel-started.test.js` có 5 ca: (1) tạo lịch `2099-07-01` rồi gửi `PATCH /api/bookings/:id/cancel` `{scope: 'single'}` mong 200 và `status === 'cancelled'`; (2) tạo lịch ngày hôm qua và gửi hủy mong 409, `status` vẫn `'booked'`; (3) tạo lịch ngày hôm nay `00:00–00:30` (đã bắt đầu) gửi hủy mong 409, `status` vẫn `'booked'`; (4) tạo chuỗi lặp 3 tuần gồm 1 buổi đã qua (`today - 4 ngày`) và 2 buổi tương lai, gửi hủy `{scope: 'following'}` từ buổi đầu mong 200 với `cancelledIds` chỉ gồm 2 buổi tương lai còn buổi cũ vẫn `'booked'`; (5) tạo chuỗi 2 tuần đều ở năm 2020 gửi `{scope: 'following'}` mong 409 và cả 2 buổi đều giữ `'booked'`.
- Bộ test còn chưa canh điều gì?
  - Chưa test trường hợp lịch bắt đầu đúng phút hiện tại (`booking.startTime === current.time`) bằng đồng hồ giả lập cố định vì test đang dùng giờ thật của máy chủ.
  - Chưa có test tự động cho giao diện web (nút `Hủy lịch` trên thẻ cũ vẫn bấm được và hiện thông báo lỗi từ máy chủ), phần này đã kiểm tra thủ công trên trình duyệt.
