# No Fear AI: blog và diễn đàn học thuật (Next.js + Supabase)

**No Fear AI** is a small, security-first blog and academic forum built with Next.js 16 (App Router) and Supabase.
Readers sign in with a magic link or GitHub/Google, comment on posts and open forum threads; the admin writes posts and reviews reports.
Security lives in the database: Row Level Security on every table, column-level grants, rate-limit triggers and report-based auto-hiding,
plus Zod validation, Cloudflare Turnstile and safe Markdown rendering in the app. Code is MIT-licensed (see `LICENSE`).

*Phần hướng dẫn chi tiết bên dưới viết bằng tiếng Việt.*

Mã nguồn blog của chị: review sách, công cụ AI và các chủ đề bảo mật.
Tiêu chí: **xây ít nhưng chắc**. Hiện có: đọc bài, đăng nhập, bình luận, **Forum** (mọi người mở chủ đề và trả lời), báo cáo nội dung xấu.

> Chưa kết nối Supabase thì web vẫn chạy bằng **dữ liệu mẫu** (7 bài, 3 chủ đề forum), chỉ tắt đăng nhập, bình luận và đăng bài forum.

---

## 1. Thư mục gồm những gì

```
app/
  layout.tsx              Khung chung: thanh menu, footer
  page.tsx                Trang chủ, lọc chuyên mục (?cat=books|ai|security)
  posts/[slug]/page.tsx   Trang chi tiết bài viết
  posts/[slug]/actions.ts Server Actions: gửi / xoá / báo cáo bình luận
  login/page.tsx          Trang đăng nhập
  auth/callback/route.ts  Nơi link đăng nhập trong email quay về
  auth/signout/route.ts   Đăng xuất
  forum/page.tsx          Forum: danh sách chủ đề (?topic=study|ai|books|security|other)
  forum/new/page.tsx      Mở chủ đề mới (phải đăng nhập)
  forum/[id]/page.tsx     Một chủ đề + các câu trả lời
  forum/actions.ts        Server Actions: tạo / xoá / báo cáo chủ đề và câu trả lời
  admin/                  Trang admin (chỉ chị vào được): viết/sửa bài, duyệt báo cáo
  privacy/page.tsx        Chính sách quyền riêng tư (bản nháp)
components/               Các mảnh giao diện (thẻ bài viết, form bình luận...)
lib/
  supabase/               3 kiểu Supabase client: server, trình duyệt, proxy
  data.ts                 Lấy bài viết, bình luận (Supabase hoặc dữ liệu mẫu)
  forum.ts                Lấy chủ đề, câu trả lời của Forum
  validation.ts           Luật kiểm tra dữ liệu bằng Zod
  mock-posts.ts           6 bài mẫu
proxy.ts                  Chạy trước mỗi request để làm mới phiên đăng nhập
supabase/schema.sql       Bảng, RLS, chống spam, kiểm duyệt: chạy 1 lần trong Supabase
supabase/migrations/      Các bản cập nhật database, chạy theo thứ tự số (002, 003...)
LICENSE                   Giấy phép MIT cho phần code
DEPLOY.md                 Hướng dẫn đưa web lên mạng: Vercel, tên miền, email, Turnstile
.env.example              Mẫu biến môi trường
```

## 2. Chạy thử trên máy (dữ liệu mẫu)

Cần cài **Node.js 20.9 trở lên** (tải ở nodejs.org, chọn bản LTS).

```bash
npm install
npm run dev
```

Mở http://localhost:3000. Chị sẽ thấy dải màu cam "Demo mode" ở đầu trang.

## 3. Kết nối Supabase (bật đăng nhập + bình luận)

> `.env.local` bị ẩn trên Mac/Windows vì tên bắt đầu bằng dấu chấm. Trên Mac bấm Cmd + Shift + . để hiện.

1. Tạo tài khoản và project mới ở supabase.com (gói Free là đủ để học).
2. Vào **SQL Editor**, dán toàn bộ nội dung `supabase/schema.sql`, bấm **Run**.
   File này tạo 6 bảng, bật RLS và thêm vài bài mẫu. Forum để trống cho người dùng thật.
   Đã chạy `schema.sql` bản cũ từ trước? Thì chỉ chạy các file trong `supabase/migrations/` theo thứ tự số (002, 003...).
3. Vào **Project Settings > API Keys**, copy **Project URL** và **Publishable key**.
4. Trong thư mục code, copy `.env.example` thành `.env.local` rồi điền 2 giá trị trên.
5. Vào **Authentication > URL Configuration**:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: thêm `http://localhost:3000/auth/callback`
6. Tắt `npm run dev` (Ctrl + C) rồi chạy lại. Dải "Demo mode" sẽ biến mất.
7. Đăng nhập bằng email của chị (magic link), rồi vào SQL Editor chạy lệnh sau để chị thành **admin**:

```sql
-- Đổi 'Lucy' và email cho đúng. Lệnh này tạo profile nếu chưa có, rồi đặt quyền admin.
insert into public.profiles (id, display_name, role)
select id, 'Lucy', 'admin' from auth.users where email = 'email-cua-chi@example.com'
on conflict (id) do update set role = 'admin';
```
Kết quả đúng là "Success. 1 row affected". Nếu ra "0 rows", nghĩa là email chưa đăng nhập lần nào: chị đăng nhập trên web trước rồi chạy lại.

**Viết bài:** đăng nhập bằng tài khoản admin, bấm **Admin** trên menu > **New post**. Viết bằng Markdown, bấm **Preview** để xem trước, tick **Published** để hiện ra cho mọi người. Bài chưa tick là bản nháp, chỉ chị thấy.

**Duyệt nội dung:** **Admin > Reports** liệt kê bình luận, chủ đề, câu trả lời bị báo cáo. Chị chọn **Hide/Unhide** (ẩn/hiện), **Delete** (xoá) hoặc **Dismiss reports** (giữ lại, bỏ báo cáo).

**Đăng nhập bằng GitHub/Google (tuỳ chọn):** bật trong **Authentication > Providers**, làm theo hướng dẫn tạo OAuth app của từng bên.

**Lưu ý email:** dịch vụ gửi email có sẵn của Supabase giới hạn số email rất thấp, chỉ hợp để thử. Khi mở cho người đọc thật, cài SMTP riêng (ví dụ Resend) trong **Authentication > Emails**.

## 4. Skill cho trợ lý AI: `supabase-server`

Thư mục `.claude/skills/supabase-server/` là skill chính thức của Supabase (cài bằng `npx skills add supabase/server`).
Nó giúp Claude Code / Cursor viết đúng code khi dùng gói `@supabase/server`, ví dụ Edge Functions nhận webhook từ Zapier/Make sau này.
Web hiện tại **chưa cần** gói `@supabase/server`: các trang dùng `@supabase/ssr` + RLS, đúng cách Supabase khuyên cho Next.js.
Cập nhật skill: `npx skills update`.

## 5. Bảo mật: cái gì nằm ở đâu

| Rủi ro | Cách chặn | File |
|---|---|---|
| Người dùng sửa/xoá bình luận, chủ đề, câu trả lời của người khác | RLS: chỉ xoá được của chính mình | `supabase/schema.sql` |
| Tự nâng quyền thành admin | Chỉ cấp quyền sửa cột `display_name` | `supabase/schema.sql` |
| Giả danh người khác khi bình luận | `user_id` tự lấy từ `auth.uid()`, không cho gửi lên | `supabase/schema.sql` |
| Chèn mã độc (XSS) qua bài viết / bình luận | Không render HTML thô: `react-markdown` + `skipHtml`, bình luận in ra dạng chữ | `components/Markdown.tsx`, `components/Comments.tsx` |
| Dữ liệu rác, quá dài | Zod trên server + giới hạn độ dài trong database | `lib/validation.ts`, `supabase/schema.sql` |
| Spam | Bình luận 1 / 20 giây (30 / ngày); chủ đề forum 1 / 60 giây (5 / ngày); trả lời 1 / 20 giây (50 / ngày). Kiểm tra trong database | `supabase/schema.sql` |
| Bot | Cloudflare Turnstile trên form bình luận, forum, đăng nhập; server kiểm tra lại | `components/Turnstile.tsx`, `lib/turnstile.ts` |
| Người lạ vào trang admin | Kiểm tra quyền admin ở server, không phải admin thì báo 404; RLS chặn thêm lần nữa | `lib/admin.ts` |
| Nội dung xấu | Nút Report; 3 người báo cáo thì tự ẩn chờ chị duyệt | `supabase/schema.sql` |
| Ảnh lạ trong bài forum dùng để theo dõi người đọc | Không hiện ảnh trong nội dung người dùng viết | `components/Markdown.tsx` |
| Lộ khoá bí mật | Chỉ để trong `.env.local` / cài đặt Vercel, đã có trong `.gitignore` | `lib/env.ts` |
| Link chuyển hướng tới web lừa đảo | Chỉ cho quay về đường dẫn nội bộ | `lib/safe-redirect.ts` |
| Trang khác nhúng blog vào iframe | Security headers | `next.config.ts` |

Ghi chú: **Publishable key được phép lộ ra trình duyệt.** Thứ bảo vệ dữ liệu là RLS. Tuyệt đối không đưa **secret key** (service_role) vào code web.

Khác với bản demo xem trên trình duyệt: ở demo, 1 lần Report là ẩn ngay để chị dễ thấy; bản thật cần 3 người khác nhau báo cáo.

## 6. Đưa lên mạng

Xem **DEPLOY.md**: GitHub, Vercel, tên miền, email qua Resend, Cloudflare Turnstile, từng bước một.

## 7. Các bước tiếp theo (gợi ý)

1. Tự động hoá làm portfolio: gửi thông báo qua Zapier/Make khi có bài mới hoặc người dùng mới.
2. Tính năng AI: tóm tắt bài, chatbot trả lời theo nội dung blog.
3. Forum: cho sửa chủ đề trong 15 phút đầu, phân trang, thông báo khi có người trả lời.
