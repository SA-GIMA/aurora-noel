// 圣诞倒计时：12 月 25 日 0 点为准，当天显示「今天是圣诞节」
export function startCountdown(onTick) {
  function compute() {
    const now = new Date();
    const year = now.getFullYear();
    const xmas = new Date(year, 11, 25);
    const endOfXmas = new Date(year, 11, 25, 23, 59, 59);
    if (now >= xmas && now <= endOfXmas) {
      return { isToday: true };
    }
    const target = now > endOfXmas ? new Date(year + 1, 11, 25) : xmas;
    let diff = Math.max(0, target - now);
    const d = Math.floor(diff / 86400000);
    const h = Math.floor(diff / 3600000) % 24;
    const m = Math.floor(diff / 60000) % 60;
    const s = Math.floor(diff / 1000) % 60;
    return { isToday: false, d, h, m, s };
  }

  function tick() {
    onTick(compute());
  }
  tick();
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
}
