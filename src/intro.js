// 开场动画：2D 雪花飘落 + 极光底色（CSS 负责渐变漂移）
export function startIntroCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  let w, h, raf;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * DPR; canvas.height = h * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const FLAKES = 70;
  const flakes = Array.from({ length: FLAKES }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.6 + Math.random() * 2.2,
    vy: 0.15 + Math.random() * 0.45,
    vx: (Math.random() - 0.5) * 0.2,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 1.4,
  }));

  // 闪烁星点（小圆点 + 菱形，金色/白色，与原版一致）
  const STARS = 70;
  const stars = Array.from({ length: STARS }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.8 + Math.random() * 1.6,
    diamond: Math.random() < 0.3,
    phase: Math.random() * Math.PI * 2,
    warm: Math.random() < 0.4,
  }));

  let t = 0;
  function draw() {
    t += 0.016;
    ctx.clearRect(0, 0, w, h);
    // 星点
    for (const s of stars) {
      const tw = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6 + s.phase));
      const col = s.warm ? '233, 193, 142' : '200, 220, 230';
      ctx.fillStyle = `rgba(${col}, ${tw * 0.8})`;
      const px = s.x * w, py = s.y * h;
      if (s.diamond) {
        const r = s.r * 3.2 * tw;
        ctx.beginPath();
        ctx.moveTo(px, py - r);
        ctx.lineTo(px + r * 0.45, py);
        ctx.lineTo(px, py + r);
        ctx.lineTo(px - r * 0.45, py);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // 雪花
    for (const f of flakes) {
      f.y += (f.vy / h) * 60 * 0.016;
      f.x += (f.vx / w) * 60 * 0.016 + Math.sin(t * 0.8 + f.phase) * 0.0006;
      if (f.y > 1.05) { f.y = -0.05; f.x = Math.random(); }
      if (f.x > 1.05) f.x = -0.05;
      if (f.x < -0.05) f.x = 1.05;
      const px = f.x * w, py = f.y * h;
      const alpha = 0.25 + 0.45 * Math.sin(t * 1.2 + f.phase) * 0.5 + 0.3;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * f.spin + f.phase);
      ctx.strokeStyle = `rgba(240, 226, 200, ${alpha})`;
      ctx.lineWidth = 0.8;
      const r = f.r * 2.4;
      // 六瓣小雪花
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
        ctx.lineTo(Math.cos(a + 0.5) * r * 0.8, Math.sin(a + 0.5) * r * 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }
    raf = requestAnimationFrame(draw);
  }
  draw();

  return () => { cancelAnimationFrame(raf); };
}
