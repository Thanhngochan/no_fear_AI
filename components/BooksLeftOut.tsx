"use client";
// Sách tìm được trong Open Library chưa có trích dẫn để chép (lib/paper-check/open-library.ts), nên nhắc tự thêm vào danh mục.
import { useT } from "@/components/LocaleProvider";

export function BooksLeftOut({ count }: { count: number }) {
  const t = useT();
  if (!count) return null;
  return (
    <p className="pc-detail">
      <strong>
        {t(
          `${count} ${count === 1 ? "book" : "books"} left out: add ${count === 1 ? "it" : "them"} by hand.`,
          `Còn ${count} cuốn sách chưa có trong danh mục: bạn tự thêm vào nhé.`,
        )}
      </strong>
    </p>
  );
}
