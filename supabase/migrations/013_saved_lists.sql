-- =====================================================================
-- 013: danh mục tài liệu tham khảo mà người dùng tự bấm "Lưu danh mục này".
-- Chạy file này trong Supabase > SQL Editor TRƯỚC khi đưa bản code mới lên web. Chạy lại lần nữa cũng không sao.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Mỗi người chỉ đọc, thêm và xoá được danh mục của chính mình. Admin của web cũng không đọc được qua web.
-- Xoá tài khoản thì danh mục bị xoá theo.
-- =====================================================================
begin;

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

commit;
