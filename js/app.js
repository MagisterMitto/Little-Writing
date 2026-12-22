import { CATEGORIES, CRAYON_COLORS } from './data.js';
import { sound } from './audio.js';
import { TracingBoard } from './canvas.js';

const STORAGE_KEY = 'little_writing_progress_v1';

const state = {
  catIdx: 0,
  itemIdx: 0,
  abcLower: false,
  autoDemo: true,
  colorHex: CRAYON_COLORS[0].hex,
  stars: 0,
  completedIds: new Set()
};

function getCurrentItems() {
  const cat = CATEGORIES[state.catIdx];
  if (cat.id === 'abc' && state.abcLower && cat.lowerItems) {
    return cat.lowerItems;
  }
  return cat.items;
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (typeof parsed.stars === 'number') state.stars = parsed.stars;
    if (Array.isArray(parsed.completedIds)) state.completedIds = new Set(parsed.completedIds);
    if (typeof parsed.autoDemo === 'boolean') state.autoDemo = parsed.autoDemo;
  } catch {}
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        stars: state.stars,
        completedIds: Array.from(state.completedIds),
        autoDemo: state.autoDemo
      })
    );
  } catch {}
}

const els = {
  categoryTabs: document.getElementById('categoryTabs'),
  itemStrip: document.getElementById('itemStrip'),
  prevBtn: document.getElementById('prevBtn'),
  nextBtn: document.getElementById('nextBtn'),
  promptEmoji: document.getElementById('promptEmoji'),
  promptLabel: document.getElementById('promptLabel'),
  speakBtn: document.getElementById('speakBtn'),
  caseToggleBtn: document.getElementById('caseToggleBtn'),
  strokeNameBadge: document.getElementById('strokeNameBadge'),
  strokeDots: document.getElementById('strokeDots'),
  crayonPalette: document.getElementById('crayonPalette'),
  demoBtn: document.getElementById('demoBtn'),
  clearBtn: document.getElementById('clearBtn'),
  autoDemoBtn: document.getElementById('autoDemoBtn'),
  musicBtn: document.getElementById('musicBtn'),
  soundBtn: document.getElementById('soundBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  starCount: document.getElementById('starCount'),
  celebrateBanner: document.getElementById('celebrateBanner'),
  celebrateText: document.getElementById('celebrateText'),
  celebrateNextBtn: document.getElementById('celebrateNextBtn')
};

const board = new TracingBoard({
  guideCanvas: document.getElementById('guideCanvas'),
  drawCanvas: document.getElementById('drawCanvas'),
  confettiCanvas: document.getElementById('confettiCanvas'),
  onStrokeComplete: () => {
    sound.playStrokeDone();
    renderStrokeDots();
    const cat = CATEGORIES[state.catIdx];
    const item = getCurrentItems()[state.itemIdx];
    if ((cat.id === 'chinese' || cat.id === 'strokes') && item.strokeNames && item.strokeNames[board.currentStrokeIdx]) {
      setTimeout(() => {
        sound.speak(item.strokeNames[board.currentStrokeIdx], 'zh-CN');
      }, 180);
    }
  },
  onAllComplete: () => {
    sound.playCelebrate();
    const cat = CATEGORIES[state.catIdx];
    const item = getCurrentItems()[state.itemIdx];
    if (!state.completedIds.has(item.id)) {
      state.completedIds.add(item.id);
    }
    state.stars += 1;
    saveProgress();
    renderStars();
    renderItemStrip();
    renderStrokeDots();

    const cheers = (cat.id === 'chinese' || cat.id === 'strokes')
      ? ['太棒了！', '真厉害！', '好棒！']
      : ['Great Job!', 'Super Star!', 'Awesome!', 'Yay!'];
    els.celebrateText.textContent = cheers[Math.floor(Math.random() * cheers.length)];
    els.celebrateBanner.classList.remove('hidden');
    sound.speak(item.speakText, cat.lang);
  }
});

function renderCategories() {
  els.categoryTabs.innerHTML = '';
  CATEGORIES.forEach((cat, idx) => {
    const btn = document.createElement('button');
    btn.className = 'cat-tab' + (idx === state.catIdx ? ' active' : '');
    btn.style.setProperty('--tab-color', cat.color);
    btn.style.setProperty('--tab-bg', cat.bg);
    btn.innerHTML = `<span class="cat-tab-icon">${cat.icon}</span><span>${cat.name}</span>`;
    btn.addEventListener('click', () => {
      sound.playTap();
      state.catIdx = idx;
      state.itemIdx = 0;
      renderCategories();
      renderItemStrip();
      loadCurrentItem();
    });
    els.categoryTabs.appendChild(btn);
  });
}

function renderItemStrip() {
  const items = getCurrentItems();
  els.itemStrip.innerHTML = '';
  items.forEach((item, idx) => {
    const pill = document.createElement('button');
    pill.className = 'item-pill';
    if (idx === state.itemIdx) pill.classList.add('active');
    if (state.completedIds.has(item.id)) pill.classList.add('completed');
    if (item.iconSvg) {
      pill.innerHTML = item.iconSvg;
    } else {
      pill.textContent = item.display;
    }
    pill.addEventListener('click', () => {
      sound.playTap();
      state.itemIdx = idx;
      renderItemStrip();
      loadCurrentItem();
    });
    els.itemStrip.appendChild(pill);
  });

  const activeEl = els.itemStrip.children[state.itemIdx];
  if (activeEl) {
    activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

function renderStrokeDots(overrideIdx = null) {
  const cat = CATEGORIES[state.catIdx];
  const item = getCurrentItems()[state.itemIdx];
  els.strokeDots.innerHTML = '';

  const activeIdx = overrideIdx !== null ? overrideIdx : board.currentStrokeIdx;
  if ((cat.id === 'chinese' || cat.id === 'strokes') && item.strokeNames && !board.completed && item.strokeNames[activeIdx]) {
    els.strokeNameBadge.textContent = `第${activeIdx + 1}笔: ${item.strokeNames[activeIdx]}`;
    els.strokeNameBadge.classList.remove('hidden');
  } else {
    els.strokeNameBadge.classList.add('hidden');
  }

  item.strokes.forEach((_, idx) => {
    const dot = document.createElement('div');
    dot.className = 'stroke-dot';
    if (idx < board.currentStrokeIdx || board.completed) {
      dot.classList.add('done');
    } else if (idx === activeIdx) {
      dot.classList.add('current');
    }
    els.strokeDots.appendChild(dot);
  });
}

function renderCrayons() {
  els.crayonPalette.innerHTML = '';
  CRAYON_COLORS.forEach((c) => {
    const btn = document.createElement('button');
    btn.className = 'crayon-pencil' + (c.hex === 'rainbow' ? ' rainbow' : '');
    if (c.hex !== 'rainbow') btn.style.setProperty('--c-color', c.hex);
    if (state.colorHex === c.hex) btn.classList.add('active');
    btn.setAttribute('aria-label', c.name);
    btn.innerHTML = '<span class="crayon-tip"></span><span class="crayon-body"></span>';
    btn.addEventListener('click', () => {
      sound.playTap();
      state.colorHex = c.hex;
      board.setColor(c.hex);
      renderCrayons();
    });
    els.crayonPalette.appendChild(btn);
  });
}

function renderStars() {
  els.starCount.textContent = String(state.stars);
}

function renderAutoDemoBtn() {
  els.autoDemoBtn.textContent = state.autoDemo ? '👆' : '✋';
  els.autoDemoBtn.classList.toggle('muted', !state.autoDemo);
}

function runWatchDemo() {
  const cat = CATEGORIES[state.catIdx];
  const item = getCurrentItems()[state.itemIdx];
  board.playDemo((strokeIdx) => {
    renderStrokeDots(strokeIdx);
    if ((cat.id === 'chinese' || cat.id === 'strokes') && item.strokeNames && item.strokeNames[strokeIdx]) {
      sound.speak(item.strokeNames[strokeIdx], 'zh-CN');
    } else if (strokeIdx === 0) {
      sound.speak(item.speakText, cat.lang);
    }
  });
}

function loadCurrentItem() {
  els.celebrateBanner.classList.add('hidden');
  const cat = CATEGORIES[state.catIdx];
  const item = getCurrentItems()[state.itemIdx];
  if (item.iconSvg) {
    els.promptEmoji.innerHTML = item.iconSvg;
  } else {
    els.promptEmoji.textContent = item.emoji || '';
  }
  els.promptLabel.textContent = item.label;

  if (cat.id === 'abc') {
    els.caseToggleBtn.classList.remove('hidden');
    els.caseToggleBtn.innerHTML = state.abcLower
      ? '<span class="case-icon">a⇄A</span><span class="case-text">Switch to Capital</span>'
      : '<span class="case-icon">A⇄a</span><span class="case-text">Switch to Small</span>';
  } else {
    els.caseToggleBtn.classList.add('hidden');
  }

  board.loadItem(item);
  renderStrokeDots();
  if (state.autoDemo) {
    runWatchDemo();
  } else {
    sound.speak(item.speakText, cat.lang);
  }
}

function goStep(delta) {
  const items = getCurrentItems();
  state.itemIdx = (state.itemIdx + delta + items.length) % items.length;
  renderItemStrip();
  loadCurrentItem();
}

// Wire controls
els.prevBtn.addEventListener('click', () => {
  sound.playTap();
  goStep(-1);
});

els.nextBtn.addEventListener('click', () => {
  sound.playTap();
  goStep(1);
});

els.celebrateNextBtn.addEventListener('click', () => {
  sound.playTap();
  goStep(1);
});

els.speakBtn.addEventListener('click', () => {
  const cat = CATEGORIES[state.catIdx];
  const item = getCurrentItems()[state.itemIdx];
  sound.speak(item.speakText, cat.lang);
});

els.caseToggleBtn.addEventListener('click', () => {
  sound.playTap();
  state.abcLower = !state.abcLower;
  renderItemStrip();
  loadCurrentItem();
});

els.demoBtn.addEventListener('click', () => {
  sound.playTap();
  runWatchDemo();
});

els.autoDemoBtn.addEventListener('click', () => {
  sound.playTap();
  state.autoDemo = !state.autoDemo;
  saveProgress();
  renderAutoDemoBtn();
  if (!state.autoDemo) {
    board.stopDemo();
  }
});

els.clearBtn.addEventListener('click', () => {
  sound.playClear();
  els.celebrateBanner.classList.add('hidden');
  board.clearDrawing();
  renderStrokeDots();
});

els.musicBtn.addEventListener('click', () => {
  const on = sound.toggleMusic();
  els.musicBtn.textContent = on ? '🎵' : '🎶';
  els.musicBtn.classList.toggle('muted', !on);
  sound.playTap();
});

els.soundBtn.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  els.soundBtn.textContent = sound.enabled ? '🔊' : '🔇';
  els.soundBtn.classList.toggle('muted', !sound.enabled);
  if (sound.enabled) sound.playTap();
});

if (document.documentElement.requestFullscreen) {
  els.fullscreenBtn.addEventListener('click', () => {
    sound.playTap();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });
} else {
  els.fullscreenBtn.style.display = 'none';
}

// Start background music on first user tap (required by iPad/browser autoplay policy)
document.addEventListener('pointerdown', () => {
  sound.unlockAndStartMusic();
}, { once: true });

// Register PWA service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Init
loadProgress();
renderStars();
renderAutoDemoBtn();
renderCategories();
renderItemStrip();
renderCrayons();
board.setColor(state.colorHex);
loadCurrentItem();
