// Giữ số lượt gọi tới một dịch vụ trong giới hạn của họ: không quá `concurrent` lượt cùng lúc,
// và hai lượt cùng loại cách nhau ít nhất `gap` mili giây. Lượt đến sau xếp hàng chờ.
// Hàng chờ nằm trong bộ nhớ của server, nên nhiều người dùng chung một server cũng chung một hàng.
export type Pace = <T>(gap: number, run: () => Promise<T>) => Promise<T>;

export class TooBusy extends Error {}

type Waiting = { gap: number; start: () => void };

export function pacer({ concurrent, maxWait }: { concurrent: number; maxWait: number }): Pace {
  const queue: Waiting[] = [];
  const nextAt = new Map<number, number>(); // loại lượt gọi (theo gap) -> sớm nhất được gọi tiếp
  let active = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function pump() {
    clearTimeout(timer);
    timer = undefined;
    const now = Date.now();
    while (active < concurrent) {
      const at = queue.findIndex((w) => (nextAt.get(w.gap) ?? 0) <= now);
      if (at < 0) break;
      const [w] = queue.splice(at, 1);
      nextAt.set(w.gap, now + w.gap);
      active++;
      w.start();
    }
    if (queue.length && active < concurrent) {
      timer = setTimeout(pump, Math.max(1, Math.min(...queue.map((w) => nextAt.get(w.gap) ?? 0)) - now));
    }
  }

  return (gap, run) =>
    new Promise((resolve, reject) => {
      const waiting: Waiting = {
        gap,
        start: () => {
          clearTimeout(giveUp);
          void run()
            .then(resolve, reject)
            .finally(() => {
              active--;
              pump();
            });
        },
      };
      const giveUp = setTimeout(() => {
        const at = queue.indexOf(waiting);
        if (at >= 0) queue.splice(at, 1);
        reject(new TooBusy("waited too long"));
      }, maxWait);
      queue.push(waiting);
      pump();
    });
}
