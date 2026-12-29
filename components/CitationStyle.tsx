"use client";
// Kiểu trích dẫn đang chọn, dùng chung cho cả trang kết quả, và các nút để đổi kiểu.
// Kiểu chọn lần trước nằm trong localStorage của trình duyệt (lib/paper-check/cite-styles.ts).
import { createContext, useContext, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { DEFAULT_STYLE, readStyle, saveStyle, STYLE_IDS, STYLES, type StyleId } from "@/lib/paper-check/cite-styles";

const StyleContext = createContext<{ style: StyleId; choose: (id: StyleId) => void }>({ style: DEFAULT_STYLE, choose: () => {} });

export const useCitationStyle = () => useContext(StyleContext);

const store = () => window.localStorage;

// Kết quả chỉ hiện sau khi bấm "Kiểm tra", tức là luôn ở trong trình duyệt, nên đọc localStorage ngay lúc đầu được
export function CitationStyleProvider({ children }: { children: React.ReactNode }) {
  const [style, setStyle] = useState<StyleId>(() => (typeof window === "undefined" ? DEFAULT_STYLE : readStyle(store)));
  const choose = (id: StyleId) => {
    setStyle(id);
    saveStyle(store, id);
  };
  return <StyleContext value={{ style, choose }}>{children}</StyleContext>;
}

export function StylePicker() {
  const t = useT();
  const { style, choose } = useCitationStyle();
  const label = t("Citation style", "Kiểu trích dẫn");
  return (
    <div className="rc-style">
      <span aria-hidden="true">{label}:</span>
      <div className="rc-buttons" role="group" aria-label={label}>
        {STYLE_IDS.map((id) => (
          <button key={id} type="button" className={`chip sm${id === style ? " on" : ""}`} aria-pressed={id === style} onClick={() => choose(id)}>
            {STYLES[id].name}
          </button>
        ))}
      </div>
    </div>
  );
}
