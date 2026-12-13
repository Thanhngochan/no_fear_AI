-- =====================================================================
-- 002: thêm quyền cho trang admin.
-- Dành cho database đã tạo bằng schema.sql bản trước: chạy file này trong SQL Editor.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- =====================================================================

-- Admin được xoá báo cáo sau khi đã xử lý xong ("Dismiss")
drop policy if exists "Only admins delete reports" on public.reports;
create policy "Only admins delete reports"
  on public.reports for delete
  using ((select public.is_admin()));

grant delete on public.reports to authenticated; -- RLS ở trên chỉ cho admin dùng

-- Web gọi hàm is_admin() để biết có hiện menu Admin hay không
grant execute on function public.is_admin() to anon, authenticated;
