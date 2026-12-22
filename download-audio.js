// Run once on your PC: node download-audio.js
// Downloads Google Translate MP3 clips into ./audio/ so iPad & PC play identical LittleWord-style audio.
import fs from 'fs';
import path from 'path';
import https from 'https';
import { CATEGORIES } from './js/data.js';

const AUDIO_DIR = path.resolve('./audio');
fs.mkdirSync(AUDIO_DIR, { recursive: true });

function downloadMp3(text, tl, outPath) {
  return new Promise((resolve, reject) => {
    const speed = tl === 'zh-CN' && text.length > 1 ? '&ttsspeed=0.55' : '';
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(text)}${speed}`;
    https
      .get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} for ${text}`));
        }
        const file = fs.createWriteStream(outPath);
        res.pipe(file);
        file.on('finish', () => file.close(resolve));
      })
      .on('error', reject);
  });
}

const tasks = [];
const seenStrokes = new Set();

for (const cat of CATEGORIES) {
  const tl = cat.lang.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
  const allItems = cat.lowerItems ? [...cat.items, ...cat.lowerItems] : cat.items;
  for (const item of allItems) {
    tasks.push({ key: item.id, text: item.speakText, tl });
    if (item.strokeNames) {
      for (const sName of item.strokeNames) {
        if (!seenStrokes.has(sName)) {
          seenStrokes.add(sName);
          tasks.push({ key: `stroke-${sName}`, text: sName, tl: 'zh-CN' });
        }
      }
    }
  }
}

for (const extra of ['折', '弯', '钩', '斜', '卧']) {
  if (!seenStrokes.has(extra)) {
    seenStrokes.add(extra);
    tasks.push({ key: `stroke-${extra}`, text: extra, tl: 'zh-CN' });
  }
}

console.log(`Downloading ${tasks.length} MP3 clips into ./audio/ ...`);
let ok = 0;
for (const t of tasks) {
  const out = path.join(AUDIO_DIR, `${t.key}.mp3`);
  if (fs.existsSync(out)) {
    ok++;
    continue;
  }
  try {
    await downloadMp3(t.text, t.tl, out);
    ok++;
    process.stdout.write('.');
  } catch (err) {
    console.warn(`\nSkipped ${t.key}: ${err.message}`);
  }
}
console.log(`\nDone! ${ok}/${tasks.length} clips ready in ./audio/`);
