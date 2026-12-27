# Reference Check trong Google Docs

Thanh bên trong Google Docs: tìm mục References trong bài, gửi các trích dẫn tới `https://www.no-fear.dev/api/reference-check`, rồi báo nguồn nào có thật, cần xem lại, không tìm thấy, đã bị rút lại, hoặc thuộc loại không kiểm tra được ở đây (sách, báo cáo, trang web). Công cụ chỉ đọc, không sửa bài.

## Cài để dùng thử (khoảng 5 phút, làm trên máy tính)

1. Mở một Google Docs có mục **References** (hoặc Bibliography, Works Cited, Tài liệu tham khảo).
2. Chọn **Extensions → Apps Script** (Tiện ích mở rộng → Apps Script).
3. Xoá hết chữ trong file `Code.gs`, dán nội dung [`Code.gs`](Code.gs) vào.
4. Bấm **+** cạnh chữ Files → **HTML**, đặt tên đúng là `Sidebar` (không gõ `.html`). Xoá hết chữ có sẵn, dán nội dung [`Sidebar.html`](Sidebar.html) vào.
5. Bấm nút **Save** (hình đĩa mềm), rồi quay lại Google Docs và tải lại trang.
6. Sau vài giây có menu **No Fear AI** cạnh menu Help. Chọn **Reference Check**. Lần đầu Google hỏi quyền; cho phép rồi mở lại menu một lần nữa.

`appsscript.json` là danh sách quyền (chỉ tài liệu đang mở và thanh bên). Dùng thử thì không cần dán file này, vì dòng `@OnlyCurrentDoc` trong `Code.gs` đã giới hạn quyền. Khi đăng lên Marketplace thì cần.

## So trích dẫn trong bài

Nút thứ hai so trích dẫn trong bài với danh sách nguồn ngay trong thanh bên, không gửi gì đi. Phần này cần cả `Code.gs` lẫn `Sidebar.html` bản mới.

## Khi sửa mã

- Google không tự cập nhật: sửa ở đây xong phải dán lại vào Apps Script.
- Phần giữa hai dòng `BEGIN shared code` và `END shared code` trong `Sidebar.html` được tạo tự động từ `lib/paper-check/docs-sidebar.ts`. Sửa `citations.ts` hoặc `only-references.ts` xong thì chạy `npm run build:addon`.
- Dòng "Your essay is never sent" dựa vào `onlyReferences()`: mọi thứ gửi tới API đều phải đi qua hàm đó.
- `npm test` chạy cả bài test cho `Code.gs` (`lib/paper-check/docs-addon.test.ts`).
- API chỉ nhận yêu cầu từ thanh bên của Apps Script (`lib/paper-check/docs-request.ts`). Chương trình ngoài trình duyệt vẫn giả được, nên quy tắc giới hạn lượt gọi trong Vercel Firewall cần có thêm đường dẫn `/api/reference-check`.

## Khi đăng cho mọi người cài

Đổi `createMenu('No Fear AI')` thành `createAddonMenu()`, dán `appsscript.json`, chuyển sang một Google Cloud project riêng, rồi làm theo [hướng dẫn của Google](https://developers.google.com/workspace/add-ons/how-tos/editor-publish-overview).
