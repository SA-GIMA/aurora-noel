// 音乐管理：默认曲目切换 + 本地音乐上传（对齐原版行为）
const TRACKS = [
  { url: '/audio/christmas-by-ikson.mp3', title: 'Christmas by Ikson' },
  { url: '/audio/silent-night-music-box.mp3', title: 'Silent Night · Music Box' },
];

export class MusicManager {
  constructor() {
    this.audio = new Audio();
    this.audio.loop = true;
    this.audio.volume = 0.5;
    this.trackIndex = 0;
    this.title = TRACKS[0].title;
    this.audio.src = TRACKS[0].url;
    this.localUrl = null;     // 本地上传的音乐（超过 5MB 不参与，仅本机播放）
    this.fadeTimer = null;
    this.fadeDir = null;      // 当前淡入/淡出方向（'in' | 'out' | null）
    this.onState = () => {};
    this.analyser = null;     // 频谱分析：驱动场景灯光明暗呼吸
    this.audioCtx = null;
  }

  subscribe(fn) { this.onState = fn; this.onState(); }
  emit() { this.onState(this); }

  get playing() { return !this.audio.paused && !this.audio.ended; }
  get failed() { return this._failed || false; }

  // 接入 WebAudio 频谱分析（首次播放时惰性建立）
  #ensureAnalyser() {
    if (this.audioCtx) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const src = ctx.createMediaElementSource(this.audio);
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      an.smoothingTimeConstant = 0.82;
      src.connect(an);
      an.connect(ctx.destination);
      this.audioCtx = ctx;
      this.analyser = an;
    } catch {
      // 分析失败不影响播放本身
      this.analyser = null;
    }
  }

  // 当前音乐强度 0~1，供场景灯串随节奏呼吸
  level() {
    if (!this.analyser || !this.playing) return 0;
    const buf = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    return Math.min(1, Math.sqrt(sum / buf.length) / 95);
  }

  // 频谱数据（前端可视化用）：均分成 bins 个频段，返回 0~1 数组
  spectrum(bins = 16) {
    if (!this.analyser || !this.playing) return null;
    const buf = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(buf);
    const usable = Math.floor(buf.length * 0.72);   // 高频段基本空，砍掉
    const per = Math.floor(usable / bins);
    const out = new Array(bins);
    for (let i = 0; i < bins; i++) {
      let sum = 0;
      for (let j = 0; j < per; j++) sum += buf[i * per + j];
      out[i] = Math.min(1, (sum / per / 255) * (1.25 + i / bins)); // 高频稍作补偿
    }
    return out;
  }

  async toggle() {
    if (this.playing && this.fadeDir === 'out') {
      // 淡出还没结束就又点了播放：视为「取消暂停」，直接把音量拉回来
      this.#fadeTo(0.5, 2000);
    } else if (this.playing) {
      await this.pause();   // 淡出完成后才真正 pause，按钮状态立即切换
    } else {
      this.#ensureAnalyser();
      this.audioCtx?.resume?.();
      try {
        await this.audio.play();
        this._failed = false;
      } catch {
        // 当前曲目播放失败 → 换另一首再试一次
        this._failed = true;
        await this.next();
        try {
          await this.audio.play();
          this.#fadeTo(0.5, 2000);
        } catch { /* 两首都失败：保持停止 */ }
        this.emit();
        return;
      }
      this.#fadeTo(0.5, 2000);
    }
    this.emit();
  }

  pause() {
    this.#fadeTo(0, 2000).then(() => {
      if (!this.playing) return;
      this.audio.pause();
      this.emit();
    });
  }

  async next() {
    // 本地音乐存在时优先循环它
    const wasPlaying = this.playing;
    if (wasPlaying) await this.#fadeTo(0, 1200);   // 切歌平滑：先淡出
    if (this.localUrl) {
      if (this.audio.src !== this.localUrl) {
        this.audio.src = this.localUrl;
        this.title = '本地音乐';
      } else {
        this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
        this.audio.src = TRACKS[this.trackIndex].url;
        this.title = TRACKS[this.trackIndex].title;
      }
    } else {
      this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
      this.audio.src = TRACKS[this.trackIndex].url;
      this.title = TRACKS[this.trackIndex].title;
    }
    if (wasPlaying) {
      await this.audio.play().catch(() => {});
      this.#fadeTo(0.5, 2000);                     // 再淡入
    }
    this.emit();
  }

  setLocalFile(file) {
    if (file.size > 5 * 1024 * 1024) {
      return { ok: false, msg: '这个音乐超过 5MB，只能在本机播放，分享链接不会带上它。' };
    }
    if (this.localUrl) URL.revokeObjectURL(this.localUrl);
    this.localUrl = URL.createObjectURL(file);
    this.audio.src = this.localUrl;
    this.title = file.name.replace(/\.[^.]+$/, '');
    this.emit();
    return { ok: true, msg: `已切换到本地音乐：${this.title}` };
  }

  async #fadeTo(target, ms = 800) {
    clearInterval(this.fadeTimer);
    const step = (target - this.audio.volume) / (ms / 60);
    this.fadeDir = step < 0 ? 'out' : 'in';
    return new Promise((resolve) => {
      if (step === 0) { this.fadeDir = null; resolve(); return; }   // 音量已到位，避免计时器空转不结束
      this.fadeTimer = setInterval(() => {
        this.audio.volume = Math.min(1, Math.max(0, this.audio.volume + step));
        if ((step > 0 && this.audio.volume >= target) || (step < 0 && this.audio.volume <= target)) {
          this.audio.volume = target;
          clearInterval(this.fadeTimer);
          this.fadeDir = null;
          resolve();
        }
      }, 60);
    });
  }

  async fadeIn() {
    this.#ensureAnalyser();
    this.audioCtx?.resume?.();
    await this.audio.play().catch(() => {});
    this.#fadeTo(0.5, 2000);
  }
}
