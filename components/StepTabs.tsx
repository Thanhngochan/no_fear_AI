"use client";
// Chia trang thành vài phần theo tình huống của người đọc. Phần nào cũng có sẵn trong HTML, chỉ ẩn khi không mở,
// nên chuyển qua lại không mất chữ đã gõ. Địa chỉ #id mở đúng phần đó; id con viết dạng "viet-abstract".
import { useEffect, useRef, useSyncExternalStore } from "react";

export type StepTab = { id: string; label: string; sub: string; children: React.ReactNode };

const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};

export function StepTabs({ tabs, start, name }: { tabs: StepTab[]; start: string; name: string }) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
  const active = tabs.find((t) => hash === t.id || hash.startsWith(`${t.id}-`))?.id ?? start;
  const nav = useRef<HTMLElement>(null);
  const clicked = useRef(false);

  // Mở từ link (#tap): phần đó vừa hết ẩn nên trình duyệt chưa tự cuộn tới được
  useEffect(() => {
    if (clicked.current) clicked.current = false;
    else if (tabs.some((t) => t.id === hash)) nav.current?.scrollIntoView();
    else if (hash) document.getElementById(hash)?.scrollIntoView();
    // tabs là hằng của trang, chỉ cuộn khi địa chỉ đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash]);

  return (
    <>
      <nav className="st-tabs" aria-label={name} ref={nav}>
        {tabs.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            aria-current={t.id === active ? "true" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              if (t.id === hash) return;
              clicked.current = true;
              window.history.replaceState(window.history.state, "", `#${t.id}`);
              window.dispatchEvent(new HashChangeEvent("hashchange"));
            }}
          >
            <strong>{t.label}</strong>
            <span>{t.sub}</span>
          </a>
        ))}
      </nav>
      {tabs.map((t) => (
        <section key={t.id} id={t.id} hidden={t.id !== active} aria-label={t.label}>
          {t.children}
        </section>
      ))}
    </>
  );
}
