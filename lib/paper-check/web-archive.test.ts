import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { parseReference } from "./references";
import { lookupReference } from "./reference-lookup";
import { pageTitles, publicUrl, sameTitle } from "./web-archive";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
const REF = "World Health Organization. (2025, August 29). Depressive disorder (depression). https://www.who.int/news-room/fact-sheets/detail/depression";
function archive(answer: () => Response | Promise<Response>) {
  const calls: string[] = [];
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    calls.push(url);
    return url.startsWith("https://web.archive.org/") ? answer() : Response.json({ results: [] });
  }) as typeof fetch;
  return calls;
}
const html = (title: string) => () => new Response(`<html><head><title>${title}</title></head></html>`, { headers: { "content-type": "text/html" } });
const look = (raw = REF, web = true) => lookupReference(parseReference(raw), "en", Infinity, web);

test("Có bản sao cùng tên: Found, giữ link tới trang và bản sao", async () => {
  const calls = archive(html("Depressive disorder (depression) - WHO"));
  const r = await look();
  assert.equal(r.status, "found");
  assert.equal(r.page, true);
  assert.equal(r.links?.length, 2);
  assert.ok(calls.includes("https://web.archive.org/web/2id_/https://www.who.int/news-room/fact-sheets/detail/depression"));
});

test("Tên khác, không có bản sao, kho lỗi, hoặc không phải HTML: không bao giờ là Found", async () => {
  archive(html("Page not found"));
  let r = await look();
  assert.equal(r.status, "unsupported");
  assert.match(r.notes[0], /title is different: “Page not found”/);
  archive(() => new Response(null, { status: 404 }));
  r = await look();
  assert.equal(r.status, "unsupported");
  assert.match(r.notes[0], /has no copy/);
  archive(() => new Response("%PDF", { headers: { "content-type": "application/pdf" } }));
  assert.match((await look()).notes[0], /could not be read/);
  archive(() => Promise.reject(new Error("down")));
  r = await look();
  assert.equal(r.status, "unsupported");
  assert.match(r.notes[0], /looks like a web page/);
});

test("Bản ghi gần giống ở nơi khác không che mất trang có thật", async () => {
  const chapter = {
    doi: "https://doi.org/10.1/x", display_name: "Depressive disorder (depression)", publication_year: 2011, type: "book-chapter",
    authorships: [{ author: { display_name: "World Health Organization" } }],
  };
  const reply = (title: string) => {
    globalThis.fetch = (async (input: unknown) => {
      const url = String(input);
      if (url.startsWith("https://web.archive.org/")) return html(title)();
      return url.includes("/works?") ? Response.json({ results: [chapter] }) : new Response(null, { status: 404 });
    }) as typeof fetch;
  };
  reply("Page not found");
  assert.equal((await look()).status, "check");
  reply("Depressive disorder (depression)");
  const r = await look();
  assert.equal(r.status, "found");
  assert.equal(r.match, undefined);
});

test("Thanh bên Google Docs chưa bật: không gọi Internet Archive", async () => {
  const calls = archive(html("Depressive disorder (depression)"));
  assert.equal((await look(REF, false)).status, "unsupported");
  assert.ok(!calls.some((c) => c.includes("archive.org")));
});

test("Địa chỉ nội bộ, có mật khẩu hoặc cổng lạ không được gửi đi", () => {
  for (const u of ["http://localhost/a", "http://127.0.0.1/a", "http://[::1]/a", "http://2130706433/a", "https://me:pw@example.com/", "https://example.com:8443/", "http://wiki.internal/a", "không có link"]) assert.equal(publicUrl(u), null, u);
  assert.equal(publicUrl("Xem https://www.abc.net.au/news/2024-01-02/x/1#top."), "https://www.abc.net.au/news/2024-01-02/x/1");
});

test("Đọc và so tên trang", () => {
  assert.deepEqual(pageTitles(`<title>Tom &amp; Jerry&#8211;&nbsp;A</title><meta property="og:title" content="It's here"><h1 class="x"><b>Big</b> one</h1>`), ["Tom & Jerry– A", "It's here", "Big one"]);
  assert.ok(sameTitle("Depression", ["Depression | Mayo Clinic"]));
  assert.ok(sameTitle("Labour force, Australia", ["Labour Force, Australia, November 2025 | ABS", "Labour Force, Australia"]));
  assert.ok(sameTitle("COVID-19 - what we know so far", ["COVID-19 - what we know so far - BBC News"]));
  assert.ok(!sameTitle("Mental health", ["Oral health"]));
  assert.ok(!sameTitle("Students using AI to write essays in Sydney", ["Home | The Guardian"]));
});
