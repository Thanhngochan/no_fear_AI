"use client";
// Mục "No Fear làm được gì?" dưới 3 ô tính năng ở trang chủ. Lời do Lucy viết, cả hai ngôn ngữ: giữ nguyên văn.
// Chỉ ghi điều web đang làm được. Bỏ hoặc đổi một tính năng thì sửa luôn dòng tương ứng ở đây.
// Máy tính: hiện đủ 4 nhóm. Điện thoại: mỗi nhóm thu gọn, bấm tên nhóm mới mở (globals.css, .does).
import { useId, useState } from "react";
import Link from "@/components/SiteLink";
import { useT } from "@/components/LocaleProvider";

type GroupProps = { title: string; lines: string[]; href: string; tool: string };

export function WhatItDoes() {
  const t = useT();
  const referenceCheck = { href: "/tools/reference-check", tool: t("Reference Check", "Kiểm tra trích dẫn") };
  const paperCheck = { href: "/tools/paper-check", tool: t("Paper Check", "Kiểm tra nghiên cứu") };
  const groups: GroupProps[] = [
    {
      ...referenceCheck,
      title: t("Check your sources", "Kiểm tra nguồn"),
      lines: [
        t("Looks up each one in Crossref, OpenAlex and Open Library", "Tìm từng nguồn trong Crossref, OpenAlex và Open Library"),
        t(
          "Flags details that don't match: year, author, DOI (a paper's permanent ID)",
          "Báo chỗ không khớp: năm, tác giả, DOI (mã định danh của bài)",
        ),
        t("Flags retracted papers", "Báo bài đã bị rút lại"),
      ],
    },
    {
      ...referenceCheck,
      title: t("Check your essay", "Kiểm tra bài viết"),
      lines: [
        t("Finds citations with no source, and sources you never cite", "Trích dẫn nào thiếu nguồn, nguồn nào chưa được trích"),
        t(
          "Puts your sentence next to the source's summary so you can compare",
          "Đặt câu bạn viết cạnh tóm tắt của nguồn để bạn tự so",
        ),
      ],
    },
    {
      ...referenceCheck,
      title: t("Finish up", "Hoàn thiện"),
      lines: [
        t("Copy your list in APA 7th, MLA 9 or Harvard", "Chép danh sách APA 7th, MLA 9 hoặc Harvard"),
        t("Download a file for Zotero", "Tải file cho Zotero"),
      ],
    },
    {
      ...paperCheck,
      title: t("Look closely at one paper", "Xem kỹ một bài nghiên cứu"),
      lines: [
        t("Retracted? Peer reviewed? Which journal?", "Đã bị rút lại chưa, đã bình duyệt chưa, đăng ở tạp chí nào"),
      ],
    },
  ];
  return (
    <section className="does" aria-labelledby="does-h">
      <h2 className="sub" id="does-h">
        {t("What can No Fear do?", "No Fear làm được gì?")}
      </h2>
      {/* Ba nhóm đầu cùng dẫn tới một trang: nói trước để bạn đọc không tưởng là ba công cụ khác nhau */}
      <p className="does-one">
        {t(
          "The first three happen together in Reference Check: you paste once.",
          "Ba phần đầu làm chung một lượt trong Kiểm tra trích dẫn: bạn chỉ dán một lần.",
        )}
      </p>
      <div className="does-groups">
        {groups.map((g) => (
          <Group key={g.title} {...g} />
        ))}
      </div>
    </section>
  );
}

function Group({ title, lines, href, tool }: GroupProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="does-group">
      {/* CSS chỉ hiện một trong hai: chữ thường (máy tính) hoặc nút bấm (điện thoại) */}
      <h3>
        <span className="does-name">{title}</span>
        <button type="button" className="does-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {title}
        </button>
      </h3>
      <div className={`does-body${open ? " open" : ""}`} id={id}>
        <ul>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <Link href={href}>{tool} →</Link>
      </div>
    </div>
  );
}
