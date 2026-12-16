-- =====================================================================
-- 006: mỗi bài có nguồn + ngày cập nhật; bỏ nội dung review sách; chủ đề mới.
-- Mục tiêu duy nhất của trang: giải đáp về AI cho người đi làm và sinh viên, nguồn rõ ràng.
-- Dành cho database đã tạo bằng schema.sql bản trước: chạy file này trong SQL Editor.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Chạy trong một transaction: lỗi ở bước nào thì không bước nào được áp dụng.
--
-- XOÁ VĨNH VIỄN (không lấy lại được):
--   - 4 bài mẫu: psychology-of-money-exam, hamlet-doctrine, art-of-spending-money,
--     fraud-detection-basics, cùng mọi bình luận dưới các bài đó (xoá theo cascade).
--   - Mọi mục Thư viện loại 'book' (3 mục sách mẫu, đang ở dạng nháp).
--   - Cột posts.rating (điểm sao).
-- KHÔNG xoá: bài viết khác, chủ đề Forum và câu trả lời của người dùng (chỉ đổi nhãn chủ đề).
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Xoá bài mẫu và mục sách trong Thư viện
-- ---------------------------------------------------------------------
delete from public.posts
 where slug in ('psychology-of-money-exam', 'hamlet-doctrine', 'art-of-spending-money', 'fraud-detection-basics');

delete from public.library_items where kind = 'book';


-- ---------------------------------------------------------------------
-- 2. Bỏ các CHECK cũ của: posts.category, library_items.category, library_items.kind, threads.topic
-- (tìm theo nội dung thay vì theo tên, vì tên tự đặt có thể khác giữa các database)
-- ---------------------------------------------------------------------
do $$
declare
  c record;
begin
  for c in
    select con.conname, rel.relname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace ns on ns.oid = rel.relnamespace
     where ns.nspname = 'public'
       and con.contype = 'c'
       and (   (rel.relname in ('posts', 'library_items') and pg_get_constraintdef(con.oid) ~ '\mcategory\M')
            or (rel.relname = 'library_items' and pg_get_constraintdef(con.oid) ~ '\mkind\M')
            or (rel.relname = 'threads' and pg_get_constraintdef(con.oid) ~ '\mtopic\M'))
  loop
    execute format('alter table public.%I drop constraint %I', c.relname, c.conname);
  end loop;
end;
$$;


-- ---------------------------------------------------------------------
-- 3. Chủ đề bài viết mới: bỏ 'reviews', thêm 'ai-work'.
-- Bài/mục còn lại thuộc 'reviews' (nếu có) chuyển sang 'research' (Checking sources).
-- ---------------------------------------------------------------------
update public.posts set category = 'research' where category = 'reviews';
update public.library_items set category = 'research' where category = 'reviews';

alter table public.posts add constraint posts_category_check
  check (category in ('ai-basics', 'ai-learning', 'ai-work', 'research', 'security'));

alter table public.library_items add constraint library_items_category_check
  check (category in ('ai-basics', 'ai-learning', 'ai-work', 'research', 'security'));

-- Loại tài liệu: bỏ 'book', thêm 'report' (báo cáo của tổ chức, cơ quan nhà nước...)
alter table public.library_items add constraint library_items_kind_check
  check (kind in ('paper', 'report', 'article', 'pdf'));


-- ---------------------------------------------------------------------
-- 4. Nguồn của bài viết: danh sách [{ "title": "...", "url": "https://..." }]
-- Bài đã xuất bản phải có ít nhất 1 nguồn.
-- Bài cũ còn lại chưa có nguồn sẽ chuyển về NHÁP (không mất nội dung): thêm nguồn rồi xuất bản lại.
-- ---------------------------------------------------------------------
alter table public.posts drop column if exists rating;

alter table public.posts add column if not exists sources jsonb not null default '[]'::jsonb;

alter table public.posts drop constraint if exists posts_sources_check;
alter table public.posts add constraint posts_sources_check
  check (jsonb_typeof(sources) = 'array' and jsonb_array_length(sources) <= 20);

update public.posts set published = false
 where published and jsonb_array_length(sources) = 0;

alter table public.posts drop constraint if exists posts_published_needs_source;
alter table public.posts add constraint posts_published_needs_source
  check (not published or jsonb_array_length(sources) >= 1);


-- ---------------------------------------------------------------------
-- 5. Chủ đề Forum: bỏ 'books', thêm 'work' (AI at work) và 'sources' (Is this source legit?).
-- Chủ đề cũ thuộc 'books' (nếu có) chuyển sang 'other'.
-- ---------------------------------------------------------------------
update public.threads set topic = 'other' where topic = 'books';

alter table public.threads add constraint threads_topic_check
  check (topic in ('ai', 'study', 'work', 'sources', 'security', 'other'));

commit;
