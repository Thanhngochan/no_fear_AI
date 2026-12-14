-- =====================================================================
-- 004: chủ đề cố định + tag cho bài viết, và bảng Thư viện (library_items).
-- Dành cho database đã tạo bằng schema.sql bản trước: chạy file này trong SQL Editor.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Chạy lại nhiều lần cũng không sao.
--
-- Chủ đề (cột posts.category, giữ tên cột cũ để code cũ không bị lỗi khi đọc):
--   ai-basics   AI basics
--   ai-learning AI for learning
--   research    Research methods
--   reviews     Book & paper reviews
--   security    Security
-- Đổi giá trị cũ: books -> reviews, ai -> ai-basics, security giữ nguyên.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Hàm kiểm tra tag: chữ thường, số, gạch nối; mỗi tag tối đa 30 ký tự.
-- immutable => dùng được trong CHECK constraint.
-- ---------------------------------------------------------------------
create or replace function public.tags_are_valid(tags text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(t ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(t) <= 30), true)
  from unnest(tags) as t;
$$;


-- ---------------------------------------------------------------------
-- 2. POSTS: chủ đề mới + cột tags
-- ---------------------------------------------------------------------
alter table public.posts drop constraint if exists posts_category_check;

update public.posts set category = 'reviews'   where category = 'books';
update public.posts set category = 'ai-basics' where category = 'ai';

alter table public.posts add constraint posts_category_check
  check (category in ('ai-basics', 'ai-learning', 'research', 'reviews', 'security'));

alter table public.posts add column if not exists tags text[] not null default '{}';

alter table public.posts drop constraint if exists posts_tags_check;
alter table public.posts add constraint posts_tags_check
  check (cardinality(tags) <= 8 and public.tags_are_valid(tags));

create index if not exists posts_tags_idx on public.posts using gin (tags);
create index if not exists posts_category_idx on public.posts (category, created_at desc);

-- Tag cho các bài mẫu (bài nào không có thì bỏ qua)
update public.posts set tags = '{psychology-of-money,morgan-housel,thpt-exam,english}'
  where slug = 'psychology-of-money-exam' and tags = '{}';
update public.posts set tags = '{hamlet,philosophy,procrastination}'
  where slug = 'hamlet-doctrine' and tags = '{}';
update public.posts set tags = '{morgan-housel,personal-finance}'
  where slug = 'art-of-spending-money' and tags = '{}';
update public.posts set tags = '{fraud-detection,machine-learning,defensive-security}'
  where slug = 'fraud-detection-basics' and tags = '{}';


-- ---------------------------------------------------------------------
-- 3. LIBRARY: tài liệu gốc (paper, sách, PDF, bài báo) + tóm tắt + nhận xét.
-- Chỉ admin viết/sửa/xoá; khách chỉ thấy mục đã xuất bản.
-- ---------------------------------------------------------------------
create table if not exists public.library_items (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('paper', 'book', 'pdf', 'article')),
  title       text not null check (char_length(trim(title)) between 2 and 200),
  authors     text not null default '' check (char_length(authors) <= 200),
  year        smallint check (year between 1500 and 2100),
  -- Chỉ nhận link http(s): chặn javascript:, data: ...
  url         text check (url ~ '^https?://[^\s]+$' and char_length(url) <= 500),
  category    text check (category in ('ai-basics', 'ai-learning', 'research', 'reviews', 'security')),
  tags        text[] not null default '{}' check (cardinality(tags) <= 8 and public.tags_are_valid(tags)),
  summary     text not null default '' check (char_length(summary) <= 3000),
  commentary  text not null default '' check (char_length(commentary) <= 3000),
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists library_items_created_idx on public.library_items (created_at desc);
create index if not exists library_items_tags_idx on public.library_items using gin (tags);

alter table public.library_items enable row level security;

drop policy if exists "Published library items are public" on public.library_items;
create policy "Published library items are public"
  on public.library_items for select
  using (published or (select public.is_admin()));

drop policy if exists "Only admins insert library items" on public.library_items;
create policy "Only admins insert library items"
  on public.library_items for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Only admins update library items" on public.library_items;
create policy "Only admins update library items"
  on public.library_items for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Only admins delete library items" on public.library_items;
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

-- Vài mục mẫu, để ở dạng NHÁP (published = false): điền link + nhận xét rồi mới xuất bản.
insert into public.library_items (kind, title, authors, year, category, tags, summary, published)
select * from (values
  ('book', 'The Psychology of Money', 'Morgan Housel', 2020::smallint, 'reviews',
   '{psychology-of-money,morgan-housel,personal-finance}'::text[],
   'Short essays on how behaviour, not intelligence, shapes money decisions. The chapter "Wealth is what you don''t see" was adapted for the 2026 THPT English exam.',
   false),
  ('book', 'The Hamlet Doctrine: Knowing Too Much, Doing Nothing', 'Simon Critchley, Jamieson Webster', 2013::smallint, 'reviews',
   '{hamlet,philosophy}'::text[],
   'A philosopher and a psychoanalyst read Hamlet as a play about why knowing what to do does not make us act.',
   false),
  ('book', 'The Art of Spending Money', 'Morgan Housel', 2025::smallint, 'reviews',
   '{morgan-housel,personal-finance}'::text[],
   'A follow-up to The Psychology of Money about spending in line with your values.',
   false)
) as v(kind, title, authors, year, category, tags, summary, published)
where not exists (select 1 from public.library_items);
