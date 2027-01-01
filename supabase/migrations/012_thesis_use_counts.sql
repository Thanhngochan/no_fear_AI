-- =====================================================================
-- 012: đếm ẩn danh lượt dùng công cụ luận văn (/vi/tools/thesis-check).
-- Chạy file này trong Supabase > SQL Editor. Chạy lại lần nữa cũng không sao.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Mỗi dòng chỉ có: ngày, loại ("file" = đã soát một file, "answer" = đã viết đủ một câu) và tổng số lượt.
-- Không có dòng riêng cho từng người, không tên file, không nội dung, không IP.
-- Chưa chạy file này thì web vẫn bình thường, chỉ là chưa đếm.
-- =====================================================================
begin;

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

commit;
