"use client";
// Nút gửi link: điện thoại mở bảng chia sẻ của máy, máy tính thì sao chép link.
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";

export function ShareButton({
  url,
  title,
  text,
  label,
  note,
  onShared,
}: {
  url: string;
  title?: string;
  // Lời nhắn đi kèm link, ví dụ điểm câu đố
  text?: string;
  label: string;
  // Dòng nhỏ dưới nút, ví dụ báo rằng link chứa cả danh sách tài liệu
  note?: string;
  onShared?: () => void;
}) {
  const t = useT();
  const [shareMsg, setShareMsg] = useState("");
  // Trình duyệt không cho copy: hiện link trong ô chữ để người dùng tự copy
  const [showLink, setShowLink] = useState(false);
  const linkBox = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showLink) linkBox.current?.select();
  }, [showLink]);

  // Có link mới (ví dụ kiểm tra danh sách khác) thì ẩn ô link cũ
  useEffect(() => {
    setShowLink(false);
    setShareMsg("");
  }, [url]);

  async function copy(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text ? `${text} ${url}` : url);
      return true;
    } catch {
      return false;
    }
  }

  async function share() {
    let shared = false;
    // Điện thoại: mở bảng chia sẻ của máy. Máy tính (hoặc khi bảng chia sẻ lỗi): copy link.
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        shared = true;
      } catch (e) {
        // Người dùng tự đóng bảng chia sẻ: không làm gì thêm
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    if (!shared) {
      if (await copy()) {
        setShareMsg(text ? t("Copied. Paste it to a friend.", "Đã sao chép. Dán gửi bạn mình nha.") : t("Link copied.", "Đã sao chép link."));
        setShowLink(false);
        shared = true;
      } else {
        setShareMsg(t("Your browser blocked copying. Copy the link below:", "Trình duyệt không cho sao chép. Bạn sao chép link bên dưới nhé:"));
        setShowLink(true);
      }
    }
    if (shared) onShared?.();
  }

  return (
    <div className="pc-share">
      <button type="button" className="btn ghost" onClick={share}>
        {label}
      </button>
      {shareMsg ? (
        <span className="meta" role="status">
          {shareMsg}
        </span>
      ) : null}
      {showLink ? (
        <input
          ref={linkBox}
          className="input pc-share-link"
          type="text"
          readOnly
          value={url}
          aria-label={t("Link to share", "Link để chia sẻ")}
          onFocus={(e) => e.currentTarget.select()}
        />
      ) : null}
      {note ? <p className="meta pc-share-note">{note}</p> : null}
    </div>
  );
}
