// Lưu danh mục, chuyển danh mục giữa hai trang, và nhận ra trình duyệt trong app
import assert from "node:assert/strict";
import { test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isInAppBrowser } from "./in-app";
import { putList, takeList } from "./list-handoff";
import { previewOf, saveList } from "./saved-lists";

test("trình duyệt trong app", () => {
  const android = "Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36";
  const threads = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Barcelona 360.0.0.30.109";
  const bare = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83";
  for (const ua of [android, threads, bare]) assert.equal(isInAppBrowser(ua), true, ua);
  const safari = `${bare.replace("Mobile", "Version/18.1 Mobile")} Safari/604.1`;
  const chromeIos = `${bare.replace("Mobile", "CriOS/130.0 Mobile")} Safari/604.1`;
  const chrome = android.replace("; wv", "").replace("Version/4.0 ", "");
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
  for (const ua of [safari, chromeIos, chrome, mac]) assert.equal(isInAppBrowser(ua), false, ua);
});

test("danh mục chuyển trang: đọc một lần, hết hạn sau một giờ", () => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  putList(store, { text: "Smith (2020)", todo: "save" }, 1000);
  assert.deepEqual(takeList(store, 2000), { text: "Smith (2020)", todo: "save" });
  assert.equal(takeList(store, 2000), null);
  putList(store, { text: "Smith (2020)", todo: "open" }, 1000);
  assert.equal(takeList(store, 1000 + 60 * 60 * 1000), null);
  assert.equal(m.size, 0);
  store.setItem("nf-list", "{hỏng");
  assert.equal(takeList(store), null);
});

test("lưu danh mục: lỗi nào báo câu đó", async () => {
  const db = (error: object | null) => ({ from: () => ({ insert: async () => ({ error }) }) }) as unknown as SupabaseClient;
  assert.equal(await saveList(db(null), "x", 1), "saved");
  assert.equal(await saveList(db({ code: "23505", message: "duplicate" }), "x", 1), "saved");
  assert.equal(await saveList(db({ code: "P0001", message: "saved_lists_full" }), "x", 1), "full");
  assert.equal(await saveList(db({ code: "42501", message: "permission denied" }), "x", 1), "signed-out");
  assert.equal(await saveList(db({ code: "PGRST205", message: "no table" }), "x", 1), "error");
});

test("dòng xem trước", () => {
  assert.equal(previewOf("\n Smith, J. (2020). Title.\nLee"), "Smith, J. (2020). Title.");
  assert.ok(previewOf("chữ ".repeat(100)).length <= 141);
});
