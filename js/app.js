import { CATEGORIES, CRAYON_COLORS } from './data.js';
import { sound } from './audio.js';
import { TracingBoard } from './canvas.js';

const STORAGE_KEY = 'little_writing_progress_v1';

const SPEEDS = [
  { id: 'slow', icon: '▶', label: 'Slow' },
  { id: 'normal', icon: '▶▶', label: 'Normal' },
  { id: 'fast', icon: '▶▶▶', label: 'Fast' }
];

const state = {
  catIdx: 0,
  itemIdx: 0,
  abcLower: false,
  autoDemo: true,
  speedIdx: 2, // Default: Fast (▶▶▶)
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
    if (typeof parsed.speedIdx === 'number' && SPEEDS[parsed.speedIdx]) state.speedIdx = parsed.speedIdx;
  } catch {}
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        stars: state.stars,
        completedIds: Array.from(state.completedIds),
        autoDemo: state.autoDemo,
        speedIdx: state.speedIdx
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
  speedBtn: document.getElementById('speedBtn'),
  speedIcon: document.getElementById('speedIcon'),
  speedLabel: document.getElementById('speedLabel'),
  clearBtn: document.getElementById('clearBtn'),
  nextBottomBtn: document.getElementById('nextBottomBtn'),
  starBadge: document.getElementById('starBadge'),
  meBtn: document.getElementById('meBtn'),
  meModal: document.getElementById('meModal'),
  closeMeBtn: document.getElementById('closeMeBtn'),
  meShareBtn: document.getElementById('meShareBtn'),
  settingsProfileCard: document.getElementById('settingsProfileCard'),
  shareBtn: document.getElementById('shareBtn'),
  shareModal: document.getElementById('shareModal'),
  closeShareBtn: document.getElementById('closeShareBtn'),
  shNativeBtn: document.getElementById('shNativeBtn'),
  shIgBtn: document.getElementById('shIgBtn'),
  shXhsBtn: document.getElementById('shXhsBtn'),
  shWaLink: document.getElementById('shWaLink'),
  shLineLink: document.getElementById('shLineLink'),
  shFbLink: document.getElementById('shFbLink'),
  shTgLink: document.getElementById('shTgLink'),
  shCopyBtn: document.getElementById('shCopyBtn'),
  shareUrlText: document.getElementById('shareUrlText'),
  settingsBtn: document.getElementById('settingsBtn'),
  settingsModal: document.getElementById('settingsModal'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  autoDemoBtn: document.getElementById('autoDemoBtn'),
  autoDemoStatus: document.getElementById('autoDemoStatus'),
  musicBtn: document.getElementById('musicBtn'),
  musicStatus: document.getElementById('musicStatus'),
  soundBtn: document.getElementById('soundBtn'),
  soundStatus: document.getElementById('soundStatus'),
  settingsShareBtn: document.getElementById('settingsShareBtn'),
  resetStarsBtn: document.getElementById('resetStarsBtn'),
  toastMsg: document.getElementById('toastMsg'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  starCount: document.getElementById('starCount'),
  celebrateBanner: document.getElementById('celebrateBanner'),
  celebrateText: document.getElementById('celebrateText'),
  celebrateRepeatBtn: document.getElementById('celebrateRepeatBtn'),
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
      const sName = item.strokeNames[board.currentStrokeIdx];
      setTimeout(() => {
        sound.speak(sName, 'zh-CN', `stroke-${sName}`);
      }, 1050);
    }
  },
  onStrokeWrong: () => {
    sound.playWrong();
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
    const cheer = cheers[Math.floor(Math.random() * cheers.length)];
    els.celebrateText.textContent = cheer;
    els.celebrateBanner.classList.remove('hidden');
    setTimeout(() => sound.speak(cheer, cat.lang), 520);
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

function showToast(msg) {
  els.toastMsg.textContent = msg;
  els.toastMsg.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => els.toastMsg.classList.add('hidden'), 2200);
}

function renderSettingsUI() {
  els.autoDemoStatus.textContent = state.autoDemo ? 'ON' : 'OFF';
  els.autoDemoStatus.classList.toggle('off', !state.autoDemo);

  els.musicStatus.textContent = sound.musicEnabled ? 'ON' : 'OFF';
  els.musicStatus.classList.toggle('off', !sound.musicEnabled);

  els.soundStatus.textContent = sound.enabled ? 'ON' : 'OFF';
  els.soundStatus.classList.toggle('off', !sound.enabled);
}

function renderAutoDemoBtn() {
  renderSettingsUI();
}

function applySpeed() {
  const sp = SPEEDS[state.speedIdx] || SPEEDS[0];
  els.speedIcon.textContent = sp.icon;
  els.speedLabel.textContent = sp.label;
  board.setSpeed(sp.id);
  sound.setSpeed(sp.id);
}

const STROKE_CUES = {
  '横折': [{ at: 0, text: '横' }, { at: 0.48, text: '折' }],
  '竖钩': [{ at: 0, text: '竖' }, { at: 0.72, text: '钩' }],
  '竖弯钩': [{ at: 0, text: '竖' }, { at: 0.42, text: '弯' }, { at: 0.80, text: '钩' }],
  '斜钩': [{ at: 0, text: '斜' }, { at: 0.78, text: '钩' }],
  '竖折': [{ at: 0, text: '竖' }, { at: 0.42, text: '折' }],
  '横撇': [{ at: 0, text: '横' }, { at: 0.38, text: '撇' }],
  '横折钩': [{ at: 0, text: '横' }, { at: 0.34, text: '折' }, { at: 0.88, text: '钩' }],
  '卧钩': [{ at: 0, text: '卧' }, { at: 0.76, text: '钩' }]
};

function runWatchDemo() {
  const cat = CATEGORIES[state.catIdx];
  const item = getCurrentItems()[state.itemIdx];
  let firedCues = new Set();

  board.playDemo(
    (strokeIdx) => {
      firedCues = new Set();
      renderStrokeDots(strokeIdx);
      if (!(cat.id === 'chinese' || cat.id === 'strokes') && strokeIdx === 0) {
        sound.speak(item.speakText, cat.lang, item.id);
      }
    },
    (strokeIdx, progress) => {
      if (!(cat.id === 'chinese' || cat.id === 'strokes') || !item.strokeNames) return;
      const sName = item.strokeNames[strokeIdx];
      if (!sName) return;
      const cues = STROKE_CUES[sName] || [{ at: 0, text: sName }];
      cues.forEach((cue, cIdx) => {
        const key = `${strokeIdx}-${cIdx}`;
        if (!firedCues.has(key) && progress >= cue.at) {
          firedCues.add(key);
          sound.speak(cue.text, 'zh-CN', `stroke-${cue.text}`);
        }
      });
    }
  );
}

let autoDemoTimer = null;

function loadCurrentItem() {
  clearTimeout(autoDemoTimer);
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
    if (cat.id === 'chinese') {
      // Speak the Chinese word first, then start the stroke-by-stroke demo
      sound.speak(item.speakText, cat.lang, item.id);
      autoDemoTimer = setTimeout(() => {
        runWatchDemo();
      }, 1150);
    } else {
      runWatchDemo();
    }
  } else {
    sound.speak(item.speakText, cat.lang, item.id);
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

els.nextBottomBtn.addEventListener('click', () => {
  sound.playTap();
  goStep(1);
});

els.celebrateRepeatBtn.addEventListener('click', () => {
  sound.playTap();
  els.celebrateBanner.classList.add('hidden');
  board.clearDrawing();
  renderStrokeDots();
});

els.celebrateNextBtn.addEventListener('click', () => {
  sound.playTap();
  goStep(1);
});

els.speakBtn.addEventListener('click', () => {
  const cat = CATEGORIES[state.catIdx];
  const item = getCurrentItems()[state.itemIdx];
  sound.speak(item.speakText, cat.lang, item.id);
});

els.caseToggleBtn.addEventListener('click', () => {
  sound.playTap();
  state.abcLower = !state.abcLower;
  renderItemStrip();
  loadCurrentItem();
});

els.demoBtn.addEventListener('click', () => {
  clearTimeout(autoDemoTimer);
  sound.playTap();
  runWatchDemo();
});

document.getElementById('drawCanvas').addEventListener('pointerdown', () => {
  clearTimeout(autoDemoTimer);
});

els.speedBtn.addEventListener('click', () => {
  sound.playTap();
  state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
  saveProgress();
  applySpeed();
});

els.settingsBtn.addEventListener('click', () => {
  sound.playTap();
  renderSettingsUI();
  els.settingsModal.classList.remove('hidden');
});

els.starBadge.addEventListener('click', () => {
  sound.playTap();
  renderSettingsUI();
  els.settingsModal.classList.remove('hidden');
});

els.closeSettingsBtn.addEventListener('click', () => {
  sound.playTap();
  els.settingsModal.classList.add('hidden');
});

els.settingsModal.addEventListener('click', (e) => {
  if (e.target === els.settingsModal) {
    els.settingsModal.classList.add('hidden');
  }
});

function openShareModal() {
  sound.playTap();
  const url = window.location.href;
  const text = 'Little Writing · 小小写字 — Fun finger-tracing & writing app for kids!';
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);

  els.shWaLink.href = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
  els.shLineLink.href = `https://social-plugins.line.me/lineit/share?url=${u}`;
  els.shFbLink.href = `https://www.facebook.com/sharer/sharer.php?u=${u}`;
  els.shTgLink.href = `https://t.me/share/url?url=${u}&text=${t}`;
  els.shareUrlText.textContent = url;

  if (navigator.share) {
    els.shNativeBtn.classList.remove('hidden');
  } else {
    els.shNativeBtn.classList.add('hidden');
  }
  els.shareModal.classList.remove('hidden');
}

els.meBtn.addEventListener('click', () => {
  sound.playTap();
  els.meModal.classList.remove('hidden');
});

els.settingsProfileCard.addEventListener('click', () => {
  sound.playTap();
  els.settingsModal.classList.add('hidden');
  els.meModal.classList.remove('hidden');
});

els.closeMeBtn.addEventListener('click', () => {
  sound.playTap();
  els.meModal.classList.add('hidden');
});

els.meModal.addEventListener('click', (e) => {
  if (e.target === els.meModal) els.meModal.classList.add('hidden');
});

els.meShareBtn.addEventListener('click', () => {
  els.meModal.classList.add('hidden');
  openShareModal();
});

els.shareBtn.addEventListener('click', openShareModal);
els.settingsShareBtn.addEventListener('click', () => {
  els.settingsModal.classList.add('hidden');
  openShareModal();
});

els.closeShareBtn.addEventListener('click', () => {
  sound.playTap();
  els.shareModal.classList.add('hidden');
});

els.shareModal.addEventListener('click', (e) => {
  if (e.target === els.shareModal) els.shareModal.classList.add('hidden');
});

els.shNativeBtn.addEventListener('click', async () => {
  if (!navigator.share) return;
  try {
    await navigator.share({
      title: 'Little Writing · 小小写字',
      text: 'Fun finger-tracing & writing app for kids!',
      url: window.location.href
    });
  } catch {}
});

async function copyShareLink(toastText) {
  sound.playTap();
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast(toastText);
  } catch {
    showToast('Copy the URL from your browser to share');
  }
}

els.shIgBtn.addEventListener('click', () => copyShareLink('Link copied! Paste in Instagram'));
els.shXhsBtn.addEventListener('click', () => copyShareLink('Link copied! Paste in 小红书'));
els.shCopyBtn.addEventListener('click', () => copyShareLink('Link copied! Share it with friends'));

els.autoDemoBtn.addEventListener('click', () => {
  sound.playTap();
  state.autoDemo = !state.autoDemo;
  saveProgress();
  renderSettingsUI();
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
  sound.toggleMusic();
  renderSettingsUI();
  sound.playTap();
});

els.soundBtn.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  renderSettingsUI();
  if (sound.enabled) sound.playTap();
});

let resetConfirmTimer = null;
els.resetStarsBtn.addEventListener('click', () => {
  sound.playTap();
  if (els.resetStarsBtn.dataset.confirm !== '1') {
    els.resetStarsBtn.dataset.confirm = '1';
    document.getElementById('resetStarsLabel').textContent = 'Tap again';
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = setTimeout(() => {
      els.resetStarsBtn.dataset.confirm = '';
      document.getElementById('resetStarsLabel').textContent = 'Reset';
    }, 3000);
    return;
  }

  els.resetStarsBtn.dataset.confirm = '';
  document.getElementById('resetStarsLabel').textContent = 'Reset';
  state.stars = 0;
  state.completedIds.clear();
  saveProgress();
  renderStars();
  renderItemStrip();
  els.settingsModal.classList.add('hidden');
  showToast('Stars restarted to 0 ⭐');
});

// Fullscreen toggle (PC + Android/iPad browser tabs; hidden on iPhone or mobile standalone where OS already handles it)
const rootEl = document.documentElement;
const reqFS = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
const exitFS = document.exitFullscreen || document.webkitExitFullscreen;
const fsEnabled = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const isMobileStandalone = (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.navigator.standalone === true) && (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

if (reqFS && fsEnabled && !isMobileStandalone) {
  els.fullscreenBtn.addEventListener('click', () => {
    sound.playTap();
    const isFS = document.fullscreenElement || document.webkitFullscreenElement;
    if (!isFS) {
      try {
        Promise.resolve(reqFS.call(rootEl, { navigationUI: 'hide' })).catch(() => {
          try { Promise.resolve(reqFS.call(rootEl)).catch(() => {}); } catch {}
        });
      } catch {
        try { Promise.resolve(reqFS.call(rootEl)).catch(() => {}); } catch {}
      }
    } else if (exitFS) {
      Promise.resolve(exitFS.call(document)).catch(() => {});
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
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}

// PWA Install App button (Android/Desktop Chrome & iPhone/iPad Safari)
(() => {
  const installBtn = document.getElementById('installBtn');
  const modal = document.getElementById('installModal');
  const guideText = document.getElementById('installGuideText');
  const closeBtn = document.getElementById('installModalClose');
  const okBtn = document.getElementById('installOkBtn');
  const dismissBtn = document.getElementById('installDismissBtn');
  if (!installBtn) return;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.navigator.standalone === true;
  let dismissed = false;
  try { dismissed = localStorage.getItem('lwr-install-dismissed') === '1'; } catch {}
  if (isStandalone || dismissed) return;

  const ua = navigator.userAgent || '';
  const isIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isIPhone = /iPhone|iPod/.test(ua);
  const isIOS = isIPad || isIPhone;
  let deferredPrompt = null;

  if (isIOS) installBtn.classList.remove('hidden');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.remove('hidden');
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installBtn.classList.add('hidden');
    if (modal) modal.classList.add('hidden');
  });

  const hideModal = () => { if (modal) modal.classList.add('hidden'); };
  if (closeBtn) closeBtn.addEventListener('click', hideModal);
  if (okBtn) okBtn.addEventListener('click', hideModal);
  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      try { localStorage.setItem('lwr-install-dismissed', '1'); } catch {}
      installBtn.classList.add('hidden');
      hideModal();
    });
  }

  installBtn.addEventListener('click', async () => {
    sound.playTap();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice.catch(() => null);
      if (res && res.outcome === 'dismissed') {
        try { localStorage.setItem('lwr-install-dismissed', '1'); } catch {}
      }
      deferredPrompt = null;
      installBtn.classList.add('hidden');
    } else if (isIOS && modal && guideText) {
      guideText.textContent = isIPad
        ? "1. Tap Share (↑) at the top-right of Safari → 2. Tap 'Add to Home Screen'"
        : "1. Tap Share (↑) at the bottom of Safari → 2. Tap 'Add to Home Screen'";
      modal.classList.remove('hidden');
    }
  });
})();

// Block iPad Safari page-level rubber-band / pull-down gestures outside scrollable strips/modals
document.addEventListener(
  'touchmove',
  (e) => {
    if (!e.target.closest('.item-strip, .modal-card')) {
      e.preventDefault();
    }
  },
  { passive: false }
);

// Init
loadProgress();
renderStars();
renderAutoDemoBtn();
applySpeed();
renderCategories();
renderItemStrip();
renderCrayons();
board.setColor(state.colorHex);
loadCurrentItem();
