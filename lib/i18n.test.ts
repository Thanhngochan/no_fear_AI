import assert from "node:assert/strict";
import { test } from "node:test";
import { localePath, shouldOpenVietnamese, splitLocale } from "./i18n";
import { loginHref, safeNextPath } from "./safe-redirect";

test("splitLocale separates the language from the page", () => {
  assert.deepEqual(splitLocale("/vi/about"), { locale: "vi", path: "/about" });
  assert.deepEqual(splitLocale("/vi"), { locale: "vi", path: "/" });
  assert.deepEqual(splitLocale("/en/about"), { locale: "en", path: "/about" });
  assert.deepEqual(splitLocale("/about"), { locale: "en", path: "/about" });
  assert.deepEqual(splitLocale("/vi//evil.example"), { locale: "vi", path: "/evil.example" });
  assert.deepEqual(splitLocale("/video"), { locale: "en", path: "/video" });
});

test("localePath: English links stay the same, Vietnamese links go under /vi", () => {
  assert.equal(localePath("en", "/about#why"), "/about#why");
  assert.equal(localePath("vi", "/"), "/vi");
  assert.equal(localePath("vi", "/?page=2"), "/vi?page=2");
  assert.equal(localePath("vi", "/about#why"), "/vi/about#why");
  assert.equal(localePath("vi", "/vi/about"), "/vi/about");
  assert.equal(localePath("vi", "#sources-h"), "#sources-h");
  assert.equal(localePath("vi", "https://example.com/a"), "https://example.com/a");
  assert.equal(localePath("vi", "//example.com"), "//example.com");
  assert.equal(localePath("vi", "/admin/posts"), "/admin/posts");
  assert.equal(localePath("vi", "/auth/signout"), "/auth/signout");
});

test("visitors with an IP address in Vietnam open the Vietnamese version, once", () => {
  const visit = { method: "GET", pathname: "/start", country: "VN", chosen: undefined, dest: "document" };
  assert.equal(shouldOpenVietnamese(visit), true);
  assert.equal(shouldOpenVietnamese({ ...visit, country: "AU" }), false);
  assert.equal(shouldOpenVietnamese({ ...visit, country: null }), false);
  assert.equal(shouldOpenVietnamese({ ...visit, chosen: "en" }), false, "their own choice wins");
  assert.equal(shouldOpenVietnamese({ ...visit, pathname: "/vi/start" }), false, "already there");
  assert.equal(shouldOpenVietnamese({ ...visit, pathname: "/admin" }), false);
  assert.equal(shouldOpenVietnamese({ ...visit, dest: null }), false, "crawlers and link previews");
  assert.equal(shouldOpenVietnamese({ ...visit, method: "POST" }), false, "forms");
});

test("sign-in keeps the language and never loops back to a sign-in page", () => {
  assert.equal(loginHref("/posts/a#comments-title"), "/login?next=%2Fposts%2Fa%23comments-title");
  assert.equal(loginHref("/vi/posts/a"), "/vi/login?next=%2Fvi%2Fposts%2Fa");
  assert.equal(loginHref("/vi"), "/vi/login?next=%2Fvi");
  assert.equal(loginHref("/"), "/login");
  assert.equal(safeNextPath("/vi/login?next=/vi"), "/vi");
  assert.equal(safeNextPath("/login"), "/");
  assert.equal(safeNextPath("//evil.example"), "/");
});
