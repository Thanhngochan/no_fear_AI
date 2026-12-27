// Giữ nhịp gọi API và giới hạn thời gian của cả danh sách. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { lookupBefore } from "./check-list";
import { pacer, TooBusy } from "./pace";
import { parseReference } from "./references";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("Không quá số lượt cùng lúc, và các lượt cùng loại cách nhau đủ lâu", async () => {
  const pace = pacer({ concurrent: 2, maxWait: 5000 });
  let running = 0;
  let peak = 0;
  const starts: number[] = [];
  await Promise.all(
    Array.from({ length: 6 }, () =>
      pace(40, async () => {
        starts.push(Date.now());
        peak = Math.max(peak, ++running);
        await wait(100);
        running--;
      }),
    ),
  );
  assert.equal(peak, 2);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= 39, `${starts[i] - starts[i - 1]} ms`);
});

test("Lượt lỗi không làm kẹt hàng chờ", async () => {
  const pace = pacer({ concurrent: 1, maxWait: 5000 });
  const bad = pace(1, async () => {
    throw new Error("x");
  });
  const good = pace(1, async () => "ok");
  await assert.rejects(bad, /x/);
  assert.equal(await good, "ok");
});

test("Chờ quá lâu thì bỏ, và lượt đã bỏ không được gọi nữa", async () => {
  const pace = pacer({ concurrent: 1, maxWait: 50 });
  let called = false;
  const slow = pace(1, () => wait(120));
  await assert.rejects(
    pace(1, async () => {
      called = true;
    }),
    TooBusy,
  );
  await slow;
  await wait(20);
  assert.equal(called, false);
});

test("Hết giờ thì trích dẫn chưa tra xong là Could not check, không mất cả danh sách", async () => {
  const ref = parseReference("LeCun, Y. (2015). Deep learning. Nature, 521, 436–444.");
  const found = { raw: ref.raw, status: "found" as const, notes: [] };
  assert.equal((await lookupBefore(Date.now() + 500, ref, async () => found)).status, "found");
  assert.equal((await lookupBefore(Date.now() + 30, ref, async () => (await wait(200), found))).status, "error");
  let called = false;
  const late = await lookupBefore(Date.now() - 1, ref, async () => ((called = true), found));
  assert.equal(late.status, "error");
  assert.equal(called, false);
});
