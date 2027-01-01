// Đọc file .docx (thực ra là file zip) ngay trong trình duyệt, không cần thư viện ngoài.
// Chỉ đọc những phần được hỏi tới; phần nào giải nén ra quá lớn thì dừng lại.
const MAX_PART = 80 * 1024 * 1024;

export class DocxError extends Error {
  constructor(readonly reason: "not-docx" | "too-big" | "old-browser") {
    super(reason);
  }
}

/** Trả về nội dung chữ của các phần trong names; phần không có thì bỏ qua. */
export async function readZip(data: Uint8Array<ArrayBuffer>, names: string[]): Promise<Map<string, string>> {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  // Bảng mục lục của zip nằm ở cuối file, trước phần ghi chú dài tối đa 65535 byte
  let end = data.length - 22;
  const stop = Math.max(0, end - 65535);
  while (end >= stop && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < stop || end < 0) throw new DocxError("not-docx");

  const out = new Map<string, string>();
  try {
    let at = view.getUint32(end + 16, true);
    for (let left = view.getUint16(end + 10, true); left > 0; left--) {
      if (view.getUint32(at, true) !== 0x02014b50) throw new DocxError("not-docx");
      const method = view.getUint16(at + 10, true);
      const size = view.getUint32(at + 20, true);
      const nameLength = view.getUint16(at + 28, true);
      const name = new TextDecoder().decode(data.subarray(at + 46, at + 46 + nameLength));
      const local = view.getUint32(at + 42, true);
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
      if (!names.includes(name)) continue;
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const packed = data.subarray(start, start + size);
      if (method !== 0 && method !== 8) throw new DocxError("not-docx");
      out.set(name, new TextDecoder().decode(method === 8 ? await inflate(packed) : packed));
    }
  } catch (e) {
    throw e instanceof DocxError ? e : new DocxError("not-docx");
  }
  return out;
}

async function inflate(packed: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  let stream: ReadableStream<Uint8Array>;
  try {
    stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  } catch {
    throw new DocxError("old-browser");
  }
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_PART) {
      await reader.cancel();
      throw new DocxError("too-big");
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return all;
}
