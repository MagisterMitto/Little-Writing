// Kids-friendly Web Audio API sound effects, LittleWord-style background music,
// pre-recorded LittleWord clips (audio/clips.json), & iOS/Android-safe Speech Synthesis fallback.

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.musicEnabled = true;
    this.speed = 'fast'; // 'slow' | 'normal' | 'fast'
    this.ctx = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.ducked = false;
    this.voices = [];
    this.currentAudio = null;
    this.clips = { zh: {}, en: {} };
    this.sayToken = 0;

    // Load bundled LittleWord-style data-URI MP3 clips
    fetch('./audio/clips.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && (data.zh || data.en)) {
          this.clips = { zh: data.zh || {}, en: data.en || {} };
        }
      })
      .catch(() => {});

    if ('speechSynthesis' in window) {
      this._loadVoices();
      window.speechSynthesis.onvoiceschanged = () => this._loadVoices();
    }

    document.addEventListener('visibilitychange', () => {
      if (this.ctx) {
        if (document.hidden) this.ctx.suspend().catch(() => {});
        else if (this.musicEnabled) this.ctx.resume().catch(() => {});
      }
    });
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

    const excluded = [
      'eddy', 'flo', 'grandma', 'grandpa', 'reed', 'rocko', 'sandy', 'shelley',
      'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos',
      'good news', 'jester', 'junior', 'kathy', 'organ', 'ralph', 'superstar',
      'trinoids', 'whisper', 'wobble', 'zarvox', 'fred'
    ];
    const isClean = (v) => !excluded.some((bad) => v.name.toLowerCase().includes(bad));

    const matching = (prefix === 'zh'
      ? this.voices.filter((v) => {
          const l = v.lang.toLowerCase().replace('_', '-');
          return l.startsWith('zh-cn') || l.startsWith('zh-tw') || l === 'zh';
        })
      : this.voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(prefix))
    ).filter(isClean);

    if (!matching.length) return null;

    const preferredNames =
      prefix === 'zh'
        ? ['google 普通话', 'google 國語', 'hsiaoyu', 'hsiaochen', 'xiaoyi', 'xiaoxiao', 'tingting', 'ting-ting', 'meijia', 'mei-jia', 'yating', 'natural']
        : ['google us english', 'ana', 'aria', 'jenny', 'natural', 'samantha', 'nicky', 'karen', 'siri'];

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

    const melody = [
      261.63, 329.63, 392.00, 329.63,
      440.00, 392.00, 329.63, 0,
      293.66, 329.63, 392.00, 261.63,
      329.63, 293.66, 261.63, 0
    ];

    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const freq = melody[this.musicStep % melody.length];
      this.musicStep += 1;
      if (!freq) return;

      const vol = this.ducked ? 0.012 : 0.036;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.03);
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
    const scale = [783.99, 880.0, 1046.5, 1174.66, 1318.51];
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

  playWrong() {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 262].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  speak(text, lang = 'en-US') {
    if (!this.enabled || !text) return;
    const tok = ++this.sayToken;

    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {}
      this.currentAudio = null;
    }

    const l = lang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
    const clip = this.clips[l]?.[text] || this.clips[l]?.[text.toUpperCase()] || this.clips[l]?.[text.toLowerCase()];

    if (clip) {
      this.ducked = true;
      const a = new Audio(clip);
      const isGooglePie = l === 'zh' && text === '撇';
      const rate = this._getSpeedRates(text, lang).mp3 * (isGooglePie ? 1.12 : 1);
      // Match Google Translate 撇 pitch to HsiaoYuNeural (+12%) using LittleWords' preservesPitch=false trick
      a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = !isGooglePie;
      a.defaultPlaybackRate = a.playbackRate = rate;
      a.onended = a.onerror = () => {
        if (tok === this.sayToken) this.ducked = false;
      };
      this.currentAudio = a;
      a.play().catch(() => {
        if (tok === this.sayToken) this.ducked = false;
        this._speakTTS(text, lang, tok);
      });
      return;
    }

    this._speakTTS(text, lang, tok);
  }

  _speakTTS(text, lang = 'en-US', tok = this.sayToken) {
    if (!this.enabled || !('speechSynthesis' in window) || !text) return;
    try {
      const synth = window.speechSynthesis;
      // Avoid calling cancel() unless actively speaking (calling cancel() when idle silences Android Chrome)
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      if (synth.paused) {
        synth.resume();
      }

      const spoken = lang.toLowerCase().startsWith('en') && /^[A-Z]$/.test(text)
        ? text.toLowerCase()
        : text;
      const utter = new SpeechSynthesisUtterance(spoken);
      utter.lang = lang.toLowerCase().startsWith('zh') ? 'zh-TW' : 'en-US';
      const voice = this._pickKidsVoice(lang);
      if (voice) utter.voice = voice;

      utter.rate = this._getSpeedRates(text, lang).tts;
      utter.pitch = 1.0;

      this.ducked = true;
      utter.onend = utter.onerror = () => {
        if (tok === this.sayToken) this.ducked = false;
      };

      // Brief 40ms yield only if we just cancelled active speech on Android/iOS
      synth.speak(utter);
    } catch {
      this.ducked = false;
    }
  }
}

export const sound = new SoundEngine();
