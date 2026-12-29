"use client";
// Nút tải các nguồn đã kiểm tra thành file .bib để nhập vào Zotero. File được tạo ngay trong trình duyệt.
import { useT } from "@/components/LocaleProvider";
import { bibtexFile } from "@/lib/paper-check/cite-bibtex";
import type { RefResult } from "@/lib/paper-check/reference-lookup";

const FILE_NAME = "references.bib";

function save(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/x-bibtex;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = FILE_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000); // đợi trình duyệt tải xong
}

export function BibButton({ results }: { results: RefResult[] }) {
  const t = useT();
  const { text, count } = bibtexFile(results);
  if (!count) return null;
  return (
    <button type="button" className="chip sm" onClick={() => save(text)}>
      {t("Download for Zotero (.bib)", "Tải file cho Zotero (.bib)")}
    </button>
  );
}

export function ZoteroExport({ results }: { results: RefResult[] }) {
  const t = useT();
  const { count, check, leftOut } = bibtexFile(results);
  if (!count) return null;
  return (
    <section className="box cite-all">
      <h3>{t("Use Zotero?", "Bạn dùng Zotero?")}</h3>
      <p className="pc-detail">
        {t(
          `Save ${count === 1 ? "the 1 reference" : `the ${count} references`} from the APA list as a file, then in Zotero choose File → Import.`,
          `Tải ${count} nguồn trong danh mục APA thành một file, rồi trong Zotero chọn File → Import.`,
        )}
        {leftOut
          ? t(
              ` ${leftOut} ${leftOut === 1 ? "reference is" : "references are"} left out, for the reasons given above.`,
              ` Đã bỏ ra ${leftOut} nguồn, lý do ghi ở phần trên.`,
            )
          : null}
      </p>
      {check ? (
        <p className="pc-detail">
          {t(
            `${check} in the file ${check === 1 ? "is" : "are"} marked “Check this” here. Zotero will not show that mark, so compare ${check === 1 ? "it" : "them"} with the original paper first.`,
            `${check} nguồn trong file đang được đánh dấu “Cần xem lại” ở đây. Zotero sẽ không hiện dấu này, nên bạn đối chiếu với bài gốc trước.`,
          )}
        </p>
      ) : null}
      <BibButton results={results} />
    </section>
  );
}
