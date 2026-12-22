// Kids-friendly Web Audio API sound effects, LittleWord-style background music, & Speech Synthesis

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.musicEnabled = true;
    this.ctx = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.voices = [];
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
    }
  }

  _pickKidsVoice(lang) {
    if (!this.voices.length) this._loadVoices();
    const prefix = lang.toLowerCase().slice(0, 2);
    const matching = this.voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    if (!matching.length) return null;

    // Prefer genuine child/natural voices (e.g., Microsoft Ana on Windows/Edge, Natural/Online, Siri/Samantha on iPad)
    const preferredNames =
      prefix === 'zh'
        ? ['xiaoyi', 'xiaoxiao', 'natural', 'ting-ting', 'tingting', 'meijia', 'sin-ji', 'google']
        : ['ana', 'aria', 'jenny', 'natural', 'online', 'samantha', 'karen', 'nicky', 'google us english', 'siri'];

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

  speak(text, lang = 'en-US') {
    if (!this.enabled || !text) return;

    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {}
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }

    // Primary: Google Translate TTS (accurate Mandarin tones including 3rd tone 撇, and clear English)
    const tl = lang.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text)}`;
    const audio = new Audio();
    audio.referrerPolicy = 'no-referrer';
    audio.src = url;
    this.currentAudio = audio;

    let fellBack = false;
    const fallback = () => {
      if (fellBack) return;
      fellBack = true;
      this._speakFallback(text, lang);
    };

    audio.addEventListener('error', fallback, { once: true });
    audio.play().catch(fallback);
  }

  _speakFallback(text, lang = 'en-US') {
    if (!this.enabled || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      const voice = this._pickKidsVoice(lang);
      if (voice) utter.voice = voice;

      if (lang.toLowerCase().startsWith('en')) {
        utter.rate = 0.88;
        utter.pitch = 1.1;
      } else {
        utter.rate = 0.78;
        utter.pitch = 1.0;
      }
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech errors on unsupported browsers
    }
  }
}

export const sound = new SoundEngine();
