-- =====================================================================
-- 008: bản tiếng Việt của bài viết (web hai ngôn ngữ, /vi).
-- Chạy file này trong Supabase > SQL Editor. Chạy lại lần nữa cũng không sao.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Chỉ thêm một bảng mới: không sửa, không xoá gì trong các bảng đang có.
-- =====================================================================
begin;

create table if not exists public.post_translations (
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
drop policy if exists "Published translations are public" on public.post_translations;
create policy "Published translations are public"
  on public.post_translations for select
  using (
    (published and exists (select 1 from public.posts p where p.id = post_id and p.published))
    or (select public.is_admin())
  );

drop policy if exists "Only admins write translations" on public.post_translations;
create policy "Only admins write translations"
  on public.post_translations for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Ghi rõ quyền: khách chỉ đọc, người đăng nhập đi qua RLS ở trên
revoke all on public.post_translations from anon, authenticated;
grant select on public.post_translations to anon;
grant select, insert, update, delete on public.post_translations to authenticated;

commit;
