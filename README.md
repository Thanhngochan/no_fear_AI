# No Fear AI

**No Fear AI** is a small, security-first blog and academic forum built with Next.js 16 (App Router) and Supabase.
Readers sign in with a magic link or GitHub/Google, comment on posts and open forum threads; the admin writes posts and reviews reports.
Security lives in the database: Row Level Security on every table, column-level grants, rate-limit triggers and report-based auto-hiding,
plus Zod validation, Cloudflare Turnstile and safe Markdown rendering in the app. Code is MIT-licensed (see `LICENSE`).

*Tài liệu kỹ thuật bên dưới viết bằng tiếng Việt.*

---

## Tính năng

- Blog: review sách, công cụ AI, chủ đề bảo mật; lọc theo chuyên mục.
- Đăng nhập không mật khẩu: magic link qua email, hoặc GitHub/Google.
- Bình luận, Forum (mở chủ đề, trả lời), nút Report.
- Trang Admin: viết/sửa bài bằng Markdown, bản nháp, duyệt báo cáo (ẩn/hiện, xoá, bỏ báo cáo).
- Chế độ demo: khi chưa cấu hình Supabase, web chạy bằng dữ liệu mẫu (7 bài, 3 chủ đề forum) và tắt các chức năng cần đăng nhập.

## Cấu trúc thư mục

```
app/
  page.tsx                Trang chủ, lọc chuyên mục (?cat=books|ai|security)
  posts/[slug]/           Trang bài viết + Server Actions bình luận
  forum/                  Danh sách chủ đề, chủ đề mới, chi tiết + Server Actions
  admin/                  Trang admin (chỉ admin): bài viết, báo cáo
  login/, auth/           Đăng nhập, callback, đăng xuất
  privacy/page.tsx        Chính sách quyền riêng tư (bản nháp)
components/               Thành phần giao diện
lib/
  supabase/               Supabase client: server, trình duyệt, proxy
  data.ts, forum.ts       Truy vấn dữ liệu (Supabase hoặc dữ liệu mẫu)
  validation.ts           Schema Zod
  admin.ts                Kiểm tra quyền admin phía server
proxy.ts                  Làm mới phiên đăng nhập trước mỗi request
supabase/schema.sql       Bảng, RLS, chống spam, kiểm duyệt (cài mới)
supabase/migrations/      Cập nhật database, chạy theo thứ tự số
DEPLOY.md                 Triển khai: Vercel, tên miền, Resend, Turnstile
.env.example              Mẫu biến môi trường
```

## Chạy trên máy

Yêu cầu Node.js 20.9 trở lên.

```bash
npm install
npm run dev
```

Web chạy ở http://localhost:3000. Dải "Demo mode" ở đầu trang nghĩa là đang dùng dữ liệu mẫu.

## Kết nối Supabase

1. Tạo project trên supabase.com (gói Free đủ dùng).
2. **SQL Editor**: chạy toàn bộ `supabase/schema.sql` (6 bảng, RLS, bài mẫu). Database tạo từ bản trước chỉ cần chạy các file trong `supabase/migrations/` theo thứ tự.
3. Sao chép `.env.example` thành `.env.local`, điền **Project URL** và **Publishable key** (Project Settings > API Keys).
4. **Authentication > URL Configuration**: Site URL `http://localhost:3000`, Redirect URL `http://localhost:3000/auth/callback`.
5. Khởi động lại `npm run dev`.
6. Cấp quyền admin cho một tài khoản đã đăng nhập ít nhất một lần:

```sql
insert into public.profiles (id, display_name, role)
select id, 'Admin', 'admin' from auth.users where email = 'you@example.com'
on conflict (id) do update set role = 'admin';
```

Kết quả "1 row affected" là thành công; "0 rows" nghĩa là email đó chưa từng đăng nhập.

Đăng nhập GitHub/Google: bật trong **Authentication > Providers**. Email mặc định của Supabase có giới hạn rất thấp; môi trường thật dùng SMTP riêng (xem DEPLOY.md).

## Bảo mật

| Rủi ro | Cách chặn | File |
|---|---|---|
| Sửa/xoá nội dung của người khác | RLS: chỉ xoá được nội dung của chính mình | `supabase/schema.sql` |
| Tự nâng quyền admin | Chỉ cấp quyền sửa cột `display_name` | `supabase/schema.sql` |
| Giả danh khi đăng bài | `user_id` lấy từ `auth.uid()`, không nhận từ client | `supabase/schema.sql` |
| XSS | `react-markdown` + `skipHtml`, không render HTML thô | `components/Markdown.tsx` |
| Dữ liệu rác, quá dài | Zod trên server + giới hạn độ dài trong database | `lib/validation.ts`, `supabase/schema.sql` |
| Spam | Bình luận 1/20 giây (30/ngày); chủ đề 1/60 giây (5/ngày); trả lời 1/20 giây (50/ngày), kiểm tra trong database | `supabase/schema.sql` |
| Bot | Cloudflare Turnstile, server kiểm tra lại token | `components/Turnstile.tsx`, `lib/turnstile.ts` |
| Truy cập trang admin trái phép | Kiểm tra quyền ở server (404 nếu không phải admin) + RLS | `lib/admin.ts` |
| Nội dung xấu | Report; 3 người khác nhau báo cáo thì tự ẩn chờ duyệt | `supabase/schema.sql` |
| Ảnh theo dõi trong bài forum | Không hiển thị ảnh trong nội dung người dùng | `components/Markdown.tsx` |
| Lộ khoá bí mật | Khoá chỉ nằm trong `.env.local` / Vercel; `.env.local` nằm trong `.gitignore` | `lib/env.ts` |
| Open redirect | Chỉ cho chuyển hướng tới đường dẫn nội bộ | `lib/safe-redirect.ts` |
| Clickjacking | Security headers | `next.config.ts` |

Publishable key được phép xuất hiện ở trình duyệt; dữ liệu được bảo vệ bằng RLS. Secret key (service_role) không được dùng trong code web.

## Skill cho trợ lý AI

`.claude/skills/supabase-server/` là skill chính thức của Supabase (`npx skills add supabase/server`), dùng khi viết code với `@supabase/server`, ví dụ Edge Functions nhận webhook. Ứng dụng hiện tại không dùng gói này (`@supabase/ssr` + RLS là đủ cho Next.js). Cập nhật: `npx skills update`.

## Roadmap

- Tự động hoá: gửi thông báo qua Zapier/Make khi có bài mới hoặc người dùng mới.
- AI: tóm tắt bài viết, chatbot trả lời theo nội dung blog.
- Forum: sửa chủ đề trong 15 phút đầu, phân trang, thông báo khi có trả lời.

## License

MIT, xem `LICENSE`.
