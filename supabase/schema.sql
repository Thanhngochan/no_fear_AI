-- =====================================================================
-- No Fear AI: database schema + Row Level Security (RLS)
-- Chạy toàn bộ file này 1 lần trong Supabase Dashboard > SQL Editor.
--
-- Nguyên tắc "xây ít nhưng chắc":
--   1. Bật RLS cho MỌI bảng. Không có policy = không ai đọc/ghi được.
--   2. Database là lớp bảo vệ cuối cùng: giới hạn độ dài, chống spam,
--      quyền sở hữu đều kiểm tra ở đây, kể cả khi code web có lỗi.
--   3. Chỉ cấp đúng những cột người dùng cần (column privileges).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. PROFILES: thông tin công khai của mỗi tài khoản
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 30),
  role         text not null default 'user' check (role in ('user', 'admin')),
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Hàm kiểm tra "người đang đăng nhập có phải admin không".
-- security definer: chạy với quyền của chủ hàm để đọc cột role,
-- set search_path = '': chặn kiểu tấn công đánh tráo schema.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Ai cũng xem được tên hiển thị (để hiện cạnh bình luận)
create policy "Profiles are readable by everyone"
  on public.profiles for select
  using (true);

-- Mỗi người chỉ sửa được hồ sơ của chính mình
create policy "Users update their own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Chỉ cho xem các cột công khai, và chỉ cho sửa display_name.
-- => Người dùng KHÔNG thể tự đổi role thành 'admin'.
revoke all on public.profiles from anon, authenticated;
grant select (id, display_name, created_at) on public.profiles to anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Tên hiển thị mặc định: lấy tên từ Google/GitHub nếu hợp lệ (2–30 ký tự),
-- nếu không thì dùng "reader-xxxxxx".
create or replace function public.default_display_name(user_id uuid, meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    case when char_length(left(trim(meta ->> 'full_name'), 30)) >= 2
         then left(trim(meta ->> 'full_name'), 30) end,
    'reader-' || left(user_id::text, 6)
  );
$$;

-- Tự tạo profile khi có người đăng ký
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, public.default_display_name(new.id, new.raw_user_meta_data))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Tạo profile cho các tài khoản đã đăng ký TRƯỚC khi chạy file này
-- (trigger ở trên chỉ chạy cho người đăng ký mới). Chạy lại nhiều lần cũng không sao.
insert into public.profiles (id, display_name)
select u.id, public.default_display_name(u.id, u.raw_user_meta_data)
from auth.users u
on conflict (id) do nothing;


-- ---------------------------------------------------------------------
-- 2. POSTS: bài viết (chỉ admin viết/sửa/xoá)
-- Chủ đề cố định (cột category): ai-basics, ai-learning, ai-work, research, security.
-- Mỗi bài đã xuất bản phải có ít nhất 1 nguồn (cột sources) và luôn hiện ngày cập nhật (updated_at).
-- ---------------------------------------------------------------------
-- Kiểm tra tag: chữ thường, số, gạch nối; mỗi tag tối đa 30 ký tự.
-- immutable => dùng được trong CHECK constraint.
create or replace function public.tags_are_valid(tags text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(t ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(t) <= 30), true)
  from unnest(tags) as t;
$$;

create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title       text not null check (char_length(title) between 3 and 140),
  excerpt     text not null default '' check (char_length(excerpt) <= 300),
  body        text not null check (char_length(body) <= 50000),
  category    text not null constraint posts_category_check
                check (category in ('ai-basics', 'ai-learning', 'ai-work', 'research', 'security')),
  tags        text[] not null default '{}' constraint posts_tags_check
                check (cardinality(tags) <= 8 and public.tags_are_valid(tags)),
  -- Nguồn: [{ "title": "...", "url": "https://..." }], tối đa 20
  sources     jsonb not null default '[]'::jsonb constraint posts_sources_check
                check (jsonb_typeof(sources) = 'array' and jsonb_array_length(sources) <= 20),
  read_mins   smallint not null default 3 check (read_mins between 1 and 120),
  published   boolean not null default false,
  author_id   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Bài đã xuất bản phải có ít nhất 1 nguồn
  constraint posts_published_needs_source check (not published or jsonb_array_length(sources) >= 1)
);

create index posts_tags_idx on public.posts using gin (tags);
create index posts_category_idx on public.posts (category, created_at desc);

alter table public.posts enable row level security;

-- Khách xem được bài đã xuất bản; admin xem được cả bản nháp
create policy "Published posts are public"
  on public.posts for select
  using (published or (select public.is_admin()));

create policy "Only admins insert posts"
  on public.posts for insert
  with check ((select public.is_admin()));

create policy "Only admins update posts"
  on public.posts for update
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Only admins delete posts"
  on public.posts for delete
  using ((select public.is_admin()));


-- ---------------------------------------------------------------------
-- 3. COMMENTS: bình luận của người đọc đã đăng nhập
-- ---------------------------------------------------------------------
create table public.comments (
  id          bigint generated always as identity primary key,
  post_id     uuid not null references public.posts (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body        text not null check (char_length(trim(body)) between 2 and 1000),
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index comments_post_id_idx on public.comments (post_id, created_at);
create index comments_user_id_idx on public.comments (user_id, created_at);

alter table public.comments enable row level security;

-- Ai cũng đọc được bình luận chưa bị ẩn, của bài đã xuất bản.
-- Người viết vẫn thấy bình luận bị ẩn của chính mình (để có thể tự xoá).
create policy "Visible comments are public"
  on public.comments for select
  using (
    (not is_hidden and exists (
      select 1 from public.posts p where p.id = post_id and p.published
    ))
    or (select auth.uid()) = user_id
    or (select public.is_admin())
  );

-- Chỉ người đã đăng nhập mới bình luận, và chỉ dưới tên của chính mình
create policy "Signed-in users comment as themselves"
  on public.comments for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.posts p where p.id = post_id and p.published)
  );

-- Xoá: bình luận của chính mình, hoặc admin xoá bất kỳ
create policy "Users delete own comments, admins delete any"
  on public.comments for delete
  using ((select auth.uid()) = user_id or (select public.is_admin()));

-- Sửa (ẩn/hiện): chỉ admin
create policy "Only admins update comments"
  on public.comments for update
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Người dùng chỉ được gửi post_id và body. user_id tự lấy từ auth.uid(),
-- is_hidden luôn là false => không ai giả mạo người khác hoặc tự "mở khoá".
revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert (post_id, body) on public.comments to authenticated;
grant delete on public.comments to authenticated;
grant update (is_hidden) on public.comments to authenticated; -- RLS ở trên chỉ cho admin dùng

-- Chống spam ngay trong database, dùng chung cho bình luận và diễn đàn.
-- Cách dùng: execute function public.rate_limit('<số giây chờ>', '<tối đa mỗi ngày>')
create or replace function public.rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wait_seconds int := tg_argv[0]::int;
  daily_max    int := tg_argv[1]::int;
  recent int;
  today  int;
begin
  -- Đếm bài của người này: trong vài giây gần đây, và trong 24 giờ qua
  execute format(
    'select count(*) filter (where created_at > now() - make_interval(secs => $2)), count(*)
       from %I.%I where user_id = $1 and created_at > now() - interval ''1 day''',
    tg_table_schema, tg_table_name)
  into recent, today
  using new.user_id, wait_seconds;

  if recent > 0 then
    raise exception 'rate_limited: please wait before posting again';
  end if;
  if today >= daily_max then
    raise exception 'rate_limited: daily limit reached';
  end if;
  return new;
end;
$$;

-- Bình luận: 1 lần / 20 giây, tối đa 30 / ngày
create trigger comments_rate_limit
  before insert on public.comments
  for each row execute function public.rate_limit('20', '30');


-- ---------------------------------------------------------------------
-- 4. FORUM: mọi người đã đăng nhập đều được mở chủ đề và trả lời
-- ---------------------------------------------------------------------
create table public.threads (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  topic       text not null constraint threads_topic_check
                check (topic in ('ai', 'study', 'work', 'sources', 'security', 'other')),
  title       text not null check (char_length(trim(title)) between 5 and 120),
  body        text not null check (char_length(trim(body)) between 10 and 5000),
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index threads_created_idx on public.threads (created_at desc);
create index threads_user_idx on public.threads (user_id, created_at);
create index threads_topic_idx on public.threads (topic, created_at desc);

alter table public.threads enable row level security;

create policy "Visible threads are public"
  on public.threads for select
  using (not is_hidden or (select auth.uid()) = user_id or (select public.is_admin()));

create policy "Signed-in users post threads as themselves"
  on public.threads for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users delete own threads, admins delete any"
  on public.threads for delete
  using ((select auth.uid()) = user_id or (select public.is_admin()));

create policy "Only admins update threads"
  on public.threads for update
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.threads from anon, authenticated;
grant select on public.threads to anon, authenticated;
grant insert (topic, title, body) on public.threads to authenticated;
grant delete on public.threads to authenticated;
grant update (is_hidden) on public.threads to authenticated; -- RLS chỉ cho admin dùng

-- Mở chủ đề: 1 lần / 60 giây, tối đa 5 / ngày
create trigger threads_rate_limit
  before insert on public.threads
  for each row execute function public.rate_limit('60', '5');


create table public.replies (
  id          bigint generated always as identity primary key,
  thread_id   bigint not null references public.threads (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body        text not null check (char_length(trim(body)) between 2 and 2000),
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index replies_thread_idx on public.replies (thread_id, created_at);
create index replies_user_idx on public.replies (user_id, created_at);

alter table public.replies enable row level security;

create policy "Visible replies are public"
  on public.replies for select
  using (
    (not is_hidden and exists (
      select 1 from public.threads t where t.id = thread_id and not t.is_hidden
    ))
    or (select auth.uid()) = user_id
    or (select public.is_admin())
  );

create policy "Signed-in users reply as themselves"
  on public.replies for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.threads t where t.id = thread_id and not t.is_hidden)
  );

create policy "Users delete own replies, admins delete any"
  on public.replies for delete
  using ((select auth.uid()) = user_id or (select public.is_admin()));

create policy "Only admins update replies"
  on public.replies for update
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.replies from anon, authenticated;
grant select on public.replies to anon, authenticated;
grant insert (thread_id, body) on public.replies to authenticated;
grant delete on public.replies to authenticated;
grant update (is_hidden) on public.replies to authenticated; -- RLS chỉ cho admin dùng

-- Trả lời: 1 lần / 20 giây, tối đa 50 / ngày
create trigger replies_rate_limit
  before insert on public.replies
  for each row execute function public.rate_limit('20', '50');


-- ---------------------------------------------------------------------
-- 5. REPORTS: báo cáo nội dung xấu (kiểm duyệt)
-- ---------------------------------------------------------------------
create table public.reports (
  id           bigint generated always as identity primary key,
  -- Mỗi báo cáo trỏ tới ĐÚNG MỘT thứ: bình luận, chủ đề hoặc câu trả lời
  comment_id   bigint references public.comments (id) on delete cascade,
  thread_id    bigint references public.threads (id) on delete cascade,
  reply_id     bigint references public.replies (id) on delete cascade,
  reporter_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason       text not null default '' check (char_length(reason) <= 300),
  created_at   timestamptz not null default now(),
  check (num_nonnulls(comment_id, thread_id, reply_id) = 1),
  -- mỗi người chỉ báo cáo 1 nội dung 1 lần
  unique (comment_id, reporter_id),
  unique (thread_id, reporter_id),
  unique (reply_id, reporter_id)
);

alter table public.reports enable row level security;

create policy "Signed-in users report as themselves"
  on public.reports for insert
  to authenticated
  with check ((select auth.uid()) = reporter_id);

create policy "Only admins read reports"
  on public.reports for select
  using ((select public.is_admin()));

revoke all on public.reports from anon, authenticated;
grant insert (comment_id, thread_id, reply_id, reason) on public.reports to authenticated;
grant select on public.reports to authenticated; -- RLS chỉ cho admin thấy

create policy "Only admins delete reports"
  on public.reports for delete
  using ((select public.is_admin()));

grant delete on public.reports to authenticated; -- RLS ở trên chỉ cho admin dùng
grant execute on function public.is_admin() to anon, authenticated;

-- Báo cáo: 1 lần / 5 giây, tối đa 30 / ngày mỗi tài khoản
create index reports_reporter_idx on public.reports (reporter_id, created_at);

create or replace function public.report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent int;
  today  int;
begin
  select count(*) filter (where created_at > now() - interval '5 seconds'), count(*)
    into recent, today
    from public.reports
   where reporter_id = new.reporter_id
     and created_at > now() - interval '1 day';

  if recent > 0 then
    raise exception 'rate_limited: please wait before reporting again';
  end if;
  if today >= 30 then
    raise exception 'rate_limited: daily report limit reached';
  end if;
  return new;
end;
$$;

create trigger reports_rate_limit
  before insert on public.reports
  for each row execute function public.report_rate_limit();

-- Nội dung bị 3 người khác nhau báo cáo sẽ tự ẩn, chờ admin xem lại.
-- (Dùng 3 thay vì 1 để một người không thể tự ý ẩn bài của người khác.)
-- Chỉ tính tài khoản đã tạo hơn 24 giờ: vài tài khoản tạo vội không thể ẩn bài người khác.
create or replace function public.auto_hide_reported()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  trusted int;
begin
  if new.comment_id is not null then
    select count(*) into trusted
      from public.reports r join public.profiles p on p.id = r.reporter_id
     where r.comment_id = new.comment_id and p.created_at < now() - interval '1 day';
    if trusted >= 3 then
      update public.comments set is_hidden = true where id = new.comment_id;
    end if;
  elsif new.thread_id is not null then
    select count(*) into trusted
      from public.reports r join public.profiles p on p.id = r.reporter_id
     where r.thread_id = new.thread_id and p.created_at < now() - interval '1 day';
    if trusted >= 3 then
      update public.threads set is_hidden = true where id = new.thread_id;
    end if;
  elsif new.reply_id is not null then
    select count(*) into trusted
      from public.reports r join public.profiles p on p.id = r.reporter_id
     where r.reply_id = new.reply_id and p.created_at < now() - interval '1 day';
    if trusted >= 3 then
      update public.replies set is_hidden = true where id = new.reply_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger reports_auto_hide
  after insert on public.reports
  for each row execute function public.auto_hide_reported();


-- ---------------------------------------------------------------------
-- 6. LIBRARY: tài liệu gốc (paper, báo cáo, bài viết, PDF) + tóm tắt + nhận xét.
-- Chỉ admin viết/sửa/xoá; khách chỉ thấy mục đã xuất bản.
-- ---------------------------------------------------------------------
create table public.library_items (
  id          bigint generated always as identity primary key,
  kind        text not null constraint library_items_kind_check
                check (kind in ('paper', 'report', 'article', 'pdf')),
  title       text not null check (char_length(trim(title)) between 2 and 200),
  authors     text not null default '' check (char_length(authors) <= 200),
  year        smallint check (year between 1500 and 2100),
  -- Chỉ nhận link http(s): chặn javascript:, data: ...
  url         text check (url ~ '^https?://[^\s]+$' and char_length(url) <= 500),
  category    text constraint library_items_category_check
                check (category in ('ai-basics', 'ai-learning', 'ai-work', 'research', 'security')),
  tags        text[] not null default '{}' check (cardinality(tags) <= 8 and public.tags_are_valid(tags)),
  summary     text not null default '' check (char_length(summary) <= 3000),
  commentary  text not null default '' check (char_length(commentary) <= 3000),
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index library_items_created_idx on public.library_items (created_at desc);
create index library_items_tags_idx on public.library_items using gin (tags);

alter table public.library_items enable row level security;

create policy "Published library items are public"
  on public.library_items for select
  using (published or (select public.is_admin()));

create policy "Only admins insert library items"
  on public.library_items for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Only admins update library items"
  on public.library_items for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Only admins delete library items"
  on public.library_items for delete
  to authenticated
  using ((select public.is_admin()));

-- Khách (anon) chỉ được đọc. Người đăng nhập có quyền ghi ở mức bảng,
-- nhưng RLS ở trên chỉ cho admin dùng. id, created_at không ai sửa được.
revoke all on public.library_items from anon, authenticated;
grant select on public.library_items to anon, authenticated;
grant insert (kind, title, authors, year, url, category, tags, summary, commentary, published)
  on public.library_items to authenticated;
grant update (kind, title, authors, year, url, category, tags, summary, commentary, published, updated_at)
  on public.library_items to authenticated;
grant delete on public.library_items to authenticated;


-- ---------------------------------------------------------------------
-- 7. Không có dữ liệu mẫu: bài viết, Thư viện và Forum bắt đầu trống.
-- Trang "Start here" (/start) và "About" (/about) nằm trong code, không cần database.
-- ---------------------------------------------------------------------


-- =====================================================================
-- 8. Thống kê Paper Check + email đăng ký nhận tin (giống migrations/007)
-- =====================================================================
-- ---------------------------------------------------------------------
-- 1. Sự kiện Paper Check
-- ---------------------------------------------------------------------
create table if not exists public.paper_check_events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  event       text not null check (event in (
                'check', 'helpful', 'not_helpful', 'share',
                'copy_apa', 'copy_mla', 'copy_harvard', 'copy_harvard_one' -- nút copy trong Reference Check (migrations/009, 011)
              )),
  input_kind  text not null check (input_kind in ('doi', 'arxiv', 'pmid', 'title', 'list')), -- list = cả danh sách tài liệu tham khảo
  result      text not null check (result in (
                'red', 'caution', 'clear', 'notice',          -- có báo cáo
                'not_found', 'error', 'too_short',             -- không ra báo cáo
                'title_match', 'title_close', 'title_none'     -- tìm theo tên bài
              ))
);

create index if not exists paper_check_events_created_idx on public.paper_check_events (created_at);

alter table public.paper_check_events enable row level security;
revoke all on public.paper_check_events from anon, authenticated;

drop policy if exists "Only admins read paper check events" on public.paper_check_events;
create policy "Only admins read paper check events"
  on public.paper_check_events for select
  using ((select public.is_admin()));
grant select on public.paper_check_events to authenticated; -- RLS ở trên chỉ cho admin

-- Ghi sự kiện chỉ qua hàm này. Giới hạn chung 3.000 sự kiện / 10 phút để không ai
-- làm đầy bảng bằng cách gọi liên tục (lưu lượng thật thấp hơn nhiều).
create or replace function public.log_paper_check_event(p_event text, p_input_kind text, p_result text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.paper_check_events where created_at > now() - interval '10 minutes') >= 3000 then
    return;
  end if;
  insert into public.paper_check_events (event, input_kind, result) values (p_event, p_input_kind, p_result);
end;
$$;

revoke all on function public.log_paper_check_event(text, text, text) from public;
grant execute on function public.log_paper_check_event(text, text, text) to anon, authenticated;


-- Bảng tổng hợp cho trang /admin/stats. security invoker: chạy với quyền người gọi,
-- nên RLS ở trên vẫn áp dụng (chỉ admin thấy số liệu, người khác nhận bảng rỗng).
create or replace function public.paper_check_stats(p_days int default 30)
returns table (event text, input_kind text, result text, n bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.event, e.input_kind, e.result, count(*)
    from public.paper_check_events e
   where e.created_at > now() - make_interval(days => greatest(1, least(p_days, 366)))
   group by 1, 2, 3;
$$;

revoke all on function public.paper_check_stats(int) from public;
grant execute on function public.paper_check_stats(int) to authenticated;


-- ---------------------------------------------------------------------
-- 2. Email đăng ký nhận tin
-- ---------------------------------------------------------------------
create table if not exists public.subscribers (
  id               bigint generated always as identity primary key,
  email            text not null unique
                     check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  source           text not null default 'site' check (char_length(source) <= 40),
  created_at       timestamptz not null default now(),
  unsubscribed_at  timestamptz
);

alter table public.subscribers enable row level security;
revoke all on public.subscribers from anon, authenticated;

drop policy if exists "Only admins read subscribers" on public.subscribers;
create policy "Only admins read subscribers"
  on public.subscribers for select
  using ((select public.is_admin()));
grant select on public.subscribers to authenticated; -- RLS ở trên chỉ cho admin

-- Thêm email. Email đã có (kể cả đã huỷ) thì không đổi gì: người lạ không thể
-- đăng ký lại hộ một người đã huỷ. Không trả về gì,
-- để không ai dò được email nào đã có trong danh sách.
-- Giới hạn chung 50 email / 10 phút (form còn có Turnstile chống bot).
create or replace function public.subscribe(p_email text, p_source text default 'site')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean text := lower(trim(p_email));
begin
  if (select count(*) from public.subscribers where created_at > now() - interval '10 minutes') >= 50 then
    raise exception 'rate_limited: too many sign-ups, try again later';
  end if;
  insert into public.subscribers (email, source)
  values (clean, left(coalesce(nullif(trim(p_source), ''), 'site'), 40))
  on conflict (email) do nothing;
end;
$$;

revoke all on function public.subscribe(text, text) from public;
grant execute on function public.subscribe(text, text) to anon, authenticated;


-- ---------------------------------------------------------------------
-- BẢN TIẾNG VIỆT của bài viết (trang /vi). Thêm từ migration 008.
-- ---------------------------------------------------------------------
create table public.post_translations (
  post_id     uuid not null references public.posts (id) on delete cascade,
  locale      text not null check (locale in ('vi')),
  title       text not null check (char_length(title) between 3 and 200),
  excerpt     text not null default '' check (char_length(excerpt) <= 400),
  body        text not null check (char_length(body) between 1 and 60000),
  published   boolean not null default false,
  updated_at  timestamptz not null default now(),
  primary key (post_id, locale)
);

alter table public.post_translations enable row level security;

-- Khách chỉ thấy bản dịch đã đăng của bài đã đăng; admin thấy cả bản nháp
create policy "Published translations are public"
  on public.post_translations for select
  using (
    (published and exists (select 1 from public.posts p where p.id = post_id and p.published))
    or (select public.is_admin())
  );

create policy "Only admins write translations"
  on public.post_translations for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Ghi rõ quyền: khách chỉ đọc, người đăng nhập đi qua RLS ở trên
revoke all on public.post_translations from anon, authenticated;
grant select on public.post_translations to anon;
grant select, insert, update, delete on public.post_translations to authenticated;


-- ---------------------------------------------------------------------
-- ĐẾM ẨN DANH SỐ LẦN QUAY LẠI (sự kiện check_run). Giống migration 010.
-- Mỗi dòng chỉ có: ngày, nhóm và tổng số lượt. Không có dòng riêng cho từng người.
-- ---------------------------------------------------------------------
create table if not exists public.check_run_counts (
  day          date not null,
  visit_group  text not null check (visit_group in ('1', '2', '3+')),
  n            integer not null default 0,
  primary key (day, visit_group)
);

alter table public.check_run_counts enable row level security;
revoke all on public.check_run_counts from anon, authenticated;

drop policy if exists "Only admins read check run counts" on public.check_run_counts;
create policy "Only admins read check run counts"
  on public.check_run_counts for select
  using ((select public.is_admin()));
grant select on public.check_run_counts to authenticated; -- RLS ở trên chỉ cho admin

-- Ghi chỉ qua hàm này. Nhóm lạ bị CHECK ở trên từ chối. Mỗi nhóm tối đa 5.000 lượt một ngày.
create or replace function public.log_check_run(p_group text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.check_run_counts as c (day, visit_group, n)
  values ((now() at time zone 'utc')::date, p_group, 1)
  on conflict (day, visit_group) do update set n = c.n + 1 where c.n < 5000;
$$;

revoke all on function public.log_check_run(text) from public;
grant execute on function public.log_check_run(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- ĐẾM ẨN DANH LƯỢT DÙNG CÔNG CỤ LUẬN VĂN. Giống migration 012.
-- ---------------------------------------------------------------------
create table if not exists public.thesis_use_counts (
  day  date not null,
  use  text not null check (use in ('file', 'answer')),
  n    integer not null default 0,
  primary key (day, use)
);

alter table public.thesis_use_counts enable row level security;
revoke all on public.thesis_use_counts from anon, authenticated;

drop policy if exists "Only admins read thesis use counts" on public.thesis_use_counts;
create policy "Only admins read thesis use counts"
  on public.thesis_use_counts for select
  using ((select public.is_admin()));
grant select on public.thesis_use_counts to authenticated; -- RLS ở trên chỉ cho admin

-- Ghi chỉ qua hàm này. Loại lạ bị CHECK ở trên từ chối. Mỗi loại tối đa 5.000 lượt một ngày.
create or replace function public.log_thesis_use(p_use text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.thesis_use_counts as c (day, use, n)
  values ((now() at time zone 'utc')::date, p_use, 1)
  on conflict (day, use) do update set n = c.n + 1 where c.n < 5000;
$$;

revoke all on function public.log_thesis_use(text) from public;
grant execute on function public.log_thesis_use(text) to anon, authenticated;


-- ---------------------------------------------------------------------
-- Danh mục đã lưu (giống supabase/migrations/013_saved_lists.sql)
-- ---------------------------------------------------------------------
create table if not exists public.saved_lists (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body        text not null check (char_length(body) between 15 and 60000),
  sources     integer not null check (sources between 1 and 100),
  created_at  timestamptz not null default now()
);

-- Bấm lưu hai lần thì vẫn chỉ có một bản
create unique index if not exists saved_lists_once on public.saved_lists (user_id, md5(body));

alter table public.saved_lists enable row level security;

drop policy if exists "Users read own saved lists" on public.saved_lists;
create policy "Users read own saved lists"
  on public.saved_lists for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users save lists as themselves" on public.saved_lists;
create policy "Users save lists as themselves"
  on public.saved_lists for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own saved lists" on public.saved_lists;
create policy "Users delete own saved lists"
  on public.saved_lists for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.saved_lists from anon, authenticated;
grant select, delete on public.saved_lists to authenticated;
grant insert (body, sources) on public.saved_lists to authenticated; -- không tự đặt được user_id hay ngày

-- Mỗi người tối đa 50 danh mục
create or replace function public.limit_saved_lists()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 13));
  if (select count(*) from public.saved_lists where user_id = new.user_id) >= 50 then
    raise exception 'saved_lists_full';
  end if;
  return new;
end;
$$;
revoke all on function public.limit_saved_lists() from public, anon, authenticated;

drop trigger if exists saved_lists_limit on public.saved_lists;
create trigger saved_lists_limit
  before insert on public.saved_lists
  for each row execute function public.limit_saved_lists();
