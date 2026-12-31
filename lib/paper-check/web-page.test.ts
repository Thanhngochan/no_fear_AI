import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { parseReference } from "./references";
import { lookupReference } from "./reference-lookup";
import { fetchTitles, isPublicAddress, isPublicUrl, pageTitles, publicLookup, sameTitle, web, type Opened } from "./web-page";

const real = { fetch: globalThis.fetch, open: web.open };
afterEach(() => {
  globalThis.fetch = real.fetch;
  web.open = real.open;
});
const REF = "World Health Organization. (2025, August 29). Depressive disorder (depression). https://www.who.int/news-room/fact-sheets/detail/depression";
const page = (title: string): Opened => ({ status: 200, type: "text/html; charset=utf-8", body: async () => `<title>${title}</title>` });
function site(answer: (url: URL) => Opened, works: object[] = []) {
  const calls: string[] = [];
  globalThis.fetch = (async (input: unknown) => (String(input).includes("/works?") ? Response.json({ results: works }) : new Response(null, { status: 404 }))) as typeof fetch;
  web.open = async (url) => {
    calls.push(url.href);
    return answer(url);
  };
  return calls;
}
const look = (pages = true) => lookupReference(parseReference(REF), "en", Infinity, pages);

test("Link mở ra trang cùng tên: Found, kèm link", async () => {
  site(() => page("Depressive disorder (depression) - WHO"));
  const r = await look();
  assert.equal(r.status, "found");
  assert.equal(r.page, true);
  assert.equal(r.links?.length, 1);
});

test("Tên khác, 404, bị chặn, không phải HTML, lỗi mạng: không bao giờ là Found", async () => {
  const body = async () => "";
  for (const [answer, note] of [
    [() => page("Home"), /different title: “Home”/],
    [() => ({ status: 404, body }), /says the page does not exist/],
    [() => page("404"), /says the page does not exist/],
    [() => page("Page not found | Mayo Clinic"), /says the page does not exist/],
    [() => ({ status: 403, body }), /looks like a web page/],
    [() => ({ status: 200, type: "application/pdf", body }), /looks like a web page/],
    [() => { throw new Error("down"); }, /looks like a web page/],
  ] as [() => Opened, RegExp][]) {
    site(answer);
    const r = await look();
    assert.equal(r.status, "unsupported");
    assert.match(r.notes[0], note);
  }
});

test("Bản ghi gần giống ở nơi khác không che mất trang có thật", async () => {
  const chapter = {
    doi: "https://doi.org/10.1/x", display_name: "Depressive disorder (depression)", publication_year: 2011, type: "book-chapter",
    authorships: [{ author: { display_name: "World Health Organization" } }],
  };
  site(() => page("Home"), [chapter]);
  // Trang web không nhận một chương sách trùng tên làm nguồn của mình
  assert.equal((await look()).status, "unsupported");
  site(() => page("Depressive disorder (depression)"), [chapter]);
  const r = await look();
  assert.equal(r.status, "found");
  assert.equal(r.match, undefined);
});

test("Thanh bên Google Docs chưa bật: không mở link", async () => {
  const calls = site(() => page("Depressive disorder (depression)"));
  assert.equal((await look(false)).status, "unsupported");
  assert.deepEqual(calls, []);
});

test("Không mở địa chỉ nội bộ, kể cả khi bị chuyển hướng tới đó", async () => {
  for (const u of ["http://localhost/a", "http://127.0.0.1/a", "http://[::1]/a", "http://2130706433/a", "http://0x7f.1/", "https://me:pw@who.int/", "https://who.int:8443/", "http://wiki.internal/a", "http://wiki.internal./a", "ftp://who.int/"]) assert.equal(isPublicUrl(new URL(u)), false, u);
  assert.ok(isPublicUrl(new URL("https://www.abc.net.au/news/1")));
  for (const to of ["http://169.254.169.254/latest/meta-data", "http://localhost:3000/", "file:///etc/passwd"]) {
    const calls = site(() => ({ status: 302, location: to, body: async () => "" }));
    assert.equal(await fetchTitles(new URL("https://who.int/a")), undefined);
    assert.deepEqual(calls, ["https://who.int/a"]);
  }
  // Chuyển hướng vòng tròn thì dừng
  const loop = site(() => ({ status: 301, location: "/a", body: async () => "" }));
  assert.equal(await fetchTitles(new URL("https://who.int/a")), undefined);
  assert.equal(loop.length, 5);
});

test("Tên miền trỏ về IP nội bộ thì không kết nối", async () => {
  for (const ip of ["10.1.2.3", "127.0.0.1", "169.254.169.254", "172.31.0.1", "192.168.1.1", "100.64.0.1", "0.0.0.0", "::1", "::ffff:10.0.0.1", "fd00::1", "fe80::1", "64:ff9b::a00:1", "2002:a00:1::", "abc"]) assert.equal(isPublicAddress(ip), false, ip);
  for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700::1111"]) assert.ok(isPublicAddress(ip), ip);
  const err = await new Promise<Error | null>((resolve) => publicLookup("localhost", {}, (e) => resolve(e)));
  assert.match(String(err), /not a public address/);
});

test("Đọc và so tên trang", () => {
  assert.deepEqual(pageTitles(`<title>Tom &amp; Jerry&#8211;&nbsp;A</title><meta property="og:title" content="It's here"><h1 class="x"><b>Big</b> one</h1>`), ["Tom & Jerry– A", "It's here", "Big one"]);
  assert.ok(sameTitle("Depression", ["Depression | Mayo Clinic"]));
  assert.ok(sameTitle("Labour force, Australia", ["Labour Force, Australia, November 2025 | ABS", "Labour Force, Australia"]));
  assert.ok(sameTitle("COVID-19 - what we know so far", ["COVID-19 - what we know so far - BBC News"]));
  assert.ok(!sameTitle("Mental health", ["Oral health"]));
  assert.ok(!sameTitle("Students using AI to write essays in Sydney", ["Home | The Guardian"]));
});
