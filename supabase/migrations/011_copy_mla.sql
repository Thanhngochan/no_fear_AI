-- =====================================================================
-- 011: đếm thêm lượt bấm nút copy danh mục kiểu MLA 9 trong Reference Check.
-- Chạy file này trong Supabase > SQL Editor. Chạy lại lần nữa cũng không sao.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Chỉ cho phép thêm 1 loại sự kiện, không sửa hay xoá số liệu đang có.
-- Không lưu trích dẫn nào được chép, chỉ lưu loại nút.
-- Chưa chạy file này thì web vẫn bình thường, chỉ là lượt copy MLA chưa được đếm.
-- =====================================================================
begin;

alter table public.paper_check_events drop constraint if exists paper_check_events_event_check;
alter table public.paper_check_events add constraint paper_check_events_event_check
  check (event in (
    'check', 'helpful', 'not_helpful', 'share',
    'copy_apa',         -- cả danh mục APA 7th
    'copy_mla',         -- cả danh mục MLA 9
    'copy_harvard',     -- cả danh mục Harvard
    'copy_harvard_one'  -- một trích dẫn Harvard
  ));

commit;
