"use client";
// Nét riêng của No Fear AI: nhiều sợi chỉ rối (các nguồn chưa kiểm tra) gom lại thành một dấu tick cam (đã kiểm tra).
// "hero": sau khung trắng ở trang chủ. "strip": dải ngang ở đầu phần cuối trang, và dưới khung trắng trên điện thoại.
// Vẽ bằng canvas sau khi trang đã hiện nên không làm chậm lúc mở trang. Chỉ là trang trí: tắt JavaScript thì còn nền xanh đậm.
// Vẽ xong, lay nhẹ rồi đứng yên sau khoảng 5 giây để không tốn máy; rê chuột vào thì lay tiếp. Máy bật "giảm chuyển động" thì vẽ một hình đứng yên.
import { useEffect, useRef, useSyncExternalStore } from "react";

type Shape = {
  /** Số sợi; điểm đầu (a), đáy dấu tick (v), ngọn dấu tick (b); bán kính góc ở đáy */
  n: number; ax: number; ay: number; vx: number; vy: number; bx: number; by: number; r: number;
  /** Độ rối ở đầu, nửa bề rộng ở đáy, nửa bề rộng ở ngọn */
  wild: number; tight: number; fan: number;
};
type Point = { x: number; y: number; nx: number; ny: number };

const LEFT = 48; // số đoạn của nhánh trái, góc và nhánh phải
const TURN = 10;
const RIGHT = 30;
const GROW = 1.9; // giây, thời gian vẽ từ đầu tới ngọn dấu tick
const cubic = (a: number, b: number, c: number, d: number, t: number) => {
  const m = 1 - t;
  return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d;
};

/** Đường giữa của bó chỉ, kèm hướng vuông góc để toả các sợi sang hai bên */
function centre({ ax, ay, vx, vy, bx, by, r }: Shape): Point[] {
  const len = Math.hypot(bx - vx, by - vy);
  const [ux, uy] = [(bx - vx) / len, (by - vy) / len];
  const [lx, ly] = [-0.88, -0.475];
  const [px, py, qx, qy] = [vx + lx * r, vy + ly * r, vx + ux * r, vy + uy * r];
  const w = vx - ax;
  const at: [number, number][] = [];
  for (let i = 0; i < LEFT; i++) {
    const t = i / LEFT;
    at.push([cubic(ax, ax + w * 0.42, px + lx * w * 0.2, px, t), cubic(ay, ay, py + ly * w * 0.2, py, t)]);
  }
  for (let i = 0; i < TURN; i++) {
    const t = i / TURN;
    const m = 1 - t;
    at.push([m * m * px + 2 * m * t * vx + t * t * qx, m * m * py + 2 * m * t * vy + t * t * qy]);
  }
  for (let i = 0; i <= RIGHT; i++) {
    const t = i / RIGHT;
    at.push([cubic(qx, qx + ux * len * 0.3, bx - ux * len * 0.36, bx, t), cubic(qy, qy + uy * len * 0.3, by - uy * len * 0.3, by, t)]);
  }
  return at.map(([x, y], i) => {
    const [a, b] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x, y, nx: -(b[1] - a[1]) / l, ny: (b[0] - a[0]) / l };
  });
}

function paint(ctx: CanvasRenderingContext2D, s: Shape, line: Point[], time: number, grown: number) {
  const last = line.length - 1;
  ctx.beginPath();
  for (let i = 0; i < s.n; i++) {
    const u = (i / (s.n - 1)) * 2 - 1;
    const a = i * 2.399;
    const end = Math.min(1, grown * 1.25 - (0.25 * ((i * 7) % s.n)) / s.n) * last;
    for (let j = 0; j <= end; j++) {
      const p = line[j];
      let off: number;
      if (j < LEFT) {
        const q = j / LEFT;
        const loose = Math.pow(1 - q, 1.35);
        const wave =
          Math.sin(a + q * (5 + (i % 5) * 1.3) + time * (0.25 + (i % 7) * 0.04)) * 0.6 +
          Math.sin(a * 1.7 + q * (9 + (i % 3) * 2) - time * 0.33) * 0.4;
        off = (u * 0.5 + wave * 0.8) * s.wild * loose + u * s.tight * (1 - loose);
      } else if (j < LEFT + TURN) {
        off = u * s.tight;
      } else {
        const q = (j - LEFT - TURN) / RIGHT;
        off = u * (s.tight + (s.fan - s.tight) * q * q) + Math.sin(a + q * 4 - time * 0.6) * s.fan * 0.16 * q * q;
      }
      if (j) ctx.lineTo(p.x + p.nx * off, p.y + p.ny * off);
      else ctx.moveTo(p.x + p.nx * off, p.y + p.ny * off);
    }
  }
  ctx.stroke();
}

function shapeFor(host: HTMLElement, w: number, h: number, kind: "hero" | "strip"): Shape {
  const box = kind === "hero" && w >= 1024 ? host.closest(".home-hero")?.querySelector(".hero-check") : null;
  if (box) {
    // Nhánh phải đi lên trong khoảng trống bên phải khung trắng, đáy nằm ngay dưới góc khung
    const top = host.getBoundingClientRect();
    const r = box.getBoundingClientRect();
    const vx = r.right - top.left + 50;
    const vy = Math.min(r.bottom - top.top, h - 96) + 66;
    return { n: 46, ax: -60, ay: vy * 0.5, vx, vy, bx: Math.max(vx + 190, Math.min(w + 40, vx + 270)), by: -40, r: 30, wild: 190, tight: 16, fan: 56 };
  }
  const size = Math.min(1, w / 900);
  const vx = Math.min(w - 74, w / 2 + 470);
  return { n: 26, ax: -30, ay: h * 0.42, vx, vy: h - 18, bx: vx + 52, by: 12, r: 11, wild: 34 + 20 * size, tight: 5.5, fan: 9 };
}

const never = () => () => {};

// HTML gốc chỉ có khung giữ chỗ, hình vẽ thêm sau khi chữ đã hiện để trang mở nhanh
export function Threads({ kind }: { kind: "hero" | "strip" }) {
  const shown = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return (
    <div className={`yarn yarn-${kind}`} aria-hidden="true">
      {shown && <Drawing kind={kind} />}
    </div>
  );
}

function Drawing({ kind }: { kind: "hero" | "strip" }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shape: Shape;
    let line: Point[] = [];
    let width = 0;
    let frame = 0;
    let age = 0;
    let time = 0;
    let energy = 1;
    let before = 0;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Chạy nhanh lúc đầu rồi chậm dần
      paint(ctx, shape, line, time, still ? 1 : 1 - Math.pow(1 - Math.min(1, age / GROW), 2.4));
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - before) / 1000);
      // Vẽ xong thì chỉ cần khoảng 30 hình mỗi giây
      if (age < GROW || dt > 0.03) {
        before = now;
        age += dt;
        time += dt * energy;
        if (age > GROW) energy *= Math.exp(-dt / 0.8);
        draw();
      }
      frame = energy > 0.02 ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (frame || still || !width) return;
      before = performance.now();
      frame = requestAnimationFrame(loop);
    };
    const stir = () => {
      energy = 1;
      if (age >= GROW) wake();
    };
    const fit = () => {
      const w = canvas.clientWidth;
      if (!w || w === width) return;
      width = w;
      // Giữ nguyên chiều cao: lúc có kết quả, khung trắng dài ra thì hình không bị kéo giãn
      canvas.style.height = "";
      const h = canvas.clientHeight;
      canvas.style.height = `${h}px`;
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      shape = shapeFor(canvas, w, h, kind);
      line = centre(shape);
      const { ax, vx, bx } = shape;
      const at = (x: number) => Math.min(1, Math.max(0, (x - ax) / (bx - ax)));
      const ink = ctx.createLinearGradient(ax, 0, bx, 0);
      const near = kind === "hero" && w >= 1024 ? 150 : 90;
      ink.addColorStop(0, "rgba(104,130,255,.25)");
      ink.addColorStop(at(ax + (vx - ax) * 0.4), "rgba(120,144,255,.62)");
      ink.addColorStop(at(vx - near), "rgba(160,176,255,.85)");
      ink.addColorStop(at(vx - near / 15), "rgba(255,150,80,.95)");
      ink.addColorStop(1, "rgba(255,122,26,.95)");
      ctx.strokeStyle = ink;
      ctx.lineWidth = kind === "hero" && w >= 1024 ? 1.15 : 1;
      ctx.lineJoin = "round";
      if (!frame) draw();
    };

    const size = new ResizeObserver(fit);
    size.observe(canvas);
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (e.isIntersecting && energy > 0.02) wake();
    });
    fit();
    seen.observe(canvas);
    const host = canvas.closest(".yarn")?.parentElement;
    host?.addEventListener("pointermove", stir);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      seen.disconnect();
      host?.removeEventListener("pointermove", stir);
    };
  }, [kind]);

  return <canvas ref={ref} />;
}
