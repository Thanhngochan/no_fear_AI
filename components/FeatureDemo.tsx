"use client";
// Hình minh hoạ nhỏ ở đầu ba ô tính năng trên trang chủ: cho thấy công cụ làm gì thay vì chỉ kể.
// Nguồn trong hình lấy từ bài mẫu (lib/paper-check/share-list.ts): bài của LeCun và Vaswani có thật, bài của Harrington do No Fear AI tự đặt ra.
// HTML gốc chỉ có khung trống đúng kích thước, hình được thêm sau khi trang đã hiện: để sẵn trong HTML làm điện thoại yếu hiện trang chậm hơn khoảng 35 ms.
// Không có chuyển động thì hình đứng ở kết quả cuối. Chuyển động: .demo-* trong public/motion.css.
import { useSyncExternalStore } from "react";
import { useT } from "@/components/LocaleProvider";

const never = () => () => {};

export function FeatureDemo({ kind }: { kind: "find" | "match" | "export" }) {
  const t = useT();
  const shown = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  if (!shown) return <div className="demo" aria-hidden="true" />;
  if (kind === "find")
    return (
      <div className="demo demo-find" aria-hidden="true">
        <p>
          <span>
            Deep learning <small>LeCun et al. (2015)</small>
          </span>
          <b className="yes">✓ {t("Found", "Tìm thấy")}</b>
        </p>
        <p>
          <span>
            Attention is all you need <small>Vaswani et al. (2017)</small>
          </span>
          <b className="yes">✓ {t("Found", "Tìm thấy")}</b>
        </p>
        <p>
          <span>
            Midnight prompting <small>Harrington &amp; Okafor (2022)</small>
          </span>
          <b className="no">{t("Not found", "Không tìm thấy")}</b>
        </p>
      </div>
    );
  if (kind === "match")
    return (
      <div className="demo demo-match" aria-hidden="true">
        <div>
          <small>{t("In your essay", "Trong bài")}</small>
          <span>(Vaswani, 2017)</span>
          <span>(LeCun, 2015)</span>
          <span className="miss">{t("(Tran, 2021)", "(Trần, 2021)")}</span>
        </div>
        <svg viewBox="0 0 60 120" preserveAspectRatio="none">
          <path pathLength={1} d="M0 40C30 40 30 72 60 72" />
          <path pathLength={1} d="M0 72C30 72 30 40 60 40" />
          <path className="miss" d="M0 104H60" />
        </svg>
        <div>
          <small>{t("In your list", "Trong danh mục")}</small>
          <span>LeCun</span>
          <span>Vaswani</span>
          <span className="miss">?</span>
        </div>
      </div>
    );
  return (
    <div className="demo demo-export" aria-hidden="true">
      <div>
        <span>APA 7th</span>
        <span>MLA 9</span>
        <span>Harvard</span>
      </div>
      <p>
        LeCun, Y., Bengio, Y., &amp; Hinton, G. (2015). Deep learning. <i>Nature</i>, <i>521</i>(7553), 436–444.
      </p>
      <p>
        LeCun, Yann, et al. “Deep Learning.” <i>Nature</i>, vol. 521, no. 7553, 2015, pp. 436–44.
      </p>
      <p>
        LeCun, Y., Bengio, Y. and Hinton, G. (2015) ‘Deep learning’, <i>Nature</i>, 521(7553), pp. 436–444.
      </p>
    </div>
  );
}
