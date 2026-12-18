-- =====================================================================
-- 007: thống kê Paper Check (lượt kiểm tra, loại kết quả, 👍👎, chia sẻ)
--      và danh sách email đăng ký nhận tin.
-- Chạy file này trong Supabase SQL Editor. Chạy lại nhiều lần cũng không sao.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
--
-- Quyền riêng tư:
--   - paper_check_events KHÔNG lưu nội dung người dùng gõ, IP hay tài khoản:
--     chỉ loại đầu vào (DOI/arXiv/PMID/tên bài) và loại kết quả.
--   - subscribers chỉ admin đọc được. Người lạ chỉ có thể THÊM email qua hàm subscribe(),
--     và hàm này không cho biết email đã có trong danh sách hay chưa.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Sự kiện Paper Check
-- ---------------------------------------------------------------------
create table if not exists public.paper_check_events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  event       text not null check (event in ('check', 'helpful', 'not_helpful', 'share')),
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
