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
- Database tạo từ `schema.sql` bản trước: chạy lần lượt `supabase/migrations/002_admin.sql`, `003_signup_fix.sql`, `004_topics_tags_library.sql`, `005_report_limits_indexes.sql` và `006_sources_refocus.sql`. Các file này chạy lại nhiều lần vẫn an toàn. Từ bản hai ngôn ngữ, chạy thêm `008_post_translations.sql` (bản tiếng Việt của bài viết; chưa chạy thì trang `/vi` vẫn mở được, chỉ là bài viết hiện bằng tiếng Anh). Từ bản có nút Copy as APA 7th, chạy thêm `009_copy_events.sql` để đếm lượt copy trong `/admin/stats` (chưa chạy thì nút vẫn dùng được, chỉ là chưa đếm). Từ bản đếm số lần quay lại, chạy thêm `010_check_run_counts.sql` (chưa chạy thì web vẫn bình thường, chỉ là chưa đếm). Từ bản có kiểu MLA 9, chạy thêm `011_copy_mla.sql` để đếm lượt copy MLA (chưa chạy thì nút vẫn dùng được, chỉ là chưa đếm). Từ bản có công cụ luận văn, chạy thêm `012_thesis_use_counts.sql` để đếm lượt dùng (chưa chạy thì công cụ vẫn dùng được, chỉ là chưa đếm). Từ bản có nút Lưu danh mục, chạy thêm `013_saved_lists.sql` TRƯỚC khi deploy (chưa chạy thì nút lưu báo lỗi). Lưu ý: 006 xoá vĩnh viễn 4 bài mẫu cũ (kèm bình luận), các mục Thư viện loại `book` và cột `posts.rating`; code từ 006 trở đi đọc cột `posts.sources`, nên chạy 006 trước khi deploy bản code này.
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
- **Redirect URLs**: thêm `https://your-app.vercel.app/**` và `http://localhost:3000/**` cho môi trường máy. Dấu `/**` cần có vì link quay về mang theo `?next=` (trang người đọc đang xem); thiếu nó Supabase sẽ đưa người dùng về Site URL.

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

Mẫu email có mã: Supabase > **Authentication > Emails > Templates**. Dán cùng một nội dung vào **hai** mẫu, **Confirm sign up** (người mới) và **Magic link or OTP** (người đã có tài khoản), vì mỗi nhóm nhận một mẫu khác nhau. Nội dung ở `supabase/email-code.html`, tiêu đề: `{{ .Token }} là mã đăng nhập No Fear AI / your sign-in code`. Mẫu chỉ có mã, không có link, để bộ quét thư không bấm trước làm mất mã. Form nhận mã từ 6 đến 10 số.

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

## 6. Đăng nhập bằng Google và Apple

Nút **Continue with Google** chỉ hiện khi `NEXT_PUBLIC_GOOGLE_SIGNIN=on`, nút **Continue with Apple** chỉ hiện khi `NEXT_PUBLIC_APPLE_SIGNIN=on`. Magic link qua email vẫn giữ làm phương án phụ, nằm dưới hai nút.

### 6a. Google

**Google Cloud** (console.cloud.google.com):

1. Tạo project mới, ví dụ `No Fear AI`.
2. **Google Auth Platform > Branding**: App name `No Fear AI`, email hỗ trợ, Authorized domains: `example.com` và `supabase.co`.
3. **Audience**: User type **External**, sau đó **Publish app** (chế độ Testing chỉ cho tài khoản trong danh sách test users đăng nhập).
4. **Data Access**: scope `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`. Không thêm scope khác (scope nhạy cảm cần Google xét duyệt).
5. **Clients > Create client** > Application type **Web application**:
   - Authorized JavaScript origins: `https://example.com`, `http://localhost:3000`
   - Authorized redirect URIs: `https://<project-ref>.supabase.co/auth/v1/callback` (lấy đúng địa chỉ ở trang provider Google trong Supabase)
6. Lưu **Client ID** và **Client secret**. Client secret là khoá bí mật: chỉ dán vào Supabase.

**Supabase**:

1. **Authentication > Sign In / Providers > Google** > bật, dán Client ID và Client secret > **Save**.
2. Kiểm tra **URL Configuration** như bước 2 (Redirect URLs có `/**`).

**Vercel**:

1. **Environment Variables**: `NEXT_PUBLIC_GOOGLE_SIGNIN` = `on` (Production và Preview).
2. **Redeploy**.

Màn hình chọn tài khoản của Google sẽ ghi "tiếp tục tới `<project-ref>.supabase.co`". Muốn hiện tên miền riêng cần Supabase Custom Domain (gói trả phí).

### 6b. Apple

Cần tài khoản **Apple Developer Program** (trả phí theo năm) và Apple Account bật xác minh 2 bước.

**Apple Developer** (developer.apple.com > Certificates, Identifiers & Profiles):

1. Ghi lại **Team ID** (10 ký tự, góc trên bên phải trang Membership).
2. **Identifiers > + > App IDs**: Description `No Fear AI`, Bundle ID `dev.nofear.app`, bật **Sign in with Apple** > Register.
3. **Identifiers > + > Services IDs**: Identifier `dev.nofear.web` (đây là Client ID) > Register. Mở lại, tích **Sign in with Apple** > **Configure**:
   - Primary App ID: App ID ở bước 2
   - Domains and Subdomains: `<project-ref>.supabase.co`
   - Return URLs: `https://<project-ref>.supabase.co/auth/v1/callback`
4. **Keys > +**: tên `No Fear AI Sign in`, tích **Sign in with Apple** > Configure > chọn App ID > Register. Tải file `AuthKey_XXXXXXXXXX.p8` (chỉ tải được 1 lần) và ghi lại **Key ID**. File `.p8` là khoá bí mật: không đưa vào repo.

**Supabase**:

1. **Authentication > Sign In / Providers > Apple** > bật.
2. **Client IDs**: Services ID ở bước 3 (`dev.nofear.web`).
3. **Secret Key (for OAuth)**: tạo bằng công cụ trong trang hướng dẫn Apple của Supabase (dùng Chrome hoặc Firefox) từ Team ID, Key ID, Services ID và file `.p8` > dán vào > **Save**.

**Vercel**: `NEXT_PUBLIC_APPLE_SIGNIN` = `on` (Production và Preview) > **Redeploy**.

Lưu ý:

- Secret Key của Apple **hết hạn sau khoảng 6 tháng**. Đặt lịch nhắc tạo lại từ file `.p8`, nếu không nút Apple sẽ ngừng hoạt động.
- Apple không gửi tên người dùng qua luồng này, nên tài khoản Apple có tên mặc định `reader-xxxxxx`. Người dùng có thể chọn "Hide My Email", khi đó email là địa chỉ chuyển tiếp `...@privaterelay.appleid.com`.

## 7. Paper Check (/tools/paper-check)

Công cụ gọi Crossref, OpenAlex và Open Library từ server, không cần database.

- `OPENALEX_API_KEY`: khoá miễn phí của OpenAlex (tạo tài khoản tại openalex.org, lấy key trong phần cài đặt). Không có key, OpenAlex chỉ cho khoảng 100 lượt mỗi ngày; khi hết lượt, báo cáo vẫn chạy bằng Crossref nhưng thiếu số trích dẫn và kiểm tra tạp chí. Thêm vào Vercel > Settings > Environment Variables (Production + Preview), đánh dấu **Sensitive**.
- `CROSSREF_MAILTO` (nên có): email liên hệ gửi kèm trong User-Agent, chỉ gửi cho Crossref. Có email thì được vào nhóm "polite": 3 lượt cùng lúc và 3 lượt tìm mỗi giây, thay vì 1. Web tự đổi nhịp gọi theo biến này (`lib/paper-check/sources.ts`), nên thêm biến rồi deploy lại là xong.
- Open Library (tra sách) không cần khoá. Web giữ nhịp 1 lượt mỗi giây theo quy định của họ.
- Kết quả cho mỗi DOI được cache 1 ngày.

## 8. Kiểm tra sau khi deploy

- [ ] Tab ẩn danh: đọc bài được, không có mục Admin.
- [ ] Tài khoản thường: bình luận và mở chủ đề forum được.
- [ ] Tab ẩn danh, mở một bài > **Continue with Google** (và **Continue with Apple**) ở phần bình luận: đăng nhập xong quay lại đúng bài, cuộn tới phần bình luận.
- [ ] Bình luận 2 lần liên tiếp: lần 2 bị chặn với thông báo "Slow down".
- [ ] Tài khoản admin: thấy Admin, tạo bài nháp, bật Published thì bài hiện ở trang chủ.
- [ ] 3 tài khoản khác nhau báo cáo cùng một bình luận: bình luận tự ẩn và xuất hiện trong **Admin > Reports**.
- [ ] `/tools/paper-check`: thử 3 ví dụ (bài báo bình thường, preprint, bài bị rút) và tìm theo tên bài.
