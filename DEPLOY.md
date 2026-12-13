# Deploy

Thứ tự triển khai No Fear AI lên Vercel, kèm tên miền riêng, email đăng nhập qua Resend và Cloudflare Turnstile.
Tổng thời gian khoảng 1–2 giờ, phần lớn là chờ DNS và xác minh tên miền.

**Khoá và biến môi trường**

- Khoá bí mật (Supabase secret key, Resend API key, Turnstile secret key) chỉ lưu trong cài đặt của Vercel, Supabase hoặc Cloudflare, không có trong code.
- Khoá `publishable` và Turnstile `site key` là khoá công khai.
- `.env.local` nằm trong `.gitignore`, không có trong repo.

Trong tài liệu này, `example.com` là tên miền mẫu và `your-app.vercel.app` là địa chỉ Vercel mẫu.

---

## 0. Database

- Cài mới: chạy `supabase/schema.sql` trong Supabase **SQL Editor**.
- Database tạo từ `schema.sql` bản trước: chạy lần lượt `supabase/migrations/002_admin.sql`, `003_signup_fix.sql` và `004_topics_tags_library.sql`. Các file này chạy lại nhiều lần vẫn an toàn.
- Kiểm tra trên máy: `npm run dev`, đăng nhập bằng tài khoản admin, menu có mục **Admin** (viết/sửa bài, **Reports**).

## 1. Vercel

1. vercel.com > **Add New… > Project** > import repo từ GitHub.
2. **Environment Variables**:

| Biến | Giá trị |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL trong Supabase > Project Settings > API Keys |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key, cùng trang trên |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ web thật, ví dụ `https://your-app.vercel.app`. Thiếu biến này thì link đăng nhập trong email trỏ về localhost. |

3. **Deploy**. Sau 1–2 phút web chạy ở `https://your-app.vercel.app`.

## 2. Supabase Auth URL

Supabase > **Authentication > URL Configuration**:

- **Site URL**: `https://your-app.vercel.app`
- **Redirect URLs**: thêm `https://your-app.vercel.app/auth/callback`, giữ `http://localhost:3000/auth/callback` cho môi trường máy.

Giới hạn: email mặc định của Supabase chỉ gửi cho thành viên team Supabase, tối đa 2 email/giờ. Người dùng bên ngoài chỉ đăng nhập được sau bước 4.

## 3. Tên miền riêng (tuỳ chọn, có phí theo năm)

Cần cho bước 4, vì Resend chỉ gửi email từ tên miền đã xác minh.

1. Mua tên miền (Cloudflare Registrar, Namecheap, hoặc nhà đăng ký `.vn`).
2. Vercel > project > **Settings > Domains** > thêm `example.com`.
3. Thêm các bản ghi DNS (`A` / `CNAME`) Vercel hiển thị vào trang DNS của nơi bán. DNS trên Cloudflare: để chế độ **DNS only**.
4. Chờ trạng thái **Valid Configuration** (vài phút đến vài giờ).
5. Đổi `NEXT_PUBLIC_SITE_URL` thành `https://example.com`, **Redeploy**, rồi cập nhật bước 2 với tên miền mới.

## 4. Email đăng nhập qua Resend

1. resend.com > **Domains > Add Domain** > `example.com`. Thêm các bản ghi DNS Resend đưa ra, chờ **Verified**.
2. **API Keys > Create API Key**, quyền **Sending access**. Key chỉ dùng ở bước 3 bên dưới.
3. Supabase > **Authentication > Emails > SMTP Settings** > **Enable Custom SMTP**:

| Trường | Giá trị |
|---|---|
| Sender email | `no-reply@example.com` |
| Sender name | `No Fear AI` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | Resend API key |

Với SMTP riêng, giới hạn mặc định là 30 email/giờ, chỉnh trong **Authentication > Rate Limits**.

## 5. Cloudflare Turnstile

Ô xác minh chỉ hiện khi có `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Khi có `TURNSTILE_SECRET_KEY`, server kiểm tra mọi form bình luận, forum và đăng nhập.

Khoá thử của Cloudflare (luôn cho qua), dùng trong `.env.local`:

```
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
```

Bản thật:

1. dash.cloudflare.com > **Turnstile > Add widget**, hostnames: `example.com` và `your-app.vercel.app`, chế độ **Managed**.
2. Vercel > **Environment Variables**: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (Site Key), `TURNSTILE_SECRET_KEY` (Secret Key, đánh dấu **Sensitive**).
3. **Redeploy**: biến `NEXT_PUBLIC_*` chỉ có hiệu lực sau khi build lại.

CAPTCHA cho bước gửi email đăng nhập: Supabase > **Authentication > Attack Protection** > **Enable CAPTCHA protection** > Turnstile + Secret Key. Chỉ bật sau khi Site Key đã chạy trên web; nếu bật trước, đăng nhập bằng email sẽ bị chặn cho đến khi tắt lại.

## 6. Kiểm tra sau khi deploy

- [ ] Tab ẩn danh: đọc bài được, không có mục Admin.
- [ ] Tài khoản thường: bình luận và mở chủ đề forum được.
- [ ] Bình luận 2 lần liên tiếp: lần 2 bị chặn với thông báo "Slow down".
- [ ] Tài khoản admin: thấy Admin, tạo bài nháp, bật Published thì bài hiện ở trang chủ.
- [ ] 3 tài khoản khác nhau báo cáo cùng một bình luận: bình luận tự ẩn và xuất hiện trong **Admin > Reports**.
