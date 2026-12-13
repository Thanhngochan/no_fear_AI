-- =====================================================================
-- 003: sửa lỗi đăng ký + tạo profile còn thiếu.
-- Chỉ cần chạy nếu database được tạo bằng schema.sql BẢN CŨ (trước 10/12/2026).
-- Chạy lại nhiều lần cũng không sao.
--
-- Lỗi cũ: tên từ Google/GitHub chỉ có 1 ký tự => vi phạm luật "2–30 ký tự"
-- => đăng ký thất bại. Bản sửa: tên quá ngắn thì dùng "reader-xxxxxx".
-- =====================================================================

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

-- Tạo profile cho tài khoản đã đăng ký mà chưa có profile
insert into public.profiles (id, display_name)
select u.id, public.default_display_name(u.id, u.raw_user_meta_data)
from auth.users u
on conflict (id) do nothing;
