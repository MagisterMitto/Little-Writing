// Kids-friendly Web Audio API sound effects, LittleWord-style background music, & Speech Synthesis

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.musicEnabled = true;
    this.speed = 'slow'; // 'slow' | 'normal' | 'fast'
    this.ctx = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.voices = [];
    this.currentAudio = null;
    this.missingClips = new Set();
    this.currentAudio = null;

    if ('speechSynthesis' in window) {
      this._loadVoices();
      window.speechSynthesis.onvoiceschanged = () => this._loadVoices();
    }
  }

  _loadVoices() {
    try {
      this.voices = window.speechSynthesis.getVoices() || [];
    } catch {
      this.voices = [];
    this.currentAudio = null;
    this.missingClips = new Set();
    }
  }

  _pickKidsVoice(lang) {
    if (!this.voices.length) this._loadVoices();
    const prefix = lang.toLowerCase().slice(0, 2);

    // Exclude Apple Eloquence / novelty cartoon voices on iPadOS/macOS (Eddy, Flo, Reed, etc.)
    const excluded = [
      'eddy', 'flo', 'grandma', 'grandpa', 'reed', 'rocko', 'sandy', 'shelley',
      'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos',
      'good news', 'jester', 'junior', 'kathy', 'organ', 'ralph', 'superstar',
      'trinoids', 'whisper', 'wobble', 'zarvox', 'fred'
    ];
    const isClean = (v) => !excluded.some((bad) => v.name.toLowerCase().includes(bad));

    // For Chinese, strictly use Mandarin (zh-CN / zh-TW) and exclude Cantonese (zh-HK)
    const matching = (prefix === 'zh'
      ? this.voices.filter((v) => {
          const l = v.lang.toLowerCase();
          return l.startsWith('zh-cn') || l.startsWith('zh-tw') || l === 'zh';
        })
      : this.voices.filter((v) => v.lang.toLowerCase().startsWith(prefix))
    ).filter(isClean);

    if (!matching.length) return null;

    const preferredNames =
      prefix === 'zh'
        ? ['google 普通话', 'google 國語', 'google', 'xiaoyi', 'xiaoxiao', 'tingting', 'ting-ting', 'meijia', 'yu-shu', 'li-mu', 'natural']
        : ['google us english', 'google', 'ana', 'aria', 'jenny', 'natural', 'samantha', 'nicky', 'karen', 'siri'];

    for (const key of preferredNames) {
      const found = matching.find((v) => v.name.toLowerCase().includes(key));
      if (found) return found;
    }
    return matching[0];
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  _getSpeedRates(text, lang) {
    const isZhMulti = lang.toLowerCase().startsWith('zh') && text.length > 1;
    if (this.speed === 'slow') {
      return { mp3: isZhMulti ? 0.72 : 0.82, tts: isZhMulti ? 0.65 : 0.78 };
    }
    if (this.speed === 'fast') {
      return { mp3: isZhMulti ? 1.0 : 1.12, tts: isZhMulti ? 0.98 : 1.08 };
    }
    return { mp3: isZhMulti ? 0.85 : 0.96, tts: isZhMulti ? 0.80 : 0.94 };
  }

  // Call on first user gesture so iPad/Chrome allows Web Audio playback
  unlockAndStartMusic() {
    this._ensureCtx();
    if (this.musicEnabled && !this.musicTimer) {
      this.startMusic();
    }
  }

  startMusic() {
    if (this.musicTimer || !this.musicEnabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;

    // Warm, cozy C-major pentatonic marimba melody (C4–A4 octave, gentle on ears)
    const melody = [
      261.63, 329.63, 392.00, 329.63, // C4 E4 G4 E4
      440.00, 392.00, 329.63, 0,      // A4 G4 E4 rest
      293.66, 329.63, 392.00, 261.63, // D4 E4 G4 C4
      329.63, 293.66, 261.63, 0       // E4 D4 C4 rest
    ];

    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const freq = melody[this.musicStep % melody.length];
      this.musicStep += 1;
      if (!freq) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.038, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    }, 460);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this._ensureCtx();
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  playTap() {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [783.99, 880.0, 1046.5, 1174.66, 1318.51]; // G5 A5 C6 D6 E6
    const base = scale[Math.floor(Math.random() * scale.length)];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.055);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playStrokeDone() {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [783.99, 1046.5, 1318.51].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playCelebrate() {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playClear() {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  speak(text, lang = 'en-US', clipKey = null) {
    if (!this.enabled || !text) return;

    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {}
      this.currentAudio = null;
    }

    // Like LittleWord: play bundled MP3 clip first if present in audio/, else fall back to speechSynthesis
    if (clipKey && !this.missingClips.has(clipKey)) {
      const audio = new Audio(`./audio/${encodeURIComponent(clipKey)}.mp3`);
      audio.playbackRate = this._getSpeedRates(text, lang).mp3;
      this.currentAudio = audio;
      audio.addEventListener(
        'error',
        () => {
          this.missingClips.add(clipKey);
          this._speakTTS(text, lang);
        },
        { once: true }
      );
      audio.play().catch(() => {
        this._speakTTS(text, lang);
      });
      return;
    }

    this._speakTTS(text, lang);
  }

  _speakTTS(text, lang = 'en-US') {
    if (!this.enabled || !('speechSynthesis' in window) || !text) return;
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
      // On iOS/iPadOS, single uppercase letters (e.g. "A") are read as "capital A";
      // lowercasing single A-Z letters makes it speak just the letter name.
      const spoken = lang.toLowerCase().startsWith('en') && /^[A-Z]$/.test(text)
        ? text.toLowerCase()
        : text;
      const utter = new SpeechSynthesisUtterance(spoken);
      utter.lang = lang;
      const voice = this._pickKidsVoice(lang);
      if (voice) utter.voice = voice;

      utter.rate = this._getSpeedRates(text, lang).tts;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech errors on unsupported browsers
    }
  }
}

export const sound = new SoundEngine();
