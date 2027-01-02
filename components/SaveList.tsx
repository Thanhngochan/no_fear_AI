"use client";
// Nút "Lưu danh mục này" dưới kết quả kiểm tra. Chưa đăng nhập thì form đăng nhập mở ngay tại chỗ, kết quả vẫn còn nguyên.
// Chỉ lưu danh mục tài liệu tham khảo, và chỉ khi người dùng bấm. Bài viết không đi qua đây.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/SiteLink";
import { LoginForm } from "@/components/LoginForm";
import { useLocale } from "@/components/LocaleProvider";
import { isSupabaseConfigured } from "@/lib/env";
import { localePath, translator } from "@/lib/i18n";
import { dropList, HANDOFF_PATH, putList } from "@/lib/list-handoff";
import { countSources, MAX_SAVED_LENGTH, saveList, type SaveOutcome } from "@/lib/saved-lists";
import { createClient } from "@/lib/supabase/client";

export function SaveList({ list, before }: { list: string; before?: SaveOutcome }) {
  const locale = useLocale();
  const t = translator(locale);
  const router = useRouter();
  const [state, setState] = useState<SaveOutcome | "idle">(before ?? "idle");
  const [busy, setBusy] = useState(false);
  const left = useRef(false);
  if (!isSupabaseConfigured || list.length > MAX_SAVED_LENGTH) return null;

  async function save(justSignedIn = false) {
    setBusy(true);
    const db = createClient();
    const { data } = await db.auth.getSession();
    const outcome = data.session ? await saveList(db, list, countSources(list)) : "signed-out";
    if (left.current) dropList(window.localStorage);
    setBusy(false);
    setState(outcome);
    // Nút trên thanh đầu trang đổi thành "Đăng xuất"; kết quả trên trang vẫn giữ
    if (justSignedIn) router.refresh();
  }

  if (state === "saved") {
    return (
      <section className="box save-list" role="status">
        <p>
          <strong>✓ {t("Saved to your account.", "Đã lưu vào tài khoản của bạn.")}</strong>{" "}
          <Link href="/my-lists">{t("See my saved lists", "Xem danh mục đã lưu")} →</Link>
        </p>
        <p className="meta">{t("Sign in with the same account on any device to open it again.", "Đăng nhập cùng tài khoản trên máy nào cũng mở lại được.")}</p>
      </section>
    );
  }

  return (
    <section className="box save-list">
      <div className="save-row">
        <div>
          <h2 className="cm-title">{t("Keep this list for later", "Giữ danh mục này để dùng tiếp")}</h2>
          <p>{t("Open it again on your laptop, or check it once more before you hand in.", "Mở lại trên máy tính, hoặc kiểm tra thêm lần nữa trước khi nộp.")}</p>
        </div>
        {state === "signed-out" ? null : (
          <button type="button" className="btn" disabled={busy} onClick={() => void save()}>
            {busy ? t("Saving…", "Đang lưu…") : t("Save this list", "Lưu danh mục này")}
          </button>
        )}
      </div>
      {state === "signed-out" ? (
        <>
          <p>
            <strong>{t("Sign in to save it. Your results stay on this page.", "Đăng nhập để lưu. Kết quả vẫn còn trên trang này.")}</strong>
          </p>
          <LoginForm
            next={localePath(locale, HANDOFF_PATH)}
            onDone={() => void save(true)}
            onLeave={() => {
              left.current = putList(window.localStorage, { text: list, todo: "save" });
            }}
          />
        </>
      ) : null}
      {state === "full" ? (
        <p className="err" role="status">
          {t("You have 50 saved lists, which is the limit. Delete one first:", "Bạn đã lưu đủ 50 danh mục. Bạn xoá bớt một cái trước nhé:")}{" "}
          <Link href="/my-lists">{t("my saved lists", "danh mục đã lưu")}</Link>
        </p>
      ) : null}
      {state === "error" ? (
        <p className="err" role="status">{t("Could not save. Please try again in a moment.", "Chưa lưu được. Bạn thử lại sau ít phút nhé.")}</p>
      ) : null}
      <p className="meta">
        {t("Only the reference list is saved, never your essay. Only you can open it here, and you can delete it any time.", "Chỉ danh mục được lưu, không có bài viết. Trên web chỉ bạn mở được, và bạn xoá lúc nào cũng được.")}
      </p>
    </section>
  );
}
