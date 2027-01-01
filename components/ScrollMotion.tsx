"use client";
// Chuyển động của trang chủ và Reference Check. Kiểu chuyển động nằm ở public/motion.css, chỉ tải sau khi trang đã hiện nên không làm chậm trang.
// Phần tử nào có data-anim thì hiện rõ dần một lần lúc cuộn tới. HTML gốc luôn hiện đủ nội dung: chỉ phần còn nằm dưới màn hình mới được làm mờ nhẹ,
// và chỉ khi motion.css đã tải xong. Tắt JavaScript hay bật "giảm chuyển động" thì trang vẫn đầy đủ, chỉ là đứng yên.
import { useEffect } from "react";

const MOTION_CSS = "/motion.css?v=3";

export function ScrollMotion() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = document.querySelectorAll<HTMLElement>("[data-anim]");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.anim = "in";
          io.unobserve(e.target);
        }
      },
    );
    const begin = () => {
      for (const el of items) {
        // Phần đang nhìn thấy thì không làm mờ rồi hiện lại, để trang không nháy
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.dataset.anim = "now";
          continue;
        }
        el.dataset.anim = "wait";
        io.observe(el);
      }
    };
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = MOTION_CSS;
    css.onload = begin;
    document.head.append(css);
    return () => {
      css.onload = null;
      css.remove();
      io.disconnect();
      for (const el of items) el.dataset.anim = "";
    };
  }, []);
  return null;
}
