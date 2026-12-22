// Run once on your PC: node download-audio.js
// Synthesizes any missing clips in ./audio/clips.json using Microsoft Edge neural voices
// (same zh-TW-HsiaoYuNeural & en-US-AnaNeural voices as Little Words).
// Requires: npm install msedge-tts (or uses little-words-project/node_modules if present).
import fs from 'fs';
import path from 'path';
import https from 'https';
import { createRequire } from 'module';
import { CATEGORIES } from './js/data.js';

const require = createRequire(import.meta.url);
let MsEdgeTTS, OUTPUT_FORMAT;
try {
  ({ MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts'));
} catch {
  ({ MsEdgeTTS, OUTPUT_FORMAT } = require('./little-words-project/node_modules/msedge-tts'));
}

const OUT_PATH = path.resolve('./audio/clips.json');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

const clips = fs.existsSync(OUT_PATH)
  ? JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'))
  : { zh: {}, en: {} };

const VOICE = {
  zh: { voice: 'zh-TW-HsiaoYuNeural', pitch: '+12%', rate: '-8%', end: '。' },
  en: { voice: 'en-US-AnaNeural', pitch: '+6%', rate: '-10%', end: '.' }
};

// Polyphone overrides: use Google Translate zh-TW TTS for "撇" so 3rd tone (piě) is accurate
const GOOGLE_TTS_OVERRIDES = {
  '撇': 'zh-TW'
};

for (const k of Object.keys(GOOGLE_TTS_OVERRIDES)) {
  delete clips.zh[k];
}

function downloadGoogleTts(text, tl) {
  return new Promise((resolve, reject) => {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(text)}`;
    https
      .get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        const chunks = [];
        res.on('data', (d) => chunks.push(d));
        res.on('end', () => resolve('data:audio/mpeg;base64,' + Buffer.concat(chunks).toString('base64')));
      })
      .on('error', reject);
  });
}

const todo = { zh: new Set(), en: new Set() };
for (const cat of CATEGORIES) {
  const l = cat.lang.startsWith('zh') ? 'zh' : 'en';
  const items = cat.lowerItems ? [...cat.items, ...cat.lowerItems] : cat.items;
  for (const it of items) {
    if (!clips[l][it.speakText]) todo[l].add(it.speakText);
    if (it.strokeNames) {
      for (const s of it.strokeNames) {
        if (!clips.zh[s]) todo.zh.add(s);
      }
    }
  }
}
for (const extra of ['折', '弯', '钩', '斜', '卧']) {
  if (!clips.zh[extra]) todo.zh.add(extra);
}

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function synth(tts, text, cfg) {
  const { audioStream } = tts.toStream(esc(text + cfg.end), { pitch: cfg.pitch, rate: cfg.rate });
  const chunks = [];
  await new Promise((res, rej) => {
    audioStream.on('data', (d) => chunks.push(d));
    audioStream.on('end', res);
    audioStream.on('error', rej);
  });
  return 'data:audio/mpeg;base64,' + Buffer.concat(chunks).toString('base64');
}

async function synthSlicedFirstWord(phrase, cfg, voiceName) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
  const { audioStream, metadataStream } = tts.toStream(phrase, { pitch: cfg.pitch, rate: cfg.rate });
  const metas = [];
  metadataStream.on('data', (d) => {
    try { metas.push(JSON.parse(d.toString())); } catch {}
  });
  const chunks = [];
  await new Promise((res, rej) => {
    audioStream.on('data', (d) => chunks.push(d));
    audioStream.on('end', res);
    audioStream.on('error', rej);
  });
  try { tts.close(); } catch {}

  const buf = Buffer.concat(chunks);
  const boundaries = metas.flatMap((m) => m.Metadata || []).filter((m) => m.Type === 'WordBoundary');
  let cutMs = null;
  if (boundaries.length >= 2) {
    const endFirstMs = (boundaries[0].Data.Offset + boundaries[0].Data.Duration) / 10000;
    const startSecondMs = boundaries[1].Data.Offset / 10000;
    cutMs = (endFirstMs + startSecondMs) / 2;
  } else if (boundaries.length === 1 && boundaries[0].Data.text?.Length >= 2) {
    // When 2 characters are grouped as one word ("撇捺"), cut right after the 1st syllable
    cutMs = (boundaries[0].Data.Offset + boundaries[0].Data.Duration * 0.50) / 10000;
  }

  if (cutMs !== null) {
    // 48kbps = 6000 bytes/sec; snap to exact 24kHz MPEG-2 Layer-3 frame sync (0xFF 0xF3 / 0xF2)
    const approxByte = Math.round((cutMs / 1000) * 6000);
    let cutByte = approxByte;
    for (let i = Math.max(0, approxByte - 144); i < Math.min(buf.length - 1, approxByte + 144); i++) {
      if (buf[i] === 0xff && (buf[i + 1] === 0xf3 || buf[i + 1] === 0xf2)) {
        cutByte = i;
        break;
      }
    }
    return 'data:audio/mpeg;base64,' + buf.subarray(0, cutByte).toString('base64');
  }
  return 'data:audio/mpeg;base64,' + buf.toString('base64');
}

for (const l of ['zh', 'en']) {
  const list = [...todo[l]];
  if (!list.length) {
    console.log(`${l}: all clips already present!`);
    continue;
  }
  console.log(`${l}: synthesizing ${list.length} clips...`);
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE[l].voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  for (const text of list) {
    try {
      clips[l][text] = (l === 'zh' && GOOGLE_TTS_OVERRIDES[text])
        ? await downloadGoogleTts(text, GOOGLE_TTS_OVERRIDES[text])
        : await synth(tts, text, VOICE[l]);
      process.stdout.write('.');
      await new Promise((r) => setTimeout(r, 250));
    } catch (err) {
      console.warn(`\nSkipped ${text}: ${err.message}`);
    }
  }
  try { tts.close(); } catch {}
  console.log('');
}

fs.writeFileSync(OUT_PATH, JSON.stringify(clips));
console.log('Saved ./audio/clips.json!');
