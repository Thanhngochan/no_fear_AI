# Đưa No Fear AI lên mạng: hướng dẫn từng bước

Làm lần lượt từ trên xuống. Mỗi phần có ô ☐ để chị tick khi xong.
Thời gian: khoảng 1 đến 2 giờ, phần lớn là chờ tên miền và email được xác minh.

**Nguyên tắc giữ an toàn:**
- Các khoá bí mật (secret key của Supabase, API key của Resend, secret key của Turnstile) chỉ dán vào **ô cài đặt** của Vercel, Supabase hoặc Cloudflare. Không dán vào code, không gửi qua chat.
- Khoá có chữ `publishable` hoặc `site key` thì công khai được.

---

## Phần 0. Việc cần làm ngay, kể cả khi chưa deploy

☐ **Chạy file cập nhật cho trang admin.** Vào Supabase > **SQL Editor**, dán toàn bộ nội dung `supabase/migrations/002_admin.sql`, bấm **Run**. Kết quả "Success. No rows returned" là đúng.

☐ **Thử trang admin trên máy.** Chạy `npm run dev`, đăng nhập, chị sẽ thấy chữ **Admin** trên thanh menu. Vào đó để viết bài mới, sửa bài, và xem mục **Reports**.

---

## Phần 1. Đưa code lên GitHub (khoảng 10 phút)

Vercel lấy code từ GitHub, nên code phải nằm trên GitHub trước.

1. Tạo tài khoản ở github.com nếu chưa có.
2. Cài **GitHub Desktop** (desktop.github.com), đăng nhập.
3. Trong GitHub Desktop: **File > Add Local Repository**, chọn thư mục code. Nếu nó hỏi "create a repository", bấm đồng ý.
4. **Kiểm tra trước khi bấm Commit:** danh sách file bên trái **không được có** `.env.local`. File `.gitignore` đã chặn sẵn, nhưng chị nhìn lại cho chắc.
5. Gõ mô tả như "First version", bấm **Commit to main**, rồi **Publish repository**. Để tick **Keep this code private**.

☐ Code đã lên GitHub, không có `.env.local`.

---

## Phần 2. Deploy lên Vercel (khoảng 10 phút)

1. Vào vercel.com, chọn **Sign up / Continue with GitHub**.
2. Bấm **Add New… > Project**, chọn repository vừa tạo, bấm **Import**.
3. Mở mục **Environment Variables**, thêm từng dòng (Key bên trái, Value bên phải):

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | giống trong file `.env.local` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | giống trong file `.env.local` |
| `NEXT_PUBLIC_SITE_URL` | địa chỉ web thật, ví dụ `https://ten-du-an.vercel.app` (đổi thành tên miền riêng ở Phần 4, rồi Redeploy). Thiếu biến này thì link đăng nhập trong email quay về localhost. |

4. Bấm **Deploy**, chờ 1 đến 2 phút. Xong sẽ có địa chỉ dạng `https://ten-du-an.vercel.app`.

☐ Mở được web ở địa chỉ `.vercel.app`.

---

## Phần 3. Báo cho Supabase biết địa chỉ web mới

Thiếu bước này thì link đăng nhập trong email sẽ quay về localhost.

1. Supabase > **Authentication > URL Configuration**.
2. **Site URL**: đổi thành địa chỉ Vercel, ví dụ `https://ten-du-an.vercel.app`.
3. **Redirect URLs**: bấm **Add URL**, thêm `https://ten-du-an.vercel.app/auth/callback`. Giữ nguyên dòng `http://localhost:3000/auth/callback` để vẫn chạy thử trên máy được.

☐ Đăng nhập được trên web thật.

> Lúc này email đăng nhập vẫn do Supabase gửi. Dịch vụ email có sẵn này **chỉ gửi cho thành viên trong team Supabase của chị, tối đa 2 email mỗi giờ**. Vì vậy người lạ chưa đăng ký được. Phần 5 sẽ sửa việc này.

---

## Phần 4. Gắn tên miền riêng (tuỳ chọn, có tốn phí)

Tên miền (ví dụ `nofearai.com`) cần mua theo năm, giá tuỳ đuôi và nơi bán. **Phần 5 cần có tên miền**, vì Resend chỉ gửi email từ tên miền đã xác minh.

1. Mua tên miền ở nơi chị tin tưởng (Cloudflare, Namecheap, hoặc nhà cung cấp tên miền `.vn` nếu muốn đuôi Việt Nam).
2. Vercel > chọn project > **Settings > Domains** > nhập tên miền > **Add**.
3. Vercel sẽ hiện vài bản ghi DNS (loại `A` hoặc `CNAME`). Vào trang quản lý tên miền nơi chị mua, mục **DNS**, thêm đúng các bản ghi đó.
4. Chờ Vercel báo **Valid Configuration**. Thường mất vài phút, có khi vài giờ.
5. Làm lại **Phần 3** với tên miền mới: đổi Site URL và thêm `https://ten-mien-cua-chi/auth/callback`.

☐ Web chạy ở tên miền riêng.

---

## Phần 5. Gửi email đăng nhập bằng Resend

1. Tạo tài khoản ở resend.com.
2. **Domains > Add Domain**, nhập tên miền của chị. Resend sẽ hiện vài bản ghi DNS. Thêm chúng ở trang DNS như Phần 4, rồi chờ trạng thái **Verified**.
3. **API Keys > Create API Key**, chọn quyền **Sending access**. Copy key, **chỉ dán vào bước 4 bên dưới**, không lưu ở đâu khác.
4. Supabase > **Authentication > Emails > SMTP Settings**, bật **Enable Custom SMTP**:

| Ô | Điền |
|---|---|
| Sender email | `no-reply@ten-mien-cua-chi` |
| Sender name | `No Fear AI` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | API key vừa tạo ở Resend |

5. Bấm **Save**. Sau khi bật SMTP riêng, Supabase cho gửi 30 email mỗi giờ. Chị chỉnh con số này trong **Authentication > Rate Limits** nếu cần.

☐ Một email lạ (không phải email của chị) đăng nhập được.

---

## Phần 6. Bật Cloudflare Turnstile chống bot

Code đã có sẵn ô "Tôi là người". Ô này chỉ hiện ra khi chị điền khoá.

**Chạy thử trên máy trước, bằng khoá thử của Cloudflare (luôn cho qua):** thêm 2 dòng vào `.env.local`:
```
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
```
Tắt `npm run dev` rồi chạy lại. Form bình luận, forum và đăng nhập sẽ có ô xác minh.

**Bật thật:**
1. Tạo tài khoản ở dash.cloudflare.com, vào **Turnstile > Add widget**.
2. Đặt tên `No Fear AI`, thêm **Hostnames**: tên miền của chị và địa chỉ `.vercel.app`. Chọn chế độ **Managed**.
3. Cloudflare cho 2 khoá: **Site Key** (công khai) và **Secret Key** (bí mật).
4. Vercel > **Settings > Environment Variables**, thêm:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = Site Key
   - `TURNSTILE_SECRET_KEY` = Secret Key (bật tuỳ chọn **Sensitive** nếu Vercel hiện ô này)
5. Vercel > **Deployments** > bấm ⋯ ở bản mới nhất > **Redeploy**. Biến bắt đầu bằng `NEXT_PUBLIC_` chỉ có hiệu lực sau khi build lại.

☐ Ô xác minh hiện trên web thật, bình luận vẫn gửi được.

**Chặn bot ở bước gửi email đăng nhập (làm SAU khi bước trên chạy ổn):**
Supabase > **Authentication > Attack Protection** (hoặc **Bot and Abuse Protection**) > bật **Enable CAPTCHA protection**, chọn **Turnstile**, dán **Secret Key**, Save.
Bật cái này khi web chưa có Site Key thì **không ai đăng nhập được bằng email**. Nếu lỡ bị, chị tắt nó đi là hết.

---

## Phần 7. Kiểm tra lần cuối

☐ Mở web bằng tab ẩn danh: đọc bài được, không thấy chữ Admin.
☐ Đăng nhập bằng một email khác: bình luận được, mở chủ đề forum được.
☐ Bằng tài khoản đó, thử bình luận 2 lần liên tiếp: lần 2 bị báo "Slow down".
☐ Đăng nhập bằng email của chị: thấy Admin, viết được một bài nháp, bấm Published thì bài hiện ở trang chủ.
☐ Dùng 3 tài khoản khác nhau báo cáo cùng 1 bình luận: bình luận đó tự ẩn và hiện trong **Admin > Reports**.

Có bước nào báo lỗi, chị chụp màn hình gửi em là được.
