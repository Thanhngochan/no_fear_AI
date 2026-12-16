-- =====================================================================
-- 005: chống lạm dụng nút "Report" + index cho Forum lọc theo chủ đề.
-- Dành cho database đã tạo bằng schema.sql bản trước: chạy file này trong SQL Editor.
-- (Nội dung này cũng đã được gộp vào schema.sql cho người cài mới.)
-- Chạy lại nhiều lần cũng không sao.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Giới hạn tốc độ báo cáo: 1 lần / 5 giây, tối đa 30 / ngày mỗi tài khoản.
-- (Hàm rate_limit() chung dùng cột user_id; bảng reports dùng reporter_id.)
-- ---------------------------------------------------------------------
create index if not exists reports_reporter_idx on public.reports (reporter_id, created_at);

create or replace function public.report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent int;
  today  int;
begin
  select count(*) filter (where created_at > now() - interval '5 seconds'), count(*)
    into recent, today
    from public.reports
   where reporter_id = new.reporter_id
     and created_at > now() - interval '1 day';

  if recent > 0 then
    raise exception 'rate_limited: please wait before reporting again';
  end if;
  if today >= 30 then
    raise exception 'rate_limited: daily report limit reached';
  end if;
  return new;
end;
$$;

drop trigger if exists reports_rate_limit on public.reports;
create trigger reports_rate_limit
  before insert on public.reports
  for each row execute function public.report_rate_limit();


-- ---------------------------------------------------------------------
-- 2. Tự ẩn nội dung khi có 3 người báo cáo, nhưng CHỈ tính tài khoản đã tạo
-- hơn 24 giờ. Tài khoản mới vẫn báo cáo được (admin vẫn thấy trong /admin/reports),
-- chỉ là không đủ để tự ẩn bài: vài tài khoản tạo vội không thể ẩn bài người khác.
-- ---------------------------------------------------------------------
create or replace function public.auto_hide_reported()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  trusted int;
begin
  if new.comment_id is not null then
    select count(*) into trusted
      from public.reports r join public.profiles p on p.id = r.reporter_id
     where r.comment_id = new.comment_id and p.created_at < now() - interval '1 day';
    if trusted >= 3 then
      update public.comments set is_hidden = true where id = new.comment_id;
    end if;
  elsif new.thread_id is not null then
    select count(*) into trusted
      from public.reports r join public.profiles p on p.id = r.reporter_id
     where r.thread_id = new.thread_id and p.created_at < now() - interval '1 day';
    if trusted >= 3 then
      update public.threads set is_hidden = true where id = new.thread_id;
    end if;
  elsif new.reply_id is not null then
    select count(*) into trusted
      from public.reports r join public.profiles p on p.id = r.reporter_id
     where r.reply_id = new.reply_id and p.created_at < now() - interval '1 day';
    if trusted >= 3 then
      update public.replies set is_hidden = true where id = new.reply_id;
    end if;
  end if;
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- 3. Index cho /forum?topic=...: lọc theo chủ đề, mới nhất trước.
-- ---------------------------------------------------------------------
create index if not exists threads_topic_idx on public.threads (topic, created_at desc);
