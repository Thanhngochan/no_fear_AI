// Chạy google-docs-addon/Code.gs với một Google Docs giả, để biết nó lấy đúng danh sách nguồn. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const LECUN = "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444.";
const SMITH = "Smith, J. (2020). A study of something important. Journal X, 4(2), 1–9.";
const BERG = "van der Berg, J. (2019). Another study title here. Journal Y, 2(1), 3–8.";

type Block = { text: string; heading?: string; chip?: string; type?: string };
const h = (text: string, heading = "HEADING1"): Block => ({ text, heading });
const p = (text: string, chip?: string): Block => ({ text, chip });

function open(blocks: Block[], selected?: number[]) {
  const ElementType = { PARAGRAPH: "PARAGRAPH", LIST_ITEM: "LIST_ITEM", TABLE: "TABLE", TEXT: "TEXT", RICH_LINK: "RICH_LINK", BODY_SECTION: "BODY_SECTION" };
  const ParagraphHeading = Object.fromEntries(
    ["NORMAL", "TITLE", "SUBTITLE", 1, 2, 3, 4, 5, 6].map((n) => (typeof n === "number" ? [`HEADING${n}`, `HEADING${n}`] : [n, n])),
  );
  const shown: number[] = [];
  const body = {
    getType: () => ElementType.BODY_SECTION,
    getNumChildren: () => children.length,
    getChild: (i: number) => children[i],
    getChildIndex: (c: unknown) => children.indexOf(c as (typeof children)[number]),
  };
  const children = blocks.map((b) => {
    const parts = [
      { getType: () => ElementType.TEXT, asText: () => ({ getText: () => b.text }) },
      ...(b.chip ? [{ getType: () => ElementType.RICH_LINK, asRichLink: () => ({ getUrl: () => b.chip }) }] : []),
    ];
    const paragraph = {
      getType: () => b.type ?? ElementType.PARAGRAPH,
      getParent: () => body,
      getHeading: () => b.heading ?? "NORMAL",
      getNumChildren: () => parts.length,
      getChild: (i: number) => parts[i],
      asParagraph: () => paragraph,
      asListItem: () => paragraph,
    };
    return paragraph;
  });
  const tab = {
    getBody: () => body,
    newRange: () => ({
      addElement(e: unknown) {
        shown.push(body.getChildIndex(e));
        return this;
      },
      build: () => ({}),
    }),
  };
  const doc = {
    getActiveTab: () => ({ asDocumentTab: () => tab }),
    // Bôi đen chữ trong đoạn: Google trả về phần tử TEXT, có cha là đoạn văn
    getSelection: () =>
      selected ? { getRangeElements: () => selected.map((i) => ({ getElement: () => ({ getParent: () => children[i] }) })) } : null,
    setSelection: () => {},
  };
  const app: Record<string, any> = { DocumentApp: { ElementType, ParagraphHeading, getActiveDocument: () => doc } };
  runInNewContext(readFileSync(new URL("../../google-docs-addon/Code.gs", import.meta.url), "utf8"), app);
  const get = (mode: string) => JSON.parse(JSON.stringify(app.getReferences(mode))) as { found: boolean; items: { text: string; at: number }[] };
  return { get, texts: (mode = "list") => get(mode).items.map((i) => i.text), show: (at: number, text: string) => app.showReference(at, text) as boolean, shown };
}

test("Lấy các trích dẫn sau mục References, không lấy phần bài viết", () => {
  const doc = open([h("Essay", "TITLE"), p("Deep learning changed how computers see."), h("References"), p(""), p(LECUN), p(SMITH)]);
  assert.deepEqual(doc.get("list"), { found: true, items: [{ text: LECUN, at: 4 }, { text: SMITH, at: 5 }] });
});

test("Dừng ở mục lớn kế tiếp hoặc phụ lục, bỏ tiêu đề nhỏ trong danh sách", () => {
  const more = "This paragraph belongs to the appendix, not the list.";
  assert.deepEqual(open([h("References"), h("Journal articles", "HEADING2"), p(LECUN), h("Reflection"), p(more)]).texts(), [LECUN]);
  // Tiêu đề chỉ là chữ thường in đậm, không dùng kiểu Heading
  assert.deepEqual(open([p("REFERENCES:"), p(LECUN), p("Appendix A"), p(more)]).texts(), [LECUN]);
});

test("Nhận tiêu đề tiếng Việt, có số mục, và lấy mục References cuối cùng", () => {
  assert.deepEqual(open([p("Danh mục tài liệu tham khảo"), p(SMITH)]).texts(), [SMITH]);
  assert.deepEqual(open([h("References"), p("I explain below how I chose them."), h("7. References"), p(SMITH)]).texts(), [SMITH]);
  assert.equal(open([p("Essay without a list.")]).get("list").found, false);
});

test("Lấy cả link đã đổi thành smart chip", () => {
  assert.deepEqual(open([h("References"), p(LECUN, "https://doi.org/10.1038/nature14539")]).texts(), [`${LECUN} https://doi.org/10.1038/nature14539`]);
});

test("Xuống dòng bằng Shift+Enter: nối phần tiếp theo, tách trích dẫn mới", () => {
  const doc = open([h("References"), p(`${LECUN}\rhttps://doi.org/10.1038/nature14539\r${SMITH}\r${BERG}`)]);
  assert.deepEqual(doc.texts(), [`${LECUN} https://doi.org/10.1038/nature14539`, SMITH, BERG]);
});

test("Chỉ lấy đoạn đang bôi đen", () => {
  assert.deepEqual(open([h("References"), p(LECUN), p(SMITH)], [2]).texts("selection"), [SMITH]);
  assert.equal(open([h("References"), p(LECUN)]).get("selection").found, false);
});

test("Xem trong bài: tìm lại đúng đoạn dù bài đã thêm chữ, báo khi trích dẫn không còn", () => {
  const doc = open([h("References"), p("A new line was added here."), p(LECUN), p(SMITH)]);
  assert.equal(doc.show(1, LECUN), true);
  assert.deepEqual(doc.shown, [2]);
  assert.equal(doc.show(1, BERG), false);
});
