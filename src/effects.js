// 氛围特效层：前景飘雪 / 点击星屑爆开 / 圣诞礼花 / 铃铛音效
// 全部为 DOM/canvas 层实现，不依赖 3D 场景引擎。

function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

// ============================================================
// 前景飘雪：大颗柔焦雪花从屏幕前飘过，制造纵深
// ============================================================
export function startForegroundSnow(canvas) {
  const COUNT = 46;
  const flakes = [];
  let { ctx, w, h } = fitCanvas(canvas);

  function spawn(initial) {
    return {
      x: Math.random() * w,
      y: initial ? Math.random() * h : -30,
      r: 2.5 + Math.random() * 5.5,
      vy: 14 + Math.random() * 30,           // px/s
      drift: 8 + Math.random() * 26,
      phase: Math.random() * Math.PI * 2,
      blur: Math.random() < 0.4,             // 近景虚化片
      alpha: 0.35 + Math.random() * 0.5,
    };
  }
  for (let i = 0; i < COUNT; i++) flakes.push(spawn(true));

  let last = performance.now();
  let raf;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.phase += dt * 1.4;
      f.y += f.vy * dt;
      f.x += Math.sin(f.phase) * f.drift * dt;
      if (f.y > h + 34) flakes[i] = spawn(false);
      if (f.x < -40) f.x = w + 38;
      if (f.x > w + 40) f.x = -38;
      ctx.beginPath();
      if (f.blur) {
        ctx.filter = 'blur(2.5px)';
      } else {
        ctx.filter = 'none';
      }
      ctx.fillStyle = `rgba(236, 244, 252, ${f.alpha})`;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = 'none';
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  const onResize = () => ({ ctx, w, h } = fitCanvas(canvas));
  window.addEventListener('resize', onResize);
  return () => cancelAnimationFrame(raf);
}

// ============================================================
// 点击星屑：点击画面爆一小簇金色星尘
// ============================================================
export function attachSparkleBurst(canvas, target) {
  const particles = [];
  let { ctx, w, h } = fitCanvas(canvas);
  window.addEventListener('resize', () => ({ ctx, w, h } = fitCanvas(canvas)));

  function burst(x, y) {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 150;
      particles.push({
        x, y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 40,
        life: 1,
        decay: 1.4 + Math.random() * 1.2,
        r: 1 + Math.random() * 2.6,
        hue: 38 + Math.random() * 18,          // 金色系
      });
    }
    if (particles.length > 420) particles.splice(0, particles.length - 420);
  }

  let raf;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (particles.length) {
      ctx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= p.decay * dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.vy += 220 * dt;                       // 轻微下坠
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - 1.6 * dt;
        const a = Math.max(0, p.life);
        ctx.fillStyle = `hsla(${p.hue}, 92%, ${64 + a * 16}%, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.5 + a * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.clearRect(0, 0, w, h);
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // 点击场景画布触发；长按（按住绽放）不触发 —— 用 click 且位移小
  let down = null;
  target.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  target.addEventListener('click', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const held = performance.now() - down.t;
    down = null;
    if (moved < 8 && held < 400) {
      const rect = canvas.getBoundingClientRect();
      burst(e.clientX - rect.left, e.clientY - rect.top);
    }
  });
}

// ============================================================
// 圣诞礼花：全屏彩带金屑喷发
// ============================================================
export function startConfetti(canvas) {
  const streams = [];
  let { ctx, w, h } = fitCanvas(canvas);
  window.addEventListener('resize', () => ({ ctx, w, h } = fitCanvas(canvas)));

  function volley() {
    // 从两侧下角向中上方喷两股
    const origins = [
      { x: w * 0.16, y: h * 0.86, dir: -0.9 },
      { x: w * 0.84, y: h * 0.86, dir: -Math.PI + 0.9 },
    ];
    for (const o of origins) {
      for (let i = 0; i < 46; i++) {
        const ang = o.dir + (Math.random() - 0.5) * 0.9;
        const speed = 380 + Math.random() * 420;
        streams.push({
          x: o.x, y: o.y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          w: 3 + Math.random() * 4,
          h: 6 + Math.random() * 8,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 8,
          life: 2.6 + Math.random() * 1.4,
          color: ['#ffd98a', '#ff5964', '#f7f3e6', '#7ee0b0', '#f2c14e'][Math.floor(Math.random() * 5)],
        });
      }
    }
  }

  let raf;
  let running = false;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (let i = streams.length - 1; i >= 0; i--) {
      const p = streams[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > h + 30) { streams.splice(i, 1); continue; }
      p.vy += 480 * dt;
      p.vx *= 1 - 0.9 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (running || streams.length) {
      raf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, w, h);
      raf = null;
    }
  }

  return {
    once() {
      volley();
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    loop() {
      running = true;
      this.once();
      this.timer = setInterval(() => this.once(), 3800);
    },
    stop() {
      running = false;
      clearInterval(this.timer);
    },
  };
}

// ============================================================
// 铃铛音效：WebAudio 合成，无音频资源依赖
// ============================================================
let bellCtx = null;
export function bellChime(times = 3) {
  try {
    bellCtx = bellCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = bellCtx.currentTime;
    for (let i = 0; i < times; i++) {
      const t = t0 + i * 0.42;
      // 铃铛 ≈ 基频 + 两个非谐泛音，指数衰减
      for (const [freq, gain] of [[1567, 0.16], [2637, 0.08], [3729, 0.05]]) {
        const osc = bellCtx.createOscillator();
        const g = bellCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.006);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(gain, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        osc.connect(g).connect(bellCtx.destination);
        osc.start(t);
        osc.stop(t + 1.2);
      }
    }
  } catch {
    // 音频不可用时静默
  }
}
