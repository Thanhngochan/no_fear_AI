# No Fear AI: blog và diễn đàn học thuật (Next.js + Supabase)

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

> **Project của chị đã được điền sẵn** trong file `.env.local` (URL + publishable key).
> Chị chỉ cần làm bước 2 (chạy `schema.sql`), bước 5 (URL Configuration) và bước 7 (đặt mình làm admin) bên dưới.
> `.env.local` bị ẩn trên Mac/Windows vì tên bắt đầu bằng dấu chấm. Trên Mac bấm Cmd + Shift + . để hiện.

1. Tạo tài khoản và project mới ở supabase.com (gói Free là đủ để học).
2. Vào **SQL Editor**, dán toàn bộ nội dung `supabase/schema.sql`, bấm **Run**.
   File này tạo 6 bảng, bật RLS và thêm vài bài mẫu. Forum để trống cho người dùng thật.
3. Vào **Project Settings > API Keys**, copy **Project URL** và **Publishable key**.
4. Trong thư mục code, copy `.env.example` thành `.env.local` rồi điền 2 giá trị trên.
5. Vào **Authentication > URL Configuration**:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: thêm `http://localhost:3000/auth/callback`
6. Tắt `npm run dev` (Ctrl + C) rồi chạy lại. Dải "Demo mode" sẽ biến mất.
7. Đăng nhập bằng email của chị (magic link), rồi vào SQL Editor chạy lệnh sau để chị thành **admin**:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'email-cua-chi@example.com');
```

**Viết bài:** hiện tại chị thêm bài trong **Table Editor > posts** (cột `body` viết bằng Markdown, đặt `published = true` để hiện ra). Trang soạn bài riêng cho admin để giai đoạn sau.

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
| Bot | Chỗ dành sẵn cho Cloudflare Turnstile | `lib/turnstile.ts` |
| Nội dung xấu | Nút Report; 3 người báo cáo thì tự ẩn chờ chị duyệt | `supabase/schema.sql` |
| Ảnh lạ trong bài forum dùng để theo dõi người đọc | Không hiện ảnh trong nội dung người dùng viết | `components/Markdown.tsx` |
| Lộ khoá bí mật | Chỉ để trong `.env.local` / cài đặt Vercel, đã có trong `.gitignore` | `lib/env.ts` |
| Link chuyển hướng tới web lừa đảo | Chỉ cho quay về đường dẫn nội bộ | `lib/safe-redirect.ts` |
| Trang khác nhúng blog vào iframe | Security headers | `next.config.ts` |

Ghi chú: **Publishable key được phép lộ ra trình duyệt.** Thứ bảo vệ dữ liệu là RLS. Tuyệt đối không đưa **secret key** (service_role) vào code web.

Khác với bản demo xem trên trình duyệt: ở demo, 1 lần Report là ẩn ngay để chị dễ thấy; bản thật cần 3 người khác nhau báo cáo.

## 6. Đưa lên mạng với Vercel (khi sẵn sàng)

1. Đẩy code lên GitHub (kiểm tra **không** có file `.env.local`).
2. Vào vercel.com > Add New Project > chọn repo.
3. Thêm 3 biến môi trường như trong `.env.local`, với `NEXT_PUBLIC_SITE_URL` là địa chỉ Vercel của chị.
4. Trong Supabase, thêm `https://ten-web.vercel.app/auth/callback` vào Redirect URLs và đổi Site URL.

## 7. Các bước tiếp theo (gợi ý)

1. Trang soạn bài cho admin (chỉ chị vào được).
2. Trang kiểm duyệt: xem báo cáo, ẩn/hiện bình luận.
3. Bật Cloudflare Turnstile.
4. Forum: cho sửa chủ đề trong 15 phút đầu, phân trang khi có nhiều chủ đề, thông báo khi có người trả lời.
# no_fear_AI
