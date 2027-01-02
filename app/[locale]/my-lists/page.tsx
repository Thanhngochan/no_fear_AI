// Danh mục người dùng đã lưu từ trang Kiểm tra trích dẫn. Chưa đăng nhập thì hiện form đăng nhập tại chỗ.
import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";
import { SavedLists } from "@/components/SavedLists";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { localePath, translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";
import type { SavedList } from "@/lib/saved-lists";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("My saved lists", "Danh mục đã lưu"), robots: { index: false } };
}

export default async function MyListsPage() {
  const locale = await getLocale();
  const t = translator(locale);
  const user = await getCurrentUser();
  let lists: SavedList[] | null = null;
  if (user) {
    // RLS chỉ trả về danh mục của chính người này
    const { data } = await (await createClient()).from("saved_lists").select("id, body, sources, created_at").order("created_at", { ascending: false });
    lists = data;
  }
  return (
    <div className="band">
      <article className="narrow">
        <h1>{t("My saved lists", "Danh mục đã lưu")}</h1>
        {!user ? (
          <>
            <p>{t("Sign in with the account you used to save them.", "Đăng nhập bằng tài khoản bạn đã dùng khi lưu.")}</p>
            {isSupabaseConfigured ? <LoginForm next={localePath(locale, "/my-lists")} /> : null}
          </>
        ) : lists ? (
          <SavedLists lists={lists} />
        ) : (
          <p className="err" role="alert">{t("Could not load your lists. Please try again in a moment.", "Chưa tải được danh mục. Bạn thử lại sau ít phút nhé.")}</p>
        )}
      </article>
    </div>
  );
}
