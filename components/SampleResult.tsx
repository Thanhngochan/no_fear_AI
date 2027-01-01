// Khu "Kết quả trông như thế này" trên trang chủ: cho người mới thấy kết quả trước khi dùng, rồi chỉ họ nên bắt đầu từ công cụ nào.
// Bốn kết quả và các câu lý do là kết quả thật của công cụ với danh mục dưới đây (chạy ngày 1/1/2027); đổi lời trong lib/paper-check hoặc CheckResults thì sửa theo.
//   1. Wakefield (1998), DOI 10.1016/S0140-6736(97)11096-0
//   2. Harrington & Okafor (2022): do No Fear AI tự đặt ra
//   3. LeCun và cộng sự (2015), "Deep learning", cố ý ghi DOI của bài khác: 10.1038/nature14236
//   4. Vaswani và cộng sự (2017), arXiv:1706.03762
import { MenuIcon } from "@/components/MenuIcon";
import Link from "@/components/SiteLink";
import type { Locale, Translate } from "@/lib/i18n";

export function SampleResult({ locale, t }: { locale: Locale; t: Translate }) {
  const rows = [
    {
      tone: "red",
      status: t("Retracted", "Đã bị rút lại"),
      source: t("Wakefield et al. (1998)", "Wakefield và cộng sự (1998)"),
      title: "Ileal-lymphoid-nodular hyperplasia, non-specific colitis, and pervasive developmental disorder in children",
      why: t("This paper has a retraction notice (6 Feb 2010).", "Bài này có thông báo rút bài (6/2/2010)."),
      todo: t("Replace it with another source.", "Bạn thay bằng nguồn khác."),
    },
    {
      tone: "red",
      status: t("Not found", "Không tìm thấy"),
      source: "Harrington & Okafor (2022)",
      title: "Midnight prompting: Late-night chatbot use and essay originality in first-year accounting cohorts",
      why: t("No paper with this title was found in Crossref or OpenAlex.", "Không có bài nào mang tên này trong Crossref hay OpenAlex."),
      todo: t("It may be a book or a report. You also get steps to look it up yourself.", "Có thể đây là sách hoặc báo cáo. Kết quả có kèm cách tự tra."),
    },
    {
      tone: "caution",
      status: t("Check this", "Cần xem lại"),
      source: t("LeCun et al. (2015)", "LeCun và cộng sự (2015)"),
      title: "Deep learning",
      why: t("The DOI leads to a different paper:", "DOI dẫn tới một bài khác:"),
      todo: "“Human-level control through deep reinforcement learning”",
    },
    {
      tone: "good",
      status: t("Found", "Tìm thấy"),
      source: t("Vaswani et al. (2017)", "Vaswani và cộng sự (2017)"),
      title: "Attention is all you need",
      why: t("Title, author and year match.", "Tên bài, tác giả và năm đều khớp."),
      todo: "",
    },
  ];
  const start = [
    {
      href: "/tools/reference-check",
      have: t("You have an essay or a reference list", "Bạn có bài viết hoặc danh mục tài liệu"),
      tool: t("Reference Check", "Kiểm tra trích dẫn"),
    },
    {
      href: "/tools/paper-check",
      have: t("You want to look closely at one paper", "Bạn muốn xem kỹ một bài nghiên cứu"),
      tool: t("Paper Check", "Kiểm tra nghiên cứu"),
    },
    // Công cụ này chỉ có tiếng Việt, giống trong menu (app/[locale]/layout.tsx)
    ...(locale === "vi" ? [{ href: "/tools/thesis-check", have: "Bạn sắp bảo vệ luận văn", tool: "Bảo vệ luận văn" }] : []),
  ];
  return (
    <section className="sample" aria-labelledby="sample-h">
      <div className="sample-say">
        <h2 className="sub" id="sample-h">
          {t("What your results look like", "Kết quả trông như thế này")}
        </h2>
        <p>
          {t(
            "Each source gets a clear answer, the reason, and what to do next.",
            "Mỗi nguồn có câu trả lời rõ ràng, kèm lý do và việc nên làm tiếp.",
          )}
        </p>
        <Link className="btn" href="/tools/reference-check?example=1">
          {t("Try it with a sample essay", "Chạy thử với bài mẫu")}
        </Link>
      </div>
      <div className="sample-card" data-anim="">
        <p className="sample-sum">
          <span className="pc-icon" aria-hidden="true">✕</span>
          <strong>{t("3 things to fix", "3 chỗ cần sửa")}</strong>
          <span className="sample-ok">✓ {t("Found", "Tìm thấy")}: 1</span>
        </p>
        <ul>
          {rows.map((r) => (
            <li key={r.source} className={`sample-${r.tone}`}>
              <b>{r.status}</b>
              <p className="sample-src">
                {r.source}. <i>{r.title}</i>
              </p>
              <p>
                {r.why} {r.todo ? <span>{r.todo}</span> : null}
              </p>
            </li>
          ))}
        </ul>
        <p className="sample-note">
          {t("This is a sample list: we made up one source and put in one wrong DOI on purpose.", "Đây là danh mục mẫu: mình tự đặt ra một nguồn và cố ý ghi sai một DOI.")}
        </p>
      </div>
      <div className="sample-start">
        <h3>{t("Where do I start?", "Nên bắt đầu từ đâu?")}</h3>
        <ul>
          {start.map((s) => (
            <li key={s.href}>
              <Link href={s.href}>
                <MenuIcon href={s.href} />
                <span>
                  {s.have}
                  <strong>{s.tool} →</strong>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
