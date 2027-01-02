"use client";
// Danh sách danh mục đã lưu: mở lại để kiểm tra, hoặc xoá.
import { useState } from "react";
import Link from "@/components/SiteLink";
import { useLocale } from "@/components/LocaleProvider";
import { localePath, translator } from "@/lib/i18n";
import { HANDOFF_PATH, putList } from "@/lib/list-handoff";
import { previewOf, type SavedList } from "@/lib/saved-lists";
import { createClient } from "@/lib/supabase/client";

export function SavedLists({ lists: loaded }: { lists: SavedList[] }) {
  const locale = useLocale();
  const t = translator(locale);
  const [lists, setLists] = useState(loaded);
  const [asking, setAsking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  function open(list: SavedList) {
    if (putList(window.localStorage, { text: list.body, todo: "open" })) window.location.assign(localePath(locale, HANDOFF_PATH));
    else setProblem(t("This browser blocks storage, so the list cannot be opened from here. Expand it and copy it instead.", "Trình duyệt này chặn lưu dữ liệu nên không mở từ đây được. Bạn bấm xem danh mục rồi chép giúp mình nhé."));
  }

  async function remove(id: number) {
    setBusy(true);
    setProblem("");
    const { data, error } = await createClient().from("saved_lists").delete().eq("id", id).select("id");
    setBusy(false);
    if (error || !data?.length) return setProblem(t("Could not delete it. Please reload and try again.", "Chưa xoá được. Bạn tải lại trang rồi thử lại nhé."));
    setAsking(null);
    setLists((old) => old.filter((l) => l.id !== id));
  }

  if (!lists.length) {
    return (
      <div className="box">
        <p>{t("Nothing saved yet. Check a reference list, then press “Save this list” under the results.", "Chưa có danh mục nào. Bạn kiểm tra một danh mục, rồi bấm “Lưu danh mục này” dưới kết quả.")}</p>
        <Link className="btn gd-link" href="/tools/reference-check">{t("Check my sources", "Kiểm tra nguồn của mình")}</Link>
      </div>
    );
  }
  return (
    <>
      {problem ? <p className="err" role="alert">{problem}</p> : null}
      <ul className="saved">
        {lists.map((l) => (
          <li key={l.id} className="box">
            <p>
              <strong>{t(`${l.sources} ${l.sources === 1 ? "source" : "sources"}`, `${l.sources} nguồn`)}</strong>{" "}
              <span className="meta">
                {t("saved", "lưu ngày")}{" "}
                <time dateTime={l.created_at} suppressHydrationWarning>
                  {new Date(l.created_at).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-AU", { day: "numeric", month: "long", year: "numeric" })}
                </time>
              </span>
            </p>
            <details>
              <summary>{previewOf(l.body)}</summary>
              <pre>{l.body}</pre>
            </details>
            <div className="row start">
              <button type="button" className="btn" onClick={() => open(l)}>
                {t("Open and check again", "Mở và kiểm tra lại")}
              </button>
              {asking === l.id ? (
                <>
                  <button type="button" className="chip danger" disabled={busy} onClick={() => void remove(l.id)}>
                    {t("Delete for good", "Xoá hẳn")}
                  </button>
                  <button type="button" className="chip" disabled={busy} onClick={() => setAsking(null)}>
                    {t("Keep it", "Giữ lại")}
                  </button>
                </>
              ) : (
                <button type="button" className="chip" onClick={() => setAsking(l.id)}>
                  {t("Delete", "Xoá")}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
