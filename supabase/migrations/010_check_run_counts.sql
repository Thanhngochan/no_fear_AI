-- =====================================================================
-- 010: đếm ẩn danh số lần quay lại (sự kiện check_run).
-- Chạy file này trong Supabase > SQL Editor. Chạy lại lần nữa cũng không sao.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Mỗi dòng chỉ có: ngày, nhóm (lần 1 / lần 2 / lần 3+) và tổng số lượt.
-- Không có dòng riêng cho từng người, không giờ phút, không IP, không tài khoản, không nội dung.
-- Chưa chạy file này thì web vẫn bình thường, chỉ là số lần quay lại chưa được đếm.
-- =====================================================================
begin;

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

commit;
