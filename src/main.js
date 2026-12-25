import { createWorld } from './world.js';
import { DEFAULT_SETTINGS } from './settings.js';
import { startIntroCanvas } from './intro.js';
import { startCountdown } from './countdown.js';
import { MusicManager } from './music.js';
import { photoStore } from './gallery.js';
import { loadLocalBlessing, saveLocalBlessing } from './greeting.js';
import { LETTER } from './letter.js';
import { startForegroundSnow, attachSparkleBurst, startConfetti, bellChime } from './effects.js';
import './style.css';

const $ = (id) => document.getElementById(id);

const toast = (() => {
  let timer;
  return (text) => {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('show'), 2200);
  };
})();

// ============================================================
// 祝福：本地保存 → 默认文案
// ============================================================
const local = loadLocalBlessing();
const blessing = { name: local.name, msg: local.msg };

// 调试：?xmas=1 可强制进入圣诞当天庆祝态（礼花+金色标题+铃铛）
const FORCE_XMAS = new URLSearchParams(location.search).has('xmas');
function isXmasDay(now = new Date()) {
  return FORCE_XMAS || (now.getMonth() === 11 && now.getDate() === 25);
}

// 默认问候语：随时间变化，圣诞节当天有专属文案
function timeWish() {
  if (isXmasDay()) return '圣诞快乐，愿所有美好如期而至。';
  const h = new Date().getHours();
  if (h >= 5 && h < 9) return '你好小李，这是我们认识的第365天';
  if (h >= 9 && h < 12) return '上午好，愿今天的温暖如约而至。';
  if (h >= 12 && h < 14) return '午后安好，把心事说给圣诞树听。';
  if (h >= 14 && h < 18) return '黄昏将至，极光会在暮色里亮起来。';
  return '夜深了，圣诞老人已经在路上。';
}

function renderBlessing() {
  const { name, msg } = blessing;
  const wish = msg || timeWish();
  const personal = !!name || !!msg;

  // Hero
  const heroWish = $('hero-wish');
  if (name) {
    heroWish.innerHTML = '';
    heroWish.className = 'hero-wish is-personal';
    const strong = document.createElement('strong');
    strong.textContent = `${name}，`;
    heroWish.append(strong, wish);
  } else if (msg) {
    heroWish.textContent = wish;
    heroWish.className = 'hero-wish is-personal';
  } else {
    heroWish.textContent = wish;
    heroWish.className = 'hero-wish';
  }
  $('btn-blessing').firstChild.textContent = personal ? '编辑祝福 ' : '定制祝福 ';
  document.title = name ? `给 ${name} 的圣诞祝福 · Aurora Noël` : 'Merry Christmas · Aurora Noël';

  // 开场层（若还在显示）
  $('intro-wish').textContent = name ? `${name}，${wish}` : wish;
}
renderBlessing();
// 每分钟检查一次：无自定义祝福时，问候语跟随时段/节日刷新
setInterval(() => {
  if (!blessing.name && !blessing.msg) renderBlessing();
}, 60000);

// ============================================================
// Hero 标题逐字浮现
// ============================================================
(function splitHeroLetters() {
  const h1 = document.querySelector('.hero h1');
  const nodes = [...h1.childNodes];
  let i = 0;
  h1.innerHTML = '';
  for (const node of nodes) {
    const isEm = node.nodeName === 'EM';
    const text = node.textContent;
    for (const ch of text) {
      if (ch === ' ') { h1.append(' '); continue; }
      const span = document.createElement('span');
      span.className = 'ltr';
      span.textContent = ch;
      if (isEm) { const em = document.createElement('em'); em.className = 'ltr'; em.style.setProperty('--i', i++); em.textContent = ch; h1.append(em); continue; }
      span.style.setProperty('--i', i++);
      h1.append(span);
    }
  }
})();

// ============================================================
// 开场动画与进入
// ============================================================
let entered = false;
const stopIntroSnow = startIntroCanvas($('intro-canvas'));

function enter(withMusic) {
  if (entered) return;
  entered = true;
  $('intro').classList.add('closing');
  document.querySelector('.app').classList.add('entered');   // 触发标题逐字浮现
  setTimeout(() => {
    $('intro').classList.add('gone');
    stopIntroSnow();
  }, 1400);
  if (withMusic) music.fadeIn().then(() => syncMusicUI());
}
$('intro-enter').addEventListener('click', () => enter(true));
$('intro-skip').addEventListener('click', (e) => { e.stopPropagation(); enter(false); });
$('intro').addEventListener('click', () => enter(true));

// ============================================================
// 音乐
// ============================================================
const music = new MusicManager();
function syncMusicUI() {
  const play = $('icon-play'), pause = $('icon-pause');
  play.classList.toggle('hidden', music.playing);
  pause.classList.toggle('hidden', !music.playing);
  $('btn-music').classList.toggle('is-on', music.playing);
  $('btn-music').setAttribute('aria-label', music.playing ? '暂停音乐' : '播放音乐');
  $('track-play').setAttribute('aria-label', music.playing ? '暂停音乐' : '播放音乐');
  $('track-play').innerHTML = music.playing
    ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
    : '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
  $('track-title').textContent = music.title;
}
$('btn-music').addEventListener('click', () => music.toggle().then(syncMusicUI));
$('track-play').addEventListener('click', () => music.toggle().then(syncMusicUI));
$('track-next').addEventListener('click', () => {
  music.next().then(() => {           // next 是异步的（先淡出再换曲），等它完成再刷新曲名
    syncMusicUI();
    if (entered && !music.playing) music.fadeIn().then(syncMusicUI);
  });
});
$('music-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const res = music.setLocalFile(file);
  $('music-notice').hidden = false;
  $('music-notice').textContent = res.msg;
  syncMusicUI();
  if (res.ok && entered) music.fadeIn().then(syncMusicUI);
  e.target.value = '';
});
syncMusicUI();

// ============================================================
// 氛围特效：前景飘雪 / 点击星屑 / 礼花（圣诞当天）
// ============================================================
startForegroundSnow($('fx-snow'));
attachSparkleBurst($('fx-burst'), $('stage'));
const confetti = startConfetti(document.getElementById('fx-confetti'));

// ============================================================
// 全屏
// ============================================================
$('dock-fullscreen').addEventListener('click', () => {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    document.documentElement.requestFullscreen?.().catch(() => toast('当前环境不支持全屏'));
  }
});

// ============================================================
// 场景：原版 createWorld 渲染引擎（自带背景着色器/树/礼盒/泛光）
// ============================================================
// 音频强度（每帧由音乐分析器更新，驱动灯串呼吸）
const audioLevel = { current: 0 };
setInterval(() => {
  const v = music.level();
  audioLevel.current += (v - audioLevel.current) * 0.55;
}, 90);

// 场景设置（先读出来，创建时传入）
const STORE_KEY = 'aurora-noel:settings';
const savedSettings = (() => {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
})();
// 迁移：旧默认彩球金色 → 新默认浅紫（用户没有手动改过彩球色时才生效）
if (savedSettings.bellColor === '#f2c14e') delete savedSettings.bellColor;
// 一次性迁移：倒计时默认值从「显示」改为「隐藏」，清掉旧版持久化的 true
// （只跑一次，之后用户手动开「显示」的选择不会被重置）
try {
  if (!localStorage.getItem('aurora-noel:cd-default-migrated')) {
    if (savedSettings.showCountdown === true) delete savedSettings.showCountdown;
    localStorage.setItem('aurora-noel:cd-default-migrated', '1');
  }
  // 一次性迁移：示例作品集默认值从「隐藏」改回「显示」，清掉旧版持久化的 false
  if (!localStorage.getItem('aurora-noel:sample-default-migrated')) {
    if (savedSettings.showSamplePhotos === false) delete savedSettings.showSamplePhotos;
    localStorage.setItem('aurora-noel:sample-default-migrated', '1');
  }
} catch { }
const settings = { ...DEFAULT_SETTINGS, ...savedSettings };

const world = createWorld($('stage'), {
  lite: false,
  config: settings,
  hand: { current: { present: false } },
  audio: audioLevel,
});

// 场景背景图：交给 world.js 的背景绘制函数（globalThis.__bgImage）
// 图片加载完成后轻推一下舞台尺寸，触发重采样重绘
{
  const bg = new Image();
  bg.src = 'scene-bg.jpg';   // 文档相对路径：dev 根路径与 Pages 子路径都成立
  bg.onload = () => {
    const st = $('stage');
    st.style.height = 'calc(100% + 1px)';
    requestAnimationFrame(() => { st.style.height = ''; });
  };
  globalThis.__bgImage = bg;
}

// 圣诞当天：金色标题；进场后礼花+铃铛庆祝
if (isXmasDay()) document.querySelector('.hero h1').classList.add('xmas-gold');

// 倒计时（翻牌动画 + 圣诞当天庆祝态）；是否显示由设置面板控制
function setDigit(id, value) {
  const el = $(id);
  if (el.textContent === value) return;
  el.textContent = value;
  el.classList.remove('flip');
  void el.offsetWidth;              // 重置动画
  el.classList.add('flip');
}
startCountdown(({ isToday, d, h, m, s }) => {
  if (isToday || FORCE_XMAS) {
    $('cd-label').textContent = '今天是圣诞节';
    $('countdown').querySelector('.countdown-digits').style.display = 'none';
    $('countdown').classList.add('xmas-day');
  } else {
    $('cd-label').textContent = '距离圣诞节';
    $('countdown').querySelector('.countdown-digits').style.display = '';
    setDigit('cd-d', String(d));
    setDigit('cd-h', String(h).padStart(2, '0'));
    setDigit('cd-m', String(m).padStart(2, '0'));
    setDigit('cd-s', String(s).padStart(2, '0'));
  }
});
let celebrated = false;
setInterval(() => {
  if (celebrated) return;
  if (isXmasDay() && entered) {
    celebrated = true;
    confetti.loop();
    bellChime(3);
  }
}, 2000);

// ============================================================
// 音乐可视化：品牌雪花随节奏旋转 + 面板频谱条
// ============================================================
const eqBars = [...document.querySelectorAll('#spectrum span')];
let beatAngle = 0;
(function visualLoop() {
  const level = music.playing ? music.level() : 0;
  beatAngle += level * 14;
  const icon = document.querySelector('.brand-icon');
  icon.style.setProperty('--beat', beatAngle.toFixed(1));
  icon.classList.toggle('is-beating', level > 0.06);

  const bins = music.spectrum(eqBars.length);
  if (bins) {
    $('spectrum').classList.remove('idle');
    eqBars.forEach((bar, i) => {
      bar.style.height = `${2 + bins[i] * 16}px`;
    });
  } else {
    $('spectrum').classList.add('idle');
    eqBars.forEach((bar) => { bar.style.height = '2px'; });
  }
  requestAnimationFrame(visualLoop);
})();

// ============================================================
// 面板：打开/关闭/定位
// ============================================================
const panel = $('panel');
const SECTION_TITLES = { settings: '圣诞布置', gallery: '回忆相册', blessing: '祝福定制', help: '操作指南' };
function openPanel(section) {
  panel.showModal();
  panel.dataset.section = section || '';
  $('panel-title').textContent = SECTION_TITLES[section] || '圣诞布置';
  if (section) {
    panel.querySelector(`[data-section="${section}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
$('dock-settings').addEventListener('click', () => openPanel('settings'));
$('dock-gallery').addEventListener('click', () => openPanel('gallery'));
$('btn-blessing').addEventListener('click', () => openPanel('blessing'));
$('btn-help').addEventListener('click', () => openPanel('help'));
$('panel-close').addEventListener('click', () => panel.close());
panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });

// ============================================================
// 场景设置（对接 world.config）
// ============================================================
function bindRange(id, outId, key) {
  const el = $(id), out = $(outId);
  el.value = settings[key];
  out.textContent = el.value;
  el.addEventListener('input', () => {
    settings[key] = Number(el.value);
    out.textContent = el.value;
    // 原版引擎要求每次传入完整配置对象（内部按整体做 diff），传单字段会导致礼物/彩球丢失
    world.config(settings);
    persist();
  });
}
function bindColor(id, key) {
  const el = $(id);
  el.value = settings[key];
  el.addEventListener('input', () => {
    settings[key] = el.value;
    world.config(settings);
    persist();
  });
}
function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch { }
}
bindRange('set-particles', 'out-particles', 'particles');
bindRange('set-boxes', 'out-boxes', 'boxes');
bindRange('set-bells', 'out-bells', 'bells');
bindColor('set-primary', 'primary');
bindColor('set-accent', 'accent');
bindColor('set-box1', 'box1');
bindColor('set-box2', 'box2');
bindColor('set-bell', 'bellColor');

// 展示模式
$('seg-mode').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-mode]');
  if (!btn) return;
  for (const b of $('seg-mode').children) b.setAttribute('aria-pressed', String(b === btn));
  world.setMode(btn.dataset.mode);
});
// 自动旋转
function syncSpin() {
  for (const b of $('seg-spin').children) b.setAttribute('aria-pressed', String(Number(b.dataset.spin) === Number(settings.spin !== false)));
}
$('seg-spin').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-spin]');
  if (!btn) return;
  settings.spin = Number(btn.dataset.spin) === 1;
  world.setSpin(settings.spin);
  persist();
  syncSpin();
});
syncSpin();

// 倒计时开关
function syncCountdown() {
  const show = settings.showCountdown === true;   // 默认隐藏，显式开启才显示
  $('countdown').style.display = show ? '' : 'none';
  for (const b of $('seg-countdown').children) b.setAttribute('aria-pressed', String(Number(b.dataset.cd) === Number(show)));
}
$('seg-countdown').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-cd]');
  if (!btn) return;
  settings.showCountdown = Number(btn.dataset.cd) === 1;
  persist();
  syncCountdown();
});
syncCountdown();

// 示例作品集开关（回忆相册面板）
function syncSample() {
  const show = settings.showSamplePhotos === true;
  for (const b of $('seg-sample').children) b.setAttribute('aria-pressed', String(Number(b.dataset.sample) === Number(show)));
}
$('seg-sample').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-sample]');
  if (!btn) return;
  settings.showSamplePhotos = Number(btn.dataset.sample) === 1;
  persist();
  syncSample();
  refreshGallery().catch((err) => console.warn('[gallery]', err));
  toast(settings.showSamplePhotos ? '示例作品集已挂到树旁 ✦' : '示例作品集已隐藏');
});
syncSample();

// ============================================================
// 信封与信纸（默认内容在 src/letter.js，可在设置面板「信件内容」里覆盖）
// ============================================================
{
  const LETTER_STORE_KEY = 'aurora-noel:letter';
  function storedLetter() {
    try { return JSON.parse(localStorage.getItem(LETTER_STORE_KEY)) || null; } catch { return null; }
  }
  const letterNow = () => storedLetter() || LETTER;
  function applyLetter(l) {
    $('letter-title').textContent = l.title;
    $('letter-date').textContent = l.date;
    $('letter-body').textContent = l.body;
    $('letter-sign').textContent = l.sign;
  }
  applyLetter(letterNow());

  const modal = $('letter-modal');

  function openLetter() {
    setTimeout(() => {
      modal.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('show')));
    }, 420);   // 等封盖掀开的动画走到一半
  }
  function closeLetter() {
    modal.classList.remove('show');
    setTimeout(() => {
      modal.hidden = true;
    }, 360);
  }
  globalThis.__onEnvelopeTap = openLetter;   // 3D 信封点击回调（world.js 补丁触发）

  $('letter-close').addEventListener('click', closeLetter);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeLetter(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeLetter(); });

  // 信件编辑器（设置面板「信件内容」）
  function fillLetterEditor(l) {
    $('lf-title').value = l.title;
    $('lf-date').value = l.date;
    $('lf-body').value = l.body;
    $('lf-sign').value = l.sign;
  }
  fillLetterEditor(letterNow());
  $('letter-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const l = {
      title: $('lf-title').value.trim() || LETTER.title,
      date: $('lf-date').value.trim(),
      body: $('lf-body').value,
      sign: $('lf-sign').value,
    };
    try { localStorage.setItem(LETTER_STORE_KEY, JSON.stringify(l)); } catch { }
    applyLetter(l);
    toast('信件已保存 ✉');
  });
  $('letter-reset').addEventListener('click', () => {
    try { localStorage.removeItem(LETTER_STORE_KEY); } catch { }
    fillLetterEditor(LETTER);
    applyLetter(LETTER);
    toast('已恢复默认信件');
  });
}

// ============================================================
// 回忆相册（对接 world.photos.update）
// ============================================================
const photoUrls = new Map();   // id → objectURL（释放用）
// 内置示例照片：随页面自带，默认隐藏，设置面板「示例作品集」打开后才挂树旁；
// 显示期间删除只记录在当前浏览器（localStorage）
const DEFAULT_PHOTOS = [1, 2, 3, 4, 5].map((n) => ({ id: `def-${n}`, src: `photos/photo-${n}.jpg` }));
const REMOVED_DEFAULTS_KEY = 'aurora-noel:removed-defaults';
// 3D 信封：作为一枚特殊"照片"注入相框系统（world.js 里 __env 走专属落位与点击回调）
const ENVELOPE_ITEM = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 640;
  const g = c.getContext('2d');
  // 信纸底
  const bg = g.createLinearGradient(0, 0, 640, 640);
  bg.addColorStop(0, '#f8efda');
  bg.addColorStop(1, '#ecd7ae');
  g.fillStyle = bg;
  g.fillRect(0, 0, 640, 640);
  // 信封主体
  g.fillStyle = '#e7cf9f';
  g.strokeStyle = '#b99b62';
  g.lineWidth = 5;
  g.beginPath();
  if (g.roundRect) g.roundRect(88, 190, 464, 300, 18); else g.rect(88, 190, 464, 300);
  g.fill();
  g.stroke();
  // 封盖折线
  g.beginPath();
  g.moveTo(96, 210);
  g.lineTo(320, 400);
  g.lineTo(544, 210);
  g.stroke();
  // 火漆印
  const seal = g.createRadialGradient(320, 396, 6, 320, 396, 46);
  seal.addColorStop(0, '#ff8a8f');
  seal.addColorStop(.6, '#d63a4a');
  seal.addColorStop(1, '#a32537');
  g.fillStyle = seal;
  g.beginPath();
  g.arc(320, 396, 44, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#7c1224';
  g.font = '600 40px "Ma Shan Zheng","Kaiti SC","STKaiti",serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('✦', 320, 398);
  // 提示字
  g.fillStyle = '#8a6f42';
  g.font = '500 44px "Ma Shan Zheng","Kaiti SC","STKaiti",serif';
  g.fillText('点 开 看 信', 320, 556);
  return c.toDataURL('image/png');
})();
const envelopeItem = { id: '__env', url: ENVELOPE_ITEM };
function removedDefaults() {
  try { return new Set(JSON.parse(localStorage.getItem(REMOVED_DEFAULTS_KEY)) || []); }
  catch { return new Set(); }
}
async function refreshGallery() {
  const photos = await photoStore.all();
  const userItems = photos.map((p) => {
    if (!photoUrls.has(p.id)) photoUrls.set(p.id, URL.createObjectURL(p.blob));
    return { id: p.id, url: photoUrls.get(p.id), builtin: false };
  });
  const removed = removedDefaults();
  const defItems = settings.showSamplePhotos === true
    ? DEFAULT_PHOTOS.filter((d) => !removed.has(d.id)).map((d) => ({ id: d.id, url: d.src, builtin: true }))
    : [];
  const ordered = [...defItems, ...userItems, envelopeItem];   // 示例照片在前，用户上传追加，信封常驻
  world.photos(ordered);   // createWorld 返回的 photos 本身就是 update 函数
  syncGalleryGrid([...defItems, ...userItems]);
}
function syncGalleryGrid(items) {
  const grid = $('gallery-grid');
  grid.innerHTML = '';
  $('gallery-empty').hidden = items.length > 0;
  for (const it of items) {
    const tile = document.createElement('div');
    tile.className = 'gallery-tile';
    const img = document.createElement('img');
    img.src = it.url;
    const rm = document.createElement('button');
    rm.className = 'remove-photo';
    rm.textContent = '✕';
    rm.setAttribute('aria-label', '删除');
    rm.addEventListener('click', async () => {
      if (it.builtin) {
        // 默认照片：不删文件，只记住「这个浏览器里移除了它」
        const removed = removedDefaults();
        removed.add(it.id);
        try { localStorage.setItem(REMOVED_DEFAULTS_KEY, JSON.stringify([...removed])); } catch { }
        toast('已移除这张默认照片');
      } else {
        await photoStore.remove(it.id);
        const url = photoUrls.get(it.id);
        if (url) { URL.revokeObjectURL(url); photoUrls.delete(it.id); }
      }
      refreshGallery();
    });
    tile.append(img, rm);
    grid.append(tile);
  }
}
$('photo-file').addEventListener('change', async (e) => {
  const files = [...(e.target.files || [])].slice(0, 12);
  for (const f of files) {
    if (!/image\/(jpeg|png|webp)/.test(f.type)) {
      toast('请选择 JPG、PNG 或 WEBP 格式的照片');
      continue;
    }
    await photoStore.add(f);
  }
  refreshGallery();
  e.target.value = '';
  toast('照片已添加到树旁 ✦');
});
$('photo-clear').addEventListener('click', async () => {
  // 只清用户上传的照片；内置默认照片不受影响（可在网格里逐张移除）
  await photoStore.clear();
  for (const url of photoUrls.values()) URL.revokeObjectURL(url);
  photoUrls.clear();
  refreshGallery();
  toast('已清空上传的照片（默认照片保留）');
});
refreshGallery().catch((err) => console.warn('[gallery]', err));

// ============================================================
// 祝福与分享
// ============================================================
$('bf-name').value = local.name;
$('bf-msg').value = local.msg;
function syncBlessingPreview() {
  const n = $('bf-name').value.trim();
  const m = $('bf-msg').value.trim();
  $('bf-preview').textContent = n || m ? `预览：${n ? `${n}，` : ''}${m || timeWish()}` : '';
}
$('bf-name').addEventListener('input', syncBlessingPreview);
$('bf-msg').addEventListener('input', syncBlessingPreview);
syncBlessingPreview();

$('blessing-form').addEventListener('submit', (e) => {
  e.preventDefault();
  blessing.name = $('bf-name').value.trim();
  blessing.msg = $('bf-msg').value.trim();
  saveLocalBlessing(blessing.name, blessing.msg);
  renderBlessing();
  toast('祝福已保存 ✦');
});
