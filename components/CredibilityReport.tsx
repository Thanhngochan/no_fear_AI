// Hiển thị báo cáo của Paper Check. Chỉ là component hiển thị, không gọi API.
import Link from "@/components/SiteLink";
import type { ReactNode } from "react";
import type { Level, Report } from "@/lib/paper-check/analyze";
import type { Translate } from "@/lib/i18n";
import { getT } from "@/lib/i18n-server";

const levelText = (t: Translate): Record<Level, string> => ({
  red: t("Red flag", "Cảnh báo đỏ"),
  caution: t("Caution", "Cần thận trọng"),
  good: t("Looks fine", "Ổn"),
  info: t("Good to know", "Nên biết"),
  unknown: t("Not checked", "Chưa kiểm tra"),
});

const OVERALL_ICON = { red: "✕", caution: "!", clear: "✓" } as const;

// Link lấy từ dữ liệu bên ngoài: chỉ cho phép http(s) hoặc đường dẫn nội bộ
function safeHref(href: string) {
  return /^https?:\/\//i.test(href) || href.startsWith("/") ? href : null;
}

// note: ghi chú ngắn về cách tra (ví dụ "mã arXiv này được tra bằng DOI ..."), hiện ngay dưới thông tin bài
export async function CredibilityReport({ report, note }: { report: Report; note?: ReactNode }) {
  const t = await getT();
  const { paper, overall } = report;
  return (
    <div className="pc-report">
      <section className="box pc-paper" aria-label={t("Paper", "Bài nghiên cứu")}>
        <p className="meta">
          <span className="tag t-research">{paper.type}</span>
          {paper.year ? <span>{paper.year}</span> : null}
        </p>
        <h2>{paper.title}</h2>
        {paper.authors ? <p className="by">{paper.authors}</p> : null}
        <p className="meta">
          {paper.venue ? <span>{paper.venue}</span> : null}
          <a href={paper.url} target="_blank" rel="noopener noreferrer">
            doi.org/{report.doi}
          </a>
        </p>
      </section>

      {note ? <p className="box pc-note">{note}</p> : null}

      {report.noticeFor ? (
        <p className="box pc-note">
          {t(
            "This DOI is itself a notice (such as a retraction or correction) about another paper.",
            "Chính DOI này là một thông báo (ví dụ rút bài hoặc đính chính) về một bài khác.",
          )}{" "}
          <Link href={`/tools/paper-check?q=${encodeURIComponent(report.noticeFor)}`}>{t("Check the original paper", "Kiểm tra bài gốc")}</Link>.
        </p>
      ) : null}

      <section className={`pc-overall lv-${overall.level}`} aria-live="polite">
        <span className="pc-icon" aria-hidden="true">
          {OVERALL_ICON[overall.level]}
        </span>
        <div>
          <h2>{overall.headline}</h2>
          <ul>
            {overall.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      {report.unavailable.length ? (
        <p className="err">
          {t(
            `Could not reach ${report.unavailable.join(" and ")} this time, so some checks are missing. Try again in a minute.`,
            `Lần này chưa kết nối được với ${report.unavailable.join(" và ")}, nên còn thiếu vài bước kiểm tra. Bạn thử lại sau một phút nhé.`,
          )}
        </p>
      ) : null}

      <div className="pc-signals">
        {report.signals.map((s) => (
          <section key={s.key} className={`pc-signal lv-${s.level}`}>
            <div className="pc-head">
              <h3>{s.label}</h3>
              <span className={`pc-badge lv-${s.level}`}>{levelText(t)[s.level]}</span>
            </div>
            <p className="pc-title">{s.title}</p>
            {s.details.map((d) => (
              <p key={d} className="pc-detail">
                {d}
              </p>
            ))}
            {s.links?.length ? (
              <p className="pc-links">
                {s.links.map((l) => {
                  const href = safeHref(l.href);
                  if (!href) return null;
                  return href.startsWith("/") ? (
                    <Link key={l.href} href={href}>
                      {l.text}
                    </Link>
                  ) : (
                    <a key={l.href} href={href} target="_blank" rel="noopener noreferrer">
                      {l.text}
                    </a>
                  );
                })}
              </p>
            ) : null}
            <p className="pc-src">{t("Source", "Nguồn")}: {s.source}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export async function Limits() {
  const t = await getT();
  return <section className="box guard pc-limits">{t(<LimitsEn />, <LimitsVi />)}</section>;
}

function LimitsEn() {
  return (
    <>
      <h2>What this tool can and can&apos;t tell you</h2>
      <ul>
        <li>
          It checks public records about a paper: retractions, peer-review status, the journal, citations and funding. It does{" "}
          <strong>not</strong> read the paper, so it cannot judge the methods, the statistics or whether the conclusion follows
          from the data.
        </li>
        <li>&quot;No red flags&quot; is not a stamp of truth. Good journals publish wrong results, and preprints can be right.</li>
        <li>Databases lag behind: a retraction from the last few weeks may not show yet.</li>
        <li>Conflicts of interest and &quot;predatory journal&quot; lists are not checked automatically.</li>
      </ul>
      <h3>Questions worth asking yourself</h3>
      <ul>
        <li>What kind of study is it? A randomised trial or a meta-analysis is stronger evidence than a single small study, a survey or an opinion piece.</li>
        <li>Who and how many were studied? Results from 20 mice or 30 students may not apply to everyone.</li>
        <li>Does the headline match the paper? News stories often say &quot;causes&quot; when the paper only found a link.</li>
        <li>Have other teams found the same thing? One study is a starting point, not the final word.</li>
      </ul>
    </>
  );
}

function LimitsVi() {
  return (
    <>
      <h2>Công cụ này cho bạn biết gì, và không cho biết gì</h2>
      <ul>
        <li>
          Công cụ kiểm tra dữ liệu công khai về bài: thông báo rút bài, tình trạng bình duyệt, tạp chí, trích dẫn và tài
          trợ. Nó <strong>không</strong> đọc bài, nên không đánh giá được phương pháp, số liệu thống kê hay việc kết luận
          có theo đúng dữ liệu không.
        </li>
        <li>&quot;Không thấy cảnh báo đỏ&quot; không phải là con dấu chứng nhận. Tạp chí tốt vẫn đăng kết quả sai, và preprint vẫn có thể đúng.</li>
        <li>Cơ sở dữ liệu cập nhật chậm: bài bị rút trong vài tuần gần đây có thể chưa hiện.</li>
        <li>Xung đột lợi ích và danh sách &quot;tạp chí săn mồi&quot; không được kiểm tra tự động.</li>
      </ul>
      <h3>Những câu bạn nên tự hỏi</h3>
      <ul>
        <li>Đây là loại nghiên cứu gì? Thử nghiệm ngẫu nhiên hay phân tích gộp là bằng chứng mạnh hơn một nghiên cứu nhỏ lẻ, một khảo sát hay một bài ý kiến.</li>
        <li>Nghiên cứu trên ai, bao nhiêu người? Kết quả từ 20 con chuột hay 30 sinh viên có thể không đúng cho mọi người.</li>
        <li>Tiêu đề báo có khớp với bài không? Tin tức hay viết &quot;gây ra&quot; trong khi bài chỉ tìm thấy mối liên hệ.</li>
        <li>Nhóm khác có tìm ra điều tương tự không? Một nghiên cứu là điểm bắt đầu, không phải lời kết luận.</li>
      </ul>
    </>
  );
}
