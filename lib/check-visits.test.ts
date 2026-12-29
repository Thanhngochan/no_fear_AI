import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMeParam, localDay, ME_KEY, recordCheckDay, VISITS_KEY } from "./check-visits";

function store(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

test("ngày khác nhau: 1, 2, 3+, 3+; cùng ngày thì không gửi lại", () => {
  const s = store();
  assert.equal(recordCheckDay(s, "2026-12-29"), "1");
  assert.equal(recordCheckDay(s, "2026-12-29"), null);
  assert.equal(recordCheckDay(s, "2026-12-30"), "2");
  assert.equal(recordCheckDay(s, "2027-01-10"), "3+");
  assert.equal(recordCheckDay(s, "2027-02-01"), "3+");
});

test("localStorage chỉ có số ngày và ngày gần nhất", () => {
  const s = store();
  recordCheckDay(s, "2026-12-29");
  recordCheckDay(s, "2026-12-30");
  assert.deepEqual([...s.m], [[VISITS_KEY, '{"days":2,"last":"2026-12-30"}']]);
});

test("dữ liệu hỏng thì tính lại từ lần 1", () => {
  for (const bad of ["", "x", "null", '{"days":"9"}', '{"days":-1,"last":"2026-12-01"}']) {
    assert.equal(recordCheckDay(store({ [VISITS_KEY]: bad }), "2026-12-29"), "1");
  }
});

test("?me=1 không đếm và xoá số cũ, ?me=0 đếm lại từ đầu", () => {
  const s = store({ [VISITS_KEY]: '{"days":4,"last":"2026-12-01"}' });
  assert.equal(applyMeParam(s, "?me=1"), "off");
  assert.deepEqual([...s.m.keys()], [ME_KEY]);
  assert.equal(recordCheckDay(s, "2026-12-29"), null);
  assert.equal(s.m.has(VISITS_KEY), false);
  assert.equal(applyMeParam(s, "?me=0"), "on");
  assert.equal(recordCheckDay(s, "2026-12-29"), "1");
  assert.equal(applyMeParam(s, "?example=1"), null);
});

test("trình duyệt chặn lưu thì không gửi gì", () => {
  const blocked = { getItem: () => null, setItem: () => { throw new Error("blocked"); }, removeItem: () => {} };
  assert.equal(recordCheckDay(blocked, "2026-12-29"), null);
  assert.equal(applyMeParam(blocked, "?me=1"), "blocked");
});

test("ngày lấy theo giờ trên máy", () => {
  assert.equal(localDay(new Date(2027, 0, 5, 0, 1)), "2027-01-05");
});
